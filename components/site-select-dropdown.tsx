import { AppColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

export type SiteSelectItem = { id: string; label: string };

export type SiteSelectDropdownProps = {
  label?: string;
  items: SiteSelectItem[];
  value: string | null;
  onChange: (value: string | null) => void;
  /** Shown in the trigger when `value` is null and `allOptionLabel` is not set */
  placeholder: string;
  /** When set, adds a list row and trigger label for “all sites” (value `null`). */
  allOptionLabel?: string;
  /**
   * Distance from top of the wrapper to the open list.
   * Schedule screen uses ~95 (matches attendance). Modals often use ~76–82.
   */
  listTop?: number;
  /** Adds top margin to the section label (schedule photo filter). */
  scheduleStyleLabel?: boolean;
  /** Optional style for the section label text */
  labelTextStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  /** When true, the control cannot be opened (e.g. during upload). */
  disabled?: boolean;
};

/**
 * Inline site picker matching schedule / attendance dropdown visuals
 * (`borderWidth: 2`, list with `#EAEBEF` selected row, checkmark).
 */
export function SiteSelectDropdown({
  label,
  items,
  value,
  onChange,
  placeholder,
  allOptionLabel,
  listTop = 95,
  scheduleStyleLabel = true,
  labelTextStyle,
  style,
  disabled = false,
}: SiteSelectDropdownProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const selectedLabel =
    value === null
      ? (allOptionLabel ?? placeholder)
      : (items.find((i) => i.id === value)?.label ?? placeholder);

  const showPlaceholderStyle = value === null && !allOptionLabel;

  return (
    <View style={[styles.wrap, style]}>
      {label ? (
        <Text
          style={[
            styles.sectionLabel,
            scheduleStyleLabel && styles.sectionLabelSchedule,
            labelTextStyle,
          ]}
        >
          {label}
        </Text>
      ) : null}

      <TouchableOpacity
        style={[styles.trigger, disabled && styles.triggerDisabled]}
        activeOpacity={0.85}
        disabled={disabled}
        onPress={() => !disabled && setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled }}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.triggerValue,
            showPlaceholderStyle && styles.triggerPlaceholder,
          ]}
        >
          {selectedLabel}
        </Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={15}
          color={AppColors.chevronMuted}
        />
      </TouchableOpacity>

      {open && !disabled && (
        <View style={[styles.list, { top: listTop }]}>
          {allOptionLabel ? (
            <TouchableOpacity
              style={[styles.row, value === null && styles.rowSelected]}
              activeOpacity={0.85}
              onPress={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              <View style={styles.rowTextCol}>
                <Text style={styles.rowText}>{allOptionLabel}</Text>
              </View>
              {value === null && (
                <Ionicons name="checkmark" size={16} color={AppColors.iconGray} />
              )}
            </TouchableOpacity>
          ) : null}
          {items.map((item) => {
            const isSelected = value === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.row, isSelected && styles.rowSelected]}
                activeOpacity={0.85}
                onPress={() => {
                  onChange(item.id);
                  setOpen(false);
                }}
              >
                <View style={styles.rowTextCol}>
                  <Text style={styles.rowText}>{item.label}</Text>
                </View>
                {isSelected && (
                  <Ionicons name="checkmark" size={16} color={AppColors.iconGray} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "relative",
    zIndex: 1,
    marginTop: 20,
  },

  sectionLabel: {
    marginBottom: 12,
    fontWeight: "700",
    color: AppColors.textDark,
  },

  sectionLabelSchedule: {
    marginTop: 15,
  },

  trigger: {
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

  triggerDisabled: {
    opacity: 0.55,
  },

  triggerValue: {
    flex: 1,
    marginRight: 8,
    minWidth: 0,
  },

  triggerPlaceholder: {
    color: AppColors.gray400,
  },

  list: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: AppColors.white,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 5,
    borderColor: AppColors.border,
    paddingVertical: 8,
    zIndex: 999,
    elevation: 5,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 3,
  },

  rowSelected: {
    backgroundColor: AppColors.surfaceSelected,
    borderRadius: 8,
  },

  rowText: {
    fontWeight: "500",
  },

  rowTextCol: {
    flex: 1,
    minWidth: 0,
  },
});
