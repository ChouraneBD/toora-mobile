import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";

// Import des écrans Admin
import AdminDashboardScreen from "../../screens/admin/AdminDashboard";
import AdminUsersScreen from "../../screens/admin/AdminUsers";
import AdminStationsScreen from "../../screens/admin/AdminStations";
import AdminBikesScreen from "../../screens/admin/AdminBikes";
import AdminRentalsScreen from "../../screens/admin/AdminRentals";

import AdminSettingsScreen from "../../screens/admin/AdminSettings";

const Tab = createBottomTabNavigator();

function AdminTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          let IconComponent = Ionicons;

          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'speedometer' : 'speedometer-outline';
              IconComponent = Ionicons;
              break;
            case 'Users':
              iconName = focused ? 'people' : 'people-outline';
              IconComponent = Ionicons;
              break;
            case 'Stations':
              iconName = focused ? 'location' : 'location-outline';
              IconComponent = Ionicons;
              break;
            case 'Bikes':
              iconName = 'bicycle';
              IconComponent = FontAwesome5;
              break;
            case 'Rentals':
              iconName = focused ? 'receipt' : 'receipt-outline';
              IconComponent = Ionicons;
              break;
            case 'Payments':
              iconName = focused ? 'cash' : 'cash-outline';
              IconComponent = Ionicons;
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              IconComponent = Ionicons;
              break;
          }

          return <IconComponent name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={AdminDashboardScreen} />
      <Tab.Screen name="Users" component={AdminUsersScreen} />
      <Tab.Screen name="Stations" component={AdminStationsScreen} />
      <Tab.Screen name="Bikes" component={AdminBikesScreen} />
      <Tab.Screen name="Rentals" component={AdminRentalsScreen} />
      <Tab.Screen name="Settings" component={AdminSettingsScreen} />
    </Tab.Navigator>
  );
}

const Stack = createNativeStackNavigator();

const AdminNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="AdminMain" 
        component={AdminTabNavigator}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

export default AdminNavigator;