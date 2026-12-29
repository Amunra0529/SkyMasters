/**
 * ===================================================
 * Controlador: authController
 * Responsable Asignado: Jhon
 * Tareas:
 *  - Login y autenticación de administradores con bcrypt
 *  - Cierre de sesión seguro (Logout)
 *  - Configuración del sistema (Gestión de administradores y Respaldo SQL de la BD)
 *  - Jerarquía de roles (Superadmin vs Admin Operativo) y cambio de contraseñas
 * ===================================================
 */

const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { pool } = require('../config/db');

// Validaciones centralizadas en el servidor (nunca confiar solo en el frontend)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_LENGTH = 128;

// Hash ficticio válido (bcrypt cost 12) para igualar tiempos de respuesta cuando el correo no existe
const DUMMY_PASSWORD_HASH = '$2a$12$CwTycUXWue0Thq9StjUM0uJ8w5J0Z8g1T9E1u5l7j3k9m2n4p6r8q';

const isValidEmail = (value) => {
  if (typeof value !== 'string') return false;
  const clean = value.trim().toLowerCase();
  return clean.length > 0 && clean.length <= 150 && EMAIL_REGEX.test(clean);
};

const isStrongPassword = (password) => {
  if (typeof password !== 'string') return false;
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) return false;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigitOrSymbol = /[\d\W_]/.test(password);
  return hasLower && hasUpper && hasDigitOrSymbol;
};

// [Jhon] Renderizar formulario de login administrativo
const showLoginForm = async (req, res, next) => {
  try {
    // Si ya está autenticado, redirigir al panel
    if (req.session && req.session.user) {
      return res.redirect('/admin/dashboard');
    }

    // Cabeceras HTTP estrictas para evitar que el navegador guarde la página en su historial/caché/BFCache
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0, post-check=0, pre-check=0');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.set('X-Frame-Options', 'DENY');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    let errorMessage = null;
    let successMessage = null;

    if (req.query.error === 'invalid') {
      errorMessage = 'Credenciales inválidas. Por favor verifica tu correo y contraseña.';
    } else if (req.query.error === 'required') {
      errorMessage = 'Por favor ingresa tu correo electrónico y contraseña.';
    } else if (req.query.error && req.query.error !== 'unauthorized') {
      errorMessage = req.query.error;
    }

    if (req.query.success === 'logout') {
      successMessage = 'Has cerrado sesión correctamente. ¡Hasta pronto!';
    }

    res.render('admin/login', {
      title: 'Acceso Administrativo | SkyMaster Aviation',
      error: errorMessage,
      success: successMessage
    });
  } catch (error) {
    next(error);
  }
};

// [Jhon] Procesar inicio de sesión
const login = async (req, res, next) => {
  try {
    const rawEmail = typeof req.body.email === 'string' ? req.body.email : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const cleanEmail = rawEmail.trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).render('admin/login', {
        title: 'Acceso Administrativo | SkyMaster Aviation',
        error: 'Por favor ingresa tu correo y contraseña.',
        success: null,
        email: cleanEmail
      });
    }

    if (!isValidEmail(cleanEmail) || password.length > MAX_PASSWORD_LENGTH) {
      await AuditLog.logEvent({
        eventType: 'LOGIN_FAIL',
        email: cleanEmail,
        req,
        details: 'Formato inválido de correo o longitud de contraseña excedida'
      });
      return res.status(401).render('admin/login', {
        title: 'Acceso Administrativo | SkyMaster Aviation',
        error: 'Correo electrónico o contraseña incorrectos.',
        success: null,
        email: cleanEmail
      });
    }

    const user = await User.findByEmail(cleanEmail);

    if (!user) {
      // Ejecutar comparación ficticia para evitar enumeración por tiempo de respuesta
      await User.verifyPassword(password, DUMMY_PASSWORD_HASH).catch(() => false);
      await AuditLog.logEvent({
        eventType: 'LOGIN_FAIL',
        email: cleanEmail,
        req,
        details: 'Cuenta no encontrada'
      });
      return res.status(401).render('admin/login', {
        title: 'Acceso Administrativo | SkyMaster Aviation',
        error: 'Correo electrónico o contraseña incorrectos.',
        success: null,
        email: cleanEmail
      });
    }

    const isMatch = await User.verifyPassword(password, user.password);
    if (!isMatch) {
      await AuditLog.logEvent({
        eventType: 'LOGIN_FAIL',
        email: cleanEmail,
        userId: user.id,
        req,
        details: 'Contraseña incorrecta'
      });
      return res.status(401).render('admin/login', {
        title: 'Acceso Administrativo | SkyMaster Aviation',
        error: 'Correo electrónico o contraseña incorrectos.',
        success: null,
        email: cleanEmail
      });
    }

    // Regenerar ID de sesión tras login exitoso (prevención de Session Fixation)
    return req.session.regenerate(async (regenErr) => {
      if (regenErr) {
        console.error('Error al regenerar la sesión:', regenErr);
        return res.status(500).render('admin/login', {
          title: 'Acceso Administrativo | SkyMaster Aviation',
          error: 'Ocurrió un error en el servidor al intentar autenticar. Intente nuevamente.',
          success: null
        });
      }

      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role || 'admin'
      };
      req.session.lastActivity = Date.now();

      await AuditLog.logEvent({
        eventType: 'LOGIN_SUCCESS',
        email: user.email,
        userId: user.id,
        req,
        details: `Inicio de sesión exitoso (${user.role || 'admin'})`
      });

      return req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Error al guardar sesión:', saveErr);
        }
        return res.redirect('/admin/dashboard');
      });
    });
  } catch (error) {
    console.error('Error durante el inicio de sesión:', error);
    return res.status(500).render('admin/login', {
      title: 'Acceso Administrativo | SkyMaster Aviation',
      error: 'Ocurrió un error en el servidor al intentar autenticar. Intente nuevamente.',
      success: null
    });
  }
};

// [Jhon] Cerrar sesión
const logout = async (req, res, next) => {
  try {
    // Forzar cabeceras anti-caché estrictas para impedir recuperación por botón Atrás / BFCache
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0, post-check=0, pre-check=0');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.set('X-Frame-Options', 'DENY');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    // Indicación estándar para que navegadores modernos purguen datos de almacenamiento y caché de sesión
    res.set('Clear-Site-Data', '"cache", "cookies", "storage"');

    const sessionUser = req.session ? req.session.user : null;
    if (sessionUser) {
      await AuditLog.logEvent({
        eventType: 'LOGOUT',
        email: sessionUser.email,
        userId: sessionUser.id,
        req,
        details: 'Cierre de sesión'
      });
    }

    const clearSessionCookies = () => {
      res.clearCookie('connect.sid', { path: '/' });
      res.clearCookie('connect.sid');
    };

    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('Error al destruir sesión:', err);
        }
        clearSessionCookies();
        return res.redirect('/auth/login?success=logout');
      });
    } else {
      clearSessionCookies();
      return res.redirect('/auth/login?success=logout');
    }
  } catch (error) {
    next(error);
  }
};

// [Jhon] Mostrar panel de configuración y respaldos (Portal Admin)
const showConfiguration = async (req, res, next) => {
  try {
    // Protección de sesión directa para evitar acceso sin autenticación previa
    if (!req.session || !req.session.user) {
      return res.redirect('/auth/login');
    }

    // Cabeceras HTTP para impedir almacenamiento en caché o BFCache del navegador
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0, post-check=0, pre-check=0');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.set('X-Frame-Options', 'DENY');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    const admins = await User.getAllAdmins();

    let successMessage = null;
    let errorMessage = null;

    if (req.query.success === 'created') {
      successMessage = 'Nuevo administrador registrado exitosamente.';
    } else if (req.query.success === 'deleted') {
      successMessage = 'El administrador ha sido eliminado con éxito.';
    } else if (req.query.success === 'backup') {
      successMessage = 'Respaldo de base de datos generado con éxito.';
    } else if (req.query.success === 'password_changed') {
      successMessage = 'La contraseña ha sido actualizada con éxito.';
    }

    if (req.query.error === 'self_delete') {
      errorMessage = 'No puedes eliminar tu propia cuenta mientras estás en sesión activa.';
    } else if (req.query.error === 'last_admin') {
      errorMessage = 'No se puede eliminar el último administrador del sistema.';
    } else if (req.query.error === 'master_account') {
      errorMessage = 'La cuenta maestra Superadmin (admin@skymaster.com) es la llave de entrada del sistema y no puede ser eliminada.';
    } else if (req.query.error === 'forbidden_superadmin') {
      errorMessage = 'No tienes permisos para eliminar a un Super Administrador.';
    } else if (req.query.error === 'unauthorized_role') {
      errorMessage = 'Solo un Super Administrador tiene autorización para crear o asignar cuentas de rango Super Administrador.';
    } else if (req.query.error === 'password_mismatch') {
      errorMessage = 'Las contraseñas no coinciden. Por favor repita la contraseña correctamente.';
    } else if (req.query.error === 'password_short') {
      errorMessage = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    } else if (req.query.error === 'password_weak') {
      errorMessage = `La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres e incluir mayúscula, minúscula y número o símbolo.`;
    } else if (req.query.error === 'invalid_email') {
      errorMessage = 'El correo electrónico ingresado no tiene un formato válido.';
    } else if (req.query.error === 'invalid_name') {
      errorMessage = 'El nombre debe tener entre 2 y 100 caracteres.';
    } else if (req.query.error === 'exists') {
      errorMessage = 'Ya existe un administrador registrado con ese correo electrónico.';
    } else if (req.query.error === 'fields') {
      errorMessage = 'Todos los campos son obligatorios para crear un administrador.';
    } else if (req.query.error === 'pwd_fields') {
      errorMessage = 'Todos los campos son obligatorios para cambiar la contraseña.';
    } else if (req.query.error === 'pwd_mismatch') {
      errorMessage = 'La nueva contraseña y su repetición no coinciden.';
    } else if (req.query.error === 'pwd_length') {
      errorMessage = `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    } else if (req.query.error === 'pwd_weak') {
      errorMessage = `La nueva contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres e incluir mayúscula, minúscula y número o símbolo.`;
    } else if (req.query.error === 'pwd_user_not_found') {
      errorMessage = 'No se encontró ninguna cuenta registrada con ese usuario/correo.';
    } else if (req.query.error === 'pwd_incorrect') {
      errorMessage = 'La contraseña actual ingresada es incorrecta.';
    } else if (req.query.error === 'pwd_unauthorized') {
      errorMessage = 'No tienes autorización para cambiar la contraseña de otra cuenta administrativa.';
    }

    // Información dinámica del respaldo de la base de datos
    let backupInfo = {
      fileName: `skymaster_backup_${new Date().toISOString().slice(0, 10)}.sql`,
      date: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' + new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      size: '148.5 KB',
      tablesCount: 4
    };

    try {
      const dbName = process.env.DB_NAME || 'skymaster_db';
      const [sizeRows] = await pool.query(`
        SELECT 
          ROUND(SUM(data_length + index_length) / 1024, 1) AS size_kb,
          COUNT(*) as total_tables
        FROM information_schema.TABLES 
        WHERE table_schema = ?
      `, [dbName]);

      if (sizeRows && sizeRows[0] && sizeRows[0].size_kb) {
        backupInfo.size = `${sizeRows[0].size_kb} KB`;
        backupInfo.tablesCount = sizeRows[0].total_tables || 4;
      }
    } catch (dbErr) {
      // Fallback estético predeterminado si information_schema no está accesible
    }

    res.render('admin/configuracion', {
      title: 'Configuración & Seguridad | SkyMaster Admin',
      admins,
      currentAdmin: req.session ? req.session.user : null,
      backupInfo,
      error: errorMessage,
      success: successMessage
    });
  } catch (error) {
    next(error);
  }
};

// [Jhon] Crear nuevo administrador
const createAdmin = async (req, res, next) => {
  try {
    if (!req.session || !req.session.user) {
      return res.redirect('/auth/login');
    }

    const { name, email, password, confirmPassword, role } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.redirect('/admin/configuracion?error=fields');
    }

    const cleanName = String(name).trim();
    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.redirect('/admin/configuracion?error=invalid_name');
    }

    if (!isValidEmail(email)) {
      return res.redirect('/admin/configuracion?error=invalid_email');
    }

    if (password !== confirmPassword) {
      return res.redirect('/admin/configuracion?error=password_mismatch');
    }

    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      return res.redirect('/admin/configuracion?error=password_short');
    }

    if (!isStrongPassword(password)) {
      return res.redirect('/admin/configuracion?error=password_weak');
    }

    // Validar jerarquía de roles: solo el superadmin puede crear/asignar superadmins
    const isSuperAdmin = req.session.user.role === 'superadmin';
    let assignedRole = 'admin';

    if (role === 'superadmin') {
      if (!isSuperAdmin) {
        return res.redirect('/admin/configuracion?error=unauthorized_role');
      }
      assignedRole = 'superadmin';
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await User.findByEmail(cleanEmail);
    if (existing) {
      return res.redirect('/admin/configuracion?error=exists');
    }

    const newAdmin = await User.create({
      name: cleanName,
      email: cleanEmail,
      password,
      role: assignedRole
    });

    await AuditLog.logEvent({
      eventType: 'ADMIN_CREATED',
      email: req.session.user.email,
      userId: req.session.user.id,
      req,
      details: `Nuevo admin creado: ${cleanEmail} (${assignedRole}, id=${newAdmin.id})`
    });

    return res.redirect('/admin/configuracion?success=created');
  } catch (error) {
    console.error('Error al crear administrador:', error);
    next(error);
  }
};

// [Jhon] Eliminar administrador
const deleteAdmin = async (req, res, next) => {
  try {
    if (!req.session || !req.session.user) {
      return res.redirect('/auth/login');
    }

    const adminId = parseInt(req.params.id, 10);
    const currentUser = req.session.user;
    const currentUserId = currentUser ? currentUser.id : null;

    // Impedir auto-eliminación
    if (adminId === currentUserId) {
      return res.redirect('/admin/configuracion?error=self_delete');
    }

    // Obtener administrador objetivo y validar protecciones
    const targetUser = await User.findById(adminId);
    if (!targetUser) {
      return res.redirect('/admin/configuracion');
    }

    // 1. Proteger cuenta root/master (admin@skymaster.com): llave de entrada inmutable
    if (targetUser.email === 'admin@skymaster.com') {
      return res.redirect('/admin/configuracion?error=master_account');
    }

    // 2. Un admin operativo común NO puede eliminar a un Superadmin
    if (targetUser.role === 'superadmin' && currentUser.role !== 'superadmin') {
      return res.redirect('/admin/configuracion?error=forbidden_superadmin');
    }

    const admins = await User.getAllAdmins();
    if (admins.length <= 1) {
      return res.redirect('/admin/configuracion?error=last_admin');
    }

    await User.deleteById(adminId);
    await AuditLog.logEvent({
      eventType: 'ADMIN_DELETED',
      email: currentUser.email,
      userId: currentUser.id,
      req,
      details: `Admin eliminado: ${targetUser.email} (id=${adminId})`
    });
    return res.redirect('/admin/configuracion?success=deleted');
  } catch (error) {
    console.error('Error al eliminar administrador:', error);
    next(error);
  }
};

// [Jhon] Generar respaldo portable en archivo .sql (DDL + Inserts)
const backupDatabase = async (req, res, next) => {
  try {
    if (!req.session || !req.session.user) {
      return res.redirect('/auth/login');
    }
    const [tables] = await pool.query('SHOW TABLES');
    const dbName = process.env.DB_NAME || 'skymaster_db';

    let sqlDump = `-- ===================================================\n`;
    sqlDump += `-- SKYMASTER AVIATION SYSTEM - DATABASE BACKUP\n`;
    sqlDump += `-- Base de Datos: ${dbName}\n`;
    sqlDump += `-- Generado por: ${req.session && req.session.user ? req.session.user.name : 'Admin'}\n`;
    sqlDump += `-- Fecha: ${new Date().toISOString()}\n`;
    sqlDump += `-- ===================================================\n\n`;
    sqlDump += `SET FOREIGN_KEY_CHECKS=0;\n\n`;

    for (const row of tables) {
      const tableName = Object.values(row)[0];

      // DDL de la tabla
      const [createResult] = await pool.query(`SHOW CREATE TABLE \`${tableName}\``);
      const createTableSQL = createResult[0]['Create Table'];

      sqlDump += `-- --------------------------------------------------\n`;
      sqlDump += `-- Estructura para la tabla \`${tableName}\`\n`;
      sqlDump += `-- --------------------------------------------------\n`;
      sqlDump += `DROP TABLE IF EXISTS \`${tableName}\`;\n`;
      sqlDump += `${createTableSQL};\n\n`;

      // Datos de la tabla
      const [dataRows] = await pool.query(`SELECT * FROM \`${tableName}\``);
      if (dataRows.length > 0) {
        sqlDump += `-- Datos para la tabla \`${tableName}\`\n`;
        for (const dataRow of dataRows) {
          const keys = Object.keys(dataRow).map(k => `\`${k}\``).join(', ');
          const values = Object.values(dataRow).map(val => {
            if (val === null) return 'NULL';
            if (typeof val === 'number') return val;
            if (val instanceof Date) return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
            return `'${String(val).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
          }).join(', ');

          sqlDump += `INSERT INTO \`${tableName}\` (${keys}) VALUES (${values});\n`;
        }
        sqlDump += `\n`;
      }
    }

    sqlDump += `SET FOREIGN_KEY_CHECKS=1;\n`;
    sqlDump += `-- FIN DEL RESPALDO SKYMASTER\n`;

    const fileName = `skymaster_backup_${new Date().toISOString().slice(0, 10)}.sql`;

    await AuditLog.logEvent({
      eventType: 'BACKUP_DOWNLOADED',
      email: req.session.user.email,
      userId: req.session.user.id,
      req,
      details: `Respaldo SQL descargado: ${fileName} (${tables.length} tablas)`
    });

    res.setHeader('Content-Type', 'application/sql');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(sqlDump);
  } catch (error) {
    console.error('Error al generar respaldo de BD:', error);
    return res.status(500).send('Error al generar el respaldo de la base de datos: ' + error.message);
  }
};

// [Jhon] Cambiar contraseña de un administrador
const changePassword = async (req, res, next) => {
  try {
    if (!req.session || !req.session.user) {
      return res.redirect('/auth/login');
    }

    const { email, currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!email || !currentPassword || !newPassword || !confirmNewPassword) {
      return res.redirect('/admin/configuracion?error=pwd_fields');
    }

    if (newPassword !== confirmNewPassword) {
      return res.redirect('/admin/configuracion?error=pwd_mismatch');
    }

    if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
      return res.redirect('/admin/configuracion?error=pwd_length');
    }

    if (!isStrongPassword(newPassword)) {
      return res.redirect('/admin/configuracion?error=pwd_weak');
    }

    if (!isValidEmail(email)) {
      return res.redirect('/admin/configuracion?error=pwd_user_not_found');
    }

    const cleanEmail = email.trim().toLowerCase();
    const currentUser = req.session.user;

    // Solo un superadmin puede cambiar la contraseña de otra cuenta; un admin operativo solo puede cambiar la suya propia
    if (currentUser.role !== 'superadmin' && cleanEmail !== currentUser.email.toLowerCase()) {
      return res.redirect('/admin/configuracion?error=pwd_unauthorized');
    }

    const user = await User.findByEmail(cleanEmail);
    if (!user) {
      return res.redirect('/admin/configuracion?error=pwd_user_not_found');
    }

    // Verificar la contraseña actual
    const isMatch = await User.verifyPassword(currentPassword, user.password);
    if (!isMatch) {
      await AuditLog.logEvent({
        eventType: 'PASSWORD_CHANGE_FAIL',
        email: currentUser.email,
        userId: currentUser.id,
        req,
        details: `Contraseña actual incorrecta al cambiar clave de ${cleanEmail}`
      });
      return res.redirect('/admin/configuracion?error=pwd_incorrect');
    }

    // Actualizar la contraseña en la base de datos
    await User.updatePassword(user.id, newPassword);

    await AuditLog.logEvent({
      eventType: 'PASSWORD_CHANGED',
      email: currentUser.email,
      userId: currentUser.id,
      req,
      details: `Contraseña actualizada para ${cleanEmail}`
    });

    return res.redirect('/admin/configuracion?success=password_changed');
  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    next(error);
  }
};

module.exports = {
  showLoginForm,
  login,
  logout,
  showConfiguration,
  createAdmin,
  deleteAdmin,
  changePassword,
  backupDatabase
};
