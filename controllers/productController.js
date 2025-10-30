const { Product } = require("../models");
const { validate: isUuid } = require("uuid");
const pino = require("pino");
const logger = pino({ level: process.env.LOG_LEVEL || "info", base: null });

/**
 * Create Product
 * POST /v1/product
 */
const addProduct = async (req, res, next) => {
  try {
    logger.info({ body: req.body, userId: req.user.id }, "➡️ Incoming request to add product");

    const { name, description, sku, manufacturer, quantity } = req.body;

    if (!name || !sku || !manufacturer || quantity == null) {
      logger.warn("❌ Missing required fields in product creation request");
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (quantity < 0) {
      logger.warn("⚠️ Product creation failed - negative quantity provided");
      return res.status(400).json({ message: "Quantity cannot be negative" });
    }

    const existingProduct = await Product.findOne({ where: { sku } });
    if (existingProduct) {
      logger.warn({ sku }, "⚠️ Product with this SKU already exists");
      return res.status(400).json({ message: "Product with this SKU already exists" });
    }

    const newProduct = await Product.create({
      name,
      description,
      sku,
      manufacturer,
      quantity,
      owner_user_id: req.user.id,
      date_added: new Date(),
      date_last_updated: new Date(),
    });

    logger.info(
      { productId: newProduct.id, sku, owner: req.user.id },
      "✅ Product created successfully"
    );

    return res.status(201).json({
      id: newProduct.id,
      name: newProduct.name,
      description: newProduct.description,
      sku: newProduct.sku,
      manufacturer: newProduct.manufacturer,
      quantity: newProduct.quantity,
      date_added: newProduct.date_added,
      date_last_updated: newProduct.date_last_updated,
      owner_user_id: newProduct.owner_user_id,
    });
  } catch (err) {
    logger.error({ err }, "💥 Error while creating product");
    next(err);
  }
};

/**
 * Get Product by ID
 * GET /v1/product/:product_id
 */
const getProductById = async (req, res, next) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();
    logger.info({ product_id }, "➡️ Incoming request to get product details");

    if (!isUuid(product_id)) {
      logger.warn({ product_id }, "❌ Invalid product ID format");
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      logger.warn({ product_id }, "⚠️ Product not found");
      return res.status(404).json({ message: "Product not found" });
    }

    logger.info({ product_id, owner: product.owner_user_id }, "✅ Successfully fetched product details");

    return res.status(200).json({
      id: product.id,
      name: product.name,
      description: product.description,
      sku: product.sku,
      manufacturer: product.manufacturer,
      quantity: product.quantity,
      date_added: product.date_added,
      date_last_updated: product.date_last_updated,
      owner_user_id: product.owner_user_id,
    });
  } catch (err) {
    logger.error({ err }, "💥 Error while fetching product");
    next(err);
  }
};

/**
 * Update Product
 * PUT /v1/product/:product_id
 */
const updateProduct = async (req, res, next) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();
    logger.info({ product_id, body: req.body }, "➡️ Incoming request to update product");

    if (!isUuid(product_id)) {
      logger.warn({ product_id }, "❌ Invalid product ID format");
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      logger.warn({ product_id }, "⚠️ Product not found for update");
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.owner_user_id !== req.user.id) {
      logger.warn({ product_id, requester: req.user.id }, "🚫 Forbidden - user is not the owner");
      return res.status(403).json({ message: "Forbidden: Not the owner" });
    }

    const allowedFields = ["name", "description", "manufacturer", "quantity"];
    const requestFields = Object.keys(req.body);
    const invalidFields = requestFields.filter((f) => !allowedFields.includes(f));

    if (invalidFields.length > 0) {
      logger.warn({ invalidFields }, "❌ Invalid fields in update request");
      return res.status(400).json({ message: "Invalid fields in request body" });
    }

    if (req.body.quantity != null && req.body.quantity < 0) {
      logger.warn("⚠️ Invalid update - negative quantity provided");
      return res.status(400).json({ message: "Quantity cannot be negative" });
    }

    let updatedFields = {};
    if (req.body.name) updatedFields.name = req.body.name;
    if (req.body.description) updatedFields.description = req.body.description;
    if (req.body.manufacturer) updatedFields.manufacturer = req.body.manufacturer;
    if (req.body.quantity != null) updatedFields.quantity = req.body.quantity;

    if (Object.keys(updatedFields).length === 0) {
      logger.warn("⚠️ No valid fields provided for update");
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updatedFields.date_last_updated = new Date();
    await product.update(updatedFields);

    logger.info({ product_id }, "✅ Product updated successfully");
    return res.status(204).end();
  } catch (err) {
    logger.error({ err }, "💥 Error while updating product");
    next(err);
  }
};

/**
 * Delete Product
 * DELETE /v1/product/:product_id
 */
const deleteProduct = async (req, res, next) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();
    logger.info({ product_id, userId: req.user.id }, "➡️ Incoming request to delete product");

    if (!isUuid(product_id)) {
      logger.warn({ product_id }, "❌ Invalid product ID format");
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      logger.warn({ product_id }, "⚠️ Product not found for deletion");
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.owner_user_id !== req.user.id) {
      logger.warn({ product_id, requester: req.user.id }, "🚫 Forbidden - user is not the owner");
      return res.status(403).json({ message: "Forbidden: Not the owner" });
    }

    await product.destroy();
    logger.info({ product_id }, "✅ Product deleted successfully");
    return res.status(204).end();
  } catch (err) {
    logger.error({ err }, "💥 Error while deleting product");
    next(err);
  }
};

module.exports = { addProduct, getProductById, updateProduct, deleteProduct };
