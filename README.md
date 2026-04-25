# 💰 SpendWise - Personal Expense Tracker

SpendWise is a mobile expense tracking application built with React Native and Expo. It helps users manage their finances by tracking transactions, setting budgets, and visualizing spending patterns - all secured with biometric authentication.

## 📱 Features

### Core Functionality
- ✅ **Transaction Management** - Add, view, and delete income/expense transactions
- ✅ **Budget Tracking** - Set spending limits by category with visual progress bars
- ✅ **Financial Overview** - Real-time balance calculation (Income - Expenses)
- ✅ **Data Persistence** - All data stored locally using AsyncStorage
- ✅ **Chart Analytics** - Visualize spending patterns with pie and bar charts

### Security
- 🔐 **Biometric Authentication from your mobile device** - Face ID / Fingerprint / Passcode protection for all financial screens
- 🔐 **Secure Local Storage** - All financial data stays on the device

### User Experience
- 📊 **Spending Overview** - Pie chart showing spending by category on dashboard
- 📋 **Transaction History** - Filter transactions by All, Income, or Expenses
- 🎯 **Category Budgets** - Set monthly budgets for Food, Transport, Shopping, Entertainment, Bills, and more
- 📈 **Analytics Dashboard** - Time-based filtering (Week/Month/All Time)
- 💳 **Currency Support** - Nigerian Naira (₦) formatting

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| React Native / Expo | Mobile framework |
| TypeScript | Type safety |
| AsyncStorage | Local data persistence |
| React Navigation | Screen navigation (Stack + Bottom Tabs) |
| React Native Chart Kit | Data visualization |
| Expo LocalAuthentication | Biometric security (Face ID/Fingerprint) |
| Expo Vector Icons | Icon library |


## 🚀 Installation & Setup

### Prerequisites
- Node.js (v18 or later)
- npm or yarn
- Expo Go app on your phone (for development)
- Android Studio (for building APK)

### Step 1: Clone the repository

```bash
git clone https://github.com/RonaldSWE/SpendWise.git
cd SpendWise
