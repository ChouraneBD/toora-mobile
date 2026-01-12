import React, { createContext, useState, useContext, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';

interface PaymentHistoryItem {
  id: number;
  rental_id: number;
  amount: number;
  method: string;
  status: string;
  transaction_id: string;
  description: string;
  timestamp: string;
  created_at: string;
}

interface PaymentData {
  bikeTitle: string;
  bikeBattery: string;
  hourToRent: number;
  paymentSuccess: boolean;
  connectionSuccess: boolean;
  currentRentalId?: number;
}

interface PaymentContextType {
  paymentData: PaymentData;
  setPaymentData: (data: Partial<PaymentData>) => void;
  paymentHistory: PaymentHistoryItem[];
  addPaymentToHistory: (payment: Omit<PaymentHistoryItem, 'id'>) => Promise<void>;
  loadPaymentHistory: (userId: number) => Promise<void>;
  clearPaymentHistory: () => void;
  savePaymentHistory: () => Promise<void>;
}

const PaymentContext = createContext<PaymentContextType | undefined>(undefined);

export const PaymentProvider = ({ children }: { children: ReactNode }) => {
  const [paymentData, setPaymentDataState] = useState<PaymentData>({
    bikeTitle: "",
    bikeBattery: "",
    hourToRent: 0,
    paymentSuccess: false,
    connectionSuccess: false,
    currentRentalId: undefined
  });

  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([
    // Données par défaut pour démonstration
    {
      id: 1,
      rental_id: 1001,
      amount: 12.00,
      method: "credit_card",
      status: "completed",
      transaction_id: "TRX1001",
      description: "Location vélo V100-01",
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 2,
      rental_id: 1002,
      amount: 6.00,
      method: "credit_card",
      status: "completed",
      transaction_id: "TRX1002",
      description: "Location vélo V200-02",
      timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
    }
  ]);

  const setPaymentData = (data: Partial<PaymentData>) => {
    setPaymentDataState(prev => ({ ...prev, ...data }));
  };

  const addPaymentToHistory = async (payment: Omit<PaymentHistoryItem, 'id'>) => {
    const newPayment: PaymentHistoryItem = {
      ...payment,
      id: paymentHistory.length > 0 
        ? Math.max(...paymentHistory.map(p => p.id)) + 1 
        : 1,
      timestamp: payment.timestamp || new Date().toISOString(),
      created_at: payment.created_at || new Date().toISOString()
    };

    const updatedHistory = [newPayment, ...paymentHistory];
    setPaymentHistory(updatedHistory);
    
    // Sauvegarder dans SecureStore
    await savePaymentHistory();
    
    console.log(`💳 Paiement ajouté à l'historique: ${payment.description}`);
  };

  const loadPaymentHistory = async (userId: number) => {
    try {
      // Charger depuis SecureStore
      const storedHistory = await SecureStore.getItemAsync(`paymentHistory_${userId}`);
      if (storedHistory) {
        const parsedHistory = JSON.parse(storedHistory);
        setPaymentHistory(parsedHistory);
        console.log(`📋 ${parsedHistory.length} paiements chargés pour user ${userId}`);
      }
    } catch (error) {
      console.error('Erreur chargement historique paiements:', error);
    }
  };

  const savePaymentHistory = async () => {
    try {
      // Limiter à 50 derniers paiements
      const limitedHistory = paymentHistory.slice(0, 50);
      await SecureStore.setItemAsync('paymentHistory', JSON.stringify(limitedHistory));
    } catch (error) {
      console.error('Erreur sauvegarde historique paiements:', error);
    }
  };

  const clearPaymentHistory = () => {
    setPaymentHistory([]);
    SecureStore.deleteItemAsync('paymentHistory');
    console.log('🧹 Historique des paiements effacé');
  };

  return (
    <PaymentContext.Provider value={{
      paymentData,
      setPaymentData,
      paymentHistory,
      addPaymentToHistory,
      loadPaymentHistory,
      clearPaymentHistory,
      savePaymentHistory
    }}>
      {children}
    </PaymentContext.Provider>
  );
};

export const usePayment = () => {
  const context = useContext(PaymentContext);
  if (context === undefined) {
    throw new Error('usePayment doit être utilisé dans PaymentProvider');
  }
  return context;
};

export default PaymentContext;