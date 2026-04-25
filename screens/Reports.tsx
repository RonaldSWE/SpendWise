import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { PieChart, BarChart } from "react-native-chart-kit";

const { width } = Dimensions.get("window");

interface Transaction {
  id: string;
  amount: number;
  category: string;
  type: "income" | "expense";
  date: string;
  description: string;
}

const Reports: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [chartType, setChartType] = useState<"pie" | "bar">("pie");
  const [timeRange, setTimeRange] = useState<"week" | "month" | "all">("month");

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
      }
    } catch (error) {
      console.error("Error loading transactions:", error);
    }
  };

  // Filter transactions by time range
  const filterByTimeRange = (txns: Transaction[]) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const currentWeek = getWeekNumber(now);

    return txns.filter((t) => {
      const date = new Date(t.date);
      if (timeRange === "week") {
        return getWeekNumber(date) === currentWeek && date.getFullYear() === currentYear;
      } else if (timeRange === "month") {
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      }
      return true;
    });
  };

  // Get week number of a date
  const getWeekNumber = (date: Date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  };

  // Get expense transactions only
  const expenses = filterByTimeRange(transactions.filter((t) => t.type === "expense"));

  // Calculate category totals for pie chart
  const getCategoryData = () => {
    const categoryTotals: { [key: string]: number } = {};
    expenses.forEach((expense) => {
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
      legendFontSize: 12,
    }));
  };

  // Get daily expenses for bar chart (last 7 days)
  const getDailyData = () => {
    const last7Days = [];
    const dayLabels = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      last7Days.push(date.toDateString());
      dayLabels.push(date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }));
    }

    const dailyTotals: { [key: string]: number } = {};
    last7Days.forEach((day) => {
      dailyTotals[day] = 0;
    });

    expenses.forEach((expense) => {
      const expenseDate = new Date(expense.date).toDateString();
      if (dailyTotals[expenseDate] !== undefined) {
        dailyTotals[expenseDate] += expense.amount;
      }
    });

    return {
      labels: dayLabels,
      data: last7Days.map((day) => dailyTotals[day]),
    };
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return `₦${amount.toLocaleString()}`;
  };

  const categoryData = getCategoryData();
  const dailyData = getDailyData();
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);

  // Chart configuration
  const chartConfig = {
    backgroundGradientFrom: "#FFFFFF",
    backgroundGradientTo: "#FFFFFF",
    color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(55, 65, 81, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.7,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    formatYLabel: (value: string) => {
      const num = parseInt(value);
      if (num >= 1000) {
        return `₦${(num / 1000).toFixed(0)}k`;
      }
      return `₦${num}`;
    },
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Analytics</Text>
        <Text style={styles.headerSubtitle}>Track your spending patterns</Text>
      </View>

      {/* Total Spending Card */}
      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total Spending</Text>
        <Text style={styles.totalAmount}>{formatCurrency(totalExpenses)}</Text>
        <Text style={styles.totalPeriod}>
          {timeRange === "week" ? "This Week" : timeRange === "month" ? "This Month" : "All Time"}
        </Text>
      </View>

      {/* Time Range Selector */}
      <View style={styles.rangeSelector}>
        <TouchableOpacity
          style={[styles.rangeButton, timeRange === "week" && styles.rangeButtonActive]}
          onPress={() => setTimeRange("week")}
        >
          <Text style={[styles.rangeText, timeRange === "week" && styles.rangeTextActive]}>
            Week
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.rangeButton, timeRange === "month" && styles.rangeButtonActive]}
          onPress={() => setTimeRange("month")}
        >
          <Text style={[styles.rangeText, timeRange === "month" && styles.rangeTextActive]}>
            Month
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.rangeButton, timeRange === "all" && styles.rangeButtonActive]}
          onPress={() => setTimeRange("all")}
        >
          <Text style={[styles.rangeText, timeRange === "all" && styles.rangeTextActive]}>
            All Time
          </Text>
        </TouchableOpacity>
      </View>

      {/* Chart Type Selector */}
      <View style={styles.chartTypeSelector}>
        <TouchableOpacity
          style={[styles.chartTypeButton, chartType === "pie" && styles.chartTypeActive]}
          onPress={() => setChartType("pie")}
        >
          <Ionicons name="pie-chart" size={20} color={chartType === "pie" ? "#10B981" : "#6B7280"} />
          <Text style={[styles.chartTypeText, chartType === "pie" && styles.chartTypeTextActive]}>
            Pie Chart
          </Text>
        </TouchableOpacity>
      </View>

      {/* Chart Display */}
      {expenses.length === 0 ? (
        <View style={styles.emptyChartContainer}>
          <Ionicons name="analytics-outline" size={60} color="#D1D5DB" />
          <Text style={styles.emptyChartText}>No expense data yet</Text>
          <Text style={styles.emptyChartSubtext}>
            Add some expenses to see your spending analytics
          </Text>
        </View>
      ) : (
        <View style={styles.chartContainer}>
          {chartType === "pie" && categoryData.length > 0 && (
            <>
              <PieChart
                data={categoryData}
                width={width - 60}
                height={220}
                chartConfig={chartConfig}
                accessor="amount"
                backgroundColor="transparent"
                paddingLeft="15"
                absolute
              />
              {/* Legend */}
              <View style={styles.legendContainer}>
                {categoryData.map((item, index) => (
                  <View key={index} style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: item.color }]} />
                    <Text style={styles.legendText}>{item.name}</Text>
                    <Text style={styles.legendAmount}>{formatCurrency(item.amount)}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      )}

      {/* Category Breakdown List */}
      {categoryData.length > 0 && (
        <View style={styles.breakdownContainer}>
          <Text style={styles.breakdownTitle}>Spending by Category</Text>
          {categoryData.map((item, index) => (
            <View key={index} style={styles.breakdownItem}>
              <View style={styles.breakdownLeft}>
                <View style={[styles.breakdownDot, { backgroundColor: item.color }]} />
                <Text style={styles.breakdownCategory}>{item.name}</Text>
              </View>
              <View style={styles.breakdownRight}>
                <Text style={styles.breakdownAmount}>{formatCurrency(item.amount)}</Text>
                <Text style={styles.breakdownPercentage}>
                  {((item.amount / totalExpenses) * 100).toFixed(1)}%
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
  totalCard: {
    backgroundColor: "#10B981",
    margin: 16,
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 8,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: "bold",
    color: "white",
    marginBottom: 4,
  },
  totalPeriod: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
  },
  rangeSelector: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 4,
  },
  rangeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  rangeButtonActive: {
    backgroundColor: "#10B981",
  },
  rangeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  rangeTextActive: {
    color: "white",
  },
  chartTypeSelector: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginBottom: 16,
  },
  chartTypeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "white",
  },
  chartTypeActive: {
    backgroundColor: "#DCFCE7",
  },
  chartTypeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  chartTypeTextActive: {
    color: "#10B981",
  },
  chartContainer: {
    backgroundColor: "white",
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  barChart: {
    borderRadius: 16,
    marginLeft: -20,
  },
  emptyChartContainer: {
    backgroundColor: "white",
    marginHorizontal: 16,
    padding: 40,
    borderRadius: 16,
    alignItems: "center",
  },
  emptyChartText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6B7280",
    marginTop: 12,
  },
  emptyChartSubtext: {
    fontSize: 12,
    color: "#9CA3AF",
    textAlign: "center",
    marginTop: 4,
  },
  legendContainer: {
    marginTop: 20,
    width: "100%",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginRight: 12,
  },
  legendText: {
    flex: 1,
    fontSize: 14,
    color: "#374151",
  },
  legendAmount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1F2937",
  },
  breakdownContainer: {
    backgroundColor: "white",
    margin: 16,
    marginTop: 8,
    padding: 16,
    borderRadius: 16,
    marginBottom: 30,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 16,
  },
  breakdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  breakdownLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  breakdownDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  breakdownCategory: {
    fontSize: 14,
    color: "#374151",
  },
  breakdownRight: {
    alignItems: "flex-end",
  },
  breakdownAmount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1F2937",
  },
  breakdownPercentage: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
  },
});

export default Reports;