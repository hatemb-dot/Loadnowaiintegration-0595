import { Plus, ShieldCheck, ShieldAlert, Mail, Phone, Trash2, X, Edit2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

interface TeamMember {
  id: number; name: string; email: string; role: string; phone: string;
  avatar: string; color: string; status: string; lastActive: string | null;
  verified: number;
}

const roleColors: Record<string, string> = {
  "Fleet Owner": "bg-blue-500/20 text-blue-400",
  Dispatcher: "bg-purple-500/20 text-purple-400",
  Driver: "bg-emerald-500/20 text-emerald-400",
  Admin: "bg-cyan-500/20 text-cyan-400",
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-500/20 text-emerald-400",
  invited: "bg-amber-500/20 text-amber-400",
  inactive: "bg-zinc-500/20 text-zinc-400",
};

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [showInvite, setShowInvite] = useState(false);

  const fetchData = async () => {
    const res = await fetch("/api/team").then(r => r.json());
    setMembers(res.members || []);
  };

  useEffect(() => { fetchData(); }, []);

  const inviteMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"), email: fd.get("email"),
        role: fd.get("role"), phone: fd.get("phone") || null,
      }),
    });
    setShowInvite(false);
    fetchData();
  };

  const removeMember = async (id: number) => {
    if (!confirm("Remove this team member?")) return;
    await fetch(`/api/team/${id}`, { method: "DELETE" });
    fetchData();
  };

  const updateRole = async (id: number, role: string) => {
    await fetch(`/api/team/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    fetchData();
  };

  const timeAgo = (d: string | null) => {
    if (!d) return "Never";
    const ms = Date.now() - new Date(d).getTime();
    const mins = Math.floor(ms / 60000);
    if (mins < 1) return "Now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const grouped = {
    owners: members.filter(m => m.role === "Fleet Owner" || m.role === "Admin"),
    dispatchers: members.filter(m => m.role === "Dispatcher"),
    drivers: members.filter(m => m.role === "Driver"),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Team Management</h1>
          <p className="text-sm text-muted-foreground">Manage your fleet's team members, roles, and access</p>
        </div>
        <Button onClick={() => setShowInvite(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4" /> Invite Member
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-foreground">{members.length}</div>
          <div className="text-xs text-muted-foreground">Total Members</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-emerald-400">{members.filter(m => m.status === "active").length}</div>
          <div className="text-xs text-muted-foreground">Active</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-blue-400">{members.filter(m => m.verified).length}</div>
          <div className="text-xs text-muted-foreground">Verified</div>
        </div>
        <div className="gradient-card rounded-xl p-4">
          <div className="text-2xl font-bold text-amber-400">{members.filter(m => m.status === "invited").length}</div>
          <div className="text-xs text-muted-foreground">Pending Invite</div>
        </div>
      </div>

      {/* Invite Form */}
      {showInvite && (
        <div className="gradient-card rounded-xl p-5 border border-emerald-500/30">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-foreground">Invite Team Member</h3>
            <button onClick={() => setShowInvite(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <form onSubmit={inviteMember} className="grid md:grid-cols-4 gap-3">
            <Input name="name" placeholder="Full name" required className="bg-background border-border" />
            <Input name="email" type="email" placeholder="Email" required className="bg-background border-border" />
            <Input name="phone" placeholder="Phone (optional)" className="bg-background border-border" />
            <select name="role" required className="bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground">
              <option value="">Role</option>
              <option value="Dispatcher">Dispatcher</option>
              <option value="Driver">Driver</option>
              <option value="Admin">Admin</option>
            </select>
            <div className="md:col-span-3" />
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Send Invite</Button>
          </form>
        </div>
      )}

      {/* Team Sections */}
      {Object.entries(grouped).map(([group, groupMembers]) => groupMembers.length > 0 && (
        <div key={group} className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            {group === "owners" ? "Owners & Admins" : group === "dispatchers" ? "Dispatchers" : "Drivers"} ({groupMembers.length})
          </h3>
          <div className="space-y-2">
            {groupMembers.map(member => (
              <div key={member.id} className="gradient-card rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full ${member.color || "bg-blue-500"} flex items-center justify-center text-white text-sm font-bold`}>
                    {member.avatar || member.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{member.name}</span>
                      {member.verified ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <a href={`mailto:${member.email}`} className="hover:text-blue-400">{member.email}</a>
                      {member.phone && (
                        <>
                          <span>&middot;</span>
                          <a href={`tel:${member.phone.replace(/[^0-9+]/g, "")}`} className="hover:text-blue-400">{member.phone}</a>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right hidden md:block">
                    <div className="text-xs text-muted-foreground">Last active: {timeAgo(member.lastActive)}</div>
                  </div>
                  <Badge className={`${roleColors[member.role]} border-0 text-xs`}>{member.role}</Badge>
                  <Badge className={`${statusColors[member.status]} border-0 text-xs`}>{member.status}</Badge>
                  {member.role !== "Fleet Owner" && (
                    <button onClick={() => removeMember(member.id)} className="text-muted-foreground hover:text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {members.length === 0 && <p className="text-center text-muted-foreground py-8">No team members yet</p>}
    </div>
  );
}
