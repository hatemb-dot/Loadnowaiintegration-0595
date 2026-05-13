import { useState, useEffect, useCallback, useRef } from "react";
import {
  Shield, ShieldCheck, ShieldAlert, ShieldX, Search, ChevronDown,
  ChevronUp, Edit3, Save, X, Loader2, RefreshCw, AlertTriangle,
  CheckCircle, XCircle, Clock, Building2, Phone, Mail, Hash, Info,
  FileText, History, ExternalLink, Brain, Zap, TrendingUp, Activity,
  BarChart2, TriangleAlert, Sparkles, SortDesc, Eye, Package, Calendar,
  ArrowRight, MapPin, DollarSign, Truck
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Broker {
  id: number;
  mcNumber: string | null;
  dotNumber: string | null;
  legalName: string | null;
  dbaName: string | null;
  phone: string | null;
  email: string | null;
  operatingStatus: string | null;
  authorityStatus: string | null;
  hasBrokerAuthority: number;
  bondStatus: string | null;
  bondAmount: number | null;
  insuranceOnFile: number;
  creditScore: number | null;
  daysToPay: number | null;
  trustLevel: string;
  totalLoads: number;
  totalRevenue: number;
  notes: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
  // AI fields
  trustScore: number | null;
  activityScore: number | null;
  riskLevel: string | null;
  aiSummary: string | null;
  fraudFlags: string | null; // JSON string
  fraudProbability: number | null;
  weeklyLoads: number | null;
  monthlyLoads: number | null;
  avgRate: number | null;
  lastAnalyzedAt: string | null;
}

interface LoadRecord {
  id: number;
  orderId: string;
  pickupCity: string;
  pickupState: string;
  deliveryCity: string;
  deliveryState: string;
  pickupDate: string | null;
  postedAmount: number | null;
  loadType: string | null;
  createdAt: string;
  brokerStatus: string | null;
}

interface LoadCounts {
  total: number;
  weekly: number;
  monthly: number;
}

interface Stats {
  total: number;
  trusted: number;
  neutral: number;
  blacklisted: number;
  highRisk: number;
  analyzed: number;
}

const TRUST_CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode; border: string }> = {
  trusted: { label: "Trusted", color: "text-emerald-400", bg: "bg-emerald-500/20", icon: <ShieldCheck className="w-4 h-4" />, border: "border-emerald-500/30" },
  neutral: { label: "Neutral", color: "text-amber-400", bg: "bg-amber-500/20", icon: <Shield className="w-4 h-4" />, border: "border-amber-500/30" },
  blacklisted: { label: "Blacklisted", color: "text-red-400", bg: "bg-red-500/20", icon: <ShieldX className="w-4 h-4" />, border: "border-red-500/30" },
};

const RISK_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  low:      { label: "Low Risk",      color: "text-emerald-400", bg: "bg-emerald-500/20", border: "border-emerald-500/30" },
  medium:   { label: "Med Risk",      color: "text-amber-400",   bg: "bg-amber-500/20",   border: "border-amber-500/30"   },
  high:     { label: "High Risk",     color: "text-orange-400",  bg: "bg-orange-500/20",  border: "border-orange-500/30"  },
  critical: { label: "Critical Risk", color: "text-red-400",     bg: "bg-red-500/20",     border: "border-red-500/30"     },
};

function ScoreRing({ score, size = 44 }: { score: number; size?: number }) {
  const radius = (size - 8) / 2;
  const circ = 2 * Math.PI * radius;
  const fill = (score / 100) * circ;
  const color = score >= 75 ? "#34d399" : score >= 50 ? "#fbbf24" : score >= 30 ? "#f97316" : "#ef4444";
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" style={{ position: "absolute" }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={4} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={4}
          strokeDasharray={`${fill} ${circ - fill}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
      </svg>
      <span className="text-xs font-bold" style={{ color }}>{score}</span>
    </div>
  );
}

function ActivityBar({ score }: { score: number }) {
  const color = score >= 70 ? "#34d399" : score >= 40 ? "#fbbf24" : "#ef4444";
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden" style={{ width: 60 }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${score}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-mono" style={{ color }}>{Math.round(score)}</span>
    </div>
  );
}

function FraudFlags({ flagsJson }: { flagsJson: string | null }) {
  if (!flagsJson) return null;
  let flags: string[] = [];
  try { flags = JSON.parse(flagsJson); } catch { return null; }
  if (!flags.length) return null;
  return (
    <div className="mt-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
      <div className="flex items-center gap-1.5 mb-1">
        <TriangleAlert className="w-3 h-3 text-red-400" />
        <span className="text-xs font-semibold text-red-400">Fraud Flags</span>
      </div>
      <div className="space-y-0.5">
        {flags.map((f, i) => (
          <div key={i} className="text-xs text-red-300/80 flex items-start gap-1">
            <span className="mt-0.5 shrink-0">•</span>
            <span>{f}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Load Count Badge ────────────────────────────────────────────────────────

function LoadCountBadge({ total, weekly, monthly }: { total: number; weekly: number; monthly: number }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1 bg-white/5 rounded-lg px-2 py-1">
        <Package className="w-3 h-3 text-muted-foreground" />
        <span className="text-xs font-bold text-foreground">{total}</span>
        <span className="text-xs text-muted-foreground">total</span>
      </div>
      <div className="flex items-center gap-1 bg-blue-500/10 rounded-lg px-2 py-1">
        <Calendar className="w-3 h-3 text-blue-400" />
        <span className="text-xs font-bold text-blue-400">{monthly}</span>
        <span className="text-xs text-muted-foreground">/ mo</span>
      </div>
      <div className="flex items-center gap-1 bg-violet-500/10 rounded-lg px-2 py-1">
        <Zap className="w-3 h-3 text-violet-400" />
        <span className="text-xs font-bold text-violet-400">{weekly}</span>
        <span className="text-xs text-muted-foreground">/ wk</span>
      </div>
    </div>
  );
}

// ─── Broker Loads Panel ──────────────────────────────────────────────────────

function BrokerLoadsPanel({ brokerId, brokerName }: { brokerId: number; brokerName: string }) {
  const [loadsData, setLoadsData] = useState<{ loads: LoadRecord[]; counts: LoadCounts } | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  const fetchLoads = async () => {
    if (fetched) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/brokers/${brokerId}/loads`);
      const d = await r.json();
      setLoadsData(d);
      setFetched(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLoads(); }, []);

  const STATUS_COLOR: Record<string, string> = {
    low: "text-emerald-400", medium: "text-amber-400",
    high: "text-orange-400", critical: "text-red-400",
    trusted: "text-emerald-400", neutral: "text-amber-400", blacklisted: "text-red-400",
  };

  if (loading) return (
    <div className="flex justify-center py-4">
      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
    </div>
  );

  if (!loadsData || loadsData.loads.length === 0) return (
    <div className="text-center py-4">
      <p className="text-xs text-muted-foreground">No loads on record yet</p>
    </div>
  );

  return (
    <div className="space-y-2">
      {/* Count summary */}
      <LoadCountBadge
        total={loadsData.counts.total}
        weekly={loadsData.counts.weekly}
        monthly={loadsData.counts.monthly}
      />

      {/* Load list */}
      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
        {loadsData.loads.slice(0, 50).map(l => (
          <div key={l.id} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/8 transition-colors">
            <Truck className="w-3 h-3 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-medium text-foreground">
                  {l.pickupCity}, {l.pickupState}
                </span>
                <ArrowRight className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs font-medium text-foreground">
                  {l.deliveryCity}, {l.deliveryState}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">
                  {new Date(l.createdAt).toLocaleDateString()}
                </span>
                {l.loadType && (
                  <span className="text-xs text-muted-foreground">· {l.loadType}</span>
                )}
                {l.brokerStatus && (
                  <span className={`text-xs font-medium ${STATUS_COLOR[l.brokerStatus] || "text-muted-foreground"}`}>
                    · {l.brokerStatus}
                  </span>
                )}
              </div>
            </div>
            {l.postedAmount != null && (
              <span className="text-xs font-semibold text-emerald-400 shrink-0">
                ${l.postedAmount.toLocaleString()}
              </span>
            )}
          </div>
        ))}
        {loadsData.loads.length > 50 && (
          <p className="text-xs text-muted-foreground text-center pt-1">
            Showing 50 of {loadsData.loads.length} loads
          </p>
        )}
      </div>
    </div>
  );
}

function AnalyzeButton({ brokerId, onDone }: { brokerId: number; onDone: () => void }) {
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      await fetch(`/api/brokers/${brokerId}/analyze`, { method: "POST" });
      onDone();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      className="h-7 px-2 text-xs border-violet-500/30 text-violet-400 hover:bg-violet-500/10"
      onClick={handleAnalyze}
      disabled={loading}
    >
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Brain className="w-3 h-3 mr-1" />}
      {loading ? "Analyzing…" : "AI Analyze"}
    </Button>
  );
}

function BrokerRow({
  broker,
  onEdit,
  onViewHistory,
  onRefresh,
}: {
  broker: Broker;
  onEdit: (b: Broker) => void;
  onViewHistory: (b: Broker) => void;
  onRefresh: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showLoads, setShowLoads] = useState(false);
  const trust = TRUST_CONFIG[broker.trustLevel] || TRUST_CONFIG.neutral;
  const risk = broker.riskLevel ? RISK_CONFIG[broker.riskLevel] : null;
  const hasAI = broker.trustScore !== null && broker.trustScore !== undefined;
  const fraudProb = broker.fraudProbability ?? 0;
  const isFraudWarning = fraudProb >= 0.5;

  return (
    <div className={`gradient-card rounded-xl overflow-hidden transition-all duration-200 ${isFraudWarning ? "border border-red-500/30" : ""}`}>
      {/* Main row */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Trust icon */}
          <div className={`w-10 h-10 rounded-lg ${trust.bg} flex items-center justify-center ${trust.color} shrink-0`}>
            {trust.icon}
          </div>

          {/* Info block */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-foreground truncate">{broker.legalName || "Unknown"}</h3>
              {broker.dbaName && broker.dbaName !== broker.legalName && (
                <span className="text-xs text-muted-foreground">DBA: {broker.dbaName}</span>
              )}
              {isFraudWarning && (
                <span className="flex items-center gap-1 text-xs text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">
                  <TriangleAlert className="w-3 h-3" /> Fraud Risk
                </span>
              )}
            </div>

            {/* MC/DOT + load count row */}
            <div className="flex items-center gap-3 mt-0.5 flex-wrap">
              {broker.mcNumber && (
                <span className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                  <Hash className="w-3 h-3" />MC {broker.mcNumber}
                </span>
              )}
              {broker.dotNumber && (
                <span className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                  <Hash className="w-3 h-3" />DOT {broker.dotNumber}
                </span>
              )}
              {broker.daysToPay && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />{broker.daysToPay}d pay
                </span>
              )}
              {/* Load counts inline */}
              {(broker.totalLoads ?? 0) > 0 && (
                <button
                  onClick={e => { e.stopPropagation(); setExpanded(true); setShowLoads(true); }}
                  className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <Package className="w-3 h-3" />
                  <span className="font-semibold">{broker.totalLoads ?? 0}</span>
                  <span className="text-muted-foreground">loads</span>
                  {(broker.weeklyLoads ?? 0) > 0 && (
                    <span className="text-violet-400 font-medium">· {broker.weeklyLoads}/wk</span>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Right side: scores + badges */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            {/* Trust score ring */}
            {hasAI && <ScoreRing score={broker.trustScore!} />}

            {/* Risk badge */}
            {risk && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${risk.color} ${risk.bg} border ${risk.border}`}>
                {risk.label}
              </span>
            )}

            {/* Trust level badge */}
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${trust.color} ${trust.bg} border ${trust.border}`}>
              {trust.label}
            </span>

            {/* Expand toggle */}
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Activity score bar (always visible when available) */}
        {broker.activityScore !== null && broker.activityScore !== undefined && (
          <div className="mt-2 flex items-center gap-2">
            <Activity className="w-3 h-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Activity</span>
            <ActivityBar score={broker.activityScore} />
          </div>
        )}

        {/* AI Summary (always visible when available) */}
        {broker.aiSummary && (
          <div className="mt-2 flex items-start gap-1.5">
            <Sparkles className="w-3 h-3 text-violet-400 mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground leading-relaxed">{broker.aiSummary}</p>
          </div>
        )}
      </div>

      {/* Expanded section */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">

          {/* Tab bar */}
          <div className="flex gap-1 border-b border-white/5 pb-2">
            <button
              className={`text-xs px-3 py-1 rounded-lg transition-colors ${!showLoads ? "bg-white/10 text-foreground font-medium" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setShowLoads(false)}
            >
              Details
            </button>
            <button
              className={`text-xs px-3 py-1 rounded-lg transition-colors flex items-center gap-1 ${showLoads ? "bg-white/10 text-foreground font-medium" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setShowLoads(true)}
            >
              <Package className="w-3 h-3" />
              Loads
              {(broker.totalLoads ?? 0) > 0 && (
                <span className="bg-blue-500/20 text-blue-400 text-xs px-1.5 rounded-full">{broker.totalLoads}</span>
              )}
            </button>
          </div>

          {/* Loads panel */}
          {showLoads && (
            <BrokerLoadsPanel brokerId={broker.id} brokerName={broker.legalName || "Broker"} />
          )}

          {/* Details panel */}
          {!showLoads && (
          <>{/* Contact + status grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {broker.phone && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="w-3 h-3" />{broker.phone}
              </div>
            )}
            {broker.email && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Mail className="w-3 h-3" />{broker.email}
              </div>
            )}
            {broker.operatingStatus && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Shield className="w-3 h-3" />Op: {broker.operatingStatus}
              </div>
            )}
            {broker.authorityStatus && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheck className="w-3 h-3" />Auth: {broker.authorityStatus}
              </div>
            )}
            {broker.bondStatus && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <FileText className="w-3 h-3" />Bond: {broker.bondStatus}{broker.bondAmount ? ` ($${broker.bondAmount.toLocaleString()})` : ""}
              </div>
            )}
            {broker.creditScore !== null && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <BarChart2 className="w-3 h-3" />Credit: {broker.creditScore}/100
              </div>
            )}
            {broker.totalLoads > 0 && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <TrendingUp className="w-3 h-3" />{broker.totalLoads} loads
              </div>
            )}
            {broker.totalRevenue > 0 && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Zap className="w-3 h-3" />${broker.totalRevenue.toLocaleString()} rev
              </div>
            )}
          </div>

          {/* Fraud flags */}
          <FraudFlags flagsJson={broker.fraudFlags} />

          {/* Notes */}
          {broker.notes && (
            <div className="p-2 rounded-lg bg-white/5 text-xs text-muted-foreground">
              <Info className="w-3 h-3 inline mr-1" />{broker.notes}
            </div>
          )}

          {/* Last analyzed */}
          {broker.lastAnalyzedAt && (
            <p className="text-xs text-muted-foreground/60">
              AI analyzed {new Date(broker.lastAnalyzedAt).toLocaleDateString()}
            </p>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <AnalyzeButton brokerId={broker.id} onDone={onRefresh} />
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={() => onEdit(broker)}
            >
              <Edit3 className="w-3 h-3 mr-1" />Edit
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={() => onViewHistory(broker)}
            >
              <History className="w-3 h-3 mr-1" />History
            </Button>
          </div>
          </>)}
        </div>
      )}
    </div>
  );
}

// ─── Edit Modal ─────────────────────────────────────────────────────────────

function EditModal({ broker, onClose, onSave }: { broker: Broker; onClose: () => void; onSave: () => void }) {
  const [form, setForm] = useState({
    trustLevel: broker.trustLevel,
    creditScore: broker.creditScore?.toString() || "",
    daysToPay: broker.daysToPay?.toString() || "",
    notes: broker.notes || "",
    email: broker.email || "",
    phone: broker.phone || "",
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await fetch(`/api/brokers/${broker.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trustLevel: form.trustLevel,
          creditScore: form.creditScore ? parseInt(form.creditScore) : null,
          daysToPay: form.daysToPay ? parseInt(form.daysToPay) : null,
          notes: form.notes,
          email: form.email,
          phone: form.phone,
        }),
      });
      onSave();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="gradient-card rounded-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Edit Broker</h3>
          <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground" /></button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs text-muted-foreground mb-1 block">Trust Level</label>
            <select
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground"
              value={form.trustLevel}
              onChange={e => setForm(f => ({ ...f, trustLevel: e.target.value }))}
            >
              <option value="trusted">Trusted</option>
              <option value="neutral">Neutral</option>
              <option value="blacklisted">Blacklisted</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Credit Score (0-100)</label>
            <Input value={form.creditScore} onChange={e => setForm(f => ({ ...f, creditScore: e.target.value }))} placeholder="85" className="h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Days to Pay</label>
            <Input value={form.daysToPay} onChange={e => setForm(f => ({ ...f, daysToPay: e.target.value }))} placeholder="14" className="h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Phone</label>
            <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="555-0100" className="h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Email</label>
            <Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="ops@broker.com" className="h-9 text-sm" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-muted-foreground mb-1 block">Notes</label>
            <textarea
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground resize-none"
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Internal notes…"
            />
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Save className="w-3 h-3 mr-1" />}
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── History Modal ───────────────────────────────────────────────────────────

function HistoryModal({ broker, onClose }: { broker: Broker; onClose: () => void }) {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/broker-checks?brokerId=${broker.id}`)
      .then(r => r.json())
      .then(d => { setRecords(d.checks || []); setLoading(false); });
  }, [broker.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="gradient-card rounded-2xl w-full max-w-lg max-h-[80vh] flex flex-col p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">Check History — {broker.legalName}</h3>
          <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground" /></button>
        </div>
        <div className="overflow-y-auto flex-1 space-y-2 pr-1">
          {loading && <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>}
          {!loading && !records.length && <p className="text-xs text-muted-foreground text-center py-8">No history yet</p>}
          {records.map(r => (
            <div key={r.id} className="p-3 rounded-lg bg-white/5 space-y-1">
              <div className="flex items-center gap-2">
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${r.result === "pass" ? "bg-emerald-500/20 text-emerald-400" : r.result === "fail" ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400"}`}>
                  {r.result}
                </span>
                <span className="text-xs text-muted-foreground">{r.checkType}</span>
                <span className="ml-auto text-xs text-muted-foreground/60">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
              {r.details && <p className="text-xs text-muted-foreground">{r.details}</p>}
              {r.overrideReason && <p className="text-xs text-amber-400">Override: {r.overrideReason}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Add Broker Modal ────────────────────────────────────────────────────────

function AddBrokerModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [step, setStep] = useState<"form" | "verifying" | "result">("form");
  const [form, setForm] = useState({ mcNumber: "", dotNumber: "", companyName: "" });
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [noApiKey, setNoApiKey] = useState(false);

  const verify = async () => {
    setStep("verifying");
    try {
      const r = await fetch("/api/broker/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      setVerifyResult(d.result);
      setNoApiKey(d.noApiKey);
      setStep("result");
    } catch {
      setStep("form");
    }
  };

  const save = async () => {
    setSaving(true);
    const vr = verifyResult;
    try {
      await fetch("/api/brokers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mcNumber: form.mcNumber || vr?.mcNumber || null,
          dotNumber: form.dotNumber || vr?.dotNumber || null,
          legalName: vr?.legalName || form.companyName || null,
          dbaName: vr?.dbaName || null,
          phone: vr?.phone || null,
          email: vr?.email || null,
          operatingStatus: vr?.step1_operating?.operatingStatus || null,
          authorityStatus: vr?.step2_authority?.authorityStatus || null,
          hasBrokerAuthority: vr?.step2_authority?.hasBrokerAuthority ? 1 : 0,
          bondStatus: vr?.step3_insurance?.bondStatus || null,
          bondAmount: vr?.step3_insurance?.bondAmount || null,
          insuranceOnFile: vr?.step3_insurance?.insuranceOnFile ? 1 : 0,
          trustLevel: vr?.overallResult === "pass" ? "trusted" : vr?.overallResult === "fail" ? "blacklisted" : "neutral",
          rawFmcsaData: JSON.stringify(vr),
        }),
      });
      onAdded();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const statusIcon = (s: string) => {
    if (s === "pass") return <CheckCircle className="w-4 h-4 text-emerald-400" />;
    if (s === "fail") return <XCircle className="w-4 h-4 text-red-400" />;
    return <AlertTriangle className="w-4 h-4 text-amber-400" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="gradient-card rounded-2xl w-full max-w-md p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Add Broker</h3>
          <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground" /></button>
        </div>

        {step === "form" && (
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">MC Number</label>
              <Input value={form.mcNumber} onChange={e => setForm(f => ({ ...f, mcNumber: e.target.value }))} placeholder="MC-123456" className="h-9 text-sm" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">DOT Number</label>
              <Input value={form.dotNumber} onChange={e => setForm(f => ({ ...f, dotNumber: e.target.value }))} placeholder="1234567" className="h-9 text-sm" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Company Name</label>
              <Input value={form.companyName} onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))} placeholder="Acme Freight LLC" className="h-9 text-sm" />
            </div>
            <Button className="w-full" onClick={verify} disabled={!form.mcNumber && !form.dotNumber && !form.companyName}>
              Verify with FMCSA
            </Button>
          </div>
        )}

        {step === "verifying" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Checking FMCSA database…</p>
          </div>
        )}

        {step === "result" && verifyResult && (
          <div className="space-y-3">
            {noApiKey && (
              <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400">
                FMCSA API key not configured — results are estimates only.
              </div>
            )}

            <div className="p-3 rounded-xl bg-white/5 space-y-2">
              <p className="text-sm font-semibold">{verifyResult.legalName || form.companyName || "Unknown"}</p>
              {[
                { label: "Operating", s: verifyResult.step1_operating?.status, detail: verifyResult.step1_operating?.detail },
                { label: "Authority", s: verifyResult.step2_authority?.status, detail: verifyResult.step2_authority?.detail },
                { label: "Insurance", s: verifyResult.step3_insurance?.status, detail: verifyResult.step3_insurance?.detail },
                { label: "Safety", s: verifyResult.step4_safety?.status, detail: verifyResult.step4_safety?.detail },
              ].map(row => (
                <div key={row.label} className="flex items-center gap-2">
                  {statusIcon(row.s)}
                  <span className="text-xs font-medium text-foreground w-16">{row.label}</span>
                  <span className="text-xs text-muted-foreground">{row.detail}</span>
                </div>
              ))}
            </div>

            {verifyResult.redFlags?.length > 0 && (
              <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                {verifyResult.redFlags.map((f: string, i: number) => (
                  <p key={i} className="text-xs text-red-400">• {f}</p>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setStep("form")}>Back</Button>
              <Button size="sm" className="flex-1" onClick={save} disabled={saving}>
                {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Save className="w-3 h-3 mr-1" />}
                Save Broker
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

const SORT_OPTIONS = [
  { value: "updated",        label: "Recently Updated" },
  { value: "trust_score",    label: "Highest AI Trust Score" },
  { value: "activity_score", label: "Most Active" },
  { value: "days_to_pay",    label: "Fastest Pay" },
  { value: "weekly_loads",   label: "Most Loads" },
];

export default function BrokerDatabase() {
  const [brokerList, setBrokerList] = useState<Broker[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, trusted: 0, neutral: 0, blacklisted: 0, highRisk: 0, analyzed: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [trustFilter, setTrustFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
  const [sort, setSort] = useState("updated");
  const [editBroker, setEditBroker] = useState<Broker | null>(null);
  const [historyBroker, setHistoryBroker] = useState<Broker | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [analyzingAll, setAnalyzingAll] = useState(false);
  const searchTimeout = useRef<any>(null);

  const fetchBrokers = useCallback(async (q?: string, trust?: string, risk?: string, s?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if ((q ?? search)) params.set("search", q ?? search);
      if ((trust ?? trustFilter) !== "all") params.set("trustLevel", trust ?? trustFilter);
      if ((risk ?? riskFilter) !== "all") params.set("riskLevel", risk ?? riskFilter);
      if (s ?? sort) params.set("sort", s ?? sort);
      const r = await fetch(`/api/brokers?${params}`);
      const d = await r.json();
      setBrokerList(d.brokers || []);
      setStats(d.stats || { total: 0, trusted: 0, neutral: 0, blacklisted: 0, highRisk: 0, analyzed: 0 });
    } finally {
      setLoading(false);
    }
  }, [search, trustFilter, riskFilter, sort]);

  useEffect(() => { fetchBrokers(); }, []);

  const handleSearch = (v: string) => {
    setSearch(v);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => fetchBrokers(v, undefined, undefined, undefined), 350);
  };

  const handleTrustFilter = (v: string) => {
    setTrustFilter(v);
    fetchBrokers(undefined, v, undefined, undefined);
  };

  const handleRiskFilter = (v: string) => {
    setRiskFilter(v);
    fetchBrokers(undefined, undefined, v, undefined);
  };

  const handleSort = (v: string) => {
    setSort(v);
    fetchBrokers(undefined, undefined, undefined, v);
  };

  const analyzeAll = async () => {
    setAnalyzingAll(true);
    // Analyze unanalyzed brokers one by one (throttled)
    const unanalyzed = brokerList.filter(b => b.trustScore === null || b.trustScore === undefined);
    for (const b of unanalyzed.slice(0, 10)) {
      await fetch(`/api/brokers/${b.id}/analyze`, { method: "POST" });
    }
    await fetchBrokers();
    setAnalyzingAll(false);
  };

  const unanalyzedCount = brokerList.filter(b => b.trustScore === null || b.trustScore === undefined).length;

  return (
    <div className="min-h-screen bg-background px-4 py-6 pb-24 space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Brain className="w-5 h-5 text-violet-400" />
            Broker Intelligence
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">AI-powered risk scoring & verification</p>
        </div>
        <div className="flex items-center gap-2">
          {unanalyzedCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="text-xs border-violet-500/30 text-violet-400 hover:bg-violet-500/10"
              onClick={analyzeAll}
              disabled={analyzingAll}
            >
              {analyzingAll ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
              {analyzingAll ? "Analyzing…" : `Analyze All (${unanalyzedCount})`}
            </Button>
          )}
          <Button size="sm" onClick={() => setShowAdd(true)} className="text-xs">
            + Add Broker
          </Button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {[
          { label: "Total",      value: stats.total,      color: "text-foreground" },
          { label: "Trusted",    value: stats.trusted,    color: "text-emerald-400" },
          { label: "Neutral",    value: stats.neutral,    color: "text-amber-400" },
          { label: "Blacklisted",value: stats.blacklisted,color: "text-red-400" },
          { label: "High Risk",  value: stats.highRisk,   color: "text-orange-400" },
          { label: "AI Analyzed",value: stats.analyzed,   color: "text-violet-400" },
        ].map(s => (
          <div key={s.label} className="gradient-card rounded-xl p-3 text-center">
            <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search + filters */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9 h-9 text-sm"
            placeholder="Search by name, MC#, DOT#…"
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Trust filter */}
          <select
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-foreground"
            value={trustFilter}
            onChange={e => handleTrustFilter(e.target.value)}
          >
            <option value="all">All Trust Levels</option>
            <option value="trusted">Trusted</option>
            <option value="neutral">Neutral</option>
            <option value="blacklisted">Blacklisted</option>
          </select>

          {/* Risk filter */}
          <select
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-foreground"
            value={riskFilter}
            onChange={e => handleRiskFilter(e.target.value)}
          >
            <option value="all">All Risk Levels</option>
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
            <option value="critical">Critical Risk</option>
          </select>

          {/* Sort */}
          <div className="flex items-center gap-1.5 ml-auto">
            <SortDesc className="w-3.5 h-3.5 text-muted-foreground" />
            <select
              className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-foreground"
              value={sort}
              onChange={e => handleSort(e.target.value)}
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          <Button size="sm" variant="outline" className="h-7 px-2 text-xs ml-1" onClick={() => fetchBrokers()}>
            <RefreshCw className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : brokerList.length === 0 ? (
        <div className="text-center py-16 space-y-2">
          <Building2 className="w-10 h-10 text-muted-foreground/30 mx-auto" />
          <p className="text-sm text-muted-foreground">No brokers found</p>
          <Button size="sm" variant="outline" onClick={() => setShowAdd(true)}>Add your first broker</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {brokerList.map(b => (
            <BrokerRow
              key={b.id}
              broker={b}
              onEdit={setEditBroker}
              onViewHistory={setHistoryBroker}
              onRefresh={fetchBrokers}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {editBroker && (
        <EditModal broker={editBroker} onClose={() => setEditBroker(null)} onSave={fetchBrokers} />
      )}
      {historyBroker && (
        <HistoryModal broker={historyBroker} onClose={() => setHistoryBroker(null)} />
      )}
      {showAdd && (
        <AddBrokerModal onClose={() => setShowAdd(false)} onAdded={fetchBrokers} />
      )}
    </div>
  );
}
