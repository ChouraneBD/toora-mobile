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
import { getAdminUsers, updateAdminUser, deleteAdminUser } from "../../../services/api";

export default function AdminUsers({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "user",
  });

  const { language } = useContext(GlobalContext);

  const loadUsers = async (pageNum = 1, refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else if (pageNum === 1) setLoading(true);

      const result = await getAdminUsers(pageNum);
      
      if (result.success) {
        if (pageNum === 1 || refresh) {
          setUsers(result.users);
        } else {
          setUsers([...users, ...result.users]);
        }
        setFilteredUsers(result.users);
        setTotalPages(result.pagination?.pages || 1);
        setPage(pageNum);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || Strings[language].admin.users.error
        );
      }
    } catch (error) {
      console.error("Erreur chargement users:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].admin.users.error
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user =>
        user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.phone?.includes(searchQuery)
      );
      setFilteredUsers(filtered);
    }
  }, [searchQuery, users]);

  const onRefresh = () => {
    loadUsers(1, true);
  };

  const handleEditUser = (user: any) => {
    setSelectedUser(user);
    setEditForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "user",
    });
    setModalVisible(true);
  };

  const handleDeleteUser = (user: any) => {
    Alert.alert(
      Strings[language].admin.users.deleteConfirm,
      Strings[language].admin.users.deleteMessage,
      [
        { text: Strings[language].admin.common.cancel, style: "cancel" },
        {
          text: Strings[language].admin.common.confirm,
          style: "destructive",
          onPress: () => confirmDeleteUser(user.id),
        },
      ]
    );
  };

  const confirmDeleteUser = async (userId: number) => {
    try {
      const result = await deleteAdminUser(userId);
      if (result.success) {
        Alert.alert(
          Strings[language].admin.common.success,
          Strings[language].admin.users.deleteSuccess
        );
        loadUsers(1, true);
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

  const handleSaveEdit = async () => {
    if (!selectedUser) return;

    if (!editForm.name.trim() || !editForm.email.trim()) {
      Alert.alert(
        Strings[language].admin.common.error,
        Strings[language].validationMessages.allFieldsRequired
      );
      return;
    }

    try {
      const result = await updateAdminUser(selectedUser.id, editForm);
      if (result.success) {
        Alert.alert(
          Strings[language].admin.common.success,
          Strings[language].admin.users.updateSuccess
        );
        setModalVisible(false);
        loadUsers(1, true);
      } else {
        Alert.alert(
          Strings[language].admin.common.error,
          result.message || "Erreur lors de la modification"
        );
      }
    } catch (error) {
      console.error("Erreur modification:", error);
      Alert.alert(
        Strings[language].admin.common.error,
        "Erreur lors de la modification"
      );
    }
  };

  const renderUserItem = ({ item }: { item: any }) => (
    <View style={styles.userCard}>
      <View style={styles.userAvatar}>
        <MaterialCommunityIcons 
          name="account" 
          size={40} 
          color={item.role === 'admin' ? "#FF9800" : "#2196F3"} 
        />
        {item.role === 'admin' && (
          <View style={styles.adminBadge}>
            <FontAwesome5 name="crown" size={10} color="white" />
          </View>
        )}
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name}</Text>
        <Text style={styles.userEmail}>{item.email}</Text>
        <View style={styles.userDetails}>
          {item.phone && (
            <Text style={styles.userPhone}>{item.phone}</Text>
          )}
          <Text style={[styles.userRole, { 
            color: item.role === 'admin' ? "#FF9800" : "#666" 
          }]}>
            {item.role === 'admin' 
              ? Strings[language].admin.users.admin 
              : Strings[language].admin.users.user}
          </Text>
        </View>
        <Text style={styles.userDate}>
          {Strings[language].admin.users.joined}:{" "}
          {new Date(item.created_at).toLocaleDateString()}
        </Text>
      </View>
      <View style={styles.userActions}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.editButton]}
          onPress={() => handleEditUser(item)}
        >
          <MaterialIcons name="edit" size={20} color="#2196F3" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteUser(item)}
        >
          <MaterialIcons name="delete" size={20} color="#f44336" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="people" size={80} color="#ddd" />
      <Text style={styles.emptyText}>
        {Strings[language].admin.users.noUsers}
      </Text>
      <TouchableOpacity 
        style={styles.retryButton}
        onPress={() => loadUsers(1, true)}
      >
        <Text style={styles.retryText}>
          {Strings[language].admin.common.refresh}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && users.length === 0) {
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
            {Strings[language].admin.users.title}
          </Text>
          <Text style={styles.subtitle}>
            {users.length} {Strings[language].admin.common.total}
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

      {/* Barre de recherche */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder={Strings[language].admin.users.search}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#999"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {/* Liste des utilisateurs */}
      <FlatList
        data={filteredUsers}
        renderItem={renderUserItem}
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
            loadUsers(page + 1);
          }
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          page < totalPages ? (
            <ActivityIndicator size="small" color="#FF9800" style={{ marginVertical: 20 }} />
          ) : null
        }
      />

      {/* Modal d'édition */}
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
                {Strings[language].admin.users.editUser}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>{Strings[language].admin.users.name}</Text>
              <TextInput
                style={styles.input}
                value={editForm.name}
                onChangeText={(text) => setEditForm({...editForm, name: text})}
                placeholder="Nom complet"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>{Strings[language].admin.users.email}</Text>
              <TextInput
                style={styles.input}
                value={editForm.email}
                onChangeText={(text) => setEditForm({...editForm, email: text})}
                placeholder="email@exemple.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>{Strings[language].admin.users.phone}</Text>
              <TextInput
                style={styles.input}
                value={editForm.phone}
                onChangeText={(text) => setEditForm({...editForm, phone: text})}
                placeholder="+212 6 XX XX XX XX"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>{Strings[language].admin.users.role}</Text>
              <View style={styles.roleContainer}>
                <TouchableOpacity
                  style={[
                    styles.roleButton,
                    editForm.role === 'user' && styles.roleButtonActive
                  ]}
                  onPress={() => setEditForm({...editForm, role: 'user'})}
                >
                  <Text style={[
                    styles.roleText,
                    editForm.role === 'user' && styles.roleTextActive
                  ]}>
                    {Strings[language].admin.users.user}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.roleButton,
                    editForm.role === 'admin' && styles.roleButtonActive
                  ]}
                  onPress={() => setEditForm({...editForm, role: 'admin'})}
                >
                  <Text style={[
                    styles.roleText,
                    editForm.role === 'admin' && styles.roleTextActive
                  ]}>
                    {Strings[language].admin.users.admin}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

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
                onPress={handleSaveEdit}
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
  refreshButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    margin: 15,
    paddingHorizontal: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: "#333",
  },
  listContent: {
    padding: 15,
    paddingBottom: 30,
  },
  userCard: {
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
  userAvatar: {
    position: "relative",
    marginRight: 15,
  },
  adminBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#FF9800",
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  userDetails: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  userPhone: {
    fontSize: 12,
    color: "#888",
    marginRight: 10,
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  userRole: {
    fontSize: 12,
    fontWeight: "600",
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  userDate: {
    fontSize: 11,
    color: "#999",
  },
  userActions: {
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
    marginBottom: 20,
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
  roleContainer: {
    flexDirection: "row",
  },
  roleButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    marginHorizontal: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  roleButtonActive: {
    backgroundColor: "#2196F3",
    borderColor: "#2196F3",
  },
  roleText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  roleTextActive: {
    color: "white",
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