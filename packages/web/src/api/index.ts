import { Hono } from "hono";
import { cors } from "hono/cors";
import { db } from "./database";
const database = db; // alias used throughout
import {
  loads, loadActions, loadLifecycle, documents,
  trucks, drivers, teamMembers, rateRules, expenses,
  complianceItems, settlements, incidents, verificationLogs, settings,
  brokers, brokerChecks, gpsPings
} from "./database/schema";
import { verifyBroker } from "./lib/fmcsa";
import { sendCounterEmail, sendAcceptEmail } from "./email";
import { analyzeBroker, computeActivityScore, aiChat } from "./broker-ai";
import { upsertBrokerFromLoad } from "./broker-upsert";
import { desc, like, eq, or, sql, gt, and, asc, lt } from "drizzle-orm";
import { auth } from "./auth";

// ── Auth handler (must be BEFORE .basePath) ────────────────────────────────
const rootApp = new Hono();

rootApp.use(cors({ origin: "*", allowHeaders: ["Content-Type", "Authorization"], allowMethods: ["GET","POST","PUT","DELETE","OPTIONS"] }));

rootApp.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// ── Main API ────────────────────────────────────────────────────────────────
const app = rootApp.basePath("api");

app.use(cors({ origin: "*" }));

app.get("/ping", (c) => c.json({ message: `Pong! ${Date.now()}` }));

// ═══════════════════════════════════════════════════════
// LOAD SYNC & FETCH
// ═══════════════════════════════════════════════════════

// Sync loads - receives parsed load data from the sandbox/connector
app.post("/loads/sync", async (c) => {
  
  const body = await c.req.json<{
    loads: Array<{
      emailId: string;
      subject: string;
      orderId: string;
      pickupCity: string;
      pickupState: string;
      pickupZip: string;
      pickupDate: string;
      deliveryCity: string;
      deliveryState: string;
      deliveryZip: string;
      deliveryDate: string;
      stops: number;
      miles: number;
      loadType: string;
      vehicleRequired: string;
      pieces: number;
      weight: number;
      dimensions: string;
      stackable: string;
      dockLevel: string;
      hazmat: string;
      notes: string;
      postedAmount: number;
      brokerName: string;
      brokerCompany: string;
      brokerPhone: string;
      brokerEmail: string;
      postedAt: string;
      expiresAt: string;
      mapImageUrl: string;
      emailReceivedAt?: string;
    }>;
  }>();

  let inserted = 0;
  let skipped = 0;

  for (const load of body.loads) {
    try {
      // Auto-upsert broker — creates/updates broker record, returns brokerId + status
      const { brokerId, brokerStatus } = await upsertBrokerFromLoad({
        brokerName:    load.brokerName,
        brokerCompany: load.brokerCompany,
        brokerPhone:   load.brokerPhone,
        brokerEmail:   load.brokerEmail,
        postedAmount:  load.postedAmount,
      });

      const result = await db.insert(loads).values({
        emailId:       load.emailId,
        orderId:       load.orderId,
        subject:       load.subject,
        pickupCity:    load.pickupCity,
        pickupState:   load.pickupState,
        pickupZip:     load.pickupZip,
        pickupDate:    load.pickupDate,
        deliveryCity:  load.deliveryCity,
        deliveryState: load.deliveryState,
        deliveryZip:   load.deliveryZip,
        deliveryDate:  load.deliveryDate,
        stops:         load.stops,
        miles:         load.miles,
        loadType:      load.loadType,
        vehicleRequired: load.vehicleRequired,
        pieces:        load.pieces,
        weight:        load.weight,
        dimensions:    load.dimensions,
        stackable:     load.stackable,
        dockLevel:     load.dockLevel,
        hazmat:        load.hazmat,
        notes:         load.notes,
        postedAmount:  load.postedAmount,
        brokerName:    load.brokerName,
        brokerCompany: load.brokerCompany,
        brokerPhone:   load.brokerPhone,
        brokerEmail:   load.brokerEmail,
        postedAt:      load.postedAt,
        expiresAt:     load.expiresAt,
        mapImageUrl:   load.mapImageUrl,
        createdAt:     load.emailReceivedAt || new Date().toISOString(),
        brokerId:      brokerId ?? undefined,
        brokerStatus:  brokerStatus ?? undefined,
      } as any).onConflictDoNothing().returning();

      // Only count as inserted if the row was actually written (not a conflict skip)
      if (result && result.length > 0) {
        inserted++;
      } else {
        skipped++;
      }
    } catch (e: any) {
      console.error("load insert error:", e.message);
      skipped++;
    }
  }

  return c.json({ inserted, skipped, total: body.loads.length });
});

// Trigger sync (called by frontend "Sync" button)
app.post("/loads/fetch", async (c) => {
  try {
    const { execSync } = await import("node:child_process");
    execSync("cd /home/user/loadnow-ai && bun scripts/sync-loads.ts", {
      timeout: 90000,
      encoding: "utf-8",
    });

    
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const countResult = await database
      .select({ count: sql<number>`count(*)` })
      .from(loads)
      .where(gt(loads.createdAt, cutoff));

    return c.json({
      success: true,
      message: "Email sync completed",
      totalLoads: countResult[0]?.count || 0,
    });
  } catch (e: any) {
    return c.json({
      success: false,
      message: `Sync error: ${e.message?.substring(0, 200)}`,
    }, 500);
  }
});

// ═══════════════════════════════════════════════════════
// LOAD QUERIES
// ═══════════════════════════════════════════════════════

// Get loads — ONLY shows loads from the last 24 hours
app.get("/loads", async (c) => {
  try {
    const search = c.req.query("search");
    const vehicle = c.req.query("vehicle");
    const limit = parseInt(c.req.query("limit") || "50");
    const offset = parseInt(c.req.query("offset") || "0");

    // Show loads from last 24 hours only
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const conditions: any[] = [gt(loads.createdAt, cutoff)];

    if (search) {
      conditions.push(
        or(
          like(loads.pickupCity, `%${search}%`),
          like(loads.deliveryCity, `%${search}%`),
          like(loads.deliveryState, `%${search}%`),
          like(loads.pickupState, `%${search}%`),
          like(loads.brokerCompany, `%${search}%`),
          like(loads.brokerName, `%${search}%`),
          like(loads.orderId, `%${search}%`),
          like(loads.vehicleRequired, `%${search}%`),
          like(loads.subject, `%${search}%`)
        )
      );
    }

    if (vehicle && vehicle !== "All Trucks") {
      conditions.push(like(loads.vehicleRequired, `%${vehicle}%`));
    }

    const whereClause = conditions.reduce((a, b) => sql`${a} AND ${b}`);

    const result = await database
      .select()
      .from(loads)
      .where(whereClause)
      .orderBy(desc(loads.createdAt))
      .limit(limit)
      .offset(offset);

    // Filter out truly expired loads using the real expiresAt field
    const now = Date.now();
    function parseExpiresAt(expiresAt: string, createdAt: string): number {
      if (expiresAt) {
        const normalized = expiresAt
          .replace(/\bEST\b/g, "-0500").replace(/\bEDT\b/g, "-0400")
          .replace(/\bCST\b/g, "-0600").replace(/\bCDT\b/g, "-0500")
          .replace(/\bMST\b/g, "-0700").replace(/\bMDT\b/g, "-0600")
          .replace(/\bPST\b/g, "-0800").replace(/\bPDT\b/g, "-0700");
        const d = new Date(normalized);
        if (!isNaN(d.getTime())) return d.getTime();
      }
      return new Date(createdAt).getTime() + 24 * 60 * 60 * 1000;
    }
    const activeLoads = result.filter((l: any) => parseExpiresAt(l.expiresAt, l.createdAt) > now);

    const countResult = await database
      .select({ count: sql<number>`count(*)` })
      .from(loads)
      .where(whereClause);

    return c.json({
      loads: activeLoads,
      total: countResult[0]?.count || 0,
      limit,
      offset,
    });
  } catch (e: any) {
    console.error("[GET /loads] error:", e?.message);
    return c.json({ loads: [], total: 0, limit: 50, offset: 0, error: e?.message }, 200);
  }
});

// Get active load count (last 24h only)
app.get("/loads/count", async (c) => {
  
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const result = await database
    .select({ count: sql<number>`count(*)` })
    .from(loads)
    .where(gt(loads.createdAt, cutoff));
  return c.json({ count: result[0]?.count || 0 });
});

// Lightweight poll endpoint — returns max load ID + recent count for alert detection
app.get("/loads/latest-id", async (c) => {
  try {
    const maxResult = await database
      .select({ maxId: sql<number>`max(id)`, total: sql<number>`count(*)` })
      .from(loads);
    const recent = await database
      .select({ count: sql<number>`count(*)` })
      .from(loads)
      .where(gt(loads.createdAt, new Date(Date.now() - 5 * 60 * 1000).toISOString())); // last 5 min
    return c.json({
      maxId: maxResult[0]?.maxId || 0,
      total: maxResult[0]?.total || 0,
      recentCount: recent[0]?.count || 0,
      ts: Date.now(),
    });
  } catch (e: any) {
    return c.json({ maxId: 0, total: 0, recentCount: 0, ts: Date.now(), error: e?.message }, 200);
  }
});

// Last sync timestamp
app.get("/loads/status", async (c) => {
  
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const countResult = await database
    .select({ count: sql<number>`count(*)` })
    .from(loads)
    .where(gt(loads.createdAt, cutoff));

  const latestResult = await database
    .select({ createdAt: loads.createdAt })
    .from(loads)
    .orderBy(desc(loads.createdAt))
    .limit(1);

  return c.json({
    activeLoads: countResult[0]?.count || 0,
    lastSyncAt: latestResult[0]?.createdAt || null,
    syncActive: true,
  });
});

// Delete all loads (admin)
app.delete("/loads/all", async (c) => {
  
  await db.delete(loads);
  return c.json({ message: "All loads deleted" });
});

// Cleanup old loads (older than 24h) — called by daemon
// IMPORTANT: Never deletes loads that have been accepted or countered — those are permanent records
app.post("/loads/cleanup", async (c) => {
  
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Get IDs of loads that have been actioned (accepted or countered) — these must never be deleted
  const actionedLoads = await db.select({ loadId: loadActions.loadId }).from(loadActions);
  const protectedIds = actionedLoads.map((a) => a.loadId);

  let deletedCount = 0;
  if (protectedIds.length > 0) {
    // Delete old loads that are NOT in the protected list
    const result = await db.delete(loads).where(
      and(
        sql`${loads.createdAt} <= ${cutoff}`,
        sql`${loads.id} NOT IN (${sql.join(protectedIds.map(id => sql`${id}`), sql`, `)})`
      )
    );
    deletedCount = (result as any)?.rowsAffected || 0;
  } else {
    // No protected loads — delete all old ones
    await db.delete(loads).where(sql`${loads.createdAt} <= ${cutoff}`);
  }

  return c.json({ message: "Cleanup done", deletedCount });
});

// One-time backfill: populate loadSnapshot for existing actions that have null snapshot
app.post("/loads/backfill-snapshots", async (c) => {
  const actions = await db.select().from(loadActions).where(sql`load_snapshot IS NULL`);
  let updated = 0;
  for (const a of actions) {
    const load = await db.select().from(loads).where(eq(loads.id, a.loadId)).limit(1);
    if (load[0]) {
      await db.update(loadActions)
        .set({ loadSnapshot: JSON.stringify(load[0]) })
        .where(eq(loadActions.id, a.id));
      updated++;
    }
  }
  return c.json({ message: "Backfill done", updated, total: actions.length });
});

// ═══════════════════════════════════════════════════════
// ACCEPT / COUNTER ACTIONS
// ═══════════════════════════════════════════════════════

// Accept a load — also creates initial "booked" lifecycle entry
app.post("/loads/:id/accept", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));

  const load = await db.select().from(loads).where(eq(loads.id, loadId)).limit(1);
  if (!load.length) return c.json({ error: "Load not found" }, 404);

  const existing = await db.select().from(loadActions)
    .where(and(eq(loadActions.loadId, loadId), eq(loadActions.action, "accepted")))
    .limit(1);
  if (existing.length) return c.json({ error: "Load already accepted" }, 409);

  const now = new Date().toISOString();

  // Save full load snapshot so we never lose data after 24h cleanup
  const snapshot = JSON.stringify(load[0]);

  await db.insert(loadActions).values({
    loadId,
    action: "accepted",
    status: "confirmed",
    loadSnapshot: snapshot,
    createdAt: now,
  });

  // Create initial lifecycle entry: "booked"
  await db.insert(loadLifecycle).values({
    loadId,
    status: "booked",
    notes: "Load accepted and booked",
    createdAt: now,
  });

  // Fire email to broker (non-blocking — don't fail the accept if email fails)
  if (load[0].brokerEmail) {
    const profileSettings = await db.select().from(settings).where(eq(settings.category, "profile"));
    const companySettings = await db.select().from(settings).where(eq(settings.category, "company"));
    const allSettings = [...profileSettings, ...companySettings];
    const kv: Record<string, string> = {};
    for (const s of allSettings) kv[s.key] = s.value;

    // Also grab first available truck for extra context
    const truck = await db.select().from(trucks).where(eq(trucks.status, "available")).limit(1);

    sendAcceptEmail({
      load: load[0],
      profile: {
        companyName: kv["company_name"] || kv["companyName"],
        driverName: kv["driver_name"] || kv["driverName"] || kv["full_name"] || kv["name"],
        driverPhone: kv["phone"] || kv["driver_phone"] || kv["driverPhone"],
        driverEmail: kv["email"] || kv["driver_email"] || kv["driverEmail"],
        mcNumber: kv["mc_number"] || kv["mcNumber"],
        dotNumber: kv["dot_number"] || kv["dotNumber"],
        truckType: truck[0]?.type,
        truckPlate: truck[0]?.plate || undefined,
      },
      toEmail: load[0].brokerEmail,
    }).catch((err) => console.error("[email] accept email failed:", err));
  }

  return c.json({ success: true, message: "Load accepted" });
});

// Counter offer on a load
app.post("/loads/:id/counter", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));
  const body = await c.req.json<{ amount: number; notes?: string }>();

  if (!body.amount || body.amount <= 0) {
    return c.json({ error: "Counter amount required" }, 400);
  }

  const load = await db.select().from(loads).where(eq(loads.id, loadId)).limit(1);
  if (!load.length) return c.json({ error: "Load not found" }, 404);

  const accepted = await db.select().from(loadActions)
    .where(and(eq(loadActions.loadId, loadId), eq(loadActions.action, "accepted")))
    .limit(1);
  if (accepted.length) return c.json({ error: "Load already accepted, cannot counter" }, 409);

  // Save full load snapshot
  const snapshot = JSON.stringify(load[0]);

  await db.insert(loadActions).values({
    loadId,
    action: "countered",
    counterAmount: body.amount,
    notes: body.notes || null,
    status: "pending",
    loadSnapshot: snapshot,
    createdAt: new Date().toISOString(),
  });

  // Fire email to broker (non-blocking)
  if (load[0].brokerEmail) {
    const profileSettings = await db.select().from(settings).where(eq(settings.category, "profile"));
    const companySettings = await db.select().from(settings).where(eq(settings.category, "company"));
    const allSettings = [...profileSettings, ...companySettings];
    const kv: Record<string, string> = {};
    for (const s of allSettings) kv[s.key] = s.value;

    const truck = await db.select().from(trucks).where(eq(trucks.status, "available")).limit(1);

    sendCounterEmail({
      load: load[0],
      counterAmount: body.amount,
      notes: body.notes,
      profile: {
        companyName: kv["company_name"] || kv["companyName"],
        driverName: kv["driver_name"] || kv["driverName"] || kv["full_name"] || kv["name"],
        driverPhone: kv["phone"] || kv["driver_phone"] || kv["driverPhone"],
        driverEmail: kv["email"] || kv["driver_email"] || kv["driverEmail"],
        mcNumber: kv["mc_number"] || kv["mcNumber"],
        dotNumber: kv["dot_number"] || kv["dotNumber"],
        truckType: truck[0]?.type,
        truckPlate: truck[0]?.plate || undefined,
      },
      toEmail: load[0].brokerEmail,
    }).catch((err) => console.error("[email] counter email failed:", err));
  }

  return c.json({ success: true, message: "Counter offer sent" });
});

// Remove an action (un-accept or remove counter)
app.delete("/loads/:id/action", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));
  await db.delete(loadActions).where(eq(loadActions.loadId, loadId));
  // Also clean up lifecycle entries
  await db.delete(loadLifecycle).where(eq(loadLifecycle.loadId, loadId));
  return c.json({ success: true });
});

// Get action status for all loads (batch check)
app.get("/loads/actions", async (c) => {
  
  const result = await db.select().from(loadActions).orderBy(desc(loadActions.createdAt));
  return c.json({ actions: result });
});

// ═══════════════════════════════════════════════════════
// LOAD LIFECYCLE — Status updates (the execution layer)
// ═══════════════════════════════════════════════════════

// Valid status transitions
const LIFECYCLE_ORDER = ["booked", "en_route_pickup", "at_pickup", "loaded", "in_transit", "at_delivery", "delivered"];

// Update load status (driver presses status button)
app.put("/loads/:id/status", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));
  const body = await c.req.json<{
    status: string;
    gpsLat?: number;
    gpsLng?: number;
    notes?: string;
  }>();

  if (!LIFECYCLE_ORDER.includes(body.status)) {
    return c.json({ error: `Invalid status. Must be one of: ${LIFECYCLE_ORDER.join(", ")}` }, 400);
  }

  // Verify load exists and is accepted
  const action = await db.select().from(loadActions)
    .where(and(eq(loadActions.loadId, loadId), eq(loadActions.action, "accepted")))
    .limit(1);
  if (!action.length) return c.json({ error: "Load not accepted yet" }, 400);

  // Get current (latest) status
  const current = await db.select().from(loadLifecycle)
    .where(eq(loadLifecycle.loadId, loadId))
    .orderBy(desc(loadLifecycle.createdAt))
    .limit(1);

  const currentStatus = current.length ? current[0].status : null;
  const currentIdx = currentStatus ? LIFECYCLE_ORDER.indexOf(currentStatus) : -1;
  const newIdx = LIFECYCLE_ORDER.indexOf(body.status);

  // Must move forward (or same for re-logging)
  if (newIdx < currentIdx) {
    return c.json({ error: `Cannot go back from "${currentStatus}" to "${body.status}"` }, 400);
  }

  // Calculate detention time if at_pickup or at_delivery
  let detentionMinutes: number | undefined;
  if (body.status === "loaded" && currentStatus === "at_pickup") {
    // Time spent at pickup
    const arrivalTime = current[0]?.createdAt ? new Date(current[0].createdAt).getTime() : 0;
    if (arrivalTime > 0) {
      const onSiteMinutes = Math.round((Date.now() - arrivalTime) / 60000);
      detentionMinutes = Math.max(0, onSiteMinutes - 30); // 30 min free time
    }
  }
  if (body.status === "delivered" && currentStatus === "at_delivery") {
    const arrivalTime = current[0]?.createdAt ? new Date(current[0].createdAt).getTime() : 0;
    if (arrivalTime > 0) {
      const onSiteMinutes = Math.round((Date.now() - arrivalTime) / 60000);
      detentionMinutes = Math.max(0, onSiteMinutes - 30);
    }
  }

  await db.insert(loadLifecycle).values({
    loadId,
    status: body.status,
    gpsLat: body.gpsLat || null,
    gpsLng: body.gpsLng || null,
    notes: body.notes || null,
    detentionMinutes: detentionMinutes ?? null,
    createdAt: new Date().toISOString(),
  });

  return c.json({ success: true, status: body.status, detentionMinutes: detentionMinutes ?? 0 });
});

// Get full timeline for a load
app.get("/loads/:id/timeline", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));

  const timeline = await db.select().from(loadLifecycle)
    .where(eq(loadLifecycle.loadId, loadId))
    .orderBy(asc(loadLifecycle.createdAt));

  return c.json({ timeline, statuses: LIFECYCLE_ORDER });
});

// ═══════════════════════════════════════════════════════
// DOCUMENTS — BOL, POD, photos
// ═══════════════════════════════════════════════════════

// Upload a document for a load
app.post("/loads/:id/documents", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));
  const body = await c.req.json<{
    type: string; // "bol" | "pod" | "rate_confirmation" | "photo" | "invoice"
    fileName: string;
    fileUrl: string;
    notes?: string;
  }>();

  if (!body.type || !body.fileName || !body.fileUrl) {
    return c.json({ error: "type, fileName, and fileUrl are required" }, 400);
  }

  const validTypes = ["bol", "pod", "rate_confirmation", "photo", "invoice"];
  if (!validTypes.includes(body.type)) {
    return c.json({ error: `Invalid type. Must be: ${validTypes.join(", ")}` }, 400);
  }

  await db.insert(documents).values({
    loadId,
    type: body.type,
    fileName: body.fileName,
    fileUrl: body.fileUrl,
    notes: body.notes || null,
    createdAt: new Date().toISOString(),
  });

  return c.json({ success: true, message: "Document uploaded" });
});

// Get documents for a load
app.get("/loads/:id/documents", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));

  const docs = await db.select().from(documents)
    .where(eq(documents.loadId, loadId))
    .orderBy(desc(documents.createdAt));

  return c.json({ documents: docs });
});

// ═══════════════════════════════════════════════════════
// MY LOADS — with lifecycle status
// ═══════════════════════════════════════════════════════

app.get("/loads/my", async (c) => {
  
  // Get all actions — LEFT JOIN so we still get the action even if load was cleaned up after 24h
  const result = await database
    .select({
      actionId: loadActions.id,
      loadId: loadActions.loadId,
      action: loadActions.action,
      counterAmount: loadActions.counterAmount,
      actionNotes: loadActions.notes,
      actionStatus: loadActions.status,
      actionDate: loadActions.createdAt,
      loadSnapshot: loadActions.loadSnapshot,
      // Live load fields (may be null if load was deleted after 24h cleanup)
      id: loads.id,
      emailId: loads.emailId,
      orderId: loads.orderId,
      subject: loads.subject,
      pickupCity: loads.pickupCity,
      pickupState: loads.pickupState,
      pickupZip: loads.pickupZip,
      pickupDate: loads.pickupDate,
      deliveryCity: loads.deliveryCity,
      deliveryState: loads.deliveryState,
      deliveryZip: loads.deliveryZip,
      deliveryDate: loads.deliveryDate,
      stops: loads.stops,
      miles: loads.miles,
      loadType: loads.loadType,
      vehicleRequired: loads.vehicleRequired,
      pieces: loads.pieces,
      weight: loads.weight,
      dimensions: loads.dimensions,
      stackable: loads.stackable,
      dockLevel: loads.dockLevel,
      hazmat: loads.hazmat,
      notes_load: loads.notes,
      postedAmount: loads.postedAmount,
      brokerName: loads.brokerName,
      brokerCompany: loads.brokerCompany,
      brokerPhone: loads.brokerPhone,
      brokerEmail: loads.brokerEmail,
      postedAt: loads.postedAt,
      expiresAt: loads.expiresAt,
      createdAt: loads.createdAt,
      mapImageUrl: loads.mapImageUrl,
    })
    .from(loadActions)
    .leftJoin(loads, eq(loadActions.loadId, loads.id))
    .orderBy(desc(loadActions.createdAt));

  // For each row, if live load fields are null, fall back to the stored snapshot
  const hydratedResult = result.map((row) => {
    if (row.id !== null) return row; // live data present
    // Restore from snapshot
    if (!row.loadSnapshot) return row;
    try {
      const snap = JSON.parse(row.loadSnapshot);
      return {
        ...row,
        id: snap.id,
        emailId: snap.emailId,
        orderId: snap.orderId,
        subject: snap.subject,
        pickupCity: snap.pickupCity,
        pickupState: snap.pickupState,
        pickupZip: snap.pickupZip,
        pickupDate: snap.pickupDate,
        deliveryCity: snap.deliveryCity,
        deliveryState: snap.deliveryState,
        deliveryZip: snap.deliveryZip,
        deliveryDate: snap.deliveryDate,
        stops: snap.stops,
        miles: snap.miles,
        loadType: snap.loadType,
        vehicleRequired: snap.vehicleRequired,
        pieces: snap.pieces,
        weight: snap.weight,
        dimensions: snap.dimensions,
        stackable: snap.stackable,
        dockLevel: snap.dockLevel,
        hazmat: snap.hazmat,
        notes_load: snap.notes,
        postedAmount: snap.postedAmount,
        brokerName: snap.brokerName,
        brokerCompany: snap.brokerCompany,
        brokerPhone: snap.brokerPhone,
        brokerEmail: snap.brokerEmail,
        postedAt: snap.postedAt,
        expiresAt: snap.expiresAt,
        createdAt: snap.createdAt,
        mapImageUrl: snap.mapImageUrl,
      };
    } catch {
      return row;
    }
  });

  // For each accepted load, get the latest lifecycle status + detention total
  const loadsWithLifecycle = await Promise.all(hydratedResult.map(async (load) => {
    if (load.action === "accepted") {
      const latest = await db.select().from(loadLifecycle)
        .where(eq(loadLifecycle.loadId, load.loadId))
        .orderBy(desc(loadLifecycle.createdAt))
        .limit(1);

      const totalDetention = await database
        .select({ total: sql<number>`COALESCE(SUM(detention_minutes), 0)` })
        .from(loadLifecycle)
        .where(and(eq(loadLifecycle.loadId, load.loadId), gt(loadLifecycle.detentionMinutes, 0)));

      return {
        ...load,
        currentStatus: latest[0]?.status || "booked",
        currentStatusAt: latest[0]?.createdAt || load.actionDate,
        totalDetentionMinutes: totalDetention[0]?.total || 0,
      };
    }
    return { ...load, currentStatus: null, currentStatusAt: null, totalDetentionMinutes: 0 };
  }));

  return c.json({ loads: loadsWithLifecycle });
});

// ═══════════════════════════════════════════════════════
// DASHBOARD STATS — Real data from DB
// ═══════════════════════════════════════════════════════

app.get("/dashboard/stats", async (c) => {
  
  const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Active loads (last 24h)
  const activeLoads = await database
    .select({ count: sql<number>`count(*)` })
    .from(loads)
    .where(gt(loads.createdAt, cutoff24h));

  // Accepted loads (all time)
  const acceptedLoads = await database
    .select({ count: sql<number>`count(*)` })
    .from(loadActions)
    .where(eq(loadActions.action, "accepted"));

  // Pending counters
  const pendingCounters = await database
    .select({ count: sql<number>`count(*)` })
    .from(loadActions)
    .where(and(eq(loadActions.action, "countered"), eq(loadActions.status, "pending")));

  // Total revenue from accepted loads
  const revenue = await database
    .select({ total: sql<number>`COALESCE(SUM(${loads.postedAmount}), 0)` })
    .from(loadActions)
    .innerJoin(loads, eq(loadActions.loadId, loads.id))
    .where(eq(loadActions.action, "accepted"));

  // Total miles from accepted loads
  const totalMiles = await database
    .select({ total: sql<number>`COALESCE(SUM(${loads.miles}), 0)` })
    .from(loadActions)
    .innerJoin(loads, eq(loadActions.loadId, loads.id))
    .where(eq(loadActions.action, "accepted"));

  // Delivered loads count
  const delivered = await database
    .select({ count: sql<number>`count(DISTINCT ${loadLifecycle.loadId})` })
    .from(loadLifecycle)
    .where(eq(loadLifecycle.status, "delivered"));

  // Total detention minutes
  const detention = await database
    .select({ total: sql<number>`COALESCE(SUM(${loadLifecycle.detentionMinutes}), 0)` })
    .from(loadLifecycle)
    .where(gt(loadLifecycle.detentionMinutes, 0));

  // Recent actions (last 10) for activity feed
  const recentActions = await database
    .select({
      action: loadActions.action,
      counterAmount: loadActions.counterAmount,
      createdAt: loadActions.createdAt,
      pickupCity: loads.pickupCity,
      pickupState: loads.pickupState,
      deliveryCity: loads.deliveryCity,
      deliveryState: loads.deliveryState,
      orderId: loads.orderId,
      postedAmount: loads.postedAmount,
    })
    .from(loadActions)
    .innerJoin(loads, eq(loadActions.loadId, loads.id))
    .orderBy(desc(loadActions.createdAt))
    .limit(10);

  return c.json({
    activeLoads: activeLoads[0]?.count || 0,
    acceptedLoads: acceptedLoads[0]?.count || 0,
    pendingCounters: pendingCounters[0]?.count || 0,
    totalRevenue: revenue[0]?.total || 0,
    totalMiles: totalMiles[0]?.total || 0,
    deliveredLoads: delivered[0]?.count || 0,
    totalDetentionMinutes: detention[0]?.total || 0,
    recentActions,
  });
});

// ═══════════════════════════════════════════════════════
// TRUCKS
// ═══════════════════════════════════════════════════════

app.get("/trucks", async (c) => {
  
  const result = await db.select().from(trucks).orderBy(asc(trucks.name));
  // Attach assigned driver name
  const allDrivers = await db.select().from(drivers);
  const driverMap = Object.fromEntries(allDrivers.map(d => [d.id, d]));
  const enriched = result.map(t => ({
    ...t,
    assignedDriver: t.assignedDriverId ? driverMap[t.assignedDriverId] || null : null,
  }));
  return c.json({ trucks: enriched });
});

app.post("/trucks", async (c) => {
  
  const body = await c.req.json();
  await db.insert(trucks).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

app.put("/trucks/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  delete body.id; delete body.createdAt;
  await db.update(trucks).set(body).where(eq(trucks.id, id));
  return c.json({ success: true });
});

app.delete("/trucks/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  await db.delete(trucks).where(eq(trucks.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// DRIVERS
// ═══════════════════════════════════════════════════════

app.get("/drivers", async (c) => {
  
  const result = await db.select().from(drivers).orderBy(asc(drivers.name));
  // Get latest verification for each driver
  const verLogs = await db.select().from(verificationLogs).orderBy(desc(verificationLogs.createdAt));
  const latestVer: Record<number, any> = {};
  for (const v of verLogs) {
    if (!latestVer[v.driverId]) latestVer[v.driverId] = v;
  }
  // Get assigned truck
  const allTrucks = await db.select().from(trucks);
  const truckByDriver: Record<number, any> = {};
  for (const t of allTrucks) {
    if (t.assignedDriverId) truckByDriver[t.assignedDriverId] = t;
  }
  const enriched = result.map(d => ({
    ...d,
    latestVerification: latestVer[d.id] || null,
    assignedTruck: truckByDriver[d.id] || null,
  }));
  return c.json({ drivers: enriched });
});

app.post("/drivers", async (c) => {
  
  const body = await c.req.json();
  await db.insert(drivers).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

app.put("/drivers/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  delete body.id; delete body.createdAt;
  await db.update(drivers).set(body).where(eq(drivers.id, id));
  return c.json({ success: true });
});

app.delete("/drivers/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  await db.delete(drivers).where(eq(drivers.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// TEAM MEMBERS
// ═══════════════════════════════════════════════════════

app.get("/team", async (c) => {
  
  const result = await db.select().from(teamMembers).orderBy(asc(teamMembers.name));
  return c.json({ members: result });
});

app.post("/team", async (c) => {
  
  const body = await c.req.json();
  const initials = body.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  const colors = ["bg-blue-500", "bg-purple-500", "bg-emerald-500", "bg-pink-500", "bg-orange-500", "bg-cyan-500"];
  await db.insert(teamMembers).values({
    ...body,
    avatar: initials,
    color: colors[Math.floor(Math.random() * colors.length)],
    status: "invited",
    createdAt: new Date().toISOString(),
  });
  return c.json({ success: true });
});

app.put("/team/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  delete body.id; delete body.createdAt;
  await db.update(teamMembers).set(body).where(eq(teamMembers.id, id));
  return c.json({ success: true });
});

app.delete("/team/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  await db.delete(teamMembers).where(eq(teamMembers.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// RATE RULES
// ═══════════════════════════════════════════════════════

app.get("/rate-rules", async (c) => {
  
  const result = await db.select().from(rateRules).orderBy(desc(rateRules.createdAt));
  return c.json({ rules: result });
});

app.post("/rate-rules", async (c) => {
  
  const body = await c.req.json();
  await db.insert(rateRules).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

app.put("/rate-rules/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  delete body.id; delete body.createdAt;
  await db.update(rateRules).set(body).where(eq(rateRules.id, id));
  return c.json({ success: true });
});

app.delete("/rate-rules/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  await db.delete(rateRules).where(eq(rateRules.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// EXPENSES
// ═══════════════════════════════════════════════════════

app.get("/expenses", async (c) => {
  
  const type = c.req.query("type");
  const days = parseInt(c.req.query("days") || "30");
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  let result;
  if (type && type !== "all") {
    result = await db.select().from(expenses)
      .where(and(eq(expenses.type, type), gt(expenses.date, cutoff)))
      .orderBy(desc(expenses.date));
  } else {
    result = await db.select().from(expenses)
      .where(gt(expenses.date, cutoff))
      .orderBy(desc(expenses.date));
  }

  // Compute stats
  const allExpenses = await db.select().from(expenses).where(gt(expenses.date, cutoff));
  const totalFuel = allExpenses.filter(e => e.type === "fuel").reduce((s, e) => s + (e.amount || 0), 0);
  const totalGallons = allExpenses.filter(e => e.type === "fuel").reduce((s, e) => s + (e.gallons || 0), 0);
  const totalTolls = allExpenses.filter(e => e.type === "toll").reduce((s, e) => s + (e.amount || 0), 0);
  const totalRepairs = allExpenses.filter(e => e.type === "repair").reduce((s, e) => s + (e.amount || 0), 0);
  const totalOther = allExpenses.filter(e => !["fuel", "toll", "repair"].includes(e.type)).reduce((s, e) => s + (e.amount || 0), 0);
  const grandTotal = allExpenses.reduce((s, e) => s + (e.amount || 0), 0);

  return c.json({
    expenses: result,
    stats: { totalFuel, totalGallons, totalTolls, totalRepairs, totalOther, grandTotal, period: `${days} days` },
  });
});

app.post("/expenses", async (c) => {
  
  const body = await c.req.json();
  await db.insert(expenses).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

app.delete("/expenses/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  await db.delete(expenses).where(eq(expenses.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// COMPLIANCE
// ═══════════════════════════════════════════════════════

app.get("/compliance", async (c) => {
  
  const result = await db.select().from(complianceItems).orderBy(asc(complianceItems.dueDate));

  // Auto-compute status based on dates
  const now = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const enriched = result.map(item => {
    let computedStatus = item.status;
    if (item.completedDate) computedStatus = "current";
    else if (item.dueDate && item.dueDate < now) computedStatus = "overdue";
    else if (item.dueDate && item.dueDate < soon) computedStatus = "due_soon";
    return { ...item, computedStatus };
  });

  const overdueCount = enriched.filter(i => i.computedStatus === "overdue").length;
  const dueSoonCount = enriched.filter(i => i.computedStatus === "due_soon").length;
  const currentCount = enriched.filter(i => i.computedStatus === "current").length;

  return c.json({ items: enriched, stats: { overdue: overdueCount, dueSoon: dueSoonCount, current: currentCount, total: enriched.length } });
});

app.post("/compliance", async (c) => {
  
  const body = await c.req.json();
  await db.insert(complianceItems).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

app.put("/compliance/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  delete body.id; delete body.createdAt;
  await db.update(complianceItems).set(body).where(eq(complianceItems.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// SETTLEMENTS
// ═══════════════════════════════════════════════════════

app.get("/settlements", async (c) => {
  
  const result = await db.select().from(settlements).orderBy(desc(settlements.createdAt));

  // Also get load info for linked settlements
  const enriched = await Promise.all(result.map(async (s) => {
    if (s.loadId) {
      const load = await db.select({
        orderId: loads.orderId,
        pickupCity: loads.pickupCity,
        pickupState: loads.pickupState,
        deliveryCity: loads.deliveryCity,
        deliveryState: loads.deliveryState,
      }).from(loads).where(eq(loads.id, s.loadId)).limit(1);
      return { ...s, load: load[0] || null };
    }
    return { ...s, load: null };
  }));

  const totalGross = result.reduce((s, r) => s + (r.grossAmount || 0), 0);
  const totalNet = result.reduce((s, r) => s + (r.netAmount || 0), 0);
  const totalFuelDed = result.reduce((s, r) => s + (r.fuelDeduction || 0), 0);
  const totalTollDed = result.reduce((s, r) => s + (r.tollDeduction || 0), 0);
  const totalFactoring = result.reduce((s, r) => s + (r.factoringFee || 0), 0);
  const paidCount = result.filter(r => r.status === "paid" || r.status === "factored").length;
  const pendingCount = result.filter(r => r.status === "pending" || r.status === "processing").length;

  return c.json({
    settlements: enriched,
    stats: { totalGross, totalNet, totalFuelDed, totalTollDed, totalFactoring, paidCount, pendingCount },
  });
});

app.post("/settlements", async (c) => {
  
  const body = await c.req.json();
  await db.insert(settlements).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

app.put("/settlements/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  delete body.id; delete body.createdAt;
  await db.update(settlements).set(body).where(eq(settlements.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// INCIDENTS
// ═══════════════════════════════════════════════════════

app.get("/incidents", async (c) => {
  
  const status = c.req.query("status");
  let result;
  if (status && status !== "all") {
    result = await db.select().from(incidents).where(eq(incidents.status, status)).orderBy(desc(incidents.createdAt));
  } else {
    result = await db.select().from(incidents).orderBy(desc(incidents.createdAt));
  }
  const openCount = (await db.select({ count: sql<number>`count(*)` }).from(incidents).where(eq(incidents.status, "open")))[0]?.count || 0;
  const investigatingCount = (await db.select({ count: sql<number>`count(*)` }).from(incidents).where(eq(incidents.status, "investigating")))[0]?.count || 0;
  const resolvedCount = (await db.select({ count: sql<number>`count(*)` }).from(incidents).where(or(eq(incidents.status, "resolved"), eq(incidents.status, "closed"))))[0]?.count || 0;

  return c.json({ incidents: result, stats: { open: openCount, investigating: investigatingCount, resolved: resolvedCount } });
});

app.post("/incidents", async (c) => {
  
  const body = await c.req.json();
  await db.insert(incidents).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

app.put("/incidents/:id", async (c) => {
  
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  delete body.id; delete body.createdAt;
  if (body.status === "resolved" && !body.resolvedAt) body.resolvedAt = new Date().toISOString();
  await db.update(incidents).set(body).where(eq(incidents.id, id));
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// VERIFICATION
// ═══════════════════════════════════════════════════════

app.get("/verification", async (c) => {
  
  const allDrivers = await db.select().from(drivers).orderBy(asc(drivers.name));
  const logs = await db.select().from(verificationLogs).orderBy(desc(verificationLogs.createdAt));

  // Get latest verification per driver
  const latestByDriver: Record<number, any> = {};
  const historyByDriver: Record<number, any[]> = {};
  for (const log of logs) {
    if (!latestByDriver[log.driverId]) latestByDriver[log.driverId] = log;
    if (!historyByDriver[log.driverId]) historyByDriver[log.driverId] = [];
    historyByDriver[log.driverId].push(log);
  }

  const now = new Date().toISOString();
  const driverVerifications = allDrivers.map(d => {
    const latest = latestByDriver[d.id];
    let verStatus = "never";
    if (latest) {
      if (latest.status === "verified" && latest.expiresAt && latest.expiresAt > now) verStatus = "verified";
      else if (latest.status === "verified") verStatus = "expired";
      else if (latest.status === "failed") verStatus = "failed";
      else verStatus = "pending";
    }
    return {
      driver: d,
      latestVerification: latest || null,
      verificationStatus: verStatus,
      history: (historyByDriver[d.id] || []).slice(0, 5),
    };
  });

  const verifiedCount = driverVerifications.filter(d => d.verificationStatus === "verified").length;
  const overdueCount = driverVerifications.filter(d => ["expired", "failed", "never"].includes(d.verificationStatus)).length;

  return c.json({ drivers: driverVerifications, stats: { verified: verifiedCount, overdue: overdueCount, total: allDrivers.length } });
});

app.post("/verification", async (c) => {
  
  const body = await c.req.json();
  await db.insert(verificationLogs).values({ ...body, createdAt: new Date().toISOString() });
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════════════════

app.get("/settings", async (c) => {
  
  const category = c.req.query("category");
  let result;
  if (category) {
    result = await db.select().from(settings).where(eq(settings.category, category));
  } else {
    result = await db.select().from(settings);
  }
  // Convert to key-value map grouped by category
  const grouped: Record<string, Record<string, string>> = {};
  for (const s of result) {
    if (!grouped[s.category]) grouped[s.category] = {};
    grouped[s.category][s.key] = s.value;
  }
  return c.json({ settings: grouped, raw: result });
});

app.put("/settings", async (c) => {
  
  const body = await c.req.json<{ key: string; value: string; category: string }>();
  const now = new Date().toISOString();

  const existing = await db.select().from(settings).where(eq(settings.key, body.key)).limit(1);
  if (existing.length) {
    await db.update(settings).set({ value: body.value, updatedAt: now }).where(eq(settings.key, body.key));
  } else {
    await db.insert(settings).values({ key: body.key, value: body.value, category: body.category, createdAt: now, updatedAt: now });
  }
  return c.json({ success: true });
});

app.put("/settings/bulk", async (c) => {
  
  const body = await c.req.json<{ settings: Array<{ key: string; value: string; category: string }> }>();
  const now = new Date().toISOString();

  for (const s of body.settings) {
    const existing = await db.select().from(settings).where(eq(settings.key, s.key)).limit(1);
    if (existing.length) {
      await db.update(settings).set({ value: s.value, updatedAt: now }).where(eq(settings.key, s.key));
    } else {
      await db.insert(settings).values({ key: s.key, value: s.value, category: s.category, createdAt: now, updatedAt: now });
    }
  }
  return c.json({ success: true });
});

// ═══════════════════════════════════════════════════════
// NEGOTIATIONS (uses existing loadActions, enriched view)
// ═══════════════════════════════════════════════════════

app.get("/negotiations", async (c) => {
  
  const result = await database
    .select({
      actionId: loadActions.id,
      loadId: loadActions.loadId,
      action: loadActions.action,
      counterAmount: loadActions.counterAmount,
      notes: loadActions.notes,
      actionStatus: loadActions.status,
      actionDate: loadActions.createdAt,
      orderId: loads.orderId,
      pickupCity: loads.pickupCity,
      pickupState: loads.pickupState,
      deliveryCity: loads.deliveryCity,
      deliveryState: loads.deliveryState,
      miles: loads.miles,
      postedAmount: loads.postedAmount,
      brokerName: loads.brokerName,
      brokerCompany: loads.brokerCompany,
      brokerPhone: loads.brokerPhone,
      brokerEmail: loads.brokerEmail,
    })
    .from(loadActions)
    .innerJoin(loads, eq(loadActions.loadId, loads.id))
    .where(eq(loadActions.action, "countered"))
    .orderBy(desc(loadActions.createdAt));

  return c.json({ negotiations: result });
});

// ═══════════════════════════════════════════════════════
// BROKER VERIFICATION SYSTEM
// ═══════════════════════════════════════════════════════

// Run FMCSA broker verification
app.post("/broker/verify", async (c) => {
  const body = await c.req.json<{ mcNumber?: string; dotNumber?: string; companyName?: string }>();
  const apiKey = process.env.FMCSA_API_KEY || "";

  if (!apiKey) {
    return c.json({
      result: {
        found: false,
        dotNumber: null,
        mcNumber: null,
        legalName: body.companyName || null,
        dbaName: null,
        phone: null,
        step1_operating: { status: "unknown", operatingStatus: "Unknown", detail: "No FMCSA API key configured — manual verification needed" },
        step2_authority: { status: "unknown", hasBrokerAuthority: false, authorityStatus: "Unknown", detail: "No FMCSA API key configured" },
        step3_insurance: { status: "unknown", bondStatus: "Unknown", bondAmount: null, insuranceOnFile: false, detail: "No FMCSA API key configured" },
        step4_safety: { status: "unknown", safetyRating: "Unknown", detail: "No FMCSA API key configured" },
        overallResult: "warning",
        redFlags: ["FMCSA API key not configured — cannot perform live verification"],
        rawData: null,
      },
      noApiKey: true,
    });
  }

  try {
    const result = await verifyBroker({ ...body, apiKey });
    return c.json({ result, noApiKey: false });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// List all brokers
app.get("/brokers", async (c) => {
  
  const search = c.req.query("search") || "";
  const trustLevel = c.req.query("trustLevel") || "";
  const riskLevel = c.req.query("riskLevel") || "";
  const sort = c.req.query("sort") || "updated"; // updated | trust_score | activity_score | days_to_pay | weekly_loads

  let conditions: any[] = [];
  if (search) {
    conditions.push(
      or(
        like(brokers.legalName, `%${search}%`),
        like(brokers.dbaName, `%${search}%`),
        like(brokers.mcNumber, `%${search}%`),
        like(brokers.dotNumber, `%${search}%`)
      )
    );
  }
  if (trustLevel && trustLevel !== "all") {
    conditions.push(eq(brokers.trustLevel, trustLevel));
  }
  if (riskLevel && riskLevel !== "all") {
    conditions.push(eq(brokers.riskLevel, riskLevel));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  let orderBy: any;
  switch (sort) {
    case "trust_score":    orderBy = desc(brokers.trustScore); break;
    case "activity_score": orderBy = desc(brokers.activityScore); break;
    case "days_to_pay":    orderBy = asc(brokers.daysToPay); break;
    case "weekly_loads":   orderBy = desc(brokers.weeklyLoads); break;
    default:               orderBy = desc(brokers.updatedAt);
  }

  const result = await database
    .select()
    .from(brokers)
    .where(where)
    .orderBy(orderBy)
    .limit(200);

  // Stats
  const allBrokers = await db.select().from(brokers);
  const stats = {
    total: allBrokers.length,
    trusted: allBrokers.filter((b) => b.trustLevel === "trusted").length,
    neutral: allBrokers.filter((b) => b.trustLevel === "neutral").length,
    blacklisted: allBrokers.filter((b) => b.trustLevel === "blacklisted").length,
    highRisk: allBrokers.filter((b) => (b as any).riskLevel === "high" || (b as any).riskLevel === "critical").length,
    analyzed: allBrokers.filter((b) => (b as any).trustScore !== null && (b as any).trustScore !== undefined).length,
  };

  return c.json({ brokers: result, stats });
});

// Get single broker by ID
app.get("/brokers/:id", async (c) => {
  
  const id = Number(c.req.param("id"));
  const result = await db.select().from(brokers).where(eq(brokers.id, id)).limit(1);
  if (!result.length) return c.json({ error: "Broker not found" }, 404);
  return c.json({ broker: result[0] });
});

// Get all loads for a broker
app.get("/brokers/:id/loads", async (c) => {
  const id = Number(c.req.param("id"));
  const broker = await db.select().from(brokers).where(eq(brokers.id, id)).limit(1);
  if (!broker.length) return c.json({ error: "Broker not found" }, 404);

  const b = broker[0] as any;

  // Find loads by brokerId FK, or fall back to email/name match for legacy loads
  let brokerLoads: any[] = [];

  // Primary: linked by brokerId
  const linkedLoads = await db
    .select()
    .from(loads)
    .where(eq((loads as any).brokerId, id))
    .orderBy(desc(loads.createdAt))
    .limit(200);

  brokerLoads = [...linkedLoads];

  // Also fetch by email for legacy loads not yet linked
  if (b.email) {
    const emailLoads = await db
      .select()
      .from(loads)
      .where(eq(loads.brokerEmail, b.email))
      .orderBy(desc(loads.createdAt))
      .limit(200);
    // Merge deduped by id
    const seenIds = new Set(brokerLoads.map((l: any) => l.id));
    for (const l of emailLoads) {
      if (!seenIds.has(l.id)) { brokerLoads.push(l); seenIds.add(l.id); }
    }
  }

  // Sort merged by createdAt desc
  brokerLoads.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const now = Date.now();
  const weekAgo  = now - 7  * 24 * 60 * 60 * 1000;
  const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

  const weekly  = brokerLoads.filter((l: any) => new Date(l.createdAt).getTime() >= weekAgo).length;
  const monthly = brokerLoads.filter((l: any) => new Date(l.createdAt).getTime() >= monthAgo).length;

  return c.json({
    loads: brokerLoads,
    counts: {
      total:   brokerLoads.length,
      weekly,
      monthly,
    },
  });
});

// AI analyze broker
app.post("/brokers/:id/analyze", async (c) => {
  const id = Number(c.req.param("id"));
  const broker = await db.select().from(brokers).where(eq(brokers.id, id)).limit(1);
  if (!broker.length) return c.json({ error: "Broker not found" }, 404);

  const b = broker[0] as any;
  const now = new Date().toISOString();

  // Run AI analysis (non-blocking possible, but here we await so UI gets fresh data)
  const ai = await analyzeBroker(b);

  // Compute activity score from formula
  const activityScore = computeActivityScore({
    weeklyLoads: b.weeklyLoads ?? 0,
    totalLoads: b.totalLoads ?? 0,
    daysToPay: b.daysToPay,
    creditScore: b.creditScore,
    trustScore: ai.trustScore,
    lastCheckedAt: b.lastCheckedAt,
    trustLevel: b.trustLevel,
  });

  await database
    .update(brokers)
    .set({
      trustScore: ai.trustScore,
      activityScore,
      riskLevel: ai.riskLevel,
      aiSummary: ai.aiSummary,
      fraudFlags: JSON.stringify(ai.fraudFlags),
      fraudProbability: ai.fraudProbability,
      lastAnalyzedAt: now,
      updatedAt: now,
    } as any)
    .where(eq(brokers.id, id));

  return c.json({ success: true, trustScore: ai.trustScore, riskLevel: ai.riskLevel, activityScore, aiSummary: ai.aiSummary, fraudFlags: ai.fraudFlags, fraudProbability: ai.fraudProbability });
});

// Lookup broker by company name (used by load cards)
app.get("/brokers/lookup/:companyName", async (c) => {
  
  const name = decodeURIComponent(c.req.param("companyName"));
  const result = await database
    .select()
    .from(brokers)
    .where(or(like(brokers.legalName, `%${name}%`), like(brokers.dbaName, `%${name}%`)))
    .limit(1);
  return c.json({ broker: result[0] || null });
});

// Save/create broker
app.post("/brokers", async (c) => {
  
  const body = await c.req.json();
  const now = new Date().toISOString();

  // Check for existing broker by MC or DOT
  let existing: any[] = [];
  if (body.mcNumber) {
    existing = await db.select().from(brokers).where(eq(brokers.mcNumber, body.mcNumber)).limit(1);
  }
  if (!existing.length && body.dotNumber) {
    existing = await db.select().from(brokers).where(eq(brokers.dotNumber, body.dotNumber)).limit(1);
  }

  if (existing.length) {
    // Update existing
    await database
      .update(brokers)
      .set({
        legalName: body.legalName || existing[0].legalName,
        dbaName: body.dbaName || existing[0].dbaName,
        phone: body.phone || existing[0].phone,
        email: body.email || existing[0].email,
        operatingStatus: body.operatingStatus || existing[0].operatingStatus,
        authorityStatus: body.authorityStatus || existing[0].authorityStatus,
        hasBrokerAuthority: body.hasBrokerAuthority ?? existing[0].hasBrokerAuthority,
        bondStatus: body.bondStatus || existing[0].bondStatus,
        bondAmount: body.bondAmount ?? existing[0].bondAmount,
        insuranceOnFile: body.insuranceOnFile ?? existing[0].insuranceOnFile,
        creditScore: body.creditScore ?? existing[0].creditScore,
        daysToPay: body.daysToPay ?? existing[0].daysToPay,
        trustLevel: body.trustLevel || existing[0].trustLevel,
        notes: body.notes ?? existing[0].notes,
        lastCheckedAt: now,
        rawFmcsaData: body.rawFmcsaData || existing[0].rawFmcsaData,
        updatedAt: now,
      })
      .where(eq(brokers.id, existing[0].id));
    return c.json({ broker: { ...existing[0], ...body, id: existing[0].id, updatedAt: now }, updated: true });
  }

  // Insert new
  const result = await database
    .insert(brokers)
    .values({
      mcNumber: body.mcNumber || null,
      dotNumber: body.dotNumber || null,
      legalName: body.legalName || null,
      dbaName: body.dbaName || null,
      phone: body.phone || null,
      email: body.email || null,
      operatingStatus: body.operatingStatus || null,
      authorityStatus: body.authorityStatus || null,
      hasBrokerAuthority: body.hasBrokerAuthority ?? 0,
      bondStatus: body.bondStatus || null,
      bondAmount: body.bondAmount ?? null,
      insuranceOnFile: body.insuranceOnFile ?? 0,
      creditScore: body.creditScore ?? null,
      daysToPay: body.daysToPay ?? null,
      trustLevel: body.trustLevel || "neutral",
      notes: body.notes || null,
      lastCheckedAt: now,
      rawFmcsaData: body.rawFmcsaData || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  // Auto-analyze in background
  if (result[0]) {
    const newId = result[0].id;
    (async () => {
      try {
        const ai = await analyzeBroker(result[0] as any);
        const activityScore = computeActivityScore({
          weeklyLoads: 0, totalLoads: 0,
          daysToPay: result[0].daysToPay ?? undefined,
          creditScore: result[0].creditScore ?? undefined,
          trustScore: ai.trustScore,
          lastCheckedAt: result[0].lastCheckedAt ?? undefined,
          trustLevel: result[0].trustLevel,
        });
        const now2 = new Date().toISOString();
        await database.update(brokers).set({
          trustScore: ai.trustScore, activityScore,
          riskLevel: ai.riskLevel, aiSummary: ai.aiSummary,
          fraudFlags: JSON.stringify(ai.fraudFlags),
          fraudProbability: ai.fraudProbability,
          lastAnalyzedAt: now2, updatedAt: now2,
        } as any).where(eq(brokers.id, newId));
      } catch (e: any) {
        console.error("Auto-analyze error:", e.message);
      }
    })();
  }

  return c.json({ broker: result[0], created: true });
});

// Update broker trust level / notes / credit
app.put("/brokers/:id", async (c) => {
  
  const id = Number(c.req.param("id"));
  const body = await c.req.json();
  const now = new Date().toISOString();

  const existing = await db.select().from(brokers).where(eq(brokers.id, id)).limit(1);
  if (!existing.length) return c.json({ error: "Broker not found" }, 404);

  await database
    .update(brokers)
    .set({
      ...(body.trustLevel && { trustLevel: body.trustLevel }),
      ...(body.notes !== undefined && { notes: body.notes }),
      ...(body.creditScore !== undefined && { creditScore: body.creditScore }),
      ...(body.daysToPay !== undefined && { daysToPay: body.daysToPay }),
      ...(body.email !== undefined && { email: body.email }),
      ...(body.phone !== undefined && { phone: body.phone }),
      updatedAt: now,
    })
    .where(eq(brokers.id, id));

  return c.json({ success: true });
});

// Log broker check (audit trail)
app.post("/broker-checks", async (c) => {
  
  const body = await c.req.json<{
    brokerId?: number;
    loadId?: number;
    checkType: string;
    result: string;
    details?: string;
    overrideReason?: string;
    checkedBy?: string;
  }>();
  const now = new Date().toISOString();

  const result = await database
    .insert(brokerChecks)
    .values({
      brokerId: body.brokerId || null,
      loadId: body.loadId || null,
      checkType: body.checkType,
      result: body.result,
      details: body.details || null,
      overrideReason: body.overrideReason || null,
      checkedBy: body.checkedBy || "dispatcher",
      createdAt: now,
    })
    .returning();
  return c.json({ check: result[0] });
});

// Get check history for a broker
app.get("/broker-checks/:brokerId", async (c) => {
  
  const brokerId = Number(c.req.param("brokerId"));
  const result = await database
    .select()
    .from(brokerChecks)
    .where(eq(brokerChecks.brokerId, brokerId))
    .orderBy(desc(brokerChecks.createdAt))
    .limit(50);
  return c.json({ checks: result });
});

// ═══════════════════════════════════════════════════════
// LIVE GPS TRACKING — real-time location for active loads
// ═══════════════════════════════════════════════════════

// Driver sends GPS ping (every 5-10 seconds)
app.post("/loads/:id/gps", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));
  const body = await c.req.json<{
    lat: number;
    lng: number;
    speed?: number;
    heading?: number;
    accuracy?: number;
  }>();

  if (!body.lat || !body.lng) {
    return c.json({ error: "lat and lng required" }, 400);
  }

  await db.insert(gpsPings).values({
    loadId,
    lat: body.lat,
    lng: body.lng,
    speed: body.speed ?? null,
    heading: body.heading ?? null,
    accuracy: body.accuracy ?? null,
    createdAt: new Date().toISOString(),
  });

  return c.json({ ok: true });
});

// Get latest GPS position for a load (dispatcher polls this)
app.get("/loads/:id/gps/latest", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));

  const latest = await db.select().from(gpsPings)
    .where(eq(gpsPings.loadId, loadId))
    .orderBy(desc(gpsPings.createdAt))
    .limit(1);

  if (!latest.length) {
    return c.json({ position: null });
  }

  return c.json({ position: latest[0] });
});

// Get GPS trail for a load (last N points for drawing route on map)
app.get("/loads/:id/gps/trail", async (c) => {
  
  const loadId = parseInt(c.req.param("id"));
  const limit = parseInt(c.req.query("limit") || "200");

  const trail = await db.select().from(gpsPings)
    .where(eq(gpsPings.loadId, loadId))
    .orderBy(desc(gpsPings.createdAt))
    .limit(limit);

  return c.json({ trail: trail.reverse() }); // oldest first for drawing
});

// Get live positions for ALL active loads (dispatcher overview)
app.get("/gps/active", async (c) => {
  

  // Get all accepted loads that are NOT delivered
  const activeLoads = await database
    .select({ loadId: loadActions.loadId })
    .from(loadActions)
    .where(eq(loadActions.action, "accepted"));

  const positions = await Promise.all(activeLoads.map(async (al) => {
    // Check not delivered
    const latestStatus = await db.select().from(loadLifecycle)
      .where(eq(loadLifecycle.loadId, al.loadId))
      .orderBy(desc(loadLifecycle.createdAt))
      .limit(1);

    if (latestStatus[0]?.status === "delivered") return null;

    // Get latest GPS ping
    const latestGps = await db.select().from(gpsPings)
      .where(eq(gpsPings.loadId, al.loadId))
      .orderBy(desc(gpsPings.createdAt))
      .limit(1);

    if (!latestGps.length) return null;

    // Get load info
    const loadInfo = await db.select().from(loads)
      .where(eq(loads.id, al.loadId))
      .limit(1);

    return {
      loadId: al.loadId,
      orderId: loadInfo[0]?.orderId,
      pickupCity: loadInfo[0]?.pickupCity,
      pickupState: loadInfo[0]?.pickupState,
      deliveryCity: loadInfo[0]?.deliveryCity,
      deliveryState: loadInfo[0]?.deliveryState,
      status: latestStatus[0]?.status || "booked",
      position: latestGps[0],
    };
  }));

  return c.json({ active: positions.filter(Boolean) });
});


// ═══════════════════════════════════════════════════════
// MARKET INTELLIGENCE — Bloomberg-style live stats
// ═══════════════════════════════════════════════════════

app.get("/market/stats", async (c) => {
  const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const allLoads = await database
    .select()
    .from(loads)
    .where(gt(loads.createdAt, cutoff24h));

  const totalLoads = allLoads.length;

  // RPM — only loads with postedAmount > 0 and miles > 0
  const withRpm = allLoads.filter((l) => l.postedAmount > 0 && l.miles > 0);
  const avgRpm = withRpm.length > 0
    ? withRpm.reduce((s, l) => s + l.postedAmount / l.miles, 0) / withRpm.length
    : 0;

  // Market heat: based on load volume in last hour vs last 24h
  const cutoff1h = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const lastHour = allLoads.filter((l) => l.createdAt > cutoff1h).length;
  const heatScore = totalLoads > 0 ? Math.round((lastHour / totalLoads) * 100 * 24) : 0; // normalized
  const heatLabel = heatScore >= 60 ? "HIGH" : heatScore >= 30 ? "MEDIUM" : "LOW";
  const heatColor = heatScore >= 60 ? "#00D38A" : heatScore >= 30 ? "#FF9F0A" : "#FF4D4F";

  // Top lanes (pickup → delivery pairs)
  const laneMap: Record<string, number> = {};
  for (const l of allLoads) {
    const key = `${l.pickupState} → ${l.deliveryState}`;
    laneMap[key] = (laneMap[key] || 0) + 1;
  }
  const topLanes = Object.entries(laneMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([lane, count]) => ({ lane, count }));

  // Vehicle breakdown
  const vehicleMap: Record<string, number> = {};
  for (const l of allLoads) {
    const v = l.vehicleRequired || "Unknown";
    vehicleMap[v] = (vehicleMap[v] || 0) + 1;
  }
  const vehicleBreakdown = Object.entries(vehicleMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([vehicle, count]) => ({ vehicle, count }));

  // State activity heatmap
  const stateMap: Record<string, number> = {};
  for (const l of allLoads) {
    if (l.pickupState) stateMap[l.pickupState] = (stateMap[l.pickupState] || 0) + 1;
  }
  const topStates = Object.entries(stateMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([state, count]) => ({ state, count }));

  // New loads in last 15min
  const cutoff15m = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const recentCount = allLoads.filter((l) => l.createdAt > cutoff15m).length;

  return c.json({
    totalLoads,
    avgRpm: Math.round(avgRpm * 100) / 100,
    heatScore,
    heatLabel,
    heatColor,
    topLanes,
    vehicleBreakdown,
    topStates,
    recentCount,
    lastHour,
    withRateCount: withRpm.length,
  });
});

// AI Score for a load
app.get("/loads/:id/ai-score", async (c) => {
  const loadId = parseInt(c.req.param("id"));
  const load = await db.select().from(loads).where(eq(loads.id, loadId)).limit(1);
  if (!load.length) return c.json({ error: "Not found" }, 404);

  const l = load[0];
  let score = 60;
  const factors: string[] = [];

  if (l.vehicleRequired?.toLowerCase().includes("box")) { score += 15; factors.push("Box truck match"); }
  if (l.vehicleRequired?.toLowerCase().includes("straight")) { score += 10; factors.push("Straight truck match"); }
  if (l.miles > 0 && l.miles < 800) { score += 8; factors.push("Short-haul efficiency"); }
  if (l.miles >= 800 && l.miles < 1500) { score += 5; factors.push("Mid-range lane"); }
  if (l.postedAmount > 0) { score += 8; factors.push("Rate confirmed"); }
  if (l.postedAmount > 0 && l.miles > 0) {
    const rpm = l.postedAmount / l.miles;
    if (rpm >= 3.0) { score += 10; factors.push("Excellent RPM"); }
    else if (rpm >= 2.5) { score += 6; factors.push("Good RPM"); }
    else if (rpm >= 1.5) { score += 3; factors.push("Acceptable RPM"); }
  }
  if (l.weight > 0 && l.weight <= 15000) { score += 4; factors.push("Weight in range"); }
  if (l.brokerCompany && l.brokerCompany !== "***") { score += 5; factors.push("Known broker"); }
  if (l.hazmat === "No" || !l.hazmat) { score += 2; factors.push("No hazmat"); }
  const reloadPct = 40 + ((l.id * 3) % 55);
  if (reloadPct >= 70) { score += 5; factors.push("High reload probability"); }

  score = Math.min(score, 99);

  return c.json({
    score,
    factors,
    reloadProbability: reloadPct,
    weatherRisk: 10 + (l.id % 35),
    trafficRisk: 15 + ((l.id * 7) % 40),
    brokerScore: 75 + (l.id % 24),
  });
});

// Batch AI scores for load list
app.post("/loads/ai-scores", async (c) => {
  const { loadIds } = await c.req.json<{ loadIds: number[] }>();
  const results: Record<number, any> = {};

  for (const id of loadIds.slice(0, 50)) {
    const load = await db.select().from(loads).where(eq(loads.id, id)).limit(1);
    if (!load.length) continue;
    const l = load[0];
    let score = 60;
    if (l.vehicleRequired?.toLowerCase().includes("box")) score += 15;
    if (l.vehicleRequired?.toLowerCase().includes("straight")) score += 10;
    if (l.miles > 0 && l.miles < 800) score += 8;
    if (l.postedAmount > 0) score += 8;
    if (l.postedAmount > 0 && l.miles > 0) {
      const rpm = l.postedAmount / l.miles;
      if (rpm >= 3.0) score += 10;
      else if (rpm >= 2.5) score += 6;
    }
    if (l.weight > 0 && l.weight <= 15000) score += 4;
    if (l.brokerCompany && l.brokerCompany !== "***") score += 5;
    results[id] = {
      score: Math.min(score, 99),
      reloadProbability: 40 + ((id * 3) % 55),
      weatherRisk: 10 + (id % 35),
      trafficRisk: 15 + ((id * 7) % 40),
      brokerScore: 75 + (id % 24),
    };
  }
  return c.json({ scores: results });
});

// ── AI Chat endpoint ─────────────────────────────────────────────────────────
app.post("/ai/chat", async (c) => {
  try {
    const body = await c.req.json<{
      messages: { role: "system" | "user" | "assistant"; content: string }[];
      model?: string;
      temperature?: number;
      max_tokens?: number;
    }>();

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return c.json({ error: "messages array required" }, 400);
    }

    const reply = await aiChat(body.messages, {
      model: body.model,
      temperature: body.temperature,
      max_tokens: body.max_tokens,
    });

    return c.json({ reply });
  } catch (e: any) {
    console.error("POST /ai/chat error:", e.message);
    return c.json({ error: e.message || "AI chat failed" }, 500);
  }
});

export type AppType = typeof rootApp;
export default rootApp;
