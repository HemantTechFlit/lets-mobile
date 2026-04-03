import { AppColors } from "@/constants/colors";
import { useAppLanguage } from "@/contexts/app-language-context";
import type { AppLanguage } from "@/types/app-language";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

export type { AppLanguage };

const OPTIONS: {
  value: AppLanguage;
  short: string;
  a11y: string;
}[] = [
  { value: "JP", short: "JP", a11y: "日本語" },
  { value: "VI", short: "VI", a11y: "Tiếng Việt" },
  { value: "EN", short: "EN", a11y: "English" },
  { value: "ZH", short: "ZH", a11y: "中文" },
];

type AnchorRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type LanguageToggleProps = {
  value?: AppLanguage;
  onChange?: (lang: AppLanguage) => void;
  containerStyle?: StyleProp<ViewStyle>;
  activeBackgroundColor?: string;
  borderColor?: string;
  compact?: boolean;
};

export const LanguageToggle = ({
  value: valueProp,
  onChange: onChangeProp,
  containerStyle,
  activeBackgroundColor = AppColors.primary,
  borderColor = AppColors.borderNeutral,
  compact = false,
}: LanguageToggleProps) => {
  const ctx = useAppLanguage();
  const value = valueProp ?? ctx.language;
  const onChange = onChangeProp ?? ctx.setLanguage;

  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const triggerRef = useRef<View>(null);

  const pad = compact
    ? { paddingVertical: 8, paddingHorizontal: 10 }
    : { paddingVertical: 10, paddingHorizontal: 12 };

  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];

  const openMenu = useCallback(() => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      setOpen(true);
    });
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setAnchor(null);
  }, []);

  const pick = useCallback(
    (lang: AppLanguage) => {
      void onChange(lang);
      closeMenu();
    },
    [onChange, closeMenu],
  );

  /** Match dropdown width to measured trigger; align same horizontal bounds as the button. */
  const menuWidth = anchor?.width ?? 0;
  const menuLeft = anchor ? anchor.x : 0;
  const menuTop = anchor ? anchor.y + anchor.height + 4 : 0;

  return (
    <View ref={triggerRef} collapsable={false} style={containerStyle}>
      <TouchableOpacity
        style={[styles.trigger, pad, { borderColor }]}
        onPress={openMenu}
        accessibilityRole="button"
        accessibilityLabel={`Language: ${current.a11y}`}
        accessibilityState={{ expanded: open }}
      >
        <Text style={styles.triggerLabel}>{current.short}</Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={compact ? 16 : 18}
          color={AppColors.textDark}
        />
      </TouchableOpacity>

      <Modal
        visible={open && anchor != null}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
        statusBarTranslucent
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={closeMenu} />
          {anchor ? (
            <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              <View
                style={[
                  styles.menu,
                  {
                    top: menuTop,
                    left: menuLeft,
                    width: menuWidth,
                    borderColor,
                  },
                ]}
              >
                {OPTIONS.map((opt) => {
                  const selected = opt.value === value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.menuRow,
                        selected && {
                          backgroundColor: activeBackgroundColor,
                        },
                      ]}
                      onPress={() => pick(opt.value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={opt.a11y}
                    >
                      <Text
                        style={[
                          styles.menuRowLabel,
                          selected && styles.menuRowLabelOnAccent,
                        ]}
                      >
                        {opt.short}
                      </Text>
                      {selected ? (
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color={AppColors.white}
                        />
                      ) : (
                        <View style={styles.checkPlaceholder} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: AppColors.white,
  },
  triggerLabel: {
    fontWeight: "700",
    color: AppColors.textDark,
    minWidth: 28,
    textAlign: "center",
  },
  modalRoot: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  menu: {
    position: "absolute",
    backgroundColor: AppColors.white,
    borderRadius: 10,
    borderWidth: 1,
    shadowColor: AppColors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 6,
    borderRadius: 8,
    marginHorizontal: 2,
    marginVertical: 2,
  },
  menuRowLabel: {
    fontWeight: "700",
    color: AppColors.textDark,
    fontSize: 15,
  },
  menuRowLabelOnAccent: {
    color: AppColors.white,
  },
  checkPlaceholder: {
    width: 18,
    height: 18,
  },
});
