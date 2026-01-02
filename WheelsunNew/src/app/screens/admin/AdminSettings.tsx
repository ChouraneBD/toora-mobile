import React, { useState, useEffect, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import GlobalContext from "../../contexts/GlobalContext";
import Constants from 'expo-constants';

export default function AdminSettings({ navigation }: any) {
  const [appInfo, setAppInfo] = useState({
    version: "1.0.0",
    build: "1",
    environment: "production",
  });

  const { user, logout } = useContext(GlobalContext);

  useEffect(() => {
    loadAppInfo();
  }, []);

  const loadAppInfo = () => {
    setAppInfo({
      version: Constants.expoConfig?.version || "1.0.0",
      build: Constants.expoConfig?.ios?.buildNumber || Constants.expoConfig?.android?.versionCode || "1",
      environment: __DEV__ ? "development" : "production",
    });
  };

  const handleReturnToUserPanel = () => {
    Alert.alert(
      "Retour au panel utilisateur",
      "Cette action vous déconnectera de l'interface admin et vous retournera à l'écran de connexion. Continuer ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Continuer",
          style: "default",
          onPress: () => {
            // Solution la plus fiable : Déconnexion
            if (logout) {
              logout();
            }
            
            // Alternative : Reset de navigation vers SignIn
            // navigation.reset({
            //   index: 0,
            //   routes: [{ name: 'SignIn' }],
            // });
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      "Déconnexion",
      "Voulez-vous vous déconnecter complètement ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Déconnexion",
          style: "destructive",
          onPress: async () => {
            if (logout) {
              await logout();
            }
          },
        },
      ]
    );
  };

  const InfoCard = ({ title, value, icon, color }: any) => (
    <View style={styles.infoCard}>
      <View style={styles.infoHeader}>
        <View style={[styles.infoIcon, { backgroundColor: color + '20' }]}>
          <MaterialIcons name={icon} size={20} color={color} />
        </View>
        <Text style={styles.infoTitle}>{title}</Text>
      </View>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* En-tête */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Paramètres Admin</Text>
          <TouchableOpacity 
            style={styles.userBadge}
            onPress={() => Alert.alert("Info", `Connecté en tant que: ${user?.email}\nRôle: ${user?.role}`)}
          >
            <MaterialIcons name="admin-panel-settings" size={20} color="#4CAF50" />
            <Text style={styles.userBadgeText}>Admin</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>
          Interface d'administration Toora
        </Text>
      </View>

      {/* BOUTON RETOUR UTILISATEUR */}
      <View style={styles.section}>
        <TouchableOpacity 
          style={styles.returnButton}
          onPress={handleReturnToUserPanel}
        >
          <View style={styles.returnButtonContent}>
            <MaterialIcons name="switch-account" size={28} color="#2196F3" />
            <View style={styles.returnButtonTexts}>
              <Text style={styles.returnButtonTitle}>
                Retour au panel utilisateur
              </Text>
              <Text style={styles.returnButtonSubtitle}>
                Quitter l'interface administrateur
              </Text>
            </View>
          </View>
          <MaterialIcons name="arrow-forward" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Informations système */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Informations Système
        </Text>
        <View style={styles.infoGrid}>
          <InfoCard
            title="Version"
            value={`v${appInfo.version} (${appInfo.build})`}
            icon="apps"
            color="#2196F3"
          />
          <InfoCard
            title="Environnement"
            value={appInfo.environment === 'production' ? 'Production' : 'Développement'}
            icon="code"
            color={appInfo.environment === 'production' ? '#4CAF50' : '#FF9800'}
          />
          <InfoCard
            title="Statut API"
            value="Connecté"
            icon="cloud-done"  // Icône corrigée
            color="#4CAF50"
          />
          <InfoCard
            title="Base de données"
            value="MySQL"
            icon="storage"
            color="#9C27B0"
          />
        </View>
      </View>

      {/* Gestion du compte */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Gestion du compte</Text>
        
        <View style={styles.accountInfo}>
          <View style={styles.accountHeader}>
            <MaterialIcons name="account-circle" size={40} color="#333" />
            <View style={styles.accountDetails}>
              <Text style={styles.accountName}>
                {user?.name || "Administrateur"}
              </Text>
              <Text style={styles.accountEmail}>
                {user?.email || "admin@Toora.com"}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity 
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <MaterialIcons name="logout" size={20} color="#f44336" />
            <Text style={styles.logoutButtonText}>Déconnexion complète</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Pied de page */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Toora Admin Panel v{appInfo.version}
        </Text>
        <Text style={styles.footerCopyright}>
          © {new Date().getFullYear()} Toora. Tous droits réservés.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
  },
  userBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E8",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  userBadgeText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#4CAF50",
    marginLeft: 5,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  section: {
    backgroundColor: "white",
    marginTop: 15,
    marginHorizontal: 15,
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  returnButton: {
    backgroundColor: "#F0F8FF",
    borderRadius: 12,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#2196F3",
  },
  returnButtonContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  returnButtonTexts: {
    marginLeft: 15,
  },
  returnButtonTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2196F3",
    marginBottom: 4,
  },
  returnButtonSubtitle: {
    fontSize: 14,
    color: "#666",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  infoCard: {
    width: "48%",
    backgroundColor: "#fafafa",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  infoTitle: {
    fontSize: 12,
    color: "#666",
    fontWeight: "600",
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },
  accountInfo: {
    alignItems: "center",
  },
  accountHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    width: "100%",
  },
  accountDetails: {
    marginLeft: 15,
    flex: 1,
  },
  accountName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  accountEmail: {
    fontSize: 14,
    color: "#666",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFEBEE",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  logoutButtonText: {
    fontSize: 16,
    color: "#f44336",
    fontWeight: "bold",
    marginLeft: 8,
  },
  footer: {
    alignItems: "center",
    padding: 30,
  },
  footerText: {
    fontSize: 12,
    color: "#999",
    marginBottom: 5,
  },
  footerCopyright: {
    fontSize: 10,
    color: "#ccc",
  },
});