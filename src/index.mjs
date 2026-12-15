/**
 * Systeme Coiffure Core Engine (@Bosaj)
 * - #1 (v0.1): Face-shape landmark classifier + rule-based barber recommendations
 * - #2 & #9 (v0.2): Structured shareable Barber Card (guards, fade height, neckline, URL encoder)
 * - #8 (v0.1 catalog): Hairstyle & fade catalog indexed by hair texture and density
 * - #10 (v0.3 booking): Barbershop chair reservation system with Darija / French / English UI labels
 * - #4 (v0.4 dashboard): Barber client history manager
 */

export const HAIRSTYLE_CATALOG = Object.freeze([
  {
    id: "mid-drop-fade-crop",
    name: "Textured Crop with Mid Drop Fade",
    faceShapes: ["round", "square", "oval"],
    hairTextures: ["wavy", "curly", "coily"],
    densities: ["medium", "thick"],
    defaultGuardSides: "#1 (3mm) -> #2 (6mm)",
    fadeHeight: "mid",
    topLengthMm: 35,
    neckline: "tapered",
  },
  {
    id: "low-taper-curls",
    name: "Low Taper & Defined Natural Curls",
    faceShapes: ["oblong", "diamond", "heart", "oval"],
    hairTextures: ["curly", "coily"],
    densities: ["medium", "thick"],
    defaultGuardSides: "#1.5 (4.5mm) temple taper",
    fadeHeight: "low-taper",
    topLengthMm: 50,
    neckline: "natural-taper",
  },
  {
    id: "classic-side-part-taper",
    name: "Executive Contour Taper",
    faceShapes: ["square", "round", "oval"],
    hairTextures: ["straight", "wavy"],
    densities: ["fine", "medium"],
    defaultGuardSides: "#2 (6mm) -> #4 (13mm)",
    fadeHeight: "low",
    topLengthMm: 65,
    neckline: "blocked-soft",
  },
  {
    id: "high-skin-fade-buzz",
    name: "Buzz Cut #4 with High Skin Fade",
    faceShapes: ["oval", "square", "diamond"],
    hairTextures: ["straight", "wavy", "curly", "coily"],
    densities: ["fine", "medium", "thick"],
    defaultGuardSides: "0mm foil -> #1.5 (4.5mm)",
    fadeHeight: "high",
    topLengthMm: 13,
    neckline: "skin-blended",
  },
]);

// Public site that opens shared Barber Cards (vercel.json deploys web/ there).
export const DEFAULT_SHARE_BASE = "https://systeme-coiffure.vercel.app/";

// base64url helpers that work in Node and in browsers (no Buffer needed).
export function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(token) {
  const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export const LOCALIZATION = Object.freeze({
  fr: {
    bookButton: "Réserver mon fauteuil",
    fadeLabel: "Hauteur du dégradé",
    guardLabel: "Sabots tondeuse",
    necklineLabel: "Nuque",
    statusConfirmed: "Rendez-vous confirmé",
  },
  ary: {
    bookButton: "Hjez l'korsi dyalek",
    fadeLabel: "L'3lou dyal dégradé",
    necklineLabel: "L'3enq / L'qfa",
    guardLabel: "Noumrou dyal tondeuse",
    statusConfirmed: "L'maw3id m2akked",
  },
  ar: {
    bookButton: "احجز كرسيك",
    fadeLabel: "ارتفاع التدريج",
    guardLabel: "أرقام أمشاط ماكينة الحلاقة",
    necklineLabel: "خط الرقبة",
    statusConfirmed: "تم تأكيد الموعد",
  },
  en: {
    bookButton: "Reserve Chair",
    fadeLabel: "Fade Height",
    guardLabel: "Clipper Guards",
    necklineLabel: "Neckline",
    statusConfirmed: "Appointment Confirmed",
  },
});

/**
 * Classifies face geometry from landmark pixel/normalized ratios.
 * Expects { cheekboneWidth, foreheadWidth, jawWidth, faceLength }.
 */
export function analyzeFaceShape(metrics) {
  const { cheekboneWidth, foreheadWidth, jawWidth, faceLength } = metrics;
  if (
    ![cheekboneWidth, foreheadWidth, jawWidth, faceLength].every(
      (n) => typeof n === "number" && Number.isFinite(n) && n > 0
    )
  ) {
    throw new Error("All face landmark measurements must be positive numbers.");
  }

  const lengthToWidth = faceLength / cheekboneWidth;
  const foreheadToJaw = foreheadWidth / jawWidth;
  const cheekToJaw = cheekboneWidth / jawWidth;

  let shape = "oval";
  if (lengthToWidth >= 1.52) {
    shape = "oblong";
  } else if (lengthToWidth <= 1.15 && cheekToJaw >= 1.05 && Math.abs(foreheadWidth - jawWidth) / cheekboneWidth < 0.1) {
    shape = "round";
  } else if (lengthToWidth <= 1.25 && Math.abs(foreheadWidth - jawWidth) / cheekboneWidth < 0.08 && jawWidth >= cheekboneWidth * 0.92) {
    shape = "square";
  } else if (foreheadToJaw >= 1.2) {
    shape = "heart";
  } else if (cheekToJaw >= 1.18 && cheekboneWidth > foreheadWidth * 1.08) {
    shape = "diamond";
  }

  return {
    shape,
    ratios: {
      lengthToWidth: Number(lengthToWidth.toFixed(3)),
      foreheadToJaw: Number(foreheadToJaw.toFixed(3)),
      cheekToJaw: Number(cheekToJaw.toFixed(3)),
    },
  };
}

/**
 * Recommends matching haircuts by analyzed face shape + hair texture + density.
 */
export function recommendHaircuts({ faceShape, hairTexture, density = "medium" }) {
  const matches = HAIRSTYLE_CATALOG.filter(
    (style) =>
      style.faceShapes.includes(faceShape) &&
      style.hairTextures.includes(hairTexture) &&
      style.densities.includes(density)
  );
  if (matches.length > 0) return matches;
  return HAIRSTYLE_CATALOG.filter((style) => style.hairTextures.includes(hairTexture));
}

/**
 * Creates a structured Barber Card brief (#2, #9) and URL-safe share token.
 */
export function createBarberCardBrief({
  clientName,
  styleId,
  guardSides,
  fadeHeight,
  topLengthMm,
  neckline,
  beardBlendMm = null,
  notes = "",
  shareBase = DEFAULT_SHARE_BASE,
}) {
  if (!clientName || !clientName.trim()) {
    throw new Error("clientName is required.");
  }
  const style = HAIRSTYLE_CATALOG.find((s) => s.id === styleId);
  if (!style) {
    throw new Error(`Unknown styleId: ${styleId}`);
  }
  const brief = {
    version: "1.0",
    clientName: clientName.trim(),
    styleId: style.id,
    styleName: style.name,
    guardSides: guardSides || style.defaultGuardSides,
    fadeHeight: fadeHeight || style.fadeHeight,
    topLengthMm: topLengthMm ?? style.topLengthMm,
    neckline: neckline || style.neckline,
    beardBlendMm,
    notes: notes.trim(),
  };
  const encoded = toBase64Url(JSON.stringify(brief));
  return {
    brief,
    shareUrl: `${shareBase}#card=${encoded}`,
    encodedToken: encoded,
  };
}

export function decodeBarberCardShareToken(tokenOrUrl) {
  let token = tokenOrUrl.includes("#") ? tokenOrUrl.split("#").pop() : tokenOrUrl;
  if (token.startsWith("card=")) token = token.slice(5);
  const raw = fromBase64Url(token);
  const parsed = JSON.parse(raw);
  if (!parsed || !parsed.styleId || !parsed.clientName) {
    throw new Error("Invalid Barber Card share token.");
  }
  return parsed;
}

/**
 * #10 & #4: Conflict-free barbershop chair booking + client visit history dashboard store.
 */
export class BarbershopService {
  constructor() {
    this.bookings = [];
    this.clientHistory = new Map();
  }

  reserveChair({ clientId, clientName, barberId, startIso, durationMin = 30, brief, locale = "fr" }) {
    if (!LOCALIZATION[locale]) {
      throw new Error(`Unsupported locale: ${locale}`);
    }
    const startMs = Date.parse(startIso);
    if (!Number.isFinite(startMs)) {
      throw new Error("Invalid ISO timestamp.");
    }
    const endMs = startMs + durationMin * 60 * 1000;

    const overlap = this.bookings.find(
      (b) =>
        b.barberId === barberId &&
        b.status === "confirmed" &&
        startMs < b.endMs &&
        endMs > b.startMs
    );
    if (overlap) {
      throw new Error(`Chair conflict for barber '${barberId}' at ${startIso}.`);
    }

    const reservation = {
      bookingId: `bk-${this.bookings.length + 1}`,
      clientId,
      clientName,
      barberId,
      startIso,
      startMs,
      endMs,
      durationMin,
      brief,
      status: "confirmed",
      localizedConfirmation: LOCALIZATION[locale].statusConfirmed,
    };
    this.bookings.push(reservation);

    const prev = this.clientHistory.get(clientId) || [];
    prev.push({
      bookingId: reservation.bookingId,
      date: startIso,
      barberId,
      styleName: brief?.styleName || "Custom Cut",
      guardSides: brief?.guardSides || "",
    });
    this.clientHistory.set(clientId, prev);

    return reservation;
  }

  getClientHistory(clientId) {
    return [...(this.clientHistory.get(clientId) || [])];
  }
}
