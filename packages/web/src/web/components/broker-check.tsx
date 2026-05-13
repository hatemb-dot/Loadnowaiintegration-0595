import { useState, useEffect } from "react";
import {
  Shield, ShieldCheck, ShieldAlert, ShieldX, CheckCircle, XCircle,
  AlertTriangle, Loader2, ChevronDown, ChevronUp, Search, Clock,
  FileWarning, Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface BrokerCheckProps {
  brokerName: string;
  brokerCompany: string;
  brokerPhone: string;
  brokerEmail: string;
  loadId: number;
  onVerified?: (result: VerificationResult, brokerId?: number) => void;
}

interface StepResult {
  status: "pass" | "fail" | "warning" | "unknown";
  detail: string;
  [key: string]: any;
}

interface VerificationResult {
  found: boolean;
  dotNumber: string | null;
  mcNumber: string | null;
  legalName: string | null;
  dbaName: string | null;
  phone: string | null;
  step1_operating: StepResult;
  step2_authority: StepResult;
  step3_insurance: StepResult;
  step4_safety: StepResult;
  overallResult: "pass" | "fail" | "warning";
  redFlags: string[];
  rawData: any;
}

interface BrokerRecord {
  id: number;
  mcNumber: string | null;
  dotNumber: string | null;
  legalName: string | null;
  dbaName: string | null;
  trustLevel: string;
  creditScore: number | null;
  lastCheckedAt: string | null;
  operatingStatus: string | null;
  authorityStatus: string | null;
  trustScore: number | null;
  totalLoads: number;
  weeklyLoads: number | null;
  riskLevel: string | null;
}

const STATUS_ICON: Record<string, React.ReactNode> = {
  pass: <CheckCircle className="w-4 h-4 text-emerald-400" />,
  fail: <XCircle className="w-4 h-4 text-red-400" />,
  warning: <AlertTriangle className="w-4 h-4 text-amber-400" />,
  unknown: <Info className="w-4 h-4 text-muted-foreground" />,
};

const TRUST_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode; bg: string }> = {
  trusted: { label: "Trusted", color: "text-emerald-400", icon: <ShieldCheck className="w-4 h-4" />, bg: "bg-emerald-500/20" },
  neutral: { label: "Unknown", color: "text-amber-400", icon: <Shield className="w-4 h-4" />, bg: "bg-amber-500/20" },
  blacklisted: { label: "Blacklisted", color: "text-red-400", icon: <ShieldX className="w-4 h-4" />, bg: "bg-red-500/20" },
};

function TrustBadge({ level }: { level: string }) {
  const config = TRUST_CONFIG[level] || TRUST_CONFIG.neutral;
  return (
    <Badge variant="secondary" className={`text-xs gap-1.5 px-2.5 py-1 ${config.bg} ${config.color}`}>
      {config.icon} {config.label} Broker
    </Badge>
  );
}

export default function BrokerCheck({ brokerName, brokerCompany, brokerPhone, brokerEmail, loadId, onVerified }: BrokerCheckProps) {
  const [knownBroker, setKnownBroker] = useState<BrokerRecord | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [noApiKey, setNoApiKey] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideSubmitting, setOverrideSubmitting] = useState(false);
  const [overridden, setOverridden] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Lookup broker in local DB on mount
  useEffect(() => {
    if (!brokerCompany || brokerCompany === "—" || brokerCompany === "***") return;
    setLookingUp(true);
    fetch(`/api/brokers/lookup/${encodeURIComponent(brokerCompany)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.broker) setKnownBroker(data.broker);
      })
      .catch(() => {})
      .finally(() => setLookingUp(false));
  }, [brokerCompany]);

  // Run FMCSA verification
  const runVerification = async () => {
    setVerifying(true);
    setResult(null);
    setExpanded(true);
    setCurrentStep(0);

    // Animate through steps
    const stepTimer = setInterval(() => {
      setCurrentStep((prev) => (prev < 4 ? prev + 1 : prev));
    }, 800);

    try {
      const resp = await fetch("/api/broker/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: brokerCompany,
          mcNumber: null,
          dotNumber: null,
        }),
      });
      const data = await resp.json();
      clearInterval(stepTimer);
      setCurrentStep(4);

      if (data.error) {
        setResult(null);
        return;
      }

      setResult(data.result);
      setNoApiKey(data.noApiKey || false);

      // Save broker to DB
      if (data.result) {
        const brokerData: any = {
          legalName: data.result.legalName || brokerCompany,
          dbaName: data.result.dbaName,
          mcNumber: data.result.mcNumber,
          dotNumber: data.result.dotNumber,
          phone: data.result.phone || brokerPhone,
          email: brokerEmail,
          operatingStatus: data.result.step1_operating?.operatingStatus,
          authorityStatus: data.result.step2_authority?.authorityStatus,
          hasBrokerAuthority: data.result.step2_authority?.hasBrokerAuthority ? 1 : 0,
          bondStatus: data.result.step3_insurance?.bondStatus,
          bondAmount: data.result.step3_insurance?.bondAmount,
          insuranceOnFile: data.result.step3_insurance?.insuranceOnFile ? 1 : 0,
          trustLevel: data.result.overallResult === "pass" ? "trusted" : data.result.overallResult === "fail" ? "neutral" : "neutral",
          rawFmcsaData: JSON.stringify(data.result.rawData),
        };

        const saveResp = await fetch("/api/brokers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(brokerData),
        });
        const saveData = await saveResp.json();
        if (saveData.broker) setKnownBroker(saveData.broker);

        // Log audit
        await fetch("/api/broker-checks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            brokerId: saveData.broker?.id,
            loadId,
            checkType: "fmcsa_lookup",
            result: data.result.overallResult,
            details: JSON.stringify({
              step1: data.result.step1_operating,
              step2: data.result.step2_authority,
              step3: data.result.step3_insurance,
              step4: data.result.step4_safety,
              redFlags: data.result.redFlags,
            }),
          }),
        });

        onVerified?.(data.result, saveData.broker?.id);
      }
    } catch (e) {
      clearInterval(stepTimer);
      console.error("Verification failed:", e);
    } finally {
      setVerifying(false);
    }
  };

  // Override handler
  const handleOverride = async () => {
    if (!overrideReason.trim()) return;
    setOverrideSubmitting(true);
    try {
      await fetch("/api/broker-checks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brokerId: knownBroker?.id,
          loadId,
          checkType: "override",
          result: "pass",
          details: JSON.stringify({ originalResult: result?.overallResult, redFlags: result?.redFlags }),
          overrideReason: overrideReason.trim(),
          checkedBy: "dispatcher",
        }),
      });
      setOverridden(true);
      setOverrideOpen(false);
      onVerified?.({ ...result!, overallResult: "pass" }, knownBroker?.id);
    } catch {}
    finally { setOverrideSubmitting(false); }
  };

  const stepLabels = [
    "Operating Status",
    "Broker Authority",
    "Insurance & Bond",
    "Safety Rating",
  ];

  const stepResults = result ? [
    result.step1_operating,
    result.step2_authority,
    result.step3_insurance,
    result.step4_safety,
  ] : [];

  // Determine current visual state
  const effectiveResult = overridden ? "pass" : (result?.overallResult || (knownBroker?.trustLevel === "trusted" ? "pass" : knownBroker?.trustLevel === "blacklisted" ? "fail" : null));
  const showBlocked = effectiveResult === "fail" && !overridden;

  return (
    <div className="border-t border-border pt-3 mt-3">
      {/* Header row */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          {lookingUp ? (
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          ) : knownBroker?.trustLevel === "blacklisted" ? (
            <ShieldX className="w-4 h-4 text-red-400" />
          ) : knownBroker?.trustLevel === "trusted" ? (
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          ) : result ? (
            result.overallResult === "pass" ? <ShieldCheck className="w-4 h-4 text-emerald-400" /> :
            result.overallResult === "fail" ? <ShieldAlert className="w-4 h-4 text-red-400" /> :
            <Shield className="w-4 h-4 text-amber-400" />
          ) : (
            <Shield className="w-4 h-4 text-muted-foreground" />
          )}
          <span className="text-sm font-medium text-foreground">Broker Verification</span>
        </div>

        {/* Trust badge from DB */}
        {knownBroker && <TrustBadge level={knownBroker.trustLevel} />}
        {knownBroker?.trustScore != null && (
          <Badge variant="secondary" className={`text-xs gap-1 ${knownBroker.trustScore >= 70 ? "bg-emerald-500/15 text-emerald-400" : knownBroker.trustScore >= 40 ? "bg-amber-500/15 text-amber-400" : "bg-red-500/15 text-red-400"}`}>
            AI {knownBroker.trustScore}/100
          </Badge>
        )}
        {knownBroker != null && (
          <Badge variant="secondary" className="text-xs bg-secondary text-muted-foreground gap-1">
            {knownBroker.totalLoads ?? 0} loads
            {(knownBroker.weeklyLoads ?? 0) > 0 && (
              <span className="text-[10px] opacity-70">· {knownBroker.weeklyLoads}wk</span>
            )}
          </Badge>
        )}
        {knownBroker?.creditScore != null && (
          <Badge variant="secondary" className="text-xs bg-secondary text-muted-foreground">
            Credit: {knownBroker.creditScore}/100
          </Badge>
        )}
        {overridden && (
          <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-400 gap-1">
            <FileWarning className="w-3 h-3" /> Override Applied
          </Badge>
        )}

        <div className="ml-auto flex gap-2">
          {result && (
            <button onClick={() => setExpanded(!expanded)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {expanded ? "Hide" : "Details"}
            </button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs border-border gap-1.5"
            onClick={runVerification}
            disabled={verifying || !brokerCompany || brokerCompany === "—"}
          >
            {verifying ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Search className="w-3 h-3" />
            )}
            {verifying ? "Checking..." : result ? "Re-check" : "Verify Broker"}
          </Button>
        </div>
      </div>

      {/* Blacklisted warning */}
      {knownBroker?.trustLevel === "blacklisted" && !result && (
        <div className="mt-3 rounded-lg bg-red-500/10 border border-red-500/20 p-3 flex items-start gap-2">
          <ShieldX className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-400">Blacklisted Broker</p>
            <p className="text-xs text-muted-foreground">This broker has been marked as blacklisted. Override requires a written reason.</p>
          </div>
        </div>
      )}

      {/* Verification progress / results */}
      {(verifying || expanded) && (
        <div className="mt-3 space-y-2">
          {/* Step indicators */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stepLabels.map((label, i) => {
              const stepResult = stepResults[i];
              const isActive = verifying && currentStep === i;
              const isDone = currentStep > i || (!verifying && result);

              return (
                <div
                  key={i}
                  className={`rounded-lg p-2.5 transition-all ${
                    isActive
                      ? "bg-primary/10 border border-primary/30 animate-pulse"
                      : isDone && stepResult
                      ? stepResult.status === "pass"
                        ? "bg-emerald-500/10 border border-emerald-500/20"
                        : stepResult.status === "fail"
                        ? "bg-red-500/10 border border-red-500/20"
                        : stepResult.status === "warning"
                        ? "bg-amber-500/10 border border-amber-500/20"
                        : "bg-secondary/60 border border-border"
                      : "bg-secondary/40 border border-border/50"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    {isActive ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    ) : isDone && stepResult ? (
                      STATUS_ICON[stepResult.status]
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full border border-border" />
                    )}
                    <span className="text-[11px] font-medium text-foreground">{label}</span>
                  </div>
                  {isDone && stepResult && (
                    <p className="text-[10px] text-muted-foreground leading-snug">{stepResult.detail}</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Red flags */}
          {result && result.redFlags.length > 0 && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3">
              <p className="text-xs font-medium text-red-400 mb-1.5 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Red Flags ({result.redFlags.length})
              </p>
              <ul className="space-y-1">
                {result.redFlags.map((flag, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <XCircle className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />
                    {flag}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* No API key notice */}
          {noApiKey && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-amber-400">No FMCSA API Key</p>
                <p className="text-[11px] text-muted-foreground">Add your FMCSA API key in Settings → Integrations for live verification.</p>
              </div>
            </div>
          )}

          {/* FMCSA info row */}
          {result?.found && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {result.dotNumber && (
                <div className="bg-secondary/60 rounded-lg p-2">
                  <p className="text-muted-foreground">DOT #</p>
                  <p className="font-mono font-medium text-foreground">{result.dotNumber}</p>
                </div>
              )}
              {result.mcNumber && (
                <div className="bg-secondary/60 rounded-lg p-2">
                  <p className="text-muted-foreground">MC #</p>
                  <p className="font-mono font-medium text-foreground">{result.mcNumber}</p>
                </div>
              )}
              {result.legalName && (
                <div className="bg-secondary/60 rounded-lg p-2">
                  <p className="text-muted-foreground">Legal Name</p>
                  <p className="font-medium text-foreground truncate">{result.legalName}</p>
                </div>
              )}
              {result.phone && (
                <div className="bg-secondary/60 rounded-lg p-2">
                  <p className="text-muted-foreground">FMCSA Phone</p>
                  <p className="font-medium text-foreground">{result.phone}</p>
                </div>
              )}
            </div>
          )}

          {/* Overall result banner */}
          {result && !verifying && (
            <div
              className={`rounded-lg p-3 flex items-center gap-2 ${
                result.overallResult === "pass"
                  ? "bg-emerald-500/10 border border-emerald-500/20"
                  : result.overallResult === "fail"
                  ? "bg-red-500/10 border border-red-500/20"
                  : "bg-amber-500/10 border border-amber-500/20"
              }`}
            >
              {result.overallResult === "pass" ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              ) : result.overallResult === "fail" ? (
                <ShieldX className="w-5 h-5 text-red-400" />
              ) : (
                <Shield className="w-5 h-5 text-amber-400" />
              )}
              <div className="flex-1">
                <p
                  className={`text-sm font-medium ${
                    result.overallResult === "pass"
                      ? "text-emerald-400"
                      : result.overallResult === "fail"
                      ? "text-red-400"
                      : "text-amber-400"
                  }`}
                >
                  {result.overallResult === "pass"
                    ? "Broker Verified — Safe to proceed"
                    : result.overallResult === "fail"
                    ? "Verification Failed — Caution required"
                    : "Partial Verification — Review needed"}
                </p>
              </div>
              {result.overallResult !== "pass" && !overridden && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                  onClick={() => setOverrideOpen(!overrideOpen)}
                >
                  Override
                </Button>
              )}
            </div>
          )}

          {/* Override form */}
          {overrideOpen && (
            <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-4 space-y-3">
              <div className="flex items-start gap-2">
                <FileWarning className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Override Verification Failure</p>
                  <p className="text-xs text-muted-foreground">This action will be logged for audit. Provide a clear reason.</p>
                </div>
              </div>
              <textarea
                className="w-full h-20 rounded-lg bg-secondary border border-border text-sm text-foreground p-3 resize-none focus:outline-none focus:ring-1 focus:ring-amber-500/50"
                placeholder="Enter reason for override (required)..."
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
              />
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="border-border" onClick={() => setOverrideOpen(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5"
                  onClick={handleOverride}
                  disabled={!overrideReason.trim() || overrideSubmitting}
                >
                  {overrideSubmitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldAlert className="w-3 h-3" />}
                  {overrideSubmitting ? "Saving..." : "Confirm Override"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Block accept warning */}
      {showBlocked && !overrideOpen && (
        <div className="mt-2 flex items-center gap-2 text-xs text-red-400">
          <ShieldX className="w-3.5 h-3.5" />
          <span>Accept blocked — verification failed. Override required.</span>
        </div>
      )}
    </div>
  );
}

export { TrustBadge, type BrokerRecord };
