/**
 * ===================================================
 * Modelo: AuditLog
 * Responsable Asignado: Jhon (Autenticación y Seguridad)
 * Descripción: Registro de auditoría de accesos y eventos de seguridad
 * ===================================================
 */

const { pool } = require('../config/db');

class AuditLog {
  /**
   * Inicializar tabla de auditoría si no existe
   */
  static async initTable() {
    try {
      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS audit_logs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          event_type VARCHAR(40) NOT NULL,
          email VARCHAR(150) DEFAULT NULL,
          user_id INT DEFAULT NULL,
          ip_address VARCHAR(64) DEFAULT NULL,
          user_agent VARCHAR(255) DEFAULT NULL,
          details VARCHAR(255) DEFAULT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_event_created (event_type, created_at),
          INDEX idx_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `;
      await pool.query(createTableSQL);
    } catch (error) {
      console.error('Error en AuditLog.initTable:', error.message);
    }
  }

  /**
   * Extraer IP real del cliente de forma segura
   * @param {import('express').Request} req
   */
  static getClientIp(req) {
    if (!req) return 'unknown';
    const rawIp = req.ip || (req.connection && req.connection.remoteAddress) || 'unknown';
    return String(rawIp).slice(0, 64);
  }

  /**
   * Registrar un evento de seguridad (no bloquea el flujo principal si falla)
   */
  static async logEvent({ eventType, email = null, userId = null, req = null, details = null }) {
    try {
      await this.initTable();
      const ipAddress = this.getClientIp(req);
      const userAgent = req && req.headers && req.headers['user-agent']
        ? String(req.headers['user-agent']).slice(0, 255)
        : null;
      const safeEmail = email ? String(email).trim().toLowerCase().slice(0, 150) : null;
      const safeDetails = details ? String(details).slice(0, 255) : null;

      await pool.query(
        'INSERT INTO audit_logs (event_type, email, user_id, ip_address, user_agent, details) VALUES (?, ?, ?, ?, ?, ?)',
        [String(eventType).slice(0, 40), safeEmail, userId, ipAddress, userAgent, safeDetails]
      );
    } catch (error) {
      console.error('Error en AuditLog.logEvent:', error.message);
    }
  }

  /**
   * Obtener los eventos de auditoría más recientes
   * @param {number} limit
   */
  static async getRecent(limit = 20) {
    try {
      await this.initTable();
      const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
      const [rows] = await pool.query(
        'SELECT id, event_type, email, user_id, ip_address, details, created_at FROM audit_logs ORDER BY created_at DESC LIMIT ?',
        [safeLimit]
      );
      return rows;
    } catch (error) {
      console.error('Error en AuditLog.getRecent:', error.message);
      return [];
    }
  }
}

module.exports = AuditLog;
