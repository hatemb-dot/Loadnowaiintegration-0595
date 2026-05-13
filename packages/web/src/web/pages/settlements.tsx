import { FileText, CheckCircle, Clock, DollarSign, TrendingUp, ArrowDown, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

interface Settlement {
  id: number; loadId: number | null; grossAmount: number; fuelDeduction: number;
  tollDeduction: number; factoringFee: number; otherDeduction: number;
  netAmount: number; status: string; paidDate: string | null;
  invoiceNumber: string | null; notes: string | null;
  load: { orderId: string; pickupCity: string; pickupState: string; deliveryCity: string; deliveryState: string } | null;
}

interface Stats {
  totalGross: number; totalNet: number; totalFuelDed: number;
  totalTollDed: number; totalFactoring: number; paidCount: number; pendingCount: number;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-500/20 text-amber-400",
  processing: "bg-blue-500/20 text-blue-400",
  paid: "bg-emerald-500/20 text-emerald-400",
  factored: "bg-purple-500/20 text-purple-400",
};

export default function SettlementsPage() {
  const [settlementsList, setSettlements] = useState<Settlement[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const fetchData = async () => {
    const res = await fetch("/api/settlements").then(r => r.json());
    setSettlements(res.settlements || []);
    setStats(res.stats || null);
  };

  useEffect(() => { fetchData(); }, []);

  const addSettlement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const gross = parseFloat(fd.get("grossAmount") as string);
    const fuelDed = parseFloat(fd.get("fuelDeduction") as string) || 0;
    const tollDed = parseFloat(fd.get("tollDeduction") as string) || 0;
    const factFee = parseFloat(fd.get("factoringFee") as string) || 0;
    const otherDed = parseFloat(fd.get("otherDeduction") as string) || 0;
    const net = gross - fuelDed - tollDed - factFee - otherDed;

    await fetch("/api/settlements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grossAmount: gross, fuelDeduction: fuelDed, tollDeduction: tollDed,
        factoringFee: factFee, otherDeduction: otherDed, netAmount: net,
        invoiceNumber: fd.get("invoiceNumber") || null,
        notes: fd.get("notes") || null, status: "pending",
      }),
    });
    setShowAdd(false);
    fetchData();
  };

  const markPaid = async (id: number) => {
    await fetch(`/api/settlements/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "paid", paidDate: new Date().toISOString().slice(0, 10) }),
    });
    fetchData();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settlements</h1>
          <p className="text-sm text-muted-foreground">Track earnings, deductions, payouts, and factoring</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowAdd(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-4 h-4" /> New Settlement
          </Button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="gradient-card rounded-xl p-4">
            <TrendingUp className="w-5 h-5 text-emerald-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${stats.totalGross.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Gross Earnings</div>
          </div>
          <div className="gradient-card rounded-xl p-4">
            <DollarSign className="w-5 h-5 text-blue-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${stats.totalNet.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Net Earnings</div>
          </div>
          <div className="gradient-card rounded-xl p-4">
            <ArrowDown className="w-5 h-5 text-red-400 mb-1" />
            <div className="text-xl font-bold text-foreground">${(stats.totalFuelDed + stats.totalTollDed + stats.totalFactoring).toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Total Deductions</div>
          </div>
          <div className="gradient-card rounded-xl p-4">
            <CheckCircle className="w-5 h-5 text-emerald-400 mb-1" />
            <div className="text-xl font-bold text-foreground">{stats.paidCount}</div>
            <div className="text-xs text-muted-foreground">Paid &middot; {stats.pendingCount} pending</div>
          </div>
        </div>
      )}

      {/* Deductions Breakdown */}
      {stats && (
        <div className="gradient-card rounded-xl p-5">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Deductions Breakdown</h3>
          <div className="grid grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Fuel</div>
              <div className="font-bold text-foreground">${stats.totalFuelDed.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Tolls</div>
              <div className="font-bold text-foreground">${stats.totalTollDed.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Factoring</div>
              <div className="font-bold text-foreground">${stats.totalFactoring.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Margin</div>
              <div className="font-bold text-emerald-400">
                {stats.totalGross > 0 ? ((stats.totalNet / stats.totalGross) * 100).toFixed(1) : 0}%
              </div>
            </div>
          </div>
          {/* Visual bar */}
          <div className="mt-3 h-3 rounded-full bg-zinc-800 overflow-hidden flex">
            {stats.totalGross > 0 && (
              <>
                <div className="bg-emerald-500 h-full" style={{ width: `${(stats.totalNet / stats.totalGross) * 100}%` }} />
                <div className="bg-amber-500 h-full" style={{ width: `${(stats.totalFuelDed / stats.totalGross) * 100}%` }} />
                <div className="bg-blue-500 h-full" style={{ width: `${(stats.totalTollDed / stats.totalGross) * 100}%` }} />
                <div className="bg-purple-500 h-full" style={{ width: `${(stats.totalFactoring / stats.totalGross) * 100}%` }} />
              </>
            )}
          </div>
          <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Net</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Fuel</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> Tolls</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" /> Factoring</span>
          </div>
        </div>
      )}

      {/* Add Form */}
      {showAdd && (
        <div className="gradient-card rounded-xl p-5 border border-emerald-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">New Settlement</h3>
            <button onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={addSettlement} className="grid md:grid-cols-3 gap-3">
            <Input name="grossAmount" type="number" step="0.01" placeholder="Gross Amount ($)" required className="bg-background border-border" />
            <Input name="fuelDeduction" type="number" step="0.01" placeholder="Fuel deduction" className="bg-background border-border" />
            <Input name="tollDeduction" type="number" step="0.01" placeholder="Toll deduction" className="bg-background border-border" />
            <Input name="factoringFee" type="number" step="0.01" placeholder="Factoring fee" className="bg-background border-border" />
            <Input name="otherDeduction" type="number" step="0.01" placeholder="Other deduction" className="bg-background border-border" />
            <Input name="invoiceNumber" placeholder="Invoice #" className="bg-background border-border" />
            <Input name="notes" placeholder="Notes" className="bg-background border-border md:col-span-2" />
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Create</Button>
          </form>
        </div>
      )}

      {/* Settlements List */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">All Settlements</h3>
        {settlementsList.map(s => (
          <div key={s.id} className="gradient-card rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <Badge className={`${statusColors[s.status]} border-0 text-xs`}>{s.status}</Badge>
                {s.invoiceNumber && <span className="text-sm font-mono text-muted-foreground">{s.invoiceNumber}</span>}
                {s.load && (
                  <span className="text-sm text-muted-foreground">
                    #{s.load.orderId} &middot; {s.load.pickupCity}, {s.load.pickupState} → {s.load.deliveryCity}, {s.load.deliveryState}
                  </span>
                )}
              </div>
              <div className="text-right">
                <div className="font-bold text-foreground">${s.netAmount.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">of ${s.grossAmount.toLocaleString()} gross</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex gap-3">
                {s.fuelDeduction > 0 && <span>Fuel: -${s.fuelDeduction.toFixed(2)}</span>}
                {s.tollDeduction > 0 && <span>Tolls: -${s.tollDeduction.toFixed(2)}</span>}
                {s.factoringFee > 0 && <span>Factor: -${s.factoringFee.toFixed(2)}</span>}
                {s.paidDate && <span className="text-emerald-400">Paid: {s.paidDate}</span>}
              </div>
              {(s.status === "pending" || s.status === "processing") && (
                <Button size="sm" variant="outline" className="border-emerald-500/30 text-emerald-400 text-xs" onClick={() => markPaid(s.id)}>
                  <CheckCircle className="w-3 h-3 mr-1" /> Mark Paid
                </Button>
              )}
            </div>
            {s.notes && <div className="text-xs text-muted-foreground mt-1 italic">{s.notes}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
