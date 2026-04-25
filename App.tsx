import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import Nav from "./Navigation/Nav.tsx";

function App() {
  return (
      <NavigationContainer>
        <Nav />
        <StatusBar style="auto" />
      </NavigationContainer>
  );
}

export default App;
