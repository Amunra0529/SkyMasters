/**
 * ===================================================
 * Controlador: charterController
 * Responsable Asignado: Jesus
 * Tareas:
 *  - Portal Público: Servicios de vuelos privados y cotizador charter (charters.ejs)
 *  - Portal Admin: Gestión de operaciones de vuelos charter (admin/operaciones.ejs)
 *  - Monitoreo de estado de vuelos (Programado, Confirmado, En Vuelo, Completado)
 * ===================================================
 */

const PDFDocument = require('pdfkit');
const Charter = require('../models/Charter');
const { drawSkyMasterHeader, SKYMASTER_COLORS } = require('../utils/pdfHeader');

// [Jesus] Mostrar portal público de vuelos charter y cotizaciones
const showPublicCharters = async (req, res, next) => {
  try {
    res.render('charters', {
      title: 'Vuelos Charter y Alquiler de Jets | SkyMaster'
    });
  } catch (error) {
    next(error);
  }
};

// [Jesus] Procesar nueva solicitud de vuelo charter con validación rigurosa de campos y longitud
const requestCharter = async (req, res, next) => {
  try {
    let {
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
    } = req.body;

    // 1. Limpieza y Normalización
    tipo_solicitud = (tipo_solicitud || 'pasajero').trim().toLowerCase();
    if (tipo_solicitud !== 'pasajero' && tipo_solicitud !== 'carga') {
      tipo_solicitud = 'pasajero';
    }

    origen = (origen || '').trim();
    destino = (destino || '').trim();
    fecha_salida = (fecha_salida || '').trim();
    hora_salida = (hora_salida || '').trim();
    fecha_regreso = (fecha_regreso || '').trim();
    hora_regreso = (hora_regreso || '').trim();
    info_adicional = (info_adicional || '').trim();
    nombre = (nombre || '').trim();
    compañia = (compañia || '').trim();
    pais = (pais || '').trim();
    telefono = (telefono || '').trim();
    email = (email || '').trim().toLowerCase();

    // 2. Validaciones de Itinerario (Fase 1)
    const geoRegex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s,.\-\/\(\)]{3,80}$/;
    if (!origen || origen.length < 3 || origen.length > 80 || !geoRegex.test(origen)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'El origen es inválido. Debe contener entre 3 y 80 caracteres (letras, números y signos básicos).'
      });
    }

    if (!destino || destino.length < 3 || destino.length > 80 || !geoRegex.test(destino)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'El destino es inválido. Debe contener entre 3 y 80 caracteres (letras, números y signos básicos).'
      });
    }

    if (origen.toLowerCase() === destino.toLowerCase()) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'El destino no puede ser idéntico al origen.'
      });
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!fecha_salida || !dateRegex.test(fecha_salida)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'La fecha de salida es obligatoria con formato válido (AAAA-MM-DD).'
      });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (fecha_salida < todayStr) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'La fecha de salida no puede ser anterior al día de hoy.'
      });
    }

    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!hora_salida || !timeRegex.test(hora_salida)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'La hora estimada de salida es obligatoria con formato HH:MM.'
      });
    }

    // Validación de fecha y hora de regreso (si aplica)
    if (tipo_solicitud === 'pasajero' && fecha_regreso) {
      if (!dateRegex.test(fecha_regreso) || fecha_regreso < fecha_salida) {
        return res.render('charters', {
          title: 'Vuelos Charter | SkyMaster',
          errorMessage: 'La fecha de regreso no puede ser anterior a la de salida.'
        });
      }

      if (fecha_regreso === fecha_salida && hora_regreso) {
        if (!timeRegex.test(hora_regreso) || hora_regreso <= hora_salida) {
          return res.render('charters', {
            title: 'Vuelos Charter | SkyMaster',
            errorMessage: 'La hora de regreso debe ser posterior a la de salida para vuelos en el mismo día.'
          });
        }
      }
    } else {
      fecha_regreso = null;
      hora_regreso = null;
    }

    // 3. Validaciones de Configuración (Fase 2)
    let parsedPasajeros = null;
    let parsedPeso = null;
    let parsedVolumen = null;
    let parsedTamano = null;

    if (tipo_solicitud === 'pasajero') {
      parsedPasajeros = parseInt(num_pasajeros, 10);
      if (isNaN(parsedPasajeros) || parsedPasajeros < 1 || parsedPasajeros > 350) {
        return res.render('charters', {
          title: 'Vuelos Charter | SkyMaster',
          errorMessage: 'El número de pasajeros debe ser un número entero entre 1 y 350.'
        });
      }
    } else {
      parsedPeso = parseFloat(peso_lbs);
      if (isNaN(parsedPeso) || parsedPeso < 1 || parsedPeso > 330000) {
        return res.render('charters', {
          title: 'Vuelos Charter | SkyMaster',
          errorMessage: 'El peso total de la carga debe estar entre 1 lb y 330,000 lbs.'
        });
      }

      parsedVolumen = parseFloat(volumen_m3);
      if (isNaN(parsedVolumen) || parsedVolumen < 0.01 || parsedVolumen > 1000) {
        return res.render('charters', {
          title: 'Vuelos Charter | SkyMaster',
          errorMessage: 'El volumen de la carga debe estar entre 0.01 m³ y 1,000 m³.'
        });
      }

      parsedTamano = parseFloat(tamaño_max_m);
      if (isNaN(parsedTamano) || parsedTamano < 0.1 || parsedTamano > 70) {
        return res.render('charters', {
          title: 'Vuelos Charter | SkyMaster',
          errorMessage: 'La dimensión máxima de la pieza debe estar entre 0.1 m y 70 metros.'
        });
      }
    }

    if (info_adicional.length > 800) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'La información adicional no puede exceder los 800 caracteres.'
      });
    }

    // 4. Validaciones de Contacto y Autorización (Fase 3)
    const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s.'-]{3,80}$/;
    if (!nombre || nombre.length < 3 || nombre.length > 80 || !nameRegex.test(nombre)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'El nombre y apellido son obligatorios (solo letras y espacios, 3-80 caracteres).'
      });
    }

    const companyRegex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s.&,\-\/]{2,100}$/;
    if (!compañia || compañia.length < 2 || compañia.length > 100 || !companyRegex.test(compañia)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'La compañía u organización debe tener entre 2 y 100 caracteres válidos.'
      });
    }

    const countryRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s.-]{3,60}$/;
    if (!pais || pais.length < 3 || pais.length > 60 || !countryRegex.test(pais)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'El país de residencia es obligatorio (solo letras, 3-60 caracteres).'
      });
    }

    const phoneDigits = telefono.replace(/\D/g, '');
    if (!telefono || phoneDigits.length < 7 || phoneDigits.length > 15 || telefono.length > 25) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'El número de teléfono debe contener entre 7 y 15 dígitos numéricos.'
      });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email || email.length > 100 || !emailRegex.test(email)) {
      return res.render('charters', {
        title: 'Vuelos Charter | SkyMaster',
        errorMessage: 'El correo electrónico proporcionado no tiene un formato válido.'
      });
    }

    // 5. Guardar la solicitud saneada y verificada en la base de datos
    await Charter.createCharter({
      tipo_solicitud,
      origen,
      destino,
      fecha_salida,
      hora_salida,
      fecha_regreso,
      hora_regreso,
      num_pasajeros: parsedPasajeros,
      peso_lbs: parsedPeso,
      volumen_m3: parsedVolumen,
      tamaño_max_m: parsedTamano,
      info_adicional: info_adicional || null,
      nombre,
      compañia,
      pais,
      telefono,
      email
    });
    
    res.render('charters', {
      title: 'Vuelos Charter | SkyMaster',
      successMessage: 'Tu solicitud de vuelo charter ha sido recibida con éxito. Un asesor de operaciones te contactará a la brevedad.'
    });
  } catch (error) {
    console.error('Error al solicitar charter:', error);
    res.render('charters', {
      title: 'Vuelos Charter | SkyMaster',
      errorMessage: 'Hubo un error al procesar tu solicitud. Por favor, inténtalo de nuevo.'
    });
  }
};

// [Jesus] Mostrar panel de operaciones de vuelos charter (Portal Admin)
const showAdminOperations = async (req, res, next) => {
  try {
    // Obtener todas las operaciones de vuelos
    const flights = await Charter.getAllCharters();
    
    res.render('admin/operaciones', {
      title: 'Gestión de Operaciones Charters | SkyMaster Admin',
      flights
    });
  } catch (error) {
    next(error);
  }
};

// [Jesus] Actualizar el estado de una operación charter
const updateFlightStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    // Actualizar estado
    await Charter.updateStatus(id, status);
    
    res.redirect('/charters/admin/operaciones');
  } catch (error) {
    next(error);
  }
};

// [Jesus] Helpers para formateo y generación de PDF de Operaciones Chárter
function formatPdfDateOnly(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  // Evitar desfase de zona horaria en columnas DATE de MySQL
  d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatPdfDateTime(dateInput, timeInput) {
  if (!dateInput) return 'No programado / Solo ida';
  const datePart = formatPdfDateOnly(dateInput);
  if (!datePart) return 'No programado / Solo ida';
  const timePart = timeInput ? String(timeInput).slice(0, 5) : '';
  return timePart ? `${datePart}  ${timePart} hrs` : datePart;
}

function formatPdfCreatedAt(dateInput) {
  if (!dateInput) return 'N/A';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getStatusPdfStyle(estado) {
  switch ((estado || 'pendiente').toLowerCase()) {
    case 'confirmado':
      return { label: 'Confirmado', bg: '#EFF6FF', border: '#BFDBFE', text: '#1D4ED8' };
    case 'en_vuelo':
      return { label: 'En Vuelo', bg: '#F0FDF4', border: '#16A34A', text: '#15803D' };
    case 'completado':
      return { label: 'Completado', bg: '#F0FDF4', border: '#16A34A', text: '#15803D' };
    case 'cancelado':
      return { label: 'Cancelado', bg: '#FEF2F2', border: '#DC2626', text: '#DC2626' };
    case 'pendiente':
    default:
      return { label: 'Pendiente', bg: '#FFFBEB', border: '#B45309', text: '#B45309' };
  }
}

function buildCharterDocCode(suffix) {
  const now = new Date();
  const year = now.getFullYear();
  const pad = (n) => String(n).padStart(2, '0');
  const codeSuffix = suffix || `${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  return `SM-CHR-${year}-${codeSuffix}`;
}

function drawPdfPageFooters(doc, codigo, margin) {
  const range = doc.bufferedPageRange();
  const totalPages = range.count;

  for (let i = range.start; i < range.start + totalPages; i++) {
    doc.switchToPage(i);
    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const prevBottomMargin = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;

    const lineY = pageHeight - 36;
    doc.save();
    doc
      .moveTo(margin, lineY)
      .lineTo(pageWidth - margin, lineY)
      .lineWidth(0.6)
      .strokeColor(SKYMASTER_COLORS.borderLight)
      .stroke();

    doc
      .font('Helvetica')
      .fontSize(7)
      .fillColor(SKYMASTER_COLORS.textMuted)
      .text(
        `SkyMaster Aviation Corporation  •  Operaciones Chárter  •  Doc: ${codigo}`,
        margin,
        lineY + 8,
        { width: pageWidth - margin * 2 - 90, lineBreak: false }
      );

    doc
      .font('Helvetica-Bold')
      .fontSize(7)
      .fillColor(SKYMASTER_COLORS.textBody)
      .text(
        `Página ${i - range.start + 1} de ${totalPages}`,
        pageWidth - margin - 80,
        lineY + 8,
        { width: 80, align: 'right', lineBreak: false }
      );
    doc.restore();
    doc.page.margins.bottom = prevBottomMargin;
  }
}

function drawContinuationHeader(doc, titulo, codigo, margin, contentWidth) {
  const pageWidth = doc.page.width;
  doc.save();
  doc.rect(0, 0, pageWidth, 40).fill(SKYMASTER_COLORS.primaryNavy);
  doc.rect(0, 0, pageWidth, 2.5).fill(SKYMASTER_COLORS.accentGold);
  doc.rect(0, 40, pageWidth, 1.5).fill(SKYMASTER_COLORS.accentGold);

  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(SKYMASTER_COLORS.textWhite)
    .text(`SKYMASTER  |  ${titulo}`, margin, 16, {
      width: contentWidth - 130,
      ellipsis: true,
      lineBreak: false
    });

  doc
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .fillColor(SKYMASTER_COLORS.accentGoldLight)
    .text(codigo, margin + contentWidth - 125, 16.5, {
      width: 125,
      align: 'right',
      lineBreak: false
    });
  doc.restore();
  return 56;
}

function drawOperationsTableHeader(doc, startX, y, columns) {
  const headerHeight = 24;
  const totalWidth = columns.reduce((acc, col) => acc + col.width, 0);

  doc.save();
  doc.rect(startX, y, totalWidth, headerHeight).fill(SKYMASTER_COLORS.primaryNavy);
  doc.rect(startX, y + headerHeight - 1.5, totalWidth, 1.5).fill(SKYMASTER_COLORS.accentGold);

  let x = startX;
  columns.forEach((col) => {
    doc
      .font('Helvetica-Bold')
      .fontSize(6.5)
      .fillColor(SKYMASTER_COLORS.textWhite)
      .text(col.label, x + 5, y + 8, {
        width: col.width - 10,
        align: col.align || 'left',
        lineBreak: false
      });
    x += col.width;
  });
  doc.restore();

  return y + headerHeight;
}

// [Jesus] Exportar reporte consolidado de operaciones chárter en PDF (usando cabecera oficial SkyMaster)
const exportOperationsPDF = async (req, res, next) => {
  try {
    const flights = await Charter.getAllCharters();
    const userName = req.session?.user?.name || 'Administrador SkyMaster';
    const codigo = buildCharterDocCode();
    const titulo = 'REPORTE DE OPERACIONES Y VUELOS CHÁRTER';

    const margin = 45;
    const doc = new PDFDocument({
      size: 'LETTER',
      bufferPages: true,
      margins: { top: margin, bottom: margin, left: margin, right: margin },
      info: {
        Title: titulo,
        Author: `${userName} - SkyMaster Aviation Corporation`,
        Subject: 'Registro consolidado de solicitudes y operaciones chárter',
        Creator: 'SkyMaster Aviation System'
      }
    });

    const { contentStartY, contentWidth } = drawSkyMasterHeader(doc, {
      titulo,
      subtitulo: 'Registro consolidado de solicitudes, itinerarios, especificaciones y estado operativo',
      modulo: 'Operaciones Chárter',
      codigo,
      generadoPor: userName,
      clasificacion: 'Confidencial'
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="skymaster-operaciones-charter.pdf"');
    doc.pipe(res);

    // 1. Resumen de indicadores (KPIs)
    const total = flights.length;
    const countPend = flights.filter((f) => (f.estado || 'pendiente') === 'pendiente').length;
    const countConf = flights.filter((f) => f.estado === 'confirmado').length;
    const countActComp = flights.filter((f) => f.estado === 'en_vuelo' || f.estado === 'completado').length;
    const countCanc = flights.filter((f) => f.estado === 'cancelado').length;
    const countCarga = flights.filter((f) => f.tipo_solicitud === 'carga').length;
    const countPax = total - countCarga;

    const kpis = [
      { label: 'TOTAL SOLICITUDES', value: total, color: SKYMASTER_COLORS.textDark, accent: SKYMASTER_COLORS.primaryNavy },
      { label: 'PENDIENTES', value: countPend, color: '#B45309', accent: '#B45309' },
      { label: 'CONFIRMADOS', value: countConf, color: '#1D4ED8', accent: '#2563EB' },
      { label: 'EN VUELO / COMPL.', value: countActComp, color: '#15803D', accent: '#16A34A' },
      { label: 'CANCELADOS', value: countCanc, color: '#DC2626', accent: '#DC2626' }
    ];

    let y = contentStartY;
    const kpiGap = 8;
    const kpiWidth = (contentWidth - kpiGap * (kpis.length - 1)) / kpis.length;
    const kpiHeight = 44;

    kpis.forEach((kpi, idx) => {
      const kx = margin + idx * (kpiWidth + kpiGap);
      doc.save();
      doc
        .roundedRect(kx, y, kpiWidth, kpiHeight, 4)
        .fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);

      doc.save();
      doc.roundedRect(kx, y, kpiWidth, kpiHeight, 4).clip();
      doc.rect(kx, y, kpiWidth, 2.5).fill(kpi.accent);
      doc.restore();

      doc
        .font('Helvetica-Bold')
        .fontSize(5.7)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text(kpi.label, kx + 7, y + 9, { width: kpiWidth - 14, lineBreak: false });

      doc
        .font('Helvetica-Bold')
        .fontSize(15)
        .fillColor(kpi.color)
        .text(String(kpi.value), kx + 7, y + 20, { width: kpiWidth - 14, lineBreak: false });
      doc.restore();
    });

    y += kpiHeight + 10;

    // Línea de distribución Pasajeros vs Carga
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(SKYMASTER_COLORS.textMuted)
      .text(
        `Distribución por modalidad:   Pasajeros: ${countPax}   •   Carga aérea: ${countCarga}   •   Unidad de peso: libras (lbs)`,
        margin,
        y,
        { width: contentWidth, lineBreak: false }
      );

    y += 18;

    // Título de sección
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(SKYMASTER_COLORS.primaryNavy)
      .text('LISTADO GENERAL DE COTIZACIONES Y OPERACIONES', margin, y, {
        characterSpacing: 0.5,
        lineBreak: false
      });

    y += 14;

    // 2. Tabla de vuelos
    const columns = [
      { key: 'id', label: 'ID', width: 32, align: 'center' },
      { key: 'cliente', label: 'CLIENTE / EMPRESA', width: 112 },
      { key: 'tipo', label: 'TIPO', width: 52, align: 'center' },
      { key: 'ruta', label: 'RUTA (ORIGEN / DESTINO)', width: 108 },
      { key: 'fechas', label: 'ITINERARIO', width: 88 },
      { key: 'specs', label: 'ESPECIF.', width: 62 },
      { key: 'estado', label: 'ESTADO', width: 68, align: 'center' }
    ];
    // Total = 522 pt (= 612 - 90)

    const pageBottomLimit = doc.page.height - 50;

    if (flights.length === 0) {
      y = drawOperationsTableHeader(doc, margin, y, columns);
      doc
        .rect(margin, y, contentWidth, 56)
        .fillAndStroke('#FFFFFF', SKYMASTER_COLORS.borderLight);
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text('No hay solicitudes de vuelos chárter registradas por el momento.', margin, y + 22, {
          width: contentWidth,
          align: 'center'
        });
    } else {
      y = drawOperationsTableHeader(doc, margin, y, columns);

      flights.forEach((flight, index) => {
        const isCarga = flight.tipo_solicitud === 'carga';
        const clientName = flight.nombre || 'Desconocido';
        const clientMeta = [flight.compañia, flight.pais].filter(Boolean).join(' • ') || 'Sin compañía / país';
        const clientContact = flight.email || flight.telefono || '';

        const routeText = `O: ${flight.origen || 'N/A'}\nD: ${flight.destino || 'N/A'}`;

        const depDate = formatPdfDateOnly(flight.fecha_salida) || 'No definida';
        const depTime = flight.hora_salida ? ` ${String(flight.hora_salida).slice(0, 5)}` : '';
        const retDate = formatPdfDateOnly(flight.fecha_regreso);
        const retTime = flight.hora_regreso ? ` ${String(flight.hora_regreso).slice(0, 5)}` : '';
        const dateLines = `S: ${depDate}${depTime}\n${retDate ? `R: ${retDate}${retTime}` : 'Solo ida'}`;

        const formattedPeso = flight.peso_lbs != null && flight.peso_lbs !== ''
          ? Number(flight.peso_lbs).toLocaleString('en-US')
          : '0';
        const specsLines = isCarga
          ? `${formattedPeso} lbs\n${flight.volumen_m3 || '0'} m³ / ${flight.tamaño_max_m || '0'} m`
          : `${flight.num_pasajeros || 'N/E'} pax`;

        const statusStyle = getStatusPdfStyle(flight.estado);
        const regDate = formatPdfCreatedAt(flight.created_at);

        // Calcular altura dinámica de la fila
        doc.font('Helvetica-Bold').fontSize(7.5);
        const nameH = doc.heightOfString(clientName, { width: columns[1].width - 10 });
        doc.font('Helvetica').fontSize(6.5);
        const metaH = doc.heightOfString(clientMeta, { width: columns[1].width - 10 });
        const contactH = clientContact ? doc.heightOfString(clientContact, { width: columns[1].width - 10 }) : 0;
        const colClienteH = nameH + metaH + contactH + 3;

        doc.font('Helvetica-Bold').fontSize(6.8);
        const colRutaH = doc.heightOfString(routeText, { width: columns[3].width - 10, lineGap: 2 });
        doc.font('Helvetica').fontSize(6.7);
        const colFechasH = doc.heightOfString(dateLines, { width: columns[4].width - 10 });
        const colSpecsH = doc.heightOfString(specsLines, { width: columns[5].width - 10 });

        const rowHeight = Math.max(36, Math.ceil(Math.max(colClienteH, colRutaH, colFechasH, colSpecsH)) + 14);

        // Salto de página automático con cabecera de continuación
        if (y + rowHeight > pageBottomLimit) {
          doc.addPage();
          y = drawContinuationHeader(doc, titulo, codigo, margin, contentWidth);
          y = drawOperationsTableHeader(doc, margin, y, columns);
        }

        const rowBg = index % 2 === 0 ? '#FFFFFF' : SKYMASTER_COLORS.surfaceLight;
        doc.save();
        doc.rect(margin, y, contentWidth, rowHeight).fill(rowBg);
        doc
          .moveTo(margin, y + rowHeight)
          .lineTo(margin + contentWidth, y + rowHeight)
          .lineWidth(0.5)
          .strokeColor(SKYMASTER_COLORS.borderLight)
          .stroke();

        // Bordes exteriores verticales ligeros
        doc
          .moveTo(margin, y)
          .lineTo(margin, y + rowHeight)
          .moveTo(margin + contentWidth, y)
          .lineTo(margin + contentWidth, y + rowHeight)
          .lineWidth(0.5)
          .strokeColor(SKYMASTER_COLORS.borderLight)
          .stroke();

        let x = margin;
        const padTop = 7;

        // ID
        doc
          .font('Helvetica-Bold')
          .fontSize(8)
          .fillColor('#B45309')
          .text(`#${flight.id}`, x + 3, y + padTop, { width: columns[0].width - 6, align: 'center', lineBreak: false });
        doc
          .font('Helvetica')
          .fontSize(5)
          .fillColor(SKYMASTER_COLORS.textMuted)
          .text(regDate.split(' ')[0], x + 2, y + padTop + 11, { width: columns[0].width - 4, align: 'center', lineBreak: false });
        x += columns[0].width;

        // Cliente / Empresa
        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(SKYMASTER_COLORS.textDark)
          .text(clientName, x + 5, y + padTop, { width: columns[1].width - 10 });
        const afterNameY = y + padTop + nameH + 1;
        doc
          .font('Helvetica')
          .fontSize(6.5)
          .fillColor(SKYMASTER_COLORS.textMuted)
          .text(clientMeta, x + 5, afterNameY, { width: columns[1].width - 10 });
        if (clientContact) {
          doc
            .font('Helvetica')
            .fontSize(6.2)
            .fillColor('#2563EB')
            .text(clientContact, x + 5, afterNameY + metaH + 1, { width: columns[1].width - 10, ellipsis: true, lineBreak: false });
        }
        x += columns[1].width;

        // Tipo (pill)
        const tipoBg = isCarga ? '#FFFBEB' : '#EFF6FF';
        const tipoBorder = isCarga ? '#F59E0B' : '#BFDBFE';
        const tipoText = isCarga ? '#B45309' : '#1D4ED8';
        const tipoPillW = columns[2].width - 10;
        const tipoPillY = y + (rowHeight - 14) / 2;
        doc.roundedRect(x + 5, tipoPillY, tipoPillW, 14, 3).fillAndStroke(tipoBg, tipoBorder);
        doc
          .font('Helvetica-Bold')
          .fontSize(6.1)
          .fillColor(tipoText)
          .text(isCarga ? 'CARGA' : 'PASAJERO', x + 5, tipoPillY + 4, { width: tipoPillW, align: 'center', lineBreak: false });
        x += columns[2].width;

        // Ruta
        doc
          .font('Helvetica-Bold')
          .fontSize(6.8)
          .fillColor(SKYMASTER_COLORS.textBody)
          .text(routeText, x + 5, y + padTop + 1, { width: columns[3].width - 10, lineGap: 2 });
        x += columns[3].width;

        // Fechas
        doc
          .font('Helvetica')
          .fontSize(6.7)
          .fillColor(SKYMASTER_COLORS.textBody)
          .text(dateLines, x + 5, y + padTop + 1, { width: columns[4].width - 10, lineGap: 2 });
        x += columns[4].width;

        // Especificaciones
        doc
          .font('Helvetica-Bold')
          .fontSize(6.8)
          .fillColor(SKYMASTER_COLORS.textDark)
          .text(specsLines, x + 5, y + padTop + 1, { width: columns[5].width - 10, lineGap: 2 });
        x += columns[5].width;

        // Estado (pill)
        const stPillW = columns[6].width - 10;
        const stPillY = y + (rowHeight - 15) / 2;
        doc.roundedRect(x + 5, stPillY, stPillW, 15, 3).fillAndStroke(statusStyle.bg, statusStyle.border);
        doc
          .font('Helvetica-Bold')
          .fontSize(6.1)
          .fillColor(statusStyle.text)
          .text(statusStyle.label.toUpperCase(), x + 5, stPillY + 4.5, { width: stPillW, align: 'center', lineBreak: false });

        doc.restore();
        y += rowHeight;
      });
    }

    drawPdfPageFooters(doc, codigo, margin);
    doc.end();
  } catch (error) {
    next(error);
  }
};

// [Jesus] Exportar ficha individual de una solicitud chárter en PDF
const exportFlightDetailPDF = async (req, res, next) => {
  try {
    const flight = await Charter.getById(req.params.id);
    if (!flight) {
      return res.status(404).send('Solicitud de vuelo chárter no encontrada.');
    }

    const userName = req.session?.user?.name || 'Administrador SkyMaster';
    const codigo = buildCharterDocCode(String(flight.id).padStart(4, '0'));
    const titulo = `FICHA DE SOLICITUD CHÁRTER #${flight.id}`;
    const isCarga = flight.tipo_solicitud === 'carga';
    const statusStyle = getStatusPdfStyle(flight.estado);

    const margin = 45;
    const doc = new PDFDocument({
      size: 'LETTER',
      bufferPages: true,
      margins: { top: margin, bottom: margin, left: margin, right: margin },
      info: {
        Title: titulo,
        Author: `${userName} - SkyMaster Aviation Corporation`,
        Subject: `Detalle operativo de la solicitud #${flight.id}`,
        Creator: 'SkyMaster Aviation System'
      }
    });

    const { contentStartY, contentWidth } = drawSkyMasterHeader(doc, {
      titulo,
      subtitulo: `Recibida el ${formatPdfCreatedAt(flight.created_at)}  •  Modalidad: ${isCarga ? 'Carga Aérea' : 'Pasajeros'}`,
      modulo: 'Operaciones Chárter',
      codigo,
      generadoPor: userName,
      clasificacion: 'Confidencial'
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="skymaster-solicitud-${flight.id}.pdf"`);
    doc.pipe(res);

    let y = contentStartY;

    // Franja de estado e identificación rápida
    doc.save();
    doc
      .roundedRect(margin, y, contentWidth, 34, 4)
      .fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor(SKYMASTER_COLORS.textDark)
      .text(`${flight.origen || 'N/A'}   —   ${flight.destino || 'N/A'}`, margin + 14, y + 11, {
        width: contentWidth - 135,
        ellipsis: true,
        lineBreak: false
      });

    const badgeW = 96;
    const badgeX = margin + contentWidth - badgeW - 12;
    doc.roundedRect(badgeX, y + 8, badgeW, 18, 3).fillAndStroke(statusStyle.bg, statusStyle.border);
    doc
      .font('Helvetica-Bold')
      .fontSize(7.2)
      .fillColor(statusStyle.text)
      .text(statusStyle.label.toUpperCase(), badgeX, y + 13.5, { width: badgeW, align: 'center', lineBreak: false });
    doc.restore();

    y += 50;

    // Grilla editorial de 2 columnas con divisor vertical fino
    const colGap = 28;
    const colWidth = (contentWidth - colGap) / 2;
    const leftX = margin;
    const rightX = margin + colWidth + colGap;

    const drawSectionBlock = (startX, startY, width, sectionTitle, rows) => {
      let cy = startY;
      doc
        .font('Helvetica-Bold')
        .fontSize(7.2)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text(sectionTitle.toUpperCase(), startX, cy, { characterSpacing: 0.7, lineBreak: false });
      cy += 12;
      doc
        .moveTo(startX, cy)
        .lineTo(startX + width, cy)
        .lineWidth(0.8)
        .strokeColor(SKYMASTER_COLORS.borderLight)
        .stroke();
      cy += 7;

      const labelW = 82;
      const valW = width - labelW - 6;

      rows.forEach((row, idx) => {
        const valueStr = String(row.value ?? 'N/A');
        doc.font('Helvetica-Bold').fontSize(8.5);
        const valH = doc.heightOfString(valueStr, { width: valW });
        const rowH = Math.max(15, valH + 4);

        doc
          .font('Helvetica')
          .fontSize(7.8)
          .fillColor(SKYMASTER_COLORS.textMuted)
          .text(row.label, startX, cy + 1, { width: labelW, lineBreak: false });

        doc
          .font('Helvetica-Bold')
          .fontSize(8.4)
          .fillColor(row.color || SKYMASTER_COLORS.textDark)
          .text(valueStr, startX + labelW + 6, cy + 0.5, { width: valW });

        cy += rowH;
        if (idx < rows.length - 1) {
          doc
            .moveTo(startX, cy + 2)
            .lineTo(startX + width, cy + 2)
            .lineWidth(0.4)
            .strokeColor('#F1F5F9')
            .stroke();
          cy += 6;
        }
      });

      return cy;
    };

    const leftEnd1 = drawSectionBlock(leftX, y, colWidth, 'Datos del Cliente', [
      { label: 'Nombre', value: flight.nombre || 'No proporcionado' },
      { label: 'Compañía', value: flight.compañia || 'N/A' },
      { label: 'País', value: flight.pais || 'N/A' },
      { label: 'Teléfono', value: flight.telefono || 'N/A' },
      { label: 'Email', value: flight.email || 'N/A', color: flight.email ? '#2563EB' : SKYMASTER_COLORS.textDark }
    ]);

    const leftEnd2 = drawSectionBlock(leftX, leftEnd1 + 22, colWidth, 'Itinerario del Vuelo', [
      { label: 'Tipo', value: isCarga ? 'Carga Aérea' : 'Pasajeros', color: isCarga ? '#B45309' : '#1D4ED8' },
      { label: 'Origen', value: flight.origen || 'No definido' },
      { label: 'Destino', value: flight.destino || 'No definido' },
      { label: 'Salida', value: formatPdfDateTime(flight.fecha_salida, flight.hora_salida) },
      { label: 'Regreso', value: formatPdfDateTime(flight.fecha_regreso, flight.hora_regreso) }
    ]);

    const formattedPesoDetail = flight.peso_lbs != null && flight.peso_lbs !== ''
      ? Number(flight.peso_lbs).toLocaleString('en-US')
      : '0';
    const specRows = isCarga
      ? [
          { label: 'Peso Total', value: `${formattedPesoDetail} lbs` },
          { label: 'Volumen', value: `${flight.volumen_m3 || '0'} m³` },
          { label: 'Pieza Máx.', value: `${flight.tamaño_max_m || '0'} metros` }
        ]
      : [
          { label: 'Pasajeros', value: `${flight.num_pasajeros || 'No especificado'} pax` }
        ];

    let rightEnd = drawSectionBlock(rightX, y, colWidth, 'Especificaciones Operativas', specRows);

    if (!isCarga) {
      rightEnd += 6;
      doc
        .font('Helvetica-Oblique')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text('El tipo de aeronave se asignará según la cantidad de pasajeros y disponibilidad de flota.', rightX, rightEnd, {
          width: colWidth
        });
      rightEnd += 26;
    } else {
      rightEnd += 22;
    }

    // Comentarios / Información adicional
    doc
      .font('Helvetica-Bold')
      .fontSize(7.2)
      .fillColor(SKYMASTER_COLORS.textMuted)
      .text('INFORMACIÓN ADICIONAL (COMENTARIOS)', rightX, rightEnd, { characterSpacing: 0.7, lineBreak: false });
    rightEnd += 12;
    doc
      .moveTo(rightX, rightEnd)
      .lineTo(rightX + colWidth, rightEnd)
      .lineWidth(0.8)
      .strokeColor(SKYMASTER_COLORS.borderLight)
      .stroke();
    rightEnd += 10;

    const noteText = flight.info_adicional || 'El cliente no proporcionó información o requerimientos especiales.';
    doc.font('Helvetica').fontSize(8.2);
    const noteHeight = Math.max(58, doc.heightOfString(noteText, { width: colWidth - 22 }) + 18);
    doc.rect(rightX, rightEnd, colWidth, noteHeight).fill(SKYMASTER_COLORS.surfaceLight);
    doc.rect(rightX, rightEnd, 2.5, noteHeight).fill('#CBD5E1');
    doc
      .font('Helvetica')
      .fontSize(8.2)
      .fillColor(SKYMASTER_COLORS.textBody)
      .text(noteText, rightX + 12, rightEnd + 9, { width: colWidth - 22 });

    // Divisor vertical entre ambas columnas
    const dividerEndY = Math.max(leftEnd2, rightEnd + noteHeight);
    doc
      .moveTo(leftX + colWidth + colGap / 2, y)
      .lineTo(leftX + colWidth + colGap / 2, dividerEndY)
      .lineWidth(0.7)
      .strokeColor(SKYMASTER_COLORS.borderLight)
      .stroke();

    drawPdfPageFooters(doc, codigo, margin);
    doc.end();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  showPublicCharters,
  requestCharter,
  showAdminOperations,
  updateFlightStatus,
  exportOperationsPDF,
  exportFlightDetailPDF
};
