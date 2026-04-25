import { Image, View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import React, { useState, useEffect } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";

import Dashboard from "../screens/Dashboard.tsx";
import Transactions from "../screens/Transactions.tsx";
import Budget from "../screens/Budget.tsx";
import AddTransactions from "../screens/AddTransactions.tsx";
import Reports from "../screens/Reports.tsx";

import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Biometric Lock Component (NO camera needed)
const BiometricLock = ({ children }: { children: React.ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    authenticate();
  }, []);

  const authenticate = async () => {
    setIsLoading(true);
    try {
      // Check if device has biometric hardware
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        // Fallback to device passcode if no biometrics
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: "Authenticate to access SpendWise",
          fallbackLabel: "Use Passcode",
          disableDeviceFallback: false,
        });
        setIsAuthenticated(result.success);
        setIsLoading(false);
        return;
      }

      // Check if biometrics are enrolled
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) {
        // No face/fingerprint enrolled, try passcode
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: "Authenticate to access SpendWise",
          fallbackLabel: "Use Passcode",
          disableDeviceFallback: false,
        });
        setIsAuthenticated(result.success);
        setIsLoading(false);
        return;
      }

      // Authenticate with Face ID / Fingerprint
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to access SpendWise",
        fallbackLabel: "Use Passcode",
        cancelLabel: "Cancel",
      });

      setIsAuthenticated(result.success);
    } catch (error) {
      console.error("Auth error:", error);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.lockContainer}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={styles.lockText}>Authenticating...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.lockContainer}>
        <Ionicons name="lock-closed" size={64} color="#EF4444" />
        <Text style={styles.lockTitle}>Access Denied</Text>
        <Text style={styles.lockMessage}>
          You need to authenticate with Face ID, Fingerprint, or Passcode to access SpendWise.
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={authenticate}>
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return <>{children}</>;
};

// Wrapped screens
const ProtectedDashboard = () => (
  <BiometricLock>
    <Dashboard />
  </BiometricLock>
);

const ProtectedTransactions = () => (
  <BiometricLock>
    <Transactions />
  </BiometricLock>
);

const ProtectedBudget = () => (
  <BiometricLock>
    <Budget />
  </BiometricLock>
);

const ProtectedReports = () => (
  <BiometricLock>
    <Reports />
  </BiometricLock>
);

// Tab Navigator
function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: "#10B981",
        tabBarInactiveTintColor: "rgb(101, 101, 101)",
        headerTitleAlign: "center",
        headerStyle: {
          backgroundColor: "#10B981",
        },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: {
          fontWeight: "bold",
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={ProtectedDashboard}
        options={{
          headerTitle: () => (
            <Image
              source={require("../assets/SpendWiseLogo(no BG).png")}
              style={{ width: 120, height: 100 }}
              resizeMode="contain"
            />
          ),
          tabBarIcon: ({ size, color }) => (
            <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="TransactionsTab"
        component={ProtectedTransactions}
        options={{
          title: "Transactions",
          tabBarIcon: ({ size, color }) => (
            <MaterialIcons name="format-list-bulleted" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="BudgetTab"
        component={ProtectedBudget}
        options={{
          title: "Budget",
          tabBarIcon: ({ size, color }) => (
            <Ionicons name="wallet-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ReportsTab"
        component={ProtectedReports}
        options={{
          title: "Analytics",
          tabBarIcon: ({ size, color }) => (
            <Ionicons name="stats-chart" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// Root Stack Navigator
export default function AppNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="MainTabs"
        component={TabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddTransaction"
        component={AddTransactions}
        options={{ title: "Add Transaction" }}
      />
      <Stack.Screen
        name="Reports"
        component={Reports}
        options={{ title: "Reports" }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  lockContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    padding: 32,
  },
  lockText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6B7280",
  },
  lockTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
    marginTop: 20,
    marginBottom: 8,
  },
  lockMessage: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: "#10B981",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});