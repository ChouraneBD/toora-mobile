import React, { useContext } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { View, ActivityIndicator } from "react-native";
import SignIn from "../../app/screens/SignIn";
import SignUp from "../../app/screens/SignUp";
import HomeNavigator from "../HomeNavigator";
import Payment from "../../app/screens/Payment"; // IMPORT AJOUTÉ
import PaymentSuccess from "../../app/screens/PaymentSuccess"; // IMPORT AJOUTÉ
import GlobalContext from "../../app/contexts/GlobalContext";
import AdminNavigator from "../AdminNavigator"; // Ajout pour interface admin

const Stack = createNativeStackNavigator();

const AuthNavigator = () => {
  const { userToken, isLoading } = useContext(GlobalContext);

  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        backgroundColor: '#fff'
      }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {userToken ? (
        <>
          <Stack.Screen name="MainApp" component={HomeNavigator} />
          {/* ÉCRANS DE PAIEMENT - AJOUTÉS ICI */}
          <Stack.Screen 
            name="Payment" 
            component={Payment}
            options={{
              headerShown: true,
              title: "Paiement",
              headerStyle: {
                backgroundColor: "#ffffff",
              },
              headerTintColor: "#333333",
              headerTitleStyle: {
                fontWeight: "bold",
              },
            }}
          />
          <Stack.Screen 
            name="PaymentSuccess" 
            component={PaymentSuccess}
            options={{
              headerShown: false, // Pas de header pour la page de succès
            }}
          />
          {/* Interface admin accessible depuis le stack principal */}
          <Stack.Screen
            name="AdminInterface"
            component={AdminNavigator}
            options={{ headerShown: false }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="SignIn" component={SignIn} />
          <Stack.Screen name="SignUp" component={SignUp} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AuthNavigator;