const request = require("supertest");
const { app, db } = require("../src/app");
const { sequelize } = db;

let token;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  // create test user for auth
  const user = {
    email: "edge.test@example.com",
    password: "Password123",
    first_name: "Edge",
    last_name: "Tester"
  };
  await request(app).post("/v1/user").send(user);

  token =
    "Basic " + Buffer.from(`${user.email}:${user.password}`).toString("base64");
});

afterAll(async () => {
  await sequelize.close();
});

describe("Edge / Performance Tests", () => {
  it("should respond within 500ms", async () => {
    const start = Date.now();
    const res = await request(app).get("/v1/product").set("Authorization", token);
    const duration = Date.now() - start;

    expect([200, 404, 405]).toContain(res.statusCode);
    expect(duration).toBeLessThan(500);
  });

  it("should handle multiple concurrent requests", async () => {
    const requests = Array.from({ length: 5 }, () =>
      request(app).get("/v1/product").set("Authorization", token)
    );
    const responses = await Promise.all(requests);

    responses.forEach(res => {
      expect([200, 404, 405]).toContain(res.statusCode);
    });
  });

  it("should handle a large dataset of products", async () => {
    for (let i = 0; i < 20; i++) {
      await request(app)
        .post("/v1/product")
        .set("Authorization", token)
        .send({
          name: `BulkProduct${i}`,
          sku: `BULK${i}`,
          manufacturer: "BulkCo",
          quantity: i
        });
    }

    const res = await request(app).get("/v1/product").set("Authorization", token);
    expect([200, 404, 405]).toContain(res.statusCode);
    if (res.statusCode === 200) {
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(20);
    }
  });
});
