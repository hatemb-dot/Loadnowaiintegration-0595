import { useState, useCallback, useEffect, useRef } from "react";
import { useNewLoadAlert, AlertPayload } from "@/hooks/use-new-load-alert";
import { useLocation } from "wouter";

// ─── Chime ────────────────────────────────────────────────────────────────────
function playChime() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const times = [0, 0.13, 0.26, 0.4];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime + times[i];
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.25, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.start(t);
      osc.stop(t + 0.6);
    });
    setTimeout(() => ctx.close(), 3000);
  } catch {}
}

// ─── Component ────────────────────────────────────────────────────────────────
export function NewLoadAlert() {
  const [, setLocation] = useLocation();
  const [show, setShow] = useState(false);
  const [count, setCount] = useState(0);
  const [badge, setBadge] = useState(0);
  const [progress, setProgress] = useState(100);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const intervalRef = useRef<ReturnType<typeof setInterval>>();
  const startTimeRef = useRef<number>(0);
  const DURATION = 8000;

  const dismiss = useCallback(() => {
    setShow(false);
    clearTimeout(timerRef.current);
    clearInterval(intervalRef.current);
  }, []);

  const handleNewLoad = useCallback((payload: AlertPayload) => {
    playChime();
    setCount(payload.count);
    setBadge(b => b + payload.count);
    setShow(true);
    setProgress(100);
    startTimeRef.current = Date.now();

    clearTimeout(timerRef.current);
    clearInterval(intervalRef.current);

    // Smooth progress bar
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const pct = Math.max(0, 100 - (elapsed / DURATION) * 100);
      setProgress(pct);
      if (pct <= 0) clearInterval(intervalRef.current);
    }, 30);

    timerRef.current = setTimeout(() => {
      setShow(false);
      clearInterval(intervalRef.current);
    }, DURATION);

    // Browser push
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("New Load Available", {
        body: `${payload.count} new load${payload.count > 1 ? "s" : ""} just posted`,
        icon: "/logo.png",
        tag: "new-load",
        renotify: true,
      });
    }
  }, []);

  useNewLoadAlert(handleNewLoad);

  // Tab title badge
  useEffect(() => {
    document.title = badge > 0 ? `(${badge}) New Load — LoadNow AI` : "LoadNow AI";
  }, [badge]);

  if (!show) return null;

  return (
    <>
      {/* Backdrop flash */}
      <div
        className="fixed inset-0 pointer-events-none z-[9990]"
        style={{
          background:
            "radial-gradient(ellipse 60% 40% at 100% 0%, rgba(99,102,241,0.12) 0%, transparent 70%)",
          animation: "alertFlash 0.5s ease-out both",
        }}
      />

      {/* Alert card */}
      <div
        className="fixed top-5 right-5 z-[9999] pointer-events-auto"
        style={{ animation: "alertSlide 0.4s cubic-bezier(0.22,1,0.36,1) both" }}
      >
        {/* Animated border wrapper */}
        <div
          style={{
            padding: "1.5px",
            borderRadius: "20px",
            background: "linear-gradient(135deg, #6366f1 0%, #a855f7 40%, #06b6d4 100%)",
            backgroundSize: "200% 200%",
            animation: "borderSpin 2s linear infinite",
            boxShadow: "0 0 40px rgba(99,102,241,0.45), 0 0 80px rgba(99,102,241,0.15)",
          }}
        >
          <div
            style={{
              borderRadius: "18.5px",
              background: "linear-gradient(145deg, #13151f 0%, #0d0f1a 100%)",
              width: 340,
              overflow: "hidden",
            }}
          >
            {/* Top accent line */}
            <div style={{
              height: 3,
              background: "linear-gradient(90deg, #6366f1, #a855f7, #06b6d4)",
              backgroundSize: "200% 100%",
              animation: "shimmer 1.5s linear infinite",
            }} />

            <div style={{ padding: "18px 20px 16px" }}>
              {/* Header row */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {/* Pulsing icon */}
                  <div style={{ position: "relative", flexShrink: 0 }}>
                    <div style={{
                      position: "absolute",
                      inset: -4,
                      borderRadius: "50%",
                      background: "rgba(99,102,241,0.25)",
                      animation: "iconPulse 1s ease-in-out infinite",
                    }} />
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #6366f1, #06b6d4)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                      overflow: "hidden",
                    }}>
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 8h13v9H1V8z" fill="url(#tw)" rx="1"/>
                        <path d="M14 10.5h4l3 3V17h-7v-6.5z" fill="url(#tw2)"/>
                        <circle cx="5" cy="17" r="1.75" fill="#c4b5fd" stroke="#6366f1" strokeWidth="0.5"/>
                        <circle cx="17.5" cy="17" r="1.75" fill="#c4b5fd" stroke="#6366f1" strokeWidth="0.5"/>
                        <defs>
                          <linearGradient id="tw" x1="1" y1="8" x2="14" y2="17" gradientUnits="userSpaceOnUse">
                            <stop stopColor="#6366f1"/>
                            <stop offset="1" stopColor="#06b6d4"/>
                          </linearGradient>
                          <linearGradient id="tw2" x1="14" y1="10" x2="21" y2="17" gradientUnits="userSpaceOnUse">
                            <stop stopColor="#a855f7"/>
                            <stop offset="1" stopColor="#06b6d4"/>
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                  </div>
                  <div>
                    <div style={{
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      background: "linear-gradient(90deg, #a78bfa, #67e8f9)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      marginBottom: 3,
                    }}>
                      New Load Posted
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#ffffff", lineHeight: 1.1 }}>
                      {count === 1 ? "1 load available" : `${count} loads available`}
                    </div>
                    <div style={{ fontSize: 12, color: "#6b7280", marginTop: 3 }}>
                      Just now · Check before it expires
                    </div>
                  </div>
                </div>

                {/* Dismiss */}
                <button
                  onClick={dismiss}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    border: "1px solid rgba(255,255,255,0.08)",
                    background: "rgba(255,255,255,0.05)",
                    color: "#6b7280",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    flexShrink: 0,
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.12)";
                    (e.currentTarget as HTMLButtonElement).style.color = "#fff";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
                    (e.currentTarget as HTMLButtonElement).style.color = "#6b7280";
                  }}
                >
                  ✕
                </button>
              </div>

              {/* CTA Button */}
              <button
                onClick={() => {
                  setBadge(0);
                  dismiss();
                  setLocation("/available-loads");
                }}
                style={{
                  width: "100%",
                  padding: "11px 0",
                  borderRadius: 12,
                  border: "none",
                  background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)",
                  backgroundSize: "200% 100%",
                  animation: "btnShimmer 2s ease-in-out infinite",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  letterSpacing: "0.02em",
                  boxShadow: "0 4px 20px rgba(99,102,241,0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  transition: "transform 0.1s, box-shadow 0.1s",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 6px 24px rgba(99,102,241,0.6)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 4px 20px rgba(99,102,241,0.4)";
                }}
              >
                View Available Loads
                <span style={{ fontSize: 16 }}>→</span>
              </button>
            </div>

            {/* Progress bar */}
            <div style={{ height: 3, background: "rgba(255,255,255,0.06)" }}>
              <div style={{
                height: "100%",
                width: `${progress}%`,
                background: "linear-gradient(90deg, #6366f1, #06b6d4)",
                transition: "width 0.03s linear",
              }} />
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes alertSlide {
          from { opacity: 0; transform: translateX(100%) scale(0.9); }
          to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes alertFlash {
          0%   { opacity: 0; }
          30%  { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes borderSpin {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes shimmer {
          0%   { background-position: 0% 0%; }
          100% { background-position: 200% 0%; }
        }
        @keyframes btnShimmer {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes iconPulse {
          0%, 100% { transform: scale(1); opacity: 0.6; }
          50%       { transform: scale(1.4); opacity: 0; }
        }
      `}</style>
    </>
  );
}
