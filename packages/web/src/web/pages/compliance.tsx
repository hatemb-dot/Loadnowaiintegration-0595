import { CheckCircle, Clock, AlertCircle, AlertTriangle, Plus, X, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

interface ComplianceItem {
  id: number; name: string; category: string; status: string;
  dueDate: string | null; completedDate: string | null;
  notes: string | null; documentUrl: string | null; computedStatus: string;
}

interface Stats { overdue: number; dueSoon: number; current: number; total: number; }

const statusConfig: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  current: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/20", label: "Current" },
  due_soon: { icon: Clock, color: "text-amber-400", bg: "bg-amber-500/20", label: "Due Soon" },
  overdue: { icon: AlertCircle, color: "text-red-400", bg: "bg-red-500/20", label: "Overdue" },
  expired: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/20", label: "Expired" },
};

const categoryLabels: Record<string, string> = {
  ifta: "IFTA", irp: "IRP", ucr: "UCR", insurance: "Insurance", permit: "Permits", dot: "DOT/FMCSA",
};

export default function CompliancePage() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("all");

  const fetchData = async () => {
    const res = await fetch("/api/compliance").then(r => r.json());
    setItems(res.items || []);
    setStats(res.stats || null);
  };

  useEffect(() => { fetchData(); }, []);

  const markComplete = async (item: ComplianceItem) => {
    await fetch(`/api/compliance/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completedDate: new Date().toISOString().slice(0, 10), status: "current" }),
    });
    fetchData();
  };

  const addItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/compliance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"), category: fd.get("category"),
        dueDate: fd.get("dueDate") || null, notes: fd.get("notes") || null,
        status: "current",
      }),
    });
    setShowAdd(false);
    fetchData();
  };

  const daysUntil = (d: string | null) => {
    if (!d) return null;
    const diff = Math.ceil((new Date(d).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const filtered = filter === "all" ? items : items.filter(i => i.computedStatus === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Compliance Center</h1>
          <p className="text-sm text-muted-foreground">Track filings, permits, inspections, and regulatory deadlines</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4" /> Add Item
        </Button>
      </div>

      {/* Alert Banner */}
      {stats && stats.overdue > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0" />
          <div>
            <div className="font-semibold text-red-400">{stats.overdue} Overdue Item{stats.overdue > 1 ? "s" : ""}</div>
            <div className="text-sm text-muted-foreground">Action required — overdue compliance items need immediate attention</div>
          </div>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="gradient-card rounded-xl p-4 cursor-pointer" onClick={() => setFilter("all")}>
            <div className="text-2xl font-bold text-foreground">{stats.total}</div>
            <div className="text-xs text-muted-foreground">Total Items</div>
          </div>
          <div className="gradient-card rounded-xl p-4 cursor-pointer" onClick={() => setFilter("current")}>
            <div className="text-2xl font-bold text-emerald-400">{stats.current}</div>
            <div className="text-xs text-muted-foreground">Current</div>
          </div>
          <div className="gradient-card rounded-xl p-4 cursor-pointer" onClick={() => setFilter("due_soon")}>
            <div className="text-2xl font-bold text-amber-400">{stats.dueSoon}</div>
            <div className="text-xs text-muted-foreground">Due Soon</div>
          </div>
          <div className="gradient-card rounded-xl p-4 cursor-pointer border border-red-500/20" onClick={() => setFilter("overdue")}>
            <div className="text-2xl font-bold text-red-400">{stats.overdue}</div>
            <div className="text-xs text-muted-foreground">Overdue</div>
          </div>
        </div>
      )}

      {/* Add Form */}
      {showAdd && (
        <div className="gradient-card rounded-xl p-5 border border-emerald-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">New Compliance Item</h3>
            <button onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={addItem} className="grid md:grid-cols-3 gap-3">
            <Input name="name" placeholder="Item name" required className="bg-background border-border" />
            <select name="category" required className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">Category</option>
              <option value="ifta">IFTA</option>
              <option value="irp">IRP</option>
              <option value="ucr">UCR</option>
              <option value="insurance">Insurance</option>
              <option value="permit">Permits</option>
              <option value="dot">DOT/FMCSA</option>
            </select>
            <Input name="dueDate" type="date" className="bg-background border-border" />
            <Input name="notes" placeholder="Notes" className="bg-background border-border md:col-span-2" />
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Add</Button>
          </form>
        </div>
      )}

      {/* Items List grouped by category */}
      <div className="space-y-4">
        {Object.entries(categoryLabels).map(([cat, label]) => {
          const catItems = filtered.filter(i => i.category === cat);
          if (catItems.length === 0) return null;
          return (
            <div key={cat} className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{label}</h3>
              {catItems.map(item => {
                const cfg = statusConfig[item.computedStatus] || statusConfig.current;
                const Icon = cfg.icon;
                const days = daysUntil(item.dueDate);
                return (
                  <div key={item.id} className={`gradient-card rounded-xl p-4 flex items-center justify-between ${item.computedStatus === "overdue" ? "border-l-4 border-red-500/50" : item.computedStatus === "due_soon" ? "border-l-4 border-amber-500/50" : ""}`}>
                    <div className="flex items-center gap-3">
                      <Icon className={`w-5 h-5 ${cfg.color}`} />
                      <div>
                        <div className="font-medium text-foreground">{item.name}</div>
                        <div className="text-xs text-muted-foreground flex gap-2">
                          {item.dueDate && (
                            <span>Due: {item.dueDate}{days !== null && (
                              <span className={days < 0 ? "text-red-400" : days < 30 ? "text-amber-400" : "text-emerald-400"}>
                                {" "}({days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`})
                              </span>
                            )}</span>
                          )}
                          {item.completedDate && <span className="text-emerald-400">Completed: {item.completedDate}</span>}
                        </div>
                        {item.notes && <div className="text-xs text-muted-foreground mt-0.5">{item.notes}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${cfg.bg} ${cfg.color} border-0 text-xs`}>{cfg.label}</Badge>
                      {!item.completedDate && (
                        <Button size="sm" variant="outline" className="border-emerald-500/30 text-emerald-400 text-xs" onClick={() => markComplete(item)}>
                          <CheckCircle className="w-3 h-3 mr-1" /> Complete
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
