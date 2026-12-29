/**
 * ===================================================
 * Controlador: adminController
 * Responsable Asignado: Dionkel
 * Tareas:
 *  - Portal Admin: Dashboard principal simplificado con datos 100% reales de MySQL
 *  - Generación de reportes oficiales PDF usando src/utils/pdfHeader.js
 *  - Endpoint JSON de métricas reales (/admin/api/metrics)
 * ===================================================
 */

const crypto = require('crypto');
const { pool } = require('../config/db');
const Charter = require('../models/Charter');
const Candidate = require('../models/Candidate');
const { createSkyMasterPDF, SKYMASTER_COLORS } = require('../utils/pdfHeader');

function normalizeAircraftStatus(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (s === 'en venta' || s === 'available') return 'available';
  if (s === 'en espera' || s === 'reserved') return 'reserved';
  if (s === 'vendido' || s === 'sold') return 'sold';
  if (s === 'maintenance' || s === 'mantenimiento') return 'maintenance';
  return 'reserved';
}

function normalizeAircraftRow(row) {
  return {
    id: row.id,
    model: row.model || row.codigo_publico || `Aeronave #${row.id}`,
    category: row.category || 'Aeronave Ejecutiva',
    manufacturer: row.manufacturer || row.ubicacion_residencia || 'N/A',
    year: row.year || row.anio_fabricacion || 'N/A',
    price: Number(row.price ?? row.precio_publico ?? row.precio_interno ?? 0),
    hours: Number(row.hours ?? row.horas_totales ?? 0),
    status: normalizeAircraftStatus(row.status || row.estado),
    rawStatus: row.estado || 'En Espera'
  };
}

function normalizeCharterStatus(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (s === 'pendiente' || s === 'pending') return 'pending';
  if (s === 'confirmado' || s === 'confirmed') return 'confirmed';
  if (s === 'en_vuelo' || s === 'in_flight') return 'in_flight';
  if (s === 'completado' || s === 'completed') return 'completed';
  if (s === 'cancelado' || s === 'cancelled') return 'cancelled';
  return 'pending';
}

function normalizeCharterRow(row) {
  const isCargo = String(row.tipo_solicitud || '').toLowerCase() === 'carga';
  return {
    id: row.id,
    flight_code: row.flight_code || `SKM-${String(row.id).padStart(3, '0')}`,
    client_name: row.client_name || row.compañia || row.nombre || 'Cliente Charter',
    client_email: row.client_email || row.email || '',
    origin: row.origin || row.origen || 'N/A',
    destination: row.destination || row.destino || 'N/A',
    flight_date: row.flight_date || row.fecha_salida || '',
    passengers: Number(row.passengers ?? row.num_pasajeros ?? 0),
    aircraft_type: row.aircraft_type || (isCargo ? `Carga (${row.peso_lbs || 0} lbs)` : 'Vuelo Privado'),
    status: normalizeCharterStatus(row.status || row.estado)
  };
}

function normalizeDateStr(val) {
  if (!val) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).slice(0, 10);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Consulta únicamente datos reales desde MySQL (sin datos ficticios).
 * Si una tabla está vacía devuelve [], para mostrar contadores reales en 0.
 */
async function loadDashboardDatasets() {
  const safeQuery = async (fn) => {
    try {
      const res = await fn();
      return Array.isArray(res) ? res : [];
    } catch (_) {
      return [];
    }
  };

  const [aircraftRows, partsRows, charterRows, candidateRows, userRows] = await Promise.all([
    safeQuery(async () => {
      const [rows] = await pool.query('SELECT * FROM aeronaves ORDER BY creado_el DESC');
      return rows;
    }),
    safeQuery(async () => {
      const [rows] = await pool.query('SELECT id, part_number, estado, precio_publico, precio_interno FROM piezas ORDER BY creado_el DESC');
      return rows;
    }),
    safeQuery(() => Charter.getAllCharters()),
    safeQuery(() => Candidate.getAll()),
    safeQuery(async () => {
      const [rows] = await pool.query('SELECT id, role FROM users');
      return rows;
    })
  ]);

  return {
    aircraftsList: aircraftRows.map(normalizeAircraftRow),
    partsList: partsRows,
    chartersList: charterRows.map(normalizeCharterRow),
    candidatesList: candidateRows,
    usersList: userRows
  };
}

/**
 * [Dionkel] Renderizar el Dashboard principal simplificado con datos 100% reales
 */
const showDashboard = async (req, res, next) => {
  try {
    const { aircraftsList, partsList, chartersList, candidatesList, usersList } = await loadDashboardDatasets();

    const totalAircrafts = aircraftsList.length;
    const aircraftsForSale = aircraftsList.filter(a => a.status === 'available').length;
    const totalParts = partsList.length;
    const fleetValue = aircraftsList.reduce((acc, curr) => acc + (Number(curr.price) || 0), 0);

    const totalCharters = chartersList.length;
    const activeCharters = chartersList.filter(c => c.status === 'in_flight' || c.status === 'confirmed').length;
    const pendingQuotes = chartersList.filter(c => c.status === 'pending').length;
    const completedFlights = chartersList.filter(c => c.status === 'completed').length;

    const totalCandidates = candidatesList.length;
    const pendingCandidates = candidatesList.filter(c => c.status === 'in_review').length;
    const interviewCandidates = candidatesList.filter(c => c.status === 'interview').length;
    const acceptedCandidates = candidatesList.filter(c => c.status === 'accepted').length;

    const totalAdmins = usersList.length;

    const metrics = {
      totalAircrafts,
      aircraftsForSale,
      totalParts,
      fleetValue,
      totalCharters,
      activeCharters,
      pendingQuotes,
      completedFlights,
      totalCandidates,
      pendingCandidates,
      interviewCandidates,
      acceptedCandidates,
      totalAdmins
    };

    const chartData = {
      labels: ['Aeronaves', 'Piezas', 'Chárters', 'Postulantes'],
      values: [totalAircrafts, totalParts, totalCharters, totalCandidates]
    };

    res.render('admin/dashboard', {
      title: 'Panel de Control | SkyMaster Admin',
      user: req.session && req.session.user ? req.session.user : { name: 'Administrador' },
      metrics,
      recentCharters: chartersList.slice(0, 6),
      recentCandidates: candidatesList.slice(0, 4),
      chartData
    });
  } catch (error) {
    next(error);
  }
};

/**
 * [Dionkel] Generar reporte oficial PDF usando la cabecera corporativa (pdfHeader.js)
 * o vista HTML imprimible — 100% con registros reales de la base de datos.
 */
const generateReportPDF = async (req, res, next) => {
  try {
    const { reportType = 'operaciones' } = req.params;
    const {
      startDate = '',
      endDate = '',
      status = 'all',
      entity = '',
      taxId = '',
      notes = '',
      format = 'download'
    } = req.query;

    const reportDate = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const reportTime = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const docToken = crypto.randomBytes(4).toString('hex').toUpperCase();
    const docReference = `SM-${String(reportType).slice(0, 3).toUpperCase()}-2026-${docToken}`;

    const { aircraftsList, chartersList, candidatesList } = await loadDashboardDatasets();

    let reportTitle = 'REPORTE OPERATIVO GENERAL';
    let reportSubtitle = 'Consolidado Corporativo SkyMaster Aviation';
    let reportModule = 'Dashboard Administrativo';
    let reportClassification = 'Uso Interno';
    let reportHeaders = [];
    let reportColRatios = [];
    let reportRows = [];
    let summaryKpis = [];

    switch (reportType) {
      case 'inventario': {
        reportTitle = 'AUDITORÍA DE FLOTA E INVENTARIO';
        reportSubtitle = 'Aeronaves registradas en inventario, horas de vuelo, avalúo y estatus';
        reportModule = 'Ventas e Inventario';
        reportHeaders = ['ID', 'Código / Modelo', 'Ubicación', 'Año', 'Horas', 'Precio (USD)', 'Estatus'];
        reportColRatios = [0.09, 0.22, 0.19, 0.08, 0.11, 0.17, 0.14];

        let filtered = [...aircraftsList];
        if (status && status !== 'all') {
          filtered = filtered.filter(a => String(a.status || '').toLowerCase() === status.toLowerCase());
        }

        reportRows = filtered.map(a => [
          `#AC-${a.id}`,
          a.model || 'N/A',
          a.manufacturer || 'N/A',
          String(a.year || 'N/A'),
          `${Number(a.hours || 0)} hrs`,
          `$${Number(a.price || 0).toLocaleString('en-US')}`,
          String(a.rawStatus || a.status).toUpperCase()
        ]);

        const totalVal = filtered.reduce((acc, curr) => acc + (Number(curr.price) || 0), 0);
        summaryKpis = [
          { label: 'Unidades Registradas', value: String(filtered.length) },
          { label: 'Avalúo Acumulado', value: `$${totalVal.toLocaleString('en-US')}` },
          { label: 'En Venta Activa', value: `${filtered.filter(a => a.status === 'available').length} Naves` }
        ];
        break;
      }

      case 'candidatos': {
        reportTitle = 'INFORME DE TALENTO Y POSTULANTES';
        reportSubtitle = 'Postulantes registrados para tripulaciones de vuelo y soporte técnico';
        reportModule = 'Bolsa de Trabajo';
        reportClassification = 'Confidencial';
        reportHeaders = ['ID', 'Candidato', 'Correo', 'Cargo Solicitado', 'Licencia', 'País', 'Estado'];
        reportColRatios = [0.08, 0.19, 0.21, 0.21, 0.09, 0.10, 0.12];

        let filtered = [...candidatesList];
        if (status && status !== 'all') {
          filtered = filtered.filter(c => String(c.status || '').toLowerCase() === status.toLowerCase());
        }

        reportRows = filtered.map(c => [
          `#CD-${c.id}`,
          c.full_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || 'N/A',
          c.email || 'N/A',
          c.position || 'N/A',
          c.has_license || 'N/A',
          c.country || 'N/A',
          String(c.status || 'in_review').toUpperCase()
        ]);

        summaryKpis = [
          { label: 'Total Postulantes', value: String(filtered.length) },
          { label: 'En Entrevista', value: String(filtered.filter(c => c.status === 'interview').length) },
          { label: 'Aceptados', value: String(filtered.filter(c => c.status === 'accepted').length) }
        ];
        break;
      }

      case 'operaciones':
      default: {
        reportTitle = 'BITÁCORA DE OPERACIONES CHÁRTER';
        reportSubtitle = 'Registro oficial de solicitudes, vuelos privados, pasajeros y rutas';
        reportModule = 'Operaciones Chárter';
        reportClassification = 'Confidencial';
        reportHeaders = ['Código', 'Cliente / Empresa', 'Ruta', 'Fecha', 'Pax', 'Servicio', 'Estatus'];
        reportColRatios = [0.11, 0.21, 0.22, 0.12, 0.08, 0.15, 0.11];

        let filtered = [...chartersList];
        if (status && status !== 'all') {
          filtered = filtered.filter(c => String(c.status || '').toLowerCase() === status.toLowerCase());
        }
        if (startDate) {
          filtered = filtered.filter(c => normalizeDateStr(c.flight_date) >= startDate);
        }
        if (endDate) {
          filtered = filtered.filter(c => normalizeDateStr(c.flight_date) <= endDate);
        }

        reportRows = filtered.map(c => [
          c.flight_code || `SKM-${c.id}`,
          c.client_name || 'N/A',
          `${c.origin || ''} -> ${c.destination || ''}`,
          normalizeDateStr(c.flight_date) || 'N/A',
          `${Number(c.passengers || 0)} Pax`,
          c.aircraft_type || 'N/A',
          String(c.status || 'pending').toUpperCase()
        ]);

        const totalPax = filtered.reduce((acc, curr) => acc + (Number(curr.passengers) || 0), 0);
        summaryKpis = [
          { label: 'Solicitudes Registradas', value: String(filtered.length) },
          { label: 'Pasajeros Totales', value: `${totalPax} Pax` },
          { label: 'Confirmados / En Vuelo', value: String(filtered.filter(c => c.status === 'confirmed' || c.status === 'in_flight').length) }
        ];
        break;
      }
    }

    const verifyHash = crypto
      .createHash('sha256')
      .update(docReference + reportDate + (entity || 'SkyMaster'))
      .digest('hex')
      .substring(0, 32)
      .toUpperCase();

    const userName = req.session?.user?.name || 'Administrador SkyMaster';

    // Vista HTML imprimible
    if (format === 'html') {
      return res.send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(reportTitle)} - SkyMaster</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Montserrat', sans-serif; background: #FFFFFF; color: #0F172A; padding: 36px; font-size: 13px; line-height: 1.5; }
    .report-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #2563EB; padding-bottom: 14px; margin-bottom: 20px; }
    .report-logo { font-size: 22px; font-weight: 800; color: #0F172A; }
    .report-logo span { color: #2563EB; }
    .report-badge { display: inline-block; padding: 3px 8px; background: #EFF6FF; color: #2563EB; border: 1px solid #E2E8F0; font-weight: 700; font-size: 10px; border-radius: 4px; text-transform: uppercase; margin-top: 6px; }
    .report-meta { text-align: right; font-size: 11px; color: #64748B; }
    .client-box { background: #F8FAFC; border: 1px solid #E2E8F0; border-left: 4px solid #2563EB; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px; display: grid; grid-template-columns: 2fr 1fr; gap: 10px; font-size: 12px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 22px; }
    .kpi-card { background: #F8FAFC; border: 1px solid #E2E8F0; border-top: 3px solid #2563EB; border-radius: 6px; padding: 12px 14px; }
    .kpi-card-label { font-size: 10px; text-transform: uppercase; color: #64748B; font-weight: 700; }
    .kpi-card-val { font-size: 18px; font-weight: 800; color: #0F172A; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 26px; font-size: 12px; }
    th { background: #070d1e; color: #FFFFFF; text-align: left; padding: 9px 10px; font-size: 10.5px; text-transform: uppercase; }
    td { padding: 9px 10px; border-bottom: 1px solid #E2E8F0; color: #0F172A; }
    tr:nth-child(even) td { background: #F8FAFC; }
    .print-toolbar { position: fixed; top: 14px; right: 14px; display: flex; gap: 8px; }
    .btn-print { background: #2563EB; color: #FFFFFF; border: none; padding: 8px 14px; font-weight: 700; font-size: 12px; border-radius: 6px; cursor: pointer; text-decoration: none; }
    .btn-outline { background: #FFFFFF; color: #0F172A; border: 1px solid #E2E8F0; }
    @media print { .print-toolbar { display: none !important; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="print-toolbar">
    <button class="btn-print" onclick="window.print()">Imprimir / Guardar PDF</button>
    <a class="btn-print" href="/admin/reportes/pdf/${encodeURIComponent(reportType)}?format=download&entity=${encodeURIComponent(entity)}&taxId=${encodeURIComponent(taxId)}&status=${encodeURIComponent(status)}&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}&notes=${encodeURIComponent(notes)}">Descargar PDF Oficial</a>
    <a class="btn-print btn-outline" href="/admin/dashboard">&larr; Volver</a>
  </div>
  <div class="report-header">
    <div>
      <div class="report-logo">SKY<span>MASTER</span> AVIATION</div>
      <div class="report-badge">${escapeHtml(reportModule)} &bull; ${escapeHtml(reportClassification)}</div>
    </div>
    <div class="report-meta">
      <p><strong>Código:</strong> ${escapeHtml(docReference)}</p>
      <p><strong>Emisión:</strong> ${escapeHtml(reportDate)} ${escapeHtml(reportTime)}</p>
      <p><strong>Emitido por:</strong> ${escapeHtml(userName)}</p>
    </div>
  </div>
  <div class="client-box">
    <div>
      <strong style="color:#64748B; font-size:10px;">EMITIDO PARA:</strong><br>
      <span style="font-size:14px; font-weight:700;">${escapeHtml(entity || 'Corporación SkyMaster - Dirección General')}</span>
      ${taxId ? `<br><span style="color:#64748B;">RIF / ID Fiscal: ${escapeHtml(taxId)}</span>` : ''}
    </div>
    <div style="text-align:right;">
      <strong style="color:#64748B; font-size:10px;">FILTROS APLICADOS:</strong><br>
      Periodo: ${escapeHtml(startDate || endDate ? `${startDate || 'Inicio'} al ${endDate || 'Hoy'}` : 'Histórico Total')}<br>
      Estatus: ${escapeHtml(status === 'all' ? 'Todos' : status.toUpperCase())}
    </div>
  </div>
  <h2 style="font-size:17px; margin-bottom:4px;">${escapeHtml(reportTitle)}</h2>
  <p style="color:#64748B; margin-bottom:18px;">${escapeHtml(reportSubtitle)}</p>
  <div class="kpi-grid">
    ${summaryKpis.map(k => `<div class="kpi-card"><div class="kpi-card-label">${escapeHtml(k.label)}</div><div class="kpi-card-val">${escapeHtml(k.value)}</div></div>`).join('')}
  </div>
  <table>
    <thead><tr>${reportHeaders.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
    <tbody>
      ${reportRows.length > 0
        ? reportRows.map(r => `<tr>${r.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${reportHeaders.length}" style="text-align:center; color:#64748B; padding:18px;">No hay registros en la base de datos para los filtros seleccionados.</td></tr>`}
    </tbody>
  </table>
  ${notes ? `<p style="background:#EFF6FF; border:1px solid #E2E8F0; padding:10px 14px; border-radius:6px; margin-bottom:20px;"><strong>Observaciones:</strong> ${escapeHtml(notes)}</p>` : ''}
  <div style="margin-top:32px; border-top:1px dashed #E2E8F0; padding-top:16px; display:flex; justify-content:space-between; align-items:flex-end; font-size:11px; color:#64748B;">
    <div>
      <p>SkyMaster Aviation Corporation &bull; Documento Oficial</p>
      <p>SHA-256: <code>${verifyHash}</code></p>
    </div>
    <div style="text-align:center;">
      <div style="width:180px; border-bottom:1px solid #0F172A; margin-bottom:4px;"></div>
      <strong style="color:#0F172A;">${escapeHtml(userName)}</strong><br>
      <span>Administración SkyMaster</span>
    </div>
  </div>
</body>
</html>`);
    }

    // Generación PDF usando la cabecera corporativa oficial (pdfHeader.js)
    const { doc, contentStartY, margin, contentWidth } = createSkyMasterPDF({
      size: 'LETTER',
      margin: 40,
      bufferPages: true,
      titulo: reportTitle,
      subtitulo: reportSubtitle,
      modulo: reportModule,
      codigo: docReference,
      generadoPor: userName,
      clasificacion: reportClassification
    });

    const filename = `SkyMaster_${String(reportType).replace(/[^a-z0-9_-]/gi, '')}_${new Date().toISOString().slice(0, 10)}.pdf`;
    const disposition = format === 'inline' ? 'inline' : 'attachment';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);

    doc.pipe(res);

    let currentY = contentStartY;

    // 1. Membrete de Entidad Receptora y Filtros
    doc.roundedRect(margin, currentY, contentWidth, 42, 4).fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);
    doc.rect(margin, currentY, 3.5, 42).fill(SKYMASTER_COLORS.accentGoldBright);

    doc.font('Helvetica-Bold').fontSize(7).fillColor(SKYMASTER_COLORS.textMuted)
      .text('EMITIDO PARA:', margin + 12, currentY + 7);
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor(SKYMASTER_COLORS.textDark)
      .text(entity || 'Corporación SkyMaster - Dirección General', margin + 12, currentY + 17, { width: 300, ellipsis: true });
    if (taxId) {
      doc.font('Helvetica').fontSize(7.5).fillColor(SKYMASTER_COLORS.textMuted)
        .text(`RIF / ID Fiscal: ${taxId}`, margin + 12, currentY + 29);
    }

    const filterText = (startDate || endDate) ? `${startDate || 'Inicio'} al ${endDate || 'Hoy'}` : 'Histórico Total';
    doc.font('Helvetica-Bold').fontSize(7).fillColor(SKYMASTER_COLORS.textMuted)
      .text('CRITERIOS DE FILTRO:', margin + contentWidth - 190, currentY + 7);
    doc.font('Helvetica').fontSize(7.5).fillColor(SKYMASTER_COLORS.textDark)
      .text(`Periodo: ${filterText}`, margin + contentWidth - 190, currentY + 17);
    doc.text(`Estatus: ${status === 'all' ? 'Todos' : status.toUpperCase()}`, margin + contentWidth - 190, currentY + 28);

    currentY += 54;

    // 2. Tarjetas KPI Reales
    const kpiGap = 10;
    const kpiWidth = (contentWidth - kpiGap * 2) / 3;
    summaryKpis.forEach((kpi, idx) => {
      const kpiX = margin + idx * (kpiWidth + kpiGap);
      doc.roundedRect(kpiX, currentY, kpiWidth, 40, 4).fillAndStroke('#FFFFFF', SKYMASTER_COLORS.borderLight);
      doc.rect(kpiX, currentY, kpiWidth, 2.5).fill(SKYMASTER_COLORS.primaryBlue);
      doc.font('Helvetica-Bold').fontSize(7).fillColor(SKYMASTER_COLORS.textMuted)
        .text(kpi.label.toUpperCase(), kpiX + 10, currentY + 8, { width: kpiWidth - 20, ellipsis: true });
      doc.font('Helvetica-Bold').fontSize(12).fillColor(SKYMASTER_COLORS.textDark)
        .text(kpi.value, kpiX + 10, currentY + 20, { width: kpiWidth - 20, ellipsis: true });
    });

    currentY += 52;

    // 3. Tabla estructurada con paginación automática
    const colWidths = reportColRatios.map(r => Math.floor(contentWidth * r));
    const rowHeight = 20;
    const pageBottomLimit = doc.page.height - 65;

    const drawTableHeader = (y) => {
      doc.rect(margin, y, contentWidth, 22).fill(SKYMASTER_COLORS.primaryNavy);
      let x = margin;
      reportHeaders.forEach((header, i) => {
        doc.font('Helvetica-Bold').fontSize(7.5).fillColor(SKYMASTER_COLORS.accentGoldLight)
          .text(header, x + 5, y + 7, { width: colWidths[i] - 8, align: 'left', ellipsis: true, lineBreak: false });
        x += colWidths[i];
      });
    };

    drawTableHeader(currentY);
    currentY += 22;

    if (reportRows.length === 0) {
      doc.rect(margin, currentY, contentWidth, 28).fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);
      doc.font('Helvetica').fontSize(8.5).fillColor(SKYMASTER_COLORS.textMuted)
        .text('No hay registros en la base de datos para los filtros seleccionados.', margin, currentY + 9, { width: contentWidth, align: 'center' });
      currentY += 28;
    } else {
      reportRows.forEach((row, rowIndex) => {
        if (currentY + rowHeight > pageBottomLimit) {
          doc.addPage();
          currentY = margin;
          drawTableHeader(currentY);
          currentY += 22;
        }

        const bg = rowIndex % 2 === 0 ? '#FFFFFF' : SKYMASTER_COLORS.surfaceLight;
        doc.rect(margin, currentY, contentWidth, rowHeight).fill(bg);
        doc.moveTo(margin, currentY + rowHeight).lineTo(margin + contentWidth, currentY + rowHeight)
          .lineWidth(0.5).strokeColor(SKYMASTER_COLORS.borderLight).stroke();

        let x = margin;
        row.forEach((cell, i) => {
          doc.font('Helvetica').fontSize(7.5).fillColor(SKYMASTER_COLORS.textDark)
            .text(String(cell), x + 5, currentY + 6, { width: colWidths[i] - 8, align: 'left', ellipsis: true, lineBreak: false });
          x += colWidths[i];
        });

        currentY += rowHeight;
      });
    }

    // 4. Notas opcionales
    if (notes) {
      currentY += 14;
      if (currentY + 36 > pageBottomLimit) {
        doc.addPage();
        currentY = margin;
      }
      doc.roundedRect(margin, currentY, contentWidth, 30, 4).fillAndStroke(SKYMASTER_COLORS.softBlue, SKYMASTER_COLORS.borderLight);
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor(SKYMASTER_COLORS.primaryBlue)
        .text('OBSERVACIONES:', margin + 10, currentY + 6);
      doc.font('Helvetica').fontSize(7.5).fillColor(SKYMASTER_COLORS.textDark)
        .text(notes, margin + 10, currentY + 16, { width: contentWidth - 20, ellipsis: true });
      currentY += 34;
    }

    // 5. Certificación digital y firma
    currentY += 22;
    if (currentY + 65 > pageBottomLimit) {
      doc.addPage();
      currentY = margin;
    }

    doc.moveTo(margin, currentY).lineTo(margin + contentWidth, currentY)
      .lineWidth(0.6).strokeColor(SKYMASTER_COLORS.borderLight).stroke();
    currentY += 12;

    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(SKYMASTER_COLORS.textDark)
      .text('CERTIFICACIÓN DIGITAL:', margin, currentY);
    doc.font('Courier').fontSize(6.8).fillColor(SKYMASTER_COLORS.textMuted)
      .text(`SHA-256: ${verifyHash}`, margin, currentY + 11);
    doc.font('Helvetica').fontSize(6.8).fillColor(SKYMASTER_COLORS.textMuted)
      .text('Documento emitido desde el Panel Administrativo SkyMaster.', margin, currentY + 22);

    const sigX = margin + contentWidth - 170;
    doc.moveTo(sigX, currentY + 22).lineTo(sigX + 160, currentY + 22)
      .lineWidth(1).strokeColor(SKYMASTER_COLORS.textDark).stroke();
    doc.font('Helvetica-Bold').fontSize(8).fillColor(SKYMASTER_COLORS.textDark)
      .text(userName.toUpperCase(), sigX, currentY + 26, { width: 160, align: 'center', ellipsis: true });
    doc.font('Helvetica').fontSize(7).fillColor(SKYMASTER_COLORS.textMuted)
      .text('Administración SkyMaster', sigX, currentY + 37, { width: 160, align: 'center' });

    // 6. Pie de página paginado
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.font('Helvetica').fontSize(7).fillColor(SKYMASTER_COLORS.textMuted).text(
        `SkyMaster Aviation Corporation • Documento Oficial | Página ${i + 1} de ${pages.count}`,
        margin,
        doc.page.height - 30,
        { width: contentWidth, align: 'center' }
      );
    }

    doc.end();
  } catch (error) {
    console.error('Error generando PDF en adminController:', error);
    next(error);
  }
};

/**
 * [Dionkel] Obtener resumen de métricas reales (API JSON)
 */
const getMetricsSummary = async (req, res, next) => {
  try {
    const { aircraftsList, partsList, chartersList, candidatesList, usersList } = await loadDashboardDatasets();

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      totals: {
        aircrafts: aircraftsList.length,
        parts: partsList.length,
        charters: chartersList.length,
        candidates: candidatesList.length,
        admins: usersList.length
      },
      fleetStatus: {
        available: aircraftsList.filter(a => a.status === 'available').length,
        reserved: aircraftsList.filter(a => a.status === 'reserved').length,
        sold: aircraftsList.filter(a => a.status === 'sold').length
      },
      charterStatus: {
        pending: chartersList.filter(c => c.status === 'pending').length,
        confirmed: chartersList.filter(c => c.status === 'confirmed').length,
        inFlight: chartersList.filter(c => c.status === 'in_flight').length,
        completed: chartersList.filter(c => c.status === 'completed').length
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  showDashboard,
  generateReportPDF,
  getMetricsSummary
};
