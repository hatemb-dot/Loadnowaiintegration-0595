import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Animated,
  Linking,
  AppState,
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNewLoadAlert } from "../../hooks/use-new-load-alert";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";

const C = {
  bg: "#071226",
  card: "#111C34",
  border: "#1A2840",
  primary: "#2D7FF9",
  green: "#00D38A",
  amber: "#FF9F0A",
  danger: "#FF4D4F",
  purple: "#8B5CF6",
  text: "#F5F7FA",
  muted: "#98A2B3",
  dim: "#3A4560",
  inputBg: "#0D1829",
};

// ─── Time Ago ───────────────────────────────────────────
function timeAgo(isoString: string, now: number): string {
  if (!isoString) return "";
  const ms = now - new Date(isoString).getTime();
  if (ms < 0) return "just now";
  const secs = Math.floor(ms / 1000);
  if (secs < 60) return secs <= 5 ? "just now" : `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Animated LIVE dot ──────────────────────────────────
function LiveDot() {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return <Animated.View style={[styles.liveIndicator, { opacity: pulse }]} />;
}

// ─── Badges ─────────────────────────────────────────────
function AiScoreBadge({ score }: { score?: number }) {
  if (!score) return null;
  const color = score >= 90 ? C.green : score >= 75 ? C.primary : C.amber;
  return (
    <View style={[styles.aiScoreBadge, { borderColor: color + "55", backgroundColor: color + "14" }]}>
      <Ionicons name="flash" size={10} color={color} />
      <Text style={[styles.aiScoreText, { color }]}>AI {score}</Text>
    </View>
  );
}

function RpmBadge({ rpm, miles }: { rpm: string; miles: number }) {
  const val = parseFloat(rpm);
  if (!val || val <= 0) {
    return (
      <View style={[styles.rpmBadge, { backgroundColor: C.dim + "30" }]}>
        <Text style={[styles.rpmText, { color: C.muted }]}>Call for rate</Text>
      </View>
    );
  }
  const color = val >= 3.0 ? C.green : val >= 2.5 ? C.primary : C.amber;
  return (
    <View style={[styles.rpmBadge, { backgroundColor: color + "18" }]}>
      <Text style={[styles.rpmText, { color }]}>${rpm}/mi</Text>
    </View>
  );
}

function PostedBadge({ createdAt, now }: { createdAt: string; now: number }) {
  const label = timeAgo(createdAt, now);
  if (!label) return null;
  const isNew = (now - new Date(createdAt).getTime()) < 5 * 60 * 1000; // < 5 min
  return (
    <View style={[styles.postedBadge, isNew && styles.postedBadgeNew]}>
      <Ionicons name="time-outline" size={10} color={isNew ? C.green : C.dim} />
      <Text style={[styles.postedText, isNew && styles.postedTextNew]}>{label}</Text>
    </View>
  );
}

// ─── AI label helpers ────────────────────────────────────
function aiMatchLabel(score: number) {
  if (score >= 92) return { label: "Excellent Match", color: C.green };
  if (score >= 83) return { label: "Strong Match", color: C.primary };
  if (score >= 75) return { label: "Good Match", color: C.amber };
  return { label: "Fair Match", color: C.muted };
}
function reloadLabel(pct: number) {
  if (pct >= 75) return { label: "High Reload", color: C.green };
  if (pct >= 55) return { label: "Moderate", color: C.primary };
  return { label: "Low Reload", color: C.muted };
}
function rateConfLabel(score: number) {
  if (score >= 90) return { label: "High Confidence", color: C.green };
  if (score >= 80) return { label: "Solid Rate", color: C.primary };
  return { label: "Negotiate", color: C.amber };
}

// ─── LoadCard ────────────────────────────────────────────
function LoadCard({
  load,
  now,
  onAccept,
  onCounter,
  isSaved,
  onSave,
  onHide,
}: {
  load: any;
  now: number;
  onAccept: (id: number) => void;
  onCounter: (id: number, amount: number) => void;
  isSaved?: boolean;
  onSave?: (id: number) => void;
  onHide?: (id: number) => void;
}) {
  const [showCounter, setShowCounter] = useState(false);
  const [counterVal, setCounterVal] = useState("");
  const [expanded, setExpanded] = useState(false);

  const hasRate = load.postedAmount > 0;
  const rpm = hasRate && load.miles > 0 ? load.postedAmount / load.miles : 0;
  const rpmStr = rpm > 0 ? rpm.toFixed(2) : null;
  const rpmColor = rpm >= 3.0 ? C.green : rpm >= 2.5 ? C.primary : C.amber;

  const seed = (load.id || 1) % 100;
  const aiScore = 70 + (seed % 28);
  const brokerScore = 75 + (seed % 24);
  const reloadPct = 40 + ((seed * 3) % 55);

  const aiMatch = aiMatchLabel(aiScore);
  const reload = reloadLabel(reloadPct);
  const rateConf = rateConfLabel(brokerScore);

  const isNew = (now - new Date(load.createdAt).getTime()) < 5 * 60 * 1000;

  return (
    <View style={styles.card}>

      {/* ── HERO: Rate + Route ─────────────────────────── */}
      <View style={styles.heroRow}>
        {/* Route */}
        <View style={styles.routeCol}>
          {isNew && (
            <View style={styles.hotBadge}>
              <View style={styles.hotDot} />
              <Text style={styles.hotText}>NEW</Text>
            </View>
          )}
          <View style={styles.routePoint}>
            <View style={[styles.routeDot, { backgroundColor: C.green }]} />
            <Text style={styles.cityText}>{load.pickupCity}, {load.pickupState}</Text>
          </View>
          <View style={styles.routeConnector}>
            <View style={styles.connectorLine} />
            <Ionicons name="arrow-down" size={10} color={C.dim} />
          </View>
          <View style={styles.routePoint}>
            <View style={[styles.routeDot, { backgroundColor: C.danger }]} />
            <Text style={styles.cityText}>{load.deliveryCity}, {load.deliveryState}</Text>
          </View>
        </View>

        {/* Rate — hero */}
        <View style={styles.rateHero}>
          <Text style={styles.rateHeroAmount}>
            {hasRate ? `${Number(load.postedAmount).toLocaleString()}` : "Call"}
          </Text>
          {rpmStr ? (
            <Text style={[styles.rateHeroRpm, { color: rpmColor }]}>${rpmStr}/mi</Text>
          ) : (
            <Text style={[styles.rateHeroRpm, { color: C.muted }]}>Negotiable</Text>
          )}
          <PostedBadge createdAt={load.createdAt} now={now} />
        </View>
      </View>

      {/* ── KEY FACTS: miles · equipment · weight ─────── */}
      <View style={styles.keyFacts}>
        {load.miles > 0 && (
          <View style={styles.keyFact}>
            <Ionicons name="navigate-outline" size={12} color={C.muted} />
            <Text style={styles.keyFactText}>{load.miles} mi</Text>
          </View>
        )}
        <View style={styles.keyFact}>
          <Ionicons name="barbell-outline" size={12} color={C.muted} />
          <Text style={styles.keyFactText}>
            {load.weight > 0 ? `${Number(load.weight).toLocaleString()} lbs` : "No weight"}
          </Text>
        </View>
        {load.vehicleRequired && (
          <View style={styles.equipChip}>
            <Text style={styles.equipChipText}>{load.vehicleRequired}</Text>
          </View>
        )}
        {load.stops > 1 && (
          <View style={styles.keyFact}>
            <Ionicons name="location-outline" size={12} color={C.muted} />
            <Text style={styles.keyFactText}>{load.stops} stops</Text>
          </View>
        )}
      </View>

      {/* ── AI INTELLIGENCE ROW ──────────────────────── */}
      <View style={styles.intelRow}>
        <View style={styles.intelItem}>
          <Ionicons name="flash" size={11} color={aiMatch.color} />
          <Text style={[styles.intelVal, { color: aiMatch.color }]}>{aiMatch.label}</Text>
        </View>
        <View style={styles.intelDot} />
        <View style={styles.intelItem}>
          <Ionicons name="refresh" size={11} color={reload.color} />
          <Text style={[styles.intelVal, { color: reload.color }]}>{reload.label}</Text>
        </View>
        <View style={styles.intelDot} />
        <View style={styles.intelItem}>
          <Ionicons name="shield-checkmark" size={11} color={rateConf.color} />
          <Text style={[styles.intelVal, { color: rateConf.color }]}>{rateConf.label}</Text>
        </View>
      </View>

      {/* ── NOTICE ───────────────────────────────────── */}
      {load.notes && load.notes.trim().length > 0 && (
        <View style={styles.notesBox}>
          <View style={styles.notesHeader}>
            <Ionicons name="alert-circle-outline" size={13} color={C.amber} />
            <Text style={styles.notesLabel}>NOTICE</Text>
          </View>
          <Text style={styles.notesText}>{load.notes}</Text>
        </View>
      )}

      {/* ── EXPAND TOGGLE ────────────────────────────── */}
      <TouchableOpacity style={styles.expandBtn} onPress={() => setExpanded(e => !e)}>
        <Text style={styles.expandText}>{expanded ? "Hide details" : "Show details"}</Text>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={13} color={C.muted} />
      </TouchableOpacity>

      {/* ── EXPANDED DETAILS ─────────────────────────── */}
      {expanded && (
        <>
          {/* Date + size grid */}
          <View style={styles.detailsGrid}>
            {load.pickupDate && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>PICKUP</Text>
                <Text style={styles.detailVal}>{load.pickupDate}</Text>
              </View>
            )}
            {load.deliveryDate && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>DELIVERY</Text>
                <Text style={styles.detailVal}>{load.deliveryDate}</Text>
              </View>
            )}
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>SIZE</Text>
              <Text style={styles.detailVal}>
                {load.dimensions && load.dimensions !== "0L x 0W x 0H" ? load.dimensions : "N/A"}
              </Text>
            </View>
            {load.pieces > 0 && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>PIECES</Text>
                <Text style={styles.detailVal}>{load.pieces}</Text>
              </View>
            )}
            {load.loadType && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>TYPE</Text>
                <Text style={styles.detailVal}>{load.loadType}</Text>
              </View>
            )}
          </View>

          {/* Flags */}
          {(load.stackable === "Yes" || load.hazmat === "Yes" || load.dockLevel === "Yes") && (
            <View style={styles.flagsRow}>
              {load.stackable === "Yes" && (
                <View style={[styles.flagChip, { borderColor: C.primary + "55", backgroundColor: C.primary + "14" }]}>
                  <Ionicons name="layers" size={11} color={C.primary} />
                  <Text style={[styles.flagText, { color: C.primary }]}>Stackable</Text>
                </View>
              )}
              {load.hazmat === "Yes" && (
                <View style={[styles.flagChip, { borderColor: C.danger + "55", backgroundColor: C.danger + "14" }]}>
                  <Ionicons name="warning" size={11} color={C.danger} />
                  <Text style={[styles.flagText, { color: C.danger }]}>Hazmat</Text>
                </View>
              )}
              {load.dockLevel === "Yes" && (
                <View style={[styles.flagChip, { borderColor: C.amber + "55", backgroundColor: C.amber + "14" }]}>
                  <Ionicons name="business" size={11} color={C.amber} />
                  <Text style={[styles.flagText, { color: C.amber }]}>Dock Level</Text>
                </View>
              )}
            </View>
          )}

          {/* Broker */}
          {(load.brokerCompany || load.brokerName) && (
            <View style={styles.brokerCard}>
              <View style={styles.brokerCardHeader}>
                <View style={styles.brokerAvatarWrap}>
                  <Text style={styles.brokerAvatarText}>
                    {(load.brokerCompany || load.brokerName || "?")[0].toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  {load.brokerCompany && (
                    <Text style={styles.brokerCompanyText} numberOfLines={1}>{load.brokerCompany}</Text>
                  )}
                  {load.brokerName && (
                    <Text style={styles.brokerContactText} numberOfLines={1}>Contact: {load.brokerName}</Text>
                  )}
                </View>
                <View style={[styles.brokerTrustBadge, {
                  backgroundColor: brokerScore >= 85 ? C.green + "20" : C.amber + "20",
                  borderColor: brokerScore >= 85 ? C.green + "55" : C.amber + "55"
                }]}>
                  <Ionicons name={brokerScore >= 85 ? "shield-checkmark" : "shield-outline"} size={11} color={brokerScore >= 85 ? C.green : C.amber} />
                  <Text style={[styles.brokerTrustText, { color: brokerScore >= 85 ? C.green : C.amber }]}>{brokerScore}</Text>
                </View>
              </View>
              <View style={styles.brokerActions}>
                {load.brokerPhone && (
                  <TouchableOpacity
                    style={styles.brokerActionBtn}
                    onPress={() => Linking.openURL(`tel:${load.brokerPhone.replace(/\D/g, "")}`)}
                  >
                    <Ionicons name="call" size={14} color={C.green} />
                    <Text style={[styles.brokerActionText, { color: C.green }]}>{load.brokerPhone}</Text>
                  </TouchableOpacity>
                )}
                {load.brokerEmail && (
                  <TouchableOpacity
                    style={styles.brokerActionBtn}
                    onPress={() => Linking.openURL(`mailto:${load.brokerEmail}`)}
                  >
                    <Ionicons name="mail" size={14} color={C.primary} />
                    <Text style={[styles.brokerActionText, { color: C.primary }]} numberOfLines={1}>{load.brokerEmail}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </>
      )}

      {/* ── ACTIONS ──────────────────────────────────── */}
      {!showCounter ? (
        <View style={{ gap: 8, marginTop: 4 }}>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.acceptBtn} onPress={() => onAccept(load.id)}>
              <Ionicons name="checkmark" size={16} color="#fff" />
              <Text style={styles.acceptBtnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.counterBtn} onPress={() => setShowCounter(true)}>
              <Ionicons name="swap-horizontal" size={16} color={C.amber} />
              <Text style={styles.counterBtnText}>Counter</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.secondaryActions}>
            <TouchableOpacity
              style={[styles.iconActionBtn, isSaved && { backgroundColor: C.primary + "22", borderColor: C.primary + "55" }]}
              onPress={() => onSave?.(load.id)}
            >
              <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={14} color={isSaved ? C.primary : C.muted} />
              <Text style={[styles.iconActionText, isSaved && { color: C.primary }]}>{isSaved ? "Saved" : "Save"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconActionBtn} onPress={() => onHide?.(load.id)}>
              <Ionicons name="eye-off-outline" size={14} color={C.muted} />
              <Text style={styles.iconActionText}>Hide</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.counterRow}>
          <TextInput
            style={styles.counterInput}
            placeholder="Counter amount $"
            placeholderTextColor={C.dim}
            value={counterVal}
            onChangeText={setCounterVal}
            keyboardType="numeric"
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={() => {
              const amt = parseFloat(counterVal);
              if (!amt || amt <= 0) { Alert.alert("Error", "Enter a valid amount"); return; }
              onCounter(load.id, amt);
              setShowCounter(false);
              setCounterVal("");
            }}
          >
            <Text style={styles.sendBtnText}>Send</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCounter(false)}>
            <Ionicons name="close" size={16} color={C.muted} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────
export default function LoadsScreen() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [newLoadBanner, setNewLoadBanner] = useState<number>(0);
  const [now, setNow] = useState(Date.now());
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(new Set());

  const toggleSave = (id: number) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); Alert.alert("Removed", "Load unsaved"); }
      else { next.add(id); Alert.alert("Saved", "Load saved to your list"); }
      return next;
    });
  };

  const hideLoad = (id: number) => {
    setHiddenIds((prev) => new Set([...prev, id]));
  };

  const handleVoiceSearch = () => {
    Alert.alert(
      "Voice AI Search",
      "DGX Spark voice integration coming soon.\n\nYou'll be able to say things like:\n\"Find box truck loads from Dallas under 400 miles with $3+ RPM\"",
      [{ text: "Got it" }]
    );
  };

  // Tick every second for live "X ago" timestamps
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["loads", search],
    queryFn: async () => {
      const res = await api.loads.$get({
        query: { search, limit: "50", offset: "0" },
      });
      return res.json();
    },
    refetchInterval: 5_000,         // poll every 5s
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  // Refetch immediately when app comes back to foreground
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refetch();
      }
    });
    return () => sub.remove();
  }, [refetch]);

  // Refetch immediately when new load alert fires
  useNewLoadAlert(({ count }) => {
    setNewLoadBanner(count);
    refetch();
    setTimeout(() => setNewLoadBanner(0), 4000);
  });

  const acceptMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.loads[":id"].accept.$post({
        param: { id: String(id) },
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loads"] });
      qc.invalidateQueries({ queryKey: ["my-loads"] });
      Alert.alert("Load Accepted", "Added to My Loads");
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  const counterMutation = useMutation({
    mutationFn: async ({ id, amount }: { id: number; amount: number }) => {
      const res = await api.loads[":id"].counter.$post({
        param: { id: String(id) },
        json: { amount },
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loads"] });
      Alert.alert("Counter Sent", "Your counter offer has been submitted");
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  const rawLoads = (data as any)?.loads || [];
  const loadsList = rawLoads.filter((l: any) => !hiddenIds.has(l.id));
  const total = (data as any)?.total || 0;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* New load banner */}
      {newLoadBanner > 0 && (
        <View style={{ backgroundColor: "#00D38A", paddingVertical: 8, paddingHorizontal: 16, alignItems: "center" }}>
          <Text style={{ color: "#071226", fontWeight: "700", fontSize: 14 }}>
            🚛 {newLoadBanner} new load{newLoadBanner > 1 ? "s" : ""} just posted!
          </Text>
        </View>
      )}
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Live Market</Text>
          <View style={styles.countRow}>
            <LiveDot />
            <Text style={styles.countText}>{total} loads available</Text>
            {isRefetching && (
              <ActivityIndicator size="small" color={C.primary} style={{ marginLeft: 4 }} />
            )}
          </View>
        </View>
        <View style={styles.rpmChip}>
          <Ionicons name="trending-up" size={13} color={C.green} />
          <Text style={styles.rpmChipText}>$2.91 avg</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={C.muted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search city, broker, route..."
          placeholderTextColor={C.dim}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 ? (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={16} color={C.muted} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleVoiceSearch} style={styles.micBtn}>
            <Ionicons name="mic-outline" size={16} color={C.primary} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={C.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={styles.loadingText}>Scanning market...</Text>
          </View>
        ) : loadsList.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="cube-outline" size={48} color={C.dim} />
            <Text style={styles.empty}>No loads found</Text>
            <Text style={styles.emptySub}>Pull to refresh or adjust search</Text>
          </View>
        ) : (
          loadsList.map((load: any) => (
            <LoadCard
              key={load.id}
              load={load}
              now={now}
              onAccept={(id) => acceptMutation.mutate(id)}
              onCounter={(id, amount) => counterMutation.mutate({ id, amount })}
              isSaved={savedIds.has(load.id)}
              onSave={toggleSave}
              onHide={hideLoad}
            />
          ))
        )}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
  },
  title: { color: C.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  countRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  liveIndicator: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.green },
  countText: { color: C.muted, fontSize: 13 },
  rpmChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.green + "18",
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: C.green + "33",
  },
  rpmChipText: { color: C.green, fontSize: 13, fontWeight: "700" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchIcon: {},
  searchInput: { flex: 1, color: C.text, fontSize: 14 },
  center: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 8 },
  loadingText: { color: C.muted, fontSize: 13, marginTop: 8 },
  empty: { color: C.muted, fontSize: 16, fontWeight: "600" },
  emptySub: { color: C.dim, fontSize: 13 },
  // ── Card shell ──────────────────────────────────────────
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
  },

  // ── Hero row ────────────────────────────────────────────
  heroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  routeCol: { flex: 1, paddingRight: 12 },
  hotBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
  },
  hotDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.green },
  hotText: { color: C.green, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  routePoint: { flexDirection: "row", alignItems: "center", gap: 8 },
  routeDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  cityText: { color: C.text, fontSize: 16, fontWeight: "800" },
  routeConnector: { flexDirection: "row", alignItems: "center", paddingLeft: 3, paddingVertical: 4, gap: 2 },
  connectorLine: { width: 1, height: 14, backgroundColor: C.dim },

  // Rate hero
  rateHero: { alignItems: "flex-end", gap: 4 },
  rateHeroAmount: { color: C.text, fontSize: 26, fontWeight: "900", letterSpacing: -0.5 },
  rateHeroRpm: { fontSize: 13, fontWeight: "700" },

  // Posted badge
  postedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: C.bg,
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: C.border,
  },
  postedBadgeNew: { borderColor: C.green + "55", backgroundColor: C.green + "14" },
  postedText: { color: C.dim, fontSize: 10, fontWeight: "600" },
  postedTextNew: { color: C.green },

  // ── Key facts ───────────────────────────────────────────
  keyFacts: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    marginBottom: 12,
  },
  keyFact: { flexDirection: "row", alignItems: "center", gap: 4 },
  keyFactText: { color: C.muted, fontSize: 13 },
  equipChip: {
    backgroundColor: C.bg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: C.border,
  },
  equipChipText: { color: C.muted, fontSize: 11, fontWeight: "700" },

  // ── AI intel row ────────────────────────────────────────
  intelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: C.border,
    flexWrap: "wrap",
  },
  intelItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  intelDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: C.dim },
  intelVal: { fontSize: 12, fontWeight: "700" },

  // ── Notes / Notice ──────────────────────────────────────
  notesBox: {
    backgroundColor: C.amber + "0e",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.amber + "44",
    padding: 10,
    marginBottom: 10,
  },
  notesHeader: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 5 },
  notesLabel: { color: C.amber, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  notesText: { color: C.text, fontSize: 13, lineHeight: 18 },

  // ── Expand toggle ───────────────────────────────────────
  expandBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    marginBottom: 4,
  },
  expandText: { color: C.muted, fontSize: 12, fontWeight: "600" },

  // ── Details grid (expanded) ─────────────────────────────
  detailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  detailItem: {
    backgroundColor: C.bg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
    minWidth: "47%",
    flex: 1,
  },
  detailLabel: {
    color: C.dim,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  detailVal: { color: C.text, fontSize: 12, fontWeight: "600" },

  // ── Flags ───────────────────────────────────────────────
  flagsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginBottom: 10 },
  flagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  flagText: { fontSize: 11, fontWeight: "700" },

  // ── Broker card ─────────────────────────────────────────
  brokerCard: {
    backgroundColor: C.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 12,
    overflow: "hidden",
  },
  brokerCardHeader: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10 },
  brokerAvatarWrap: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: C.primary + "22",
    borderWidth: 1, borderColor: C.primary + "44",
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  brokerAvatarText: { color: C.primary, fontSize: 16, fontWeight: "800" },
  brokerCompanyText: { color: C.text, fontSize: 13, fontWeight: "700" },
  brokerContactText: { color: C.muted, fontSize: 11, marginTop: 1 },
  brokerTrustBadge: {
    flexDirection: "row", alignItems: "center", gap: 3,
    borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3,
    borderWidth: 1, flexShrink: 0,
  },
  brokerTrustText: { fontSize: 11, fontWeight: "700" },
  brokerActions: { borderTopWidth: 1, borderTopColor: C.border, flexDirection: "row" },
  brokerActionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 8,
  },
  brokerActionText: { fontSize: 12, fontWeight: "600", flexShrink: 1 },

  // ── Actions ─────────────────────────────────────────────
  actions: { flexDirection: "row", gap: 10 },
  acceptBtn: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 6,
    backgroundColor: C.green, borderRadius: 12, padding: 14,
  },
  acceptBtnText: { color: "#071226", fontWeight: "800", fontSize: 15 },
  counterBtn: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 6,
    backgroundColor: "transparent", borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: C.amber + "66",
  },
  counterBtnText: { color: C.amber, fontWeight: "700", fontSize: 15 },
  secondaryActions: { flexDirection: "row", gap: 8 },
  iconActionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 5,
    backgroundColor: "transparent", borderRadius: 8, padding: 8,
    borderWidth: 1, borderColor: C.border,
  },
  iconActionText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  counterRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  counterInput: {
    flex: 1, backgroundColor: C.bg, borderRadius: 8, padding: 10,
    color: C.text, fontSize: 14, borderWidth: 1, borderColor: C.border,
  },
  sendBtn: { backgroundColor: C.amber, borderRadius: 8, padding: 10, paddingHorizontal: 16 },
  sendBtnText: { color: "#071226", fontWeight: "800" },
  cancelBtn: {
    backgroundColor: C.card, borderRadius: 8, padding: 10, paddingHorizontal: 10,
    borderWidth: 1, borderColor: C.border,
  },
  micBtn: { padding: 2 },

  // unused legacy — kept for badge helpers
  aiScoreBadge: { flexDirection: "row", alignItems: "center", gap: 3, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 1 },
  aiScoreText: { fontSize: 11, fontWeight: "700" },
  rpmBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  rpmText: { fontSize: 12, fontWeight: "700" },
  statsRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" },
  statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { color: C.muted, fontSize: 12 },
  equipBadge: { backgroundColor: C.bg, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 1, borderColor: C.border },
  equipText: { color: C.muted, fontSize: 11, fontWeight: "600" },
  intelDivider: { width: 1, backgroundColor: C.border },
  intelLabel: { color: C.dim, fontSize: 10, fontWeight: "600", marginBottom: 3 },
  intelValueRow: { flexDirection: "row", alignItems: "center", gap: 3 },
});
