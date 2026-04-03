import showToast from "@/app/utils/toast";
import { toastConfig } from "@/components/toast-config";
import { AppColors } from "@/constants/colors";
import {
    extractYoutubeVideoId,
    youtubeThumbnailUrl,
} from "@/lib/youtube-utils";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Ellipsis, Link as LinkIcon, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    ActivityIndicator,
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
import Toast from "react-native-toast-message";

export type NewEducationalVideo = {
  youtubeUrl: string;
  title: string;
  description: string;
};

type AddEducationalVideoModalProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (video: NewEducationalVideo) => void;
};

type ThumbPhase = "idle" | "loading" | "ok" | "error";

export function AddEducationalVideoModal({
  visible,
  onClose,
  onSubmit,
}: AddEducationalVideoModalProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbPhase, setThumbPhase] = useState<ThumbPhase>("idle");

  const videoId = useMemo(() => extractYoutubeVideoId(url), [url]);
  const thumbUri = videoId ? youtubeThumbnailUrl(videoId) : null;

  useEffect(() => {
    if (!visible) {
      setUrl("");
      setTitle("");
      setDescription("");
      setThumbPhase("idle");
      return;
    }
  }, [visible]);

  useEffect(() => {
    if (!videoId || !thumbUri) {
      setThumbPhase("idle");
      return;
    }
    setThumbPhase("loading");
  }, [videoId, thumbUri]);

  const cardMaxWidth = Math.min(windowWidth - 32, 420);
  const sheetViewportHeight =
    Platform.OS === "ios" ? windowHeight - insets.top : windowHeight;
  const sheetMaxHeight = Math.min(sheetViewportHeight * 0.88, 720);
  const scrollMaxHeight = Math.max(220, Math.min(windowHeight * 0.52, 520));

  const trySubmit = useCallback(() => {
    const trimmedTitle = title.trim();
    const id = extractYoutubeVideoId(url);
    if (!trimmedTitle) return;
    if (!id) {
      showToast(t("addVideo.toastBadLink"), "error");
      return;
    }
    if (thumbPhase !== "ok") {
      showToast(t("addVideo.toastBadLink"), "error");
      return;
    }
    onSubmit({
      youtubeUrl: url.trim(),
      title: trimmedTitle,
      description: description.trim(),
    });
    onClose();
  }, [description, onClose, onSubmit, t, thumbPhase, title, url]);

  const showPlaceholder = !videoId || thumbPhase === "error";
  const canTapSubmit = title.trim().length > 0 && url.trim().length > 0;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalLayer}>
        <View style={styles.modalHost}>
          <View
            style={[
              styles.modalRoot,
              Platform.OS === "ios" && { paddingTop: insets.top },
            ]}
          >
            <Pressable
              style={styles.backdrop}
              onPress={onClose}
              accessibilityLabel={t("addVideo.close")}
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
                    { paddingBottom: 16 + insets.bottom },
                  ]}
                >
                  <View
                    style={[
                      styles.sheetHeader,
                      Platform.OS === "ios" && styles.sheetHeaderIos,
                    ]}
                  >
                    <View
                      style={[
                        styles.sheetTitleBlock,
                        Platform.OS === "ios" && styles.sheetTitleBlockIos,
                      ]}
                    >
                      <Text style={styles.sheetTitle}>{t("addVideo.title")}</Text>
                      <Text style={styles.sheetSubtitle}>
                        {t("addVideo.subtitle")}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={onClose}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      accessibilityRole="button"
                      accessibilityLabel={t("addVideo.close")}
                      style={
                        Platform.OS === "android" ? styles.closeBtn : undefined
                      }
                    >
                      {Platform.OS === "ios" ? (
                        <Ionicons
                          name="close"
                          size={22}
                          color={AppColors.textMuted}
                        />
                      ) : (
                        <X size={20} color={AppColors.gray400} />
                      )}
                    </TouchableOpacity>
                  </View>

                  <ScrollView
                    style={[
                      styles.scroll,
                      Platform.OS === "ios"
                        ? styles.scrollIos
                        : { maxHeight: scrollMaxHeight },
                    ]}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                  >
                    <Text style={styles.fieldLabel}>{t("addVideo.urlLabel")}</Text>
                    <View style={styles.inputRow}>
                      <LinkIcon
                        size={18}
                        color={AppColors.textMuted}
                        style={styles.inputIcon}
                        strokeWidth={2.5}
                      />
                      <TextInput
                        style={styles.inputWithIcon}
                        value={url}
                        onChangeText={setUrl}
                        placeholder="https://www.youtube.com/watch?v=..."
                        placeholderTextColor={AppColors.placeholderMuted}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="url"
                      />
                    </View>

                    {(url.includes("youtube.com") ||
                      url.includes("youtu.be")) && (
                      <View style={styles.thumbWrap}>
                        {videoId && !showPlaceholder ? (
                          <>
                            <Image
                              source={{ uri: thumbUri! }}
                              style={styles.thumbImage}
                              contentFit="cover"
                              transition={120}
                              onLoad={() => setThumbPhase("ok")}
                              onError={() => setThumbPhase("error")}
                            />
                            {thumbPhase === "loading" ? (
                              <View style={styles.thumbLoadingOverlay}>
                                <ActivityIndicator color={AppColors.primary} />
                              </View>
                            ) : null}
                          </>
                        ) : (
                          <View style={styles.thumbPlaceholder}>
                            <View
                              style={{
                                borderRadius: 10,
                                paddingHorizontal: 15,
                                paddingVertical: 4,
                                backgroundColor: "#868686",
                              }}
                            >
                              <Ellipsis size={40} color={AppColors.white} />
                            </View>
                          </View>
                        )}
                      </View>
                    )}

                    <Text style={styles.fieldLabel}>{t("addVideo.titleLabel")}</Text>
                    <TextInput
                      style={styles.input}
                      value={title}
                      onChangeText={setTitle}
                      placeholder={t("addVideo.titlePh")}
                      placeholderTextColor={AppColors.placeholderMuted}
                    />

                    <Text style={styles.fieldLabel}>{t("addVideo.descLabel")}</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      value={description}
                      onChangeText={setDescription}
                      placeholder={t("addVideo.descPh")}
                      placeholderTextColor={AppColors.placeholderMuted}
                      multiline
                      textAlignVertical="top"
                    />

                    <View style={styles.footerBtns}>
                      <TouchableOpacity
                        style={styles.btnCancel}
                        onPress={onClose}
                        activeOpacity={0.88}
                      >
                        <Text style={styles.btnCancelText}>
                          {t("addVideo.cancel")}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.btnPrimary,
                          !canTapSubmit && styles.btnPrimaryDisabled,
                        ]}
                        onPress={trySubmit}
                        disabled={!canTapSubmit}
                        activeOpacity={0.88}
                      >
                        <Text
                          style={[
                            styles.btnPrimaryText,
                            !canTapSubmit && styles.btnPrimaryTextDisabled,
                          ]}
                        >
                          {t("addVideo.add")}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </View>
        <Toast config={toastConfig} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalLayer: {
    flex: 1,
  },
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
    paddingTop: 20,
    flexGrow: 0,
    maxHeight: "100%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  sheetHeaderIos: {
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sheetTitleBlock: { flex: 1, paddingRight: 8 },
  sheetTitleBlockIos: {
    marginRight: 12,
    paddingRight: 0,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: AppColors.textDark,
    marginBottom: 6,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: AppColors.textNavy,
    lineHeight: 20,
  },
  closeBtn: {
    padding: 4,
    marginTop: -4,
  },
  scroll: {
    flexGrow: 0,
  },
  /** Match `media-post-modal` main scroll cap on iOS for keyboard + sheet layout. */
  scrollIos: {
    maxHeight: 460,
  },
  scrollContent: {
    paddingBottom: 8,
  },
  fieldLabel: {
    fontSize: 20,
    fontWeight: "500",
    color: AppColors.textDark,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: AppColors.border,
    borderRadius: 10,
    backgroundColor: AppColors.white,
    marginBottom: 14,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 8 },
  inputWithIcon: {
    flex: 1,
    fontSize: 15,
    color: AppColors.textDark,
    paddingVertical: 12,
  },
  input: {
    borderWidth: 2,
    borderColor: AppColors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: AppColors.textDark,
    marginBottom: 14,
  },
  textArea: {
    minHeight: 100,
    marginBottom: 20,
  },
  thumbWrap: {
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 16,
    aspectRatio: 16 / 9,
    backgroundColor: AppColors.surfaceSubtle,
    width: "100%",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  thumbPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eceff1",
  },
  thumbLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  footerBtns: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: AppColors.border,
    backgroundColor: AppColors.white,
    alignItems: "center",
  },
  btnCancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: AppColors.textNavy,
  },
  btnPrimary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 5,
    backgroundColor: AppColors.primary,
    alignItems: "center",
  },
  btnPrimaryDisabled: {
    backgroundColor: AppColors.border,
  },
  btnPrimaryText: {
    fontSize: 15,
    fontWeight: "600",
    color: AppColors.white,
  },
  btnPrimaryTextDisabled: {
    color: AppColors.gray400,
  },
});
