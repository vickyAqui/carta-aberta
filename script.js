
/* ---------- Helpers ---------- */
function makeBox(w, h, d, color, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
}

/* ---------- Island ---------- */
function buildIsland() {
  // Ground layers (Minecraft-like floating island)
  const grassColor = 0x6da85f;
  const dirtColor = 0x7a5a42;
  const stoneColor = 0x8b8b8b;

  // Top grass layer (5x5)
  for (let x = -2; x <= 2; x++) {
    for (let z = -2; z <= 2; z++) {
      // round the corners a bit by skipping some
      const isCorner = Math.abs(x) === 2 && Math.abs(z) === 2;
      if (isCorner) continue;
      islandGroup.add(makeBox(1, 0.35, 1, grassColor, x, 0, z));
      islandGroup.add(makeBox(1, 0.7, 1, dirtColor, x, -0.525, z));
    }
  }

  // Second dirt layer (smaller)
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      islandGroup.add(makeBox(1, 0.7, 1, dirtColor, x, -1.225, z));
    }
  }

  // Bottom stone point
  for (let x = -1; x <= 0; x++) {
    for (let z = -1; z <= 0; z++) {
      islandGroup.add(makeBox(1, 0.6, 1, stoneColor, x + 0.5, -1.85, z + 0.5));
    }
  }
  islandGroup.add(makeBox(0.8, 0.7, 0.8, stoneColor, 0, -2.45, 0));

  // A few grass tufts (small cubes)
  const tuftColor = 0x7fc46a;
  const tufts = [
    [-1.6, 0.3, -0.8], [1.7, 0.3, 0.6], [0.6, 0.3, -1.7], [-0.4, 0.3, 1.7]
  ];
  tufts.forEach(([x, y, z]) => {
    const tuft = makeBox(0.2, 0.25, 0.2, tuftColor, x, y, z);
    islandGroup.add(tuft);
  });

  // Little flowers
  addFlower(-1.4, 0.35, 1.2, 0xf2a6b5);
  addFlower(1.5, 0.35, -1.1, 0xf7e07a);
  addFlower(0.2, 0.35, 1.6, 0xffc6d9);

  // Tree
  buildTree(0.2, 0.175, -0.2);

  // Small bench-like "heart block" (team spot)
  buildHeartBlock(-1.2, 0.45, 0.2);
}

function addFlower(x, y, z, petalColor) {
  const stem = makeBox(0.06, 0.28, 0.06, 0x5f9b52, x, y, z);
  islandGroup.add(stem);
  const petals = makeBox(0.16, 0.12, 0.16, petalColor, x, y + 0.16, z);
  islandGroup.add(petals);
}

function buildTree(x, baseY, z) {
  const trunkColor = 0x7a5a3a;
  const leafColor = 0x5fa056;
  const leafDark = 0x4e8b47;

  // trunk
  for (let i = 0; i < 3; i++) {
    islandGroup.add(makeBox(0.45, 0.55, 0.45, trunkColor, x, baseY + 0.275 + i * 0.55, z));
  }

  // leaves
  const leafY = baseY + 1.9;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = 0; dy <= 1; dy++) {
        if (Math.abs(dx) === 1 && Math.abs(dz) === 1 && dy === 1) continue;
        const c = (dx + dz + dy) % 2 === 0 ? leafColor : leafDark;
        islandGroup.add(makeBox(0.55, 0.55, 0.55, c, x + dx * 0.52, leafY + dy * 0.52, z + dz * 0.52));
      }
    }
  }
  // top leaf
  islandGroup.add(makeBox(0.55, 0.55, 0.55, leafColor, x, leafY + 1.04, z));
}

function buildHeartBlock(x, y, z) {
  // A small pixel-heart made of blocks (sitting on island)
  const c = 0xd96a6a;
  const positions = [
    [0, 0, 0], [1, 0, 0], [3, 0, 0], [4, 0, 0],
    [0, 1, 0], [1, 1, 0], [2, 1, 0], [3, 1, 0], [4, 1, 0],
    [1, 2, 0], [2, 2, 0], [3, 2, 0],
    [2, 3, 0]
  ];
  const size = 0.16;
  positions.forEach(([px, py]) => {
    const block = makeBox(size, size, size, c, x + (px - 2) * size, y + py * size, z);
    islandGroup.add(block);
  });
}

/* ---------- Crystals (interactive memories) ---------- */
function buildCrystals() {
  const colors = [0xffb3a7, 0xffe08a, 0xaee6ff, 0xbde7a8, 0xe0b7ff];
  const positions = [
    [-2.2, 2.2, 1.2],
    [2.3, 2.6, 0.8],
    [-0.2, 3.2, -2.0],
    [1.8, 1.9, -1.8],
    [-1.8, 2.9, -1.2]
  ];

  CRYSTAL_MESSAGES.forEach((msg, i) => {
    const color = colors[i % colors.length];
    const pos = positions[i % positions.length];

    const geo = new THREE.OctahedronGeometry(0.34, 0);
    const mat = new THREE.MeshLambertMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.95
    });
    const crystal = new THREE.Mesh(geo, mat);
    crystal.position.set(pos[0], pos[1], pos[2]);
    crystal.userData = {
      type: 'crystal',
      index: i,
      title: msg.title,
      text: msg.text,
      baseY: pos[1],
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.4
    };

    // small glow ring/base
    const ringGeo = new THREE.TorusGeometry(0.26, 0.03, 8, 20);
    const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.48;
    crystal.add(ring);

    // point light for magic feel (subtle)
    const light = new THREE.PointLight(color, 0.5, 3.5);
    light.position.set(0, 0, 0);
    crystal.add(light);

    islandGroup.add(crystal);
    crystals.push(crystal);
  });
}

/* ---------- Floating particles / clouds ---------- */
function buildFloatingBits() {
  const colors = [0xfff2bf, 0xffd4cf, 0xd6f2c6, 0xd8eeff];
  for (let i = 0; i < 18; i++) {
    const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const mat = new THREE.MeshBasicMaterial({
      color: colors[i % colors.length],
      transparent: true,
      opacity: 0.75
    });
    const bit = new THREE.Mesh(geo, mat);
    bit.position.set(
      (Math.random() - 0.5) * 8,
      1.2 + Math.random() * 3.2,
      (Math.random() - 0.5) * 8
    );
    bit.userData = {
      type: 'bit',
      baseY: bit.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.6,
      rotSpeed: 0.005 + Math.random() * 0.01
    };
    islandGroup.add(bit);
  }
}

function buildClouds() {
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  const configs = [
    { x: -4.5, y: 4.2, z: -2.5, s: 1 },
    { x: 4.2, y: 4.8, z: -1.5, s: 0.85 },
    { x: 0.5, y: 5.2, z: -4.0, s: 0.7 }
  ];
  configs.forEach(cfg => {
    const cloud = new THREE.Group();
    const blocks = [
      [0, 0, 0], [0.7, 0, 0], [-0.7, 0, 0], [0, 0, 0.5], [0.35, 0.35, 0]
    ];
    blocks.forEach(([bx, by, bz]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.7), cloudMat);
      b.position.set(bx, by, bz);
      cloud.add(b);
    });
    cloud.position.set(cfg.x, cfg.y, cfg.z);
    cloud.scale.setScalar(cfg.s);
    cloud.userData = { type: 'cloud', baseX: cfg.x, phase: Math.random() * Math.PI * 2 };
    islandGroup.add(cloud);
  });
}

/* ---------- Controls ---------- */
function setupWorldControls() {
  // Pointer events (mouse + touch)
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // prevent page scroll when interacting with canvas on touch
  canvas.addEventListener('touchmove', (e) => { e.preventDefault(); }, { passive: false });
}

function onPointerDown(e) {
  isDragging = true;
  previousPointer = { x: e.clientX, y: e.clientY };
  pointerDownPos = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  hideWorldHint();
}

function onPointerMove(e) {
  if (!isDragging || !previousPointer) return;
  const dx = e.clientX - previousPointer.x;
  const dy = e.clientY - previousPointer.y;

  targetRotationY += dx * 0.008;
  targetRotationX += dy * 0.005;
  // clamp vertical rotation
  targetRotationX = Math.max(-0.45, Math.min(0.55, targetRotationX));

  previousPointer = { x: e.clientX, y: e.clientY };
}

function onPointerUp(e) {
  if (!isDragging) return;
  isDragging = false;

  // detect click/tap (small movement)
  if (pointerDownPos) {
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    const moved = Math.sqrt(dx * dx + dy * dy);
    if (moved < 8) {
      handlePick(e);
    }
  }

  previousPointer = null;
  pointerDownPos = null;
}

function hideWorldHint() {
  if (hintHidden) return;
  hintHidden = true;
  const hint = document.getElementById('worldHint');
  if (hint) hint.classList.add('hidden');
}

function handlePick(e) {
  if (!raycaster || !camera) return;

  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera({ x, y }, camera);
  const intersects = raycaster.intersectObjects(crystals, false);

  if (intersects.length > 0) {
    const hit = intersects[0].object;
    showCrystalMessage(hit.userData);
    pulseCrystal(hit);
  }
}

function showCrystalMessage(data) {
  const textEl = document.getElementById('worldMessageText');
  const box = document.getElementById('worldMessage');
  if (!textEl) return;

  textEl.textContent = data.text;
  if (box) {
    box.classList.remove('pop');
    // force reflow to restart animation-like transition
    void box.offsetWidth;
    box.classList.add('pop');
  }
}

function pulseCrystal(crystal) {
  crystal.userData.pulse = 1;
}

/* ---------- Resize ---------- */
function onWorldResize() {
  if (!renderer || !camera || !wrap) return;
  const width = wrap.clientWidth;
  const height = wrap.clientHeight;
  if (width === 0 || height === 0) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

/* ---------- Animation ---------- */
function animate() {
  animationId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera || !islandGroup) return;

  const t = performance.now() * 0.001;

  // Smooth rotation
  currentRotationY += (targetRotationY - currentRotationY) * 0.08;
  currentRotationX += (targetRotationX - currentRotationX) * 0.08;
  islandGroup.rotation.y = currentRotationY;
  islandGroup.rotation.x = currentRotationX;

  // Gentle idle float for whole island
  islandGroup.position.y = Math.sin(t * 0.8) * 0.12;

  // Animate crystals
  crystals.forEach((crystal, i) => {
    const d = crystal.userData;
    crystal.position.y = d.baseY + Math.sin(t * d.speed + d.phase) * 0.16;
    crystal.rotation.y += 0.012;
    crystal.rotation.x += 0.006;

    // pulse effect on click
    if (d.pulse > 0) {
      d.pulse -= 0.04;
      const s = 1 + d.pulse * 0.35;
      crystal.scale.setScalar(s);
    } else {
      crystal.scale.setScalar(1);
    }
  });

  // Animate floating bits and clouds
  islandGroup.children.forEach(child => {
    if (child.userData && child.userData.type === 'bit') {
      child.position.y = child.userData.baseY + Math.sin(t * child.userData.speed + child.userData.phase) * 0.12;
      child.rotation.x += child.userData.rotSpeed;
      child.rotation.y += child.userData.rotSpeed * 0.8;
    }
    if (child.userData && child.userData.type === 'cloud') {
      child.position.x = child.userData.baseX + Math.sin(t * 0.15 + child.userData.phase) * 0.35;
    }
  });

  // Auto-rotate slowly when not dragging
  if (!isDragging) {
    targetRotationY += 0.0018;
  }

  renderer.render(scene, camera);
}

/* ==========================================
   INIT
   ========================================== */
function init() {
  createSnow();
  setupLetter();
  setupReplay();
  initWorld();
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
