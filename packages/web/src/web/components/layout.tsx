import { useLocation, Link } from "wouter";
import {
  LayoutDashboard, Package, PackageCheck, Truck, DollarSign,
  MessageSquare, Fuel, Shield, Wallet, Users, Fingerprint,
  AlertTriangle, Phone, Settings, Search, Bell, ChevronDown,
  Crown, Menu, X, HelpCircle, LogOut, Brain, Cpu
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { currentUser } from "@/lib/data";
import { useState, useRef, useEffect } from "react";
import { authClient } from "@/lib/auth-client";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/available-loads", label: "Available Loads", icon: Package },
  { path: "/my-loads", label: "My Loads", icon: PackageCheck },
  { path: "/trucks-drivers", label: "Trucks & Drivers", icon: Truck },
  { path: "/rate-rules", label: "Rate Rules", icon: DollarSign },
  { path: "/negotiations", label: "Negotiations", icon: MessageSquare },
  { path: "/fuel-expenses", label: "Fuel & Expenses", icon: Fuel },
  { path: "/compliance", label: "Compliance", icon: Shield, badge: "dot" },
  { path: "/settlements", label: "Settlements", icon: Wallet, badge: "$2.2k" },
  { path: "/team", label: "Team Management", icon: Users, badge: "5" },
  { path: "/verification", label: "Verification", icon: Fingerprint, badge: "1" },
  { path: "/broker-database", label: "Broker Database", icon: Shield },
  { path: "/ai-research", label: "AI Research", icon: Brain },
  { path: "/fleet-intelligence", label: "Fleet Intelligence", icon: Cpu },
  { path: "/incidents", label: "Incidents", icon: AlertTriangle },
  { path: "/emergency", label: "Emergency & Roadside", icon: Phone },
  { path: "/settings", label: "Settings", icon: Settings },
  { path: "/help", label: "Help", icon: HelpCircle },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { data: session } = authClient.useSession();

  // Close user menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleSignOut() {
    await authClient.signOut();
    setLocation("/login");
  }

  const displayName = session?.user?.name || currentUser.name;
  const displayEmail = session?.user?.email || currentUser.email;
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-[240px] flex flex-col bg-sidebar border-r border-sidebar-border transition-transform lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
          <Link href="/" className="flex items-center gap-3 cursor-pointer">
            <img src="/logo.png" alt="LoadNow AI" className="h-10 w-10 object-contain" />
            <span className="font-bold text-lg text-foreground tracking-tight">LoadNow AI</span>
          </Link>
          <button className="ml-auto lg:hidden text-muted-foreground" onClick={() => setMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2 px-3">
          {navItems.map(({ path, label, icon: Icon, badge: badgeVal }) => {
            const isActive = location === path || (path === "/dashboard" && location === "/");
            return (
              <button
                key={path}
                onClick={() => { setLocation(path); setMobileOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all mb-0.5 ${
                  isActive
                    ? "gradient-sidebar-active text-white shadow-lg shadow-primary/20"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{label}</span>
                {badgeVal === "dot" && (
                  <span className="ml-auto w-2.5 h-2.5 rounded-full bg-amber-400" />
                )}
                {badgeVal && badgeVal !== "dot" && (
                  <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0 h-5 bg-white/10 text-white/80 border-0">
                    {badgeVal}
                  </Badge>
                )}
              </button>
            );
          })}
        </nav>

        {/* Plan info */}
        <div className="px-4 py-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-medium">{currentUser.plan}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">{currentUser.trucksUsed} of {currentUser.trucksMax} trucks used</p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 flex items-center gap-4 px-4 lg:px-6 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-30">
          <button className="lg:hidden text-muted-foreground" onClick={() => setMobileOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search loads, drivers, routes..."
              className="pl-9 bg-secondary border-border h-9 text-sm"
            />
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="hidden sm:flex items-center gap-1.5 border-primary/30 text-primary text-xs px-2.5 py-1">
              <Package className="w-3 h-3" />
              Fleet Owner
            </Badge>
            <button className="relative p-2 rounded-lg hover:bg-secondary transition-colors">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center">3</span>
            </button>
            <div className="relative" ref={userMenuRef}>
              <button
                className="flex items-center gap-2.5 hover:bg-secondary rounded-lg px-2 py-1.5 transition-colors"
                onClick={() => setUserMenuOpen(v => !v)}
              >
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-xs font-bold text-white">
                  {initials}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-medium leading-tight">{displayName}</p>
                  <p className="text-[11px] text-muted-foreground leading-tight">{displayEmail}</p>
                </div>
                <ChevronDown className="w-4 h-4 text-muted-foreground hidden sm:block" />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-1 w-52 bg-popover border border-border rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-sm font-semibold truncate">{displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">{displayEmail}</p>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-red-400 hover:bg-secondary transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
