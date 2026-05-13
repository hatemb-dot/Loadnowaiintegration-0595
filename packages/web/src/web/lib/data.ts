// Demo data for LoadNow AI

export const currentUser = {
  name: "Alla Al Azzawi",
  email: "alla@loadnow.ai",
  role: "Fleet Owner" as const,
  avatar: "AA",
  plan: "Pro Plan",
  trucksUsed: 4,
  trucksMax: 5,
};

export const dashboardStats = {
  activeLoads: { value: 12, change: "+3" },
  revenue: { value: "$14,280", change: "+12%" },
  milesDriven: { value: "3,847", change: "-5%" },
  pendingOffers: { value: 8, change: "+2" },
};

export const recentActivity = [
  { icon: "check", text: "Accepted load Chicago → Dallas", time: "2 min ago", color: "text-emerald-400" },
  { icon: "dollar", text: "Counter offer sent for Atlanta route", time: "15 min ago", color: "text-blue-400" },
  { icon: "alert", text: "Incident report filed #IR-2847", time: "1 hour ago", color: "text-amber-400" },
  { icon: "shield", text: "Rate protection triggered on I-95 route", time: "3 hours ago", color: "text-purple-400" },
  { icon: "check", text: "Completed delivery in Phoenix", time: "5 hours ago", color: "text-emerald-400" },
];

export const aiMatchedLoads = [
  { id: "LD-8472", score: "Good", from: "Chicago, IL", to: "Dallas, TX", chain: "Chain to Houston, TX (+$1850)", price: "$2,760", rate: "$3.00/mi", miles: "920 mi" },
  { id: "LD-8473", score: "Fair", from: "Atlanta, GA", to: "Miami, FL", chain: null, price: "$1,854", rate: "$2.80/mi", miles: "662 mi" },
  { id: "LD-8474", score: "Good", from: "Los Angeles, CA", to: "Phoenix, AZ", chain: "Chain to Tucson, AZ (+$420)", price: "$1,194", rate: "$3.20/mi", miles: "373 mi" },
];

export const availableLoads = [
  {
    id: "LD-02q86261dh843vab820",
    matchScore: 92,
    truckType: "Box Truck",
    category: "GMAL",
    posted: "18 days ago",
    status: "Found",
    from: { city: "Tinley Park, IL", date: "02/12/2026" },
    to: { city: "Halcomb, KS", date: "02/16/2026" },
    miles: 885,
    weight: "10000 lbs",
    deadhead: "0 mi deadhead",
    price: "$0",
    ratePerMile: "$0.00/mi",
    brokerVerified: true,
    company: "***",
    mcNumber: "Pending Verification",
    dotNumber: "Pending",
    authorityStatus: "Active",
    paymentScore: "85%",
    daysToPay: 30,
    loadsWithLoadNow: 0,
    partialRestricted: true,
  },
];

export const myLoads = [
  { id: "LD-8465", status: "In Transit", from: "New York, NY", to: "Boston, MA", price: "$890", progress: 65, eta: "2 hours" },
  { id: "LD-8461", status: "Assigned", from: "Seattle, WA", to: "Portland, OR", price: "$520", progress: 0, eta: "Pickup tomorrow" },
  { id: "LD-8458", status: "Completed", from: "San Francisco, CA", to: "Sacramento, CA", price: "$380", progress: 100, eta: "Delivered" },
];

export const trucksData = {
  stats: { total: 4, active: 3, available: 1, team: 1, planLimit: "Unlimited" },
  truckTypes: [
    { name: "DRY VAN", items: ["53ft Dry Van", "48ft Dry Van", "28ft Pup Trailer"] },
    { name: "REEFER / REFRIGERATED", items: ["53ft Reefer", "48ft Reefer", "Multi-Temp Reefer"] },
    { name: "FLATBED", items: ["48ft Flatbed", "53ft Flatbed", "Step Deck / Drop Deck", "+3 more"] },
    { name: "BOX TRUCK", items: ["26ft Box Truck", "24ft Box Truck", "20ft Box Truck", "+1 more"] },
    { name: "TANKER", items: ["Food Grade Tanker", "Chemical Tanker", "Petroleum Tanker", "+1 more"] },
    { name: "SPECIALIZED", items: ["Auto Carrier", "Hopper / Grain Trailer", "Dump Trailer"] },
  ],
};

export const negotiations = [
  { id: "LD-8486", status: "Pending", from: "NYC", to: "Philadelphia", broker: "EastCoast Logistics", originalRate: "$2.50/mi", counterRate: "$2.90/mi" },
  { id: "LD-8483", status: "Accepted", from: "LA", to: "San Diego", broker: "Pacific Freight", originalRate: "$2.30/mi", counterRate: "$2.70/mi" },
  { id: "LD-8481", status: "Rejected", from: "Miami", to: "Orlando", broker: "Florida Express", originalRate: "$2.40/mi", counterRate: "$2.80/mi" },
];

export const fuelData = {
  stats: { fuelThisWeek: "$1,944.99", gallons: "560 gallons", avgMpg: "5.08", milesStr: "2,847 miles driven", costPerMile: "$0.68", fuelOnly: "Fuel cost only", otherExpenses: "$820.95", weekTotal: "This week total" },
  partners: [
    { name: "Pilot Flying J", locations: "750+ locations", discount: "Up to $0.08/gal" },
    { name: "Love's Travel Stops", locations: "600+ locations", discount: "Up to $0.06/gal" },
    { name: "TA/Petro", locations: "430+ locations", discount: "Up to $0.05/gal" },
    { name: "Fuelman", locations: "Network-wide", discount: "Up to $0.04/gal" },
  ],
};

export const complianceData = {
  items: [
    { name: "IFTA Status", status: "Current", detail: "Next filing due: Mar 31, 2025", progress: 34, actionRequired: false },
    { name: "IRP Registration", status: "Current", detail: "Expires: Dec 31, 2025", progress: null, actionRequired: false },
    { name: "UCR Filing", status: "Action Required", detail: "Due: Feb 15, 2025", progress: null, actionRequired: true },
  ],
  deadlines: [
    { name: "IFTA Q4 Filing", date: "Jan 31, 2025", daysLeft: 12, urgency: "warning" },
    { name: "UCR Registration", date: "Feb 15, 2025", daysLeft: 27, urgency: "warning" },
    { name: "Insurance Renewal", date: "Mar 15, 2025", daysLeft: 55, urgency: "ok" },
  ],
};

export const settlementsData = {
  stats: { earningsThisWeek: "$4,280", pendingPayouts: "$2,156", netThisWeek: "$3,178", factoringUsed: "$12,450", factoringLimit: "$50,000", factoringStatus: "Approved" },
  breakdown: { gross: "$4,280", fuel: "$892", tolls: "$124", factoring: "$86", net: "$3,178" },
  recentPayments: [
    { id: "LD-8458", date: "Jan 15, 2025", amount: "$1,854", status: "Paid" },
    { id: "LD-8455", date: "Jan 14, 2025", amount: "$890", status: "Paid" },
    { id: "LD-8457", date: "Jan 12, 2025", amount: "$1,200", status: "Pending" },
  ],
};

export const teamMembers = [
  { name: "Alla Al Azzawi", email: "alla@loadnow.ai", role: "Fleet Owner", avatar: "AA", color: "bg-blue-500", status: "Active", lastActive: "Now", verified: true },
  { name: "Dmitri Volkov", email: "dmitri@loadnow.ai", role: "Dispatcher", avatar: "DV", color: "bg-purple-500", status: "Active", lastActive: "5 min ago", verified: true },
  { name: "Sergei Petrov", email: "sergei@loadnow.ai", role: "Driver", avatar: "SP", color: "bg-emerald-500", status: "Active", lastActive: "2 hours ago", verified: true },
  { name: "Natasha Ivanova", email: "natasha@loadnow.ai", role: "Driver", avatar: "NI", color: "bg-pink-500", status: "Active", lastActive: "1 day ago", verified: false },
];

export const verificationData = {
  total: 2,
  verified: 1,
  overdue: 1,
  drivers: [
    { name: "Sergei Petrov", status: "Verified", lastVerified: "Jan 10, 2025", avatar: "SP", color: "bg-emerald-500" },
    { name: "Natasha Ivanova", status: "Overdue", lastVerified: "Dec 1, 2024", avatar: "NI", color: "bg-pink-500" },
  ],
};

export const incidents = [
  { id: "IR-2847", status: "Open", severity: "Delay", title: "Weather delay on I-70", load: "LD-8465", date: "Jan 17, 2025" },
  { id: "IR-2844", status: "Resolved", severity: "Mechanical", title: "Minor cargo shift", load: "LD-8458", date: "Jan 15, 2025" },
];

export const emergencyContacts = {
  quickDial: [
    { name: "911 Emergency", number: "911", description: "Life-threatening emergencies", color: "bg-red-500" },
    { name: "Company Dispatcher", number: "(555) 123-4567", description: "24/7 dispatch hotline", color: "bg-emerald-500" },
    { name: "Insurance Claims Hotline", number: "1-800-555-0199", description: "Report accidents & file claims", color: "bg-amber-500" },
  ],
  roadsidePartners: [
    { name: "FleetNet America", number: "1-800-438-8961", description: "24/7 nationwide roadside assistance", avatar: "FN", color: "bg-red-500" },
    { name: "TA Truck Service", number: "1-800-632-9240", description: "Emergency roadside repair & towing", avatar: "TA", color: "bg-orange-500" },
    { name: "Love's Tire Care", number: "1-800-655-6837", description: "Tire service & roadside repair", avatar: "LV", color: "bg-yellow-500" },
  ],
};
