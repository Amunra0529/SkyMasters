/**
 * ===================================================
 * Middleware de Autenticación y Control de Acceso
 * Responsable: Jhon (Autenticación y Seguridad)
 * ===================================================
 */

const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000; // 60 minutos de inactividad

/**
 * Aplica cabeceras estrictas anti-caché y de seguridad básica en rutas del módulo auth
 */
const applySecurityHeaders = (res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0, post-check=0, pre-check=0');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('Surrogate-Control', 'no-store');
  res.set('X-Frame-Options', 'DENY');
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
};

/**
 * Verifica que la sesión no haya superado el tiempo máximo de inactividad (60 min)
 */
const hasValidActivity = (req, res) => {
  if (!req.session || !req.session.user) {
    return false;
  }

  const now = Date.now();
  const lastActivity = req.session.lastActivity || now;
  if (now - lastActivity > INACTIVITY_TIMEOUT_MS) {
    req.session.destroy(() => { });
    res.clearCookie('connect.sid', { path: '/' });
    res.clearCookie('connect.sid');
    return false;
  }

  req.session.lastActivity = now;
  return true;
};

/**
 * Middleware para proteger rutas que requieren inicio de sesión activo
 */
const requireAuth = (req, res, next) => {
  // Cabeceras HTTP estrictas para forzar al navegador a no cachear páginas protegidas
  applySecurityHeaders(res);

  if (hasValidActivity(req, res)) {
    return next();
  }

  // Si la petición espera JSON, responder 401 en JSON
  if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
    return res.status(401).json({
      success: false,
      message: 'Sesión no válida o expirada. Por favor inicia sesión nuevamente.'
    });
  }

  // Redirige al login silenciosamente si no está autenticado
  return res.redirect('/auth/login');
};

/**
 * Middleware para verificar si el usuario tiene rol administrativo (admin o superadmin)
 */
const requireAdmin = (req, res, next) => {
  applySecurityHeaders(res);

  if (hasValidActivity(req, res) && (req.session.user.role === 'admin' || req.session.user.role === 'superadmin')) {
    return next();
  }

  if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
    return res.status(403).json({
      success: false,
      message: 'No tienes permisos de administrador para ejecutar esta acción.'
    });
  }

  return res.status(403).render('admin/login', {
    title: 'Acceso Denegado | SkyMaster Admin',
    error: 'No tienes permisos de administrador para acceder a este recurso.'
  });
};

/**
 * Middleware para verificar si el usuario tiene rol exclusivo de Super Administrador
 */
const requireSuperAdmin = (req, res, next) => {
  applySecurityHeaders(res);

  if (hasValidActivity(req, res) && req.session.user.role === 'superadmin') {
    return next();
  }

  if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado: se requieren privilegios exclusivos de Super Administrador.'
    });
  }

  return res.status(403).render('admin/login', {
    title: 'Acceso Restringido | SkyMaster Admin',
    error: 'Acceso denegado: se requieren privilegios exclusivos de Super Administrador.'
  });
};

module.exports = {
  requireAuth,
  requireAdmin,
  requireSuperAdmin
};
