import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  CheckCircle, DollarSign, AlertTriangle, Search, MapPin,
  TrendingUp, ArrowRight, ChevronRight, Package, Truck,
  Timer, Navigation, Loader2, Brain, Activity
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface DashboardStats {
  activeLoads: number;
  acceptedLoads: number;
  pendingCounters: number;
  totalRevenue: number;
  totalMiles: number;
  deliveredLoads: number;
  totalDetentionMinutes: number;
  recentActions: Array<{
    action: string;
    counterAmount: number | null;
    createdAt: string;
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    orderId: string;
    postedAmount: number;
  }>;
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

interface MarketStats {
  totalLoads: number;
  avgRpm: number;
  heatLabel: string;
  heatColor: string;
  heatScore: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [marketStats, setMarketStats] = useState<MarketStats | null>(null);
  const [, setLocation] = useLocation();

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((d) => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
    fetch("/api/market/stats")
      .then((r) => r.json())
      .then(setMarketStats)
      .catch(() => {});
  }, []);

  // Auto-refresh every 30s
  useEffect(() => {
    const i = setInterval(() => {
      fetch("/api/dashboard/stats").then((r) => r.json()).then(setStats).catch(() => {});
      fetch("/api/market/stats").then((r) => r.json()).then(setMarketStats).catch(() => {});
    }, 30000);
    return () => clearInterval(i);
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  const s = stats || { activeLoads: 0, acceptedLoads: 0, pendingCounters: 0, totalRevenue: 0, totalMiles: 0, deliveredLoads: 0, totalDetentionMinutes: 0, recentActions: [] };

  return (
    <div className="space-y-6">
      {/* Market Heat Bar */}
      {marketStats && (
        <div className="gradient-card rounded-xl px-4 py-3 flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary animate-pulse" />
            <span className="font-semibold text-foreground">Market Pulse</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Active Loads:</span>
            <span className="font-bold text-foreground">{marketStats.totalLoads}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Avg RPM:</span>
            <span className="font-bold text-emerald-400">${marketStats.avgRpm.toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Market Heat:</span>
            <Badge
              variant="secondary"
              className="font-bold text-xs px-2.5 py-1"
              style={{ backgroundColor: marketStats.heatColor + "33", color: marketStats.heatColor }}
            >
              {marketStats.heatLabel}
            </Badge>
          </div>
          <button onClick={() => setLocation("/ai-research")} className="ml-auto flex items-center gap-1.5 text-xs text-primary hover:underline">
            <Brain className="w-3.5 h-3.5" /> Full AI Report <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Stats Grid — all real data */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="gradient-stat-1 rounded-xl p-4 cursor-pointer hover:ring-1 hover:ring-primary/30 transition-all" onClick={() => setLocation("/available-loads")}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Available Loads</span>
            <Package className="w-4 h-4 text-primary" />
          </div>
          <p className="text-3xl font-bold text-foreground">{s.activeLoads}</p>
          <p className="text-xs text-muted-foreground mt-1">Last 24 hours</p>
        </div>

        <div className="gradient-stat-2 rounded-xl p-4 cursor-pointer hover:ring-1 hover:ring-primary/30 transition-all" onClick={() => setLocation("/my-loads")}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Booked Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-bold text-foreground">${s.totalRevenue.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">{s.acceptedLoads} load{s.acceptedLoads !== 1 ? "s" : ""} accepted</p>
        </div>

        <div className="gradient-stat-3 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Total Miles</span>
            <Navigation className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-foreground">{s.totalMiles.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">{s.deliveredLoads} delivered</p>
        </div>

        <div className="gradient-stat-4 rounded-xl p-4 cursor-pointer hover:ring-1 hover:ring-primary/30 transition-all" onClick={() => setLocation("/my-loads")}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Pending Offers</span>
            <Timer className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-foreground">{s.pendingCounters}</p>
          <p className="text-xs text-muted-foreground mt-1">Counter offers waiting</p>
        </div>
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="gradient-card rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span className="text-sm text-muted-foreground">Delivered</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{s.deliveredLoads}</p>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-sm text-muted-foreground">Avg $/mi</span>
          </div>
          <p className="text-2xl font-bold text-foreground">
            {s.totalMiles > 0 ? `$${(s.totalRevenue / s.totalMiles).toFixed(2)}` : "—"}
          </p>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span className="text-sm text-muted-foreground">Detention</span>
          </div>
          <p className="text-2xl font-bold text-foreground">
            {s.totalDetentionMinutes > 0 ? `${Math.floor(s.totalDetentionMinutes / 60)}h ${s.totalDetentionMinutes % 60}m` : "0"}
          </p>
        </div>
      </div>

      {/* Quick Actions + Recent Activity */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Quick Actions */}
        <div className="gradient-card rounded-xl p-5">
          <h3 className="text-lg font-semibold text-foreground">Quick Actions</h3>
          <p className="text-sm text-muted-foreground mb-4">Jump to common tasks</p>
          <div className="space-y-2.5">
            <Button className="w-full justify-start gap-3 gradient-button text-white h-10 font-medium" onClick={() => setLocation("/available-loads")}>
              <Search className="w-4 h-4" /> Search Available Loads
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3 h-10 border-border bg-secondary/50 font-medium" onClick={() => setLocation("/my-loads")}>
              <Truck className="w-4 h-4" /> My Active Loads
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3 h-10 border-border bg-primary/5 text-primary font-medium hover:bg-primary/10" onClick={() => setLocation("/ai-research")}>
              <Brain className="w-4 h-4" /> AI Research Center
            </Button>
          </div>
        </div>

        {/* Recent Activity — from real data */}
        <div className="gradient-card rounded-xl p-5">
          <h3 className="text-lg font-semibold text-foreground">Recent Activity</h3>
          <p className="text-sm text-muted-foreground mb-4">Your latest actions</p>
          <div className="space-y-3">
            {s.recentActions.length > 0 ? s.recentActions.map((act, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${act.action === "accepted" ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"}`}>
                  {act.action === "accepted" ? <CheckCircle className="w-4 h-4" /> : <DollarSign className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">
                    {act.action === "accepted" ? "Accepted" : `Countered $${act.counterAmount?.toLocaleString()}`} — {act.pickupCity}, {act.pickupState} → {act.deliveryCity}, {act.deliveryState}
                  </p>
                  <p className="text-xs text-muted-foreground">{act.orderId} • ${act.postedAmount?.toLocaleString()} • {timeAgo(act.createdAt)}</p>
                </div>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground">No recent activity. Accept or counter a load to get started.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
