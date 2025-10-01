const request = require("supertest");
const { app } = require("../src/app");
const { sequelize } = require("../models");

describe("User API Integration Tests", () => {
  let token;
  let userId;

  // Reset DB before tests
  beforeAll(async () => {
    await sequelize.sync({ force: true }); // clean DB, recreate tables

    // Create user
    const user = {
      email: "john.doe@example.com",
      password: "Password123",
      first_name: "John",
      last_name: "Doe"
    };

    const createRes = await request(app).post("/v1/user").send(user);
    userId = createRes.body.id;

    // Build Basic Auth token
    token =
      "Basic " + Buffer.from(`${user.email}:${user.password}`).toString("base64");
  });

  // Close DB after all tests
  afterAll(async () => {
    await sequelize.close();
  });

  // -------- GET /v1/user/:userId --------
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
    // Create second user
    const otherUser = {
      email: "jane.doe@example.com",
      password: "Password456",
      first_name: "Jane",
      last_name: "Doe"
    };
    const otherRes = await request(app).post("/v1/user").send(otherUser);
    const otherId = otherRes.body.id;

    // Try to access second user’s account with first user’s token
    const res = await request(app)
      .get(`/v1/user/${otherId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(403);
  });

   // Non-existent or other user's ID retrieval
  it("should return 403 for non-existent or other user's ID", async () => {
    const res = await request(app)
    .get("/v1/user/00000000-0000-0000-0000-000000000000")
    .set("Authorization", token);

    expect(res.statusCode).toBe(403);
  });


  // User list retrieval (only if API supports it!)
  it("should return a list of users (if supported)", async () => {
    const res = await request(app)
      .get("/v1/user")
      .set("Authorization", token);

    if (res.statusCode === 200) {
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    } else {
      // If not implemented, it should be 404 or 405
      expect([404, 405]).toContain(res.statusCode);
    }
  });

  // -------- POST /v1/user --------
  describe("POST /v1/user", () => {
    it("should create a new user with valid data", async () => {
      const user = {
        email: "new.user@example.com",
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
        email: "incomplete@example.com"
      });
      expect(res.statusCode).toBe(400);
    });

    it("should return 400 if email already exists", async () => {
      const user = {
        email: "duplicate.user@example.com",
        password: "Password123",
        first_name: "Dup",
        last_name: "User"
      };

      await request(app).post("/v1/user").send(user); // first create
      const res = await request(app).post("/v1/user").send(user); // duplicate

      expect(res.statusCode).toBe(400);
    });

    // Parameterized test for multiple valid input combinations
    test.each([
      ["alice.smith@example.org", "Password123!", "Alice", "Smith"],
      ["bob.jones@example.net", "Passw0rd!", "Bob", "Jones"],
      ["charlie99@example.com", "SuperSecret1", "Charlie", "Doe"]
    ])(
      "should create user successfully with email=%s",
      async (email, password, first_name, last_name) => {
        const res = await request(app).post("/v1/user").send({
          email,
          password,
          first_name,
          last_name
        });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty("id");
        expect(res.body).toHaveProperty("username", email);
        expect(res.body).toHaveProperty("first_name", first_name);
        expect(res.body).toHaveProperty("last_name", last_name);
        expect(res.body).not.toHaveProperty("password");
      }
    );
  });

  // -------- PUT /v1/user/:userId --------
  it("should update first_name and last_name", async () => {
    const res = await request(app)
      .put(`/v1/user/${userId}`)
      .set("Authorization", token)
      .send({ first_name: "Updated", last_name: "Name" });

    expect(res.statusCode).toBe(204);
  });

  it("should return 400 if trying to update email", async () => {
    const res = await request(app)
      .put(`/v1/user/${userId}`)
      .set("Authorization", token)
      .send({ email: "newemail@example.com" });

    expect(res.statusCode).toBe(400);
  });

  it("should return 401 if no auth header is provided", async () => {
    const res = await request(app)
      .put(`/v1/user/${userId}`)
      .send({ first_name: "NoAuth" });

    expect(res.statusCode).toBe(401);
  });

  it("should return 403 if another user tries to update", async () => {
    // Create another user
    const otherUser = {
      email: "other.user@example.com",
      password: "Password999",
      first_name: "Other",
      last_name: "User"
    };
    const otherRes = await request(app).post("/v1/user").send(otherUser);
    const otherId = otherRes.body.id;

    const otherToken =
      "Basic " +
      Buffer.from(`${otherUser.email}:${otherUser.password}`).toString("base64");

    // Try updating first user's details with another user's token
    const res = await request(app)
      .put(`/v1/user/${userId}`)
      .set("Authorization", otherToken)
      .send({ first_name: "Hacker" });

    expect(res.statusCode).toBe(403);
  });
});
