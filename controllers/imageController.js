const { v4: uuidv4 } = require("uuid");
const s3 = require("../utils/s3Client");
const db = require("../models");
const { Image, Product } = db;
const pino = require("pino");
const logger = pino({ level: process.env.LOG_LEVEL || "info", base: null });

// ===========================
// POST /v1/product/:product_id/image
// ===========================
exports.uploadImage = async (req, res, next) => {
  try {
    const { product_id } = req.params;
    const user = req.user;

    logger.info({ product_id, userId: user.id }, "➡️ Incoming request to upload product image");

    // Validate product existence
    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) {
      logger.warn({ product_id }, "❌ Product not found while uploading image");
      return res.status(404).json({ message: "Product not found" });
    }

    // Check ownership
    if (product.owner_user_id !== user.id) {
      logger.warn({ product_id, requester: user.id }, "🚫 Forbidden - user not owner");
      return res.status(403).json({ message: "Forbidden" });
    }

    // Validate file presence
    if (!req.file) {
      logger.warn("⚠️ No file uploaded in request");
      return res.status(400).json({ message: "No file uploaded" });
    }

    // 🔹 NEW: Validate file type (only JPG/PNG supported)
    const path = require("path");
    const allowedMimeTypes = ["image/jpeg", "image/png"];
    const allowedExtensions = [".jpg", ".jpeg", ".png"];
    const fileExt = path.extname(req.file.originalname).toLowerCase();

    if (
      !allowedMimeTypes.includes(req.file.mimetype) ||
      !allowedExtensions.includes(fileExt)
    ) {
      logger.warn({
        file: req.file.originalname,
        mime: req.file.mimetype,
        userId: user.id,
      }, "⚠️ Unsupported file type upload attempt");

      return res
        .status(400)
        .json({ message: "Unsupported file type. Only JPG and PNG are allowed." });
    }

    // Proceed with upload
    const fileName = `${Date.now()}-${req.file.originalname}`;
    const s3Key = `${user.id}/${fileName}`;

    logger.info(
      { s3Key, contentType: req.file.mimetype, size: req.file.size },
      "📤 Uploading file to S3"
    );

    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: s3Key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    };

    const s3Result = await s3.upload(params).promise();
    logger.info({ location: s3Result.Location }, "✅ File uploaded to S3 successfully");

    const newImage = await Image.create({
      id: uuidv4(),
      product_id,
      file_name: fileName,
      s3_bucket_path: s3Result.Location,
      date_created: new Date(),
      content_type: req.file.mimetype,
      size_bytes: req.file.size,
    });

    logger.info({ imageId: newImage.id, product_id }, "✅ Image metadata stored in database");

    return res.status(201).json(newImage);
  } catch (err) {
    logger.error({ err }, "💥 Error while uploading image");
    next(err);
  }
};

// ===========================
// GET /v1/product/:product_id/image
// ===========================
exports.getAllImages = async (req, res, next) => {
  try {
    const { product_id } = req.params;
    const user = req.user;

    logger.info({ product_id, userId: user.id }, "➡️ Fetching all images for product");

    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) {
      logger.warn({ product_id }, "❌ Product not found while fetching images");
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.owner_user_id !== user.id) {
      logger.warn({ product_id, requester: user.id }, "🚫 Forbidden - user not owner");
      return res.status(403).json({ message: "Forbidden" });
    }

    const images = await Image.findAll({ where: { product_id } });
    logger.info({ count: images.length, product_id }, "✅ Retrieved all product images");

    return res.status(200).json(images);
  } catch (err) {
    logger.error({ err }, "💥 Error while fetching all images");
    next(err);
  }
};

// ===========================
// GET /v1/product/:product_id/image/:image_id
// ===========================
exports.getImageById = async (req, res, next) => {
  try {
    const { product_id, image_id } = req.params;
    const user = req.user;

    logger.info({ product_id, image_id, userId: user.id }, "➡️ Fetching single image details");

    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) {
      logger.warn({ product_id }, "❌ Product not found for getImageById");
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.owner_user_id !== user.id) {
      logger.warn({ product_id, requester: user.id }, "🚫 Forbidden - user not owner");
      return res.status(403).json({ message: "Forbidden" });
    }

    const image = await Image.findOne({ where: { id: image_id, product_id } });
    if (!image) {
      logger.warn({ image_id, product_id }, "⚠️ Image not found");
      return res.status(404).json({ message: "Image not found" });
    }

    logger.info({ image_id, product_id }, "✅ Successfully fetched image details");
    return res.status(200).json(image);
  } catch (err) {
    logger.error({ err }, "💥 Error while fetching image by ID");
    next(err);
  }
};

// ===========================
// DELETE /v1/product/:product_id/image/:image_id
// ===========================
exports.deleteImage = async (req, res, next) => {
  try {
    const { product_id, image_id } = req.params;
    const user = req.user;

    logger.info({ product_id, image_id, userId: user.id }, "➡️ Incoming request to delete image");

    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) {
      logger.warn({ product_id }, "❌ Product not found while deleting image");
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.owner_user_id !== user.id) {
      logger.warn({ product_id, requester: user.id }, "🚫 Forbidden - user not owner");
      return res.status(403).json({ message: "Forbidden" });
    }

    const image = await Image.findOne({ where: { id: image_id, product_id } });
    if (!image) {
      logger.warn({ image_id, product_id }, "⚠️ Image not found for deletion");
      return res.status(404).json({ message: "Image not found" });
    }

    const s3Key = image.s3_bucket_path.split(".com/")[1];
    logger.info({ s3Key, bucket: process.env.S3_BUCKET_NAME }, "🗑️ Deleting image from S3");

    await s3.deleteObject({ Bucket: process.env.S3_BUCKET_NAME, Key: s3Key }).promise();
    logger.info({ image_id }, "✅ Image deleted from S3");

    await image.destroy();
    logger.info({ image_id, product_id }, "✅ Image record deleted from database");

    return res.status(204).end();
  } catch (err) {
    logger.error({ err }, "💥 Error while deleting image");
    next(err);
  }
};
