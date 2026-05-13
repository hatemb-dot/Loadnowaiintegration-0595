import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// Re-export auth schema tables for drizzle-kit to pick up
export * from "./auth-schema";

export const loads = sqliteTable("loads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  emailId: text("email_id").notNull().unique(), // unique source ID to avoid duplicates
  orderId: text("order_id").notNull(), // order/reference number e.g. "282188"
  
  // Route
  pickupCity: text("pickup_city").notNull(),
  pickupState: text("pickup_state").notNull(),
  pickupZip: text("pickup_zip"),
  pickupDate: text("pickup_date"),
  deliveryCity: text("delivery_city").notNull(),
  deliveryState: text("delivery_state").notNull(),
  deliveryZip: text("delivery_zip"),
  deliveryDate: text("delivery_date"),
  
  // Load details
  stops: integer("stops"),
  miles: integer("miles"),
  loadType: text("load_type"), // "Expedited Load", "Sprinter", etc.
  vehicleRequired: text("vehicle_required"), // "LARGE STRAIGHT", "CARGO VAN", etc.
  pieces: integer("pieces"),
  weight: integer("weight"), // in lbs
  dimensions: text("dimensions"), // "74L x 33W x 48H"
  stackable: text("stackable"), // "Yes" / "No"
  dockLevel: text("dock_level"),
  hazmat: text("hazmat"),
  notes: text("notes"),
  
  // Pricing
  postedAmount: real("posted_amount"),
  
  // Broker
  brokerName: text("broker_name"),
  brokerCompany: text("broker_company"),
  brokerPhone: text("broker_phone"),
  brokerEmail: text("broker_email"),
  
  // Timestamps
  postedAt: text("posted_at"),
  expiresAt: text("expires_at"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  
  // Map image
  mapImageUrl: text("map_image_url"),
  
  // Subject line (for search)
  subject: text("subject"),

  // Broker link
  brokerId: integer("broker_id"),      // FK → brokers.id (resolved at ingest time)
  brokerStatus: text("broker_status"), // snapshot of broker risk level at time of load
});

export const loadActions = sqliteTable("load_actions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  loadId: integer("load_id").notNull(),
  action: text("action").notNull(), // "accepted" | "countered"
  counterAmount: real("counter_amount"), // only for countered
  notes: text("notes"),
  status: text("status").notNull().$defaultFn(() => "pending"), // "pending" | "confirmed" | "rejected"
  // Full load snapshot — stored at time of accept/counter so data is never lost even after 24h cleanup
  loadSnapshot: text("load_snapshot"), // JSON stringified load object
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Load lifecycle — tracks the journey of each accepted load
// Statuses: booked → en_route_pickup → at_pickup → loaded → in_transit → at_delivery → delivered
export const loadLifecycle = sqliteTable("load_lifecycle", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  loadId: integer("load_id").notNull(),
  status: text("status").notNull(), // booked | en_route_pickup | at_pickup | loaded | in_transit | at_delivery | delivered
  gpsLat: real("gps_lat"),
  gpsLng: real("gps_lng"),
  notes: text("notes"),
  detentionMinutes: integer("detention_minutes"), // calculated on-site time
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Documents — BOL, POD, rate confirmations
export const documents = sqliteTable("documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  loadId: integer("load_id").notNull(),
  type: text("type").notNull(), // "bol" | "pod" | "rate_confirmation" | "photo" | "invoice"
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(), // public URL after upload
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// ═══════════════════════════════════════════════════════
// PHASE 2 TABLES
// ═══════════════════════════════════════════════════════

// Trucks — fleet vehicles
export const trucks = sqliteTable("trucks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), // "Unit 101"
  type: text("type").notNull(), // "DRY VAN", "REEFER", "FLATBED", "BOX TRUCK", "CARGO VAN", "LARGE STRAIGHT"
  plate: text("plate"),
  vin: text("vin"),
  year: integer("year"),
  make: text("make"),
  model: text("model"),
  status: text("status").notNull().$defaultFn(() => "available"), // "available" | "in_use" | "maintenance" | "inactive"
  assignedDriverId: integer("assigned_driver_id"),
  maxWeight: integer("max_weight"), // lbs
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Drivers
export const drivers = sqliteTable("drivers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  cdlNumber: text("cdl_number"),
  cdlState: text("cdl_state"),
  cdlExpiry: text("cdl_expiry"),
  status: text("status").notNull().$defaultFn(() => "active"), // "active" | "inactive" | "on_leave"
  hireDate: text("hire_date"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Team members — users/staff with roles
export const teamMembers = sqliteTable("team_members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  role: text("role").notNull(), // "Fleet Owner" | "Dispatcher" | "Driver" | "Admin"
  phone: text("phone"),
  avatar: text("avatar"), // initials like "AA"
  color: text("color"), // avatar bg color
  status: text("status").notNull().$defaultFn(() => "active"), // "active" | "invited" | "inactive"
  lastActive: text("last_active"),
  verified: integer("verified").$defaultFn(() => 0), // 0 or 1
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Rate rules — auto-accept/decline conditions
export const rateRules = sqliteTable("rate_rules", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), // "Minimum per mile"
  type: text("type").notNull(), // "min_rate" | "max_deadhead" | "preferred_lane" | "auto_decline" | "auto_accept"
  vehicleType: text("vehicle_type"), // null = all
  originState: text("origin_state"),
  destState: text("dest_state"),
  minRate: real("min_rate"), // $/mile
  maxDeadhead: integer("max_deadhead"), // miles
  minMiles: integer("min_miles"),
  maxMiles: integer("max_miles"),
  enabled: integer("enabled").notNull().$defaultFn(() => 1), // 0 or 1
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Expenses — fuel, tolls, repairs, etc.
export const expenses = sqliteTable("expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: text("type").notNull(), // "fuel" | "toll" | "repair" | "insurance" | "permit" | "other"
  amount: real("amount").notNull(),
  description: text("description"),
  location: text("location"),
  gallons: real("gallons"), // fuel only
  pricePerGallon: real("price_per_gallon"), // fuel only
  odometer: integer("odometer"),
  truckId: integer("truck_id"),
  driverId: integer("driver_id"),
  loadId: integer("load_id"),
  receiptUrl: text("receipt_url"),
  date: text("date").notNull(), // YYYY-MM-DD
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Compliance items — IFTA, IRP, UCR, insurance, permits
export const complianceItems = sqliteTable("compliance_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), // "IFTA Filing Q1 2026"
  category: text("category").notNull(), // "ifta" | "irp" | "ucr" | "insurance" | "permit" | "dot"
  status: text("status").notNull().$defaultFn(() => "current"), // "current" | "due_soon" | "overdue" | "expired"
  dueDate: text("due_date"),
  completedDate: text("completed_date"),
  notes: text("notes"),
  documentUrl: text("document_url"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Settlements — payment records for completed loads
export const settlements = sqliteTable("settlements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  loadId: integer("load_id"),
  grossAmount: real("gross_amount").notNull(),
  fuelDeduction: real("fuel_deduction").$defaultFn(() => 0),
  tollDeduction: real("toll_deduction").$defaultFn(() => 0),
  factoringFee: real("factoring_fee").$defaultFn(() => 0),
  otherDeduction: real("other_deduction").$defaultFn(() => 0),
  netAmount: real("net_amount").notNull(),
  status: text("status").notNull().$defaultFn(() => "pending"), // "pending" | "processing" | "paid" | "factored"
  paidDate: text("paid_date"),
  invoiceNumber: text("invoice_number"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Incidents — accident, delay, damage reports
export const incidents = sqliteTable("incidents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  loadId: integer("load_id"),
  driverId: integer("driver_id"),
  truckId: integer("truck_id"),
  type: text("type").notNull(), // "delay" | "mechanical" | "damage" | "accident" | "weather" | "other"
  severity: text("severity").notNull(), // "low" | "medium" | "high" | "critical"
  title: text("title").notNull(),
  description: text("description"),
  location: text("location"),
  status: text("status").notNull().$defaultFn(() => "open"), // "open" | "investigating" | "resolved" | "closed"
  resolvedAt: text("resolved_at"),
  resolvedNotes: text("resolved_notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Verification logs — driver identity checks
export const verificationLogs = sqliteTable("verification_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  driverId: integer("driver_id").notNull(),
  method: text("method").notNull(), // "face_id" | "document" | "manual"
  status: text("status").notNull(), // "verified" | "failed" | "pending"
  verifiedAt: text("verified_at"),
  expiresAt: text("expires_at"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Settings — key-value config store
export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  category: text("category").notNull(), // "profile" | "notifications" | "company" | "integrations"
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// ═══════════════════════════════════════════════════════
// BROKER VERIFICATION SYSTEM
// ═══════════════════════════════════════════════════════

// Brokers — verified broker database with trust levels
export const brokers = sqliteTable("brokers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  mcNumber: text("mc_number"),
  dotNumber: text("dot_number"),
  legalName: text("legal_name"),
  dbaName: text("dba_name"),
  phone: text("phone"),
  email: text("email"),
  // FMCSA verification data
  operatingStatus: text("operating_status"), // "ACTIVE" | "INACTIVE" | "OUT OF SERVICE" | "NOT AUTHORIZED"
  authorityStatus: text("authority_status"), // "AUTHORIZED" | "NOT AUTHORIZED" | "REVOKED" | "PENDING"
  hasBrokerAuthority: integer("has_broker_authority").$defaultFn(() => 0), // 0 or 1
  bondStatus: text("bond_status"), // "ACTIVE" | "INACTIVE" | "UNKNOWN"
  bondAmount: real("bond_amount"),
  insuranceOnFile: integer("insurance_on_file").$defaultFn(() => 0), // 0 or 1
  // Rating & payment
  creditScore: integer("credit_score"), // 0-100
  daysToPay: integer("days_to_pay"),
  // Trust level
  trustLevel: text("trust_level").notNull().$defaultFn(() => "neutral"), // "trusted" | "neutral" | "blacklisted"
  // Usage tracking
  totalLoads: integer("total_loads").$defaultFn(() => 0),
  totalRevenue: real("total_revenue").$defaultFn(() => 0),
  // Metadata
  notes: text("notes"),
  lastCheckedAt: text("last_checked_at"),
  rawFmcsaData: text("raw_fmcsa_data"), // JSON blob
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
  // AI Intelligence
  trustScore: integer("trust_score"),         // 0-100 AI computed
  activityScore: real("activity_score"),       // 0-100 formula computed
  riskLevel: text("risk_level"),               // "low" | "medium" | "high" | "critical"
  aiSummary: text("ai_summary"),               // AI-generated broker summary
  fraudFlags: text("fraud_flags"),             // JSON array of flag strings
  fraudProbability: real("fraud_probability"), // 0.0-1.0
  weeklyLoads: integer("weekly_loads"),
  monthlyLoads: integer("monthly_loads"),
  avgRate: real("avg_rate"),
  lastAnalyzedAt: text("last_analyzed_at"),
});

// Broker checks — audit trail of every verification
export const brokerChecks = sqliteTable("broker_checks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  brokerId: integer("broker_id"),
  loadId: integer("load_id"),
  checkType: text("check_type").notNull(), // "fmcsa_lookup" | "manual_review" | "override"
  result: text("result").notNull(), // "pass" | "fail" | "warning"
  details: text("details"), // JSON: { fmcsaStatus, authority, bond, creditScore, flags[] }
  overrideReason: text("override_reason"),
  checkedBy: text("checked_by"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// ═══════════════════════════════════════════════════════
// LIVE GPS TRACKING — high-frequency pings
// ═══════════════════════════════════════════════════════

export const gpsPings = sqliteTable("gps_pings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  loadId: integer("load_id").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  speed: real("speed"), // mph
  heading: real("heading"), // degrees 0-360
  accuracy: real("accuracy"), // meters
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});
