/**
 * ===================================================
 * Rutas: charterRoutes
 * Responsable Asignado: Jesus
 * Módulos: Alquiler, cotizaciones charter y operaciones de vuelos
 * ===================================================
 */

const express = require('express');
const router = express.Router();
const charterController = require('../controllers/charterController');
const { requireAuth } = require('../middlewares/authMiddleware');

// Rutas Públicas (Cotizador y Servicios Charter)
router.get('/', charterController.showPublicCharters);
router.post('/solicitar', charterController.requestCharter);

// Rutas Administrativas (Gestión de Operaciones Charters — Protegidas con requireAuth)
router.get('/admin/operaciones', requireAuth, charterController.showAdminOperations);
router.get('/admin/operaciones/pdf', requireAuth, charterController.exportOperationsPDF);
router.get('/admin/operaciones/:id/pdf', requireAuth, charterController.exportFlightDetailPDF);
router.post('/admin/operaciones/:id/status', requireAuth, charterController.updateFlightStatus);

module.exports = router;
