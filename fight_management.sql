-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 13-02-2026 a las 18:36:48
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `fight_management`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `fighters`
--

CREATE TABLE `fighters` (
  `id` int(11) NOT NULL,
  `code` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  `weight_oz` decimal(10,2) NOT NULL,
  `team_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `fighters`
--

INSERT INTO `fighters` (`id`, `code`, `name`, `weight_oz`, `team_id`, `created_at`) VALUES
(17, '001', 'AjiSeco', 63.00, 7, '2026-01-29 21:02:01'),
(18, '002', 'Negro', 67.00, 7, '2026-01-29 21:02:01'),
(19, '003', 'Blanco', 58.00, 7, '2026-01-29 21:02:01'),
(20, '005', 'Moro', 62.00, 8, '2026-01-29 21:03:20'),
(21, '006', 'AjiSeco', 67.00, 8, '2026-01-29 21:03:20'),
(22, '007', 'Giro', 59.00, 8, '2026-01-29 21:03:20'),
(26, '3081', 'Moro', 56.00, 10, '2026-01-29 21:07:34'),
(27, '1112', 'AjiSeco', 61.00, 10, '2026-01-29 21:07:34'),
(28, '1113', 'Blanco', 62.00, 10, '2026-01-29 21:07:34'),
(29, '025', 'Blanco', 64.00, 7, '2026-01-29 21:15:38'),
(30, '254', 'Marron', 58.00, 8, '2026-01-29 22:21:11'),
(31, '031', 'Negro', 55.00, 11, '2026-01-29 23:42:47'),
(32, '032', 'Blanco', 60.00, 11, '2026-01-29 23:42:47'),
(33, '033', 'Moro', 62.00, 11, '2026-01-29 23:42:47'),
(34, '034', 'Negro', 63.00, 11, '2026-01-29 23:42:47'),
(35, '0051', 'Blanco', 64.00, 12, '2026-01-29 23:48:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `fights`
--

CREATE TABLE `fights` (
  `id` int(11) NOT NULL,
  `fighter1_id` int(11) NOT NULL,
  `fighter2_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `fights`
--

INSERT INTO `fights` (`id`, `fighter1_id`, `fighter2_id`, `created_at`) VALUES
(567, 30, 19, '2026-02-11 14:38:14'),
(568, 20, 28, '2026-02-11 14:38:14'),
(569, 17, 34, '2026-02-11 14:38:14'),
(570, 35, 29, '2026-02-11 14:38:14'),
(571, 21, 18, '2026-02-11 14:38:14'),
(572, 31, 26, '2026-02-11 14:38:14'),
(573, 22, 32, '2026-02-11 14:38:14'),
(574, 27, 33, '2026-02-11 14:38:14');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `owners`
--

CREATE TABLE `owners` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `owners`
--

INSERT INTO `owners` (`id`, `name`, `created_at`) VALUES
(7, 'Javier Flores', '2026-01-29 21:02:01'),
(8, 'Hector Juarez', '2026-01-29 21:03:20'),
(10, 'Ivan Gutierrez', '2026-01-29 21:07:34'),
(11, 'Omar Santos', '2026-01-29 23:42:47'),
(12, 'Javier', '2026-01-29 23:48:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `teams`
--

CREATE TABLE `teams` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `teams`
--

INSERT INTO `teams` (`id`, `name`, `owner_id`, `created_at`) VALUES
(7, 'Victoria', 7, '2026-01-29 21:02:01'),
(8, 'Juarez', 8, '2026-01-29 21:03:20'),
(10, 'La Rumba', 10, '2026-01-29 21:07:34'),
(11, 'Torata', 11, '2026-01-29 23:42:47'),
(12, 'Triple XXX', 7, '2026-01-29 23:48:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `users`
--

INSERT INTO `users` (`id`, `username`, `password`, `created_at`) VALUES
(2, 'admin', '$2b$10$xS/oNBcAVrCk/1HMcH1U3uwz8two7wT3MtNgumQ7gZcMOI/FwTRK2', '2026-01-28 21:31:29');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `fighters`
--
ALTER TABLE `fighters`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `team_id` (`team_id`);

--
-- Indices de la tabla `fights`
--
ALTER TABLE `fights`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fighter1_id` (`fighter1_id`),
  ADD KEY `fighter2_id` (`fighter2_id`);

--
-- Indices de la tabla `owners`
--
ALTER TABLE `owners`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `teams`
--
ALTER TABLE `teams`
  ADD PRIMARY KEY (`id`),
  ADD KEY `owner_id` (`owner_id`);

--
-- Indices de la tabla `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `fighters`
--
ALTER TABLE `fighters`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=36;

--
-- AUTO_INCREMENT de la tabla `fights`
--
ALTER TABLE `fights`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=575;

--
-- AUTO_INCREMENT de la tabla `owners`
--
ALTER TABLE `owners`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT de la tabla `teams`
--
ALTER TABLE `teams`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT de la tabla `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `fighters`
--
ALTER TABLE `fighters`
  ADD CONSTRAINT `fighters_ibfk_1` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `fights`
--
ALTER TABLE `fights`
  ADD CONSTRAINT `fights_ibfk_1` FOREIGN KEY (`fighter1_id`) REFERENCES `fighters` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fights_ibfk_2` FOREIGN KEY (`fighter2_id`) REFERENCES `fighters` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `teams`
--
ALTER TABLE `teams`
  ADD CONSTRAINT `teams_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `owners` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
