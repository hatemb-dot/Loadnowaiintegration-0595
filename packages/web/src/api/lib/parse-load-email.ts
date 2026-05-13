// Parse load notification HTML payload into structured data

export interface ParsedLoad {
  orderId: string;
  pickupCity: string;
  pickupState: string;
  pickupZip: string;
  pickupDate: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryZip: string;
  deliveryDate: string;
  stops: number;
  miles: number;
  loadType: string;
  vehicleRequired: string;
  pieces: number;
  weight: number;
  dimensions: string;
  stackable: string;
  dockLevel: string;
  hazmat: string;
  notes: string;
  postedAmount: number;
  brokerName: string;
  brokerCompany: string;
  brokerPhone: string;
  brokerEmail: string;
  postedAt: string;
  expiresAt: string;
  mapImageUrl: string;
}

/**
 * Strip HTML tags and decode entities, removing style/script blocks first
 */
function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/td>/gi, "\n")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#\d+;/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n/g, "\n")
    .trim();
}

function extractField(text: string, label: string): string {
  const regex = new RegExp(`(?:^|\\n)\\s*${label}:\\s*(.+?)(?:\\n|$)`, "im");
  const match = text.match(regex);
  return match?.[1]?.trim() || "";
}

/**
 * Title-case a string: "WARREN" -> "Warren", "KANSAS CITY" -> "Kansas City"
 */
function titleCase(str: string): string {
  if (!str) return str;
  return str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

/**
 * Try to extract pickup/delivery from subject line as fallback
 * Subject: "LARGE STRAIGHT from WARREN, OH to SOMERSWORTH, NH - ..."
 */
function parseSubjectRoute(subject: string): {
  pickupCity: string; pickupState: string;
  deliveryCity: string; deliveryState: string;
} | null {
  const m = subject.match(/from\s+([^,]+),\s*([A-Z]{2})\s+to\s+([^,]+),\s*([A-Z]{2})\s/i);
  if (!m) return null;
  return {
    pickupCity: titleCase(m[1].trim()),
    pickupState: m[2].trim(),
    deliveryCity: titleCase(m[3].trim()),
    deliveryState: m[4].trim(),
  };
}

/**
 * Convert email's "Date" header to ISO timestamp
 * "6 May 2026 11:28:22 -0400" -> ISO string
 */
export function emailDateToISO(dateStr: string): string {
  if (!dateStr) return new Date().toISOString();
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) return d.toISOString();
  } catch {}
  return new Date().toISOString();
}

/**
 * Parse the HTML body from load notification
 */
export function parseLoadEmail(htmlOrText: string, subject: string): ParsedLoad | null {
  if (!htmlOrText || !subject) return null;

  const orderMatch = htmlOrText.match(/Order\s*#(\d+)/i) || subject.match(/Order\s*#(\d+)/i);
  if (!orderMatch) return null;

  const orderId = orderMatch[1];
  const text = stripHtml(htmlOrText);

  // Extract pickup — handle both mixed-case and uppercase
  // Pattern: "Pick-Up\n City, ST ZIP\n Date"
  const pickupMatch = text.match(/Pick-Up\s*\n?\s*([A-Za-z\s.'\-]+),\s*([A-Z]{2})\s*(\d{5})\s*\n?\s*([^\n]+)/i);
  let pickupCity = "", pickupState = "", pickupZip = "", pickupDate = "";
  if (pickupMatch) {
    pickupCity = titleCase(pickupMatch[1].trim());
    pickupState = pickupMatch[2].trim();
    pickupZip = pickupMatch[3].trim();
    pickupDate = pickupMatch[4].trim();
  }

  // Extract delivery
  const deliveryMatch = text.match(/Delivery\s*\n?\s*([A-Za-z\s.'\-]+),\s*([A-Z]{2})\s*(\d{5})\s*\n?\s*([^\n]+)/i);
  let deliveryCity = "", deliveryState = "", deliveryZip = "", deliveryDate = "";
  if (deliveryMatch) {
    deliveryCity = titleCase(deliveryMatch[1].trim());
    deliveryState = deliveryMatch[2].trim();
    deliveryZip = deliveryMatch[3].trim();
    deliveryDate = deliveryMatch[4].trim();
  }

  // Fallback: parse from subject line if body parsing missed cities
  if (!pickupCity || !deliveryCity) {
    const subjectRoute = parseSubjectRoute(subject);
    if (subjectRoute) {
      if (!pickupCity) {
        pickupCity = subjectRoute.pickupCity;
        pickupState = subjectRoute.pickupState;
      }
      if (!deliveryCity) {
        deliveryCity = subjectRoute.deliveryCity;
        deliveryState = subjectRoute.deliveryState;
      }
    }
  }

  // Stops and miles
  const stopsMatch = text.match(/(\d+)\s*STOPS?,\s*([\d,]+)\s*MILES?/i);
  const stops = stopsMatch ? parseInt(stopsMatch[1]) : 0;
  const miles = stopsMatch ? parseInt(stopsMatch[2].replace(/,/g, "")) : 0;

  // Vehicle
  const vehicleRequired = extractField(text, "Vehicle required") ||
    (subject.match(/^([A-Z\s]+?)\s+from\s+/i)?.[1]?.trim() || "");

  // Map image
  const mapMatch = htmlOrText.match(/src=['"](https?:\/\/[^'"]*PostedLoadImages[^'"]*\.jpg)['"]/i);

  // Broker email
  const emailHrefMatch = htmlOrText.match(/mailto:([^'">\s]+)/i);
  const brokerEmail = emailHrefMatch?.[1]?.replace(/'/g, "") || extractField(text, "Email");

  // Weight — sanity capped
  const weightStr = extractField(text, "Weight");
  let weight = parseInt((weightStr || "0").replace(/[^\d]/g, "")) || 0;
  if (weight > 200000) weight = 0;

  // Posted amount
  const postedAmountStr = extractField(text, "Posted Amount");
  const postedAmount = parseFloat((postedAmountStr || "0").replace(/[^0-9.]/g, "")) || 0;

  // Posted time — avoid matching "Posted Amount" line
  let postedAt = "";
  const postedLines = text.match(/(?:^|\n)\s*Posted:\s*(.+)/gim);
  if (postedLines) {
    for (const line of postedLines) {
      const val = line.replace(/.*Posted:\s*/i, "").trim();
      if (!val.toLowerCase().startsWith("amount") && /\d/.test(val)) {
        postedAt = val;
        break;
      }
    }
  }

  // Expires
  const expiresAt = extractField(text, "Expires");

  return {
    orderId,
    pickupCity,
    pickupState,
    pickupZip,
    pickupDate,
    deliveryCity,
    deliveryState,
    deliveryZip,
    deliveryDate,
    stops,
    miles,
    loadType: extractField(text, "Load Type"),
    vehicleRequired,
    pieces: parseInt(extractField(text, "Pieces") || "0") || 0,
    weight,
    dimensions: extractField(text, "Dimensions") || "0L x 0W x 0H",
    stackable: extractField(text, "Stackable") || "No",
    dockLevel: extractField(text, "Dock Level") || "No",
    hazmat: extractField(text, "Hazmat") || "No",
    notes: extractField(text, "Notes"),
    postedAmount,
    brokerName: extractField(text, "Broker Name"),
    brokerCompany: extractField(text, "Broker Company"),
    brokerPhone: extractField(text, "Broker Phone"),
    brokerEmail,
    postedAt,
    expiresAt,
    mapImageUrl: mapMatch?.[1] || "",
  };
}
