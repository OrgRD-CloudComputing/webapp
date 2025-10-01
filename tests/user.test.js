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

  // -------- POST /v1/user --------
  it("should create a new user with valid data", async () => {
    const res = await request(app).post("/v1/user").send({
      email: "new.user@example.com",
      password: "Password789",
      first_name: "New",
      last_name: "User"
    });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("username", "new.user@example.com");
    expect(res.body).not.toHaveProperty("password");
  });

  it("should return 400 if required fields are missing", async () => {
    const res = await request(app).post("/v1/user").send({
      email: "incomplete@example.com"
    });
    expect(res.statusCode).toBe(400);
  });

  it("should return 400 if email already exists", async () => {
    const res = await request(app).post("/v1/user").send({
      email: "john.doe@example.com", // already exists
      password: "Password123",
      first_name: "Duplicate",
      last_name: "User"
    });
    expect(res.statusCode).toBe(400);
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
