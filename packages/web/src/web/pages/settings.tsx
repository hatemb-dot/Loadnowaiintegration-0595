import { User, Bell, Building, Globe, Save, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useState, useEffect } from "react";

export default function SettingsPage() {
  const [settingsMap, setSettingsMap] = useState<Record<string, Record<string, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchSettings = async () => {
    const res = await fetch("/api/settings").then(r => r.json());
    setSettingsMap(res.settings || {});
  };

  useEffect(() => { fetchSettings(); }, []);

  const getSetting = (key: string, fallback = "") => {
    for (const cat of Object.values(settingsMap)) {
      if (cat[key] !== undefined) return cat[key];
    }
    return fallback;
  };

  const saveBulk = async (items: Array<{ key: string; value: string; category: string }>) => {
    setSaving(true);
    await fetch("/api/settings/bulk", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: items }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    fetchSettings();
  };

  const saveProfile = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    saveBulk([
      { key: "owner_name", value: fd.get("owner_name") as string, category: "profile" },
      { key: "owner_email", value: fd.get("owner_email") as string, category: "profile" },
    ]);
  };

  const saveCompany = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    saveBulk([
      { key: "company_name", value: fd.get("company_name") as string, category: "company" },
      { key: "company_mc", value: fd.get("company_mc") as string, category: "company" },
      { key: "company_dot", value: fd.get("company_dot") as string, category: "company" },
      { key: "company_phone", value: fd.get("company_phone") as string, category: "company" },
      { key: "company_address", value: fd.get("company_address") as string, category: "company" },
      { key: "factoring_company", value: fd.get("factoring_company") as string, category: "company" },
      { key: "factoring_rate", value: fd.get("factoring_rate") as string, category: "company" },
    ]);
  };

  const toggleNotif = async (key: string, current: string) => {
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value: current === "true" ? "false" : "true", category: "notifications" }),
    });
    fetchSettings();
  };

  const saveIntegrations = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    saveBulk([
      { key: "auto_sync_interval", value: fd.get("auto_sync_interval") as string, category: "integrations" },
      { key: "fuel_cost_per_mile", value: fd.get("fuel_cost_per_mile") as string, category: "integrations" },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your account, company, and preferences</p>
        </div>
        {saved && <span className="text-sm text-emerald-400">Saved!</span>}
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="profile" className="gap-1.5"><User className="w-3.5 h-3.5" /> Profile</TabsTrigger>
          <TabsTrigger value="company" className="gap-1.5"><Building className="w-3.5 h-3.5" /> Company</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5"><Bell className="w-3.5 h-3.5" /> Notifications</TabsTrigger>
          <TabsTrigger value="integrations" className="gap-1.5"><Globe className="w-3.5 h-3.5" /> Integrations</TabsTrigger>
        </TabsList>

        {/* Profile */}
        <TabsContent value="profile">
          <form onSubmit={saveProfile} className="gradient-card rounded-xl p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Profile Information</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Full Name</label>
                <Input name="owner_name" defaultValue={getSetting("owner_name")} className="bg-background border-border" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Email</label>
                <Input name="owner_email" type="email" defaultValue={getSetting("owner_email")} className="bg-background border-border" />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Profile
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* Company */}
        <TabsContent value="company">
          <form onSubmit={saveCompany} className="gradient-card rounded-xl p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Company Information</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Company Name</label>
                <Input name="company_name" defaultValue={getSetting("company_name")} className="bg-background border-border" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">MC Number</label>
                <Input name="company_mc" defaultValue={getSetting("company_mc")} className="bg-background border-border" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">DOT Number</label>
                <Input name="company_dot" defaultValue={getSetting("company_dot")} className="bg-background border-border" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Phone</label>
                <Input name="company_phone" defaultValue={getSetting("company_phone")} className="bg-background border-border" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-muted-foreground block mb-1">Address</label>
                <Input name="company_address" defaultValue={getSetting("company_address")} className="bg-background border-border" />
              </div>
            </div>

            <h3 className="font-semibold text-foreground pt-4">Factoring</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Factoring Company</label>
                <Input name="factoring_company" defaultValue={getSetting("factoring_company")} className="bg-background border-border" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Factoring Rate (%)</label>
                <Input name="factoring_rate" type="number" step="0.1" defaultValue={getSetting("factoring_rate")} className="bg-background border-border" />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Company
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications">
          <div className="gradient-card rounded-xl p-6 space-y-5">
            <h3 className="font-semibold text-foreground">Notification Preferences</h3>
            {[
              { key: "notify_new_loads", label: "New Load Alerts", desc: "Get notified when new loads match your preferences" },
              { key: "notify_counter_response", label: "Counter Offer Responses", desc: "Alerts when brokers respond to your counter offers" },
              { key: "notify_compliance_due", label: "Compliance Deadlines", desc: "Reminders for upcoming IFTA, IRP, and insurance deadlines" },
              { key: "notify_driver_verification", label: "Driver Verification", desc: "Alerts when driver verification is overdue" },
            ].map(item => (
              <div key={item.key} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div>
                  <div className="font-medium text-foreground text-sm">{item.label}</div>
                  <div className="text-xs text-muted-foreground">{item.desc}</div>
                </div>
                <Switch
                  checked={getSetting(item.key) === "true"}
                  onCheckedChange={() => toggleNotif(item.key, getSetting(item.key))}
                />
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Integrations */}
        <TabsContent value="integrations">
          <form onSubmit={saveIntegrations} className="gradient-card rounded-xl p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Integration Settings</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Auto-sync Interval (seconds)</label>
                <Input name="auto_sync_interval" type="number" defaultValue={getSetting("auto_sync_interval", "30")} className="bg-background border-border" />
                <p className="text-xs text-muted-foreground mt-1">How often to check for new load opportunities</p>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Fuel Cost Per Mile ($)</label>
                <Input name="fuel_cost_per_mile" type="number" step="0.01" defaultValue={getSetting("fuel_cost_per_mile", "0.65")} className="bg-background border-border" />
                <p className="text-xs text-muted-foreground mt-1">Used for profit calculations on load cards</p>
              </div>
            </div>

            <div className="gradient-card rounded-lg p-4 bg-blue-500/5 border border-blue-500/20">
              <h4 className="text-sm font-medium text-blue-400 mb-1">Connected Services</h4>
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Load Aggregation — Real-time load feed active
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Database — Secure data storage
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
              </Button>
            </div>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
