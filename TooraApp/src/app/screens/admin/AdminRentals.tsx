import React, { useState, useEffect, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Dimensions,
} from "react-native";
import {
  MaterialIcons,
  Ionicons,
  FontAwesome5,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import GlobalContext from "../../contexts/GlobalContext";
import { Strings } from "../../constants";
import { getAdminRentals } from "../../../services/api";

const { width } = Dimensions.get("window");

export default function AdminRentals({ navigation, route }: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rentals, setRentals] = useState<any[]>([]);
  const [filteredRentals, setFilteredRentals] = useState<any[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    totalRevenue: 0,
  });

  const { language } = useContext(GlobalContext);
  const statusFilter = route.params?.status;

  useEffect(() => {
    if (statusFilter) {
      setSelectedStatus(statusFilter);
    }
  }, [statusFilter]);

  const loadRentals = async (pageNum = 1, refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else if (pageNum === 1) setLoading(true);

      const result = await getAdminRentals(pageNum);
      
      if (result.success) {
        if (pageNum === 1 || refresh) {
          setRentals(result.rentals || []);
        } else {
          setRentals([...rentals, ...result.rentals]);
        }
        setTotalPages(result.pagination?.pages || 1);
        setPage(pageNum);
        
        // Calculer les statistiques
        calculateStats(result.rentals || []);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || "Erreur de chargement"
        );
      }
    } catch (error) {
      console.error("Erreur chargement locations:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.rentals.error
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateStats = (rentalsList: any[]) => {
    const stats = {
      total: rentalsList.length,
      active: 0,
      completed: 0,
      cancelled: 0,
      totalRevenue: 0,
    };
    
    rentalsList.forEach(rental => {
      if (rental.status === 'active') stats.active++;
      if (rental.status === 'completed') stats.completed++;
      if (rental.status === 'cancelled') stats.cancelled++;
      if (rental.status === 'completed' && rental.total_price) {
        stats.totalRevenue += parseFloat(rental.total_price);
      }
    });
    
    setStats(stats);
  };

  useEffect(() => {
    loadRentals();
  }, []);

  useEffect(() => {
    if (selectedStatus === "all") {
      setFilteredRentals(rentals);
    } else {
      setFilteredRentals(rentals.filter(rental => rental.status === selectedStatus));
    }
  }, [selectedStatus, rentals]);

  const onRefresh = () => {
    loadRentals(1, true);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'active': return '#FF9800';
      case 'completed': return '#4CAF50';
      case 'cancelled': return '#f44336';
      default: return '#666';
    }
  };

  const getStatusText = (status: string) => {
    switch(status) {
      case 'active': return Strings[language].admin.rentals.active;
      case 'completed': return Strings[language].admin.rentals.completed;
      case 'cancelled': return Strings[language].admin.rentals.cancelled;
      default: return status;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString().slice(0, 5);
  };

  const renderRentalItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.rentalCard}
      onPress={() => Alert.alert("Détails", `Location #${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.rentalHeader}>
        <View style={styles.rentalId}>
          <MaterialIcons name="receipt" size={16} color="#666" />
          <Text style={styles.rentalIdText}>#{item.id}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>
      
      <View style={styles.rentalInfo}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <MaterialIcons name="person" size={14} color="#666" />
            <Text style={styles.infoLabel}>{Strings[language].admin.rentals.user}: </Text>
            <Text style={styles.infoValue} numberOfLines={1}>{item.user_name}</Text>
          </View>
          <View style={styles.infoItem}>
            <MaterialCommunityIcons name="bike" size={14} color="#666" />
            <Text style={styles.infoLabel}>{Strings[language].admin.rentals.bike}: </Text>
            <Text style={styles.infoValue}>{item.bike_name}</Text>
          </View>
        </View>
        
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <MaterialIcons name="location-on" size={14} color="#666" />
            <Text style={styles.infoLabel}>{Strings[language].admin.rentals.station}: </Text>
            <Text style={styles.infoValue} numberOfLines={1}>{item.station_name}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time" size={14} color="#666" />
            <Text style={styles.infoLabel}>{Strings[language].admin.rentals.hours}: </Text>
            <Text style={styles.infoValue}>{item.hours}h</Text>
          </View>
        </View>
        
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <MaterialIcons name="euro" size={14} color="#666" />
            <Text style={styles.infoLabel}>{Strings[language].admin.rentals.price}: </Text>
            <Text style={styles.infoValue}>{item.total_price}€</Text>
          </View>
          <View style={styles.infoItem}>
            <MaterialIcons name="calendar-today" size={14} color="#666" />
            <Text style={styles.infoLabel}>{Strings[language].admin.rentals.startTime}: </Text>
            <Text style={styles.infoValue}>{formatDate(item.start_time)}</Text>
          </View>
        </View>
        
        {item.end_time && (
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <MaterialIcons name="calendar-today" size={14} color="#666" />
              <Text style={styles.infoLabel}>{Strings[language].admin.rentals.endTime}: </Text>
              <Text style={styles.infoValue}>{formatDate(item.end_time)}</Text>
            </View>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="history" size={80} color="#ddd" />
      <Text style={styles.emptyText}>
        {Strings[language].admin.rentals.noRentals}
      </Text>
      <TouchableOpacity 
        style={styles.retryButton}
        onPress={() => loadRentals(1, true)}
      >
        <Text style={styles.retryText}>
          {Strings[language].admin.common.refresh}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && rentals.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF9800" />
        <Text style={styles.loadingText}>
          {Strings[language].admin.common.loading}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* En-tête */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            {Strings[language].admin.rentals.title}
          </Text>
          <Text style={styles.subtitle}>
            {stats.total} {Strings[language].admin.common.total}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={onRefresh}
          disabled={refreshing}
        >
          <Ionicons 
            name="refresh" 
            size={24} 
            color={refreshing ? "#ccc" : "#666"} 
          />
        </TouchableOpacity>
      </View>

      {/* Statistiques */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.statsContainer}
      >
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>{Strings[language].admin.common.total}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#FFF3E0' }]}>
          <Text style={[styles.statValue, { color: '#FF9800' }]}>{stats.active}</Text>
          <Text style={styles.statLabel}>{Strings[language].admin.rentals.active}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#E8F5E8' }]}>
          <Text style={[styles.statValue, { color: '#4CAF50' }]}>{stats.completed}</Text>
          <Text style={styles.statLabel}>{Strings[language].admin.rentals.completed}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#FFEBEE' }]}>
          <Text style={[styles.statValue, { color: '#f44336' }]}>{stats.cancelled}</Text>
          <Text style={styles.statLabel}>{Strings[language].admin.rentals.cancelled}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}>
          <Text style={[styles.statValue, { color: '#2196F3' }]}>{stats.totalRevenue.toFixed(2)}€</Text>
          <Text style={styles.statLabel}>{Strings[language].admin.rentals.totalRevenue}</Text>
        </View>
      </ScrollView>

      {/* Filtres */}
      <View style={styles.filterContainer}>
        <Text style={styles.filterLabel}>
          {Strings[language].admin.rentals.filterStatus}:
        </Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
        >
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStatus === "all" && styles.filterButtonActive
            ]}
            onPress={() => setSelectedStatus("all")}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStatus === "all" && styles.filterButtonTextActive
            ]}>
              {Strings[language].admin.rentals.allStatus}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStatus === "active" && styles.filterButtonActive,
              { borderColor: '#FF9800' }
            ]}
            onPress={() => setSelectedStatus("active")}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStatus === "active" && { color: '#FF9800' }
            ]}>
              {Strings[language].admin.rentals.active}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStatus === "completed" && styles.filterButtonActive,
              { borderColor: '#4CAF50' }
            ]}
            onPress={() => setSelectedStatus("completed")}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStatus === "completed" && { color: '#4CAF50' }
            ]}>
              {Strings[language].admin.rentals.completed}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStatus === "cancelled" && styles.filterButtonActive,
              { borderColor: '#f44336' }
            ]}
            onPress={() => setSelectedStatus("cancelled")}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStatus === "cancelled" && { color: '#f44336' }
            ]}>
              {Strings[language].admin.rentals.cancelled}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Liste des locations */}
      <FlatList
        data={filteredRentals}
        renderItem={renderRentalItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor="#FF9800"
          />
        }
        ListEmptyComponent={renderEmptyState}
        onEndReached={() => {
          if (page < totalPages && !loading) {
            loadRentals(page + 1);
          }
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          page < totalPages ? (
            <ActivityIndicator size="small" color="#FF9800" style={{ marginVertical: 20 }} />
          ) : null
        }
      />

      
    </View>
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
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  refreshButton: {
    padding: 8,
  },
  statsContainer: {
    backgroundColor: "white",
    paddingVertical: 15,
    paddingHorizontal: 10,
  },
  statCard: {
    width: 100,
    backgroundColor: "#f5f5f5",
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
    marginHorizontal: 5,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 5,
    textAlign: "center",
  },
  filterContainer: {
    backgroundColor: "white",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  filterScroll: {
    flexDirection: "row",
  },
  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: "#f5f5f5",
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  filterButtonActive: {
    backgroundColor: "#2196F3",
    borderColor: "#2196F3",
  },
  filterButtonText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  filterButtonTextActive: {
    color: "white",
  },
  listContent: {
    padding: 15,
    paddingBottom: 80,
  },
  rentalCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  rentalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  rentalId: {
    flexDirection: "row",
    alignItems: "center",
  },
  rentalIdText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "600",
    marginLeft: 5,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  rentalInfo: {
    // Info styles
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  infoItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  infoLabel: {
    fontSize: 12,
    color: "#666",
    marginLeft: 5,
    marginRight: 3,
  },
  infoValue: {
    fontSize: 12,
    color: "#333",
    fontWeight: "500",
    flex: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 10,
    marginBottom: 20,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#FF9800",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
  },
  
});