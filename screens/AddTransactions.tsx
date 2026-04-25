import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

interface Transaction {
  id: string;
  amount: number;
  description: string;
  category: string;
  type: "income" | "expense";
  date: string;
}

const AddTransactions: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState<boolean>(false);

  // Form state
  const [amount, setAmount] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [category, setCategory] = useState<string>("Other");
  const [type, setType] = useState<"income" | "expense">("expense");

  // Categories list
  const categories: string[] = [
    "Food",
    "Transport",
    "Shopping",
    "Entertainment",
    "Bills",
    "Salary",
    "Gift",
    "Other",
  ];

  // Category icons
  const getCategoryIcon = (cat: string): string => {
    const icons: { [key: string]: string } = {
      Food: "restaurant-outline",
      Transport: "car-outline",
      Shopping: "cart-outline",
      Entertainment: "tv-outline",
      Bills: "document-text-outline",
      Salary: "cash-outline",
      Gift: "gift-outline",
      Other: "ellipsis-horizontal-outline",
    };
    return icons[cat] || "ellipsis-horizontal-outline";
  };

  // Save transaction
  const handleSave = async (): Promise<void> => {
    // Validation
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }
    if (!description.trim()) {
      Alert.alert("Error", "Please enter a description");
      return;
    }

    setLoading(true);

    try {
      // Get existing transactions
      const stored = await AsyncStorage.getItem("spendwise_transactions");
      const transactions: Array<Transaction> = stored ? JSON.parse(stored) : [];

      // Create new transaction
      const newTransaction: Transaction = {
        id: Date.now().toString(),
        amount: parseFloat(amount),
        description: description.trim(),
        category: category,
        type: type,
        date: new Date().toISOString(),
      };

      // Save to list
      const updatedTransactions = [...transactions, newTransaction];
      await AsyncStorage.setItem(
        "spendwise_transactions",
        JSON.stringify(updatedTransactions)
      );

      Alert.alert("Success", "Transaction added!", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error("Error saving:", error);
      Alert.alert("Error", "Failed to save transaction");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Type Toggle */}
      <View style={styles.typeToggle}>
        <TouchableOpacity
          style={[
            styles.typeButton,
            type === "expense" && styles.typeButtonActiveExpense,
          ]}
          onPress={() => setType("expense")}
        >
          <Ionicons
            name="trending-down"
            size={20}
            color={type === "expense" ? "white" : "#DC2626"}
          />
          <Text
            style={[
              styles.typeText,
              type === "expense" && styles.typeTextActive,
            ]}
          >
            Expense
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.typeButton,
            type === "income" && styles.typeButtonActiveIncome,
          ]}
          onPress={() => setType("income")}
        >
          <Ionicons
            name="trending-up"
            size={20}
            color={type === "income" ? "white" : "#16A34A"}
          />
          <Text
            style={[
              styles.typeText,
              type === "income" && styles.typeTextActive,
            ]}
          >
            Income
          </Text>
        </TouchableOpacity>
      </View>

      {/* Amount Input */}
      <View style={styles.card}>
        <Text style={styles.label}>Amount</Text>
        <View style={styles.amountInputContainer}>
          <Text style={styles.currencySymbol}>₦</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0.00"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>

      {/* Description Input */}
      <View style={styles.card}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Grocery shopping"
          value={description}
          onChangeText={setDescription}
          placeholderTextColor="#9CA3AF"
        />
      </View>

      {/* Category Selection */}
      <View style={styles.card}>
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoriesGrid}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryItem,
                category === cat && styles.categoryItemActive,
              ]}
              onPress={() => setCategory(cat)}
            >
              <View
                style={[
                  styles.categoryIconContainer,
                  category === cat && styles.categoryIconActive,
                ]}
              >
                <Ionicons
                  name={getCategoryIcon(cat)}
                  size={22}
                  color={category === cat ? "white" : "#6B7280"}
                />
              </View>
              <Text
                style={[
                  styles.categoryText,
                  category === cat && styles.categoryTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Save Button */}
      <TouchableOpacity
        style={[styles.saveButton, loading && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={loading}
      >
        <Text style={styles.saveButtonText}>
          {loading ? "Saving..." : "Save Transaction"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    padding: 16,
  },
  typeToggle: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  typeButtonActiveExpense: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  typeButtonActiveIncome: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  typeText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6B7280",
  },
  typeTextActive: {
    color: "white",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 12,
  },
  amountInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  currencySymbol: {
    fontSize: 28,
    fontWeight: "600",
    color: "#1F2937",
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: "600",
    color: "#1F2937",
    paddingVertical: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: "#1F2937",
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  categoryItem: {
    alignItems: "center",
    width: "22%",
    paddingVertical: 8,
    borderRadius: 12,
  },
  categoryItemActive: {
    backgroundColor: "#10B981",
  },
  categoryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  categoryIconActive: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  categoryText: {
    fontSize: 11,
    color: "#6B7280",
  },
  categoryTextActive: {
    color: "white",
    fontWeight: "500",
  },
  saveButton: {
    backgroundColor: "#10B981",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 32,
  },
  saveButtonDisabled: {
    backgroundColor: "#9CA3AF",
  },
  saveButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default AddTransactions;