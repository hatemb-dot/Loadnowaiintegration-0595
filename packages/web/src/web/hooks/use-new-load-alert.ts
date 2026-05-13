import { useEffect, useRef, useCallback } from "react";

const POLL_INTERVAL = 15_000; // 15 seconds
const STORAGE_KEY = "loadnow_last_max_id";

export type AlertPayload = {
  count: number;       // how many new loads
  isMatched: boolean;  // reserved for future rule matching
};

export function useNewLoadAlert(onNewLoad: (payload: AlertPayload) => void) {
  const lastMaxId = useRef<number>(
    parseInt(sessionStorage.getItem(STORAGE_KEY) || "0", 10)
  );
  const onNewLoadRef = useRef(onNewLoad);
  onNewLoadRef.current = onNewLoad;

  // Request browser push permission once
  const requestPushPermission = useCallback(async () => {
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    requestPushPermission();

    let timer: ReturnType<typeof setTimeout>;
    let destroyed = false;

    const poll = async () => {
      try {
        const res = await fetch("/api/loads/latest-id");
        if (!res.ok) return;
        const data: { maxId: number; total: number; recentCount: number } = await res.json();

        const storedId = lastMaxId.current;

        if (storedId === 0) {
          // First load — just record baseline, don't alert
          lastMaxId.current = data.maxId;
          sessionStorage.setItem(STORAGE_KEY, String(data.maxId));
        } else if (data.maxId > storedId) {
          const newCount = data.maxId - storedId;
          lastMaxId.current = data.maxId;
          sessionStorage.setItem(STORAGE_KEY, String(data.maxId));

          onNewLoadRef.current({ count: newCount, isMatched: false });

          // Browser push notification
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("🚛 New Load Available!", {
              body: `${newCount} new load${newCount > 1 ? "s" : ""} just posted — check the board now`,
              icon: "/logo.png",
              badge: "/logo.png",
              tag: "new-load",
              renotify: true,
            });
          }
        }
      } catch {
        // silently ignore network errors
      } finally {
        if (!destroyed) {
          timer = setTimeout(poll, POLL_INTERVAL);
        }
      }
    };

    // Small delay on mount so baseline is set before we alert
    timer = setTimeout(poll, 2000);

    return () => {
      destroyed = true;
      clearTimeout(timer);
    };
  }, [requestPushPermission]);
}
