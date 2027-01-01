import { PlanOrder, ReceiptSettings } from '../types';
import { NEXALUS_LOGO_BASE64 } from './companyLogoBase64';
import { getCachedReceiptSettings } from '../firebase/services';

export interface CompanyDetails {
  name: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website: string;
  logoBase64: string;
}

export const VERIFIED_COMPANY_DETAILS: CompanyDetails = {
  name: 'Nexalus Innovations LLP',
  tagline: 'Enterprise Infrastructure & High-Speed Optical Broadband',
  address: 'Shop No.5, Sankalp Enclave Chowk, 100 Feet Rd, near Dhamani Road, opposite Kokitkar Garden, Vishrambag',
  city: 'Sangli-Miraj-Kupwad',
  state: 'Maharashtra',
  pincode: '416415',
  phone: '+91 9158886444',
  email: 'innovations@nexalusinnovations.com',
  website: 'https://nexalusinnovations.com',
  logoBase64: NEXALUS_LOGO_BASE64
};

export function numberToIndianWords(num: number): string {
  const n = Math.abs(num);
  const whole = Math.floor(n);
  const paise = Math.round((n - whole) * 100);
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seven'+'ty', 'Eighty', 'Ninety'];
  const twoDigits = (x: number): string => {
    if (x === 0) return '';
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`.trim();
  };
  const intToWords = (val: number): string => {
    if (val === 0) return 'Zero';
    const crore = Math.floor(val / 10000000);
    const lakh = Math.floor((val % 10000000) / 100000);
    const thousand = Math.floor((val % 100000) / 1000);
    const hundred = Math.floor((val % 1000) / 100);
    const rest = val % 100;
    const parts: string[] = [];
    if (crore) parts.push(`${intToWords(crore)} Crore`);
    if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
    if (hundred) parts.push(`${ones[hundred]} Hundred`);
    if (rest) parts.push(twoDigits(rest));
    return parts.join(' ').trim();
  };
  const rupeeWords = `Rupees ${intToWords(whole)}`;
  if (paise > 0) {
    return `${rupeeWords} and Paise ${twoDigits(paise)} Only`;
  }
  return `${rupeeWords} Only`;
}

export function formatIndianCurrency(amount: number | string): string {
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount).replace(/[^0-9.-]/g, '')) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  }).format(num);
}

export function formatDateIndian(isoDateString?: string): string {
  if (!isoDateString) return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  try {
    const d = new Date(isoDateString);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return isoDateString;
  }
}

/**
 * Opens a dedicated print window with styled A4 document.
 */
export function printDocumentHtml(title: string, htmlContent: string) {
  const printWindow = window.open('', '_blank', 'width=900,height=1000');
  if (!printWindow) {
    alert('Please allow popups to print or download documents.');
    return;
  }

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&family=Caveat:wght@600&display=swap" rel="stylesheet">
      <style>
        @page {
          size: A4 portrait;
          margin: 6mm 10mm;
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0;
          padding: 0;
          background-color: #f1f5f9;
        }
        body {
          font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          color: #1e293b;
          font-size: 11.5px;
          line-height: 1.35;
          padding: 16px;
        }
        .invoice-sheet {
          max-width: 800px;
          margin: 0 auto;
          background: #ffffff;
          border-radius: 6px;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
          overflow: hidden;
          border: 1px solid #cbd5e1;
        }
        @media print {
          html, body {
            background-color: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }
          .invoice-sheet {
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            max-width: 100% !important;
            margin: 0 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .no-print {
            display: none !important;
          }
          table, tr, td {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="max-width:800px; margin:0 auto 12px auto; background:#152238; color:#fff; padding:10px 18px; display:flex; align-items:center; justify-content:space-between; border-radius:8px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span style="font-weight:800; font-size:12.5px; letter-spacing:0.02em;">Official Document Print Preview</span>
          <span style="color:#94a3b8; font-size:11px;">(Single Page A4 Standard)</span>
        </div>
        <button onclick="window.print()" style="background:#2563eb; color:#fff; border:none; padding:7px 20px; border-radius:6px; font-weight:700; cursor:pointer; font-size:11.5px; box-shadow:0 2px 8px rgba(37,99,235,0.4);">
          Print / Save as PDF
        </button>
      </div>
      <div class="invoice-sheet">
        ${htmlContent}
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 450);
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

/**
 * Generate HTML string for COD Booking Confirmation Slip
 */
export function generateBookingSlipHtml(order: PlanOrder, customSettings?: ReceiptSettings): string {
  const compId = order.companyId || (order.brandId === 'am-distributors' ? 'am-distributors' : order.brandId === 'nexalus-innovations' ? 'nexalus-innovations' : 'nexalus-llp');
  const settings = customSettings || getCachedReceiptSettings(compId);
  const c = {
    ...VERIFIED_COMPANY_DETAILS,
    name: settings.companyName || VERIFIED_COMPANY_DETAILS.name,
    tagline: (settings.showTagline && (settings.tagline || VERIFIED_COMPANY_DETAILS.tagline)) || '',
    address: settings.address || VERIFIED_COMPANY_DETAILS.address,
    city: settings.city || VERIFIED_COMPANY_DETAILS.city,
    state: settings.state || VERIFIED_COMPANY_DETAILS.state,
    pincode: settings.pincode || VERIFIED_COMPANY_DETAILS.pincode,
    phone: settings.phone || VERIFIED_COMPANY_DETAILS.phone,
    email: settings.email || VERIFIED_COMPANY_DETAILS.email,
    website: settings.website || VERIFIED_COMPANY_DETAILS.website
  };
  const priceFormatted = formatIndianCurrency(order.price);
  const hasBottomContent = settings.showPaymentInfo !== false || settings.showOfficialNotice !== false || Boolean(settings.showSignatory);

  return `
    <div style="font-family:'Plus Jakarta Sans', -apple-system, sans-serif; color:#1e293b; background:#ffffff;">
      <!-- TOP DEEP NAVY HEADER BLOCK -->
      <div style="background-color:#152238; color:#ffffff; padding:16px 24px; position:relative; overflow:hidden;">
        <!-- Subtle decorative lines -->
        <div style="position:absolute; right:-20px; top:-20px; width:220px; height:180px; opacity:0.1; pointer-events:none;">
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="90" stroke="#ffffff" stroke-width="4"/>
            <circle cx="100" cy="100" r="65" stroke="#ffffff" stroke-width="3"/>
            <circle cx="100" cy="100" r="40" stroke="#ffffff" stroke-width="2"/>
          </svg>
        </div>

        <table style="width:100%; border-collapse:collapse; position:relative; z-index:2;" cellpadding="0" cellspacing="0">
          <tr>
            <!-- Company Info Left -->
            <td style="vertical-align:top; width:58%;">
              <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
                <div style="background:#ffffff; border-radius:6px; padding:3px 6px; display:inline-block;">
                  <img src="${c.logoBase64}" alt="${c.name}" style="height:32px; width:auto; display:block; object-fit:contain;" />
                </div>
                <div>
                  <div style="font-size:15px; font-weight:800; letter-spacing:-0.02em; color:#ffffff; line-height:1.2;">${c.name}</div>
                  ${c.tagline ? `<div style="font-size:10px; color:#93c5fd; font-weight:600; margin-top:1px;">${c.tagline}</div>` : ''}
                </div>
              </div>
              <div style="font-size:10px; color:#cbd5e1; line-height:1.35; max-width:380px;">
                ${c.address}, ${c.city}, ${c.state} - ${c.pincode}<br>
                Tel: <strong style="color:#ffffff;">${c.phone}</strong> &bull; Email: ${c.email}
              </div>
            </td>

            <!-- Document Title & Details Right -->
            <td style="vertical-align:top; text-align:right; width:42%;">
              <div style="font-size:18px; font-weight:900; letter-spacing:0.04em; color:#ffffff; text-transform:uppercase;">
                ${settings.bookingTitle || (compId === 'am-distributors' ? 'WHOLESALE DISPATCH CONFIRMATION' : compId === 'nexalus-innovations' ? 'COMMERCIAL PROCUREMENT CONFIRMATION' : 'BOOKING SLIP')}
              </div>
              <div style="font-size:11.5px; font-weight:700; color:#fde68a; margin-top:2px; font-family:monospace;">
                Ref No. #${order.id}
              </div>

              <div style="margin-top:8px; font-size:10.5px; color:#cbd5e1; line-height:1.45;">
                <div>Booking Date: <strong style="color:#ffffff;">${formatDateIndian(order.createdAt)}</strong></div>
                <div>Payment Terms: <span style="background:${order.paymentStatus === 'paid' ? '#dcfce7' : '#fef3c7'}; color:${order.paymentStatus === 'paid' ? '#166534' : '#92400e'}; padding:1px 6px; border-radius:3px; font-weight:800; font-size:9.5px; text-transform:uppercase;">${order.paymentStatus === 'paid' ? 'PAID &amp; CONFIRMED' : 'Pay on Install (COD)'}</span></div>
              </div>
            </td>
          </tr>
        </table>
      </div>

      <!-- MAIN BODY CONTENT -->
      <div style="padding:16px 24px;">
        <!-- BILLED TO / INSTALLATION PREMISES -->
        <table style="width:100%; border-collapse:collapse; margin-bottom:12px; border-bottom:1px solid #e2e8f0; padding-bottom:10px;" cellpadding="0" cellspacing="0">
          <tr>
            <td style="vertical-align:top; width:${settings.showInstallationPremises !== false ? '50%' : '100%'}; padding-right:12px; padding-bottom:10px;">
              <div style="font-size:9.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:2px; margin-bottom:5px; display:inline-block;">
                Billed To:
              </div>
              <div style="font-size:12.5px; font-weight:800; color:#0f172a;">${order.customerName}</div>
              <div style="font-size:10.5px; color:#475569; margin-top:2px;">Mobile: <strong style="color:#0f172a;">${order.phone}</strong></div>
              <div style="font-size:10.5px; color:#475569; margin-top:1px;">Email: ${order.email}</div>
              <div style="font-size:10px; color:#64748b; margin-top:1px;">Location: ${order.city}, Maharashtra</div>
            </td>

            ${settings.showInstallationPremises !== false ? `
            <td style="vertical-align:top; width:50%; padding-left:12px; padding-bottom:10px;">
              <div style="font-size:9.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:2px; margin-bottom:5px; display:inline-block;">
                ${order.brandId === 'am-distributors' || order.companyId === 'am-distributors'
                  ? 'Delivery Premises:'
                  : order.brandId === 'nexalus-innovations' || order.companyId === 'nexalus-innovations'
                  ? 'Deployment / Site Premises:'
                  : 'Service &amp; Installation Premises:'}
              </div>
              <div style="font-size:11px; font-weight:600; color:#0f172a; line-height:1.35;">${order.address}</div>
              <div style="font-size:10.5px; font-weight:700; color:#0f172a; margin-top:2px;">${order.city} - ${order.pincode}</div>
            </td>` : ''}
          </tr>
        </table>

        <!-- LINE ITEMS TABLE -->
        <table style="width:100%; border-collapse:collapse; margin-bottom:12px;" cellpadding="0" cellspacing="0">
          <thead>
            <tr style="background-color:#152238; color:#ffffff;">
              <th style="padding:6px 10px; font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; text-align:center; width:32px;">No.</th>
              <th style="padding:6px 10px; font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; text-align:left;">
                ${order.brandId === 'am-distributors' || order.companyId === 'am-distributors'
                  ? 'Product / Item Description'
                  : order.brandId === 'nexalus-innovations' || order.companyId === 'nexalus-innovations'
                  ? 'Hardware / Service Description'
                  : 'Description / Broadband Subscription'}
              </th>
              <th style="padding:6px 10px; font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; text-align:left;">
                ${order.brandId === 'am-distributors' || order.companyId === 'am-distributors'
                  ? 'Supplier / Depot'
                  : order.brandId === 'nexalus-innovations' || order.companyId === 'nexalus-innovations'
                  ? 'Division'
                  : 'Provider'}
              </th>
              <th style="padding:6px 10px; font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; text-align:center;">
                ${order.brandId === 'am-distributors' || order.companyId === 'am-distributors'
                  ? 'Quantity / Pack'
                  : order.brandId === 'nexalus-innovations' || order.companyId === 'nexalus-innovations'
                  ? 'Qty / Spec'
                  : 'Speed'}
              </th>
              <th style="padding:6px 10px; font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; text-align:center;">
                ${order.brandId === 'am-distributors' || order.companyId === 'am-distributors'
                  ? 'Supply Type'
                  : order.brandId === 'nexalus-innovations' || order.companyId === 'nexalus-innovations'
                  ? 'Order Type'
                  : 'Billing Cycle'}
              </th>
              <th style="padding:6px 10px; font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; text-align:right;">Amount (INR)</th>
            </tr>
          </thead>
          <tbody>
            ${(() => {
              const isChildCompanyOrder =
                order.brandId === 'am-distributors' ||
                order.companyId === 'am-distributors' ||
                order.brandId === 'nexalus-innovations' ||
                order.companyId === 'nexalus-innovations';
              if (isChildCompanyOrder && order.items && order.items.length > 0) {
                return order.items.map((item, idx) => `
                  <tr style="background:#ffffff; border-bottom:1px solid #e2e8f0;">
                    <td style="padding:7px 10px; font-size:10.5px; text-align:center; color:#64748b; font-weight:600;">${idx + 1}</td>
                    <td style="padding:7px 10px; font-size:11px;">
                      <strong style="color:#0f172a; font-size:11.5px;">${item.planName}</strong>
                      <div style="font-size:9.5px; color:#64748b; margin-top:1px;">Qty: ${item.quantity} Ã— &#8377;${item.unitPrice}</div>
                    </td>
                    <td style="padding:7px 10px; font-size:10.5px; font-weight:600; color:#334155;">${order.providerName}</td>
                    <td style="padding:7px 10px; font-size:10.5px; font-weight:800; color:#2563eb; text-align:center;">${item.quantity} Units</td>
                    <td style="padding:7px 10px; font-size:10.5px; text-transform:capitalize; color:#334155; text-align:center;">${order.billingPeriod.replace(/_/g, ' ')}</td>
                    <td style="padding:7px 10px; font-size:11.5px; font-weight:800; color:#0f172a; text-align:right;">&#8377;${Number(item.totalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  </tr>
                `).join('');
              }
              return `
                <tr style="background:#ffffff; border-bottom:1px solid #e2e8f0;">
                  <td style="padding:7px 10px; font-size:10.5px; text-align:center; color:#64748b; font-weight:600;">1</td>
                  <td style="padding:7px 10px; font-size:11px;">
                    <strong style="color:#0f172a; font-size:11.5px;">${order.planName}</strong>
                    ${!isChildCompanyOrder ? '<div style="font-size:9.5px; color:#64748b; margin-top:1px;">High-Speed Optical Fiber Internet (Truly Unlimited Data &amp; Wi-Fi Access)</div>' : ''}
                  </td>
                  <td style="padding:7px 10px; font-size:10.5px; font-weight:600; color:#334155;">${order.providerName}</td>
                  <td style="padding:7px 10px; font-size:10.5px; font-weight:800; color:#2563eb; text-align:center;">${order.speed}</td>
                  <td style="padding:7px 10px; font-size:10.5px; text-transform:capitalize; color:#334155; text-align:center;">${order.billingPeriod.replace(/_/g, ' ')}</td>
                  <td style="padding:7px 10px; font-size:11.5px; font-weight:800; color:#0f172a; text-align:right;">${priceFormatted}</td>
                </tr>
                ${!isChildCompanyOrder ? `
                <tr style="background:#f8fafc; border-bottom:1px solid #e2e8f0;">
                  <td style="padding:6px 10px; font-size:10px; text-align:center; color:#64748b; font-weight:600;">2</td>
                  <td style="padding:6px 10px; font-size:10px; color:#475569;" colSpan="4">
                    Standard Optical FTTH Line Drop, ONU Modem Setup &amp; Verification
                  </td>
                  <td style="padding:6px 10px; font-size:10.5px; font-weight:700; color:#16a34a; text-align:right;">Included (&#8377;0.00)</td>
                </tr>
                ` : ''}
              `;
            })()}
          </tbody>
        </table>

        <!-- TOTALS BREAKDOWN -->
        <table style="width:100%; border-collapse:collapse; margin-bottom:12px;" cellpadding="0" cellspacing="0">
          <tr>
            <td style="width:55%;"></td>
            <td style="width:45%; vertical-align:top;">
              <table style="width:100%; border-collapse:collapse;" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:2px 0; font-size:10.5px; color:#475569;">Subtotal:</td>
                  <td style="padding:2px 0; font-size:10.5px; font-weight:700; color:#0f172a; text-align:right;">${priceFormatted}</td>
                </tr>
                <tr>
                  <td style="padding:2px 0; font-size:10.5px; color:#475569;">Installation / Setup:</td>
                  <td style="padding:2px 0; font-size:10.5px; font-weight:700; color:#16a34a; text-align:right;">Standard Included</td>
                </tr>
                ${settings.showGstRow !== false ? `
                <tr>
                  <td style="padding:2px 0; font-size:10.5px; color:#475569;">Taxes (GST ${settings.gstRate ?? 18}%):</td>
                  <td style="padding:2px 0; font-size:10px; color:#64748b; text-align:right;">
                    ${settings.gstInclusive !== false ? 'Inclusive in Tariff' : `Extra (${settings.gstRate ?? 18}%)`}
                    ${settings.gstNumber ? `<br><span style="font-size:9px; color:#64748b;">GSTIN: ${settings.gstNumber}</span>` : ''}
                  </td>
                </tr>` : ''}
${order.paymentStatus === 'paid' ? `
                <tr>
                  <td style="padding:2px 0; font-size:10.5px; color:#475569;">Payment Status:</td>
                  <td style="padding:2px 0; font-size:10.5px; font-weight:800; color:#16a34a; text-align:right;">PAID &amp; CONFIRMED</td>
                </tr>
                <tr>
                  <td style="padding:6px 0 2px 0; font-size:12px; font-weight:800; color:#0f172a;">Amount Due:</td>
                  <td style="padding:6px 0 2px 0; text-align:right;">
                    <div style="display:inline-block; background-color:#dcfce7; color:#166534; font-size:13.5px; font-weight:900; padding:4px 12px; border-radius:5px;">
                      &#8377;0.00 (Fully Settled)
                    </div>
                  </td>
                </tr>` : `
                <tr>
                  <td style="padding:6px 0 2px 0; font-size:12px; font-weight:800; color:#0f172a;">Amount Due:</td>
                  <td style="padding:6px 0 2px 0; text-align:right;">
                    <div style="display:inline-block; background-color:#e0e7ff; color:#1e1b4b; font-size:13.5px; font-weight:900; padding:4px 12px; border-radius:5px;">
                      ${priceFormatted}
                    </div>
                  </td>
                </tr>`}
              </table>
            </td>
          </tr>
        </table>

        <!-- PAYMENT INFO + NOTES + AUTHORIZED SIGNATURE (Conditional) -->
        ${hasBottomContent ? `
        <table style="width:100%; border-collapse:collapse; margin-bottom:12px; border-top:1px solid #e2e8f0; padding-top:10px;" cellpadding="0" cellspacing="0">
          <tr>
            <!-- Left Info Block -->
            <td style="vertical-align:top; width:${settings.showSignatory ? '60%' : '100%'}; padding-right:${settings.showSignatory ? '16px' : '0'}; padding-top:8px;">
              ${settings.showPaymentInfo !== false ? `
              <div style="font-size:10px; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:3px;">
                Payment Info
              </div>
              <div style="font-size:10px; color:#475569; line-height:1.4;">
                Account Name: <strong>${c.name}</strong><br>
                Payment Method: <strong style="text-transform:uppercase; color:#0f172a;">${(order.paymentDetails?.method || order.paymentMethod || 'cash_on_installation').replace(/_/g, ' ')}</strong><br>
                Payment Status: <strong style="color:${order.paymentStatus === 'paid' ? '#16a34a' : '#b45309'}; text-transform:uppercase;">${order.paymentStatus === 'paid' ? 'PAID &amp; CONFIRMED' : 'Due Upon Physical Installation'}</strong><br>
                Order Status: <strong style="color:#1d4ed8; text-transform:uppercase;">${((order.status || 'new') === 'dispatched' && ((order.speed || '').toLowerCase().includes('mbps') || (order.speed || '').toLowerCase().includes('gbps')) ? 'TECHNICIAN SCHEDULED' : (order.status || 'new').replace(/_/g, ' '))}</strong>
                ${order.adminRemarks ? `<br>Admin Remarks: <strong style="color:#0f172a;">${order.adminRemarks}</strong>` : ''}
              </div>` : ''}

              ${settings.showOfficialNotice !== false ? `
              <div style="${settings.showPaymentInfo !== false ? 'margin-top:8px;' : ''}">
                <div style="font-size:10px; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:2px;">
                  Official Notice
                </div>
                <div style="font-size:9.5px; color:#64748b; line-height:1.35;">
                  ${settings.bookingSlipNotice || 'This document confirms broadband reservation and technician scheduling. Payment must be made to our verified service engineer upon physical installation.'}
                </div>
              </div>` : ''}
            </td>

            <!-- Right Signature Block (Rendered ONLY if showSignatory is true) -->
            ${settings.showSignatory ? `
            <td style="vertical-align:bottom; text-align:right; width:40%; padding-top:8px;">
              <div style="display:inline-block; text-align:center;">
                ${settings.signatureImageUrl ? `
                <div style="margin-bottom:2px;">
                  <img src="${settings.signatureImageUrl}" alt="Authorized Signature" style="max-height:46px; max-width:160px; object-fit:contain; display:inline-block;" />
                </div>` : `
                <div style="font-family:'Caveat', 'Dancing Script', cursive; font-size:24px; color:#1e293b; line-height:1; margin-bottom:3px; letter-spacing:0.02em;">
                  ${settings.signatoryName || 'Authorized Signatory'}
                </div>`}
                <div style="border-top:1px solid #94a3b8; width:160px; margin:0 auto 3px auto;"></div>
                <div style="font-size:9.5px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.05em;">
                  ${settings.signatoryTitle || 'Authorized Signatory'}
                </div>
                ${settings.signatureImageUrl && settings.signatoryName && settings.signatoryName !== 'Authorized Signatory' ? `<div style="font-size:9px; color:#64748b; margin-top:1px;">${settings.signatoryName}</div>` : ''}
                ${settings.signatorySubtitle ? `<div style="font-size:8.5px; color:#94a3b8; margin-top:1px;">${settings.signatorySubtitle}</div>` : ''}
              </div>
            </td>` : ''}
          </tr>
        </table>` : ''}

        <!-- FOOTER BAR -->
        <table style="width:100%; border-collapse:collapse; border-top:1px solid #e2e8f0; padding-top:8px; font-size:9.5px; color:#64748b;" cellpadding="0" cellspacing="0">
          <tr>
            <td style="text-align:left; font-weight:600; color:#334155;">
              ${settings.footerNote || 'Thank you for choosing ' + c.name}
            </td>
            <td style="text-align:right;">
              Email: ${c.email} &bull; Website: ${c.website} &bull; Tel: ${c.phone}
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

function formatDateTimeDdMmYyyy(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();
  return `${dd}-${mm}-${yyyy}, ${time}`;
}

function formatDateSlashDdMmYyyy(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function buildAmVyaparTaxInvoiceHtml(order: PlanOrder, settings: ReceiptSettings): string {
  const c = {
    ...VERIFIED_COMPANY_DETAILS,
    name: settings.companyName || 'A.M. DISTRIBUTORS CHIPLUN',
    address: settings.address || 'Chiplun Regional Cold-Chain Depot & Logistics Hub, MIDC Kherdi',
    city: settings.city || 'Chiplun',
    state: settings.state || 'Maharashtra',
    pincode: settings.pincode || '415605',
    phone: settings.phone || '+91 9158886444',
    email: settings.email || 'depot@amdistributors.com',
    gstNumber: settings.gstNumber || '27AACN0000A1Z5',
    logoBase64: VERIFIED_COMPANY_DETAILS.logoBase64
  };
  const receiptNo = order.receiptNumber || order.paymentDetails?.receiptNumber || order.id.replace('ORD-PLN-', '');
  const gstRate = settings.gstRate ?? 5;
  const rawItems = order.items && order.items.length > 0
    ? order.items
    : [{
        planName: order.planName,
        quantity: order.quantity || 1,
        unitPrice: typeof order.price === 'number' ? order.price : parseFloat(String(order.price).replace(/[^0-9.]/g, '')) || 0,
        totalPrice: typeof order.price === 'number' ? order.price : parseFloat(String(order.price).replace(/[^0-9.]/g, '')) || 0
      }];

  let totalQty = 0;
  let totalTaxable = 0;
  let totalGst = 0;
  let subTotal = 0;

  const hsnMap: Record<string, { taxable: number; gstAmt: number; rate: number }> = {};

  const rowsHtml = rawItems.map((it, i) => {
    const qty = Number(it.quantity) || 1;
    const lineTotal = Number(it.totalPrice) || (Number(it.unitPrice) || 0) * qty;
    const hsn = '21050000';
    const taxable = lineTotal / (1 + gstRate / 100);
    const gstAmt = lineTotal - taxable;
    const pricePerUnit = taxable / qty;
    const mrp = Math.round((lineTotal / qty) * 1.15);

    totalQty += qty;
    totalTaxable += taxable;
    totalGst += gstAmt;
    subTotal += lineTotal;

    if (!hsnMap[hsn]) hsnMap[hsn] = { taxable: 0, gstAmt: 0, rate: gstRate };
    hsnMap[hsn].taxable += taxable;
    hsnMap[hsn].gstAmt += gstAmt;

    return `
      <tr>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:center;">${i + 1}</td>
        <td style="border:1px solid #475569;padding:4px 6px;font-weight:700;">${it.planName}</td>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:center;">${hsn}</td>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:right;">${mrp.toFixed(2)}</td>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:right;">${qty}</td>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:center;">Box</td>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:right;">&#8377; ${pricePerUnit.toFixed(2)}</td>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:right;">&#8377; ${gstAmt.toFixed(2)} (${gstRate.toFixed(1)}%)</td>
        <td style="border:1px solid #475569;padding:4px 5px;text-align:right;font-weight:700;">&#8377; ${lineTotal.toFixed(2)}</td>
      </tr>`;
  }).join('');

  const roundedTotal = Math.round(subTotal);
  const roundOff = Number((roundedTotal - subTotal).toFixed(2));
  const receivedAmt = order.paymentStatus === 'paid'
    ? roundedTotal
    : order.paymentStatus === 'partial'
    ? Number(order.paidAmount ?? order.paymentDetails?.amount ?? 0)
    : 0;
  const balanceAmt = Math.max(0, Number((roundedTotal - receivedAmt).toFixed(2)));
  const totalMrpApprox = rawItems.reduce((s, it) => {
    const qty = Number(it.quantity) || 1;
    const lineTotal = Number(it.totalPrice) || (Number(it.unitPrice) || 0) * qty;
    return s + Math.round((lineTotal / qty) * 1.15) * qty;
  }, 0);
  const youSaved = Math.max(0, Number((totalMrpApprox - roundedTotal).toFixed(2)));

  const hsnRowsHtml = Object.entries(hsnMap).map(([hsn, v]) => {
    const halfRate = (v.rate / 2).toFixed(1);
    const halfAmt = (v.gstAmt / 2).toFixed(2);
    return `
      <tr>
        <td style="border:1px solid #475569;padding:4px 6px;">${hsn}</td>
        <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">&#8377; ${v.taxable.toFixed(2)}</td>
        <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">${halfRate}%</td>
        <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">&#8377; ${halfAmt}</td>
        <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">${halfRate}%</td>
        <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">&#8377; ${halfAmt}</td>
        <td style="border:1px solid #475569;padding:4px 6px;text-align:right;font-weight:700;">&#8377; ${v.gstAmt.toFixed(2)}</td>
      </tr>`;
  }).join('');

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;background:#ffffff;padding:10px 14px;font-size:10.5px;">
      <div style="text-align:center;font-weight:800;font-size:13px;margin-bottom:6px;">Tax Invoice</div>
      <div style="border:1px solid #334155;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="width:62%;padding:8px 10px;vertical-align:top;border-bottom:1px solid #334155;">
              <div style="display:flex;align-items:flex-start;gap:10px;">
                <img src="${c.logoBase64}" alt="${c.name}" style="height:54px;width:auto;object-fit:contain;" />
                <div style="line-height:1.35;">
                  <div style="font-size:14px;font-weight:900;text-transform:uppercase;">${c.name}</div>
                  <div style="font-size:9.5px;">${c.address}, ${c.city} - ${c.pincode}</div>
                  <div style="font-size:9.5px;">Phone no..: ${c.phone}</div>
                  <div style="font-size:9.5px;">Email: ${c.email}</div>
                  <div style="font-size:9.5px;">GSTIN: ${c.gstNumber}</div>
                  <div style="font-size:9.5px;">State: 27-${c.state}</div>
                </div>
              </div>
            </td>
            <td style="width:38%;vertical-align:top;border-left:1px solid #334155;border-bottom:1px solid #334155;padding:0;">
              <table style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="width:45%;padding:6px 8px;border-right:1px solid #334155;border-bottom:1px solid #334155;">
                    <div style="font-size:9.5px;color:#334155;">Invoice No.</div>
                    <div style="font-weight:800;font-size:11px;margin-top:2px;">${receiptNo}</div>
                  </td>
                  <td style="width:55%;padding:6px 8px;border-bottom:1px solid #334155;">
                    <div style="font-size:9.5px;color:#334155;">Date</div>
                    <div style="font-weight:800;font-size:10.5px;margin-top:2px;">${formatDateTimeDdMmYyyy(order.paymentDetails?.collectedAt || order.createdAt)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="padding:7px 10px;border-bottom:1px solid #334155;line-height:1.4;">
              <div style="font-size:9.5px;color:#334155;">Bill To</div>
              <div style="font-weight:800;font-size:11.5px;">${order.customerName}</div>
              <div style="font-size:9.5px;">Contact No: ${order.phone}${order.address ? ` &bull; ${order.address}, ${order.city || ''} ${order.pincode || ''}` : ''}</div>
            </td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:9.5px;">
          <thead>
            <tr style="background:#f8fafc;font-weight:800;">
              <th style="border:1px solid #475569;padding:5px;width:28px;">#</th>
              <th style="border:1px solid #475569;padding:5px;text-align:left;">Item Name</th>
              <th style="border:1px solid #475569;padding:5px;">HSN/ SAC</th>
              <th style="border:1px solid #475569;padding:5px;text-align:right;">MRP</th>
              <th style="border:1px solid #475569;padding:5px;text-align:right;">Quantity</th>
              <th style="border:1px solid #475569;padding:5px;">Unit</th>
              <th style="border:1px solid #475569;padding:5px;text-align:right;">Price/ Unit</th>
              <th style="border:1px solid #475569;padding:5px;text-align:right;">GST</th>
              <th style="border:1px solid #475569;padding:5px;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="font-weight:800;background:#f8fafc;">
              <td style="border:1px solid #475569;padding:5px;"></td>
              <td style="border:1px solid #475569;padding:5px;">Total</td>
              <td style="border:1px solid #475569;padding:5px;"></td>
              <td style="border:1px solid #475569;padding:5px;"></td>
              <td style="border:1px solid #475569;padding:5px;text-align:right;">${totalQty}</td>
              <td style="border:1px solid #475569;padding:5px;"></td>
              <td style="border:1px solid #475569;padding:5px;"></td>
              <td style="border:1px solid #475569;padding:5px;text-align:right;">&#8377; ${totalGst.toFixed(2)}</td>
              <td style="border:1px solid #475569;padding:5px;text-align:right;">&#8377; ${subTotal.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:10px;">
          <tr>
            <td style="width:50%;vertical-align:top;padding:8px 10px;border-right:1px solid #334155;border-bottom:1px solid #334155;">
              <div style="font-size:9.5px;color:#334155;">Invoice Amount in words</div>
              <div style="font-weight:800;margin-top:3px;">${numberToIndianWords(roundedTotal)}</div>
            </td>
            <td style="width:50%;vertical-align:top;padding:0;border-bottom:1px solid #334155;">
              <table style="width:100%;border-collapse:collapse;font-size:9.5px;">
                <tr><td colspan="2" style="padding:4px 8px;font-weight:800;">Amounts</td></tr>
                <tr><td style="padding:2px 8px;">Sub Total</td><td style="padding:2px 8px;text-align:right;">&#8377; ${subTotal.toFixed(2)}</td></tr>
                <tr><td style="padding:2px 8px;">Round off</td><td style="padding:2px 8px;text-align:right;">${roundOff >= 0 ? '' : '- '}&#8377; ${Math.abs(roundOff).toFixed(2)}</td></tr>
                <tr style="border-top:1px solid #334155;border-bottom:1px solid #334155;font-weight:900;font-size:10.5px;">
                  <td style="padding:4px 8px;">Total</td><td style="padding:4px 8px;text-align:right;">&#8377; ${roundedTotal.toFixed(2)}</td>
                </tr>
                <tr><td style="padding:2px 8px;">Received</td><td style="padding:2px 8px;text-align:right;">&#8377; ${receivedAmt.toFixed(2)}</td></tr>
                <tr><td style="padding:2px 8px;">Balance</td><td style="padding:2px 8px;text-align:right;">&#8377; ${balanceAmt.toFixed(2)}</td></tr>
                <tr><td style="padding:2px 8px;">You Saved</td><td style="padding:2px 8px;text-align:right;">&#8377; ${youSaved.toFixed(2)}</td></tr>
                <tr style="border-top:1px solid #cbd5e1;"><td style="padding:2px 8px;">Previous Balance</td><td style="padding:2px 8px;text-align:right;">&#8377; 0.00</td></tr>
                <tr><td style="padding:2px 8px 5px;">Current Balance</td><td style="padding:2px 8px 5px;text-align:right;">&#8377; ${balanceAmt.toFixed(2)}</td></tr>
              </table>
            </td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:9.5px;">
          <thead>
            <tr style="background:#f8fafc;font-weight:800;">
              <th rowspan="2" style="border:1px solid #475569;padding:4px 6px;">HSN/ SAC</th>
              <th rowspan="2" style="border:1px solid #475569;padding:4px 6px;text-align:right;">Taxable Amount</th>
              <th colspan="2" style="border:1px solid #475569;padding:3px 6px;text-align:center;">CGST</th>
              <th colspan="2" style="border:1px solid #475569;padding:3px 6px;text-align:center;">SGST</th>
              <th rowspan="2" style="border:1px solid #475569;padding:4px 6px;text-align:right;">Total Tax Amount</th>
            </tr>
            <tr style="background:#f8fafc;font-weight:800;">
              <th style="border:1px solid #475569;padding:3px 6px;text-align:right;">Rate</th>
              <th style="border:1px solid #475569;padding:3px 6px;text-align:right;">Amount</th>
              <th style="border:1px solid #475569;padding:3px 6px;text-align:right;">Rate</th>
              <th style="border:1px solid #475569;padding:3px 6px;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${hsnRowsHtml}
            <tr style="font-weight:800;background:#f8fafc;">
              <td style="border:1px solid #475569;padding:4px 6px;">Total</td>
              <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">&#8377; ${totalTaxable.toFixed(2)}</td>
              <td style="border:1px solid #475569;padding:4px 6px;"></td>
              <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">&#8377; ${(totalGst / 2).toFixed(2)}</td>
              <td style="border:1px solid #475569;padding:4px 6px;"></td>
              <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">&#8377; ${(totalGst / 2).toFixed(2)}</td>
              <td style="border:1px solid #475569;padding:4px 6px;text-align:right;">&#8377; ${totalGst.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:10px 14px;text-align:right;">
              <div style="font-size:10px;font-weight:700;">For: ${c.name.toUpperCase()}</div>
              <div style="height:36px;display:flex;justify-content:flex-end;align-items:center;margin:4px 0;">
                ${settings.signatureImageUrl ? `<img src="${settings.signatureImageUrl}" alt="Signature" style="max-height:36px;object-fit:contain;" />` : ''}
              </div>
              <div style="font-size:10.5px;font-weight:800;">${settings.signatoryTitle || 'Authorized Signatory'}</div>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

function buildNexalusTallyTaxInvoiceHtml(order: PlanOrder, settings: ReceiptSettings): string {
  const c = {
    ...VERIFIED_COMPANY_DETAILS,
    name: settings.companyName || 'NEXALUS INNOVATIONS LLP',
    address: settings.address || 'C. S. NO. 361/4B, TAHA MANZIL, DATTA NAGAR, ROAD NO - 8, VISHRAMBAG SANGLI',
    city: settings.city || 'SANGLI',
    state: settings.state || 'Maharashtra',
    pincode: settings.pincode || '416415',
    phone: settings.phone || '9975237666',
    email: settings.email || 'nexalusinnovationsllp@gmail.com',
    gstNumber: settings.gstNumber || '27AAQFN5949R1Z0',
    logoBase64: VERIFIED_COMPANY_DETAILS.logoBase64
  };
  const receiptNo = order.receiptNumber || order.paymentDetails?.receiptNumber || order.id.replace('ORD-PLN-', '');
  const gstRate = settings.gstRate ?? 18;
  const isBroadband = (order.speed || '').toLowerCase().includes('mbps') || (order.speed || '').toLowerCase().includes('gbps');
  const hsnDefault = isBroadband ? '998422' : '85258900';

  const rawItems = order.items && order.items.length > 0
    ? order.items
    : [{
        planName: order.planName,
        quantity: order.quantity || 1,
        unitPrice: typeof order.price === 'number' ? order.price : parseFloat(String(order.price).replace(/[^0-9.]/g, '')) || 0,
        totalPrice: typeof order.price === 'number' ? order.price : parseFloat(String(order.price).replace(/[^0-9.]/g, '')) || 0
      }];

  let totalQty = 0;
  let taxableTotal = 0;
  let totalTax = 0;
  const hsnMap: Record<string, { taxable: number; tax: number; rate: number }> = {};

  const rowsHtml = rawItems.map((it, idx) => {
    const qty = Number(it.quantity) || 1;
    const grossLine = Number(it.totalPrice) || (Number(it.unitPrice) || 0) * qty;
    const taxableLine = grossLine / (1 + gstRate / 100);
    const taxLine = grossLine - taxableLine;
    const unitRate = taxableLine / qty;
    totalQty += qty;
    taxableTotal += taxableLine;
    totalTax += taxLine;
    if (!hsnMap[hsnDefault]) hsnMap[hsnDefault] = { taxable: 0, tax: 0, rate: gstRate };
    hsnMap[hsnDefault].taxable += taxableLine;
    hsnMap[hsnDefault].tax += taxLine;

    return `
      <tr>
        <td style="border-left:1px solid #0f172a;border-right:1px solid #0f172a;padding:3px 5px;text-align:center;">${idx + 1}</td>
        <td style="border-right:1px solid #0f172a;padding:3px 6px;font-weight:700;">${it.planName}</td>
        <td style="border-right:1px solid #0f172a;padding:3px 5px;text-align:center;">${hsnDefault}</td>
        <td style="border-right:1px solid #0f172a;padding:3px 5px;text-align:right;">${gstRate.toFixed(2)}</td>
        <td style="border-right:1px solid #0f172a;padding:3px 5px;text-align:right;">${qty.toFixed(2)} INR</td>
        <td style="border-right:1px solid #0f172a;padding:3px 5px;text-align:right;">${unitRate.toFixed(2)}</td>
        <td style="border-right:1px solid #0f172a;padding:3px 5px;text-align:center;">INR</td>
        <td style="border-right:1px solid #0f172a;padding:3px 5px;text-align:right;">0.00</td>
        <td style="border-right:1px solid #0f172a;padding:3px 6px;text-align:right;font-weight:700;">${taxableLine.toFixed(2)}</td>
      </tr>`;
  }).join('');

  const cgstAmt = Number((totalTax / 2).toFixed(2));
  const sgstAmt = Number((totalTax / 2).toFixed(2));
  const preRoundTotal = taxableTotal + cgstAmt + sgstAmt;
  const roundedTotal = Math.round(preRoundTotal);
  const roundOff = Number((roundedTotal - preRoundTotal).toFixed(2));
  const datedStr = formatDateSlashDdMmYyyy(order.paymentDetails?.collectedAt || order.createdAt);
  const payModeLabel = order.paymentStatus === 'paid'
    ? (order.paymentDetails?.method || order.paymentMethod || 'Paid').replace(/_/g, ' ').toUpperCase()
    : order.paymentStatus === 'partial'
    ? 'Partial Payment'
    : 'Credit';

  const hsnRowsHtml = Object.entries(hsnMap).map(([hsn, v]) => {
    const halfR = (v.rate / 2).toFixed(2);
    const halfA = (v.tax / 2).toFixed(2);
    return `
      <tr>
        <td style="border:1px solid #0f172a;padding:3px 6px;">${hsn}</td>
        <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${v.taxable.toFixed(2)}</td>
        <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${halfR}</td>
        <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${halfA}</td>
        <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${halfR}</td>
        <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${halfA}</td>
        <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;font-weight:700;">${v.tax.toFixed(2)}</td>
      </tr>`;
  }).join('');

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;background:#ffffff;padding:8px 12px;font-size:10px;">
      <table style="width:100%;border-collapse:collapse;margin-bottom:3px;">
        <tr>
          <td style="width:33%;"></td>
          <td style="width:34%;text-align:center;font-weight:900;font-size:13px;">TAX INVOICE</td>
          <td style="width:33%;text-align:right;font-size:9.5px;">Original for Recipient</td>
        </tr>
      </table>

      <div style="border:1px solid #0f172a;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="width:50%;vertical-align:top;border-right:1px solid #0f172a;padding:0;">
              <div style="padding:7px 8px;border-bottom:1px solid #0f172a;display:flex;gap:8px;align-items:flex-start;">
                <img src="${c.logoBase64}" alt="${c.name}" style="height:50px;width:auto;object-fit:contain;" />
                <div style="line-height:1.35;">
                  <div style="font-size:12px;font-weight:900;text-transform:uppercase;">${c.name}</div>
                  <div style="font-size:9px;">${c.address}, ${c.city} - ${c.pincode}.</div>
                  <div style="font-size:9px;margin-top:2px;">${c.state} [27]</div>
                  <div style="font-size:9px;">${c.gstNumber}</div>
                  <div style="font-size:9px;">Contact : ${c.phone}</div>
                  <div style="font-size:9px;">E-mail : ${c.email}</div>
                </div>
              </div>
              <div style="padding:7px 8px;line-height:1.35;">
                <div style="font-size:9.5px;font-weight:700;">Buyer :</div>
                <div style="font-weight:800;font-size:10.5px;">${order.customerName}</div>
                <div style="font-size:9px;margin-bottom:6px;">${order.address || ''}${order.city ? `, ${order.city}` : ''}${order.pincode ? ` - ${order.pincode}` : ''}</div>
                <table style="width:100%;border-collapse:collapse;font-size:9px;">
                  <tr><td>STATE : ${c.state}</td><td style="text-align:right;">Code : 27</td></tr>
                </table>
                <div style="font-size:9px;">GSTIN /UIN : &mdash;</div>
                <div style="font-size:9px;">Phone : ${order.phone}</div>
              </div>
            </td>
            <td style="width:50%;vertical-align:top;padding:0;">
              <table style="width:100%;border-collapse:collapse;font-size:9.5px;">
                <tr>
                  <td style="width:50%;padding:4px 6px;border-right:1px solid #0f172a;border-bottom:1px solid #0f172a;">
                    <div>Invoice No.</div><div style="font-weight:800;">${receiptNo}</div>
                  </td>
                  <td style="width:50%;padding:4px 6px;border-bottom:1px solid #0f172a;">
                    <div>Dated</div><div style="font-weight:800;">${datedStr}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:4px 6px;border-right:1px solid #0f172a;border-bottom:1px solid #0f172a;">
                    <div>Delivery Note</div><div style="font-weight:700;">${order.id}</div>
                  </td>
                  <td style="padding:4px 6px;border-bottom:1px solid #0f172a;">
                    <div>Mode Terms Of Payment</div><div style="font-weight:800;">${payModeLabel}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:4px 6px;border-right:1px solid #0f172a;border-bottom:1px solid #0f172a;">
                    <div>Date Of Recharge</div><div style="font-weight:700;">${order.rechargeDate ? formatDateIndian(order.rechargeDate) : datedStr}</div>
                  </td>
                  <td style="padding:4px 6px;border-bottom:1px solid #0f172a;">
                    <div>Date Of Expiry</div><div style="font-weight:800;">${order.expiryDate ? formatDateIndian(order.expiryDate) : '&mdash;'}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:4px 6px;border-right:1px solid #0f172a;border-bottom:1px solid #0f172a;">
                    <div>Renewal Date</div><div style="font-weight:700;">${order.renewalDate ? formatDateIndian(order.renewalDate) : datedStr}</div>
                  </td>
                  <td style="padding:4px 6px;border-bottom:1px solid #0f172a;"></td>
                </tr>
                <tr>
                  <td style="padding:4px 6px;border-right:1px solid #0f172a;border-bottom:1px solid #0f172a;">
                    <div>PO Number</div><div>&mdash;</div>
                  </td>
                  <td style="padding:4px 6px;border-bottom:1px solid #0f172a;">
                    <div>Destination</div><div style="font-weight:700;">${order.city || '&mdash;'}</div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:4px 6px;height:42px;vertical-align:top;">
                    <div style="font-weight:700;">Terms of Delivery</div>
                    <div style="font-size:9px;margin-top:2px;">${order.preferredSlot || 'Standard Delivery / Installation'}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:9.5px;border-top:1px solid #0f172a;">
          <thead>
            <tr style="background:#f8fafc;font-weight:800;">
              <th style="border:1px solid #0f172a;padding:4px;">SlNo</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:left;">Description of Goods</th>
              <th style="border:1px solid #0f172a;padding:4px;">HSN/SAC</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:right;">GST Rate</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:right;">Quantity</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:right;">Rate</th>
              <th style="border:1px solid #0f172a;padding:4px;">Per</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:right;">Dis%</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:right;">Amount &#8377;</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr>
              <td style="border-left:1px solid #0f172a;border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;padding:3px;"></td>
              <td style="border-right:1px solid #0f172a;border-top:1px solid #0f172a;padding:3px 6px;text-align:right;font-weight:800;">${taxableTotal.toFixed(2)}</td>
            </tr>
            <tr>
              <td style="border-left:1px solid #0f172a;border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:2px 6px;text-align:right;font-weight:800;">CGST</td>
              <td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:2px 6px;text-align:right;font-weight:700;">${cgstAmt.toFixed(2)}</td>
            </tr>
            <tr>
              <td style="border-left:1px solid #0f172a;border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:2px 6px;text-align:right;font-weight:800;">SGST</td>
              <td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:2px 6px;text-align:right;font-weight:700;">${sgstAmt.toFixed(2)}</td>
            </tr>
            <tr>
              <td style="border-left:1px solid #0f172a;border-right:1px solid #0f172a;padding-bottom:18px;"></td>
              <td style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:2px 6px;text-align:right;font-weight:800;">Round off</td>
              <td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td><td style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:2px 6px;text-align:right;font-weight:700;">${roundOff.toFixed(2)}</td>
            </tr>
            <tr style="border-top:1px solid #0f172a;border-bottom:1px solid #0f172a;font-weight:800;">
              <td colspan="2" style="border-left:1px solid #0f172a;padding:4px 6px;">Amount Chargeable (In Words) :</td>
              <td style="border-right:1px solid #0f172a;padding:4px 6px;text-align:right;">Total</td>
              <td style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:4px 6px;text-align:right;">${totalQty} &nbsp; No's</td>
              <td colspan="3" style="border-right:1px solid #0f172a;"></td>
              <td style="border-right:1px solid #0f172a;padding:4px 6px;text-align:right;font-size:10.5px;">${roundedTotal.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <div style="padding:5px 8px;font-weight:800;border-bottom:1px solid #0f172a;">
          ${numberToIndianWords(roundedTotal)}
        </div>

        <div style="padding:6px 8px;">
          <table style="width:88%;border-collapse:collapse;font-size:9px;">
            <thead>
              <tr style="background:#f8fafc;font-weight:800;">
                <th rowspan="2" style="border:1px solid #0f172a;padding:3px 6px;">HSNCODE</th>
                <th rowspan="2" style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">TAXABLE VALUE</th>
                <th colspan="2" style="border:1px solid #0f172a;padding:2px 6px;text-align:center;">Central Tax</th>
                <th colspan="2" style="border:1px solid #0f172a;padding:2px 6px;text-align:center;">State Tax</th>
                <th rowspan="2" style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">Total Tax</th>
              </tr>
              <tr style="background:#f8fafc;font-weight:800;">
                <th style="border:1px solid #0f172a;padding:2px 6px;text-align:right;">RATE</th>
                <th style="border:1px solid #0f172a;padding:2px 6px;text-align:right;">AMOUNT</th>
                <th style="border:1px solid #0f172a;padding:2px 6px;text-align:right;">RATE</th>
                <th style="border:1px solid #0f172a;padding:2px 6px;text-align:right;">AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              ${hsnRowsHtml}
              <tr style="font-weight:800;">
                <td style="border:1px solid #0f172a;padding:3px 6px;">Total</td>
                <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${taxableTotal.toFixed(2)}</td>
                <td style="border:1px solid #0f172a;padding:3px 6px;"></td>
                <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${cgstAmt.toFixed(2)}</td>
                <td style="border:1px solid #0f172a;padding:3px 6px;"></td>
                <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${sgstAmt.toFixed(2)}</td>
                <td style="border:1px solid #0f172a;padding:3px 6px;text-align:right;">${totalTax.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <table style="width:100%;border-collapse:collapse;border-top:1px solid #0f172a;font-size:9.5px;">
          <tr>
            <td style="width:58%;vertical-align:top;padding:6px 8px;border-right:1px solid #0f172a;">
              <div>Tax Amount (in words) :</div>
              <div style="font-weight:800;margin-top:2px;">${numberToIndianWords(totalTax)}</div>
              <div style="font-weight:700;margin-top:4px;">Remarks : <span style="font-weight:400;">${order.adminRemarks || order.notes || ''}</span></div>
              <div style="font-weight:800;text-decoration:underline;margin-top:14px;">Declaration</div>
              <div style="font-size:9px;margin-top:2px;">We declare that this invoice show the actual price of the goods described and that all particulars are true and correct.</div>
            </td>
            <td style="width:42%;vertical-align:top;padding:0;">
              <div style="padding:6px 8px;border-bottom:1px solid #0f172a;line-height:1.4;">
                <div style="font-weight:800;margin-bottom:2px;">Company's Bank Details :</div>
                <div>Bank Name: &nbsp;<strong>${settings.bankName || 'UNION BANK OF INDIA'}</strong></div>
                <div>Branch : &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>${settings.bankBranch || 'MARKET YARD-SANGLI BRANCH'}</strong></div>
                <div>A/C No: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>${settings.bankAccountNo || '639801010050806'}</strong></div>
                <div>IFSC Code: &nbsp;<strong>${settings.bankIfsc || 'UBIN0563986'}</strong></div>
              </div>
              <div style="padding:6px 8px;text-align:right;">
                <div style="font-weight:800;">For ${c.name.toUpperCase()}</div>
                <div style="height:28px;display:flex;justify-content:flex-end;align-items:center;">
                  ${settings.signatureImageUrl ? `<img src="${settings.signatureImageUrl}" alt="Signature" style="max-height:28px;object-fit:contain;" />` : ''}
                </div>
                <div style="font-weight:800;">${settings.signatoryTitle || 'Authorised Signatory'}</div>
              </div>
            </td>
          </tr>
        </table>
      </div>
      <div style="text-align:right;font-size:9px;margin-top:3px;">Page 1 Of 1</div>
    </div>
  `;
}

/**
 * Generate HTML string for Official Paid Payment Receipt / Tax Invoice
 */
export function generatePaidReceiptHtml(order: PlanOrder, customSettings?: ReceiptSettings): string {
  const compId = order.companyId || (order.brandId === 'am-distributors' ? 'am-distributors' : order.brandId === 'nexalus-innovations' ? 'nexalus-innovations' : 'nexalus-llp');
  const settings = customSettings || getCachedReceiptSettings(compId);
  if (compId === 'am-distributors') {
    return buildAmVyaparTaxInvoiceHtml(order, settings);
  }
  return buildNexalusTallyTaxInvoiceHtml(order, settings);
}
