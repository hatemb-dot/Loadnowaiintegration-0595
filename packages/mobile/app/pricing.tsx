import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

// ── Exact match to website landing.tsx Pricing() ──────────────────────────

const PLANS = [
  {
    name: "Starter",
    price: "$99",
    period: "/week",
    subtitle: "For owner-operators (1 truck maximum)",
    features: [
      "FULL ACCESS: All 25 AI Agents",
      "AI load matching & negotiation",
      "Rate protection",
      "Real-time load feed",
      "Mobile app access",
      "Basic support",
      "Up to 2 drivers",
    ],
    cta: "Start Free Trial",
    highlighted: false,
    badge: null,
  },
  {
    name: "Pro",
    price: "$149",
    period: "/week/truck",
    subtitle: "For fleets of all sizes",
    features: [
      "FULL ACCESS: All 38 AI Agents",
      "1–9 Trucks: $149/wk per truck",
      "10+ Trucks: $109/wk per truck",
      "Unlimited drivers",
      "Priority AI matching",
      "Government RFQ access",
      "Advanced analytics",
      "Compliance center",
      "Team management",
    ],
    cta: "Start Free Trial",
    highlighted: true,
    badge: "Most Popular",
  },
  {
    name: "Government RFQ Access",
    price: "+$79",
    period: "/month",
    subtitle: "Add-on for any plan",
    features: [
      "Access government freight contracts",
      "SAM.gov integration",
      "RFQ automation",
      "Bid tracking & analytics",
    ],
    cta: "Learn More",
    highlighted: false,
    badge: "Add-On",
  },
];

function CheckIcon() {
  return (
    <View style={s.checkCircle}>
      <Ionicons name="checkmark" size={11} color="#00D38A" />
    </View>
  );
}

function StarterCard() {
  return (
    <View style={s.card}>
      <Text style={s.planName}>Starter</Text>
      <View style={s.priceRow}>
        <Text style={s.price}>$99</Text>
        <Text style={s.period}>/week</Text>
      </View>
      <Text style={s.subtitle}>For owner-operators (1 truck maximum)</Text>
      <View style={s.divider} />
      {PLANS[0].features.map((f) => (
        <View key={f} style={s.featureRow}>
          <CheckIcon />
          <Text style={s.featureText}>{f}</Text>
        </View>
      ))}
      <TouchableOpacity style={s.outlineBtn}>
        <Text style={s.outlineBtnText}>Start Free Trial</Text>
      </TouchableOpacity>
    </View>
  );
}

function ProCard() {
  return (
    <View style={s.proWrapper}>
      {/* Most Popular badge */}
      <LinearGradient
        colors={["#a855f7", "#ec4899"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={s.popularBadge}
      >
        <Text style={s.popularBadgeText}>Most Popular</Text>
      </LinearGradient>

      {/* Card with purple gradient bg */}
      <LinearGradient
        colors={["rgba(168,85,247,0.15)", "rgba(168,85,247,0.03)"]}
        style={s.proCard}
      >
        <Text style={s.planName}>Pro</Text>
        <View style={s.priceRow}>
          <Text style={s.price}>$149</Text>
          <Text style={s.period}>/week/truck</Text>
        </View>
        <Text style={s.subtitle}>For fleets of all sizes</Text>
        <View style={s.divider} />
        {PLANS[1].features.map((f) => (
          <View key={f} style={s.featureRow}>
            <CheckIcon />
            <Text style={s.featureText}>{f}</Text>
          </View>
        ))}
        <LinearGradient
          colors={["#a855f7", "#22d3ee"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={s.gradientBtn}
        >
          <TouchableOpacity style={s.gradientBtnInner}>
            <Text style={s.gradientBtnText}>Start Free Trial</Text>
          </TouchableOpacity>
        </LinearGradient>
      </LinearGradient>
    </View>
  );
}

function AddOnCard() {
  return (
    <View style={s.card}>
      {/* Add-On amber badge */}
      <View style={s.addonBadge}>
        <Text style={s.addonBadgeText}>Add-On</Text>
      </View>
      <Text style={s.planName}>Government RFQ Access</Text>
      <View style={s.priceRow}>
        <Text style={s.price}>+$79</Text>
        <Text style={s.period}>/month</Text>
      </View>
      <View style={s.divider} />
      {PLANS[2].features.map((f) => (
        <View key={f} style={s.featureRow}>
          <CheckIcon />
          <Text style={s.featureText}>{f}</Text>
        </View>
      ))}
      <TouchableOpacity style={s.outlineBtn}>
        <Text style={s.outlineBtnText}>Learn More</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function PricingScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#2D7FF9" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Pricing</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <Text style={s.heroTitle}>
          Simple, Transparent{" "}
          <Text style={s.heroPurple}>Pricing</Text>
        </Text>
        <Text style={s.heroSub}>
          Choose the plan that fits your operation. All plans are powered by our
          full fleet of 38 AI agents working 24/7 for you.
        </Text>

        {/* Cards — same order as website */}
        <StarterCard />
        <ProCard />
        <AddOnCard />

        {/* Footer — exact copy from website */}
        <Text style={s.footerNote}>
          Have 10+ trucks? Contact us for custom fleet pricing
        </Text>
        <Text style={s.footerSmall}>
          15-day free trial on all plans. No contracts, cancel anytime.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const CARD_BG = "#111C34";
const BORDER = "#1A2840";

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#071226" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { color: "#F5F7FA", fontSize: 18, fontWeight: "700" },

  scroll: { padding: 20, paddingBottom: 56 },

  heroTitle: {
    color: "#F5F7FA",
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 36,
    marginBottom: 10,
  },
  heroPurple: { color: "#a855f7" },
  heroSub: {
    color: "#98A2B3",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
    paddingHorizontal: 4,
  },

  // ── Shared card ──────────────────────────────
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 22,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },

  // ── Pro card ─────────────────────────────────
  proWrapper: {
    marginBottom: 16,
    paddingTop: 14,
    position: "relative",
  },
  popularBadge: {
    alignSelf: "center",
    position: "absolute",
    top: 0,
    zIndex: 10,
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 20,
  },
  popularBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  proCard: {
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(168,85,247,0.35)",
  },

  // ── Add-On badge ────────────────────────────
  addonBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(245,158,11,0.15)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.35)",
  },
  addonBadgeText: {
    color: "#fbbf24",
    fontSize: 11,
    fontWeight: "700",
  },

  // ── Plan info ────────────────────────────────
  planName: {
    color: "#F5F7FA",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    marginBottom: 4,
  },
  price: {
    color: "#F5F7FA",
    fontSize: 40,
    fontWeight: "800",
    lineHeight: 46,
  },
  period: {
    color: "#98A2B3",
    fontSize: 14,
    marginBottom: 6,
  },
  subtitle: {
    color: "#98A2B3",
    fontSize: 13,
    marginBottom: 2,
  },
  divider: {
    height: 1,
    backgroundColor: BORDER,
    marginVertical: 14,
  },

  // ── Features ─────────────────────────────────
  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 10,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,211,138,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
    flexShrink: 0,
  },
  featureText: {
    color: "#E2E8F0",
    fontSize: 13,
    lineHeight: 20,
    flex: 1,
  },

  // ── CTAs ─────────────────────────────────────
  gradientBtn: {
    borderRadius: 10,
    marginTop: 18,
  },
  gradientBtnInner: {
    paddingVertical: 14,
    alignItems: "center",
  },
  gradientBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  outlineBtn: {
    marginTop: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 14,
    alignItems: "center",
  },
  outlineBtnText: {
    color: "#98A2B3",
    fontSize: 15,
    fontWeight: "600",
  },

  // ── Footer ───────────────────────────────────
  footerNote: {
    color: "#98A2B3",
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
  },
  footerSmall: {
    color: "#4B5E7A",
    fontSize: 11,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 8,
  },
});
