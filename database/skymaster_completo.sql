-- ==============================================================================
-- SKYMASTER AVIATION SYSTEM — SCRIPT UNIFICADO DE BASE DE DATOS (MySQL 8+ / MariaDB)
-- Compatible con MySQL local (XAMPP / Workbench) y Hostinger (hPanel / phpMyAdmin)
-- ==============================================================================
-- INSTRUCCIONES DE IMPORTACIÓN:
--   • EN HOSTINGER (phpMyAdmin):
--       1. Crea la base de datos y usuario en hPanel -> Bases de datos MySQL.
--       2. Abre phpMyAdmin y selecciona tu base de datos (ej. u123456_skymaster)
--          en el panel izquierdo.
--       3. Ve a la pestaña "Importar" y sube este archivo tal cual.
--
--   • EN LOCAL (MySQL Workbench / XAMPP):
--       Crea primero el esquema `skymaster_db` (o descomenta las 2 líneas de abajo)
--       y ejecuta este archivo completo.
-- ==============================================================================

-- CREATE DATABASE IF NOT EXISTS `skymaster_db`
--   CHARACTER SET utf8mb4
--   COLLATE utf8mb4_unicode_ci;
-- USE `skymaster_db`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ==============================================================================
-- 1. MÓDULO AUTENTICACIÓN Y SEGURIDAD (Jhon)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'admin',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `event_type` VARCHAR(40) NOT NULL,
  `email` VARCHAR(150) DEFAULT NULL,
  `user_id` INT DEFAULT NULL,
  `ip_address` VARCHAR(64) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `details` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_audit_event_created` (`event_type`, `created_at`),
  INDEX `idx_audit_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nota: El usuario Super Administrador inicial (admin@skymaster.com) se crea
-- automáticamente al iniciar el servidor Node.js con la contraseña definida en
-- la variable de entorno INITIAL_ADMIN_PASSWORD (por defecto: admin123).

-- ==============================================================================
-- 2. MÓDULO VENTAS E INVENTARIO DE AERONAVES Y PIEZAS (Morao)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS `vendedores` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(100) NOT NULL,
  `apellido` VARCHAR(100) NOT NULL DEFAULT '',
  `telefono` VARCHAR(30) NOT NULL DEFAULT '',
  `correo` VARCHAR(150) NOT NULL DEFAULT '',
  `creado_el` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_vendedores_correo` (`correo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `aeronaves` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `codigo_publico` VARCHAR(100) NOT NULL,
  `vendedor_id` INT NOT NULL,

  -- Información Técnica
  `ubicacion_residencia` VARCHAR(200) NOT NULL DEFAULT '',
  `anio_fabricacion` INT DEFAULT NULL,
  `horas_totales` DECIMAL(10, 2) DEFAULT NULL,
  `horas_motores` VARCHAR(50) DEFAULT NULL,
  `horas_turbinas` VARCHAR(50) DEFAULT NULL,

  -- Documentación
  `tiene_log_books` TINYINT(1) NOT NULL DEFAULT 0,
  `log_books_url` TEXT DEFAULT NULL,
  `tiene_damage_history` TINYINT(1) NOT NULL DEFAULT 0,
  `damage_history_url` TEXT DEFAULT NULL,

  -- Datos Comerciales
  `precio_interno` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `precio_publico` DECIMAL(12, 2) DEFAULT NULL,
  `estado` ENUM('En Espera', 'En Venta', 'Vendido') NOT NULL DEFAULT 'En Espera',
  `creado_el` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_aeronaves_codigo` (`codigo_publico`),
  INDEX `idx_aeronaves_estado` (`estado`),
  INDEX `idx_aeronaves_vendedor` (`vendedor_id`),
  CONSTRAINT `fk_aeronaves_vendedor` FOREIGN KEY (`vendedor_id`)
    REFERENCES `vendedores` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `piezas` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `part_number` VARCHAR(100) NOT NULL,
  `vendedor_id` INT NOT NULL,

  `descripcion` TEXT NOT NULL,
  `precio_interno` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `precio_publico` DECIMAL(12, 2) DEFAULT NULL,
  `estado` ENUM('En Espera', 'En Venta', 'Vendido') NOT NULL DEFAULT 'En Espera',
  `creado_el` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_piezas_part_number` (`part_number`),
  INDEX `idx_piezas_estado` (`estado`),
  INDEX `idx_piezas_vendedor` (`vendedor_id`),
  CONSTRAINT `fk_piezas_vendedor` FOREIGN KEY (`vendedor_id`)
    REFERENCES `vendedores` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `imagenes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `url` TEXT NOT NULL,
  `tipo` ENUM('interior', 'exterior', 'pieza', 'general') NOT NULL DEFAULT 'general',
  `aeronave_id` INT DEFAULT NULL,
  `pieza_id` INT DEFAULT NULL,
  `creado_el` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  INDEX `idx_imagenes_aeronave` (`aeronave_id`),
  INDEX `idx_imagenes_pieza` (`pieza_id`),
  CONSTRAINT `fk_imagenes_aeronave` FOREIGN KEY (`aeronave_id`)
    REFERENCES `aeronaves` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_imagenes_pieza` FOREIGN KEY (`pieza_id`)
    REFERENCES `piezas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 3. MÓDULO ALQUILER Y OPERACIONES CHÁRTER (Jesus)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS `charters` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tipo_solicitud` ENUM('pasajero', 'carga') NOT NULL DEFAULT 'pasajero',
  `origen` VARCHAR(80) NOT NULL,
  `destino` VARCHAR(80) NOT NULL,
  `fecha_salida` DATE NOT NULL,
  `hora_salida` TIME NOT NULL,
  `fecha_regreso` DATE DEFAULT NULL,
  `hora_regreso` TIME DEFAULT NULL,
  `num_pasajeros` SMALLINT UNSIGNED DEFAULT NULL,
  `peso_lbs` DECIMAL(10, 2) DEFAULT NULL,
  `volumen_m3` DECIMAL(10, 2) DEFAULT NULL,
  `tamaño_max_m` DECIMAL(10, 2) DEFAULT NULL,
  `info_adicional` TEXT DEFAULT NULL,
  `nombre` VARCHAR(80) NOT NULL,
  `compañia` VARCHAR(100) DEFAULT NULL,
  `pais` VARCHAR(60) NOT NULL,
  `telefono` VARCHAR(25) NOT NULL,
  `email` VARCHAR(100) NOT NULL,
  `estado` ENUM('pendiente', 'confirmado', 'en_vuelo', 'completado', 'cancelado') NOT NULL DEFAULT 'pendiente',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  INDEX `idx_charters_estado` (`estado`),
  INDEX `idx_charters_tipo` (`tipo_solicitud`),
  INDEX `idx_charters_fecha_salida` (`fecha_salida`),
  INDEX `idx_charters_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 4. MÓDULO BOLSA DE TRABAJO Y POSTULANTES (Osuna)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS `candidates` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(100) DEFAULT NULL,
  `last_name` VARCHAR(100) DEFAULT NULL,
  `full_name` VARCHAR(200) NOT NULL,
  `country` VARCHAR(100) DEFAULT NULL,
  `city` VARCHAR(100) DEFAULT NULL,
  `has_license` ENUM('Si', 'No') NOT NULL DEFAULT 'No',
  `languages` VARCHAR(255) DEFAULT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `email` VARCHAR(150) NOT NULL,
  `has_passport` ENUM('Si', 'No') NOT NULL DEFAULT 'No',
  `position` VARCHAR(150) NOT NULL,
  `resume_url` VARCHAR(500) DEFAULT NULL,
  `status` ENUM('in_review', 'interview', 'accepted', 'rejected') NOT NULL DEFAULT 'in_review',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  INDEX `idx_candidates_status` (`status`),
  INDEX `idx_candidates_email` (`email`),
  INDEX `idx_candidates_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
