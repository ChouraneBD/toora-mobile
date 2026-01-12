import React, { useContext, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { FontAwesome, MaterialIcons, Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import { usePayment } from "../contexts/PaymentContext";
import GlobalContext from "../contexts/GlobalContext";
import { rentBike, processPayment } from "../../services/api";

interface PaymentProps {
  route: any;
  navigation: any;
}

export default function Payment({ route, navigation }: PaymentProps) {
  const { rentalDetails } = route.params || {};
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string>("credit_card");
  
  const { addPaymentToHistory } = usePayment();
  const globalContext = useContext(GlobalContext);
  const currentUser = globalContext?.user;

  // États pour les informations de carte
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [saveCard, setSaveCard] = useState(false);

  // Données de la location
  const bikeName = rentalDetails?.bikeName || "Vélo";
  const stationName = rentalDetails?.stationName || "Station";
  const hours = rentalDetails?.hours || 1;
  const totalPrice = rentalDetails?.totalPrice || hours * 6;

  const paymentMethods = [
    { id: "credit_card", name: "Carte de crédit", icon: "credit-card" },
    { id: "paypal", name: "PayPal", icon: "paypal" },
    { id: "apple_pay", name: "Apple Pay", icon: "apple" },
    { id: "google_pay", name: "Google Pay", icon: "google" },
  ];

  const validateCardInfo = () => {
    if (!cardNumber.trim() || cardNumber.replace(/\s/g, '').length !== 16) {
      Alert.alert("Erreur", "Numéro de carte invalide (16 chiffres requis)");
      return false;
    }
    
    if (!cardName.trim()) {
      Alert.alert("Erreur", "Nom sur la carte requis");
      return false;
    }
    
    if (!expiryDate.match(/^(0[1-9]|1[0-2])\/?([0-9]{2})$/)) {
      Alert.alert("Erreur", "Date d'expiration invalide (MM/YY)");
      return false;
    }
    
    if (!cvv.match(/^[0-9]{3,4}$/)) {
      Alert.alert("Erreur", "CVV invalide (3 ou 4 chiffres)");
      return false;
    }
    
    return true;
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    const groups = cleaned.match(/.{1,4}/g);
    return groups ? groups.join(' ') : '';
  };

  const handlePayment = async () => {
    if (!currentUser?.id) {
      Alert.alert("Erreur", "Vous devez être connecté");
      return;
    }

    if (!rentalDetails?.bikeId || !rentalDetails?.stationId) {
      Alert.alert("Erreur", "Données de location incomplètes");
      return;
    }

    if (selectedMethod === "credit_card" && !validateCardInfo()) {
      return;
    }

    setLoading(true);

    try {
      console.log("🚲 Création de la location...");

      // 1. Créer la location
      const rentResult = await rentBike(
        currentUser.id,
        rentalDetails.bikeId,
        rentalDetails.stationId,
        hours
      );

      if (!rentResult.success) {
        Alert.alert("Erreur", rentResult.message || "Impossible de louer le vélo");
        setLoading(false);
        return;
      }

      console.log("✅ Location créée avec succès:", rentResult.rental);

      const rentalId = rentResult.rental?.id;

      // 2. Effectuer le paiement
      const paymentResult = await processPayment(
        rentalId,
        selectedMethod,
        totalPrice,
        currentUser.id
      );

      setLoading(false);

      if (paymentResult.success) {
        console.log("✅ Paiement réussi");

        // 3. Ajouter à l'historique des paiements
        await addPaymentToHistory({
          rental_id: rentalId || Date.now(),
          amount: totalPrice,
          method: selectedMethod,
          status: "completed",
          transaction_id: paymentResult.payment?.transaction_id || `TRX${Date.now()}`,
          description: `Location vélo ${bikeName}`,
          timestamp: new Date().toISOString(),
          created_at: new Date().toISOString()
        });

        // 4. Naviguer vers PaymentSuccess avec paramètres pour forcer le rafraîchissement
        navigation.reset({
          index: 0,
          routes: [
            { 
              name: "PaymentSuccess", 
              params: {
                rentalDetails: {
                  ...rentalDetails,
                  totalPrice,
                  rentalId,
                  rentalData: rentResult.rental // Ajouter toutes les données de location
                },
                paymentDetails: {
                  method: selectedMethod,
                  amount: totalPrice,
                  transactionId: paymentResult.payment?.transaction_id || `TRX${Date.now()}`,
                  cardLastFour: selectedMethod === "credit_card" ? cardNumber.slice(-4) : undefined
                },
                // Paramètres pour forcer le rafraîchissement quand on retourne à Home
                shouldRefreshHome: true,
                refreshTimestamp: Date.now(),
                bikeName: bikeName,
                stationName: stationName,
                hours: hours,
                price: totalPrice
              }
            }
          ],
        });

      } else {
        Alert.alert("Erreur", paymentResult.message || "Erreur de paiement");
      }
    } catch (error) {
      setLoading(false);
      console.error("❌ Erreur paiement:", error);
      Alert.alert("Erreur", "Problème de connexion au serveur");
    }
  };

  const renderCardForm = () => {
    if (selectedMethod !== "credit_card") return null;

    return (
      <View style={styles.cardForm}>
        <Text style={styles.sectionTitle}>Informations de carte</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Numéro de carte</Text>
          <TextInput
            style={styles.input}
            placeholder="1234 5678 9012 3456"
            value={cardNumber}
            onChangeText={(text) => setCardNumber(formatCardNumber(text))}
            keyboardType="numeric"
            maxLength={19}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Nom sur la carte</Text>
          <TextInput
            style={styles.input}
            placeholder="JOHN DOE"
            value={cardName}
            onChangeText={setCardName}
            autoCapitalize="characters"
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.inputLabel}>Expiration</Text>
            <TextInput
              style={styles.input}
              placeholder="MM/YY"
              value={expiryDate}
              onChangeText={setExpiryDate}
              keyboardType="numeric"
              maxLength={5}
            />
          </View>
          
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.inputLabel}>CVV</Text>
            <TextInput
              style={styles.input}
              placeholder="123"
              value={cvv}
              onChangeText={setCvv}
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.saveCardOption}
          onPress={() => setSaveCard(!saveCard)}
        >
          <MaterialIcons
            name={saveCard ? "check-box" : "check-box-outline-blank"}
            size={24}
            color={saveCard ? Colors.primary : Colors.medium}
          />
          <Text style={styles.saveCardText}>Enregistrer cette carte pour de futurs paiements</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <>
      <Spinner visible={loading} />
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <ScrollView contentContainerStyle={styles.scrollContainer}>
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backButton}
              >
                <MaterialIcons name="arrow-back" size={24} color={Colors.secondary} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Paiement</Text>
            </View>

            {/* Résumé de la location */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Résumé de la location</Text>
              
              <View style={styles.summaryItem}>
                <FontAwesome name="bicycle" size={20} color={Colors.primary} />
                <Text style={styles.summaryLabel}>Vélo:</Text>
                <Text style={styles.summaryValue}>{bikeName}</Text>
              </View>

              <View style={styles.summaryItem}>
                <MaterialIcons name="location-on" size={20} color={Colors.primary} />
                <Text style={styles.summaryLabel}>Station:</Text>
                <Text style={styles.summaryValue}>{stationName}</Text>
              </View>

              <View style={styles.summaryItem}>
                <FontAwesome name="clock-o" size={20} color={Colors.primary} />
                <Text style={styles.summaryLabel}>Durée:</Text>
                <Text style={styles.summaryValue}>{hours} heure(s)</Text>
              </View>

              <View style={styles.summaryItem}>
                <Ionicons name="battery-charging" size={20} color={Colors.primary} />
                <Text style={styles.summaryLabel}>Batterie:</Text>
                <Text style={styles.summaryValue}>{rentalDetails?.battery || "100"}%</Text>
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total à payer:</Text>
                <Text style={styles.totalPrice}>{totalPrice}€</Text>
              </View>
            </View>

            {/* Méthodes de paiement */}
            <View style={styles.paymentSection}>
              <Text style={styles.sectionTitle}>Méthode de paiement</Text>
              
              <View style={styles.paymentMethods}>
                {paymentMethods.map((method) => (
                  <TouchableOpacity
                    key={method.id}
                    style={[
                      styles.paymentMethod,
                      selectedMethod === method.id && styles.paymentMethodSelected,
                    ]}
                    onPress={() => setSelectedMethod(method.id)}
                  >
                    <View style={styles.methodLeft}>
                      <View style={styles.methodIcon}>
                        <FontAwesome
                          name={method.icon}
                          size={20}
                          color={selectedMethod === method.id ? Colors.white : Colors.primary}
                        />
                      </View>
                      <Text style={[
                        styles.methodText,
                        selectedMethod === method.id && styles.methodTextSelected
                      ]}>
                        {method.name}
                      </Text>
                    </View>
                    {selectedMethod === method.id && (
                      <MaterialIcons name="check-circle" size={24} color={Colors.white} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Formulaire de carte */}
            {renderCardForm()}

            {/* Sécurité */}
            <View style={styles.securityInfo}>
              <MaterialIcons name="security" size={20} color="#4CAF50" />
              <Text style={styles.securityText}>
                Paiement sécurisé SSL - Vos données sont cryptées
              </Text>
            </View>

            {/* Bouton de paiement */}
            <View style={styles.buttonContainer}>
              <Button
                text={`Payer ${totalPrice}€`}
                onPress={handlePayment}
                disabled={loading}
              />
              
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    paddingBottom: 30,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.medium,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.secondary,
  },
  summaryCard: {
    margin: 20,
    padding: 20,
    backgroundColor: Colors.light,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.medium,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 20,
    textAlign: "center",
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  summaryLabel: {
    fontSize: 16,
    color: Colors.secondary,
    marginLeft: 12,
    marginRight: 8,
    width: 70,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.secondary,
    flex: 1,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.medium,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.secondary,
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.primary,
  },
  paymentSection: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 15,
  },
  paymentMethods: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.medium,
    overflow: "hidden",
  },
  paymentMethod: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.medium,
  },
  paymentMethodSelected: {
    backgroundColor: Colors.primary,
  },
  methodLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  methodIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(221, 133, 34, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  methodText: {
    fontSize: 16,
    color: Colors.secondary,
  },
  methodTextSelected: {
    color: Colors.white,
  },
  cardForm: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    backgroundColor: Colors.light,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.medium,
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.secondary,
    marginBottom: 5,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.medium,
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.secondary,
  },
  row: {
    flexDirection: "row",
  },
  saveCardOption: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  saveCardText: {
    fontSize: 14,
    color: Colors.secondary,
    marginLeft: 10,
    flex: 1,
  },
  securityInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 15,
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(76, 175, 80, 0.3)",
  },
  securityText: {
    fontSize: 14,
    color: "#4CAF50",
    fontWeight: "500",
    marginLeft: 10,
  },
  buttonContainer: {
    marginHorizontal: 20,
  },
  cancelButton: {
    marginTop: 15,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    color: Colors.secondary,
    fontWeight: "500",
  },
});