const express = require("express");
const { addProduct, getProductById, updateProduct, deleteProduct } = require("../controllers/productController");
const basicAuth = require("../middleware/auth");

const router = express.Router();

console.log("productRoutes file executed");

// Add Product → requires auth
router.post("/product", basicAuth, addProduct);

// Public GET product by ID
router.get("/product/:product_id", getProductById);

// PUT or PATCH → requires auth + ownership
router.put("/product/:product_id", basicAuth, updateProduct);
router.patch("/product/:product_id", basicAuth, updateProduct);

// Delete Product → requires auth + ownership
router.delete("/product/:product_id", basicAuth, deleteProduct);

console.log("productRoutes loaded");

module.exports = router;
