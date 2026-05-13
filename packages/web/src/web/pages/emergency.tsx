import { Phone, AlertTriangle, Wrench, Shield, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";

const quickDial = [
  { name: "911 Emergency", number: "911", description: "Life-threatening emergencies", color: "bg-red-500", icon: AlertTriangle },
  { name: "Company Dispatcher", number: "(555) 123-4567", description: "24/7 dispatch hotline", color: "bg-emerald-500", icon: Phone },
  { name: "Insurance Claims Hotline", number: "1-800-555-0199", description: "Report accidents & file claims", color: "bg-amber-500", icon: Shield },
];

const roadsidePartners = [
  { name: "FleetNet America", number: "1-800-438-8961", description: "24/7 nationwide roadside assistance", initials: "FN", color: "bg-red-500" },
  { name: "TA Truck Service", number: "1-800-632-9240", description: "Emergency roadside repair & towing", initials: "TA", color: "bg-orange-500" },
  { name: "Love's Tire Care", number: "1-800-655-6837", description: "Tire service & roadside repair", initials: "LV", color: "bg-yellow-500" },
  { name: "Penske Truck Leasing", number: "1-800-526-0798", description: "Roadside breakdown service", initials: "PK", color: "bg-blue-500" },
];

const breakdownChecklist = [
  "Pull over safely — activate hazard lights and set triangles 100ft behind",
  "Call 911 if anyone is injured",
  "Call company dispatcher at (555) 123-4567",
  "Document the scene — photos of damage, location, other vehicles",
  "Do NOT admit fault to anyone",
  "Exchange insurance info with other parties if applicable",
  "Call insurance claims at 1-800-555-0199",
  "File incident report in LoadNow AI → Incidents",
];

export default function EmergencyPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
          <Phone className="w-6 h-6 text-red-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Emergency & Roadside Assistance</h1>
          <p className="text-sm text-muted-foreground">Quick access to emergency contacts, roadside partners, and safety checklists</p>
        </div>
      </div>

      {/* Emergency Quick Dial */}
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          <h2 className="font-semibold text-red-400">Emergency Quick Dial</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-3">
          {quickDial.map(contact => {
            const Icon = contact.icon;
            return (
              <a key={contact.name} href={`tel:${contact.number.replace(/[^0-9+]/g, "")}`} className="block">
                <div className="gradient-card rounded-xl p-4 hover:border-red-500/30 border border-transparent transition cursor-pointer">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-10 h-10 rounded-full ${contact.color} flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">{contact.name}</div>
                      <div className="text-lg font-bold text-foreground">{contact.number}</div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{contact.description}</p>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Roadside Partners */}
      <div className="space-y-3">
        <h2 className="font-semibold text-foreground flex items-center gap-2">
          <Wrench className="w-5 h-5 text-amber-400" /> Roadside Assistance Partners
        </h2>
        <div className="grid md:grid-cols-2 gap-3">
          {roadsidePartners.map(partner => (
            <a key={partner.name} href={`tel:${partner.number.replace(/[^0-9+]/g, "")}`} className="block">
              <div className="gradient-card rounded-xl p-4 hover:border-amber-500/30 border border-transparent transition cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full ${partner.color} flex items-center justify-center text-white text-sm font-bold`}>
                    {partner.initials}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-foreground">{partner.name}</div>
                    <div className="text-xs text-muted-foreground">{partner.description}</div>
                  </div>
                  <div className="text-sm font-bold text-foreground">{partner.number}</div>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Breakdown Checklist */}
      <div className="gradient-card rounded-xl p-5">
        <h2 className="font-semibold text-foreground flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-blue-400" /> Breakdown / Accident Checklist
        </h2>
        <div className="space-y-3">
          {breakdownChecklist.map((step, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-blue-400">{i + 1}</span>
              </div>
              <p className="text-sm text-foreground">{step}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Insurance Info */}
      <div className="gradient-card rounded-xl p-5">
        <h2 className="font-semibold text-foreground flex items-center gap-2 mb-3">
          <Heart className="w-5 h-5 text-pink-400" /> Fleet Insurance Info
        </h2>
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Provider:</span>{" "}
            <span className="text-foreground">Progressive Commercial</span>
          </div>
          <div>
            <span className="text-muted-foreground">Policy #:</span>{" "}
            <span className="text-foreground font-mono">FL-889234</span>
          </div>
          <div>
            <span className="text-muted-foreground">Claims:</span>{" "}
            <a href="tel:18005550199" className="text-blue-400">1-800-555-0199</a>
          </div>
          <div>
            <span className="text-muted-foreground">Agent:</span>{" "}
            <span className="text-foreground">Mike Thompson</span>{" "}
            <a href="tel:5551234567" className="text-blue-400">(555) 123-4567</a>
          </div>
        </div>
      </div>
    </div>
  );
}
