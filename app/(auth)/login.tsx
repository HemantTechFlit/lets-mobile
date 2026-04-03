import { LanguageToggle } from "@/components/language-toggle";
import { AppColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import showToast from "../utils/toast";

const LoginScreen = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secure, setSecure] = useState(true);
  const router = useRouter();

  const handleLogin = () => {
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    // Empty email
    if (!trimmedEmail) {
      showToast(t("login.toastEmailRequired"), "error");
      return;
    }

    //  Email format validation
    const emailRegex = /\S+@\S+\.\S+/;

    if (!emailRegex.test(trimmedEmail)) {
      showToast(t("login.toastEmailInvalid"), "error");
      return;
    }

    // Empty password
    if (!trimmedPassword) {
      showToast(t("login.toastPasswordRequired"), "error");
      return;
    }

    showToast(t("login.toastSuccess"), "success");

    Keyboard.dismiss();
    router.replace("/(tabs)/attendance");
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableWithoutFeedback>
        <KeyboardAwareScrollView
          contentContainerStyle={[
            styles.inner,
            {
              paddingBottom: Platform.OS === "ios" ? 0 : 100,
              flexGrow: Platform.OS === "android" ? 1 : 0,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={true}
          enableAutomaticScroll={true}
          extraScrollHeight={Platform.OS === "ios" ? 0 : 30}
          keyboardOpeningTime={0}
          contentInsetAdjustmentBehavior="never"
        >
          <LanguageToggle
            compact
            borderColor="#D1D5DB"
            containerStyle={styles.langTogglePosition}
          />

          {/* Logo */}
          <View style={styles.logoWrap}>
            <Image
              source={require("@/assets/images/logo.png")}
              style={styles.logoImage}
              resizeMode="contain"
              accessibilityLabel="LET'S Logo"
              accessibilityRole="image"
            />
          </View>

          {/* Title */}
          <Text style={styles.title}>{t("login.title")}</Text>

          {/* Email */}
          <Text style={styles.label}>{t("login.email")}</Text>
          <TextInput
            placeholder="example@email.com"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            placeholderTextColor={AppColors.placeholderMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {/* Password */}
          <Text style={styles.label}>{t("login.password")}</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={secure}
              style={styles.passwordInput}
              placeholderTextColor={AppColors.placeholderMuted}
            />

            <TouchableOpacity onPress={() => setSecure(!secure)}>
              <Ionicons
                name={secure ? "eye-outline" : "eye-off-outline"}
                size={20}
                color={AppColors.gray500}
              />
            </TouchableOpacity>
          </View>

          {/* Button */}
          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>{t("login.submit")}</Text>
          </TouchableOpacity>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>{t("login.demoHint")}</Text>
          </View>
        </KeyboardAwareScrollView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.screenBg,
  },
  inner: {
    padding: 20,
  },

  langTogglePosition: {
    alignSelf: "flex-end",
    marginBottom: 30,
  },

  /* Logo */
  logoBox: {
    alignSelf: "center",
    backgroundColor: AppColors.interactiveBlue,
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },

  logoWrap: {
    alignSelf: "center",
    width: 130,
    height: 30,
    marginBottom: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },

  /* Titles */
  title: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: "700",
    color: AppColors.gray800,
  },
  subtitle: {
    textAlign: "center",
    color: AppColors.gray500,
    marginBottom: 30,
  },

  /* Inputs */
  label: {
    marginBottom: 6,
    color: AppColors.textDark,
  },
  input: {
    backgroundColor: AppColors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: AppColors.border,
  },

  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.white,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: AppColors.border,
    marginBottom: 20,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 14,
  },

  /* Button */
  button: {
    // backgroundColor: AppColors.interactiveBlue,
    backgroundColor: AppColors.primary,
    padding: 16,
    borderRadius: 5,
    alignItems: "center",
    marginBottom: 20,
  },
  buttonText: {
    color: AppColors.white,
    fontWeight: "600",
    fontSize: 16,
  },

  /* Info */
  infoBox: {
    backgroundColor: AppColors.white,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppColors.border,
  },
  infoText: {
    textAlign: "center",
    color: AppColors.gray700,
  },
});
