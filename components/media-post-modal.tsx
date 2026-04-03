import type {
    MediaPostRecord,
    PostedMediaAsset,
} from "@/components/media-post-types";
import { MessageAlertDialog } from "@/components/message-alert-dialog";
import {
    SiteSelectDropdown,
    type SiteSelectItem,
} from "@/components/site-select-dropdown";
import { UploadProgressOverlay } from "@/components/upload-progress-overlay";
import { AppColors } from "@/constants/colors";
import i18n from "@/lib/i18n";
import { Ionicons } from "@expo/vector-icons";
import { File as ExpoFile } from "expo-file-system";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Camera } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Tentative limits (bytes) */
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

function newAssetId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function mapPickerAsset(
  a: ImagePicker.ImagePickerAsset,
): PostedMediaAsset | null {
  if (!a.uri) return null;
  let type: PostedMediaAsset["type"] = "image";
  if (a.type === "video") type = "video";
  else if (a.type === "image") type = "image";
  else if (a.mimeType?.startsWith("video/")) type = "video";
  const fileSize =
    typeof a.fileSize === "number" && a.fileSize > 0 ? a.fileSize : undefined;
  return { id: newAssetId(), uri: a.uri, type, fileSize };
}

function formatSizeForMessage(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  }
  return `${Math.round(bytes / 1024)}KB`;
}

async function resolveFileSizeBytes(
  asset: PostedMediaAsset,
): Promise<number | null> {
  if (asset.fileSize != null && asset.fileSize > 0) {
    return asset.fileSize;
  }
  try {
    const f = new ExpoFile(asset.uri);
    const info = f.info();
    if (info.exists && typeof info.size === "number" && info.size > 0) {
      return info.size;
    }
  } catch {
    /* try fetch */
  }
  try {
    const res = await fetch(asset.uri);
    const blob = await res.blob();
    if (blob.size > 0) return blob.size;
  } catch {
    /* ignore */
  }
  return null;
}

async function validateMediaSizes(
  assets: PostedMediaAsset[],
): Promise<{ ok: true } | { ok: false; message: string }> {
  for (const a of assets) {
    const bytes = await resolveFileSizeBytes(a);
    if (bytes == null) {
      return {
        ok: false,
        message: i18n.t("mediaPost.errUnknownSize"),
      };
    }
    if (a.type === "image" && bytes > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        message: i18n.t("mediaPost.errImageTooBig", {
          size: formatSizeForMessage(bytes),
        }),
      };
    }
    if (a.type === "video" && bytes > MAX_VIDEO_BYTES) {
      return {
        ok: false,
        message: i18n.t("mediaPost.errVideoTooBig", {
          size: formatSizeForMessage(bytes),
        }),
      };
    }
  }
  return { ok: true };
}

function waitFrames(frameCount: number): Promise<void> {
  return new Promise((resolve) => {
    let remaining = frameCount;
    const step = () => {
      remaining -= 1;
      if (remaining <= 0) resolve();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

export type MediaPostModalProps = {
  visible: boolean;
  onClose: () => void;
  sites: SiteSelectItem[];
  onSubmit: (post: MediaPostRecord) => void;
  /**
   * Real upload: call `onProgress` with 0–100, then resolve. Progress is not shown in the UI overlay
   * (the overlay is used after picking media only).
   */
  performUpload?: (
    post: MediaPostRecord,
    onProgress: (percent: number) => void,
  ) => Promise<void>;
  /** Defaults to today */
  date?: Date;
  /** Shown as 投稿者 in the feed */
  authorName?: string;
};

export function MediaPostModal({
  visible,
  onClose,
  sites,
  onSubmit,
  performUpload,
  date = new Date(),
  authorName = "田中太郎",
}: MediaPostModalProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const visibleRef = useRef(visible);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [picked, setPicked] = useState<PostedMediaAsset[]>([]);
  const [isPreparingPick, setIsPreparingPick] = useState(false);
  const [pickProgressPercent, setPickProgressPercent] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [messageAlert, setMessageAlert] = useState<{
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setSiteId(null);
      setComment("");
      setPicked([]);
      setIsPreparingPick(false);
      setPickProgressPercent(0);
      setIsUploading(false);
      setMessageAlert(null);
    }
  }, [visible]);

  const appendAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
    const next: PostedMediaAsset[] = [];
    for (const a of assets) {
      const m = mapPickerAsset(a);
      if (m) next.push(m);
    }
    if (next.length) setPicked((prev) => [...prev, ...next]);
  };

  /**
   * Show prepare UI before awaiting the picker: the OS often keeps working for seconds after
   * the user taps Done before `launch()` resolves. With the overlay already on (covered by the
   * fullscreen picker), it appears instantly when the picker closes — no dead-air on the sheet.
   */
  const pickWithPrepareOverlay = async (
    launch: () => Promise<ImagePicker.ImagePickerResult>,
  ) => {
    setIsPreparingPick(true);
    setPickProgressPercent(0);
    await waitFrames(2);

    let tick: ReturnType<typeof setInterval> | null = null;
    try {
      tick = setInterval(() => {
        setPickProgressPercent((p) =>
          p >= 88 ? p : Math.min(88, p + 3 + Math.round(Math.random() * 6)),
        );
      }, 120);

      const result = await launch();

      if (tick != null) {
        clearInterval(tick);
        tick = null;
      }

      if (result.canceled || !result.assets?.length) {
        return;
      }

      setPickProgressPercent(100);
      await new Promise<void>((r) => setTimeout(r, 180));
      if (!visibleRef.current) return;
      appendAssets(result.assets);
    } finally {
      if (tick != null) clearInterval(tick);
      setIsPreparingPick(false);
      setPickProgressPercent(0);
    }
  };

  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;

    await pickWithPrepareOverlay(() =>
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsMultipleSelection: true,
        quality: 0.85,
      }),
    );
  };

  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return;

    await pickWithPrepareOverlay(() =>
      ImagePicker.launchCameraAsync({
        mediaTypes: ["images", "videos"],
        quality: 0.85,
      }),
    );
  };

  const promptAddMedia = () => {
    Alert.alert(t("mediaPost.alertAddTitle"), t("mediaPost.alertAddMessage"), [
      { text: t("mediaPost.camera"), onPress: () => void openCamera() },
      { text: t("mediaPost.library"), onPress: () => void openGallery() },
      { text: t("mediaPost.cancel"), style: "cancel" },
    ]);
  };

  const removeAsset = (id: string) => {
    setPicked((prev) => prev.filter((p) => p.id !== id));
  };

  const footerSummary = useMemo(() => {
    const photos = picked.filter((p) => p.type === "image").length;
    const videos = picked.filter((p) => p.type === "video").length;
    if (picked.length === 0) return null;
    if (videos === 0) return t("mediaPost.footerPhotosOnly", { count: photos });
    if (photos === 0) return t("mediaPost.footerVideosOnly", { count: videos });
    return t("mediaPost.footerMixed", { photos, videos });
  }, [picked, t]);

  const selectedSiteLabel = useMemo(() => {
    if (siteId === null) return null;
    return sites.find((s) => s.id === siteId)?.label ?? null;
  }, [siteId, sites]);

  const isBusy = isPreparingPick || isUploading;
  const canSend = siteId !== null && picked.length > 0;
  const cardMaxWidth = Math.min(windowWidth - 32, 420);
  const sheetViewportHeight =
    Platform.OS === "ios" ? windowHeight - insets.top : windowHeight;
  const sheetMaxHeight = Math.min(sheetViewportHeight * 0.88, 720);

  const handleSend = async () => {
    if (!siteId || picked.length === 0 || isBusy) return;

    const validation = await validateMediaSizes(picked);
    if (!validation.ok) {
      setMessageAlert({
        title: t("mediaPost.cannotPostTitle"),
        message: validation.message,
      });
      return;
    }

    const site = sites.find((s) => s.id === siteId);
    const post: MediaPostRecord = {
      id: newAssetId(),
      siteId,
      siteLabel: site?.label ?? "",
      assets: picked.map(({ fileSize: _omit, ...rest }) => ({ ...rest })),
      comment: comment.trim(),
      createdAt: Date.now(),
      authorName,
    };

    setIsUploading(true);

    try {
      if (performUpload) {
        await performUpload(post, () => {});
      }

      if (!visibleRef.current) {
        setIsUploading(false);
        return;
      }

      onSubmit(post);
      onClose();
    } catch {
      setMessageAlert({
        title: t("mediaPost.uploadFailTitle"),
        message: t("mediaPost.uploadFailMessage"),
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={isBusy ? () => {} : onClose}
    >
      <View style={styles.modalHost}>
        <View
          style={[
            styles.modalRoot,
            Platform.OS === "ios" && { paddingTop: insets.top },
          ]}
        >
          <Pressable
            style={styles.backdrop}
            onPress={isBusy ? undefined : onClose}
            accessibilityLabel={t("mediaPost.close")}
          />
          <KeyboardAvoidingView
            style={styles.keyboardAvoid}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
          >
            <View
              style={[
                styles.sheet,
                {
                  width: cardMaxWidth,
                  maxWidth: "100%",
                  maxHeight: sheetMaxHeight,
                  alignSelf: "center",
                },
              ]}
              accessibilityViewIsModal
            >
              <View
                style={[
                  styles.sheetInner,
                  {
                    paddingBottom: 16 + insets.bottom,
                    paddingTop: 20,
                  },
                ]}
              >
                <View style={styles.sheetHeader}>
                  <View style={styles.sheetTitleBlock}>
                    <Text style={styles.sheetTitle}>
                      {t("mediaPost.title")}
                    </Text>
                    <Text style={styles.sheetDate}>
                      {t("date.full", {
                        year: date.getFullYear(),
                        month: date.getMonth() + 1,
                        day: date.getDate(),
                      })}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={onClose}
                    disabled={isBusy}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    accessibilityRole="button"
                    accessibilityLabel={t("mediaPost.close")}
                  >
                    <Ionicons
                      name="close"
                      size={22}
                      color={isBusy ? "#cbd5e1" : AppColors.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                <SiteSelectDropdown
                  label={t("mediaPost.selectSiteLabel")}
                  items={sites}
                  value={siteId}
                  onChange={setSiteId}
                  placeholder={t("mediaPost.selectSitePh")}
                  listTop={76}
                  scheduleStyleLabel={false}
                  labelTextStyle={styles.dropdownSectionLabel}
                  disabled={isBusy}
                />

                {selectedSiteLabel ? (
                  <View
                    style={styles.selectedSiteMirror}
                    accessibilityRole="text"
                    accessibilityLabel={t("mediaPost.selectedSiteA11y", {
                      label: selectedSiteLabel,
                    })}
                  >
                    <Text style={styles.selectedSiteMirrorText}>
                      {selectedSiteLabel}
                    </Text>
                  </View>
                ) : null}

                <ScrollView
                  style={styles.scroll}
                  contentContainerStyle={styles.scrollContent}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled
                  scrollEnabled={!isBusy}
                >
                  <Text style={styles.fieldLabel}>
                    {t("mediaPost.mediaField")}
                  </Text>

                  {picked.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.thumbStrip}
                    >
                      {picked.map((asset) => (
                        <View key={asset.id} style={styles.thumbSlot}>
                          {asset.type === "video" ? (
                            <View style={styles.thumbVideo}>
                              <Ionicons
                                name="play"
                                size={24}
                                color={AppColors.white}
                              />
                            </View>
                          ) : (
                            <Image
                              source={{ uri: asset.uri }}
                              style={styles.thumbImage}
                              contentFit="cover"
                            />
                          )}
                          <TouchableOpacity
                            style={styles.thumbRemove}
                            onPress={() => removeAsset(asset.id)}
                            disabled={isBusy}
                            accessibilityRole="button"
                            accessibilityLabel={t("mediaPost.removeMediaA11y")}
                          >
                            <Ionicons
                              name="close"
                              size={14}
                              color={AppColors.white}
                            />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </ScrollView>
                  ) : null}

                  <TouchableOpacity
                    style={styles.mediaDrop}
                    activeOpacity={0.88}
                    onPress={promptAddMedia}
                    disabled={isBusy}
                    accessibilityRole="button"
                    accessibilityLabel={t("mediaPost.addMedia")}
                  >
                    <Camera
                      size={30}
                      color={AppColors.textMuted}
                      strokeWidth={1.2}
                    />
                    <Text style={styles.mediaTitle}>
                      {t("mediaPost.addMedia")}
                    </Text>
                    <Text style={styles.mediaHint}>
                      {t("mediaPost.addMediaHint")}
                    </Text>
                  </TouchableOpacity>

                  {footerSummary ? (
                    <Text style={styles.footerHint}>{footerSummary}</Text>
                  ) : null}

                  <Text style={styles.fieldLabel}>
                    {t("mediaPost.comment")}
                  </Text>
                  <TextInput
                    style={styles.commentInput}
                    placeholder={t("mediaPost.commentPh")}
                    placeholderTextColor="#6c757d"
                    multiline
                    textAlignVertical="top"
                    value={comment}
                    onChangeText={setComment}
                    editable={!isBusy}
                  />

                  <View style={styles.footerRow}>
                    <TouchableOpacity
                      style={styles.btnCancel}
                      activeOpacity={0.88}
                      onPress={onClose}
                      disabled={isBusy}
                      accessibilityRole="button"
                      accessibilityLabel={t("mediaPost.cancel")}
                    >
                      <Text style={styles.btnCancelText}>
                        {t("mediaPost.cancel")}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.btnSend,
                        (!canSend || isBusy) && styles.btnSendDisabled,
                      ]}
                      activeOpacity={0.88}
                      disabled={!canSend || isBusy}
                      onPress={() => void handleSend()}
                      accessibilityRole="button"
                      accessibilityLabel={t("mediaPost.sendA11y")}
                    >
                      <Text
                        style={[
                          styles.btnSendText,
                          (!canSend || isBusy) && styles.btnSendTextDisabled,
                        ]}
                      >
                        {t("mediaPost.send")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>

        <UploadProgressOverlay
          visible={isPreparingPick}
          percent={pickProgressPercent}
          title={t("mediaPost.uploadOverlayTitle")}
          accessibilityLabel={t("mediaPost.uploadOverlayA11y")}
        />

        <MessageAlertDialog
          visible={messageAlert !== null}
          onDismiss={() => setMessageAlert(null)}
          title={messageAlert?.title ?? ""}
          message={messageAlert?.message ?? ""}
          okLabel={t("messageAlert.ok")}
        />
      </View>
    </Modal>
  );
}

const THUMB = 72;

const styles = StyleSheet.create({
  modalHost: {
    flex: 1,
  },

  modalRoot: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },

  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  keyboardAvoid: {
    width: "100%",
    maxWidth: 420,
    alignItems: "stretch",
    zIndex: 2,
  },

  sheet: {
    backgroundColor: AppColors.white,
    borderRadius: 16,
    overflow: "hidden",
    width: "100%",
  },

  sheetInner: {
    paddingHorizontal: 20,
    flexGrow: 0,
    maxHeight: "100%",
  },

  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },

  sheetTitleBlock: {
    flex: 1,
    marginRight: 12,
  },

  sheetTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: AppColors.textNavy,
  },

  sheetDate: {
    marginTop: 6,
    fontSize: 14,
    color: AppColors.textMuted,
    fontWeight: "400",
  },

  dropdownSectionLabel: {
    color: AppColors.textNavy,
    fontSize: 15,
  },

  /** Read-only echo of chosen site (Figma: below dropdown). */
  selectedSiteMirror: {
    marginTop: 4,
    marginBottom: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: AppColors.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },

  selectedSiteMirrorText: {
    fontSize: 16,
    fontWeight: "500",
    color: AppColors.textNavy,
  },

  scroll: {
    flexGrow: 0,
    maxHeight: 460,
  },

  scrollContent: {
    paddingBottom: 8,
  },

  fieldLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: AppColors.textNavy,
    marginBottom: 10,
    marginTop: 4,
  },

  thumbStrip: {
    flexDirection: "row",
    gap: 10,
    paddingBottom: 12,
  },

  thumbSlot: {
    width: THUMB,
    height: THUMB,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: AppColors.border,
    position: "relative",
  },

  thumbImage: {
    width: "100%",
    height: "100%",
  },

  thumbVideo: {
    width: "100%",
    height: "100%",
    backgroundColor: AppColors.slate400,
    alignItems: "center",
    justifyContent: "center",
  },

  thumbRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: AppColors.destructive,
    alignItems: "center",
    justifyContent: "center",
  },

  mediaDrop: {
    borderWidth: 2,
    borderColor: AppColors.border,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: "center",
    marginBottom: 8,
    backgroundColor: AppColors.surfaceSubtle,
  },

  mediaTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.textNavy,
  },

  mediaHint: {
    marginTop: 6,
    fontSize: 13,
    color: AppColors.textMuted,
    textAlign: "center",
    fontWeight: "600",
  },

  footerHint: {
    fontSize: 13,
    color: AppColors.textMuted,
    textAlign: "center",
    marginBottom: 16,
    fontWeight: "500",
  },

  commentInput: {
    minHeight: 120,
    borderWidth: 2,
    borderColor: AppColors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: AppColors.textNavy,
    marginBottom: 20,
    backgroundColor: AppColors.white,
  },

  footerRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },

  btnCancel: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: AppColors.border,
    backgroundColor: AppColors.white,
    alignItems: "center",
    justifyContent: "center",
  },

  btnCancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.textNavy,
  },

  btnSend: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 4,
    backgroundColor: AppColors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  btnSendDisabled: {
    backgroundColor: "#edf2f7",
  },

  btnSendText: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.white,
  },

  btnSendTextDisabled: {
    color: AppColors.gray400,
  },
});
