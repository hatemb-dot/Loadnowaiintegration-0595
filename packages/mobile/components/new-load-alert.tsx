import { useEffect, useRef, useState, useCallback } from "react";
import {
  Animated,
  Easing,
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useNewLoadAlert, AlertPayload } from "../hooks/use-new-load-alert";
import { Audio } from "expo-av";

const { width } = Dimensions.get("window");

async function playChime() {
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    const { sound } = await Audio.Sound.createAsync(
      require("../assets/chime.wav")
    );
    await sound.playAsync();
    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) sound.unloadAsync();
    });
  } catch {}
}

const C = {
  bg: "#0d0f1a",
  border: "#1e2236",
  text: "#ffffff",
  muted: "#6b7280",
  indigo: "#6366f1",
  cyan: "#06b6d4",
  purple: "#a855f7",
};

// ─── Pulsing ring animation ───────────────────────────────────────────────────
function PulsingRing({ color }: { color: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.5, duration: 900, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
          Animated.timing(scale, { toValue: 1, duration: 900, useNativeDriver: true, easing: Easing.in(Easing.ease) }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0, duration: 900, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.7, duration: 900, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={{
        position: "absolute",
        width: 52,
        height: 52,
        borderRadius: 26,
        borderWidth: 2,
        borderColor: color,
        transform: [{ scale }],
        opacity,
      }}
    />
  );
}

// ─── Progress bar ─────────────────────────────────────────────────────────────
function ProgressBar({ duration }: { duration: number }) {
  const progress = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    progress.setValue(1);
    Animated.timing(progress, {
      toValue: 0,
      duration,
      useNativeDriver: false,
      easing: Easing.linear,
    }).start();
  }, [duration]);

  return (
    <View style={{ height: 3, backgroundColor: "rgba(255,255,255,0.06)" }}>
      <Animated.View
        style={{
          height: "100%",
          width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
          backgroundColor: C.indigo,
        }}
      />
    </View>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
const DURATION = 8000;

export function NewLoadAlert() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [count, setCount] = useState(0);
  const slideY = useRef(new Animated.Value(-300)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dismissTimer = useRef<ReturnType<typeof setTimeout>>();

  const dismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideY, { toValue: -300, duration: 300, useNativeDriver: true, easing: Easing.in(Easing.back(1.5)) }),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setVisible(false));
    clearTimeout(dismissTimer.current);
  }, [slideY, opacity]);

  const show = useCallback((payload: AlertPayload) => {
    setCount(payload.count);
    playChime();
    setVisible(true);
    slideY.setValue(-300);
    opacity.setValue(0);

    Animated.parallel([
      Animated.spring(slideY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();

    clearTimeout(dismissTimer.current);
    dismissTimer.current = setTimeout(dismiss, DURATION);
  }, [slideY, opacity, dismiss]);

  useNewLoadAlert(show);

  if (!visible) return null;

  return (
    <Modal transparent animationType="none" visible={visible} statusBarTranslucent>
      {/* Dimmed backdrop flash */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(99,102,241,0.08)", opacity }]}
        pointerEvents="none"
      />

      {/* Alert card */}
      <Animated.View
        style={[
          styles.cardWrapper,
          { transform: [{ translateY: slideY }], opacity },
        ]}
      >
        {/* Glowing border */}
        <View style={styles.glowBorder}>
          <View style={styles.card}>
            {/* Top gradient bar */}
            <View style={styles.topBar} />

            <View style={styles.body}>
              {/* Icon with pulse */}
              <View style={styles.iconWrap}>
                <PulsingRing color={C.indigo} />
                <View style={styles.iconCircle}>
                  <Image
                    source={require("../assets/logo.png")}
                    style={{ width: 26, height: 26 }}
                    resizeMode="contain"
                  />
                </View>
              </View>

              {/* Text */}
              <View style={styles.textBlock}>
                <Text style={styles.label}>NEW LOAD POSTED</Text>
                <Text style={styles.title}>
                  {count === 1 ? "1 load available" : `${count} loads available`}
                </Text>
                <Text style={styles.sub}>Check before it expires</Text>
              </View>

              {/* Dismiss X */}
              <TouchableOpacity style={styles.closeBtn} onPress={dismiss}>
                <Ionicons name="close" size={16} color={C.muted} />
              </TouchableOpacity>
            </View>

            {/* CTA */}
            <TouchableOpacity
              style={styles.ctaBtn}
              activeOpacity={0.85}
              onPress={() => {
                // Cancel auto-dismiss timer and stop any running animations
                clearTimeout(dismissTimer.current);
                slideY.stopAnimation();
                opacity.stopAnimation();
                // Hide modal instantly — don't wait for slide-out animation
                // so the router context is clean before we navigate
                setVisible(false);
                // Navigate after one frame to let the modal unmount
                requestAnimationFrame(() => router.navigate("/(tabs)/loads"));
              }}
            >
              <Text style={styles.ctaText}>View Available Loads</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </TouchableOpacity>

            {/* Progress bar */}
            <ProgressBar duration={DURATION} />
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    position: "absolute",
    top: 52,
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  glowBorder: {
    borderRadius: 20,
    padding: 1.5,
    backgroundColor: C.indigo,
    shadowColor: C.indigo,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 20,
    elevation: 20,
  },
  card: {
    borderRadius: 19,
    backgroundColor: C.bg,
    overflow: "hidden",
  },
  topBar: {
    height: 3,
    backgroundColor: C.indigo,
  },
  body: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  iconWrap: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1e1f35",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.indigo + "55",
  },
  textBlock: { flex: 1 },
  label: {
    color: C.indigo,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  title: {
    color: C.text,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  sub: {
    color: C.muted,
    fontSize: 12,
    marginTop: 3,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  ctaBtn: {
    marginHorizontal: 16,
    marginBottom: 14,
    marginTop: 2,
    backgroundColor: C.indigo,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    shadowColor: C.indigo,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
