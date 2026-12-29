/**
 * ===================================================
 * Rutas: salesRoutes
 * Responsable Asignado: Morao
 * Módulos: Venta de aeronaves, catálogo público y gestión de inventario
 * ===================================================
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const salesController = require('../controllers/salesController');
const { requireAuth } = require('../middlewares/authMiddleware');

// Asegurar existencia de directorios de almacenamiento
const uploadsDir = path.join(__dirname, '../../public/uploads');
const imgDir = path.join(__dirname, '../../public/img');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(imgDir)) {
  fs.mkdirSync(imgDir, { recursive: true });
}

// Configuración de Multer Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'log_books_file' || file.fieldname === 'damage_history_file') {
      cb(null, uploadsDir);
    } else {
      cb(null, imgDir);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const timestamp = Date.now();

    if (file.fieldname === 'log_books_file' || file.fieldname === 'damage_history_file') {
      const docType = file.fieldname.replace('_file', '');
      cb(null, `${docType}-${timestamp}${ext}`);
    } else {
      const codigoRaw = req.body.codigo_publico || req.body.part_number || req.body.modelo || 'ITEM';
      const cleanCodigo = codigoRaw.toString().trim().replace(/[^a-zA-Z0-9_-]/g, '_');
      let tipo = 'general';
      if (file.fieldname === 'fotos_interior') tipo = 'interior';
      else if (file.fieldname === 'fotos_exterior') tipo = 'exterior';
      else if (file.fieldname === 'fotos') tipo = 'pieza';

      cb(null, `${cleanCodigo}-${tipo}-${timestamp}${ext}`);
    }
  }
});

const ALLOWED_IMG_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMG_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_DOC_EXTS = new Set(['.pdf', '.zip', '.rar']);
const MAX_IMG_SIZE = 5 * 1024 * 1024;

function cleanupFiles(filesObj) {
  if (!filesObj) return;
  Object.values(filesObj).flat().forEach(f => {
    try {
      if (f && f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path);
    } catch (_) {}
  });
}

function hasValidImageSignature(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (bytesRead < 12) return false;
    const isJpg = buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47 &&
                  buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A;
    const isWebp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
    return isJpg || isPng || isWebp;
  } catch (_) {
    return false;
  }
}

function sendUploadError(req, res, message, fallbackPath = '/sales') {
  if (req.xhr || req.headers.accept?.includes('json')) {
    return res.status(400).json({ success: false, message });
  }
  const sep = fallbackPath.includes('?') ? '&' : '?';
  return res.redirect(`${fallbackPath}${sep}error=${encodeURIComponent(message)}`);
}

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.fieldname === 'log_books_file' || file.fieldname === 'damage_history_file') {
      if (!ALLOWED_DOC_EXTS.has(ext)) {
        return cb(new Error('Documento inválido: solo se permiten archivos PDF, ZIP o RAR.'));
      }
      return cb(null, true);
    }
    if (!ALLOWED_IMG_MIMES.has(file.mimetype) || !ALLOWED_IMG_EXTS.has(ext)) {
      return cb(new Error('Formato de imagen inválido: solo se permiten JPG, PNG o WEBP.'));
    }
    return cb(null, true);
  }
});

const uploadFields = upload.fields([
  { name: 'log_books_file', maxCount: 1 },
  { name: 'damage_history_file', maxCount: 1 },
  { name: 'fotos_interior', maxCount: 10 },
  { name: 'fotos_exterior', maxCount: 10 },
  { name: 'fotos', maxCount: 4 },
  { name: 'imagen', maxCount: 10 }
]);

function handleUpload(mode, fallbackPath) {
  return (req, res, next) => {
    uploadFields(req, res, (err) => {
      if (err) {
        cleanupFiles(req.files);
        const msg = err.code === 'LIMIT_FILE_SIZE'
          ? 'Uno de los archivos excede el tamaño máximo permitido.'
          : (err.message || 'Error al procesar archivos adjuntos.');
        return sendUploadError(req, res, msg, fallbackPath);
      }

      const files = req.files || {};
      const imgFields = ['fotos_interior', 'fotos_exterior', 'fotos', 'imagen'];
      const uploadedImgs = imgFields.flatMap(k => files[k] || []);

      for (const img of uploadedImgs) {
        if (img.size > MAX_IMG_SIZE) {
          cleanupFiles(files);
          return sendUploadError(req, res, 'Cada imagen debe pesar máximo 5 MB.', fallbackPath);
        }
        if (!hasValidImageSignature(img.path)) {
          cleanupFiles(files);
          return sendUploadError(req, res, 'Archivo de imagen corrupto o firma inválida (solo JPG, PNG, WEBP reales).', fallbackPath);
        }
      }

      if (mode === 'aircraft') {
        if (uploadedImgs.length < 2 || uploadedImgs.length > 10) {
          cleanupFiles(files);
          return sendUploadError(req, res, 'Las aeronaves requieren mínimo 2 y máximo 10 imágenes.', fallbackPath);
        }
      } else if (mode === 'part') {
        if (uploadedImgs.length < 1 || uploadedImgs.length > 4) {
          cleanupFiles(files);
          return sendUploadError(req, res, 'Los repuestos requieren mínimo 1 y máximo 4 imágenes.', fallbackPath);
        }
      } else if (mode === 'admin') {
        const tipo = (req.body.tipo || req.body.tipo_select || req.body.modalTipo || '').toLowerCase();
        const isPart = tipo === 'pieza' || tipo === 'part';
        const maxAllowed = isPart ? 4 : 10;
        if (uploadedImgs.length > maxAllowed) {
          cleanupFiles(files);
          return sendUploadError(req, res, `Máximo ${maxAllowed} imágenes permitidas para este tipo.`, fallbackPath);
        }
      }

      next();
    });
  };
}

// Rutas Públicas (Catálogo y Solicitudes)
router.get('/', salesController.showPublicCatalog);
router.get('/sales', salesController.showPublicCatalog);
router.get('/detalle/:id', salesController.getAircraftDetail);
router.post('/vender-aeronave', handleUpload('aircraft', '/sales'), salesController.createAircraft);
router.post('/vender-pieza', handleUpload('part', '/sales'), salesController.createPart);

// Rutas Administrativas (Gestión de Inventario — Protegidas con requireAuth)
router.get('/admin/inventario', requireAuth, salesController.showAdminInventory);
router.get('/admin/inventario/export/pdf', requireAuth, salesController.exportInventoryPDF);
router.get('/admin/inventario/export/piezas-pdf', requireAuth, salesController.exportPartsCatalogPDF);
router.get('/admin/inventario/:tipo/:id/ficha-pdf', requireAuth, salesController.exportFichaTecnicaPDF);
router.post('/admin/inventario', requireAuth, handleUpload('admin', '/admin/inventario'), salesController.createAdminItem);
router.post('/admin/inventario/guardar', requireAuth, handleUpload('admin', '/admin/inventario'), salesController.createAdminItem);
router.post('/admin/inventario/:id/edit', requireAuth, handleUpload('admin', '/admin/inventario'), salesController.updateAircraft);
router.post('/admin/inventario/:id/precio_publico', requireAuth, express.json(), express.urlencoded({ extended: true }), salesController.updatePrecioPublico);
router.post('/admin/inventario/:id/status', requireAuth, express.json(), express.urlencoded({ extended: true }), salesController.updateStatus);
router.post('/admin/inventario/:id/delete', requireAuth, express.json(), express.urlencoded({ extended: true }), salesController.deleteAircraft);

module.exports = router;


