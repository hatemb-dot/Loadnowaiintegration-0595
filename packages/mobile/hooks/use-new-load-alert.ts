import { useEffect, useRef, useCallback } from "react";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const POLL_INTERVAL = 5_000;  // poll every 5s for near-realtime updates

export type AlertPayload = { count: number };

// ── Notification setup ────────────────────────────────────────────────────────
// Show alerts + play sound when a notification arrives (foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Request permissions and set up Android channel
export async function registerNotifications(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") return false;

  // Android notification channel
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("loads", {
      name: "New Loads",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#6366f1",
      sound: "chime.wav",
    });
  }

  return true;
}

// Fire a local push notification
async function fireNotification(count: number) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🚛 New Load Posted",
        body: count === 1 ? "1 new load available — tap to view" : `${count} new loads available — tap to view`,
        sound: "chime.wav",
        badge: count,
        data: { screen: "loads" },
        ...(Platform.OS === "android" ? { channelId: "loads" } : {}),
      },
      trigger: null, // fire immediately
    });
  } catch (e) {
    // Silently ignore if permissions not granted
  }
}

// ── In-memory state (survives re-renders, resets on app restart) ───────────────
const store: { lastMaxId: number; initialized: boolean } = {
  lastMaxId: 0,
  initialized: false,
};

export function useNewLoadAlert(onNewLoad: (payload: AlertPayload) => void) {
  const onNewLoadRef = useRef(onNewLoad);
  onNewLoadRef.current = onNewLoad;

  const getBaseUrl = useCallback(() => {
    return (
      (Constants as any).expoConfig?.extra?.apiUrl ??
      process.env.EXPO_PUBLIC_API_URL ??
      "http://localhost:4200"
    );
  }, []);

  useEffect(() => {
    let destroyed = false;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const baseUrl = getBaseUrl();
        const res = await fetch(`${baseUrl}/api/loads/latest-id`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data: { maxId: number } = await res.json();

        if (!store.initialized) {
          store.lastMaxId = data.maxId;
          store.initialized = true;
        } else if (data.maxId > store.lastMaxId) {
          const count = data.maxId - store.lastMaxId;
          store.lastMaxId = data.maxId;

          // 1. Fire OS push notification (works in background too)
          await fireNotification(count);

          // 2. Fire in-app alert modal
          onNewLoadRef.current({ count });
        }
      } catch {
        // ignore network errors
      } finally {
        if (!destroyed) {
          timer = setTimeout(poll, POLL_INTERVAL);
        }
      }
    };

    // Start first poll quickly
    timer = setTimeout(poll, 1000);

    return () => {
      destroyed = true;
      clearTimeout(timer);
    };
  }, [getBaseUrl]);
}
