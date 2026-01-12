import React, { useState, useEffect, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  FlatList,
  RefreshControl,
} from "react-native";
import {
  MaterialIcons,
  Ionicons,
  FontAwesome5,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import GlobalContext from "../../contexts/GlobalContext";
import { Strings } from "../../constants";
import { 
  getAdminBikes, 
  createAdminBike, 
  updateAdminBike, 
  deleteAdminBike 
} from "../../../services/api";
import { getStations } from "../../../services/api";

export default function AdminBikes({ navigation, route }: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bikes, setBikes] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [filteredBikes, setFilteredBikes] = useState<any[]>([]);
  const [selectedStation, setSelectedStation] = useState<string>("all");
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedBike, setSelectedBike] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    station_id: "",
    battery_level: "100",
    price_per_hour: "6.00",
    available: "1",
  });

  const { language } = useContext(GlobalContext);
  const action = route.params?.action;
  const filter = route.params?.filter;

  useEffect(() => {
    if (action === 'add') {
      handleAddBike();
    }
    if (filter === 'available') {
      setSelectedStation("available");
    }
  }, [action, filter]);

  const loadData = async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      // Charger les stations
      const stationsData = await getStations();
      setStations(stationsData);

      // Charger les vélos
      const result = await getAdminBikes();
      
      if (result.success) {
        setBikes(result.bikes || []);
        setFilteredBikes(result.bikes || []);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || "Erreur de chargement"
        );
      }
    } catch (error) {
      console.error("Erreur chargement:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.bikes.error
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedStation === "all") {
      setFilteredBikes(bikes);
    } else if (selectedStation === "available") {
      setFilteredBikes(bikes.filter(bike => bike.available == 1));
    } else if (selectedStation === "unavailable") {
      setFilteredBikes(bikes.filter(bike => bike.available == 0));
    } else {
      setFilteredBikes(bikes.filter(bike => bike.station_id == selectedStation));
    }
  }, [selectedStation, bikes]);

  const onRefresh = () => {
    loadData(true);
  };

  const handleAddBike = () => {
    setIsEditMode(false);
    setSelectedBike(null);
    setFormData({
      name: "",
      station_id: stations.length > 0 ? stations[0].id.toString() : "",
      battery_level: "100",
      price_per_hour: "6.00",
      available: "1",
    });
    setModalVisible(true);
  };

  const handleEditBike = (bike: any) => {
    setIsEditMode(true);
    setSelectedBike(bike);
    setFormData({
      name: bike.name || "",
      station_id: bike.station_id?.toString() || "",
      battery_level: bike.battery_level?.toString() || "100",
      price_per_hour: bike.price_per_hour?.toString() || "6.00",
      available: bike.available?.toString() || "1",
    });
    setModalVisible(true);
  };

  const handleDeleteBike = (bike: any) => {
    Alert.alert(
      Strings[language].admin.bikes.delete,
      `Êtes-vous sûr de vouloir supprimer le vélo ${bike.name} ?`,
      [
        { text: Strings[language].admin.common.cancel, style: "cancel" },
        {
          text: Strings[language].admin.common.confirm,
          style: "destructive",
          onPress: () => confirmDeleteBike(bike.id),
        },
      ]
    );
  };

  const confirmDeleteBike = async (bikeId: number) => {
    try {
      const result = await deleteAdminBike(bikeId);
      if (result.success) {
        Alert.alert(
          Strings[language].admin.common.success,
          "Vélo supprimé avec succès"
        );
        loadData(true);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || "Erreur lors de la suppression"
        );
      }
    } catch (error) {
      console.error("Erreur suppression:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        "Erreur lors de la suppression"
      );
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.bikes.form.nameRequired
      );
      return false;
    }
    if (!formData.station_id) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.bikes.form.stationRequired
      );
      return false;
    }
    if (!formData.battery_level || parseInt(formData.battery_level) < 0 || parseInt(formData.battery_level) > 100) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.bikes.form.batteryRequired
      );
      return false;
    }
    if (!formData.price_per_hour || parseFloat(formData.price_per_hour) <= 0) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.bikes.form.priceRequired
      );
      return false;
    }
    return true;
  };

  const handleSaveBike = async () => {
    if (!validateForm()) return;

    try {
      const bikeData = {
        name: formData.name.trim(),
        station_id: parseInt(formData.station_id),
        battery_level: parseInt(formData.battery_level),
        price_per_hour: parseFloat(formData.price_per_hour),
        available: parseInt(formData.available),
      };

      let result;
      if (isEditMode && selectedBike) {
        result = await updateAdminBike(selectedBike.id, bikeData);
      } else {
        result = await createAdminBike(bikeData);
      }

      if (result.success) {
        Alert.alert(
          Strings[language].admin.common.success,
          isEditMode ? "Vélo modifié avec succès" : "Vélo créé avec succès"
        );
        setModalVisible(false);
        loadData(true);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || "Erreur lors de l'opération"
        );
      }
    } catch (error) {
      console.error("Erreur sauvegarde:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        "Erreur lors de l'opération"
      );
    }
  };

  const getStationName = (stationId: number) => {
    const station = stations.find(s => s.id === stationId);
    return station ? station.title : `Station ${stationId}`;
  };

  const renderBikeItem = ({ item }: { item: any }) => (
    <View style={styles.bikeCard}>
      <View style={styles.bikeIcon}>
        <MaterialCommunityIcons 
          name="bike" 
          size={30} 
          color={item.available == 1 ? "#4CAF50" : "#f44336"} 
        />
        {item.available == 0 && (
          <View style={styles.unavailableBadge}>
            <Text style={styles.unavailableText}>LOUÉ</Text>
          </View>
        )}
      </View>
      <View style={styles.bikeInfo}>
        <Text style={styles.bikeName}>{item.name}</Text>
        <Text style={styles.bikeStation}>
          {getStationName(item.station_id)}
        </Text>
        <View style={styles.bikeDetails}>
          <View style={styles.detailItem}>
            <MaterialIcons name="battery-full" size={14} color="#666" />
            <Text style={styles.detailText}>{item.battery_level}%</Text>
          </View>
          <View style={styles.detailItem}>
            <MaterialIcons name="euro" size={14} color="#666" />
            <Text style={styles.detailText}>{item.price_per_hour}€/h</Text>
          </View>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.available == 1 ? "#E8F5E8" : "#FFEBEE" }
          ]}>
            <Text style={[
              styles.statusText,
              { color: item.available == 1 ? "#4CAF50" : "#f44336" }
            ]}>
              {item.available == 1 
                ? Strings[language].admin.bikes.available
                : Strings[language].admin.bikes.unavailable}
            </Text>
          </View>
        </View>
        <Text style={styles.bikeDate}>
          {new Date(item.created_at).toLocaleDateString()}
        </Text>
      </View>
      <View style={styles.bikeActions}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.editButton]}
          onPress={() => handleEditBike(item)}
        >
          <MaterialIcons name="edit" size={20} color="#2196F3" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteBike(item)}
        >
          <MaterialIcons name="delete" size={20} color="#f44336" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialCommunityIcons name="bike" size={80} color="#ddd" />
      <Text style={styles.emptyText}>
        {Strings[language].admin.bikes.noBikes}
      </Text>
      <TouchableOpacity 
        style={styles.addButton}
        onPress={handleAddBike}
      >
        <Ionicons name="add" size={20} color="white" />
        <Text style={styles.addButtonText}>
          {Strings[language].admin.bikes.add}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && bikes.length === 0) {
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
            {Strings[language].admin.bikes.title}
          </Text>
          <Text style={styles.subtitle}>
            {filteredBikes.length} {Strings[language].admin.common.total}
          </Text>
        </View>
        <View style={styles.headerButtons}>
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
          <TouchableOpacity 
            style={styles.addHeaderButton}
            onPress={handleAddBike}
          >
            <Ionicons name="add" size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filtres */}
      <View style={styles.filterContainer}>
        <Text style={styles.filterLabel}>
          {Strings[language].admin.bikes.filterByStation}:
        </Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
        >
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStation === "all" && styles.filterButtonActive
            ]}
            onPress={() => setSelectedStation("all")}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStation === "all" && styles.filterButtonTextActive
            ]}>
              {Strings[language].admin.bikes.allStations}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStation === "available" && styles.filterButtonActive
            ]}
            onPress={() => setSelectedStation("available")}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStation === "available" && styles.filterButtonTextActive
            ]}>
              {Strings[language].admin.bikes.available}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStation === "unavailable" && styles.filterButtonActive
            ]}
            onPress={() => setSelectedStation("unavailable")}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStation === "unavailable" && styles.filterButtonTextActive
            ]}>
              {Strings[language].admin.bikes.unavailable}
            </Text>
          </TouchableOpacity>
          {stations.map((station) => (
            <TouchableOpacity
              key={station.id}
              style={[
                styles.filterButton,
                selectedStation === station.id.toString() && styles.filterButtonActive
              ]}
              onPress={() => setSelectedStation(station.id.toString())}
            >
              <Text style={[
                styles.filterButtonText,
                selectedStation === station.id.toString() && styles.filterButtonTextActive
              ]}>
                {station.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Liste des vélos */}
      <FlatList
        data={filteredBikes}
        renderItem={renderBikeItem}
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
      />

      {/* Modal d'ajout/modification */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isEditMode 
                  ? Strings[language].admin.bikes.edit
                  : Strings[language].admin.bikes.add}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>{Strings[language].admin.bikes.name} *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.name}
                  onChangeText={(text) => setFormData({...formData, name: text})}
                  placeholder="Nom du vélo (ex: V100-01)"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>{Strings[language].admin.bikes.station} *</Text>
                <View style={styles.pickerContainer}>
                  {stations.map((station) => (
                    <TouchableOpacity
                      key={station.id}
                      style={[
                        styles.stationOption,
                        formData.station_id === station.id.toString() && styles.stationOptionActive
                      ]}
                      onPress={() => setFormData({...formData, station_id: station.id.toString()})}
                    >
                      <Text style={[
                        styles.stationOptionText,
                        formData.station_id === station.id.toString() && styles.stationOptionTextActive
                      ]}>
                        {station.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
                  <Text style={styles.label}>{Strings[language].admin.bikes.battery} *</Text>
                  <View style={styles.sliderContainer}>
                    <TextInput
                      style={styles.input}
                      value={formData.battery_level}
                      onChangeText={(text) => setFormData({...formData, battery_level: text})}
                      placeholder="100"
                      keyboardType="numeric"
                    />
                    <Text style={styles.percent}>%</Text>
                  </View>
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.label}>{Strings[language].admin.bikes.price} *</Text>
                  <View style={styles.sliderContainer}>
                    <TextInput
                      style={styles.input}
                      value={formData.price_per_hour}
                      onChangeText={(text) => setFormData({...formData, price_per_hour: text})}
                      placeholder="6.00"
                      keyboardType="decimal-pad"
                    />
                    <Text style={styles.percent}>€/h</Text>
                  </View>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>{Strings[language].admin.bikes.status}</Text>
                <View style={styles.statusContainer}>
                  <TouchableOpacity
                    style={[
                      styles.statusButton,
                      formData.available === "1" && styles.statusButtonActive
                    ]}
                    onPress={() => setFormData({...formData, available: "1"})}
                  >
                    <Ionicons 
                      name="checkmark-circle" 
                      size={20} 
                      color={formData.available === "1" ? "#4CAF50" : "#ccc"} 
                    />
                    <Text style={[
                      styles.statusButtonText,
                      formData.available === "1" && styles.statusButtonTextActive
                    ]}>
                      {Strings[language].admin.bikes.available}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.statusButton,
                      formData.available === "0" && styles.statusButtonActive
                    ]}
                    onPress={() => setFormData({...formData, available: "0"})}
                  >
                    <Ionicons 
                      name="close-circle" 
                      size={20} 
                      color={formData.available === "0" ? "#f44336" : "#ccc"} 
                    />
                    <Text style={[
                      styles.statusButtonText,
                      formData.available === "0" && styles.statusButtonTextActive
                    ]}>
                      {Strings[language].admin.bikes.unavailable}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>
                  {Strings[language].admin.common.cancel}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleSaveBike}
              >
                <Text style={styles.saveButtonText}>
                  {Strings[language].admin.common.save}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  headerButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  refreshButton: {
    padding: 8,
    marginRight: 10,
  },
  addHeaderButton: {
    backgroundColor: "#2196F3",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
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
    paddingBottom: 30,
  },
  bikeCard: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  bikeIcon: {
    position: "relative",
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  unavailableBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#f44336",
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  unavailableText: {
    color: "white",
    fontSize: 8,
    fontWeight: "bold",
  },
  bikeInfo: {
    flex: 1,
  },
  bikeName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  bikeStation: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  bikeDetails: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 15,
  },
  detailText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  bikeDate: {
    fontSize: 11,
    color: "#999",
  },
  bikeActions: {
    flexDirection: "row",
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  editButton: {
    backgroundColor: "#E3F2FD",
  },
  deleteButton: {
    backgroundColor: "#FFEBEE",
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
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2196F3",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  formGroup: {
    marginBottom: 15,
  },
  formRow: {
    flexDirection: "row",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#333",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  pickerContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  stationOption: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    margin: 4,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  stationOptionActive: {
    backgroundColor: "#2196F3",
    borderColor: "#2196F3",
  },
  stationOptionText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  stationOptionTextActive: {
    color: "white",
  },
  sliderContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  percent: {
    marginLeft: 10,
    color: "#666",
    fontSize: 14,
  },
  statusContainer: {
    flexDirection: "row",
  },
  statusButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    backgroundColor: "#f5f5f5",
    marginHorizontal: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  statusButtonActive: {
    backgroundColor: "#f0f8ff",
    borderColor: "#2196F3",
  },
  statusButtonText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
    marginLeft: 5,
  },
  statusButtonTextActive: {
    color: "#2196F3",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 15,
    alignItems: "center",
    borderRadius: 8,
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: "#f5f5f5",
  },
  saveButton: {
    backgroundColor: "#2196F3",
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "bold",
    fontSize: 16,
  },
  saveButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});