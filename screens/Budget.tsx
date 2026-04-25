import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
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

interface Budget {
  category: string;
  limit: number;
  spent: number;
}

const Budget: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [budgetLimit, setBudgetLimit] = useState("");

  // Categories for budgeting
  const expenseCategories = [
    "Food",
    "Transport",
    "Shopping",
    "Entertainment",
    "Bills",
    "Other",
  ];

  // Load data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      // Load transactions
      const storedTransactions = await AsyncStorage.getItem("spendwise_transactions");
      if (storedTransactions) {
        const parsed = JSON.parse(storedTransactions);
        setTransactions(parsed);
      }

      // Load budgets
      const storedBudgets = await AsyncStorage.getItem("spendwise_budgets");
      if (storedBudgets) {
        const parsed = JSON.parse(storedBudgets);
        setBudgets(parsed);
      } else {
        // Initialize empty budgets for expense categories
        const initialBudgets: Budget[] = expenseCategories.map((cat) => ({
          category: cat,
          limit: 0,
          spent: 0,
        }));
        setBudgets(initialBudgets);
        await AsyncStorage.setItem("spendwise_budgets", JSON.stringify(initialBudgets));
      }
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  // Update spent amounts when transactions change
  useEffect(() => {
    if (budgets.length === 0) return;

    const expenses = transactions.filter((t) => t.type === "expense");
    const categorySpent: { [key: string]: number } = {};

    expenses.forEach((expense) => {
      if (categorySpent[expense.category]) {
        categorySpent[expense.category] += expense.amount;
      } else {
        categorySpent[expense.category] = expense.amount;
      }
    });

    setBudgets((prevBudgets) =>
      prevBudgets.map((budget) => ({
        ...budget,
        spent: categorySpent[budget.category] || 0,
      }))
    );
  }, [transactions]); // Only depends on transactions, not on budgets or calculateSpent

  // Save budgets to storage when they change
  const saveBudgets = async (updatedBudgets: Budget[]) => {
    try {
      await AsyncStorage.setItem("spendwise_budgets", JSON.stringify(updatedBudgets));
      setBudgets(updatedBudgets);
    } catch (error) {
      console.error("Error saving budgets:", error);
    }
  };

  // Open modal to set budget
  const openBudgetModal = (category: string, currentLimit: number) => {
    setSelectedCategory(category);
    setBudgetLimit(currentLimit > 0 ? currentLimit.toString() : "");
    setModalVisible(true);
  };

  // Save budget limit
  const handleSaveBudget = async () => {
    const limit = parseFloat(budgetLimit);
    if (isNaN(limit) || limit < 0) {
      Alert.alert("Error", "Please enter a valid budget amount");
      return;
    }

    const updatedBudgets = budgets.map((b) =>
      b.category === selectedCategory ? { ...b, limit: limit } : b
    );

    await saveBudgets(updatedBudgets);
    setModalVisible(false);
    setSelectedCategory("");
    setBudgetLimit("");
    Alert.alert("Success", `Budget for ${selectedCategory} set to ₦${limit.toLocaleString()}`);
  };

  // Reset all budgets
  const resetAllBudgets = () => {
    Alert.alert(
      "Reset All Budgets",
      "Are you sure you want to reset all budget limits to zero?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            const resetBudgets = budgets.map((b) => ({ ...b, limit: 0 }));
            await saveBudgets(resetBudgets);
            Alert.alert("Success", "All budgets have been reset");
          },
        },
      ]
    );
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return `₦${amount.toLocaleString()}`;
  };

  // Get progress percentage
  const getProgressPercentage = (spent: number, limit: number) => {
    if (limit === 0) return 0;
    const percentage = (spent / limit) * 100;
    return Math.min(percentage, 100);
  };

  // Get progress bar color based on percentage
  const getProgressColor = (percentage: number) => {
    if (percentage < 50) return "#22C55E";
    if (percentage < 80) return "#F59E0B";
    return "#EF4444";
  };

  // Get category icon
  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      Food: "restaurant-outline",
      Transport: "car-outline",
      Shopping: "cart-outline",
      Entertainment: "tv-outline",
      Bills: "document-text-outline",
      Other: "ellipsis-horizontal-outline",
    };
    return icons[category] || "ellipsis-horizontal-outline";
  };

  // Calculate total budget and total spent
  const totalBudget = budgets.reduce((sum, b) => sum + b.limit, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = totalBudget - totalSpent;

  return (
    <View style={styles.container}>
      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Budget Overview</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Budget</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totalBudget)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Spent</Text>
            <Text style={[styles.summaryValue, { color: "#EF4444" }]}>
              {formatCurrency(totalSpent)}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Remaining</Text>
            <Text style={[styles.summaryValue, { color: "#22C55E" }]}>
              {formatCurrency(totalRemaining)}
            </Text>
          </View>
        </View>
      </View>

      {/* Budget List Header */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Category Budgets</Text>
        <TouchableOpacity onPress={resetAllBudgets}>
          <Text style={styles.resetText}>Reset All</Text>
        </TouchableOpacity>
      </View>

      {/* Budget List */}
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
        {budgets.map((budget) => {
          const percentage = getProgressPercentage(budget.spent, budget.limit);
          const progressColor = getProgressColor(percentage);
          const isOverBudget = percentage >= 100;

          return (
            <TouchableOpacity
              key={budget.category}
              style={styles.budgetCard}
              onPress={() => openBudgetModal(budget.category, budget.limit)}
            >
              <View style={styles.budgetHeader}>
                <View style={styles.categoryInfo}>
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: isOverBudget ? "#FEE2E2" : "#DCFCE7" },
                    ]}
                  >
                    <Ionicons
                      name={getCategoryIcon(budget.category)}
                      size={22}
                      color={isOverBudget ? "#DC2626" : "#16A34A"}
                    />
                  </View>
                  <View>
                    <Text style={styles.categoryName}>{budget.category}</Text>
                    <Text style={styles.categorySpent}>
                      Spent: {formatCurrency(budget.spent)}
                    </Text>
                  </View>
                </View>
                <View style={styles.budgetLimitInfo}>
                  <Text style={styles.budgetLimit}>
                    Limit: {formatCurrency(budget.limit)}
                  </Text>
                  {isOverBudget && (
                    <Text style={styles.overBudgetText}>Over Budget!</Text>
                  )}
                </View>
              </View>

              {/* Progress Bar */}
              {budget.limit > 0 && (
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${percentage}%`,
                        backgroundColor: progressColor,
                      },
                    ]}
                  />
                </View>
              )}

              {/* No budget message */}
              {budget.limit === 0 && (
                <Text style={styles.noBudgetText}>
                  Tap to set a budget limit
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Set Budget Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Set Budget</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalCategory}>Category: {selectedCategory}</Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Enter budget amount"
              keyboardType="numeric"
              value={budgetLimit}
              onChangeText={setBudgetLimit}
              placeholderTextColor="#9CA3AF"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveBudget}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  summaryCard: {
    backgroundColor: "white",
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 16,
    textAlign: "center",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#E5E7EB",
  },
  summaryLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1F2937",
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
  },
  resetText: {
    fontSize: 13,
    color: "#EF4444",
    fontWeight: "500",
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  budgetCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  budgetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    flexWrap: "wrap",
  },
  categoryInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
  },
  categorySpent: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  budgetLimitInfo: {
    alignItems: "flex-end",
  },
  budgetLimit: {
    fontSize: 13,
    fontWeight: "500",
    color: "#374151",
  },
  overBudgetText: {
    fontSize: 11,
    color: "#EF4444",
    fontWeight: "600",
    marginTop: 2,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: "#F3F4F6",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 4,
  },
  noBudgetText: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 8,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    width: "80%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
  },
  modalCategory: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: "#1F2937",
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
  },
  cancelButtonText: {
    color: "#6B7280",
    fontWeight: "500",
  },
  saveButton: {
    backgroundColor: "#10B981",
  },
  saveButtonText: {
    color: "white",
    fontWeight: "500",
  },
});

export default Budget;