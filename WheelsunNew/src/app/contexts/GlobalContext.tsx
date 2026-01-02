// src/app/contexts/GlobalContext.tsx
import React, { createContext, useState, ReactNode, useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import { Alert } from "react-native";

// Utilisez l'API que vous avez déjà créée
import { loginUser } from "../../services/api";

export type UserType = {
  id: number;
  email: string;
  name: string;
  phone?: string;
  role: 'user' | 'admin';
  created_at?: string;
};

export type GlobalContextType = {
  language: string;
  user: UserType | null;
  userToken: string | null;
  isLoading: boolean;
  setLanguage: (lang: string) => void;
  setUser: (user: UserType | null) => void;
  setUserToken: (token: string | null) => void;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUserProfile: (userData: Partial<UserType>) => Promise<void>;
};

const GlobalContext = createContext<GlobalContextType>({
  language: "fr",
  user: null,
  userToken: null,
  isLoading: true,
  setLanguage: () => {},
  setUser: () => {},
  setUserToken: () => {},
  login: async () => false,
  logout: async () => {},
  updateUserProfile: async () => {},
});

export const GlobalProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState("fr");
  const [user, setUser] = useState<UserType | null>(null);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userTokenData = await SecureStore.getItemAsync("userToken");
      const userData = await SecureStore.getItemAsync("userData");

      if (userTokenData) {
        const parsedToken = JSON.parse(userTokenData);
        setUserToken(parsedToken.token || parsedToken); // Supporte les deux formats
      }

      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      }
    } catch (error) {
      console.error("Erreur chargement utilisateur:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Fonction de connexion
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      
      // Utilisez votre fonction loginUser existante
      const result = await loginUser(email, password);
      
      if (result.success && result.token && result.user) {
        // Stocker le token et les données utilisateur
        await SecureStore.setItemAsync("userToken", JSON.stringify({
          token: result.token,
          ...result.user
        }));
        await SecureStore.setItemAsync("userData", JSON.stringify(result.user));
        
        // Mettre à jour le state
        setUserToken(result.token);
        setUser(result.user);
        
        return true;
      } else {
        Alert.alert(
          "Erreur",
          result.message || "Échec de la connexion"
        );
        return false;
      }
    } catch (error: any) {
      console.error("Erreur de connexion:", error);
      Alert.alert(
        "Erreur",
        error.message || "Erreur de connexion"
      );
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Fonction de déconnexion
  const logout = async () => {
    try {
      setIsLoading(true);
      
      // Supprimer les données de stockage
      await SecureStore.deleteItemAsync("userToken");
      await SecureStore.deleteItemAsync("userData");
      
      // Réinitialiser le state
      setUserToken(null);
      setUser(null);
    } catch (error) {
      console.error("Erreur déconnexion:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Mettre à jour le profil utilisateur
  const updateUserProfile = async (userData: Partial<UserType>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      await SecureStore.setItemAsync("userData", JSON.stringify(updatedUser));
    }
  };

  const updateLanguage = (lang: string) => {
    setLanguage(lang);
  };

  const updateUser = (newUser: UserType | null) => {
    setUser(newUser);
  };

  const updateUserToken = (newToken: string | null) => {
    setUserToken(newToken);
  };

  return (
    <GlobalContext.Provider
      value={{
        language,
        user,
        userToken,
        isLoading,
        setLanguage: updateLanguage,
        setUser: updateUser,
        setUserToken: updateUserToken,
        login,
        logout,
        updateUserProfile,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};

export default GlobalContext;