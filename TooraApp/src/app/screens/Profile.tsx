import React, { useContext, useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import {
  MaterialCommunityIcons,
  FontAwesome,
  MaterialIcons,
  FontAwesome5,
  Ionicons,
  AntDesign,
  Feather,
} from "@expo/vector-icons";

import Header from "../components/Header";
import { Colors, Strings } from "../constants";
import { EditPhoto } from "../components/SvgImages";
import * as SecureStore from "expo-secure-store";

import GlobalContext from "../contexts/GlobalContext";
import { usePayment } from "../contexts/PaymentContext";
import { getMyRentals, getUserRentalHistory, getPaymentHistory } from "../../services/api";

// Interface pour les locations
interface Rental {
  rental_id: number;
  bike_name: string;
  station_name: string;
  start_time: string;
  end_time: string | null;
  hours: number;
  total_price: number;
  status: string;
  battery?: number;
}

// Interface pour les paiements
interface PaymentHistoryItem {
  id: number;
  amount: number;
  method: string;
  timestamp: string;
  description: string;
  status: string;
}

const Profile = ({ navigation }: any) => {
  const { language, setUser, setUserToken, user: contextUser } = useContext(GlobalContext);
  const { paymentHistory, loadPaymentHistory, addPaymentToHistory } = usePayment();
  
  const [user, setLocalUser] = useState<any>(null);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // États pour les modals
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [promoModalVisible, setPromoModalVisible] = useState(false);
  const [promoCode, setPromoCode] = useState("");

  // Vérifier si l'utilisateur est admin
  const checkIfAdmin = (userData: any) => {
    if (!userData) return false;
    const role = userData.role || 'user';
    return role === 'admin';
  };

  // Fonction pour charger l'historique des locations
  const loadRentalHistory = useCallback(async (userId: number) => {
    try {
      setLoading(true);
      
      const rentalHistory = await getUserRentalHistory(userId);
      
      const cleanedRentals = rentalHistory.map(rental => ({
        ...rental,
        total_price: cleanPrice(rental.total_price)
      }));
      
      if (cleanedRentals.length === 0) {
        console.log("Aucun historique, tentative locations actives...");
        const activeRentals = await getMyRentals(userId);
        const cleanedActiveRentals = activeRentals.map(rental => ({
          ...rental,
          total_price: cleanPrice(rental.total_price)
        }));
        setRentals(cleanedActiveRentals);
      } else {
        setRentals(cleanedRentals);
      }
      
      console.log(`✅ ${cleanedRentals.length} locations chargées`);
      
    } catch (error) {
      console.error("❌ Erreur chargement historique:", error);
      
      const fallbackHistory = [
        {
          rental_id: 1001,
          bike_name: "V100-01",
          station_name: "ST-WS100",
          start_time: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          end_time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          hours: 2,
          total_price: 12.00,
          status: "completed",
          battery: 85
        },
        {
          rental_id: 1002,
          bike_name: "V200-02",
          station_name: "ST-WS200",
          start_time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          end_time: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
          hours: 1,
          total_price: 6.00,
          status: "completed",
          battery: 75
        }
      ];
      setRentals(fallbackHistory);
      
      Alert.alert("Info", "Mode démonstration activé - données de test");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fonction pour charger les paiements depuis l'API
  const loadUserPayments = useCallback(async (userId: number) => {
    try {
      const paymentHistoryData = await getPaymentHistory(userId);
      setPayments(paymentHistoryData);
      console.log(`💳 ${paymentHistoryData.length} paiements chargés depuis l'API`);
    } catch (error) {
      console.error("❌ Erreur chargement paiements API:", error);
      // Utiliser les paiements du contexte comme fallback
      setPayments(paymentHistory);
    }
  }, [paymentHistory]);

  // Charger l'utilisateur et les données
  useEffect(() => {
    const getUser = async () => {
      try {
        const userData = await SecureStore.getItemAsync("userData");
        if (userData) {
          const parsedUser = JSON.parse(userData);
          setLocalUser(parsedUser);
          
          // Vérifier le rôle admin
          const adminStatus = checkIfAdmin(parsedUser);
          setIsAdmin(adminStatus);
          console.log(`👤 Rôle utilisateur: ${parsedUser.role || 'user'} (Admin: ${adminStatus})`);
          
          // Charger l'historique si l'utilisateur existe
          if (parsedUser?.id) {
            await loadRentalHistory(parsedUser.id);
            await loadUserPayments(parsedUser.id);
          }
        }
      } catch (e) {
        console.log("Erreur chargement utilisateur:", e);
      } finally {
        setLoading(false);
      }
    };
    getUser();
  }, [loadRentalHistory, loadUserPayments]);

  // Fonction pour nettoyer et formater les prix
  const cleanPrice = (price: any): number => {
    if (typeof price === 'number') {
      return price;
    }
    
    if (typeof price === 'string') {
      let cleaned = price.replace(',', '.');
      cleaned = cleaned.replace(/[^\d.]/g, '');
      
      const parts = cleaned.split('.');
      if (parts.length === 1) {
        return parseFloat(parts[0]) || 0;
      } else if (parts.length === 2) {
        return parseFloat(parts[0] + '.' + parts[1]) || 0;
      } else {
        return parseFloat(parts[0] + '.' + parts[parts.length - 1]) || 0;
      }
    }
    
    return 0;
  };

  // Fonction pour formater l'affichage des prix
  const formatPriceDisplay = (price: any): string => {
    const cleanedPrice = cleanPrice(price);
    return '$' + cleanedPrice.toFixed(2);
  };

  // Rafraîchir
  const onRefresh = async () => {
    setRefreshing(true);
    if (user?.id) {
      await loadRentalHistory(user.id);
      await loadUserPayments(user.id);
    }
    setRefreshing(false);
  };

  // Gestion de la déconnexion
  const handleLogout = async () => {
    Alert.alert(
      "Déconnexion",
      "Êtes-vous sûr de vouloir vous déconnecter ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Déconnexion",
          style: "destructive",
          onPress: async () => {
            try {
              console.log("🚪 Début déconnexion...");
              
              // Supprimer les données de l'utilisateur
              await SecureStore.deleteItemAsync("userData");
              await SecureStore.deleteItemAsync("userToken");
              
              // Mettre à jour le contexte
              setUser?.(null);
              setUserToken?.(null);
              
              // Mettre à jour l'état local
              setLocalUser(null);
              setRentals([]);
              setPayments([]);
              setIsAdmin(false);
              
              console.log("✅ Déconnexion réussie");
              
              // Navigation vers l'écran de connexion
              navigation.replace("SignIn");
              
            } catch (error) {
              console.error('❌ Erreur déconnexion:', error);
              Alert.alert("Erreur", "Impossible de se déconnecter");
            }
          },
        },
      ]
    );
  };

  // Appliquer un code promo
  const handleApplyPromo = () => {
    if (!promoCode.trim()) {
      Alert.alert("Erreur", "Veuillez entrer un code promo");
      return;
    }

    const validPromoCodes = ["WHEEL10", "SUNNY15", "BIKE20"];
    
    if (validPromoCodes.includes(promoCode.toUpperCase())) {
      Alert.alert(
        "✅ Code promo appliqué !",
        `Code "${promoCode}" valide ! Vous avez 10% de réduction sur votre prochaine location.`,
        [
          {
            text: "Super !",
            onPress: () => {
              setPromoCode("");
              setPromoModalVisible(false);
            },
          },
        ]
      );
    } else {
      Alert.alert("❌ Code invalide", "Ce code promo n'est pas valide ou a expiré.");
    }
  };

  // Accéder à l'interface admin - CORRIGÉ
 const handleGoToAdmin = () => {
  if (!isAdmin) {
    Alert.alert("Accès refusé", "Vous n'avez pas les droits administrateur.");
    return;
  }
  
  Alert.alert(
    "Interface Admin",
    "Accéder au panneau d'administration ?",
    [
      { text: "Annuler", style: "cancel" },
      {
        text: "Oui, continuer",
        onPress: () => {
          // Essayez différentes méthodes
          try {
            // Méthode 1: Navigation simple
            navigation.navigate("AdminInterface");
          } catch (error) {
            console.log("Méthode 1 échouée:", error);
            
            try {
              // Méthode 2: Navigation vers la racine puis admin
              navigation.getParent()?.navigate("Admin");
            } catch (error2) {
              console.log("Méthode 2 échouée:", error2);
              
              // Méthode 3: Reset complet
              navigation.reset({
                index: 0,
                routes: [{ name: 'Admin' }],
              });
            }
          }
        }
      }
    ]
  );
};

  // Formater la date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Calculer le temps restant
  const calculateTimeRemaining = (startTime: string, hours: number): string => {
    const start = new Date(startTime);
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
    const now = new Date();
    
    if (now > end) return "Terminé";
    
    const diffMs = end.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${diffHours}h ${diffMinutes}m`;
  };

  // Calculer les statistiques
  const completedRentals = rentals.filter(r => r.status === 'completed');
  const totalSpent = completedRentals.reduce((sum, rental) => sum + rental.total_price, 0);
  const totalHours = completedRentals.reduce((sum, rental) => sum + rental.hours, 0);
  
  // Statistiques des paiements
  const totalPayments = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const completedPayments = payments.filter(p => p.status === 'completed');

  if (loading && !user) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <Header title={Strings[language]?.headers?.profile || "Profil"} />
        <View style={styles.noUserContainer}>
          <MaterialIcons name="person-off" size={80} color={Colors.medium} />
          <Text style={styles.noUserText}>Aucun utilisateur connecté</Text>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => navigation.navigate("SignIn")}
          >
            <Text style={styles.loginButtonText}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header avec informations utilisateur */}
        <View style={styles.top}>
          <Header title={Strings[language]?.headers?.profile || "Profil"} />
          <View style={styles.userData}>
            <EditPhoto />
            <Text style={styles.name}>{user.name || "Utilisateur"}</Text>
            <Text style={styles.email}>{user.email || "Non spécifié"}</Text>
            
            {/* Badge admin si applicable */}
            {isAdmin && (
              <View style={styles.adminBadge}>
                <Feather name="shield" size={14} color={Colors.white} />
                <Text style={styles.adminBadgeText}>ADMINISTRATEUR</Text>
              </View>
            )}
            
            {user.phone && (
              <Text style={styles.phone}>
                <MaterialIcons name="phone" size={14} color={Colors.medium} />{" "}
                {user.phone}
              </Text>
            )}
          </View>
        </View>

        {/* Statistiques rapides */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <MaterialCommunityIcons
              name="bicycle"
              size={24}
              color={Colors.primary}
            />
            <Text style={styles.statNumber}>{completedRentals.length}</Text>
            <Text style={styles.statLabel}>Locations</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <FontAwesome5 name="dollar-sign" size={20} color={Colors.primary} />
            <Text style={styles.statNumber}>
              ${totalSpent.toFixed(2)}
            </Text>
            <Text style={styles.statLabel}>Dépensé</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <MaterialIcons name="access-time" size={24} color={Colors.primary} />
            <Text style={styles.statNumber}>
              {totalHours}h
            </Text>
            <Text style={styles.statLabel}>Temps total</Text>
          </View>
        </View>

        {/* Cartes fonctionnelles */}
        <View style={styles.cardsContainer}>
          {/* BOUTON ADMINISTRATION (Seulement pour les admins) */}
          {isAdmin && (
            <TouchableOpacity
              style={[styles.card, styles.adminCard]}
              onPress={handleGoToAdmin}
            >
              <View style={[styles.iconContainer, { backgroundColor: "#9C27B0" }]}>
                <MaterialCommunityIcons
                  name="shield-crown"
                  size={26}
                  color={Colors.white}
                />
              </View>
              
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>
                  👑 Administration
                </Text>
                <Text 
                  style={styles.cardSubtitle}
                  numberOfLines={1}
                >
                  Gérer utilisateurs, stations, vélos et locations
                </Text>
              </View>
              
              <MaterialIcons
                name="chevron-right"
                size={24}
                color={Colors.white}
                style={styles.cardArrow}
              />
            </TouchableOpacity>
          )}

          {/* Historique des locations */}
          <TouchableOpacity
            style={styles.card}
            onPress={() => setHistoryModalVisible(true)}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#4CAF50" }]}>
              <MaterialCommunityIcons
                name="history"
                size={26}
                color={Colors.white}
              />
            </View>
            
            <View style={styles.cardTextContainer}>
              <Text style={styles.cardTitle}>
                {Strings[language]?.screens?.profile?.historyCard || "Historique"}
              </Text>
              <Text 
                style={styles.cardSubtitle}
                numberOfLines={1}
              >
                {completedRentals.length} location(s) • ${totalSpent.toFixed(2)} dépensés
              </Text>
            </View>
            
            <MaterialIcons
              name="chevron-right"
              size={24}
              color={Colors.medium}
              style={styles.cardArrow}
            />
          </TouchableOpacity>

          {/* Paiements */}
          <TouchableOpacity
            style={styles.card}
            onPress={() => setPaymentModalVisible(true)}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#2196F3" }]}>
              <MaterialCommunityIcons
                name="credit-card-outline"
                size={26}
                color={Colors.white}
              />
            </View>
            <Text style={styles.cardTitle}>
              {Strings[language]?.screens?.profile?.paymentCard || "Paiements"}
            </Text>
            <Text style={styles.cardSubtitle}>
              {completedPayments.length} transaction(s) • ${totalPayments.toFixed(2)}
            </Text>
            <MaterialIcons
              name="chevron-right"
              size={24}
              color={Colors.medium}
              style={styles.cardArrow}
            />
          </TouchableOpacity>

          {/* Code promo */}
          <TouchableOpacity
            style={styles.card}
            onPress={() => setPromoModalVisible(true)}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#FF9800" }]}>
              <FontAwesome name="tag" size={26} color={Colors.white} />
            </View>
            <Text style={styles.cardTitle}>
              {Strings[language]?.screens?.profile?.promoCard || "Code promo"}
            </Text>
            <Text style={styles.cardSubtitle}>-10% disponible</Text>
            <MaterialIcons
              name="chevron-right"
              size={24}
              color={Colors.medium}
              style={styles.cardArrow}
            />
          </TouchableOpacity>

          {/* Déconnexion */}
          <TouchableOpacity style={styles.card} onPress={handleLogout}>
            <View style={[styles.iconContainer, { backgroundColor: "#F44336" }]}>
              <MaterialCommunityIcons
                name="logout"
                size={26}
                color={Colors.white}
              />
            </View>
            <Text style={styles.cardTitle}>
              {Strings[language]?.screens?.profile?.logoutCard || "Déconnexion"}
            </Text>
            <Text style={styles.cardSubtitle}>Quitter la session</Text>
            <MaterialIcons
              name="exit-to-app"
              size={24}
              color={Colors.medium}
              style={styles.cardArrow}
            />
          </TouchableOpacity>
        </View>

        {/* Section "À propos" */}
        <View style={styles.aboutSection}>
          <Text style={styles.sectionTitle}>À propos</Text>
          <View style={styles.aboutItem}>
            <Ionicons name="information-circle" size={20} color={Colors.primary} />
            <Text style={styles.aboutText}>Version 1.0.0</Text>
          </View>
          <View style={styles.aboutItem}>
            <MaterialIcons name="support-agent" size={20} color={Colors.primary} />
            <Text style={styles.aboutText}>Support: support@wheelsun.com</Text>
          </View>
          <View style={styles.aboutItem}>
            <AntDesign name="lock" size={20} color={Colors.primary} />
            <Text style={styles.aboutText}>Compte sécurisé</Text>
          </View>
          {isAdmin && (
            <View style={styles.aboutItem}>
              <Feather name="shield" size={20} color="#9C27B0" />
              <Text style={[styles.aboutText, { color: "#9C27B0", fontWeight: "bold" }]}>
                Compte administrateur
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* MODAL: Historique des locations */}
      <Modal
        visible={historyModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setHistoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📋 Historique des locations</Text>
              <TouchableOpacity
                onPress={() => setHistoryModalVisible(false)}
                style={styles.modalCloseButton}
              >
                <MaterialIcons name="close" size={24} color={Colors.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              {rentals.length === 0 ? (
                <View style={styles.emptyState}>
                  <MaterialCommunityIcons
                    name="bicycle"
                    size={60}
                    color={Colors.medium}
                  />
                  <Text style={styles.emptyStateText}>
                    Aucune location pour le moment
                  </Text>
                  <Text style={styles.emptyStateSubtext}>
                    Vos locations apparaîtront ici
                  </Text>
                </View>
              ) : (
                rentals.map((rental) => (
                  <View key={rental.rental_id} style={styles.rentalItem}>
                    <View style={styles.rentalHeaderRow}>
                      <View style={styles.bikeIcon}>
                        <FontAwesome5
                          name="bicycle"
                          size={20}
                          color={Colors.white}
                        />
                      </View>
                      <View style={styles.rentalInfo}>
                        <Text style={styles.rentalBikeName}>
                          {rental.bike_name}
                        </Text>
                        <Text style={styles.rentalStation}>
                          {rental.station_name}
                        </Text>
                      </View>
                      <View style={styles.rentalStatus}>
                        <Text
                          style={[
                            styles.statusText,
                            rental.status === "active"
                              ? styles.statusActive
                              : rental.status === "completed"
                              ? styles.statusCompleted
                              : styles.statusCancelled,
                          ]}
                        >
                          {rental.status === "active" 
                            ? "En cours" 
                            : rental.status === "completed" 
                            ? "Terminé" 
                            : "Annulé"}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.rentalDetails}>
                      <View style={styles.detailRow}>
                        <MaterialIcons
                          name="access-time"
                          size={16}
                          color={Colors.medium}
                        />
                        <Text style={styles.detailText}>
                          Début: {formatDate(rental.start_time)}
                        </Text>
                      </View>
                      {rental.end_time && (
                        <View style={styles.detailRow}>
                          <MaterialIcons
                            name="check-circle"
                            size={16}
                            color={Colors.medium}
                          />
                          <Text style={styles.detailText}>
                            Fin: {formatDate(rental.end_time)}
                        </Text>
                        </View>
                      )}
                      <View style={styles.detailRow}>
                        <FontAwesome5
                          name="clock"
                          size={14}
                          color={Colors.medium}
                        />
                        <Text style={styles.detailText}>
                          Durée: {rental.hours} heure(s)
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <FontAwesome5
                          name="money-bill-wave"
                          size={14}
                          color={Colors.medium}
                        />
                        <Text style={styles.detailText}>
                          Prix: ${rental.total_price.toFixed(2)}
                        </Text>
                      </View>
                      {rental.status === "active" && (
                        <View style={styles.timeRemaining}>
                          <Ionicons
                            name="time-outline"
                            size={16}
                            color="#FF9800"
                          />
                          <Text style={styles.timeRemainingText}>
                            {calculateTimeRemaining(
                              rental.start_time,
                              rental.hours
                            )}{" "}
                            restantes
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: Historique des paiements AMÉLIORÉ */}
      <Modal
        visible={paymentModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPaymentModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>💳 Historique des paiements</Text>
              <TouchableOpacity
                onPress={() => setPaymentModalVisible(false)}
                style={styles.modalCloseButton}
              >
                <MaterialIcons name="close" size={24} color={Colors.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              {payments.length === 0 ? (
                <View style={styles.emptyState}>
                  <MaterialCommunityIcons
                    name="credit-card-outline"
                    size={60}
                    color={Colors.medium}
                  />
                  <Text style={styles.emptyStateText}>
                    Aucun paiement enregistré
                  </Text>
                  <Text style={styles.emptyStateSubtext}>
                    Vos transactions apparaîtront ici
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.paymentStats}>
                    <View style={styles.paymentStatItem}>
                      <Text style={styles.paymentStatLabel}>Total</Text>
                      <Text style={styles.paymentStatValue}>
                        ${totalPayments.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.paymentStatDivider} />
                    <View style={styles.paymentStatItem}>
                      <Text style={styles.paymentStatLabel}>Transactions</Text>
                      <Text style={styles.paymentStatValue}>
                        {completedPayments.length}
                      </Text>
                    </View>
                  </View>
                  
                  {payments.map((payment, index) => (
                    <View key={`${payment.id}-${index}`} style={styles.paymentItem}>
                      <View style={styles.paymentHeader}>
                        <View
                          style={[
                            styles.paymentIcon,
                            {
                              backgroundColor:
                                payment.status === "completed" ? "#4CAF50" : "#FF9800",
                            },
                          ]}
                        >
                          <MaterialIcons
                            name={payment.status === "completed" ? "attach-money" : "pending"}
                            size={24}
                            color={Colors.white}
                          />
                        </View>
                        <View style={styles.paymentInfo}>
                          <Text style={styles.paymentDescription}>
                            {payment.description || "Transaction"}
                          </Text>
                          <Text style={styles.paymentMethod}>
                            {payment.method === "credit_card"
                              ? "Carte de crédit"
                              : payment.method === "apple_pay"
                              ? "Apple Pay"
                              : payment.method === "google_pay"
                              ? "Google Pay"
                              : payment.method === "paypal"
                              ? "PayPal"
                              : payment.method}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.paymentAmount,
                            { color: payment.status === "completed" ? "#4CAF50" : "#FF9800" },
                          ]}
                        >
                          ${payment.amount.toFixed(2)}
                        </Text>
                      </View>
                      <View style={styles.paymentFooter}>
                        <Text style={styles.paymentDate}>
                          {new Date(payment.timestamp).toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </Text>
                        <Text
                          style={[
                            styles.paymentStatus,
                            {
                              color:
                                payment.status === "completed"
                                  ? "#4CAF50"
                                  : "#FF9800",
                            },
                          ]}
                        >
                          {payment.status === "completed" ? "✅ Completé" : "⏱️ En attente"}
                        </Text>
                      </View>
                    </View>
                  ))}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: Code promo */}
      <Modal
        visible={promoModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setPromoModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, styles.promoModal]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🎁 Code promo</Text>
              <TouchableOpacity
                onPress={() => setPromoModalVisible(false)}
                style={styles.modalCloseButton}
              >
                <MaterialIcons name="close" size={24} color={Colors.secondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.promoContent}>
              <MaterialCommunityIcons
                name="gift-outline"
                size={80}
                color={Colors.primary}
                style={styles.promoIcon}
              />
              
              <Text style={styles.promoTitle}>Obtenez une réduction !</Text>
              
              <Text style={styles.promoDescription}>
                Entrez un code promo pour bénéficier d'une réduction sur votre prochaine location.
              </Text>

              <View style={styles.promoInputContainer}>
                <TextInput
                  style={styles.promoInput}
                  placeholder="Entrez votre code promo"
                  value={promoCode}
                  onChangeText={setPromoCode}
                  placeholderTextColor={Colors.medium}
                  autoCapitalize="characters"
                />
                <TouchableOpacity
                  style={styles.promoApplyButton}
                  onPress={handleApplyPromo}
                >
                  <Text style={styles.promoApplyButtonText}>Appliquer</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.promoExamples}>
                <Text style={styles.promoExamplesTitle}>Codes disponibles :</Text>
                <View style={styles.promoCodeList}>
                  <View style={styles.promoCodeItem}>
                    <Text style={styles.promoCode}>WHEEL10</Text>
                    <Text style={styles.promoCodeDesc}>-10% réduction</Text>
                  </View>
                  <View style={styles.promoCodeItem}>
                    <Text style={styles.promoCode}>SUNNY15</Text>
                    <Text style={styles.promoCodeDesc}>-15% les weekends</Text>
                  </View>
                  <View style={styles.promoCodeItem}>
                    <Text style={styles.promoCode}>BIKE20</Text>
                    <Text style={styles.promoCodeDesc}>-20% première location</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.promoCloseButton}
                onPress={() => setPromoModalVisible(false)}
              >
                <Text style={styles.promoCloseButtonText}>Fermer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: Colors.secondary,
  },
  top: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  userData: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  name: {
    fontWeight: "700",
    color: Colors.secondary,
    fontSize: 24,
    marginTop: 15,
    marginBottom: 5,
  },
  email: {
    fontSize: 16,
    color: Colors.secondary,
    opacity: 0.8,
    marginBottom: 5,
  },
  phone: {
    fontSize: 14,
    color: Colors.medium,
    marginTop: 5,
  },
  adminBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#9C27B0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 8,
  },
  adminBadgeText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: "bold",
    marginLeft: 6,
  },
  statsContainer: {
    flexDirection: "row",
    backgroundColor: Colors.light,
    marginHorizontal: 20,
    marginBottom: 25,
    borderRadius: 15,
    paddingVertical: 20,
    paddingHorizontal: 10,
    justifyContent: "space-around",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.medium,
    opacity: 0.5,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.secondary,
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.secondary,
    opacity: 0.7,
  },
  cardsContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.medium,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  adminCard: {
    backgroundColor: "#9C27B0",
    borderColor: "#7B1FA2",
    borderWidth: 2,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontWeight: "700",
    color: Colors.secondary,
    fontSize: 16,
  },
  cardSubtitle: {
    fontSize: 14,
    color: Colors.medium,
    marginTop: 4,
  },
  cardArrow: {
    marginLeft: 10,
  },
  aboutSection: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.secondary,
    marginBottom: 15,
  },
  aboutItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  aboutText: {
    fontSize: 14,
    color: Colors.secondary,
    marginLeft: 10,
    flex: 1,
  },
  noUserContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  noUserText: {
    fontSize: 18,
    color: Colors.secondary,
    marginTop: 20,
    marginBottom: 30,
    textAlign: "center",
  },
  loginButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 10,
  },
  loginButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "85%",
    minHeight: "50%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.medium,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.secondary,
    flex: 1,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.secondary,
    marginTop: 20,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: Colors.medium,
    textAlign: "center",
  },
  // Styles pour les statistiques de paiement
  paymentStats: {
    flexDirection: "row",
    backgroundColor: Colors.light,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    justifyContent: "space-around",
    alignItems: "center",
  },
  paymentStatItem: {
    alignItems: "center",
    flex: 1,
  },
  paymentStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.medium,
    opacity: 0.5,
  },
  paymentStatLabel: {
    fontSize: 12,
    color: Colors.secondary,
    opacity: 0.7,
    marginBottom: 4,
  },
  paymentStatValue: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.primary,
  },
  rentalItem: {
    backgroundColor: Colors.light,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: Colors.medium,
  },
  rentalHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  bikeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  rentalInfo: {
    flex: 1,
    maxWidth: '65%',
    flexShrink: 1,
  },
  rentalBikeName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 2,
    flexShrink: 1,
  },
  rentalStation: {
    fontSize: 14,
    color: Colors.medium,
    flexShrink: 1,
  },
  rentalStatus: {
    marginLeft: 10,
    maxWidth: '30%',
    flexShrink: 0,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
    textAlign: 'center',
  },
  statusActive: {
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    color: "#4CAF50",
  },
  statusCompleted: {
    backgroundColor: "rgba(158, 158, 158, 0.1)",
    color: "#9E9E9E",
  },
  statusCancelled: {
    backgroundColor: "rgba(244, 67, 54, 0.1)",
    color: "#F44336",
  },
  rentalDetails: {
    paddingLeft: 52,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  detailText: {
    fontSize: 14,
    color: Colors.secondary,
    marginLeft: 8,
    flex: 1,
    flexShrink: 1,
  },
  timeRemaining: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.medium,
  },
  timeRemainingText: {
    fontSize: 14,
    color: "#FF9800",
    fontWeight: "600",
    marginLeft: 8,
  },
  paymentItem: {
    backgroundColor: Colors.light,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: Colors.medium,
  },
  paymentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentDescription: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 2,
  },
  paymentMethod: {
    fontSize: 14,
    color: Colors.medium,
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: "700",
  },
  paymentFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  paymentDate: {
    fontSize: 12,
    color: Colors.medium,
  },
  paymentStatus: {
    fontSize: 12,
    fontWeight: "600",
  },
  promoModal: {
    maxHeight: "80%",
    minHeight: "60%",
  },
  promoContent: {
    padding: 25,
    alignItems: "center",
  },
  promoIcon: {
    marginBottom: 20,
  },
  promoTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.secondary,
    marginBottom: 10,
    textAlign: "center",
  },
  promoDescription: {
    fontSize: 16,
    color: Colors.secondary,
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 24,
  },
  promoInputContainer: {
    flexDirection: "row",
    width: "100%",
    marginBottom: 30,
  },
  promoInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.medium,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.secondary,
    marginRight: 10,
  },
  promoApplyButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: "center",
  },
  promoApplyButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
  promoExamples: {
    width: "100%",
    marginBottom: 30,
  },
  promoExamplesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 15,
  },
  promoCodeList: {
    backgroundColor: Colors.light,
    borderRadius: 10,
    padding: 15,
  },
  promoCodeItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.medium,
  },
  promoCode: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.primary,
  },
  promoCodeDesc: {
    fontSize: 14,
    color: Colors.secondary,
  },
  promoCloseButton: {
    backgroundColor: Colors.medium,
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 10,
  },
  promoCloseButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
});

export default Profile;