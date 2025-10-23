const request = require("supertest");
const { app, db } = require("../src/app");
const { sequelize } = db;
const path = require("path");
const fs = require("fs");

// mock S3 so we don’t hit AWS
jest.mock("../utils/s3Client", () => ({
  upload: jest.fn(() => ({
    promise: jest.fn(() =>
      Promise.resolve({
        Location: "https://mock-s3.amazonaws.com/fake-bucket/fake-key.png",
      })
    ),
  })),
  deleteObject: jest.fn(() => ({
    promise: jest.fn(() => Promise.resolve()),
  })),
}));

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe("Image API Integration Tests", () => {
  let token;
  let productId;
  let imageId;

  beforeAll(async () => {
    // create user
    const user = {
      username: "image.owner@example.com",
      password: "Password123",
      first_name: "Owner",
      last_name: "User",
    };
    const res = await request(app).post("/v1/user").send(user);

    token =
      "Basic " +
      Buffer.from(`${user.username}:${user.password}`).toString("base64");

    // create product
    const prodRes = await request(app)
      .post("/v1/product")
      .set("Authorization", token)
      .send({
        name: "Camera",
        description: "DSLR Camera",
        sku: "SKUIMG123",
        manufacturer: "Canon",
        quantity: 5,
      });

    productId = prodRes.body.id;
  });

  // -------- POST /v1/product/:id/image --------
  it("should upload an image for a product", async () => {
    const testImagePath = path.join(__dirname, "testfiles", "sample.png");

    // create a dummy image file if not exists
    if (!fs.existsSync(testImagePath)) {
      fs.mkdirSync(path.dirname(testImagePath), { recursive: true });
      fs.writeFileSync(testImagePath, "fake image data");
    }

    const res = await request(app)
      .post(`/v1/product/${productId}/image`)
      .set("Authorization", token)
      .attach("image", testImagePath);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("file_name");
    expect(res.body).toHaveProperty("s3_bucket_path");
    expect(res.body).toHaveProperty("content_type");
    imageId = res.body.id;
  });

  // -------- GET /v1/product/:id/image --------
  it("should list all images for the product", async () => {
    const res = await request(app)
      .get(`/v1/product/${productId}/image`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty("file_name");
  });

  // -------- GET /v1/product/:id/image/:image_id --------
  it("should fetch image details by ID", async () => {
    const res = await request(app)
      .get(`/v1/product/${productId}/image/${imageId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("id", imageId);
  });

  // -------- DELETE /v1/product/:id/image/:image_id --------
  it("should delete image successfully", async () => {
    const res = await request(app)
      .delete(`/v1/product/${productId}/image/${imageId}`)
      .set("Authorization", token);

    expect(res.statusCode).toBe(204);

    // confirm deletion
    const getRes = await request(app)
      .get(`/v1/product/${productId}/image/${imageId}`)
      .set("Authorization", token);

    expect(getRes.statusCode).toBe(404);
  });

  // -------- Negative Tests --------
  describe("Negative Tests", () => {
    it("should return 400 if no file is uploaded", async () => {
      const res = await request(app)
        .post(`/v1/product/${productId}/image`)
        .set("Authorization", token)
        .field("dummy", "test");
      expect(res.statusCode).toBe(400);
    });

    it("should return 404 for non-existent product", async () => {
      const testImagePath = path.join(__dirname, "testfiles", "sample.png");
      const res = await request(app)
        .post("/v1/product/00000000-0000-0000-0000-000000000000/image")
        .set("Authorization", token)
        .attach("image", testImagePath);
      expect(res.statusCode).toBe(404);
    });

    it("should return 403 when another user tries to access image", async () => {
      const newUser = {
        username: "other@example.com",
        password: "Password456",
        first_name: "Other",
        last_name: "User",
      };
      await request(app).post("/v1/user").send(newUser);
      const otherToken =
        "Basic " +
        Buffer.from(`${newUser.username}:${newUser.password}`).toString("base64");

      const res = await request(app)
        .get(`/v1/product/${productId}/image`)
        .set("Authorization", otherToken);
      expect(res.statusCode).toBe(403);
    });
  });
});
