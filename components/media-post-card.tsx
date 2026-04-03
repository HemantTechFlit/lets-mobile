import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import type { MediaPostRecord } from "@/components/media-post-types";
import { AppColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { Trash2 } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    Dimensions,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Mounted only while the fullscreen video modal is open so `useVideoPlayer` cleans up correctly. */
function FullscreenFeedVideo({
  uri,
  style,
}: {
  uri: string;
  style: ViewStyle;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });

  return (
    <VideoView
      style={style}
      player={player}
      nativeControls
      contentFit="contain"
    />
  );
}

const { width: WIN_W, height: WIN_H } = Dimensions.get("window");

/** Schedule tab project ids — titles come from `schedule.projects.{id}.title`. */
const SCHEDULE_SITE_IDS = new Set(["1", "2", "3", "4"]);

/** Default author string saved by `MediaPostModal` when posting in Japanese. */
const DEMO_AUTHOR_SNAPSHOT_JA = "田中太郎";

type ViewerState =
  | null
  | { mode: "image"; uri: string }
  | { mode: "video"; uri: string };

type MediaPostCardProps = {
  post: MediaPostRecord;
  onDelete: (postId: string) => void;
};

export function MediaPostCard({ post, onDelete }: MediaPostCardProps) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [viewer, setViewer] = useState<ViewerState>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const closeViewer = useCallback(() => setViewer(null), []);

  const shootingDateStr = useMemo(() => {
    const d = new Date(post.createdAt);
    return t("date.full", {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
    });
  }, [post.createdAt, t]);

  const postedAtStr = useMemo(() => {
    const d = new Date(post.createdAt);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return t("date.postedAt", {
      month: d.getMonth() + 1,
      day: d.getDate(),
      time: `${hh}:${mm}`,
    });
  }, [post.createdAt, t]);

  const countLabel = useMemo(() => {
    const photos = post.assets.filter((a) => a.type === "image").length;
    const videos = post.assets.filter((a) => a.type === "video").length;
    if (videos === 0) return t("mediaCard.countPhotosOnly", { photos });
    if (photos === 0) return t("mediaCard.countVideosLine", { videos });
    return t("mediaCard.countMixed", { photos, videos });
  }, [post.assets, t]);

  const siteTitle = useMemo(() => {
    if (SCHEDULE_SITE_IDS.has(post.siteId)) {
      return t(`schedule.projects.${post.siteId}.title`);
    }
    return post.siteLabel;
  }, [post.siteId, post.siteLabel, t, i18n.language]);

  const contributorDisplay = useMemo(() => {
    if (post.authorName === DEMO_AUTHOR_SNAPSHOT_JA) {
      return t("mediaCard.demoContributorName");
    }
    return post.authorName;
  }, [post.authorName, t, i18n.language]);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.siteTitle} numberOfLines={1}>
            {siteTitle}
          </Text>
          <View style={styles.youBadge}>
            <Text style={styles.youBadgeText}>{t("mediaCard.you")}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.countText}>{countLabel}</Text>
          <TouchableOpacity
            onPress={() => setDeleteDialogOpen(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t("mediaCard.deletePostA11y")}
          >
            <Trash2 size={20} color="#de360b" />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.metaLine}>
        {t("mediaCard.contributor", { name: contributorDisplay })}
      </Text>
      <Text style={styles.metaLine}>
        {t("mediaCard.shotDate", { date: shootingDateStr })}
      </Text>
      <Text style={styles.metaLine}>
        {t("mediaCard.postedAt", { date: postedAtStr })}
      </Text>

      <View style={styles.mediaRow}>
        {post.assets.map((asset) =>
          asset.type === "video" ? (
            <TouchableOpacity
              key={asset.id}
              style={styles.thumbWrap}
              activeOpacity={0.85}
              onPress={() => setViewer({ mode: "video", uri: asset.uri })}
              accessibilityRole="button"
              accessibilityLabel={t("mediaCard.playVideoA11y")}
            >
              <View style={styles.videoPlaceholder}>
                <Ionicons name="play" size={28} color={AppColors.white} />
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              key={asset.id}
              style={styles.thumbWrap}
              activeOpacity={0.85}
              onPress={() => setViewer({ mode: "image", uri: asset.uri })}
              accessibilityRole="button"
              accessibilityLabel={t("mediaCard.viewPhotoA11y")}
            >
              <Image
                source={{ uri: asset.uri }}
                style={styles.thumb}
                contentFit="cover"
              />
            </TouchableOpacity>
          ),
        )}
      </View>

      {post.comment ? (
        <View style={styles.commentBox}>
          <Text style={styles.commentText}>{post.comment}</Text>
        </View>
      ) : null}

      <DeleteConfirmDialog
        visible={deleteDialogOpen}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => {
          setDeleteDialogOpen(false);
          onDelete(post.id);
        }}
      />

      <Modal
        visible={viewer !== null}
        animationType="fade"
        transparent={false}
        presentationStyle="fullScreen"
        onRequestClose={closeViewer}
      >
        <View style={[styles.viewerRoot, { paddingTop: insets.top }]}>
          <TouchableOpacity
            style={[styles.viewerClose, { top: insets.top + 8 }]}
            onPress={closeViewer}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel={t("projectDetail.close")}
          >
            <Ionicons name="close" size={28} color={AppColors.white} />
          </TouchableOpacity>

          {viewer?.mode === "image" ? (
            <Pressable style={styles.imageViewerBody} onPress={closeViewer}>
              <Image
                source={{ uri: viewer.uri }}
                style={styles.fullImage}
                contentFit="contain"
                transition={200}
              />
              <Text style={styles.viewerHint}>{t("mediaCard.tapToClose")}</Text>
            </Pressable>
          ) : null}

          {viewer?.mode === "video" ? (
            <View
              style={[
                styles.videoViewerBody,
                { paddingBottom: Math.max(insets.bottom, 12) + 20 },
              ]}
            >
              <FullscreenFeedVideo uri={viewer.uri} style={styles.fullVideo} />
              <Text style={styles.videoHint}>{t("mediaCard.videoControlsHint")}</Text>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const THUMB = 88;

const styles = StyleSheet.create({
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppColors.border,
    padding: 14,
    marginBottom: 14,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 8,
  },

  titleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    minWidth: 0,
  },

  siteTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: AppColors.textNavy,
    flexShrink: 1,
  },

  youBadge: {
    backgroundColor: "#E0F2FE",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },

  youBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0369a1",
  },

  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  countText: {
    fontSize: 13,
    fontWeight: "600",
    color: AppColors.slate500,
  },

  metaLine: {
    fontSize: 13,
    color: AppColors.slate500,
    marginBottom: 4,
  },

  mediaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },

  thumbWrap: {
    width: THUMB,
    height: THUMB,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: AppColors.border,
  },

  thumb: {
    width: "100%",
    height: "100%",
  },

  videoPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: AppColors.slate400,
    alignItems: "center",
    justifyContent: "center",
  },

  commentBox: {
    marginTop: 12,
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    padding: 12,
  },

  commentText: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 20,
  },

  viewerRoot: {
    flex: 1,
    backgroundColor: AppColors.black,
  },

  viewerClose: {
    position: "absolute",
    right: 16,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },

  imageViewerBody: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingBottom: Platform.OS === "ios" ? 32 : 24,
  },

  fullImage: {
    width: WIN_W,
    height: WIN_H * 0.78,
    maxHeight: WIN_H - 120,
  },

  viewerHint: {
    marginTop: 16,
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "500",
  },

  videoViewerBody: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 0,
  },

  fullVideo: {
    width: "100%",
    minHeight: WIN_H * 0.32,
    height: WIN_H * 0.46,
    maxHeight: WIN_H * 0.58,
    backgroundColor: AppColors.black,
  },

  videoHint: {
    marginTop: 16,
    textAlign: "center",
    fontSize: 13,
    color: "rgba(255,255,255,0.65)",
    paddingHorizontal: 20,
    fontWeight: "500",
  },
});
