import { Fuel, DollarSign, Plus, Trash2, X, TrendingUp, Wrench, CreditCard } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

interface Expense {
  id: number; type: string; amount: number; description: string;
  location: string; gallons: number | null; pricePerGallon: number | null;
  odometer: number | null; truckId: number | null; driverId: number | null;
  date: string;
}

interface Stats {
  totalFuel: number; totalGallons: number; totalTolls: number;
  totalRepairs: number; totalOther: number; grandTotal: number; period: string;
}

const typeColors: Record<string, string> = {
  fuel: "bg-emerald-500/20 text-emerald-400",
  toll: "bg-blue-500/20 text-blue-400",
  repair: "bg-amber-500/20 text-amber-400",
  insurance: "bg-purple-500/20 text-purple-400",
  permit: "bg-cyan-500/20 text-cyan-400",
  other: "bg-zinc-500/20 text-zinc-400",
};

const fuelPartners = [
  { name: "Pilot Flying J", locations: "750+ locations", discount: "Up to $0.08/gal", color: "bg-red-500/20" },
  { name: "Love's Travel Stops", locations: "600+ locations", discount: "Up to $0.06/gal", color: "bg-yellow-500/20" },
  { name: "TA/Petro", locations: "430+ locations", discount: "Up to $0.05/gal", color: "bg-blue-500/20" },
  { name: "Fuelman", locations: "Network-wide", discount: "Up to $0.04/gal", color: "bg-emerald-500/20" },
];

export default function FuelExpensesPage() {
  const [expensesList, setExpenses] = useState<Expense[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [filterType, setFilterType] = useState("all");

  const fetchData = async () => {
    const res = await fetch(`/api/expenses?type=${filterType}&days=30`).then(r => r.json());
    setExpenses(res.expenses || []);
    setStats(res.stats || null);
  };

  useEffect(() => { fetchData(); }, [filterType]);

  const deleteExpense = async (id: number) => {
    if (!confirm("Delete this expense?")) return;
    await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    fetchData();
  };

  const addExpense = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data: any = {
      type: fd.get("type"), amount: parseFloat(fd.get("amount") as string),
      description: fd.get("description"), location: fd.get("location"),
      date: fd.get("date") || new Date().toISOString().slice(0, 10),
    };
    if (data.type === "fuel") {
      const g = fd.get("gallons"); const ppg = fd.get("ppg");
      if (g) data.gallons = parseFloat(g as string);
      if (ppg) data.pricePerGallon = parseFloat(ppg as string);
    }
    const odo = fd.get("odometer");
    if (odo) data.odometer = parseInt(odo as string);
    await fetch("/api/expenses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    setShowAdd(false);
    fetchData();
  };

  const avgMpg = stats && stats.totalGallons > 0 ? (stats.totalFuel / stats.totalGallons * stats.totalGallons / stats.totalFuel * 5.5).toFixed(1) : "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Fuel & Expenses</h1>
          <p className="text-sm text-muted-foreground">Track fuel costs, tolls, repairs, and all fleet expenses</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4" /> Add Expense
        </Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="gradient-card rounded-xl p-4">
            <Fuel className="w-5 h-5 text-emerald-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${stats.totalFuel.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">{stats.totalGallons.toFixed(0)} gallons</div>
          </div>
          <div className="gradient-card rounded-xl p-4">
            <CreditCard className="w-5 h-5 text-blue-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${stats.totalTolls.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">Tolls</div>
          </div>
          <div className="gradient-card rounded-xl p-4">
            <Wrench className="w-5 h-5 text-amber-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${stats.totalRepairs.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">Repairs</div>
          </div>
          <div className="gradient-card rounded-xl p-4">
            <DollarSign className="w-5 h-5 text-purple-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${stats.totalOther.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">Other</div>
          </div>
          <div className="gradient-card rounded-xl p-4 border border-emerald-500/20">
            <TrendingUp className="w-5 h-5 text-red-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${stats.grandTotal.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">Total (30 days)</div>
          </div>
        </div>
      )}

      {/* Add Expense Form */}
      {showAdd && (
        <div className="gradient-card rounded-xl p-5 border border-emerald-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">New Expense</h3>
            <button onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={addExpense} className="grid md:grid-cols-3 gap-3">
            <select name="type" required className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">Expense type</option>
              <option value="fuel">Fuel</option>
              <option value="toll">Toll</option>
              <option value="repair">Repair</option>
              <option value="insurance">Insurance</option>
              <option value="permit">Permit</option>
              <option value="other">Other</option>
            </select>
            <Input name="amount" type="number" step="0.01" placeholder="Amount ($)" required className="bg-background border-border" />
            <Input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="bg-background border-border" />
            <Input name="description" placeholder="Description" className="bg-background border-border" />
            <Input name="location" placeholder="Location" className="bg-background border-border" />
            <Input name="odometer" type="number" placeholder="Odometer (optional)" className="bg-background border-border" />
            <Input name="gallons" type="number" step="0.1" placeholder="Gallons (fuel only)" className="bg-background border-border" />
            <Input name="ppg" type="number" step="0.01" placeholder="$/gallon (fuel only)" className="bg-background border-border" />
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Save</Button>
          </form>
        </div>
      )}

      <Tabs defaultValue="expenses" className="space-y-4">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="partners">Fuel Partners</TabsTrigger>
        </TabsList>

        <TabsContent value="expenses" className="space-y-3">
          {/* Filter */}
          <div className="flex gap-2 flex-wrap">
            {["all", "fuel", "toll", "repair", "insurance", "other"].map(t => (
              <button key={t} onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 text-xs rounded-full transition ${filterType === t ? "bg-emerald-500/20 text-emerald-400" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                {t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {/* Expense List */}
          {expensesList.map(exp => (
            <div key={exp.id} className="gradient-card rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge className={`${typeColors[exp.type]} border-0 text-xs`}>{exp.type}</Badge>
                <div>
                  <div className="font-medium text-foreground">{exp.description || exp.type}</div>
                  <div className="text-xs text-muted-foreground">
                    {exp.location && <span>{exp.location} &middot; </span>}
                    {exp.date}
                    {exp.gallons && <span> &middot; {exp.gallons}gal @ ${exp.pricePerGallon?.toFixed(2)}/gal</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-foreground">${exp.amount.toFixed(2)}</span>
                <button onClick={() => deleteExpense(exp.id)} className="text-muted-foreground hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {expensesList.length === 0 && <p className="text-center text-muted-foreground py-8">No expenses in this period</p>}
        </TabsContent>

        <TabsContent value="partners" className="space-y-3">
          <p className="text-sm text-muted-foreground">Fuel discount partners — present your fleet ID at checkout</p>
          {fuelPartners.map(p => (
            <div key={p.name} className="gradient-card rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${p.color} flex items-center justify-center`}>
                  <Fuel className="w-5 h-5 text-foreground" />
                </div>
                <div>
                  <div className="font-medium text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.locations}</div>
                </div>
              </div>
              <Badge className="bg-emerald-500/20 text-emerald-400 border-0">{p.discount}</Badge>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
