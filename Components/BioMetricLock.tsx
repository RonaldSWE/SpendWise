import * as LocalAuthentication from "expo-local-authentication";

const authenticate = async () => {
  try {
    // Check what biometric types are available
    const biometricTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

    // biometricTypes values:
    // 1 = Fingerprint
    // 2 = Facial recognition  
    // 3 = Iris recognition

    if (biometricTypes.includes(2)) {
      console.log("Face recognition is supported");
    }

    // Authenticate with biometrics or passcode
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Authenticate to access SpendWise",
      fallbackLabel: "Use Passcode",
      disableDeviceFallback: false, // IMPORTANT: allows passcode if face fails
    });

    return result.success;
  } catch (error) {
    console.error("Auth error:", error);
    return false;
  }
};