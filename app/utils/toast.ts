import Toast from "react-native-toast-message";

type ToastType = "success" | "error" | "info";
type ToastPosition = "bottom" | "top";

/** Matches `visibilityTime` on punch success toast and inline banner below 打刻する. */
export const PUNCH_SUCCESS_VISIBILITY_MS = 2000;

const isToastType = (x: string | undefined): x is ToastType =>
  x === "success" || x === "error" || x === "info";

/** Punch success: same `success` UI (checkmark); duration synced with inline banner. */
export const showPunchSuccessToast = (message: string) => {
  Toast.show({
    type: "success",
    text1: "",
    text2: message,
    position: "top",
    visibilityTime: PUNCH_SUCCESS_VISIBILITY_MS,
  });
};

/** Single-line toast (e.g. login). */
function showToast(message: string, type: ToastType): void;
/** Two-line toast; `position` defaults to top. */
function showToast(
  text1: string,
  text2: string,
  type: ToastType,
  position?: ToastPosition,
): void;
function showToast(
  text1: string,
  text2OrType?: string,
  type?: ToastType,
  position?: ToastPosition,
): void {
  if (
    text2OrType !== undefined &&
    isToastType(text2OrType) &&
    type === undefined
  ) {
    Toast.show({
      type: text2OrType,
      text1: text1,
      text2: "",
      position: "top",
    });
    return;
  }

  Toast.show({
    type: type ?? "info",
    text1: text1,
    text2: text2OrType ?? "",
    position: position ?? "top",
  });
}

export default showToast;
