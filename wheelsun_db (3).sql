-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Hôte : 127.0.0.1
-- Généré le : sam. 20 déc. 2025 à 21:58
-- Version du serveur : 10.4.32-MariaDB
-- Version de PHP : 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `wheelsun_db`
--
create database wheelsun_db;

use wheelsun_db;

-- --------------------------------------------------------

--
-- Structure de la table `bikes`
--



CREATE TABLE `bikes` (
  `id` int(11) NOT NULL,
  `station_id` int(11) NOT NULL,
  `name` varchar(50) NOT NULL,
  `battery_level` int(11) DEFAULT 100,
  `price_per_hour` decimal(5,2) DEFAULT 6.00,
  `available` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `bikes`
--

INSERT INTO `bikes` (`id`, `station_id`, `name`, `battery_level`, `price_per_hour`, `available`, `created_at`) VALUES
(1, 1, 'V100-01', 100, 6.00, 1, '2025-12-10 07:35:21'),
(2, 1, 'V100-02', 85, 6.00, 1, '2025-12-10 07:35:21'),
(3, 1, 'V100-03', 90, 6.00, 1, '2025-12-10 07:35:21'),
(4, 1, 'V100-04', 75, 6.00, 1, '2025-12-10 07:35:21'),
(5, 2, 'V200-01', 100, 6.00, 1, '2025-12-10 07:35:21'),
(6, 2, 'V200-02', 60, 6.00, 1, '2025-12-10 07:35:21'),
(7, 2, 'V200-03', 45, 6.00, 0, '2025-12-10 07:35:21'),
(8, 3, 'V300-01', 100, 6.00, 1, '2025-12-10 07:35:21'),
(9, 3, 'V300-02', 95, 6.00, 1, '2025-12-10 07:35:21'),
(10, 3, 'V300-03', 80, 6.00, 1, '2025-12-10 07:35:21'),
(11, 3, 'V300-04', 70, 6.00, 1, '2025-12-10 07:35:21'),
(12, 3, 'V300-05', 50, 5.50, 1, '2025-12-10 07:35:21'),
(13, 4, 'V400-01', 100, 6.00, 1, '2025-12-10 07:35:21'),
(14, 4, 'V400-02', 90, 6.00, 1, '2025-12-10 07:35:21'),
(15, 4, 'V400-03', 30, 5.00, 1, '2025-12-10 07:35:21'),
(16, 5, 'V500-01', 100, 6.00, 1, '2025-12-10 07:35:21'),
(17, 5, 'V500-02', 65, 6.00, 0, '2025-12-10 07:35:21'),
(18, 6, 'V600-01', 100, 6.00, 1, '2025-12-10 07:35:21'),
(19, 6, 'V600-02', 85, 6.00, 1, '2025-12-10 07:35:21'),
(20, 6, 'V600-03', 95, 6.00, 1, '2025-12-10 07:35:21');

-- --------------------------------------------------------

--
-- Structure de la table `payments`
--

CREATE TABLE `payments` (
  `id` int(11) NOT NULL,
  `rental_id` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `method` varchar(50) DEFAULT 'credit_card',
  `status` varchar(50) DEFAULT 'pending',
  `transaction_id` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Structure de la table `rentals`
--

CREATE TABLE `rentals` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `bike_id` int(11) NOT NULL,
  `station_id` int(11) NOT NULL,
  `hours` int(11) NOT NULL,
  `total_price` decimal(10,2) NOT NULL,
  `status` enum('active','completed','cancelled') DEFAULT 'active',
  `start_time` timestamp NOT NULL DEFAULT current_timestamp(),
  `end_time` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `rentals`
--

INSERT INTO `rentals` (`id`, `user_id`, `bike_id`, `station_id`, `hours`, `total_price`, `status`, `start_time`, `end_time`, `created_at`) VALUES
(1, 4, 14, 4, 1, 6.00, 'completed', '2025-12-10 20:02:58', '2025-12-10 20:15:54', '2025-12-10 20:02:58'),
(2, 4, 11, 3, 1, 6.00, 'completed', '2025-12-10 20:16:08', '2025-12-10 20:16:29', '2025-12-10 20:16:08'),
(3, 4, 5, 2, 1, 6.00, 'completed', '2025-12-10 20:17:03', '2025-12-10 20:17:22', '2025-12-10 20:17:03'),
(4, 4, 18, 6, 1, 6.00, 'completed', '2025-12-10 20:18:14', '2025-12-10 20:18:39', '2025-12-10 20:18:14'),
(5, 4, 6, 2, 1, 6.00, 'completed', '2025-12-10 20:19:21', '2025-12-10 20:19:39', '2025-12-10 20:19:21'),
(6, 4, 14, 4, 1, 6.00, 'completed', '2025-12-10 20:48:04', '2025-12-10 20:48:42', '2025-12-10 20:48:04'),
(7, 4, 16, 5, 1, 6.00, 'completed', '2025-12-11 06:11:34', '2025-12-11 06:12:53', '2025-12-11 06:11:34'),
(8, 5, 13, 4, 1, 6.00, 'completed', '2025-12-11 06:12:10', '2025-12-11 06:12:21', '2025-12-11 06:12:10'),
(9, 5, 5, 2, 1, 6.00, 'completed', '2025-12-12 13:07:49', '2025-12-12 13:08:12', '2025-12-12 13:07:49'),
(10, 5, 15, 4, 2, 10.00, 'completed', '2025-12-12 19:16:42', '2025-12-12 19:16:55', '2025-12-12 19:16:42'),
(11, 5, 8, 3, 1, 6.00, 'completed', '2025-12-12 19:17:10', '2025-12-12 19:24:51', '2025-12-12 19:17:10'),
(12, 6, 8, 3, 1, 6.00, 'completed', '2025-12-12 19:28:43', '2025-12-12 19:28:55', '2025-12-12 19:28:43'),
(13, 3, 1, 1, 1, 6.00, 'completed', '2025-12-12 19:40:57', '2025-12-12 19:41:02', '2025-12-12 19:40:57'),
(14, 3, 8, 3, 2, 12.00, 'completed', '2025-12-13 21:37:18', '2025-12-13 21:37:44', '2025-12-13 21:37:18'),
(15, 7, 16, 5, 2, 12.00, 'completed', '2025-12-13 21:40:52', '2025-12-13 21:41:02', '2025-12-13 21:40:52'),
(16, 7, 9, 3, 1, 6.00, 'completed', '2025-12-13 21:49:07', '2025-12-13 21:49:18', '2025-12-13 21:49:07'),
(17, 7, 8, 3, 1, 6.00, 'completed', '2025-12-13 22:00:40', '2025-12-13 22:00:43', '2025-12-13 22:00:40'),
(18, 7, 13, 4, 1, 6.00, 'completed', '2025-12-13 22:01:28', '2025-12-13 22:02:06', '2025-12-13 22:01:28'),
(19, 7, 1, 1, 1, 6.00, 'completed', '2025-12-13 22:33:49', '2025-12-13 22:33:52', '2025-12-13 22:33:49'),
(20, 5, 1, 1, 1, 6.00, 'completed', '2025-12-13 23:08:14', '2025-12-13 23:08:19', '2025-12-13 23:08:14'),
(21, 5, 16, 5, 1, 6.00, 'completed', '2025-12-13 23:13:07', '2025-12-13 23:13:11', '2025-12-13 23:13:07'),
(22, 5, 16, 5, 1, 6.00, 'completed', '2025-12-13 23:13:19', '2025-12-13 23:13:32', '2025-12-13 23:13:19'),
(23, 5, 8, 3, 1, 6.00, 'completed', '2025-12-13 23:14:07', '2025-12-13 23:14:57', '2025-12-13 23:14:07'),
(24, 5, 13, 4, 2, 12.00, 'completed', '2025-12-13 23:16:26', '2025-12-13 23:16:31', '2025-12-13 23:16:26'),
(25, 5, 5, 2, 1, 6.00, 'completed', '2025-12-13 23:31:48', '2025-12-13 23:31:59', '2025-12-13 23:31:48'),
(26, 5, 13, 4, 2, 12.00, 'completed', '2025-12-13 23:32:35', '2025-12-13 23:32:49', '2025-12-13 23:32:35'),
(27, 5, 10, 3, 1, 6.00, 'completed', '2025-12-13 23:33:15', '2025-12-13 23:33:21', '2025-12-13 23:33:15'),
(28, 5, 16, 5, 1, 6.00, 'completed', '2025-12-13 23:35:05', '2025-12-13 23:35:10', '2025-12-13 23:35:05'),
(29, 5, 13, 4, 1, 6.00, 'completed', '2025-12-13 23:50:33', '2025-12-13 23:50:36', '2025-12-13 23:50:33'),
(30, 5, 13, 4, 1, 6.00, 'completed', '2025-12-13 23:51:35', '2025-12-13 23:51:44', '2025-12-13 23:51:35'),
(31, 5, 13, 4, 3, 18.00, 'completed', '2025-12-13 23:53:13', '2025-12-13 23:53:21', '2025-12-13 23:53:13'),
(32, 5, 1, 1, 1, 6.00, 'completed', '2025-12-13 23:54:13', '2025-12-13 23:54:17', '2025-12-13 23:54:13'),
(33, 5, 1, 1, 1, 6.00, 'completed', '2025-12-14 00:26:54', '2025-12-14 00:26:58', '2025-12-14 00:26:54'),
(34, 7, 18, 6, 1, 6.00, 'completed', '2025-12-14 00:28:25', '2025-12-14 00:28:30', '2025-12-14 00:28:25'),
(35, 8, 16, 5, 1, 6.00, 'completed', '2025-12-14 00:29:36', '2025-12-14 00:29:48', '2025-12-14 00:29:36'),
(36, 8, 13, 4, 1, 6.00, 'completed', '2025-12-14 00:31:18', '2025-12-14 00:31:21', '2025-12-14 00:31:18'),
(37, 8, 13, 4, 1, 6.00, 'completed', '2025-12-14 00:51:19', '2025-12-14 00:51:30', '2025-12-14 00:51:19'),
(38, 8, 16, 5, 1, 6.00, 'completed', '2025-12-14 01:12:37', '2025-12-14 01:12:43', '2025-12-14 01:12:37'),
(39, 8, 13, 4, 1, 6.00, 'completed', '2025-12-14 01:28:39', '2025-12-14 01:28:42', '2025-12-14 01:28:39'),
(40, 8, 5, 2, 6, 36.00, 'completed', '2025-12-14 01:37:44', '2025-12-14 01:37:50', '2025-12-14 01:37:44'),
(41, 9, 14, 4, 1, 6.00, 'completed', '2025-12-14 01:38:48', '2025-12-14 01:38:51', '2025-12-14 01:38:48'),
(42, 9, 6, 2, 2, 12.00, 'completed', '2025-12-14 01:42:49', '2025-12-14 01:44:00', '2025-12-14 01:42:49'),
(43, 10, 13, 4, 2, 12.00, 'completed', '2025-12-14 13:34:23', '2025-12-14 13:34:34', '2025-12-14 13:34:23'),
(44, 10, 1, 1, 2, 12.00, 'completed', '2025-12-14 13:35:36', '2025-12-14 13:35:39', '2025-12-14 13:35:36'),
(45, 5, 1, 1, 1, 6.00, 'completed', '2025-12-14 19:08:26', '2025-12-14 19:08:30', '2025-12-14 19:08:26'),
(46, 5, 13, 4, 1, 6.00, 'completed', '2025-12-14 19:15:31', '2025-12-14 19:15:35', '2025-12-14 19:15:31'),
(47, 11, 1, 1, 1, 6.00, 'completed', '2025-12-15 15:29:59', '2025-12-15 15:30:14', '2025-12-15 15:29:59'),
(48, 11, 8, 3, 2, 12.00, 'completed', '2025-12-15 15:31:24', '2025-12-15 15:31:40', '2025-12-15 15:31:24'),
(49, 11, 1, 1, 1, 6.00, 'completed', '2025-12-15 15:32:41', '2025-12-15 15:33:28', '2025-12-15 15:32:41'),
(50, 6, 13, 4, 2, 12.00, 'completed', '2025-12-16 14:10:30', '2025-12-16 14:10:39', '2025-12-16 14:10:30'),
(51, 5, 8, 3, 2, 12.00, 'completed', '2025-12-16 15:25:46', '2025-12-16 15:25:50', '2025-12-16 15:25:46'),
(52, 6, 1, 1, 1, 6.00, 'completed', '2025-12-16 15:40:52', '2025-12-16 15:41:06', '2025-12-16 15:40:52'),
(53, 6, 18, 6, 1, 6.00, 'completed', '2025-12-16 15:42:21', '2025-12-16 15:42:24', '2025-12-16 15:42:21'),
(54, 6, 13, 4, 2, 12.00, 'completed', '2025-12-16 16:28:42', '2025-12-16 16:29:54', '2025-12-16 16:28:42'),
(55, 6, 1, 1, 1, 6.00, 'completed', '2025-12-16 16:30:46', '2025-12-16 16:31:15', '2025-12-16 16:30:46'),
(56, 6, 16, 5, 1, 6.00, 'completed', '2025-12-16 16:32:17', '2025-12-16 16:32:36', '2025-12-16 16:32:17'),
(57, 6, 16, 5, 1, 6.00, 'completed', '2025-12-16 16:35:27', '2025-12-16 16:37:10', '2025-12-16 16:35:27'),
(58, 6, 16, 5, 1, 6.00, 'completed', '2025-12-16 16:37:38', '2025-12-16 16:38:03', '2025-12-16 16:37:38'),
(59, 6, 5, 2, 1, 6.00, 'completed', '2025-12-16 16:47:02', '2025-12-16 16:47:47', '2025-12-16 16:47:02'),
(60, 12, 18, 6, 1, 6.00, 'completed', '2025-12-16 16:50:26', '2025-12-16 16:51:05', '2025-12-16 16:50:26'),
(61, 12, 5, 2, 1, 6.00, 'completed', '2025-12-16 17:07:23', '2025-12-16 17:07:40', '2025-12-16 17:07:23'),
(62, 12, 1, 1, 1, 6.00, 'completed', '2025-12-16 18:32:23', '2025-12-16 18:32:34', '2025-12-16 18:32:23'),
(63, 12, 13, 4, 1, 6.00, 'completed', '2025-12-16 18:35:52', '2025-12-16 18:36:05', '2025-12-16 18:35:52'),
(64, 12, 13, 4, 6, 36.00, 'completed', '2025-12-16 18:40:56', '2025-12-16 18:41:06', '2025-12-16 18:40:56'),
(65, 12, 8, 3, 1, 6.00, 'completed', '2025-12-16 18:43:32', '2025-12-16 18:43:51', '2025-12-16 18:43:32'),
(66, 5, 5, 2, 1, 6.00, 'completed', '2025-12-16 18:44:59', '2025-12-16 18:45:08', '2025-12-16 18:44:59'),
(67, 13, 8, 3, 2, 12.00, 'completed', '2025-12-16 19:05:23', '2025-12-16 19:06:00', '2025-12-16 19:05:23'),
(68, 13, 8, 3, 1, 6.00, 'completed', '2025-12-17 07:55:55', '2025-12-17 07:56:07', '2025-12-17 07:55:55'),
(69, 14, 16, 5, 1, 6.00, 'completed', '2025-12-17 20:31:00', '2025-12-17 20:31:51', '2025-12-17 20:31:00'),
(70, 14, 19, 6, 6, 36.00, 'completed', '2025-12-17 20:32:50', '2025-12-17 20:33:15', '2025-12-17 20:32:50'),
(71, 14, 13, 4, 2, 12.00, 'completed', '2025-12-18 20:09:26', '2025-12-18 20:09:59', '2025-12-18 20:09:26'),
(72, 14, 13, 4, 2, 12.00, 'completed', '2025-12-19 13:34:13', '2025-12-19 13:34:41', '2025-12-19 13:34:13'),
(73, 2, 8, 3, 1, 6.00, 'completed', '2025-12-19 23:03:21', '2025-12-19 23:03:27', '2025-12-19 23:03:21');

-- --------------------------------------------------------

--
-- Structure de la table `stations`
--

CREATE TABLE `stations` (
  `id` int(11) NOT NULL,
  `name` varchar(50) NOT NULL,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `capacity` int(11) DEFAULT 10,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `stations`
--

INSERT INTO `stations` (`id`, `name`, `latitude`, `longitude`, `address`, `capacity`, `created_at`) VALUES
(1, 'ST-WS100', 33.57310000, -7.58980000, 'Centre-ville Casablanca', 20, '2025-12-10 07:34:01'),
(2, 'ST-WS200', 33.57900000, -7.59900000, 'Quartier des affaires', 15, '2025-12-10 07:34:01'),
(3, 'ST-WS300', 33.56700000, -7.58000000, 'Port de Casablanca', 25, '2025-12-10 07:34:01'),
(4, 'ST-WS400', 33.58300000, -7.57500000, 'Nord Casablanca', 18, '2025-12-10 07:34:01'),
(5, 'ST-WS500', 33.58157100, -7.60231700, 'Nouvelle zone Casablanca', 12, '2025-12-10 07:34:01'),
(6, 'ST-WS600', 33.60179000, -7.58410100, 'Quartier résidentiel Nord', 10, '2025-12-10 07:34:01');

-- --------------------------------------------------------

--
-- Structure de la table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `name` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `role` enum('user','admin') DEFAULT 'user'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `users`
--

INSERT INTO `users` (`id`, `email`, `password`, `name`, `phone`, `created_at`, `updated_at`, `role`) VALUES
(1, 'admin@wheelsun.com', '$2b$10$ctRkghghf9bdfBfikxhEweKqzAzJmQ0EPgoLoaWZTY56c1I7dXg72', 'Admin Wheelsun', '+212600000000', '2025-12-10 07:34:02', '2025-12-19 21:33:32', 'admin'),
(2, 'test@gmail.com', '$2b$10$ctRkghghf9bdfBfikxhEweKqzAzJmQ0EPgoLoaWZTY56c1I7dXg72', 'Test', '06060606', '2025-12-10 08:02:32', '2025-12-19 22:21:42', 'admin'),
(3, 'othmane@gmail.com', '$2b$10$ctRkghghf9bdfBfikxhEweKqzAzJmQ0EPgoLoaWZTY56c1I7dXg72', 'Othmane', '0698080070', '2025-12-10 08:39:22', '2025-12-19 21:33:32', 'user'),
(4, 'hay@gmail.com', '$2b$10$y50j/3LhtnkvWyMnxNqvmeGV3wtf9yZfA.yu070Was1eiBIjPeQIi', 'Hello', '000444', '2025-12-10 18:45:50', '2025-12-10 18:45:50', 'user'),
(5, 'hhh@gmail.com', '$2b$10$RXvCbo0Tt.6GVydKOrFGi.vqxhMHFamwgpJCfaOReYfjzvW6i1dse', 'Hhh1', '000000666', '2025-12-11 06:11:59', '2025-12-20 15:13:49', 'user'),
(6, 'oth@gmail.com', '$2b$10$yZvhYxYBM3wBMM16V6O5Guv9OxBoU0s12f.zcNIfl0JL9xIXwVGCW', 'Oth', '07897089', '2025-12-12 19:25:17', '2025-12-12 19:25:17', 'user'),
(7, 'name@gmail.com', '$2b$10$MC0354qkGXKsDCuq/PQn5eJCG9GPpywd.PxoQQuz/vGCCpx2oXTBG', 'Hello', '0852147963', '2025-12-13 21:39:47', '2025-12-13 21:39:47', 'user'),
(8, 'ana@gmail.com', '$2b$10$EiB2um0bj.S0BXQQixsQVehGnF9PU5tHaud3DN2AC8EXgsGdWKU2.', 'Ana', '2122121221', '2025-12-14 00:29:21', '2025-12-14 00:29:21', 'user'),
(9, 'azerty@gmail.com', '$2b$10$ClwyDoCUZwRPLHgFpmSB3.VEhenNXh6LpGzkIvcGbaX8uhlpv5EsO', 'Azerty', '0852369741', '2025-12-14 01:38:33', '2025-12-14 01:38:33', 'user'),
(10, 'othmane50@gmail.com', '$2b$10$o8OLvGcQQu.IfxqZESRTnuWumyGt6fdrPsM51ySsnRks7mXBfPqly', 'othmane50', '07426985', '2025-12-14 13:33:57', '2025-12-14 13:33:57', 'user'),
(11, 'badr@gmail.com', '$2b$10$KTswKOVc08DvA8.npPoRo.MRmRiXyLSJVztNWUlOZEFmTSCDAM1gS', 'Badr', '0606064506', '2025-12-15 13:11:11', '2025-12-15 13:11:11', 'user'),
(12, 'oussama@gmail.com', '$2b$10$Xxc/CzjjZ2VE9rmE2m.kzOJnytofg9C.h2Ay7zHL88mAKbfop2o.a', 'oussama', '0742698505', '2025-12-16 16:49:58', '2025-12-16 16:49:58', 'user'),
(13, 'hiba@gmail.com', '$2b$10$tQVsB1CMYnotuIrPVxIkc..x5I8RScbG6hNgfF/53JabFY5fL3hdK', 'Hiba', '00000000000', '2025-12-16 19:04:36', '2025-12-16 19:04:36', 'user'),
(14, 'othmane1@gmail.com', '$2b$10$LcT3bvNELzEFRPRdYU3LqeEXSI7uVkmadMbQml7NgXa2afnxNUxDa', 'Othmane1', '040400457668', '2025-12-17 20:27:26', '2025-12-17 20:27:26', 'user'),
(15, 'aya@gmail.com', '$2b$10$bP/ola57dkXlY.e9TE5kXeh0Gh7tIJx5mncLQ3LSgvGERKErwcWrS', 'Aya', '0000007070', '2025-12-19 13:35:31', '2025-12-19 13:35:31', 'user'),
(16, 'admin@test.com', '$2b$10$ctRkghghf9bdfBfikxhEweKqzAzJmQ0EPgoLoaWZTY56c1I7dXg72', 'Admin Test', '+212600000001', '2025-12-19 20:37:16', '2025-12-19 20:37:16', 'admin'),
(17, 'superadmin@wheelsun.com', '$2b$10$ctRkghghf9bdfBfikxhEweKqzAzJmQ0EPgoLoaWZTY56c1I7dXg72', 'Super Admin', '+212600000000', '2025-12-19 21:34:12', '2025-12-19 21:34:12', 'admin');

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `bikes`
--
ALTER TABLE `bikes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `station_id` (`station_id`);

--
-- Index pour la table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `transaction_id` (`transaction_id`),
  ADD KEY `rental_id` (`rental_id`);

--
-- Index pour la table `rentals`
--
ALTER TABLE `rentals`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `bike_id` (`bike_id`),
  ADD KEY `station_id` (`station_id`);

--
-- Index pour la table `stations`
--
ALTER TABLE `stations`
  ADD PRIMARY KEY (`id`);

--
-- Index pour la table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `bikes`
--
ALTER TABLE `bikes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT pour la table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `rentals`
--
ALTER TABLE `rentals`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=75;

--
-- AUTO_INCREMENT pour la table `stations`
--
ALTER TABLE `stations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT pour la table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `bikes`
--
ALTER TABLE `bikes`
  ADD CONSTRAINT `bikes_ibfk_1` FOREIGN KEY (`station_id`) REFERENCES `stations` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`rental_id`) REFERENCES `rentals` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `rentals`
--
ALTER TABLE `rentals`
  ADD CONSTRAINT `rentals_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `rentals_ibfk_2` FOREIGN KEY (`bike_id`) REFERENCES `bikes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `rentals_ibfk_3` FOREIGN KEY (`station_id`) REFERENCES `stations` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
