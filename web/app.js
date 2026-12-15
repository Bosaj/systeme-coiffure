// Système Coiffure web page: haircut suggestions + shareable Barber Card.
// Everything runs in the browser; the card travels inside the link itself.
import {
  HAIRSTYLE_CATALOG,
  LOCALIZATION,
  analyzeFaceShape,
  createBarberCardBrief,
  decodeBarberCardShareToken,
  recommendHaircuts,
} from './engine.mjs';
import { UI } from './i18n.js';

const $ = (s) => document.querySelector(s);
let locale = null;
try {
  locale = localStorage.getItem('coiffure-locale');
} catch {
  locale = null;
}
if (!UI[locale]) {
  // First visit: follow the browser's language when it is one we have, else French.
  const nav = ((typeof navigator !== 'undefined' && navigator.language) || 'fr').slice(0, 2).toLowerCase();
  locale = UI[nav] ? nav : 'fr';
}
let lastUrl = '';
let userPickedStyle = false;

const t = (key) => UI[locale][key] ?? UI.fr[key] ?? key;
const keyOf = (prefix, value) => `${prefix}_${String(value).replace(/-/g, '_')}`;
// Catalog names and option values are shown in the chosen language; the engine keeps its own.
const label = (prefix, value, fallback) => UI[locale][keyOf(prefix, value)] ?? fallback ?? value;

function applyLocale() {
  document.documentElement.lang = locale === 'ary' ? 'ar-MA' : locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  $('#locale').value = locale;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  $('#guard-label').textContent = LOCALIZATION[locale].guardLabel;
  $('#fade-label').textContent = LOCALIZATION[locale].fadeLabel;
  $('#neck-label').textContent = LOCALIZATION[locale].necklineLabel;
  for (const o of $('#fade').options) o.textContent = label('fade', o.value);
  for (const o of $('#neckline').options) o.textContent = label('neck', o.value);
  for (const o of $('#style-id').options) o.textContent = label('style', o.value, o.textContent);
}

function fillStyleOptions() {
  const sel = $('#style-id');
  sel.replaceChildren(
    ...HAIRSTYLE_CATALOG.map((s) => {
      const o = document.createElement('option');
      o.value = s.id;
      o.textContent = label('style', s.id, s.name);
      return o;
    }),
  );
}

function setStyleFields(styleId) {
  const s = HAIRSTYLE_CATALOG.find((x) => x.id === styleId);
  if (!s) return;
  $('#style-id').value = s.id;
  $('#guards').value = s.defaultGuardSides;
  $('#fade').value = s.fadeHeight;
  $('#top').value = s.topLengthMm;
  $('#neckline').value = s.neckline;
}

function renderRecs() {
  const faceShape = $('#face-shape').value;
  const hairTexture = $('#texture').value;
  const density = $('#density').value;
  const recs = recommendHaircuts({ faceShape, hairTexture, density });
  const exact = recs.some((r) => r.faceShapes.includes(faceShape) && r.densities.includes(density));
  if (!userPickedStyle && recs[0]) setStyleFields(recs[0].id);
  const box = $('#recs');
  box.replaceChildren();
  if (!exact) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = t('noExact');
    box.append(p);
  }
  for (const r of recs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rec';
    b.setAttribute('aria-pressed', String($('#style-id').value === r.id));
    const name = document.createElement('b');
    name.textContent = label('style', r.id, r.name);
    const small = document.createElement('small');
    small.textContent = `${r.defaultGuardSides} · ${label('fade', r.fadeHeight)} · ${r.topLengthMm} mm`;
    b.append(name, small);
    b.addEventListener('click', () => {
      userPickedStyle = true;
      setStyleFields(r.id);
      renderRecs();
      renderPreview();
    });
    box.append(b);
  }
}

function cardElement(brief) {
  const wrap = document.createElement('div');
  wrap.className = 'barber-card';
  const h = document.createElement('h4');
  h.textContent = brief.clientName;
  const st = document.createElement('div');
  st.className = 'style';
  st.textContent = label('style', brief.styleId, brief.styleName);
  const dl = document.createElement('dl');
  const rows = [
    ['card_guards', brief.guardSides],
    ['card_fade', brief.fadeHeight ? label('fade', brief.fadeHeight) : ''],
    ['card_top', brief.topLengthMm != null && brief.topLengthMm !== '' ? `${brief.topLengthMm} mm` : ''],
    ['card_neck', brief.neckline ? label('neck', brief.neckline) : ''],
    ['card_beard', brief.beardBlendMm != null ? `${brief.beardBlendMm} mm` : ''],
  ];
  for (const [k, v] of rows) {
    if (!v) continue;
    const dt = document.createElement('dt');
    dt.textContent = t(k);
    const dd = document.createElement('dd');
    dd.textContent = String(v);
    dl.append(dt, dd);
  }
  wrap.append(h, st, dl);
  if (brief.notes) {
    const n = document.createElement('div');
    n.className = 'notes';
    n.textContent = String(brief.notes);
    wrap.append(n);
  }
  return wrap;
}

function currentBrief() {
  const num = (v) => (v === '' || v == null ? null : Number(v));
  return createBarberCardBrief({
    clientName: $('#client-name').value,
    styleId: $('#style-id').value,
    guardSides: $('#guards').value.trim(),
    fadeHeight: $('#fade').value,
    topLengthMm: num($('#top').value),
    neckline: $('#neckline').value,
    beardBlendMm: num($('#beard').value),
    notes: $('#notes').value,
    shareBase: `${location.origin}${location.pathname}`,
  });
}

function renderPreview() {
  const err = $('#form-error');
  const preview = $('#preview');
  try {
    const { brief, shareUrl } = currentBrief();
    lastUrl = shareUrl;
    err.textContent = '';
    preview.replaceChildren(cardElement(brief));
    const link = document.createElement('p');
    link.className = 'hint';
    link.style.wordBreak = 'break-all';
    link.textContent = shareUrl;
    preview.append(link);
    $('#copy-btn').disabled = false;
    $('#share-btn').disabled = false;
  } catch (e) {
    lastUrl = '';
    err.textContent = /clientName/.test(e.message) ? t('nameRequired') : e.message;
    preview.replaceChildren();
    $('#copy-btn').disabled = true;
    $('#share-btn').disabled = true;
  }
}

function showViewer(token) {
  $('#builder').hidden = true;
  $('#viewer').hidden = false;
  const box = $('#viewer-card');
  try {
    box.replaceChildren(cardElement(decodeBarberCardShareToken(token)));
  } catch {
    const p = document.createElement('p');
    p.className = 'error';
    p.textContent = t('badLink');
    box.replaceChildren(p);
  }
}

function route() {
  const hash = location.hash.slice(1);
  if (hash.startsWith('card=')) {
    showViewer(hash);
  } else {
    $('#viewer').hidden = true;
    $('#builder').hidden = false;
  }
}

$('#locale').addEventListener('change', (e) => {
  locale = e.target.value;
  try {
    localStorage.setItem('coiffure-locale', locale);
  } catch {
    /* private mode: keep the choice for this visit only */
  }
  applyLocale();
  renderRecs();
  renderPreview();
  route();
});
['#face-shape', '#texture', '#density'].forEach((s) =>
  $(s).addEventListener('change', () => {
    userPickedStyle = false;
    renderRecs();
    renderPreview();
  }),
);
$('#style-id').addEventListener('change', () => {
  userPickedStyle = true;
  setStyleFields($('#style-id').value);
  renderRecs();
  renderPreview();
});
['#client-name', '#guards', '#fade', '#top', '#neckline', '#beard', '#notes'].forEach((s) =>
  $(s).addEventListener('input', renderPreview),
);
$('#measure-btn').addEventListener('click', () => {
  const out = $('#measure-result');
  try {
    const res = analyzeFaceShape({
      foreheadWidth: Number($('#m-forehead').value),
      cheekboneWidth: Number($('#m-cheek').value),
      jawWidth: Number($('#m-jaw').value),
      faceLength: Number($('#m-length').value),
    });
    $('#face-shape').value = res.shape;
    out.textContent = UI[locale].measureDone(t(`shape_${res.shape}`));
    userPickedStyle = false;
    renderRecs();
    renderPreview();
  } catch {
    out.textContent = t('measureError');
  }
});
$('#copy-btn').addEventListener('click', async () => {
  if (!lastUrl) return;
  try {
    await navigator.clipboard.writeText(lastUrl);
    $('#copy-status').textContent = t('copied');
  } catch {
    $('#copy-status').textContent = t('copyFail');
  }
});
if (navigator.share) {
  $('#share-btn').hidden = false;
  $('#share-btn').addEventListener('click', () => {
    if (lastUrl) navigator.share({ title: 'Barber Card', url: lastUrl }).catch(() => {});
  });
}
$('#print-btn').addEventListener('click', () => window.print());
$('#viewer-print').addEventListener('click', () => window.print());
window.addEventListener('hashchange', route);

fillStyleOptions();
applyLocale();
renderRecs();
renderPreview();
route();
