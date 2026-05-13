import { ShieldCheck, ShieldAlert, AlertTriangle, Fingerprint, Clock, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

interface DriverVerification {
  driver: {
    id: number; name: string; email: string; phone: string;
    cdlNumber: string; cdlState: string; status: string;
  };
  latestVerification: {
    id: number; method: string; status: string;
    verifiedAt: string | null; expiresAt: string | null;
  } | null;
  verificationStatus: string; // "verified" | "expired" | "failed" | "pending" | "never"
  history: Array<{
    id: number; method: string; status: string;
    verifiedAt: string | null; createdAt: string; notes: string | null;
  }>;
}

interface Stats { verified: number; overdue: number; total: number; }

const statusConfig: Record<string, { color: string; bg: string; icon: any; label: string }> = {
  verified: { color: "text-emerald-400", bg: "bg-emerald-500/20", icon: ShieldCheck, label: "Verified" },
  expired: { color: "text-amber-400", bg: "bg-amber-500/20", icon: Clock, label: "Expired" },
  failed: { color: "text-red-400", bg: "bg-red-500/20", icon: ShieldAlert, label: "Failed" },
  pending: { color: "text-blue-400", bg: "bg-blue-500/20", icon: Clock, label: "Pending" },
  never: { color: "text-zinc-400", bg: "bg-zinc-500/20", icon: ShieldAlert, label: "Never Verified" },
};

export default function VerificationPage() {
  const [drivers, setDrivers] = useState<DriverVerification[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const fetchData = async () => {
    const res = await fetch("/api/verification").then(r => r.json());
    setDrivers(res.drivers || []);
    setStats(res.stats || null);
  };

  useEffect(() => { fetchData(); }, []);

  const requestVerification = async (driverId: number) => {
    await fetch("/api/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driverId,
        method: "face_id",
        status: "pending",
        notes: "Verification requested by fleet owner",
      }),
    });
    fetchData();
  };

  const simulateVerify = async (driverId: number) => {
    const now = new Date().toISOString();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await fetch("/api/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driverId,
        method: "face_id",
        status: "verified",
        verifiedAt: now,
        expiresAt: expires,
        notes: "Face ID verification completed",
      }),
    });
    fetchData();
  };

  const overdueDrivers = drivers.filter(d => ["expired", "failed", "never"].includes(d.verificationStatus));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Driver Verification</h1>
        <p className="text-sm text-muted-foreground">Monitor Face ID verification status for all drivers</p>
      </div>

      {/* Alert Banner */}
      {overdueDrivers.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0" />
          <div>
            <div className="font-semibold text-red-400">{overdueDrivers.length} Driver{overdueDrivers.length > 1 ? "s" : ""} Need Verification</div>
            <div className="text-sm text-muted-foreground">
              {overdueDrivers.map(d => d.driver.name).join(", ")} — overdue or never verified
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3">
          <div className="gradient-card rounded-xl p-4">
            <div className="text-2xl font-bold text-foreground">{stats.total}</div>
            <div className="text-xs text-muted-foreground">Total Drivers</div>
          </div>
          <div className="gradient-card rounded-xl p-4">
            <div className="text-2xl font-bold text-emerald-400">{stats.verified}</div>
            <div className="text-xs text-muted-foreground">Verified</div>
          </div>
          <div className="gradient-card rounded-xl p-4 border border-red-500/20">
            <div className="text-2xl font-bold text-red-400">{stats.overdue}</div>
            <div className="text-xs text-muted-foreground">Overdue</div>
          </div>
        </div>
      )}

      {/* Drivers */}
      <div className="space-y-3">
        {drivers.map(({ driver, latestVerification, verificationStatus, history }) => {
          const cfg = statusConfig[verificationStatus] || statusConfig.never;
          const Icon = cfg.icon;
          return (
            <div key={driver.id} className={`gradient-card rounded-xl overflow-hidden ${verificationStatus !== "verified" ? "border-l-4 border-red-500/50" : ""}`}>
              <div className="p-4 flex items-center justify-between cursor-pointer" onClick={() => setExpandedId(expandedId === driver.id ? null : driver.id)}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${cfg.bg}`}>
                    <Icon className={`w-5 h-5 ${cfg.color}`} />
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{driver.name}</div>
                    <div className="text-xs text-muted-foreground">
                      CDL: {driver.cdlState}-{driver.cdlNumber?.slice(-6)}
                      {latestVerification?.verifiedAt && (
                        <span> &middot; Last verified: {new Date(latestVerification.verifiedAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge className={`${cfg.bg} ${cfg.color} border-0 text-xs`}>{cfg.label}</Badge>
                  {verificationStatus !== "verified" && (
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-xs gap-1"
                      onClick={(e) => { e.stopPropagation(); simulateVerify(driver.id); }}>
                      <Fingerprint className="w-3 h-3" /> Verify Now
                    </Button>
                  )}
                  {verificationStatus === "verified" && (
                    <Button size="sm" variant="outline" className="border-border text-xs gap-1"
                      onClick={(e) => { e.stopPropagation(); requestVerification(driver.id); }}>
                      <RefreshCw className="w-3 h-3" /> Re-verify
                    </Button>
                  )}
                </div>
              </div>

              {expandedId === driver.id && history.length > 0 && (
                <div className="px-4 pb-4 border-t border-border pt-3">
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2">Verification History</h4>
                  <div className="space-y-2">
                    {history.map(h => (
                      <div key={h.id} className="flex items-center gap-3 text-xs">
                        <Badge className={`${h.status === "verified" ? "bg-emerald-500/20 text-emerald-400" : h.status === "failed" ? "bg-red-500/20 text-red-400" : "bg-blue-500/20 text-blue-400"} border-0`}>
                          {h.status}
                        </Badge>
                        <span className="text-muted-foreground">{h.method}</span>
                        <span className="text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</span>
                        {h.notes && <span className="text-muted-foreground italic">{h.notes}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {drivers.length === 0 && <p className="text-center text-muted-foreground py-8">No drivers to verify</p>}
    </div>
  );
}
