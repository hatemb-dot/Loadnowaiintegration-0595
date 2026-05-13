import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  ActivityIndicator,
  TextInput,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { authClient } from "../../lib/auth";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useState } from "react";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

const C = {
  bg: "#071226",
  card: "#111C34",
  border: "#1A2840",
  primary: "#2D7FF9",
  green: "#00D38A",
  amber: "#FF9F0A",
  danger: "#FF4D4F",
  text: "#F5F7FA",
  muted: "#98A2B3",
  dim: "#3A4560",
};

const API_BASE =
  (Constants as any).expoConfig?.extra?.apiUrl ??
  process.env.EXPO_PUBLIC_API_URL ?? "";

async function fetchSettings() {
  const res = await fetch(`${API_BASE}/api/settings`);
  return res.json() as Promise<{ settings: Record<string, any[]>; raw: any[] }>;
}

async function saveSetting(key: string, value: string, category: string) {
  const res = await fetch(`${API_BASE}/api/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value, category }),
  });
  return res.json();
}

async function saveSettingsBulk(items: Array<{ key: string; value: string; category: string }>) {
  const res = await fetch(`${API_BASE}/api/settings/bulk`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings: items }),
  });
  return res.json();
}

function SettingRow({
  label,
  value,
  onPress,
  icon,
  rightElement,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  icon?: IoniconsName;
  rightElement?: React.ReactNode;
}) {
  return (
    <TouchableOpacity style={s.row} onPress={onPress} disabled={!onPress && !rightElement}>
      <View style={s.rowLeft}>
        {icon && (
          <View style={s.rowIconWrap}>
            <Ionicons name={icon} size={16} color={C.muted} />
          </View>
        )}
        <Text style={s.rowLabel}>{label}</Text>
      </View>
      <View style={s.rowRight}>
        {rightElement ?? (
          <>
            {value && <Text style={s.rowValue}>{value}</Text>}
            {onPress && <Ionicons name="chevron-forward" size={16} color={C.dim} />}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

function EditModal({
  visible,
  title,
  initialValue,
  onSave,
  onClose,
  multiline,
}: {
  visible: boolean;
  title: string;
  initialValue: string;
  onSave: (v: string) => void;
  onClose: () => void;
  multiline?: boolean;
}) {
  const [val, setVal] = useState(initialValue);
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={s.modalOverlay}>
        <View style={s.modalBox}>
          <Text style={s.modalTitle}>{title}</Text>
          <TextInput
            style={[s.input, multiline && { height: 80, textAlignVertical: "top" }]}
            value={val}
            onChangeText={setVal}
            multiline={multiline}
            autoFocus
            placeholderTextColor={C.dim}
          />
          <View style={s.modalBtns}>
            <TouchableOpacity style={s.modalCancel} onPress={onClose}>
              <Text style={{ color: C.muted }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.modalSave} onPress={() => onSave(val)}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const qc = useQueryClient();

  const [editModal, setEditModal] = useState<{ key: string; title: string; value: string; category: string; multiline?: boolean } | null>(null);

  const { data: settingsData, isLoading: loadingSettings } = useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
    staleTime: 30000,
  });

  const mutation = useMutation({
    mutationFn: ({ key, value, category }: { key: string; value: string; category: string }) =>
      saveSetting(key, value, category),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: () => Alert.alert("Error", "Failed to save setting"),
  });

  // Helper to get a setting value by key
  const getSetting = (key: string, fallback = "") => {
    const raw = settingsData?.raw ?? [];
    return raw.find((r: any) => r.key === key)?.value ?? fallback;
  };

  // Toggle boolean setting
  const toggleSetting = (key: string, category: string) => {
    const cur = getSetting(key, "false");
    mutation.mutate({ key, value: cur === "true" ? "false" : "true", category });
  };

  function openEdit(key: string, title: string, category: string, multiline?: boolean) {
    setEditModal({ key, title, value: getSetting(key, ""), category, multiline });
  }

  async function handleSignOut() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await authClient.signOut();
          router.replace("/(auth)/sign-in");
        },
      },
    ]);
  }

  const initials = (session?.user?.name || "U")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const planValue = getSetting("subscription_plan", "free");
  const planLabel = planValue === "pro" ? "Pro" : planValue === "enterprise" ? "Enterprise" : "Free";

  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.title}>Profile</Text>
        {loadingSettings && <ActivityIndicator size="small" color={C.primary} />}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile card */}
        <View style={s.profileCard}>
          <LinearGradient colors={["#2D7FF9", "#a855f7"]} style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </LinearGradient>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{session?.user?.name || "—"}</Text>
            <Text style={s.profileEmail}>{session?.user?.email || "—"}</Text>
            <View style={s.planPill}>
              <View style={s.planDot} />
              <Text style={s.planPillText}>{planLabel} Plan</Text>
            </View>
          </View>
        </View>

        {/* Upgrade Banner */}
        {planValue === "free" && (
          <LinearGradient
            colors={["rgba(45,127,249,0.15)", "rgba(168,85,247,0.1)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={s.upgradeBanner}
          >
            <TouchableOpacity
              style={s.upgradeBannerInner}
              onPress={() => router.push("/pricing")}
            >
              <View style={s.upgradeLeft}>
                <View style={s.upgradeIconWrap}>
                  <Ionicons name="flash" size={18} color={C.primary} />
                </View>
                <View>
                  <Text style={s.upgradeTitle}>Upgrade to Pro</Text>
                  <Text style={s.upgradeSubtitle}>All 38 AI agents · $149/wk/truck</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.primary} />
            </TouchableOpacity>
          </LinearGradient>
        )}

        {/* Company */}
        <Text style={s.sectionTitle}>Company</Text>
        <View style={s.section}>
          <SettingRow
            label="Company Name"
            icon="business-outline"
            value={getSetting("company_name", "—")}
            onPress={() => openEdit("company_name", "Company Name", "company")}
          />
          <SettingRow
            label="MC Number"
            icon="document-text-outline"
            value={getSetting("mc_number", "—")}
            onPress={() => openEdit("mc_number", "MC Number", "company")}
          />
          <SettingRow
            label="DOT Number"
            icon="shield-outline"
            value={getSetting("dot_number", "—")}
            onPress={() => openEdit("dot_number", "DOT Number", "company")}
          />
          <SettingRow
            label="HQ Location"
            icon="location-outline"
            value={getSetting("hq_location", "—")}
            onPress={() => openEdit("hq_location", "HQ Location", "company")}
          />
        </View>

        {/* AI Automation */}
        <Text style={s.sectionTitle}>AI Automation</Text>
        <View style={s.section}>
          <SettingRow
            label="Auto-Accept Loads"
            icon="flash-outline"
            rightElement={
              <Switch
                value={getSetting("auto_accept", "false") === "true"}
                onValueChange={() => toggleSetting("auto_accept", "ai")}
                trackColor={{ false: C.border, true: C.primary + "88" }}
                thumbColor={getSetting("auto_accept", "false") === "true" ? C.primary : C.dim}
              />
            }
          />
          <SettingRow
            label="Auto-Counter Loads"
            icon="swap-horizontal-outline"
            rightElement={
              <Switch
                value={getSetting("auto_counter", "false") === "true"}
                onValueChange={() => toggleSetting("auto_counter", "ai")}
                trackColor={{ false: C.border, true: C.primary + "88" }}
                thumbColor={getSetting("auto_counter", "false") === "true" ? C.primary : C.dim}
              />
            }
          />
          <SettingRow
            label="Min Rate ($/mi)"
            icon="trending-up-outline"
            value={getSetting("min_rate_per_mile", "—")}
            onPress={() => openEdit("min_rate_per_mile", "Min Rate Per Mile", "ai")}
          />
          <SettingRow
            label="Target Rate ($/mi)"
            icon="analytics-outline"
            value={getSetting("target_rate_per_mile", "—")}
            onPress={() => openEdit("target_rate_per_mile", "Target Rate Per Mile", "ai")}
          />
          <SettingRow
            label="Max Deadhead (mi)"
            icon="car-outline"
            value={getSetting("max_deadhead_miles", "—")}
            onPress={() => openEdit("max_deadhead_miles", "Max Deadhead Miles", "ai")}
          />
        </View>

        {/* Notifications */}
        <Text style={s.sectionTitle}>Notifications</Text>
        <View style={s.section}>
          <SettingRow
            label="Load Alerts"
            icon="notifications-outline"
            rightElement={
              <Switch
                value={getSetting("notify_new_loads", "true") === "true"}
                onValueChange={() => toggleSetting("notify_new_loads", "notifications")}
                trackColor={{ false: C.border, true: C.primary + "88" }}
                thumbColor={getSetting("notify_new_loads", "true") === "true" ? C.primary : C.dim}
              />
            }
          />
          <SettingRow
            label="Counter Responses"
            icon="chatbubble-outline"
            rightElement={
              <Switch
                value={getSetting("notify_counter_response", "true") === "true"}
                onValueChange={() => toggleSetting("notify_counter_response", "notifications")}
                trackColor={{ false: C.border, true: C.primary + "88" }}
                thumbColor={getSetting("notify_counter_response", "true") === "true" ? C.primary : C.dim}
              />
            }
          />
          <SettingRow
            label="Delivery Updates"
            icon="cube-outline"
            rightElement={
              <Switch
                value={getSetting("notify_delivery", "true") === "true"}
                onValueChange={() => toggleSetting("notify_delivery", "notifications")}
                trackColor={{ false: C.border, true: C.primary + "88" }}
                thumbColor={getSetting("notify_delivery", "true") === "true" ? C.primary : C.dim}
              />
            }
          />
        </View>

        {/* Subscription */}
        <Text style={s.sectionTitle}>Subscription</Text>
        <View style={s.section}>
          <SettingRow
            label="Plans & Pricing"
            icon="card-outline"
            onPress={() => router.push("/pricing")}
          />
          <SettingRow
            label="Current Plan"
            value={planLabel}
            icon="sparkles-outline"
          />
          <SettingRow label="Billing History" icon="receipt-outline" onPress={() => {}} />
        </View>

        {/* App */}
        <Text style={s.sectionTitle}>App</Text>
        <View style={s.section}>
          <SettingRow label="Version" value="1.0.0" icon="information-circle-outline" />
          <SettingRow label="Support" icon="help-circle-outline" onPress={() => {}} />
          <SettingRow label="Privacy Policy" icon="lock-closed-outline" onPress={() => {}} />
        </View>

        {/* Sign out */}
        <View style={s.signOutSection}>
          <TouchableOpacity style={s.signOutBtn} onPress={handleSignOut}>
            <Ionicons name="log-out-outline" size={18} color={C.danger} />
            <Text style={s.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Modal */}
      {editModal && (
        <EditModal
          visible={true}
          title={editModal.title}
          initialValue={editModal.value}
          multiline={editModal.multiline}
          onClose={() => setEditModal(null)}
          onSave={(v) => {
            mutation.mutate({ key: editModal.key, value: v, category: editModal.category });
            setEditModal(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { color: C.text, fontSize: 24, fontWeight: "800" },

  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 16,
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  profileInfo: { flex: 1 },
  profileName: { color: C.text, fontSize: 17, fontWeight: "700" },
  profileEmail: { color: C.muted, fontSize: 13, marginTop: 2 },
  planPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
    backgroundColor: "rgba(45,127,249,0.12)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  planDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.primary },
  planPillText: { color: C.primary, fontSize: 11, fontWeight: "700" },

  upgradeBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(45,127,249,0.25)",
    overflow: "hidden",
  },
  upgradeBannerInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  upgradeLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  upgradeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(45,127,249,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  upgradeTitle: { color: C.text, fontSize: 15, fontWeight: "700" },
  upgradeSubtitle: { color: C.muted, fontSize: 12, marginTop: 2 },

  sectionTitle: {
    color: C.dim,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 8,
  },
  section: {
    backgroundColor: C.card,
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#0D1829",
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  rowIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.04)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { color: C.text, fontSize: 15 },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowValue: { color: C.dim, fontSize: 14 },

  signOutSection: {
    paddingHorizontal: 16,
    marginTop: 28,
    marginBottom: 48,
  },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(255,77,79,0.08)",
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: "rgba(255,77,79,0.3)",
  },
  signOutText: { color: C.danger, fontSize: 16, fontWeight: "700" },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalBox: {
    backgroundColor: C.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderColor: C.border,
  },
  modalTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 16,
  },
  input: {
    backgroundColor: "#0D1829",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    color: C.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalBtns: {
    flexDirection: "row",
    gap: 12,
  },
  modalCancel: {
    flex: 1,
    backgroundColor: "#0D1829",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  modalSave: {
    flex: 1,
    backgroundColor: C.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
  },
});
