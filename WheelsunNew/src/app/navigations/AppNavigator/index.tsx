import React, { useContext, useEffect, useState } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  MaterialCommunityIcons,
  Entypo,
  FontAwesome,
  MaterialIcons,
} from "@expo/vector-icons";
import Profile from "../../screens/Profile";
import News from "../../screens/News";
import HomeNavigator from "../HomeNavigator";
import Help from "../../screens/Help";
import { Strings } from "../../constants";
import GlobalContext from "../../contexts/GlobalContext";
import AdminNavigator from "../AdminNavigator/AdminNavigator";
import { checkAdminAccess } from "../../../services/api";

const Tab = createBottomTabNavigator();

const AppNavigator = () => {
  const { language, user } = useContext(GlobalContext);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingAdminCheck, setLoadingAdminCheck] = useState(true);

  useEffect(() => {
    const verifyAdminStatus = async () => {
      if (user) {
        try {
          // Vérifier si l'utilisateur a le rôle admin
          const adminCheck = await checkAdminAccess();
          setIsAdmin(adminCheck.isAdmin || false);
        } catch (error) {
          console.error("Erreur vérification admin:", error);
          setIsAdmin(false);
        } finally {
          setLoadingAdminCheck(false);
        }
      } else {
        setIsAdmin(false);
        setLoadingAdminCheck(false);
      }
    };

    verifyAdminStatus();
  }, [user]);

  // Si on vérifie encore le statut admin, ne pas afficher l'onglet admin
  if (loadingAdminCheck) {
    return (
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: "#007AFF",
          tabBarInactiveTintColor: "rgba(71, 84, 92, 0.7)",
          tabBarStyle: {
            display: "flex",
            paddingBottom: 5,
            paddingTop: 5,
            height: 60,
          },
          headerShown: false,
        }}
      >
        <Tab.Screen
          name={Strings[language].tabNavigator.homeTab}
          component={HomeNavigator}
          options={{
            tabBarIcon: ({ color, size }) => (
              <FontAwesome name="bicycle" color={color} size={size} />
            ),
            headerShown: false,
          }}
        />
        <Tab.Screen
          name={Strings[language].tabNavigator.newsTab}
          component={News}
          options={{
            tabBarIcon: ({ color, size }) => (
              <Entypo name="newsletter" size={size} color={color} />
            ),
            headerShown: true,
            headerTitle: Strings[language].headers.news,
          }}
        />
        <Tab.Screen
          name={Strings[language].tabNavigator.profileTab}
          component={Profile}
          options={{
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons name="account" color={color} size={size} />
            ),
            headerShown: true,
            headerTitle: Strings[language].headers.profile,
          }}
        />
        <Tab.Screen
          name={Strings[language].tabNavigator.helpTab}
          component={Help}
          options={{
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="information"
                color={color}
                size={size}
              />
            ),
            headerShown: true,
            headerTitle: Strings[language].headers.help,
          }}
        />
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: "#007AFF",
        tabBarInactiveTintColor: "rgba(71, 84, 92, 0.7)",
        tabBarStyle: {
          display: "flex",
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name={Strings[language].tabNavigator.homeTab}
        component={HomeNavigator}
        options={{
          tabBarIcon: ({ color, size }) => (
            <FontAwesome name="bicycle" color={color} size={size} />
          ),
          headerShown: false,
        }}
      />
      <Tab.Screen
        name={Strings[language].tabNavigator.newsTab}
        component={News}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Entypo name="newsletter" size={size} color={color} />
          ),
          headerShown: true,
          headerTitle: Strings[language].headers.news,
        }}
      />

      {/* Onglet Admin - seulement visible si l'utilisateur est admin */}
      {isAdmin && (
        <Tab.Screen
          name="Admin"
          component={AdminNavigator}
          options={{
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="admin-panel-settings" size={size} color={color} />
            ),
            headerShown: false,
            tabBarLabel: Strings[language]?.tabNavigator?.adminTab || "Admin",
            tabBarActiveTintColor: "#FF9800", // Orange pour distinguer l'admin
          }}
        />
      )}

      <Tab.Screen
        name={Strings[language].tabNavigator.profileTab}
        component={Profile}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account" color={color} size={size} />
          ),
          headerShown: true,
          headerTitle: Strings[language].headers.profile,
        }}
      />
      <Tab.Screen
        name={Strings[language].tabNavigator.helpTab}
        component={Help}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="information"
              color={color}
              size={size}
            />
          ),
          headerShown: true,
          headerTitle: Strings[language].headers.help,
        }}
      />
    </Tab.Navigator>
  );
};

export default AppNavigator;