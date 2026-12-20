/**
 * ===================================================
 * Modelo: Charter
 * Responsable Asignado: Jesus
 * Descripción: Manejo de cotizaciones, vuelos y operaciones charters
 * ===================================================
 */

const { pool } = require('../config/db');

class Charter {
  /**
   * Obtener todas las solicitudes u operaciones de vuelos charter
   */
  static async getAllCharters() {
    try {
      const [rows] = await pool.query('SELECT * FROM charters ORDER BY created_at DESC, id DESC');
      return rows;
    } catch (error) {
      console.error('Error en Charter.getAllCharters:', error);
      throw error;
    }
  }

  /**
   * Obtener una operación charter por ID
   * @param {number|string} id 
   */
  static async getById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM charters WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    } catch (error) {
      console.error('Error en Charter.getById:', error);
      throw error;
    }
  }

  /**
   * Crear nueva solicitud de vuelo charter (Formulario Avanzado por pasos)
   * @param {Object} data 
   */
  static async createCharter(data) {
    try {
      const {
        tipo_solicitud,
        origen,
        destino,
        fecha_salida,
        hora_salida,
        fecha_regreso,
        hora_regreso,
        num_pasajeros,
        peso_lbs,
        volumen_m3,
        tamaño_max_m,
        info_adicional,
        nombre,
        compañia,
        pais,
        telefono,
        email
      } = data;

      const [result] = await pool.query(
        `INSERT INTO charters 
         (tipo_solicitud, origen, destino, fecha_salida, hora_salida, fecha_regreso, hora_regreso, num_pasajeros, peso_lbs, volumen_m3, tamaño_max_m, info_adicional, nombre, compañia, pais, telefono, email, estado) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tipo_solicitud,
          origen,
          destino,
          fecha_salida,
          hora_salida,
          fecha_regreso || null,
          hora_regreso || null,
          num_pasajeros || null,
          peso_lbs || null,
          volumen_m3 || null,
          tamaño_max_m || null,
          info_adicional || null,
          nombre,
          compañia || null,
          pais,
          telefono,
          email,
          'pendiente'
        ]
      );

      return { id: result.insertId, ...data, estado: 'pendiente' };
    } catch (error) {
      console.error('Error en Charter.createCharter:', error);
      throw error;
    }
  }

  /**
   * Actualizar estado o detalles de una operación charter
   * @param {number|string} id 
   * @param {string} estado ('pendiente', 'confirmado', 'en_vuelo', 'completado', 'cancelado')
   */
  static async updateStatus(id, estado) {
    try {
      await pool.query('UPDATE charters SET estado = ? WHERE id = ?', [estado, id]);
      return { id, estado };
    } catch (error) {
      console.error('Error en Charter.updateStatus:', error);
      throw error;
    }
  }
}

module.exports = Charter;
