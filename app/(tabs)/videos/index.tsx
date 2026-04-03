import showToast from "@/app/utils/toast";
import {
  AddEducationalVideoModal,
  type NewEducationalVideo,
} from "@/components/add-educational-video-modal";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { LanguageToggle } from "@/components/language-toggle";
import { AppColors } from "@/constants/colors";
import { useAppLanguage } from "@/contexts/app-language-context";
import i18n from "@/lib/i18n";
import {
  extractYoutubeVideoId,
  youtubeOEmbedPreflight,
} from "@/lib/youtube-utils";
import type { AppLanguage } from "@/types/app-language";
import * as WebBrowser from "expo-web-browser";
import {
  Play,
  Plus,
  Search,
  Trash2,
  Video as VideoIcon,
} from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  ListRenderItem,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type VideoEntry = {
  id: string;
  youtubeUrl: string;
  titleJa: string;
  titleVi: string;
  titleEn: string;
  titleZh: string;
  descJa: string;
  descVi: string;
  descEn: string;
  descZh: string;
  contributorJa: string;
  contributorVi: string;
  contributorEn: string;
  contributorZh: string;
  postedAt: number;
  isMine: boolean;
};

function baseLang(code: string): string {
  const s = code?.trim() || "ja";
  return s.split("-")[0] ?? s;
}

/** Same mapping as the header language toggle — row title/description/contributor pick the right column. */
function appLanguageToListLang(lang: AppLanguage): string {
  switch (lang) {
    case "VI":
      return "vi";
    case "EN":
      return "en";
    case "ZH":
      return "zh";
    default:
      return "ja";
  }
}

const USER_DEMO_TITLE_KEY = "videos.userAddedTitleDemo";

function i18nLngForVideo(b: string): string {
  if (b === "en" || b === "zh" || b === "vi" || b === "ja") return b;
  return "ja";
}

function firstNonEmptyVideoTitle(v: VideoEntry): string {
  for (const x of [v.titleJa, v.titleEn, v.titleZh, v.titleVi]) {
    const s = typeof x === "string" ? x.trim() : "";
    if (s.length > 0) return x;
  }
  return "";
}

/** Resolve title for list row; ASCII "demo" maps to locale-specific string via i18n. */
function videoTitleForLang(langCode: string, v: VideoEntry): string {
  const b = baseLang(langCode);
  const pick =
    b === "vi"
      ? v.titleVi
      : b === "en"
        ? v.titleEn
        : b === "zh"
          ? v.titleZh
          : v.titleJa;
  let s = typeof pick === "string" ? pick.trim() : "";
  if (!s) {
    s = firstNonEmptyVideoTitle(v).trim();
  }
  if (!s) return "";
  if (/^demo$/i.test(s)) {
    return i18n.getFixedT(i18nLngForVideo(b))(USER_DEMO_TITLE_KEY);
  }
  return s;
}

function titlesForNewUserVideo(
  primary: string,
): Pick<VideoEntry, "titleJa" | "titleEn" | "titleZh" | "titleVi"> {
  const p = primary.trim();
  if (/^demo$/i.test(p)) {
    return {
      titleJa: i18n.getFixedT("ja")(USER_DEMO_TITLE_KEY),
      titleEn: i18n.getFixedT("en")(USER_DEMO_TITLE_KEY),
      titleZh: i18n.getFixedT("zh")(USER_DEMO_TITLE_KEY),
      titleVi: i18n.getFixedT("vi")(USER_DEMO_TITLE_KEY),
    };
  }
  return { titleJa: p, titleEn: p, titleZh: p, titleVi: p };
}

function descriptionsForNewUserVideo(
  primary: string,
): Pick<VideoEntry, "descJa" | "descEn" | "descZh" | "descVi"> {
  const p = primary.trim();
  const empty = { descJa: "", descEn: "", descZh: "", descVi: "" };
  if (!p) return empty;
  return { descJa: p, descEn: p, descZh: p, descVi: p };
}

function firstNonEmptyDescription(v: VideoEntry): string {
  for (const x of [v.descJa, v.descEn, v.descZh, v.descVi]) {
    const s = typeof x === "string" ? x.trim() : "";
    if (s.length > 0) return x;
  }
  return "";
}

function videoDescriptionForLang(langCode: string, v: VideoEntry): string {
  const b = baseLang(langCode);
  const pick =
    b === "vi"
      ? v.descVi
      : b === "en"
        ? v.descEn
        : b === "zh"
          ? v.descZh
          : v.descJa;
  let s = typeof pick === "string" ? pick.trim() : "";
  if (!s) {
    s = firstNonEmptyDescription(v).trim();
  }
  return s;
}

function videoContributorForLang(langCode: string, v: VideoEntry): string {
  const b = baseLang(langCode);
  const pick =
    b === "vi"
      ? v.contributorVi
      : b === "en"
        ? v.contributorEn
        : b === "zh"
          ? v.contributorZh
          : v.contributorJa;
  const s = typeof pick === "string" ? pick.trim() : "";
  return s.length > 0 ? pick : v.contributorJa;
}

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

const SEED_VIDEOS: VideoEntry[] = [
  {
    id: "seed-1",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    titleJa: "石膏ボードの持ち方",
    titleVi: "Cách cầm tấm thạch cao",
    titleEn: "How to carry drywall",
    titleZh: "石膏板搬运方法",
    descJa: "",
    descVi: "",
    descEn: "",
    descZh: "",
    contributorJa: "山田花子",
    contributorVi: "Yamada Hanako",
    contributorEn: "Yamada Hanako",
    contributorZh: "山田花子",
    postedAt: new Date(2026, 2, 5, 9, 0, 0).getTime(),
    isMine: false,
  },
  {
    id: "seed-2",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    titleJa: "脚立の安全な使い方",
    titleVi: "Cách dùng thang chữ A an toàn",
    titleEn: "Safe use of stepladders",
    titleZh: "人字梯的安全使用",
    descJa: "",
    descVi: "",
    descEn: "",
    descZh: "",
    contributorJa: "佐藤次郎",
    contributorVi: "Sato Jiro",
    contributorEn: "Sato Jiro",
    contributorZh: "佐藤次郎",
    postedAt: new Date(2026, 2, 3, 14, 15, 0).getTime(),
    isMine: false,
  },
  {
    id: "seed-3",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    titleJa: "養生作業の基本",
    titleVi: "Cơ bản về công tác bảo vệ",
    titleEn: "Basics of curing and protection",
    titleZh: "养护作业基础",
    descJa: "",
    descVi: "",
    descEn: "",
    descZh: "",
    contributorJa: "田中太郎",
    contributorVi: "Tanaka Taro",
    contributorEn: "Tanaka Taro",
    contributorZh: "田中太郎",
    postedAt: new Date(2026, 2, 1, 11, 30, 0).getTime(),
    isMine: true,
  },
];

/** Search all stored title/description/contributor strings (same behavior for every UI language). */
function matchesSearch(v: VideoEntry, q: string): boolean {
  if (!q.trim()) return true;
  const n = q.trim().toLowerCase();
  const haystack = [
    v.titleJa,
    v.titleEn,
    v.titleZh,
    v.titleVi,
    v.descJa,
    v.descEn,
    v.descZh,
    v.descVi,
    v.contributorJa,
    v.contributorVi,
    v.contributorEn,
    v.contributorZh,
  ]
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .join(" ")
    .toLowerCase();
  return haystack.includes(n);
}

type EducationalVideoCardProps = {
  item: VideoEntry;
  langCode: string;
  formatPosted: (ts: number) => string;
  onOpenYoutube: (url: string) => void;
  onRequestDelete: (id: string) => void;
};

function EducationalVideoCard({
  item,
  langCode,
  formatPosted,
  onOpenYoutube,
  onRequestDelete,
}: EducationalVideoCardProps) {
  const { t } = useTranslation();
  const resolvedTitle = videoTitleForLang(langCode, item);
  const resolvedDesc = videoDescriptionForLang(langCode, item);

  const showDescription = resolvedDesc.trim().length > 0;

  return (
    <View style={styles.card}>
      {item.isMine ? (
        <TouchableOpacity
          style={styles.deleteIconBtn}
          onPress={() => onRequestDelete(item.id)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t("videos.deleteA11y")}
        >
          <Trash2 size={22} color={AppColors.destructive} />
        </TouchableOpacity>
      ) : null}

      <View style={styles.titleRow}>
        <Text style={[styles.cardTitle, styles.titleFlex]}>
          {resolvedTitle}
        </Text>
      </View>

      <View style={styles.contribRow}>
        <Text style={styles.contribText}>
          {t("videos.contributor", {
            name: videoContributorForLang(langCode, item),
          })}
        </Text>
        {item.isMine ? (
          <View style={styles.youBadge}>
            <Text style={styles.youBadgeText}>{t("videos.you")}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.dateText}>{formatPosted(item.postedAt)}</Text>

      <TouchableOpacity
        style={styles.youtubeBtn}
        onPress={() => onOpenYoutube(item.youtubeUrl)}
        activeOpacity={0.9}
      >
        <Play size={14} color={AppColors.white} style={styles.playIcon} />
        <Text style={styles.youtubeBtnText}>{t("videos.playYoutube")}</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Primary line for any failure to open the watch URL. Secondary lines add detail where we can infer it.
 * Opening Safari/Chrome only tells us if the browser launched — not whether the clip plays. We use a
 * lightweight oEmbed preflight to catch many missing/removed ids (404). Fine-grained reasons such as
 * “permission restricted” vs “deleted” need the YouTube Data API or are shown by YouTube after we open.
 */
export default function VideoScreen() {
  const { t } = useTranslation();
  const { language: appLanguage } = useAppLanguage();
  const insets = useSafeAreaInsets();
  const [videos, setVideos] = useState<VideoEntry[]>(SEED_VIDEOS);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const listLangCode = appLanguageToListLang(appLanguage);

  const filtered = useMemo(
    () => videos.filter((v) => matchesSearch(v, search)),
    [videos, search],
  );

  const formatPosted = useCallback(
    (ts: number) => {
      const d = new Date(ts);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      return t("date.postedAt", {
        month: d.getMonth() + 1,
        day: d.getDate(),
        time: `${hh}:${mm}`,
      });
    },
    [t],
  );

  const openYoutube = useCallback(
    async (url: string) => {
      const id = extractYoutubeVideoId(url);
      if (id == null) {
        showToast(
          t("videos.youtubeErrorTitle"),
          t("videos.youtubeErrorInvalid"),
          "error",
        );
        return;
      }

      const openUrl = `https://www.youtube.com/watch?v=${id}`;

      const preflight = await youtubeOEmbedPreflight(openUrl);
      if (preflight === "not_found") {
        showToast(
          t("videos.youtubeErrorTitle"),
          t("videos.youtubeErrorUnavailable"),
          "error",
        );
        return;
      }

      try {
        await WebBrowser.openBrowserAsync(openUrl);
      } catch {
        showToast(
          t("videos.youtubeErrorTitle"),
          t("videos.youtubeErrorOpen"),
          "error",
        );
      }
    },
    [t],
  );

  const handleAddSubmit = useCallback(
    (payload: NewEducationalVideo) => {
      const slots = titlesForNewUserVideo(payload.title);
      const descSlots = descriptionsForNewUserVideo(payload.description);
      const newVideo: VideoEntry = {
        id: newId(),
        youtubeUrl: payload.youtubeUrl,
        ...slots,
        ...descSlots,
        contributorJa: "あなた",
        contributorVi: "Bạn",
        contributorEn: "You",
        contributorZh: "您",
        postedAt: Date.now(),
        isMine: true,
      };

      setVideos((prev) => [newVideo, ...prev]);
      showToast(t("videos.toastAdded"), "success");
    },
    [t],
  );

  const confirmDelete = useCallback(() => {
    if (deleteId == null) return;
    setVideos((prev) => prev.filter((v) => v.id !== deleteId));
    setDeleteId(null);
  }, [deleteId]);

  const renderItem: ListRenderItem<VideoEntry> = useCallback(
    ({ item }) => (
      <EducationalVideoCard
        item={item}
        langCode={listLangCode}
        formatPosted={formatPosted}
        onOpenYoutube={openYoutube}
        onRequestDelete={setDeleteId}
      />
    ),
    [formatPosted, listLangCode, openYoutube],
  );

  const showEmpty = filtered.length === 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle} numberOfLines={1}>
          {t("videos.title")}
        </Text>
        <LanguageToggle compact />
      </View>

      <View style={styles.searchRow}>
        <Search
          size={20}
          color={AppColors.iconGray}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder={t("videos.searchPlaceholder")}
          placeholderTextColor={AppColors.textDark}
        />
      </View>

      {showEmpty ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyCard}>
            <VideoIcon size={48} color={AppColors.textMuted} strokeWidth={2} />
            <Text style={styles.emptyTitle}>{t("videos.emptyTitle")}</Text>
            <Text style={styles.emptyHint}>{t("videos.emptyHint")}</Text>
          </View>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(it) => `${it.id}-${listLangCode}`}
          extraData={listLangCode}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={[
          styles.fab,
          {
            bottom: 40,
            right: Math.max(30, insets.right),
          },
        ]}
        onPress={() => setAddOpen(true)}
        activeOpacity={0.92}
        accessibilityRole="button"
        accessibilityLabel={t("videos.fabAdd")}
      >
        <Plus size={28} color={AppColors.white} />
      </TouchableOpacity>

      <AddEducationalVideoModal
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAddSubmit}
      />

      <DeleteConfirmDialog
        visible={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title={t("videos.deleteTitle")}
        message={t("videos.deleteMessage")}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: AppColors.screenBg,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  screenTitle: {
    flex: 1,
    marginRight: 12,
    fontSize: 28,
    fontWeight: "700",
    color: AppColors.textNavy,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppColors.border,
    backgroundColor: AppColors.white,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: AppColors.textDark,
    paddingVertical: 12,
  },
  listContent: {
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    shadowColor: AppColors.border,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 2,
    borderColor: AppColors.border,
  },
  deleteIconBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    zIndex: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingRight: 36,
    marginBottom: 10,
  },
  titleFlex: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: AppColors.textDark,
  },
  descBox: {
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  descText: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 20,
  },
  contribRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  contribText: {
    fontSize: 15,
    color: AppColors.textDark,
    fontWeight: "400",
  },
  youBadge: {
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 5,
  },
  youBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: AppColors.textNavy,
  },
  dateText: {
    fontSize: 14,
    color: AppColors.textDark,
    fontWeight: "400",
    marginBottom: 14,
  },
  youtubeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AppColors.primary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  playIcon: { marginRight: 8, marginTop: 2.5 },
  youtubeBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: AppColors.white,
  },
  emptyWrap: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyCard: {
    backgroundColor: AppColors.white,
    borderRadius: 16,
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: "center",
    borderWidth: 2,
    borderColor: AppColors.border,
  },
  emptyTitle: {
    marginTop: 16,
    fontSize: 17,
    fontWeight: "500",
    color: AppColors.textDark,
    textAlign: "center",
  },
  emptyHint: {
    marginTop: 10,
    fontSize: 14,
    color: AppColors.textDark,
    fontWeight: "500",
    textAlign: "center",
  },
  fab: {
    position: "absolute",
    width: 58,
    height: 58,
    borderRadius: 29,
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
