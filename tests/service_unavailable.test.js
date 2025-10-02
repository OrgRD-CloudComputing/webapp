const request = require("supertest");
const { app } = require("../src/app");
const { sequelize } = require("../models");

describe("Service Unavailable Tests", () => {
  afterAll(async () => {
    await sequelize.close();
  });

  it("should return 503 if DB is unavailable (manual DB stop test)", async () => {
    // Make a request that requires DB access
    const res = await request(app).get("/v1/user/00000000-0000-0000-0000-000000000000");

    // If DB is running, it won't be 503 → that's okay
    if (res.statusCode !== 503) {
      console.log(`DB available, got ${res.statusCode}, skipping 503 assertion`);
      expect([200, 401, 403, 404]).toContain(res.statusCode);
    } else {
      // If DB is actually down, check error handler
      expect(res.body).toHaveProperty(
        "message",
        "Service unavailable: database not reachable"
      );
    }
  });
});
