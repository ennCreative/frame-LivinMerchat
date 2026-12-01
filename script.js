// ===== PENGATURAN FRAME =====
// Ganti FRAME_SRC jika frame diganti. BOX = area kotak foto (dalam piksel gambar frame).
const FRAME_SRC = 'frame.jpeg';
const BOX = { x: 157, y: 394, w: 1436, h: 2028 };
const DOWNLOAD_NAME = 'enncreative-frame';
// ============================

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const wrap = document.getElementById('canvasWrap');
const fileInput = document.getElementById('fileInput');
const zoomEl = document.getElementById('zoom');
const rotLeft = document.getElementById('rotLeft');
const rotRight = document.getElementById('rotRight');
const resetBtn = document.getElementById('reset');
const downloadBtn = document.getElementById('download');
const zoomValue = document.getElementById('zoomValue');
const fileLabel = document.getElementById('fileLabel');
const toastEl = document.getElementById('toast');
document.getElementById('year').textContent = new Date().getFullYear();

let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function updateZoomUI() {
  const pct = (state.zoom - 1) / 3 * 100;
  zoomEl.style.setProperty('--fill', pct + '%');
  zoomValue.textContent = Math.round(state.zoom * 100) + '%';
}
const emptyHint = document.getElementById('emptyHint');

const frame = new Image();
let photo = null;
// Posisi foto: offset pusat foto relatif terhadap pusat kotak, zoom, rotasi (derajat)
const state = { dx: 0, dy: 0, zoom: 1, rot: 0 };

frame.onload = () => {
  canvas.width = frame.naturalWidth;
  canvas.height = frame.naturalHeight;
  draw();
};
frame.src = FRAME_SRC;

// Ukuran foto (setelah rotasi) yang pas menutupi kotak saat zoom = 1
function baseScale() {
  const rotated = state.rot % 180 !== 0;
  const pw = rotated ? photo.naturalHeight : photo.naturalWidth;
  const ph = rotated ? photo.naturalWidth : photo.naturalHeight;
  return Math.max(BOX.w / pw, BOX.h / ph);
}

// Jaga agar foto selalu menutupi seluruh kotak (tidak ada celah kosong)
function clamp() {
  if (!photo) return;
  const s = baseScale() * state.zoom;
  const rotated = state.rot % 180 !== 0;
  const w = (rotated ? photo.naturalHeight : photo.naturalWidth) * s;
  const h = (rotated ? photo.naturalWidth : photo.naturalHeight) * s;
  const maxX = Math.max(0, (w - BOX.w) / 2);
  const maxY = Math.max(0, (h - BOX.h) / 2);
  state.dx = Math.min(maxX, Math.max(-maxX, state.dx));
  state.dy = Math.min(maxY, Math.max(-maxY, state.dy));
}

function draw() {
  if (!frame.complete || !frame.naturalWidth) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(frame, 0, 0);

  if (photo) {
    const s = baseScale() * state.zoom;
    ctx.save();
    ctx.beginPath();
    ctx.rect(BOX.x, BOX.y, BOX.w, BOX.h);
    ctx.clip();
    ctx.translate(BOX.x + BOX.w / 2 + state.dx, BOX.y + BOX.h / 2 + state.dy);
    ctx.rotate(state.rot * Math.PI / 180);
    ctx.drawImage(
      photo,
      -photo.naturalWidth * s / 2, -photo.naturalHeight * s / 2,
      photo.naturalWidth * s, photo.naturalHeight * s
    );
    ctx.restore();
  }
}

function setEnabled(on) {
  [zoomEl, rotLeft, rotRight, resetBtn, downloadBtn].forEach(el => el.disabled = !on);
  emptyHint.classList.toggle('hidden', on);
}

function resetState() {
  state.dx = 0; state.dy = 0; state.zoom = 1; state.rot = 0;
  zoomEl.value = 1;
  updateZoomUI();
}

function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    toast('File harus berupa gambar (JPG, PNG, dll).');
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    photo = img;
    resetState();
    setEnabled(true);
    fileLabel.textContent = 'Ganti Foto';
    draw();
    toast('Foto dimuat. Geser untuk atur posisi.');
  };
  img.onerror = () => toast('Gambar tidak bisa dibuka. Coba file lain.');
  img.src = url;
}

fileInput.addEventListener('change', e => {
  loadFile(e.target.files[0]);
  fileInput.value = '';
});

// Seret file ke area preview
['dragenter', 'dragover'].forEach(ev => wrap.addEventListener(ev, e => {
  e.preventDefault(); wrap.classList.add('dragover');
}));
['dragleave', 'drop'].forEach(ev => wrap.addEventListener(ev, e => {
  e.preventDefault(); wrap.classList.remove('dragover');
}));
wrap.addEventListener('drop', e => loadFile(e.dataTransfer.files[0]));

// Zoom
function setZoom(z) {
  state.zoom = Math.min(4, Math.max(1, z));
  zoomEl.value = state.zoom;
  updateZoomUI();
  clamp(); draw();
}
zoomEl.addEventListener('input', () => setZoom(parseFloat(zoomEl.value)));
canvas.addEventListener('wheel', e => {
  if (!photo) return;
  e.preventDefault();
  setZoom(state.zoom * (e.deltaY < 0 ? 1.06 : 1 / 1.06));
}, { passive: false });

// Rotasi & reset
rotLeft.addEventListener('click', () => { state.rot = (state.rot + 270) % 360; clamp(); draw(); });
rotRight.addEventListener('click', () => { state.rot = (state.rot + 90) % 360; clamp(); draw(); });
resetBtn.addEventListener('click', () => { resetState(); draw(); });

// Geser (mouse & sentuh) + pinch zoom
const pointers = new Map();
let pinchStart = null;

function toCanvasScale() {
  return canvas.width / canvas.getBoundingClientRect().width;
}

canvas.addEventListener('pointerdown', e => {
  if (!photo) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.classList.add('dragging');
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: state.zoom };
  }
});

canvas.addEventListener('pointermove', e => {
  if (!photo || !pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  const cur = { x: e.clientX, y: e.clientY };
  pointers.set(e.pointerId, cur);

  if (pointers.size === 2 && pinchStart) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    setZoom(pinchStart.zoom * dist / pinchStart.dist);
  } else if (pointers.size === 1) {
    const k = toCanvasScale();
    state.dx += (cur.x - prev.x) * k;
    state.dy += (cur.y - prev.y) * k;
    clamp(); draw();
  }
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchStart = null;
  if (pointers.size === 0) canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

// Download
downloadBtn.addEventListener('click', () => {
  const fmt = document.querySelector('input[name="format"]:checked').value;
  const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
  canvas.toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${DOWNLOAD_NAME}-${Date.now()}.${fmt === 'png' ? 'png' : 'jpg'}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Gambar berhasil diunduh.');
  }, mime, 0.95);
});
