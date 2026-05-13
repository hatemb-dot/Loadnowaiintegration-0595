import { DollarSign, Zap, Plus, Trash2, X, Shield, Route, Ban } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";

interface RateRule {
  id: number; name: string; type: string; vehicleType: string | null;
  originState: string | null; destState: string | null; minRate: number | null;
  maxDeadhead: number | null; minMiles: number | null; maxMiles: number | null;
  enabled: number; createdAt: string;
}

const typeIcons: Record<string, any> = { min_rate: DollarSign, max_deadhead: Route, preferred_lane: Zap, auto_decline: Ban, auto_accept: Shield };
const typeColors: Record<string, string> = {
  min_rate: "bg-emerald-500/20 text-emerald-400",
  max_deadhead: "bg-blue-500/20 text-blue-400",
  preferred_lane: "bg-purple-500/20 text-purple-400",
  auto_decline: "bg-red-500/20 text-red-400",
  auto_accept: "bg-cyan-500/20 text-cyan-400",
};
const typeLabels: Record<string, string> = {
  min_rate: "Minimum Rate",
  max_deadhead: "Max Deadhead",
  preferred_lane: "Preferred Lane",
  auto_decline: "Auto Decline",
  auto_accept: "Auto Accept",
};

export default function RateRulesPage() {
  const [rules, setRules] = useState<RateRule[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  const fetchRules = async () => {
    const res = await fetch("/api/rate-rules").then(r => r.json());
    setRules(res.rules || []);
  };

  useEffect(() => { fetchRules(); }, []);

  const toggleRule = async (rule: RateRule) => {
    await fetch(`/api/rate-rules/${rule.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: rule.enabled ? 0 : 1 }),
    });
    fetchRules();
  };

  const deleteRule = async (id: number) => {
    if (!confirm("Delete this rule?")) return;
    await fetch(`/api/rate-rules/${id}`, { method: "DELETE" });
    fetchRules();
  };

  const addRule = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data: any = {
      name: fd.get("name"), type: fd.get("type"),
      vehicleType: fd.get("vehicleType") || null,
      originState: fd.get("originState") || null,
      destState: fd.get("destState") || null,
      enabled: 1,
    };
    const minRate = fd.get("minRate");
    const maxDead = fd.get("maxDeadhead");
    const minMiles = fd.get("minMiles");
    const maxMiles = fd.get("maxMiles");
    if (minRate) data.minRate = parseFloat(minRate as string);
    if (maxDead) data.maxDeadhead = parseInt(maxDead as string);
    if (minMiles) data.minMiles = parseInt(minMiles as string);
    if (maxMiles) data.maxMiles = parseInt(maxMiles as string);
    await fetch("/api/rate-rules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    setShowAdd(false);
    fetchRules();
  };

  const grouped = {
    min_rate: rules.filter(r => r.type === "min_rate"),
    preferred_lane: rules.filter(r => r.type === "preferred_lane"),
    max_deadhead: rules.filter(r => r.type === "max_deadhead"),
    auto_decline: rules.filter(r => r.type === "auto_decline"),
    auto_accept: rules.filter(r => r.type === "auto_accept"),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Rate Rules</h1>
          <p className="text-sm text-muted-foreground">Set minimum rates, preferred lanes, and automation rules</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4" /> Add Rule
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-foreground">{rules.length}</div>
          <div className="text-xs text-muted-foreground">Total Rules</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-emerald-400">{rules.filter(r => r.enabled).length}</div>
          <div className="text-xs text-muted-foreground">Active</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-blue-400">{grouped.min_rate.length}</div>
          <div className="text-xs text-muted-foreground">Rate Rules</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-purple-400">{grouped.preferred_lane.length}</div>
          <div className="text-xs text-muted-foreground">Preferred Lanes</div>
        </div>
      </div>

      {/* Add Rule Form */}
      {showAdd && (
        <div className="gradient-card rounded-xl p-5 border border-emerald-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">New Rate Rule</h3>
            <button onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={addRule} className="grid md:grid-cols-3 gap-3">
            <Input name="name" placeholder="Rule name" required className="bg-background border-border" />
            <select name="type" required className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">Rule type</option>
              <option value="min_rate">Minimum Rate ($/mi)</option>
              <option value="max_deadhead">Max Deadhead (mi)</option>
              <option value="preferred_lane">Preferred Lane</option>
              <option value="auto_decline">Auto Decline</option>
              <option value="auto_accept">Auto Accept</option>
            </select>
            <select name="vehicleType" className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">All vehicle types</option>
              <option value="LARGE STRAIGHT">Large Straight</option>
              <option value="CARGO VAN">Cargo Van</option>
              <option value="BOX TRUCK">Box Truck</option>
              <option value="SPRINTER">Sprinter</option>
            </select>
            <Input name="originState" placeholder="Origin state (e.g. OH)" maxLength={2} className="bg-background border-border" />
            <Input name="destState" placeholder="Dest state (e.g. TX)" maxLength={2} className="bg-background border-border" />
            <Input name="minRate" type="number" step="0.01" placeholder="Min $/mile" className="bg-background border-border" />
            <Input name="maxDeadhead" type="number" placeholder="Max deadhead (mi)" className="bg-background border-border" />
            <Input name="minMiles" type="number" placeholder="Min trip miles" className="bg-background border-border" />
            <Input name="maxMiles" type="number" placeholder="Max trip miles" className="bg-background border-border" />
            <div />
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Create Rule</Button>
          </form>
        </div>
      )}

      {/* Rules grouped by type */}
      {Object.entries(grouped).map(([type, typeRules]) => typeRules.length > 0 && (
        <div key={type} className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            {(() => { const Icon = typeIcons[type] || DollarSign; return <Icon className="w-4 h-4" />; })()}
            {typeLabels[type] || type} ({typeRules.length})
          </h3>
          <div className="space-y-2">
            {typeRules.map(rule => (
              <div key={rule.id} className={`gradient-card rounded-xl p-4 flex items-center justify-between ${!rule.enabled ? "opacity-50" : ""}`}>
                <div className="flex items-center gap-3">
                  <Badge className={`${typeColors[rule.type]} border-0 text-xs`}>{typeLabels[rule.type]}</Badge>
                  <div>
                    <span className="font-medium text-foreground">{rule.name}</span>
                    <div className="text-xs text-muted-foreground flex gap-3 mt-0.5">
                      {rule.minRate && <span>${rule.minRate.toFixed(2)}/mi</span>}
                      {rule.maxDeadhead && <span>Max {rule.maxDeadhead}mi deadhead</span>}
                      {rule.originState && rule.destState && <span>{rule.originState} → {rule.destState}</span>}
                      {rule.vehicleType && <span>{rule.vehicleType}</span>}
                      {rule.minMiles && <span>Min {rule.minMiles}mi</span>}
                      {rule.maxMiles && <span>Max {rule.maxMiles}mi</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch checked={!!rule.enabled} onCheckedChange={() => toggleRule(rule)} />
                  <button onClick={() => deleteRule(rule.id)} className="text-muted-foreground hover:text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {rules.length === 0 && <p className="text-center text-muted-foreground py-8">No rules configured. Add your first rate rule above.</p>}
    </div>
  );
}
