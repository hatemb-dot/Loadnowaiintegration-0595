/**
 * Broker auto-upsert engine
 * Called every time a load is ingested.
 * - Finds existing broker by email, then by company name
 * - Creates new broker record if not found
 * - Increments load counts (total, weekly, monthly)
 * - Snapshots broker risk status back onto the load
 * - Never deletes — only blacklist or archive
 */

import { db } from "./database";
import { brokers, loads } from "./database/schema";
import { eq, like, or, sql, and, gte } from "drizzle-orm";

export interface LoadBrokerInfo {
  brokerName?: string | null;
  brokerCompany?: string | null;
  brokerPhone?: string | null;
  brokerEmail?: string | null;
  postedAmount?: number | null;
}

/**
 * Upsert broker from a load and return { brokerId, brokerStatus }
 * to be stored back on the load record.
 */
export async function upsertBrokerFromLoad(info: LoadBrokerInfo): Promise<{
  brokerId: number | null;
  brokerStatus: string | null;
}> {
  const { brokerName, brokerCompany, brokerPhone, brokerEmail, postedAmount } = info;

  // Skip junk entries
  if (!brokerEmail && !brokerCompany) return { brokerId: null, brokerStatus: null };
  if (brokerCompany === "***" || brokerCompany === "—") return { brokerId: null, brokerStatus: null };

  const now = new Date().toISOString();

  // ── 1. Find existing broker ──────────────────────────────────────────────
  let existing: any = null;

  // Match by email first (most reliable)
  if (brokerEmail) {
    const rows = await db
      .select()
      .from(brokers)
      .where(eq(brokers.email, brokerEmail))
      .limit(1);
    existing = rows[0] || null;
  }

  // Fall back: match by company name (exact or close)
  if (!existing && brokerCompany) {
    const rows = await db
      .select()
      .from(brokers)
      .where(
        or(
          eq(brokers.legalName, brokerCompany),
          eq(brokers.dbaName, brokerCompany),
          like(brokers.legalName, `%${brokerCompany}%`),
          like(brokers.dbaName, `%${brokerCompany}%`)
        )
      )
      .limit(1);
    existing = rows[0] || null;
  }

  // ── 2. Compute weekly/monthly load window ─────────────────────────────
  const weekAgo  = new Date(Date.now() - 7  * 24 * 60 * 60 * 1000).toISOString();
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  if (existing) {
    // ── 3a. Update existing broker ────────────────────────────────────────
    const brokerId = existing.id;

    // Recompute weekly/monthly from actual loads table
    const weeklyResult = await db
      .select({ cnt: sql<number>`count(*)` })
      .from(loads)
      .where(
        and(
          eq(loads.brokerId, brokerId),
          gte(loads.createdAt, weekAgo)
        )
      );
    const monthlyResult = await db
      .select({ cnt: sql<number>`count(*)` })
      .from(loads)
      .where(
        and(
          eq(loads.brokerId, brokerId),
          gte(loads.createdAt, monthAgo)
        )
      );

    const weeklyLoads  = Number(weeklyResult[0]?.cnt  ?? 0) + 1; // +1 for current load
    const monthlyLoads = Number(monthlyResult[0]?.cnt ?? 0) + 1;

    // Update contact info if we learn new things, increment counts
    await db
      .update(brokers)
      .set({
        // Fill in blanks — never overwrite existing data with nulls
        ...(brokerName    && !existing.dbaName   && { dbaName: brokerName }),
        ...(brokerPhone   && !existing.phone     && { phone: brokerPhone }),
        ...(brokerEmail   && !existing.email     && { email: brokerEmail }),
        totalLoads:  (existing.totalLoads  ?? 0) + 1,
        weeklyLoads,
        monthlyLoads,
        ...(postedAmount && { avgRate: calcNewAvg(existing.avgRate, existing.totalLoads ?? 0, postedAmount) }),
        updatedAt: now,
      } as any)
      .where(eq(brokers.id, brokerId));

    return {
      brokerId,
      brokerStatus: existing.riskLevel ?? existing.trustLevel ?? "neutral",
    };

  } else {
    // ── 3b. Create new broker ─────────────────────────────────────────────
    const inserted = await db
      .insert(brokers)
      .values({
        legalName:    brokerCompany  || null,
        dbaName:      brokerName     || null,
        phone:        brokerPhone    || null,
        email:        brokerEmail    || null,
        trustLevel:   "neutral",
        totalLoads:   1,
        weeklyLoads:  1,
        monthlyLoads: 1,
        avgRate:      postedAmount   || null,
        createdAt:    now,
        updatedAt:    now,
      } as any)
      .returning();

    const newBroker = inserted[0] as any;

    // Fire background AI analysis on new broker
    (async () => {
      try {
        const { analyzeBroker, computeActivityScore } = await import("./broker-ai");
        const ai = await analyzeBroker(newBroker);
        const activityScore = computeActivityScore({
          weeklyLoads: 1,
          totalLoads: 1,
          trustScore: ai.trustScore,
          trustLevel: "neutral",
        });
        await db
          .update(brokers)
          .set({
            trustScore:       ai.trustScore,
            activityScore,
            riskLevel:        ai.riskLevel,
            aiSummary:        ai.aiSummary,
            fraudFlags:       JSON.stringify(ai.fraudFlags),
            fraudProbability: ai.fraudProbability,
            lastAnalyzedAt:   new Date().toISOString(),
          } as any)
          .where(eq(brokers.id, newBroker.id));
      } catch (e: any) {
        console.error("auto-analyze new broker:", e.message);
      }
    })();

    return {
      brokerId: newBroker.id,
      brokerStatus: "neutral",
    };
  }
}

/** Rolling average helper */
function calcNewAvg(currentAvg: number | null, currentCount: number, newValue: number): number {
  if (!currentAvg || currentCount === 0) return newValue;
  return Math.round(((currentAvg * currentCount) + newValue) / (currentCount + 1));
}
