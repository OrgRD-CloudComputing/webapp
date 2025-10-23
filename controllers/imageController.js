const { v4: uuidv4 } = require('uuid');
const s3 = require('../utils/s3Client');
const db = require('../models');
const { Image, Product } = db;

// ===========================
// POST /v1/product/:product_id/image
// ===========================
exports.uploadImage = async (req, res, next) => {
  try {
    const { product_id } = req.params;
    const user = req.user;

    // Check product
    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Check ownership
    if (product.owner_user_id !== user.id)
      return res.status(403).json({ message: 'Forbidden' });

    // Check file
    if (!req.file)
      return res.status(400).json({ message: 'No file uploaded' });

    const fileName = `${Date.now()}-${req.file.originalname}`;
    const s3Key = `${user.id}/${fileName}`;

    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: s3Key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    };

    // Upload to S3
    const s3Result = await s3.upload(params).promise();

    // Save metadata in DB
    const newImage = await Image.create({
      id: uuidv4(),
      product_id,
      file_name: fileName,
      s3_bucket_path: s3Result.Location,
      date_created: new Date(),
      content_type: req.file.mimetype,
      size_bytes: req.file.size,
    });

    return res.status(201).json(newImage);
  } catch (err) {
    console.error('Global error handler caught:', err);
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

    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (product.owner_user_id !== user.id)
      return res.status(403).json({ message: 'Forbidden' });

    const images = await Image.findAll({ where: { product_id } });
    return res.status(200).json(images);
  } catch (err) {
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

    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (product.owner_user_id !== user.id)
      return res.status(403).json({ message: 'Forbidden' });

    const image = await Image.findOne({ where: { id: image_id, product_id } });
    if (!image) return res.status(404).json({ message: 'Image not found' });

    return res.status(200).json(image);
  } catch (err) {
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

    const product = await Product.findOne({ where: { id: product_id } });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (product.owner_user_id !== user.id)
      return res.status(403).json({ message: 'Forbidden' });

    const image = await Image.findOne({ where: { id: image_id, product_id } });
    if (!image) return res.status(404).json({ message: 'Image not found' });

    const s3Key = image.s3_bucket_path.split('.com/')[1];
    await s3.deleteObject({ Bucket: process.env.S3_BUCKET_NAME, Key: s3Key }).promise();

    await image.destroy();
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
