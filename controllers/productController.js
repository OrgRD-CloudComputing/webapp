const { Product } = require("../models");
const { validate: isUuid } = require("uuid");

/**
 * Creates a new product.
 * - Validates required fields (name, sku, manufacturer, quantity).
 * - Ensures quantity is non-negative and SKU is unique.
 * - Associates product with the authenticated user.
 * - Returns the created product details.
 *
 * @param {*} req - Express request object containing product data in body.
 * @param {*} res - Express response object used to send the response.
 * @param {*} next - Express next middleware function for error handling.
 * @returns {void} Sends 201 with product details or 400 on validation error.
 */
const addProduct = async (req, res, next) => {
  try {
    const { name, description, sku, manufacturer, quantity } = req.body;

    if (!name || !sku || !manufacturer || quantity == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (quantity < 0) {
      return res.status(400).json({ message: "Quantity cannot be negative" });
    }

    const existingProduct = await Product.findOne({ where: { sku } });
    if (existingProduct) {
      return res
        .status(400)
        .json({ message: "Product with this SKU already exists" });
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
    next(err);
  }
};

/**
 * Retrieves a product by its ID.
 * - Validates UUID format of product_id.
 * - Returns product details if found.
 *
 * @param {*} req - Express request object containing product_id in params.
 * @param {*} res - Express response object used to send the response.
 * @param {*} next - Express next middleware function for error handling.
 * @returns {void} Sends 200 with product details, 400 for invalid ID, or 404 if not found.
 */
const getProductById = async (req, res, next) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();

    if (!isUuid(product_id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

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
    next(err);
  }
};

/**
 * Updates an existing product by its ID.
 * - Validates UUID format of product_id.
 * - Ensures only the owner can update the product.
 * - Allows updating name, description, manufacturer, and quantity.
 * - Validates quantity to be non-negative.
 * - Updates last_updated timestamp automatically.
 *
 * @param {*} req - Express request object containing product_id in params and fields in body.
 * @param {*} res - Express response object used to send the response.
 * @param {*} next - Express next middleware function for error handling.
 * @returns {void} Sends 204 on success, 400 for invalid input, 403 if forbidden, or 404 if not found.
 */
const updateProduct = async (req, res, next) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();

    if (!isUuid(product_id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.owner_user_id !== req.user.id) {
      return res.status(403).json({ message: "Forbidden: Not the owner" });
    }

    const allowedFields = ["name", "description", "manufacturer", "quantity"];
    const requestFields = Object.keys(req.body);

    const invalidFields = requestFields.filter(
      (f) => !allowedFields.includes(f)
    );
    if (invalidFields.length > 0) {
      return res.status(400).json({ message: "Invalid fields in request body" });
    }

    if (req.body.quantity != null && req.body.quantity < 0) {
      return res.status(400).json({ message: "Quantity cannot be negative" });
    }

    let updatedFields = {};
    if (req.body.name) updatedFields.name = req.body.name;
    if (req.body.description) updatedFields.description = req.body.description;
    if (req.body.manufacturer) updatedFields.manufacturer =
      req.body.manufacturer;
    if (req.body.quantity != null) updatedFields.quantity = req.body.quantity;

    if (Object.keys(updatedFields).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updatedFields.date_last_updated = new Date();
    await product.update(updatedFields);

    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/**
 * Deletes a product by its ID.
 * - Validates UUID format of product_id.
 * - Ensures only the owner can delete the product.
 *
 * @param {*} req - Express request object containing product_id in params.
 * @param {*} res - Express response object used to send the response.
 * @param {*} next - Express next middleware function for error handling.
 * @returns {void} Sends 204 on success, 400 for invalid ID, 403 if forbidden, or 404 if not found.
 */
const deleteProduct = async (req, res, next) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();

    if (!isUuid(product_id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.owner_user_id !== req.user.id) {
      return res.status(403).json({ message: "Forbidden: Not the owner" });
    }

    await product.destroy();
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

module.exports = { addProduct, getProductById, updateProduct, deleteProduct };
