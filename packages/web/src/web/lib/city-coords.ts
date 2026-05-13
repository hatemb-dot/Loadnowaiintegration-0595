// Major US cities with lat/lng for proximity sorting
// This covers the most common trucking hub cities
export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  // Texas
  "DALLAS,TX": { lat: 32.7767, lng: -96.7970 },
  "HOUSTON,TX": { lat: 29.7604, lng: -95.3698 },
  "SAN ANTONIO,TX": { lat: 29.4241, lng: -98.4936 },
  "AUSTIN,TX": { lat: 30.2672, lng: -97.7431 },
  "FORT WORTH,TX": { lat: 32.7555, lng: -97.3308 },
  "EL PASO,TX": { lat: 31.7619, lng: -106.4850 },
  "ARLINGTON,TX": { lat: 32.7357, lng: -97.1081 },
  "LAREDO,TX": { lat: 27.5036, lng: -99.5076 },
  "LUBBOCK,TX": { lat: 33.5779, lng: -101.8552 },
  "AMARILLO,TX": { lat: 35.2220, lng: -101.8313 },
  // Illinois
  "CHICAGO,IL": { lat: 41.8781, lng: -87.6298 },
  "TINLEY PARK,IL": { lat: 41.5733, lng: -87.7845 },
  "JOLIET,IL": { lat: 41.5250, lng: -88.0817 },
  "ROCKFORD,IL": { lat: 42.2711, lng: -89.0940 },
  "SPRINGFIELD,IL": { lat: 39.7817, lng: -89.6501 },
  // California
  "LOS ANGELES,CA": { lat: 34.0522, lng: -118.2437 },
  "SAN FRANCISCO,CA": { lat: 37.7749, lng: -122.4194 },
  "SAN DIEGO,CA": { lat: 32.7157, lng: -117.1611 },
  "SACRAMENTO,CA": { lat: 38.5816, lng: -121.4944 },
  "FRESNO,CA": { lat: 36.7378, lng: -119.7871 },
  "LONG BEACH,CA": { lat: 33.7701, lng: -118.1937 },
  "OAKLAND,CA": { lat: 37.8044, lng: -122.2712 },
  "BAKERSFIELD,CA": { lat: 35.3733, lng: -119.0187 },
  "ONTARIO,CA": { lat: 34.0633, lng: -117.6509 },
  "STOCKTON,CA": { lat: 37.9577, lng: -121.2908 },
  // New York
  "NEW YORK,NY": { lat: 40.7128, lng: -74.0060 },
  "BUFFALO,NY": { lat: 42.8864, lng: -78.8784 },
  "ROCHESTER,NY": { lat: 43.1566, lng: -77.6088 },
  "ALBANY,NY": { lat: 42.6526, lng: -73.7562 },
  "SYRACUSE,NY": { lat: 43.0481, lng: -76.1474 },
  // Florida
  "MIAMI,FL": { lat: 25.7617, lng: -80.1918 },
  "ORLANDO,FL": { lat: 28.5383, lng: -81.3792 },
  "TAMPA,FL": { lat: 27.9506, lng: -82.4572 },
  "JACKSONVILLE,FL": { lat: 30.3322, lng: -81.6557 },
  "FORT LAUDERDALE,FL": { lat: 26.1224, lng: -80.1373 },
  // Georgia
  "ATLANTA,GA": { lat: 33.7490, lng: -84.3880 },
  "SAVANNAH,GA": { lat: 32.0809, lng: -81.0912 },
  "AUGUSTA,GA": { lat: 33.4735, lng: -82.0105 },
  // Pennsylvania
  "PHILADELPHIA,PA": { lat: 39.9526, lng: -75.1652 },
  "PITTSBURGH,PA": { lat: 40.4406, lng: -79.9959 },
  "ALLENTOWN,PA": { lat: 40.6084, lng: -75.4902 },
  "HARRISBURG,PA": { lat: 40.2732, lng: -76.8867 },
  // Ohio
  "COLUMBUS,OH": { lat: 39.9612, lng: -82.9988 },
  "CLEVELAND,OH": { lat: 41.4993, lng: -81.6944 },
  "CINCINNATI,OH": { lat: 39.1031, lng: -84.5120 },
  "TOLEDO,OH": { lat: 41.6528, lng: -83.5379 },
  "AKRON,OH": { lat: 41.0814, lng: -81.5190 },
  "WARREN,OH": { lat: 41.2375, lng: -80.8184 },
  // Michigan
  "DETROIT,MI": { lat: 42.3314, lng: -83.0458 },
  "GRAND RAPIDS,MI": { lat: 42.9634, lng: -85.6681 },
  "LANSING,MI": { lat: 42.7325, lng: -84.5555 },
  // Tennessee
  "NASHVILLE,TN": { lat: 36.1627, lng: -86.7816 },
  "MEMPHIS,TN": { lat: 35.1495, lng: -90.0490 },
  "KNOXVILLE,TN": { lat: 35.9606, lng: -83.9207 },
  "CHATTANOOGA,TN": { lat: 35.0456, lng: -85.3097 },
  // North Carolina
  "CHARLOTTE,NC": { lat: 35.2271, lng: -80.8431 },
  "RALEIGH,NC": { lat: 35.7796, lng: -78.6382 },
  "GREENSBORO,NC": { lat: 36.0726, lng: -79.7920 },
  // Indiana
  "INDIANAPOLIS,IN": { lat: 39.7684, lng: -86.1581 },
  "FORT WAYNE,IN": { lat: 41.0793, lng: -85.1394 },
  // Missouri
  "KANSAS CITY,MO": { lat: 39.0997, lng: -94.5786 },
  "ST LOUIS,MO": { lat: 38.6270, lng: -90.1994 },
  "SAINT LOUIS,MO": { lat: 38.6270, lng: -90.1994 },
  // Arizona
  "PHOENIX,AZ": { lat: 33.4484, lng: -112.0740 },
  "TUCSON,AZ": { lat: 32.2226, lng: -110.9747 },
  // Colorado
  "DENVER,CO": { lat: 39.7392, lng: -104.9903 },
  "COLORADO SPRINGS,CO": { lat: 38.8339, lng: -104.8214 },
  // Washington
  "SEATTLE,WA": { lat: 47.6062, lng: -122.3321 },
  "TACOMA,WA": { lat: 47.2529, lng: -122.4443 },
  "SPOKANE,WA": { lat: 47.6588, lng: -117.4260 },
  // Oregon
  "PORTLAND,OR": { lat: 45.5152, lng: -122.6784 },
  // Massachusetts
  "BOSTON,MA": { lat: 42.3601, lng: -71.0589 },
  "WORCESTER,MA": { lat: 42.2626, lng: -71.8023 },
  // Maryland
  "BALTIMORE,MD": { lat: 39.2904, lng: -76.6122 },
  // Virginia
  "RICHMOND,VA": { lat: 37.5407, lng: -77.4360 },
  "NORFOLK,VA": { lat: 36.8508, lng: -76.2859 },
  // Minnesota
  "MINNEAPOLIS,MN": { lat: 44.9778, lng: -93.2650 },
  "ST PAUL,MN": { lat: 44.9537, lng: -93.0900 },
  // Wisconsin
  "MILWAUKEE,WI": { lat: 43.0389, lng: -87.9065 },
  "MADISON,WI": { lat: 43.0731, lng: -89.4012 },
  // Louisiana
  "NEW ORLEANS,LA": { lat: 29.9511, lng: -90.0715 },
  "BATON ROUGE,LA": { lat: 30.4515, lng: -91.1871 },
  // Kentucky
  "LOUISVILLE,KY": { lat: 38.2527, lng: -85.7585 },
  "LEXINGTON,KY": { lat: 38.0406, lng: -84.5037 },
  // Alabama
  "BIRMINGHAM,AL": { lat: 33.5186, lng: -86.8104 },
  "MONTGOMERY,AL": { lat: 32.3792, lng: -86.3077 },
  // South Carolina
  "CHARLESTON,SC": { lat: 32.7765, lng: -79.9311 },
  "COLUMBIA,SC": { lat: 34.0007, lng: -81.0348 },
  // Oklahoma
  "OKLAHOMA CITY,OK": { lat: 35.4676, lng: -97.5164 },
  "TULSA,OK": { lat: 36.1540, lng: -95.9928 },
  // Kansas
  "WICHITA,KS": { lat: 37.6872, lng: -97.3301 },
  "HALCOMB,KS": { lat: 37.9861, lng: -100.8846 },
  // Iowa
  "DES MOINES,IA": { lat: 41.5868, lng: -93.6250 },
  // Nebraska
  "OMAHA,NE": { lat: 41.2565, lng: -95.9345 },
  "LINCOLN,NE": { lat: 40.8136, lng: -96.7026 },
  // Nevada
  "LAS VEGAS,NV": { lat: 36.1699, lng: -115.1398 },
  "RENO,NV": { lat: 39.5296, lng: -119.8138 },
  // Utah
  "SALT LAKE CITY,UT": { lat: 40.7608, lng: -111.8910 },
  // Arkansas
  "LITTLE ROCK,AR": { lat: 34.7465, lng: -92.2896 },
  // Mississippi
  "JACKSON,MS": { lat: 32.2988, lng: -90.1848 },
  // Connecticut
  "HARTFORD,CT": { lat: 41.7658, lng: -72.6734 },
  "NEW HAVEN,CT": { lat: 41.3083, lng: -72.9279 },
  // New Jersey
  "NEWARK,NJ": { lat: 40.7357, lng: -74.1724 },
  "JERSEY CITY,NJ": { lat: 40.7178, lng: -74.0431 },
  "ELIZABETH,NJ": { lat: 40.6640, lng: -74.2107 },
  // Other states
  "BOISE,ID": { lat: 43.6150, lng: -116.2023 },
  "BILLINGS,MT": { lat: 45.7833, lng: -108.5007 },
  "SIOUX FALLS,SD": { lat: 43.5446, lng: -96.7311 },
  "FARGO,ND": { lat: 46.8772, lng: -96.7898 },
  "CHARLESTON,WV": { lat: 38.3498, lng: -81.6326 },
  "WILMINGTON,DE": { lat: 39.7391, lng: -75.5398 },
  "PROVIDENCE,RI": { lat: 41.8240, lng: -71.4128 },
  "MANCHESTER,NH": { lat: 42.9956, lng: -71.4548 },
  "PORTLAND,ME": { lat: 43.6591, lng: -70.2568 },
  "BURLINGTON,VT": { lat: 44.4759, lng: -73.2121 },
  "ANCHORAGE,AK": { lat: 61.2181, lng: -149.9003 },
  "HONOLULU,HI": { lat: 21.3069, lng: -157.8583 },
};

// Calculate distance in miles between two lat/lng points using Haversine formula
export function getDistanceMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Lookup coordinates for a city, state pair
export function lookupCity(city: string, state: string): { lat: number; lng: number } | null {
  const key = `${city.toUpperCase().trim()},${state.toUpperCase().trim()}`;
  return CITY_COORDS[key] || null;
}

// Fuzzy match — find the closest matching city key
export function findCityByName(query: string): { lat: number; lng: number } | null {
  const q = query.toUpperCase().trim().replace(/[,\s]+/g, ',');
  
  // Direct match
  if (CITY_COORDS[q]) return CITY_COORDS[q];
  
  // Try "CITY,ST" format
  for (const key of Object.keys(CITY_COORDS)) {
    if (key.startsWith(q + ',') || key === q) return CITY_COORDS[key];
  }
  
  // Partial match on city name
  for (const key of Object.keys(CITY_COORDS)) {
    const cityPart = key.split(',')[0];
    if (cityPart.includes(q) || q.includes(cityPart)) return CITY_COORDS[key];
  }
  
  return null;
}
