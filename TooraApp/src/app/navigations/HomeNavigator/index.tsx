import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Home from "../../screens/Home";
import Payment from "../../screens/Payment";
import PaymentSuccess from "../../screens/PaymentSuccess";

const Stack = createNativeStackNavigator();
const HomeNavigator = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="Home"
      component={Home}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="Payment"
      component={Payment}
      options={{ headerShown: false }}
    />
    <Stack.Screen 
  name="PaymentSuccess" 
  component={PaymentSuccess} 
  options={{ headerShown: false }}
/>
  </Stack.Navigator>
);

export default HomeNavigator;
