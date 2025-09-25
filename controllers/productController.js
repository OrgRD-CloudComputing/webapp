const { Product } = require("../models");
const { validate: isUuid } = require("uuid");

// ============ ADD PRODUCT ============
const addProduct = async (req, res) => {
  try {
    const { name, description, sku, manufacturer, quantity } = req.body;

    // Validate required fields
    if (!name || !sku || !manufacturer || quantity == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Validate quantity
    if (quantity < 0) {
      return res.status(400).json({ message: "Quantity cannot be negative" });
    }

    // Check for duplicate SKU
    const existingProduct = await Product.findOne({ where: { sku } });
    if (existingProduct) {
      return res.status(400).json({ message: "Product with this SKU already exists" });
    }

    // Create product
    const newProduct = await Product.create({
      name,
      description,
      sku,
      manufacturer,
      quantity,
      owner_user_id: req.user.id, // from auth middleware
      date_added: new Date(),
      date_last_updated: new Date(),
    });

    // Return product (all safe fields)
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
    console.error("Error in addProduct:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// ============ GET PRODUCT BY ID ============
const getProductById = async (req, res) => {
  try {
    let { product_id } = req.params;

    // Trim whitespace/newlines
    product_id = product_id.trim();

    // Validate UUID format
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
    console.error("Error in getProductById:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// ============ UPDATE PRODUCT ============
const updateProduct = async (req, res) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();

    // Validate UUID
    if (!isUuid(product_id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check ownership
    if (product.owner_user_id !== req.user.id) {
      return res.status(403).json({ message: "Forbidden: Not the owner" });
    }

    // Allowed fields
    const allowedFields = ["name", "description", "manufacturer", "quantity"];
    const requestFields = Object.keys(req.body);

    // Reject disallowed fields
    const invalidFields = requestFields.filter(f => !allowedFields.includes(f));
    if (invalidFields.length > 0) {
      return res.status(400).json({ message: "Invalid fields in request body" });
    }

    // Reject negative quantity
    if (req.body.quantity != null && req.body.quantity < 0) {
      return res.status(400).json({ message: "Quantity cannot be negative" });
    }

    // Prepare updates
    let updatedFields = {};
    if (req.body.name) updatedFields.name = req.body.name;
    if (req.body.description) updatedFields.description = req.body.description;
    if (req.body.manufacturer) updatedFields.manufacturer = req.body.manufacturer;
    if (req.body.quantity != null) updatedFields.quantity = req.body.quantity;

    if (Object.keys(updatedFields).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updatedFields.date_last_updated = new Date();

    await product.update(updatedFields);

    // Requirement: 204 No Content
    return res.status(204).end();
  } catch (err) {
    console.error("Error in updateProduct:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
// ============ DELETE PRODUCT ============
const deleteProduct = async (req, res) => {
  try {
    let { product_id } = req.params;
    product_id = product_id.trim();

    // Validate UUID
    if (!isUuid(product_id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByPk(product_id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check ownership
    if (product.owner_user_id !== req.user.id) {
      return res.status(403).json({ message: "Forbidden: Not the owner" });
    }

    await product.destroy();

    return res.status(204).end(); // No Content
  } catch (err) {
    console.error("Error in deleteProduct:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = { addProduct, getProductById, updateProduct, deleteProduct };

