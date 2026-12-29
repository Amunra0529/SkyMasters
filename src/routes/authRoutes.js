/**
 * ===================================================
 * Rutas: authRoutes
 * Responsable Asignado: Jhon
 * Módulos: Autenticación, Login, Logout y Configuración
 * ===================================================
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middlewares/authMiddleware');
const AuditLog = require('../models/AuditLog');

// Limitación de tasa en login (sin dependencias externas):
// máximo 5 intentos fallidos cada 5 minutos por IP
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;
const loginAttempts = new Map();

// Limpieza periódica de entradas vencidas para evitar crecimiento en memoria
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of loginAttempts.entries()) {
    if (now >= record.resetAt) {
      loginAttempts.delete(ip);
    }
  }
}, LOGIN_WINDOW_MS);
if (cleanupTimer.unref) {
  cleanupTimer.unref();
}

const loginLimiter = async (req, res, next) => {
  const ip = AuditLog.getClientIp(req);
  const now = Date.now();
  let record = loginAttempts.get(ip);

  if (record && now >= record.resetAt) {
    loginAttempts.delete(ip);
    record = undefined;
  }

  if (record && record.count >= LOGIN_MAX_FAILURES) {
    const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    res.set('Retry-After', String(retryAfterSec));
    const attemptedEmail = req.body && req.body.email ? String(req.body.email).trim().toLowerCase() : null;
    await AuditLog.logEvent({
      eventType: 'LOGIN_RATE_LIMITED',
      email: attemptedEmail,
      req,
      details: 'Demasiados intentos fallidos desde esta IP (bloqueo temporal 5 min)'
    });
    return res.status(429).render('admin/login', {
      title: 'Acceso Administrativo | SkyMaster Aviation',
      error: 'Demasiados intentos fallidos. Por seguridad, espera 5 minutos antes de volver a intentarlo.',
      success: null,
      email: attemptedEmail || ''
    });
  }

  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 400) {
      loginAttempts.delete(ip);
      return;
    }
    if (res.statusCode === 401) {
      const current = loginAttempts.get(ip);
      const ts = Date.now();
      if (!current || ts >= current.resetAt) {
        loginAttempts.set(ip, { count: 1, resetAt: ts + LOGIN_WINDOW_MS });
      } else {
        current.count += 1;
      }
    }
  });

  return next();
};

// Rutas de inicio y cierre de sesión
router.get('/login', authController.showLoginForm);
router.post('/login', loginLimiter, authController.login);
router.get('/logout', authController.logout);

// Rutas de configuración, administración de usuarios y respaldos (Portal Admin)
// Tanto admin como superadmin pueden descargar respaldos SQL (requireAuth)
router.get('/configuracion', requireAuth, authController.showConfiguration);
router.post('/configuracion/admin', requireAuth, authController.createAdmin);
router.post('/configuracion/admin/:id/delete', requireAuth, authController.deleteAdmin);
router.post('/configuracion/change-password', requireAuth, authController.changePassword);
router.get('/configuracion/backup', requireAuth, authController.backupDatabase);
router.post('/configuracion/backup', requireAuth, authController.backupDatabase);

module.exports = router;

