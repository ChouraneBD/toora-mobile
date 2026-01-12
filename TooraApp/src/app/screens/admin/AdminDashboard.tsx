import React, { useState, useEffect, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
  Alert,
} from "react-native";
import {
  FontAwesome5,
  MaterialIcons,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import GlobalContext from "../../contexts/GlobalContext";
import { Strings } from "../../constants";
import { getAdminDashboard } from "../../../services/api";

const { width } = Dimensions.get("window");

export default function AdminDashboard({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const { language, user } = useContext(GlobalContext);

  const loadDashboard = async () => {
    try {
      const result = await getAdminDashboard();
      
      if (result.success) {
        setStats(result.stats);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || Strings[language].admin.dashboard.error
        );
      }
    } catch (error) {
      console.error("Erreur dashboard:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.dashboard.error
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const StatCard = ({ title, value, icon, color, onPress }: any) => (
    <TouchableOpacity 
      style={styles.statCard} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: color }]}>
        <FontAwesome5 name={icon} size={24} color="white" />
      </View>
      <View style={styles.statTextContainer}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
    </TouchableOpacity>
  );

  const MenuCard = ({ title, description, icon, color, route }: any) => (
    <TouchableOpacity 
      style={styles.menuCard}
      onPress={() => navigation.navigate(route)}
      activeOpacity={0.7}
    >
      <View style={[styles.menuIcon, { backgroundColor: color }]}>
        <MaterialIcons name={icon} size={30} color="white" />
      </View>
      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuDescription}>{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={24} color="#ccc" />
    </TouchableOpacity>
  );

  const QuickAction = ({ title, icon, color, onPress }: any) => (
    <TouchableOpacity style={styles.quickAction} onPress={onPress}>
      <View style={[styles.quickIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.quickText}>{title}</Text>
    </TouchableOpacity>
  );

  if (loading && !stats) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF9800" />
        <Text style={styles.loadingText}>
          {Strings[language].admin.dashboard.loading}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl 
          refreshing={refreshing} 
          onRefresh={onRefresh}
          tintColor="#FF9800"
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* En-tête */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>
            {Strings[language].admin.dashboard.welcome}
          </Text>
          <Text style={styles.subtitle}>
            {user?.name || "Administrateur"}
          </Text>
        </View>
        <View style={styles.adminBadge}>
          <MaterialCommunityIcons name="shield-account" size={20} color="white" />
          <Text style={styles.adminText}>
            {Strings[language].admin.users.admin}
          </Text>
        </View>
      </View>

      {/* Statistiques */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {Strings[language].admin.dashboard.statistics}
          </Text>
          <TouchableOpacity onPress={loadDashboard}>
            <Ionicons name="refresh" size={22} color="#666" />
          </TouchableOpacity>
        </View>
        <View style={styles.statsGrid}>
          <StatCard
            title={Strings[language].admin.dashboard.totalUsers}
            value={stats?.totalUsers || 0}
            icon="users"
            color="#4CAF50"
            onPress={() => navigation.navigate("AdminUsers")}
          />
          <StatCard
            title={Strings[language].admin.dashboard.totalStations}
            value={stats?.totalStations || 0}
            icon="map-marker-alt"
            color="#2196F3"
            onPress={() => navigation.navigate("AdminStations")}
          />
          <StatCard
            title={Strings[language].admin.dashboard.totalBikes}
            value={stats?.totalBikes || 0}
            icon="bicycle"
            color="#FF9800"
            onPress={() => navigation.navigate("AdminBikes")}
          />
          <StatCard
            title={Strings[language].admin.dashboard.availableBikes}
            value={stats?.availableBikes || 0}
            icon="check-circle"
            color="#00BCD4"
            onPress={() => navigation.navigate("AdminBikes", { filter: 'available' })}
          />
          <StatCard
            title={Strings[language].admin.dashboard.activeRentals}
            value={stats?.activeRentals || 0}
            icon="clock"
            color="#9C27B0"
            onPress={() => navigation.navigate("AdminRentals", { status: 'active' })}
          />
          <StatCard
            title={Strings[language].admin.dashboard.totalRevenue}
            value={`${stats?.totalRevenue || 0}€`}
            icon="money-bill-wave"
            color="#4CAF50"
          />
        </View>
      </View>

      {/* Actions rapides - MODIFIÉ (2 actions seulement) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {Strings[language].admin.dashboard.quickActions}
        </Text>
        <View style={styles.quickActionsGrid}>
          {/* SEULEMENT CES 2 ACTIONS */}
          <QuickAction
            title={Strings[language].admin.bikes.add}
            icon="add-circle"
            color="#4CAF50"
            onPress={() => navigation.navigate("AdminBikes", { action: 'add' })}
          />
          <QuickAction
            title={Strings[language].admin.stations.add}
            icon="add-circle"
            color="#2196F3"
            onPress={() => navigation.navigate("AdminStations", { action: 'add' })}
          />
          
          {/* SUPPRIMÉS :
          <QuickAction
            title={Strings[language].admin.users.add}
            icon="person-add"
            color="#FF9800"
            onPress={() => Alert.alert("Info", "Créer utilisateur via SignUp")}
          />
          <QuickAction
            title={Strings[language].admin.common.notifications}
            icon="notifications"
            color="#9C27B0"
            onPress={() => Alert.alert("Notifications", "Fonctionnalité à venir")}
          />
          */}
        </View>
      </View>

      {/* Menu de gestion */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {Strings[language].admin.dashboard.management}
        </Text>
        
        <MenuCard
          title={Strings[language].admin.users.title}
          description={Strings[language].admin.users.manageUsers}
          icon="people"
          color="#4CAF50"
          route="AdminUsers"
        />
        
        <MenuCard
          title={Strings[language].admin.stations.title}
          description={Strings[language].admin.stations.manageStations}
          icon="location-on"
          color="#2196F3"
          route="AdminStations"
        />
        
        <MenuCard
          title={Strings[language].admin.bikes.title}
          description={Strings[language].admin.bikes.manageBikes}
          icon="directions-bike"
          color="#FF9800"
          route="AdminBikes"
        />
        
        <MenuCard
          title={Strings[language].admin.rentals.title}
          description={Strings[language].admin.rentals.viewHistory}
          icon="history"
          color="#9C27B0"
          route="AdminRentals"
        />
        
        <MenuCard
          title={Strings[language].admin.settings.title}
          description={Strings[language].admin.settings.systemSettings}
          icon="settings"
          color="#607D8B"
          route="AdminSettings"
        />
      </View>

      {/* Informations système */}
      <View style={styles.systemInfo}>
        <View style={styles.infoRow}>
          <Ionicons name="cloud" size={18} color="#666" />
          <Text style={styles.infoText}>Serveur: En ligne</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialIcons name="storage" size={18} color="#666" />
          <Text style={styles.infoText}>Base de données: Connectée</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="time" size={18} color="#666" />
          <Text style={styles.infoText}>
            Dernière mise à jour: {new Date().toLocaleTimeString()}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: "#666",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  welcome: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginTop: 5,
  },
  adminBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF9800",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  adminText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 12,
    marginLeft: 5,
  },
  section: {
    backgroundColor: "white",
    marginTop: 15,
    marginHorizontal: 15,
    borderRadius: 12,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: (width - 60) / 2 - 5,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  statTextContainer: {
    flex: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
  },
  statTitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fafafa",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  menuIcon: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  menuDescription: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  quickActionsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  quickAction: {
    width: (width - 60) / 2 - 5,
    backgroundColor: "#fafafa",
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
    marginBottom: 10,
  },
  quickIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  quickText: {
    fontSize: 12,
    color: "#333",
    textAlign: "center",
    fontWeight: "500",
  },
  systemInfo: {
    backgroundColor: "white",
    margin: 15,
    borderRadius: 12,
    padding: 15,
    marginBottom: 30,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 10,
  },
});