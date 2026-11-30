// Detailed 3D World — Gehlaur Hills Carved Sandstone Pass & Sweeping Bihar Valley Below
// Built for 1970s 35mm sunrise realism: matte stratified cliffs, hand-chiseled steps,
// long raking ground shadows, scrub acacia trees, village roofs & winding valley road spreading below!
import * as THREE from 'three';
import { mulberry } from '/core/lib.js';
import { makeSandstoneTextures, makeStoneStepTextures, makeValleyTextures } from './textures.js';

// Shared elevation profile of the carved stone ascent path (Z goes 0 -> -44; Y climbs 0 -> 14.4m)
export const ASCENT_Z0 = 0.0;
export const ASCENT_Z1 = -44.0;
export const SUMMIT_Y = 14.4;

export function ascentY(z) {
  const u = Math.max(0, Math.min(1, (ASCENT_Z0 - z) / (ASCENT_Z0 - ASCENT_Z1)));
  // Gentle S-curve rise that levels out onto a proud stone summit overlook platform
  if (u >= 0.92) {
    const k = (u - 0.92) / 0.08;
    return SUMMIT_Y * (0.97 + 0.03 * (1 - (1 - k) * (1 - k)));
  }
  const s = u / 0.92;
  return SUMMIT_Y * 0.97 * (s * 0.88 + s * s * 0.12);
}

export function ascentX(z) {
  // Subtle organic curve in the hand-carved pass so Steadicam ascent feels deeply cinematic!
  const u = Math.max(0, Math.min(1, (ASCENT_Z0 - z) / (ASCENT_Z0 - ASCENT_Z1)));
  return Math.sin(u * Math.PI * 1.45) * 1.15 * (1 - u * 0.65);
}

export function createWorld(scene) {
  const world = new THREE.Group();
  scene.add(world);
  const rng = mulberry(196082);

  const rockTex = makeSandstoneTextures(4, 2);
  const stepTex = makeStoneStepTextures(2, 6);
  const valleyTex = makeValleyTextures(10, 10);

  // Strictly matte realistic materials (NO plastic CG shine!)
  const matCliff = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.24,
    roughness: 0.93,
    metalness: 0.0,
  });
  const matCliffWarm = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.20,
    color: 0xd9bfa2,
    roughness: 0.91,
    metalness: 0.0,
  });
  const matSteps = new THREE.MeshStandardMaterial({
    map: stepTex.map,
    bumpMap: stepTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matValley = new THREE.MeshStandardMaterial({
    map: valleyTex.map,
    bumpMap: valleyTex.bumpMap,
    bumpScale: 0.12,
    roughness: 0.96,
    metalness: 0.0,
  });
  const matRoad = new THREE.MeshStandardMaterial({
    color: 0xa98d6c,
    bumpMap: stepTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.95,
    metalness: 0.0,
  });
  const matDistantHill = new THREE.MeshStandardMaterial({
    color: 0x6f7386, // cool blue-violet mountain ridges catching sunrise aerial haze
    roughness: 0.98,
    metalness: 0.0,
  });
  const matTrunk = new THREE.MeshStandardMaterial({ color: 0x4f3f32, roughness: 0.94, metalness: 0.0 });
  const matFoliage = new THREE.MeshStandardMaterial({ color: 0x4f5a38, roughness: 0.92, metalness: 0.0 });
  const matDryGrass = new THREE.MeshStandardMaterial({ color: 0x8a794c, roughness: 0.95, metalness: 0.0 });
  const matMudWall = new THREE.MeshStandardMaterial({ color: 0xbaa080, roughness: 0.94, metalness: 0.0 });
  const matTerracotta = new THREE.MeshStandardMaterial({ color: 0x995941, roughness: 0.89, metalness: 0.0 });
  const matRiver = new THREE.MeshStandardMaterial({ color: 0x8ea3b8, roughness: 0.42, metalness: 0.12 });

  // 1. HAND-CARVED STONE STEPS & ASCENT PASS (82 weathered sandstone steps climbing 14.4m!)
  const numSteps = 84;
  for (let i = 0; i < numSteps; i++) {
    const z0 = ASCENT_Z0 - (i / numSteps) * (ASCENT_Z0 - ASCENT_Z1);
    const z1 = ASCENT_Z0 - ((i + 1) / numSteps) * (ASCENT_Z0 - ASCENT_Z1);
    const zm = (z0 + z1) * 0.5;
    const xm = ascentX(zm);
    const ym = ascentY(zm);
    const nextY = ascentY(z1);
    const riser = Math.max(0.18, nextY - ym + 0.25);
    const stepW = 3.8 + (i / numSteps) * 1.4 + (rng() - 0.5) * 0.35;
    const stepD = Math.abs(z1 - z0) + 0.18;

    const geo = new THREE.BoxGeometry(stepW, riser + 0.9, stepD);
    const mesh = new THREE.Mesh(geo, matSteps);
    mesh.position.set(xm + (rng() - 0.5) * 0.08, ym - (riser + 0.9) * 0.5 + 0.04, zm);
    mesh.rotation.y = (rng() - 0.5) * 0.035;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.add(mesh);
  }

  // Broad weathered sandstone summit crest terrace (Z = -42 to -48.5)
  const summitSlab = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 7.8, 3.2, 18), matSteps);
  summitSlab.position.set(ascentX(ASCENT_Z1), SUMMIT_Y - 1.62, ASCENT_Z1 - 2.2);
  summitSlab.castShadow = true;
  summitSlab.receiveShadow = true;
  world.add(summitSlab);

  // 2. MONUMENTAL CARVED SANDSTONE GORGE WALLS FLANKING THE ASCENT (Left & Right stratified cliffs)
  // Carefully sculpted lower on the East/Right side near the top so low 7.5° warm orange sunrise pours across!
  function buildRockBlock(x, y, z, sx, sy, sz, rotY, mat = matCliff) {
    // Subdivided organic sandstone boulder/cliff (Icosahedron detail=2: smooth weathered rock, NO jagged low-poly shards!)
    const g = new THREE.IcosahedronGeometry(1.0, 2);
    const pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
      // Stratified horizontal geological rock ledges + organic weathered bumps
      const n1 = Math.sin(vx * 3.1 + vz * 2.4 + x * 0.3) * 0.09;
      const n2 = Math.sin(vy * 6.4 + z * 0.2) * 0.08;
      const ledge = 1.0 + n1 + n2;
      pos.setXYZ(k, vx * sx * ledge, vy * sy * (1.0 + n1 * 0.5), vz * sz * ledge);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.rotation.set((rng() - 0.5) * 0.08, rotY, (rng() - 0.5) * 0.08);
    m.castShadow = true;
    m.receiveShadow = true;
    world.add(m);
    return m;
  }

  for (let i = 0; i < 36; i++) {
    const u = i / 35;
    const z = ASCENT_Z0 + 3.0 - u * 48.0;
    const cx = ascentX(z);
    const cy = ascentY(z);

    // Towering carved sandstone cliff on the LEFT (catching blazing warm orange #F0A060 sunrise!),
    // while the RIGHT (sun-side) opens out as a low carved stone ledge & sunlit hillside ridge
    // so 7.8° low sunrise NEVER gets blocked and casts LONG GROUND SHADOWS across every step!
    const gorgeEnvelope = Math.sin(Math.min(1, u * 1.12) * Math.PI);
    const leftH = 3.2 + gorgeEnvelope * 7.4;

    const corridorHalf = 2.85 + (u > 0.80 ? (u - 0.80) * 14.0 : 0.0);

    // Left cliff face (catches warm direct orange sunrise from right!)
    buildRockBlock(
      cx - corridorHalf - 2.6 - rng() * 1.1,
      cy + leftH * 0.36 - 1.1,
      z + (rng() - 0.5) * 1.0,
      3.1 + rng() * 1.4,
      leftH * 0.64 + rng() * 1.1,
      2.6 + rng() * 1.3,
      rng() * 0.8,
      i % 2 === 0 ? matCliffWarm : matCliff
    );

    // Right side: low carved parapet rocks BELOW hero waist so low 7.8° sunrise streams unobstructed
    // across the hero's body, face, and steps — revealing sunlit terrain & valley on the right!
    if (u < 0.86) {
      buildRockBlock(
        cx + corridorHalf + 2.8 + rng() * 1.6,
        cy - 1.35 + rng() * 0.4,
        z + (rng() - 0.5) * 1.0,
        2.8 + rng() * 1.3,
        1.15 + rng() * 0.45,
        2.6 + rng() * 1.2,
        rng() * 0.8,
        matCliffWarm
      );
    }

    // Loose hand-chiseled rubble stones & boulders lining both step edges!
    for (const side of [-1, 1]) {
      if (rng() < 0.82) {
        const bx = cx + side * (1.85 + rng() * 0.85);
        buildRockBlock(
          bx,
          cy + 0.15 + rng() * 0.25,
          z + (rng() - 0.5) * 1.2,
          0.32 + rng() * 0.42,
          0.22 + rng() * 0.30,
          0.30 + rng() * 0.42,
          rng() * Math.PI,
          matCliffWarm
        );
      }
    }
  }

  // Mountain ridge flanks sloping down into the vast valley beyond the summit!
  for (const side of [-1, 1]) {
    for (let k = 0; k < 10; k++) {
      const dist = 12 + k * 9.5;
      buildRockBlock(
        side * dist + (rng() - 0.5) * 4,
        SUMMIT_Y - 3.5 - k * 1.4,
        ASCENT_Z1 + 6 - (rng() - 0.5) * 18,
        6.5 + rng() * 5.0,
        5.5 + rng() * 4.5,
        8.5 + rng() * 5.5,
        rng() * Math.PI,
        matCliff
      );
    }
  }

  // 3. SPRAWLING BIHAR VALLEY FLOOR BELOW THE SUMMIT (Y = -8m, stretching 260m x 260m!)
  const valleyGeo = new THREE.PlaneGeometry(340, 340, 48, 48);
  valleyGeo.rotateX(-Math.PI * 0.5);
  const vPos = valleyGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const x = vPos.getX(i);
    const z = vPos.getZ(i);
    // Undulating gentle valley basin, rising softly into foothills at outer perimeter
    const dist = Math.hypot(x, z + 105);
    const undul = Math.sin(x * 0.045) * Math.cos(z * 0.04) * 1.8 + Math.sin(x * 0.018 + z * 0.022) * 2.6;
    const rim = Math.max(0, (dist - 88) * 0.14);
    vPos.setY(i, -9.5 + undul + rim);
  }
  valleyGeo.computeVertexNormals();
  const valleyMesh = new THREE.Mesh(valleyGeo, matValley);
  valleyMesh.position.set(0, 0, -105);
  valleyMesh.receiveShadow = true;
  world.add(valleyMesh);

  // Winding dirt road descending from the summit pass flush along the Bihar valley floor!
  const roadPts = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    const rz = ASCENT_Z1 - 5.5 - u * 135;
    const rx = ascentX(ASCENT_Z1) + Math.sin(u * 4.2) * 14.0 + u * 8.0;
    const valleyY = -9.5 + Math.sin(rx * 0.045) * Math.cos(rz * 0.04) * 1.8 + Math.sin(rx * 0.018 + rz * 0.022) * 2.6;
    const ry = u < 0.20
      ? SUMMIT_Y - 1.2 - (u / 0.20) * (SUMMIT_Y - 1.2 - valleyY)
      : valleyY + 0.18;
    roadPts.push(new THREE.Vector3(rx, ry, rz));
  }
  const roadCurve = new THREE.CatmullRomCurve3(roadPts);
  // Build flat ribbon geometry following roadCurve so it sits 100% flush on the terrain (never floats!)
  const roadSegs = 72;
  const roadHalfW = 2.4;
  const rVerts = [];
  const rUvs = [];
  const rIdx = [];
  for (let i = 0; i <= roadSegs; i++) {
    const u = i / roadSegs;
    const p = roadCurve.getPoint(u);
    const tan = roadCurve.getTangent(u);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    rVerts.push(p.x - side.x * roadHalfW, p.y, p.z - side.z * roadHalfW);
    rVerts.push(p.x + side.x * roadHalfW, p.y, p.z + side.z * roadHalfW);
    rUvs.push(0, u * 16, 1, u * 16);
    if (i < roadSegs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      rIdx.push(a, b, c, b, d, c);
    }
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rVerts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
  roadGeo.setIndex(rIdx);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(roadGeo, matRoad);
  roadMesh.receiveShadow = true;
  world.add(roadMesh);

  // Shimmering sunrise river ribbon lying 100% FLUSH on the distant valley floor (Y = -9.6m, zero floating!)
  const rivVerts = [];
  const rivIdx = [];
  const rivSegs = 40;
  for (let i = 0; i <= rivSegs; i++) {
    const u = i / rivSegs;
    const rx = -115 + u * 230;
    const rz = -152 + Math.sin(u * 4.5) * 14;
    const ry = -9.35 + Math.sin(rx * 0.045) * Math.cos(rz * 0.04) * 0.9;
    rivVerts.push(rx, ry, rz - 2.6, rx, ry, rz + 2.6);
    if (i < rivSegs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      rivIdx.push(a, b, c, b, d, c);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rivVerts, 3));
  riverGeo.setIndex(rivIdx);
  riverGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(riverGeo, matRiver);
  world.add(riverMesh);

  // 4. GEHLAUR VILLAGE HOUSES & ACACIA TREES SPREADING OUT BELOW!
  function addTree(x, y, z, scale = 1.0, castShad = true) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.22 * scale, 1.8 * scale, 7), matTrunk);
    trunk.position.y = 0.9 * scale;
    trunk.castShadow = castShad;
    g.add(trunk);
    // Flat-topped Indian Acacia / Banyan canopy clusters
    for (let c = 0; c < 3; c++) {
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry((0.9 + rng() * 0.45) * scale, 1), matFoliage);
      cap.scale.set(1.45, 0.58, 1.35);
      cap.position.set((c - 1) * 0.55 * scale, (1.8 + rng() * 0.4) * scale, (rng() - 0.5) * 0.5 * scale);
      cap.castShadow = castShad;
      cap.receiveShadow = true;
      g.add(cap);
    }
    g.position.set(x, y, z);
    world.add(g);
  }

  // Dry scrub bushes & weathered hillside trees along LOWER/MID canyon rim (keep summit overlook z < -32 100% clear for orbit!)
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -5 - rng() * 26;
    const cx = ascentX(z);
    const cy = ascentY(z);
    const tx = cx + side * (5.6 + rng() * 6.5);
    addTree(tx, cy + 2.0 + rng() * 2.2, z, 0.72 + rng() * 0.55);
  }

  // Dry grass tufts near stone steps
  for (let i = 0; i < 48; i++) {
    const z = -2 - rng() * 42;
    const side = rng() > 0.5 ? 1 : -1;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.18 + rng() * 0.16, 0.42 + rng() * 0.25, 5), matDryGrass);
    tuft.position.set(ascentX(z) + side * (1.75 + rng() * 0.75), ascentY(z) + 0.16, z);
    tuft.rotation.z = side * (0.2 + rng() * 0.25);
    tuft.castShadow = true;
    world.add(tuft);
  }

  // Clustered Gehlaur Village terracotta & mud-brick dwellings in the valley below!
  const villageClusters = [
    { cx: -22, cz: -95, count: 18 },
    { cx: 28, cz: -112, count: 16 },
    { cx: -5, cz: -130, count: 14 },
  ];
  for (const vc of villageClusters) {
    for (let i = 0; i < vc.count; i++) {
      const hx = vc.cx + (rng() - 0.5) * 34;
      const hz = vc.cz + (rng() - 0.5) * 28;
      const hy = -8.6 + Math.sin(hx * 0.045) * Math.cos(hz * 0.04) * 1.2;
      const w = 2.4 + rng() * 2.4;
      const h = 1.6 + rng() * 1.4;
      const d = 2.2 + rng() * 2.0;
      const house = new THREE.Group();
      const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matMudWall);
      walls.position.y = h * 0.5;
      walls.receiveShadow = true;
      house.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 0.85, 4), matTerracotta);
      roof.position.y = h + 0.4;
      roof.rotation.y = Math.PI * 0.25;
      house.add(roof);
      house.position.set(hx, hy, hz);
      house.rotation.y = rng() * Math.PI;
      world.add(house);
    }
    // Village grove trees around dwellings (distant -> skip shadow map cost!)
    for (let t = 0; t < 12; t++) {
      const tx = vc.cx + (rng() - 0.5) * 48;
      const tz = vc.cz + (rng() - 0.5) * 42;
      const ty = -8.7 + Math.sin(tx * 0.045) * Math.cos(tz * 0.04) * 1.2;
      addTree(tx, ty, tz, 1.2 + rng() * 1.1, false);
    }
  }

  // 5. SMOOTH LAYERED DISTANT RAJAGIR/BIHAR MOUNTAIN RIDGES ON THE HORIZON (organic weathered silhouettes, NO pointy cones!)
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const dist = 165 + rng() * 38;
    const hx = Math.cos(ang) * dist;
    const hz = -65 + Math.sin(ang) * dist;
    const g = new THREE.SphereGeometry(1.0, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
      const ridge = 1.0 + 0.16 * Math.sin(vx * 4.0 + i) + 0.12 * Math.cos(vz * 3.5 + i * 2.1);
      pos.setXYZ(k, vx * (34 + rng() * 6) * ridge, vy * (13 + (i % 4) * 4.5) * ridge, vz * 22);
    }
    g.computeVertexNormals();
    const hill = new THREE.Mesh(g, matDistantHill);
    hill.position.set(hx, -11.5, hz);
    hill.rotation.y = ang + Math.PI * 0.5;
    world.add(hill);
  }

  // 6. SUBTLE SOFT-CIRCULAR SUNLIT QUARRY DUST MOTES (soft radial sprite — ZERO blocky squares!)
  const spC = document.createElement('canvas');
  spC.width = 32; spC.height = 32;
  const spG = spC.getContext('2d');
  const spGrad = spG.createRadialGradient(16, 16, 1, 16, 16, 15);
  spGrad.addColorStop(0, 'rgba(255,222,182,0.85)');
  spGrad.addColorStop(0.5, 'rgba(240,176,112,0.28)');
  spGrad.addColorStop(1, 'rgba(240,160,96,0.0)');
  spG.fillStyle = spGrad;
  spG.fillRect(0, 0, 32, 32);
  const dustSprite = new THREE.CanvasTexture(spC);

  const dustCount = 140;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const z = -rng() * 52;
    dustPos[i * 3] = ascentX(z) + (rng() - 0.5) * 9.0;
    dustPos[i * 3 + 1] = ascentY(z) + 0.5 + rng() * 4.2;
    dustPos[i * 3 + 2] = z;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: dustSprite,
    color: 0xf4c794,
    size: 0.14,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  world.add(dust);

  return { world, dust };
}
