const express = require("express");
const router = express.Router();
const basicAuth = require("../middleware/auth");
const upload = require("../middleware/upload");

const {
  uploadImage,
  deleteImage,
  getAllImages,
  getImageById,
} = require("../controllers/imageController");

console.log("imageRoutes file executed");

// ✅ Routes here are WITHOUT `/v1`
// because `app.js` already does app.use('/v1', imageRoutes)

// POST → Upload image
router.post("/product/:product_id/image", basicAuth, upload.single("image"), uploadImage);

// GET → All images for a product
router.get("/product/:product_id/image", basicAuth, getAllImages);

// GET → Single image details
router.get("/product/:product_id/image/:image_id", basicAuth, getImageById);

// DELETE → Delete image
router.delete("/product/:product_id/image/:image_id", basicAuth, deleteImage);

console.log("imageRoutes loaded");

module.exports = router;
