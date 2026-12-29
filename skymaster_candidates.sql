-- ==========================================================
-- SkyMaster Aviation - Script de Base de Datos (Módulo Osuna)
-- Tabla: candidates (Bolsa de Trabajo & Gestión de Postulantes)
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `skymaster_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `skymaster_db`;

CREATE TABLE IF NOT EXISTS `candidates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `first_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `has_license` enum('Si','No') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'No',
  `languages` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `has_passport` enum('Si','No') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'No',
  `position` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resume_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('in_review','interview','accepted','rejected') COLLATE utf8mb4_unicode_ci DEFAULT 'in_review',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
