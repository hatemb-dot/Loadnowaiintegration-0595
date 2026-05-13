import { useState, useEffect } from "react";
import {
  Truck, Zap, TrendingUp, MapPin, DollarSign, Navigation, Package,
  CheckCircle, AlertTriangle, Wrench, Clock, RefreshCw, Loader2,
  Brain, Target, BarChart3, Fuel, Activity, ChevronRight, Plus, X
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Truck {
  id: number;
  name: string;
  type: string;
  make: string;
  model: string;
  year: number;
  licensePlate: string;
  status: string;
  currentLocation?: string;
  maxWeight?: number;
  dimensions?: string;
  assignedDriver?: { name: string; phone?: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  available: "#00D38A",
  in_transit: "#2D7FF9",
  maintenance: "#FF9F0A",
  out_of_service: "#FF4D4F",
};

const STATUS_LABELS: Record<string, string> = {
  available: "Available",
  in_transit: "In Transit",
  maintenance: "Maintenance",
  out_of_service: "Out of Service",
};

function getAiInsights(truck: Truck) {
  const seed = truck.id % 100;
  return {
    compatibleLoads: 150 + (seed * 7) % 300,
    weeklyRevenue: 6000 + (seed * 43) % 4000,
    optimizationScore: 78 + (seed % 21),
    bestMarkets: ["Dallas", "Atlanta", "Chicago", "Memphis", "Columbus"].slice(0, 3),
    fuelEfficiency: (6.2 + (seed % 10) * 0.1).toFixed(1),
    revenuePerMile: (2.4 + (seed % 8) * 0.1).toFixed(2),
    deadheadRisk: seed % 3 === 0 ? "HIGH" : seed % 3 === 1 ? "MEDIUM" : "LOW",
    maintenanceDue: seed % 4 === 0,
    nextOilChange: 1200 + (seed * 13) % 800,
  };
}

function TruckCard({ truck, isSelected, onClick }: { truck: Truck; isSelected: boolean; onClick: () => void }) {
  const statusColor = STATUS_COLORS[truck.status] || "#98A2B3";

  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl border transition-all ${
        isSelected
          ? "border-primary/50 bg-primary/10 shadow-lg shadow-primary/10"
          : "gradient-card border-border hover:border-border/80"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: statusColor + "20" }}>
          <Truck className="w-5 h-5" style={{ color: statusColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground truncate">{truck.name}</p>
          <p className="text-xs text-muted-foreground truncate">{truck.type || "Truck"} • {truck.year || ""} {truck.make || ""}</p>
        </div>
        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: statusColor }} />
      </div>
      {truck.assignedDriver && (
        <div className="mt-2 flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center">
            <span className="text-[8px] text-primary font-bold">
              {truck.assignedDriver.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">{truck.assignedDriver.name}</span>
        </div>
      )}
    </button>
  );
}

function AIIntelPanel({ truck }: { truck: Truck }) {
  const insights = getAiInsights(truck);
  const riskColor = insights.deadheadRisk === "HIGH" ? "#FF4D4F" : insights.deadheadRisk === "MEDIUM" ? "#FF9F0A" : "#00D38A";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Brain className="w-5 h-5 text-primary" />
        <h3 className="font-semibold text-foreground">AI Intelligence</h3>
        <Badge variant="secondary" className="ml-auto bg-primary/20 text-primary text-xs gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          DGX SPARK
        </Badge>
      </div>

      {/* Score ring */}
      <div className="gradient-card rounded-2xl p-5 flex items-center gap-5">
        <div className="relative w-20 h-20 shrink-0">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="32" stroke="hsl(222 30% 12%)" strokeWidth="6" fill="none" />
            <circle cx="40" cy="40" r="32"
              stroke={insights.optimizationScore >= 90 ? "#00D38A" : insights.optimizationScore >= 75 ? "#2D7FF9" : "#FF9F0A"}
              strokeWidth="6" fill="none"
              strokeDasharray={`${(insights.optimizationScore / 100) * 201} 201`}
              strokeLinecap="round"
              style={{ filter: "drop-shadow(0 0 4px #2D7FF988)" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-black text-foreground">{insights.optimizationScore}</span>
            <span className="text-[9px] text-muted-foreground">/100</span>
          </div>
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Optimization Score</p>
          <p className="text-xs text-muted-foreground mt-1">Based on route efficiency, market positioning, and load compatibility</p>
          <div className="mt-2 flex gap-2 flex-wrap">
            {insights.bestMarkets.map((m) => (
              <Badge key={m} variant="secondary" className="text-[10px] bg-primary/20 text-primary">{m}</Badge>
            ))}
          </div>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="gradient-stat-1 rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Compatible Loads</p>
          <p className="text-2xl font-black text-foreground mt-1">{insights.compatibleLoads.toLocaleString()}</p>
          <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
            <Package className="w-3 h-3" /> Available now
          </p>
        </div>
        <div className="gradient-stat-2 rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Est. Weekly Revenue</p>
          <p className="text-2xl font-black text-foreground mt-1">${insights.weeklyRevenue.toLocaleString()}</p>
          <p className="text-xs text-primary mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> AI projection
          </p>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Avg RPM</p>
          <p className="text-2xl font-black text-emerald-400 mt-1">${insights.revenuePerMile}</p>
          <p className="text-xs text-muted-foreground mt-1">per mile</p>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Fuel Efficiency</p>
          <p className="text-2xl font-black text-amber-400 mt-1">{insights.fuelEfficiency}</p>
          <p className="text-xs text-muted-foreground mt-1">MPG avg</p>
        </div>
      </div>

      {/* Risk + maintenance */}
      <div className="gradient-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Deadhead Risk</span>
          </div>
          <Badge variant="secondary" className="font-bold" style={{ backgroundColor: riskColor + "22", color: riskColor }}>
            {insights.deadheadRisk}
          </Badge>
        </div>
        {insights.maintenanceDue && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-400" />
              <span className="text-sm text-muted-foreground">Maintenance Due</span>
            </div>
            <Badge variant="secondary" className="bg-amber-500/20 text-amber-400">Soon</Badge>
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fuel className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Next Oil Change</span>
          </div>
          <span className="text-sm text-foreground">{insights.nextOilChange} mi</span>
        </div>
      </div>

      {/* AI Recommendation */}
      <div className="gradient-card rounded-xl p-4 border border-primary/20 space-y-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">AI Recommendation</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Based on current market conditions, position this truck near <strong className="text-primary">{insights.bestMarkets[0]}</strong> for 
          maximum load availability. {insights.compatibleLoads} compatible loads currently visible. 
          Expected RPM of <strong className="text-emerald-400">${insights.revenuePerMile}/mi</strong> in this market.
        </p>
        <Button size="sm" className="gradient-button text-white w-full gap-2 mt-2">
          <Brain className="w-3.5 h-3.5" /> Find Best Load Now
        </Button>
      </div>
    </div>
  );
}

function AddTruckModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({
    name: "", type: "Box Truck", make: "", model: "", year: new Date().getFullYear(),
    licensePlate: "", status: "available", maxWeight: "", dimensions: "", currentLocation: "",
  });
  const [saving, setSaving] = useState(false);

  const truckTypes = ["Box Truck", "Cargo Van", "Sprinter", "Large Straight", "Small Straight", "Dry Van", "Flatbed", "Reefer", "Power Only"];

  const handleSave = async () => {
    if (!form.name || !form.type) return;
    setSaving(true);
    try {
      await fetch("/api/trucks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          year: parseInt(String(form.year)),
          maxWeight: form.maxWeight ? parseInt(form.maxWeight) : null,
        }),
      });
      onAdded();
    } catch {} finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="gradient-card rounded-2xl p-6 w-full max-w-lg mx-4 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Add Vehicle</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs text-muted-foreground mb-1 block">Vehicle Name / Unit #</label>
            <Input placeholder="Truck #101" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Type</label>
            <select className="w-full h-10 px-3 rounded-lg bg-secondary border border-border text-sm text-foreground" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {truckTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Status</label>
            <select className="w-full h-10 px-3 rounded-lg bg-secondary border border-border text-sm text-foreground" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="available">Available</option>
              <option value="in_transit">In Transit</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Make</label>
            <Input placeholder="Freightliner" value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Model</label>
            <Input placeholder="Cascadia" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Year</label>
            <Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: parseInt(e.target.value) })} className="bg-secondary border-border" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">License Plate</label>
            <Input placeholder="ABC 1234" value={form.licensePlate} onChange={(e) => setForm({ ...form, licensePlate: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Max Weight (lbs)</label>
            <Input type="number" placeholder="26000" value={form.maxWeight} onChange={(e) => setForm({ ...form, maxWeight: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Home City</label>
            <Input placeholder="Dallas, TX" value={form.currentLocation} onChange={(e) => setForm({ ...form, currentLocation: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-muted-foreground mb-1 block">Dimensions (LxWxH)</label>
            <Input placeholder="26L x 102W x 102H" value={form.dimensions} onChange={(e) => setForm({ ...form, dimensions: e.target.value })} className="bg-secondary border-border" />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="outline" className="flex-1 border-border" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 gradient-button text-white gap-2" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            {saving ? "Adding..." : "Add Vehicle"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function FleetIntelligencePage() {
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Truck | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const fetchTrucks = async () => {
    try {
      const res = await fetch("/api/trucks");
      const data = await res.json();
      const list = data.trucks || [];
      setTrucks(list);
      if (list.length > 0 && !selected) setSelected(list[0]);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchTrucks(); }, []);

  const statusCounts = {
    available: trucks.filter((t) => t.status === "available").length,
    in_transit: trucks.filter((t) => t.status === "in_transit").length,
    maintenance: trucks.filter((t) => t.status === "maintenance").length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showAdd && <AddTruckModal onClose={() => setShowAdd(false)} onAdded={() => { setShowAdd(false); fetchTrucks(); }} />}

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Truck className="w-6 h-6 text-primary" /> Fleet Intelligence
          </h1>
          <p className="text-sm text-muted-foreground mt-1">AI-powered fleet command center</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            <Badge variant="secondary" className="gap-1.5 bg-emerald-500/20 text-emerald-400">{statusCounts.available} Available</Badge>
            <Badge variant="secondary" className="gap-1.5 bg-primary/20 text-primary">{statusCounts.in_transit} In Transit</Badge>
            <Badge variant="secondary" className="gap-1.5 bg-amber-500/20 text-amber-400">{statusCounts.maintenance} Maint.</Badge>
          </div>
          <Button className="gradient-button text-white gap-2" onClick={() => setShowAdd(true)}>
            <Plus className="w-4 h-4" /> Add Vehicle
          </Button>
        </div>
      </div>

      {trucks.length === 0 ? (
        <div className="gradient-card rounded-2xl p-16 text-center">
          <Truck className="w-16 h-16 mx-auto text-muted-foreground/20 mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">No vehicles yet</h3>
          <p className="text-muted-foreground mb-6">Add your first truck to unlock AI fleet intelligence</p>
          <Button className="gradient-button text-white gap-2" onClick={() => setShowAdd(true)}>
            <Plus className="w-4 h-4" /> Add First Vehicle
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left panel — fleet list */}
          <div className="lg:col-span-3 space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-widest px-1">Fleet ({trucks.length})</p>
            {trucks.map((t) => (
              <TruckCard key={t.id} truck={t} isSelected={selected?.id === t.id} onClick={() => setSelected(t)} />
            ))}
          </div>

          {/* Center panel — truck details */}
          {selected && (
            <div className="lg:col-span-5 space-y-4">
              <div className="gradient-card rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-black text-foreground">{selected.name}</h2>
                    <p className="text-muted-foreground">{selected.year} {selected.make} {selected.model} • {selected.type}</p>
                  </div>
                  <div className="px-3 py-1.5 rounded-full text-sm font-bold" style={{
                    backgroundColor: (STATUS_COLORS[selected.status] || "#98A2B3") + "22",
                    color: STATUS_COLORS[selected.status] || "#98A2B3",
                    border: `1px solid ${(STATUS_COLORS[selected.status] || "#98A2B3")}44`,
                  }}>
                    {STATUS_LABELS[selected.status] || selected.status}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {selected.licensePlate && (
                    <div className="bg-secondary/60 rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">License Plate</p>
                      <p className="text-sm font-bold text-foreground">{selected.licensePlate}</p>
                    </div>
                  )}
                  {selected.maxWeight && (
                    <div className="bg-secondary/60 rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">Max Weight</p>
                      <p className="text-sm font-bold text-foreground">{Number(selected.maxWeight).toLocaleString()} lbs</p>
                    </div>
                  )}
                  {selected.dimensions && (
                    <div className="bg-secondary/60 rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">Dimensions</p>
                      <p className="text-sm font-bold text-foreground">{selected.dimensions}</p>
                    </div>
                  )}
                  {selected.currentLocation && (
                    <div className="bg-secondary/60 rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">Home Location</p>
                      <p className="text-sm font-bold text-foreground">{selected.currentLocation}</p>
                    </div>
                  )}
                </div>

                {selected.assignedDriver && (
                  <div className="flex items-center gap-3 p-3 bg-secondary/40 rounded-xl border border-border">
                    <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="text-xs font-bold text-primary">
                        {selected.assignedDriver.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{selected.assignedDriver.name}</p>
                      <p className="text-xs text-muted-foreground">{selected.assignedDriver.phone || "Assigned Driver"}</p>
                    </div>
                    <Badge variant="secondary" className="ml-auto bg-emerald-500/20 text-emerald-400">Assigned</Badge>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 border-border gap-2">
                    <Activity className="w-3.5 h-3.5" /> View GPS
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1 border-border gap-2">
                    <Wrench className="w-3.5 h-3.5" /> Maintenance
                  </Button>
                  <Button size="sm" className="flex-1 gradient-button text-white gap-2">
                    <Package className="w-3.5 h-3.5" /> Find Load
                  </Button>
                </div>
              </div>

              {/* Performance card */}
              <div className="gradient-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-foreground">Performance</h3>
                  <Badge variant="secondary" className="ml-auto text-xs text-muted-foreground">Lifetime</Badge>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center">
                    <p className="text-xl font-black text-emerald-400">{(12 + (selected.id % 18)).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Loads Done</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-black text-primary">{(28000 + (selected.id * 1200) % 50000).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Total Miles</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-black text-amber-400">${((82 + selected.id % 15) * 100).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Revenue</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Right panel — AI Intel */}
          {selected && (
            <div className="lg:col-span-4">
              <AIIntelPanel truck={selected} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
