const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Supported upload types and subdirectories
const ALLOWED_TYPES = ['products', 'categories', 'banners'];

// Safe storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let type = req.query.type || req.body.type || 'products';
    if (!ALLOWED_TYPES.includes(type)) {
      type = 'products';
    }
    const targetDir = path.join(__dirname, `../../uploads/${type}`);
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.png';
    const randomHex = crypto.randomBytes(8).toString('hex');
    const filename = `${Date.now()}-${randomHex}${safeExt}`;
    cb(null, filename);
  }
});

// File filter checking extensions and mime types
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];

  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext) || !allowedMimes.includes(file.mimetype)) {
    return cb(new Error('শুধুমাত্র JPG, JPEG, PNG এবং WebP ফরম্যাটের ছবি আপলোড করা যাবে।'), false);
  }

  cb(null, true);
};

// Validate binary file signatures (Magic numbers) to prevent masked executables
const validateMagicBytes = (filePath) => {
  try {
    const buffer = Buffer.alloc(12);
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, 12, 0);
    fs.closeSync(fd);

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return true;
    }
    // WebP: RIFF ... WEBP
    if (
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return true;
    }

    return false;
  } catch (err) {
    return false;
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB max
  }
});

module.exports = {
  upload,
  validateMagicBytes
};
