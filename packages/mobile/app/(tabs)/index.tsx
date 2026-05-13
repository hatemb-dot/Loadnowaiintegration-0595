import { useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Animated,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { api } from "../../lib/api";
import { authClient } from "../../lib/auth";
import Constants from "expo-constants";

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
};

function LiveDot() {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.6, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <View style={{ alignItems: "center", justifyContent: "center", width: 16, height: 16 }}>
      <Animated.View
        style={{
          position: "absolute",
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: C.green + "44",
          transform: [{ scale: pulse }],
        }}
      />
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.green }} />
    </View>
  );
}

function MetricCard({
  label,
  value,
  sub,
  color,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  icon: string;
}) {
  return (
    <View style={[styles.metricCard, { borderColor: color + "33" }]}>
      <View style={[styles.metricIcon, { backgroundColor: color + "18" }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      {sub && <Text style={styles.metricSub}>{sub}</Text>}
    </View>
  );
}

function RevenueCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.revenueCard}>
      <Text style={styles.revenueLabel}>{label}</Text>
      <Text style={styles.revenueValue}>{value}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const { data: session } = authClient.useSession();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const res = await api.dashboard.stats.$get();
      return res.json();
    },
    refetchInterval: 5000,
  });

  const { data: marketData } = useQuery({
    queryKey: ["market-stats"],
    queryFn: async () => {
      const baseUrl =
        (Constants as any).expoConfig?.extra?.apiUrl ??
        process.env.EXPO_PUBLIC_API_URL ?? "";
      const res = await fetch(`${baseUrl}/api/market/stats`);
      return res.json() as Promise<{ totalLoads: number; avgRpm: number; heatLabel: string; heatColor: string }>;
    },
    refetchInterval: 10000,
  });

  const stats = data as any;
  const market = marketData as any;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const firstName = session?.user?.name?.split(" ")[0] || "Dispatcher";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={C.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greeting()},</Text>
            <Text style={styles.name}>{firstName}</Text>
          </View>
          <View style={styles.liveChip}>
            <LiveDot />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        {/* AI Status Banner */}
        <LinearGradient
          colors={["#0D2151", "#112040"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.aiBanner}
        >
          <View style={styles.aiBannerLeft}>
            <Ionicons name="flash" size={16} color={C.primary} />
            <Text style={styles.aiBannerLabel}>AI ENGINE</Text>
          </View>
          <Text style={styles.aiBannerText}>
            {market
              ? `Monitoring ${market.totalLoads.toLocaleString()} active loads · Avg RPM ${market.avgRpm.toFixed(2)}`
              : "Monitoring live load market..."}
          </Text>
        </LinearGradient>

        {/* Metric grid */}
        <Text style={styles.sectionTitle}>Fleet Overview</Text>
        <View style={styles.grid}>
          <MetricCard
            label="Active Loads"
            value={isLoading ? "—" : stats?.activeLoads ?? 0}
            sub="Last 24h"
            color={C.primary}
            icon="cube-outline"
          />
          <MetricCard
            label="Accepted"
            value={isLoading ? "—" : stats?.acceptedLoads ?? 0}
            sub="All time"
            color={C.green}
            icon="checkmark-circle-outline"
          />
          <MetricCard
            label="Delivered"
            value={isLoading ? "—" : stats?.deliveredLoads ?? 0}
            sub="Completed"
            color={C.purple}
            icon="flag-outline"
          />
          <MetricCard
            label="Counters"
            value={isLoading ? "—" : stats?.pendingCounters ?? 0}
            sub="Pending reply"
            color={C.amber}
            icon="timer-outline"
          />
        </View>

        {/* Revenue row */}
        <View style={styles.revenueRow}>
          <RevenueCard
            label="Total Revenue"
            value={`$${isLoading ? "—" : Number(stats?.totalRevenue ?? 0).toLocaleString()}`}
          />
          <RevenueCard
            label="Total Miles"
            value={isLoading ? "—" : Number(stats?.totalMiles ?? 0).toLocaleString()}
          />
        </View>

        {/* Market pulse */}
        <Text style={styles.sectionTitle}>Market Pulse</Text>
        <View style={styles.marketCard}>
          <View style={styles.marketRow}>
            <View style={styles.marketItem}>
              <Text style={styles.marketVal}>
                {market ? `${market.avgRpm.toFixed(2)}` : "$—"}
              </Text>
              <Text style={styles.marketKey}>Avg RPM</Text>
            </View>
            <View style={styles.marketDivider} />
            <View style={styles.marketItem}>
              <Text style={[styles.marketVal, { color: market?.heatLabel === "HIGH" ? C.green : market?.heatLabel === "MEDIUM" ? C.amber : C.muted }]}>
                {market?.heatLabel ?? "—"}
              </Text>
              <Text style={styles.marketKey}>Market Heat</Text>
            </View>
            <View style={styles.marketDivider} />
            <View style={styles.marketItem}>
              <Text style={styles.marketVal}>
                {market ? market.totalLoads.toLocaleString() : "—"}
              </Text>
              <Text style={styles.marketKey}>Active Loads</Text>
            </View>
          </View>
        </View>

        {/* Recent activity */}
        {stats?.recentActions?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <View style={styles.activityCard}>
              {(stats.recentActions as any[]).slice(0, 5).map((a: any, i: number) => (
                <View
                  key={i}
                  style={[
                    styles.activityRow,
                    i < Math.min(stats.recentActions.length, 5) - 1 && styles.activityBorder,
                  ]}
                >
                  <View
                    style={[
                      styles.activityDot,
                      {
                        backgroundColor:
                          a.action === "accepted" ? C.green : C.amber,
                      },
                    ]}
                  />
                  <View style={styles.activityContent}>
                    <Text style={styles.activityTitle}>
                      {a.action === "accepted" ? "Accepted" : "Counter sent"} ·{" "}
                      <Text style={{ color: C.muted }}>#{a.orderId}</Text>
                    </Text>
                    <Text style={styles.activitySub}>
                      {a.pickupCity}, {a.pickupState} → {a.deliveryCity},{" "}
                      {a.deliveryState}
                      {"  ·  "}
                      <Text style={{ color: C.green }}>
                        ${a.counterAmount || a.postedAmount}
                      </Text>
                    </Text>
                  </View>
                  <Ionicons
                    name={a.action === "accepted" ? "checkmark-circle" : "swap-horizontal"}
                    size={16}
                    color={a.action === "accepted" ? C.green : C.amber}
                  />
                </View>
              ))}
            </View>
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  greeting: { color: C.muted, fontSize: 14 },
  name: { color: C.text, fontSize: 24, fontWeight: "800", marginTop: 2, letterSpacing: -0.5 },
  liveChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.green + "18",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: C.green + "33",
  },
  liveText: { color: C.green, fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  aiBanner: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: C.primary + "33",
  },
  aiBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  aiBannerLabel: {
    color: C.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  aiBannerText: { color: C.muted, fontSize: 13 },
  sectionTitle: {
    color: C.muted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    paddingHorizontal: 20,
    marginBottom: 10,
    marginTop: 4,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    gap: 10,
    marginBottom: 12,
  },
  metricCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  metricIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  metricValue: { fontSize: 30, fontWeight: "800", letterSpacing: -1 },
  metricLabel: { color: C.muted, fontSize: 12, fontWeight: "600", marginTop: 2 },
  metricSub: { color: C.dim, fontSize: 11, marginTop: 3 },
  revenueRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    gap: 10,
    marginBottom: 20,
  },
  revenueCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  revenueLabel: { color: C.muted, fontSize: 12, fontWeight: "600", marginBottom: 6 },
  revenueValue: { color: C.text, fontSize: 22, fontWeight: "700" },
  marketCard: {
    marginHorizontal: 16,
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 20,
  },
  marketRow: { flexDirection: "row", alignItems: "center" },
  marketItem: { flex: 1, alignItems: "center" },
  marketDivider: { width: 1, height: 36, backgroundColor: C.border },
  marketVal: { color: C.text, fontSize: 20, fontWeight: "800" },
  marketKey: { color: C.muted, fontSize: 11, marginTop: 3 },
  activityCard: {
    marginHorizontal: 16,
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
    marginBottom: 8,
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  activityBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  activityContent: { flex: 1 },
  activityTitle: { color: C.text, fontSize: 14, fontWeight: "600" },
  activitySub: { color: C.muted, fontSize: 12, marginTop: 2 },
});
