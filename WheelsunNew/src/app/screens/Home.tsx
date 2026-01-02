import React, { useContext, useState, useEffect } from "react";
import MapView, { Marker, Callout } from "react-native-maps";
import { 
  StyleSheet, 
  View, 
  Dimensions, 
  ActivityIndicator, 
  Text,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView
} from "react-native";
import { 
  FontAwesome5, 
  MaterialIcons, 
  Ionicons,
  FontAwesome 
} from "@expo/vector-icons";
import { Colors } from "../constants";
import { stationsArray as backupStations } from "../utilities/utilities";
import GlobalContext from "../contexts/GlobalContext";

// Import API avec gestion des locations et paiements
import { 
  getStations, 
  getMyRentals, 
  rentBike, 
  endRental, 
  completeRentalWithPayment,
  processPayment 
} from "../../services/api";

interface Station {
  id: number;
  title: string;
  coordinate: { latitude: number; longitude: number };
  availableBikes: Array<{
    id: number;
    title: string;
    battery: string;
    price: string;
  }>;
}

interface RentedBike {
  rental_id: number;
  bike_id: number;
  bike_name: string;
  battery: number;
  station_name: string;
  latitude: number;
  longitude: number;
  start_time: string;
  hours: number;
  total_price: number;
}

interface Bike {
  id: number;
  title: string;
  battery: string;
  price: string;
}

export default function Home({ navigation, route }: any) {
  const [modalVisible, setModalVisible] = useState(false);
  const [rentalModalVisible, setRentalModalVisible] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [selectedStation, setSelectedStation] = useState<Station>({
    id: 0,
    title: "",
    coordinate: { latitude: 0, longitude: 0 },
    availableBikes: []
  });
  const [selectedBike, setSelectedBike] = useState<Bike | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [myRentedBike, setMyRentedBike] = useState<RentedBike | null>(null);
  const [hours, setHours] = useState(1);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("credit_card");

  const globalContext = useContext(GlobalContext);
  const currentUser = globalContext?.user;

  // 🔄 Effet pour gérer le rafraîchissement après paiement
  useEffect(() => {
    console.log("[Home] 🔄 Effet déclenché - Paramètres:", route.params);
    
    // Écouter les paramètres de navigation
    if (route.params?.forceRefresh || route.params?.refreshTimestamp) {
      console.log("[Home] 🔄 Rafraîchissement forcé via paramètres");
      
      // Rafraîchir les données immédiatement
      setTimeout(() => {
        loadData(true);
      }, 300);
      
      // Afficher message de succès si présent
      if (route.params?.showSuccessMessage) {
        setTimeout(() => {
          Alert.alert(
            '🎉 Location confirmée !',
            `Vous avez loué le vélo ${route.params.bikeName} à la station ${route.params.stationName} pour ${route.params.hours}h\nMontant: ${route.params.price}€`,
            [{ 
              text: 'OK',
              onPress: () => {
                // Nettoyer les paramètres après affichage
                console.log("[Home] Nettoyage des paramètres");
                navigation.setParams({
                  forceRefresh: undefined,
                  refreshTimestamp: undefined,
                  showSuccessMessage: undefined,
                  bikeName: undefined,
                  stationName: undefined,
                  hours: undefined,
                  price: undefined
                });
              }
            }]
          );
        }, 800);
      }
    }

    // Écouter le focus de l'écran
    const unsubscribe = navigation.addListener('focus', () => {
      console.log("[Home] 📱 Écran reçu le focus - Rafraîchissement");
      loadData();
    });

    // Chargement initial
    loadData();

    return unsubscribe;
  }, [navigation, route.params]);

  const loadData = async (forceRefresh = false) => {
    if (forceRefresh) {
      console.log("[Home] 🔄 Forçage du rafraîchissement...");
    }
    
    setLoading(true);
    
    try {
      // Charger les stations avec vélos DISPONIBLES
      console.log("[Home] Chargement stations...");
      const apiStations = await getStations();
      
      if (apiStations && apiStations.length > 0) {
        setStations(apiStations);
        console.log(`[Home] ${apiStations.length} stations chargées`);
      } else {
        console.log("[Home] API vide, données locales");
        setStations(backupStations);
      }

      // Vérifier si l'utilisateur a un vélo loué
      if (currentUser?.id) {
        console.log(`[Home] Vérification location pour user ${currentUser.id}`);
        const rentedBikes = await getMyRentals(currentUser.id);
        if (rentedBikes.length > 0) {
          setMyRentedBike(rentedBikes[0]);
          console.log(`[Home] 🚲 Vélo loué: ${rentedBikes[0].bike_name}`);
        } else {
          setMyRentedBike(null);
          console.log(`[Home] 📭 Aucun vélo loué pour user ${currentUser.id}`);
        }
      } else {
        console.log("[Home] 👤 Utilisateur non connecté");
      }
      
    } catch (error) {
      console.error("[Home] Erreur:", error);
      setStations(backupStations);
    } finally {
      setLoading(false);
    }
  };

  // Sélectionner une station
  const handleSelectStation = (station: Station) => {
    if (myRentedBike) {
      Alert.alert(
        "Location active",
        "Vous avez déjà un vélo loué. Rendez-le d'abord pour en louer un autre.",
        [{ text: "OK" }]
      );
      return;
    }
    
    setSelectedStation(station);
    setModalVisible(true);
  };

  // Sélectionner un vélo pour location
  const handleSelectBike = (bike: Bike) => {
    setSelectedBike(bike);
    setRentalModalVisible(true);
  };

  // Louer un vélo AVEC PAIEMENT
  const handleRentBike = async () => {
    if (!currentUser?.id || !selectedBike || !selectedStation.id) {
      Alert.alert("Erreur", "Données manquantes pour la location");
      return;
    }

    if (hours < 1 || hours > 24) {
      Alert.alert("Erreur", "Nombre d'heures invalide (1-24h)");
      return;
    }

    // Calculer le prix total
    const pricePerHour = parseFloat(selectedBike?.price || "6.00");
    const totalPrice = pricePerHour * hours;

    Alert.alert(
      "Confirmer la location",
      `Louer le vélo ${selectedBike.title} pour ${hours} heure(s) ?\nPrix: ${totalPrice.toFixed(2)}€`,
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Confirmer", 
          onPress: async () => {
            try {
              // 1. Créer la location
              const result = await rentBike(
                currentUser.id,
                selectedBike.id,
                selectedStation.id,
                hours
              );
              
              if (result.success) {
                const rentalId = result.rental?.id;
                
                // 2. Naviguer vers l'écran de paiement
                navigation.navigate("Payment", {
                  rentalDetails: {
                    bikeId: selectedBike.id,
                    bikeName: selectedBike.title,
                    stationId: selectedStation.id,
                    stationName: selectedStation.title,
                    battery: selectedBike.battery,
                    hours: hours,
                    totalPrice: totalPrice,
                    rentalId: rentalId
                  }
                });
                
                // Fermer les modals et recharger
                setModalVisible(false);
                setRentalModalVisible(false);
                setSelectedBike(null);
                setHours(1);
              } else {
                Alert.alert("❌ Erreur", result.message || "Échec de la location");
              }
            } catch (error) {
              Alert.alert("❌ Erreur", "Impossible de louer le vélo");
            }
          }
        }
      ]
    );
  };

  // Rendre un vélo AVEC PAIEMENT
  const handleReturnBike = async () => {
    if (!myRentedBike || !currentUser?.id) return;
    
    // Vérifier si le vélo est en retard
    const startTime = new Date(myRentedBike.start_time);
    const endTime = new Date(startTime.getTime() + myRentedBike.hours * 60 * 60 * 1000);
    const now = new Date();
    const isLate = now > endTime;
    
    let extraFees = 0;
    let lateMessage = "";
    
    if (isLate) {
      const lateHours = Math.ceil((now.getTime() - endTime.getTime()) / (1000 * 60 * 60));
      extraFees = lateHours * 3; // 3€ par heure de retard
      lateMessage = `\n⚠️ Retard: ${lateHours}h (${extraFees}€ de frais)`;
    }
    
    const totalAmount = myRentedBike.total_price + extraFees;
    
    Alert.alert(
      "Rendre le vélo",
      `Vélo: ${myRentedBike.bike_name}\n` +
      `Batterie: ${myRentedBike.battery}%\n` +
      `Prix initial: ${myRentedBike.total_price}€${lateMessage}\n` +
      `Total à payer: ${totalAmount.toFixed(2)}€`,
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: `Payer ${totalAmount.toFixed(2)}€`, 
          onPress: async () => {
            try {
              // Appel direct à l'API pour terminer la location
              const result = await endRental(myRentedBike.rental_id, currentUser.id);
              
              if (result.success) {
                // Paiement après retour
                const paymentResult = await processPayment(
                  myRentedBike.rental_id,
                  "credit_card", // Méthode par défaut
                  totalAmount,
                  currentUser.id
                );
                
                if (paymentResult.success) {
                  Alert.alert(
                    "✅ Retour réussi",
                    `Vélo rendu\nPaiement de ${totalAmount.toFixed(2)}€ effectué`,
                    [{ text: "OK", onPress: () => loadData(true) }]
                  );
                  setMyRentedBike(null);
                } else {
                  Alert.alert("⚠️ Attention", "Vélo rendu mais erreur de paiement");
                }
              } else {
                Alert.alert("❌ Erreur", result.message);
              }
            } catch (error) {
              Alert.alert("❌ Erreur", "Problème de connexion");
            }
          }
        }
      ]
    );
  };

  // Calculer le temps restant
  const calculateRemainingTime = (startTime: string, hours: number): string => {
    const start = new Date(startTime);
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
    const now = new Date();
    
    if (now > end) {
      return "Temps écoulé";
    }
    
    const diffMs = end.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${diffHours}h ${diffMinutes}m restantes`;
  };

  // Naviguer vers l'écran de paiement pour une nouvelle location
  const goToPayment = (bike: Bike, station: Station) => {
    if (!currentUser?.id) {
      Alert.alert("Connexion requise", "Veuillez vous connecter pour louer un vélo");
      navigation.navigate("SignIn");
      return;
    }

    const pricePerHour = parseFloat(bike.price || "6.00");
    const totalPrice = pricePerHour * hours;

    navigation.navigate("Payment", {
      rentalDetails: {
        bikeId: bike.id,
        bikeName: bike.title,
        stationId: station.id,
        stationName: station.title,
        battery: bike.battery,
        hours: hours,
        totalPrice: totalPrice
      }
    });
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Chargement des stations...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Bannière vélo loué */}
      {myRentedBike && (
        <View style={styles.rentedBikeBanner}>
          <View style={styles.rentedBikeInfo}>
            <FontAwesome5 name="bicycle" size={20} color={Colors.white} />
            <View style={styles.rentedBikeText}>
              <Text style={styles.rentedBikeTitle}>🚲 Vélo en cours d'utilisation</Text>
              <Text style={styles.rentedBikeDetails}>
                {myRentedBike.bike_name} • {myRentedBike.battery}% batterie
              </Text>
              <Text style={styles.rentedBikeTime}>
                ⏱️ {calculateRemainingTime(myRentedBike.start_time, myRentedBike.hours)}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleReturnBike} style={styles.returnButton}>
            <MaterialIcons name="done" size={20} color={Colors.white} />
            <Text style={styles.returnButtonText}>Rendre & Payer</Text>
          </TouchableOpacity>
        </View>
      )}

      <MapView
        initialRegion={{
          latitude: 33.573110,
          longitude: -7.589843,
          latitudeDelta: 0.15,
          longitudeDelta: 0.15,
        }}
        style={styles.map}
        showsBuildings={false}
        mapType="terrain"
      >
        {/* Stations avec vélos disponibles */}
        {stations.map((station) => (
          <Marker
            key={`station-${station.id}`}
            coordinate={station.coordinate}
            title={station.title}
            description={`${station.availableBikes.length} vélos disponibles`}
            onPress={() => handleSelectStation(station)}
          >
            <View style={[
              styles.marker,
              station.availableBikes.length > 0 
                ? (myRentedBike ? styles.markerDisabled : styles.markerAvailable) 
                : styles.markerEmpty
            ]}>
              <FontAwesome5 
                name="bicycle" 
                size={20} 
                color={Colors.white} 
              />
              <Text style={styles.markerCount}>
                {station.availableBikes.length}
              </Text>
            </View>
            <Callout onPress={() => handleSelectStation(station)}>
              <View style={styles.stationCallout}>
                <Text style={styles.stationCalloutTitle}>{station.title}</Text>
                <Text style={styles.stationCalloutBikes}>
                  {station.availableBikes.length} vélos disponibles
                </Text>
                {myRentedBike ? (
                  <Text style={styles.stationCalloutWarning}>
                    ⚠️ Vous avez déjà un vélo
                  </Text>
                ) : station.availableBikes.length > 0 ? (
                  <TouchableOpacity 
                    style={styles.stationCalloutButton}
                    onPress={() => handleSelectStation(station)}
                  >
                    <Text style={styles.stationCalloutButtonText}>Voir les vélos</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.stationCalloutEmpty}>Aucun vélo disponible</Text>
                )}
              </View>
            </Callout>
          </Marker>
        ))}

        {/* Marqueur spécial pour le vélo loué */}
        {myRentedBike && (
          <Marker
            coordinate={{
              latitude: myRentedBike.latitude,
              longitude: myRentedBike.longitude
            }}
            title={`Mon vélo: ${myRentedBike.bike_name}`}
            description={`Batterie: ${myRentedBike.battery}%`}
          >
            <View style={styles.myBikeMarker}>
              <MaterialIcons name="directions-bike" size={24} color={Colors.white} />
            </View>
            <Callout>
              <View style={styles.myBikeCallout}>
                <View style={styles.myBikeCalloutHeader}>
                  <MaterialIcons name="pedal-bike" size={24} color={Colors.primary} />
                  <Text style={styles.myBikeCalloutTitle}>Mon vélo</Text>
                </View>
                <Text style={styles.myBikeName}>{myRentedBike.bike_name}</Text>
                <View style={styles.myBikeInfo}>
                  <View style={styles.myBikeInfoItem}>
                    <Ionicons name="battery-charging" size={16} color="#4CAF50" />
                    <Text style={styles.myBikeInfoText}>{myRentedBike.battery}%</Text>
                  </View>
                  <View style={styles.myBikeInfoItem}>
                    <FontAwesome name="clock-o" size={16} color={Colors.darkGray} />
                    <Text style={styles.myBikeInfoText}>
                      {calculateRemainingTime(myRentedBike.start_time, myRentedBike.hours)}
                    </Text>
                  </View>
                  <View style={styles.myBikeInfoItem}>
                    <FontAwesome5 name="money-bill-wave" size={14} color={Colors.darkGray} />
                    <Text style={styles.myBikeInfoText}>{myRentedBike.total_price}€</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.endRentalButton}
                  onPress={handleReturnBike}
                >
                  <Text style={styles.endRentalButtonText}>Rendre & Payer</Text>
                  <MaterialIcons name="arrow-forward" size={16} color={Colors.white} />
                </TouchableOpacity>
              </View>
            </Callout>
          </Marker>
        )}
      </MapView>

      {/* Modal de sélection des vélos d'une station */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedStation.title} - Vélos disponibles
              </Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setModalVisible(false)}
              >
                <MaterialIcons name="close" size={24} color={Colors.darkGray} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalScroll}>
              {selectedStation.availableBikes.length === 0 ? (
                <View style={styles.emptyBikesContainer}>
                  <MaterialIcons name="error-outline" size={48} color={Colors.gray} />
                  <Text style={styles.emptyBikesText}>Aucun vélo disponible</Text>
                  <Text style={styles.emptyBikesSubtext}>
                    Tous les vélos sont actuellement loués
                  </Text>
                </View>
              ) : (
                selectedStation.availableBikes.map((bike) => (
                  <TouchableOpacity 
                    key={bike.id}
                    style={styles.bikeItem}
                    onPress={() => handleSelectBike(bike)}
                    disabled={!!myRentedBike}
                  >
                    <View style={styles.bikeItemLeft}>
                      <View style={styles.bikeIconContainer}>
                        <FontAwesome5 name="bicycle" size={20} color={Colors.primary} />
                      </View>
                      <View style={styles.bikeInfo}>
                        <Text style={styles.bikeName}>{bike.title}</Text>
                        <View style={styles.bikeDetails}>
                          <View style={styles.bikeDetail}>
                            <Ionicons name="battery-charging" size={14} color="#4CAF50" />
                            <Text style={styles.bikeDetailText}>{bike.battery}%</Text>
                          </View>
                          <View style={styles.bikeDetail}>
                            <FontAwesome5 name="money-bill-wave" size={12} color={Colors.darkGray} />
                            <Text style={styles.bikeDetailText}>{bike.price}€/h</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                    {myRentedBike ? (
                      <View style={styles.bikeRentedBadge}>
                        <Text style={styles.bikeRentedText}>Déjà loué</Text>
                      </View>
                    ) : (
                      <MaterialIcons name="chevron-right" size={24} color={Colors.gray} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal de confirmation de location */}
      <Modal
        visible={rentalModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setRentalModalVisible(false)}
      >
        <View style={styles.rentalModalOverlay}>
          <View style={styles.rentalModalContainer}>
            <View style={styles.rentalModalHeader}>
              <Text style={styles.rentalModalTitle}>📍 {selectedStation.title}</Text>
              <Text style={styles.rentalModalSubtitle}>Confirmer la location</Text>
            </View>
            
            <View style={styles.rentalModalContent}>
              <View style={styles.selectedBikeInfo}>
                <View style={styles.selectedBikeIcon}>
                  <FontAwesome5 name="bicycle" size={30} color={Colors.primary} />
                </View>
                <View style={styles.selectedBikeDetails}>
                  <Text style={styles.selectedBikeName}>{selectedBike?.title}</Text>
                  <View style={styles.selectedBikeStats}>
                    <View style={styles.selectedBikeStat}>
                      <Ionicons name="battery-charging" size={16} color="#4CAF50" />
                      <Text style={styles.selectedBikeStatText}>{selectedBike?.battery}%</Text>
                    </View>
                    <View style={styles.selectedBikeStat}>
                      <FontAwesome5 name="money-bill-wave" size={14} color={Colors.darkGray} />
                      <Text style={styles.selectedBikeStatText}>{selectedBike?.price}€/h</Text>
                    </View>
                  </View>
                </View>
              </View>
              
              <View style={styles.hoursSelector}>
                <Text style={styles.hoursLabel}>Durée de location:</Text>
                <View style={styles.hoursButtons}>
                  {[1, 2, 3, 4, 6, 8].map((h) => (
                    <TouchableOpacity
                      key={h}
                      style={[
                        styles.hourButton,
                        hours === h && styles.hourButtonSelected
                      ]}
                      onPress={() => setHours(h)}
                    >
                      <Text style={[
                        styles.hourButtonText,
                        hours === h && styles.hourButtonTextSelected
                      ]}>
                        {h}h
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              <View style={styles.priceSummary}>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Prix unitaire:</Text>
                  <Text style={styles.priceValue}>{selectedBike?.price}€/h</Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Durée:</Text>
                  <Text style={styles.priceValue}>{hours} heure(s)</Text>
                </View>
                <View style={styles.totalPriceRow}>
                  <Text style={styles.totalPriceLabel}>Total:</Text>
                  <Text style={styles.totalPriceValue}>
                    {(parseFloat(selectedBike?.price || "6") * hours).toFixed(2)}€
                  </Text>
                </View>
              </View>
            </View>
            
            <View style={styles.rentalModalFooter}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => setRentalModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.confirmButton}
                onPress={handleRentBike}
              >
                <Text style={styles.confirmButtonText}>Payer maintenant</Text>
                <FontAwesome5 name="arrow-right" size={16} color={Colors.white} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Bouton rafraîchir */}
      <TouchableOpacity style={styles.refreshButton} onPress={() => loadData(true)}>
        <FontAwesome5 name="sync" size={18} color={Colors.white} />
      </TouchableOpacity>

      {/* Indicateur de statut */}
      <View style={styles.statusIndicator}>
        <Text style={styles.statusText}>
          {myRentedBike 
            ? `🚲 Vélo ${myRentedBike.bike_name} loué` 
            : `📍 ${stations.length} stations disponibles`
          }
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  map: {
    width: Dimensions.get("window").width,
    flex: 1,
  },
  
  // Bannière vélo loué
  rentedBikeBanner: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  rentedBikeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rentedBikeText: {
    marginLeft: 12,
    flex: 1,
  },
  rentedBikeTitle: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 4,
  },
  rentedBikeDetails: {
    color: Colors.white,
    opacity: 0.9,
    fontSize: 14,
    marginBottom: 2,
  },
  rentedBikeTime: {
    color: Colors.white,
    opacity: 0.8,
    fontSize: 12,
  },
  returnButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  returnButtonText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 6,
  },
  
  // Marqueurs
  marker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  markerAvailable: {
    backgroundColor: Colors.primary,
  },
  markerDisabled: {
    backgroundColor: Colors.gray,
    opacity: 0.7,
  },
  markerEmpty: {
    backgroundColor: Colors.darkGray,
    opacity: 0.5,
  },
  markerCount: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: Colors.white,
    borderRadius: 10,
    width: 20,
    height: 20,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: 'bold',
    color: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  
  // Callout station
  stationCallout: {
    width: 200,
    padding: 12,
  },
  stationCalloutTitle: {
    fontWeight: '700',
    fontSize: 16,
    color: Colors.darkGray,
    marginBottom: 4,
  },
  stationCalloutBikes: {
    fontSize: 14,
    color: Colors.gray,
    marginBottom: 8,
  },
  stationCalloutWarning: {
    fontSize: 12,
    color: '#FF9800',
    fontStyle: 'italic',
  },
  stationCalloutButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 4,
  },
  stationCalloutButtonText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 13,
  },
  stationCalloutEmpty: {
    fontSize: 12,
    color: Colors.gray,
    fontStyle: 'italic',
    marginTop: 4,
  },
  
  // Marqueur vélo personnel
  myBikeMarker: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  myBikeCallout: {
    width: 220,
    padding: 12,
  },
  myBikeCalloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  myBikeCalloutTitle: {
    fontWeight: '700',
    fontSize: 18,
    color: Colors.darkGray,
    marginLeft: 8,
  },
  myBikeName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 8,
  },
  myBikeInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  myBikeInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  myBikeInfoText: {
    fontSize: 12,
    color: Colors.darkGray,
    marginLeft: 4,
  },
  endRentalButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  endRentalButtonText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
    marginRight: 6,
  },
  
  // Modal de sélection des vélos
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    minHeight: '40%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.darkGray,
    flex: 1,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalScroll: {
    padding: 20,
  },
  emptyBikesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyBikesText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.darkGray,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyBikesSubtext: {
    fontSize: 14,
    color: Colors.gray,
    textAlign: 'center',
  },
  bikeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  bikeItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bikeIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.lightPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  bikeInfo: {
    flex: 1,
  },
  bikeName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.darkGray,
    marginBottom: 4,
  },
  bikeDetails: {
    flexDirection: 'row',
  },
  bikeDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  bikeDetailText: {
    fontSize: 12,
    color: Colors.gray,
    marginLeft: 4,
  },
  bikeRentedBadge: {
    backgroundColor: Colors.lightGray,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  bikeRentedText: {
    fontSize: 11,
    color: Colors.gray,
    fontStyle: 'italic',
  },
  
  // Modal de confirmation de location
  rentalModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  rentalModalContainer: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  rentalModalHeader: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  rentalModalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.darkGray,
    marginBottom: 4,
  },
  rentalModalSubtitle: {
    fontSize: 16,
    color: Colors.gray,
  },
  rentalModalContent: {
    padding: 24,
  },
  selectedBikeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    backgroundColor: Colors.lightGray,
    padding: 16,
    borderRadius: 12,
  },
  selectedBikeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.lightPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  selectedBikeDetails: {
    flex: 1,
  },
  selectedBikeName: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.darkGray,
    marginBottom: 8,
  },
  selectedBikeStats: {
    flexDirection: 'row',
  },
  selectedBikeStat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  selectedBikeStatText: {
    fontSize: 14,
    color: Colors.darkGray,
    marginLeft: 6,
  },
  hoursSelector: {
    marginBottom: 24,
  },
  hoursLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.darkGray,
    marginBottom: 12,
  },
  hoursButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  hourButton: {
    backgroundColor: Colors.lightGray,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    margin: 4,
    minWidth: 50,
    alignItems: 'center',
  },
  hourButtonSelected: {
    backgroundColor: Colors.primary,
  },
  hourButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.darkGray,
  },
  hourButtonTextSelected: {
    color: Colors.white,
  },
  priceSummary: {
    backgroundColor: Colors.lightGray,
    padding: 16,
    borderRadius: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: Colors.gray,
  },
  priceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.darkGray,
  },
  totalPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.gray,
  },
  totalPriceLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.darkGray,
  },
  totalPriceValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primary,
  },
  rentalModalFooter: {
    flexDirection: 'row',
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    marginRight: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.gray,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.darkGray,
  },
  confirmButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.white,
    marginRight: 8,
  },
  
  // Bouton rafraîchir
  refreshButton: {
    position: 'absolute',
    top: 610,
    bottom: 100,
    right: 20,
    backgroundColor: Colors.primary,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  
  // Indicateur de statut
  statusIndicator: {
   position: 'absolute',
    top: 670, 
    left: 20,
    right: 20,
    backgroundColor: Colors.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 5,
  },
  
  // Loading
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    marginTop: 20,
    fontSize: 18,
    color: Colors.darkGray,
    fontWeight: '600',
  },
});