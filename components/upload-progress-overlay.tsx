import { AppColors } from "@/constants/colors";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

type UploadProgressOverlayProps = {
  visible: boolean;
  /** 0–100 */
  percent: number;
  /** Shown under the spinner (e.g. preparing picked media vs uploading). */
  title?: string;
  accessibilityLabel?: string;
};

/**
 * Full-screen blocker over a parent modal: shows % and bars interaction.
 */
export function UploadProgressOverlay({
  visible,
  percent,
  title: titleProp,
  accessibilityLabel: a11yProp,
}: UploadProgressOverlayProps) {
  const { t } = useTranslation();
  const title = titleProp ?? t("uploadOverlay.title");
  const accessibilityLabel = a11yProp ?? t("uploadOverlay.a11y");
  const hint = t("uploadOverlay.hint");

  if (!visible) return null;

  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <View
      style={styles.overlay}
      pointerEvents="auto"
      accessibilityViewIsModal
      accessibilityLabel={accessibilityLabel}
    >
      <View style={styles.card}>
        <ActivityIndicator size="large" color={AppColors.primary} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.percent}>{Math.round(clamped)}%</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${clamped}%` }]} />
        </View>
        <Text style={styles.hint}>{hint}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10_000,
    elevation: 10_000,
  },

  card: {
    width: "86%",
    maxWidth: 320,
    backgroundColor: AppColors.white,
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: AppColors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 12,
  },

  title: {
    marginTop: 16,
    fontSize: 17,
    fontWeight: "700",
    color: AppColors.textNavy,
  },

  percent: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: "700",
    color: AppColors.primary,
  },

  track: {
    marginTop: 16,
    width: "100%",
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.borderLight,
    overflow: "hidden",
  },

  fill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: AppColors.primary,
  },

  hint: {
    marginTop: 14,
    fontSize: 13,
    color: AppColors.slate500,
    fontWeight: "500",
  },
});
