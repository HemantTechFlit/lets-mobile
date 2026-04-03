import { AppColors } from "@/constants/colors";
import { CircleCheckBig } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { BaseToast, ErrorToast } from "react-native-toast-message";

type ToastLineProps = {
  text1?: string;
  text2?: string;
};

/** All `success` toasts: green bar + checkmark in circle. */
function SuccessToast({ text1, text2 }: ToastLineProps) {
  const body = (text2 || text1 || "").trim();
  if (!body) return null;
  return (
    <View style={styles.successOuter}>
      <View style={styles.successIconCircle}>
        <CircleCheckBig size={16} color={AppColors.primary} strokeWidth={2.5} />
      </View>

      <Text style={styles.successText} numberOfLines={3}>
        {body}
      </Text>
    </View>
  );
}

export const toastConfig = {
  success: (props: ToastLineProps) => <SuccessToast {...props} />,
  error: (props: Record<string, unknown>) => (
    <ErrorToast
      {...props}
      text1Style={styles.errorText1}
      text2Style={styles.errorText2}
      style={styles.errorToast}
    />
  ),
  info: (props: Record<string, unknown>) => (
    <BaseToast
      {...props}
      style={styles.infoToast}
      text1Style={styles.infoText1}
      text2Style={styles.infoText2}
    />
  ),
};

const styles = StyleSheet.create({
  successOuter: {
    width: "92%",
    maxWidth: 400,
    minHeight: 52,
    backgroundColor: AppColors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: AppColors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  successIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: AppColors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  successText: {
    flex: 1,
    marginLeft: 12,
    color: AppColors.white,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  errorToast: {
    borderLeftColor: "#DE350B",
  },
  errorText1: {
    fontSize: 14,
    fontWeight: "600",
  },
  errorText2: {
    fontSize: 13,
  },
  infoToast: {
    borderLeftColor: AppColors.interactiveBlue,
  },
  infoText1: {
    fontSize: 14,
    fontWeight: "600",
  },
  infoText2: {
    fontSize: 13,
  },
});
