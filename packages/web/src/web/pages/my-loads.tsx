import { useState, useEffect, useCallback, useRef } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Clock, ArrowRight, CheckCircle, DollarSign, Loader2, Package, Trash2,
  Phone, AtSign, MapPin, Navigation, Truck, PackageCheck, Upload,
  FileText, Camera, Timer, AlertTriangle, ChevronDown, ChevronUp
} from "lucide-react";

// ═══════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════

interface MyLoad {
  actionId: number;
  loadId: number;
  action: "accepted" | "countered";
  counterAmount: number | null;
  notes: string | null;
  actionStatus: string;
  actionDate: string;
  id: number;
  orderId: string;
  pickupCity: string;
  pickupState: string;
  pickupDate: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryDate: string;
  miles: number;
  vehicleRequired: string;
  weight: number;
  postedAmount: number;
  brokerCompany: string;
  brokerName: string;
  brokerPhone: string;
  brokerEmail: string;
  notes_load: string;
  createdAt: string;
  // Lifecycle
  currentStatus: string | null;
  currentStatusAt: string | null;
  totalDetentionMinutes: number;
}

interface TimelineEntry {
  id: number;
  status: string;
  gpsLat: number | null;
  gpsLng: number | null;
  notes: string | null;
  detentionMinutes: number | null;
  createdAt: string;
}

interface DocEntry {
  id: number;
  type: string;
  fileName: string;
  fileUrl: string;
  notes: string | null;
  createdAt: string;
}

// ═══════════════════════════════════════════════════════
// CONSTANTS & HELPERS
// ═══════════════════════════════════════════════════════

const LIFECYCLE_STEPS = [
  { key: "booked", label: "Booked", icon: Package },
  { key: "en_route_pickup", label: "En Route", icon: Truck },
  { key: "at_pickup", label: "At Pickup", icon: MapPin },
  { key: "loaded", label: "Loaded", icon: PackageCheck },
  { key: "in_transit", label: "In Transit", icon: Navigation },
  { key: "at_delivery", label: "At Delivery", icon: MapPin },
  { key: "delivered", label: "Delivered", icon: CheckCircle },
];

const STATUS_COLORS: Record<string, string> = {
  booked: "text-blue-400",
  en_route_pickup: "text-cyan-400",
  at_pickup: "text-amber-400",
  loaded: "text-purple-400",
  in_transit: "text-primary",
  at_delivery: "text-amber-400",
  delivered: "text-emerald-400",
};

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

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

// ═══════════════════════════════════════════════════════
// LIFECYCLE PROGRESS BAR
// ═══════════════════════════════════════════════════════

function LifecycleBar({ currentStatus }: { currentStatus: string }) {
  const currentIdx = LIFECYCLE_STEPS.findIndex(s => s.key === currentStatus);

  return (
    <div className="flex items-center gap-1 w-full overflow-x-auto py-2">
      {LIFECYCLE_STEPS.map((step, idx) => {
        const Icon = step.icon;
        const isDone = idx <= currentIdx;
        const isCurrent = idx === currentIdx;
        return (
          <div key={step.key} className="flex items-center flex-1 min-w-0">
            <div className={`flex flex-col items-center gap-1 ${isCurrent ? "scale-110" : ""} transition-transform`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${isDone ? (isCurrent ? "bg-primary text-white ring-2 ring-primary/40" : "bg-emerald-500/20 text-emerald-400") : "bg-secondary text-muted-foreground"}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span className={`text-[10px] font-medium whitespace-nowrap ${isDone ? (isCurrent ? "text-primary" : "text-emerald-400") : "text-muted-foreground"}`}>{step.label}</span>
            </div>
            {idx < LIFECYCLE_STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 rounded ${idx < currentIdx ? "bg-emerald-400" : "bg-secondary"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// STATUS UPDATE BUTTONS
// ═══════════════════════════════════════════════════════

function StatusButtons({ load, onUpdate }: { load: MyLoad; onUpdate: () => void }) {
  const [updating, setUpdating] = useState(false);
  const currentIdx = LIFECYCLE_STEPS.findIndex(s => s.key === load.currentStatus);
  const nextStep = currentIdx < LIFECYCLE_STEPS.length - 1 ? LIFECYCLE_STEPS[currentIdx + 1] : null;

  if (!nextStep || load.currentStatus === "delivered") return null;

  const handleStatusUpdate = async () => {
    setUpdating(true);
    try {
      // Try getting GPS
      let gpsLat: number | undefined;
      let gpsLng: number | undefined;
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
        });
        gpsLat = pos.coords.latitude;
        gpsLng = pos.coords.longitude;
      } catch {}

      const resp = await fetch(`/api/loads/${load.loadId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStep.key, gpsLat, gpsLng }),
      });
      const data = await resp.json();
      if (resp.ok) {
        onUpdate();
      } else {
        alert(data.error || "Failed to update status");
      }
    } catch {
      alert("Network error");
    } finally {
      setUpdating(false);
    }
  };

  const NextIcon = nextStep.icon;

  // Color based on next action
  const btnClass = nextStep.key === "delivered"
    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
    : "gradient-button text-white";

  return (
    <Button className={`gap-2 ${btnClass}`} onClick={handleStatusUpdate} disabled={updating}>
      {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <NextIcon className="w-4 h-4" />}
      {updating ? "Updating..." : nextStep.label === "En Route" ? "Start Route to Pickup" : nextStep.label === "At Pickup" ? "Arrived at Pickup" : nextStep.label === "Loaded" ? "Loaded & Ready" : nextStep.label === "In Transit" ? "Departed — In Transit" : nextStep.label === "At Delivery" ? "Arrived at Delivery" : nextStep.label === "Delivered" ? "Mark Delivered" : nextStep.label}
    </Button>
  );
}

// ═══════════════════════════════════════════════════════
// DOCUMENT SECTION
// ═══════════════════════════════════════════════════════

function DocumentSection({ loadId, currentStatus }: { loadId: number; currentStatus: string }) {
  const [docs, setDocs] = useState<DocEntry[]>([]);
  const [uploading, setUploading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadType, setUploadType] = useState<string>("bol");

  const fetchDocs = useCallback(async () => {
    try {
      const resp = await fetch(`/api/loads/${loadId}/documents`);
      const data = await resp.json();
      setDocs(data.documents || []);
    } catch {}
  }, [loadId]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      // Create a fake URL for demo (in production, upload to S3/R2)
      const fakeUrl = URL.createObjectURL(file);
      await fetch(`/api/loads/${loadId}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: uploadType,
          fileName: file.name,
          fileUrl: fakeUrl,
        }),
      });
      fetchDocs();
    } catch {
      alert("Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const hasBOL = docs.some(d => d.type === "bol");
  const hasPOD = docs.some(d => d.type === "pod");
  const showBolPrompt = ["at_pickup", "loaded"].includes(currentStatus) && !hasBOL;
  const showPodPrompt = ["at_delivery", "delivered"].includes(currentStatus) && !hasPOD;

  return (
    <div className="space-y-2">
      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-2 text-sm font-medium text-foreground w-full">
        <FileText className="w-4 h-4 text-primary" />
        Documents ({docs.length})
        {(showBolPrompt || showPodPrompt) && <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />}
        {expanded ? <ChevronUp className="w-4 h-4 ml-auto text-muted-foreground" /> : <ChevronDown className="w-4 h-4 ml-auto text-muted-foreground" />}
      </button>

      {expanded && (
        <div className="space-y-3 pl-6">
          {/* Upload prompts */}
          {showBolPrompt && (
            <div className="gradient-alert rounded-lg p-3 flex items-center gap-3">
              <Camera className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Upload BOL</p>
                <p className="text-xs text-muted-foreground">Take a photo of the Bill of Lading at pickup</p>
              </div>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleUpload} />
              <Button size="sm" className="gradient-button text-white gap-1" onClick={() => { setUploadType("bol"); fileRef.current?.click(); }} disabled={uploading}>
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} BOL
              </Button>
            </div>
          )}
          {showPodPrompt && (
            <div className="gradient-alert rounded-lg p-3 flex items-center gap-3">
              <Camera className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Upload POD</p>
                <p className="text-xs text-muted-foreground">Take a photo of Proof of Delivery</p>
              </div>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleUpload} />
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1" onClick={() => { setUploadType("pod"); fileRef.current?.click(); }} disabled={uploading}>
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} POD
              </Button>
            </div>
          )}

          {/* General upload */}
          <div className="flex gap-2 items-center">
            <select className="h-8 px-2 rounded-md bg-secondary border border-border text-xs text-foreground" value={uploadType} onChange={(e) => setUploadType(e.target.value)}>
              <option value="bol">BOL</option>
              <option value="pod">POD</option>
              <option value="rate_confirmation">Rate Confirmation</option>
              <option value="photo">Photo</option>
              <option value="invoice">Invoice</option>
            </select>
            <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleUpload} />
            <Button size="sm" variant="outline" className="border-border gap-1 text-xs" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Upload
            </Button>
          </div>

          {/* Document list */}
          {docs.length > 0 && (
            <div className="space-y-1.5">
              {docs.map((doc) => (
                <div key={doc.id} className="flex items-center gap-2 bg-secondary/50 rounded-lg p-2 border border-border">
                  <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{doc.fileName}</p>
                    <p className="text-[10px] text-muted-foreground">{doc.type.toUpperCase()} • {timeAgo(doc.createdAt)}</p>
                  </div>
                  <Badge variant="secondary" className={`text-[10px] ${doc.type === "bol" ? "bg-blue-500/20 text-blue-400" : doc.type === "pod" ? "bg-emerald-500/20 text-emerald-400" : "bg-secondary text-muted-foreground"}`}>
                    {doc.type.toUpperCase()}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// LOAD CARD — Full lifecycle
// ═══════════════════════════════════════════════════════

function MyLoadCard({ load, onRemove, onUpdate }: { load: MyLoad; onRemove: (id: number) => void; onUpdate: () => void }) {
  const [removing, setRemoving] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);

  const effectiveAmount = load.action === "countered" && load.counterAmount ? load.counterAmount : load.postedAmount;
  const ratePerMile = load.miles > 0 && effectiveAmount > 0 ? `$${(effectiveAmount / load.miles).toFixed(2)}/mi` : "";
  const isAccepted = load.action === "accepted";
  const isDelivered = load.currentStatus === "delivered";

  const handleRemove = async () => {
    if (!confirm("Remove this load from My Loads?")) return;
    setRemoving(true);
    try { await fetch(`/api/loads/${load.loadId}/action`, { method: "DELETE" }); onRemove(load.loadId); }
    catch { alert("Failed to remove"); } finally { setRemoving(false); }
  };

  const loadTimeline = async () => {
    try {
      const resp = await fetch(`/api/loads/${load.loadId}/timeline`);
      const data = await resp.json();
      setTimeline(data.timeline || []);
      setShowTimeline(!showTimeline);
    } catch {}
  };

  // On-site timer — if at_pickup or at_delivery, show live timer
  const [onSiteMinutes, setOnSiteMinutes] = useState(0);
  const isOnSite = load.currentStatus === "at_pickup" || load.currentStatus === "at_delivery";

  useEffect(() => {
    if (!isOnSite || !load.currentStatusAt) return;
    const calc = () => {
      const mins = Math.round((Date.now() - new Date(load.currentStatusAt!).getTime()) / 60000);
      setOnSiteMinutes(Math.max(0, mins));
    };
    calc();
    const i = setInterval(calc, 30000);
    return () => clearInterval(i);
  }, [isOnSite, load.currentStatusAt]);

  return (
    <div className={`gradient-card rounded-xl p-5 space-y-4 ${isDelivered ? "ring-1 ring-emerald-500/20" : ""}`}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs border-primary/30 text-primary font-mono">{load.orderId}</Badge>
            <Badge className={`text-xs border-0 ${load.action === "accepted" ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"}`}>
              {load.action === "accepted" ? <><CheckCircle className="w-3 h-3 mr-1" /> Accepted</> : <><DollarSign className="w-3 h-3 mr-1" /> Countered</>}
            </Badge>
            {isAccepted && load.currentStatus && (
              <Badge className={`text-xs border-0 ${STATUS_COLORS[load.currentStatus] || "text-muted-foreground"} bg-white/5`}>
                {LIFECYCLE_STEPS.find(s => s.key === load.currentStatus)?.label || load.currentStatus}
              </Badge>
            )}
            {load.vehicleRequired && <Badge variant="secondary" className="text-xs bg-primary/20 text-primary">{load.vehicleRequired}</Badge>}
            <span className="text-xs text-muted-foreground">{timeAgo(load.actionDate)}</span>
          </div>

          <h3 className="text-xl font-semibold text-foreground flex items-center gap-2">
            {load.pickupCity}, {load.pickupState}
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            {load.deliveryCity}, {load.deliveryState}
          </h3>
        </div>

        <div className="flex flex-col items-end gap-2">
          <p className="text-2xl font-bold text-foreground">${effectiveAmount?.toLocaleString() || "0"}</p>
          {ratePerMile && <p className="text-xs text-muted-foreground">{ratePerMile}</p>}
        </div>
      </div>

      {/* Lifecycle bar — only for accepted loads */}
      {isAccepted && load.currentStatus && (
        <LifecycleBar currentStatus={load.currentStatus} />
      )}

      {/* On-site detention timer */}
      {isOnSite && (
        <div className={`flex items-center gap-3 rounded-lg p-3 ${onSiteMinutes > 30 ? "bg-red-500/10 border border-red-500/20" : "bg-secondary/60"}`}>
          <Timer className={`w-5 h-5 ${onSiteMinutes > 30 ? "text-red-400 animate-pulse" : "text-muted-foreground"}`} />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">
              On-site: {formatDuration(onSiteMinutes)}
              {onSiteMinutes > 30 && <span className="text-red-400 ml-2">({onSiteMinutes - 30}m detention)</span>}
            </p>
            <p className="text-xs text-muted-foreground">Free time: 30 min</p>
          </div>
        </div>
      )}

      {/* Total detention if any */}
      {load.totalDetentionMinutes > 0 && !isOnSite && (
        <div className="flex items-center gap-2 text-xs">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-amber-400 font-medium">Total detention: {formatDuration(load.totalDetentionMinutes)}</span>
        </div>
      )}

      {/* Load details */}
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        {load.pickupDate && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Pickup: {load.pickupDate}</span>}
        {load.deliveryDate && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Delivery: {load.deliveryDate}</span>}
        {load.miles > 0 && <span>{load.miles.toLocaleString()} mi</span>}
        {load.weight > 0 && <span>{load.weight.toLocaleString()} lbs</span>}
      </div>

      {/* Broker info with click-to-call/email */}
      <div className="flex flex-wrap gap-4 text-sm items-center">
        {load.brokerCompany && <span className="text-muted-foreground">Broker: <span className="text-foreground">{load.brokerCompany}</span></span>}
        {load.brokerPhone && load.brokerPhone !== "—" && (
          <a href={`tel:${load.brokerPhone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-1 text-emerald-400 hover:underline">
            <Phone className="w-3 h-3" /> {load.brokerPhone}
          </a>
        )}
        {load.brokerEmail && load.brokerEmail !== "—" && (
          <a href={`mailto:${load.brokerEmail}`} className="inline-flex items-center gap-1 text-blue-400 hover:underline">
            <AtSign className="w-3 h-3" /> Email
          </a>
        )}
      </div>

      {/* Counter info */}
      {load.action === "countered" && load.counterAmount && (
        <div className="gradient-alert rounded-lg p-3 inline-flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-amber-400" />
          <span className="text-sm text-foreground">
            Counter: <strong>${load.counterAmount.toLocaleString()}</strong>
            {load.postedAmount > 0 && <span className="text-muted-foreground ml-2">(original: ${load.postedAmount.toLocaleString()})</span>}
          </span>
        </div>
      )}

      {/* Documents section */}
      {isAccepted && (
        <DocumentSection loadId={load.loadId} currentStatus={load.currentStatus || "booked"} />
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2 items-center border-t border-border pt-4">
        {/* Status update button */}
        {isAccepted && !isDelivered && (
          <StatusButtons load={load} onUpdate={onUpdate} />
        )}

        {isDelivered && (
          <Badge variant="secondary" className="text-sm bg-emerald-500/20 text-emerald-400 px-4 py-2 gap-1">
            <CheckCircle className="w-4 h-4" /> Delivered
          </Badge>
        )}

        {/* Timeline toggle */}
        {isAccepted && (
          <Button variant="outline" size="sm" className="border-border gap-1 text-xs ml-auto" onClick={loadTimeline}>
            <Clock className="w-3 h-3" /> {showTimeline ? "Hide" : "Show"} Timeline
          </Button>
        )}

        <Button variant="outline" size="sm" className="border-border text-muted-foreground hover:text-red-400 hover:border-red-400/30 gap-1" onClick={handleRemove} disabled={removing}>
          {removing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} Remove
        </Button>
      </div>

      {/* Timeline view */}
      {showTimeline && timeline.length > 0 && (
        <div className="bg-secondary/30 rounded-lg p-4 space-y-3">
          <p className="text-sm font-medium text-foreground">Timeline</p>
          {timeline.map((entry, idx) => {
            const step = LIFECYCLE_STEPS.find(s => s.key === entry.status);
            const StepIcon = step?.icon || Clock;
            return (
              <div key={entry.id} className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center ${idx === timeline.length - 1 ? "bg-primary text-white" : "bg-emerald-500/20 text-emerald-400"}`}>
                    <StepIcon className="w-3.5 h-3.5" />
                  </div>
                  {idx < timeline.length - 1 && <div className="w-0.5 h-6 bg-border mt-1" />}
                </div>
                <div className="flex-1 pb-2">
                  <p className="text-sm font-medium text-foreground">{step?.label || entry.status}</p>
                  <p className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleString()}</p>
                  {entry.detentionMinutes != null && entry.detentionMinutes > 0 && (
                    <p className="text-xs text-amber-400 mt-0.5">Detention: {entry.detentionMinutes} min</p>
                  )}
                  {entry.gpsLat && entry.gpsLng && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">GPS: {entry.gpsLat.toFixed(4)}, {entry.gpsLng.toFixed(4)}</p>
                  )}
                  {entry.notes && <p className="text-xs text-muted-foreground mt-0.5 italic">{entry.notes}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════

export default function MyLoadsPage() {
  const [myLoads, setMyLoads] = useState<MyLoad[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMyLoads = useCallback(async () => {
    try {
      const resp = await fetch("/api/loads/my");
      const data = await resp.json();
      setMyLoads(data.loads || []);
    } catch (e) { console.error("Failed to fetch my loads:", e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchMyLoads(); }, [fetchMyLoads]);
  useEffect(() => { const i = setInterval(fetchMyLoads, 15000); return () => clearInterval(i); }, [fetchMyLoads]);

  const handleRemove = (loadId: number) => {
    setMyLoads((prev) => prev.filter((l) => l.loadId !== loadId));
  };

  const accepted = myLoads.filter((l) => l.action === "accepted");
  const countered = myLoads.filter((l) => l.action === "countered");
  const active = accepted.filter((l) => l.currentStatus !== "delivered");
  const completed = accepted.filter((l) => l.currentStatus === "delivered");

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <Tabs defaultValue="active" className="space-y-4">
      <TabsList className="bg-secondary border border-border">
        <TabsTrigger value="active">Active ({active.length})</TabsTrigger>
        <TabsTrigger value="completed">Completed ({completed.length})</TabsTrigger>
        <TabsTrigger value="countered">Countered ({countered.length})</TabsTrigger>
        <TabsTrigger value="all">All ({myLoads.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="active" className="space-y-4">
        {active.length > 0 ? active.map((load) => (
          <MyLoadCard key={load.actionId} load={load} onRemove={handleRemove} onUpdate={fetchMyLoads} />
        )) : (
          <div className="gradient-card rounded-xl p-12 text-center">
            <Truck className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No active loads</h3>
            <p className="text-sm text-muted-foreground">Accept loads from Available Loads to start tracking them here.</p>
          </div>
        )}
      </TabsContent>

      <TabsContent value="completed" className="space-y-4">
        {completed.length > 0 ? completed.map((load) => (
          <MyLoadCard key={load.actionId} load={load} onRemove={handleRemove} onUpdate={fetchMyLoads} />
        )) : (
          <div className="gradient-card rounded-xl p-12 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No completed loads</h3>
            <p className="text-sm text-muted-foreground">Delivered loads will appear here.</p>
          </div>
        )}
      </TabsContent>

      <TabsContent value="countered" className="space-y-4">
        {countered.length > 0 ? countered.map((load) => (
          <MyLoadCard key={load.actionId} load={load} onRemove={handleRemove} onUpdate={fetchMyLoads} />
        )) : (
          <div className="gradient-card rounded-xl p-12 text-center">
            <DollarSign className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No counter offers</h3>
            <p className="text-sm text-muted-foreground">Counter offers you send will appear here.</p>
          </div>
        )}
      </TabsContent>

      <TabsContent value="all" className="space-y-4">
        {myLoads.length > 0 ? myLoads.map((load) => (
          <MyLoadCard key={load.actionId} load={load} onRemove={handleRemove} onUpdate={fetchMyLoads} />
        )) : (
          <div className="gradient-card rounded-xl p-12 text-center">
            <Package className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No loads yet</h3>
            <p className="text-sm text-muted-foreground">Accept or counter loads from the Available Loads page.</p>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
