// server.js - API Wheelsun Backend COMPLÈTE avec administration CORRIGÉE
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const os = require("os");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// ==================== FONCTION POUR OBTENIR L'IP ====================
function getNetworkIP() {
  console.log("🔍 Recherche de l'adresse IP réseau...");
  
  const interfaces = os.networkInterfaces();
  let wifiIP = null;
  let ethernetIP = null;
  let otherIP = null;

  for (const interfaceName in interfaces) {
    for (const iface of interfaces[interfaceName]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        console.log(`   📡 ${interfaceName}: ${iface.address}`);
        
        if (interfaceName.includes('Wi-Fi') || interfaceName.includes('WiFi') || interfaceName.includes('WLAN')) {
          wifiIP = iface.address;
        }
        else if (interfaceName.includes('Ethernet') && iface.address.startsWith('20.')) {
          ethernetIP = iface.address;
        }
        else if (!iface.address.startsWith('169.254')) {
          otherIP = iface.address;
        }
      }
    }
  }

  if (wifiIP) {
    console.log(`✅ IP WiFi sélectionnée: ${wifiIP}`);
    return wifiIP;
  }
  if (ethernetIP) {
    console.log(`✅ IP Ethernet sélectionnée: ${ethernetIP}`);
    return ethernetIP;
  }
  if (otherIP) {
    console.log(`✅ Autre IP sélectionnée: ${otherIP}`);
    return otherIP;
  }

  console.log("📍 Utilisation de localhost");
  return 'localhost';
}

const SERVER_IP = getNetworkIP();

// ==================== CONFIGURATION MYSQL ====================
console.log("\n🔧 Configuration MySQL:");
console.log("- Host:", process.env.DB_HOST || "localhost");
console.log("- User:", process.env.DB_USER || "root");
console.log("- Database:", process.env.DB_NAME || "wheelsun_db");
console.log("- Port:", process.env.DB_PORT || 3306);

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "wheelsun_db",
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const db = mysql.createPool(dbConfig);

// ==================== TEST CONNEXION MYSQL ====================
let isDbConnected = false;
let dbConnectionAttempts = 0;

const connectToDatabase = () => {
  db.getConnection((err, connection) => {
    if (err) {
      dbConnectionAttempts++;
      console.error(`❌ ERREUR MYSQL (tentative ${dbConnectionAttempts}):`, err.message);
      
      if (dbConnectionAttempts < 3) {
        console.log(`🔄 Nouvelle tentative dans 5 secondes...`);
        setTimeout(connectToDatabase, 5000);
      } else {
        console.log("⚠️  Mode simulation activé");
        isDbConnected = false;
      }
    } else {
      console.log("✅ MySQL CONNECTÉ !");
      
      // Créer les tables si elles n'existent pas
      createTables();
      
      connection.query("SELECT DATABASE() as db", (err, result) => {
        if (!err && result[0]) {
          console.log("📊 Base de données:", result[0].db);
        }
      });
      
      isDbConnected = true;
      connection.release();
    }
  });
};

// Démarrer la connexion initiale
connectToDatabase();

// ==================== CRÉATION DES TABLES SI ELLES N'EXISTENT PAS ====================
const createTables = () => {
  const tablesQueries = [
    // Table rentals pour gérer les locations
    `CREATE TABLE IF NOT EXISTS rentals (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      bike_id INT NOT NULL,
      station_id INT NOT NULL,
      hours INT NOT NULL,
      total_price DECIMAL(10,2) NOT NULL,
      status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
      start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      end_time TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE CASCADE,
      FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE
    )`,
    
    // S'assurer que la table users existe avec la colonne role
    `CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(100) NOT NULL,
      phone VARCHAR(20),
      role ENUM('user', 'admin') DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    
    // S'assurer que la table stations existe
    `CREATE TABLE IF NOT EXISTS stations (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(50) NOT NULL,
      latitude DECIMAL(10,8) NOT NULL,
      longitude DECIMAL(11,8) NOT NULL,
      address VARCHAR(255) DEFAULT NULL,
      capacity INT DEFAULT 10,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    
    // S'assurer que la table bikes existe
    `CREATE TABLE IF NOT EXISTS bikes (
      id INT PRIMARY KEY AUTO_INCREMENT,
      station_id INT NOT NULL,
      name VARCHAR(50) NOT NULL,
      battery_level INT DEFAULT 100,
      price_per_hour DECIMAL(5,2) DEFAULT 6.00,
      available BOOLEAN DEFAULT true,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE
    )`
  ];

  tablesQueries.forEach((query, index) => {
    db.query(query, (err) => {
      if (err) {
        console.error(`❌ Erreur création table ${index + 1}:`, err.message);
      } else {
        console.log(`✅ Table ${index + 1} vérifiée/créée`);
      }
    });
  });
};

const JWT_SECRET = process.env.JWT_SECRET || "wheelsun_secret_key";

// ==================== MIDDLEWARE DEBUG ====================
app.use((req, res, next) => {
  if (req.path.includes('/admin')) {
    console.log(`\n🔍 ${req.method} ${req.path}`);
    console.log('   Headers - Authorization:', req.headers.authorization ? 'Présent' : 'Absent');
  }
  next();
});

// ==================== MIDDLEWARE AUTH ====================
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  console.log("🔐 DEBUG authenticateToken:");
  console.log("   Token présent:", !!token);
  
  if (!token) {
    console.log("❌ Token manquant");
    return res.status(401).json({ error: "Token manquant" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.log("❌ Token invalide:", err.message);
      return res.status(403).json({ error: "Token invalide" });
    }
    
    console.log("✅ Token valide");
    console.log("   User ID:", user.userId || user.id);
    console.log("   Email:", user.email);
    console.log("   Rôle:", user.role);
    
    req.user = user;
    next();
  });
};

// ==================== MIDDLEWARE ADMIN ====================
const requireAdmin = (req, res, next) => {
  console.log("🔍 DEBUG requireAdmin:");
  console.log("   User object:", req.user);
  
  if (!req.user) {
    console.log("❌ Pas d'utilisateur dans req");
    return res.status(401).json({ 
      success: false, 
      message: "Non authentifié" 
    });
  }
  
  const userId = req.user.userId || req.user.id;
  const userRole = req.user.role;
  
  console.log("   User ID:", userId);
  console.log("   Rôle dans token:", userRole);
  
  // Vérifier d'abord le rôle dans le token (plus rapide)
  if (userRole === 'admin') {
    console.log("✅ Rôle admin confirmé via token");
    return next();
  }
  
  // Si pas admin dans le token, vérifier en base
  if (!isDbConnected) {
    console.log("⚠️  DB non connectée, vérification par email");
    const adminEmails = ['admin@wheelsun.com', 'test@gmail.com'];
    if (adminEmails.includes(req.user.email)) {
      console.log("✅ Email autorisé en mode simulation");
      return next();
    }
    return res.status(403).json({ 
      success: false, 
      message: "Accès admin requis" 
    });
  }
  
  if (!userId) {
    console.log("❌ User ID manquant");
    return res.status(403).json({ 
      success: false, 
      message: "Utilisateur non trouvé" 
    });
  }
  
  db.query(
    "SELECT role FROM users WHERE id = ?",
    [userId],
    (err, results) => {
      if (err) {
        console.error("❌ Erreur DB:", err.message);
        return res.status(500).json({ 
          success: false, 
          message: "Erreur base de données" 
        });
      }
      
      if (results.length === 0) {
        console.log("❌ Utilisateur non trouvé en base");
        return res.status(403).json({ 
          success: false, 
          message: "Utilisateur non trouvé" 
        });
      }
      
      const dbRole = results[0].role;
      console.log("   Rôle en base:", dbRole);
      
      if (dbRole !== 'admin') {
        console.log(`❌ Rôle '${dbRole}' n'est pas admin`);
        return res.status(403).json({ 
          success: false, 
          message: `Accès admin requis. Votre rôle: ${dbRole || 'non défini'}` 
        });
      }
      
      console.log("✅ Rôle admin confirmé via base de données");
      next();
    }
  );
};

// ==================== MIDDLEWARE DE SANTÉ DB ====================
const checkDbHealth = (req, res, next) => {
  if (!isDbConnected && req.path !== '/' && !req.path.includes('/health')) {
    // Pour les routes critiques comme login/register, on essaie quand même
    if (req.path === '/api/login' || req.path === '/api/register') {
      console.log(`⚠️  DB non connectée pour ${req.path}, tentative quand même...`);
      return next();
    }
    
    return res.status(503).json({
      success: false,
      message: "Base de données non disponible",
      retryAfter: 5
    });
  }
  next();
};

// Appliquer le middleware de santé
app.use(checkDbHealth);

// ==================== FONCTIONS UTILITAIRES ====================
function rollbackAndRelease(connection, message) {
  connection.rollback(() => {
    connection.release();
    console.error("❌ Transaction annulée:", message);
  });
}

function sendFallbackStations(res) {
  const stations = [
    {
      id: 1,
      name: "ST-WS100",
      latitude: 33.5731,
      longitude: -7.5898,
      address: "Centre-ville Casablanca",
      capacity: 20
    },
    {
      id: 2,
      name: "ST-WS200",
      latitude: 33.5790,
      longitude: -7.5990,
      address: "Quartier des affaires",
      capacity: 15
    },
    {
      id: 3,
      name: "ST-WS300",
      latitude: 33.5670,
      longitude: -7.5800,
      address: "Port de Casablanca",
      capacity: 25
    },
    {
      id: 4,
      name: "ST-WS400",
      latitude: 33.5830,
      longitude: -7.5750,
      address: "Nord Casablanca",
      capacity: 18
    },
    {
      id: 5,
      name: "ST-WS500",
      latitude: 33.581571,
      longitude: -7.602317,
      address: "Nouvelle zone Casablanca",
      capacity: 12
    },
    {
      id: 6,
      name: "ST-WS600",
      latitude: 33.601790,
      longitude: -7.584101,
      address: "Quartier résidentiel Nord",
      capacity: 10
    }
  ];
  
  res.json(stations);
}

function sendFallbackBikes(stationId, res) {
  const bikesDatabase = {
    1: [
      { id: 101, name: "V100-01", battery: 100, price: 6.00, available: true, station_name: "ST-WS100" },
      { id: 102, name: "V100-02", battery: 90, price: 6.00, available: true, station_name: "ST-WS100" },
      { id: 103, name: "V100-03", battery: 80, price: 6.00, available: true, station_name: "ST-WS100" },
      { id: 104, name: "V100-04", battery: 75, price: 6.00, available: true, station_name: "ST-WS100" }
    ],
    2: [
      { id: 201, name: "V200-01", battery: 100, price: 6.00, available: true, station_name: "ST-WS200" },
      { id: 202, name: "V200-02", battery: 50, price: 6.00, available: true, station_name: "ST-WS200" },
      { id: 203, name: "V200-03", battery: 45, price: 6.00, available: false, station_name: "ST-WS200" }
    ],
    3: [
      { id: 301, name: "V300-01", battery: 100, price: 6.00, available: true, station_name: "ST-WS300" },
      { id: 302, name: "V300-02", battery: 95, price: 6.00, available: true, station_name: "ST-WS300" },
      { id: 303, name: "V300-03", battery: 80, price: 6.00, available: true, station_name: "ST-WS300" },
      { id: 304, name: "V300-04", battery: 70, price: 6.00, available: true, station_name: "ST-WS300" },
      { id: 305, name: "V300-05", battery: 50, price: 5.50, available: true, station_name: "ST-WS300" }
    ],
    4: [
      { id: 401, name: "V400-01", battery: 100, price: 6.00, available: true, station_name: "ST-WS400" },
      { id: 402, name: "V400-02", battery: 90, price: 6.00, available: true, station_name: "ST-WS400" },
      { id: 403, name: "V400-03", battery: 30, price: 5.00, available: true, station_name: "ST-WS400" }
    ],
    5: [
      { id: 501, name: "V500-01", battery: 100, price: 6.00, available: true, station_name: "ST-WS500" },
      { id: 502, name: "V500-02", battery: 65, price: 6.00, available: false, station_name: "ST-WS500" }
    ],
    6: [
      { id: 601, name: "V600-01", battery: 100, price: 6.00, available: true, station_name: "ST-WS600" },
      { id: 602, name: "V600-02", battery: 85, price: 6.00, available: true, station_name: "ST-WS600" },
      { id: 603, name: "V600-03", battery: 95, price: 6.00, available: true, station_name: "ST-WS600" }
    ]
  };
  
  res.json(bikesDatabase[stationId] || []);
}

// ==================== ROUTES API ====================

// 1. RACINE - TEST API
app.get("/", (req, res) => {
  res.json({
    message: "🚀 API Wheelsun Backend",
    status: "online",
    version: "2.4.0",
    server_ip: SERVER_IP,
    database: isDbConnected ? "✅ MySQL connecté" : "⚠️ Mode simulation",
    features: ["stations", "bikes", "auth", "rentals", "admin"],
    endpoints: {
      auth: ["POST /api/register", "POST /api/login"],
      stations: "GET /api/stations",
      bikes: "GET /api/bikes/:stationId",
      rentals: [
        "POST /api/rent", 
        "POST /api/end-rental", 
        "GET /api/my-rentals/:userId",
        "GET /api/user-rentals/:userId"
      ],
      profile: "GET /api/profile",
      payments: "GET /api/payments/:userId",
      admin: [
        "GET /api/admin/dashboard",
        "GET /api/admin/users",
        "PUT /api/admin/users/:id",
        "DELETE /api/admin/users/:id",
        "GET /api/admin/stations",
        "POST /api/admin/stations",
        "PUT /api/admin/stations/:id",
        "DELETE /api/admin/stations/:id",
        "GET /api/admin/bikes",
        "POST /api/admin/bikes",
        "PUT /api/admin/bikes/:id",
        "DELETE /api/admin/bikes/:id",
        "GET /api/admin/rentals"
      ]
    }
  });
});

// 2. ENDPOINT DE SANTÉ
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    database: isDbConnected ? "connected" : "disconnected",
    uptime: process.uptime(),
    connectionAttempts: dbConnectionAttempts
  });
});

// 3. STATIONS
app.get("/api/stations", (req, res) => {
  console.log("🔍 /api/stations appelé");
  
  if (isDbConnected) {
    db.query(
      "SELECT id, name, latitude, longitude, address, capacity FROM stations ORDER BY name",
      (err, results) => {
        if (err) {
          console.error("❌ Erreur stations:", err);
          return sendFallbackStations(res);
        }
        
        console.log(`📍 ${results.length} stations depuis MySQL`);
        res.json(results);
      }
    );
  } else {
    console.log("⚠️  Mode simulation stations");
    sendFallbackStations(res);
  }
});

// 4. VÉLOS PAR STATION (EXCLUT LES VÉLOS LOUÉS)
app.get("/api/bikes/:stationId", (req, res) => {
  const stationId = parseInt(req.params.stationId);
  console.log(`🔍 /api/bikes/${stationId} appelé`);
  
  if (isDbConnected) {
    db.query(
      `SELECT b.id, b.name, b.battery_level as battery, b.price_per_hour as price, 
              b.available, s.name as station_name
       FROM bikes b
       JOIN stations s ON b.station_id = s.id
       WHERE b.station_id = ? 
       AND b.available = 1 
       AND b.id NOT IN (
         SELECT bike_id FROM rentals 
         WHERE status = 'active' 
         AND bike_id IS NOT NULL
       )
       ORDER BY b.name`,
      [stationId],
      (err, results) => {
        if (err) {
          console.error(`❌ Erreur bikes:`, err.message);
          return sendFallbackBikes(stationId, res);
        }
        
        console.log(`🚲 ${results.length} vélos DISPONIBLES pour station ${stationId}`);
        res.json(results);
      }
    );
  } else {
    sendFallbackBikes(stationId, res);
  }
});

// 5. VÉLOS LOUÉS PAR UTILISATEUR (ACTIFS SEULEMENT)
app.get("/api/my-rentals/:userId", (req, res) => {
  const userId = parseInt(req.params.userId);
  console.log(`👤 Locations actives pour user ${userId}`);
  
  if (!isDbConnected) {
    return res.json([]);
  }
  
  db.query(
    `SELECT r.id as rental_id, b.id as bike_id, b.name as bike_name, 
            b.battery_level as battery, s.name as station_name, 
            s.latitude, s.longitude, r.start_time, r.hours, r.total_price
     FROM rentals r
     JOIN bikes b ON r.bike_id = b.id
     JOIN stations s ON r.station_id = s.id
     WHERE r.user_id = ? AND r.status = 'active'
     ORDER BY r.start_time DESC`,
    [userId],
    (err, results) => {
      if (err) {
        console.error("❌ Erreur locations actives:", err.message);
        return res.json([]);
      }
      
      console.log(`📱 User ${userId} a ${results.length} location(s) active(s)`);
      res.json(results);
    }
  );
});

// 6. HISTORIQUE COMPLET DES LOCATIONS D'UN UTILISATEUR
app.get("/api/user-rentals/:userId", (req, res) => {
  const userId = parseInt(req.params.userId);
  console.log(`📜 Historique complet pour user ${userId}`);
  
  if (!userId) {
    return res.status(400).json({
      success: false,
      message: "userId requis"
    });
  }
  
  if (!isDbConnected) {
    const demoHistory = [
      {
        rental_id: 1001,
        bike_id: 101,
        bike_name: "V100-01",
        battery: 85,
        station_name: "ST-WS100",
        latitude: 33.5731,
        longitude: -7.5898,
        start_time: "2025-12-10T10:30:00Z",
        end_time: "2025-12-10T12:30:00Z",
        hours: 2,
        total_price: 12.00,
        status: "completed"
      }
    ];
    
    return res.json(demoHistory);
  }
  
  db.query(
    `SELECT 
      r.id as rental_id,
      b.id as bike_id,
      b.name as bike_name,
      b.battery_level as battery,
      s.name as station_name,
      s.latitude,
      s.longitude,
      r.start_time,
      r.end_time,
      r.hours,
      r.total_price,
      r.status
    FROM rentals r
    JOIN bikes b ON r.bike_id = b.id
    JOIN stations s ON r.station_id = s.id
    WHERE r.user_id = ?
    ORDER BY r.start_time DESC
    LIMIT 50`,
    [userId],
    (err, results) => {
      if (err) {
        console.error("❌ Erreur historique complet:", err.message);
        return res.status(500).json({
          success: false,
          message: "Erreur base de données"
        });
      }
      
      console.log(`📊 User ${userId} a ${results.length} location(s) dans l'historique`);
      res.json(results);
    }
  );
});

// 7. HISTORIQUE DES PAIEMENTS D'UN UTILISATEUR
app.get('/api/payments/:userId', (req, res) => {
  const userId = parseInt(req.params.userId);
  console.log(`💰 Historique paiements pour user ${userId}`);
  
  if (!userId) {
    return res.status(400).json({
      success: false,
      message: "userId requis"
    });
  }
  
  if (!isDbConnected) {
    const demoPayments = [
      {
        id: 1,
        rental_id: 1001,
        bike_id: 101,
        bike_name: "V100-01",
        station_name: "ST-WS100",
        amount: 12.00,
        method: "credit_card",
        status: "completed",
        transaction_id: "TRX1001",
        timestamp: "2025-12-10T12:30:00Z",
        created_at: "2025-12-10T12:30:00Z",
        description: "Location vélo V100-01 - ST-WS100"
      }
    ];
    
    return res.json(demoPayments);
  }
  
  db.query(
    `SELECT 
      r.id as rental_id,
      b.id as bike_id,
      b.name as bike_name,
      s.name as station_name,
      r.total_price as amount,
      'credit_card' as method,
      'completed' as status,
      CONCAT('TRX', r.id) as transaction_id,
      r.end_time as timestamp,
      r.end_time as created_at,
      CONCAT('Location vélo ', b.name, ' - ', s.name) as description
    FROM rentals r
    JOIN bikes b ON r.bike_id = b.id
    JOIN stations s ON r.station_id = s.id
    WHERE r.user_id = ? 
      AND r.status = 'completed'
      AND r.total_price > 0
    ORDER BY r.end_time DESC
    LIMIT 50`,
    [userId],
    (err, results) => {
      if (err) {
        console.error("❌ Erreur historique paiements:", err.message);
        return res.status(500).json({
          success: false,
          message: "Erreur base de données"
        });
      }
      
      console.log(`💰 User ${userId} a ${results.length} paiement(s) dans l'historique`);
      res.json(results);
    }
  );
});

// 8. LOUER UN VÉLO
app.post("/api/rent", (req, res) => {
  console.log("🚲 Demande de location:", req.body);
  
  const { userId, bikeId, stationId, hours } = req.body;
  
  if (!userId || !bikeId || !stationId || !hours) {
    return res.status(400).json({
      success: false,
      message: "Données manquantes: userId, bikeId, stationId, hours requis"
    });
  }
  
  if (hours <= 0) {
    return res.status(400).json({
      success: false,
      message: "Nombre d'heures invalide"
    });
  }
  
  if (!isDbConnected) {
    const simulatedRental = {
      rental_id: Date.now(),
      bike_id: bikeId,
      bike_name: `Vélo ${bikeId}`,
      battery: 85,
      station_name: "Station simulée",
      latitude: 33.5731,
      longitude: -7.5898,
      start_time: new Date().toISOString(),
      hours: hours,
      total_price: hours * 6.00
    };
    
    return res.json({
      success: true,
      message: "Location simulée (mode démo)",
      rental: simulatedRental
    });
  }
  
  db.getConnection((err, connection) => {
    if (err) {
      console.error("❌ Erreur connexion:", err);
      return res.status(500).json({
        success: false,
        message: "Erreur base de données"
      });
    }
    
    connection.beginTransaction(async (err) => {
      if (err) {
        connection.release();
        console.error("❌ Erreur transaction:", err);
        return res.status(500).json({
          success: false,
          message: "Erreur transaction"
        });
      }
      
      try {
        connection.query(
          `SELECT id FROM rentals WHERE user_id = ? AND status = 'active'`,
          [userId],
          (err, activeRentals) => {
            if (err) {
              return rollbackAndRelease(connection, "Erreur vérification locations actives");
            }
            
            if (activeRentals.length > 0) {
              return rollbackAndRelease(connection, "Vous avez déjà un vélo loué");
            }
            
            connection.query(
              `SELECT available, price_per_hour FROM bikes WHERE id = ?`,
              [bikeId],
              (err, bikeResults) => {
                if (err || bikeResults.length === 0) {
                  return rollbackAndRelease(connection, "Vélo non trouvé");
                }
                
                const bike = bikeResults[0];
                if (!bike.available) {
                  return rollbackAndRelease(connection, "Vélo non disponible");
                }
                
                const pricePerHour = parseFloat(bike.price_per_hour) || 6.00;
                const totalPrice = pricePerHour * hours;
                
                connection.query(
                  `INSERT INTO rentals (user_id, bike_id, station_id, hours, total_price, status)
                   VALUES (?, ?, ?, ?, ?, 'active')`,
                  [userId, bikeId, stationId, hours, totalPrice],
                  (err, result) => {
                    if (err) {
                      return rollbackAndRelease(connection, "Erreur création location");
                    }
                    
                    const rentalId = result.insertId;
                    
                    connection.query(
                      "UPDATE bikes SET available = 0 WHERE id = ?",
                      [bikeId],
                      (err) => {
                        if (err) {
                          return rollbackAndRelease(connection, "Erreur mise à jour vélo");
                        }
                        
                        connection.commit((err) => {
                          if (err) {
                            return rollbackAndRelease(connection, "Erreur commit");
                          }
                          
                          console.log(`✅ Location ${rentalId} créée pour user ${userId}`);
                          
                          connection.query(
                            `SELECT r.id as rental_id, b.id as bike_id, b.name as bike_name, 
                                    b.battery_level as battery, s.name as station_name,
                                    s.latitude, s.longitude, r.start_time, r.hours, r.total_price
                             FROM rentals r
                             JOIN bikes b ON r.bike_id = b.id
                             JOIN stations s ON r.station_id = s.id
                             WHERE r.id = ?`,
                            [rentalId],
                            (err, rentalDetails) => {
                              connection.release();
                              
                              if (err || rentalDetails.length === 0) {
                                return res.json({
                                  success: true,
                                  message: "Location créée mais erreur récupération détails",
                                  rentalId: rentalId
                                });
                              }
                              
                              res.json({
                                success: true,
                                message: "Location confirmée",
                                rental: rentalDetails[0]
                              });
                            }
                          );
                        });
                      }
                    );
                  }
                );
              }
            );
          }
        );
        
      } catch (error) {
        rollbackAndRelease(connection, error.message);
      }
    });
  });
});

// 9. TERMINER UNE LOCATION
app.post("/api/end-rental", (req, res) => {
  console.log("🔚 Fin de location:", req.body);
  
  const { rentalId, userId } = req.body;
  
  if (!rentalId) {
    return res.status(400).json({
      success: false,
      message: "rentalId requis"
    });
  }
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      message: "Location terminée (mode simulation)"
    });
  }
  
  db.getConnection((err, connection) => {
    if (err) {
      console.error("❌ Erreur connexion:", err);
      return res.status(500).json({
        success: false,
        message: "Erreur base de données"
      });
    }
    
    connection.beginTransaction((err) => {
      if (err) {
        connection.release();
        console.error("❌ Erreur transaction:", err);
        return res.status(500).json({
          success: false,
          message: "Erreur transaction"
        });
      }
      
      connection.query(
        `SELECT bike_id, user_id FROM rentals WHERE id = ? AND status = 'active'`,
        [rentalId],
        (err, results) => {
          if (err || results.length === 0) {
            return rollbackAndRelease(connection, "Location non trouvée ou déjà terminée");
          }
          
          const rental = results[0];
          
          if (userId && rental.user_id !== userId) {
            return rollbackAndRelease(connection, "Non autorisé");
          }
          
          const bikeId = rental.bike_id;
          
          connection.query(
            `UPDATE rentals SET status = 'completed', end_time = NOW() WHERE id = ?`,
            [rentalId],
            (err) => {
              if (err) {
                return rollbackAndRelease(connection, "Erreur fin location");
              }
              
              connection.query(
                "UPDATE bikes SET available = 1 WHERE id = ?",
                [bikeId],
                (err) => {
                  if (err) {
                    return rollbackAndRelease(connection, "Erreur mise à jour vélo");
                  }
                  
                  connection.commit((err) => {
                    if (err) {
                      return rollbackAndRelease(connection, "Erreur commit");
                    }
                    
                    console.log(`✅ Location ${rentalId} terminée, vélo ${bikeId} disponible`);
                    connection.release();
                    
                    res.json({
                      success: true,
                      message: "Location terminée avec succès"
                    });
                  });
                }
              );
            }
          );
        }
      );
    });
  });
});

// 10. INSCRIPTION - CORRIGÉE
app.post("/api/register", async (req, res) => {
  console.log("📝 Register reçu:", req.body);
  
  try {
    const { email, password, name, phone } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ 
        success: false, 
        message: "Email, mot de passe et nom requis" 
      });
    }

    // Si DB non connectée, mode simulation
    if (!isDbConnected) {
      console.log("⚠️  Mode simulation register");
      const token = jwt.sign(
        { id: 999, userId: 999, email: email, name: name, role: "user" },
        JWT_SECRET,
        { expiresIn: "7d" }
      );
      
      return res.json({
        success: true,
        message: "Mode simulation - Compte créé",
        token,
        user: { id: 999, email, name, phone: phone || null, role: "user" }
      });
    }

    // Vérifier email
    db.query(
      "SELECT id FROM users WHERE email = ?",
      [email],
      async (err, results) => {
        if (err) {
          console.error("❌ Erreur vérification email:", err);
          return res.status(500).json({ 
            success: false, 
            message: "Erreur base de données" 
          });
        }

        if (results.length > 0) {
          return res.status(409).json({ 
            success: false, 
            message: "Cet email est déjà utilisé" 
          });
        }

        // Hasher mot de passe
        const hashedPassword = await bcrypt.hash(password, 10);

        // Créer utilisateur
        db.query(
          "INSERT INTO users (email, password, name, phone) VALUES (?, ?, ?, ?)",
          [email, hashedPassword, name, phone || null],
          (err, result) => {
            if (err) {
              console.error("❌ Erreur création:", err);
              return res.status(500).json({ 
                success: false, 
                message: "Erreur création compte" 
              });
            }

            // Générer token
            const token = jwt.sign(
              { 
                id: result.insertId,
                userId: result.insertId, 
                email: email, 
                name: name, 
                role: "user" 
              },
              JWT_SECRET,
              { expiresIn: "7d" }
            );

            res.json({
              success: true,
              message: "Compte créé avec succès",
              token,
              user: {
                id: result.insertId,
                email,
                name,
                phone: phone || null,
                role: "user"
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error("❌ Erreur inscription:", error);
    res.status(500).json({ 
      success: false, 
      message: "Erreur serveur" 
    });
  }
});

// 11. CONNEXION - CORRIGÉE ET AMÉLIORÉE
app.post("/api/login", async (req, res) => {
  console.log("🔐 Login reçu:", req.body.email);
  
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: "Email et mot de passe requis" 
      });
    }

    // Si DB non connectée, mode simulation pour les comptes test
    if (!isDbConnected) {
      console.log("⚠️  Mode simulation login activé");
      
      // Pour les comptes test spécifiques
      if (email === 'test@gmail.com' || email === 'admin@wheelsun.com' || email === 'othmane@gmail.com') {
        const token = jwt.sign(
          { 
            id: email === 'admin@wheelsun.com' ? 1 : 2,
            userId: email === 'admin@wheelsun.com' ? 1 : 2, 
            email: email, 
            name: email === 'admin@wheelsun.com' ? "Admin Wheelsun" : "Test User",
            role: "admin"
          },
          JWT_SECRET,
          { expiresIn: "7d" }
        );
        
        return res.json({
          success: true,
          message: "Mode simulation - Connecté",
          token,
          user: { 
            id: email === 'admin@wheelsun.com' ? 1 : 2, 
            email, 
            name: email === 'admin@wheelsun.com' ? "Admin Wheelsun" : "Test User",
            role: "admin" 
          }
        });
      }
      
      return res.status(500).json({ 
        success: false, 
        message: "Base de données non disponible" 
      });
    }

    // Mode normal avec DB connectée
    db.query(
      "SELECT id, email, password, name, phone, role FROM users WHERE email = ?",
      [email],
      async (err, results) => {
        if (err) {
          console.error("❌ Erreur login:", err);
          return res.status(500).json({ 
            success: false, 
            message: "Erreur base de données" 
          });
        }

        if (results.length === 0) {
          console.log("❌ Email non trouvé:", email);
          return res.status(401).json({ 
            success: false, 
            message: "Email ou mot de passe incorrect" 
          });
        }

        const user = results[0];
        console.log("✅ Utilisateur trouvé:", user.email);
        
        // Vérifier le mot de passe - avec fallback pour les comptes test
        let validPassword = false;
        
        // Pour les comptes test, accepter "test" comme mot de passe
        if ((email === 'test@gmail.com' || email === 'admin@wheelsun.com' || email === 'othmane@gmail.com') && password === 'test') {
          console.log("🔓 Mode test: mot de passe 'test' accepté");
          validPassword = true;
        } else {
          // Vérification normale bcrypt
          try {
            validPassword = await bcrypt.compare(password, user.password);
          } catch (bcryptError) {
            console.error("❌ Erreur bcrypt:", bcryptError);
            validPassword = false;
          }
        }

        if (!validPassword) {
          console.log("❌ Mot de passe invalide pour:", email);
          return res.status(401).json({ 
            success: false, 
            message: "Email ou mot de passe incorrect" 
          });
        }

        // Déterminer le rôle (par défaut user si non défini)
        const userRole = user.role || "user";
        
        // Générer token
        const token = jwt.sign(
          { 
            id: user.id,
            userId: user.id, 
            email: user.email, 
            name: user.name,
            role: userRole
          },
          JWT_SECRET,
          { expiresIn: "7d" }
        );

        console.log("✅ Login réussi pour:", user.email, "Rôle:", userRole);
        
        res.json({
          success: true,
          message: "Connexion réussie",
          token,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            phone: user.phone || null,
            role: userRole
          }
        });
      }
    );
  } catch (error) {
    console.error("❌ Erreur login:", error);
    res.status(500).json({ 
      success: false, 
      message: "Erreur serveur" 
    });
  }
});

// 12. PROFIL UTILISATEUR
app.get("/api/profile", authenticateToken, (req, res) => {
  const userId = req.user.userId || req.user.id;

  if (!isDbConnected) {
    return res.json({
      id: userId,
      email: req.user.email,
      name: req.user.name || "Utilisateur",
      phone: "+212 6 XX XX XX XX",
      role: req.user.role || "user"
    });
  }

  db.query(
    "SELECT id, email, name, phone, role FROM users WHERE id = ?",
    [userId],
    (err, results) => {
      if (err || results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Utilisateur non trouvé" 
        });
      }
      res.json(results[0]);
    }
  );
});

// ==================== ROUTES ADMIN ====================

// 13. DASHBOARD ADMIN
app.get("/api/admin/dashboard", authenticateToken, requireAdmin, (req, res) => {
  console.log("📊 Dashboard admin demandé");
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      stats: {
        totalUsers: 15,
        totalStations: 6,
        totalBikes: 20,
        availableBikes: 17,
        activeRentals: 3,
        totalRevenue: 432.00,
        todayRentals: 5
      }
    });
  }
  
  const queries = {
    totalUsers: "SELECT COUNT(*) as count FROM users",
    totalStations: "SELECT COUNT(*) as count FROM stations",
    totalBikes: "SELECT COUNT(*) as count FROM bikes",
    availableBikes: "SELECT COUNT(*) as count FROM bikes WHERE available = 1",
    activeRentals: "SELECT COUNT(*) as count FROM rentals WHERE status = 'active'",
    totalRevenue: "SELECT COALESCE(SUM(total_price), 0) as revenue FROM rentals WHERE status = 'completed'",
    todayRentals: "SELECT COUNT(*) as count FROM rentals WHERE DATE(created_at) = CURDATE()"
  };
  
  const results = {};
  let completedQueries = 0;
  const totalQueries = Object.keys(queries).length;
  
  Object.entries(queries).forEach(([key, query]) => {
    db.query(query, (err, result) => {
      if (err) {
        console.error(`❌ Erreur ${key}:`, err.message);
        results[key] = 0;
      } else {
        results[key] = result[0].count || result[0].revenue || 0;
      }
      
      completedQueries++;
      if (completedQueries === totalQueries) {
        res.json({
          success: true,
          stats: results
        });
      }
    });
  });
});

// 14. LISTER TOUS LES UTILISATEURS
app.get("/api/admin/users", authenticateToken, requireAdmin, (req, res) => {
  console.log("👥 Liste utilisateurs admin");
  
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;
  
  if (!isDbConnected) {
    const demoUsers = [
      { id: 1, email: "admin@wheelsun.com", name: "Admin Wheelsun", phone: "+212600000000", role: "admin", created_at: "2025-12-10T07:34:02.000Z" },
      { id: 2, email: "test@gmail.com", name: "Test User", phone: "06060606", role: "user", created_at: "2025-12-10T08:02:32.000Z" }
    ];
    return res.json({
      success: true,
      users: demoUsers,
      pagination: { page, limit, total: 15, pages: 1 }
    });
  }
  
  db.query("SELECT COUNT(*) as total FROM users", (err, countResult) => {
    if (err) {
      console.error("❌ Erreur count users:", err);
      return res.status(500).json({ success: false, message: "Erreur base de données" });
    }
    
    const total = countResult[0].total;
    
    db.query(
      `SELECT id, email, name, phone, role, created_at 
       FROM users 
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [limit, offset],
      (err, users) => {
        if (err) {
          console.error("❌ Erreur get users:", err);
          return res.status(500).json({ success: false, message: "Erreur base de données" });
        }
        
        res.json({
          success: true,
          users,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        });
      }
    );
  });
});

// 15. MODIFIER UN UTILISATEUR
app.put("/api/admin/users/:id", authenticateToken, requireAdmin, (req, res) => {
  const userId = req.params.id;
  const { name, email, phone, role } = req.body;
  
  console.log(`✏️ Modification user ${userId}:`, req.body);
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      message: "Utilisateur modifié (simulation)",
      user: { id: userId, name, email, phone, role }
    });
  }
  
  const currentUserId = req.user.userId || req.user.id;
  if (parseInt(userId) === currentUserId && role === 'user') {
    return res.status(400).json({
      success: false,
      message: "Vous ne pouvez pas vous retirer les droits admin"
    });
  }
  
  db.query(
    `UPDATE users 
     SET name = COALESCE(?, name), 
         email = COALESCE(?, email), 
         phone = COALESCE(?, phone), 
         role = COALESCE(?, role),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [name || null, email || null, phone || null, role || null, userId],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur update user:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "Utilisateur non trouvé" });
      }
      
      db.query(
        "SELECT id, email, name, phone, role, created_at FROM users WHERE id = ?",
        [userId],
        (err, results) => {
          if (err) {
            return res.json({
              success: true,
              message: "Utilisateur modifié"
            });
          }
          
          res.json({
            success: true,
            message: "Utilisateur modifié avec succès",
            user: results[0]
          });
        }
      );
    }
  );
});

// 16. SUPPRIMER UN UTILISATEUR
app.delete("/api/admin/users/:id", authenticateToken, requireAdmin, (req, res) => {
  const userId = req.params.id;
  
  console.log(`🗑️ Suppression user ${userId}`);
  
  const currentUserId = req.user.userId || req.user.id;
  if (parseInt(userId) === currentUserId) {
    return res.status(400).json({
      success: false,
      message: "Vous ne pouvez pas supprimer votre propre compte"
    });
  }
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      message: "Utilisateur supprimé (simulation)"
    });
  }
  
  db.query(
    "DELETE FROM users WHERE id = ?",
    [userId],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur delete user:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      res.json({
        success: true,
        message: "Utilisateur supprimé avec succès"
      });
    }
  );
});

// 17. GÉRER LES STATIONS
app.get("/api/admin/stations", authenticateToken, requireAdmin, (req, res) => {
  console.log("📍 Liste stations admin");
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      stations: [
        { id: 1, name: "ST-WS100", latitude: 33.5731, longitude: -7.5898, address: "Centre-ville Casablanca", capacity: 20, created_at: "2025-12-10T07:34:01.000Z" },
        { id: 2, name: "ST-WS200", latitude: 33.5790, longitude: -7.5990, address: "Quartier des affaires", capacity: 15, created_at: "2025-12-10T07:34:01.000Z" }
      ]
    });
  }
  
  db.query(
    "SELECT * FROM stations ORDER BY created_at DESC",
    (err, stations) => {
      if (err) {
        console.error("❌ Erreur get stations:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      res.json({
        success: true,
        stations
      });
    }
  );
});

app.post("/api/admin/stations", authenticateToken, requireAdmin, (req, res) => {
  const { name, latitude, longitude, address, capacity } = req.body;
  
  console.log("➕ Ajout station:", name);
  
  if (!name || !latitude || !longitude) {
    return res.status(400).json({
      success: false,
      message: "Nom, latitude et longitude requis"
    });
  }
  
  if (!isDbConnected) {
    const newStation = {
      id: Date.now(),
      name,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      address: address || null,
      capacity: capacity || 10,
      created_at: new Date().toISOString()
    };
    
    return res.json({
      success: true,
      message: "Station créée (simulation)",
      station: newStation
    });
  }
  
  db.query(
    `INSERT INTO stations (name, latitude, longitude, address, capacity)
     VALUES (?, ?, ?, ?, ?)`,
    [name, latitude, longitude, address || null, capacity || 10],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur create station:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      db.query(
        "SELECT * FROM stations WHERE id = ?",
        [result.insertId],
        (err, stations) => {
          if (err) {
            return res.json({
              success: true,
              message: "Station créée"
            });
          }
          
          res.json({
            success: true,
            message: "Station créée avec succès",
            station: stations[0]
          });
        }
      );
    }
  );
});

app.put("/api/admin/stations/:id", authenticateToken, requireAdmin, (req, res) => {
  const stationId = req.params.id;
  const { name, latitude, longitude, address, capacity } = req.body;
  
  console.log(`✏️ Modification station ${stationId}`);
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      message: "Station modifiée (simulation)",
      station: { id: stationId, name, latitude, longitude, address, capacity }
    });
  }
  
  db.query(
    `UPDATE stations 
     SET name = COALESCE(?, name),
         latitude = COALESCE(?, latitude),
         longitude = COALESCE(?, longitude),
         address = COALESCE(?, address),
         capacity = COALESCE(?, capacity)
     WHERE id = ?`,
    [name || null, latitude || null, longitude || null, address || null, capacity || null, stationId],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur update station:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "Station non trouvée" });
      }
      
      res.json({
        success: true,
        message: "Station modifiée avec succès"
      });
    }
  );
});

app.delete("/api/admin/stations/:id", authenticateToken, requireAdmin, (req, res) => {
  const stationId = req.params.id;
  
  console.log(`🗑️ Suppression station ${stationId}`);
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      message: "Station supprimée (simulation)"
    });
  }
  
  db.query(
    "DELETE FROM stations WHERE id = ?",
    [stationId],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur delete station:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      res.json({
        success: true,
        message: "Station supprimée avec succès"
      });
    }
  );
});

// 18. GÉRER LES VÉLOS
app.get("/api/admin/bikes", authenticateToken, requireAdmin, (req, res) => {
  console.log("🚲 Liste vélos admin");
  
  const stationId = req.query.station_id;
  
  let query = `
    SELECT b.*, s.name as station_name 
    FROM bikes b 
    LEFT JOIN stations s ON b.station_id = s.id
  `;
  
  const params = [];
  
  if (stationId) {
    query += " WHERE b.station_id = ?";
    params.push(stationId);
  }
  
  query += " ORDER BY b.created_at DESC";
  
  if (!isDbConnected) {
    const demoBikes = [
      { id: 1, station_id: 1, name: "V100-01", battery_level: 100, price_per_hour: 6.00, available: 1, station_name: "ST-WS100", created_at: "2025-12-10T07:35:21.000Z" },
      { id: 2, station_id: 1, name: "V100-02", battery_level: 85, price_per_hour: 6.00, available: 1, station_name: "ST-WS100", created_at: "2025-12-10T07:35:21.000Z" }
    ];
    return res.json({
      success: true,
      bikes: demoBikes
    });
  }
  
  db.query(query, params, (err, bikes) => {
    if (err) {
      console.error("❌ Erreur get bikes:", err);
      return res.status(500).json({ success: false, message: "Erreur base de données" });
    }
    
    res.json({
      success: true,
      bikes
    });
  });
});

app.post("/api/admin/bikes", authenticateToken, requireAdmin, (req, res) => {
  const { station_id, name, battery_level, price_per_hour } = req.body;
  
  console.log("➕ Ajout vélo:", name);
  
  if (!station_id || !name) {
    return res.status(400).json({
      success: false,
      message: "Station ID et nom requis"
    });
  }
  
  if (!isDbConnected) {
    const newBike = {
      id: Date.now(),
      station_id,
      name,
      battery_level: battery_level || 100,
      price_per_hour: price_per_hour || 6.00,
      available: 1,
      created_at: new Date().toISOString()
    };
    
    return res.json({
      success: true,
      message: "Vélo créé (simulation)",
      bike: newBike
    });
  }
  
  db.query(
    `INSERT INTO bikes (station_id, name, battery_level, price_per_hour, available)
     VALUES (?, ?, ?, ?, 1)`,
    [station_id, name, battery_level || 100, price_per_hour || 6.00],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur create bike:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      db.query(
        "SELECT * FROM bikes WHERE id = ?",
        [result.insertId],
        (err, bikes) => {
          if (err) {
            return res.json({
              success: true,
              message: "Vélo créé"
            });
          }
          
          res.json({
            success: true,
            message: "Vélo créé avec succès",
            bike: bikes[0]
          });
        }
      );
    }
  );
});

app.put("/api/admin/bikes/:id", authenticateToken, requireAdmin, (req, res) => {
  const bikeId = req.params.id;
  const { station_id, name, battery_level, price_per_hour, available } = req.body;
  
  console.log(`✏️ Modification vélo ${bikeId}`);
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      message: "Vélo modifié (simulation)",
      bike: { id: bikeId, station_id, name, battery_level, price_per_hour, available }
    });
  }
  
  db.query(
    `UPDATE bikes 
     SET station_id = COALESCE(?, station_id),
         name = COALESCE(?, name),
         battery_level = COALESCE(?, battery_level),
         price_per_hour = COALESCE(?, price_per_hour),
         available = COALESCE(?, available)
     WHERE id = ?`,
    [station_id || null, name || null, battery_level || null, price_per_hour || null, available || null, bikeId],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur update bike:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "Vélo non trouvé" });
      }
      
      res.json({
        success: true,
        message: "Vélo modifié avec succès"
      });
    }
  );
});

app.delete("/api/admin/bikes/:id", authenticateToken, requireAdmin, (req, res) => {
  const bikeId = req.params.id;
  
  console.log(`🗑️ Suppression vélo ${bikeId}`);
  
  if (!isDbConnected) {
    return res.json({
      success: true,
      message: "Vélo supprimé (simulation)"
    });
  }
  
  db.query(
    "DELETE FROM bikes WHERE id = ?",
    [bikeId],
    (err, result) => {
      if (err) {
        console.error("❌ Erreur delete bike:", err);
        return res.status(500).json({ success: false, message: "Erreur base de données" });
      }
      
      res.json({
        success: true,
        message: "Vélo supprimé avec succès"
      });
    }
  );
});

// 19. HISTORIQUE DES LOCATIONS (admin)
app.get("/api/admin/rentals", authenticateToken, requireAdmin, (req, res) => {
  console.log("📜 Historique locations admin");
  
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const offset = (page - 1) * limit;
  
  if (!isDbConnected) {
    const demoRentals = [
      {
        id: 1,
        user_id: 3,
        user_name: "Othmane",
        user_email: "othmane@gmail.com",
        bike_id: 14,
        bike_name: "V400-02",
        station_id: 4,
        station_name: "ST-WS400",
        hours: 1,
        total_price: 6.00,
        status: "completed",
        start_time: "2025-12-10T20:02:58.000Z",
        end_time: "2025-12-10T20:15:54.000Z",
        created_at: "2025-12-10T20:02:58.000Z"
      }
    ];
    
    return res.json({
      success: true,
      rentals: demoRentals,
      pagination: { page, limit, total: 72, pages: 2 }
    });
  }
  
  db.query("SELECT COUNT(*) as total FROM rentals", (err, countResult) => {
    if (err) {
      console.error("❌ Erreur count rentals:", err);
      return res.status(500).json({ success: false, message: "Erreur base de données" });
    }
    
    const total = countResult[0].total;
    
    db.query(
      `SELECT 
        r.*,
        u.name as user_name,
        u.email as user_email,
        b.name as bike_name,
        s.name as station_name
       FROM rentals r
       JOIN users u ON r.user_id = u.id
       JOIN bikes b ON r.bike_id = b.id
       JOIN stations s ON r.station_id = s.id
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset],
      (err, rentals) => {
        if (err) {
          console.error("❌ Erreur get rentals:", err);
          return res.status(500).json({ success: false, message: "Erreur base de données" });
        }
        
        res.json({
          success: true,
          rentals,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        });
      }
    );
  });
});

// ==================== DÉMARRAGE SERVEUR ====================
const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Serveur backend démarré`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log(`🌐 Réseau: http://${SERVER_IP}:${PORT}`);
  console.log(`📱 Pour Expo Go: http://${SERVER_IP}:${PORT}`);
  console.log(`📊 MySQL: ${isDbConnected ? '✅ Connecté' : '❌ En cours de connexion...'}`);
  
  console.log(`\n📡 Endpoints disponibles:`);
  console.log(`   http://${SERVER_IP}:${PORT}/`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/health`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/register`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/login`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/stations`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/bikes/1`);
  console.log(`\n👑 Endpoints Admin:`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/admin/dashboard`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/admin/users`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/admin/stations`);
  console.log(`   http://${SERVER_IP}:${PORT}/api/admin/bikes`);
  console.log(`\n💡 Interface administration disponible !`);
});