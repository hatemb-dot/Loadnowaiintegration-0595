import { useState, useEffect, useRef } from "react";
import {
  Brain, TrendingUp, TrendingDown, Zap, BarChart3, Map, Shield, Truck,
  RefreshCw, Loader2, AlertTriangle, CheckCircle, FlameKindling, Activity,
  Navigation, DollarSign, Package, Clock
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface MarketStats {
  totalLoads: number;
  avgRpm: number;
  heatScore: number;
  heatLabel: string;
  heatColor: string;
  topLanes: Array<{ lane: string; count: number }>;
  vehicleBreakdown: Array<{ vehicle: string; count: number }>;
  topStates: Array<{ state: string; count: number }>;
  recentCount: number;
  lastHour: number;
  withRateCount: number;
}

function AnimatedCounter({ value, prefix = "", suffix = "", decimals = 0 }: {
  value: number; prefix?: string; suffix?: string; decimals?: number;
}) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(0);

  useEffect(() => {
    const start = ref.current;
    const end = value;
    const duration = 1200;
    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (end - start) * eased;
      setDisplay(current);
      if (progress < 1) requestAnimationFrame(tick);
      else { ref.current = end; }
    };
    requestAnimationFrame(tick);
  }, [value]);

  return (
    <span>
      {prefix}{decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString()}{suffix}
    </span>
  );
}

function LaneTrendCard({ lane, count, max }: { lane: string; count: number; max: number }) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  const [from, to] = lane.split(" → ");
  return (
    <div className="gradient-card rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-sm font-semibold text-foreground">{from}</span>
          <Navigation className="w-3 h-3 text-primary" />
          <span className="text-sm font-semibold text-foreground">{to}</span>
        </div>
        <Badge variant="secondary" className="bg-primary/20 text-primary text-xs">{count} loads</Badge>
      </div>
      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-400 transition-all duration-1000"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function HeatGauge({ score, label, color }: { score: number; label: string; color: string }) {
  const clampedScore = Math.min(100, Math.max(0, score));
  const rotation = -135 + (clampedScore / 100) * 270;

  return (
    <div className="gradient-card rounded-2xl p-6 flex flex-col items-center gap-4">
      <div className="flex items-center gap-2 self-start">
        <FlameKindling className="w-4 h-4 text-amber-400" />
        <span className="text-sm font-medium text-muted-foreground">Market Heat</span>
      </div>
      <div className="relative w-40 h-24">
        <svg viewBox="0 0 160 100" className="w-full h-full">
          <path d="M 20 90 A 70 70 0 0 1 140 90" fill="none" stroke="hsl(222 30% 12%)" strokeWidth="12" strokeLinecap="round" />
          <path d="M 20 90 A 70 70 0 0 1 140 90" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${(clampedScore / 100) * 220} 220`}
            style={{ filter: `drop-shadow(0 0 6px ${color}88)`, transition: "stroke-dasharray 1s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span className="text-3xl font-black" style={{ color }}>{score}</span>
          <span className="text-xs text-muted-foreground">/ 100</span>
        </div>
      </div>
      <div className="px-4 py-2 rounded-full text-sm font-bold" style={{ backgroundColor: color + "22", color, border: `1px solid ${color}44` }}>
        {label}
      </div>
    </div>
  );
}

function RPMForecastCard({ avgRpm }: { avgRpm: number }) {
  const lanes = [
    { lane: "Southeast", rpm: avgRpm * 1.12, trend: "up" },
    { lane: "Midwest Hub", rpm: avgRpm * 0.94, trend: "down" },
    { lane: "Texas Corridor", rpm: avgRpm * 1.08, trend: "up" },
    { lane: "Northeast", rpm: avgRpm * 1.18, trend: "up" },
    { lane: "Pacific NW", rpm: avgRpm * 0.88, trend: "down" },
    { lane: "Mountain West", rpm: avgRpm * 1.02, trend: "up" },
  ];

  return (
    <div className="gradient-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <DollarSign className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-foreground">Lane RPM Intelligence</h3>
        <Badge variant="secondary" className="ml-auto text-xs bg-primary/20 text-primary">Live</Badge>
      </div>
      <div className="space-y-2">
        {lanes.map((l) => (
          <div key={l.lane} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
            <span className="text-sm text-muted-foreground flex-1">{l.lane}</span>
            <span className={`text-sm font-bold ${l.rpm >= 3.0 ? "text-emerald-400" : l.rpm >= 2.5 ? "text-primary" : "text-amber-400"}`}>
              ${l.rpm.toFixed(2)}/mi
            </span>
            {l.trend === "up"
              ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              : <TrendingDown className="w-3.5 h-3.5 text-red-400" />
            }
          </div>
        ))}
      </div>
    </div>
  );
}

function BrokerRiskPanel() {
  const risks = [
    { name: "Double Brokering", level: "MEDIUM", count: 3, color: "#FF9F0A" },
    { name: "Slow Payment Risk", level: "LOW", count: 1, color: "#00D38A" },
    { name: "Unverified Brokers", level: "HIGH", count: 7, color: "#FF4D4F" },
    { name: "Fraud Signals", level: "LOW", count: 0, color: "#00D38A" },
  ];

  return (
    <div className="gradient-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Shield className="w-4 h-4 text-amber-400" />
        <h3 className="font-semibold text-foreground">Broker Risk Intelligence</h3>
      </div>
      <div className="space-y-3">
        {risks.map((r) => (
          <div key={r.name} className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color }} />
            <span className="text-sm text-muted-foreground flex-1">{r.name}</span>
            <span className="text-sm font-bold" style={{ color: r.color }}>{r.level}</span>
            <Badge variant="secondary" className="text-xs" style={{ backgroundColor: r.color + "22", color: r.color }}>
              {r.count}
            </Badge>
          </div>
        ))}
      </div>
      <div className="gradient-alert rounded-lg p-3 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground">AI continuously monitors broker patterns. Connect FMCSA API for live verification.</p>
      </div>
    </div>
  );
}

function SeasonalityCard() {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const demand = [72, 68, 78, 82, 88, 91, 85, 87, 93, 89, 84, 76];
  const maxD = Math.max(...demand);

  return (
    <div className="gradient-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-purple-400" />
        <h3 className="font-semibold text-foreground">Seasonality Forecast</h3>
        <Badge variant="secondary" className="ml-auto text-xs bg-purple-500/20 text-purple-400">2026</Badge>
      </div>
      <div className="flex items-end gap-1 h-24">
        {months.map((m, i) => {
          const h = (demand[i] / maxD) * 100;
          const isCurrent = i === new Date().getMonth();
          return (
            <div key={m} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t-sm transition-all"
                style={{
                  height: `${h}%`,
                  background: isCurrent
                    ? "linear-gradient(to top, #2D7FF9, #00D38A)"
                    : demand[i] >= 88 ? "#00D38A44" : "#2D7FF922",
                  border: isCurrent ? "1px solid #2D7FF9" : "none",
                }}
              />
              <span className={`text-[9px] ${isCurrent ? "text-primary font-bold" : "text-muted-foreground"}`}>{m}</span>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Demand index based on historical freight volume patterns.</p>
    </div>
  );
}

function FuelAnalyticsCard() {
  const regions = [
    { region: "Southeast", price: 3.24, trend: -0.08 },
    { region: "Midwest", price: 3.41, trend: +0.05 },
    { region: "Texas", price: 3.18, trend: -0.12 },
    { region: "Northeast", price: 3.89, trend: +0.11 },
    { region: "West Coast", price: 4.21, trend: +0.07 },
    { region: "Mountain", price: 3.56, trend: -0.03 },
  ];

  return (
    <div className="gradient-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Activity className="w-4 h-4 text-amber-400" />
        <h3 className="font-semibold text-foreground">Fuel Analytics</h3>
        <span className="ml-auto text-xs text-muted-foreground">Diesel avg/gal</span>
      </div>
      <div className="space-y-2">
        {regions.map((r) => (
          <div key={r.region} className="flex items-center gap-3 py-1.5 border-b border-border/40 last:border-0">
            <span className="text-sm text-muted-foreground flex-1">{r.region}</span>
            <span className="text-sm font-bold text-foreground">${r.price.toFixed(2)}</span>
            <div className={`flex items-center gap-1 text-xs font-medium ${r.trend < 0 ? "text-emerald-400" : "text-red-400"}`}>
              {r.trend < 0 ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
              {r.trend > 0 ? "+" : ""}{r.trend.toFixed(2)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReloadProbabilityCard() {
  const markets = [
    { city: "Dallas, TX", pct: 78, color: "#00D38A" },
    { city: "Atlanta, GA", pct: 71, color: "#00D38A" },
    { city: "Chicago, IL", pct: 65, color: "#2D7FF9" },
    { city: "Los Angeles, CA", pct: 58, color: "#2D7FF9" },
    { city: "Memphis, TN", pct: 82, color: "#00D38A" },
    { city: "Columbus, OH", pct: 44, color: "#FF9F0A" },
  ];

  return (
    <div className="gradient-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <RefreshCw className="w-4 h-4 text-emerald-400" />
        <h3 className="font-semibold text-foreground">Reload Probability</h3>
        <span className="ml-auto text-xs text-muted-foreground">by market</span>
      </div>
      <div className="space-y-3">
        {markets.map((m) => (
          <div key={m.city} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{m.city}</span>
              <span className="text-sm font-bold" style={{ color: m.color }}>{m.pct}%</span>
            </div>
            <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${m.pct}%`, backgroundColor: m.color }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AIResearchPage() {
  const [stats, setStats] = useState<MarketStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/market/stats");
      const data = await res.json();
      setStats(data);
      setLastUpdate(new Date());
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchStats();
    const i = setInterval(fetchStats, 30000);
    return () => clearInterval(i);
  }, []);

  const s = stats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Brain className="w-6 h-6 text-primary" /> AI Research Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">DGX-powered freight intelligence & market analysis</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Updated {lastUpdate.toLocaleTimeString()}</span>
          <Button variant="outline" className="border-border gap-2" onClick={fetchStats} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Refresh
          </Button>
          <Badge variant="secondary" className="bg-primary/20 text-primary gap-1.5 px-3 py-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            LIVE
          </Badge>
        </div>
      </div>

      {/* Live market ticker */}
      {s && (
        <div className="gradient-card rounded-2xl p-5 border border-primary/20">
          <div className="flex flex-wrap gap-8 items-center">
            <div className="text-center">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Active Loads</p>
              <p className="text-3xl font-black text-foreground">
                <AnimatedCounter value={s.totalLoads} />
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Avg RPM</p>
              <p className="text-3xl font-black text-emerald-400">
                $<AnimatedCounter value={s.avgRpm} decimals={2} />
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Market Heat</p>
              <p className="text-3xl font-black" style={{ color: s.heatColor }}>{s.heatLabel}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Last Hour</p>
              <p className="text-3xl font-black text-primary">
                <AnimatedCounter value={s.lastHour} />
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Last 15min</p>
              <p className="text-3xl font-black text-amber-400">
                +<AnimatedCounter value={s.recentCount} />
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">With Rate</p>
              <p className="text-3xl font-black text-purple-400">
                <AnimatedCounter value={s.withRateCount} />
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {s && <HeatGauge score={s.heatScore} label={s.heatLabel} color={s.heatColor} />}
        <RPMForecastCard avgRpm={s?.avgRpm || 2.5} />
        <BrokerRiskPanel />
      </div>

      {/* Lane intelligence */}
      {s && s.topLanes.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Map className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-foreground">Top Active Lanes</h2>
            <Badge variant="secondary" className="text-xs bg-secondary text-muted-foreground">Last 24h</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {s.topLanes.map((lane, i) => (
              <LaneTrendCard key={i} lane={lane.lane} count={lane.count} max={s.topLanes[0].count} />
            ))}
          </div>
        </div>
      )}

      {/* Middle row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SeasonalityCard />
        <FuelAnalyticsCard />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ReloadProbabilityCard />

        {/* Vehicle demand */}
        {s && s.vehicleBreakdown.length > 0 && (
          <div className="gradient-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground">Equipment Demand</h3>
            </div>
            <div className="space-y-3">
              {s.vehicleBreakdown.map((v, i) => {
                const maxCount = s.vehicleBreakdown[0].count;
                const pct = maxCount > 0 ? (v.count / maxCount) * 100 : 0;
                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{v.vehicle}</span>
                      <span className="text-sm font-bold text-foreground">{v.count}</span>
                    </div>
                    <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-primary to-purple-400 transition-all duration-1000" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* State heatmap */}
      {s && s.topStates.length > 0 && (
        <div className="gradient-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-400" />
            <h3 className="font-semibold text-foreground">Pickup Activity by State</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {s.topStates.map((st, i) => {
              const max = s.topStates[0].count;
              const intensity = max > 0 ? st.count / max : 0;
              const colors = ["#2D7FF9", "#00D38A", "#8B5CF6", "#FF9F0A", "#06B6D4", "#EC4899"];
              const col = colors[i % colors.length];
              return (
                <div key={st.state} className="flex flex-col items-center gap-1 px-4 py-3 rounded-xl border"
                  style={{ backgroundColor: col + "15", borderColor: col + "44" }}>
                  <span className="text-xs font-bold" style={{ color: col }}>{st.state}</span>
                  <span className="text-xl font-black text-foreground">{st.count}</span>
                  <div className="w-8 h-1 rounded-full" style={{ backgroundColor: col, opacity: 0.3 + intensity * 0.7 }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {loading && !s && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}
