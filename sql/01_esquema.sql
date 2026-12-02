-- Ejecuta este archivo primero para crear y seleccionar la base en Workbench.
CREATE DATABASE IF NOT EXISTS STOREFINAL
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE STOREFINAL;

-- Guarda el catálogo que se consulta al buscar productos.
CREATE TABLE IF NOT EXISTS productos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  categoria VARCHAR(100) NOT NULL,
  marca VARCHAR(100) NOT NULL,
  modelo VARCHAR(150) NOT NULL,
  descripcion VARCHAR(500) NOT NULL,
  garantia SMALLINT UNSIGNED NOT NULL,
  stock INT UNSIGNED NOT NULL,
  fotografia VARCHAR(2048) NOT NULL,
  metodopago ENUM('EFECTIVO', 'VISA') NOT NULL,
  precio DECIMAL(10, 2) NOT NULL CHECK (precio >= 0),
  disponible BOOLEAN NOT NULL DEFAULT TRUE CHECK (disponible IN (0, 1))
) ENGINE = InnoDB;

-- Relaciona cada dato técnico con el producto correspondiente.
CREATE TABLE IF NOT EXISTS especificaciones (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  idproducto INT UNSIGNED NOT NULL,
  especificacion VARCHAR(100) NOT NULL,
  valor VARCHAR(255) NOT NULL,
  CONSTRAINT fk_especificaciones_producto
    FOREIGN KEY (idproducto) REFERENCES productos(id)
) ENGINE = InnoDB;

-- Guarda una fila con la fecha y hora cuando el chat abre una ficha.
CREATE TABLE IF NOT EXISTS consultados (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  idproducto INT UNSIGNED NOT NULL,
  fechahora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_consultados_producto
    FOREIGN KEY (idproducto) REFERENCES productos(id)
) ENGINE = InnoDB;
