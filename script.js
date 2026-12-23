/* ==========================================
   3D DESK SCENE - envelope on an old desk
   ========================================== */
let renderer, scene, camera, raycaster;
let canvas, wrap;
let envelopeGroup = null;
let deskGroup = null;
let isDragging = false;
let prevPointer = null;
let pointerDownPos = null;
let targetRotY = 0.35;
let targetRotX = -0.25;
let currentRotY = 0.35;
let currentRotX = -0.25;
let hintHidden = false;
let animId = null;
let candleLight = null;
let opened = false;

function init() {
  setupLetterUI();
  initScene();
}

function setupLetterUI() {
  const overlay = document.getElementById('letterOverlay');
  const closeBtn = document.getElementById('closeLetterBtn');
  if (closeBtn && overlay) {
    closeBtn.addEventListener('click', closeLetter);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeLetter();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLetter();
  });
}

function openLetter() {
  const overlay = document.getElementById('letterOverlay');
  if (!overlay) return;
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  // small pulse on note
  const note = document.getElementById('sceneNote');
  if (note) note.textContent = 'A carta foi aberta. (Você pode fechar e abrir de novo quando quiser.)';
}

function closeLetter() {
  const overlay = document.getElementById('letterOverlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function initScene() {
  canvas = document.getElementById('sceneCanvas');
  wrap = document.getElementById('canvasWrap');
  const loading = document.getElementById('sceneLoading');

  if (!canvas || !wrap) return;

  if (typeof THREE === 'undefined') {
    if (loading) loading.innerHTML = '<p style="font-size:18px;padding:20px;text-align:center;">A cena 3D precisa de internet para carregar.<br>Mas você ainda pode ler a carta abaixo.</p>';
    showFallbackLetterButton();
    return;
  }

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x3a2a1f, 10, 28);

    const aspect = wrap.clientWidth / wrap.clientHeight;
    camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 100);
    camera.position.set(0, 6.2, 8.5);
    camera.lookAt(0, 0.2, 0);

    // Lights (warm candle-like)
    const ambient = new THREE.AmbientLight(0xffe6c2, 0.55);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffd9a8, 0.85);
    key.position.set(4, 8, 5);
    scene.add(key);

    candleLight = new THREE.PointLight(0xffb86a, 1.6, 18);
    candleLight.position.set(-2.8, 3.5, 1.2);
    scene.add(candleLight);

    const fill = new THREE.PointLight(0xffe2b0, 0.35, 20);
    fill.position.set(3, 4, -2);
    scene.add(fill);

    deskGroup = new THREE.Group();
    scene.add(deskGroup);

    buildDesk();
    buildEnvelope();
    buildDecorations();

    raycaster = new THREE.Raycaster();
    setupControls();

    window.addEventListener('resize', onResize);
    if (loading) loading.classList.add('hidden');
    animate();
  } catch (err) {
    console.error(err);
    if (loading) loading.innerHTML = '<p style="font-size:18px;padding:20px;text-align:center;">Não foi possível carregar a cena 3D.</p>';
    showFallbackLetterButton();
  }
}

function showFallbackLetterButton() {
  const note = document.getElementById('sceneNote');
  const wrapEl = document.getElementById('canvasWrap');
  if (wrapEl) {
    wrapEl.style.display = 'flex';
    wrapEl.style.alignItems = 'center';
    wrapEl.style.justifyContent = 'center';
    wrapEl.innerHTML = '<button id="fallbackOpen" style="padding:16px 24px;background:#6a4d35;color:#f3e6c9;border:1px solid #c9a86a;border-radius:6px;font-family:Georgia,serif;font-size:20px;cursor:pointer;">Abrir a carta</button>';
    const btn = document.getElementById('fallbackOpen');
    if (btn) btn.addEventListener('click', openLetter);
  }
  if (note) note.textContent = 'Toque no botão para abrir a carta.';
}

function box(w, h, d, color, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function cyl(rt, rb, h, seg, color, x, y, z) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function buildDesk() {
  // Table top
  const top = box(10, 0.45, 7, 0x6b4a32, 0, 0, 0);
  deskGroup.add(top);

  // Wood planks detail (slightly different strips)
  for (let i = -2; i <= 2; i++) {
    const plank = box(1.9, 0.06, 6.95, i % 2 === 0 ? 0x7a563a : 0x63422d, i * 2, 0.24, 0);
    deskGroup.add(plank);
  }

  // Legs
  const legPositions = [[-4.4, -1.6, -2.9], [4.4, -1.6, -2.9], [-4.4, -1.6, 2.9], [4.4, -1.6, 2.9]];
  legPositions.forEach(([x,y,z]) => {
    deskGroup.add(box(0.45, 2.8, 0.45, 0x4a3325, x, y, z));
  });

  // A darker mat/rug on table
  const matGeo = new THREE.BoxGeometry(5.8, 0.03, 4.2);
  const matMat = new THREE.MeshStandardMaterial({ color: 0x4a2f27, roughness: 0.95, metalness: 0.02 });
  const mat = new THREE.Mesh(matGeo, matMat);
  mat.position.set(0, 0.28, 0.1);
  deskGroup.add(mat);
}

function buildEnvelope() {
  envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(0.3, 0.42, 0.2);
  envelopeGroup.rotation.y = -0.18;

  // Envelope body
  const bodyGeo = new THREE.BoxGeometry(2.6, 0.08, 1.7);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8c7a1, roughness: 0.9, metalness: 0.02 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 0, 0);
  envelopeGroup.add(body);

  // Flap (triangle-ish using a thin rotated box / plane)
  const flapGeo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    -1.3, 0.041, -0.85,
     1.3, 0.041, -0.85,
     0.0, 0.041, 0.25
  ]);
  flapGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  flapGeo.computeVertexNormals();
  const flapMat = new THREE.MeshStandardMaterial({ color: 0xcdb88f, roughness: 0.9, metalness: 0.02, side: THREE.DoubleSide });
  const flap = new THREE.Mesh(flapGeo, flapMat);
  envelopeGroup.add(flap);

  // Border lines suggestion
  const borderMat = new THREE.MeshStandardMaterial({ color: 0xb79d72, roughness: 0.9 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.01, 0.03), borderMat); b1.position.set(0,0.045,0.82); envelopeGroup.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.01, 0.03), borderMat); b2.position.set(0,0.045,-0.82); envelopeGroup.add(b2);
  const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 1.66), borderMat); b3.position.set(1.28,0.045,0); envelopeGroup.add(b3);
  const b4 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 1.66), borderMat); b4.position.set(-1.28,0.045,0); envelopeGroup.add(b4);

  // Wax seal
  const sealGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20);
  const sealMat = new THREE.MeshStandardMaterial({ color: 0x8b2f2a, roughness: 0.5, metalness: 0.1 });
  const seal = new THREE.Mesh(sealGeo, sealMat);
  seal.position.set(0, 0.06, -0.15);
  envelopeGroup.add(seal);

  // Seal center bump
  const seal2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xa03a33, roughness: 0.45 }));
  seal2.position.set(0, 0.095, -0.15);
  envelopeGroup.add(seal2);

  // Make envelope clickable by tagging meshes
  envelopeGroup.traverse((obj) => { obj.userData.clickable = true; });
  // Also a simple invisible hit box for easier tapping
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.4, 1.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, 0.1, 0);
  hit.userData.clickable = true;
  envelopeGroup.add(hit);

  deskGroup.add(envelopeGroup);
}

function buildDecorations() {
  // Ink bottle
  const bottle = cyl(0.22, 0.28, 0.55, 16, 0x2f2a3a, -2.2, 0.55, -1.0);
  deskGroup.add(bottle);
  const bottleNeck = cyl(0.12, 0.18, 0.2, 16, 0x3a3445, -2.2, 0.9, -1.0);
  deskGroup.add(bottleNeck);
  const bottleCap = cyl(0.14, 0.14, 0.06, 16, 0x6a5a4a, -2.2, 1.03, -1.0);
  deskGroup.add(bottleCap);

  // Quill (simple)
  const quillStem = box(0.05, 0.05, 1.8, 0xd9c9a8, -1.5, 0.34, -1.2);
  quillStem.rotation.y = 0.5;
  deskGroup.add(quillStem);
  const quillTip = box(0.04, 0.04, 0.35, 0x3a2a1f, -1.1, 0.34, -0.82);
  quillTip.rotation.y = 0.5;
  deskGroup.add(quillTip);

  // Candle
  const candle = cyl(0.26, 0.28, 1.1, 18, 0xe8dcc0, -3.2, 0.82, 1.2);
  deskGroup.add(candle);
  const wick = cyl(0.02, 0.02, 0.12, 8, 0x3a2a1f, -3.2, 1.42, 1.2);
  deskGroup.add(wick);

  // Flame (glowing sprite-ish via small spheres)
  const flameGeo = new THREE.SphereGeometry(0.12, 10, 10);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc86a });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.set(-3.2, 1.56, 1.2);
  flame.scale.set(0.8, 1.4, 0.8);
  flame.name = 'flame';
  deskGroup.add(flame);

  const flameInner = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff0b0 }));
  flameInner.position.set(-3.2, 1.58, 1.2);
  flameInner.scale.set(0.7, 1.3, 0.7);
  flameInner.name = 'flameInner';
  deskGroup.add(flameInner);

  // Small paper stack
  const p1 = box(1.8, 0.03, 2.3, 0xe7d8b8, 2.8, 0.3, -0.8);
  p1.rotation.y = 0.12;
  deskGroup.add(p1);
  const p2 = box(1.75, 0.03, 2.25, 0xe2d1ad, 2.85, 0.34, -0.75);
  p2.rotation.y = 0.18;
  deskGroup.add(p2);

  // A small red ribbon/string near envelope
  const ribbon = box(0.9, 0.015, 0.08, 0x7a3a2f, 0.3, 0.48, 0.95);
  ribbon.rotation.y = -0.18;
  deskGroup.add(ribbon);
}

function setupControls() {
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
}

function onPointerDown(e) {
  isDragging = true;
  prevPointer = { x: e.clientX, y: e.clientY };
  pointerDownPos = { x: e.clientX, y: e.clientY };
  if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  hideHint();
}

function onPointerMove(e) {
  if (!isDragging || !prevPointer) return;
  const dx = e.clientX - prevPointer.x;
  const dy = e.clientY - prevPointer.y;
  targetRotY += dx * 0.006;
  targetRotX += dy * 0.004;
  targetRotX = Math.max(-0.7, Math.min(0.25, targetRotX));
  targetRotY = Math.max(-1.2, Math.min(1.2, targetRotY));
  prevPointer = { x: e.clientX, y: e.clientY };
}

function onPointerUp(e) {
  if (!isDragging) return;
  isDragging = false;
  if (pointerDownPos) {
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    const moved = Math.sqrt(dx * dx + dy * dy);
    if (moved < 8) handlePick(e);
  }
  prevPointer = null;
  pointerDownPos = null;
}

function hideHint() {
  if (hintHidden) return;
  hintHidden = true;
  const hint = document.getElementById('sceneHint');
  if (hint) hint.classList.add('hidden');
}

function handlePick(e) {
  if (!raycaster || !camera || !envelopeGroup) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera({ x, y }, camera);

  const targets = [];
  envelopeGroup.traverse((obj) => { if (obj.isMesh) targets.push(obj); });
  const hits = raycaster.intersectObjects(targets, false);
  if (hits.length > 0) {
    openLetter();
    pulseEnvelope();
  }
}

function pulseEnvelope() {
  if (!envelopeGroup) return;
  envelopeGroup.userData.pulse = 1;
}

function onResize() {
  if (!renderer || !camera || !wrap) return;
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (w === 0 || h === 0) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function animate() {
  animId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera || !deskGroup) return;

  const t = performance.now() * 0.001;

  // Smooth camera/table rotation
  currentRotY += (targetRotY - currentRotY) * 0.08;
  currentRotX += (targetRotX - currentRotX) * 0.08;
  deskGroup.rotation.y = currentRotY;
  deskGroup.rotation.x = currentRotX;

  // Gentle idle drift
  if (!isDragging) {
    targetRotY += 0.0008;
  }

  // Candle flicker
  if (candleLight) {
    candleLight.intensity = 1.45 + Math.sin(t * 8) * 0.12 + Math.sin(t * 15.3) * 0.06;
    candleLight.position.x = -2.8 + Math.sin(t * 6) * 0.02;
  }
  const flame = deskGroup.getObjectByName('flame');
  const flameInner = deskGroup.getObjectByName('flameInner');
  if (flame) {
    const s = 1 + Math.sin(t * 10) * 0.08;
    flame.scale.set(0.8 * s, 1.4 * s, 0.8 * s);
    flame.position.x = -3.2 + Math.sin(t * 7) * 0.015;
  }
  if (flameInner) {
    const s = 1 + Math.sin(t * 12 + 0.5) * 0.1;
    flameInner.scale.set(0.7 * s, 1.3 * s, 0.7 * s);
    flameInner.position.x = -3.2 + Math.sin(t * 7) * 0.015;
  }

  // Envelope pulse when clicked
  if (envelopeGroup && envelopeGroup.userData.pulse > 0) {
    envelopeGroup.userData.pulse -= 0.04;
    const p = envelopeGroup.userData.pulse;
    envelopeGroup.position.y = 0.42 + Math.sin(p * Math.PI) * 0.12;
  } else if (envelopeGroup) {
    envelopeGroup.position.y = 0.42 + Math.sin(t * 1.5) * 0.01;
  }

  renderer.render(scene, camera);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
