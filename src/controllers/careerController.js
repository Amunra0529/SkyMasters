/**
 * ===================================================
 * Controlador: careerController
 * Responsable Asignado: Osuna
 * Tareas:
 *  - Portal Publico: Bolsa de trabajo y formulario de postulacion (careers.ejs)
 *  - Portal Admin: Gestion de postulantes y curriculums (admin/candidatos.ejs)
 *  - Manejo de estados de seleccion de candidatos (En revision, Entrevista, Aceptado)
 * ===================================================
 */

const Candidate = require('../models/Candidate');
const { createSkyMasterPDF, drawSkyMasterHeader, SKYMASTER_COLORS } = require('../utils/pdfHeader');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const CV_UPLOAD_DIR = path.join(__dirname, '../../public/uploads/cv');
if (!fs.existsSync(CV_UPLOAD_DIR)) {
  fs.mkdirSync(CV_UPLOAD_DIR, { recursive: true });
}

// Configuracion Multer para subida de CVs en PDF (max 5 MB)
const cvStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, CV_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.pdf';
    const baseRaw = path.basename(file.originalname, ext);
    const safeBase = baseRaw
      .replace(/[^a-zA-Z0-9.\-_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || 'curriculum';

    let finalName = `${safeBase}${ext}`;
    let counter = 2;
    while (fs.existsSync(path.join(CV_UPLOAD_DIR, finalName))) {
      finalName = `${safeBase}_${counter}${ext}`;
      counter += 1;
    }
    cb(null, finalName);
  }
});

const cvUpload = multer({
  storage: cvStorage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Solo se permiten archivos PDF'));
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

// Mostrar portal publico de bolsa de trabajo y vacantes
const showPublicCareers = async (req, res, next) => {
  try {
    const vacancies = [
      {
        id: 1,
        title: 'Piloto al Mando / Capitán de Vuelo',
        position_name: 'Piloto / Capitán',
        department: 'Operaciones de Vuelo & Flota Ejecutiva',
        location: 'Base Principal / Rutas Internacionales',
        type: 'Tiempo Completo',
        image: '/img/Capitan de vuelo.jpg',
        image_position: 'center 15%',
        category: 'Operaciones de Vuelo',
        badge: 'Flota Pesada VIP',
        description: 'Comanda reactores ejecutivos de largo alcance en misiones corporativas internacionales bajo los más altos estándares de seguridad.',
        highlights: ['Licencia ATP / ICAO', 'Simulador CAE 100% Cubierto', 'Roster 15/15']
      },
      {
        id: 2,
        title: 'Tripulante de Cabina de Pasajeros (TCP / VIP)',
        position_name: 'Tripulante de Cabina',
        department: 'Servicio a Bordo & Seguridad de Cabina',
        location: 'Base Principal / Red de Rutas',
        type: 'Tiempo Completo',
        image: '/img/tripulante de cabina.jpg',
        category: 'Hospitalidad VIP',
        badge: 'Servicio de Lujo',
        description: 'Brinda una experiencia de servicio de primera clase, protocolo corporativo y máxima seguridad a nuestros pasajeros distinguidos en cabina.',
        highlights: ['Inglés Fluido (C1)', 'Protocolo de Alta Gama', 'Seguro Médico Global']
      },
      {
        id: 3,
        title: 'Técnico en Mantenimiento Aeronáutico (TMA) / Mecánico',
        position_name: 'Mecánico',
        department: 'Mantenimiento, Hangares & Soporte Técnico',
        location: 'Hangar Central / Base Técnica',
        type: 'Tiempo Completo',
        image: '/img/mecanico.jpg',
        image_position: 'center top',
        category: 'Ingeniería Aeronáutica',
        badge: 'Mantenimiento Mayor',
        description: 'Responsable de la inspección técnica, mantenimiento preventivo y certificación de aeronavegabilidad de reactores ejecutivos.',
        highlights: ['Certificación FAA / INAC', 'Aviónica & Turbofanes', 'Capacitación Fabril']
      }
    ];
    let successMessage = null;
    let errorMessage = null;
    if (req.query.success === 'true') {
      successMessage = '¡Gracias por postularte a SkyMaster! Tu información y CV han sido recibidos con éxito por Recursos Humanos.';
    }
    if (req.query.error === 'upload') {
      errorMessage = 'Ocurrió un error al subir el CV. Verifica que sea un PDF menor a 5MB.';
    }
    if (req.query.error === 'duplicate' && req.query.msg) {
      errorMessage = decodeURIComponent(req.query.msg);
    }
    res.render('careers', { title: 'Bolsa de Trabajo y Carreras | SkyMaster', vacancies, successMessage, errorMessage });
  } catch (error) { next(error); }
};

// Procesar postulacion publica
const submitApplication = (req, res, next) => {
  const upload = cvUpload.single('cv_file');
  upload(req, res, async (err) => {
    if (err) {
      console.error('Error al subir CV público:', err);
      return res.redirect('/careers?error=upload');
    }

    try {
      const data = { ...req.body };
      const { email, phone } = data;

      // ── Validación: solo 1 postulación cada 24 horas por email o teléfono ──
      const recent = await Candidate.checkRecentSubmission(email, phone);
      if (recent) {
        const submitted = new Date(recent.created_at);
        const nextAllowed = new Date(submitted.getTime() + 24 * 60 * 60 * 1000);
        const nowMs = Date.now();
        const remainMs = nextAllowed.getTime() - nowMs;
        const remainH = Math.ceil(remainMs / (1000 * 60 * 60));
        const msg = encodeURIComponent(
          `Ya existe una postulación reciente con ese correo o teléfono. Podrás volver a postular en aprox. ${remainH} hora${remainH !== 1 ? 's' : ''}.`
        );
        return res.redirect(`/careers?error=duplicate&msg=${msg}`);
      }

      if (req.file) {
        data.resume_url = `/uploads/cv/${req.file.filename}`;
      }

      await Candidate.create(data);

      res.redirect('/careers?success=true');
    } catch (error) {
      next(error);
    }
  });
};

// Cargos estándar disponibles en la bolsa de trabajo
const STANDARD_POSITIONS = [
  'Piloto al Mando / Capitán de Vuelo',
  'Tripulante de Cabina de Pasajeros (TCP / VIP)',
  'Técnico en Mantenimiento Aeronáutico (TMA) / Mecánico'
];

// Deduplicar valores de texto respetando la primera capitalización y ordenando alfabéticamente
function getUniqueSorted(values) {
  const map = new Map();
  values.forEach(v => {
    const clean = String(v || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!map.has(key)) map.set(key, clean);
  });
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'es'));
}

// Mostrar panel administrativo de candidatos
const showAdminCandidates = async (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim();
    const positionFilter = String(req.query.position || '').trim();
    const cleanQuery = String(req.query.q || '').trim().slice(0, 50);
    const PAGE_SIZE = 10;

    const allCandidates = await Candidate.getAll();
    const positions = getUniqueSorted([...STANDARD_POSITIONS, ...allCandidates.map(c => c.position)]);

    let filtered = allCandidates;
    if (status) filtered = filtered.filter(c => c.status === status);
    if (positionFilter) {
      const targetPos = positionFilter.toLowerCase();
      filtered = filtered.filter(c => String(c.position || '').trim().toLowerCase() === targetPos);
    }
    if (cleanQuery) {
      const search = cleanQuery.toLowerCase();
      filtered = filtered.filter(c =>
        (c.full_name || '').toLowerCase().includes(search) ||
        (c.email || '').toLowerCase().includes(search) ||
        (c.position || '').toLowerCase().includes(search) ||
        (c.country || '').toLowerCase().includes(search)
      );
    }

    const totalItems = filtered.length;
    const stats = {
      total: totalItems,
      in_review: filtered.filter(c => c.status === 'in_review').length,
      interview: filtered.filter(c => c.status === 'interview').length,
      accepted: filtered.filter(c => c.status === 'accepted').length,
      rejected: filtered.filter(c => c.status === 'rejected').length
    };

    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    const parsedPage = parseInt(req.query.page, 10);
    const currentPage = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : Math.min(parsedPage, totalPages);
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const candidates = filtered.slice(startIdx, startIdx + PAGE_SIZE);

    let successMessage = null;
    if (req.query.success === 'added') successMessage = 'Candidato agregado correctamente.';
    if (req.query.success === 'edited') successMessage = 'Candidato actualizado correctamente.';
    if (req.query.success === 'deleted') successMessage = 'Candidato eliminado correctamente.';
    if (req.query.success === 'status') successMessage = 'Estado del candidato actualizado.';

    res.render('admin/candidatos', {
      title: 'Gestion de Postulantes | SkyMaster Admin',
      candidates,
      positions,
      stats,
      pagination: {
        currentPage,
        totalPages,
        totalItems,
        pageSize: PAGE_SIZE,
        from: totalItems > 0 ? startIdx + 1 : 0,
        to: Math.min(startIdx + PAGE_SIZE, totalItems)
      },
      statusFilter: status,
      positionFilter,
      query: cleanQuery,
      successMessage
    });
  } catch (error) { next(error); }
};

// Actualizar estado de postulacion
const updateCandidateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ['in_review', 'interview', 'accepted', 'rejected'];
    if (validStatuses.includes(status)) await Candidate.updateStatus(id, status);
    res.redirect('/admin/candidatos?success=status');
  } catch (error) { next(error); }
};

// Anadir candidato manualmente con subida opcional de CV PDF
const addCandidate = (req, res, next) => {
  cvUpload.single('resume_file')(req, res, async (err) => {
    try {
      if (err) console.error('[Multer] Error subiendo CV:', err.message);
      const data = { ...req.body };
      if (req.file) data.resume_url = `/uploads/cv/${req.file.filename}`;
      await Candidate.create(data);
      res.redirect('/admin/candidatos?success=added');
    } catch (error) { next(error); }
  });
};

// Editar candidato existente (incluye reemplazo opcional de CV PDF)
const editCandidate = (req, res, next) => {
  cvUpload.single('resume_file')(req, res, async (err) => {
    try {
      if (err) {
        console.error('[Multer] Error actualizando CV:', err.message);
        return res.redirect('/admin/candidatos?error=upload');
      }
      const { id } = req.params;
      const data = { ...req.body };
      if (req.file) {
        data.resume_url = `/uploads/cv/${req.file.filename}`;
      }
      await Candidate.update(id, data);
      res.redirect('/admin/candidatos?success=edited');
    } catch (error) { next(error); }
  });
};

// Eliminar candidato
const deleteCandidate = async (req, res, next) => {
  try {
    const { id } = req.params;
    await Candidate.delete(id);
    res.redirect('/admin/candidatos?success=deleted');
  } catch (error) { next(error); }
};

// [Osuna] Servir CV en linea para el visor del modal
const viewCv = (req, res, next) => {
  try {
    const fileParam = req.query.file;
    if (!fileParam) return res.status(400).send('Archivo no especificado');

    // Convertir la ruta web /uploads/cv/... a ruta absoluta del sistema de archivos
    const fileName = path.basename(fileParam);
    const filePath = path.join(__dirname, '../../public/uploads/cv', fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).send('Archivo CV no encontrado.');
    }

    res.set('X-Frame-Options', 'SAMEORIGIN');
    res.sendFile(filePath, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline' // <-- ESTO ES CLAVE PARA QUE NO SE DESCARGUE
      }
    });
  } catch (error) {
    next(error);
  }
};

const COUNTRY_DIAL_CODES = ['+1809', '+593', '+507', '+506', '+502', '+58', '+57', '+34', '+52', '+54', '+56', '+51', '+55', '+53', '+44', '+33', '+49', '+39', '+1'];

// Formatea un teléfono E.164 (ej. +584125685745) solo para visualización (+58 412-568-5745)
function formatPhoneDisplay(raw) {
  const str = String(raw || '').trim();
  if (!str) return '';
  if (/[\s\-]/.test(str)) return str;
  const code = COUNTRY_DIAL_CODES.find(c => str.startsWith(c)) || '';
  if (!code) return str;
  const d = str.slice(code.length).replace(/\D/g, '');
  if (!d) return str;
  if (d.length === 10) return `${code} ${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  if (d.length === 9)  return `${code} ${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  if (d.length === 8)  return `${code} ${d.slice(0, 4)}-${d.slice(4)}`;
  return `${code} ${d}`;
}

// Divide texto largo (ej. nombres de archivo con guiones bajos) en líneas reales sin caracteres invisibles
function wrapTextForPdf(doc, text, maxWidth) {
  const str = String(text || '');
  if (!str) return '';
  const result = [];
  for (const paragraph of str.split('\n')) {
    if (doc.widthOfString(paragraph) <= maxWidth) {
      result.push(paragraph);
      continue;
    }
    const tokens = paragraph.match(/[^\s_\-.]+[\s_\-.]*|[\s_\-.]+/g) || [paragraph];
    let current = '';
    for (const token of tokens) {
      const candidate = current + token;
      if (doc.widthOfString(candidate) <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          result.push(current);
          current = '';
        }
        if (doc.widthOfString(token) <= maxWidth) {
          current = token;
        } else {
          // Corte por carácter si un solo segmento excede el ancho
          let piece = '';
          for (const ch of token) {
            if (piece && doc.widthOfString(piece + ch) > maxWidth) {
              result.push(piece);
              piece = ch;
            } else {
              piece += ch;
            }
          }
          current = piece;
        }
      }
    }
    if (current) result.push(current);
  }
  return result.join('\n');
}

// [Osuna] Generar reporte PDF general de postulantes (respetando filtros)
const exportCandidatesPdf = async (req, res, next) => {
  try {
    const { q, status, position } = req.query;
    const cleanQ = String(q || '').trim().slice(0, 50);
    const cleanPosition = String(position || '').trim();
    const statusMap = {
      in_review: { label: 'En Revisión', color: '#B45309', bg: '#FEF3C7' },
      interview: { label: 'Entrevista', color: '#2563EB', bg: '#EFF6FF' },
      accepted:  { label: 'Aceptado', color: '#16A34A', bg: '#DCFCE7' },
      rejected:  { label: 'Rechazado', color: '#DC2626', bg: '#FEE2E2' }
    };

    let candidates = await Candidate.getAll();
    if (status) candidates = candidates.filter(c => c.status === status);
    if (cleanPosition) {
      const targetPos = cleanPosition.toLowerCase();
      candidates = candidates.filter(c => String(c.position || '').trim().toLowerCase() === targetPos);
    }
    if (cleanQ) {
      const search = cleanQ.toLowerCase();
      candidates = candidates.filter(c =>
        (c.full_name || '').toLowerCase().includes(search) ||
        (c.email || '').toLowerCase().includes(search) ||
        (c.position || '').toLowerCase().includes(search) ||
        (c.country || '').toLowerCase().includes(search)
      );
    }

    const total = candidates.length;
    const reviewCount = candidates.filter(c => c.status === 'in_review').length;
    const interviewCount = candidates.filter(c => c.status === 'interview').length;
    const acceptedCount = candidates.filter(c => c.status === 'accepted').length;
    const rejectedCount = candidates.filter(c => c.status === 'rejected').length;

    const filterNote = [];
    if (status && statusMap[status]) filterNote.push(`Estado: ${statusMap[status].label}`);
    if (cleanPosition) filterNote.push(`Cargo: ${cleanPosition}`);
    if (cleanQ) filterNote.push(`Búsqueda: "${cleanQ}"`);

    const subtitulo = filterNote.length
      ? `Listado filtrado (${filterNote.join(' · ')})`
      : 'Consolidado oficial de postulaciones, tripulación y personal técnico';

    const userName = req.session?.user?.name || 'Administrador SkyMaster';
    const now = new Date();
    const codeSuffix = String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');

    const { doc, contentStartY, margin, contentWidth } = createSkyMasterPDF({
      size: 'LETTER',
      margin: 45,
      titulo: 'REPORTE DE BOLSA DE TRABAJO Y POSTULANTES',
      subtitulo,
      modulo: 'Bolsa de Trabajo',
      codigo: `SM-CAR-${now.getFullYear()}-${codeSuffix}`,
      generadoPor: userName,
      clasificacion: 'Confidencial'
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="skymaster-postulantes.pdf"');
    doc.pipe(res);

    // Franja de KPIs
    let y = contentStartY;
    const kpiGap = 8;
    const kpiW = (contentWidth - kpiGap * 4) / 5;
    const kpiH = 44;
    const kpis = [
      { label: 'TOTAL', value: total, color: '#0F172A', accent: '#F59E0B' },
      { label: 'EN REVISIÓN', value: reviewCount, color: '#B45309', accent: '#F59E0B' },
      { label: 'ENTREVISTAS', value: interviewCount, color: '#2563EB', accent: '#2563EB' },
      { label: 'ACEPTADOS', value: acceptedCount, color: '#16A34A', accent: '#16A34A' },
      { label: 'RECHAZADOS', value: rejectedCount, color: '#DC2626', accent: '#DC2626' }
    ];

    kpis.forEach((kpi, idx) => {
      const kx = margin + idx * (kpiW + kpiGap);
      doc.roundedRect(kx, y, kpiW, kpiH, 4).fillAndStroke('#F8FAFC', '#E2E8F0');
      doc.rect(kx, y, kpiW, 2.5).fill(kpi.accent);
      doc.font('Helvetica-Bold').fontSize(14).fillColor(kpi.color)
        .text(String(kpi.value), kx, y + 10, { width: kpiW, align: 'center', lineBreak: false });
      doc.font('Helvetica-Bold').fontSize(5.8).fillColor('#64748B')
        .text(kpi.label, kx, y + 29, { width: kpiW, align: 'center', characterSpacing: 0.4, lineBreak: false });
    });

    y += kpiH + 18;

    // Configuración de columnas de la tabla
    const cols = [
      { label: 'CANDIDATO / CONTACTO', w: contentWidth * 0.30, align: 'left' },
      { label: 'POSICIÓN', w: contentWidth * 0.25, align: 'left' },
      { label: 'UBICACIÓN', w: contentWidth * 0.16, align: 'left' },
      { label: 'LIC / PAS', w: contentWidth * 0.09, align: 'center' },
      { label: 'ESTADO', w: contentWidth * 0.11, align: 'center' },
      { label: 'FECHA', w: contentWidth * 0.09, align: 'center' }
    ];

    const drawTableHeader = (topY) => {
      doc.roundedRect(margin, topY, contentWidth, 24, 3).fill('#EFF6FF');
      doc.rect(margin, topY + 22.5, contentWidth, 1.5).fill('#2563EB');
      let cx = margin;
      cols.forEach(col => {
        doc.font('Helvetica-Bold').fontSize(6.2).fillColor('#0F172A')
          .text(col.label, cx + 6, topY + 8, { width: col.w - 12, align: col.align, lineBreak: false });
        cx += col.w;
      });
      return topY + 24;
    };

    const drawFooter = (pageNum) => {
      const fy = doc.page.height - 30;
      const prevBottom = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc.moveTo(margin, fy - 6).lineTo(margin + contentWidth, fy - 6)
        .lineWidth(0.5).strokeColor('#E2E8F0').stroke();
      doc.font('Helvetica').fontSize(6.8).fillColor('#64748B')
        .text('SkyMaster Aviation Corporation — Reporte Confidencial de Bolsa de Trabajo', margin, fy, {
          width: contentWidth - 70, lineBreak: false
        });
      doc.font('Helvetica-Bold').fontSize(6.8).fillColor('#0F172A')
        .text(`Página ${pageNum}`, margin, fy, {
          width: contentWidth, align: 'right', lineBreak: false
        });
      doc.page.margins.bottom = prevBottom;
    };

    let pageNum = 1;
    const maxY = doc.page.height - 52;

    if (candidates.length === 0) {
      doc.roundedRect(margin, y, contentWidth, 56, 4).fillAndStroke('#F8FAFC', '#E2E8F0');
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A')
        .text('No se encontraron postulantes para los filtros seleccionados.', margin, y + 22, {
          width: contentWidth, align: 'center', lineBreak: false
        });
    } else {
      y = drawTableHeader(y);

      candidates.forEach((c, index) => {
        const rowH = 34;
        if (y + rowH > maxY) {
          drawFooter(pageNum);
          doc.addPage();
          pageNum += 1;
          const nextLayout = drawSkyMasterHeader(doc, {
            titulo: 'REPORTE DE BOLSA DE TRABAJO Y POSTULANTES',
            subtitulo: `${subtitulo} (continuación)`,
            modulo: 'Bolsa de Trabajo',
            codigo: `SM-CAR-${now.getFullYear()}-${codeSuffix}`,
            generadoPor: userName,
            clasificacion: 'Confidencial'
          });
          y = drawTableHeader(nextLayout.contentStartY);
        }

        if (index % 2 === 1) {
          doc.rect(margin, y, contentWidth, rowH).fill('#F8FAFC');
        }
        doc.moveTo(margin, y + rowH).lineTo(margin + contentWidth, y + rowH)
          .lineWidth(0.5).strokeColor('#E2E8F0').stroke();

        const st = statusMap[c.status] || { label: c.status || '—', color: '#64748B', bg: '#F1F5F9' };
        const fullName = c.full_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Sin nombre';
        const contactLine = [c.email, formatPhoneDisplay(c.phone)].filter(Boolean).join(' · ') || '—';
        const locationLine = [c.city, c.country].filter(Boolean).join(', ') || '—';
        const licPas = `${c.has_license === 'Si' ? 'Sí' : 'No'} / ${c.has_passport === 'Si' ? 'Sí' : 'No'}`;
        const dateStr = c.created_at
          ? new Date(c.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit' })
          : '—';

        let cx = margin;
        // Col 0: Nombre + contacto
        doc.font('Helvetica-Bold').fontSize(7.6).fillColor('#0F172A')
          .text(fullName, cx + 6, y + 7, { width: cols[0].w - 12, ellipsis: true, lineBreak: false });
        doc.font('Helvetica').fontSize(6.2).fillColor('#64748B')
          .text(contactLine, cx + 6, y + 19, { width: cols[0].w - 12, ellipsis: true, lineBreak: false });
        cx += cols[0].w;

        // Col 1: Posición
        doc.font('Helvetica').fontSize(6.8).fillColor('#1E293B')
          .text(c.position || '—', cx + 6, y + 12, { width: cols[1].w - 12, ellipsis: true, lineBreak: false });
        cx += cols[1].w;

        // Col 2: Ubicación
        doc.font('Helvetica').fontSize(6.8).fillColor('#475569')
          .text(locationLine, cx + 6, y + 12, { width: cols[2].w - 12, ellipsis: true, lineBreak: false });
        cx += cols[2].w;

        // Col 3: Licencia / Pasaporte
        doc.font('Helvetica-Bold').fontSize(6.6).fillColor('#0F172A')
          .text(licPas, cx + 2, y + 13, { width: cols[3].w - 4, align: 'center', lineBreak: false });
        cx += cols[3].w;

        // Col 4: Estado (pill)
        const pillW = cols[4].w - 8;
        doc.roundedRect(cx + 4, y + 10, pillW, 14, 7).fill(st.bg);
        doc.font('Helvetica-Bold').fontSize(5.7).fillColor(st.color)
          .text(st.label.toUpperCase(), cx + 4, y + 14.5, { width: pillW, align: 'center', lineBreak: false });
        cx += cols[4].w;

        // Col 5: Fecha
        doc.font('Helvetica').fontSize(6.6).fillColor('#64748B')
          .text(dateStr, cx + 2, y + 13, { width: cols[5].w - 4, align: 'center', lineBreak: false });

        y += rowH;
      });
    }

    drawFooter(pageNum);
    doc.end();
  } catch (error) {
    next(error);
  }
};

// [Osuna] Generar ficha PDF individual de un candidato
const exportCandidateDetailPdf = async (req, res, next) => {
  try {
    const { id } = req.params;
    const c = await Candidate.getById(id);
    if (!c) return res.status(404).send('Candidato no encontrado.');

    const statusMap = {
      in_review: { label: 'En Revisión', color: '#B45309', bg: '#FEF3C7' },
      interview: { label: 'Entrevista', color: '#2563EB', bg: '#EFF6FF' },
      accepted:  { label: 'Aceptado', color: '#16A34A', bg: '#DCFCE7' },
      rejected:  { label: 'Rechazado', color: '#DC2626', bg: '#FEE2E2' }
    };
    const st = statusMap[c.status] || { label: c.status || '—', color: '#64748B', bg: '#F1F5F9' };
    const fullName = c.full_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Candidato';
    const userName = req.session?.user?.name || 'Administrador SkyMaster';
    const code = `SM-CAN-${String(c.id).padStart(4, '0')}`;

    const { doc, contentStartY, margin, contentWidth } = createSkyMasterPDF({
      size: 'LETTER',
      margin: 45,
      titulo: 'FICHA DE POSTULANTE',
      subtitulo: `Expediente individual — ${fullName}`,
      modulo: 'Bolsa de Trabajo',
      codigo: code,
      generadoPor: userName,
      clasificacion: 'Confidencial'
    });

    const safeName = fullName.replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="ficha-${safeName}.pdf"`);
    doc.pipe(res);

    let y = contentStartY;

    // Tarjeta de encabezado del candidato
    doc.roundedRect(margin, y, contentWidth, 64, 5).fillAndStroke('#EFF6FF', '#CBD5E1');
    doc.rect(margin, y, 4, 64).fill('#2563EB');

    doc.font('Helvetica-Bold').fontSize(14).fillColor('#0F172A')
      .text(fullName, margin + 16, y + 14, { width: contentWidth - 150, ellipsis: true, lineBreak: false });
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#B45309')
      .text(c.position || 'Postulante', margin + 16, y + 36, { width: contentWidth - 150, ellipsis: true, lineBreak: false });

    // Badge de estado a la derecha
    const badgeW = 104;
    const badgeX = margin + contentWidth - badgeW - 14;
    doc.roundedRect(badgeX, y + 20, badgeW, 24, 12).fillAndStroke(st.bg, st.color);
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(st.color)
      .text(st.label.toUpperCase(), badgeX, y + 28, { width: badgeW, align: 'center', lineBreak: false });

    y += 80;

    // helper para bloques de información con altura dinámica (responsiva a textos largos)
    const measureSectionBox = (items, width) => {
      const textW = width - 24;
      doc.font('Helvetica-Bold').fontSize(8.2);
      let h = 24 + 10; // cabecera + padding superior
      items.forEach(item => {
        const wrapped = wrapTextForPdf(doc, String(item.value || '—'), textW);
        item._wrapped = wrapped;
        const valH = doc.heightOfString(wrapped, { width: textW });
        item._valH = Math.max(11, valH);
        h += 9 + item._valH + 8;
      });
      return h + 2;
    };

    const drawSectionBox = (title, items, startX, startY, width, forcedHeight = null) => {
      const textW = width - 24;
      const boxH = forcedHeight || measureSectionBox(items, width);
      doc.roundedRect(startX, startY, width, boxH, 4).fillAndStroke('#FFFFFF', '#E2E8F0');
      doc.save();
      doc.roundedRect(startX, startY, width, boxH, 4).clip();
      doc.rect(startX, startY, width, 24).fill('#F8FAFC');
      doc.restore();
      doc.moveTo(startX, startY + 24).lineTo(startX + width, startY + 24)
        .lineWidth(0.6).strokeColor('#E2E8F0').stroke();
      doc.font('Helvetica-Bold').fontSize(7.2).fillColor('#2563EB')
        .text(title.toUpperCase(), startX + 12, startY + 9, { characterSpacing: 0.6, lineBreak: false });

      let iy = startY + 34;
      items.forEach(item => {
        doc.font('Helvetica-Bold').fontSize(8.2);
        const valText = item._wrapped || wrapTextForPdf(doc, String(item.value || '—'), textW);
        doc.font('Helvetica-Bold').fontSize(6.5).fillColor('#64748B')
          .text(item.label.toUpperCase(), startX + 12, iy, { width: textW, lineBreak: false });
        doc.font('Helvetica-Bold').fontSize(8.2).fillColor(item.color || '#0F172A')
          .text(valText, startX + 12, iy + 9, { width: textW, lineBreak: true });
        iy += 9 + (item._valH || doc.heightOfString(valText, { width: textW })) + 8;
      });
      return boxH;
    };

    const colGap = 14;
    const halfW = (contentWidth - colGap) / 2;

    const row1Left = [
      { label: 'Nombre Completo', value: fullName },
      { label: 'Correo Electrónico', value: c.email || '—' },
      { label: 'Teléfono / WhatsApp', value: formatPhoneDisplay(c.phone) || '—' }
    ];

    const fechaPost = c.created_at
      ? new Date(c.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })
      : '—';

    const row1Right = [
      { label: 'País', value: c.country || '—' },
      { label: 'Ciudad', value: c.city || '—' },
      { label: 'Fecha de Postulación', value: fechaPost }
    ];

    const row1H = Math.max(measureSectionBox(row1Left, halfW), measureSectionBox(row1Right, halfW));
    drawSectionBox('Datos de Contacto', row1Left, margin, y, halfW, row1H);
    drawSectionBox('Ubicación y Registro', row1Right, margin + halfW + colGap, y, halfW, row1H);

    y += row1H + 14;

    const row2Left = [
      {
        label: 'Licencia de Vuelo Vigente',
        value: c.has_license === 'Si' ? 'Sí — Vigente' : 'No',
        color: c.has_license === 'Si' ? '#16A34A' : '#DC2626'
      },
      {
        label: 'Pasaporte Vigente',
        value: c.has_passport === 'Si' ? 'Sí — Vigente' : 'No',
        color: c.has_passport === 'Si' ? '#16A34A' : '#DC2626'
      }
    ];

    const rawCvName = c.resume_url ? path.basename(c.resume_url) : '—';

    const row2Right = [
      {
        label: 'Estado del Documento',
        value: c.resume_url ? 'PDF adjunto en expediente' : 'No adjuntado',
        color: c.resume_url ? '#16A34A' : '#64748B'
      },
      {
        label: 'Archivo',
        value: rawCvName
      }
    ];

    const row2H = Math.max(measureSectionBox(row2Left, halfW), measureSectionBox(row2Right, halfW));
    drawSectionBox('Documentación Aeronáutica', row2Left, margin, y, halfW, row2H);
    drawSectionBox('Currículum Vitae (CV)', row2Right, margin + halfW + colGap, y, halfW, row2H);

    y += row2H + 14;

    // Idiomas (con altura dinámica también)
    const langText = c.languages || 'No especificado';
    doc.font('Helvetica').fontSize(9);
    const langTextH = Math.max(14, doc.heightOfString(langText, { width: contentWidth - 24 }));
    const langBoxH = 24 + 10 + langTextH + 12;
    doc.roundedRect(margin, y, contentWidth, langBoxH, 4).fillAndStroke('#FFFFFF', '#E2E8F0');
    doc.save();
    doc.roundedRect(margin, y, contentWidth, langBoxH, 4).clip();
    doc.rect(margin, y, contentWidth, 24).fill('#F8FAFC');
    doc.restore();
    doc.moveTo(margin, y + 24).lineTo(margin + contentWidth, y + 24)
      .lineWidth(0.6).strokeColor('#E2E8F0').stroke();
    doc.font('Helvetica-Bold').fontSize(7.2).fillColor('#2563EB')
      .text('IDIOMAS Y COMPETENCIAS', margin + 12, y + 9, { characterSpacing: 0.6, lineBreak: false });
    doc.font('Helvetica').fontSize(9).fillColor('#0F172A')
      .text(langText, margin + 12, y + 34, { width: contentWidth - 24 });

    // Footer sin disparar página en blanco extra
    const fy = doc.page.height - 30;
    const prevBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.moveTo(margin, fy - 6).lineTo(margin + contentWidth, fy - 6)
      .lineWidth(0.5).strokeColor('#E2E8F0').stroke();
    doc.font('Helvetica').fontSize(6.8).fillColor('#64748B')
      .text(`SkyMaster Aviation Corporation — Expediente Confidencial ${code}`, margin, fy, {
        width: contentWidth - 70, lineBreak: false
      });
    doc.font('Helvetica-Bold').fontSize(6.8).fillColor('#0F172A')
      .text('Página 1', margin, fy, {
        width: contentWidth, align: 'right', lineBreak: false
      });
    doc.page.margins.bottom = prevBottom;

    doc.end();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  showPublicCareers,
  submitApplication,
  showAdminCandidates,
  updateCandidateStatus,
  addCandidate,
  editCandidate,
  deleteCandidate,
  viewCv,
  exportCandidatesPdf,
  exportCandidateDetailPdf
};
