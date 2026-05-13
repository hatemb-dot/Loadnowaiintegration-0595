import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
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
};

const TRUCK_STATUS: Record<string, { color: string; icon: string }> = {
  available: { color: C.green, icon: "checkmark-circle" },
  in_use: { color: C.primary, icon: "navigate" },
  maintenance: { color: C.amber, icon: "construct" },
  inactive: { color: C.dim, icon: "moon" },
};

const DRIVER_STATUS: Record<string, { color: string; icon: string }> = {
  active: { color: C.green, icon: "person" },
  inactive: { color: C.dim, icon: "person-outline" },
  on_leave: { color: C.amber, icon: "time" },
};

export default function FleetScreen() {
  const {
    data: trucksData,
    isLoading: trucksLoading,
    refetch: refetchTrucks,
    isRefetching: trucksRefetching,
  } = useQuery({
    queryKey: ["trucks"],
    queryFn: async () => {
      const res = await api.trucks.$get();
      return res.json();
    },
  });

  const {
    data: driversData,
    isLoading: driversLoading,
    refetch: refetchDrivers,
  } = useQuery({
    queryKey: ["drivers"],
    queryFn: async () => {
      const res = await api.drivers.$get();
      return res.json();
    },
  });

  const trucks = (trucksData as any)?.trucks || [];
  const drivers = (driversData as any)?.drivers || [];
  const isLoading = trucksLoading || driversLoading;

  const activeTrucks = trucks.filter((t: any) => t.status === "in_use").length;
  const availTrucks = trucks.filter((t: any) => t.status === "available").length;
  const activeDrivers = drivers.filter((d: any) => d.status !== "inactive").length;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Fleet Intelligence</Text>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={trucksRefetching}
            onRefresh={() => {
              refetchTrucks();
              refetchDrivers();
            }}
            tintColor={C.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={C.primary} />
          </View>
        ) : (
          <>
            {/* Summary strip */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNum, { color: C.primary }]}>{trucks.length}</Text>
                <Text style={styles.summaryKey}>Total Trucks</Text>
              </View>
              <View style={styles.summaryDiv} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNum, { color: C.green }]}>{availTrucks}</Text>
                <Text style={styles.summaryKey}>Available</Text>
              </View>
              <View style={styles.summaryDiv} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNum, { color: C.amber }]}>{activeTrucks}</Text>
                <Text style={styles.summaryKey}>In Transit</Text>
              </View>
              <View style={styles.summaryDiv} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNum, { color: C.purple }]}>{activeDrivers}</Text>
                <Text style={styles.summaryKey}>Drivers</Text>
              </View>
            </View>

            {/* Trucks */}
            <View style={styles.sectionHeader}>
              <Ionicons name="car" size={14} color={C.muted} />
              <Text style={styles.sectionTitle}>Trucks ({trucks.length})</Text>
            </View>

            {trucks.length === 0 ? (
              <View style={styles.emptySection}>
                <Ionicons name="car-outline" size={36} color={C.dim} />
                <Text style={styles.emptySub}>No trucks added yet</Text>
              </View>
            ) : (
              trucks.map((t: any) => {
                const statusInfo = TRUCK_STATUS[t.status] || TRUCK_STATUS.inactive;
                return (
                  <View key={t.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={[styles.truckIcon, { backgroundColor: statusInfo.color + "18" }]}>
                        <Ionicons name="car" size={18} color={statusInfo.color} />
                      </View>
                      <View style={styles.cardInfo}>
                        <Text style={styles.cardTitle}>{t.name}</Text>
                        <Text style={styles.cardSub}>
                          {t.type} · {t.year} {t.make} {t.model}
                        </Text>
                        {t.plate && (
                          <Text style={styles.cardMeta}>Plate: {t.plate}</Text>
                        )}
                        {t.assignedDriver && (
                          <View style={styles.driverTag}>
                            <Ionicons name="person" size={11} color={C.primary} />
                            <Text style={styles.driverTagText}>{t.assignedDriver.name}</Text>
                          </View>
                        )}
                      </View>
                      <View
                        style={[
                          styles.statusPill,
                          { backgroundColor: statusInfo.color + "18", borderColor: statusInfo.color + "44" },
                        ]}
                      >
                        <Ionicons name={statusInfo.icon as any} size={10} color={statusInfo.color} />
                        <Text style={[styles.statusText, { color: statusInfo.color }]}>
                          {t.status?.replace("_", " ") || "unknown"}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}

            {/* Drivers */}
            <View style={[styles.sectionHeader, { marginTop: 8 }]}>
              <Ionicons name="people" size={14} color={C.muted} />
              <Text style={styles.sectionTitle}>Drivers ({drivers.length})</Text>
            </View>

            {drivers.length === 0 ? (
              <View style={styles.emptySection}>
                <Ionicons name="people-outline" size={36} color={C.dim} />
                <Text style={styles.emptySub}>No drivers added yet</Text>
              </View>
            ) : (
              drivers.map((d: any) => {
                const statusInfo = DRIVER_STATUS[d.status] || DRIVER_STATUS.active;
                const initials = d.name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2);
                return (
                  <View key={d.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{initials}</Text>
                      </View>
                      <View style={styles.cardInfo}>
                        <Text style={styles.cardTitle}>{d.name}</Text>
                        {d.phone && (
                          <View style={styles.phoneRow}>
                            <Ionicons name="call-outline" size={11} color={C.muted} />
                            <Text style={styles.cardSub}>{d.phone}</Text>
                          </View>
                        )}
                        {d.cdlNumber && (
                          <Text style={styles.cardMeta}>
                            CDL: {d.cdlNumber} ({d.cdlState})
                          </Text>
                        )}
                        {d.cdlExpiry && (
                          <Text style={styles.cardMeta}>Expires: {d.cdlExpiry}</Text>
                        )}
                        {d.assignedTruck && (
                          <View style={styles.driverTag}>
                            <Ionicons name="car" size={11} color={C.primary} />
                            <Text style={styles.driverTagText}>{d.assignedTruck.name}</Text>
                          </View>
                        )}
                      </View>
                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: statusInfo.color + "18",
                            borderColor: statusInfo.color + "44",
                          },
                        ]}
                      >
                        <Ionicons name={statusInfo.icon as any} size={10} color={statusInfo.color} />
                        <Text style={[styles.statusText, { color: statusInfo.color }]}>
                          {d.status || "active"}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  title: { color: C.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  center: { alignItems: "center", justifyContent: "center", paddingTop: 80 },
  summaryRow: {
    flexDirection: "row",
    backgroundColor: C.card,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryDiv: { width: 1, backgroundColor: C.border },
  summaryNum: { fontSize: 22, fontWeight: "800" },
  summaryKey: { color: C.muted, fontSize: 11, marginTop: 3 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    color: C.muted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  emptySection: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
  },
  emptySub: { color: C.dim, fontSize: 13 },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  truckIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.primary + "22",
    borderWidth: 2,
    borderColor: C.primary + "44",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: C.primary, fontSize: 15, fontWeight: "800" },
  cardInfo: { flex: 1 },
  cardTitle: { color: C.text, fontSize: 15, fontWeight: "700" },
  cardSub: { color: C.muted, fontSize: 12, marginTop: 1 },
  cardMeta: { color: C.dim, fontSize: 12, marginTop: 2 },
  phoneRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  driverTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
    backgroundColor: C.primary + "14",
    alignSelf: "flex-start",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  driverTagText: { color: C.primary, fontSize: 11, fontWeight: "600" },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  statusText: { fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
});
