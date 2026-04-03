import * as Location from "expo-location";
import { useCallback } from "react";
import { Platform } from "react-native";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

const ACCURACY_FALLBACK_CHAIN = [
  Location.Accuracy.Balanced,
  Location.Accuracy.Low,
  Location.Accuracy.Lowest,
] as const;

const WATCH_FIRST_FIX_MS = 14_000;

/** Avoid flooding Metro when focus + punch call fetch back-to-back. */
let devWarnGate = { key: "", at: 0 };

function devWarnThrottled(key: string, message: string, ...args: unknown[]) {
  if (!__DEV__) return;
  const now = Date.now();
  if (devWarnGate.key === key && now - devWarnGate.at < 12_000) return;
  devWarnGate = { key, at: now };
  console.warn(message, ...args);
}

/**
 * Only blocks when the OS explicitly reports GPS unavailable (`gpsAvailable === false`).
 * If `gpsAvailable` is true or omitted (common on iOS/web), the normal location flow runs.
 */
async function shouldAttemptGpsFix(): Promise<boolean> {
  const providerStatus = await Location.getProviderStatusAsync();

  if (!providerStatus.locationServicesEnabled) {
    devWarnThrottled(
      "services-disabled",
      "[useLocation] Location services are off; lat/lng will be null.",
    );
    return false;
  }

  if (providerStatus.gpsAvailable === false) {
    devWarnThrottled(
      "no-gps",
      "[useLocation] GPS is not available on this device; lat/lng will be null.",
    );
    return false;
  }

  return true;
}

async function readCurrentFix(): Promise<Location.LocationObject | null> {
  for (const accuracy of ACCURACY_FALLBACK_CHAIN) {
    try {
      return await Location.getCurrentPositionAsync({
        accuracy,
        mayShowUserSettingsDialog: true,
      });
    } catch {
      /* try next */
    }
  }
  return null;
}

/**
 * Emulators often deliver the first fix via updates, not a one-shot current position.
 */
async function readFirstWatchFix(
  timeoutMs: number,
): Promise<Location.LocationObject | null> {
  return new Promise((resolve) => {
    let subscription: Location.LocationSubscription | null = null;
    const finish = (value: Location.LocationObject | null) => {
      clearTimeout(timer);
      try {
        subscription?.remove();
      } catch {
        /* ignore */
      }
      resolve(value);
    };

    const timer = setTimeout(() => finish(null), timeoutMs);

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Lowest,
        distanceInterval: 0,
        timeInterval: 500,
        mayShowUserSettingsDialog: true,
      },
      (loc) => finish(loc),
      () => finish(null),
    )
      .then((sub) => {
        subscription = sub;
      })
      .catch(() => finish(null));
  });
}

/**
 * Foreground location for punch events. Never throws; returns null if permission
 * is denied, GPS is reported unavailable, or position cannot be read (US-1201 / US-1202).
 */
export function useLocation() {
  const fetchCurrentPosition =
    useCallback(async (): Promise<Coordinates | null> => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          devWarnThrottled(
            "permission",
            "[useLocation] Foreground location permission not granted:",
            status,
          );
          return null;
        }

        const canUseGps = await shouldAttemptGpsFix();
        if (!canUseGps) {
          return null;
        }

        if (Platform.OS === "android") {
          try {
            await Location.enableNetworkProviderAsync();
          } catch {
            /* user dismissed or already enabled — still try GPS / mock */
          }
        }

        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!servicesEnabled) {
          devWarnThrottled(
            "services-off",
            "[useLocation] Location services report disabled; still attempting a fix (emulators can be wrong).",
          );
        }

        let pos = await readCurrentFix();

        if (!pos) {
          pos = await Location.getLastKnownPositionAsync({
            maxAge: 24 * 60 * 60 * 1000,
          });
        }

        if (!pos) {
          pos = await readFirstWatchFix(WATCH_FIRST_FIX_MS);
        }

        if (pos) {
          return {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          };
        }

        devWarnThrottled(
          "unavailable",
          "[useLocation] No position. Android emulator: Extended Controls → Location → SET LOCATION (after choosing a point), enable GPS, and set device Location mode to High accuracy. Or run: adb emu geo fix <lon> <lat>",
        );
        return null;
      } catch (e) {
        devWarnThrottled("unexpected", "[useLocation] Unexpected error:", e);
        return null;
      }
    }, []);

  return { fetchCurrentPosition };
}
