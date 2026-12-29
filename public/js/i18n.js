/**
 * ==============================================================================
 * Motor Global de Traducción ES (España) <-> EN (Inglaterra) — SkyMaster
 * Traduce de forma reversible toda la interfaz (Navbar, Footer, Index, Sales,
 * Charters, Bolsa de Trabajo, Nosotros, Contacto y Panel Admin) sin perder
 * el texto original en español al volver a cambiar de idioma.
 * ==============================================================================
 */

(function () {
  const ES_TO_EN = {
    // =========================================================================
    // NAVBAR & FOOTER
    // =========================================================================
    'Inicio': 'Home',
    'Aeronaves en Venta': 'Aircraft for Sale',
    'Vuelos Charter': 'Charter Flights',
    'Bolsa de Trabajo': 'Careers',
    'Nosotros': 'About Us',
    'Contacto': 'Contact',
    'Dashboard': 'Dashboard',
    'Inventario': 'Inventory',
    'Operaciones': 'Operations',
    'Candidatos': 'Candidates',
    'Configuración': 'Settings',
    'Portal de Administración': 'Admin Portal',
    'Cerrar Sesión': 'Sign Out',
    'Ir al Portal Público': 'Go to Public Portal',

    'Servicios': 'Services',
    'Vuelos Charter Privados': 'Private Charter Flights',
    'Venta de Aeronaves': 'Aircraft Sales',
    'Repuestos & Turbinas': 'Parts & Turbines',
    'Vacantes Aeronáuticas': 'Aviation Vacancies',
    'Empresa': 'Company',
    'Sobre Nosotros': 'About Us',
    'Contacto Directo': 'Direct Contact',
    'Trabaja con Nosotros': 'Work With Us',
    'Atención ejecutiva.': 'Executive assistance.',
    'Líderes en aviación ejecutiva, comercialización de aeronaves, operaciones charter privadas y formación de tripulaciones de élite.':
      'Leaders in executive aviation, aircraft brokerage, private charter operations, and elite crew development.',
    'SkyMaster Aviation Corporation. Todos los derechos reservados.':
      'SkyMaster Aviation Corporation. All rights reserved.',
    'Desarrollado bajo arquitectura MVC por ZamurosRangers.':
      'Developed under MVC architecture by ZamurosRangers.',

    // =========================================================================
    // INDEX (HOME)
    // =========================================================================
    'AERONAVES EN VENTA': 'AIRCRAFT FOR SALE',
    'VUELOS CHARTER': 'CHARTER FLIGHTS',
    'PIEZAS': 'PARTS',
    'TRIPULACIÓN': 'CREW',
    'CONSULTORÍA': 'CONSULTING',
    'COMPRA Y VENTA DE AERONAVES': 'AIRCRAFT BUYING & SELLING',
    'VUELOS CHÁRTER PRIVADOS': 'PRIVATE CHARTER FLIGHTS',
    'INTERMEDIACIÓN AERONÁUTICA': 'AVIATION BROKERAGE',
    'PARTES AERONÁUTICAS': 'AVIATION PARTS',
    'TRIPULACIONES': 'FLIGHT CREWS',
    'ASESORÍA AERONÁUTICA': 'AVIATION ADVISORY',
    '+20 AÑOS': '20+ YEARS',
    'COMO EMPRESA AERONÁUTICA': 'AS AN AVIATION COMPANY',
    '+35 AÑOS': '35+ YEARS',
    'DE EXPERIENCIA EN AVIACIÓN': 'OF AVIATION EXPERIENCE',

    'Nuestras Soluciones Corporativas': 'Our Corporate Solutions',
    'Servicios Especializados de Alto Estándar': 'High-Standard Specialized Services',
    'En SkyMaster integramos la comercialización global de naves, operaciones de vuelo chárter sin demoras y soporte logístico AOG con trazabilidad certificada.':
      'At SkyMaster we integrate global aircraft trading, on-demand charter operations, and certified AOG logistical support.',
    'Venta, Adquisición & Brokerage': 'Sales, Acquisition & Brokerage',
    'Gestión integral para compra y venta de jets ejecutivos y turbohélices con certificación internacional y asesoría legal en trámites aduaneros.':
      'End-to-end management for buying and selling business jets and turboprops with international certification and customs advisory.',
    'Inspecciones precompra rigurosas (PPI) y avalúos': 'Rigorous pre-purchase inspections (PPI) & appraisals',
    'Trazabilidad completa de libros de mantenimiento': 'Full maintenance logbook traceability',
    'Estructuración de contratos y fideicomiso internacional': 'Contract structuring & international escrow',
    'Modelos Gulfstream, Bombardier, Citation y Falcon': 'Gulfstream, Bombardier, Citation & Falcon models',
    'Ver Catálogo de Naves →': 'View Aircraft Catalog →',
    'Ver Catálogo de Naves': 'View Aircraft Catalog',

    'Vuelos Chárter Ejecutivos & VIP': 'Executive & VIP Charter Flights',
    'Vuela a tu propio ritmo con despegue garantizado en menos de 3 horas. Máxima privacidad, sin filas y con acceso a miles de aeropuertos privados.':
      'Fly on your own schedule with guaranteed departure in under 3 hours. Maximum privacy, no queues, and access to thousands of private airports.',
    'Itinerarios personalizados a nivel nacional e internacional': 'Tailored domestic & international itineraries',
    'Salida directa desde terminales privadas FBO': 'Direct departure from private FBO terminals',
    'Catering gourmet de autor y conectividad en vuelo': 'Signature gourmet catering & inflight connectivity',
    'Protocolo de seguridad auditado bajo ARG/US Platinum': 'Safety protocol audited under ARG/US Platinum',
    'Cotizar Vuelo Privado →': 'Quote Private Flight →',
    'Cotizar Vuelo Privado': 'Quote Private Flight',

    'Soporte AOG, Partes & Tripulaciones': 'AOG Support, Parts & Crews',
    'Suministro ágil de componentes aeronáuticos y repuestos certificados para reducir tiempos en tierra, junto a selección y reclutamiento de personal de cabina y vuelo.':
      'Agile supply of certified aviation parts to minimize downtime, alongside specialized cockpit and cabin crew recruitment.',
    'Despacho de emergencia AOG las 24 horas': '24-hour AOG emergency dispatch',
    'Componentes certificados con FAA 8130 / EASA Form 1': 'FAA 8130 / EASA Form 1 certified components',
    'Pilotos certificados con habilitación tipo y chequeo médico': 'Type-rated certified pilots with medical clearance',
    'Personal técnico calificado en mantenimiento de turbinas': 'Qualified technical staff for turbine maintenance',
    'Postulación y Tripulaciones →': 'Careers & Flight Crews →',
    'Postulación y Tripulaciones': 'Careers & Flight Crews',

    'Respaldo y Compromiso': 'Trust & Commitment',
    '¿Por Qué Volar y Comercializar con SkyMaster?': 'Why Fly and Trade with SkyMaster?',
    'Nuestra experiencia de más de tres décadas en el sector garantiza operaciones fluidas, transparentes y de estricta conformidad técnica.':
      'Over three decades of industry experience ensure seamless, transparent operations under strict technical compliance.',
    'Seguridad Innegociable': 'Uncompromising Safety',
    'Cada aeronave pasa por protocolos exhaustivos de inspección y nuestras tripulaciones promedian más de 4,500 horas de vuelo certificadas.':
      'Every aircraft undergoes exhaustive inspection protocols and our crews average over 4,500 certified flight hours.',
    'Alcance Continental': 'Continental Reach',
    'Red estratégica de hangares, FBOs asociados y cuadrillas técnicas en las principales rutas corporativas de América, Europa y el Caribe.':
      'Strategic network of hangars, partner FBOs, and technical teams across major corporate routes in the Americas, Europe, and the Caribbean.',
    'Confidencialidad Absoluta': 'Absolute Confidentiality',
    'Discreción total para corporaciones, ejecutivos de alta dirección y figuras públicas, asegurando privacidad y resguardo de datos en cada vuelo.':
      'Total discretion for corporations, senior executives, and public figures, safeguarding privacy and data on every flight.',
    'Operaciones Activas 24/7/365': '24/7/365 Active Operations',
    'Centro de monitoreo en tiempo real, seguimiento de vuelos minuto a minuto y respuesta expedita ante requerimientos AOG inesperados.':
      'Real-time monitoring center, minute-by-minute flight tracking, and rapid response to unexpected AOG requirements.',

    'CONTÁCTANOS': 'CONTACT US',
    'ESTAMOS AQUÍ PARA AYUDARTE.': 'WE ARE HERE TO HELP YOU.',
    'CONECTEMOS.': "LET'S CONNECT.",
    'Ya sea que estés buscando comprar, vender, fletar un vuelo chárter o necesites repuestos o asesoría técnica experta, nuestro equipo está listo para asistirte.':
      'Whether you are looking to buy, sell, book a private charter, or need certified parts and expert technical advice, our team is ready to assist you.',
    'EXPERIENCIA. INTEGRIDAD. RESULTADOS.': 'EXPERIENCE. INTEGRITY. RESULTS.',
    'CONTÁCTANOS AHORA': 'CONTACT US NOW',

    // =========================================================================
    // SALES (AERONAVES EN VENTA Y REPUESTOS)
    // =========================================================================
    'Exclusividad & Desempeño Executive': 'Executive Exclusivity & Performance',
    'Catálogo de Aeronaves & Repuestos': 'Aircraft & Parts Catalog',
    'Vender mi Aeronave': 'Sell My Aircraft',
    'Vender una Pieza / Repuesto': 'Sell a Part / Component',
    'Adquisición ejecutiva de jets, helicópteros y partes certificadas FAA/EASA con trazabilidad garantizada.':
      'Executive acquisition of jets, helicopters, and FAA/EASA certified parts with guaranteed traceability.',
    '¡Solicitud recibida correctamente!': 'Request received successfully!',
    'Su publicación ha sido registrada y será validada por nuestro equipo comercial para su inclusión en catálogo.':
      'Your listing has been recorded and will be validated by our commercial team for catalog inclusion.',
    'No se pudo procesar la solicitud': 'Unable to process request',
    'Catálogo Completo': 'Full Catalog',
    'Flota de Aeronaves': 'Aircraft Fleet',
    'Presupuesto USD:': 'Budget USD:',
    'Buscar por modelo, P/N o fabricante...': 'Search by model, P/N or manufacturer...',
    'Mínimo': 'Min',
    'Máximo': 'Max',
    'Limpiar Filtros': 'Clear Filters',
    'Disponible': 'Available',
    'En Venta': 'For Sale',
    'En Espera': 'Pending',
    'Vendido': 'Sold',
    'Año': 'Year',
    '📅 Año:': '📅 Year:',
    '⏱️ Horas Totales:': '⏱️ Total Hours:',
    '⚙️ Horas Motores:': '⚙️ Engine Hours:',
    '🌀 Horas Turbinas / APU:': '🌀 Turbine / APU Hours:',
    '📍 Ubicación:': '📍 Location:',
    'Precio': 'Price',
    'Ver detalles': 'View details',
    'COMPRAR': 'BUY',
    'No se encontraron unidades': 'No listings found',
    'Intenta ajustar los límites de precio o realiza una búsqueda libre. Si requieres un modelo específico, contáctanos directamente.':
      'Try adjusting your price range or search query. If you need a specific model, contact us directly.',
    'Consultar Asesor VIP': 'Contact VIP Advisor',
    'Publicar Aeronave para la Venta': 'List Aircraft for Sale',
    'Complete el siguiente formulario para registrar su aeronave en nuestro sistema de ventas.':
      'Complete the form below to register your aircraft in our sales system.',
    'Detalles de la Aeronave': 'Aircraft Details',
    'Año de Fabricación': 'Year of Manufacture',
    'Horas Totales': 'Total Hours',
    'Horas Totales de Motores': 'Total Engine Hours',
    'Horas Totales de Turbinas': 'Total Turbine Hours',
    'Precio Interno Solicitado (USD)': 'Asking Price (USD)',
    'Ubicación / Residencia Actual': 'Current Location / Base',
    '¿Posee Libro de Mantenimiento (Log Books)?': 'Has Maintenance Log Books?',
    'Adjuntar Log Books (PDF / ZIP):': 'Attach Log Books (PDF / ZIP):',
    '¿Tiene Historial de Daños (Damage History)?': 'Has Damage History?',
    'Adjuntar Reporte de Daños (PDF / ZIP):': 'Attach Damage Report (PDF / ZIP):',
    'Datos del Vendedor': 'Seller Information',
    'Nombre': 'First Name',
    'Apellido': 'Last Name',
    'Teléfono (WhatsApp)': 'Phone (WhatsApp)',
    'Correo Electrónico': 'Email Address',
    'Mínimo 2 y Máximo 10 imágenes': 'Minimum 2 and Maximum 10 images',
    'Fotos del Interior / Cabina': 'Interior / Cabin Photos',
    'Formatos JPG, PNG, WEBP (Max 5MB cada una)': 'JPG, PNG, WEBP formats (Max 5MB each)',
    'Ningún archivo seleccionado': 'No file selected',
    'Fotos del Exterior / Fuselaje': 'Exterior / Airframe Photos',
    'Enviar solicitud de publicación': 'Submit Listing Request',
    'Publicar Pieza o Repuesto': 'List Part or Component',
    'Complete el siguiente formulario para registrar su pieza o repuesto en nuestro sistema de ventas.':
      'Complete the form below to register your part or component in our sales system.',
    'Detalles de la Pieza': 'Part Details',
    'Part Number (P/N)': 'Part Number (P/N)',
    'Descripción de la parte / repuesto': 'Part / component description',
    'Mínimo 1 y Máximo 4 imágenes': 'Minimum 1 and Maximum 4 images',
    'Fotos del Repuesto / Componente': 'Part / Component Photos',
    'Descripción': 'Description',
    'Privacidad Técnica Certificada': 'Certified Technical Privacy',
    'Cerrar': 'Close',
    'Validación requerida': 'Validation required',
    'Ej: 2020': 'e.g. 2020',
    'Ej: Hangar 4, Aeropuerto de Caracas': 'e.g. Hangar 4, Miami Executive Airport',
    'correo@ejemplo.com': 'email@example.com',
    'Detalle condición (Nueva, Overhauled, As Removed), especificaciones y certificación...':
      'Specify condition (New, Overhauled, As Removed), specifications, and certification...',

    // =========================================================================
    // CHARTERS
    // =========================================================================
    'ALQUILER Y VUELOS': 'CHARTER & FLIGHTS',
    'La Excelencia en el Aire': 'Excellence in the Air',
    'Accede a nuestra flota global con total flexibilidad, seguridad y confort. Cotiza en minutos tu próximo vuelo privado o transporte de carga.':
      'Access our global fleet with complete flexibility, safety, and comfort. Quote your next private flight or cargo mission in minutes.',
    'Ir a cotización': 'Request a Quote',
    'Categorías de Aeronaves': 'Aircraft Categories',
    'Nuestra Flota y Soluciones': 'Our Fleet & Solutions',
    'Aeronaves de clase mundial adaptadas para traslados ejecutivos, transporte corporativo masivo y logística de carga crítica global.':
      'World-class aircraft tailored for executive travel, large group transport, and time-critical global cargo logistics.',
    'Categorías: Todas': 'Categories: All',
    'Todas las categorías': 'All categories',
    '3 opciones': '3 options',
    'Chárter Privado': 'Private Charter',
    'Chárter para Grupos': 'Group Charter',
    'Chárter de Carga': 'Cargo Charter',
    'Logística 24/7': '24/7 Logistics',
    'Todas': 'All',
    'Grupos': 'Groups',
    'Carga': 'Cargo',
    'Personal o Privado': 'Personal or Private',
    'Chárter Privado Ejecutivo': 'Executive Private Charter',
    '¿Por qué elegir esta opción? →': 'Why choose this option? →',
    'Cotizar Privado': 'Quote Private',
    'Ver Ventajas y Capacidad →': 'View Benefits & Capacity →',
    'Cotizar Grupos': 'Quote Group',
    'Chárter de Carga y Logística': 'Cargo & Logistics Charter',
    'Ver Beneficios Operativos →': 'View Operational Benefits →',
    'Cotizar Carga': 'Quote Cargo',
    'Consola de Cotización de Vuelo': 'Flight Quotation Console',
    'Configure su itinerario a medida con acceso prioritario y disponibilidad garantizada en más de 5,000 aeropuertos globales.':
      'Configure your bespoke itinerary with priority access and guaranteed availability across 5,000+ global airports.',
    'Vuelo Ejecutivo de Pasajeros': 'Executive Passenger Flight',
    'Chárter privado, corporativo, VIP o traslados grupales': 'Private, corporate, VIP charter, or group transport',
    'Carga Aérea & Logística Crítica': 'Air Cargo & Critical Logistics',
    'Envíos urgentes, AOG, mercancía valiosa o sobredimensionada': 'Urgent shipments, AOG, high-value or oversized freight',
    'Fase 1': 'Step 1',
    'Itinerario de Vuelo': 'Flight Itinerary',
    'Fase 2': 'Step 2',
    'Configuración': 'Configuration',
    'Fase 3': 'Step 3',
    'Autorización & Contacto': 'Authorization & Contact',
    'ORIGEN': 'ORIGIN',
    'Terminal de Salida': 'Departure Terminal',
    'DESTINO': 'DESTINATION',
    'Terminal de Llegada': 'Arrival Terminal',
    'Aeropuerto o Ciudad de Salida *': 'Departure Airport or City *',
    'Aeropuerto o Ciudad de Destino *': 'Arrival Airport or City *',
    'Fecha de Salida *': 'Departure Date *',
    'DÍA PROGRAMADO': 'SCHEDULED DAY',
    'Hora Estimada de Salida *': 'Estimated Departure Time *',
    'HORA LOCAL': 'LOCAL TIME',
    'Itinerario de Retorno (Vuelo Redondo Opcional)': 'Return Itinerary (Optional Round Trip)',
    'Complete estos campos únicamente si requiere que la aeronave realice el trayecto de regreso.':
      'Complete these fields only if you require a return flight.',
    'Fecha de Regreso (Opcional)': 'Return Date (Optional)',
    'Hora Estimada de Regreso': 'Estimated Return Time',
    'Continuar a Configuración': 'Continue to Configuration',
    'Número de Pasajeros en Cabina *': 'Number of Cabin Passengers *',
    'CAPACIDAD EJECUTIVA': 'EXECUTIVE CAPACITY',
    'Presets rápidos:': 'Quick presets:',
    'Peso Total Estimado *': 'Estimated Total Weight *',
    'Volumen Total *': 'Total Volume *',
    'Dimensión de la Pieza Más Grande *': 'Largest Piece Dimension *',
    'METROS': 'METERS',
    'Requerimientos Especiales y Servicios a Bordo': 'Special Requirements & Onboard Services',
    'OPCIONAL': 'OPTIONAL',
    'Añadir rápido:': 'Quick add:',
    '+ Catering VIP': '+ VIP Catering',
    '+ Mascotas en Cabina': '+ Pets in Cabin',
    '+ Asistencia en Rampa': '+ Ramp Assistance',
    '+ WiFi Satelital': '+ Satellite WiFi',
    '+ Protocolo Discreto': '+ Discreet Protocol',
    'Atrás: Itinerario': 'Back: Itinerary',
    'Continuar a Contacto': 'Continue to Contact',
    'Nombre y Apellido *': 'Full Name *',
    'TITULAR': 'PRIMARY CONTACT',
    'Compañía / Organización *': 'Company / Organization *',
    'EMPRESA': 'COMPANY',
    'País de Residencia o Base *': 'Country of Residence or Base *',
    'Teléfono de Contacto *': 'Contact Phone *',
    'CÓDIGO INTERNACIONAL': 'INTERNATIONAL CODE',
    'Correo Electrónico *': 'Email Address *',
    'Enviar Solicitud de Cotización': 'Submit Quote Request',
    'Atrás: Configuración': 'Back: Configuration',
    'Despacho Activo 24/7': '24/7 Active Dispatch',
    'Respuesta garantizada en < 30 min': 'Guaranteed reply in < 30 min',

    // =========================================================================
    // CAREERS (BOLSA DE TRABAJO)
    // =========================================================================
    'Talento Humano · Excelencia Aeronáutica': 'Human Talent · Aviation Excellence',
    'Únete al': 'Join the',
    'Equipo que': 'Team That',
    'Vuela Alto.': 'Flies High.',
    'En SkyMaster buscamos profesionales con vocación aeronáutica, precisión técnica y compromiso de élite. Somos una empresa en expansión con flota activa en tres bases regionales y operaciones continentales.':
      'At SkyMaster we seek aviation professionals with technical precision and elite commitment. We are a growing operator with an active fleet across three regional bases and continental operations.',
    'Ver Vacantes': 'View Vacancies',
    'Postularme ahora': 'Apply Now',
    'Vacantes': 'Vacancies',
    'Postularme': 'Apply',
    'Posiciones Disponibles': 'Open Positions',
    'Oportunidades': 'Opportunities',
    'para Profesionales de Élite': 'for Elite Professionals',
    'Activa': 'Active',
    'Departamento': 'Department',
    'Ubicación': 'Location',
    'Jornada': 'Schedule',
    'Tiempo Completo': 'Full-Time',
    'Piloto al Mando / Capitán de Vuelo': 'Pilot in Command / Flight Captain',
    'Tripulante de Cabina de Pasajeros (TCP / VIP)': 'VIP Cabin Crew / Flight Attendant',
    'Técnico en Mantenimiento Aeronáutico (TMA) / Mecánico': 'Aircraft Maintenance Technician (AMT) / Mechanic',
    'Operaciones de Vuelo & Flota Ejecutiva': 'Flight Operations & Executive Fleet',
    'Servicio a Bordo & Seguridad de Cabina': 'Inflight Service & Cabin Safety',
    'Mantenimiento, Hangares & Soporte Técnico': 'Maintenance, Hangars & Technical Support',
    'Base Principal / Rutas Internacionales': 'Main Base / International Routes',
    'Base Principal / Red de Rutas': 'Main Base / Route Network',
    'Hangar Central / Base Técnica': 'Central Hangar / Technical Base',
    'No hay vacantes activas en este momento. Deja tu CV y te notificamos.':
      'No active vacancies right now. Leave your CV and we will notify you.',
    'Proceso de Selección': 'Selection Process',
    'Tu Próximo': 'Your Next',
    'Despegue': 'Takeoff',
    'Comienza Aquí': 'Starts Here',
    'Completar el formulario toma menos de 5 minutos. Nuestro equipo de RRHH revisa cada candidatura de forma individual.':
      'Completing the form takes less than 5 minutes. Our HR team reviews every application individually.',
    'Envía tu postulación': 'Submit your application',
    'Completa el formulario con tus datos y adjunta tu CV en PDF.':
      'Fill in your details and attach your CV in PDF format.',
    'Revisión de perfil': 'Profile review',
    'RRHH evalúa tu experiencia y calificaciones en 5 días hábiles.':
      'HR evaluates your experience and qualifications within 5 business days.',
    'Entrevista técnica': 'Technical interview',
    'Los candidatos seleccionados son contactados para una entrevista.':
      'Shortlisted candidates are contacted for an interview.',
    'Incorporación al equipo': 'Join the team',
    'Proceso de inducción y onboarding en base operativa asignada.':
      'Induction and onboarding process at your assigned operational base.',
    'Formulario de Postulación': 'Application Form',
    'Campos marcados con * son obligatorios': 'Fields marked with * are required',
    'Recibiendo CV': 'Accepting CVs',
    'Puesto al que Postula': 'Position Applying For',
    'Selecciona una vacante...': 'Select a position...',
    'Puesto N°1: Piloto al Mando / Capitán de Vuelo': 'Position #1: Pilot in Command / Flight Captain',
    'Puesto N°2: Tripulante de Cabina de Pasajeros (TCP / VIP)': 'Position #2: VIP Cabin Crew / Flight Attendant',
    'Puesto N°3: Técnico en Mantenimiento Aeronáutico (TMA) / Mecánico': 'Position #3: Aircraft Maintenance Technician / Mechanic',
    'País': 'Country',
    'Ciudad': 'City',
    'Teléfono / WhatsApp': 'Phone / WhatsApp',
    'Licencia Vigente (SÓLO: Si/No)': 'Valid License (Yes/No)',
    'Pasaporte Vigente (SÓLO: Si/No)': 'Valid Passport (Yes/No)',
    'Selecciona una opción': 'Select an option',
    'Sí': 'Yes',
    'Idiomas': 'Languages',
    'Currículum Vitae (CV)': 'Curriculum Vitae (CV)',
    'Nota:': 'Note:',
    'El CV debe tener certificado médico, licencia vigente y pasaporte vigente.':
      'Your CV should include medical certificate, valid license, and valid passport details.',
    'Haz clic para seleccionar': 'Click to select',
    'o arrastra aquí tu CV': 'or drag your CV here',
    'Solo PDF · Máximo 5 MB': 'PDF only · Max 5 MB',
    'Enviar Postulación': 'Submit Application',
    'Error al enviar': 'Submission error',
    '¡Postulación Enviada!': 'Application Sent!',
    '¿Listo para elevar tu carrera?': 'Ready to elevate your career?',
    'Forma Parte de': 'Become Part of',
    'Buscamos profesionales de alto nivel para nuestras posiciones activas de Piloto / Capitán, Tripulante de Cabina y Mecánico Aeronáutico.':
      'We are looking for top-tier professionals for our active Captain, Cabin Crew, and Aircraft Mechanic positions.',
    'Postularme Ahora': 'Apply Now',
    'Hablar con RRHH': 'Talk to HR',
    'Solo letras y espacios (máx. 50 caracteres).': 'Letters and spaces only (max 50 characters).',
    'Solo letras y espacios (máx. 60 caracteres).': 'Letters and spaces only (max 60 characters).',
    'Ingresa un correo electrónico válido.': 'Enter a valid email address.',
    'Ej. Carlos': 'e.g. John',
    'Ej. Ramírez': 'e.g. Smith',
    'Ej. Venezuela': 'e.g. United Kingdom',
    'Ej. Caracas': 'e.g. London',
    'Ej. Español nativo, Inglés profesional (ICAO Nivel 4 o superior)': 'e.g. Native English, Fluent Spanish (ICAO Level 4+)',

    // =========================================================================
    // ADMIN LOGIN & CONTACT PLACEHOLDERS
    // =========================================================================
    'Portal de Acceso': 'Access Portal',
    'Correo Electrónico Corporativo': 'Corporate Email Address',
    'Contraseña de Seguridad': 'Security Password',
    'Ingresar al Sistema': 'Sign In',
    'Volver al Inicio': 'Back to Home',
    'Ej. Carlos Mendoza': 'e.g. James Anderson',
    'Indique itinerarios, modelo de aeronave, repuesto o consulta...':
      'Provide itineraries, aircraft model, part number, or inquiry details...'
  };

  // Mapa normalizado (espacios colapsados) para búsquedas O(1)
  const NORMALIZED_MAP = new Map();
  Object.keys(ES_TO_EN).forEach((k) => {
    NORMALIZED_MAP.set(k.replace(/\s+/g, ' ').trim(), ES_TO_EN[k]);
  });

  const originalTextNodes = new WeakMap();
  const originalAttrs = new WeakMap();
  const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG']);

  function isInsideExplicitI18n(node) {
    let el = node.nodeType === 1 ? node : node.parentElement;
    while (el) {
      if (el.hasAttribute && el.hasAttribute('data-es') && el.hasAttribute('data-en')) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function translateString(raw, lang) {
    if (lang !== 'en') return raw;
    const leadMatch = raw.match(/^\s*/);
    const trailMatch = raw.match(/\s*$/);
    const lead = leadMatch ? leadMatch[0] : '';
    const trail = trailMatch ? trailMatch[0] : '';
    const core = raw.replace(/\s+/g, ' ').trim();
    if (!core) return raw;

    if (NORMALIZED_MAP.has(core)) {
      return lead + NORMALIZED_MAP.get(core) + trail;
    }

    // Coincidencia parcial para frases con año o signos (ej. "© 2026 SkyMaster Aviation Corporation...")
    if (core.includes('SkyMaster Aviation Corporation. Todos los derechos reservados.')) {
      return lead + core.replace(
        'SkyMaster Aviation Corporation. Todos los derechos reservados.',
        'SkyMaster Aviation Corporation. All rights reserved.'
      ) + trail;
    }

    return raw;
  }

  function applyDomTranslation(lang) {
    // 1. Elementos con atributos explícitos [data-es][data-en] (About, Contact, etc.)
    document.querySelectorAll('[data-es][data-en]').forEach((el) => {
      const targetText = el.getAttribute(`data-${lang}`);
      if (targetText !== null && targetText !== '') {
        if (targetText.includes('<') && targetText.includes('>')) {
          el.innerHTML = targetText;
        } else {
          el.textContent = targetText;
        }
      }
    });

    // 2. Nodos de texto generales en todo el documento (reversible al 100%)
    if (!document.body) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (isInsideExplicitI18n(parent)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let currentNode = walker.nextNode();
    while (currentNode) {
      if (!originalTextNodes.has(currentNode)) {
        originalTextNodes.set(currentNode, currentNode.nodeValue);
      }
      const original = originalTextNodes.get(currentNode);
      currentNode.nodeValue = lang === 'en' ? translateString(original, 'en') : original;
      currentNode = walker.nextNode();
    }

    // 3. Atributos traducibles (placeholder, title, aria-label)
    document.querySelectorAll('input[placeholder], textarea[placeholder], [title], [aria-label]').forEach((el) => {
      if (el.classList && el.classList.contains('lang-toggle')) return;
      if (!originalAttrs.has(el)) {
        const saved = {};
        TRANSLATABLE_ATTRS.forEach((attr) => {
          if (el.hasAttribute(attr)) saved[attr] = el.getAttribute(attr);
        });
        originalAttrs.set(el, saved);
      }
      const saved = originalAttrs.get(el);
      TRANSLATABLE_ATTRS.forEach((attr) => {
        if (saved[attr] !== undefined) {
          el.setAttribute(attr, lang === 'en' ? translateString(saved[attr], 'en') : saved[attr]);
        }
      });
    });
  }

  window.SkyMasterI18n = {
    apply: applyDomTranslation,
    dictionary: ES_TO_EN
  };
})();
