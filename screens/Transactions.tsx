import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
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

const Transactions: React.FC = () => {
  const navigation = useNavigation();
  const [transactions, setTransactions] = useState<Array<Transaction>>([]);
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [refreshing, setRefreshing] = useState(false);

  // Load transactions when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [])
  );

  // Load transactions from AsyncStorage
  const loadTransactions = async () => {
    try {
      const stored = await AsyncStorage.getItem("spendwise_transactions");
      if (stored) {
        const parsed = JSON.parse(stored);
        // Sort by date (newest first)
        const sorted = parsed.sort((a: Transaction, b: Transaction) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setTransactions(sorted);
      } else {
        setTransactions([]);
      }
    } catch (error) {
      console.error("Error loading transactions:", error);
      setTransactions([]);
    }
  };

  // Delete transaction
  const deleteTransaction = async (id: string) => {
    Alert.alert(
      "Delete Transaction",
      "Are you sure you want to delete this transaction?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const updated = transactions.filter((t) => t.id !== id);
              await AsyncStorage.setItem("spendwise_transactions", JSON.stringify(updated));
              setTransactions(updated);
              Alert.alert("Success", "Transaction deleted");
            } catch (error) {
              console.error("Error deleting:", error);
              Alert.alert("Error", "Failed to delete transaction");
            }
          },
        },
      ]
    );
  };

  // Refresh data
  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  };

  // Filter transactions based on selected filter
  const filteredTransactions = transactions.filter((t) => {
    if (filter === "all") return true;
    return t.type === filter;
  });

  // Format currency
  const formatCurrency = (amount: number) => {
    return `₦${amount.toLocaleString()}`;
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  };

  // Get category icon
  const getCategoryIcon = (category: string) => {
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
    return icons[category] || "ellipsis-horizontal-outline";
  };

  // Render empty state
  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="receipt-outline" size={60} color="#D1D5DB" />
      <Text style={styles.emptyTitle}>No transactions yet</Text>
      <Text style={styles.emptySubtitle}>
        Tap the + button on Dashboard to add your first transaction
      </Text>
    </View>
  );

  // Render transaction item
  const renderTransaction = ({ item }: { item: Transaction }) => (
    <TouchableOpacity
      style={styles.transactionItem}
      onPress={() => navigation.navigate("AddTransaction", { transaction: item })}
      onLongPress={() => deleteTransaction(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.transactionLeft}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor:
                item.type === "income" ? "#DCFCE7" : "#FEE2E2",
            },
          ]}
        >
          <Ionicons
            name={getCategoryIcon(item.category)}
            size={22}
            color={item.type === "income" ? "#16A34A" : "#DC2626"}
          />
        </View>
        <View>
          <Text style={styles.transactionDesc}>{item.description}</Text>
          <Text style={styles.transactionCategory}>{item.category}</Text>
          <Text style={styles.transactionDate}>{formatDate(item.date)}</Text>
        </View>
      </View>
      <Text
        style={[
          styles.transactionAmount,
          {
            color: item.type === "income" ? "#16A34A" : "#DC2626",
          },
        ]}
      >
        {item.type === "income" ? "+" : "-"} {formatCurrency(item.amount)}
      </Text>
    </TouchableOpacity>
  );

  // Calculate summary total based on filter
  const getSummaryTotal = () => {
    if (filter === "all") {
      const total = filteredTransactions.reduce((sum, t) =>
        sum + (t.type === "income" ? t.amount : -t.amount), 0
      );
      return { label: "Total Balance", amount: total, color: "#1F2937" };
    } else if (filter === "income") {
      const total = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
      return { label: "Total Income", amount: total, color: "#16A34A" };
    } else {
      const total = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
      return { label: "Total Expenses", amount: total, color: "#DC2626" };
    }
  };

  const summary = getSummaryTotal();

  return (
    <View style={styles.container}>
      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, filter === "all" && styles.filterTabActive]}
          onPress={() => setFilter("all")}
        >
          <Text
            style={[
              styles.filterText,
              filter === "all" && styles.filterTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === "expense" && styles.filterTabActiveExpense,
          ]}
          onPress={() => setFilter("expense")}
        >
          <Text
            style={[
              styles.filterText,
              filter === "expense" && styles.filterTextActive,
            ]}
          >
            Expenses
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === "income" && styles.filterTabActiveIncome,
          ]}
          onPress={() => setFilter("income")}
        >
          <Text
            style={[
              styles.filterText,
              filter === "income" && styles.filterTextActive,
            ]}
          >
            Income
          </Text>
        </TouchableOpacity>
      </View>

      {/* Summary Card */}
      {filteredTransactions.length > 0 && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>{summary.label}</Text>
          <Text style={[styles.summaryAmount, { color: summary.color }]}>
            {formatCurrency(summary.amount)}
          </Text>
        </View>
      )}

      {/* Transaction List */}
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        renderItem={renderTransaction}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          filteredTransactions.length === 0 ? styles.emptyList : styles.listContent
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  filterContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  filterTabActive: {
    backgroundColor: "#10B981",
  },
  filterTabActiveExpense: {
    backgroundColor: "#DC2626",
  },
  filterTabActiveIncome: {
    backgroundColor: "#16A34A",
  },
  filterText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  filterTextActive: {
    color: "white",
  },
  summaryCard: {
    backgroundColor: "white",
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: "bold",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  emptyList: {
    flex: 1,
  },
  transactionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "white",
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  transactionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  transactionDesc: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1F2937",
    marginBottom: 2,
  },
  transactionCategory: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 11,
    color: "#9CA3AF",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "600",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#374151",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9CA3AF",
    textAlign: "center",
    marginTop: 8,
  },
});

export default Transactions;