// Articulated 3D Hero Character — Dashrath Manjhi ("Mountain Man", 1960–1982)
// Grounded matte 1970s realism: weathered khadi cloth, gamcha shoulder drape, hammer & chisel,
// sculpted sun-weathered face that reads clearly in warm three-quarter sunrise light!
import * as THREE from 'three';
import { makeClothTextures, makeHeroFaceTexture } from './textures.js';

export function createHero() {
  const root = new THREE.Group();

  const kurtaTex = makeClothTextures('#cfc3ad', '#8f755a');   // dusty off-white khadi shirt
  const dhotiTex = makeClothTextures('#b7aa94', '#7a644e');   // weathered earthy wrap
  const shawlTex = makeClothTextures('#a45f42', '#5f3b28');   // muted terracotta-rust gamcha cloth
  const faceTex = makeHeroFaceTexture();

  // Strictly matte PBR materials (high roughness, ZERO plastic CG shine!)
  const matSkin = new THREE.MeshStandardMaterial({
    color: 0x9b694a,
    roughness: 0.86,
    metalness: 0.0,
  });
  const matFace = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.85,
    metalness: 0.0,
  });
  const matHair = new THREE.MeshStandardMaterial({
    color: 0x241e1a,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matKurta = new THREE.MeshStandardMaterial({
    map: kurtaTex.map,
    bumpMap: kurtaTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matDhoti = new THREE.MeshStandardMaterial({
    map: dhotiTex.map,
    bumpMap: dhotiTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.94,
    metalness: 0.0,
  });
  const matShawl = new THREE.MeshStandardMaterial({
    map: shawlTex.map,
    bumpMap: shawlTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.93,
    metalness: 0.0,
  });
  const matWood = new THREE.MeshStandardMaterial({
    color: 0x6b4d34,
    roughness: 0.88,
    metalness: 0.0,
  });
  const matIron = new THREE.MeshStandardMaterial({
    color: 0x45494e,
    roughness: 0.64,
    metalness: 0.52,
  });
  const matSandal = new THREE.MeshStandardMaterial({
    color: 0x4b382a,
    roughness: 0.90,
    metalness: 0.0,
  });

  function shadowMesh(geo, mat) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Pelvis / body pivot (height ~0.92m above ground)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.90;
  root.add(pelvis);

  const hipMesh = shadowMesh(new THREE.CylinderGeometry(0.175, 0.19, 0.24, 14), matDhoti);
  pelvis.add(hipMesh);

  // Torso sculpted with seamless LatheGeometry (natural human shoulders, chest, waist & draped kurta hem — ZERO cylinder seams!)
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  pelvis.add(torso);

  const kurtaProfile = [
    new THREE.Vector2(0.01, -0.22),
    new THREE.Vector2(0.235, -0.20),
    new THREE.Vector2(0.215, -0.02),
    new THREE.Vector2(0.185, 0.14),
    new THREE.Vector2(0.205, 0.34),
    new THREE.Vector2(0.225, 0.45),
    new THREE.Vector2(0.155, 0.50),
    new THREE.Vector2(0.072, 0.53),
    new THREE.Vector2(0.01, 0.53),
  ];
  const kurtaMesh = shadowMesh(new THREE.LatheGeometry(kurtaProfile, 20), matKurta);
  kurtaMesh.scale.set(1.06, 1.0, 0.72);
  torso.add(kurtaMesh);

  // Smooth rounded shoulder sockets integrated seamlessly into kurta (zero puffed seam!)
  for (const s of [-1, 1]) {
    const cap = shadowMesh(new THREE.SphereGeometry(0.068, 14, 12), matKurta);
    cap.scale.set(1.0, 0.90, 0.85);
    cap.position.set(s * 0.20, 0.435, 0.0);
    torso.add(cap);
  }

  // Iconic terracotta cotton gamcha cloth draped naturally over left shoulder
  const shawlTop = shadowMesh(new THREE.CapsuleGeometry(0.055, 0.18, 8, 12), matShawl);
  shawlTop.rotation.x = Math.PI * 0.5;
  shawlTop.scale.set(1.25, 1.0, 0.52);
  shawlTop.position.set(-0.14, 0.50, 0.0);
  torso.add(shawlTop);

  const shawlBack = new THREE.Group();
  shawlBack.position.set(-0.14, 0.48, 0.12);
  const shawlBackMesh = shadowMesh(new THREE.BoxGeometry(0.125, 0.44, 0.024), matShawl);
  shawlBackMesh.position.y = -0.22;
  shawlBack.add(shawlBackMesh);
  torso.add(shawlBack);

  const shawlFront = shadowMesh(new THREE.BoxGeometry(0.118, 0.36, 0.024), matShawl);
  shawlFront.position.set(-0.135, 0.30, -0.142);
  torso.add(shawlFront);

  // Neck & Head (facing -Z forward along ascent!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.52, -0.01);
  torso.add(headPivot);

  const neck = shadowMesh(new THREE.CylinderGeometry(0.056, 0.066, 0.11, 12), matSkin);
  neck.position.y = 0.04;
  headPivot.add(neck);

  // Sculpted head sphere rotated so UV u=0.5 (painted face) faces -Z!
  const head = shadowMesh(new THREE.SphereGeometry(0.118, 24, 20), matFace);
  head.scale.set(0.92, 1.12, 0.98);
  head.position.y = 0.175;
  head.rotation.y = Math.PI * 0.5; // aligns sphere u=0.5 directly toward -Z!
  headPivot.add(head);

  // Soft natural sculpted 3D nose bridge (rounded, never a sharp cone!)
  const nose = shadowMesh(new THREE.SphereGeometry(0.020, 10, 10), matSkin);
  nose.scale.set(0.75, 1.35, 1.05);
  nose.position.set(0, 0.165, -0.112);
  headPivot.add(nose);

  // Sculpted ears
  for (const s of [-1, 1]) {
    const ear = shadowMesh(new THREE.SphereGeometry(0.024, 8, 8), matSkin);
    ear.scale.set(0.45, 1.1, 0.7);
    ear.position.set(s * 0.108, 0.165, 0.0);
    headPivot.add(ear);
  }

  // Slight back-of-head dark hair mass for authentic 3D silhouette
  const hairCap = shadowMesh(new THREE.SphereGeometry(0.116, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), matHair);
  hairCap.scale.set(0.96, 1.06, 1.02);
  hairCap.position.set(0, 0.185, 0.012);
  hairCap.rotation.x = 0.22;
  headPivot.add(hairCap);

  // Helper to build articulated limb with overlapping socket sphere (NO puppet gaps!)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.22, 0.435, 0);
    torso.add(shoulder);

    const joint = shadowMesh(new THREE.SphereGeometry(0.064, 12, 10), matKurta);
    shoulder.add(joint);

    const upper = shadowMesh(new THREE.CapsuleGeometry(0.052, 0.22, 8, 12), matKurta);
    upper.position.y = -0.13;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const elJoint = shadowMesh(new THREE.SphereGeometry(0.042, 10, 8), matSkin);
    elbow.add(elJoint);

    const lower = shadowMesh(new THREE.CapsuleGeometry(0.038, 0.22, 8, 10), matSkin);
    lower.position.y = -0.13;
    elbow.add(lower);

    const hand = shadowMesh(new THREE.SphereGeometry(0.042, 10, 10), matSkin);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.y = -0.26;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Sledgehammer in RIGHT hand (authentic 22-year mountain-breaking tool!)
  const hammer = new THREE.Group();
  hammer.position.set(0, -0.27, -0.02);
  const hHandle = shadowMesh(new THREE.CylinderGeometry(0.018, 0.021, 0.78, 10), matWood);
  hHandle.rotation.x = Math.PI * 0.5;
  hHandle.position.z = -0.26;
  hammer.add(hHandle);

  const hHead = shadowMesh(new THREE.BoxGeometry(0.088, 0.088, 0.21), matIron);
  hHead.position.set(0, 0, -0.62);
  hHead.rotation.y = Math.PI * 0.5;
  hammer.add(hHead);
  armR.elbow.add(hammer);

  // Forged Iron Chisel in LEFT hand
  const chisel = new THREE.Group();
  chisel.position.set(0, -0.27, -0.02);
  const cRod = shadowMesh(new THREE.CylinderGeometry(0.012, 0.015, 0.34, 8), matIron);
  cRod.rotation.x = Math.PI * 0.5;
  cRod.position.z = -0.10;
  chisel.add(cRod);
  armL.elbow.add(chisel);

  // Articulated Legs
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, -0.06, 0);
    pelvis.add(hip);

    const thigh = shadowMesh(new THREE.CapsuleGeometry(0.068, 0.32, 8, 10), matDhoti);
    thigh.position.y = -0.20;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.40;
    hip.add(knee);

    const shin = shadowMesh(new THREE.CapsuleGeometry(0.046, 0.33, 8, 10), matSkin);
    shin.position.y = -0.20;
    knee.add(shin);

    const foot = shadowMesh(new THREE.BoxGeometry(0.092, 0.055, 0.23), matSandal);
    foot.position.set(0, -0.41, -0.05);
    knee.add(foot);

    return { hip, knee };
  }

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Deterministic pose updater: climbing gait, rock-strike pause, or triumphant summit pose!
  function setPose({ phase = 0, mode = 'climb', strike = 0, triumph = 0, time = 0 }) {
    // Gentle sunrise wind on terracotta shawl
    shawlBack.rotation.x = 0.08 + Math.sin(time * 2.4) * 0.07 + triumph * 0.08;
    shawlBack.rotation.z = Math.cos(time * 1.9) * 0.04;

    if (mode === 'climb') {
      const s = Math.sin(phase);
      const c = Math.cos(phase);
      pelvis.position.y = 0.89 + Math.abs(c) * 0.038;
      pelvis.rotation.y = s * 0.06;
      torso.rotation.x = -0.16; // determined uphill forward lean!
      torso.rotation.y = -s * 0.07;

      // High-step stair climbing legs
      legL.hip.rotation.x = s * 0.54 + 0.14;
      legL.knee.rotation.x = Math.max(0, -c * 0.72 - 0.05);
      legR.hip.rotation.x = -s * 0.54 + 0.14;
      legR.knee.rotation.x = Math.max(0, c * 0.72 - 0.05);

      // Arms carrying hammer (right) & chisel (left)
      armL.shoulder.rotation.x = -s * 0.36;
      armL.shoulder.rotation.z = -0.12;
      armL.elbow.rotation.x = 0.42 + Math.max(0, -s) * 0.22;

      armR.shoulder.rotation.x = s * 0.32 + 0.10;
      armR.shoulder.rotation.z = 0.14;
      armR.elbow.rotation.x = 0.52;
      hammer.rotation.x = 0.25;

      headPivot.rotation.x = 0.10; // looking up the stone steps toward the summit
      headPivot.rotation.y = Math.sin(time * 0.7) * 0.08;
    } else if (mode === 'strike') {
      // Mid-climb rock-chisel strike pose (Shot 04: side three-quarter lit!)
      const swing = Math.sin(strike * Math.PI);
      pelvis.position.y = 0.87;
      pelvis.rotation.y = -0.25;
      torso.rotation.x = -0.18 - swing * 0.12;
      torso.rotation.y = 0.32 - swing * 0.24;

      legL.hip.rotation.x = 0.32;
      legL.knee.rotation.x = -0.28;
      legR.hip.rotation.x = -0.24;
      legR.knee.rotation.x = -0.16;

      // Left arm braces chisel against the sandstone wall
      armL.shoulder.rotation.x = 0.85;
      armL.shoulder.rotation.z = -0.25;
      armL.elbow.rotation.x = 0.65;

      // Right arm swings sledgehammer dynamically
      armR.shoulder.rotation.x = 1.95 - swing * 1.15;
      armR.shoulder.rotation.z = 0.22;
      armR.elbow.rotation.x = 0.65 - swing * 0.35;
      hammer.rotation.x = -0.35 + swing * 0.5;

      headPivot.rotation.x = -0.05;
      headPivot.rotation.y = -0.18;
    } else if (mode === 'summit') {
      // Triumphant standing pose at the crest of the 110m carved pass!
      const breath = Math.sin(time * 1.6) * 0.015;
      pelvis.position.y = 0.91 + breath;
      pelvis.rotation.y = 0.0;
      torso.rotation.x = 0.03; // tall, proud posture catching warm orange sunrise!
      torso.rotation.y = 0.0;

      legL.hip.rotation.x = 0.08;
      legL.knee.rotation.x = -0.06;
      legR.hip.rotation.x = -0.08;
      legR.knee.rotation.x = -0.04;

      // Grounded, dignified Rocky-style summit stance: sledgehammer angled cleanly outward beside right shoulder
      // so Dashrath's warm #F0A060 sunlit face, eyes & mustache stay 100% unobstructed!
      const lift = triumph;
      armL.shoulder.rotation.x = 0.14 * lift;
      armL.shoulder.rotation.z = -0.14;
      armL.elbow.rotation.x = 0.35;

      // Right arm angles outward to right side holding sledgehammer proudly clear of face
      armR.shoulder.rotation.x = 0.28 + 0.22 * lift;
      armR.shoulder.rotation.z = 0.32 + 0.14 * lift;
      armR.elbow.rotation.x = 0.72 + 0.30 * lift;
      hammer.rotation.x = -0.20;
      hammer.rotation.z = -0.42;

      // Head lifted calmly toward the golden sunrise so three-quarter face glows warm #F0A060!
      headPivot.rotation.x = 0.06 + 0.04 * lift;
      headPivot.rotation.y = -0.18 * lift;
    }
  }

  return { root, setPose };
}
