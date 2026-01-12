import React, { useContext, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Dimensions,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Colors, Strings } from "../constants";
import { useKeyboard } from "@react-native-community/hooks";
import * as SecureStore from "expo-secure-store";

import Button from "../components/Button";
import Header from "../components/Header";
import Input from "../components/Input";
import Spinner from "../components/Spinner";
import ErrorMessage from "../components/ErrorMessage";
import GlobalContext from "../contexts/GlobalContext";

// Import API avec détection automatique
import { registerUser } from "../../services/api";

const height = Dimensions.get("window").height;

export default function SignUp({ navigation }: any) {
  const keyboard = useKeyboard();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { language, setUser, setUserToken } = useContext(GlobalContext);

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setPhone("");
  };

  const storeUser = async () => {
    console.log("🔄 Début inscription...");
    
    if (!name || !email || !password) {
      setError(Strings[language].validationMessages.allFieldsRequired);
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Utilise l'API avec détection automatique
      const result = await registerUser({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: password,
        phone: phone.trim() || null
      });

      if (result.success) {
        console.log("✅ Inscription réussie! User:", result.user);

        // Sauvegarder
        const userToken = {
          token: result.token,
          user: result.user,
          timestamp: new Date().toISOString()
        };

        await SecureStore.setItemAsync("userToken", JSON.stringify(userToken));
        await SecureStore.setItemAsync("userData", JSON.stringify(result.user));

        // Mettre à jour contexte
        if (setUser) setUser(result.user);
        if (setUserToken) setUserToken(userToken);

        Alert.alert(
          "🎉 Succès !",
          `Bienvenue ${result.user.name} !`,
          [
            {
              text: "Continuer",
              onPress: () => {
                console.log("Inscription terminée");
              },
            },
          ]
        );

        resetForm();
        
      } else {
        setError(result.message || "Échec de l'inscription");
      }
      
    } catch (error: any) {
      console.error("❌ Erreur inscription:", error.message);
      setError("Erreur lors de l'inscription");
      
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Spinner visible={loading} />
      <TouchableWithoutFeedback
        onPress={() => {
          if (keyboard.keyboardShown) Keyboard.dismiss();
        }}
      >
        <KeyboardAvoidingView style={styles.container}>
          <View style={styles.top}>
            <Header title={Strings[language].headers.signUp} />
            <View style={styles.formContainer}>
              <ErrorMessage message={error} />
              
              <Input
                label={Strings[language].screens.signUp.labelName}
                value={name}
                onChangeText={(text) => setName(text)}
                onFocus={() => setError("")}
                placeholder="Votre nom complet"
              />
              
              <Input
                label={Strings[language].screens.signUp.labelEmail}
                value={email}
                keyboardType="email-address"
                autoCapitalize="none"
                onChangeText={(text) => setEmail(text)}
                onFocus={() => setError("")}
                placeholder="exemple@email.com"
              />
              
              <Input
                label="Téléphone (optionnel)"
                value={phone}
                keyboardType="phone-pad"
                onChangeText={(text) => setPhone(text)}
                onFocus={() => setError("")}
                placeholder="+212 6 XX XX XX XX"
              />
              
              <Input
                label={Strings[language].screens.signUp.labelPassword}
                value={password}
                isPassword={true}
                onChangeText={(text) => setPassword(text)}
                onFocus={() => setError("")}
                placeholder="Minimum 6 caractères"
              />
              
              <Button
                text={Strings[language].screens.signUp.signUpButton}
                containerStyle={styles.button}
                onPress={storeUser}
              />
            </View>
          </View>

          <View style={styles.bottom}>
            <View style={styles.bottomText}>
              <Text style={styles.text}>
                {Strings[language].screens.signUp.signInText}{" "}
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate("SignIn")}>
                <Text style={styles.link}>
                  {Strings[language].screens.signUp.signInLink}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    height: height,
    paddingHorizontal: 40,
    paddingBottom: 40,
  },
  top: {
    flex: 1.5,
  },
  bottom: {
    flex: 1,
    justifyContent: "flex-end",
  },
  formContainer: {
    flex: 1,
    justifyContent: "center",
  },
  button: {
    marginTop: 20,
  },
  bottomText: {
    flexDirection: "row",
    justifyContent: "center",
  },
  text: {
    color: "#97ADB6",
    fontSize: 15,
  },
  link: {
    color: Colors.primary,
    textDecorationLine: "underline",
    fontSize: 15,
  },
});