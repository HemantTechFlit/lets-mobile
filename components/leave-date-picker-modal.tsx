import { AppColors } from "@/constants/colors";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

/** Today (not selected) — light gray fill */
const TODAY_RING = "#e8eaed";

export type LeaveDatePickerModalProps = {
  visible: boolean;
  value: Date;
  onClose: () => void;
  onConfirm: (date: Date) => void;
};

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
}

function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

type GridCell = {
  date: Date;
  inCurrentMonth: boolean;
};

function buildMonthGrid(viewYear: number, viewMonth: number): GridCell[][] {
  const firstDow = new Date(viewYear, viewMonth, 1).getDay();
  const n = daysInMonth(viewYear, viewMonth);

  const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
  const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
  const daysPrevMonth = daysInMonth(prevYear, prevMonth);

  const cells: GridCell[] = [];

  for (let i = 0; i < firstDow; i++) {
    const dayNum = daysPrevMonth - firstDow + 1 + i;
    cells.push({
      date: startOfDay(new Date(prevYear, prevMonth, dayNum)),
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= n; d++) {
    cells.push({
      date: startOfDay(new Date(viewYear, viewMonth, d)),
      inCurrentMonth: true,
    });
  }

  let nextDay = 1;
  const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
  const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
  while (cells.length % 7 !== 0) {
    cells.push({
      date: startOfDay(new Date(nextYear, nextMonth, nextDay)),
      inCurrentMonth: false,
    });
    nextDay += 1;
  }

  const rows: GridCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }
  return rows;
}

export function LeaveDatePickerModal({
  visible,
  value,
  onClose,
  onConfirm,
}: LeaveDatePickerModalProps) {
  const { t, i18n } = useTranslation();
  const { width: winW } = useWindowDimensions();
  const cardW = Math.min(winW - 40, 336);

  const [viewYear, setViewYear] = useState(value.getFullYear());
  const [viewMonth, setViewMonth] = useState(value.getMonth());
  const [selected, setSelected] = useState<Date>(() => startOfDay(value));

  useEffect(() => {
    if (!visible) return;
    const v = startOfDay(value);
    setSelected(v);
    setViewYear(v.getFullYear());
    setViewMonth(v.getMonth());
  }, [visible, value]);

  const monthTitle = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1);
    const locale =
      i18n.language === "vi"
        ? "vi-VN"
        : i18n.language === "ja"
          ? "ja-JP"
          : i18n.language === "zh" || i18n.language.startsWith("zh")
            ? "zh-CN"
            : "en-US";
    return d.toLocaleDateString(locale, { month: "long", year: "numeric" });
  }, [viewYear, viewMonth, i18n.language]);

  const weekdayLabels = t("datePicker.weekdays", {
    returnObjects: true,
  }) as string[];

  const grid = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const pickCell = (cell: GridCell) => {
    setSelected(cell.date);
    if (!cell.inCurrentMonth) {
      setViewYear(cell.date.getFullYear());
      setViewMonth(cell.date.getMonth());
    }
  };

  /** Column width (weekday + dates align). Row height smaller = tighter vertical rhythm. */
  const colWidth = Math.floor((cardW - 28) / 7.2);
  const dayRowHeight = Math.max(30, Math.min(colWidth - 6, 40));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.card, { width: cardW }]}
          onPress={(e) => e.stopPropagation?.()}
        >
          <View style={styles.navRow}>
            <TouchableOpacity
              onPress={goPrevMonth}
              hitSlop={14}
              style={styles.chevronHit}
              accessibilityRole="button"
              accessibilityLabel={t("datePicker.prevMonth")}
            >
              <Text style={styles.chevron}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.monthTitle}>{monthTitle}</Text>
            <TouchableOpacity
              onPress={goNextMonth}
              hitSlop={14}
              style={styles.chevronHit}
              accessibilityRole="button"
              accessibilityLabel={t("datePicker.nextMonth")}
            >
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <View style={styles.weekRow}>
              {weekdayLabels.map((l, i) => (
                <View
                  key={`wk-${i}`}
                  style={[styles.weekCell, { width: colWidth }]}
                >
                  <Text style={styles.weekday}>{l}</Text>
                </View>
              ))}
            </View>

            {grid.map((row, ri) => (
              <View key={ri} style={styles.dayRow}>
                {row.map((cell, ci) => {
                  const d = cell.date;
                  const isSel = sameCalendarDay(d, selected);
                  const isToday = sameCalendarDay(d, startOfDay(new Date()));
                  const muted = !cell.inCurrentMonth;

                  return (
                    <TouchableOpacity
                      key={`${d.getTime()}-${ri}-${ci}`}
                      style={[
                        styles.dayOuter,
                        { width: colWidth, height: dayRowHeight },
                      ]}
                      onPress={() => pickCell(cell)}
                      accessibilityRole="button"
                      accessibilityLabel={`${d.getMonth() + 1}/${d.getDate()}`}
                      accessibilityState={{ selected: isSel }}
                    >
                      <View
                        style={[
                          styles.dayCircle,
                          isSel && styles.dayCircleSelected,
                          !isSel && isToday && styles.dayCircleToday,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayNum,
                            muted && styles.dayNumMuted,
                            isSel && styles.dayNumSelected,
                          ]}
                        >
                          {d.getDate()}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.footer}>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Text style={styles.footerCancel}>{t("datePicker.cancel")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onConfirm(startOfDay(selected))}
              hitSlop={12}
            >
              <Text style={styles.footerOk}>{t("datePicker.ok")}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 12,
    overflow: "hidden",
    elevation: 16,
    shadowColor: AppColors.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 8,
  },
  chevronHit: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  chevron: {
    fontSize: 26,
    fontWeight: "300",
    color: AppColors.textNavy,
    lineHeight: 30,
  },
  monthTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "400",
    color: AppColors.black,
    letterSpacing: 0.2,
  },
  body: {
    paddingHorizontal: 8,
    paddingTop: 0,
    paddingBottom: 4,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
    marginBottom: 2,
    paddingBottom: 0,
  },
  weekCell: {
    alignItems: "center",
    justifyContent: "center",
    height: 18,
  },
  weekday: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 14,
    color: AppColors.gray500,
    letterSpacing: -0.2,
  },
  dayRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
    marginVertical: 0,
  },
  dayOuter: {
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircleSelected: {
    backgroundColor: AppColors.primary,
    borderRadius: 5,
  },
  dayCircleToday: {
    backgroundColor: TODAY_RING,
  },
  dayNum: {
    fontSize: 14,
    fontWeight: "600",
    color: AppColors.black,
  },
  dayNumMuted: {
    color: "#c4c9d2",
    fontWeight: "500",
  },
  dayNumSelected: {
    color: AppColors.white,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 32,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AppColors.borderLight,
  },
  footerCancel: {
    fontSize: 13,
    fontWeight: "700",
    color: AppColors.gray500,
    letterSpacing: 0.6,
  },
  footerOk: {
    fontSize: 13,
    fontWeight: "700",
    color: AppColors.primary,
    letterSpacing: 0.6,
  },
});
