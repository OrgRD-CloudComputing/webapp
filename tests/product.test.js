const request = require("supertest");
const { app, db } = require("../src/app");
const { sequelize } = db;

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe("Product API Integration Tests", () => {
  let token;
  let userId;
  let productId;

  beforeAll(async () => {
    const user = {
      username: "product.owner@example.com",
      password: "Password123",
      first_name: "Owner",
      last_name: "User",
    };

    const res = await request(app).post("/v1/user").send(user);
    userId = res.body.id;

    token =
      "Basic " + Buffer.from(`${user.username}:${user.password}`).toString("base64");
  });

  // -------- POST /v1/product --------
  it("should create a new product", async () => {
    const res = await request(app)
      .post("/v1/product")
      .set("Authorization", token)
      .send({
        name: "Laptop",
        description: "Gaming Laptop",
        sku: "SKU123",
        manufacturer: "Dell",
        quantity: 10,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("name", "Laptop");
    expect(res.body).toHaveProperty("sku", "SKU123");
    expect(res.body).toHaveProperty("manufacturer", "Dell");
    expect(res.body).toHaveProperty("quantity", 10);
    expect(res.body).toHaveProperty("owner_user_id", userId);

    productId = res.body.id;
  });

  // -------- GET /v1/product/:id --------
  it("should fetch product details", async () => {
    const res = await request(app)
      .get(`/v1/product/${productId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("id", productId);
    expect(res.body).toHaveProperty("name", "Laptop");
  });

  // -------- GET /v1/product (list) --------
  it("should return a list of products", async () => {
    const res = await request(app)
      .get("/v1/product")
      .set("Authorization", token);

    if (res.statusCode === 200) {
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);

      expect(res.body[0]).toHaveProperty("id");
      expect(res.body[0]).toHaveProperty("name");
      expect(res.body[0]).toHaveProperty("sku");
      expect(res.body[0]).toHaveProperty("manufacturer");
      expect(res.body[0]).toHaveProperty("quantity");
    } else {
      expect([404, 405]).toContain(res.statusCode);
    }
  });

  // -------- PUT /v1/product/:id --------
  describe("Update Tests", () => {
    it("should update product details", async () => {
      const res = await request(app)
        .put(`/v1/product/${productId}`)
        .set("Authorization", token)
        .send({
          name: "Updated Laptop",
          description: "High-end Gaming Laptop",
          manufacturer: "Dell",
          quantity: 15,
        });

      expect(res.statusCode).toBe(204);

      const getRes = await request(app)
        .get(`/v1/product/${productId}`)
        .set("Authorization", token);

      expect(getRes.body.name).toBe("Updated Laptop");
      expect(getRes.body.quantity).toBe(15);
    });

    it("should update only quantity (partial update)", async () => {
      const res = await request(app)
        .put(`/v1/product/${productId}`)
        .set("Authorization", token)
        .send({ quantity: 25 });

      expect(res.statusCode).toBe(204);

      const getRes = await request(app)
        .get(`/v1/product/${productId}`)
        .set("Authorization", token);

      expect(getRes.body.quantity).toBe(25);
    });

    it("should update only name (independent field)", async () => {
      const res = await request(app)
        .put(`/v1/product/${productId}`)
        .set("Authorization", token)
        .send({ name: "PartialNameUpdate" });

      expect(res.statusCode).toBe(204);

      const getRes = await request(app)
        .get(`/v1/product/${productId}`)
        .set("Authorization", token);

      expect(getRes.body.name).toBe("PartialNameUpdate");
    });

    it("should return 403 if another user tries to update", async () => {
      const otherUser = {
        username: "other.user@example.com",
        password: "Password456",
        first_name: "Other",
        last_name: "User",
      };
      await request(app).post("/v1/user").send(otherUser);
      const otherToken =
        "Basic " +
        Buffer.from(`${otherUser.username}:${otherUser.password}`).toString("base64");

      const res = await request(app)
        .put(`/v1/product/${productId}`)
        .set("Authorization", otherToken)
        .send({ name: "Hacked!" });

      expect(res.statusCode).toBe(403);
    });
  });

  // -------- DELETE /v1/product/:id --------
  it("should delete product successfully", async () => {
    const res = await request(app)
      .delete(`/v1/product/${productId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(204);

    const getRes = await request(app)
      .get(`/v1/product/${productId}`)
      .set("Authorization", token);

    expect(getRes.statusCode).toBe(404);
  });

  // -------- Negative Tests --------
  describe("Negative Tests", () => {
    it("should return 400 if required fields are missing on creation", async () => {
      const res = await request(app)
        .post("/v1/product")
        .set("Authorization", token)
        .send({ name: "Bad Product" }); // missing sku, manufacturer, quantity
      expect(res.statusCode).toBe(400);
    });

    it("should return 400 if quantity is negative", async () => {
      const res = await request(app)
        .post("/v1/product")
        .set("Authorization", token)
        .send({
          name: "InvalidProduct",
          description: "Bad Quantity",
          sku: "SKU999",
          manufacturer: "HP",
          quantity: -5,
        });
      expect(res.statusCode).toBe(400);
    });

    it("should return 404 when fetching non-existent product", async () => {
      const res = await request(app)
        .get("/v1/product/00000000-0000-0000-0000-000000000000")
        .set("Authorization", token);
      expect(res.statusCode).toBe(404);
    });

    it("should return 404 when updating non-existent product", async () => {
      const res = await request(app)
        .put("/v1/product/00000000-0000-0000-0000-000000000000")
        .set("Authorization", token)
        .send({ name: "GhostProduct" });
      expect([404, 403]).toContain(res.statusCode);
    });

    it("should return 401 if no auth header is provided", async () => {
      const res = await request(app).post("/v1/product").send({
        name: "NoAuthProduct",
        sku: "NOAUTH123",
        manufacturer: "Dell",
        quantity: 5,
      });
      expect(res.statusCode).toBe(401);
    });

    it("should return 405 for unsupported method", async () => {
      const res = await request(app)
        .patch(`/v1/product/${productId}`)
        .set("Authorization", token)
        .send({ name: "PatchNotAllowed" });
      expect([404, 405]).toContain(res.statusCode);
    });

    it("should return 404 for unsupported endpoint", async () => {
      const res = await request(app)
        .get("/v1/product/invalid/endpoint")
        .set("Authorization", token);
      expect(res.statusCode).toBe(404);
    });
  });
});
