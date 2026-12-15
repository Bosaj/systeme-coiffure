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

// Face scan: MediaPipe Face Landmarker points -> the four measurements above.
// The mesh stops at the upper forehead and its widths sit on the face surface, so raw
// mesh ratios differ from tape measurements. We scale them so MediaPipe's own canonical
// (average) face mesh reads as a typical oval: length/width 1.38, forehead/jaw 1.05,
// cheek/jaw 1.08. That is a calibration to one reference face, not to a dataset.
export const FACE_MESH_POINTS = Object.freeze({
  noseTip: 1, foreheadTop: 10, chin: 152,
  cheekLeft: 234, cheekRight: 454, jawLeft: 58, jawRight: 288, foreheadLeft: 54, foreheadRight: 284,
});

// MediaPipe canonical face mesh (geometry_pipeline_metadata in face_landmarker.task), x and y.
export const CANONICAL_FACE = Object.freeze({
  1: [0, -1.1269], 10: [0, 8.2618], 152: [0, -9.4034], 234: [-7.6642, 0.6731], 454: [7.6642, 0.6731],
  58: [-6.7197, -4.7886], 288: [6.7197, -4.7886], 54: [-6.2793, 6.6154], 284: [6.2793, 6.6154],
});

const TARGET_OVAL = Object.freeze({ lengthToWidth: 1.38, foreheadToJaw: 1.05, cheekToJaw: 1.08 });

function rawMeshMetrics(at) {
  const P = FACE_MESH_POINTS;
  const d = (a, b) => Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1]);
  return {
    cheekboneWidth: d(P.cheekLeft, P.cheekRight),
    jawWidth: d(P.jawLeft, P.jawRight),
    foreheadWidth: d(P.foreheadLeft, P.foreheadRight),
    faceLength: d(P.foreheadTop, P.chin),
  };
}

export const MESH_CALIBRATION = (() => {
  const c = rawMeshMetrics((i) => CANONICAL_FACE[i]);
  const jaw = (c.cheekboneWidth / c.jawWidth) / TARGET_OVAL.cheekToJaw;
  return Object.freeze({
    faceLength: (TARGET_OVAL.lengthToWidth * c.cheekboneWidth) / c.faceLength,
    jawWidth: jaw,
    foreheadWidth: (TARGET_OVAL.foreheadToJaw * c.jawWidth * jaw) / c.foreheadWidth,
  });
})();

/**
 * landmarks: MediaPipe normalized points [{x, y}] (468 or 478); width/height: image size in px.
 * Returns { metrics, turn } where turn is how far the head is turned (0 = straight on).
 */
export function metricsFromLandmarks(landmarks, width = 1, height = 1) {
  if (!Array.isArray(landmarks) || landmarks.length < 468) throw new Error("Expected MediaPipe face landmarks (468 points).");
  if (!(width > 0 && height > 0)) throw new Error("Image size must be positive.");
  const at = (i) => [landmarks[i].x * width, landmarks[i].y * height];
  const raw = rawMeshMetrics(at);
  const P = FACE_MESH_POINTS;
  const left = Math.hypot(at(P.noseTip)[0] - at(P.cheekLeft)[0], at(P.noseTip)[1] - at(P.cheekLeft)[1]);
  const right = Math.hypot(at(P.noseTip)[0] - at(P.cheekRight)[0], at(P.noseTip)[1] - at(P.cheekRight)[1]);
  return {
    metrics: {
      cheekboneWidth: raw.cheekboneWidth,
      jawWidth: raw.jawWidth * MESH_CALIBRATION.jawWidth,
      foreheadWidth: raw.foreheadWidth * MESH_CALIBRATION.foreheadWidth,
      faceLength: raw.faceLength * MESH_CALIBRATION.faceLength,
    },
    turn: Number((Math.abs(left - right) / (left + right)).toFixed(3)),
  };
}

// Averages several frames' metrics (a short camera burst) into one measurement.
export function averageMetrics(list) {
  if (!list.length) throw new Error("No face measurements to average.");
  const keys = ["cheekboneWidth", "foreheadWidth", "jawWidth", "faceLength"];
  return Object.fromEntries(keys.map((k) => [k, list.reduce((a, m) => a + m[k], 0) / list.length]));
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
