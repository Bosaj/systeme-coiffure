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

const UI = {
  fr: {
    tagline: 'Trouve une coupe qui va à ton visage et montre une fiche claire à ton coiffeur.',
    language: 'Langue',
    step1: '1. Ton visage et tes cheveux',
    faceShape: 'Forme du visage',
    shape_oval: 'Ovale', shape_round: 'Rond', shape_square: 'Carré', shape_oblong: 'Allongé', shape_heart: 'Cœur', shape_diamond: 'Diamant',
    measureToggle: 'Je ne sais pas : mesurer mon visage',
    measureHint: 'Avec un mètre ruban ou sur une photo de face, en cm. Seules les proportions comptent.',
    m_forehead: 'Largeur du front', m_cheek: 'Largeur aux pommettes', m_jaw: 'Largeur de la mâchoire', m_length: 'Longueur (front → menton)',
    measureBtn: 'Trouver ma forme',
    measureError: 'Remplis les quatre mesures avec des nombres positifs.',
    measureDone: (s) => `Forme trouvée : ${s}. Elle est sélectionnée ci-dessus.`,
    texture: 'Texture', tex_straight: 'Lisses', tex_wavy: 'Ondulés', tex_curly: 'Bouclés', tex_coily: 'Crépus',
    density: 'Densité', den_fine: 'Fins', den_medium: 'Moyens', den_thick: 'Épais',
    suggestions: 'Coupes conseillées',
    noExact: 'Aucune coupe ne correspond à tout ; voici celles qui vont à ta texture.',
    step2: '2. Ta fiche pour le coiffeur',
    name: 'Prénom', style: 'Coupe', top: 'Longueur dessus (mm)', beard: 'Barbe, dégradé (mm)', notes: 'Remarques',
    nameRequired: 'Ajoute ton prénom pour créer la fiche.',
    step3: '3. Partage-la',
    copy: 'Copier le lien', share: 'Partager', print: 'Imprimer / PDF',
    copied: 'Lien copié. Envoie-le à ton coiffeur.',
    copyFail: 'Copie impossible ici ; sélectionne le lien ci-dessous.',
    privacy: 'La fiche est rangée dans le lien lui-même : rien n’est envoyé à un serveur.',
    viewerTitle: 'Fiche coiffeur',
    makeOwn: 'Créer ma fiche',
    badLink: 'Ce lien de fiche est incomplet ou abîmé.',
    card_guards: 'Sabots', card_fade: 'Dégradé', card_top: 'Dessus', card_neck: 'Nuque', card_beard: 'Barbe',
    footer: 'Système Coiffure · fiche gratuite, sans compte',
  },
  en: {
    tagline: 'Find a cut that suits your face and show your barber a clear brief.',
    language: 'Language',
    step1: '1. Your face and hair',
    faceShape: 'Face shape',
    shape_oval: 'Oval', shape_round: 'Round', shape_square: 'Square', shape_oblong: 'Oblong', shape_heart: 'Heart', shape_diamond: 'Diamond',
    measureToggle: 'Not sure? Measure your face',
    measureHint: 'Use a tape measure or a front photo, in cm. Only the proportions matter.',
    m_forehead: 'Forehead width', m_cheek: 'Cheekbone width', m_jaw: 'Jaw width', m_length: 'Face length (hairline → chin)',
    measureBtn: 'Find my face shape',
    measureError: 'Fill in all four measurements with positive numbers.',
    measureDone: (s) => `Your face shape: ${s}. It is now selected above.`,
    texture: 'Texture', tex_straight: 'Straight', tex_wavy: 'Wavy', tex_curly: 'Curly', tex_coily: 'Coily',
    density: 'Density', den_fine: 'Fine', den_medium: 'Medium', den_thick: 'Thick',
    suggestions: 'Suggested cuts',
    noExact: 'No cut matches everything, so these are the ones that suit your texture.',
    step2: '2. Your brief for the barber',
    name: 'First name', style: 'Cut', top: 'Length on top (mm)', beard: 'Beard blend (mm)', notes: 'Notes',
    nameRequired: 'Add your first name to make the card.',
    step3: '3. Share it',
    copy: 'Copy link', share: 'Share', print: 'Print / PDF',
    copied: 'Link copied. Send it to your barber.',
    copyFail: 'Copy is blocked here; select the link below instead.',
    privacy: 'The card lives inside the link itself: nothing is sent to a server.',
    viewerTitle: 'Barber card',
    makeOwn: 'Make my own card',
    badLink: 'This card link is incomplete or damaged.',
    card_guards: 'Guards', card_fade: 'Fade', card_top: 'Top', card_neck: 'Neckline', card_beard: 'Beard',
    footer: 'Système Coiffure · free brief, no account',
  },
  ary: {
    tagline: 'Lqa l7assana li katji m3a wjhek, w werri l l7essan fiche wad7a.',
    language: 'Lougha',
    step1: '1. Wjhek w cha3rek',
    faceShape: 'Chkel dyal lwjeh',
    shape_oval: 'Ovale', shape_round: 'Mdewwer', shape_square: 'Mrebba3', shape_oblong: 'Twil', shape_heart: 'Bhal l9elb', shape_diamond: 'Diamant',
    measureToggle: 'Ma3reftich? 9is wjhek',
    measureHint: 'B mètre wla 3la tswira mn l9eddam, b cm. Ghir n-nisba li kat7seb.',
    m_forehead: '3erd dyal jbha', m_cheek: '3erd f l7nak', m_jaw: '3erd dyal lfekk', m_length: 'Tol dyal lwjeh (jbha → dqen)',
    measureBtn: 'Lqa chkel dyali',
    measureError: '3emmer l-9yasat l-reb3a b ar9am kbar mn 0.',
    measureDone: (s) => `Chkel dyalek: ${s}. Rah t-khtar lfo9.`,
    texture: 'Nou3 dyal cha3r', tex_straight: 'Mselleg', tex_wavy: 'Mmowwej', tex_curly: 'Mberrem', tex_coily: 'Kerch',
    density: 'Ktafa', den_fine: 'Rqi9', den_medium: 'Mtwesset', den_thick: 'Ktif',
    suggestions: '7assanat mzyanin lik',
    noExact: 'Ma kayna 7tta wa7da kat-tabe9 kolchi; hado li katjiw m3a cha3rek.',
    step2: '2. Fiche dyalek l l7essan',
    name: 'Smiya', style: '7assana', top: 'Tol lfo9 (mm)', beard: 'Le7ya, dégradé (mm)', notes: 'Mola7adat',
    nameRequired: 'Zid smiytek bach tsayeb l-fiche.',
    step3: '3. Sifetha',
    copy: 'Copier le lien', share: 'Partager', print: 'Imprimer / PDF',
    copied: 'Lien t-copia. Sifto l l7essan dyalek.',
    copyFail: 'Copie ma khdamach hna; khtar l-lien lte7t.',
    privacy: 'L-fiche m7touta f l-lien raso: walou ma kaytsifet l chi serveur.',
    viewerTitle: 'Fiche dyal l7essan',
    makeOwn: 'Sayeb fiche dyali',
    badLink: 'Had l-lien na9es wla mkhser.',
    card_guards: LOCALIZATION.ary.guardLabel, card_fade: LOCALIZATION.ary.fadeLabel, card_top: 'Lfo9', card_neck: LOCALIZATION.ary.necklineLabel, card_beard: 'Le7ya',
    footer: 'Système Coiffure · fiche bla flouss, bla compte',
  },
};

const $ = (s) => document.querySelector(s);
let locale = 'fr';
try {
  locale = localStorage.getItem('coiffure-locale') || 'fr';
} catch {
  locale = 'fr';
}
if (!UI[locale]) locale = 'fr';
let lastUrl = '';
let userPickedStyle = false;

const t = (key) => UI[locale][key] ?? UI.fr[key] ?? key;

function applyLocale() {
  document.documentElement.lang = locale === 'ary' ? 'ar-MA' : locale;
  $('#locale').value = locale;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  $('#guard-label').textContent = LOCALIZATION[locale].guardLabel;
  $('#fade-label').textContent = LOCALIZATION[locale].fadeLabel;
  $('#neck-label').textContent = LOCALIZATION[locale].necklineLabel;
}

function fillStyleOptions() {
  const sel = $('#style-id');
  sel.replaceChildren(
    ...HAIRSTYLE_CATALOG.map((s) => {
      const o = document.createElement('option');
      o.value = s.id;
      o.textContent = s.name;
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
    name.textContent = r.name;
    const small = document.createElement('small');
    small.textContent = `${r.defaultGuardSides} · ${r.fadeHeight} · ${r.topLengthMm} mm`;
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
  st.textContent = brief.styleName;
  const dl = document.createElement('dl');
  const rows = [
    ['card_guards', brief.guardSides],
    ['card_fade', brief.fadeHeight],
    ['card_top', brief.topLengthMm != null && brief.topLengthMm !== '' ? `${brief.topLengthMm} mm` : ''],
    ['card_neck', brief.neckline],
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
