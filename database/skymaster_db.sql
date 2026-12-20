-- ==============================================================================
-- SkyMaster Aviation System - Script de Base de Datos (MySQL 8+ / MariaDB)
-- Esquema: skymaster_db (verificado contra MySQL Workbench)
-- Única tabla activa del módulo Charters / Operaciones: `charters`
-- Codificación utf8mb4 para soportar acentos y columnas con "ñ"
-- (tamaño_max_m, compañia).
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `skymaster_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `skymaster_db`;

-- ------------------------------------------------------------------------------
-- Tabla: charters (Módulo Alquiler y Operaciones Chárter - Jesus)
-- Nota: `peso_lbs` almacena el peso total de la carga en libras (lbs).
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- MIGRACIÓN PARA TU TABLA ACTUAL EN MYSQL WORKBENCH (SIN PERDER TUS 11 FILAS)
-- Descomenta y ejecuta SOLO si ya tienes creada la tabla con la columna peso_kg:
-- ------------------------------------------------------------------------------
-- USE `skymaster_db`;
-- ALTER TABLE `charters`
--   CHANGE COLUMN `peso_kg` `peso_lbs` DECIMAL(10, 2) DEFAULT NULL;
--
-- (Opcional) Si tus registros antiguos de carga (#2, #4, #6, #9) fueron
-- ingresados en kilogramos y deseas convertirlos a libras (1 kg = 2.20462 lbs):
-- UPDATE `charters`
--   SET `peso_lbs` = ROUND(`peso_lbs` * 2.20462, 2)
--   WHERE `tipo_solicitud` = 'carga' AND `peso_lbs` IS NOT NULL;
