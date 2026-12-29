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
const path = require('path');
const Aircraft = require('../models/Aircraft');
const { createSkyMasterPDF, SKYMASTER_COLORS } = require('../utils/pdfHeader');

const PUBLIC_DIR = path.resolve(__dirname, '../../public');
const VALID_PDF_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png']);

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

function pipePDF(res, doc, filename, disposition = 'attachment', next) {
  let settled = false;
  doc.on('error', (err) => {
    if (settled) return;
    settled = true;
    if (!res.headersSent && typeof next === 'function') {
      return next(err);
    }
    res.destroy(err);
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
  doc.pipe(res);
}

function resolveLocalPublicImage(imgUrl) {
  if (!imgUrl || typeof imgUrl !== 'string') return null;
  const cleanRel = imgUrl.split('?')[0].trim().replace(/^\/+/, '');
  if (!cleanRel) return null;
  const absPath = path.resolve(PUBLIC_DIR, cleanRel);
  if (!absPath.startsWith(PUBLIC_DIR + path.sep)) return null;
  const ext = path.extname(absPath).toLowerCase();
  if (!VALID_PDF_IMAGE_EXTS.has(ext)) return null;
  return fs.existsSync(absPath) ? absPath : null;
}

function formatUSD(val) {
  if (val === null || val === undefined || val === '') return 'Por asignar';
  const num = Number(val);
  if (!Number.isFinite(num)) return 'Por asignar';
  return `$${num.toLocaleString('en-US')} USD`;
}

function drawSectionHeading(doc, margin, contentWidth, title, subtitle) {
  doc.save();
  doc.rect(margin, doc.y, 4, 22).fill(SKYMASTER_COLORS.secondaryNavy);
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor(SKYMASTER_COLORS.textDark)
    .text(title, margin + 10, doc.y + 1, { width: contentWidth - 10, lineBreak: false });
  if (subtitle) {
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(SKYMASTER_COLORS.textMuted)
      .text(subtitle, margin + 10, doc.y + 13, { width: contentWidth - 10, lineBreak: false });
  }
  doc.restore();
  doc.y += 28;
}

// [Morao] Exportar reporte completo de inventario en PDF (Aeronaves + Piezas)
const exportInventoryPDF = async (req, res, next) => {
  try {
    const inventory = (await Aircraft.getAllForAdmin()) || [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const codigo = `SM-INV-${currentYear}-${mm}${dd}`;

    const { doc, contentStartY, margin, contentWidth } = createSkyMasterPDF({
      titulo: 'REPORTE DE VENTAS E INVENTARIO DE AERONAVES',
      subtitulo: 'Control de flota disponible, aeronaves en venta y stock de repuestos',
      modulo: 'Ventas e Inventario',
      codigo,
      generadoPor: req.session?.user?.name || 'Administrador',
      clasificacion: 'Uso Interno'
    });

    pipePDF(res, doc, `skymaster_inventario_${currentYear}.pdf`, 'attachment', next);

    doc.y = contentStartY;
    const pageBottom = doc.page.height - doc.page.margins.bottom;

    if (inventory.length === 0) {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text('No hay registros disponibles en el inventario.', margin, doc.y, {
          width: contentWidth,
          align: 'center'
        });
      doc.end();
      return;
    }

    const aircraftItems = inventory.filter(i => !['part', 'pieza'].includes(String(i.tipo || i.item_type || '').toLowerCase()));
    const partItems = inventory.filter(i => ['part', 'pieza'].includes(String(i.tipo || i.item_type || '').toLowerCase()));

    const cols = [
      { label: 'CÓDIGO / P.N.', width: contentWidth * 0.16, align: 'left' },
      { label: 'MODELO / DESCRIPCIÓN', width: contentWidth * 0.28, align: 'left' },
      { label: 'SOLICITANTE / CONTACTO', width: contentWidth * 0.24, align: 'left' },
      { label: 'INTERNO', width: contentWidth * 0.11, align: 'right' },
      { label: 'PÚBLICO', width: contentWidth * 0.11, align: 'right' },
      { label: 'ESTADO', width: contentWidth * 0.10, align: 'center' }
    ];

    const drawTableHeader = () => {
      const headerY = doc.y;
      doc.rect(margin, headerY, contentWidth, 20).fill(SKYMASTER_COLORS.primaryNavy);
      let cx = margin + 4;
      cols.forEach((col) => {
        doc
          .font('Helvetica-Bold')
          .fontSize(7)
          .fillColor(SKYMASTER_COLORS.textWhite)
          .text(col.label, cx, headerY + 6, {
            width: col.width - 8,
            align: col.align,
            lineBreak: false
          });
        cx += col.width;
      });
      doc.y = headerY + 22;
    };

    const drawSection = (items, sectionTitle, sectionSub, isPartSection) => {
      if (items.length === 0) return;
      if (doc.y + 65 > pageBottom) {
        doc.addPage();
        doc.y = doc.page.margins.top;
      }
      drawSectionHeading(doc, margin, contentWidth, sectionTitle, sectionSub);
      drawTableHeader();

      items.forEach((item, idx) => {
        const rawCode = isPartSection
          ? (item.part_number || item.codigo_publico || `SM-PAR-${item.id}`)
          : (item.codigo_publico || `SM-AER-${item.id}`);
        const cleanCode = String(rawCode).replace(/^SKY-(PAR|AIR)-/i, '');
        const specs = isPartSection
          ? (item.descripcion || 'Pieza / Repuesto aeronáutico')
          : `${item.modelo || 'Aeronave'} (${item.anio || 'N/A'}) • ${item.horas_vuelo || 0} hrs • ${item.ubicacion || 'Internacional'}`;
        const contactLines = [
          item.solicitante || 'N/A',
          item.vendedor_telefono || item.contacto || '',
          item.vendedor_correo || item.correo || ''
        ].filter(Boolean).join('\n');

        const rowHeight = Math.max(
          32,
          doc.heightOfString(specs, { width: cols[1].width - 8 }) + 10,
          doc.heightOfString(contactLines, { width: cols[2].width - 8 }) + 10
        );

        if (doc.y + rowHeight > pageBottom) {
          doc.addPage();
          doc.y = doc.page.margins.top;
          drawTableHeader();
        }

        const rowY = doc.y;
        const bg = idx % 2 === 0 ? SKYMASTER_COLORS.surfaceLight : '#ffffff';
        doc.rect(margin, rowY, contentWidth, rowHeight).fillAndStroke(bg, SKYMASTER_COLORS.borderLight);

        let cx = margin + 4;
        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(SKYMASTER_COLORS.textDark)
          .text(cleanCode, cx, rowY + 6, { width: cols[0].width - 8 });
        cx += cols[0].width;

        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor(SKYMASTER_COLORS.textBody)
          .text(specs, cx, rowY + 6, { width: cols[1].width - 8 });
        cx += cols[1].width;

        doc
          .font('Helvetica')
          .fontSize(7)
          .fillColor(SKYMASTER_COLORS.textMuted)
          .text(contactLines, cx, rowY + 6, { width: cols[2].width - 8 });
        cx += cols[2].width;

        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor(SKYMASTER_COLORS.textBody)
          .text(formatUSD(item.precio_interno), cx, rowY + 6, { width: cols[3].width - 8, align: 'right' });
        cx += cols[3].width;

        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(SKYMASTER_COLORS.secondaryNavy)
          .text(formatUSD(item.precio_publico), cx, rowY + 6, { width: cols[4].width - 8, align: 'right' });
        cx += cols[4].width;

        doc
          .font('Helvetica-Bold')
          .fontSize(7)
          .fillColor(SKYMASTER_COLORS.textDark)
          .text(item.estado || 'En Espera', cx, rowY + 6, { width: cols[5].width - 8, align: 'center' });

        doc.y = rowY + rowHeight;
      });

      doc.y += 14;
    };

    drawSection(
      aircraftItems,
      'Sección I — Aeronaves',
      `${aircraftItems.length} registro${aircraftItems.length !== 1 ? 's' : ''} de aeronave`,
      false
    );
    drawSection(
      partItems,
      'Sección II — Piezas & Repuestos',
      `${partItems.length} componente${partItems.length !== 1 ? 's' : ''} registrado${partItems.length !== 1 ? 's' : ''}`,
      true
    );

    doc.end();
  } catch (error) {
    if (!res.headersSent) return next(error);
    res.destroy(error);
  }
};

// [Morao] Exportar catálogo técnico de piezas y repuestos en PDF
const exportPartsCatalogPDF = async (req, res, next) => {
  try {
    const inventory = (await Aircraft.getAllForAdmin()) || [];
    const partsOnly = inventory.filter(i => ['part', 'pieza'].includes(String(i.tipo || i.item_type || '').toLowerCase()));

    const now = new Date();
    const currentYear = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const codigoCatalogo = `SM-CAT-${currentYear}-${mm}${dd}`;

    const { doc, contentStartY, margin, contentWidth } = createSkyMasterPDF({
      titulo: 'CATÁLOGO TÉCNICO DE PIEZAS Y REPUESTOS',
      subtitulo: 'Guía técnica de referencia, trazabilidad y disponibilidad de componentes',
      modulo: 'Ventas e Inventario',
      codigo: codigoCatalogo,
      generadoPor: req.session?.user?.name || 'Administrador',
      clasificacion: 'Uso Interno'
    });

    pipePDF(res, doc, `skymaster_catalogo_piezas_${currentYear}.pdf`, 'attachment', next);

    doc.y = contentStartY;
    const pageBottom = doc.page.height - doc.page.margins.bottom;

    if (partsOnly.length === 0) {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text('No hay piezas o repuestos registrados en el inventario.', margin, doc.y, {
          width: contentWidth,
          align: 'center'
        });
      doc.end();
      return;
    }

    drawSectionHeading(
      doc,
      margin,
      contentWidth,
      'Listado Técnico de Componentes',
      `${partsOnly.length} componente${partsOnly.length !== 1 ? 's' : ''} certificado${partsOnly.length !== 1 ? 's' : ''}`
    );

    partsOnly.forEach((item, idx) => {
      const cardHeight = 76;
      if (doc.y + cardHeight > pageBottom) {
        doc.addPage();
        doc.y = doc.page.margins.top;
      }

      const cardY = doc.y;
      const bg = idx % 2 === 0 ? SKYMASTER_COLORS.surfaceLight : '#ffffff';
      doc.roundedRect(margin, cardY, contentWidth, cardHeight, 4).fillAndStroke(bg, SKYMASTER_COLORS.borderLight);

      const imgBoxX = margin + 8;
      const imgBoxY = cardY + 8;
      const imgBoxW = 72;
      const imgBoxH = 60;
      const localImg = item.has_custom_images ? resolveLocalPublicImage(item.imagen_url) : null;

      if (localImg) {
        try {
          doc.image(localImg, imgBoxX, imgBoxY, { fit: [imgBoxW, imgBoxH], align: 'center', valign: 'center' });
        } catch (_) {
          doc.rect(imgBoxX, imgBoxY, imgBoxW, imgBoxH).fillAndStroke('#ffffff', SKYMASTER_COLORS.borderLight);
        }
      } else {
        doc.rect(imgBoxX, imgBoxY, imgBoxW, imgBoxH).fillAndStroke('#ffffff', SKYMASTER_COLORS.borderLight);
        doc
          .font('Helvetica')
          .fontSize(7)
          .fillColor(SKYMASTER_COLORS.textMuted)
          .text('Sin imagen', imgBoxX + 4, imgBoxY + 25, { width: imgBoxW - 8, align: 'center' });
      }

      const rawPN = item.part_number || item.codigo_publico || `SM-PAR-${item.id}`;
      const cleanPN = String(rawPN).replace(/^SKY-(PAR|AIR)-/i, '');
      const infoX = imgBoxX + imgBoxW + 12;
      const infoW = contentWidth - imgBoxW - 135;

      doc
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor(SKYMASTER_COLORS.secondaryNavy)
        .text(`P/N: ${cleanPN || 'N/A'}`, infoX, cardY + 9, { width: infoW, lineBreak: false });

      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(SKYMASTER_COLORS.textBody)
        .text(item.descripcion || 'Pieza de repuesto aeronáutico certificado.', infoX, cardY + 23, {
          width: infoW,
          height: 24,
          ellipsis: true
        });

      const contactStr = [
        `Solicitante: ${item.solicitante || 'N/A'}`,
        item.vendedor_telefono || item.contacto || '',
        item.vendedor_correo || item.correo || ''
      ].filter(Boolean).join('  •  ');

      doc
        .font('Helvetica')
        .fontSize(7)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text(contactStr, infoX, cardY + 52, { width: infoW, ellipsis: true, lineBreak: false });

      const rightX = margin + contentWidth - 110;
      doc
        .font('Helvetica-Bold')
        .fontSize(7)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text('PRECIO PÚBLICO', rightX, cardY + 14, { width: 100, align: 'right', lineBreak: false });

      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(SKYMASTER_COLORS.textDark)
        .text(formatUSD(item.precio_publico), rightX, cardY + 26, { width: 100, align: 'right', lineBreak: false });

      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.secondaryNavy)
        .text(item.estado || 'En Espera', rightX, cardY + 46, { width: 100, align: 'right', lineBreak: false });

      doc.y = cardY + cardHeight + 8;
    });

    doc.end();
  } catch (error) {
    if (!res.headersSent) return next(error);
    res.destroy(error);
  }
};

// [Morao] Exportar ficha técnica individual en PDF (aeronave o pieza)
const exportFichaTecnicaPDF = async (req, res, next) => {
  try {
    const id = parseStrictNumber(req.params.id, { min: 1, integer: true });
    const rawTipo = String(req.params.tipo || '').toLowerCase().trim();
    if (!id || !['aircraft', 'aeronave', 'part', 'pieza'].includes(rawTipo)) {
      return res.status(400).send('Parámetros inválidos para generar la ficha técnica.');
    }

    const wantPart = rawTipo === 'part' || rawTipo === 'pieza';
    const inventory = (await Aircraft.getAllForAdmin()) || [];
    const item = inventory.find((row) => {
      const rowIsPart = ['part', 'pieza'].includes(String(row.tipo || row.item_type || '').toLowerCase());
      return Number(row.id) === id && rowIsPart === wantPart;
    });

    if (!item) {
      return res.status(404).send('Registro no encontrado para generar la ficha técnica.');
    }

    const isPart = ['part', 'pieza'].includes(String(item.tipo || item.item_type || '').toLowerCase());
    const docCode = (item.codigo_publico && String(item.codigo_publico).trim())
      || `SM-${isPart ? 'PAR' : 'AER'}-${item.id}`;
    const safeFileCode = docCode.replace(/[^a-zA-Z0-9_-]/g, '_');

    const { doc, contentStartY, margin, contentWidth } = createSkyMasterPDF({
      titulo: isPart ? 'FICHA TÉCNICA DE COMPONENTE AERONÁUTICO' : 'FICHA TÉCNICA OFICIAL DE AERONAVE',
      subtitulo: isPart
        ? `Part Number: ${item.part_number || docCode}`
        : `${item.modelo || 'Aeronave Ejecutiva'} • Año ${item.anio || 'N/A'}`,
      modulo: 'Ventas e Inventario',
      codigo: docCode,
      generadoPor: req.session?.user?.name || 'Administrador',
      clasificacion: 'Cotización Comercial'
    });

    pipePDF(res, doc, `Ficha_Tecnica_${safeFileCode}.pdf`, 'attachment', next);

    doc.y = contentStartY;
    const pageBottom = doc.page.height - doc.page.margins.bottom;

    // 1. Bloque superior: Especificaciones vs Finanzas & Contacto
    const colGap = 14;
    const leftW = contentWidth * 0.54;
    const rightW = contentWidth - leftW - colGap;
    const blockStartY = doc.y;

    const specsRows = isPart
      ? [
          ['Código / Registro', docCode],
          ['Part Number (P/N)', item.part_number || docCode],
          ['Categoría', 'Repuesto Certificado'],
          ['Estado Comercial', item.estado || 'En Espera']
        ]
      : [
          ['Código / Registro', docCode],
          ['Modelo', item.modelo || 'N/A'],
          ['Año de Fabricación', item.anio || 'N/A'],
          ['Horas Totales (TTAF)', item.horas_vuelo ? `${item.horas_vuelo} hrs` : 'N/A'],
          ['Horas Motores', item.horas_motores || 'N/A'],
          ['Horas Turbinas / APU', item.horas_turbinas || 'N/A'],
          ['Ubicación', item.ubicacion || 'Internacional'],
          ['Libro de Mantenimiento', item.log_books_url ? 'Disponible (Digital)' : 'No adjunto'],
          ['Historial de Daños', item.damage_history_url ? 'Disponible (Digital)' : 'No adjunto']
        ];

    const specsBoxH = 26 + specsRows.length * 18;
    doc.roundedRect(margin, blockStartY, leftW, specsBoxH, 4).fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(SKYMASTER_COLORS.primaryNavy)
      .text('1. ESPECIFICACIONES TÉCNICAS', margin + 10, blockStartY + 8, { width: leftW - 20 });

    let sy = blockStartY + 24;
    specsRows.forEach(([label, val]) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text(`${label}:`, margin + 10, sy, { width: leftW * 0.45, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.textDark)
        .text(String(val), margin + 10 + leftW * 0.45, sy, { width: leftW * 0.50, ellipsis: true, lineBreak: false });
      sy += 18;
    });

    // Columna derecha: Finanzas + Contacto
    const rightX = margin + leftW + colGap;
    const finBoxH = 92;
    doc.roundedRect(rightX, blockStartY, rightW, finBoxH, 4).fillAndStroke('#ffffff', SKYMASTER_COLORS.borderLight);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(SKYMASTER_COLORS.primaryNavy)
      .text('2. LIQUIDACIÓN COMERCIAL', rightX + 10, blockStartY + 8, { width: rightW - 20 });

    const pInt = Number(item.precio_interno || 0);
    const hasPub = item.precio_publico !== null && item.precio_publico !== undefined && item.precio_publico !== '';
    const pPub = hasPub ? Number(item.precio_publico) : null;
    const gananciaStr = pPub !== null ? formatUSD(pPub - pInt) : 'En revisión';

    const finRows = [
      ['Precio Interno', formatUSD(pInt)],
      ['Precio Público', formatUSD(pPub)],
      ['Ganancia Estimada', gananciaStr],
      ['Estado', item.estado || 'En Espera']
    ];
    let fy = blockStartY + 24;
    finRows.forEach(([label, val]) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text(`${label}:`, rightX + 10, fy, { width: rightW * 0.46, lineBreak: false });
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.textDark)
        .text(String(val), rightX + 10 + rightW * 0.46, fy, { width: rightW * 0.48, align: 'right', lineBreak: false });
      fy += 16;
    });

    const contactBoxY = blockStartY + finBoxH + 10;
    const contactBoxH = 74;
    doc.roundedRect(rightX, contactBoxY, rightW, contactBoxH, 4).fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(SKYMASTER_COLORS.primaryNavy)
      .text('3. CONTACTO DEL SOLICITANTE', rightX + 10, contactBoxY + 8, { width: rightW - 20 });

    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(SKYMASTER_COLORS.textBody)
      .text(
        `Nombre: ${item.solicitante || 'Cliente Registrado'}\nTeléfono: ${item.vendedor_telefono || item.contacto || 'N/A'}\nCorreo: ${item.vendedor_correo || item.correo || 'N/A'}`,
        rightX + 10,
        contactBoxY + 24,
        { width: rightW - 20, lineGap: 3 }
      );

    doc.y = Math.max(blockStartY + specsBoxH, contactBoxY + contactBoxH) + 14;

    // 2. Observaciones / Descripción
    const obsText = item.descripcion || (isPart
      ? 'Componente aeronáutico certificado conforme a regulaciones técnicas de aviación.'
      : 'Aeronave ejecutiva verificada conforme a estándares de mantenimiento aeronáutico SkyMaster.');
    const obsHeight = Math.max(46, doc.heightOfString(obsText, { width: contentWidth - 20 }) + 26);

    if (doc.y + obsHeight > pageBottom) {
      doc.addPage();
      doc.y = doc.page.margins.top;
    }

    const obsY = doc.y;
    doc.roundedRect(margin, obsY, contentWidth, obsHeight, 4).fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(SKYMASTER_COLORS.primaryNavy)
      .text('4. OBSERVACIONES TÉCNICAS', margin + 10, obsY + 8, { width: contentWidth - 20 });
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(SKYMASTER_COLORS.textBody)
      .text(obsText, margin + 10, obsY + 22, { width: contentWidth - 20 });

    doc.y = obsY + obsHeight + 14;

    // 3. Miniaturas locales seguras (hasta 4 imágenes)
    const rawImages = Array.isArray(item.imagenes) && item.imagenes.length > 0
      ? item.imagenes
      : (item.imagen_url ? [item.imagen_url] : []);
    const localImages = rawImages.map(resolveLocalPublicImage).filter(Boolean).slice(0, 4);

    if (localImages.length > 0) {
      const galleryH = 110;
      if (doc.y + galleryH > pageBottom) {
        doc.addPage();
        doc.y = doc.page.margins.top;
      }

      doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .fillColor(SKYMASTER_COLORS.primaryNavy)
        .text('5. REGISTRO FOTOGRÁFICO', margin, doc.y, { width: contentWidth });
      doc.y += 14;

      const thumbGap = 10;
      const thumbW = (contentWidth - thumbGap * 3) / 4;
      const thumbH = 82;
      const thumbY = doc.y;

      localImages.forEach((imgPath, i) => {
        const tx = margin + i * (thumbW + thumbGap);
        doc.roundedRect(tx, thumbY, thumbW, thumbH, 4).fillAndStroke('#ffffff', SKYMASTER_COLORS.borderLight);
        try {
          doc.image(imgPath, tx + 2, thumbY + 2, { fit: [thumbW - 4, thumbH - 4], align: 'center', valign: 'center' });
        } catch (_) {}
      });
    }

    doc.end();
  } catch (error) {
    if (!res.headersSent) return next(error);
    res.destroy(error);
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
  deleteAircraft,
  exportInventoryPDF,
  exportPartsCatalogPDF,
  exportFichaTecnicaPDF
};


