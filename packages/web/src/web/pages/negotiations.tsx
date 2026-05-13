import { ArrowRight, MessageSquare, Phone, Mail, Clock, DollarSign, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

interface Negotiation {
  actionId: number; loadId: number; action: string; counterAmount: number | null;
  notes: string | null; actionStatus: string; actionDate: string;
  orderId: string; pickupCity: string; pickupState: string;
  deliveryCity: string; deliveryState: string; miles: number;
  postedAmount: number; brokerName: string; brokerCompany: string;
  brokerPhone: string; brokerEmail: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-500/20 text-amber-400",
  confirmed: "bg-emerald-500/20 text-emerald-400",
  rejected: "bg-red-500/20 text-red-400",
};

export default function NegotiationsPage() {
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const res = await fetch("/api/negotiations").then(r => r.json());
    setNegotiations(res.negotiations || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); const t = setInterval(fetchData, 15000); return () => clearInterval(t); }, []);

  const removeCounter = async (loadId: number) => {
    if (!confirm("Withdraw this counter offer?")) return;
    await fetch(`/api/loads/${loadId}/action`, { method: "DELETE" });
    fetchData();
  };

  const timeAgo = (d: string) => {
    const ms = Date.now() - new Date(d).getTime();
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const pending = negotiations.filter(n => n.actionStatus === "pending");
  const resolved = negotiations.filter(n => n.actionStatus !== "pending");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Negotiations</h1>
        <p className="text-sm text-muted-foreground">Track your counter offers and rate negotiations with brokers</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-amber-400">{pending.length}</div>
          <div className="text-xs text-muted-foreground">Pending</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-emerald-400">{resolved.filter(n => n.actionStatus === "confirmed").length}</div>
          <div className="text-xs text-muted-foreground">Accepted</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-red-400">{resolved.filter(n => n.actionStatus === "rejected").length}</div>
          <div className="text-xs text-muted-foreground">Rejected</div>
        </div>
      </div>

      {/* Pending Section */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4" /> Awaiting Response ({pending.length})
          </h3>
          {pending.map(n => (
            <div key={n.actionId} className="gradient-card rounded-xl p-5 border-l-4 border-amber-500/50">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">Order #{n.orderId}</span>
                    <Badge className="bg-amber-500/20 text-amber-400 border-0 text-xs">Pending</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                    {n.pickupCity}, {n.pickupState} <ArrowRight className="w-3 h-3" /> {n.deliveryCity}, {n.deliveryState}
                    <span className="ml-2">&middot; {n.miles} mi</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">{timeAgo(n.actionDate)}</div>
                </div>
              </div>

              <div className="flex items-center gap-6 mb-3">
                <div>
                  <div className="text-xs text-muted-foreground">Posted Rate</div>
                  <div className="text-lg font-bold text-foreground">${n.postedAmount?.toLocaleString() || "0"}</div>
                  <div className="text-xs text-muted-foreground">{n.miles > 0 ? `$${(n.postedAmount / n.miles).toFixed(2)}/mi` : ""}</div>
                </div>
                <ArrowRight className="w-5 h-5 text-amber-400" />
                <div>
                  <div className="text-xs text-muted-foreground">Your Counter</div>
                  <div className="text-lg font-bold text-emerald-400">${n.counterAmount?.toLocaleString() || "0"}</div>
                  <div className="text-xs text-muted-foreground">{n.miles > 0 && n.counterAmount ? `$${(n.counterAmount / n.miles).toFixed(2)}/mi` : ""}</div>
                </div>
                {n.counterAmount && n.postedAmount > 0 && (
                  <div>
                    <div className="text-xs text-muted-foreground">Increase</div>
                    <div className="text-lg font-bold text-blue-400">+{(((n.counterAmount - n.postedAmount) / n.postedAmount) * 100).toFixed(0)}%</div>
                  </div>
                )}
              </div>

              {n.notes && <div className="text-sm text-muted-foreground mb-3 italic">"{n.notes}"</div>}

              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{n.brokerName}</span> — {n.brokerCompany}
                </div>
                <div className="flex gap-2">
                  {n.brokerPhone && (
                    <a href={`tel:${n.brokerPhone.replace(/[^0-9+]/g, "")}`}>
                      <Button size="sm" variant="outline" className="border-border gap-1"><Phone className="w-3 h-3" /> Call</Button>
                    </a>
                  )}
                  {n.brokerEmail && (
                    <a href={`mailto:${n.brokerEmail}`}>
                      <Button size="sm" variant="outline" className="border-border gap-1"><Mail className="w-3 h-3" /> Email</Button>
                    </a>
                  )}
                  <Button size="sm" variant="outline" className="border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1" onClick={() => removeCounter(n.loadId)}>
                    <X className="w-3 h-3" /> Withdraw
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolved Section */}
      {resolved.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">History ({resolved.length})</h3>
          {resolved.map(n => (
            <div key={n.actionId} className="gradient-card rounded-xl p-4 opacity-75">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge className={`${statusColors[n.actionStatus]} border-0 text-xs`}>{n.actionStatus}</Badge>
                  <span className="font-medium text-foreground">#{n.orderId}</span>
                  <span className="text-sm text-muted-foreground">
                    {n.pickupCity}, {n.pickupState} → {n.deliveryCity}, {n.deliveryState}
                  </span>
                </div>
                <div className="text-sm">
                  <span className="text-muted-foreground line-through mr-2">${n.postedAmount}</span>
                  <span className="text-foreground font-medium">${n.counterAmount}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {negotiations.length === 0 && !loading && (
        <div className="text-center py-12">
          <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No negotiations yet.</p>
          <p className="text-xs text-muted-foreground mt-1">Counter offers on Available Loads will appear here.</p>
        </div>
      )}
    </div>
  );
}
