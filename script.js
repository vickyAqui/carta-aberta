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
  const fallback = document.getElementById('openLetterFallback');
  if (fallback) fallback.addEventListener('click', openLetter);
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

function makeTexture(drawFn, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function woodTexture(repeatX, repeatY) {
  const tex = makeTexture((ctx, w, h) => {
    ctx.fillStyle = '#6a4a31';
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 120; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const rw = 20 + Math.random() * 80;
      const rh = 2 + Math.random() * 6;
      ctx.fillStyle = `rgba(${40+Math.random()*30}, ${25+Math.random()*20}, ${10+Math.random()*10}, ${0.08+Math.random()*0.12})`;
      ctx.fillRect(x, y, rw, rh);
    }
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = `rgba(30,18,10,${0.08+Math.random()*0.08})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      const y = Math.random() * h;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w*0.3, y+Math.random()*10-5, w*0.7, y+Math.random()*10-5, w, y+Math.random()*8-4);
      ctx.stroke();
    }
  }, 256, 256);
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function paperTexture() {
  return makeTexture((ctx, w, h) => {
    ctx.fillStyle = '#dccba6';
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 1800; i++) {
      const x = Math.random()*w, y = Math.random()*h;
      const shade = 160 + Math.random()*60;
      ctx.fillStyle = `rgba(${shade}, ${shade-25}, ${shade-60}, ${0.04+Math.random()*0.05})`;
      ctx.fillRect(x,y,1.5,1.5);
    }
    ctx.strokeStyle = 'rgba(120,80,40,0.15)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10,10,w-20,h-20);
  }, 256, 192);
}

function initScene() {
  canvas = document.getElementById('sceneCanvas');
  wrap = document.getElementById('canvasWrap');
  const loading = document.getElementById('sceneLoading');

  if (!canvas || !wrap) return;

  if (typeof THREE === 'undefined') {
    if (loading) loading.innerHTML = '<p style="font-size:18px;padding:20px;text-align:center;">A cena 3D precisa de internet para carregar.</p>';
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
    scene.fog = new THREE.Fog(0x3a2a1f, 10, 26);

    camera = new THREE.PerspectiveCamera(42, wrap.clientWidth / wrap.clientHeight, 0.1, 100);
    setCameraForSize();
    camera.lookAt(0, 0.25, 0.1);

    const ambient = new THREE.AmbientLight(0xffe6c2, 0.55);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffd9a8, 0.9);
    key.position.set(4, 8, 5);
    scene.add(key);

    candleLight = new THREE.PointLight(0xffb86a, 1.8, 18);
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

function setCameraForSize() {
  if (!camera || !wrap) return;
  const aspect = wrap.clientWidth / wrap.clientHeight;
  if (aspect < 0.8) {
    camera.position.set(0, 7.2, 9.8);
    camera.fov = 46;
  } else if (aspect < 1.1) {
    camera.position.set(0, 6.8, 9.0);
    camera.fov = 44;
  } else {
    camera.position.set(0, 6.2, 8.5);
    camera.fov = 42;
  }
  camera.updateProjectionMatrix();
  camera.lookAt(0, 0.25, 0.1);
}

function showFallbackLetterButton() {
  const wrapEl = document.getElementById('canvasWrap');
  if (wrapEl) {
    wrapEl.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;padding:24px;"><button id="fallbackOpen" style="padding:16px 24px;background:#6a4d35;color:#f3e6c9;border:1px solid #c9a86a;border-radius:6px;font-family:Georgia,serif;font-size:20px;cursor:pointer;">Abrir a carta</button></div>';
    const btn = document.getElementById('fallbackOpen');
    if (btn) btn.addEventListener('click', openLetter);
  }
}

function mat(color, rough=0.85, metal=0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}
function box(w,h,d, material, x,y,z, rx=0,ry=0,rz=0) {
  const geo = new THREE.BoxGeometry(w,h,d);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x,y,z);
  mesh.rotation.set(rx,ry,rz);
  return mesh;
}
function cyl(rt,rb,h,seg, material, x,y,z) {
  const geo = new THREE.CylinderGeometry(rt,rb,h,seg);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x,y,z);
  return mesh;
}

function buildDesk() {
  const wTex = woodTexture(2.5, 2);
  const topMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.82, metalness: 0.04, color: 0xb8895a });

  // Table top
  const top = box(10.5, 0.45, 7.2, topMat, 0, 0, 0);
  deskGroup.add(top);

  // Edge trim
  const trimMat = mat(0x4a3323, 0.9, 0.03);
  deskGroup.add(box(10.7, 0.12, 0.2, trimMat, 0, -0.18, 3.6));
  deskGroup.add(box(10.7, 0.12, 0.2, trimMat, 0, -0.18, -3.6));
  deskGroup.add(box(0.2, 0.12, 7.2, trimMat, 5.25, -0.18, 0));
  deskGroup.add(box(0.2, 0.12, 7.2, trimMat, -5.25, -0.18, 0));

  // Legs
  const legMat = mat(0x4a3325, 0.9, 0.03);
  [[-4.7, -1.7, -3.0],[4.7,-1.7,-3.0],[-4.7,-1.7,3.0],[4.7,-1.7,3.0]].forEach(([x,y,z]) => {
    deskGroup.add(box(0.5, 2.9, 0.5, legMat, x,y,z));
  });

  // Leather mat
  const matMat = mat(0x4a2f27, 0.96, 0.02);
  const deskMat = box(6.2, 0.04, 4.4, matMat, 0.1, 0.25, 0.1);
  deskGroup.add(deskMat);
  const matBorder = mat(0x6a4638, 0.9, 0.03);
  deskGroup.add(box(6.25, 0.015, 0.08, matBorder, 0.1, 0.275, 2.3));
  deskGroup.add(box(6.25, 0.015, 0.08, matBorder, 0.1, 0.275, -2.1));
}

function buildEnvelope() {
  envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(0.2, 0.43, 0.35);
  envelopeGroup.rotation.y = -0.2;

  const pTex = paperTexture();
  const envMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.92, metalness: 0.02, color: 0xe8d9bc });
  const envDark = mat(0xcdb88f, 0.92, 0.02);
  const envLine = mat(0xb79d72, 0.9, 0.02);

  // Main body
  const body = box(2.8, 0.08, 1.85, envMat, 0, 0, 0);
  envelopeGroup.add(body);

  // Back flap (top triangle look)
  const flapGeo = new THREE.BufferGeometry();
  const v = new Float32Array([
    -1.4, 0.041, -0.925,
     1.4, 0.041, -0.925,
     0.0, 0.041, 0.35
  ]);
  flapGeo.setAttribute('position', new THREE.BufferAttribute(v, 3));
  flapGeo.computeVertexNormals();
  const flap = new THREE.Mesh(flapGeo, new THREE.MeshStandardMaterial({ color: 0xd6c39f, roughness: 0.92, metalness: 0.02, side: THREE.DoubleSide }));
  envelopeGroup.add(flap);

  // Side fold lines
  const line1 = box(0.03, 0.01, 1.2, envLine, -0.95, 0.045, -0.25); line1.rotation.y = 0.72; envelopeGroup.add(line1);
  const line2 = box(0.03, 0.01, 1.2, envLine, 0.95, 0.045, -0.25); line2.rotation.y = -0.72; envelopeGroup.add(line2);

  // Border
  envelopeGroup.add(box(2.75, 0.01, 0.03, envLine, 0,0.045,0.9));
  envelopeGroup.add(box(2.75, 0.01, 0.03, envLine, 0,0.045,-0.9));
  envelopeGroup.add(box(0.03, 0.01, 1.82, envLine, 1.38,0.045,0));
  envelopeGroup.add(box(0.03, 0.01, 1.82, envLine, -1.38,0.045,0));

  // Subtle center fold/seam for realism (closed envelope)
  const seam = box(0.015, 0.01, 1.55, mat(0xbfae8f, 0.9, 0.02), 0, 0.046, 0.05);
  envelopeGroup.add(seam);
  const seal = cyl(0.26, 0.26, 0.07, 24, mat(0x8b2f2a, 0.45, 0.08), 0, 0.07, -0.12);
  envelopeGroup.add(seal);
  const sealInner = cyl(0.16, 0.18, 0.03, 20, mat(0xa03a33, 0.4, 0.1), 0, 0.11, -0.12);
  envelopeGroup.add(sealInner);
  // seal highlight ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 10, 28), mat(0x7a2420, 0.5, 0.05));
  ring.rotation.x = Math.PI/2;
  ring.position.set(0, 0.11, -0.12);
  envelopeGroup.add(ring);

  // Hit box for easy tapping
  const hit = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.7, 2.1), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.15, 0);
  hit.userData.clickable = true;
  envelopeGroup.add(hit);
  envelopeGroup.traverse((obj) => { obj.userData.clickable = true; });

  deskGroup.add(envelopeGroup);
}

function buildDecorations() {
  // Ink bottle (glass-like dark)
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2f2a3a, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.92 });
  const bottle = cyl(0.28, 0.34, 0.65, 20, glassMat, -2.5, 0.58, -1.1);
  deskGroup.add(bottle);
  const neck = cyl(0.14, 0.20, 0.22, 16, glassMat, -2.5, 0.98, -1.1);
  deskGroup.add(neck);
  const cap = cyl(0.17, 0.17, 0.08, 16, mat(0x7a6652, 0.5, 0.2), -2.5, 1.12, -1.1);
  deskGroup.add(cap);
  // ink inside
  const ink = cyl(0.23, 0.28, 0.3, 16, mat(0x1a1a2a, 0.4, 0.1), -2.5, 0.46, -1.1);
  deskGroup.add(ink);

  // Quill
  const quillGroup = new THREE.Group();
  quillGroup.position.set(-1.6, 0.33, -1.2);
  quillGroup.rotation.y = 0.55;
  // shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 1.9, 10), mat(0xe8dcc2, 0.7, 0.05));
  shaft.rotation.z = Math.PI / 2;
  quillGroup.add(shaft);
  // nib
  const nib = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.005, 0.25, 8), mat(0x5a4a3a, 0.5, 0.2));
  nib.rotation.z = Math.PI / 2;
  nib.position.x = 1.05;
  quillGroup.add(nib);
  // feather vane
  const featherMat = mat(0xded2b8, 0.85, 0.02);
  for (let i=0;i<7;i++) {
    const f = box(0.18, 0.005, 0.35 - i*0.03, featherMat, -0.2 - i*0.1, 0.01, 0.12 - i*0.01, 0, 0, 0.1);
    quillGroup.add(f);
    const f2 = box(0.18, 0.005, 0.35 - i*0.03, featherMat, -0.2 - i*0.1, 0.01, -0.12 + i*0.01, 0, 0, 0.1);
    quillGroup.add(f2);
  }
  deskGroup.add(quillGroup);

  // Candle
  const candleMat = mat(0xe8dcc0, 0.8, 0.02);
  const candle = cyl(0.28, 0.32, 1.2, 20, candleMat, -3.2, 0.86, 1.3);
  deskGroup.add(candle);
  // wax drips
  const drip1 = cyl(0.07, 0.1, 0.35, 10, mat(0xddd0b2, 0.8, 0.02), -3.0, 0.95, 1.35);
  drip1.rotation.z = 0.35;
  deskGroup.add(drip1);
  // wick
  const wick = cyl(0.02, 0.02, 0.14, 8, mat(0x2a1f1a, 0.9, 0), -3.2, 1.52, 1.3);
  deskGroup.add(wick);

  // Flame
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc86a });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), flameMat);
  flame.position.set(-3.2, 1.66, 1.3);
  flame.scale.set(0.8, 1.5, 0.8);
  flame.name = 'flame';
  deskGroup.add(flame);
  const flameInner = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff2b8 }));
  flameInner.position.set(-3.2, 1.68, 1.3);
  flameInner.scale.set(0.7, 1.3, 0.7);
  flameInner.name = 'flameInner';
  deskGroup.add(flameInner);

  // Candle holder base
  const holder = cyl(0.42, 0.5, 0.1, 20, mat(0x8a7358, 0.45, 0.25), -3.2, 0.3, 1.3);
  deskGroup.add(holder);

  // Extra paper sheets
  const paperMat = mat(0xe9dcc0, 0.95, 0.01);
  const p1 = box(1.9, 0.025, 2.5, paperMat, 3.0, 0.29, -0.7, 0, 0.12, 0);
  deskGroup.add(p1);
  const p2 = box(1.85, 0.025, 2.45, mat(0xe2d3b2, 0.95, 0.01), 3.05, 0.33, -0.65, 0, 0.18, 0);
  deskGroup.add(p2);
  // lines on top paper
  for (let i=0;i<6;i++) {
    const ln = box(1.1 - i*0.08, 0.005, 0.03, mat(0x9a8675,0.9,0), 3.05, 0.35, -1.25 + i*0.25, 0, 0.18, 0);
    deskGroup.add(ln);
  }

  // Small wax seal stamp
  const stampHandle = cyl(0.12, 0.14, 0.7, 14, mat(0x6a4a35, 0.7, 0.05), 2.2, 0.65, 1.8);
  deskGroup.add(stampHandle);
  const stampBase = cyl(0.25, 0.25, 0.1, 16, mat(0xb08a5a, 0.4, 0.3), 2.2, 0.28, 1.8);
  deskGroup.add(stampBase);

  // Soft shadow blobs (fake)
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x1a120d, transparent: true, opacity: 0.18 });
  const s1 = new THREE.Mesh(new THREE.CircleGeometry(1.7, 28), shadowMat);
  s1.rotation.x = -Math.PI/2; s1.position.set(0.2, 0.275, 0.35); deskGroup.add(s1);
  const s2 = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), shadowMat);
  s2.rotation.x = -Math.PI/2; s2.position.set(-2.5, 0.275, -1.1); deskGroup.add(s2);
  const s3 = new THREE.Mesh(new THREE.CircleGeometry(0.65, 24), shadowMat);
  s3.rotation.x = -Math.PI/2; s3.position.set(-3.2, 0.275, 1.3); deskGroup.add(s3);
}


let hoveredEnvelope = false;
let hoverGlow = 0;

function setupControls() {
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', () => { isDragging = false; prevPointer = null; setHover(false); });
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
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  updateHover(x, y);

  if (!isDragging || !prevPointer) return;
  const dx = e.clientX - prevPointer.x;
  const dy = e.clientY - prevPointer.y;
  targetRotY += dx * 0.0055;
  targetRotX += dy * 0.0035;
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

function updateHover(ndcX, ndcY) {
  if (!raycaster || !camera || !envelopeGroup) return;
  raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);
  const targets = [];
  envelopeGroup.traverse((obj) => { if (obj.isMesh) targets.push(obj); });
  const hits = raycaster.intersectObjects(targets, false);
  setHover(hits.length > 0);
}

function setHover(isOn) {
  hoveredEnvelope = isOn;
  if (canvas) canvas.style.cursor = isOn ? 'pointer' : (isDragging ? 'grabbing' : 'grab');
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
    pulseEnvelope();
    // small delay for feel
    setTimeout(() => openLetter(), 220);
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
  setCameraForSize();
  renderer.setSize(w, h, false);
}

function animate() {
  animId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera || !deskGroup) return;
  const t = performance.now() * 0.001;

  // Smooth camera/table rotation
  currentRotY += (targetRotY - currentRotY) * 0.06;
  currentRotX += (targetRotX - currentRotX) * 0.06;
  deskGroup.rotation.y = currentRotY;
  deskGroup.rotation.x = currentRotX;

  if (!isDragging) targetRotY += 0.0006;

  // Candle flicker
  if (candleLight) {
    candleLight.intensity = 1.45 + Math.sin(t * 8) * 0.12 + Math.sin(t * 15.3) * 0.06;
    candleLight.position.x = -2.8 + Math.sin(t * 6) * 0.02;
  }
  const flame = deskGroup.getObjectByName('flame');
  const flameInner = deskGroup.getObjectByName('flameInner');
  if (flame) {
    const s = 1 + Math.sin(t * 10) * 0.08;
    flame.scale.set(0.8 * s, 1.5 * s, 0.8 * s);
    flame.position.x = -3.2 + Math.sin(t * 7) * 0.015;
  }
  if (flameInner) {
    const s = 1 + Math.sin(t * 12 + 0.5) * 0.1;
    flameInner.scale.set(0.7 * s, 1.3 * s, 0.7 * s);
    flameInner.position.x = -3.2 + Math.sin(t * 7) * 0.015;
  }

  // Hover glow on envelope
  const targetGlow = hoveredEnvelope ? 1 : 0;
  hoverGlow += (targetGlow - hoverGlow) * 0.08;
  if (envelopeGroup) {
    envelopeGroup.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.emissive && obj.userData.clickable) {
        obj.material.emissive.setHex(0xffe6b0);
        obj.material.emissiveIntensity = hoverGlow * 0.18;
      }
    });
  }

  // Envelope motion
  if (envelopeGroup && envelopeGroup.userData.pulse > 0) {
    envelopeGroup.userData.pulse -= 0.035;
    const p = envelopeGroup.userData.pulse;
    envelopeGroup.position.y = 0.43 + Math.sin(p * Math.PI) * 0.18;
    envelopeGroup.rotation.z = Math.sin(p * Math.PI) * 0.03;
  } else if (envelopeGroup) {
    envelopeGroup.position.y = 0.43 + Math.sin(t * 1.5) * 0.008 + hoverGlow * 0.03;
    envelopeGroup.rotation.z = 0;
  }

  renderer.render(scene, camera);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
