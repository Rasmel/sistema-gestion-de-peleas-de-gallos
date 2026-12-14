CREATE DATABASE IF NOT EXISTS fight_management;
USE fight_management;

-- Users table (RF-01)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ciudades table
CREATE TABLE IF NOT EXISTS ciudades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE
);

-- Insert initial cities
INSERT IGNORE INTO ciudades (id, nombre) VALUES
(1, 'Moquegua'),
(2, 'Ilo'),
(3, 'Tacna');

-- Owners table (RF-04)
CREATE TABLE IF NOT EXISTS owners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    ciudad_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ciudad_id) REFERENCES ciudades(id) ON DELETE SET NULL
);

-- Teams table (RF-05)
CREATE TABLE IF NOT EXISTS teams (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    owner_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE
);

-- Fighters table (RF-07)
-- weight_oz stores total ounces: (lbs * 16) + oz (e.g. 3.12 lbs.oz => 60.00 oz)
CREATE TABLE IF NOT EXISTS fighters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    weight_oz DECIMAL(10, 2) NOT NULL,
    team_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);

-- Fights table (RF-08)
CREATE TABLE IF NOT EXISTS fights (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fighter1_id INT NOT NULL,
    fighter2_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (fighter1_id) REFERENCES fighters(id) ON DELETE CASCADE,
    FOREIGN KEY (fighter2_id) REFERENCES fighters(id) ON DELETE CASCADE
);

-- Default admin user (user: admin / pass: admin123)
DELETE FROM users WHERE username = 'admin';
INSERT INTO users (username, password) VALUES
('admin', '$2b$10$xS/oNBcAVrCk/1HMcH1U3uwz8two7wT3MtNgumQ7gZcMOI/FwTRK2');

-- Sample owners (fictitious data)
INSERT INTO owners (id, name, ciudad_id, created_at) VALUES
(1, 'Carlos Mendoza', 1, '2026-01-10 10:00:00'),
(2, 'Luis Paredes', 2, '2026-01-10 10:15:00'),
(3, 'Miguel Quispe', 1, '2026-01-10 10:30:00'),
(4, 'Jorge Castillo', 3, '2026-01-10 10:45:00'),
(5, 'Ricardo Navarro', 2, '2026-01-10 11:00:00');

-- Sample teams / galpones (fictitious data)
INSERT INTO teams (id, name, owner_id, created_at) VALUES
(1, 'Galpon El Sol', 1, '2026-01-10 10:00:00'),
(2, 'Galpon Puerto Bravo', 2, '2026-01-10 10:15:00'),
(3, 'Galpon Los Andes', 3, '2026-01-10 10:30:00'),
(4, 'Galpon Frontera Sur', 4, '2026-01-10 10:45:00'),
(5, 'Galpon San Martin', 5, '2026-01-10 11:00:00');

-- Sample fighters / colores (weight_oz in total ounces, 55-66 oz => 3.07 to 4.02 Lbs.Oz)
INSERT INTO fighters (id, code, name, weight_oz, team_id, created_at) VALUES
(1, 'F-101', 'Aji Seco', 58.00, 1, '2026-01-10 10:05:00'),
(2, 'F-102', 'Giro', 60.00, 1, '2026-01-10 10:06:00'),
(3, 'F-103', 'Negro', 63.00, 1, '2026-01-10 10:07:00'),
(4, 'F-201', 'Blanco', 58.00, 2, '2026-01-10 10:20:00'),
(5, 'F-202', 'Moro', 61.00, 2, '2026-01-10 10:21:00'),
(6, 'F-203', 'Aji Seco', 64.00, 2, '2026-01-10 10:22:00'),
(7, 'F-301', 'Cenizo', 56.00, 3, '2026-01-10 10:35:00'),
(8, 'F-302', 'Carmelo', 60.00, 3, '2026-01-10 10:36:00'),
(9, 'F-303', 'Giro', 63.00, 3, '2026-01-10 10:37:00'),
(10, 'F-401', 'Moro', 56.00, 4, '2026-01-10 10:50:00'),
(11, 'F-402', 'Blanco', 62.00, 4, '2026-01-10 10:51:00'),
(12, 'F-403', 'Negro', 65.00, 4, '2026-01-10 10:52:00'),
(13, 'F-501', 'Marron', 59.00, 5, '2026-01-10 11:05:00'),
(14, 'F-502', 'Carmelo', 62.00, 5, '2026-01-10 11:06:00');

-- Sample fights (all pairs satisfy <= 1.0 oz difference and different teams/cities)
INSERT INTO fights (id, fighter1_id, fighter2_id, created_at) VALUES
(1, 1, 4, '2026-01-11 09:00:00'),
(2, 2, 5, '2026-01-11 09:00:00'),
(3, 3, 6, '2026-01-11 09:00:00'),
(4, 7, 10, '2026-01-11 09:00:00'),
(5, 11, 14, '2026-01-11 09:00:00');

