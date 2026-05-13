import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

// From address — using Resend's default onboarding domain until custom domain is verified
const FROM = "LoadNow AI <onboarding@resend.dev>";

export interface CompanyProfile {
  companyName?: string;
  driverName?: string;
  driverPhone?: string;
  driverEmail?: string;
  mcNumber?: string;
  dotNumber?: string;
  truckType?: string;
  truckPlate?: string;
}

export interface LoadInfo {
  orderId: string;
  pickupCity: string;
  pickupState: string;
  pickupDate?: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryDate?: string;
  miles?: number;
  vehicleRequired?: string;
  weight?: number;
  pieces?: number;
  postedAmount?: number;
  brokerName?: string;
  brokerCompany?: string;
  brokerEmail?: string;
}

function formatMoney(amount?: number | null) {
  if (!amount) return "N/A";
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(date?: string | null) {
  if (!date) return "TBD";
  return date;
}

// ─── COUNTER OFFER EMAIL ───────────────────────────────────────────────────
export async function sendCounterEmail({
  load,
  counterAmount,
  notes,
  profile,
  toEmail,
}: {
  load: LoadInfo;
  counterAmount: number;
  notes?: string;
  profile: CompanyProfile;
  toEmail: string;
}) {
  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Counter Offer</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1a56db 0%,#0e3fa8 100%);padding:32px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <div style="color:#93c5fd;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px;">LoadNow AI</div>
                  <div style="color:#ffffff;font-size:24px;font-weight:700;margin:0;">Counter Offer Received</div>
                  <div style="color:#bfdbfe;font-size:14px;margin-top:6px;">Load #${load.orderId}</div>
                </td>
                <td align="right">
                  <div style="background:rgba(255,255,255,0.15);border-radius:8px;padding:12px 20px;text-align:center;">
                    <div style="color:#bfdbfe;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Counter Price</div>
                    <div style="color:#ffffff;font-size:28px;font-weight:800;">${formatMoney(counterAmount)}</div>
                    <div style="color:#93c5fd;font-size:11px;">Posted: ${formatMoney(load.postedAmount)}</div>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px 40px;">

            <p style="color:#374151;font-size:15px;margin:0 0 24px;">
              Hi ${load.brokerName || "there"},<br><br>
              You have received a <strong>counter offer</strong> from ${profile.companyName || profile.driverName || "a carrier"} for the load below. Please review and respond at your earliest convenience.
            </p>

            <!-- Route Card -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
              <tr>
                <td style="padding:20px 24px;">
                  <div style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">Route Details</div>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td width="45%" style="padding:0 0 8px;">
                        <div style="font-size:11px;color:#6b7280;margin-bottom:2px;">PICKUP</div>
                        <div style="font-size:16px;font-weight:700;color:#111827;">${load.pickupCity}, ${load.pickupState}</div>
                        <div style="font-size:13px;color:#6b7280;">${formatDate(load.pickupDate)}</div>
                      </td>
                      <td width="10%" align="center">
                        <div style="font-size:20px;color:#9ca3af;">→</div>
                      </td>
                      <td width="45%" style="padding:0 0 8px;">
                        <div style="font-size:11px;color:#6b7280;margin-bottom:2px;">DELIVERY</div>
                        <div style="font-size:16px;font-weight:700;color:#111827;">${load.deliveryCity}, ${load.deliveryState}</div>
                        <div style="font-size:13px;color:#6b7280;">${formatDate(load.deliveryDate)}</div>
                      </td>
                    </tr>
                  </table>
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:12px;">
                    <tr>
                      <td style="color:#6b7280;font-size:13px;">Miles: <strong style="color:#111827;">${load.miles || "N/A"}</strong></td>
                      <td style="color:#6b7280;font-size:13px;">Weight: <strong style="color:#111827;">${load.weight ? `${load.weight.toLocaleString()} lbs` : "N/A"}</strong></td>
                      <td style="color:#6b7280;font-size:13px;">Pieces: <strong style="color:#111827;">${load.pieces || "N/A"}</strong></td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <!-- Carrier Info -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;margin-bottom:24px;">
              <tr>
                <td style="padding:20px 24px;">
                  <div style="font-size:11px;font-weight:700;color:#0369a1;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">Carrier Information</div>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding-bottom:8px;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Company</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.companyName || "N/A"}</div>
                            </td>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Driver</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.driverName || "N/A"}</div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding-top:8px;border-top:1px solid #bae6fd;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td width="33%">
                              <div style="font-size:12px;color:#6b7280;">Phone</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.driverPhone || "N/A"}</div>
                            </td>
                            <td width="33%">
                              <div style="font-size:12px;color:#6b7280;">MC #</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.mcNumber || "N/A"}</div>
                            </td>
                            <td width="33%">
                              <div style="font-size:12px;color:#6b7280;">DOT #</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.dotNumber || "N/A"}</div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    ${profile.truckType || profile.truckPlate ? `
                    <tr>
                      <td style="padding-top:8px;border-top:1px solid #bae6fd;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Truck Type</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.truckType || "N/A"}</div>
                            </td>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Plate</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.truckPlate || "N/A"}</div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>` : ""}
                  </table>
                </td>
              </tr>
            </table>

            ${notes ? `
            <!-- Notes -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;margin-bottom:24px;">
              <tr>
                <td style="padding:16px 20px;">
                  <div style="font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Note from Carrier</div>
                  <div style="font-size:14px;color:#78350f;">${notes}</div>
                </td>
              </tr>
            </table>` : ""}

            <!-- CTA -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
              <tr>
                <td align="center">
                  <p style="color:#374151;font-size:14px;margin:0 0 16px;">To respond, reply directly to this email or contact the carrier:</p>
                  ${profile.driverEmail ? `<a href="mailto:${profile.driverEmail}" style="display:inline-block;background:#1a56db;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">Reply to Carrier</a>` : ""}
                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;">
            <p style="color:#9ca3af;font-size:12px;margin:0;text-align:center;">
              This email was sent automatically by LoadNow AI when a carrier submitted a counter offer.<br>
              Load Reference: #${load.orderId} · ${load.pickupCity}, ${load.pickupState} → ${load.deliveryCity}, ${load.deliveryState}
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return resend.emails.send({
    from: FROM,
    to: toEmail,
    replyTo: profile.driverEmail || undefined,
    subject: `Counter Offer $${counterAmount.toLocaleString()} — Load #${load.orderId} (${load.pickupCity}, ${load.pickupState} → ${load.deliveryCity}, ${load.deliveryState})`,
    html,
  });
}

// ─── ACCEPT EMAIL ─────────────────────────────────────────────────────────
export async function sendAcceptEmail({
  load,
  profile,
  toEmail,
}: {
  load: LoadInfo;
  profile: CompanyProfile;
  toEmail: string;
}) {
  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Load Accepted</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#059669 0%,#047857 100%);padding:32px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <div style="color:#a7f3d0;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px;">LoadNow AI</div>
                  <div style="color:#ffffff;font-size:24px;font-weight:700;margin:0;">✓ Load Accepted</div>
                  <div style="color:#d1fae5;font-size:14px;margin-top:6px;">Load #${load.orderId}</div>
                </td>
                <td align="right">
                  <div style="background:rgba(255,255,255,0.15);border-radius:8px;padding:12px 20px;text-align:center;">
                    <div style="color:#a7f3d0;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Agreed Rate</div>
                    <div style="color:#ffffff;font-size:28px;font-weight:800;">${formatMoney(load.postedAmount)}</div>
                    <div style="color:#a7f3d0;font-size:11px;">Posted Rate</div>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px 40px;">

            <p style="color:#374151;font-size:15px;margin:0 0 24px;">
              Hi ${load.brokerName || "there"},<br><br>
              Great news — <strong>${profile.companyName || profile.driverName || "A carrier"}</strong> has <strong>accepted your load</strong> at the posted rate of <strong>${formatMoney(load.postedAmount)}</strong>. The carrier is ready to proceed.
            </p>

            <!-- Route Card -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
              <tr>
                <td style="padding:20px 24px;">
                  <div style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">Route Details</div>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td width="45%">
                        <div style="font-size:11px;color:#6b7280;margin-bottom:2px;">PICKUP</div>
                        <div style="font-size:16px;font-weight:700;color:#111827;">${load.pickupCity}, ${load.pickupState}</div>
                        <div style="font-size:13px;color:#6b7280;">${formatDate(load.pickupDate)}</div>
                      </td>
                      <td width="10%" align="center">
                        <div style="font-size:20px;color:#9ca3af;">→</div>
                      </td>
                      <td width="45%">
                        <div style="font-size:11px;color:#6b7280;margin-bottom:2px;">DELIVERY</div>
                        <div style="font-size:16px;font-weight:700;color:#111827;">${load.deliveryCity}, ${load.deliveryState}</div>
                        <div style="font-size:13px;color:#6b7280;">${formatDate(load.deliveryDate)}</div>
                      </td>
                    </tr>
                  </table>
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:12px;">
                    <tr>
                      <td style="color:#6b7280;font-size:13px;">Miles: <strong style="color:#111827;">${load.miles || "N/A"}</strong></td>
                      <td style="color:#6b7280;font-size:13px;">Weight: <strong style="color:#111827;">${load.weight ? `${load.weight.toLocaleString()} lbs` : "N/A"}</strong></td>
                      <td style="color:#6b7280;font-size:13px;">Pieces: <strong style="color:#111827;">${load.pieces || "N/A"}</strong></td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <!-- Carrier Info -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;margin-bottom:24px;">
              <tr>
                <td style="padding:20px 24px;">
                  <div style="font-size:11px;font-weight:700;color:#166534;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">Carrier Information</div>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding-bottom:8px;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Company</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.companyName || "N/A"}</div>
                            </td>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Driver</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.driverName || "N/A"}</div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding-top:8px;border-top:1px solid #bbf7d0;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td width="33%">
                              <div style="font-size:12px;color:#6b7280;">Phone</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.driverPhone || "N/A"}</div>
                            </td>
                            <td width="33%">
                              <div style="font-size:12px;color:#6b7280;">MC #</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.mcNumber || "N/A"}</div>
                            </td>
                            <td width="33%">
                              <div style="font-size:12px;color:#6b7280;">DOT #</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.dotNumber || "N/A"}</div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    ${profile.truckType || profile.truckPlate ? `
                    <tr>
                      <td style="padding-top:8px;border-top:1px solid #bbf7d0;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Truck Type</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.truckType || "N/A"}</div>
                            </td>
                            <td width="50%">
                              <div style="font-size:12px;color:#6b7280;">Plate</div>
                              <div style="font-size:14px;font-weight:600;color:#111827;">${profile.truckPlate || "N/A"}</div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>` : ""}
                  </table>
                </td>
              </tr>
            </table>

            <!-- CTA -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
              <tr>
                <td align="center">
                  <p style="color:#374151;font-size:14px;margin:0 0 16px;">Contact the carrier to send the rate confirmation:</p>
                  ${profile.driverEmail ? `<a href="mailto:${profile.driverEmail}" style="display:inline-block;background:#059669;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">Contact Carrier</a>` : ""}
                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;">
            <p style="color:#9ca3af;font-size:12px;margin:0;text-align:center;">
              This email was sent automatically by LoadNow AI when a carrier accepted your load.<br>
              Load Reference: #${load.orderId} · ${load.pickupCity}, ${load.pickupState} → ${load.deliveryCity}, ${load.deliveryState}
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return resend.emails.send({
    from: FROM,
    to: toEmail,
    replyTo: profile.driverEmail || undefined,
    subject: `✓ Load Accepted at ${formatMoney(load.postedAmount)} — Load #${load.orderId} (${load.pickupCity}, ${load.pickupState} → ${load.deliveryCity}, ${load.deliveryState})`,
    html,
  });
}
