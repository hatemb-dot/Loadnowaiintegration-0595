/**
 * Broker AI Intelligence Engine
 * - AI scoring via OpenAI SDK (trust score, risk level, fraud detection, summary)
 * - Activity score via pure formula (no latency, no cost)
 */

import OpenAI from "openai";

let _client: OpenAI | null = null;

function getClient(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY || process.env.AI_GATEWAY_API_KEY;
  if (!key) return null;
  if (!_client) {
    _client = new OpenAI({
      apiKey: key,
      baseURL: process.env.AI_GATEWAY_BASE_URL || undefined,
    });
  }
  return _client;
}

export interface BrokerAIResult {
  trustScore: number;       // 0-100
  riskLevel: "low" | "medium" | "high" | "critical";
  fraudProbability: number; // 0.0-1.0
  fraudFlags: string[];
  aiSummary: string;
}

export interface ActivityScoreInputs {
  weeklyLoads?: number;
  totalLoads?: number;
  daysToPay?: number;
  creditScore?: number;
  trustScore?: number;
  lastCheckedAt?: string;
  trustLevel?: string;
}

/**
 * Formula-based activity score (0-100). Fast, no AI needed.
 */
export function computeActivityScore(inputs: ActivityScoreInputs): number {
  const { weeklyLoads = 0, totalLoads = 0, daysToPay, creditScore, trustScore, lastCheckedAt, trustLevel } = inputs;

  const loadVolumeScore = Math.min(100, (weeklyLoads / 20) * 100) * 0.35;
  const bookingScore = Math.min(100, (totalLoads / 500) * 100) * 0.25;

  let payScore = 50;
  if (daysToPay !== undefined && daysToPay !== null) {
    payScore = daysToPay <= 7 ? 100 : daysToPay >= 30 ? 0 : Math.round(100 - ((daysToPay - 7) / 23) * 100);
  }
  const paySpeedScore = payScore * 0.15;
  const trustScoreComp = ((trustScore ?? 50) / 100) * 100 * 0.15;

  let recencyScore = 50;
  if (lastCheckedAt) {
    const daysSince = (Date.now() - new Date(lastCheckedAt).getTime()) / (1000 * 60 * 60 * 24);
    recencyScore = daysSince <= 1 ? 100 : daysSince >= 90 ? 0 : Math.round(100 - (daysSince / 90) * 100);
  }
  const recencyComp = recencyScore * 0.10;

  if (trustLevel === "blacklisted") return 0;

  return Math.round(loadVolumeScore + bookingScore + paySpeedScore + trustScoreComp + recencyComp);
}

/**
 * AI-powered broker analysis using OpenAI SDK.
 */
export async function analyzeBroker(broker: Record<string, any>): Promise<BrokerAIResult> {
  const client = getClient();
  if (!client) {
    return fallbackAnalysis(broker);
  }

  const prompt = buildPrompt(broker);

  try {
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a freight broker risk analyst. Analyze broker data and respond ONLY with valid JSON — no markdown, no explanation.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      max_tokens: 400,
    });

    const raw = completion.choices[0]?.message?.content || "";
    const cleaned = raw.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    return {
      trustScore: clamp(Number(parsed.trustScore ?? 50), 0, 100),
      riskLevel: validateRiskLevel(parsed.riskLevel),
      fraudProbability: clamp(Number(parsed.fraudProbability ?? 0.1), 0, 1),
      fraudFlags: Array.isArray(parsed.fraudFlags) ? parsed.fraudFlags.slice(0, 5) : [],
      aiSummary: String(parsed.aiSummary || "No summary available.").slice(0, 500),
    };
  } catch (e: any) {
    console.error("analyzeBroker error:", e.message);
    return fallbackAnalysis(broker);
  }
}

/**
 * General-purpose chat completion — used by /api/ai/chat endpoint.
 */
export async function aiChat(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  opts: { model?: string; temperature?: number; max_tokens?: number } = {}
): Promise<string> {
  const client = getClient();
  if (!client) throw new Error("OpenAI API key not configured");

  const completion = await client.chat.completions.create({
    model: opts.model ?? "gpt-4o-mini",
    messages,
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.max_tokens ?? 1000,
  });

  return completion.choices[0]?.message?.content ?? "";
}

function buildPrompt(b: Record<string, any>): string {
  return `Analyze this freight broker and return JSON with fields: trustScore (0-100 integer), riskLevel ("low"|"medium"|"high"|"critical"), fraudProbability (0.0-1.0 float), fraudFlags (string array, max 5 items), aiSummary (1-2 sentence plain English summary for a carrier).

Broker data:
- Legal name: ${b.legalName || b.legal_name || "Unknown"}
- DBA: ${b.dbaName || b.dba_name || "N/A"}
- MC#: ${b.mcNumber || b.mc_number || "Unknown"}
- DOT#: ${b.dotNumber || b.dot_number || "Unknown"}
- Operating status: ${b.operatingStatus || b.operating_status || "Unknown"}
- Authority status: ${b.authorityStatus || b.authority_status || "Unknown"}
- Has broker authority: ${b.hasBrokerAuthority || b.has_broker_authority || false}
- Bond status: ${b.bondStatus || b.bond_status || "Unknown"}
- Bond amount: $${b.bondAmount || b.bond_amount || 0}
- Insurance on file: ${b.insuranceOnFile || b.insurance_on_file || false}
- Credit score: ${b.creditScore || b.credit_score || "N/A"}
- Days to pay: ${b.daysToPay || b.days_to_pay || "N/A"}
- Total loads worked: ${b.totalLoads || b.total_loads || 0}
- Total revenue: $${b.totalRevenue || b.total_revenue || 0}
- Trust level: ${b.trustLevel || b.trust_level || "neutral"}
- Notes: ${b.notes || "None"}

Respond ONLY with JSON:
{"trustScore":75,"riskLevel":"low","fraudProbability":0.05,"fraudFlags":[],"aiSummary":"..."}`;
}

function fallbackAnalysis(b: Record<string, any>): BrokerAIResult {
  const flags: string[] = [];
  let score = 50;

  const opStatus = (b.operatingStatus || b.operating_status || "").toLowerCase();
  const authStatus = (b.authorityStatus || b.authority_status || "").toLowerCase();
  const bondStatus = (b.bondStatus || b.bond_status || "").toLowerCase();
  const hasBroker = b.hasBrokerAuthority || b.has_broker_authority;
  const bondAmt = b.bondAmount || b.bond_amount || 0;
  const ins = b.insuranceOnFile || b.insurance_on_file;
  const daysToPay = b.daysToPay || b.days_to_pay;
  const trustLevel = b.trustLevel || b.trust_level || "neutral";

  if (opStatus === "active") score += 15;
  if (opStatus.includes("out of service")) { score -= 30; flags.push("Out of service status"); }
  if (authStatus.includes("not authorized")) { score -= 20; flags.push("No broker authority"); }
  if (!hasBroker) { score -= 10; flags.push("No broker authority on file"); }
  if (bondStatus !== "active") { score -= 15; flags.push("Bond not active"); }
  if (bondAmt < 75000) { score -= 10; flags.push("Bond below $75k minimum"); }
  if (!ins) { score -= 10; flags.push("No insurance on file"); }
  if (daysToPay && daysToPay > 45) { score -= 10; flags.push(`Slow payment: ${daysToPay} days`); }
  if (trustLevel === "blacklisted") { score = 5; flags.push("Blacklisted by carrier"); }
  if (trustLevel === "trusted") score += 15;

  score = clamp(score, 0, 100);
  const fraudProb = flags.length >= 3 ? 0.6 : flags.length >= 1 ? 0.3 : 0.05;
  const riskLevel = score >= 75 ? "low" : score >= 55 ? "medium" : score >= 35 ? "high" : "critical";
  const name = b.legalName || b.legal_name || "This broker";

  return {
    trustScore: score,
    riskLevel,
    fraudProbability: fraudProb,
    fraudFlags: flags,
    aiSummary: flags.length
      ? `${name} has ${flags.length} risk factor${flags.length > 1 ? "s" : ""}: ${flags.slice(0, 2).join("; ")}.`
      : `${name} appears compliant with active authority and bond. Cleared for standard operations.`,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function validateRiskLevel(v: string): "low" | "medium" | "high" | "critical" {
  if (["low", "medium", "high", "critical"].includes(v)) return v as any;
  return "medium";
}
