import { HelpCircle, MessageCircle, Phone, ChevronDown, ChevronUp, BookOpen, Zap, Truck, Shield, DollarSign } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

export default function HelpPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [, setLocation] = useLocation();

  const quickLinks = [
    { icon: Truck, title: "Available Loads", desc: "Find and accept loads", color: "bg-blue-500/20", iconColor: "text-blue-400", path: "/available-loads" },
    { icon: DollarSign, title: "Rate Rules", desc: "Set min rates and auto-rules", color: "bg-emerald-500/20", iconColor: "text-emerald-400", path: "/rate-rules" },
    { icon: Shield, title: "Compliance", desc: "Track IFTA, IRP, permits", color: "bg-purple-500/20", iconColor: "text-purple-400", path: "/compliance" },
    { icon: Phone, title: "Emergency", desc: "Quick dial contacts", color: "bg-red-500/20", iconColor: "text-red-400", path: "/emergency", accent: true },
  ];

  const faqs = [
    {
      q: "How do loads get into the system?",
      a: "LoadNow AI continuously aggregates available loads from multiple sources in real time. It extracts all details — route, weight, dimensions, broker contact, etc. — and presents them on the Available Loads page, ready for you to review and act on."
    },
    {
      q: "How does AI matching work?",
      a: "Loads are scored based on your rate rules, preferred lanes, vehicle types, and historical acceptance patterns. Higher match scores appear first. Set up your preferences in Rate Rules to improve matching."
    },
    {
      q: "What happens when I accept a load?",
      a: "The load moves to My Loads with a 7-step lifecycle tracker: Booked → En Route to Pickup → At Pickup → Loaded → In Transit → At Delivery → Delivered. Each step captures GPS and timestamp. Detention time is auto-calculated after 30 min free time."
    },
    {
      q: "How do counter offers work?",
      a: "On any load card, click 'Counter' and enter your rate. The offer is tracked in Negotiations where you can see pending/accepted/rejected status. You can also call or email the broker directly from the card."
    },
    {
      q: "How is profit calculated on load cards?",
      a: "Net profit = Posted Amount - (Miles × $0.65 fuel cost/mi). You can change the fuel cost assumption in Settings → Integrations. The $/mile rate shown is the posted amount divided by total miles."
    },
    {
      q: "What does the detention timer do?",
      a: "When you check in at a pickup or delivery (At Pickup / At Delivery status), a timer starts. After 30 minutes of free time, it turns red and tracks billable detention. The total detention is logged on the load's timeline."
    },
    {
      q: "How do settlements work?",
      a: "After delivering a load, create a settlement record with gross amount and deductions (fuel, tolls, factoring). The Settlements page shows a visual breakdown of your earnings and margin percentage."
    },
    {
      q: "Can I track compliance deadlines?",
      a: "Yes — the Compliance Center tracks IFTA filings, IRP registration, UCR, insurance, DOT inspections, and permits. Items auto-flag as 'Due Soon' (within 30 days) or 'Overdue'. You get notified if enabled in Settings."
    },
    {
      q: "How do I add a new truck or driver?",
      a: "Go to Trucks & Drivers, click 'Add Truck' or switch to the Drivers tab and click 'Add Driver'. Fill in the details — the truck will appear in your fleet and can be assigned to a driver."
    },
    {
      q: "What verification is required for drivers?",
      a: "Drivers should verify identity daily via Face ID (or document upload). The Verification page shows who's verified, expired, or never checked in. Fleet owners can trigger re-verification requests."
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Help & Support</h1>
        <p className="text-sm text-muted-foreground">Find answers, learn the platform, and get assistance</p>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {quickLinks.map(link => {
          const Icon = link.icon;
          return (
            <div key={link.title} onClick={() => setLocation(link.path)}
              className={`gradient-card rounded-xl p-4 cursor-pointer hover:border-blue-500/30 border border-transparent transition ${link.accent ? "border-red-500/20" : ""}`}>
              <div className={`w-10 h-10 rounded-lg ${link.color} flex items-center justify-center mb-2`}>
                <Icon className={`w-5 h-5 ${link.iconColor}`} />
              </div>
              <div className="font-medium text-foreground text-sm">{link.title}</div>
              <div className="text-xs text-muted-foreground">{link.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Platform Overview */}
      <div className="gradient-card rounded-xl p-5">
        <h2 className="font-semibold text-foreground flex items-center gap-2 mb-3">
          <Zap className="w-5 h-5 text-amber-400" /> How LoadNow AI Works
        </h2>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="space-y-1">
            <div className="font-medium text-blue-400">1. Loads Auto-Sync</div>
            <p className="text-muted-foreground">Real-time load aggregation pulls opportunities every 30s, parses all details automatically</p>
          </div>
          <div className="space-y-1">
            <div className="font-medium text-emerald-400">2. AI Match & Accept</div>
            <p className="text-muted-foreground">Rate rules score loads by profitability. Accept or counter with one click. Broker contact info ready.</p>
          </div>
          <div className="space-y-1">
            <div className="font-medium text-purple-400">3. Execute & Track</div>
            <p className="text-muted-foreground">7-step lifecycle tracking with GPS, detention calc, document upload, and settlement management</p>
          </div>
        </div>
      </div>

      {/* FAQs */}
      <div className="space-y-2">
        <h2 className="font-semibold text-foreground flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-400" /> Frequently Asked Questions
        </h2>
        {faqs.map((faq, i) => (
          <div key={i} className="gradient-card rounded-xl overflow-hidden">
            <button className="w-full p-4 flex items-center justify-between text-left" onClick={() => setOpenIdx(openIdx === i ? null : i)}>
              <span className="font-medium text-foreground text-sm pr-4">{faq.q}</span>
              {openIdx === i ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
            </button>
            {openIdx === i && (
              <div className="px-4 pb-4 border-t border-border pt-3">
                <p className="text-sm text-muted-foreground">{faq.a}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Contact */}
      <div className="gradient-card rounded-xl p-5">
        <h2 className="font-semibold text-foreground mb-3">Need More Help?</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <a href="tel:5551234567" className="flex items-center gap-3 p-3 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 transition">
            <Phone className="w-5 h-5 text-blue-400" />
            <div>
              <div className="font-medium text-foreground text-sm">Call Support</div>
              <div className="text-xs text-muted-foreground">(555) 123-4567</div>
            </div>
          </a>
          <a href="mailto:support@loadnow.ai" className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 transition">
            <MessageCircle className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="font-medium text-foreground text-sm">Email Support</div>
              <div className="text-xs text-muted-foreground">support@loadnow.ai</div>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
}
