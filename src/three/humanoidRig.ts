import * as THREE from 'three';
import { HumanoidPose } from '../game/locomotion';
import { CharacterGender } from '../game/types';

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  headGroup: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  robeHem: THREE.Mesh;
}

export interface CharacterMaterialPack {
  contactShadowTex: THREE.CanvasTexture;
  fabricBumpTex: THREE.CanvasTexture;
}

export function createFabricBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  // Fine woven linen/silk micro-weave + subtle vertical cloth drape folds
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const weave = ((x + y) % 4 === 0 ? 10 : -8);
      const fold = Math.sin((x / 128) * Math.PI * 6) * 14;
      const v = Math.max(60, Math.min(200, Math.round(128 + weave + fold)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createArticulatedCharacter(
  gender: CharacterGender,
  garmentColorHex: number,
  accentColorHex: number,
  pack: CharacterMaterialPack,
): ArticulatedCharacterRig {
  const root = new THREE.Group();

  // Soft grounded contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({
      map: pack.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const garmentMat = new THREE.MeshPhysicalMaterial({
    color: garmentColorHex,
    bumpMap: pack.fabricBumpTex,
    bumpScale: 0.012,
    roughness: 0.76,
    metalness: 0.02,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(garmentColorHex).offsetHSL(0, -0.05, 0.2),
    side: THREE.DoubleSide,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: accentColorHex,
    bumpMap: pack.fabricBumpTex,
    bumpScale: 0.01,
    roughness: 0.68,
    metalness: 0.05,
    sheen: 0.6,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(accentColorHex).offsetHSL(0, 0, 0.18),
    side: THREE.DoubleSide,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.28,
    metalness: 0.78,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd6a17c,
    roughness: 0.58,
    metalness: 0.02,
  });

  const darkHairMat = new THREE.MeshStandardMaterial({
    color: 0x1e1916,
    roughness: 0.85,
    metalness: 0.04,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x382519,
    roughness: 0.48,
    metalness: 0.1,
  });

  const trouserMat = new THREE.MeshStandardMaterial({
    color: gender === 'pria' ? 0x2a3532 : 0x1c2524,
    bumpMap: pack.fabricBumpTex,
    bumpScale: 0.008,
    roughness: 0.82,
    metalness: 0.02,
  });

  // Pelvis root at realistic hip height (~0.94m)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  bodyGroup.add(pelvis);

  const hipCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 14, 10),
    gender === 'pria' ? trouserMat : garmentMat,
  );
  hipCore.scale.set(1.18, 0.85, 0.86);
  pelvis.add(hipCore);

  // Flowing lower robe (Layla abaya) OR shorter tailored olive field jacket hem (Tariq, matching reference!)
  let robeHem: THREE.Mesh;
  if (gender === 'pria') {
    const jacketHemPts = [
      new THREE.Vector2(0.225, -0.14),
      new THREE.Vector2(0.215, -0.04),
      new THREE.Vector2(0.195, 0.04),
    ];
    const hemGeo = new THREE.LatheGeometry(jacketHemPts, 18);
    robeHem = new THREE.Mesh(hemGeo, garmentMat);
    robeHem.castShadow = true;
    robeHem.receiveShadow = true;
    pelvis.add(robeHem);
  } else {
    const abayaHemPts = [
      new THREE.Vector2(0.38, -0.84),
      new THREE.Vector2(0.32, -0.54),
      new THREE.Vector2(0.25, -0.22),
      new THREE.Vector2(0.19, 0.05),
    ];
    const hemGeo = new THREE.LatheGeometry(abayaHemPts, 22);
    robeHem = new THREE.Mesh(hemGeo, garmentMat);
    robeHem.castShadow = true;
    robeHem.receiveShadow = true;
    pelvis.add(robeHem);
  }

  // Helper to build realistic articulated 2-segment legs (hip -> thigh -> knee -> shin -> ankle -> leather shoe)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.04, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.068, 0.42, 12),
      trouserMat,
    );
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), trouserMat);
    knee.add(kneeCap);

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.05, 0.4, 12),
      trouserMat,
    );
    shin.position.y = -0.2;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.4, 0);
    knee.add(ankle);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.25), leatherMat);
    shoe.position.set(0, -0.04, -0.045);
    shoe.castShadow = true;
    ankle.add(shoe);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Spine & sculpted torso/chest
  const spine = new THREE.Group();
  spine.position.set(0, 0.06, 0);
  pelvis.add(spine);

  const chest = new THREE.Group();
  spine.add(chest);

  if (gender === 'pria') {
    // Modern Olive-Green Utility Field Jacket (Tariq — matching attached coastal metropolis reference!)
    const torsoPts = [
      new THREE.Vector2(0.185, 0.0),
      new THREE.Vector2(0.205, 0.18),
      new THREE.Vector2(0.238, 0.36),
      new THREE.Vector2(0.22, 0.48),
      new THREE.Vector2(0.115, 0.54),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
    const torsoMesh = new THREE.Mesh(torsoGeo, garmentMat);
    torsoMesh.scale.set(1.1, 1.0, 0.8);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    chest.add(torsoMesh);

    // Subtle olive collar & utility shoulder yoke
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.098, 0.025, 8, 18),
      accentMat,
    );
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.52;
    chest.add(collar);

    // Crossbody leather/canvas messenger bag & diagonal strap (iconic silhouette from reference image!)
    const bagStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.56, 0.34),
      leatherMat,
    );
    bagStrap.position.set(0.01, 0.25, 0.04);
    bagStrap.rotation.z = -0.62;
    chest.add(bagStrap);

    const messengerBag = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.25, 0.31),
      leatherMat,
    );
    messengerBag.position.set(-0.22, 0.04, 0.13);
    messengerBag.rotation.y = 0.28;
    messengerBag.castShadow = true;
    chest.add(messengerBag);

    // Woven leather belt at waist
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.198, 0.198, 0.055, 16),
      leatherMat,
    );
    belt.scale.set(1.09, 1, 0.82);
    belt.position.y = 0.02;
    chest.add(belt);
  } else {
    // Sculpted modest torso + gracefully draped bell Khimar over shoulders & chest (bottom-to-top winding!)
    const torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.19, 0.48, 16),
      garmentMat,
    );
    torsoMesh.position.y = 0.24;
    torsoMesh.scale.set(1.02, 1, 0.82);
    torsoMesh.castShadow = true;
    chest.add(torsoMesh);

    const khimarDrapePts = [
      new THREE.Vector2(0.33, -0.06),
      new THREE.Vector2(0.315, 0.08),
      new THREE.Vector2(0.275, 0.28),
      new THREE.Vector2(0.22, 0.46),
      new THREE.Vector2(0.12, 0.56),
    ];
    const khimarCape = new THREE.Mesh(
      new THREE.LatheGeometry(khimarDrapePts, 20),
      accentMat,
    );
    khimarCape.scale.set(1.04, 1.0, 0.9);
    khimarCape.castShadow = true;
    chest.add(khimarCape);

    // Fine golden woven border trim along khimar hem
    const hemTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.315, 0.012, 8, 22),
      goldTrimMat,
    );
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.scale.set(1.04, 0.9, 1);
    hemTrim.position.y = -0.04;
    chest.add(hemTrim);
  }

  // Realistic Articulated Arms (shoulder -> upper arm -> elbow -> forearm -> hand)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (gender === 'pria' ? 0.255 : 0.225), 0.46, 0);
    chest.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), garmentMat);
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.052, 0.28, 12),
      garmentMat,
    );
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), garmentMat);
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.042, 0.25, 12),
      garmentMat,
    );
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.048, 0.035, 10),
      goldTrimMat,
    );
    cuff.position.y = -0.24;
    elbow.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), skinMat);
    hand.scale.set(0.85, 1.25, 0.65);
    hand.position.set(0, -0.29, -0.01);
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Neck & sculpted realistic Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0);
  chest.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.066, 0.1, 10),
    gender === 'pria' ? skinMat : accentMat,
  );
  neck.position.y = 0.04;
  headGroup.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.08, 0.98);
  cranium.position.set(0, 0.18, -0.01);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Nose bridge & brow subtle silhouette
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 6), skinMat);
  nose.rotation.x = -Math.PI * 0.42;
  nose.position.set(0, 0.175, -0.132);
  headGroup.add(nose);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1816, roughness: 0.25 });
  for (const ex of [-0.042, 0.042]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), eyeMat);
    eye.position.set(ex, 0.195, -0.112);
    headGroup.add(eye);
  }

  if (gender === 'pria') {
    // Neat sculpted dark short hair + subtle trimmed beard (Tariq — matching attached reference image)
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      darkHairMat,
    );
    hairCrown.position.set(0, 0.198, 0.008);
    hairCrown.rotation.x = 0.22;
    hairCrown.castShadow = true;
    headGroup.add(hairCrown);

    const hairBackLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.108, 0.096, 0.09, 14),
      darkHairMat,
    );
    hairBackLower.position.set(0, 0.155, 0.028);
    headGroup.add(hairBackLower);

    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      darkHairMat,
    );
    beard.scale.set(0.92, 0.85, 0.92);
    beard.position.set(0, 0.145, -0.028);
    headGroup.add(beard);
  } else {
    // Smoothly sculpted Hijab / Khimar head wrap framing the face cleanly
    const hijabHood = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 18, 14),
      accentMat,
    );
    hijabHood.scale.set(0.98, 1.08, 1.06);
    hijabHood.position.set(0, 0.19, 0.02);
    hijabHood.castShadow = true;
    headGroup.add(hijabHood);

    const chinWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.145, 0.14, 16),
      accentMat,
    );
    chinWrap.position.set(0, 0.075, 0.01);
    headGroup.add(chinWrap);
  }

  return {
    root,
    bodyGroup,
    pelvis,
    spine,
    chest,
    headGroup,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    robeHem,
  };
}

export function applyHumanoidPose(rig: ArticulatedCharacterRig, pose: HumanoidPose): void {
  rig.pelvis.position.y = 0.94 + pose.pelvisY;
  rig.pelvis.rotation.set(0, pose.pelvisYaw, pose.pelvisRoll);

  rig.spine.rotation.set(pose.spinePitch, pose.spineYaw, pose.spineRoll);
  rig.chest.scale.set(pose.chestBreathScale, 1, pose.chestBreathScale);
  rig.headGroup.rotation.set(pose.headPitch, pose.headYaw, 0);

  rig.leftHip.rotation.x = pose.leftHipPitch;
  rig.leftKnee.rotation.x = pose.leftKneePitch;
  rig.leftAnkle.rotation.x = pose.leftAnklePitch;

  rig.rightHip.rotation.x = pose.rightHipPitch;
  rig.rightKnee.rotation.x = pose.rightKneePitch;
  rig.rightAnkle.rotation.x = pose.rightAnklePitch;

  rig.leftShoulder.rotation.set(pose.leftShoulderPitch, 0, pose.leftShoulderRoll);
  rig.leftElbow.rotation.x = pose.leftElbowPitch;

  rig.rightShoulder.rotation.set(pose.rightShoulderPitch, 0, pose.rightShoulderRoll);
  rig.rightElbow.rotation.x = pose.rightElbowPitch;

  rig.robeHem.scale.set(pose.hemFlareScale, 1, pose.hemFlareScale);
  rig.robeHem.rotation.x = pose.hemTiltPitch;
}
