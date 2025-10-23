// middleware/upload.js
'use strict';

const multer = require('multer');

// Store files in memory buffer for direct S3 upload
const storage = multer.memoryStorage();

// Allow only jpeg/jpg/png
const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Unsupported file type. Only JPEG, JPG, and PNG allowed.'), false);
  }
};

// Limit size to ~5 MB for safety
const limits = { fileSize: 5 * 1024 * 1024 };

const upload = multer({ storage, fileFilter, limits });

module.exports = upload;
