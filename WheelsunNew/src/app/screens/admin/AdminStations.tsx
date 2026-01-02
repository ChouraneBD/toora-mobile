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
  SafeAreaView,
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
  getAdminStations, 
  createAdminStation, 
  updateAdminStation, 
  deleteAdminStation 
} from "../../../services/api";

export default function AdminStations({ navigation, route }: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stations, setStations] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedStation, setSelectedStation] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    latitude: "",
    longitude: "",
    capacity: "10",
  });

  const { language } = useContext(GlobalContext);
  const action = route.params?.action;

  useEffect(() => {
    if (action === 'add') {
      handleAddStation();
    }
  }, [action]);

  const loadStations = async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      const result = await getAdminStations();
      
      if (result.success) {
        setStations(result.stations || []);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || "Erreur de chargement"
        );
      }
    } catch (error) {
      console.error("Erreur chargement stations:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.stations.error
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStations();
  }, []);

  const onRefresh = () => {
    loadStations(true);
  };

  const handleAddStation = () => {
    setIsEditMode(false);
    setSelectedStation(null);
    setFormData({
      name: "",
      address: "",
      latitude: "",
      longitude: "",
      capacity: "10",
    });
    setModalVisible(true);
  };

  const handleEditStation = (station: any) => {
    setIsEditMode(true);
    setSelectedStation(station);
    setFormData({
      name: station.name || "",
      address: station.address || "",
      latitude: station.latitude?.toString() || "",
      longitude: station.longitude?.toString() || "",
      capacity: station.capacity?.toString() || "10",
    });
    setModalVisible(true);
  };

  const handleDeleteStation = (station: any) => {
    Alert.alert(
      Strings[language].admin.stations.deleteConfirm,
      Strings[language].admin.stations.deleteMessage,
      [
        { text: Strings[language].admin.common.cancel, style: "cancel" },
        {
          text: Strings[language].admin.common.confirm,
          style: "destructive",
          onPress: () => confirmDeleteStation(station.id),
        },
      ]
    );
  };

  const confirmDeleteStation = async (stationId: number) => {
    try {
      const result = await deleteAdminStation(stationId);
      if (result.success) {
        Alert.alert(
          Strings[language].admin.common.success,
          "Station supprimée avec succès"
        );
        loadStations(true);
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
        Strings[language].admin.stations.form.nameRequired
      );
      return false;
    }
    if (!formData.latitude.trim()) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.stations.form.latitudeRequired
      );
      return false;
    }
    if (!formData.longitude.trim()) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.stations.form.longitudeRequired
      );
      return false;
    }
    if (!formData.capacity.trim() || parseInt(formData.capacity) <= 0) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.stations.form.capacityRequired
      );
      return false;
    }
    return true;
  };

  const handleSaveStation = async () => {
    if (!validateForm()) return;

    try {
      const stationData = {
        name: formData.name.trim(),
        address: formData.address.trim() || null,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        capacity: parseInt(formData.capacity),
      };

      let result;
      if (isEditMode && selectedStation) {
        result = await updateAdminStation(selectedStation.id, stationData);
      } else {
        result = await createAdminStation(stationData);
      }

      if (result.success) {
        Alert.alert(
          Strings[language].admin.common.success,
          isEditMode ? "Station modifiée avec succès" : "Station créée avec succès"
        );
        setModalVisible(false);
        loadStations(true);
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

  // Fonction pour formater les coordonnées
  const formatCoordinate = (coord: any): string => {
    if (coord === null || coord === undefined || coord === "") {
      return "N/A";
    }
    
    const num = parseFloat(coord);
    if (isNaN(num)) {
      return "N/A";
    }
    
    return num.toString();
  };

  const renderStationItem = ({ item }: { item: any }) => (
    <View style={styles.stationCard}>
      <View style={styles.stationIcon}>
        <MaterialCommunityIcons name="bike" size={30} color="#2196F3" />
      </View>
      <View style={styles.stationInfo}>
        <Text style={styles.stationName}>{item.name || `Station ${item.id}`}</Text>
        {item.address && (
          <Text style={styles.stationAddress}>{item.address}</Text>
        )}
        <View style={styles.stationDetails}>
          <View style={styles.coordinateRow}>
            <View style={styles.coordinateItem}>
              <MaterialIcons name="location-on" size={14} color="#666" />
              <Text style={styles.coordinateLabel}>Lat:</Text>
              <Text style={styles.coordinateValue}>{formatCoordinate(item.latitude)}</Text>
            </View>
            <View style={styles.coordinateItem}>
              <MaterialIcons name="location-on" size={14} color="#666" />
              <Text style={styles.coordinateLabel}>Lon:</Text>
              <Text style={styles.coordinateValue}>{formatCoordinate(item.longitude)}</Text>
            </View>
          </View>
          <View style={styles.capacityRow}>
            <Ionicons name="bicycle" size={14} color="#666" />
            <Text style={styles.capacityText}>
              Capacité: {item.capacity || 10}
            </Text>
          </View>
        </View>
        <Text style={styles.stationDate}>
          {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'N/A'}
        </Text>
      </View>
      <View style={styles.stationActions}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.editButton]}
          onPress={() => handleEditStation(item)}
        >
          <MaterialIcons name="edit" size={20} color="#2196F3" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteStation(item)}
        >
          <MaterialIcons name="delete" size={20} color="#f44336" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialCommunityIcons name="map-marker-off" size={80} color="#ddd" />
      <Text style={styles.emptyText}>
        {Strings[language].admin.stations.noStations}
      </Text>
      <TouchableOpacity 
        style={styles.addButton}
        onPress={handleAddStation}
      >
        <Ionicons name="add" size={20} color="white" />
        <Text style={styles.addButtonText}>
          {Strings[language].admin.stations.add}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && stations.length === 0) {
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
    <SafeAreaView style={styles.container}>
      {/* En-tête */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            {Strings[language].admin.stations.title}
          </Text>
          <Text style={styles.subtitle}>
            {stations.length} {Strings[language].admin.common.total}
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
            onPress={handleAddStation}
          >
            <Ionicons name="add" size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Liste des stations */}
      <FlatList
        data={stations}
        renderItem={renderStationItem}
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
                  ? Strings[language].admin.stations.edit
                  : Strings[language].admin.stations.add}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Nom de la station *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.name}
                  onChangeText={(text) => setFormData({...formData, name: text})}
                  placeholder="Ex: ST-WS100"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Adresse</Text>
                <TextInput
                  style={styles.input}
                  value={formData.address}
                  onChangeText={(text) => setFormData({...formData, address: text})}
                  placeholder="Ex: Centre-ville Casablanca"
                  multiline
                />
              </View>

              <View style={styles.coordinatesRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
                  <Text style={styles.label}>Latitude *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.latitude}
                    onChangeText={(text) => setFormData({...formData, latitude: text})}
                    placeholder="33.5731"
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Longitude *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.longitude}
                    onChangeText={(text) => setFormData({...formData, longitude: text})}
                    placeholder="-7.5898"
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Capacité (nombre de vélos) *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.capacity}
                  onChangeText={(text) => setFormData({...formData, capacity: text})}
                  placeholder="10"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.example}>
                <Text style={styles.exampleTitle}>Exemple de coordonnées Casablanca:</Text>
                <Text style={styles.exampleText}>• Latitude: 33.5731</Text>
                <Text style={styles.exampleText}>• Longitude: -7.5898</Text>
                <Text style={styles.exampleSubtext}>
                  Les coordonnées doivent être des nombres décimaux
                </Text>
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>
                  Annuler
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleSaveStation}
              >
                <Text style={styles.saveButtonText}>
                  {isEditMode ? "Modifier" : "Ajouter"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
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
  listContent: {
    padding: 15,
    paddingBottom: 30,
  },
  stationCard: {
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
  stationIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#E3F2FD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  stationInfo: {
    flex: 1,
  },
  stationName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  stationAddress: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  stationDetails: {
    marginBottom: 5,
  },
  coordinateRow: {
    flexDirection: "row",
    marginBottom: 6,
  },
  coordinateItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 15,
  },
  coordinateLabel: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
    marginRight: 2,
    fontWeight: "500",
  },
  coordinateValue: {
    fontSize: 12,
    color: "#333",
    fontWeight: "600",
  },
  capacityRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  capacityText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
  },
  stationDate: {
    fontSize: 11,
    color: "#999",
    marginTop: 4,
  },
  stationActions: {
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
  coordinatesRow: {
    flexDirection: "row",
  },
  example: {
    backgroundColor: "#f0f8ff",
    borderRadius: 8,
    padding: 15,
    marginTop: 10,
    marginBottom: 20,
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#2196F3",
    marginBottom: 8,
  },
  exampleText: {
    fontSize: 13,
    color: "#2196F3",
    marginBottom: 2,
  },
  exampleSubtext: {
    fontSize: 12,
    color: "#666",
    marginTop: 6,
    fontStyle: "italic",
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