const request = require("supertest");
const { app } = require("../src/app");
const { sequelize } = require("../models");

describe("Service Unavailable Handler", () => {
  it("should return 503 when DB query fails", async () => {
    // Mock a Sequelize failure
    jest.spyOn(sequelize, "query").mockRejectedValueOnce({
  name: "SequelizeConnectionError",
  message: "DB down"
});

    const res = await request(app).get("/v1/user/00000000-0000-0000-0000-000000000000").auth("testuser@example.com", "Password123");

    expect(res.statusCode).toBe(503);
    expect(res.body).toHaveProperty(
      "message",
      "Service unavailable: database not reachable"
    );

    jest.restoreAllMocks();
  });
});
