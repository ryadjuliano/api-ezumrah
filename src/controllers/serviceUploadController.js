const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for service photo uploads
const storage = multer.diskStorage({
  destination(req, file, cb) {
    const uploadDir = path.join(__dirname, '../../uploads/services');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'service-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter(req, file, cb) {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only JPEG and PNG image files are allowed!'));
  },
}).array('photos', 10); // up to 10 photos

const serviceUploadController = {
  uploadPhotos(req, res) {
    upload(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || 'Failed to upload photos',
        });
      }

      const files = req.files || [];
      const photos = files.map((file) => `/uploads/services/${file.filename}`);

      return res.json({
        success: true,
        message: 'Photos uploaded successfully',
        data: {
          photos,
        },
      });
    });
  },
};

module.exports = serviceUploadController;

