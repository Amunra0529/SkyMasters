Create database Skymaster_db;
use Skymaster_db;

-- 1. DATOS PERSONALES / VENDEDORES
CREATE TABLE vendedores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    creado_el TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. AERONAVES
CREATE TABLE aeronaves (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo_publico VARCHAR(20) UNIQUE NOT NULL, -- Ejemplo: 'SKY-AER-101'
    vendedor_id INT NOT NULL,
    
    -- Información Técnica
    ubicacion_residencia VARCHAR(200) NOT NULL,
    anio_fabricacion INT NOT NULL,
    horas_totales DECIMAL(10, 2) NOT NULL,
    horas_motores DECIMAL(10, 2) NOT NULL,
    horas_turbinas DECIMAL(10, 2) NOT NULL,
    
    -- Documentación
    tiene_log_books TINYINT(1) DEFAULT 0,
    log_books_url TEXT NULL,
    tiene_damage_history TINYINT(1) DEFAULT 0,
    damage_history_url TEXT NULL,
    
    -- Datos Comerciales
    precio_interno DECIMAL(12, 2) NOT NULL,
    precio_publico DECIMAL(12, 2) NULL DEFAULT NULL,
    estado ENUM('En Espera', 'En Venta', 'Vendido') DEFAULT 'En Espera',
    creado_el TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_aeronaves_vendedor FOREIGN KEY (vendedor_id) 
        REFERENCES vendedores(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. PIEZAS / REPUESTOS (ID Interno + Part Number)
CREATE TABLE piezas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    part_number VARCHAR(100) NOT NULL UNIQUE, -- Part Number amigable
    vendedor_id INT NOT NULL,
    
    descripcion TEXT NOT NULL,
    precio_interno DECIMAL(12, 2) NOT NULL,
    precio_publico DECIMAL(12, 2) NULL DEFAULT NULL,
    estado ENUM('En Espera', 'En Venta', 'Vendido') DEFAULT 'En Espera',
    creado_el TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_piezas_vendedor FOREIGN KEY (vendedor_id) 
        REFERENCES vendedores(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. IMÁGENES
CREATE TABLE imagenes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    url TEXT NOT NULL,
    tipo ENUM('interior', 'exterior', 'pieza', 'general') DEFAULT 'general',
    
    aeronave_id INT NULL,
    pieza_id INT NULL,
    creado_el TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_imagenes_aeronave FOREIGN KEY (aeronave_id) 
        REFERENCES aeronaves(id) ON DELETE CASCADE,
    CONSTRAINT fk_imagenes_pieza FOREIGN KEY (pieza_id) 
        REFERENCES piezas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;