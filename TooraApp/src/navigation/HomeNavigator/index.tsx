import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { FontAwesome5 } from "@expo/vector-icons";
import Home from "../../app/screens/Home";
import Profile from "../../app/screens/Profile";
import News from "../../app/screens/News";
import Payment from "../../app/screens/Payment";
import Help from "../../app/screens/Help";
import { Colors } from "../../app/constants";

const Tab = createBottomTabNavigator();

const HomeNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === "Home") {
            iconName = "home";
          } else if (route.name === "News") {
            iconName = "newspaper";
          } else if (route.name === "Payment") {
            iconName = "credit-card";
          } else if (route.name === "Help") {
            iconName = "question-circle";
          } else if (route.name === "Profile") {
            iconName = "user";
          }

          return <FontAwesome5 name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.medium,
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="News" component={News} />
      <Tab.Screen name="Payment" component={Payment} />
      <Tab.Screen name="Help" component={Help} />
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
};

export default HomeNavigator;