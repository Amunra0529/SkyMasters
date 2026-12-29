# ✈️ SkyMaster — Sistema Web Corporativo de Aviación & Charters

Sistema integral de gestión para aviación ejecutiva, venta de aeronaves y repuestos, operaciones de vuelos chárter y bolsa de talento aeronáutico, desarrollado bajo el patrón **Modelo-Vista-Controlador (MVC)** con **Node.js**, **Express**, **EJS**, **PDFKit** y **MySQL / MariaDB**, listo para entorno local y despliegue en **Hostinger**.

---

## 👥 1. Módulos y Equipo

| Integrante | Módulo | Rutas | Controlador / Modelo |
| :--- | :--- | :--- | :--- |
| **Jean** | Líder de Proyecto & Landing | `/` | `src/app.js`, `views/index.ejs`, `views/partials/*` |
| **Jhon** | Autenticación, Seguridad & Configuración | `/auth/*`, `/admin/configuracion` | `authController.js`, `User.js`, `AuditLog.js`, `authMiddleware.js` |
| **Morao** | Venta de Aeronaves, Piezas & Inventario | `/sales/*`, `/admin/inventario` | `salesController.js`, `Aircraft.js` |
| **Jesus** | Alquiler & Operaciones Chárter | `/charters/*`, `/admin/operaciones` | `charterController.js`, `Charter.js` |
| **Osuna** | Bolsa de Trabajo & Postulantes | `/careers/*`, `/admin/candidatos` | `careerController.js`, `Candidate.js` |
| **Cardona** | Nosotros & Contacto | `/about`, `/contact` | `src/app.js`, `views/about.ejs`, `views/contact.ejs` |
| **Dionkel** | Dashboard de Métricas & Reportes PDF | `/admin/*` | `adminController.js`, `src/utils/pdfHeader.js` |

---

## 📂 2. Estructura del Proyecto

```text
/SkyMaster
├── /database
│   └── skymaster_completo.sql      # Script SQL unificado (8 tablas: MySQL 8+ / MariaDB)
├── /src
│   ├── /config
│   │   └── db.js                   # Pool de conexión MySQL/MariaDB
│   ├── /controllers                # Lógica de negocio por módulo
│   ├── /middlewares
│   │   └── authMiddleware.js       # Protección de rutas admin (requireAuth)
│   ├── /models                     # Modelos SQL (User, AuditLog, Aircraft, Charter, Candidate)
│   ├── /routes                     # Rutas Express por módulo
│   ├── /utils
│   │   └── pdfHeader.js            # Cabecera corporativa reutilizable para PDFs (PDFKit)
│   └── app.js                      # Servidor principal Express
├── /public
│   ├── /css/styles.css             # Hoja de estilos global
│   ├── /js/main.js                 # Traducción ES/EN, menú móvil, navbar y paralaje
│   ├── /img                        # Imágenes corporativas y logos oficiales
│   └── /uploads                    # Archivos subidos (CVs en PDF, log books)
├── /views                          # Plantillas EJS (portal público y panel admin)
├── .env.example                    # Plantilla de variables de entorno
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 3. Cómo Inicializar el Sistema en Local

### Requisitos previos
- **Node.js v20+**
- **MySQL 8+** o **MariaDB** (por ejemplo con DBeaver, MySQL Workbench o XAMPP)

### Paso 1: Instalar dependencias
```bash
npm install
```

### Paso 2: Crear la base de datos e importar las tablas
1. Crea una base de datos llamada `skymaster_db` (UTF-8 / `utf8mb4_unicode_ci`).
2. *(Si usas MariaDB en Windows con usuario `root` por autenticación de Windows/GSSAPI)*, crea un usuario compatible con Node.js:
   ```sql
   CREATE DATABASE IF NOT EXISTS `skymaster_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER IF NOT EXISTS 'skymaster_local'@'localhost' IDENTIFIED VIA mysql_native_password USING PASSWORD('skymaster123');
   CREATE USER IF NOT EXISTS 'skymaster_local'@'127.0.0.1' IDENTIFIED VIA mysql_native_password USING PASSWORD('skymaster123');
   GRANT ALL PRIVILEGES ON `skymaster_db`.* TO 'skymaster_local'@'localhost';
   GRANT ALL PRIVILEGES ON `skymaster_db`.* TO 'skymaster_local'@'127.0.0.1';
   FLUSH PRIVILEGES;
   ```
3. Selecciona `skymaster_db` y ejecuta completo el archivo **`database/skymaster_completo.sql`**.

### Paso 3: Configurar el archivo `.env`
Copia `.env.example` a `.env` y coloca tus credenciales locales:
```env
PORT=3000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_USER=skymaster_local
DB_PASSWORD=skymaster123
DB_NAME=skymaster_db
DB_PORT=3307
SESSION_SECRET=skymaster_secret_dev_key_2026
INITIAL_ADMIN_PASSWORD=AdminSky2026!
```
*(Ajusta `DB_PORT` a `3306` si tu MySQL/MariaDB corre en el puerto estándar.)*

### Paso 4: Arrancar el servidor
- Modo desarrollo (recarga automática):
  ```bash
  npm run dev
  ```
- Modo estándar:
  ```bash
  npm start
  ```

Al arrancar por primera vez, el sistema crea automáticamente el usuario Super Administrador:
- **Portal público**: `http://localhost:3000`
- **Panel administrativo**: `http://localhost:3000/auth/login`
- **Correo inicial**: `admin@skymaster.com`
- **Contraseña inicial**: la definida en `INITIAL_ADMIN_PASSWORD` (o `admin123` si no se define).

---

## 🌐 4. Despliegue en Hostinger (hPanel)

1. **Base de datos MySQL**:
   - En hPanel → **Bases de datos MySQL**, crea la BD (ej. `u123456_skymaster`) y su usuario.
   - Abre **phpMyAdmin**, selecciona esa base de datos en el panel izquierdo e importa **`database/skymaster_completo.sql`**.
2. **Aplicación Node.js**:
   - Configura **Node.js v20+**, modo **Production**, archivo de inicio **`src/app.js`**.
   - Conecta tu repositorio de GitHub (`main`) o sube los archivos (sin `node_modules` ni tu `.env` local).
3. **Variables de entorno de producción (`.env`)**:
   ```env
   NODE_ENV=production
   DB_HOST=localhost
   DB_USER=u123456_usuario
   DB_PASSWORD=tu_clave_mysql
   DB_NAME=u123456_skymaster
   DB_PORT=3306
   SESSION_SECRET=clave_larga_aleatoria_de_produccion
   INITIAL_ADMIN_PASSWORD=ClaveSeguraAdmin2026!
   ```
4. Ejecuta **NPM Install** y pulsa **Restart Application**.
