import { Plus, Truck, Wrench, User, ChevronDown, ChevronUp, Edit2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

interface TruckData {
  id: number; name: string; type: string; plate: string; vin: string;
  year: number; make: string; model: string; status: string;
  assignedDriverId: number | null; maxWeight: number; notes: string;
  assignedDriver: { id: number; name: string; phone: string } | null;
}

interface DriverData {
  id: number; name: string; email: string; phone: string;
  cdlNumber: string; cdlState: string; cdlExpiry: string;
  status: string; hireDate: string; notes: string;
  assignedTruck: TruckData | null;
  latestVerification: { status: string; verifiedAt: string } | null;
}

const statusColors: Record<string, string> = {
  available: "bg-emerald-500/20 text-emerald-400",
  in_use: "bg-blue-500/20 text-blue-400",
  maintenance: "bg-amber-500/20 text-amber-400",
  inactive: "bg-zinc-500/20 text-zinc-400",
  active: "bg-emerald-500/20 text-emerald-400",
  on_leave: "bg-amber-500/20 text-amber-400",
};

export default function TrucksDriversPage() {
  const [trucks, setTrucks] = useState<TruckData[]>([]);
  const [driversList, setDrivers] = useState<DriverData[]>([]);
  const [tab, setTab] = useState<"trucks" | "drivers">("trucks");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showAddTruck, setShowAddTruck] = useState(false);
  const [showAddDriver, setShowAddDriver] = useState(false);

  const fetchData = async () => {
    const [tRes, dRes] = await Promise.all([
      fetch("/api/trucks").then(r => r.json()),
      fetch("/api/drivers").then(r => r.json()),
    ]);
    setTrucks(tRes.trucks || []);
    setDrivers(dRes.drivers || []);
  };

  useEffect(() => { fetchData(); }, []);

  const deleteTruck = async (id: number) => {
    if (!confirm("Delete this truck?")) return;
    await fetch(`/api/trucks/${id}`, { method: "DELETE" });
    fetchData();
  };

  const deleteDriver = async (id: number) => {
    if (!confirm("Remove this driver?")) return;
    await fetch(`/api/drivers/${id}`, { method: "DELETE" });
    fetchData();
  };

  const addTruck = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/trucks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"), type: fd.get("type"), plate: fd.get("plate"),
        year: parseInt(fd.get("year") as string) || 2024, make: fd.get("make"),
        model: fd.get("model"), maxWeight: parseInt(fd.get("maxWeight") as string) || 0,
        status: "available",
      }),
    });
    setShowAddTruck(false);
    fetchData();
  };

  const addDriver = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/drivers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone"),
        cdlNumber: fd.get("cdlNumber"), cdlState: fd.get("cdlState"),
        cdlExpiry: fd.get("cdlExpiry"), status: "active",
      }),
    });
    setShowAddDriver(false);
    fetchData();
  };

  const truckStats = {
    total: trucks.length,
    active: trucks.filter(t => t.status === "in_use").length,
    available: trucks.filter(t => t.status === "available").length,
    maintenance: trucks.filter(t => t.status === "maintenance").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Trucks & Drivers</h1>
          <p className="text-sm text-muted-foreground">Manage your fleet vehicles and driver assignments</p>
        </div>
        <Button onClick={() => tab === "trucks" ? setShowAddTruck(true) : setShowAddDriver(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4" /> Add {tab === "trucks" ? "Truck" : "Driver"}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-foreground">{truckStats.total}</div>
          <div className="text-xs text-muted-foreground">Total Trucks</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-blue-400">{truckStats.active}</div>
          <div className="text-xs text-muted-foreground">In Use</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-emerald-400">{truckStats.available}</div>
          <div className="text-xs text-muted-foreground">Available</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-amber-400">{truckStats.maintenance}</div>
          <div className="text-xs text-muted-foreground">Maintenance</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <button onClick={() => setTab("trucks")} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition ${tab === "trucks" ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          <Truck className="w-4 h-4 inline mr-1.5" /> Trucks ({trucks.length})
        </button>
        <button onClick={() => setTab("drivers")} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition ${tab === "drivers" ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          <User className="w-4 h-4 inline mr-1.5" /> Drivers ({driversList.length})
        </button>
      </div>

      {/* Add Truck Modal */}
      {showAddTruck && (
        <div className="gradient-card rounded-xl p-5 border border-emerald-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">Add New Truck</h3>
            <button onClick={() => setShowAddTruck(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={addTruck} className="grid md:grid-cols-3 gap-3">
            <Input name="name" placeholder="Unit name (e.g. Unit 106)" required className="bg-background border-border" />
            <select name="type" required className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">Vehicle Type</option>
              <option value="LARGE STRAIGHT">Large Straight</option>
              <option value="CARGO VAN">Cargo Van</option>
              <option value="BOX TRUCK">Box Truck</option>
              <option value="SPRINTER">Sprinter</option>
              <option value="DRY VAN">Dry Van</option>
              <option value="FLATBED">Flatbed</option>
              <option value="REEFER">Reefer</option>
            </select>
            <Input name="plate" placeholder="License Plate" className="bg-background border-border" />
            <Input name="year" type="number" placeholder="Year" defaultValue="2024" className="bg-background border-border" />
            <Input name="make" placeholder="Make (e.g. Freightliner)" className="bg-background border-border" />
            <Input name="model" placeholder="Model" className="bg-background border-border" />
            <Input name="maxWeight" type="number" placeholder="Max Weight (lbs)" className="bg-background border-border" />
            <div className="md:col-span-2" />
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Save Truck</Button>
          </form>
        </div>
      )}

      {/* Add Driver Modal */}
      {showAddDriver && (
        <div className="gradient-card rounded-xl p-5 border border-emerald-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">Add New Driver</h3>
            <button onClick={() => setShowAddDriver(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={addDriver} className="grid md:grid-cols-3 gap-3">
            <Input name="name" placeholder="Full Name" required className="bg-background border-border" />
            <Input name="email" type="email" placeholder="Email" className="bg-background border-border" />
            <Input name="phone" placeholder="Phone" className="bg-background border-border" />
            <Input name="cdlNumber" placeholder="CDL Number" className="bg-background border-border" />
            <Input name="cdlState" placeholder="CDL State" className="bg-background border-border" />
            <Input name="cdlExpiry" type="date" placeholder="CDL Expiry" className="bg-background border-border" />
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Save Driver</Button>
          </form>
        </div>
      )}

      {/* Trucks List */}
      {tab === "trucks" && (
        <div className="space-y-3">
          {trucks.map(truck => (
            <div key={truck.id} className="gradient-card rounded-xl overflow-hidden">
              <div className="p-4 flex items-center justify-between cursor-pointer" onClick={() => setExpandedId(expandedId === truck.id ? null : truck.id)}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Truck className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{truck.name}</div>
                    <div className="text-xs text-muted-foreground">{truck.year} {truck.make} {truck.model} &middot; {truck.type}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge className={`${statusColors[truck.status]} border-0 text-xs`}>{truck.status.replace("_", " ")}</Badge>
                  {truck.assignedDriver && (
                    <span className="text-xs text-muted-foreground hidden md:inline">
                      <User className="w-3 h-3 inline mr-1" />{truck.assignedDriver.name}
                    </span>
                  )}
                  {expandedId === truck.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </div>
              </div>
              {expandedId === truck.id && (
                <div className="px-4 pb-4 border-t border-border pt-3 grid md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Plate:</span> <span className="text-foreground">{truck.plate || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">VIN:</span> <span className="text-foreground font-mono text-xs">{truck.vin || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Max Weight:</span> <span className="text-foreground">{truck.maxWeight ? `${truck.maxWeight.toLocaleString()} lbs` : "N/A"}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-muted-foreground">Notes:</span> <span className="text-foreground">{truck.notes || "—"}</span>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="outline" className="border-border gap-1" onClick={(e) => { e.stopPropagation(); }}><Edit2 className="w-3 h-3" /> Edit</Button>
                    <Button size="sm" variant="outline" className="border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1" onClick={(e) => { e.stopPropagation(); deleteTruck(truck.id); }}><Trash2 className="w-3 h-3" /> Remove</Button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {trucks.length === 0 && <p className="text-center text-muted-foreground py-8">No trucks added yet</p>}
        </div>
      )}

      {/* Drivers List */}
      {tab === "drivers" && (
        <div className="space-y-3">
          {driversList.map(driver => (
            <div key={driver.id} className="gradient-card rounded-xl overflow-hidden">
              <div className="p-4 flex items-center justify-between cursor-pointer" onClick={() => setExpandedId(expandedId === -driver.id ? null : -driver.id)}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-sm font-bold text-emerald-400">
                    {driver.name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{driver.name}</div>
                    <div className="text-xs text-muted-foreground">{driver.phone} &middot; CDL: {driver.cdlState}-{driver.cdlNumber?.slice(-6)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge className={`${statusColors[driver.status]} border-0 text-xs`}>{driver.status.replace("_", " ")}</Badge>
                  {driver.assignedTruck && (
                    <span className="text-xs text-muted-foreground hidden md:inline">
                      <Truck className="w-3 h-3 inline mr-1" />{driver.assignedTruck.name}
                    </span>
                  )}
                  {driver.latestVerification?.status === "verified" ? (
                    <Badge className="bg-emerald-500/20 text-emerald-400 border-0 text-xs">Verified</Badge>
                  ) : (
                    <Badge className="bg-red-500/20 text-red-400 border-0 text-xs">Unverified</Badge>
                  )}
                </div>
              </div>
              {expandedId === -driver.id && (
                <div className="px-4 pb-4 border-t border-border pt-3 grid md:grid-cols-3 gap-4 text-sm">
                  <div><span className="text-muted-foreground">Email:</span> <a href={`mailto:${driver.email}`} className="text-blue-400">{driver.email}</a></div>
                  <div><span className="text-muted-foreground">CDL Expiry:</span> <span className="text-foreground">{driver.cdlExpiry || "N/A"}</span></div>
                  <div><span className="text-muted-foreground">Hire Date:</span> <span className="text-foreground">{driver.hireDate || "N/A"}</span></div>
                  <div className="md:col-span-2"><span className="text-muted-foreground">Notes:</span> <span className="text-foreground">{driver.notes || "—"}</span></div>
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="outline" className="border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1" onClick={(e) => { e.stopPropagation(); deleteDriver(driver.id); }}><Trash2 className="w-3 h-3" /> Remove</Button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {driversList.length === 0 && <p className="text-center text-muted-foreground py-8">No drivers added yet</p>}
        </div>
      )}
    </div>
  );
}
