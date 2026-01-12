import React, { useContext, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
} from "react-native";
import { MaterialIcons, FontAwesome5, Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants";
import { usePayment } from "../contexts/PaymentContext";

interface PaymentSuccessProps {
  route: any;
  navigation: any;
}

export default function PaymentSuccess({ route, navigation }: PaymentSuccessProps) {
  const { rentalDetails, paymentDetails } = route.params || {};
  const { addPaymentToHistory } = usePayment();

  // Ajouter le paiement à l'historique
  useEffect(() => {
    if (paymentDetails && rentalDetails) {
      addPaymentToHistory({
        rental_id: rentalDetails.rentalId || Date.now(),
        amount: paymentDetails.amount || 0,
        method: paymentDetails.method || "credit_card",
        status: "completed",
        transaction_id: paymentDetails.transactionId || `TRX${Date.now()}`,
        description: `Location vélo ${rentalDetails.bikeName || "Vélo"}`,
        timestamp: new Date().toISOString(),
        created_at: new Date().toISOString()
      });
    }
  }, []);

  const handleReturnHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: "Home" }],
    });
  };

  const handleViewHistory = () => {
    navigation.navigate("Profile");
  };

  const handleStartNewRental = () => {
    navigation.navigate("Home");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Icône de succès */}
        <View style={styles.successIcon}>
          <MaterialIcons name="check-circle" size={100} color="#4CAF50" />
        </View>

        {/* Titre */}
        <Text style={styles.title}>Paiement Réussi !</Text>
        <Text style={styles.subtitle}>
          Votre location a été confirmée
        </Text>

        {/* Détails de la transaction */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>Détails de la transaction</Text>
          
          <View style={styles.detailRow}>
            <MaterialIcons name="receipt" size={20} color={Colors.primary} />
            <Text style={styles.detailLabel}>ID Transaction:</Text>
            <Text style={styles.detailValue}>
              {paymentDetails?.transactionId || `TRX${Date.now()}`}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <FontAwesome5 name="money-bill-wave" size={20} color={Colors.primary} />
            <Text style={styles.detailLabel}>Montant:</Text>
            <Text style={styles.detailValue}>
              ${paymentDetails?.amount?.toFixed(2) || "0.00"}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <MaterialIcons name="payment" size={20} color={Colors.primary} />
            <Text style={styles.detailLabel}>Méthode:</Text>
            <Text style={styles.detailValue}>
              {paymentDetails?.method === "credit_card" 
                ? "Carte de crédit" 
                : paymentDetails?.method === "apple_pay"
                ? "Apple Pay"
                : paymentDetails?.method === "google_pay"
                ? "Google Pay"
                : paymentDetails?.method === "paypal"
                ? "PayPal"
                : paymentDetails?.method || "Non spécifié"}
            </Text>
          </View>
          
          {paymentDetails?.cardLastFour && (
            <View style={styles.detailRow}>
              <MaterialIcons name="credit-card" size={20} color={Colors.primary} />
              <Text style={styles.detailLabel}>Carte:</Text>
              <Text style={styles.detailValue}>
                **** {paymentDetails.cardLastFour}
              </Text>
            </View>
          )}
          
          <View style={styles.detailRow}>
            <MaterialIcons name="date-range" size={20} color={Colors.primary} />
            <Text style={styles.detailLabel}>Date:</Text>
            <Text style={styles.detailValue}>
              {new Date().toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
          </View>
        </View>

        {/* Détails de la location */}
        <View style={styles.rentalCard}>
          <Text style={styles.rentalTitle}>Détails de la location</Text>
          
          <View style={styles.rentalItem}>
            <FontAwesome5 name="bicycle" size={20} color={Colors.primary} />
            <Text style={styles.rentalLabel}>Vélo:</Text>
            <Text style={styles.rentalValue}>{rentalDetails?.bikeName || "Vélo"}</Text>
          </View>
          
          <View style={styles.rentalItem}>
            <MaterialIcons name="location-on" size={20} color={Colors.primary} />
            <Text style={styles.rentalLabel}>Station:</Text>
            <Text style={styles.rentalValue}>{rentalDetails?.stationName || "Station"}</Text>
          </View>
          
          <View style={styles.rentalItem}>
            <MaterialIcons name="access-time" size={20} color={Colors.primary} />
            <Text style={styles.rentalLabel}>Durée:</Text>
            <Text style={styles.rentalValue}>{rentalDetails?.hours || 1} heure(s)</Text>
          </View>
          
          <View style={styles.rentalItem}>
            <Ionicons name="battery-charging" size={20} color={Colors.primary} />
            <Text style={styles.rentalLabel}>Batterie:</Text>
            <Text style={styles.rentalValue}>{rentalDetails?.battery || "100"}%</Text>
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>Instructions importantes</Text>
          
          <View style={styles.instructionItem}>
            <MaterialIcons name="directions-bike" size={24} color={Colors.primary} />
            <Text style={styles.instructionText}>
              Le vélo est disponible à la station {rentalDetails?.stationName || "sélectionnée"}
            </Text>
          </View>
          
          <View style={styles.instructionItem}>
            <MaterialIcons name="access-time" size={24} color={Colors.primary} />
            <Text style={styles.instructionText}>
              Location valide pour {rentalDetails?.hours || 1} heure(s)
            </Text>
          </View>
          
          <View style={styles.instructionItem}>
            <MaterialIcons name="security" size={24} color={Colors.primary} />
            <Text style={styles.instructionText}>
              Facture envoyée par email
            </Text>
          </View>
        </View>

        {/* Boutons d'action */}
        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton]}
            onPress={handleStartNewRental}
          >
            <MaterialIcons name="add-circle" size={24} color={Colors.white} />
            <Text style={styles.primaryButtonText}>Nouvelle location</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={handleViewHistory}
          >
            <MaterialIcons name="history" size={24} color={Colors.primary} />
            <Text style={styles.secondaryButtonText}>Voir l'historique</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.outlineButton]}
            onPress={handleReturnHome}
          >
            <Text style={styles.outlineButtonText}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  successIcon: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.secondary,
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: Colors.medium,
    marginBottom: 40,
    textAlign: "center",
  },
  detailsCard: {
    width: "100%",
    backgroundColor: Colors.light,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.medium,
  },
  detailsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 20,
    textAlign: "center",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  detailLabel: {
    fontSize: 16,
    color: Colors.secondary,
    marginLeft: 12,
    marginRight: 10,
    width: 120,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.secondary,
    flex: 1,
  },
  rentalCard: {
    width: "100%",
    backgroundColor: Colors.light,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.medium,
  },
  rentalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 20,
    textAlign: "center",
  },
  rentalItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  rentalLabel: {
    fontSize: 16,
    color: Colors.secondary,
    marginLeft: 12,
    marginRight: 10,
    width: 80,
  },
  rentalValue: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.secondary,
    flex: 1,
  },
  instructionsCard: {
    width: "100%",
    backgroundColor: "rgba(221, 133, 34, 0.05)",
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: "rgba(221, 133, 34, 0.2)",
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.secondary,
    marginBottom: 20,
    textAlign: "center",
  },
  instructionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 15,
  },
  instructionText: {
    fontSize: 14,
    color: Colors.secondary,
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
  buttonsContainer: {
    width: "100%",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    padding: 18,
    marginBottom: 15,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.white,
    marginLeft: 10,
  },
  secondaryButton: {
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.primary,
    marginLeft: 10,
  },
  outlineButton: {
    backgroundColor: "transparent",
  },
  outlineButtonText: {
    fontSize: 16,
    color: Colors.medium,
    fontWeight: "500",
  },
});