import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";
import Constants from "expo-constants";
import { useState } from "react";

const API_BASE =
  (Constants as any).expoConfig?.extra?.apiUrl ??
  process.env.EXPO_PUBLIC_API_URL ?? "";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  booked: { label: "Booked", color: "#3b82f6" },
  en_route_pickup: { label: "En Route to Pickup", color: "#f59e0b" },
  at_pickup: { label: "At Pickup", color: "#f59e0b" },
  loaded: { label: "Loaded", color: "#8b5cf6" },
  in_transit: { label: "In Transit", color: "#06b6d4" },
  at_delivery: { label: "At Delivery", color: "#f97316" },
  delivered: { label: "Delivered", color: "#10b981" },
};

const NEXT_STATUS: Record<string, string> = {
  booked: "en_route_pickup",
  en_route_pickup: "at_pickup",
  at_pickup: "loaded",
  loaded: "in_transit",
  in_transit: "at_delivery",
  at_delivery: "delivered",
};

const LIFECYCLE_ORDER = [
  "created", "quoted", "booked", "en_route_pickup", "at_pickup",
  "loaded", "in_transit", "at_delivery", "delivered",
];

function TimelineView({ loadId }: { loadId: number }) {
  const { data, isLoading } = useQuery({
    queryKey: ["load-timeline", loadId],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/loads/${loadId}/timeline`);
      return res.json() as Promise<{ timeline: any[]; statuses: string[] }>;
    },
  });

  if (isLoading) return <ActivityIndicator size="small" color="#3b82f6" style={{ marginVertical: 8 }} />;

  const events = data?.timeline ?? [];
  if (events.length === 0) return <Text style={styles.emptyTimeline}>No timeline events yet</Text>;

  return (
    <View style={styles.timeline}>
      {events.map((e: any, i: number) => {
        const info = STATUS_LABELS[e.status] ?? { label: e.status, color: "#64748b" };
        return (
          <View key={i} style={styles.tlRow}>
            <View style={styles.tlLeft}>
              <View style={[styles.tlDot, { backgroundColor: info.color }]} />
              {i < events.length - 1 && <View style={styles.tlLine} />}
            </View>
            <View style={styles.tlContent}>
              <Text style={[styles.tlStatus, { color: info.color }]}>{info.label}</Text>
              <Text style={styles.tlTime}>
                {new Date(e.timestamp).toLocaleString(undefined, {
                  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                })}
              </Text>
              {e.notes && <Text style={styles.tlNotes}>{e.notes}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function DocumentsView({ loadId }: { loadId: number }) {
  const { data, isLoading } = useQuery({
    queryKey: ["load-docs", loadId],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/loads/${loadId}/documents`);
      return res.json() as Promise<{ documents: any[] }>;
    },
  });

  if (isLoading) return <ActivityIndicator size="small" color="#3b82f6" style={{ marginVertical: 8 }} />;

  const docs = data?.documents ?? [];
  if (docs.length === 0) return <Text style={styles.emptyTimeline}>No documents uploaded</Text>;

  const TYPE_ICON: Record<string, string> = {
    bol: "document-text",
    pod: "checkmark-circle",
    invoice: "receipt",
    lumper: "cash",
    other: "attach",
  };

  return (
    <View style={{ marginTop: 4 }}>
      {docs.map((d: any) => (
        <View key={d.id} style={styles.docRow}>
          <Ionicons name={(TYPE_ICON[d.type] ?? "attach") as any} size={14} color="#64748b" />
          <View style={{ flex: 1 }}>
            <Text style={styles.docName}>{d.name || d.type?.toUpperCase()}</Text>
            {d.url && <Text style={styles.docUrl} numberOfLines={1}>{d.url}</Text>}
          </View>
          <Text style={styles.docDate}>
            {new Date(d.createdAt).toLocaleDateString()}
          </Text>
        </View>
      ))}
    </View>
  );
}

function MyLoadCard({ load }: { load: any }) {
  const qc = useQueryClient();
  const status = load.currentStatus || "booked";
  const statusInfo = STATUS_LABELS[status] || { label: status, color: "#64748b" };
  const nextStatus = NEXT_STATUS[status];
  const [expanded, setExpanded] = useState<"timeline" | "docs" | null>(null);

  const updateMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      const res = await api.loads[":id"].status.$put({
        param: { id: String(load.loadId) },
        json: { status: newStatus },
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-loads"] });
      qc.invalidateQueries({ queryKey: ["load-timeline", load.loadId] });
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  return (
    <View style={styles.card}>
      {/* Status badge */}
      <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + "22" }]}>
        <View style={[styles.statusDot, { backgroundColor: statusInfo.color }]} />
        <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
      </View>

      {/* Route */}
      <Text style={styles.orderId}>#{load.orderId}</Text>
      <Text style={styles.route}>
        {load.pickupCity}, {load.pickupState} → {load.deliveryCity}, {load.deliveryState}
      </Text>

      {/* Details */}
      <View style={styles.detailRow}>
        <Text style={styles.detail}>{load.miles ? `${load.miles} mi` : ""}</Text>
        <Text style={styles.detail}>·</Text>
        <Text style={styles.price}>${Number(load.postedAmount || 0).toLocaleString()}</Text>
        {load.action === "countered" && load.counterAmount && (
          <>
            <Text style={styles.detail}>·</Text>
            <Text style={styles.counterText}>Counter: ${load.counterAmount}</Text>
          </>
        )}
      </View>

      {load.brokerCompany && (
        <Text style={styles.broker}>{load.brokerCompany}</Text>
      )}

      {/* Advance status button */}
      {load.action === "accepted" && nextStatus && status !== "delivered" && (
        <TouchableOpacity
          style={styles.advanceBtn}
          onPress={() => updateMutation.mutate(nextStatus)}
          disabled={updateMutation.isPending}
        >
          <Text style={styles.advanceBtnText}>
            {updateMutation.isPending ? "Updating..." : `Mark: ${STATUS_LABELS[nextStatus]?.label || nextStatus}`}
          </Text>
        </TouchableOpacity>
      )}

      {status === "delivered" && (
        <View style={styles.deliveredBanner}>
          <Text style={styles.deliveredText}>✅ Delivered</Text>
        </View>
      )}

      {/* Expand tabs */}
      <View style={styles.expandTabs}>
        <TouchableOpacity
          style={[styles.expandTab, expanded === "timeline" && styles.expandTabActive]}
          onPress={() => setExpanded(expanded === "timeline" ? null : "timeline")}
        >
          <Ionicons name="time-outline" size={13} color={expanded === "timeline" ? "#3b82f6" : "#64748b"} />
          <Text style={[styles.expandTabText, expanded === "timeline" && { color: "#3b82f6" }]}>Timeline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.expandTab, expanded === "docs" && styles.expandTabActive]}
          onPress={() => setExpanded(expanded === "docs" ? null : "docs")}
        >
          <Ionicons name="documents-outline" size={13} color={expanded === "docs" ? "#3b82f6" : "#64748b"} />
          <Text style={[styles.expandTabText, expanded === "docs" && { color: "#3b82f6" }]}>Documents</Text>
        </TouchableOpacity>
      </View>

      {expanded === "timeline" && <TimelineView loadId={load.loadId} />}
      {expanded === "docs" && <DocumentsView loadId={load.loadId} />}
    </View>
  );
}

export default function MyLoadsScreen() {
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["my-loads"],
    queryFn: async () => {
      const res = await api.loads.my.$get();
      return res.json();
    },
    refetchInterval: 15000,
  });

  const loads = (data as any)?.loads || [];
  const accepted = loads.filter((l: any) => l.action === "accepted");
  const countered = loads.filter((l: any) => l.action === "countered");
  const delivered = loads.filter((l: any) => l.currentStatus === "delivered");

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>My Loads</Text>
        <Text style={styles.count}>{loads.length} total</Text>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#3b82f6" />
        }
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#3b82f6" />
          </View>
        ) : loads.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.empty}>No loads yet</Text>
            <Text style={styles.emptySub}>Accept loads from the Available tab</Text>
          </View>
        ) : (
          <>
            {accepted.filter((l: any) => l.currentStatus !== "delivered").length > 0 && (
              <>
                <Text style={styles.sectionTitle}>
                  Active ({accepted.filter((l: any) => l.currentStatus !== "delivered").length})
                </Text>
                {accepted
                  .filter((l: any) => l.currentStatus !== "delivered")
                  .map((l: any) => <MyLoadCard key={l.actionId} load={l} />)}
              </>
            )}
            {countered.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Counters Pending ({countered.length})</Text>
                {countered.map((l: any) => <MyLoadCard key={l.actionId} load={l} />)}
              </>
            )}
            {delivered.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Delivered ({delivered.length})</Text>
                {delivered.map((l: any) => <MyLoadCard key={l.actionId} load={l} />)}
              </>
            )}
          </>
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f172a" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: { color: "#f8fafc", fontSize: 22, fontWeight: "700" },
  count: { color: "#64748b", fontSize: 14 },
  sectionTitle: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  center: { alignItems: "center", justifyContent: "center", paddingTop: 80 },
  empty: { color: "#94a3b8", fontSize: 16, fontWeight: "600" },
  emptySub: { color: "#475569", fontSize: 13, marginTop: 6 },
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
    gap: 6,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontWeight: "700" },
  orderId: { color: "#64748b", fontSize: 13, marginBottom: 4 },
  route: { color: "#f8fafc", fontSize: 16, fontWeight: "600", marginBottom: 8 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  detail: { color: "#64748b", fontSize: 13 },
  price: { color: "#10b981", fontSize: 15, fontWeight: "700" },
  counterText: { color: "#f59e0b", fontSize: 13, fontWeight: "600" },
  broker: { color: "#64748b", fontSize: 12, marginBottom: 12 },
  advanceBtn: {
    backgroundColor: "#3b82f6",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    marginTop: 4,
    marginBottom: 8,
  },
  advanceBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  deliveredBanner: {
    backgroundColor: "#10b98122",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
  },
  deliveredText: { color: "#10b981", fontWeight: "700" },

  // Expand tabs
  expandTabs: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#334155",
    paddingTop: 10,
  },
  expandTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#334155",
  },
  expandTabActive: {
    borderColor: "#3b82f666",
    backgroundColor: "#3b82f611",
  },
  expandTabText: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "600",
  },

  // Timeline
  timeline: { marginTop: 12 },
  tlRow: { flexDirection: "row", marginBottom: 4 },
  tlLeft: { alignItems: "center", width: 20, marginRight: 10 },
  tlDot: { width: 10, height: 10, borderRadius: 5, marginTop: 3 },
  tlLine: { flex: 1, width: 2, backgroundColor: "#334155", marginTop: 2, minHeight: 16 },
  tlContent: { flex: 1, paddingBottom: 12 },
  tlStatus: { fontSize: 13, fontWeight: "700" },
  tlTime: { color: "#64748b", fontSize: 11, marginTop: 1 },
  tlNotes: { color: "#94a3b8", fontSize: 12, marginTop: 3 },
  emptyTimeline: { color: "#475569", fontSize: 13, textAlign: "center", paddingVertical: 12 },

  // Documents
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
  },
  docName: { color: "#f8fafc", fontSize: 13, fontWeight: "600" },
  docUrl: { color: "#64748b", fontSize: 11, marginTop: 1 },
  docDate: { color: "#475569", fontSize: 11 },
});
