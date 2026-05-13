import { AlertTriangle, Plus, X, Clock, CheckCircle, Search, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

interface Incident {
  id: number; loadId: number | null; driverId: number | null; truckId: number | null;
  type: string; severity: string; title: string; description: string | null;
  location: string | null; status: string; resolvedAt: string | null;
  resolvedNotes: string | null; createdAt: string;
}

interface Stats { open: number; investigating: number; resolved: number; }

const severityColors: Record<string, string> = {
  low: "bg-blue-500/20 text-blue-400",
  medium: "bg-amber-500/20 text-amber-400",
  high: "bg-orange-500/20 text-orange-400",
  critical: "bg-red-500/20 text-red-400",
};

const statusColors: Record<string, string> = {
  open: "bg-red-500/20 text-red-400",
  investigating: "bg-amber-500/20 text-amber-400",
  resolved: "bg-emerald-500/20 text-emerald-400",
  closed: "bg-zinc-500/20 text-zinc-400",
};

const typeLabels: Record<string, string> = {
  delay: "Delay", mechanical: "Mechanical", damage: "Damage",
  accident: "Accident", weather: "Weather", other: "Other",
};

export default function IncidentsPage() {
  const [incidentsList, setIncidents] = useState<Incident[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("all");
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [resolveNotes, setResolveNotes] = useState("");

  const fetchData = async () => {
    const res = await fetch(`/api/incidents?status=${filter}`).then(r => r.json());
    setIncidents(res.incidents || []);
    setStats(res.stats || null);
  };

  useEffect(() => { fetchData(); }, [filter]);

  const addIncident = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: fd.get("type"), severity: fd.get("severity"),
        title: fd.get("title"), description: fd.get("description") || null,
        location: fd.get("location") || null, status: "open",
      }),
    });
    setShowAdd(false);
    fetchData();
  };

  const resolveIncident = async (id: number) => {
    await fetch(`/api/incidents/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "resolved", resolvedNotes: resolveNotes }),
    });
    setResolvingId(null);
    setResolveNotes("");
    fetchData();
  };

  const timeAgo = (d: string) => {
    const ms = Date.now() - new Date(d).getTime();
    const hrs = Math.floor(ms / 3600000);
    if (hrs < 1) return `${Math.floor(ms / 60000)}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Incidents</h1>
          <p className="text-sm text-muted-foreground">Track and manage delays, breakdowns, damages, and other events</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2 bg-red-600 hover:bg-red-700">
          <Plus className="w-4 h-4" /> Report Incident
        </Button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3">
          <div className="gradient-card rounded-xl p-4 border border-red-500/20 cursor-pointer" onClick={() => setFilter("open")}>
            <div className="text-2xl font-bold text-red-400">{stats.open}</div>
            <div className="text-xs text-muted-foreground">Open</div>
          </div>
          <div className="gradient-card rounded-xl p-4 cursor-pointer" onClick={() => setFilter("investigating")}>
            <div className="text-2xl font-bold text-amber-400">{stats.investigating}</div>
            <div className="text-xs text-muted-foreground">Investigating</div>
          </div>
          <div className="gradient-card rounded-xl p-4 cursor-pointer" onClick={() => setFilter("all")}>
            <div className="text-2xl font-bold text-emerald-400">{stats.resolved}</div>
            <div className="text-xs text-muted-foreground">Resolved</div>
          </div>
        </div>
      )}

      {/* Add Incident Form */}
      {showAdd && (
        <div className="gradient-card rounded-xl p-5 border border-red-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">Report New Incident</h3>
            <button onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={addIncident} className="grid md:grid-cols-3 gap-3">
            <Input name="title" placeholder="Incident title" required className="bg-background border-border md:col-span-2" />
            <select name="type" required className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">Type</option>
              <option value="delay">Delay</option>
              <option value="mechanical">Mechanical</option>
              <option value="damage">Damage</option>
              <option value="accident">Accident</option>
              <option value="weather">Weather</option>
              <option value="other">Other</option>
            </select>
            <select name="severity" required className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">Severity</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <Input name="location" placeholder="Location" className="bg-background border-border" />
            <Input name="description" placeholder="Description" className="bg-background border-border" />
            <div className="md:col-span-2" />
            <Button type="submit" className="bg-red-600 hover:bg-red-700">Submit Report</Button>
          </form>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {["all", "open", "investigating", "resolved", "closed"].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 text-xs rounded-full transition ${filter === s ? "bg-blue-500/20 text-blue-400" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
            {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Incidents List */}
      <div className="space-y-3">
        {incidentsList.map(inc => (
          <div key={inc.id} className={`gradient-card rounded-xl p-4 ${inc.status === "open" ? "border-l-4 border-red-500/50" : inc.status === "investigating" ? "border-l-4 border-amber-500/50" : ""}`}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className={`w-4 h-4 ${inc.severity === "critical" || inc.severity === "high" ? "text-red-400" : "text-amber-400"}`} />
                <span className="font-semibold text-foreground">{inc.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={`${severityColors[inc.severity]} border-0 text-xs`}>{inc.severity}</Badge>
                <Badge className={`${statusColors[inc.status]} border-0 text-xs`}>{inc.status}</Badge>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
              <span>{typeLabels[inc.type] || inc.type}</span>
              {inc.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{inc.location}</span>}
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{timeAgo(inc.createdAt)}</span>
            </div>

            {inc.description && <p className="text-sm text-muted-foreground mb-2">{inc.description}</p>}

            {inc.resolvedNotes && (
              <div className="bg-emerald-500/10 rounded-lg p-2 text-xs text-emerald-400 mb-2">
                <CheckCircle className="w-3 h-3 inline mr-1" /> Resolution: {inc.resolvedNotes}
              </div>
            )}

            {(inc.status === "open" || inc.status === "investigating") && resolvingId !== inc.id && (
              <div className="flex gap-2 mt-2">
                {inc.status === "open" && (
                  <Button size="sm" variant="outline" className="border-amber-500/30 text-amber-400 text-xs" onClick={async () => {
                    await fetch(`/api/incidents/${inc.id}`, {
                      method: "PUT", headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ status: "investigating" }),
                    });
                    fetchData();
                  }}>
                    <Search className="w-3 h-3 mr-1" /> Investigate
                  </Button>
                )}
                <Button size="sm" variant="outline" className="border-emerald-500/30 text-emerald-400 text-xs" onClick={() => setResolvingId(inc.id)}>
                  <CheckCircle className="w-3 h-3 mr-1" /> Resolve
                </Button>
              </div>
            )}

            {resolvingId === inc.id && (
              <div className="flex gap-2 mt-2">
                <Input value={resolveNotes} onChange={(e) => setResolveNotes(e.target.value)} placeholder="Resolution notes..."
                  className="bg-background border-border text-sm flex-1" />
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-xs" onClick={() => resolveIncident(inc.id)}>Confirm</Button>
                <Button size="sm" variant="outline" className="border-border text-xs" onClick={() => { setResolvingId(null); setResolveNotes(""); }}>Cancel</Button>
              </div>
            )}
          </div>
        ))}
      </div>

      {incidentsList.length === 0 && <p className="text-center text-muted-foreground py-8">No incidents to show</p>}
    </div>
  );
}
