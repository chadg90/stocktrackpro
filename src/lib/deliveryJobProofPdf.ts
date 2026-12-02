/**
 * Road Movement Order proof PDF — White letterhead header + dark navy section cards.
 * Client logo sits cleanly on a pure white letterhead (zero box/border);
 * Fleet Track PRO stays small in the footer.
 */

import jsPDF from 'jspdf';
import { resolveImageDataUrl, mapPool, type ResolvedImage } from '@/lib/resolveImageDataUrl';
import {
  hasEncodedSignature,
  isSignatureStorageRef,
  signatureEncodedToPngDataUrl,
} from '@/lib/signaturePaths';
import {
  DELIVERY_EVENT_LABELS,
  DELIVERY_JOB_STATUS_LABELS,
  type DeliveryJobStatus,
} from '@/lib/deliveryModule';

type RGB = [number, number, number];

const NAVY: RGB = [11, 27, 50];
const BRAND: RGB = [26, 111, 181];
const GOLD: RGB = [234, 179, 8];
const INK: RGB = [15, 23, 42];
const SLATE: RGB = [71, 85, 105];
const MUTED: RGB = [100, 116, 139];
const BORDER: RGB = [203, 213, 225];
const DIVIDER: RGB = [226, 232, 240];
const SOFT: RGB = [248, 250, 252];
const WHITE: RGB = [255, 255, 255];
const GREEN: RGB = [16, 148, 98];
const GREEN_SOFT: RGB = [240, 253, 244];
const GREEN_BORDER: RGB = [187, 247, 208];
const BLUE_SOFT: RGB = [239, 246, 255];
const BLUE_BORDER: RGB = [191, 219, 254];
const RED: RGB = [205, 38, 38];

const MARGIN = 34;
const HEADER_H = 74;
const FOOTER_SAFE_Y = 796;
const BAR_H = 23;
const CARD_R = 6;

export type DeliveryProofEvent = {
  type?: string;
  at?: string;
  by?: string;
  reason?: string;
};

export type DeliveryJobProofDoc = {
  id: string;
  job_number?: string;
  client_name?: string;
  status?: string;
  collection_item?: string;
  collection_item_misc?: string;
  blue_lights_authorised?: boolean | null;
  assigned_driver_name?: string;
  /** Driver name printed on the PDF; falls back to the account name on older jobs. */
  driver_name?: string;
  required_arrival_at?: string;
  collection_hospital?: string;
  collection_postcode?: string;
  collection_ward?: string;
  delivery_hospital?: string;
  delivery_postcode?: string;
  delivery_ward?: string;
  events?: DeliveryProofEvent[] | null;
  mobile_to_route_collection?: { at?: string; location?: { lat?: number; lng?: number } } | null;
  arrived_collection?: { at?: string; location?: { lat?: number; lng?: number } } | null;
  mobile_to_route_delivery?: { at?: string; location?: { lat?: number; lng?: number } } | null;
  arrived_delivery?: { at?: string; location?: { lat?: number; lng?: number } } | null;
  collection_confirmed?: {
    collected_at?: string;
    collection_snod_name?: string;
    box_photo_path?: string;
    serial_photo_path?: string;
    collection_signature_paths?: string;
    hub_informed?: boolean;
    at?: string;
    location?: { lat?: number; lng?: number };
  } | null;
  completed?: {
    receiving_snod_name?: string;
    delivery_signature_paths?: string;
    delivery_proof_photo_path?: string;
    hub_informed?: boolean;
    at?: string;
    location?: { lat?: number; lng?: number };
  } | null;
  company_name?: string;
  /** Storage path or URL for the tenant / client report logo. */
  company_logo_path?: string | null;
};

type TimelineRow = { label: string; at: string; detail: string };

function safeName(value: string): string {
  return String(value || 'job')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);
}

function formatWhen(value?: string | null): string {
  const raw = String(value || '').trim();
  if (!raw) return '—';
  const d = new Date(raw);
  if (!Number.isFinite(d.getTime())) return raw;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCoords(loc?: { lat?: number; lng?: number } | null): string {
  if (!loc) return '';
  const lat = Number(loc.lat);
  const lng = Number(loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  return `GPS ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function stampForEvent(
  job: DeliveryJobProofDoc,
  type: string
): { at?: string; location?: { lat?: number; lng?: number } } | null {
  switch (type) {
    case 'mobile_to_route_collection':
      return job.mobile_to_route_collection || null;
    case 'arrived_collection':
      return job.arrived_collection || null;
    case 'confirm_collected':
      return job.collection_confirmed || null;
    case 'mobile_to_route_delivery':
      return job.mobile_to_route_delivery || null;
    case 'arrived_delivery':
      return job.arrived_delivery || null;
    case 'completed':
    case 'complete':
      return job.completed || null;
    default:
      return null;
  }
}

export function buildDeliveryProofTimeline(job: DeliveryJobProofDoc): TimelineRow[] {
  const events = Array.isArray(job.events) ? job.events : [];
  const rows: TimelineRow[] = [];
  for (const ev of events) {
    const type = String(ev?.type || '').trim();
    if (!type) continue;
    const stamp = stampForEvent(job, type);
    const label = DELIVERY_EVENT_LABELS[type] || type.replace(/_/g, ' ');
    const at = formatWhen(ev.at || stamp?.at);
    const bits: string[] = [];
    if (ev.reason) bits.push(String(ev.reason));
    const coords = formatCoords(stamp?.location);
    if (coords) bits.push(coords);
    rows.push({ label, at, detail: bits.join(' · ') });

    if (type === 'confirm_collected' && job.collection_confirmed?.hub_informed) {
      rows.push({
        label: 'Collection hub notified',
        at: formatWhen(job.collection_confirmed.at || ev.at),
        detail: 'Confirmation recorded',
      });
    }
    if ((type === 'completed' || type === 'complete') && job.completed?.hub_informed) {
      rows.push({
        label: 'Delivery hub notified',
        at: formatWhen(job.completed.at || ev.at),
        detail: 'Confirmation recorded',
      });
    }
  }
  return rows;
}

async function loadBrandLogo(): Promise<ResolvedImage | null> {
  for (const path of ['/logo.png', '/logo-white.png']) {
    const img = await resolveImageDataUrl(path, {
      timeoutMs: 3000,
      maxEdgePx: 480,
      preserveTransparency: true,
    });
    if (img?.dataUrl) return img;
  }
  return null;
}

async function signatureToImage(encoded?: string | null): Promise<ResolvedImage | null> {
  const raw = String(encoded || '').trim();
  if (!raw) return null;
  if (isSignatureStorageRef(raw)) {
    return resolveImageDataUrl(raw, {
      timeoutMs: 10000,
      maxEdgePx: 640,
      preserveTransparency: true,
    });
  }
  if (!hasEncodedSignature(raw)) return null;
  const dataUrl = await signatureEncodedToPngDataUrl(raw);
  if (!dataUrl) return null;
  return { dataUrl, format: 'PNG', width: 560, height: 200 };
}

/** Draw a crisp vector checkmark centred at (cx, cy). */
function drawCheckmark(doc: jsPDF, cx: number, cy: number, size: number, color: RGB): void {
  doc.setDrawColor(...color);
  doc.setLineWidth(1.5);
  doc.setLineCap('round');
  doc.setLineJoin('round');
  doc.line(cx - size * 0.45, cy + size * 0.05, cx - size * 0.1, cy + size * 0.4);
  doc.line(cx - size * 0.1, cy + size * 0.4, cx + size * 0.5, cy - size * 0.35);
}

/** Draw a crisp vector right arrow centred at (cx, cy). */
function drawRightArrow(doc: jsPDF, cx: number, cy: number, len: number, color: RGB): void {
  const half = len / 2;
  doc.setDrawColor(...color);
  doc.setFillColor(...color);
  doc.setLineWidth(1.6);
  doc.line(cx - half, cy, cx + half - 4, cy);
  doc.triangle(cx + half, cy, cx + half - 5, cy - 3.6, cx + half - 5, cy + 3.6, 'F');
}

/** Draw a crisp vector circle badge with checkmark or X. */
function drawStatusDot(doc: jsPDF, cx: number, cy: number, ok: boolean): void {
  doc.setFillColor(...(ok ? GREEN : RED));
  doc.circle(cx, cy, 4.6, 'F');
  if (ok) {
    drawCheckmark(doc, cx, cy, 5.2, WHITE);
  } else {
    doc.setDrawColor(...WHITE);
    doc.setLineWidth(1.2);
    doc.line(cx - 2, cy - 2, cx + 2, cy + 2);
    doc.line(cx + 2, cy - 2, cx - 2, cy + 2);
  }
}

/** Draw an aspect-fitted image inside (x, y, w, h) without distorting proportions. */
function drawImageFit(
  doc: jsPDF,
  img: ResolvedImage,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  align: 'center' | 'left' = 'center'
): { drawW: number; drawH: number } {
  const ratio = img.width / Math.max(img.height, 1);
  let drawW = maxW;
  let drawH = drawW / ratio;
  if (drawH > maxH) {
    drawH = maxH;
    drawW = drawH * ratio;
  }
  const dx = align === 'center' ? x + (maxW - drawW) / 2 : x;
  const dy = y + (maxH - drawH) / 2;
  doc.addImage(img.dataUrl, img.format, dx, dy, drawW, drawH, undefined, 'FAST');
  return { drawW, drawH };
}

/** Pure white letterhead header — client logo blends seamlessly with zero border/plate. */
function drawLetterhead(
  doc: jsPDF,
  opts: {
    pageW: number;
    companyLogo: ResolvedImage | null;
    companyName?: string;
    jobNumber: string;
    status: string;
    statusLabel: string;
  }
): void {
  const { pageW, companyLogo, companyName, jobNumber, status, statusLabel } = opts;
  doc.setFillColor(...WHITE);
  doc.rect(0, 0, pageW, HEADER_H, 'F');

  let titleX = MARGIN;
  let drewLogo = false;
  if (companyLogo?.dataUrl) {
    try {
      const { drawW } = drawImageFit(doc, companyLogo, MARGIN, 10, 148, 48, 'left');
      titleX = MARGIN + drawW + 18;
      drewLogo = true;
    } catch (err) {
      console.warn('[RMO PDF] Failed to embed company logo', err);
    }
  }
  if (!drewLogo && companyName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...NAVY);
    const lines = doc.splitTextToSize(companyName, 128).slice(0, 2);
    doc.text(lines, MARGIN, lines.length > 1 ? 28 : 38);
    titleX = MARGIN + 136;
  }

  // Subtle vertical separator between client identity and report title
  if (drewLogo || companyName) {
    doc.setDrawColor(...DIVIDER);
    doc.setLineWidth(0.9);
    doc.line(titleX - 9, 17, titleX - 9, 53);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(...NAVY);
  doc.text('Road Movement Order', titleX, 32);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE);
  doc.text('Collection & Delivery Evidence Report', titleX, 46);

  // Right side: Job badge + Status pill cleanly aligned
  const statusText = statusLabel.toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  const statusW = Math.max(58, doc.getTextWidth(statusText) + 16);
  const statusX = pageW - MARGIN - statusW;
  const statusColor: RGB =
    status === 'completed' ? GREEN : status === 'cancelled' || status === 'stood_down' ? RED : BRAND;

  doc.setFillColor(...statusColor);
  doc.roundedRect(statusX, 39, statusW, 15, 7.5, 7.5, 'F');
  doc.setTextColor(...WHITE);
  doc.text(statusText, statusX + statusW / 2, 49, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text('JOB REFERENCE', pageW - MARGIN, 21, { align: 'right' });
  doc.setFontSize(11.5);
  doc.setTextColor(...NAVY);
  doc.text(`#${jobNumber}`, pageW - MARGIN, 34, { align: 'right' });

  // Crisp Navy + Gold accent hairline separating letterhead from report body
  doc.setFillColor(...NAVY);
  doc.rect(0, HEADER_H - 3.2, pageW, 2.2, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, HEADER_H - 1.0, pageW, 1.0, 'F');
}

/**
 * Draw a dark-navy section header bar seamlessly topping a bordered white card.
 * Returns the y coordinate where card inner content should start.
 */
function drawCardShell(
  doc: jsPDF,
  opts: {
    x: number;
    y: number;
    w: number;
    bodyH: number;
    title: string;
    icon?: 'info' | 'pin' | 'box' | 'truck' | 'camera' | 'pen' | 'clock';
    verified?: boolean;
  }
): number {
  const { x, y, w, bodyH, title, icon, verified } = opts;
  const totalH = BAR_H + bodyH;

  // Outer card background & border
  doc.setFillColor(...WHITE);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.75);
  doc.roundedRect(x, y, w, totalH, CARD_R, CARD_R, 'FD');

  // Dark navy top header bar (rounded top corners, square bottom join)
  doc.setFillColor(...NAVY);
  doc.roundedRect(x, y, w, BAR_H, CARD_R, CARD_R, 'F');
  doc.rect(x, y + BAR_H - CARD_R, w, CARD_R, 'F');

  // Small crisp vector icon in the header bar
  let textX = x + 12;
  if (icon) {
    const ix = x + 15;
    const iy = y + BAR_H / 2;
    doc.setDrawColor(...WHITE);
    doc.setFillColor(...WHITE);
    doc.setLineWidth(1.1);
    if (icon === 'info') {
      doc.circle(ix, iy, 5.2, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...WHITE);
      doc.text('i', ix, iy + 2.6, { align: 'center' });
    } else if (icon === 'pin') {
      doc.circle(ix, iy - 1.4, 3.3, 'S');
      doc.line(ix - 2.3, iy + 1.0, ix, iy + 5.0);
      doc.line(ix + 2.3, iy + 1.0, ix, iy + 5.0);
    } else if (icon === 'clock') {
      doc.circle(ix, iy, 5.0, 'S');
      doc.line(ix, iy, ix, iy - 2.8);
      doc.line(ix, iy, ix + 2.5, iy + 1.2);
    } else if (icon === 'camera') {
      doc.roundedRect(ix - 5, iy - 3.2, 10, 6.8, 1.2, 1.2, 'S');
      doc.circle(ix, iy + 0.2, 1.8, 'S');
    } else if (icon === 'pen') {
      doc.line(ix - 4, iy + 3.5, ix + 3.5, iy - 4);
      doc.line(ix - 4.5, iy + 4.2, ix - 2, iy + 3.8);
    } else {
      // box / truck badge
      doc.roundedRect(ix - 4.8, iy - 3.6, 9.6, 7.2, 1.2, 1.2, 'S');
      doc.line(ix - 4.8, iy - 0.6, ix + 4.8, iy - 0.6);
    }
    textX = x + 26;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...WHITE);
  doc.text(title, textX, y + 14.8);

  if (verified) {
    const label = 'Verified';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    const pillW = doc.getTextWidth(label) + 22;
    const pillX = x + w - pillW - 8;
    const pillY = y + 4.2;
    doc.setFillColor(...GREEN);
    doc.roundedRect(pillX, pillY, pillW, 14.6, 7.3, 7.3, 'F');
    doc.setFillColor(...WHITE);
    doc.circle(pillX + 8.5, pillY + 7.3, 4.2, 'F');
    drawCheckmark(doc, pillX + 8.5, pillY + 7.3, 4.4, GREEN);
    doc.setTextColor(...WHITE);
    doc.text(label, pillX + 16, pillY + 10);
  }

  return y + BAR_H;
}

function drawMetaField(
  doc: jsPDF,
  label: string,
  value: string,
  x: number,
  y: number,
  maxW: number,
  valueColor: RGB = INK
): void {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...MUTED);
  doc.text(label.toUpperCase(), x, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.3);
  doc.setTextColor(...valueColor);
  const lines = doc.splitTextToSize(value || '—', maxW).slice(0, 2);
  doc.text(lines, x, y + 11.5);
}

/** Framed evidence photo card with mini navy header and bottom caption bar. */
function drawPhotoCard(
  doc: jsPDF,
  opts: {
    x: number;
    y: number;
    w: number;
    photoH: number;
    title: string;
    img: ResolvedImage | null | undefined;
    stamp?: string;
  }
): void {
  const { x, y, w, photoH, title, img, stamp } = opts;
  const miniBarH = 19;
  const capH = stamp ? 15 : 0;
  const totalH = miniBarH + photoH + capH;

  doc.setFillColor(...SOFT);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.75);
  doc.roundedRect(x, y, w, totalH, 5, 5, 'FD');

  // Mini navy header bar
  doc.setFillColor(...NAVY);
  doc.roundedRect(x, y, w, miniBarH, 5, 5, 'F');
  doc.rect(x, y + miniBarH - 5, w, 5, 'F');
  // Camera icon
  doc.setDrawColor(...WHITE);
  doc.setLineWidth(0.9);
  doc.roundedRect(x + 9, y + 6.3, 8.5, 6, 1, 1, 'S');
  doc.circle(x + 13.25, y + 9.3, 1.5, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...WHITE);
  doc.text(title, x + 22, y + 12.2);

  // Image well
  const imgY = y + miniBarH;
  if (img?.dataUrl) {
    try {
      drawImageFit(doc, img, x + 4, imgY + 4, w - 8, photoH - 8, 'center');
    } catch {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.text('Photo unavailable', x + w / 2, imgY + photoH / 2 + 2, { align: 'center' });
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text('Photo unavailable', x + w / 2, imgY + photoH / 2 + 2, { align: 'center' });
  }

  // Dark bottom timestamp/location caption bar
  if (stamp) {
    const capY = imgY + photoH;
    doc.setFillColor(30, 41, 59);
    doc.roundedRect(x, capY, w, capH, 5, 5, 'F');
    doc.rect(x, capY, w, 5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...WHITE);
    doc.text(stamp.slice(0, 56), x + w / 2, capY + 10.2, { align: 'center' });
  }
}

/** Build the RMO proof PDF as a blob (for preview or download). */
export async function buildDeliveryJobProofPdf(
  job: DeliveryJobProofDoc
): Promise<{ blob: Blob; fileName: string }> {
  const confirmed = job.collection_confirmed || null;
  const completed = job.completed || null;

  const photoPaths = [
    confirmed?.box_photo_path,
    confirmed?.serial_photo_path,
    completed?.delivery_proof_photo_path,
  ].filter(Boolean) as string[];

  const [brandLogo, companyLogo, photoData, collectionSig, deliverySig] = await Promise.all([
    loadBrandLogo(),
    job.company_logo_path
      ? resolveImageDataUrl(String(job.company_logo_path), {
          timeoutMs: 12000,
          maxEdgePx: 1000,
          preserveTransparency: true,
        })
      : Promise.resolve(null),
    mapPool(photoPaths, 3, async (path) => ({
      path,
      img: await resolveImageDataUrl(path, { timeoutMs: 10000, maxEdgePx: 720 }),
    })),
    signatureToImage(confirmed?.collection_signature_paths),
    signatureToImage(completed?.delivery_signature_paths),
  ]);
  const photoMap = new Map(photoData.map((p) => [p.path, p.img]));

  if (job.company_logo_path && !companyLogo?.dataUrl) {
    console.warn(
      '[RMO PDF] Company logo path set but image could not be loaded:',
      String(job.company_logo_path).slice(0, 120)
    );
  }

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const contentW = pageW - MARGIN * 2;

  const jobNumber = String(job.job_number || job.id || '—');
  const status = String(job.status || '') as DeliveryJobStatus;
  const statusLabel = DELIVERY_JOB_STATUS_LABELS[status] || String(job.status || '—');
  const itemLabel = [
    job.collection_item,
    job.collection_item_misc ? `(${job.collection_item_misc})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const blueLights =
    typeof job.blue_lights_authorised === 'boolean'
      ? job.blue_lights_authorised
        ? 'Authorised'
        : 'Not authorised'
      : '—';

  const headerOpts = {
    pageW,
    companyLogo,
    companyName: job.company_name,
    jobNumber,
    status,
    statusLabel,
  };

  const addFreshPage = (): number => {
    doc.addPage();
    drawLetterhead(doc, headerOpts);
    return HEADER_H + 14;
  };

  // =========================================================================
  // PAGE 1: Letterhead · Job Info · Movement Route · Collection · Signature
  // =========================================================================
  drawLetterhead(doc, headerOpts);
  let y = HEADER_H + 14;

  // 1. Job Information card
  const infoBodyH = 88;
  const infoInnerY = drawCardShell(doc, {
    x: MARGIN,
    y,
    w: contentW,
    bodyH: infoBodyH,
    title: 'Job Information',
    icon: 'info',
  });
  const colPad = 14;
  const halfW = (contentW - colPad * 3) / 2;
  const c1X = MARGIN + colPad;
  const c2X = MARGIN + colPad * 2 + halfW;

  // Subtle vertical divider between columns
  doc.setDrawColor(...DIVIDER);
  doc.setLineWidth(0.6);
  doc.line(c2X - colPad / 2, infoInnerY + 9, c2X - colPad / 2, infoInnerY + infoBodyH - 9);

  drawMetaField(doc, 'Client', String(job.client_name || '—'), c1X, infoInnerY + 15, halfW);
  drawMetaField(doc, 'Transported Item', itemLabel || '—', c2X, infoInnerY + 15, halfW);

  drawMetaField(
    doc,
    'Driver',
    String(job.driver_name || job.assigned_driver_name || '—'),
    c1X,
    infoInnerY + 43,
    halfW
  );
  drawMetaField(
    doc,
    'Required Arrival',
    formatWhen(job.required_arrival_at),
    c2X,
    infoInnerY + 43,
    halfW
  );

  // Blue lights with vector status dot
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...MUTED);
  doc.text('BLUE LIGHTS', c1X, infoInnerY + 71);
  if (typeof job.blue_lights_authorised === 'boolean') {
    drawStatusDot(doc, c1X + 5, infoInnerY + 79.5, job.blue_lights_authorised);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.3);
    doc.setTextColor(...(job.blue_lights_authorised ? GREEN : RED));
    doc.text(blueLights, c1X + 14, infoInnerY + 82.5);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.3);
    doc.setTextColor(...INK);
    doc.text('—', c1X, infoInnerY + 82.5);
  }

  drawMetaField(
    doc,
    'Transport Company',
    String(job.company_name || '—'),
    c2X,
    infoInnerY + 71,
    halfW
  );

  y += BAR_H + infoBodyH + 12;

  // 2. Movement Route card
  const routeBodyH = 78;
  const routeInnerY = drawCardShell(doc, {
    x: MARGIN,
    y,
    w: contentW,
    bodyH: routeBodyH,
    title: 'Movement Route',
    icon: 'pin',
  });
  const subPad = 11;
  const arrowGap = 24;
  const subW = (contentW - subPad * 2 - arrowGap) / 2;
  const subH = routeBodyH - 18;
  const subY = routeInnerY + 9;
  const leftSubX = MARGIN + subPad;
  const rightSubX = leftSubX + subW + arrowGap;

  // Collection tinted sub-card
  doc.setFillColor(...GREEN_SOFT);
  doc.setDrawColor(...GREEN_BORDER);
  doc.setLineWidth(0.75);
  doc.roundedRect(leftSubX, subY, subW, subH, 5, 5, 'FD');
  doc.setFillColor(...GREEN);
  doc.circle(leftSubX + 12, subY + 13, 3.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...GREEN);
  doc.text('COLLECTION LOCATION', leftSubX + 20, subY + 15.2);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...INK);
  const colHospLines = doc
    .splitTextToSize(String(job.collection_hospital || '—'), subW - 20)
    .slice(0, 2);
  doc.text(colHospLines, leftSubX + 10, subY + 28);

  // Postcode & Ward white badge pills
  const drawMiniPill = (text: string, px: number, py: number): number => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    const pw = Math.min(subW / 2 - 8, doc.getTextWidth(text) + 12);
    doc.setFillColor(...WHITE);
    doc.setDrawColor(...DIVIDER);
    doc.setLineWidth(0.5);
    doc.roundedRect(px, py, pw, 13.5, 3, 3, 'FD');
    doc.setTextColor(...INK);
    doc.text(text.slice(0, 24), px + 6, py + 9.2);
    return px + pw + 6;
  };
  let pillX = leftSubX + 10;
  if (job.collection_postcode) pillX = drawMiniPill(String(job.collection_postcode), pillX, subY + 42);
  if (job.collection_ward) drawMiniPill(`Ward ${job.collection_ward}`, pillX, subY + 42);

  // Vector right arrow in the centre gap
  drawRightArrow(doc, leftSubX + subW + arrowGap / 2, subY + subH / 2, 13, NAVY);

  // Delivery tinted sub-card
  doc.setFillColor(...BLUE_SOFT);
  doc.setDrawColor(...BLUE_BORDER);
  doc.setLineWidth(0.75);
  doc.roundedRect(rightSubX, subY, subW, subH, 5, 5, 'FD');
  doc.setFillColor(...BRAND);
  doc.circle(rightSubX + 12, subY + 13, 3.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...BRAND);
  doc.text('DELIVERY LOCATION', rightSubX + 20, subY + 15.2);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...INK);
  const delHospLines = doc
    .splitTextToSize(String(job.delivery_hospital || '—'), subW - 20)
    .slice(0, 2);
  doc.text(delHospLines, rightSubX + 10, subY + 28);

  let delPillX = rightSubX + 10;
  if (job.delivery_postcode) delPillX = drawMiniPill(String(job.delivery_postcode), delPillX, subY + 42);
  if (job.delivery_ward) drawMiniPill(`Ward ${job.delivery_ward}`, delPillX, subY + 42);

  y += BAR_H + routeBodyH + 12;

  // 3. Collection card (metadata + Box & Serial photos side-by-side)
  const hasColPhotos = Boolean(confirmed && (confirmed.box_photo_path || confirmed.serial_photo_path));
  const colMetaH = 38;
  const colPhotoH = 138;
  const colPhotoCardTotalH = 19 + colPhotoH + 15; // mini bar + photo + caption
  const colBodyH = !confirmed
    ? 36
    : hasColPhotos
      ? colMetaH + colPhotoCardTotalH + 20
      : colMetaH + 12;

  const colInnerY = drawCardShell(doc, {
    x: MARGIN,
    y,
    w: contentW,
    bodyH: colBodyH,
    title: 'Collection',
    icon: 'box',
    verified: Boolean(confirmed),
  });

  if (!confirmed) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('Collection has not been confirmed yet.', MARGIN + 14, colInnerY + 21);
  } else {
    const thirdW = (contentW - 28) / 3;
    drawMetaField(
      doc,
      'Collected At',
      formatWhen(confirmed.collected_at || confirmed.at),
      MARGIN + 14,
      colInnerY + 13,
      thirdW - 8
    );
    drawMetaField(
      doc,
      'Hub Informed',
      confirmed.hub_informed ? 'Yes' : '—',
      MARGIN + 14 + thirdW,
      colInnerY + 13,
      thirdW - 8
    );
    drawMetaField(
      doc,
      'Collection SNOD',
      String(confirmed.collection_snod_name || '—'),
      MARGIN + 14 + thirdW * 2,
      colInnerY + 13,
      thirdW - 8
    );

    if (hasColPhotos) {
      doc.setDrawColor(...DIVIDER);
      doc.setLineWidth(0.6);
      doc.line(MARGIN + 12, colInnerY + colMetaH, MARGIN + contentW - 12, colInnerY + colMetaH);

      const photoGap = 12;
      const photoCardW = (contentW - 24 - photoGap) / 2;
      const photoY = colInnerY + colMetaH + 10;
      const colStamp = [
        formatWhen(confirmed.collected_at || confirmed.at),
        String(job.collection_hospital || '').split(',')[0] || '',
      ]
        .filter(Boolean)
        .join(' · ');

      drawPhotoCard(doc, {
        x: MARGIN + 12,
        y: photoY,
        w: photoCardW,
        photoH: colPhotoH,
        title: 'Box Photo',
        img: confirmed.box_photo_path ? photoMap.get(confirmed.box_photo_path) : null,
        stamp: colStamp,
      });
      drawPhotoCard(doc, {
        x: MARGIN + 12 + photoCardW + photoGap,
        y: photoY,
        w: photoCardW,
        photoH: colPhotoH,
        title: 'Serial Photo',
        img: confirmed.serial_photo_path ? photoMap.get(confirmed.serial_photo_path) : null,
        stamp: colStamp,
      });
    }
  }

  y += BAR_H + colBodyH + 12;

  // 4. Collection Signature card (keeps Page 1 cleanly complete!)
  if (confirmed) {
    const sigBodyH = 82;
    const sigInnerY = drawCardShell(doc, {
      x: MARGIN,
      y,
      w: contentW,
      bodyH: sigBodyH,
      title: 'Collection Signature',
      icon: 'pen',
    });
    const sigBoxW = contentW * 0.56;
    if (collectionSig?.dataUrl) {
      try {
        drawImageFit(doc, collectionSig, MARGIN + 14, sigInnerY + 8, sigBoxW - 16, sigBodyH - 16, 'center');
      } catch {
        /* ignore */
      }
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.text('No signature recorded', MARGIN + 16, sigInnerY + sigBodyH / 2 + 2);
    }

    const metaX = MARGIN + sigBoxW + 18;
    doc.setDrawColor(...DIVIDER);
    doc.setLineWidth(0.6);
    doc.line(metaX - 10, sigInnerY + 12, metaX - 10, sigInnerY + sigBodyH - 12);

    drawMetaField(
      doc,
      'Signed By (Collection SNOD)',
      String(confirmed.collection_snod_name || '—'),
      metaX,
      sigInnerY + 22,
      contentW - sigBoxW - 28
    );
    drawMetaField(
      doc,
      'Signed At',
      formatWhen(confirmed.collected_at || confirmed.at),
      metaX,
      sigInnerY + 54,
      contentW - sigBoxW - 28
    );
  }

  // =========================================================================
  // PAGE 2: Letterhead · Delivery · Photo & Signature · Timeline · Verified
  // =========================================================================
  y = addFreshPage();

  // 5. Delivery summary strip card
  const delMetaH = completed ? 42 : 34;
  const delInnerY = drawCardShell(doc, {
    x: MARGIN,
    y,
    w: contentW,
    bodyH: delMetaH,
    title: 'Delivery',
    icon: 'truck',
    verified: Boolean(completed),
  });
  if (!completed) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('Delivery has not been completed yet.', MARGIN + 14, delInnerY + 20);
  } else {
    const thirdW = (contentW - 28) / 3;
    drawMetaField(doc, 'Completed At', formatWhen(completed.at), MARGIN + 14, delInnerY + 14, thirdW - 8);
    drawMetaField(
      doc,
      'Hub Informed',
      completed.hub_informed ? 'Yes' : '—',
      MARGIN + 14 + thirdW,
      delInnerY + 14,
      thirdW - 8
    );
    drawMetaField(
      doc,
      'Receiving SNOD',
      String(completed.receiving_snod_name || '—'),
      MARGIN + 14 + thirdW * 2,
      delInnerY + 14,
      thirdW - 8
    );
  }

  y += BAR_H + delMetaH + 12;

  // 6. Side-by-side Delivery Proof Photo + Receiving Signature (just like the reference mockup!)
  if (completed) {
    const splitGap = 12;
    const splitW = (contentW - splitGap) / 2;
    const delPhotoH = 142;
    const delPhotoBodyH = delPhotoH + 15; // photo + caption

    // Left: Delivery Proof Photo card
    const proofInnerY = drawCardShell(doc, {
      x: MARGIN,
      y,
      w: splitW,
      bodyH: delPhotoBodyH,
      title: 'Delivery Proof Photo',
      icon: 'camera',
    });
    const proofImg = completed.delivery_proof_photo_path
      ? photoMap.get(completed.delivery_proof_photo_path)
      : null;
    if (proofImg?.dataUrl) {
      try {
        drawImageFit(doc, proofImg, MARGIN + 6, proofInnerY + 5, splitW - 12, delPhotoH - 10, 'center');
      } catch {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text('Photo unavailable', MARGIN + splitW / 2, proofInnerY + delPhotoH / 2, {
          align: 'center',
        });
      }
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.text('Photo unavailable', MARGIN + splitW / 2, proofInnerY + delPhotoH / 2, {
        align: 'center',
      });
    }
    const delStamp = [
      formatWhen(completed.at),
      String(job.delivery_hospital || '').split(',')[0] || '',
    ]
      .filter(Boolean)
      .join(' · ');
    doc.setFillColor(30, 41, 59);
    doc.roundedRect(MARGIN, proofInnerY + delPhotoH, splitW, 15, CARD_R, CARD_R, 'F');
    doc.rect(MARGIN, proofInnerY + delPhotoH, splitW, 6, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...WHITE);
    doc.text(delStamp.slice(0, 56), MARGIN + splitW / 2, proofInnerY + delPhotoH + 10.2, {
      align: 'center',
    });

    // Right: Receiving Signature card (exact same height!)
    const sigX = MARGIN + splitW + splitGap;
    const recSigInnerY = drawCardShell(doc, {
      x: sigX,
      y,
      w: splitW,
      bodyH: delPhotoBodyH,
      title: 'Receiving Signature',
      icon: 'pen',
    });
    if (deliverySig?.dataUrl) {
      try {
        drawImageFit(doc, deliverySig, sigX + 12, recSigInnerY + 10, splitW - 24, 96, 'center');
      } catch {
        /* ignore */
      }
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.text('No signature recorded', sigX + splitW / 2, recSigInnerY + 58, { align: 'center' });
    }
    doc.setDrawColor(...DIVIDER);
    doc.setLineWidth(0.6);
    doc.line(sigX + 12, recSigInnerY + 114, sigX + splitW - 12, recSigInnerY + 114);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...INK);
    doc.text(String(completed.receiving_snod_name || '—'), sigX + 12, recSigInnerY + 130);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE);
    doc.text(`Signed: ${formatWhen(completed.at)}`, sigX + 12, recSigInnerY + 144);

    y += BAR_H + delPhotoBodyH + 12;
  }

  // 7. Movement Timeline card (full driver action log with timestamps & GPS)
  const timeline = buildDeliveryProofTimeline(job);
  const rowHeight = (r: TimelineRow) => (r.detail ? 31 : 23);

  const renderTimelineChunk = (chunk: TimelineRow[], title: string) => {
    const bodyH =
      chunk.length === 0
        ? 34
        : 16 + chunk.reduce((sum, r) => sum + rowHeight(r), 0);
    const innerY = drawCardShell(doc, {
      x: MARGIN,
      y,
      w: contentW,
      bodyH,
      title,
      icon: 'clock',
    });

    if (chunk.length === 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text('No movement events recorded yet.', MARGIN + 14, innerY + 20);
      y += BAR_H + bodyH + 12;
      return;
    }

    const lineX = MARGIN + 22;
    let ry = innerY + 14;
    const centers: number[] = [];

    for (let i = 0; i < chunk.length; i += 1) {
      centers.push(ry + 4);
      ry += rowHeight(chunk[i]);
    }

    // Connected vertical green line between nodes
    if (centers.length > 1) {
      doc.setDrawColor(...GREEN_BORDER);
      doc.setLineWidth(2);
      doc.line(lineX, centers[0], lineX, centers[centers.length - 1]);
    }

    ry = innerY + 14;
    for (let i = 0; i < chunk.length; i += 1) {
      const row = chunk[i];
      const cy = centers[i];

      // Green circle + crisp vector white tick
      doc.setFillColor(...GREEN);
      doc.circle(lineX, cy, 6.2, 'F');
      drawCheckmark(doc, lineX, cy, 6.2, WHITE);

      // Event label on left, timestamp right-aligned for quick executive scanning
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...INK);
      doc.text(row.label, lineX + 14, cy + 2.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...SLATE);
      doc.text(row.at, MARGIN + contentW - 14, cy + 2.8, { align: 'right' });

      if (row.detail) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.4);
        doc.setTextColor(...MUTED);
        doc.text(row.detail, lineX + 14, cy + 13.5);
      }

      ry += rowHeight(row);
    }

    y += BAR_H + bodyH + 12;
  };

  // Paginate timeline cleanly if many events exist
  if (timeline.length === 0) {
    renderTimelineChunk([], 'Movement Timeline');
  } else {
    let idx = 0;
    let firstChunk = true;
    while (idx < timeline.length) {
      const available = FOOTER_SAFE_Y - y - BAR_H - 16 - (firstChunk ? 0 : 0);
      const chunk: TimelineRow[] = [];
      let used = 0;
      while (idx < timeline.length) {
        const h = rowHeight(timeline[idx]);
        if (chunk.length > 0 && used + h > available) break;
        chunk.push(timeline[idx]);
        used += h;
        idx += 1;
      }
      if (chunk.length === 0) {
        y = addFreshPage();
        continue;
      }
      // If even a single chunk won't fit comfortably on remaining space, start fresh page
      if (y + BAR_H + 16 + used > FOOTER_SAFE_Y) {
        y = addFreshPage();
      }
      renderTimelineChunk(chunk, firstChunk ? 'Movement Timeline' : 'Movement Timeline (continued)');
      firstChunk = false;
      if (idx < timeline.length) {
        y = addFreshPage();
      }
    }
  }

  // =========================================================================
  // Footer on every page (small subtle Fleet Track PRO mark)
  // =========================================================================
  const total = doc.getNumberOfPages();
  const generatedStr = new Date().toLocaleString('en-GB');
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);
    doc.setFillColor(...GOLD);
    doc.rect(MARGIN, pageH - 36, pageW - MARGIN * 2, 1.2, 'F');

    let footerLeft = MARGIN;
    if (brandLogo?.dataUrl) {
      try {
        const { drawW } = drawImageFit(doc, brandLogo, MARGIN, pageH - 29, 54, 14, 'left');
        footerLeft = MARGIN + drawW + 8;
      } catch {
        /* text fallback */
      }
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...MUTED);
    doc.text(
      `Powered by Fleet Track PRO · Generated ${generatedStr}`,
      footerLeft,
      pageH - 19
    );
    doc.setFont('helvetica', 'bold');
    doc.text('Confidential', pageW / 2, pageH - 19, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(`Page ${i} of ${total}`, pageW - MARGIN, pageH - 19, { align: 'right' });
  }

  const fileName = `FTP-RMO-Proof-${safeName(jobNumber)}.pdf`;
  const blob = doc.output('blob');
  return { blob, fileName };
}

/** Build PDF and trigger a direct download. */
export async function exportDeliveryJobProofPdf(job: DeliveryJobProofDoc): Promise<void> {
  const { blob, fileName } = await buildDeliveryJobProofPdf(job);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
