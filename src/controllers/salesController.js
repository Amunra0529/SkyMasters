/**
 * ===================================================
 * Controlador: salesController
 * Responsable Asignado: Morao
 * Tareas:
 *  - Portal Público: Catálogo de venta de aeronaves y piezas aeronáuticas (sales.ejs)
 *  - Portal Admin: Gestión de inventario (admin/inventario.ejs)
 *  - CRUD de inventario (Crear, editar, eliminar aeronaves y repuestos)
 * ===================================================
 */

const fs = require('fs');
const Aircraft = require('../models/Aircraft');

const VALID_ESTADOS = new Set(['En Espera', 'En Venta', 'Vendido']);
const CURRENT_YEAR = new Date().getFullYear() + 1;

function cleanupFiles(filesObj) {
  if (!filesObj) return;
  Object.values(filesObj).flat().forEach(f => {
    try {
      if (f && f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path);
    } catch (_) {}
  });
}

function sanitizeText(val, maxLen = 200) {
  if (val === undefined || val === null) return '';
  return String(val)
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .trim()
    .slice(0, maxLen);
}

function parseStrictNumber(val, { min = 0, max = 999999999999, integer = false, stripCommas = false } = {}) {
  if (val === undefined || val === null) return null;
  let str = String(val).trim();
  if (stripCommas) str = str.replace(/,/g, '');
  if (!str || /[eE+\-]/.test(str)) return null;
  const regex = integer ? /^\d+$/ : /^\d+(\.\d{1,4})?$/;
  if (!regex.test(str)) return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

function sanitizePhone(val) {
  if (val === undefined || val === null) return null;
  const cleaned = String(val).trim().replace(/\s+/g, ' ');
  if (!/^\+?\d[\d\s]{6,19}$/.test(cleaned)) return null;
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return cleaned;
}

function sanitizeEmail(val) {
  if (val === undefined || val === null) return null;
  const cleaned = sanitizeText(val, 100).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) return null;
  return cleaned;
}

function respondError(req, res, message, redirectBase = '/sales') {
  cleanupFiles(req.files);
  if (req.xhr || req.headers.accept?.includes('json')) {
    return res.status(400).json({ success: false, message });
  }
  const sep = redirectBase.includes('?') ? '&' : '?';
  return res.redirect(`${redirectBase}${sep}error=${encodeURIComponent(message)}`);
}

// [Morao] Mostrar catálogo público de aeronaves y piezas (estado = 'En Venta')
const showPublicCatalog = async (req, res, next) => {
  try {
    const aircrafts = await Aircraft.getPublicCatalog();

    res.render('sales', {
      title: 'Venta de Aeronaves y Piezas | SkyMaster',
      aircrafts: aircrafts || []
    });
  } catch (error) {
    console.error('Error en showPublicCatalog:', error);
    next(error);
  }
};

// [Morao] Ver detalle de una aeronave específica
const getAircraftDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const aircraft = await Aircraft.getById(id);
    if (!aircraft) {
      return res.status(404).render('404', { title: 'Aeronave No Encontrada | SkyMaster' });
    }
    res.json({ success: true, data: aircraft });
  } catch (error) {
    next(error);
  }
};

// [Morao] Mostrar vista administrativa del inventario
const showAdminInventory = async (req, res, next) => {
  try {
    const inventory = await Aircraft.getAllForAdmin();

    res.render('admin/inventario', {
      title: 'Manejo de Inventario | SkyMaster Admin',
      inventory: inventory || []
    });
  } catch (error) {
    console.error('Error en showAdminInventory:', error);
    next(error);
  }
};

// [Morao] Registrar nueva aeronave solicitada desde cliente público
const createAircraft = async (req, res, next) => {
  try {
    const anio = parseStrictNumber(req.body.anio_fabricacion, { min: 1950, max: CURRENT_YEAR, integer: true });
    const horasTotales = parseStrictNumber(req.body.horas_totales, { min: 0, max: 150000.9 });
    const horasMotores = parseStrictNumber(req.body.horas_motores, { min: 0, max: 150000.9 });
    const horasTurbinas = parseStrictNumber(req.body.horas_turbinas, { min: 0, max: 150000.9 });
    const precioInterno = parseStrictNumber(req.body.precio_interno, { min: 1, max: 999999999.99, stripCommas: true });
    const ubicacion = sanitizeText(req.body.ubicacion_residencia, 120);
    const nombre = sanitizeText(req.body.vendedor_nombre, 40);
    const apellido = sanitizeText(req.body.vendedor_apellido, 40);
    const telefono = sanitizePhone(req.body.vendedor_telefono);
    const correo = sanitizeEmail(req.body.vendedor_correo);

    if (!anio || horasTotales === null || horasMotores === null || horasTurbinas === null || !precioInterno) {
      return respondError(req, res, 'Verifique los campos numéricos de la aeronave (año, horas y precio válidos, sin negativos ni letras).', '/sales');
    }
    if (ubicacion.length < 2 || nombre.length < 2 || apellido.length < 2 || !telefono || !correo) {
      return respondError(req, res, 'Verifique los datos de ubicación, nombre, apellido, teléfono y correo electrónico.', '/sales');
    }

    const cleanBody = {
      ...req.body,
      anio_fabricacion: anio,
      horas_totales: horasTotales,
      horas_motores: horasMotores,
      horas_turbinas: horasTurbinas,
      precio_interno: precioInterno,
      ubicacion_residencia: ubicacion,
      vendedor_nombre: nombre,
      vendedor_apellido: apellido,
      vendedor_telefono: telefono,
      vendedor_correo: correo,
      estado: 'En Espera'
    };

    await Aircraft.createAeronaveTransaction(cleanBody, req.files);
    res.redirect('/sales?success=1');
  } catch (error) {
    console.error('Error en createAircraft:', error);
    cleanupFiles(req.files);
    next(error);
  }
};

// [Morao] Registrar nueva pieza solicitada desde cliente público
const createPart = async (req, res, next) => {
  try {
    const partNumber = sanitizeText(req.body.part_number, 30);
    const descripcion = sanitizeText(req.body.descripcion, 500);
    const precioInterno = parseStrictNumber(req.body.precio || req.body.precio_interno, { min: 1, max: 999999999.99, stripCommas: true });
    const nombre = sanitizeText(req.body.vendedor_nombre, 40);
    const apellido = sanitizeText(req.body.vendedor_apellido, 40);
    const telefono = sanitizePhone(req.body.vendedor_telefono);
    const correo = sanitizeEmail(req.body.vendedor_correo);

    if (partNumber.length < 2 || descripcion.length < 5 || !precioInterno) {
      return respondError(req, res, 'Verifique el Part Number, descripción (mín. 5 caracteres) y precio válido.', '/sales');
    }
    if (nombre.length < 2 || apellido.length < 2 || !telefono || !correo) {
      return respondError(req, res, 'Verifique los datos de contacto del vendedor (nombre, apellido, teléfono y correo).', '/sales');
    }

    const cleanBody = {
      ...req.body,
      part_number: partNumber,
      descripcion,
      precio: precioInterno,
      precio_interno: precioInterno,
      vendedor_nombre: nombre,
      vendedor_apellido: apellido,
      vendedor_telefono: telefono,
      vendedor_correo: correo,
      estado: 'En Espera'
    };

    await Aircraft.createPiezaTransaction(cleanBody, req.files);
    res.redirect('/sales?success=1');
  } catch (error) {
    console.error('Error en createPart:', error);
    cleanupFiles(req.files);
    next(error);
  }
};

// [Morao] Registrar item desde Admin (Aeronave o Pieza)
const createAdminItem = async (req, res, next) => {
  try {
    const tipo = sanitizeText(req.body.tipo || req.body.tipo_select || req.body.modalTipo, 20).toLowerCase();
    const isPart = tipo === 'pieza' || tipo === 'part';

    const precioInt = parseStrictNumber(req.body.precio_interno, { min: 0, max: 999999999.99, stripCommas: true });
    const rawPub = req.body.precio_publico !== undefined && String(req.body.precio_publico).trim() !== ''
      ? parseStrictNumber(req.body.precio_publico, { min: 0, max: 999999999.99, stripCommas: true })
      : null;

    if (precioInt === null || (req.body.precio_publico && String(req.body.precio_publico).trim() !== '' && rawPub === null)) {
      return respondError(req, res, 'Precios inválidos: ingrese solo montos numéricos positivos.', '/admin/inventario');
    }

    let estado = VALID_ESTADOS.has(req.body.estado) ? req.body.estado : 'En Espera';
    if (estado === 'En Venta' && (!rawPub || rawPub <= 0)) {
      estado = 'En Espera';
    }

    const cleanBody = {
      ...req.body,
      codigo_publico: sanitizeText(req.body.modelo || req.body.codigo_publico, 100),
      modelo: sanitizeText(req.body.modelo, 100),
      part_number: sanitizeText(req.body.part_number, 30),
      descripcion: sanitizeText(req.body.descripcion, 500),
      ubicacion: sanitizeText(req.body.ubicacion || req.body.ubicacion_residencia, 120),
      ubicacion_residencia: sanitizeText(req.body.ubicacion || req.body.ubicacion_residencia, 120),
      vendedor_nombre: sanitizeText(req.body.vendedor_nombre, 40),
      vendedor_apellido: sanitizeText(req.body.vendedor_apellido, 40),
      vendedor_telefono: sanitizePhone(req.body.vendedor_telefono) || sanitizeText(req.body.vendedor_telefono, 20),
      vendedor_correo: sanitizeEmail(req.body.vendedor_correo) || sanitizeText(req.body.vendedor_correo, 100),
      horas_motores: sanitizeText(req.body.horas_motores, 8),
      horas_turbinas: sanitizeText(req.body.horas_turbinas, 8),
      precio_interno: precioInt,
      precio_publico: rawPub,
      estado
    };

    if (!isPart) {
      if (req.body.anio !== undefined && String(req.body.anio).trim() !== '') {
        const anio = parseStrictNumber(req.body.anio, { min: 1950, max: CURRENT_YEAR, integer: true });
        if (anio === null) return respondError(req, res, 'Año de fabricación inválido.', '/admin/inventario');
        cleanBody.anio = anio;
      }
      if (req.body.horas_vuelo !== undefined && String(req.body.horas_vuelo).trim() !== '') {
        const horas = parseStrictNumber(req.body.horas_vuelo, { min: 0, max: 150000.9 });
        if (horas === null) return respondError(req, res, 'Horas totales inválidas.', '/admin/inventario');
        cleanBody.horas_vuelo = horas;
      }
      await Aircraft.createAeronaveTransaction(cleanBody, req.files);
    } else {
      if (!cleanBody.part_number) return respondError(req, res, 'El Part Number es obligatorio.', '/admin/inventario');
      await Aircraft.createPiezaTransaction(cleanBody, req.files);
    }
    res.redirect('/admin/inventario');
  } catch (error) {
    console.error('Error en createAdminItem:', error);
    cleanupFiles(req.files);
    next(error);
  }
};

// [Morao] Actualizar datos de aeronave o pieza
const updateAircraft = async (req, res, next) => {
  try {
    const id = parseStrictNumber(req.params.id, { min: 1, integer: true });
    if (!id) return respondError(req, res, 'ID de registro inválido.', '/admin/inventario');

    const precioInt = parseStrictNumber(req.body.precio_interno, { min: 0, max: 999999999.99, stripCommas: true });
    const rawPub = req.body.precio_publico !== undefined && String(req.body.precio_publico).trim() !== ''
      ? parseStrictNumber(req.body.precio_publico, { min: 0, max: 999999999.99, stripCommas: true })
      : null;

    if (precioInt === null || (req.body.precio_publico && String(req.body.precio_publico).trim() !== '' && rawPub === null)) {
      return respondError(req, res, 'Precios inválidos: ingrese solo montos numéricos positivos.', '/admin/inventario');
    }

    let estado = VALID_ESTADOS.has(req.body.estado) ? req.body.estado : 'En Espera';
    if (estado === 'En Venta' && (!rawPub || rawPub <= 0)) {
      estado = 'En Espera';
    }

    const cleanBody = {
      ...req.body,
      modelo: sanitizeText(req.body.modelo, 100),
      codigo_publico: sanitizeText(req.body.codigo_publico || req.body.modelo, 100),
      part_number: sanitizeText(req.body.part_number, 30),
      descripcion: sanitizeText(req.body.descripcion, 500),
      ubicacion: sanitizeText(req.body.ubicacion || req.body.ubicacion_residencia, 120),
      vendedor_nombre: sanitizeText(req.body.vendedor_nombre, 40),
      vendedor_apellido: sanitizeText(req.body.vendedor_apellido, 40),
      vendedor_telefono: sanitizePhone(req.body.vendedor_telefono) || sanitizeText(req.body.vendedor_telefono, 20),
      vendedor_correo: sanitizeEmail(req.body.vendedor_correo) || sanitizeText(req.body.vendedor_correo, 100),
      horas_motores: sanitizeText(req.body.horas_motores, 8),
      horas_turbinas: sanitizeText(req.body.horas_turbinas, 8),
      precio_interno: precioInt,
      precio_publico: rawPub,
      estado
    };

    if (req.body.anio !== undefined && String(req.body.anio).trim() !== '') {
      const anio = parseStrictNumber(req.body.anio, { min: 1950, max: CURRENT_YEAR, integer: true });
      if (anio === null) return respondError(req, res, 'Año de fabricación inválido.', '/admin/inventario');
      cleanBody.anio = anio;
    }
    if (req.body.horas_vuelo !== undefined && String(req.body.horas_vuelo).trim() !== '') {
      const horas = parseStrictNumber(req.body.horas_vuelo, { min: 0, max: 150000.9 });
      if (horas === null) return respondError(req, res, 'Horas totales inválidas.', '/admin/inventario');
      cleanBody.horas_vuelo = horas;
    }

    await Aircraft.updateItem(id, cleanBody, req.files);
    res.redirect('/admin/inventario');
  } catch (error) {
    console.error('Error en updateAircraft:', error);
    cleanupFiles(req.files);
    next(error);
  }
};

// [Morao] Actualizar precio público asignado por Administrador
const updatePrecioPublico = async (req, res, next) => {
  try {
    const id = parseStrictNumber(req.params.id, { min: 1, integer: true });
    if (!id) return respondError(req, res, 'ID inválido.', '/admin/inventario');

    const { tipo, precio_publico } = req.body;
    let parsedPrice = null;
    if (precio_publico !== null && precio_publico !== undefined && String(precio_publico).trim() !== '') {
      parsedPrice = parseStrictNumber(precio_publico, { min: 0, max: 999999999.99, stripCommas: true });
      if (parsedPrice === null) {
        return respondError(req, res, 'Precio público inválido: solo se permiten números positivos.', '/admin/inventario');
      }
    }

    await Aircraft.updatePrecioPublico(tipo, id, parsedPrice);
    if (req.xhr || req.headers.accept?.includes('json')) {
      return res.json({ success: true, message: 'Precio público actualizado correctamente' });
    }
    res.redirect('/admin/inventario');
  } catch (error) {
    console.error('Error en updatePrecioPublico:', error);
    if (req.xhr || req.headers.accept?.includes('json')) {
      return res.status(400).json({ success: false, message: error.message || 'Error al actualizar precio público' });
    }
    next(error);
  }
};

// [Morao] Actualizar estado comercial (En Espera, En Venta, Vendido) con validación estricta
const updateStatus = async (req, res, next) => {
  try {
    const id = parseStrictNumber(req.params.id, { min: 1, integer: true });
    if (!id) return respondError(req, res, 'ID inválido.', '/admin/inventario');

    const { tipo, estado } = req.body;
    if (!VALID_ESTADOS.has(estado)) {
      return respondError(req, res, 'Estado comercial inválido.', '/admin/inventario');
    }

    // Validación estricta: Bloquear cambio a 'En Venta' si no tiene precio público
    if (estado === 'En Venta') {
      const hasPrice = await Aircraft.hasPublicPrice(tipo, id);
      if (!hasPrice) {
        if (req.xhr || req.headers.accept?.includes('json')) {
          return res.status(400).json({
            success: false,
            message: 'Acción bloqueada: Ninguna aeronave o pieza puede publicarse si no tiene asignado un Precio Público.'
          });
        }
        return res.redirect('/admin/inventario?error=precio_requerido');
      }
    }

    await Aircraft.updateStatus(tipo, id, estado);
    if (req.xhr || req.headers.accept?.includes('json')) {
      return res.json({ success: true, message: 'Estado comercial actualizado correctamente' });
    }
    res.redirect('/admin/inventario');
  } catch (error) {
    console.error('Error en updateStatus:', error);
    if (req.xhr || req.headers.accept?.includes('json')) {
      return res.status(400).json({ success: false, message: error.message || 'Error al actualizar estado' });
    }
    next(error);
  }
};

// [Morao] Eliminar aeronave o pieza del inventario
const deleteAircraft = async (req, res, next) => {
  try {
    const id = parseStrictNumber(req.params.id, { min: 1, integer: true });
    if (!id) return respondError(req, res, 'ID inválido.', '/admin/inventario');

    const tipo = req.body.tipo || req.query.tipo || 'aircraft';
    await Aircraft.deleteItem(tipo, id);
    if (req.xhr || req.headers.accept?.includes('json')) {
      return res.json({ success: true, message: 'Registro eliminado correctamente' });
    }
    res.redirect('/admin/inventario');
  } catch (error) {
    console.error('Error en deleteAircraft:', error);
    next(error);
  }
};

module.exports = {
  showPublicCatalog,
  getAircraftDetail,
  showAdminInventory,
  createAircraft,
  createPart,
  createAdminItem,
  updateAircraft,
  updatePrecioPublico,
  updateStatus,
  deleteAircraft
};


