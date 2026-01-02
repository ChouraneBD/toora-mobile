import axios from "axios";
import * as SecureStore from 'expo-secure-store';
import { getApiUrl, resetDetection } from "./apiConfig";

// Variable pour stocker l'URL détectée
let API_URL = null;

/**
 * Obtient l'URL dynamique du backend
 */
const getDynamicApiUrl = async () => {
  if (!API_URL) {
    API_URL = await getApiUrl();
    console.log(`[API] 🎯 URL détectée: ${API_URL}`);
  }
  return API_URL;
};

/**
 * Fonction utilitaire pour convertir en nombre
 */
const safeParseFloat = (value, defaultValue = 0) => {
  if (value === null || value === undefined) return defaultValue;
  
  const num = typeof value === 'string' ? parseFloat(value) : Number(value);
  return isNaN(num) ? defaultValue : num;
};

// Données locales de secours
const localStations = [
  {
    id: 1,
    title: "ST-WS100",
    coordinate: {
      latitude: 33.5731,
      longitude: -7.5898
    },
    availableBikes: [
      { id: 1, title: "V100-01", battery: "100", price: "6.00" },
      { id: 2, title: "V100-02", battery: "85", price: "6.00" },
      { id: 3, title: "V100-03", battery: "90", price: "6.00" },
    ]
  },
  {
    id: 2,
    title: "ST-WS200",
    coordinate: {
      latitude: 33.5790,
      longitude: -7.5990
    },
    availableBikes: [
      { id: 4, title: "V200-01", battery: "100", price: "6.00" },
      { id: 5, title: "V200-02", battery: "60", price: "6.00" },
    ]
  },
  {
    id: 3,
    title: "ST-WS300",
    coordinate: {
      latitude: 33.5670,
      longitude: -7.5800
    },
    availableBikes: [
      { id: 6, title: "V300-01", battery: "100", price: "6.00" },
      { id: 7, title: "V300-02", battery: "95", price: "6.00" },
      { id: 8, title: "V300-03", battery: "80", price: "6.00" },
    ]
  }
];

// ==================== FONCTIONS UTILITAIRES ====================

/**
 * Récupère le token d'authentification
 */
const getAuthToken = async () => {
  try {
    const userToken = await SecureStore.getItemAsync("userToken");
    if (userToken) {
      const parsed = JSON.parse(userToken);
      return parsed.token;
    }
  } catch (error) {
    console.error("[API] ❌ Erreur récupération token:", error);
  }
  return null;
};

/**
 * Crée une instance axios avec les headers d'authentification
 */
const createAuthApi = async (baseURL, timeout = 15000) => {
  const token = await getAuthToken();
  
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return axios.create({ 
    baseURL,
    timeout,
    headers
  });
};

// ==================== FONCTIONS GÉNÉRALES ====================

// Test de connexion
export const testConnection = async () => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🔍 Test connexion: ${currentUrl}`);
    
    const api = axios.create({ 
      baseURL: currentUrl, 
      timeout: 5000 
    });
    
    const response = await api.get("/");
    
    return {
      success: true,
      message: "Backend connecté",
      url: currentUrl,
      data: response.data
    };
    
  } catch (error) {
    console.error("[API] ❌ Test échoué:", error.message);
    return {
      success: false,
      error: error.message,
      url: API_URL || 'Non détecté'
    };
  }
};

// Obtenir les stations
export const getStations = async () => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📡 Chargement depuis: ${currentUrl}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const stationsResponse = await api.get("/api/stations");
    const mysqlStations = stationsResponse.data || [];
    
    console.log(`[API] 📊 ${mysqlStations.length} stations reçues`);
    
    if (mysqlStations.length === 0) {
      console.log("[API] ⚠️ MySQL vide, données locales");
      return localStations;
    }
    
    const formattedStations = await Promise.all(
      mysqlStations.map(async (station) => {
        try {
          const latitude = safeParseFloat(station.latitude, 33.5731);
          const longitude = safeParseFloat(station.longitude, -7.5898);
          
          let availableBikes = [];
          try {
            const bikesResponse = await api.get(`/api/bikes/${station.id}`);
            availableBikes = bikesResponse.data || [];
            console.log(`[API] 🚲 Station ${station.id}: ${availableBikes.length} vélos disponibles`);
          } catch (bikeError) {
            console.warn(`[API] ⚠️ Pas de vélos pour station ${station.id}:`, bikeError.message);
          }
          
          const formattedBikes = availableBikes.map(bike => ({
            id: bike.id,
            title: bike.name || `Vélo ${bike.id}`,
            battery: bike.battery ? bike.battery.toString() : "100",
            price: bike.price ? bike.price.toString() : "6.00"
          }));
          
          return {
            id: station.id,
            title: station.name || `Station ${station.id}`,
            coordinate: { latitude, longitude },
            availableBikes: formattedBikes
          };
          
        } catch (stationError) {
          console.error(`[API] ❌ Erreur station ${station.id}:`, stationError.message);
          return null;
        }
      })
    );
    
    const validStations = formattedStations.filter(station => 
      station && 
      typeof station.coordinate.latitude === 'number' && 
      typeof station.coordinate.longitude === 'number'
    );
    
    console.log(`[API] ✅ ${validStations.length} stations valides`);
    return validStations.length > 0 ? validStations : localStations;
    
  } catch (error) {
    console.error("[API] ❌ Erreur:", error.message);
    console.log("[API] 🏠 Données locales");
    return localStations;
  }
};

// Locations actives
export const getMyRentals = async (userId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📱 Locations actives pour user ${userId}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.get(`/api/my-rentals/${userId}`);
    const rentals = response.data || [];
    
    const formattedRentals = rentals.map(rental => ({
      ...rental,
      latitude: safeParseFloat(rental.latitude, 33.5731),
      longitude: safeParseFloat(rental.longitude, -7.5898),
      total_price: safeParseFloat(rental.total_price, 0)
    }));
    
    return formattedRentals;
    
  } catch (error) {
    console.error("[API] ❌ Erreur locations actives:", error.message);
    return [];
  }
};

// Historique des locations
export const getUserRentalHistory = async (userId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📜 Historique complet pour user ${userId}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.get(`/api/user-rentals/${userId}`);
    const rentals = response.data || [];
    
    const formattedRentals = rentals.map(rental => ({
      ...rental,
      latitude: safeParseFloat(rental.latitude, 33.5731),
      longitude: safeParseFloat(rental.longitude, -7.5898),
      total_price: safeParseFloat(rental.total_price, 0)
    }));
    
    console.log(`[API] ✅ ${formattedRentals.length} locations dans l'historique`);
    return formattedRentals;
    
  } catch (error) {
    console.error("[API] ❌ Erreur historique complet:", error.message);
    return [];
  }
};

// Louer un vélo
export const rentBike = async (userId, bikeId, stationId, hours) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🚲 Location: user ${userId}, bike ${bikeId}, ${hours}h`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.post("/api/rent", {
      userId,
      bikeId,
      stationId,
      hours
    });
    
    console.log(`[API] ✅ Location: ${response.data.success ? 'Succès' : 'Échec'}`);
    
    if (response.data.success && response.data.rental) {
      response.data.rental = {
        ...response.data.rental,
        latitude: safeParseFloat(response.data.rental.latitude, 33.5731),
        longitude: safeParseFloat(response.data.rental.longitude, -7.5898),
        total_price: safeParseFloat(response.data.rental.total_price, hours * 6)
      };
    }
    
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur location:", error.message);
    
    return {
      success: false,
      message: "Erreur réseau"
    };
  }
};

// Terminer une location
export const endRental = async (rentalId, userId = null) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🔚 Fin location: ${rentalId}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.post("/api/end-rental", { 
      rentalId,
      userId 
    });
    
    console.log(`[API] ✅ Fin location: ${response.data.success ? 'Succès' : 'Échec'}`);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur fin location:", error.message);
    
    return {
      success: false,
      message: "Erreur fin location"
    };
  }
};

// Login utilisateur
export const loginUser = async (email, password) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🔐 Login vers ${currentUrl}: ${email}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.post("/api/login", {
      email: email.toLowerCase().trim(),
      password: password
    });
    
    console.log(`[API] ✅ Login: ${response.data.success ? 'Succès' : 'Échec'}`);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur login:", error.message);
    
    return {
      success: false,
      message: "Erreur réseau"
    };
  }
};

// Inscription utilisateur
export const registerUser = async (userData) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📝 Register vers ${currentUrl}: ${userData.email}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.post("/api/register", userData);
    
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur register:", error.message);
    return {
      success: false,
      message: "Erreur réseau"
    };
  }
};

// Paiements
export const processPayment = async (rentalId, paymentMethod, amount, userId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 💳 Paiement pour location ${rentalId}, montant: ${amount}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.post("/api/payment", {
      rentalId,
      paymentMethod,
      amount,
      userId
    });
    
    console.log(`[API] ✅ Paiement: ${response.data.success ? 'Succès' : 'Échec'}`);
    
    if (response.data.success) {
      response.data.payment = {
        ...response.data.payment,
        amount: safeParseFloat(response.data.payment.amount, amount)
      };
    }
    
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur paiement:", error.message);
    
    // Mode simulation
    console.log("[API] 💳 Mode simulation: Paiement simulé");
    return {
      success: true,
      message: "Paiement simulé avec succès",
      payment: {
        id: Date.now(),
        rental_id: rentalId,
        amount: amount,
        method: paymentMethod,
        status: "completed",
        transaction_id: `TRX${Date.now()}`,
        description: `Location vélo - Transaction ${rentalId}`,
        created_at: new Date().toISOString()
      }
    };
  }
};

// Historique des paiements
export const getPaymentHistory = async (userId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📋 Historique paiements pour user ${userId}`);
    
    const api = axios.create({ 
      baseURL: currentUrl,
      timeout: 15000 
    });
    
    const response = await api.get(`/api/payments/${userId}`);
    const payments = response.data || [];
    
    const formattedPayments = payments.map(payment => ({
      ...payment,
      amount: safeParseFloat(payment.amount, 0)
    }));
    
    console.log(`[API] ✅ ${formattedPayments.length} paiements chargés`);
    return formattedPayments;
    
  } catch (error) {
    console.error("[API] ❌ Erreur historique paiements:", error.message);
    
    // Données de simulation
    return [
      {
        id: 1,
        rental_id: 1001,
        amount: 12.00,
        method: "credit_card",
        status: "completed",
        transaction_id: "TRX1001",
        description: "Location vélo V100-01",
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
  }
};

// ==================== FONCTIONS ADMIN ====================

// Vérifier si l'utilisateur est admin
export const checkAdminAccess = async () => {
  try {
    const token = await getAuthToken();
    if (!token) {
      return { success: false, isAdmin: false, message: "Non authentifié" };
    }
    
    // Décoder le token pour vérifier le rôle
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const isAdmin = payload.role === 'admin';
      
      return {
        success: true,
        isAdmin,
        message: isAdmin ? "Accès admin autorisé" : "Accès admin refusé"
      };
    } catch (error) {
      return { success: false, isAdmin: false, message: "Token invalide" };
    }
  } catch (error) {
    console.error("[API] ❌ Erreur vérification admin:", error);
    return { success: false, isAdmin: false, message: "Erreur vérification" };
  }
};

// Dashboard admin
export const getAdminDashboard = async () => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📊 Dashboard admin`);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.get("/api/admin/dashboard");
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur dashboard:", error.message);
    
    // Simulation si non admin ou erreur
    const adminCheck = await checkAdminAccess();
    if (!adminCheck.isAdmin) {
      return {
        success: false,
        message: "Accès admin requis"
      };
    }
    
    // Simulation de données
    return {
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
    };
  }
};

// Liste utilisateurs admin
export const getAdminUsers = async (page = 1, limit = 20) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 👥 Liste utilisateurs page ${page}`);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.get(`/api/admin/users?page=${page}&limit=${limit}`);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur liste users:", error.message);
    
    const adminCheck = await checkAdminAccess();
    if (!adminCheck.isAdmin) {
      return {
        success: false,
        message: "Accès admin requis"
      };
    }
    
    return {
      success: false,
      message: "Erreur chargement utilisateurs"
    };
  }
};

// Modifier un utilisateur
export const updateAdminUser = async (userId, userData) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] ✏️ Modification user ${userId}:`, userData);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.put(`/api/admin/users/${userId}`, userData);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur modification user:", error.message);
    
    return {
      success: false,
      message: "Erreur modification utilisateur"
    };
  }
};

// Supprimer un utilisateur
export const deleteAdminUser = async (userId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🗑️ Suppression user ${userId}`);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.delete(`/api/admin/users/${userId}`);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur suppression user:", error.message);
    
    return {
      success: false,
      message: "Erreur suppression utilisateur"
    };
  }
};

// Liste stations admin
export const getAdminStations = async () => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📍 Liste stations admin`);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.get("/api/admin/stations");
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur liste stations:", error.message);
    
    const adminCheck = await checkAdminAccess();
    if (!adminCheck.isAdmin) {
      return {
        success: false,
        message: "Accès admin requis"
      };
    }
    
    return {
      success: false,
      message: "Erreur chargement stations"
    };
  }
};

// Créer une station
export const createAdminStation = async (stationData) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] ➕ Création station:`, stationData);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.post("/api/admin/stations", stationData);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur création station:", error.message);
    
    return {
      success: false,
      message: "Erreur création station"
    };
  }
};

// Modifier une station
export const updateAdminStation = async (stationId, stationData) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] ✏️ Modification station ${stationId}:`, stationData);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.put(`/api/admin/stations/${stationId}`, stationData);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur modification station:", error.message);
    
    return {
      success: false,
      message: "Erreur modification station"
    };
  }
};

// Supprimer une station
export const deleteAdminStation = async (stationId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🗑️ Suppression station ${stationId}`);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.delete(`/api/admin/stations/${stationId}`);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur suppression station:", error.message);
    
    return {
      success: false,
      message: "Erreur suppression station"
    };
  }
};

// Liste vélos admin
export const getAdminBikes = async (stationId = null) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🚲 Liste vélos admin${stationId ? ` pour station ${stationId}` : ''}`);
    
    const api = await createAuthApi(currentUrl);
    
    const url = stationId 
      ? `/api/admin/bikes?station_id=${stationId}`
      : "/api/admin/bikes";
    
    const response = await api.get(url);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur liste vélos:", error.message);
    
    const adminCheck = await checkAdminAccess();
    if (!adminCheck.isAdmin) {
      return {
        success: false,
        message: "Accès admin requis"
      };
    }
    
    return {
      success: false,
      message: "Erreur chargement vélos"
    };
  }
};

// Créer un vélo
export const createAdminBike = async (bikeData) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] ➕ Création vélo:`, bikeData);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.post("/api/admin/bikes", bikeData);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur création vélo:", error.message);
    
    return {
      success: false,
      message: "Erreur création vélo"
    };
  }
};

// Modifier un vélo
export const updateAdminBike = async (bikeId, bikeData) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] ✏️ Modification vélo ${bikeId}:`, bikeData);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.put(`/api/admin/bikes/${bikeId}`, bikeData);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur modification vélo:", error.message);
    
    return {
      success: false,
      message: "Erreur modification vélo"
    };
  }
};

// Supprimer un vélo
export const deleteAdminBike = async (bikeId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 🗑️ Suppression vélo ${bikeId}`);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.delete(`/api/admin/bikes/${bikeId}`);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur suppression vélo:", error.message);
    
    return {
      success: false,
      message: "Erreur suppression vélo"
    };
  }
};

// Historique des locations admin
export const getAdminRentals = async (page = 1, limit = 50) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    console.log(`[API] 📜 Historique locations admin page ${page}`);
    
    const api = await createAuthApi(currentUrl);
    
    const response = await api.get(`/api/admin/rentals?page=${page}&limit=${limit}`);
    return response.data;
    
  } catch (error) {
    console.error("[API] ❌ Erreur historique locations:", error.message);
    
    const adminCheck = await checkAdminAccess();
    if (!adminCheck.isAdmin) {
      return {
        success: false,
        message: "Accès admin requis"
      };
    }
    
    return {
      success: false,
      message: "Erreur chargement locations"
    };
  }
};

// Terminer location + paiement
export const completeRentalWithPayment = async (rentalId, paymentMethod, userId) => {
  try {
    console.log(`[API] 🔄 Fin location + paiement: ${rentalId}, méthode: ${paymentMethod}`);
    
    const endResult = await endRental(rentalId, userId);
    
    if (!endResult.success) {
      return {
        success: false,
        message: endResult.message || "Erreur fin de location"
      };
    }
    
    const rentalAmount = safeParseFloat(endResult.rental?.total_price, 6.00);
    
    const paymentResult = await processPayment(
      rentalId, 
      paymentMethod, 
      rentalAmount, 
      userId
    );
    
    if (!paymentResult.success) {
      return {
        success: false,
        message: paymentResult.message || "Erreur paiement"
      };
    }
    
    return {
      success: true,
      message: "Location terminée et payée avec succès",
      rental: endResult.rental,
      payment: paymentResult.payment
    };
    
  } catch (error) {
    console.error("[API] ❌ Erreur complète:", error.message);
    
    return {
      success: false,
      message: "Erreur système"
    };
  }
};

// Debug
export const debugStationCoordinates = async (stationId) => {
  try {
    const currentUrl = await getDynamicApiUrl();
    const api = axios.create({ baseURL: currentUrl });
    
    const response = await api.get(`/api/stations`);
    const stations = response.data || [];
    
    const station = stations.find(s => s.id === stationId);
    if (!station) {
      return { error: "Station non trouvée" };
    }
    
    return {
      station: {
        id: station.id,
        name: station.name,
        latitude: station.latitude,
        longitude: station.longitude,
        latitudeType: typeof station.latitude,
        longitudeType: typeof station.longitude,
        parsedLatitude: safeParseFloat(station.latitude),
        parsedLongitude: safeParseFloat(station.longitude)
      }
    };
    
  } catch (error) {
    console.error("[API] ❌ Debug erreur:", error.message);
    return { error: error.message };
  }
};

// Réinitialiser
export const resetApiDetection = () => {
  API_URL = null;
  resetDetection();
  console.log("[API] 🔄 Détection réinitialisée");
};

// Export complet
export default {
  // Fonctions générales
  getStations,
  getMyRentals,
  getUserRentalHistory,
  rentBike,
  endRental,
  loginUser,
  registerUser,
  testConnection,
  debugStationCoordinates,
  resetApiDetection,
  processPayment,
  getPaymentHistory,
  completeRentalWithPayment,
  
  // Fonctions admin
  checkAdminAccess,
  getAdminDashboard,
  getAdminUsers,
  updateAdminUser,
  deleteAdminUser,
  getAdminStations,
  createAdminStation,
  updateAdminStation,
  deleteAdminStation,
  getAdminBikes,
  createAdminBike,
  updateAdminBike,
  deleteAdminBike,
  getAdminRentals
};