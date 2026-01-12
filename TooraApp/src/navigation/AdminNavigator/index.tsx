import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons, FontAwesome5, MaterialIcons } from "@expo/vector-icons";

// Import des écrans Admin
import AdminDashboardScreen from "../../app/screens/admin/AdminDashboard";
import AdminUsersScreen from "../../app/screens/admin/AdminUsers";
import AdminStationsScreen from "../../app/screens/admin/AdminStations";
import AdminBikesScreen from "../../app/screens/admin/AdminBikes";
import AdminRentalsScreen from "../../app/screens/admin/AdminRentals";
import AdminSettingsScreen from "../../app/screens/admin/AdminSettings";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Tab Navigator pour l'admin
function AdminTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          let IconComponent = Ionicons;

          switch (route.name) {
            case 'AdminDashboard':
              iconName = focused ? 'speedometer' : 'speedometer-outline';
              IconComponent = Ionicons;
              break;
            case 'AdminUsers':
              iconName = focused ? 'people' : 'people-outline';
              IconComponent = Ionicons;
              break;
            case 'AdminStations':
              iconName = focused ? 'location' : 'location-outline';
              IconComponent = Ionicons;
              break;
            case 'AdminBikes':
              iconName = 'bicycle';
              IconComponent = FontAwesome5;
              break;
            case 'AdminRentals':
              iconName = focused ? 'receipt' : 'receipt-outline';
              IconComponent = Ionicons;
              break;
            case 'AdminSettings':
              iconName = focused ? 'settings' : 'settings-outline';
              IconComponent = Ionicons;
              break;
            case 'AdminSettings':
              iconName = focused ? 'settings' : 'settings-outline';
              IconComponent = Ionicons;
              break;
            default:
              iconName = 'help-circle-outline';
          }

          return <IconComponent name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="AdminDashboard" 
        component={AdminDashboardScreen} 
        options={{ title: 'Tableau de bord' }}
      />
      <Tab.Screen 
        name="AdminUsers" 
        component={AdminUsersScreen} 
        options={{ title: 'Utilisateurs' }}
      />
      <Tab.Screen 
        name="AdminStations" 
        component={AdminStationsScreen} 
        options={{ title: 'Stations' }}
      />
      <Tab.Screen 
        name="AdminBikes" 
        component={AdminBikesScreen} 
        options={{ title: 'Vélos' }}
      />
      <Tab.Screen 
        name="AdminRentals" 
        component={AdminRentalsScreen} 
        options={{ title: 'Locations' }}
      />
      <Tab.Screen 
        name="AdminSettings" 
        component={AdminSettingsScreen} 
        options={{ title: 'Paramètres' }}
      />
    </Tab.Navigator>
  );
}

// Stack Navigator pour l'admin (permet d'ajouter des modals ou détails)
const AdminNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="AdminMain" 
        component={AdminTabNavigator} 
        options={{ headerShown: false }}
      />
      {/* Vous pouvez ajouter des écrans supplémentaires ici pour les détails */}
    </Stack.Navigator>
  );
};

export default AdminNavigator;