import { AppColors } from "@/constants/colors";
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useTranslation } from "react-i18next";

export type MessageAlertDialogProps = {
  visible: boolean;
  onDismiss: () => void;
  title: string;
  message: string;
  /** Primary action label (default OK) */
  okLabel?: string;
  /** Filled button background (default `AppColors.primary`) */
  okBackgroundColor?: string;
  okTextColor?: string;
  /** Border radius of the primary button */
  okBorderRadius?: number;
};

/**
 * In-app alert with a styled primary OK button (native `Alert` cannot customize button chrome).
 */
export function MessageAlertDialog({
  visible,
  onDismiss,
  title,
  message,
  okLabel: okLabelProp,
  okBackgroundColor = AppColors.primary,
  okTextColor = AppColors.white,
  okBorderRadius = 4,
}: MessageAlertDialogProps) {
  const { t } = useTranslation();
  const okLabel = okLabelProp ?? t("messageAlert.ok");
  const { width: winW } = useWindowDimensions();
  const cardWidth = Math.min(winW - 48, 360);

  if (!visible) return null;

  return (
    <View
      style={styles.host}
      pointerEvents="box-none"
      accessibilityViewIsModal
      accessibilityLabel={title}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onDismiss}
        accessibilityLabel="閉じる"
      />
      <View style={[styles.card, { width: cardWidth }]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{message}</Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.btnOk,
              {
                backgroundColor: okBackgroundColor,
                borderRadius: okBorderRadius,
              },
            ]}
            activeOpacity={0.88}
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={okLabel}
          >
            <Text style={[styles.btnOkText, { color: okTextColor }]}>
              {okLabel}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    zIndex: 20_000,
    elevation: 20_000,
  },

  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  card: {
    backgroundColor: AppColors.white,
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    zIndex: 2,
    shadowColor: AppColors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: AppColors.textNavy,
    marginBottom: 12,
  },

  body: {
    fontSize: 15,
    fontWeight: "400",
    color: AppColors.textNavy,
    lineHeight: 22,
    marginBottom: 24,
  },

  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  btnOk: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    minWidth: 120,
    alignItems: "center",
    justifyContent: "center",
  },

  btnOkText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
