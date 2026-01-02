import React, { useContext } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AuthNavigator from "./AuthNavigator";
import GlobalContext from "../app/contexts/GlobalContext";
import AdminNavigator from "../app/navigations/AdminNavigator/AdminNavigator";

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
  const { userToken, isLoading, user } = useContext(GlobalContext);

  if (isLoading) {
    return null; // Écran de chargement
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!userToken ? (
          // Non connecté
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : user?.role === 'admin' ? (
          // Admin connecté
          <Stack.Screen name="Admin" component={AdminNavigator} />
        ) : (
          // Utilisateur normal connecté
          <Stack.Screen name="Main" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;