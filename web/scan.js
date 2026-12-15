// Face scan: Google MediaPipe Face Landmarker runs in this tab, on the camera or a photo.
// The picture is never uploaded or kept; only the four measurements are used.
import { analyzeFaceShape, averageMetrics, metricsFromLandmarks } from './engine.mjs';
import { overlayLines } from './drawings.js';

const TURN_LIMIT = 0.08; // head turned more than this: widths are unreliable
const BURST_MS = 2500;
const COLORS = { forehead: '#2563eb', cheek: '#f4a100', jaw: '#0f6b3a', length: '#c1272d' };

let landmarker = null;
let mode = null;

async function load(runningMode) {
  if (!landmarker) {
    const { FaceLandmarker, FilesetResolver } = await import('./vendor/mediapipe/vision_bundle.mjs');
    const fileset = await FilesetResolver.forVisionTasks(new URL('./vendor/mediapipe/wasm', location.href).href.replace(/\/$/, ''));
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: new URL('./models/face_landmarker.task', location.href).href, delegate },
      runningMode,
      numFaces: 1,
    });
    try {
      landmarker = await FaceLandmarker.createFromOptions(fileset, options('GPU'));
    } catch {
      landmarker = await FaceLandmarker.createFromOptions(fileset, options('CPU'));
    }
    mode = runningMode;
  } else if (mode !== runningMode) {
    await landmarker.setOptions({ runningMode });
    mode = runningMode;
  }
  return landmarker;
}

// Draws the picture and the four measured lines on the canvas.
export function drawOverlay(canvas, source, landmarks) {
  const w = source.videoWidth || source.naturalWidth || source.width;
  const h = source.videoHeight || source.naturalHeight || source.height;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(source, 0, 0, w, h);
  if (!landmarks) return;
  ctx.lineWidth = Math.max(2, w / 180);
  ctx.lineCap = 'round';
  for (const { key, a, b } of overlayLines(landmarks, w, h)) {
    ctx.strokeStyle = COLORS[key];
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    for (const [x, y] of [a, b]) {
      ctx.fillStyle = COLORS[key];
      ctx.beginPath();
      ctx.arc(x, y, ctx.lineWidth * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function result(list) {
  const metrics = averageMetrics(list);
  return analyzeFaceShape(metrics);
}

// Scans one photo chosen by the user. Returns { shape, ratios } or { error }.
export async function scanPhoto(file, canvas, onStatus) {
  onStatus('loading');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const lm = await load('IMAGE');
    const res = lm.detect(img);
    const pts = res.faceLandmarks && res.faceLandmarks[0];
    drawOverlay(canvas, img, pts);
    if (!pts) return { error: 'noFace' };
    const { metrics, turn } = metricsFromLandmarks(pts, img.naturalWidth, img.naturalHeight);
    if (turn > TURN_LIMIT) return { error: 'turned' };
    return result([metrics]);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Turns the camera on, measures for a few seconds while the face is straight on,
// then turns it off. Returns { shape, ratios } or { error }.
export async function scanCamera(video, canvas, onStatus) {
  onStatus('loading');
  const lm = await load('VIDEO');
  onStatus('askCam');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  try {
    video.srcObject = stream;
    await video.play();
    onStatus('holdStill');
    const good = [];
    let turned = 0;
    let last = null;
    const until = performance.now() + BURST_MS;
    while (performance.now() < until) {
      await new Promise((r) => requestAnimationFrame(r));
      const res = lm.detectForVideo(video, performance.now());
      const pts = res.faceLandmarks && res.faceLandmarks[0];
      if (!pts) continue;
      const { metrics, turn } = metricsFromLandmarks(pts, video.videoWidth, video.videoHeight);
      if (turn > TURN_LIMIT) { turned++; continue; }
      good.push(metrics);
      last = pts;
    }
    drawOverlay(canvas, video, last);
    if (good.length < 5) return { error: turned > good.length ? 'turned' : 'noFace' };
    return result(good);
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  }
}
