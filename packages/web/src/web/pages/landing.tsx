import { useState } from "react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChevronDown, ChevronRight, Check, X as XIcon, ArrowRight, Star,
  Shield, Search, Mic, MapPin, Zap, Clock, TrendingUp, DollarSign,
  Truck, BarChart3, Users, Lock, ShieldCheck, Eye, AlertTriangle,
  Phone, Mail, Menu, X
} from "lucide-react";

/* ───── Navbar ───── */
function Navbar() {
  const [, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const links = ["Features", "Integrations", "Solutions", "Mobile App", "Pricing", "Dashboard"];
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-background/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 h-16">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setLocation("/")}>
            <img src="/logo.png" alt="LoadNow AI" className="h-9 w-9 object-contain" />
            <span className="font-bold text-lg text-foreground">LoadNow AI</span>
          </div>
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-muted-foreground">
            POWERED BY <span className="ml-1 font-bold text-emerald-400">NVIDIA</span>
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-6">
          {links.map(l => (
            <button key={l} onClick={() => l === "Dashboard" ? setLocation("/dashboard") : null}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {l}{l === "Solutions" && <ChevronDown className="w-3.5 h-3.5 ml-0.5 inline" />}
            </button>
          ))}
        </div>
        <div className="hidden lg:flex items-center gap-3">
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setLocation("/login")}>Sign In</Button>
          <Button size="sm" className="bg-gradient-to-r from-purple-500 to-cyan-400 text-white border-0 font-semibold">
            Get Started
          </Button>
        </div>
        <button className="lg:hidden text-foreground" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/5 bg-background p-4 space-y-3">
          {links.map(l => (
            <button key={l} onClick={() => { if (l === "Dashboard") setLocation("/dashboard"); setMobileOpen(false); }}
              className="block w-full text-left text-sm text-muted-foreground py-2">{l}</button>
          ))}
          <Button className="w-full bg-gradient-to-r from-purple-500 to-cyan-400 text-white border-0 font-semibold mt-2">Get Started</Button>
        </div>
      )}
    </nav>
  );
}

/* ───── Hero ───── */
function Hero() {
  return (
    <section className="pt-28 pb-16 px-6">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 mb-4">
            <Zap className="w-3 h-3 mr-1" /> Limited spots available for new fleets
          </Badge>
          <div className="flex items-center gap-2 mb-6">
            <div className="flex -space-x-2">
              {["MJ", "SC", "DR"].map((a, i) => (
                <div key={a} className={`w-8 h-8 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold text-white ${["bg-purple-500", "bg-emerald-500", "bg-blue-500"][i]}`}>{a}</div>
              ))}
            </div>
            <span className="text-sm text-muted-foreground">Join <strong className="text-foreground">5,000+</strong> drivers already earning more</span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-[1.1] mb-6">
            Stop Losing Money{" "}<br />
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">on Bad Loads</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-lg">
            Your AI-powered dispatch team that works 24/7. Finds the best loads, negotiates better rates, and only shows you opportunities worth taking.
          </p>
          <div className="flex flex-wrap gap-3 mb-6">
            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 px-3 py-1.5">
              <DollarSign className="w-3 h-3 mr-1" />+$2,340 <span className="ml-1 text-muted-foreground font-normal">avg monthly savings</span>
            </Badge>
            <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 px-3 py-1.5">
              <TrendingUp className="w-3 h-3 mr-1" />+23% <span className="ml-1 text-muted-foreground font-normal">higher earnings</span>
            </Badge>
          </div>
          <div className="flex flex-wrap gap-3 mb-4">
            <Button size="lg" className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white border-0 font-semibold text-base px-8">
              Start Your Free Trial
            </Button>
            <Button size="lg" variant="outline" className="border-white/10 text-foreground">
              Watch Demo
            </Button>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5 text-muted-foreground" /> No credit card required</span>
            <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5 text-muted-foreground" /> 15-day free trial</span>
          </div>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-muted-foreground">
            Powered by <span className="font-bold text-emerald-400">NVIDIA</span> <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </div>
        {/* Hero Card - Mock Dashboard */}
        <div className="relative">
          <div className="gradient-card rounded-2xl p-5 shadow-2xl shadow-primary/10">
            <div className="flex items-center gap-1.5 mb-4">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
            </div>
            <div className="bg-secondary/50 rounded-xl p-4 border border-border mb-4">
              <p className="text-[10px] tracking-widest text-muted-foreground mb-1">MATCHED LOAD</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground">Chicago → Dallas</p>
                  <p className="text-xs text-muted-foreground">1,200 mi • Box Truck</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-foreground">$3,840</p>
                  <p className="text-xs text-muted-foreground">$3.20/mi</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[{ label: "Loads Found", value: "127" }, { label: "AI Matches", value: "23" }, { label: "Avg Weekly", value: "$4.1K" }].map(s => (
                <div key={s.label} className="bg-secondary/50 rounded-lg p-3 border border-border text-center">
                  <p className="text-xl font-bold text-foreground">{s.value}</p>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="bg-secondary/50 rounded-lg p-3 border border-border flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Mic className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Voice Command Active</p>
                <p className="text-xs text-muted-foreground">"Find loads from Atlanta to Miami"</p>
              </div>
              <span className="ml-auto w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───── Social Proof ───── */
function SocialProof() {
  const companies = [
    { abbr: "QH", name: "Quick Haul" }, { abbr: "FF", name: "FastFreight" },
    { abbr: "MX", name: "Metro Express" }, { abbr: "PL", name: "Prime Logistics" }, { abbr: "SF", name: "Swift Fleet" },
  ];
  const stats = [
    { value: "$12M+", label: "Revenue Generated" }, { value: "50K+", label: "Loads Matched" },
    { value: "98%", label: "Customer Satisfaction" }, { value: "40%", label: "Avg. Revenue Increase" },
  ];
  return (
    <section className="py-16 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 text-center">
        <p className="text-lg text-muted-foreground mb-8">Trusted by <strong className="text-foreground">5,000+</strong> drivers and fleet operators</p>
        <div className="flex flex-wrap justify-center gap-8 mb-12">
          {companies.map(c => (
            <div key={c.abbr} className="flex items-center gap-2 text-muted-foreground">
              <span className="w-10 h-10 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-bold">{c.abbr}</span>
              <span className="text-sm">{c.name}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map(s => (
            <div key={s.label}>
              <p className="text-3xl md:text-4xl font-bold text-foreground">{s.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── Real Results ───── */
function RealResults() {
  const results = [
    { badge: "23% avg increase", title: "23% Higher Earnings", desc: "Drivers using LoadNow AI report an average 23% increase in take-home pay. More loads, better rates, less downtime.", color: "text-emerald-400 bg-emerald-500/20 border-emerald-500/30" },
    { badge: "$2,340 avg saved", title: "$2,340 Saved Monthly", desc: "Our AI negotiates rates automatically. Average users save $2,340/month through smarter rate protection and counter-offers.", color: "text-blue-400 bg-blue-500/20 border-blue-500/30" },
    { badge: "24/7 AI scanning", title: "Zero Missed Opportunities", desc: "24/7 AI scanning across the freight market. Never miss a high-paying load again — even while you sleep.", color: "text-purple-400 bg-purple-500/20 border-purple-500/30" },
    { badge: "40% reduction", title: "40% Less Deadhead Miles", desc: "Smart route optimization and backhaul suggestions cut empty miles by 40% on average.", color: "text-amber-400 bg-amber-500/20 border-amber-500/30" },
    { badge: "5 min setup time", title: "5 Minutes to First Load", desc: "Connect your accounts, set your rules, get matched. Average time from signup to first profitable load: 5 minutes.", color: "text-pink-400 bg-pink-500/20 border-pink-500/30" },
  ];
  return (
    <section className="py-20 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 mb-4">Real Results, Not Empty Promises</Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">See What Our Drivers Actually Earn</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">These aren't projections. These are real numbers from real drivers using LoadNow AI every day.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {results.map(r => (
            <div key={r.title} className="gradient-card rounded-xl p-6">
              <Badge className={`${r.color} text-xs mb-3`}>{r.badge}</Badge>
              <h3 className="text-lg font-semibold text-foreground mb-2">{r.title}</h3>
              <p className="text-sm text-muted-foreground">{r.desc}</p>
            </div>
          ))}
          <div className="gradient-stat-2 rounded-xl p-6 flex flex-col items-center justify-center text-center">
            <p className="text-sm text-muted-foreground mb-2">Powered by</p>
            <p className="text-2xl font-bold text-foreground">38 Specialized AI Agents</p>
            <p className="text-sm text-muted-foreground mt-2">Our multi-agent system handles everything from load matching to compliance — 24/7, automatically.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───── Comparison ───── */
function Comparison() {
  const without = [
    ["Manually searching for loads", "2-3 hours/day"],
    ["Missing high-paying loads overnight", "Lost revenue"],
    ["Accepting low rates under pressure", "-$500/week avg"],
    ["Driving 100+ deadhead miles", "Wasted fuel"],
    ["Negotiating every rate manually", "Exhausting"],
    ["No visibility on broker reliability", "Risk of non-payment"],
  ];
  const withAI = [
    ["AI scans the market continuously", "24/7, no breaks"],
    ["Instant alerts for matching loads", "Never miss one"],
    ["AI negotiates optimal rates", "+$2,340/mo avg"],
    ["Smart backhaul suggestions", "40% less deadhead"],
    ["Auto counter-offers sent for you", "While you drive"],
    ["Broker trust scores shown", "Only reliable partners"],
  ];
  return (
    <section className="py-20 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="bg-red-500/20 text-red-300 border-red-500/30 mb-4">🚨 Are you leaving money on the table?</Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            The Difference is <span className="bg-gradient-to-r from-emerald-400 via-yellow-400 to-red-400 bg-clip-text text-transparent italic">Night and Day</span>
          </h2>
          <p className="text-muted-foreground">See exactly what you're missing without an AI copilot working for you.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="gradient-card rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center"><XIcon className="w-5 h-5 text-red-400" /></div>
              <h3 className="text-lg font-bold text-foreground">Without LoadNow AI</h3>
            </div>
            <div className="space-y-4">
              {without.map(([title, sub]) => (
                <div key={title} className="flex items-start gap-3">
                  <XIcon className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div><p className="text-sm font-medium text-foreground">{title}</p><p className="text-xs text-muted-foreground">{sub}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-6 bg-red-500/10 rounded-lg p-4 border border-red-500/20 text-center">
              <p className="text-xs text-muted-foreground">Average monthly loss:</p>
              <p className="text-xl font-bold text-red-400">-$3,000 to -$5,000</p>
              <p className="text-xs text-muted-foreground">in missed opportunities & bad rates</p>
            </div>
          </div>
          <div className="rounded-xl p-6 border border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 to-transparent">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center"><Check className="w-5 h-5 text-emerald-400" /></div>
              <h3 className="text-lg font-bold text-foreground">With LoadNow AI</h3>
            </div>
            <div className="space-y-4">
              {withAI.map(([title, sub]) => (
                <div key={title} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div><p className="text-sm font-medium text-foreground">{title}</p><p className="text-xs text-muted-foreground">{sub}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-6 bg-emerald-500/10 rounded-lg p-4 border border-emerald-500/20 text-center">
              <p className="text-xs text-muted-foreground">Average monthly gain:</p>
              <p className="text-xl font-bold text-emerald-400">+$2,340 to +$4,500</p>
              <p className="text-xs text-muted-foreground">in savings & better rates</p>
            </div>
          </div>
        </div>
        <p className="text-center text-muted-foreground mt-8 text-sm">The math is simple: LoadNow AI pays for itself in the first week.</p>
        <div className="text-center mt-4">
          <Button className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white border-0 font-semibold px-8">Start Earning More Today</Button>
        </div>
      </div>
    </section>
  );
}

/* ───── Steps ───── */
function Steps() {
  const steps = [
    { num: "01", title: "Set Up Your Fleet", desc: "Add your trucks, drivers, and rate preferences. LoadNow AI starts finding loads immediately." },
    { num: "02", title: "Set Your Rate Rules", desc: "Define your minimum rates, preferred lanes, and operating parameters." },
    { num: "03", title: "Let AI Find Loads", desc: "Sit back while our AI scans and matches you with the most profitable opportunities." },
  ];
  const platforms = ["AI Matching", "Rate Protection", "Fleet Tracking", "Compliance", "FMCSA"];
  return (
    <section className="py-20 px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Get Started in 3 Simple Steps</h2>
        <p className="text-muted-foreground mb-12">From signup to your first AI-matched load in under 10 minutes.</p>
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {steps.map(s => (
            <div key={s.num} className="gradient-card rounded-xl p-8 text-left">
              <span className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">{s.num}</span>
              <h3 className="text-lg font-semibold text-foreground mt-3 mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">Connects to Your Favorite Platforms</h3>
        <p className="text-sm text-muted-foreground mb-6">Powerful built-in tools for every part of your fleet operations.</p>
        <div className="flex flex-wrap justify-center gap-4">
          {platforms.map(p => (
            <div key={p} className="gradient-card rounded-xl px-8 py-4 text-center min-w-[140px]">
              <p className="font-bold text-foreground">{p}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── Pricing ───── */
function Pricing() {
  return (
    <section className="py-20 px-6">
      <div className="max-w-7xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Simple, Transparent <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">Pricing</span>
        </h2>
        <p className="text-muted-foreground mb-12 max-w-2xl mx-auto">Choose the plan that fits your operation. All plans are powered by our full fleet of 38 AI agents working 24/7 for you.</p>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {/* Starter */}
          <div className="gradient-card rounded-xl p-8 text-left">
            <h3 className="text-xl font-semibold text-foreground">Starter</h3>
            <div className="mt-3 mb-1"><span className="text-4xl font-bold text-foreground">$99</span><span className="text-muted-foreground">/week</span></div>
            <p className="text-sm text-muted-foreground mb-6">For owner-operators (1 truck maximum)</p>
            <ul className="space-y-3 mb-8">
              {["FULL ACCESS: All 25 AI Agents", "AI load matching & negotiation", "Rate protection", "Real-time load feed", "Mobile app access", "Basic support", "Up to 2 drivers"].map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-foreground">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />{f}
                </li>
              ))}
            </ul>
            <Button variant="outline" className="w-full border-white/10">Start Free Trial</Button>
          </div>
          {/* Pro */}
          <div className="relative rounded-xl p-8 text-left border border-purple-500/30 bg-gradient-to-b from-purple-500/10 to-transparent">
            <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 px-4">Most Popular</Badge>
            <h3 className="text-xl font-semibold text-foreground">Pro</h3>
            <div className="mt-3 mb-1"><span className="text-4xl font-bold text-foreground">$149</span><span className="text-muted-foreground">/week/truck</span></div>
            <p className="text-sm text-muted-foreground mb-6">For fleets of all sizes</p>
            <ul className="space-y-3 mb-8">
              {["FULL ACCESS: All 38 AI Agents", "1-9 Trucks: $149/wk per truck", "10+ Trucks: $109/wk per truck", "Unlimited drivers", "Priority AI matching", "Government RFQ access", "Advanced analytics", "Compliance center", "Team management"].map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-foreground">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />{f}
                </li>
              ))}
            </ul>
            <Button className="w-full bg-gradient-to-r from-purple-500 to-cyan-400 text-white border-0 font-semibold">Start Free Trial</Button>
          </div>
          {/* Add-On */}
          <div className="gradient-card rounded-xl p-8 text-left">
            <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 mb-2">Add-On</Badge>
            <h3 className="text-xl font-semibold text-foreground">Government RFQ Access</h3>
            <div className="mt-3 mb-1"><span className="text-4xl font-bold text-foreground">+$79</span><span className="text-muted-foreground">/month</span></div>
            <ul className="space-y-3 my-6">
              {["Access government freight contracts", "SAM.gov integration", "RFQ automation", "Bid tracking & analytics"].map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-foreground">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />{f}
                </li>
              ))}
            </ul>
            <Button variant="outline" className="w-full border-white/10">Learn More</Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-6">Have 10+ trucks? Contact us for custom fleet pricing</p>
        <p className="text-xs text-muted-foreground mt-2">15-day free trial on all plans. No contracts, cancel anytime.</p>
      </div>
    </section>
  );
}

/* ───── Security ───── */
function Security() {
  const features = [
    { icon: Eye, title: "Live Driver ID", desc: "Real-time identity verification for every driver on the platform. Know who's hauling your freight." },
    { icon: AlertTriangle, title: "Broker Fraud Detection", desc: "AI-powered fraud detection identifies suspicious brokers before you book, protecting your bottom line." },
    { icon: Lock, title: "Encrypted Data", desc: "Bank-level 256-bit encryption for all data in transit and at rest. Your information stays secure." },
    { icon: ShieldCheck, title: "FMCSA Compliance", desc: "Full compliance with FMCSA regulations. Automated authority verification and safety monitoring." },
  ];
  return (
    <section className="py-20 px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Enterprise-Grade Security & Trust</h2>
        <p className="text-muted-foreground mb-12">Your data and operations are protected by industry-leading security measures and compliance standards.</p>
        <div className="grid md:grid-cols-4 gap-5 mb-8">
          {features.map(f => (
            <div key={f.title} className="gradient-card rounded-xl p-6 text-left">
              <f.icon className="w-8 h-8 text-primary mb-3" />
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-4">
          {["SOC 2 Compliant", "GDPR Ready", "99.9% Uptime SLA"].map(b => (
            <Badge key={b} className="bg-white/5 text-foreground border-white/10 px-4 py-2 text-sm">
              <Check className="w-4 h-4 text-emerald-400 mr-2" />{b}
            </Badge>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── Success Stories ───── */
function SuccessStories() {
  return (
    <section className="py-20 px-6">
      <div className="max-w-7xl mx-auto text-center">
        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 mb-4"><TrendingUp className="w-3 h-3 mr-1" /> Real Results</Badge>
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Success Stories & <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent italic">Proven Results</span>
        </h2>
        <p className="text-muted-foreground mb-12">See how real drivers and fleet operators have transformed their earnings with LoadNow AI.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Alla A. */}
          <div className="gradient-card rounded-xl p-6 text-left">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-14 h-14 rounded-full bg-purple-500 flex items-center justify-center text-lg font-bold text-white">AA</div>
              <div>
                <p className="font-semibold text-foreground">Alla A.</p>
                <p className="text-xs text-muted-foreground">Dallas, TX • 26ft Box Truck</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-muted-foreground">Weekly Revenue</p>
                <p className="text-sm text-muted-foreground line-through">$6,200</p>
                <p className="text-lg font-bold text-foreground flex items-center gap-1">→ $8,150</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground italic mb-4">"I was skeptical at first, but LoadNow AI found me back-to-back loads I never would have found on my own. The rate protection alone saves me hours of haggling."</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="text-xs text-muted-foreground">Empty Miles</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-sm text-muted-foreground line-through">32%</span>
                  <span className="text-lg font-bold text-foreground">12%</span>
                  <Badge className="bg-emerald-500/20 text-emerald-400 border-0 text-[10px]">-62%</Badge>
                </div>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="text-xs text-muted-foreground">Avg Rate/Mile</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-sm text-muted-foreground line-through">$2.15</span>
                  <span className="text-lg font-bold text-foreground">$2.89</span>
                  <Badge className="bg-emerald-500/20 text-emerald-400 border-0 text-[10px]">+34%</Badge>
                </div>
              </div>
            </div>
          </div>
          {/* ROI Calculator */}
          <div className="gradient-card rounded-xl p-6 text-left">
            <h3 className="text-xl font-bold text-foreground mb-2">Calculate Your ROI</h3>
            <p className="text-sm text-muted-foreground mb-6">See how much more you could earn with LoadNow AI</p>
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-sm text-muted-foreground block mb-1">Number of Trucks</label>
                <input type="range" min="1" max="50" defaultValue="1" className="w-full accent-primary" />
                <div className="flex justify-between text-xs text-muted-foreground"><span>1</span><span>50</span></div>
              </div>
              <div>
                <label className="text-sm text-muted-foreground block mb-1">Current Weekly Revenue Per Truck</label>
                <input type="range" min="3000" max="20000" defaultValue="8000" className="w-full accent-primary" />
                <div className="flex justify-between text-xs text-muted-foreground"><span>$3,000</span><span>$20,000</span></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-emerald-500/10 rounded-lg p-3 border border-emerald-500/20">
                <p className="text-xs text-muted-foreground">Additional Weekly Revenue</p>
                <p className="text-xl font-bold text-emerald-400">+$2,560</p>
              </div>
              <div className="bg-primary/10 rounded-lg p-3 border border-primary/20">
                <p className="text-xs text-muted-foreground">Monthly Net Benefit</p>
                <p className="text-xl font-bold text-primary">$9,844</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───── Testimonials ───── */
function Testimonials() {
  const quotes = [
    { text: "LoadNow AI cut my empty miles by 40%. The AI knows my lanes better than I do now.", name: "Alla Al Azzawi", role: "Owner-Operator, Box Truck", avatar: "AA", color: "bg-purple-500" },
    { text: "The voice commands are a game-changer. I can search for loads without taking my eyes off the road.", name: "Sarah Chen", role: "Fleet Manager, 12 Sprinters", avatar: "SC", color: "bg-emerald-500" },
    { text: "Rate protection saved us $3,200 last month alone. It pays for itself ten times over.", name: "Dmitri Volkov", role: "Operations Director, DRV Logistics", avatar: "DV", color: "bg-blue-500" },
  ];
  const stats = [{ v: "5,000+", l: "Active Drivers" }, { v: "$12.4M", l: "Additional Revenue Generated" }, { v: "23%", l: "Avg Earnings Increase" }, { v: "4.9/5", l: "User Satisfaction" }];
  return (
    <section className="py-20 px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto text-center">
        <h3 className="text-xl font-semibold text-foreground mb-2">Trusted by Real Drivers</h3>
        <p className="text-sm text-muted-foreground mb-8">See what owner-operators and fleet managers are saying about LoadNow AI.</p>
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {quotes.map(q => (
            <div key={q.name} className="gradient-card rounded-xl p-6 text-left">
              <p className="text-sm text-muted-foreground italic mb-4">"{q.text}"</p>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full ${q.color} flex items-center justify-center text-sm font-bold text-white`}>{q.avatar}</div>
                <div>
                  <p className="text-sm font-medium text-foreground">{q.name}</p>
                  <p className="text-xs text-muted-foreground">{q.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map(s => (
            <div key={s.l}><p className="text-2xl font-bold text-foreground">{s.v}</p><p className="text-xs text-muted-foreground">{s.l}</p></div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── FAQ ───── */
function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const faqs = [
    { q: "How does LoadNow AI find loads?", a: "LoadNow AI uses proprietary technology to aggregate load opportunities from across the freight market in real time. Our AI engine scores and ranks each load based on your fleet's preferences, rates, and location." },
    { q: "Can I use LoadNow AI while driving?", a: "Yes! Our mobile app features voice commands so you can search for loads, accept offers, and manage your operations hands-free while on the road." },
    { q: "How does the AI learn my preferences?", a: "Our AI observes your accepted/rejected loads, preferred lanes, rate history, and operating patterns. Within a week, it matches your decision-making style perfectly." },
    { q: "Is there a contract or commitment?", a: "No contracts at all. All plans are pay-as-you-go with a 15-day free trial. Cancel anytime with no penalties." },
    { q: "What kind of support do you offer?", a: "Starter plans include email support. Pro plans get priority support with 24/7 phone access. All users have access to our comprehensive knowledge base." },
    { q: "Do you integrate with FMCSA compliance?", a: "Yes, LoadNow AI automatically monitors FMCSA authority status, safety scores, and compliance deadlines for both your company and the brokers you work with." },
  ];
  return (
    <section className="py-20 px-6">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Frequently Asked <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">Questions</span>
        </h2>
        <p className="text-muted-foreground mb-12">Everything you need to know about LoadNow AI.</p>
        <div className="space-y-3 text-left">
          {faqs.map((f, i) => (
            <div key={i} className="gradient-card rounded-xl overflow-hidden">
              <button className="w-full flex items-center justify-between p-5 text-left" onClick={() => setOpenIdx(openIdx === i ? null : i)}>
                <span className="font-medium text-foreground">{f.q}</span>
                <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${openIdx === i ? "rotate-180" : ""}`} />
              </button>
              {openIdx === i && (
                <div className="px-5 pb-5 text-sm text-muted-foreground">{f.a}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── CTA ───── */
function FinalCTA() {
  return (
    <section className="py-20 px-6">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Ready to Drive Smarter?</h2>
        <p className="text-muted-foreground mb-8">Join thousands of drivers who have transformed their operations with AI-powered load matching.</p>
        <Button size="lg" className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white border-0 font-semibold text-base px-10">
          Start Your Free Trial
        </Button>
      </div>
    </section>
  );
}

/* ───── Footer ───── */
function Footer() {
  const cols = [
    { title: "Product", links: ["How It Works", "Features", "Pricing", "Platform", "Load Feed", "FAQ", "Mobile App", "Dashboard"] },
    { title: "Solutions", links: ["AI Agents", "Broker Portal", "Government Contracts", "Compliance Center", "Getting Started"] },
    { title: "Account", links: ["Sign Up", "Sign In", "Billing & Payments", "Forgot Password"] },
  ];
  return (
    <footer className="border-t border-white/5 pt-16 pb-8 px-6">
      <div className="max-w-7xl mx-auto grid md:grid-cols-5 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <img src="/logo.png" alt="LoadNow AI" className="h-8 w-8 object-contain" />
            <span className="font-bold text-foreground">LoadNow AI</span>
          </div>
          <p className="text-sm text-muted-foreground mb-4 max-w-sm">The AI copilot for Box Trucks and Sprinters. Turn chaos into clean offers and maximize your earnings.</p>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Mail className="w-4 h-4" /> support@loadnowai.com
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Phone className="w-4 h-4" /> 1-800-LOADNOW
          </div>
          <p className="text-xs text-muted-foreground">SACMCO Logistics USA<br />Dallas, Texas</p>
        </div>
        {cols.map(col => (
          <div key={col.title}>
            <h4 className="font-semibold text-foreground text-sm mb-3">{col.title}</h4>
            <ul className="space-y-2">
              {col.links.map(l => (
                <li key={l}><a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-white/5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">© 2026 LoadNow AI. All rights reserved. A product of SACMCO Logistics USA.</p>
        <div className="flex gap-4">
          {["Security", "Privacy Policy", "Terms of Service"].map(l => (
            <a key={l} href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">{l}</a>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ───── Landing Page ───── */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <SocialProof />
      <RealResults />
      <Comparison />
      <Steps />
      <Pricing />
      <Security />
      <SuccessStories />
      <Testimonials />
      <FAQ />
      <FinalCTA />
      <Footer />
    </div>
  );
}
