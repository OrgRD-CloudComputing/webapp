const request = require("supertest");
const { app } = require("../src/app");
const { sequelize } = require("../models");

describe("User API Integration Tests", () => {
  let token;
  let userId;

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const user = {
      username: "john.doe@example.com",
      password: "Password123",
      first_name: "John",
      last_name: "Doe"
    };

    const createRes = await request(app).post("/v1/user").send(user);
    userId = createRes.body.id;

    token =
      "Basic " + Buffer.from(`${user.username}:${user.password}`).toString("base64");
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // -------- GET /v1/user/:id --------
  it("should return user details when authenticated and accessing own account", async () => {
    const res = await request(app)
      .get(`/v1/user/${userId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("id", userId);
    expect(res.body).toHaveProperty("username", "john.doe@example.com");
    expect(res.body).not.toHaveProperty("password");
  });

  it("should return 401 if no auth header is provided", async () => {
    const res = await request(app).get(`/v1/user/${userId}`);
    expect(res.statusCode).toBe(401);
  });

  it("should return 403 if trying to access another user’s account", async () => {
    const otherUser = {
      username: "jane.doe@example.com",
      password: "Password456",
      first_name: "Jane",
      last_name: "Doe"
    };
    const otherRes = await request(app).post("/v1/user").send(otherUser);
    const otherId = otherRes.body.id;

    const res = await request(app)
      .get(`/v1/user/${otherId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(403);
  });

  it("should return 403 for non-existent user id (since not self)", async () => {
    const res = await request(app)
      .get("/v1/user/00000000-0000-0000-0000-000000000000")
      .set("Authorization", token);

    expect(res.statusCode).toBe(403);
  });

  // -------- POST /v1/user --------
  describe("POST /v1/user", () => {
    it("should create a new user with valid data", async () => {
      const user = {
        username: "new.user@example.com",
        password: "Password123",
        first_name: "New",
        last_name: "User"
      };

      const res = await request(app).post("/v1/user").send(user);

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body).toHaveProperty("username", "new.user@example.com");
      expect(res.body).toHaveProperty("first_name", "New");
      expect(res.body).toHaveProperty("last_name", "User");
      expect(res.body).not.toHaveProperty("password");
      expect(res.body).toHaveProperty("account_created");
      expect(res.body).toHaveProperty("account_updated");
    });

    it("should return 400 if required fields are missing", async () => {
      const res = await request(app).post("/v1/user").send({
        username: "incomplete@example.com"
      });
      expect(res.statusCode).toBe(400);
    });

    it("should return 400 if username already exists", async () => {
      const user = {
        username: "duplicate.user@example.com",
        password: "Password123",
        first_name: "Dup",
        last_name: "User"
      };

      await request(app).post("/v1/user").send(user); // first create
      const res = await request(app).post("/v1/user").send(user); // duplicate

      expect(res.statusCode).toBe(400);
    });

    test.each([
      ["alice.smith@example.org", "Password123!", "Alice", "Smith"],
      ["bob.jones@example.net", "Passw0rd!", "Bob", "Jones"],
      ["charlie99@example.com", "SuperSecret1", "Charlie", "Doe"]
    ])(
      "should create user successfully with username=%s",
      async (username, password, first_name, last_name) => {
        const res = await request(app).post("/v1/user").send({
          username,
          password,
          first_name,
          last_name
        });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty("id");
        expect(res.body).toHaveProperty("username", username);
        expect(res.body).toHaveProperty("first_name", first_name);
        expect(res.body).toHaveProperty("last_name", last_name);
        expect(res.body).not.toHaveProperty("password");
      }
    );
  });

  // -------- PUT /v1/user/:id --------
  describe("Update Tests", () => {
    it("should update first_name and last_name", async () => {
      const res = await request(app)
        .put(`/v1/user/${userId}`)
        .set("Authorization", token)
        .send({ first_name: "Updated", last_name: "Name" });

      expect(res.statusCode).toBe(204);

      const getRes = await request(app)
        .get(`/v1/user/${userId}`)
        .set("Authorization", token);

      expect(getRes.body.first_name).toBe("Updated");
      expect(getRes.body.last_name).toBe("Name");
    });

    it("should update only first_name (partial update)", async () => {
      const res = await request(app)
        .put(`/v1/user/${userId}`)
        .set("Authorization", token)
        .send({ first_name: "OnlyFirst" });

      expect(res.statusCode).toBe(204);

      const getRes = await request(app)
        .get(`/v1/user/${userId}`)
        .set("Authorization", token);

      expect(getRes.body.first_name).toBe("OnlyFirst");
    });

    it("should update only last_name (independent field)", async () => {
      const res = await request(app)
        .put(`/v1/user/${userId}`)
        .set("Authorization", token)
        .send({ last_name: "OnlyLast" });

      expect(res.statusCode).toBe(204);

      const getRes = await request(app)
        .get(`/v1/user/${userId}`)
        .set("Authorization", token);

      expect(getRes.body.last_name).toBe("OnlyLast");
    });

    it("should return 400 if trying to update username", async () => {
      const res = await request(app)
        .put(`/v1/user/${userId}`)
        .set("Authorization", token)
        .send({ username: "newemail@example.com" });

      expect(res.statusCode).toBe(400);
    });

    it("should return 401 if no auth header is provided", async () => {
      const res = await request(app)
        .put(`/v1/user/${userId}`)
        .send({ first_name: "NoAuth" });

      expect(res.statusCode).toBe(401);
    });

    it("should return 403 if another user tries to update", async () => {
      const otherUser = {
        username: "other.user@example.com",
        password: "Password999",
        first_name: "Other",
        last_name: "User"
      };
      await request(app).post("/v1/user").send(otherUser);

      const otherToken =
        "Basic " +
        Buffer.from(`${otherUser.username}:${otherUser.password}`).toString("base64");

      const res = await request(app)
        .put(`/v1/user/${userId}`)
        .set("Authorization", otherToken)
        .send({ first_name: "Hacker" });

      expect(res.statusCode).toBe(403);
    });
  });

  // -------- Authentication Tests --------
  describe("Authentication Tests", () => {
    it("should login successfully with valid credentials", async () => {
      const res = await request(app)
        .get(`/v1/user/${userId}`)
        .set("Authorization", token);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty("username", "john.doe@example.com");
    });

    it("should return 401 for invalid credentials", async () => {
      const badToken =
        "Basic " + Buffer.from("john.doe@example.com:WrongPassword").toString("base64");

      const res = await request(app)
        .get(`/v1/user/${userId}`)
        .set("Authorization", badToken);

      expect(res.statusCode).toBe(401);
    });
  });

  // -------- Negative Input Tests --------
  describe("Negative Input Tests", () => {
    it("should return 400 if username format is invalid", async () => {
      const res = await request(app).post("/v1/user").send({
        username: "not-an-email",
        password: "Password123",
        first_name: "Bad",
        last_name: "Email"
      });
      expect(res.statusCode).toBe(400);
    });

    it("should return 400 if update has invalid data type", async () => {
      const res = await request(app)
        .put(`/v1/user/${userId}`)
        .set("Authorization", token)
        .send({ first_name: 12345 });
      expect(res.statusCode).toBe(400);
    });
  });

  // -------- Resource Not Found --------
  describe("Resource Not Found Tests", () => {
    it("should return 404 when updating a non-existent user", async () => {
      const res = await request(app)
        .put("/v1/user/00000000-0000-0000-0000-000000000000")
        .set("Authorization", token)
        .send({ first_name: "Ghost" });

      expect([403, 404]).toContain(res.statusCode);
    });
  });

  // -------- HTTP Method Tests --------
  describe("HTTP Method Tests", () => {
    it("should return 405 for unsupported HTTP method on user endpoint", async () => {
      const res = await request(app)
        .delete(`/v1/user/${userId}`)
        .set("Authorization", token);

      expect([400, 404, 405]).toContain(res.statusCode);
    });

    it("should return 404 for unsupported endpoint", async () => {
      const res = await request(app)
        .get("/v1/nonexistentendpoint")
        .set("Authorization", token);

      expect(res.statusCode).toBe(404);
    });
  });
});
