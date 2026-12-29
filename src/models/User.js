/**
 * ===================================================
 * Modelo: User
 * Responsable Asignado: Jhon
 * Descripción: Manejo de usuarios, administradores y autenticación
 * ===================================================
 */

const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');

const BCRYPT_SALT_ROUNDS = 12;

class User {
  /**
   * Inicializar tabla de usuarios e insertar administrador inicial si no existe ninguno
   */
  static async initTable() {
    try {
      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          email VARCHAR(150) NOT NULL UNIQUE,
          password VARCHAR(255) NOT NULL,
          role VARCHAR(50) DEFAULT 'admin',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `;
      await pool.query(createTableSQL);

      // Verificar si hay al menos un usuario
      const [rows] = await pool.query('SELECT COUNT(*) as total FROM users');
      if (rows[0].total === 0) {
        const defaultPassword = process.env.INITIAL_ADMIN_PASSWORD || 'admin123';
        const defaultPasswordHash = await bcrypt.hash(defaultPassword, BCRYPT_SALT_ROUNDS);
        await pool.query(
          'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
          ['Super Administrador Master', 'admin@skymaster.com', defaultPasswordHash, 'superadmin']
        );
        console.log('✈️ [User Model] Usuario administrador inicial creado: admin@skymaster.com');
      } else {
        // Asegurar que la cuenta master 'admin@skymaster.com' posea siempre rango superadmin
        await pool.query("UPDATE users SET role = 'superadmin' WHERE email = 'admin@skymaster.com' AND role != 'superadmin'");
      }
    } catch (error) {
      console.error('Error en User.initTable:', error.message);
    }
  }

  /**
   * Buscar usuario por correo electrónico
   * @param {string} email 
   */
  static async findByEmail(email) {
    try {
      await this.initTable();
      const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
      return rows[0] || null;
    } catch (error) {
      console.error('Error en User.findByEmail:', error);
      throw error;
    }
  }

  /**
   * Buscar usuario por ID
   * @param {number|string} id 
   */
  static async findById(id) {
    try {
      await this.initTable();
      const [rows] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    } catch (error) {
      console.error('Error en User.findById:', error);
      throw error;
    }
  }

  /**
   * Comparar contraseña en texto plano contra el hash almacenado
   * @param {string} plainPassword 
   * @param {string} hashedPassword 
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Crear un nuevo usuario / administrador
   * @param {Object} userData { name, email, password, role }
   */
  static async create({ name, email, password, role = 'admin' }) {
    try {
      await this.initTable();
      const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
      const [result] = await pool.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, hashedPassword, role]
      );
      return { id: result.insertId, name, email, role };
    } catch (error) {
      console.error('Error en User.create:', error);
      throw error;
    }
  }

  /**
   * Listar todos los administradores (para módulo de configuración de Jhon)
   */
  static async getAllAdmins() {
    try {
      await this.initTable();
      const [rows] = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
      return rows;
    } catch (error) {
      console.error('Error en User.getAllAdmins:', error);
      throw error;
    }
  }

  /**
   * Actualizar contraseña de un usuario
   * @param {number|string} id 
   * @param {string} newPassword 
   */
  static async updatePassword(id, newPassword) {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
      const [result] = await pool.query(
        'UPDATE users SET password = ? WHERE id = ?',
        [hashedPassword, id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error en User.updatePassword:', error);
      throw error;
    }
  }

  /**
   * Eliminar un administrador por ID
   * @param {number|string} id 
   */
  static async deleteById(id) {
    try {
      const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error en User.deleteById:', error);
      throw error;
    }
  }
}

module.exports = User;
