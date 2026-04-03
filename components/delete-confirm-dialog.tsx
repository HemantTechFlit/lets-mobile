import { AppColors } from "@/constants/colors";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useTranslation } from "react-i18next";

export type DeleteConfirmDialogProps = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  cancelLabel?: string;
  confirmLabel?: string;
};

export function DeleteConfirmDialog({
  visible,
  onCancel,
  onConfirm,
  title: titleProp,
  message: messageProp,
  cancelLabel: cancelLabelProp,
  confirmLabel: confirmLabelProp,
}: DeleteConfirmDialogProps) {
  const { t } = useTranslation();
  const title =
    titleProp === undefined ? t("deleteDialog.title") : titleProp;
  const message =
    messageProp === undefined ? t("deleteDialog.message") : messageProp;
  const cancelLabel =
    cancelLabelProp === undefined ? t("deleteDialog.cancel") : cancelLabelProp;
  const confirmLabel =
    confirmLabelProp === undefined
      ? t("deleteDialog.confirm")
      : confirmLabelProp;
  const { width: winW } = useWindowDimensions();
  const cardWidth = Math.min(winW - 48, 360);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onCancel} />
        <View style={[styles.card, { width: cardWidth }]}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          <Text style={styles.body}>{message}</Text>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.btnCancel}
              activeOpacity={0.88}
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
            >
              <Text style={styles.btnCancelText}>{cancelLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btnDelete}
              activeOpacity={0.88}
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
            >
              <Text style={styles.btnDeleteText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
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
    gap: 12,
  },

  btnCancel: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppColors.border,
    backgroundColor: AppColors.white,
    minWidth: 108,
    alignItems: "center",
  },

  btnCancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: AppColors.gray800,
  },

  btnDelete: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: AppColors.primary,
    minWidth: 88,
    alignItems: "center",
  },

  btnDeleteText: {
    fontSize: 15,
    fontWeight: "600",
    color: AppColors.white,
  },
});
