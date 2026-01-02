import React, { useState } from "react";
import { View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import AuthNavigator from "./src/navigation/AuthNavigator";
import myTheme from "./src/navigation/navigationTheme";
import * as SecureStore from "expo-secure-store";
import * as SplashScreen from 'expo-splash-screen';

// Import des contextes CORRIGÉS (vérifiez les chemins)
import { GlobalProvider } from "./src/app/contexts/GlobalContext";
import { PaymentProvider } from "./src/app/contexts/PaymentContext";
import AppLoading from "expo-app-loading";
import Walkthrough from "./src/app/screens/Walkthrough";

// Empêcher l'écran de démarrage de se fermer automatiquement
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [walkthrough, setWalkthrough] = useState(true);

  const restoreToken = async () => {
    try {
      // Simple délai pour l'écran de chargement
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Cacher l'écran de démarrage
      await SplashScreen.hideAsync();
    } catch (e) {
      console.log("Erreur restoreToken:", e);
    }
  };

  if (!isReady) {
    return (
      <AppLoading
        startAsync={restoreToken}
        onFinish={() => setIsReady(true)}
        onError={(err) => console.log(err)}
      />
    );
  }

  return (
    <GlobalProvider>
      <PaymentProvider> {/* AJOUTEZ PaymentProvider ici */}
        {walkthrough && (
          <Walkthrough
            onPress={() => setWalkthrough(false)}
            onSkip={() => setWalkthrough(false)}
          />
        )}
        {!walkthrough && (
          <NavigationContainer theme={myTheme}>
            <AuthNavigator />
          </NavigationContainer>
        )}
      </PaymentProvider> {/* FERMEZ PaymentProvider ici */}
    </GlobalProvider>
  );
}