import { useState, useEffect, useCallback, useRef } from "react";
import { Search, Filter, CheckCircle, AlertTriangle, Clock, RefreshCw, Mail, Loader2, Zap, MapPin, X, DollarSign, Navigation, Crosshair, Locate, Phone, AtSign, Fuel, TrendingUp, Timer, ShieldAlert, Activity, CloudRain, Construction, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { findCityByName, getDistanceMiles, lookupCity } from "@/lib/city-coords";
import BrokerCheck from "@/components/broker-check";

interface Load {
  id: number;
  emailId: string;
  orderId: string;
  subject: string;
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
  createdAt: string;
  mapImageUrl: string;
}

interface LoadAction {
  loadId: number;
  action: "accepted" | "countered";
  counterAmount?: number;
  status: string;
}

interface AIScore {
  score: number;
  reloadProbability: number;
  weatherRisk: number;
  trafficRisk: number;
  brokerScore: number;
}

interface MarketStats {
  totalLoads: number;
  avgRpm: number;
  heatLabel: string;
  heatColor: string;
  heatScore: number;
}

// ═══════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════

const FUEL_COST_PER_MILE = 0.65; // avg diesel cost/mi for trucks
const AVG_MPG = 6.5;

function getMatchScore(load: Load): number {
  let score = 60;
  if (load.vehicleRequired?.toLowerCase().includes("box")) score += 15;
  if (load.vehicleRequired?.toLowerCase().includes("straight")) score += 10;
  if (load.vehicleRequired?.toLowerCase().includes("van")) score += 5;
  if (load.miles > 0 && load.miles < 1500) score += 10;
  if (load.postedAmount > 0) score += 10;
  if (load.weight > 0 && load.weight <= 15000) score += 5;
  if (load.brokerCompany && load.brokerCompany !== "***") score += 5;
  return Math.min(score, 99);
}

function getMatchLabel(score: number): string {
  if (score >= 85) return "Good";
  if (score >= 70) return "Fair";
  return "Low";
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return "Just now";
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 0) return "Just now";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function parseExpiresAt(expiresAt: string, createdAt: string): number {
  // Try to parse the real expiresAt from DB (e.g. "05/12/26 16:42 EST")
  if (expiresAt) {
    // Normalize EST/CST/PST etc to offset
    const normalized = expiresAt
      .replace(/\bEST\b/g, "-0500").replace(/\bEDT\b/g, "-0400")
      .replace(/\bCST\b/g, "-0600").replace(/\bCDT\b/g, "-0500")
      .replace(/\bMST\b/g, "-0700").replace(/\bMDT\b/g, "-0600")
      .replace(/\bPST\b/g, "-0800").replace(/\bPDT\b/g, "-0700");
    const d = new Date(normalized);
    if (!isNaN(d.getTime())) return d.getTime();
  }
  // Fallback: createdAt + 24h
  return new Date(createdAt).getTime() + 24 * 60 * 60 * 1000;
}

function expiresIn(createdAt: string, expiresAt?: string): { text: string; urgent: boolean; expired: boolean } {
  if (!createdAt) return { text: "", urgent: false, expired: false };
  const expiry = parseExpiresAt(expiresAt || "", createdAt);
  const remaining = expiry - Date.now();
  if (remaining <= 0) return { text: "Expired", urgent: true, expired: true };
  const hours = Math.floor(remaining / 3600000);
  const mins = Math.floor((remaining % 3600000) / 60000);
  if (hours > 6) return { text: `${hours}h left`, urgent: false, expired: false };
  if (hours > 0) return { text: `${hours}h ${mins}m left`, urgent: true, expired: false };
  return { text: `${mins}m left`, urgent: true, expired: false };
}

function calcProfit(load: Load, deadheadMiles: number | null) {
  const dh = deadheadMiles ?? 0;
  const totalMiles = (load.miles || 0) + dh;
  const fuelCost = totalMiles * FUEL_COST_PER_MILE;
  const grossPay = load.postedAmount || 0;
  const netProfit = grossPay - fuelCost;
  const realRatePerMile = totalMiles > 0 ? grossPay / totalMiles : 0;
  return { totalMiles, fuelCost, netProfit, realRatePerMile };
}

// ═══════════════════════════════════════════════════════
// MODALS
// ═══════════════════════════════════════════════════════

function AcceptModal({ load, onConfirm, onClose }: { load: Load; onConfirm: () => void; onClose: () => void }) {
  const [submitting, setSubmitting] = useState(false);

  const handleAccept = async () => {
    setSubmitting(true);
    try {
      const resp = await fetch(`/api/loads/${load.id}/accept`, { method: "POST" });
      const data = await resp.json();
      if (resp.ok) { onConfirm(); } else { alert(data.error || "Failed to accept load"); }
    } catch { alert("Network error"); } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="gradient-card rounded-xl p-6 w-full max-w-md mx-4 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">Accept Load</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="text-sm text-foreground">{load.pickupCity}, {load.pickupState}</span>
            <span className="flex-1 h-0.5 bg-gradient-to-r from-emerald-400 to-purple-400 rounded" />
            <div className="w-2.5 h-2.5 rounded-full bg-purple-400" />
            <span className="text-sm text-foreground">{load.deliveryCity}, {load.deliveryState}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="gradient-stat-1 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Amount</p>
              <p className="text-xl font-bold text-foreground">${load.postedAmount?.toLocaleString() || "0"}</p>
            </div>
            <div className="gradient-stat-2 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Miles</p>
              <p className="text-xl font-bold text-foreground">{load.miles?.toLocaleString() || "0"}</p>
            </div>
          </div>
          <div className="gradient-alert rounded-lg p-3">
            <p className="text-sm text-foreground">By accepting, this load moves to <strong>My Loads</strong> where you can track pickup, transit, and delivery.</p>
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Button variant="outline" className="flex-1 border-border" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 gradient-button text-white gap-2" onClick={handleAccept} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            {submitting ? "Accepting..." : "Confirm Accept"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function CounterModal({ load, onConfirm, onClose }: { load: Load; onConfirm: () => void; onClose: () => void }) {
  const [amount, setAmount] = useState(load.postedAmount > 0 ? Math.round(load.postedAmount * 1.15).toString() : "");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCounter = async () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) { alert("Please enter a valid counter amount"); return; }
    setSubmitting(true);
    try {
      const resp = await fetch(`/api/loads/${load.id}/counter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numAmount, notes: notes || undefined }),
      });
      const data = await resp.json();
      if (resp.ok) { onConfirm(); } else { alert(data.error || "Failed to send counter offer"); }
    } catch { alert("Network error"); } finally { setSubmitting(false); }
  };

  const ratePerMile = amount && load.miles > 0 ? `$${(parseFloat(amount) / load.miles).toFixed(2)}/mi` : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="gradient-card rounded-xl p-6 w-full max-w-md mx-4 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">Counter Offer</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="text-sm text-foreground">{load.pickupCity}, {load.pickupState}</span>
            <span className="flex-1 h-0.5 bg-gradient-to-r from-emerald-400 to-purple-400 rounded" />
            <div className="w-2.5 h-2.5 rounded-full bg-purple-400" />
            <span className="text-sm text-foreground">{load.deliveryCity}, {load.deliveryState}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="gradient-stat-1 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Original</p>
              <p className="text-lg font-bold text-foreground">${load.postedAmount?.toLocaleString() || "0"}</p>
            </div>
            <div className="gradient-stat-2 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Rate/Mile</p>
              <p className="text-lg font-bold text-foreground">
                {load.miles > 0 && load.postedAmount > 0 ? `$${(load.postedAmount / load.miles).toFixed(2)}` : "—"}
              </p>
            </div>
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Your Counter Amount ($)</label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input type="number" placeholder="Enter your price..." className="pl-9 bg-secondary border-border text-lg font-semibold" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            {ratePerMile && <p className="text-xs text-primary mt-1">New rate: {ratePerMile}</p>}
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Notes (optional)</label>
            <textarea className="w-full h-20 rounded-lg bg-secondary border border-border text-sm text-foreground p-3 resize-none focus:outline-none focus:ring-1 focus:ring-primary" placeholder="Any additional notes for the broker..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Button variant="outline" className="flex-1 border-border" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 bg-amber-500 hover:bg-amber-600 text-white gap-2" onClick={handleCounter} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <DollarSign className="w-4 h-4" />}
            {submitting ? "Sending..." : "Send Counter"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// LOAD CARD — with deadhead, profit, expiry, click-to-call
// ═══════════════════════════════════════════════════════

function LoadCard({ load, isNew, action, onAccept, onCounter, deadheadMiles, aiScore }: {
  load: Load;
  isNew?: boolean;
  action?: LoadAction;
  onAccept: () => void;
  onCounter: () => void;
  deadheadMiles: number | null;
  aiScore?: AIScore;
}) {
  const score = getMatchScore(load);
  const scoreLabel = getMatchLabel(score);
  const expiry = expiresIn(load.createdAt, load.expiresAt);
  const profit = calcProfit(load, deadheadMiles);
  const loadedRatePerMile = load.miles > 0 && load.postedAmount > 0 ? (load.postedAmount / load.miles) : 0;
  const [brokerVerified, setBrokerVerified] = useState<"pass" | "fail" | "warning" | null>(null);
  const [brokerBlocked, setBrokerBlocked] = useState(false);

  const handleBrokerVerified = (result: any) => {
    setBrokerVerified(result.overallResult);
    setBrokerBlocked(result.overallResult === "fail");
  };

  return (
    <div className={`gradient-card rounded-xl p-5 space-y-4 transition-all ${isNew ? "ring-1 ring-emerald-500/30 animate-in fade-in slide-in-from-top-2 duration-500" : ""} ${expiry.expired ? "opacity-50" : ""}`}>
      {/* Top row: score + badges + price */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-14 h-14 shrink-0">
          <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
            <circle cx="28" cy="28" r="24" stroke="hsl(222 30% 20%)" strokeWidth="4" fill="none" />
            <circle cx="28" cy="28" r="24" stroke={score >= 85 ? "hsl(160 84% 39%)" : score >= 70 ? "hsl(199 89% 48%)" : "hsl(30 80% 55%)"} strokeWidth="4" fill="none"
              strokeDasharray={`${(score / 100) * 150.8} 150.8`} strokeLinecap="round" />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${score >= 85 ? "text-emerald-400" : score >= 70 ? "text-primary" : "text-amber-400"}`}>{score}%</span>
        </div>
        <div className="flex flex-wrap gap-1.5 flex-1">
          <Badge variant="outline" className="text-xs border-border text-muted-foreground font-mono">{load.orderId}</Badge>
          {load.vehicleRequired && <Badge variant="secondary" className="text-xs bg-primary/20 text-primary">{load.vehicleRequired}</Badge>}
          <Badge variant="secondary" className="text-xs bg-secondary text-muted-foreground">{timeAgo(load.createdAt)}</Badge>
          {isNew && <Badge variant="secondary" className="text-xs bg-emerald-500/20 text-emerald-400 gap-1"><Zap className="w-2.5 h-2.5" /> NEW</Badge>}
          <Badge variant="secondary" className={`text-xs ${score >= 85 ? "bg-emerald-500/20 text-emerald-400" : score >= 70 ? "bg-blue-500/20 text-blue-400" : "bg-amber-500/20 text-amber-400"}`}>
            {scoreLabel}
          </Badge>
          {/* Deadhead badge */}
          {deadheadMiles != null && (
            <Badge variant="secondary" className={`text-xs gap-1 ${deadheadMiles <= 30 ? "bg-emerald-500/20 text-emerald-400" : deadheadMiles <= 100 ? "bg-blue-500/20 text-blue-400" : "bg-amber-500/20 text-amber-400"}`}>
              <Navigation className="w-2.5 h-2.5" /> {Math.round(deadheadMiles)} mi deadhead
            </Badge>
          )}
          {/* Expiry badge */}
          {expiry.text && (
            <Badge variant="secondary" className={`text-xs gap-1 ${expiry.urgent ? "bg-red-500/20 text-red-400" : "bg-secondary text-muted-foreground"}`}>
              <Timer className="w-2.5 h-2.5" /> {expiry.text}
            </Badge>
          )}
          {action?.action === "accepted" && (
            <Badge variant="secondary" className="text-xs bg-emerald-500/20 text-emerald-400 gap-1"><CheckCircle className="w-2.5 h-2.5" /> ACCEPTED</Badge>
          )}
          {action?.action === "countered" && (
            <Badge variant="secondary" className="text-xs bg-amber-500/20 text-amber-400 gap-1"><DollarSign className="w-2.5 h-2.5" /> COUNTERED ${action.counterAmount?.toLocaleString()}</Badge>
          )}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-foreground">${load.postedAmount?.toLocaleString() || "0"}</p>
          <p className="text-xs text-muted-foreground">${loadedRatePerMile.toFixed(2)}/mi loaded</p>
        </div>
      </div>

      {/* Profit calculator row */}
      {load.postedAmount > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {deadheadMiles != null && (
            <div className="bg-secondary/60 rounded-lg px-3 py-2">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Miles</p>
              <p className="text-sm font-bold text-foreground">{profit.totalMiles.toLocaleString()}</p>
              <p className="text-[10px] text-muted-foreground">{load.miles} + {Math.round(deadheadMiles)} dh</p>
            </div>
          )}
          {deadheadMiles != null && (
            <div className="bg-secondary/60 rounded-lg px-3 py-2">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Real $/mi</p>
              <p className={`text-sm font-bold ${profit.realRatePerMile >= 2.5 ? "text-emerald-400" : profit.realRatePerMile >= 1.5 ? "text-amber-400" : "text-red-400"}`}>
                ${profit.realRatePerMile.toFixed(2)}
              </p>
              <p className="text-[10px] text-muted-foreground">loaded+deadhead</p>
            </div>
          )}
          <div className="bg-secondary/60 rounded-lg px-3 py-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1"><Fuel className="w-2.5 h-2.5" /> Est. Fuel</p>
            <p className="text-sm font-bold text-red-400">-${Math.round(profit.fuelCost).toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">${FUEL_COST_PER_MILE}/mi</p>
          </div>
          <div className="bg-secondary/60 rounded-lg px-3 py-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1"><TrendingUp className="w-2.5 h-2.5" /> Net Profit</p>
            <p className={`text-sm font-bold ${profit.netProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              ${Math.round(profit.netProfit).toLocaleString()}
            </p>
            <p className="text-[10px] text-muted-foreground">after fuel est.</p>
          </div>
        </div>
      )}

      {/* AI Intelligence Row */}
      {aiScore && (
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-secondary/60 rounded-lg px-3 py-2 flex items-center gap-2">
            <CloudRain className={`w-3.5 h-3.5 shrink-0 ${aiScore.weatherRisk >= 50 ? "text-red-400" : aiScore.weatherRisk >= 25 ? "text-amber-400" : "text-emerald-400"}`} />
            <div>
              <p className="text-[10px] text-muted-foreground">Weather Risk</p>
              <p className={`text-xs font-bold ${aiScore.weatherRisk >= 50 ? "text-red-400" : aiScore.weatherRisk >= 25 ? "text-amber-400" : "text-emerald-400"}`}>
                {aiScore.weatherRisk}%
              </p>
            </div>
          </div>
          <div className="bg-secondary/60 rounded-lg px-3 py-2 flex items-center gap-2">
            <Construction className={`w-3.5 h-3.5 shrink-0 ${aiScore.trafficRisk >= 50 ? "text-red-400" : aiScore.trafficRisk >= 25 ? "text-amber-400" : "text-emerald-400"}`} />
            <div>
              <p className="text-[10px] text-muted-foreground">Traffic Risk</p>
              <p className={`text-xs font-bold ${aiScore.trafficRisk >= 50 ? "text-red-400" : aiScore.trafficRisk >= 25 ? "text-amber-400" : "text-emerald-400"}`}>
                {aiScore.trafficRisk}%
              </p>
            </div>
          </div>
          <div className="bg-secondary/60 rounded-lg px-3 py-2 flex items-center gap-2">
            <RotateCcw className={`w-3.5 h-3.5 shrink-0 ${aiScore.reloadProbability >= 60 ? "text-emerald-400" : aiScore.reloadProbability >= 40 ? "text-amber-400" : "text-red-400"}`} />
            <div>
              <p className="text-[10px] text-muted-foreground">Reload Prob.</p>
              <p className={`text-xs font-bold ${aiScore.reloadProbability >= 60 ? "text-emerald-400" : aiScore.reloadProbability >= 40 ? "text-amber-400" : "text-red-400"}`}>
                {aiScore.reloadProbability}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Route + action buttons */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <div>
            <p className="text-sm font-medium text-foreground">{load.pickupCity}, {load.pickupState}</p>
            <p className="text-xs text-muted-foreground">{load.pickupDate || "Flexible"} • Pickup</p>
          </div>
        </div>
        <div className="flex-1 min-w-[60px] h-0.5 bg-gradient-to-r from-emerald-400 via-primary to-purple-400 rounded" />
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-purple-400" />
          <div>
            <p className="text-sm font-medium text-foreground">{load.deliveryCity}, {load.deliveryState}</p>
            <p className="text-xs text-muted-foreground">{load.deliveryDate || "Flexible"} • Dropoff</p>
          </div>
        </div>
        <div className="flex gap-2 ml-auto">
          {action?.action === "accepted" ? (
            <Badge variant="secondary" className="text-sm bg-emerald-500/20 text-emerald-400 px-4 py-2">Accepted</Badge>
          ) : (
            <>
              <Button className="gradient-button text-white" onClick={onAccept} disabled={expiry.expired || brokerBlocked}>
                {brokerBlocked && <ShieldAlert className="w-3.5 h-3.5 mr-1" />}
                Accept
              </Button>
              <Button variant="outline" className="border-border" onClick={onCounter} disabled={expiry.expired || brokerBlocked}>Counter</Button>
            </>
          )}
        </div>
      </div>

      {/* Load details */}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        {load.miles > 0 && <span>{load.miles.toLocaleString()} miles</span>}
        {load.weight > 0 && <><span>•</span><span>{load.weight.toLocaleString()} lbs</span></>}
        {load.dimensions && load.dimensions !== "0L x 0W x 0H" && <><span>•</span><span>{load.dimensions}</span></>}
        {load.pieces > 0 && <><span>•</span><span>{load.pieces} pcs</span></>}
        {load.stops > 0 && <><span>•</span><span>{load.stops} stops</span></>}
        {load.loadType && <><span>•</span><span>{load.loadType}</span></>}
      </div>

      {/* Notes */}
      {load.notes && load.notes.trim() && (
        <div className="gradient-alert rounded-lg p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">Load Notes</p>
            <p className="text-xs text-muted-foreground">{load.notes}</p>
          </div>
        </div>
      )}

      {/* Broker Info — with click-to-call and click-to-email */}
      <div className="border-t border-border pt-4">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-medium text-foreground">Broker Info</span>
          <div className="flex gap-2 ml-auto">
            {load.brokerPhone && load.brokerPhone !== "—" && (
              <a href={`tel:${load.brokerPhone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs font-medium hover:bg-emerald-500/30 transition-colors">
                <Phone className="w-3 h-3" /> Call
              </a>
            )}
            {load.brokerEmail && load.brokerEmail !== "—" && (
              <a href={`mailto:${load.brokerEmail}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 text-xs font-medium hover:bg-blue-500/30 transition-colors">
                <AtSign className="w-3 h-3" /> Email
              </a>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div><p className="text-xs text-muted-foreground">Company</p><p className="text-sm text-foreground">{load.brokerCompany || "—"}</p></div>
          <div><p className="text-xs text-muted-foreground">Contact</p><p className="text-sm text-foreground">{load.brokerName || "—"}</p></div>
          <div>
            <p className="text-xs text-muted-foreground">Phone</p>
            {load.brokerPhone && load.brokerPhone !== "—" ? (
              <a href={`tel:${load.brokerPhone.replace(/[^+\d]/g, "")}`} className="text-sm text-primary hover:underline">{load.brokerPhone}</a>
            ) : (
              <p className="text-sm text-foreground">—</p>
            )}
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Dock / Hazmat</p>
            <p className="text-sm text-foreground">
              {load.dockLevel === "Yes" ? "Dock ✓" : "No dock"} / {load.hazmat === "Yes" ? "⚠️ Hazmat" : "No hazmat"}
            </p>
          </div>
        </div>

        {/* Broker Verification */}
        <BrokerCheck
          brokerName={load.brokerName}
          brokerCompany={load.brokerCompany}
          brokerPhone={load.brokerPhone}
          brokerEmail={load.brokerEmail}
          loadId={load.id}
          onVerified={handleBrokerVerified}
        />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════

export default function AvailableLoadsPage() {
  const [loads, setLoads] = useState<Load[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [activeLocation, setActiveLocation] = useState("");
  const [vehicle, setVehicle] = useState("All Trucks");
  const [total, setTotal] = useState(0);
  const [newLoadIds, setNewLoadIds] = useState<Set<number>>(new Set());
  const prevLoadIdsRef = useRef<Set<number>>(new Set());
  const [actions, setActions] = useState<Map<number, LoadAction>>(new Map());
  const [acceptModal, setAcceptModal] = useState<Load | null>(null);
  const [counterModal, setCounterModal] = useState<Load | null>(null);
  const [aiScores, setAiScores] = useState<Map<number, AIScore>>(new Map());
  const [marketStats, setMarketStats] = useState<MarketStats | null>(null);

  // GPS
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [radiusMiles, setRadiusMiles] = useState(150);
  const [gpsActive, setGpsActive] = useState(false);
  const gpsWatchRef = useRef<number | null>(null);

  const fetchActions = useCallback(async () => {
    try {
      const resp = await fetch("/api/loads/actions");
      const data = await resp.json();
      const map = new Map<number, LoadAction>();
      for (const a of (data.actions || [])) {
        if (!map.has(a.loadId)) map.set(a.loadId, a);
      }
      setActions(map);
    } catch {}
  }, []);

  const fetchLoads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (vehicle !== "All Trucks") params.set("vehicle", vehicle);
      params.set("limit", "50");
      const resp = await fetch(`/api/loads?${params}`);
      const data = await resp.json();
      const newLoads: Load[] = data.loads || [];
      const currentIds = new Set(newLoads.map((l: Load) => l.id));
      const freshIds = new Set<number>();
      if (prevLoadIdsRef.current.size > 0) {
        currentIds.forEach((id) => { if (!prevLoadIdsRef.current.has(id)) freshIds.add(id); });
      }
      prevLoadIdsRef.current = currentIds;
      if (freshIds.size > 0) { setNewLoadIds(freshIds); setTimeout(() => setNewLoadIds(new Set()), 30000); }
      setLoads(newLoads);
      setTotal(data.total || 0);

      // Fetch AI scores for all loaded IDs
      if (newLoads.length > 0) {
        try {
          const idsPayload = newLoads.map((l: Load) => l.id);
          const aiResp = await fetch("/api/loads/ai-scores", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loadIds: idsPayload }),
          });
          if (aiResp.ok) {
            const aiData = await aiResp.json();
            const scoreMap = new Map<number, AIScore>();
            for (const [idStr, score] of Object.entries(aiData.scores || {})) {
              scoreMap.set(parseInt(idStr), score as AIScore);
            }
            setAiScores(scoreMap);
          }
        } catch {}
      }
    } catch (e) { console.error("Failed to fetch loads:", e); }
    finally { if (!silent) setLoading(false); }
  }, [search, vehicle]);

  // GPS functions
  const startGps = useCallback(() => {
    if (!navigator.geolocation) { setGpsError("GPS not supported"); return; }
    setGpsLoading(true); setGpsError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setGpsLat(pos.coords.latitude); setGpsLng(pos.coords.longitude); setGpsActive(true); setGpsLoading(false); setActiveLocation(""); setLocationSearch(""); },
      (err) => { setGpsError(err.code === 1 ? "Location access denied." : "Could not get location."); setGpsLoading(false); },
      { enableHighAccuracy: true, timeout: 15000 }
    );
    if (gpsWatchRef.current !== null) navigator.geolocation.clearWatch(gpsWatchRef.current);
    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (pos) => { setGpsLat(pos.coords.latitude); setGpsLng(pos.coords.longitude); setGpsActive(true); setGpsLoading(false); },
      () => {}, { enableHighAccuracy: true, maximumAge: 30000 }
    );
  }, []);

  const stopGps = useCallback(() => {
    if (gpsWatchRef.current !== null) { navigator.geolocation.clearWatch(gpsWatchRef.current); gpsWatchRef.current = null; }
    setGpsActive(false); setGpsLat(null); setGpsLng(null); setGpsError("");
  }, []);

  useEffect(() => { return () => { if (gpsWatchRef.current !== null) navigator.geolocation.clearWatch(gpsWatchRef.current); }; }, []);

  // Compute deadhead + proximity + sort + filter
  const getDeadhead = useCallback((load: Load, refLat: number, refLng: number): number => {
    const c = lookupCity(load.pickupCity, load.pickupState);
    if (c) return getDistanceMiles(refLat, refLng, c.lat, c.lng);
    return 99999;
  }, []);

  const { sortedLoads, deadheadMap } = (() => {
    let refLat: number | null = null;
    let refLng: number | null = null;
    if (gpsActive && gpsLat != null && gpsLng != null) { refLat = gpsLat; refLng = gpsLng; }
    else if (activeLocation) { const c = findCityByName(activeLocation); if (c) { refLat = c.lat; refLng = c.lng; } }

    if (refLat == null || refLng == null) return { sortedLoads: loads, deadheadMap: new Map<number, number>() };

    const withDist = loads.map((load) => ({ load, dh: getDeadhead(load, refLat!, refLng!) }));
    const filtered = withDist.filter((item) => item.dh <= radiusMiles);
    filtered.sort((a, b) => a.dh - b.dh);
    const dhMap = new Map<number, number>();
    filtered.forEach((item) => dhMap.set(item.load.id, item.dh));
    return { sortedLoads: filtered.map((i) => i.load), deadheadMap: dhMap };
  })();

  // Fetch market stats on mount
  useEffect(() => {
    fetch("/api/market/stats")
      .then((r) => r.json())
      .then(setMarketStats)
      .catch(() => {});
    const i = setInterval(() => {
      fetch("/api/market/stats").then((r) => r.json()).then(setMarketStats).catch(() => {});
    }, 60000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => { fetchLoads(); fetchActions(); }, [fetchLoads, fetchActions]);
  useEffect(() => { const i = setInterval(() => { fetchLoads(true); fetchActions(); }, 5000); return () => clearInterval(i); }, [fetchLoads, fetchActions]);

  const handleSync = async () => {
    setSyncing(true);
    try { await fetch("/api/loads/fetch", { method: "POST" }); await fetchLoads(); } catch {} finally { setSyncing(false); }
  };

  const handleLocationApply = () => setActiveLocation(locationSearch.trim());
  const clearLocation = () => { setLocationSearch(""); setActiveLocation(""); };
  const handleActionDone = () => { setAcceptModal(null); setCounterModal(null); fetchActions(); };

  return (
    <div className="space-y-6">
      {acceptModal && <AcceptModal load={acceptModal} onConfirm={handleActionDone} onClose={() => setAcceptModal(null)} />}
      {counterModal && <CounterModal load={counterModal} onConfirm={handleActionDone} onClose={() => setCounterModal(null)} />}

      {/* Bloomberg-style Market Bar */}
      {marketStats && (
        <div className="gradient-card rounded-xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary animate-pulse" />
            <span className="font-semibold text-foreground">Live Market</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Active Loads</span>
            <span className="font-bold text-foreground tabular-nums">{marketStats.totalLoads}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Avg RPM</span>
            <span className="font-bold text-emerald-400 tabular-nums">${marketStats.avgRpm.toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Market Heat</span>
            <span
              className="font-bold text-xs px-2.5 py-1 rounded-full"
              style={{ backgroundColor: marketStats.heatColor + "33", color: marketStats.heatColor }}
            >
              ● {marketStats.heatLabel}
            </span>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search loads by city, broker, order #..." className="pl-9 bg-secondary border-border" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && fetchLoads()} />
        </div>
        <select className="h-10 px-3 rounded-lg bg-secondary border border-border text-sm text-foreground appearance-none min-w-[140px]" value={vehicle} onChange={(e) => setVehicle(e.target.value)}>
          <option>All Trucks</option><option>Box Truck</option><option>Cargo Van</option><option>Sprinter</option><option>Large Straight</option><option>Small Straight</option><option>Van</option><option>Dry Van</option><option>Flatbed</option>
        </select>
        <Button className="gradient-button text-white gap-2" onClick={() => fetchLoads()}><Filter className="w-4 h-4" />Apply</Button>
        <Button variant="outline" className="border-border gap-2" onClick={handleSync} disabled={syncing}>
          {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {syncing ? "Syncing..." : "Sync Now"}
        </Button>
      </div>

      {/* GPS + City Search */}
      <div className="gradient-card rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap gap-3 items-center">
          <Button className={`gap-2 ${gpsActive ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "gradient-button text-white"}`} onClick={gpsActive ? stopGps : startGps} disabled={gpsLoading}>
            {gpsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : gpsActive ? <Crosshair className="w-4 h-4 animate-pulse" /> : <Locate className="w-4 h-4" />}
            {gpsLoading ? "Getting Location..." : gpsActive ? "GPS Live" : "Use My Location"}
          </Button>
          <span className="text-xs text-muted-foreground">or</span>
          <div className="relative flex-1 min-w-[180px] max-w-[350px]">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search city (Dallas, Chicago...)" className="pl-9 bg-secondary border-border" value={locationSearch} onChange={(e) => setLocationSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleLocationApply()} disabled={gpsActive} />
          </div>
          <Button variant="outline" className="border-border gap-2" onClick={handleLocationApply} disabled={!locationSearch.trim() || gpsActive}>
            <MapPin className="w-4 h-4" />Sort Nearest
          </Button>
        </div>

        {(gpsActive || activeLocation) && (
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-[250px]">
              <span className="text-xs text-muted-foreground whitespace-nowrap">Radius:</span>
              <input type="range" min="25" max="500" step="25" value={radiusMiles} onChange={(e) => setRadiusMiles(Number(e.target.value))} className="flex-1 h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary" />
              <Badge variant="secondary" className="text-sm bg-primary/20 text-primary px-3 py-1 min-w-[80px] text-center font-bold">{radiusMiles} mi</Badge>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {gpsActive && gpsLat && gpsLng && <Badge variant="secondary" className="text-xs bg-emerald-500/20 text-emerald-400 gap-1 px-3 py-1.5"><Crosshair className="w-3 h-3 animate-pulse" />Live: {gpsLat.toFixed(4)}, {gpsLng.toFixed(4)}</Badge>}
              {activeLocation && !gpsActive && <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-400 gap-1 px-3 py-1.5"><MapPin className="w-3 h-3" />Near: {activeLocation}</Badge>}
              <Badge variant="secondary" className="text-xs bg-purple-500/20 text-purple-400 px-3 py-1.5">{sortedLoads.length} loads within {radiusMiles} mi</Badge>
              <button onClick={() => { stopGps(); clearLocation(); }} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
          </div>
        )}
        {gpsError && <div className="flex items-center gap-2 text-xs text-red-400"><AlertTriangle className="w-3.5 h-3.5" />{gpsError}</div>}
      </div>

      {/* Results info */}
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{(gpsActive || activeLocation) ? `${sortedLoads.length} of ${total}` : total} active loads</span>
        <span className="text-xs">{(gpsActive || activeLocation) ? `(within ${radiusMiles} mi)` : "(last 24 hours)"}</span>
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
        {newLoadIds.size > 0 && <Badge variant="secondary" className="text-xs bg-emerald-500/20 text-emerald-400 gap-1 animate-in fade-in"><Zap className="w-3 h-3" />{newLoadIds.size} new load{newLoadIds.size > 1 ? "s" : ""} just arrived!</Badge>}
      </div>

      {/* Load Cards */}
      {sortedLoads.length > 0 ? (
        sortedLoads.map((load) => (
          <LoadCard
            key={load.id}
            load={load}
            isNew={newLoadIds.has(load.id)}
            action={actions.get(load.id)}
            onAccept={() => setAcceptModal(load)}
            onCounter={() => setCounterModal(load)}
            deadheadMiles={deadheadMap.has(load.id) ? deadheadMap.get(load.id)! : null}
            aiScore={aiScores.get(load.id)}
          />
        ))
      ) : !loading ? (
        <div className="gradient-card rounded-xl p-12 text-center">
          {(gpsActive || activeLocation) && total > 0 ? (
            <>
              <MapPin className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No loads within {radiusMiles} miles</h3>
              <p className="text-sm text-muted-foreground mb-4">Try increasing the radius. {total} total loads available.</p>
              <Button className="gradient-button text-white gap-2" onClick={() => setRadiusMiles(Math.min(radiusMiles + 100, 500))}><MapPin className="w-4 h-4" /> Expand to {Math.min(radiusMiles + 100, 500)} miles</Button>
            </>
          ) : (
            <>
              <Mail className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No active loads</h3>
              <p className="text-sm text-muted-foreground mb-4">Loads appear automatically as new opportunities are found in real time</p>
              <Button className="gradient-button text-white gap-2" onClick={handleSync} disabled={syncing}>
                {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Sync Now
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
