USE STOREFINAL;

-- Carga los seis productos.
INSERT INTO productos
    (id, categoria, marca, modelo, descripcion, garantia, stock,
     fotografia, metodopago, precio, disponible)
VALUES
    (1, 'Informática', 'DELL', 'All in One', 'Computadora personal',
     24, 5, '/imagenes/dell.png', 'VISA', 4500.00, TRUE),

    (2, 'Informática', 'LOGITECH', 'M90', 'Mouse básico USB',
     12, 10, '/imagenes/logitech.png', 'VISA', 65.00, TRUE),

    (3, 'Informática', 'NovaTech', 'Notebook N15', 'Laptop para estudio y oficina',
     12, 8, '/imagenes/notebook-n15.jpg', 'VISA', 2299.00, TRUE),

    (4, 'Monitores', 'VisionPlus', 'Monitor V24', 'Monitor para escritorio',
     12, 6, '/imagenes/monitor-v24.jpg', 'EFECTIVO', 499.00, TRUE),

    (5, 'Audio', 'AudioMax', 'Sound B20', 'Audífonos inalámbricos',
     6, 12, '/imagenes/sound-b20.jpg', 'VISA', 89.00, TRUE),

    (6, 'Impresoras', 'PrintGo', 'Eco P120', 'Impresora multifunción a color',
     12, 4, '/imagenes/eco-p120.jpg', 'EFECTIVO', 649.00, TRUE)
ON DUPLICATE KEY UPDATE id = productos.id;

-- El segundo número es el ID del producto al que pertenece el dato técnico.
-- El mouse Logitech (producto 2) queda sin especificaciones.
INSERT INTO especificaciones (id, idproducto, especificacion, valor)
VALUES
    (1,  1, 'RAM', '32 GB'),
    (2,  1, 'CPU', 'Intel Core i7 14G'),
    (3,  1, 'SSD', '1000 GB'),
    (4,  1, 'Gráfica', '3060 TI'),
    (5,  1, 'Pantalla', '24 pulgadas'),

    (6,  3, 'RAM', '16 GB'),
    (7,  3, 'Almacenamiento', 'SSD de 512 GB'),
    (8,  3, 'Pantalla', '15.6 pulgadas Full HD'),

    (9,  4, 'Tamaño', '24 pulgadas'),
    (10, 4, 'Resolución', '1920 x 1080'),
    (11, 4, 'Conexión', 'HDMI'),

    (12, 5, 'Conexión', 'Bluetooth 5.3'),
    (13, 5, 'Autonomía', 'Hasta 20 horas'),
    (14, 5, 'Carga', 'USB-C'),

    (15, 6, 'Funciones', 'Impresión, escaneo y copia'),
    (16, 6, 'Conectividad', 'Wi-Fi y USB'),
    (17, 6, 'Formato de papel', 'A4')
ON DUPLICATE KEY UPDATE id = especificaciones.id;
