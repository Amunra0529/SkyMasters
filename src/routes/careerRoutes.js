/**
 * ===================================================
 * Rutas: careerRoutes
 * Responsable Asignado: Osuna
 * Módulos: Bolsa de trabajo para postulantes y gestión de candidatos
 * ===================================================
 */

const express = require('express');
const router = express.Router();
const careerController = require('../controllers/careerController');
const { requireAuth } = require('../middlewares/authMiddleware');

// Rutas Públicas (Bolsa de trabajo y postulación)
router.get('/', careerController.showPublicCareers);
router.post('/postular', careerController.submitApplication);

// Rutas Administrativas (Gestión de Candidatos y CVs — Protegidas con requireAuth)
router.get('/view-cv', requireAuth, careerController.viewCv);
router.get('/admin/candidatos', requireAuth, careerController.showAdminCandidates);
router.get('/admin/candidatos/pdf', requireAuth, careerController.exportCandidatesPdf);
router.get('/admin/candidatos/:id/pdf', requireAuth, careerController.exportCandidateDetailPdf);
router.post('/admin/candidatos/:id/status', requireAuth, careerController.updateCandidateStatus);
router.post('/admin/candidatos/add', requireAuth, careerController.addCandidate);
router.post('/admin/candidatos/:id/edit', requireAuth, careerController.editCandidate);
router.post('/admin/candidatos/:id/delete', requireAuth, careerController.deleteCandidate);

module.exports = router;
