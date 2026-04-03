import { AppColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Briefcase, CalendarIcon, MapPin, Users } from "lucide-react-native";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export type ProjectDetail = {
  id: string;
  title: string;
  dateRange: string;
  address: string;
  periodFull: string;
  scale: string;
  supervisor: string;
  members: string[];
};

const NAVY = "#1e3a8a";
const ICON = "#1e40af";

type ProjectDetailModalProps = {
  project: ProjectDetail | null;
  onClose: () => void;
};

export function ProjectDetailModal({
  project,
  onClose,
}: ProjectDetailModalProps) {
  const { t } = useTranslation();
  const visible = project !== null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
          accessibilityLabel={t("projectDetail.close")}
        />
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <View style={styles.headerTitles}>
              <Text style={styles.title}>{t("projectDetail.title")}</Text>
              <Text style={styles.subtitle}>
                {t("projectDetail.subtitle")}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel={t("projectDetail.close")}
            >
              <Ionicons name="close" size={20} color={AppColors.textMuted} />
            </TouchableOpacity>
          </View>

          {project && (
            <ScrollView
              style={styles.scroll}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.block}>
                <Text style={styles.label}>{t("projectDetail.siteName")}</Text>
                <Text style={styles.value}>{project.title}</Text>
              </View>

              <View style={styles.block}>
                <View style={styles.labelRow}>
                  <MapPin size={18} color={AppColors.textMuted} />
                  <Text style={styles.labelInline}>
                    {t("projectDetail.address")}
                  </Text>
                </View>
                <Text style={styles.value}>{project.address}</Text>
              </View>

              <View style={styles.block}>
                <View style={styles.labelRow}>
                  <CalendarIcon size={18} color={AppColors.textMuted} />
                  <Text style={styles.labelInline}>
                    {t("projectDetail.period")}
                  </Text>
                </View>
                <Text style={styles.value}>{project.periodFull}</Text>
              </View>

              <View style={styles.block}>
                <Text style={styles.label}>{t("projectDetail.scale")}</Text>
                <Text style={styles.value}>{project.scale}</Text>
              </View>

              <View style={styles.block}>
                <Text style={styles.labelInline}>
                  {t("projectDetail.supervisor")}
                </Text>
                <View style={styles.labelRow}>
                  <Briefcase size={18} color={AppColors.textMuted} />
                  <Text style={styles.value}>{project.supervisor}</Text>
                </View>
              </View>

              <View style={styles.block}>
                <Text style={styles.labelInline}>
                  {t("projectDetail.members")}
                </Text>
                <View style={styles.memberChips}>
                  <Users size={18} color={AppColors.textMuted} />
                  {project.members.map((name) => (
                    <View key={name} style={styles.memberChip}>
                      <Text style={styles.memberChipText}>{name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>
          )}

          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.closeBtnText}>{t("projectDetail.closeBtn")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 28,
  },

  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  sheet: {
    backgroundColor: AppColors.white,
    borderRadius: 16,
    maxHeight: "88%",
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: AppColors.black,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
      },
      android: { elevation: 12 },
      default: {},
    }),
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 12,
  },

  headerTitles: {
    flex: 1,
    minWidth: 0,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: AppColors.textDark,
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 13,
    color: AppColors.textSubtle,
    fontWeight: "600",
  },

  scroll: {
    maxHeight: 360,
    marginBottom: 16,
  },

  block: {
    marginBottom: 18,
  },

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: AppColors.textDark,
    marginBottom: 6,
  },

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },

  labelInline: {
    fontSize: 14,
    fontWeight: "700",
    color: AppColors.textDark,
  },

  value: {
    fontSize: 13,
    color: AppColors.textSubtle,
    fontWeight: "600",
  },

  memberChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
    alignItems: "center",
  },

  memberChip: {
    backgroundColor: "#DEEBFF",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },

  memberChipText: {
    fontSize: 14,
    color: AppColors.textDark,
  },

  closeBtn: {
    backgroundColor: AppColors.primary,
    borderRadius: 6,
    paddingVertical: 14,
    alignItems: "center",
  },

  closeBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
});
