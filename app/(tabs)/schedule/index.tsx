import showToast from "@/app/utils/toast";
import { LanguageToggle } from "@/components/language-toggle";
import { MediaPostCard } from "@/components/media-post-card";
import { MediaPostModal } from "@/components/media-post-modal";
import type { MediaPostRecord } from "@/components/media-post-types";
import {
  ProjectDetailModal,
  type ProjectDetail,
} from "@/components/project-detail-modal";
import { SiteSelectDropdown } from "@/components/site-select-dropdown";
import { AppColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import type { TFunction } from "i18next";
import { ImageIcon, Plus } from "lucide-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type CalendarDate = {
  day: number;
  current: boolean;
};

const screenWidth = Dimensions.get("window").width;
const SCREEN_PADDING = 32; // SafeAreaView (16 + 16)
const CALENDAR_PADDING = 32; // inner wrapper (16 + 16)

const cellSize = (screenWidth - SCREEN_PADDING - CALENDAR_PADDING) / 7;

/** Demo project ids (order matches calendar badge colors A→D). */
const SCHEDULE_PROJECT_IDS = ["1", "2", "3", "4"] as const;

function buildScheduleProjectDetail(t: TFunction, id: string): ProjectDetail {
  const base = `schedule.projects.${id}`;
  const rawMembers = t(`${base}.members`, { returnObjects: true });
  const members = Array.isArray(rawMembers)
    ? rawMembers.map((m) => String(m))
    : [];
  return {
    id,
    title: t(`${base}.title`),
    dateRange: t(`${base}.dateRange`),
    address: t(`${base}.address`),
    periodFull: t(`${base}.periodFull`),
    scale: t(`${base}.scale`),
    supervisor: t(`${base}.supervisor`),
    members,
  };
}

const WorkScreen = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const weekdays = t("schedule.weekdays", { returnObjects: true }) as string[];
  const [tab, setTab] = useState<"work" | "photo">("work");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const selectedProject = useMemo(
    () =>
      selectedProjectId
        ? buildScheduleProjectDetail(t, selectedProjectId)
        : null,
    [selectedProjectId, t],
  );
  const [photoSiteFilterId, setPhotoSiteFilterId] = useState<string | null>(
    null,
  );
  const [mediaPostOpen, setMediaPostOpen] = useState(false);
  const [mediaPosts, setMediaPosts] = useState<MediaPostRecord[]>([]);

  const siteSelectItems = useMemo(
    () =>
      SCHEDULE_PROJECT_IDS.map((id) => ({
        id,
        label: t(`schedule.projects.${id}.title`),
      })),
    [t],
  );

  const photoFeedPosts = useMemo(() => {
    if (photoSiteFilterId === null) return mediaPosts;
    return mediaPosts.filter((p) => p.siteId === photoSiteFilterId);
  }, [mediaPosts, photoSiteFilterId]);

  const showPhotoMainEmptyState = mediaPosts.length === 0;

  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDay = today.getDate();

  //  Get days in month
  const getCalendarDates = (): CalendarDate[] => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const dates: CalendarDate[] = [];

    //  Previous month
    for (let i = 0; i < firstDay; i++) {
      dates.push({
        day: prevMonthDays - firstDay + i + 1,
        current: false,
      });
    }

    //  Current month
    for (let i = 1; i <= totalDays; i++) {
      dates.push({
        day: i,
        current: true,
      });
    }

    //  Next month (FIXED)
    let nextMonthDay = 1;
    while (dates.length % 7 !== 0) {
      dates.push({
        day: nextMonthDay,
        current: false,
      });
      nextMonthDay++;
    }

    return dates;
  };

  const dates = getCalendarDates();

  //  Month navigation
  const goPrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const goNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const getTasksForDate = (date: number) => {
    const colors = [
      "#F59E0B",
      AppColors.blue500,
      AppColors.green500,
      AppColors.red500,
    ];

    const count = (date % 4) + 1; // generate 1–4 tasks dynamically

    const tasks = Array.from({ length: count }).map((_, i) => ({
      color: colors[i],
      projectId: SCHEDULE_PROJECT_IDS[i],
    }));

    // ✅ Alternate last task color (ONLY if third project exists)
    if (tasks.length >= 3) {
      const isEven = date % 2 === 0;

      tasks[tasks.length - 1] = {
        ...tasks[tasks.length - 1],
        color: isEven ? AppColors.red500 : AppColors.green500, // RED / GREEN
      };
    }

    return tasks;
  };

  const chunkIntoWeeks = (dates: CalendarDate[]): CalendarDate[][] => {
    const weeks: CalendarDate[][] = [];

    for (let i = 0; i < dates.length; i += 7) {
      weeks.push(dates.slice(i, i + 7));
    }

    return weeks;
  };

  const weeks = chunkIntoWeeks(dates);

  return (
    <SafeAreaView
      style={[styles.container, tab === "photo" && styles.containerPhotoTab]}
    >
      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProjectId(null)}
      />

      <MediaPostModal
        visible={mediaPostOpen}
        onClose={() => setMediaPostOpen(false)}
        sites={siteSelectItems}
        onSubmit={(post) => {
          setMediaPosts((prev) => [post, ...prev]);
          showToast(t("schedule.toastSent"), "success");
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{t("schedule.title")}</Text>

          <LanguageToggle />
        </View>

        {/* Tabs */}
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
              {t("schedule.tabWork")}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.switchBtn, tab === "photo" && styles.switchActive]}
            onPress={() => setTab("photo")}
          >
            <Text
              style={{
                fontWeight: "600",
                color: tab === "photo" ? "white" : undefined,
              }}
            >
              {t("schedule.tabPhoto")}
            </Text>
          </TouchableOpacity>
        </View>

        {tab === "work" ? (
          <>
            <View style={styles.card}>
              <Text style={styles.label}>{t("schedule.selectDate")}</Text>

              {/* Month Header */}
              <View style={styles.monthHeader}>
                <TouchableOpacity onPress={goPrevMonth}>
                  <Ionicons name="chevron-back" size={20} />
                </TouchableOpacity>

                <Text style={styles.monthText}>
                  {t("schedule.monthYear", { year, month: month + 1 })}
                </Text>

                <TouchableOpacity onPress={goNextMonth}>
                  <Ionicons name="chevron-forward" size={20} />
                </TouchableOpacity>
              </View>

              {/* Week Days + Dates */}
              <View style={{ paddingHorizontal: 16 }}>
                <View style={styles.weekRow}>
                  {weekdays.map((d, i) => (
                    <Text
                      key={i}
                      style={[
                        styles.weekText,
                        {
                          color:
                            i === 0
                              ? AppColors.red500
                              : i === 6
                                ? "#2196f3"
                                : "",
                        },
                      ]}
                    >
                      {d}
                    </Text>
                  ))}
                </View>

                <View>
                  {weeks.map((week, rowIndex) => (
                    <View key={rowIndex} style={{ flexDirection: "row" }}>
                      {week.map((item, colIndex) => {
                        const tasks = item.current
                          ? getTasksForDate(item.day)
                          : [];

                        const visibleTasks = tasks.slice(0, 3);
                        const extraCount = tasks.length - 3;

                        const isToday =
                          item.current &&
                          year === todayYear &&
                          month === todayMonth &&
                          item.day === todayDay;

                        return (
                          <View
                            key={colIndex}
                            style={[
                              styles.cell,
                              {
                                backgroundColor: !item.current
                                  ? AppColors.surfaceSubtle
                                  : undefined,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.dateText,
                                !item.current && styles.inactiveDate,
                                isToday && styles.todayDateText,
                              ]}
                            >
                              {item.day}
                            </Text>

                            {item.current && (
                              <View style={styles.badgeContainer}>
                                {visibleTasks.map((task, i) => {
                                  const badgeShort = t(
                                    `schedule.projectBadges.${task.projectId}`,
                                  );
                                  return (
                                    <TouchableOpacity
                                      key={i}
                                      activeOpacity={0.85}
                                      style={[
                                        styles.badge,
                                        { backgroundColor: task.color },
                                      ]}
                                      onPress={() => {
                                        setSelectedProjectId(task.projectId);
                                      }}
                                      accessibilityRole="button"
                                      accessibilityLabel={t(
                                        "schedule.openDetail",
                                        {
                                          label: badgeShort,
                                        },
                                      )}
                                    >
                                      <Text style={styles.badgeText}>
                                        {badgeShort} …
                                      </Text>
                                    </TouchableOpacity>
                                  );
                                })}

                                {extraCount > 0 && (
                                  <Text style={styles.moreText}>
                                    {t("schedule.moreTasks", {
                                      count: extraCount,
                                    })}
                                  </Text>
                                )}
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.projectsSection}>
              <Text style={styles.projectsSectionTitle}>
                {t("schedule.allProjects")}
              </Text>
              {SCHEDULE_PROJECT_IDS.map((projectId) => {
                const project = buildScheduleProjectDetail(t, projectId);
                return (
                  <TouchableOpacity
                    key={projectId}
                    activeOpacity={0.92}
                    style={[styles.projectCardShadowWrap]}
                    onPress={() => setSelectedProjectId(projectId)}
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel={t("schedule.projectA11y", {
                      title: project.title,
                      range: project.dateRange,
                    })}
                  >
                    <View style={styles.projectCard}>
                      <View
                        style={styles.projectAccent}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                      />
                      <View style={styles.projectBody}>
                        <Text style={styles.projectTitle}>{project.title}</Text>
                        <Text style={styles.projectDateRange}>
                          {project.dateRange}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : (
          <View style={styles.photoTabSection}>
            <SiteSelectDropdown
              label={t("schedule.filterBySite")}
              items={siteSelectItems}
              value={photoSiteFilterId}
              onChange={setPhotoSiteFilterId}
              placeholder={t("schedule.allSites")}
              allOptionLabel={t("schedule.allSites")}
              listTop={95}
              scheduleStyleLabel
            />

            {showPhotoMainEmptyState ? (
              <View style={styles.photoEmptyCard}>
                <ImageIcon
                  size={56}
                  color={AppColors.textMuted}
                  style={styles.photoEmptyIcon}
                />

                <Text style={styles.photoEmptyLine1}>
                  {t("schedule.photoEmpty1")}
                </Text>
                <Text style={styles.photoEmptyLine2}>
                  {t("schedule.photoEmpty2")}
                </Text>
              </View>
            ) : (
              <>
                {photoFeedPosts.length === 0 ? (
                  <Text style={styles.photoFilterEmpty}>
                    {t("schedule.photoFilterEmpty")}
                  </Text>
                ) : null}
                {photoFeedPosts.map((post) => (
                  <MediaPostCard
                    key={post.id}
                    post={post}
                    onDelete={(id) =>
                      setMediaPosts((prev) => prev.filter((p) => p.id !== id))
                    }
                  />
                ))}
              </>
            )}
          </View>
        )}
      </ScrollView>

      {tab === "photo" && (
        <TouchableOpacity
          style={[styles.photoFab, { bottom: 24 + insets.bottom, right: 20 }]}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel={t("schedule.fabPostPhoto")}
          onPress={() => setMediaPostOpen(true)}
        >
          <Plus size={25} color={AppColors.white} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

export default WorkScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.screenBg,
    padding: 16,
  },

  containerPhotoTab: {
    backgroundColor: "#F8FAFC",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
  },

  switch: {
    flexDirection: "row",
    backgroundColor: AppColors.switchTrack,
    borderRadius: 30,
    marginBottom: 16,
  },

  switchBtn: {
    flex: 1,
    padding: 12,
    alignItems: "center",
  },

  switchActive: {
    backgroundColor: AppColors.primary,
    borderRadius: 50,
  },

  card: {
    backgroundColor: AppColors.white,
    borderRadius: 16,
    paddingVertical: 20,
  },

  label: {
    marginBottom: 10,
    fontWeight: "600",
    paddingHorizontal: 16,
  },

  monthHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 35,
  },

  monthText: {
    fontSize: 16,
    fontWeight: "600",
  },

  weekRow: {
    flexDirection: "row",
  },

  weekText: {
    width: cellSize,
    textAlign: "center",
    fontWeight: "600",
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    paddingVertical: 8,
    backgroundColor: "#F9FAFB",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  cell: {
    width: cellSize,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    backgroundColor: AppColors.white,
  },

  dateText: {
    fontSize: 11,
    color: AppColors.gray700,
    height: 16,
    lineHeight: 16,
    marginLeft: 3,
  },
  badgeContainer: {
    marginTop: 4,
    gap: 2,
    alignItems: "center",
  },

  badge: {
    borderRadius: 6,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },

  badgeText: {
    fontSize: 9,
    color: AppColors.white,
    fontWeight: "600",
  },
  moreText: {
    fontSize: 9,
    color: AppColors.gray500,
  },
  inactiveDate: {
    color: AppColors.gray400,
  },

  todayDateText: {
    fontWeight: "700",
  },

  sunday: {
    color: AppColors.destructive,
  },

  saturday: {
    color: AppColors.blue500,
  },

  selectedDate: {
    color: "#1D4ED8",
    fontWeight: "700",
  },
  plusText: {
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
    color: AppColors.gray400,
    marginTop: 4,
  },
  emptyContainer: {
    height: 200,
    justifyContent: "center",
    alignItems: "center",
  },

  emptyText: {
    color: AppColors.gray400,
    fontSize: 14,
  },

  projectsSection: {
    marginTop: 20,
    width: "100%",
    paddingBottom: 24,
  },

  projectsSectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: AppColors.slate800,
    marginBottom: 14,
  },

  projectCardShadowWrap: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: AppColors.white,
    borderWidth: 2,
    borderColor: AppColors.border,
  },

  projectCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.white,
    borderRadius: 12,
    minHeight: 72,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },

  /** Inset vertical accent (not a left-edge border) */
  projectAccent: {
    width: 5,
    height: 55,
    borderRadius: 2.5,
    backgroundColor: AppColors.primary,
    marginRight: 12,
  },

  projectBody: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
  },

  projectTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.slate800,
    marginBottom: 6,
  },

  projectDateRange: {
    fontSize: 14,
    fontWeight: "400",
    color: AppColors.textMuted,
  },

  photoTabSection: {
    paddingBottom: 120,
  },

  photoFilterEmpty: {
    fontSize: 15,
    color: AppColors.slate500,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 16,
    fontWeight: "500",
  },

  photoEmptyCard: {
    marginTop: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 24,
    backgroundColor: AppColors.white,
    borderWidth: 2,
    borderColor: AppColors.border,
    borderRadius: 12,
  },

  photoEmptyIcon: {
    marginBottom: 16,
  },

  photoEmptyLine1: {
    fontSize: 16,
    color: AppColors.textMuted,
    textAlign: "center",
    marginBottom: 8,
    fontWeight: "500",
  },

  photoEmptyLine2: {
    fontSize: 16,
    color: AppColors.textMuted,
    textAlign: "center",
    fontWeight: "500",
  },

  photoFab: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: AppColors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: AppColors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
});
