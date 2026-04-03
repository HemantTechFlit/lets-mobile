import showToast from "@/app/utils/toast";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { LanguageToggle } from "@/components/language-toggle";
import { LeaveDatePickerModal } from "@/components/leave-date-picker-modal";
import { AppColors } from "@/constants/colors";
import { CalendarIcon, FileText } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type LeaveStatus = "approved" | "pending" | "rejected";

type LeaveApplication = {
  id: string;
  startDate: string;
  endDate: string;
  reason: string;
  appliedAt: number;
  status: LeaveStatus;
};

function getStatusBackgroundColor(status: string): string {
  switch (status) {
    case "approved":
      return "#36b37e";
    case "pending":
      return "#ffab00";
    case "rejected":
      return "#de360b";
    default:
      return "#6b778c";
  }
}

type LeaveHistoryCardProps = {
  item: LeaveApplication;
  dateRangeLabel: string;
  appliedLine: string;
  statusLabel: string;
  onRequestCancel: (id: string) => void;
};

function LeaveHistoryCard({
  item,
  dateRangeLabel,
  appliedLine,
  statusLabel,
  onRequestCancel,
}: LeaveHistoryCardProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.historyCard}>
      <View style={styles.historyCardUpper}>
        <View style={styles.historyCardMain}>
          <View style={styles.historyCardHeader}>
            <Text style={styles.historyType}>{t("leave.typeLabel")}</Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: getStatusBackgroundColor(item.status),
                },
              ]}
            >
              <Text style={styles.statusBadgeText}>{statusLabel}</Text>
            </View>
          </View>
          <View style={styles.historyDatesRow}>
            <CalendarIcon
              size={16}
              color={AppColors.textMuted}
              strokeWidth={2}
            />
            <Text style={styles.historyRange}>{dateRangeLabel}</Text>
          </View>
          <View style={styles.appliedBanner}>
            <Text style={styles.appliedBannerText}>{appliedLine}</Text>
          </View>
        </View>
        {item.status === "pending" ? (
          <TouchableOpacity
            style={styles.historyCancelBtn}
            onPress={() => onRequestCancel(item.id)}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel={t("leave.cancelA11y")}
          >
            <Text style={styles.historyCancelBtnText}>
              {t("leave.cancelRequest")}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.reasonPreview}>
        <Text style={styles.reasonPreviewText}>{item.reason}</Text>
      </View>
    </View>
  );
}

function startOfDay(d: Date): number {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

/** Figma: orange-red cancel / confirm destructive actions */
const CANCEL_ACTION_ORANGE = "#e04f2f";

const pad2 = (n: number) => String(n).padStart(2, "0");

const LeaveScreen = () => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const contentMaxW = Math.min(winW - 32, 480);

  /** Vietnamese uses DD/MM; zero-pad so values like 1/4 are not read as M/D (e.g. US). */
  const formatMonthDay = useCallback(
    (d: Date) => {
      const day = d.getDate();
      const month = d.getMonth() + 1;
      if (i18n.language === "vi") {
        return `${pad2(day)}/${pad2(month)}`;
      }
      return t("date.monthDay", { month, day });
    },
    [i18n.language, t],
  );

  const formatAppliedLine = useCallback(
    (d: Date) => {
      if (i18n.language === "vi") {
        return t("leave.appliedOn", {
          year: d.getFullYear(),
          month: pad2(d.getMonth() + 1),
          day: pad2(d.getDate()),
        });
      }
      return t("leave.appliedOn", {
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        day: d.getDate(),
      });
    },
    [i18n.language, t],
  );

  const getStatusLabel = (status: LeaveStatus) => {
    switch (status) {
      case "approved":
        return t("leave.statusApproved");
      case "pending":
        return t("leave.statusPending");
      case "rejected":
        return t("leave.statusRejected");
      default:
        return status;
    }
  };
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [reason, setReason] = useState("");
  const [history, setHistory] = useState<LeaveApplication[]>([]);

  const [pickerField, setPickerField] = useState<"start" | "end" | null>(null);
  const [pickerDraft, setPickerDraft] = useState<Date>(new Date());
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const closeCancelModal = () => setCancelTargetId(null);

  const confirmCancelLeave = () => {
    if (!cancelTargetId) return;
    setHistory((prev) => prev.filter((h) => h.id !== cancelTargetId));
    closeCancelModal();
    showToast(t("leave.toastCancelled"), "success");
  };

  const canSubmit = useMemo(() => {
    return startDate != null && endDate != null && reason.trim().length > 0;
  }, [startDate, endDate, reason]);

  const openDatePicker = (field: "start" | "end") => {
    const current =
      field === "start"
        ? (startDate ?? new Date())
        : (endDate ?? startDate ?? new Date());
    setPickerDraft(current);
    setPickerField(field);
  };

  const closePicker = () => setPickerField(null);

  const confirmPicker = (date: Date) => {
    if (pickerField === "start") setStartDate(date);
    else if (pickerField === "end") setEndDate(date);
    setPickerField(null);
  };

  const handleSubmit = () => {
    if (!canSubmit || !startDate || !endDate) return;

    if (startOfDay(startDate) > startOfDay(endDate)) {
      showToast(t("leave.toastEndBeforeStart"), "error");
      return;
    }

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const next: LeaveApplication = {
      id,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      reason: reason.trim(),
      appliedAt: Date.now(),
      status: "pending",
    };

    setHistory((prev) => [next, ...prev]);
    setStartDate(null);
    setEndDate(null);
    setReason("");
    showToast(t("leave.toastSent"), "success");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 8 : 0}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: 24 + insets.bottom },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[styles.inner, { maxWidth: contentMaxW, width: "100%" }]}
          >
            <View style={styles.header}>
              <Text style={styles.pageTitle} accessibilityRole="header">
                {t("leave.title")}
              </Text>
              <LanguageToggle compact />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t("leave.newApplication")}</Text>

              <View style={styles.dateRow}>
                <View style={styles.dateHalf}>
                  <Text style={styles.fieldLabel}>{t("leave.startDate")}</Text>
                  <Pressable
                    style={({ pressed }) => [
                      styles.dateInput,
                      pressed && styles.dateInputPressed,
                    ]}
                    onPress={() => openDatePicker("start")}
                    accessibilityRole="button"
                    accessibilityLabel={t("leave.startDateA11y")}
                  >
                    <Text
                      style={
                        startDate ? styles.dateValue : styles.datePlaceholder
                      }
                      numberOfLines={1}
                    >
                      {startDate ? formatMonthDay(startDate) : t("leave.selectDate")}
                    </Text>
                  </Pressable>
                </View>
                <View style={styles.dateHalf}>
                  <Text style={styles.fieldLabel}>{t("leave.endDate")}</Text>
                  <Pressable
                    style={({ pressed }) => [
                      styles.dateInput,
                      pressed && styles.dateInputPressed,
                    ]}
                    onPress={() => openDatePicker("end")}
                    accessibilityRole="button"
                    accessibilityLabel={t("leave.endDateA11y")}
                  >
                    <Text
                      style={
                        endDate ? styles.dateValue : styles.datePlaceholder
                      }
                      numberOfLines={1}
                    >
                      {endDate ? formatMonthDay(endDate) : t("leave.selectDate")}
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Text style={[styles.fieldLabel, styles.reasonLabel]}>
                {t("leave.reason")}
              </Text>
              <TextInput
                style={styles.reasonInput}
                placeholder={t("leave.reasonPlaceholder")}
                placeholderTextColor={AppColors.placeholderMuted}
                value={reason}
                onChangeText={setReason}
                multiline
                textAlignVertical="top"
                accessibilityLabel={t("leave.reasonA11y")}
              />

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  !canSubmit && styles.submitBtnDisabled,
                ]}
                onPress={handleSubmit}
                disabled={!canSubmit}
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSubmit }}
                accessibilityLabel={t("leave.submitA11y")}
              >
                <Text
                  style={[
                    styles.submitBtnText,
                    !canSubmit && styles.submitBtnTextDisabled,
                  ]}
                >
                  {t("leave.submit")}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.historyHeading}>{t("leave.history")}</Text>

            {history.length === 0 ? (
              <View
                style={styles.emptyHistoryCard}
                accessibilityRole="text"
                accessibilityLabel={t("leave.emptyHistoryA11y")}
              >
                <FileText
                  size={52}
                  color={AppColors.gray400}
                  strokeWidth={1.4}
                />
                <Text style={styles.emptyHistoryText}>
                  {t("leave.emptyHistory")}
                </Text>
              </View>
            ) : (
              history.map((item) => {
                const s = new Date(item.startDate);
                const e = new Date(item.endDate);
                const range =
                  startOfDay(s) === startOfDay(e)
                    ? formatMonthDay(s)
                    : `${formatMonthDay(s)} - ${formatMonthDay(e)}`;
                const applied = new Date(item.appliedAt);
                return (
                  <LeaveHistoryCard
                    key={item.id}
                    item={item}
                    dateRangeLabel={range}
                    appliedLine={formatAppliedLine(applied)}
                    statusLabel={getStatusLabel(item.status)}
                    onRequestCancel={setCancelTargetId}
                  />
                );
              })
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <LeaveDatePickerModal
        visible={pickerField !== null}
        value={pickerDraft}
        onClose={closePicker}
        onConfirm={confirmPicker}
      />

      <DeleteConfirmDialog
        visible={cancelTargetId != null}
        onCancel={closeCancelModal}
        onConfirm={confirmCancelLeave}
        title={t("leave.dialogCancelTitle")}
        message={t("leave.dialogCancelMessage")}
        cancelLabel={t("leave.dialogBack")}
        confirmLabel={t("leave.dialogConfirmCancel")}
      />
    </SafeAreaView>
  );
};

export default LeaveScreen;

const PAGE_BG = "#fafbfc";

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PAGE_BG,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  inner: {
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    gap: 12,
  },
  pageTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: "700",
    color: AppColors.textNavy,
  },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppColors.border,
    padding: 16,
    marginBottom: 24,
    width: "100%",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: AppColors.textNavy,
    marginBottom: 16,
  },
  dateRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  dateHalf: {
    flex: 1,
    minWidth: 0,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: AppColors.textMuted,
    marginBottom: 8,
  },
  reasonLabel: {
    marginBottom: 8,
  },
  dateInput: {
    borderWidth: 2,
    borderColor: AppColors.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: AppColors.white,
    minHeight: 44,
    justifyContent: "center",
  },
  dateInputPressed: {
    opacity: 0.92,
    backgroundColor: AppColors.surfaceSubtle,
  },
  dateValue: {
    fontSize: 15,
    fontWeight: "600",
    color: AppColors.textNavy,
  },
  datePlaceholder: {
    fontSize: 15,
    fontWeight: "500",
    color: AppColors.gray400,
  },
  reasonInput: {
    borderWidth: 2,
    borderColor: AppColors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: AppColors.textNavy,
    minHeight: 120,
    marginBottom: 20,
    backgroundColor: AppColors.white,
  },
  submitBtn: {
    backgroundColor: AppColors.primary,
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnDisabled: {
    backgroundColor: "#e2e8f0",
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: AppColors.white,
  },
  submitBtnTextDisabled: {
    color: AppColors.gray400,
  },
  historyHeading: {
    fontSize: 17,
    fontWeight: "700",
    color: AppColors.textNavy,
    marginBottom: 12,
    alignSelf: "flex-start",
  },
  emptyHistoryCard: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AppColors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppColors.border,
    paddingVertical: 40,
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  emptyHistoryText: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: "500",
    color: AppColors.textMuted,
    textAlign: "center",
  },
  historyCard: {
    width: "100%",
    backgroundColor: AppColors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppColors.border,
    padding: 16,
    marginBottom: 12,
  },
  historyCardUpper: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 10,
  },
  historyCardMain: {
    flex: 1,
    minWidth: 0,
  },
  historyCancelBtn: {
    backgroundColor: CANCEL_ACTION_ORANGE,
    borderRadius: 5,
    paddingVertical: 17,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  historyCancelBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: AppColors.white,
  },
  historyCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  historyType: {
    fontSize: 16,
    fontWeight: "700",
    color: AppColors.textNavy,
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: AppColors.white,
  },
  historyDatesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  historyRange: {
    fontSize: 14,
    fontWeight: "600",
    color: AppColors.textNavy,
  },
  appliedBanner: {
    borderRadius: 6,
    marginBottom: 10,
  },
  appliedBannerText: {
    fontSize: 14,
    fontWeight: "600",
    color: AppColors.textNavy,
  },
  reasonPreview: {
    backgroundColor: "#f4f5f7",
    borderRadius: 5,
    padding: 10,
  },
  reasonPreviewText: {
    fontSize: 14,
    color: AppColors.slate800,
    lineHeight: 20,
  },
});
