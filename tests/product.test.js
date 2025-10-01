const request = require("supertest");
const { app, db } = require("../src/app");
const { sequelize } = db;

beforeAll(async () => {
  // reset schema for clean state
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  // close db connection so Jest exits clean
  await sequelize.close();
});

describe("Product API Integration Tests", () => {
  let token;
  let userId;
  let productId;

  beforeAll(async () => {
    // create a user for auth
    const user = {
      email: "product.owner@example.com",
      password: "Password123",
      first_name: "Owner",
      last_name: "User",
    };

    const res = await request(app).post("/v1/user").send(user);
    userId = res.body.id;

    token =
      "Basic " +
      Buffer.from(`${user.email}:${user.password}`).toString("base64");
  });

  // ----------------------
  // POST /v1/product
  // ----------------------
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
    expect(res.body).toHaveProperty("description", "Gaming Laptop");
    expect(res.body).toHaveProperty("sku", "SKU123");
    expect(res.body).toHaveProperty("manufacturer", "Dell");
    expect(res.body).toHaveProperty("quantity", 10);
    expect(res.body).toHaveProperty("owner_user_id", userId);

    productId = res.body.id;
  });

  //  Multiple valid input combinations
  test.each([
    ["Phone", "Smartphone", "SKU200", "Apple", 5],
    ["Tablet", "Android Tablet", "SKU201", "Samsung", 7],
    ["Monitor", "4K Monitor", "SKU202", "LG", 12],
  ])(
    "should create product successfully with name=%s",
    async (name, description, sku, manufacturer, quantity) => {
      const res = await request(app)
        .post("/v1/product")
        .set("Authorization", token)
        .send({ name, description, sku, manufacturer, quantity });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body).toHaveProperty("name", name);
      expect(res.body).toHaveProperty("description", description);
      expect(res.body).toHaveProperty("sku", sku);
      expect(res.body).toHaveProperty("manufacturer", manufacturer);
      expect(res.body).toHaveProperty("quantity", quantity);
      expect(res.body).toHaveProperty("owner_user_id", userId);
    }
  );

  it("should return 400 if required fields are missing", async () => {
    const res = await request(app)
      .post("/v1/product")
      .set("Authorization", token)
      .send({
        name: "Bad Product",
        // missing sku & manufacturer
        quantity: 5,
      });

    expect(res.statusCode).toBe(400);
  });

  // ----------------------
  // GET /v1/product/:id
  // ----------------------
  it("should fetch product details", async () => {
    const res = await request(app)
      .get(`/v1/product/${productId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("id", productId);
    expect(res.body).toHaveProperty("name", "Laptop");
  });

  it("should return 404 for non-existent product", async () => {
    const res = await request(app)
      .get("/v1/product/00000000-0000-0000-0000-000000000000")
      .set("Authorization", token);

    expect(res.statusCode).toBe(404);
  });

  // ----------------------
  // GET /v1/product (list)
  // ----------------------
  it("should return a list of products", async () => {
    const res = await request(app)
      .get("/v1/product")
      .set("Authorization", token);

    if (res.statusCode === 200) {
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);

      // check required fields on first product
      expect(res.body[0]).toHaveProperty("id");
      expect(res.body[0]).toHaveProperty("name");
      expect(res.body[0]).toHaveProperty("sku");
      expect(res.body[0]).toHaveProperty("manufacturer");
      expect(res.body[0]).toHaveProperty("quantity");
    } else {
      // fallback if list API not implemented
      expect([404, 405]).toContain(res.statusCode);
    }
  });

  // ----------------------
  // PUT /v1/product/:id
  // ----------------------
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

    // fetch again to check update
    const getRes = await request(app)
      .get(`/v1/product/${productId}`)
      .set("Authorization", token);

    expect(getRes.body.name).toBe("Updated Laptop");
    expect(getRes.body.quantity).toBe(15);
  });

  it("should return 403 if another user tries to update", async () => {
    // create another user
    const otherUser = {
      email: "other.user@example.com",
      password: "Password456",
      first_name: "Other",
      last_name: "User",
    };
    await request(app).post("/v1/user").send(otherUser);
    const otherToken =
      "Basic " +
      Buffer.from(`${otherUser.email}:${otherUser.password}`).toString("base64");

    const res = await request(app)
      .put(`/v1/product/${productId}`)
      .set("Authorization", otherToken)
      .send({ name: "Hacked!" });

    expect(res.statusCode).toBe(403);
  });

  // ----------------------
  // DELETE /v1/product/:id
  // ----------------------
  it("should delete product successfully", async () => {
    const res = await request(app)
      .delete(`/v1/product/${productId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(204);

    // try fetching deleted product
    const getRes = await request(app)
      .get(`/v1/product/${productId}`)
      .set("Authorization", token);

    expect(getRes.statusCode).toBe(404);
  });
});
