/**
 * FMCSA QCMobile API Client
 * Docs: https://mobile.fmcsa.dot.gov/QCDevsite/docs/qcApi
 *
 * Provides real-time carrier/broker verification via official FMCSA data.
 */

const FMCSA_BASE = "https://mobile.fmcsa.dot.gov/qc/services";

export interface FMCSACarrier {
  dotNumber: string;
  legalName: string;
  dbaName: string;
  phone: string;
  allowedToOperate: string; // "Y" or "N"
  statusCode: string; // "A" = Active
  carrierOperation: string[];
  brokerAuthorityStatus: string;
  commonAuthorityStatus: string;
  contractAuthorityStatus: string;
  operatingStatus: string;
  safetyRating: string;
  safetyRatingDate: string;
  totalDrivers: number;
  totalPowerUnits: number;
  // Raw data
  raw: any;
}

export interface FMCSAAuthority {
  dotNumber: string;
  docketNumbers: Array<{
    docketNumber: string;
    prefix: string; // "MC", "FF", "MX"
    docketNumberId: number;
  }>;
  authorityDetails: Array<{
    authorityType: string;
    authorityStatus: string; // "Active", "Inactive"
    releasedDate: string;
    commonStatus: string;
    contractStatus: string;
    brokerStatus: string;
  }>;
}

export interface BrokerVerificationResult {
  found: boolean;
  dotNumber: string | null;
  mcNumber: string | null;
  legalName: string | null;
  dbaName: string | null;
  phone: string | null;
  // 4-step check results
  step1_operating: {
    status: "pass" | "fail" | "unknown";
    operatingStatus: string;
    detail: string;
  };
  step2_authority: {
    status: "pass" | "fail" | "unknown";
    hasBrokerAuthority: boolean;
    authorityStatus: string;
    detail: string;
  };
  step3_insurance: {
    status: "pass" | "fail" | "unknown";
    bondStatus: string;
    bondAmount: number | null;
    insuranceOnFile: boolean;
    detail: string;
  };
  step4_safety: {
    status: "pass" | "fail" | "warning" | "unknown";
    safetyRating: string;
    detail: string;
  };
  // Overall
  overallResult: "pass" | "fail" | "warning";
  redFlags: string[];
  rawData: any;
}

/**
 * Lookup a carrier by DOT number
 */
async function lookupByDot(dotNumber: string, apiKey: string): Promise<any> {
  const url = `${FMCSA_BASE}/carriers/${dotNumber}?webKey=${apiKey}`;
  const resp = await fetch(url);
  if (!resp.ok) return null;
  return resp.json();
}

/**
 * Lookup a carrier by MC/docket number
 */
async function lookupByMC(mcNumber: string, apiKey: string): Promise<any> {
  // Strip "MC-" prefix if present
  const clean = mcNumber.replace(/^MC-?/i, "").replace(/\D/g, "");
  const url = `${FMCSA_BASE}/carriers/docket-number/${clean}?webKey=${apiKey}`;
  const resp = await fetch(url);
  if (!resp.ok) return null;
  return resp.json();
}

/**
 * Lookup carrier authority details
 */
async function lookupAuthority(dotNumber: string, apiKey: string): Promise<any> {
  const url = `${FMCSA_BASE}/carriers/${dotNumber}/authority?webKey=${apiKey}`;
  const resp = await fetch(url);
  if (!resp.ok) return null;
  return resp.json();
}

/**
 * Lookup by name
 */
async function lookupByName(name: string, apiKey: string): Promise<any> {
  const url = `${FMCSA_BASE}/carriers/name/${encodeURIComponent(name)}?webKey=${apiKey}&size=5`;
  const resp = await fetch(url);
  if (!resp.ok) return null;
  return resp.json();
}

/**
 * Run the full 4-step broker verification
 */
export async function verifyBroker(params: {
  mcNumber?: string;
  dotNumber?: string;
  companyName?: string;
  apiKey: string;
}): Promise<BrokerVerificationResult> {
  const { apiKey } = params;

  const result: BrokerVerificationResult = {
    found: false,
    dotNumber: null,
    mcNumber: null,
    legalName: null,
    dbaName: null,
    phone: null,
    step1_operating: { status: "unknown", operatingStatus: "Unknown", detail: "Could not verify" },
    step2_authority: { status: "unknown", hasBrokerAuthority: false, authorityStatus: "Unknown", detail: "Could not verify" },
    step3_insurance: { status: "unknown", bondStatus: "Unknown", bondAmount: null, insuranceOnFile: false, detail: "Could not verify" },
    step4_safety: { status: "unknown", safetyRating: "Unknown", detail: "Could not verify" },
    overallResult: "warning",
    redFlags: [],
    rawData: null,
  };

  try {
    let carrierData: any = null;

    // Try DOT number first, then MC, then name
    if (params.dotNumber) {
      carrierData = await lookupByDot(params.dotNumber.replace(/\D/g, ""), apiKey);
    }
    if (!carrierData?.content && params.mcNumber) {
      carrierData = await lookupByMC(params.mcNumber, apiKey);
    }
    if (!carrierData?.content && params.companyName) {
      carrierData = await lookupByName(params.companyName, apiKey);
    }

    // Handle array response (name search returns array)
    let carrier = carrierData?.content?.carrier || carrierData?.content?.[0]?.carrier || null;
    if (!carrier && Array.isArray(carrierData?.content)) {
      carrier = carrierData.content[0]?.carrier;
    }

    if (!carrier) {
      result.redFlags.push("Carrier not found in FMCSA database");
      result.overallResult = "fail";
      return result;
    }

    result.found = true;
    result.dotNumber = carrier.dotNumber?.toString() || null;
    result.legalName = carrier.legalName || null;
    result.dbaName = carrier.dbaName || null;
    result.phone = carrier.phyPhone || null;
    result.rawData = carrier;

    // ═══════════════════════════════════════════
    // STEP 1: Operating Status
    // ═══════════════════════════════════════════
    const allowedToOperate = carrier.allowedToOperate;
    const statusCode = carrier.statusCode;

    if (allowedToOperate === "Y" && statusCode === "A") {
      result.step1_operating = {
        status: "pass",
        operatingStatus: "ACTIVE",
        detail: "Carrier is authorized to operate",
      };
    } else {
      result.step1_operating = {
        status: "fail",
        operatingStatus: statusCode === "I" ? "INACTIVE" : statusCode === "N" ? "NOT AUTHORIZED" : `Status: ${statusCode}`,
        detail: allowedToOperate === "N" ? "NOT allowed to operate" : "Operating status issue detected",
      };
      result.redFlags.push(`Operating status: ${result.step1_operating.operatingStatus}`);
    }

    // ═══════════════════════════════════════════
    // STEP 2: Broker Authority
    // ═══════════════════════════════════════════
    const brokerAuth = carrier.brokerAuthorityStatus;
    const commonAuth = carrier.commonAuthorityStatus;
    const contractAuth = carrier.contractAuthorityStatus;

    // Also try to get authority details
    let authorityData: any = null;
    if (result.dotNumber) {
      authorityData = await lookupAuthority(result.dotNumber, apiKey);
    }

    // Check if has active broker authority
    const hasBrokerAuth = brokerAuth === "A" || brokerAuth === "Active";
    const mcNumbers = authorityData?.content?.docketNumbers?.filter(
      (d: any) => d.prefix === "MC"
    ) || [];
    if (mcNumbers.length > 0) {
      result.mcNumber = `MC-${mcNumbers[0].docketNumber}`;
    }

    if (hasBrokerAuth) {
      result.step2_authority = {
        status: "pass",
        hasBrokerAuthority: true,
        authorityStatus: "AUTHORIZED",
        detail: `Active broker authority${result.mcNumber ? ` (${result.mcNumber})` : ""}`,
      };
    } else {
      // Maybe they have common or contract authority (carrier, not broker)
      const hasAnyAuth = commonAuth === "A" || contractAuth === "A";
      result.step2_authority = {
        status: hasAnyAuth ? "warning" : "fail",
        hasBrokerAuthority: false,
        authorityStatus: brokerAuth || "NONE",
        detail: hasBrokerAuth
          ? "Active broker authority"
          : hasAnyAuth
          ? "Has carrier authority but NO broker authority"
          : "No active authority found",
      };
      if (!hasBrokerAuth) {
        result.redFlags.push("No active broker authority");
      }
    }

    // ═══════════════════════════════════════════
    // STEP 3: Insurance / Bond
    // ═══════════════════════════════════════════
    // The FMCSA API doesn't directly return insurance/bond details in the carrier snapshot.
    // We check what's available and mark accordingly.
    const bipdInsuranceRequired = carrier.bipdInsuranceRequired;
    const bipdInsuranceOnFile = carrier.bipdInsuranceOnFile;
    const bondInsuranceOnFile = carrier.bondInsuranceOnFile;
    const bondInsuranceRequired = carrier.bondInsuranceRequired;

    if (bondInsuranceOnFile && bondInsuranceOnFile > 0) {
      result.step3_insurance = {
        status: "pass",
        bondStatus: "ACTIVE",
        bondAmount: bondInsuranceOnFile,
        insuranceOnFile: true,
        detail: `Surety bond on file: $${(bondInsuranceOnFile || 0).toLocaleString()}`,
      };
    } else if (bipdInsuranceOnFile && bipdInsuranceOnFile > 0) {
      result.step3_insurance = {
        status: "warning",
        bondStatus: "UNKNOWN",
        bondAmount: null,
        insuranceOnFile: true,
        detail: `Liability insurance on file ($${(bipdInsuranceOnFile || 0).toLocaleString()}) but no surety bond confirmed`,
      };
      result.redFlags.push("No surety bond (BMC-84/85) confirmed");
    } else {
      result.step3_insurance = {
        status: "fail",
        bondStatus: "NONE",
        bondAmount: null,
        insuranceOnFile: false,
        detail: "No insurance or bond on file with FMCSA",
      };
      result.redFlags.push("No insurance or bond on file");
    }

    // ═══════════════════════════════════════════
    // STEP 4: Safety / Rating
    // ═══════════════════════════════════════════
    const safetyRating = carrier.safetyRating;
    const safetyRatingDate = carrier.safetyRatingDate;

    if (safetyRating === "Satisfactory" || safetyRating === "S") {
      result.step4_safety = {
        status: "pass",
        safetyRating: "Satisfactory",
        detail: `Safety rating: Satisfactory${safetyRatingDate ? ` (${safetyRatingDate})` : ""}`,
      };
    } else if (safetyRating === "Conditional" || safetyRating === "C") {
      result.step4_safety = {
        status: "warning",
        safetyRating: "Conditional",
        detail: "Safety rating: Conditional — proceed with caution",
      };
      result.redFlags.push("Conditional safety rating");
    } else if (safetyRating === "Unsatisfactory" || safetyRating === "U") {
      result.step4_safety = {
        status: "fail",
        safetyRating: "Unsatisfactory",
        detail: "Safety rating: Unsatisfactory",
      };
      result.redFlags.push("Unsatisfactory safety rating");
    } else {
      // Many carriers have "Not Rated"
      result.step4_safety = {
        status: "warning",
        safetyRating: safetyRating || "Not Rated",
        detail: `Safety rating: ${safetyRating || "Not Rated"} — no formal rating on file`,
      };
    }

    // ═══════════════════════════════════════════
    // OVERALL RESULT
    // ═══════════════════════════════════════════
    const steps = [result.step1_operating, result.step2_authority, result.step3_insurance, result.step4_safety];
    const hasFail = steps.some((s) => s.status === "fail");
    const hasWarning = steps.some((s) => s.status === "warning");
    const hasUnknown = steps.some((s) => s.status === "unknown");

    if (hasFail) {
      result.overallResult = "fail";
    } else if (hasWarning || hasUnknown) {
      result.overallResult = "warning";
    } else {
      result.overallResult = "pass";
    }

    // Additional red flags
    if (carrier.totalDrivers === 0 && carrier.totalPowerUnits === 0) {
      result.redFlags.push("Zero drivers and zero power units registered");
    }

    return result;
  } catch (error: any) {
    result.redFlags.push(`FMCSA lookup error: ${error.message}`);
    result.overallResult = "warning";
    return result;
  }
}
