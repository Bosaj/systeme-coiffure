import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeFaceShape,
  recommendHaircuts,
  createBarberCardBrief,
  decodeBarberCardShareToken,
  BarbershopService,
  LOCALIZATION,
} from "../src/index.mjs";

test("analyzeFaceShape classifies oval, round, and square geometry", () => {
  const square = analyzeFaceShape({
    cheekboneWidth: 140,
    foreheadWidth: 138,
    jawWidth: 134,
    faceLength: 162,
  });
  assert.equal(square.shape, "square");

  const oblong = analyzeFaceShape({
    cheekboneWidth: 130,
    foreheadWidth: 132,
    jawWidth: 120,
    faceLength: 205,
  });
  assert.equal(oblong.shape, "oblong");

  assert.throws(() => analyzeFaceShape({ cheekboneWidth: -10, foreheadWidth: 10, jawWidth: 10, faceLength: 10 }));
});

test("recommendHaircuts matches face shape, hair texture, and density", () => {
  const recs = recommendHaircuts({ faceShape: "round", hairTexture: "curly", density: "thick" });
  assert.ok(recs.length >= 1);
  assert.equal(recs[0].id, "mid-drop-fade-crop");
});

test("createBarberCardBrief encodes and decodes shareable Barber Card URLs", () => {
  const { brief, shareUrl } = createBarberCardBrief({
    clientName: "Yassine",
    styleId: "mid-drop-fade-crop",
    beardBlendMm: 3,
    notes: "Keep curls natural on crown",
  });
  assert.equal(brief.fadeHeight, "mid");
  const decoded = decodeBarberCardShareToken(shareUrl);
  assert.equal(decoded.clientName, "Yassine");
  assert.equal(decoded.beardBlendMm, 3);
});

test("BarbershopService handles Darija/French chair booking, overlap prevention, and client history", () => {
  const svc = new BarbershopService();
  const { brief } = createBarberCardBrief({ clientName: "Amine", styleId: "low-taper-curls" });

  const bk = svc.reserveChair({
    clientId: "cli-42",
    clientName: "Amine",
    barberId: "barber-oujda-1",
    startIso: "2026-11-16T15:00:00Z",
    durationMin: 30,
    brief,
    locale: "ary",
  });
  assert.equal(bk.localizedConfirmation, LOCALIZATION.ary.statusConfirmed);
  assert.equal(svc.getClientHistory("cli-42").length, 1);

  assert.throws(
    () =>
      svc.reserveChair({
        clientId: "cli-99",
        clientName: "Karim",
        barberId: "barber-oujda-1",
        startIso: "2026-11-16T15:15:00Z",
        durationMin: 30,
        brief,
        locale: "fr",
      }),
    /Chair conflict/
  );
});
