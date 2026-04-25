import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
  Dimensions,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { PieChart } from "react-native-chart-kit";

const { width } = Dimensions.get("window");

// Transaction type definition
interface Transaction {
  id: string;
  amount: number;
  category: string;
  type: "income" | "expense";
  date: string;
  description: string;
}

const Dashboard = () => {
  const navigation = useNavigation();
  const [transactions, setTransactions] = useState<Array<Transaction>>([]);
  const [balance, setBalance] = useState<number>(0);
  const [income, setIncome] = useState<number>(0);
  const [expenses, setExpenses] = useState<number>(0);
  const [refreshing, setRefreshing] = useState<boolean>(false);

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
        setTransactions(parsed);
        calculateTotals(parsed);
      }
    } catch (error) {
      console.error("Error loading transactions:", error);
    }
  };

  // Calculate balance, total income, total expenses
  const calculateTotals = (txns: Transaction[]) => {
    const totalIncome = txns
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = txns
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    setIncome(totalIncome);
    setExpenses(totalExpenses);
    setBalance(totalIncome - totalExpenses);
  };

  // Get expense transactions (for chart)
  const expensesOnly = transactions.filter((t) => t.type === "expense");

  // Calculate category totals for pie chart
  const getCategoryData = () => {
    const categoryTotals: { [key: string]: number } = {};
    expensesOnly.forEach((expense) => {
      if (categoryTotals[expense.category]) {
        categoryTotals[expense.category] += expense.amount;
      } else {
        categoryTotals[expense.category] = expense.amount;
      }
    });

    const colors = ["#10B981", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#6B7280"];

    return Object.keys(categoryTotals).map((category, index) => ({
      name: category,
      amount: categoryTotals[category],
      color: colors[index % colors.length],
      legendFontColor: "#374151",
      legendFontSize: 11,
    }));
  };

  const categoryData = getCategoryData();
  const topCategories = categoryData.slice(0, 3); // Show top 3 categories only

  // Chart configuration
  const chartConfig = {
    color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
    strokeWidth: 2,
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return `₦${amount.toLocaleString()}`;
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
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

  // Refresh data (pull to refresh)
  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  };

  // Get last 5 transactions for recent list
  const recentTransactions = transactions.slice(-5).reverse();

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Balance Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Balance</Text>
        <Text style={styles.balanceAmount}>{formatCurrency(balance)}</Text>

        <View style={styles.incomeExpenseRow}>
          <View style={styles.incomeBox}>
            <Text style={styles.ieLabel}>Income</Text>
            <Text style={styles.incomeAmount}>+{formatCurrency(income)}</Text>
          </View>
          <View style={styles.expenseBox}>
            <Text style={styles.ieLabel}>Expenses</Text>
            <Text style={styles.expenseAmount}>-{formatCurrency(expenses)}</Text>
          </View>
        </View>
      </View>

      {/* Spending Chart Section (only if there are expenses) */}
      {expensesOnly.length > 0 && (
        <View style={styles.chartSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Spending Overview</Text>
            <TouchableOpacity onPress={() => navigation.navigate("ReportsTab")}>
              <Text style={styles.seeAllText}>View Full Report</Text>
            </TouchableOpacity>
          </View>

          {/* Mini Pie Chart */}
          <View style={styles.chartContainer}>
            {categoryData.length > 0 ? (
              <>
                <PieChart
                  data={categoryData}
                  width={width - 60}
                  height={180}
                  chartConfig={chartConfig}
                  accessor="amount"
                  backgroundColor="transparent"
                  paddingLeft="15"
                  absolute
                />
                {/* Top Categories Legend */}
                <View style={styles.legendContainer}>
                  {topCategories.map((item, index) => (
                    <View key={index} style={styles.legendItem}>
                      <View style={[styles.legendColor, { backgroundColor: item.color }]} />
                      <Text style={styles.legendText}>{item.name}</Text>
                      <Text style={styles.legendAmount}>{formatCurrency(item.amount)}</Text>
                    </View>
                  ))}
                  {categoryData.length > 3 && (
                    <TouchableOpacity onPress={() => navigation.navigate("ReportsTab")}>
                      <Text style={styles.viewMoreText}>+{categoryData.length - 3} more categories</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            ) : (
              <Text style={styles.noDataText}>No expense data yet</Text>
            )}
          </View>
        </View>
      )}

      {/* Recent Transactions Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        <TouchableOpacity onPress={() => navigation.navigate("TransactionsTab")}>
          <Text style={styles.seeAllText}>See All</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Transactions List */}
      {recentTransactions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={50} color="#9CA3AF" />
          <Text style={styles.emptyText}>No transactions yet</Text>
          <Text style={styles.emptySubtext}>
            Tap the + button to add your first transaction
          </Text>
        </View>
      ) : (
        <View style={styles.transactionsList}>
          {recentTransactions.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.transactionItem}
              onPress={() =>
                // @ts-ignore
                navigation.navigate("AddTransaction", { transaction: item })
              }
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
                </View>
              </View>
              <View style={styles.transactionRight}>
                <Text
                  style={[
                    styles.transactionAmount,
                    {
                      color: item.type === "income" ? "#16A34A" : "#DC2626",
                    },
                  ]}
                >
                  {item.type === "income" ? "+" : "-"}{" "}
                  {formatCurrency(item.amount)}
                </Text>
                <Text style={styles.transactionDate}>{formatDate(item.date)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        // @ts-ignore
        onPress={() => navigation.navigate("AddTransaction")}
      >
        <Ionicons name="add" size={28} color="white" />
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  balanceCard: {
    backgroundColor: "#10B981",
    margin: 16,
    padding: 20,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  balanceLabel: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: "bold",
    color: "white",
    marginBottom: 20,
  },
  incomeExpenseRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  incomeBox: {
    flex: 1,
  },
  expenseBox: {
    flex: 1,
    alignItems: "flex-end",
  },
  ieLabel: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    marginBottom: 4,
  },
  incomeAmount: {
    fontSize: 18,
    fontWeight: "600",
    color: "#DCFCE7",
  },
  expenseAmount: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FEE2E2",
  },
  chartSection: {
    backgroundColor: "white",
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
  },
  seeAllText: {
    fontSize: 13,
    color: "#10B981",
    fontWeight: "500",
  },
  chartContainer: {
    alignItems: "center",
  },
  legendContainer: {
    marginTop: 12,
    width: "100%",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  legendText: {
    flex: 1,
    fontSize: 13,
    color: "#374151",
  },
  legendAmount: {
    fontSize: 13,
    fontWeight: "500",
    color: "#1F2937",
  },
  viewMoreText: {
    fontSize: 12,
    color: "#10B981",
    marginTop: 4,
    textAlign: "center",
  },
  noDataText: {
    fontSize: 14,
    color: "#9CA3AF",
    textAlign: "center",
    paddingVertical: 30,
  },
  transactionsList: {
    paddingHorizontal: 16,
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
  },
  transactionRight: {
    alignItems: "flex-end",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 11,
    color: "#9CA3AF",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "500",
    color: "#6B7280",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#9CA3AF",
    textAlign: "center",
    marginTop: 8,
  },
  fab: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: "#10B981",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});

export default Dashboard;