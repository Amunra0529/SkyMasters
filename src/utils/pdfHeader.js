/**
 * ==============================================================================
 * Utilidad Reutilizable: Cabecera Corporativa de PDFs (SkyMaster)
 * Responsable Base: Dionkel (Dashboard de Métricas y PDFs)
 * Uso: Compartido por todos los módulos del sistema (Ventas/Inventario,
 *      Charters/Operaciones, Postulantes, Configuración y Dashboard).
 *
 * Ejemplo rápido de uso en cualquier controlador:
 * ------------------------------------------------------------------------------
 *   const { createSkyMasterPDF } = require('../utils/pdfHeader');
 *
 *   const { doc, contentStartY } = createSkyMasterPDF({
 *     titulo: 'REPORTE DE INVENTARIO DE AERONAVES',
 *     subtitulo: 'Listado actualizado de flota y repuestos disponibles',
 *     modulo: 'Ventas e Inventario',
 *     codigo: 'SM-INV-2026-001',
 *     generadoPor: req.session?.user?.name || 'Administrador',
 *     clasificacion: 'Uso Interno'
 *   });
 *
 *   res.setHeader('Content-Type', 'application/pdf');
 *   res.setHeader('Content-Disposition', 'inline; filename="reporte-inventario.pdf"');
 *   doc.pipe(res);
 *
 *   // A partir de aquí cada módulo agrega su propio contenido (tablas, textos, etc.)
 *   doc.y = contentStartY;
 *   doc.font('Helvetica').fontSize(10).fillColor('#1e293b').text('Contenido del módulo...');
 *
 *   doc.end();
 * ==============================================================================
 */

const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');

// Paleta oficial SkyMaster (sincronizada con public/css/styles.css)
const SKYMASTER_COLORS = {
    primaryNavy: '#070d1e',
    secondaryNavy: '#0f1c3f',
    surfaceNavy: '#15244f',
    accentGold: '#c5a059',
    accentGoldLight: '#e5cf9b',
    textWhite: '#ffffff',
    textLight: '#cbd5e1',
    textMutedOnDark: '#94a3b8',
    textDark: '#0f172a',
    textBody: '#1e293b',
    textMuted: '#64748b',
    surfaceLight: '#f8fafc',
    borderLight: '#e2e8f0'
};

// Rutas absolutas a los logos oficiales del repositorio
const LOGO_WHITE_PATH = path.join(__dirname, '../../public/img/LogoSky.png');
const LOGO_NAVY_PATH = path.join(__dirname, '../../public/img/LogoSky 1.png');

/**
 * Formatea una fecha a formato corporativo legible (DD/MM/YYYY — HH:mm).
 * @param {Date|string} [dateInput]
 * @returns {string}
 */
function formatDate(dateInput) {
    const date = dateInput ? new Date(dateInput) : new Date();
    if (Number.isNaN(date.getTime())) {
        return String(dateInput);
    }
    const pad = (n) => String(n).padStart(2, '0');
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const year = date.getFullYear();
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    return `${day}/${month}/${year}  ${hours}:${minutes}`;
}

/**
 * Genera un código de documento automático si el módulo no envía uno.
 * @param {string} modulo
 * @returns {string}
 */
function generateDefaultCode(modulo = 'GEN') {
    const prefix = modulo
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z]/g, '')
        .slice(0, 3)
        .toUpperCase() || 'GEN';
    const now = new Date();
    const year = now.getFullYear();
    const seq = String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
    return `SM-${prefix}-${year}-${seq}`;
}

/**
 * Dibuja únicamente la cabecera corporativa oficial de SkyMaster sobre un
 * documento PDFDocument existente y deja el cursor listo para el contenido del módulo.
 *
 * @param {PDFDocument} doc - Instancia activa de PDFKit.
 * @param {Object} [options] - Metadatos dinámicos del reporte.
 * @param {string} [options.titulo] - Título principal del reporte/documento.
 * @param {string} [options.subtitulo] - Descripción breve debajo del título.
 * @param {string} [options.modulo] - Nombre del módulo (ej. 'Ventas e Inventario', 'Operaciones Charter').
 * @param {string} [options.codigo] - Código único de referencia (ej. 'SM-INV-2026-001').
 * @param {string} [options.generadoPor] - Usuario o responsable que emite el PDF.
 * @param {Date|string} [options.fecha] - Fecha de emisión (por defecto fecha/hora actual).
 * @param {string} [options.clasificacion] - Etiqueta de confidencialidad (ej. 'Uso Interno', 'Confidencial').
 * @returns {{ contentStartY: number, margin: number, contentWidth: number }}
 */
function drawSkyMasterHeader(doc, options = {}) {
    const {
        titulo = 'REPORTE OPERATIVO CORPORATIVO',
        subtitulo = 'Documento oficial generado desde el Sistema de Gestión SkyMaster',
        modulo = 'Administración General',
        codigo = generateDefaultCode(modulo),
        generadoPor = 'Administrador',
        fecha = new Date(),
        clasificacion = 'Uso Interno'
    } = options;

    const pageWidth = doc.page.width;
    const margin = doc.page.margins?.left || 45;
    const contentWidth = pageWidth - margin * 2;
    const bannerHeight = 98;
    const topAccentHeight = 3;
    const bottomAccentHeight = 3;

    doc.save();

    // =========================================================================
    // 1. BANNER SUPERIOR CORPORATIVO (NAVY + ACENTOS DORADOS + LOGO OFICIAL)
    // =========================================================================

    // Fondo principal Navy
    doc.rect(0, 0, pageWidth, bannerHeight).fill(SKYMASTER_COLORS.primaryNavy);

    // Detalle geométrico sutil en la esquina derecha (estilo ala aeronáutica)
    const wingTopX = pageWidth - 178;
    const wingBottomX = pageWidth - 146;
    doc
        .polygon(
            [wingTopX, 0],
            [pageWidth, 0],
            [pageWidth, bannerHeight],
            [wingBottomX, bannerHeight]
        )
        .fill(SKYMASTER_COLORS.secondaryNavy);

    // Línea diagonal dorada sutil separando el acento geométrico
    doc
        .moveTo(wingTopX, 0)
        .lineTo(wingBottomX, bannerHeight)
        .lineWidth(0.75)
        .strokeColor(SKYMASTER_COLORS.accentGold)
        .strokeOpacity(0.38)
        .stroke();

    doc.strokeOpacity(1);

    // Barra superior dorada
    doc.rect(0, 0, pageWidth, topAccentHeight).fill(SKYMASTER_COLORS.accentGold);

    // Logo Oficial SkyMaster (versión blanca para fondo Navy)
    // Nota: LogoSky.png es 578x432 con contenido visible en Y=[70..324],
    // por eso y=1.5 centra visualmente el logo con precisión en el banner.
    if (fs.existsSync(LOGO_WHITE_PATH)) {
        doc.image(LOGO_WHITE_PATH, margin - 8, 1.5, { width: 144 });
    } else {
        doc
            .font('Helvetica-Bold')
            .fontSize(16)
            .fillColor(SKYMASTER_COLORS.textWhite)
            .text('SKYMASTER GROUP', margin, 36, { lineBreak: false });
    }

    // Separador vertical dorado entre el logo y los datos corporativos
    const dividerX = margin + 148;
    doc
        .moveTo(dividerX, 20)
        .lineTo(dividerX, bannerHeight - 20)
        .lineWidth(0.8)
        .strokeColor(SKYMASTER_COLORS.accentGold)
        .strokeOpacity(0.55)
        .stroke();

    doc.strokeOpacity(1);

    // Bloque central: Razón social y líneas de negocio
    const brandTextX = dividerX + 13;
    doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(SKYMASTER_COLORS.textWhite)
        .text('SKYMASTER AVIATION CORPORATION', brandTextX, 26, {
            characterSpacing: 0.4,
            lineBreak: false
        });

    doc
        .font('Helvetica-Bold')
        .fontSize(6.8)
        .fillColor(SKYMASTER_COLORS.accentGold)
        .text('AVIATION SOLUTIONS  •  WORLDWIDE', brandTextX, 42, {
            characterSpacing: 1.3,
            lineBreak: false
        });

    doc
        .font('Helvetica')
        .fontSize(7.2)
        .fillColor(SKYMASTER_COLORS.textMutedOnDark)
        .text('Venta de Aeronaves  |  Vuelos Chárter  |  Repuestos  |  Tripulación', brandTextX, 57, {
            lineBreak: false
        });

    doc
        .font('Helvetica')
        .fontSize(7)
        .fillColor(SKYMASTER_COLORS.textLight)
        .text('Sistema Integral de Gestión Aeronáutica', brandTextX, 70, {
            lineBreak: false
        });

    // Bloque derecho: Datos de contacto corporativos
    const contactWidth = 135;
    const contactX = pageWidth - margin - contactWidth;

    doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(SKYMASTER_COLORS.accentGoldLight)
        .text('+1 (800) 555-0199', contactX, 26, {
            width: contactWidth,
            align: 'right',
            lineBreak: false
        });

    doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.textLight)
        .text('contacto@skymaster.com', contactX, 40, {
            width: contactWidth,
            align: 'right',
            lineBreak: false
        });

    doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor(SKYMASTER_COLORS.textMutedOnDark)
        .text('www.skymaster.com', contactX, 53, {
            width: contactWidth,
            align: 'right',
            lineBreak: false
        });

    doc
        .font('Helvetica-Bold')
        .fontSize(6.5)
        .fillColor(SKYMASTER_COLORS.accentGold)
        .text('OPERACIONES 24/7/365', contactX, 68, {
            width: contactWidth,
            align: 'right',
            characterSpacing: 0.7,
            lineBreak: false
        });

    // Barra inferior dorada del banner
    doc
        .rect(0, bannerHeight, pageWidth, bottomAccentHeight)
        .fill(SKYMASTER_COLORS.accentGold);

    // =========================================================================
    // 2. BLOQUE DE TÍTULO Y METADATOS DEL DOCUMENTO (DINÁMICO POR MÓDULO)
    // =========================================================================
    const metaBoxY = bannerHeight + bottomAccentHeight + 14; // 115
    const metaBoxHeight = 76;

    // Caja contenedora con fondo claro y borde sutil
    doc
        .roundedRect(margin, metaBoxY, contentWidth, metaBoxHeight, 4)
        .fillAndStroke(SKYMASTER_COLORS.surfaceLight, SKYMASTER_COLORS.borderLight);

    // Franja lateral izquierda Navy recortada a las esquinas redondeadas de la caja
    doc.save();
    doc.roundedRect(margin, metaBoxY, contentWidth, metaBoxHeight, 4).clip();
    doc
        .rect(margin, metaBoxY, 4.5, metaBoxHeight)
        .fill(SKYMASTER_COLORS.primaryNavy);
    doc.restore();

    // Fila superior: Título + Subtítulo (izquierda) y Código del documento (derecha)
    const innerLeftX = margin + 14;
    const codeBoxWidth = 128;
    const titleMaxWidth = contentWidth - codeBoxWidth - 28;

    doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor(SKYMASTER_COLORS.textDark)
        .text(String(titulo).toUpperCase(), innerLeftX, metaBoxY + 10, {
            width: titleMaxWidth,
            ellipsis: true,
            lineBreak: false
        });

    doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(SKYMASTER_COLORS.textMuted)
        .text(subtitulo, innerLeftX, metaBoxY + 26, {
            width: titleMaxWidth,
            ellipsis: true,
            lineBreak: false
        });

    // Insignia de Código de Documento (esquina superior derecha del bloque)
    const codeBoxX = margin + contentWidth - codeBoxWidth - 10;
    const codeBoxY = metaBoxY + 8;
    doc
        .roundedRect(codeBoxX, codeBoxY, codeBoxWidth, 28, 3)
        .fillAndStroke('#ffffff', SKYMASTER_COLORS.borderLight);

    doc
        .font('Helvetica-Bold')
        .fontSize(6)
        .fillColor(SKYMASTER_COLORS.accentGold)
        .text('CÓDIGO DE DOCUMENTO', codeBoxX + 6, codeBoxY + 5, {
            width: codeBoxWidth - 12,
            align: 'center',
            characterSpacing: 0.5,
            lineBreak: false
        });

    doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .fillColor(SKYMASTER_COLORS.primaryNavy)
        .text(codigo, codeBoxX + 6, codeBoxY + 14, {
            width: codeBoxWidth - 12,
            align: 'center',
            lineBreak: false
        });

    // Línea divisoria horizontal interna
    const metaDividerY = metaBoxY + 42;
    doc
        .moveTo(innerLeftX, metaDividerY)
        .lineTo(margin + contentWidth - 10, metaDividerY)
        .lineWidth(0.6)
        .strokeColor(SKYMASTER_COLORS.borderLight)
        .stroke();

    // Fila inferior: 4 columnas de metadatos del reporte
    const metaRowY = metaDividerY + 7;
    const usableMetaWidth = contentWidth - 24;
    const colWidths = [
        usableMetaWidth * 0.28, // Módulo
        usableMetaWidth * 0.27, // Fecha de emisión
        usableMetaWidth * 0.25, // Generado por
        usableMetaWidth * 0.20  // Clasificación
    ];

    const metaColumns = [
        { label: 'MÓDULO', value: modulo },
        { label: 'FECHA DE EMISIÓN', value: formatDate(fecha) },
        { label: 'GENERADO POR', value: generadoPor },
        { label: 'CLASIFICACIÓN', value: clasificacion }
    ];

    let colX = innerLeftX;
    metaColumns.forEach((col, index) => {
        const colW = colWidths[index];

        doc
            .font('Helvetica-Bold')
            .fontSize(6.2)
            .fillColor(SKYMASTER_COLORS.textMuted)
            .text(col.label, colX, metaRowY, {
                width: colW - 6,
                characterSpacing: 0.4,
                lineBreak: false
            });

        doc
            .font('Helvetica-Bold')
            .fontSize(8)
            .fillColor(SKYMASTER_COLORS.textBody)
            .text(String(col.value), colX, metaRowY + 10, {
                width: colW - 6,
                ellipsis: true,
                lineBreak: false
            });

        // Separador vertical ligero entre columnas
        if (index < metaColumns.length - 1) {
            doc
                .moveTo(colX + colW - 4, metaRowY + 1)
                .lineTo(colX + colW - 4, metaRowY + 20)
                .lineWidth(0.5)
                .strokeColor(SKYMASTER_COLORS.borderLight)
                .stroke();
        }

        colX += colW;
    });

    // Línea sutil de cierre debajo de la cabecera completa
    const headerBottomLineY = metaBoxY + metaBoxHeight + 10;
    doc
        .moveTo(margin, headerBottomLineY)
        .lineTo(pageWidth - margin, headerBottomLineY)
        .lineWidth(1)
        .strokeColor(SKYMASTER_COLORS.accentGold)
        .strokeOpacity(0.6)
        .stroke();

    doc.restore();

    // Posicionar cursor justo debajo de la cabecera para que cada módulo escriba su contenido
    const contentStartY = headerBottomLineY + 16;
    doc.x = margin;
    doc.y = contentStartY;

    return {
        contentStartY,
        margin,
        contentWidth
    };
}

/**
 * Crea un PDFDocument preconfigurado con el tamaño, márgenes y cabecera oficial
 * de SkyMaster ya dibujada, listo para que cada módulo agregue su contenido.
 *
 * @param {Object} [options] - Opciones de cabecera y documento.
 * @param {string} [options.size='LETTER'] - Tamaño de hoja ('LETTER' o 'A4').
 * @param {number} [options.margin=45] - Margen lateral e inferior del contenido.
 * @param {string} [options.titulo] - Título del reporte.
 * @param {string} [options.subtitulo] - Subtítulo descriptivo.
 * @param {string} [options.modulo] - Módulo emisor.
 * @param {string} [options.codigo] - Código de documento.
 * @param {string} [options.generadoPor] - Nombre del usuario o responsable.
 * @param {Date|string} [options.fecha] - Fecha de emisión.
 * @param {string} [options.clasificacion] - Clasificación del documento.
 * @returns {{ doc: PDFDocument, contentStartY: number, margin: number, contentWidth: number }}
 */
function createSkyMasterPDF(options = {}) {
    const {
        size = 'LETTER',
        margin = 45,
        titulo = 'REPORTE OPERATIVO CORPORATIVO',
        modulo = 'Administración General',
        generadoPor = 'Administrador'
    } = options;

    const doc = new PDFDocument({
        size,
        margins: {
            top: margin,
            bottom: margin,
            left: margin,
            right: margin
        },
        info: {
            Title: titulo,
            Author: `${generadoPor} - SkyMaster Aviation Corporation`,
            Subject: `Reporte oficial del módulo ${modulo}`,
            Creator: 'SkyMaster Aviation System'
        }
    });

    const layout = drawSkyMasterHeader(doc, options);

    return {
        doc,
        ...layout
    };
}

module.exports = {
    createSkyMasterPDF,
    drawSkyMasterHeader,
    SKYMASTER_COLORS,
    LOGO_WHITE_PATH,
    LOGO_NAVY_PATH
};
