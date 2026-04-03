import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { Clock, History } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import showToast, {
  PUNCH_SUCCESS_VISIBILITY_MS,
  showPunchSuccessToast,
} from "@/app/utils/toast";
import { LanguageToggle } from "@/components/language-toggle";
import {
  ATTENDANCE_BASE_SITES,
  type AttendanceSiteBase,
} from "@/constants/attendance-sites";
import { AppColors } from "@/constants/colors";
import { useLocation } from "@/hooks/use-location";
import {
  getAllAttendancePunches,
  initAttendancePunchDb,
  insertAttendancePunch,
  type AttendancePunchRecord,
} from "@/lib/attendance-punch-db";
import { haversineMeters } from "@/lib/geo";

type SiteWithRuntime = AttendanceSiteBase & { runtimeDistanceM: number };

const pad2 = (n: number) => String(n).padStart(2, "0");

const formatHM = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

const formatHMS = (d: Date) =>
  `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

const dayKeyFromMs = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/** US-1201: 0:00–11:59 → 出勤, 12:00–23:59 → 退勤 */
const statusFromHour = (hours: number): "start" | "end" =>
  hours < 12 ? "start" : "end";

const defaultStatusFromTime = () => statusFromHour(new Date().getHours());

const AttendenceScreen = () => {
  const { t } = useTranslation();
  const siteLabel = useCallback(
    (siteId: string, storedFallback?: string) =>
      t(`attendance.sites.${siteId}`, {
        defaultValue: storedFallback ?? "",
      }),
    [t],
  );
  const { height: windowHeight } = useWindowDimensions();
  const [tab, setTab] = useState<"work" | "history">("work");
  const [status, setStatus] = useState<"start" | "end">(defaultStatusFromTime);

  useFocusEffect(
    useCallback(() => {
      setStatus(statusFromHour(new Date().getHours()));
    }, []),
  );

  const historyEmptyCardMinHeight = Math.min(
    Math.max(windowHeight * 0.22, 140),
    260,
  );

  const { fetchCurrentPosition } = useLocation();
  const [deviceCoords, setDeviceCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const sites: SiteWithRuntime[] = useMemo(() => {
    return ATTENDANCE_BASE_SITES.map((s) => ({
      ...s,
      runtimeDistanceM: deviceCoords
        ? Math.round(
            haversineMeters(deviceCoords, {
              latitude: s.latitude,
              longitude: s.longitude,
            }),
          )
        : s.distance,
    }));
  }, [deviceCoords]);

  const [isOpen, setIsOpen] = useState(false);
  const [selectedSite, setSelectedSite] = useState<SiteWithRuntime | null>(
    () => ({
      ...ATTENDANCE_BASE_SITES[0],
      runtimeDistanceM: ATTENDANCE_BASE_SITES[0].distance,
    }),
  );
  const [punchHistory, setPunchHistory] = useState<AttendancePunchRecord[]>([]);
  const [punchCooldown, setPunchCooldown] = useState(false);
  const [cooldownKind, setCooldownKind] = useState<"start" | "end" | null>(
    null,
  );
  const [punchFeedbackBanner, setPunchFeedbackBanner] = useState<{
    message: string;
    recordedTime: string;
  } | null>(null);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const punchBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
      if (punchBannerTimerRef.current) {
        clearTimeout(punchBannerTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setSelectedSite((prev) => {
      if (sites.length === 0) return null;
      if (!prev) return sites[0];
      return sites.find((s) => s.id === prev.id) ?? sites[0];
    });
  }, [sites]);

  useFocusEffect(
    useCallback(() => {
      if (tab !== "work") return;
      let cancelled = false;
      (async () => {
        const c = await fetchCurrentPosition();
        if (!cancelled && c) setDeviceCoords(c);
      })();
      return () => {
        cancelled = true;
      };
    }, [tab, fetchCurrentPosition]),
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await initAttendancePunchDb();
        const rows = await getAllAttendancePunches();
        if (alive) setPunchHistory(rows);
      } catch {
        if (alive) setPunchHistory([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const historySections = useMemo(() => {
    const sorted = [...punchHistory].sort((a, b) => b.at - a.at);
    const sections: {
      dayKey: string;
      label: string;
      items: AttendancePunchRecord[];
    }[] = [];
    for (const record of sorted) {
      const dk = dayKeyFromMs(record.at);
      const last = sections[sections.length - 1];
      const d = new Date(record.at);
      if (last && last.dayKey === dk) {
        last.items.push(record);
      } else {
        sections.push({
          dayKey: dk,
          label: t("date.full", {
            year: d.getFullYear(),
            month: d.getMonth() + 1,
            day: d.getDate(),
          }),
          items: [record],
        });
      }
    }
    return sections;
  }, [punchHistory, t]);

  const handlePunch = async () => {
    if (punchCooldown || !selectedSite) return;

    const type = status === "start" ? "start" : "end";
    setCooldownKind(type);
    setPunchCooldown(true);
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
    }

    // null when no permission, GPS unavailable (see useLocation), or no fix.
    const coords = await fetchCurrentPosition();
    const at = Date.now();
    const siteId = selectedSite.id;
    const canonicalSiteName =
      ATTENDANCE_BASE_SITES.find((s) => s.id === siteId)?.name ??
      selectedSite.name;
    const siteDisplay = siteLabel(siteId);
    const recordedTime = formatHMS(new Date(at));
    const id = `${at}-${Math.random().toString(36).slice(2, 9)}`;

    const record: AttendancePunchRecord = {
      id,
      type,
      siteId,
      siteName: canonicalSiteName,
      at,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
    };

    try {
      await insertAttendancePunch(record);
      setPunchHistory((prev) => [record, ...prev]);
    } catch {
      showToast(t("attendance.toastSaveFailed"), "error");
      setPunchCooldown(false);
      setCooldownKind(null);
      return;
    }

    const actionLabel =
      type === "start" ? t("attendance.clockIn") : t("attendance.clockOut");
    const message = t("attendance.punchRecorded", {
      site: siteDisplay,
      action: actionLabel,
    });

    setPunchFeedbackBanner({ message, recordedTime });
    if (punchBannerTimerRef.current) {
      clearTimeout(punchBannerTimerRef.current);
    }
    punchBannerTimerRef.current = setTimeout(() => {
      setPunchFeedbackBanner(null);
      punchBannerTimerRef.current = null;
    }, PUNCH_SUCCESS_VISIBILITY_MS);

    showPunchSuccessToast(message);

    cooldownTimerRef.current = setTimeout(() => {
      setPunchCooldown(false);
      setCooldownKind(null);
      cooldownTimerRef.current = null;
    }, PUNCH_SUCCESS_VISIBILITY_MS);
  };

  const punchButtonLabel = punchCooldown
    ? cooldownKind === "start"
      ? t("attendance.punchedIn")
      : t("attendance.punchedOut")
    : t("attendance.punch");

  return (
    <SafeAreaView
      style={[styles.container, tab === "history" && styles.containerHistory]}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("attendance.title")}</Text>

        <LanguageToggle />
      </View>

      {/* Top Tabs */}
      <View
        style={[styles.switch, { paddingVertical: 3, paddingHorizontal: 3 }]}
      >
        <TouchableOpacity
          style={[styles.switchBtn, tab === "work" && styles.switchActive]}
          onPress={() => setTab("work")}
        >
          <Text
            style={{
              fontWeight: "600",
              color: tab === "work" ? "white" : undefined,
            }}
          >
            {t("attendance.tabPunch")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.switchBtn, tab === "history" && styles.switchActive]}
          onPress={() => {
            setTab("history");
            setPunchFeedbackBanner(null);
          }}
        >
          <Text
            style={{
              fontWeight: "600",
              color: tab === "history" ? "white" : undefined,
            }}
          >
            {t("attendance.tabHistory")}
          </Text>
        </TouchableOpacity>
      </View>

      {tab === "work" ? (
        <ScrollView
          style={styles.workScroll}
          contentContainerStyle={styles.workScrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Dropdown */}

          <View style={{ position: "relative" }}>
            <Text style={styles.label}>{t("attendance.selectSite")}</Text>

            <TouchableOpacity
              style={styles.dropdown}
              onPress={() => setIsOpen(!isOpen)}
            >
              <Text>{selectedSite ? siteLabel(selectedSite.id) : ""}</Text>
              <Ionicons
                name={isOpen ? "chevron-up" : "chevron-down"}
                size={15}
                color={AppColors.chevronMuted}
              />
            </TouchableOpacity>

            {isOpen && (
              <View style={styles.dropdownList}>
                {sites.map((site) => {
                  const isSelected = selectedSite?.id === site.id;

                  return (
                    <TouchableOpacity
                      key={site.id}
                      style={[
                        styles.dropdownItem,
                        isSelected && styles.selectedItem,
                      ]}
                      onPress={() => {
                        setSelectedSite(site);
                        setIsOpen(false);
                      }}
                    >
                      <View style={styles.dropdownItemTextCol}>
                        <Text style={styles.dropdownText}>
                          {siteLabel(site.id)}
                        </Text>
                      </View>

                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={16}
                          color={AppColors.iconGray}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Location Card */}
          <View style={styles.card}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor:
                    selectedSite?.id === "1"
                      ? AppColors.textMuted
                      : AppColors.primary,
                },
              ]}
            >
              <Ionicons
                name="location-outline"
                size={20}
                color={AppColors.white}
              />
            </View>

            <View style={styles.cardTextColumn}>
              <Text style={styles.cardTitle}>
                {selectedSite ? siteLabel(selectedSite.id) : ""}
              </Text>
              {selectedSite?.id === "1" && (
                <Text style={styles.cardSubtitle}>
                  {t("attendance.punchWithoutSite")}
                </Text>
              )}
            </View>
          </View>

          {/* Status Switch */}
          <View
            style={[
              styles.switch,
              {
                borderRadius: 7,
                borderWidth: 1,
                borderColor: AppColors.border,
                overflow: "hidden",
                backgroundColor: AppColors.white,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.switchBtn,
                status === "start" && { backgroundColor: AppColors.primary },
                { padding: 13 },
              ]}
              onPress={() => setStatus("start")}
            >
              <Text style={status === "start" && { color: AppColors.white }}>
                {t("attendance.clockIn")}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.switchBtn,
                status === "end" && {
                  backgroundColor: AppColors.interactiveBlue,
                },
              ]}
              onPress={() => setStatus("end")}
            >
              <Text style={status === "end" && { color: AppColors.white }}>
                {t("attendance.clockOut")}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Action Button */}
          <TouchableOpacity
            style={[styles.greenBtn, punchCooldown && styles.greenBtnDisabled]}
            onPress={handlePunch}
            disabled={punchCooldown}
            activeOpacity={0.85}
          >
            <Text style={{ color: AppColors.white, fontWeight: "600" }}>
              {punchButtonLabel}
            </Text>
          </TouchableOpacity>

          {punchFeedbackBanner && (
            <View style={styles.punchFeedbackCard}>
              <Text style={styles.punchFeedbackLine1}>
                <Text style={styles.punchFeedbackBullet}>● </Text>
                {punchFeedbackBanner.message}
              </Text>
              <Text style={styles.punchFeedbackLine2}>
                {t("attendance.recordedAt", {
                  time: punchFeedbackBanner.recordedTime,
                })}
              </Text>
            </View>
          )}
        </ScrollView>
      ) : (
        <View style={styles.historyRoot}>
          {punchHistory.length === 0 ? (
            <View
              style={[
                styles.historyEmptyCard,
                { minHeight: historyEmptyCardMinHeight },
              ]}
            >
              <History size={50} color={AppColors.textMuted} />
              <Text style={styles.historyEmptyText} accessibilityRole="text">
                {t("attendance.historyEmpty")}
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.historyScroll}
              contentContainerStyle={styles.historyScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {historySections.map((section) => (
                <View key={section.dayKey} style={styles.historySection}>
                  <Text style={styles.historyDateHeader}>{section.label}</Text>
                  {section.items.map((record) => (
                    <View key={record.id} style={[styles.historyRowCard]}>
                      <View
                        style={[
                          styles.historyIconBox,
                          {
                            backgroundColor:
                              record.type === "start"
                                ? AppColors.primary
                                : AppColors.interactiveBlue,
                          },
                        ]}
                      >
                        <Clock size={20} color={AppColors.white} />
                      </View>

                      <View style={styles.historyRowBody}>
                        <View style={styles.historyRowTop}>
                          <Text style={[styles.historyTypeLabel]}>
                            {record.type === "start"
                              ? t("attendance.clockIn")
                              : t("attendance.clockOut")}
                          </Text>
                          <View
                            style={[
                              styles.historyTimeBadge,
                              {
                                backgroundColor:
                                  record.type === "start"
                                    ? AppColors.primary
                                    : AppColors.interactiveBlue,
                              },
                            ]}
                          >
                            <Text style={styles.historyTimeBadgeText}>
                              {formatHM(new Date(record.at))}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.historySiteName}>
                          {siteLabel(record.siteId, record.siteName)}
                        </Text>
                        <Text style={styles.historyRecordedLine}>
                          {t("attendance.recordedAt", {
                            time: formatHMS(new Date(record.at)),
                          })}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </SafeAreaView>
  );
};

export default AttendenceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.screenBg,
    paddingHorizontal: 16,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#2C3E50",
    paddingHorizontal: 1,
    paddingVertical: 1,
  },

  switch: {
    flexDirection: "row",
    backgroundColor: AppColors.switchTrack,
    borderRadius: 30,
    marginBottom: 16,
  },

  switchBtn: {
    flex: 1,
    padding: 10,
    alignItems: "center",
  },

  switchActive: {
    backgroundColor: AppColors.primary,
    borderRadius: 50,
  },

  blue: {},

  label: {
    marginBottom: 12,
    fontWeight: "700",
    marginTop: 15,
    color: AppColors.textDark,
  },

  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: AppColors.white,
    padding: 8,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: AppColors.border,
  },
  dropdownList: {
    position: "absolute",
    top: 95, // 👈 adjust based on your UI
    left: 0,
    right: 0,

    backgroundColor: AppColors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppColors.border,

    paddingVertical: 8,

    zIndex: 999, // 👈 VERY IMPORTANT
    elevation: 5, // Android shadow
  },

  dropdownHeader: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    color: AppColors.gray500,
  },

  dropdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 3,
  },

  selectedItem: {
    backgroundColor: AppColors.surfaceSelected,
    borderRadius: 8,
  },

  dropdownText: {
    fontWeight: "500",
  },

  dropdownItemTextCol: {
    flex: 1,
    minWidth: 0,
  },

  dropdownMeta: {
    marginTop: 2,
    fontSize: 11,
    color: AppColors.gray500,
  },

  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: AppColors.white,
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: AppColors.border,
  },

  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },

  cardTextColumn: {
    flex: 1,
    minWidth: 0,
  },

  cardTitle: {
    fontWeight: "600",
  },

  cardSubtitle: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "500",
    color: AppColors.gray500,
    lineHeight: 18,
  },

  greenBtn: {
    backgroundColor: AppColors.primary,
    padding: 19,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 10,
  },

  greenBtnDisabled: {
    opacity: 0.55,
  },

  punchFeedbackCard: {
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#E3FCEF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ABF5D1",
  },

  punchFeedbackLine1: {
    fontSize: 14,
    fontWeight: "600",
    color: AppColors.successGreen,
    lineHeight: 20,
  },

  punchFeedbackBullet: {
    color: AppColors.primary,
    fontSize: 14,
    fontWeight: "700",
  },

  punchFeedbackLine2: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.successGreen,
  },

  workScroll: {
    flex: 1,
    width: "100%",
  },

  workScrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },

  containerHistory: {
    backgroundColor: "#F5F7FA",
  },

  historyRoot: {
    flex: 1,
    width: "100%",
    marginTop: 8,
  },

  historyEmptyCard: {
    width: "100%",
    alignSelf: "stretch",
    backgroundColor: AppColors.white,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: AppColors.border,
    marginTop: 10,
  },

  historyEmptyText: {
    fontSize: 15,
    color: AppColors.textDark,
    textAlign: "center",
  },

  historyScroll: {
    flex: 1,
    width: "100%",
  },

  historyScrollContent: {
    paddingBottom: 24,
    paddingTop: 4,
  },

  historySection: {
    marginBottom: 8,
  },

  historyDateHeader: {
    fontSize: 16,
    fontWeight: "700",
    color: AppColors.textDark,
    marginBottom: 12,
  },

  historyRowCard: {
    flexDirection: "row",
    backgroundColor: AppColors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    alignItems: "flex-start",
    borderWidth: 2,
    borderColor: "#e1e4e8",
  },

  historyIconBox: {
    width: 37,
    height: 37,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  historyRowBody: {
    minWidth: 0,
  },

  historyRowTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },

  historyTypeLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.textDark,
  },

  historyTypeEnd: {
    color: AppColors.interactiveBlue,
  },

  historyTimeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },

  historyTimeBadgeText: {
    color: AppColors.white,
    fontSize: 14,
    fontWeight: "600",
  },

  historySiteName: {
    fontSize: 14,
    color: AppColors.textDark,
    marginBottom: 4,
    fontWeight: "500",
  },

  historyCoordsLine: {
    fontSize: 12,
    color: AppColors.slate500,
    marginBottom: 4,
  },

  historyRecordedLine: {
    fontSize: 14,
    color: AppColors.textDark,
    fontWeight: "500",
  },
});
