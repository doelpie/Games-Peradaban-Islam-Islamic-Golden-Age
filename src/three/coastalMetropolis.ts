import * as THREE from 'three';
import { SharedWorldMaterials } from './proceduralAssets';

export interface CoastalMetropolisHandles {
  waterMesh: THREE.Mesh;
  waterBaseZ: Float32Array;
  tramGroup: THREE.Group;
  boats: THREE.Group[];
  harborLampsMat: THREE.MeshStandardMaterial;
  skyScraperGlowMat: THREE.MeshStandardMaterial;
  supplyPickupMarker: THREE.Group;
  supplyDropoffMarker: THREE.Group;
  hisbahBeaconMatL: THREE.MeshStandardMaterial;
  hisbahBeaconMatR: THREE.MeshStandardMaterial;
  updateAnimations: (
    timeSec: number,
    isNight: boolean,
    lampGlow: number,
    supplyPhase: 'idle' | 'carrying' | 'delivered' | 'expired',
  ) => void;
}

function createWindowFacadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Modern reflective emerald-blue glass curtain wall
  const grad = ctx.createLinearGradient(0, 0, 128, 256);
  grad.addColorStop(0, '#3a6c7a');
  grad.addColorStop(0.45, '#2b5563');
  grad.addColorStop(1, '#1e3e4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Subtle geometric metallic mullions + warm sunlit interior reflections
  ctx.strokeStyle = 'rgba(205, 224, 226, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 128; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }

  // Diagonal Islamic lattice motif accent bands
  ctx.strokeStyle = 'rgba(220, 185, 110, 0.25)';
  ctx.lineWidth = 1.5;
  for (let y = -128; y < 384; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(0, y + 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGrandWaterfrontMosque(
  mats: SharedWorldMaterials,
  lampMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();

  // Coastal marble island terrace protruding into the turquoise harbor
  const terrace = new THREE.Mesh(
    new THREE.BoxGeometry(38, 1.4, 34),
    mats.courtyardTile,
  );
  terrace.position.y = 0.7;
  terrace.receiveShadow = true;
  g.add(terrace);

  const seaWall = new THREE.Mesh(
    new THREE.BoxGeometry(40, 2.2, 36),
    mats.sandstoneWall,
  );
  seaWall.position.y = -0.5;
  g.add(seaWall);

  // Main Neo-Andalusian Prayer Hall
  const hall = new THREE.Mesh(
    new THREE.BoxGeometry(24, 9.5, 22),
    mats.creamPlaster,
  );
  hall.position.y = 6.1;
  hall.castShadow = true;
  g.add(hall);

  // Gold horizontal mashrabiya cornice
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(24.6, 0.55, 22.6),
    mats.brushedGold,
  );
  band.position.y = 10.7;
  g.add(band);

  // Glowing waterfront arched windows along harbor facade (-X facing the city!)
  for (let i = -2; i <= 2; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 2.2), lampMat);
    win.position.set(-12.05, 5.4, i * 4.0);
    g.add(win);
  }

  // Grand tiered glazed turquoise lattice dome (Onion profile via LatheGeometry)
  const domePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const ang = t * Math.PI * 0.5;
    const r = Math.max(0.01, Math.cos(ang) * 7.2 * (1 + Math.sin(t * Math.PI) * 0.14));
    domePts.push(new THREE.Vector2(r, Math.sin(ang) * 8.6));
  }
  const mainDome = new THREE.Mesh(
    new THREE.LatheGeometry(domePts, 28),
    mats.turquoiseDome,
  );
  mainDome.position.y = 11.4;
  mainDome.castShadow = true;
  g.add(mainDome);

  // Golden Crescent Finial
  const finialSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.18, 2.8, 10),
    mats.brushedGold,
  );
  finialSpire.position.y = 21.1;
  g.add(finialSpire);

  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.12, 8, 20, Math.PI * 1.48),
    mats.brushedGold,
  );
  crescent.position.y = 22.6;
  crescent.rotation.z = Math.PI * 0.78;
  g.add(crescent);

  // Four corner secondary turquoise domes
  const subDomeGeo = new THREE.SphereGeometry(3.1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
  for (const [cx, cz] of [
    [-7.8, -7.2],
    [7.8, -7.2],
    [-7.8, 7.2],
    [7.8, 7.2],
  ]) {
    const sd = new THREE.Mesh(subDomeGeo, mats.turquoiseDome);
    sd.position.set(cx, 10.6, cz);
    g.add(sd);
  }

  // Four Tall Slender Neo-Andalusian Minarets rising majestically over the bay
  for (const [mx, mz] of [
    [-13.5, -12.5],
    [13.5, -12.5],
    [-13.5, 12.5],
    [13.5, 12.5],
  ]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 6.2, 3.1), mats.sandstoneWall);
    base.position.set(mx, 4.4, mz);
    g.add(base);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.24, 24, 12),
      mats.creamPlaster,
    );
    shaft.position.set(mx, 19.2, mz);
    shaft.castShadow = true;
    g.add(shaft);

    for (const by of [18.5, 25.5, 30.8]) {
      const balc = new THREE.Mesh(
        new THREE.CylinderGeometry(1.85, 1.35, 0.75, 12),
        mats.brushedGold,
      );
      balc.position.set(mx, by, mz);
      g.add(balc);
    }

    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.92, 2.2, 10),
      lampMat,
    );
    lantern.position.set(mx, 32.3, mz);
    g.add(lantern);

    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(1.12, 4.8, 12),
      mats.turquoiseDome,
    );
    spire.position.set(mx, 35.8, mz);
    g.add(spire);
  }

  return g;
}

function createLuxuryYacht(mats: SharedWorldMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const whiteHullMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6f7f5,
    roughness: 0.2,
    metalness: 0.1,
    clearcoat: 0.85,
  });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 8.8), whiteHullMat);
  hull.position.y = 0.45;
  g.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.42, 3.0, 4), whiteHullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.48, -5.8);
  g.add(bow);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 4.4), whiteHullMat);
  deck.position.set(0, 1.4, -0.3);
  g.add(deck);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.42, 2.6), mats.windowGlass);
  glass.position.set(0, 1.5, -0.9);
  g.add(glass);

  const teak = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 3.2), mats.carvedWood);
  teak.position.set(0, 1.02, 2.8);
  g.add(teak);

  g.scale.setScalar(scale);
  return g;
}

function createMonorailTram(mats: SharedWorldMaterials, glowMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f4f5,
    roughness: 0.18,
    metalness: 0.25,
    clearcoat: 0.95,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x164a5b,
    roughness: 0.3,
    metalness: 0.45,
  });

  // Two sleek connected light-rail carriages
  for (const cz of [-6.8, 6.8]) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.65, 12.6), shellMat);
    body.position.set(0, 1.55, cz);
    g.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.36, 12.65), stripeMat);
    stripe.position.set(0, 0.72, cz);
    g.add(stripe);

    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.92, 10.6), mats.windowGlass);
    windows.position.set(0, 1.85, cz);
    g.add(windows);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.14, 11.4), glowMat);
    strip.position.set(0, 2.48, cz);
    g.add(strip);
  }
  const connector = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 1.2), mats.darkIron);
  connector.position.set(0, 1.45, 0);
  g.add(connector);

  return g;
}

function createBeaconMarker(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 2.05, 32),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.95, 11, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pillar.position.y = 5.5;
  g.add(pillar);

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.85, 1.05),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.4,
      roughness: 0.45,
    }),
  );
  crate.position.y = 1.25;
  g.add(crate);

  return g;
}

export function buildCoastalMetropolis(
  scene: THREE.Scene,
  mats: SharedWorldMaterials,
  isSoftwareGl: boolean,
): CoastalMetropolisHandles {
  const harborLampsMat = new THREE.MeshStandardMaterial({
    color: 0xffebc0,
    emissive: 0xffb347,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  const skyScraperGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: 0xffbd5c,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });

  // 1. Shimmering Turquoise Coastal Harbor Sea (East side x > 14.5)
  const waterGeo = new THREE.PlaneGeometry(165, 280, isSoftwareGl ? 10 : 28, isSoftwareGl ? 14 : 36);
  waterGeo.rotateX(-Math.PI / 2);
  const posAttr = waterGeo.attributes.position as THREE.BufferAttribute;
  const waterBaseZ = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    waterBaseZ[i] = posAttr.getY(i);
  }
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a8f9a,
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(97, -0.35, 0);
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // Coastal seawall embankment between highway (x=14) and harbor water
  const seaWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 240), mats.sandstoneWall);
  seaWall.position.set(14.5, -0.15, 0);
  seaWall.receiveShadow = true;
  scene.add(seaWall);

  // Waterfront pedestrian walkway edge & carved railing along seawall
  const quayRail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 200), mats.creamPlaster);
  quayRail.position.set(15.3, 0.95, 0);
  scene.add(quayRail);

  // Raised East Waterfront Campus & Hospital Quay Terrace (supports Jami'ah, Mustasyfa & Timur plot flush above sea)
  const eastCampusQuay = new THREE.Mesh(
    new THREE.BoxGeometry(24, 1.35, 92),
    mats.courtyardTile,
  );
  eastCampusQuay.position.set(27, -0.66, 8);
  eastCampusQuay.receiveShadow = true;
  scene.add(eastCampusQuay);

  const eastQuayBorder = new THREE.Mesh(
    new THREE.BoxGeometry(24.8, 0.65, 92.8),
    mats.sandstoneWall,
  );
  eastQuayBorder.position.set(27, -0.3, 8);
  scene.add(eastQuayBorder);

  // 2. Elevated Neo-Andalusian Corniche Balustrade separating Promenade (West) from Boulevard
  const balustradeBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 130), mats.sandstoneWall);
  balustradeBase.position.set(-7.1, 0.22, 0);
  balustradeBase.castShadow = true;
  scene.add(balustradeBase);

  const balustradeGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b7a75,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.62,
  });
  const balustradeGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.48, 128),
    balustradeGlassMat,
  );
  balustradeGlass.position.set(-7.1, 0.68, 0);
  scene.add(balustradeGlass);

  const balustradeCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 130), mats.creamPlaster);
  balustradeCap.position.set(-7.1, 0.98, 0);
  scene.add(balustradeCap);

  // 3. Elevated Monorail Viaduct with Neo-Andalusian Arch Piers spanning over the harbor edge (x = 18.8)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 220), mats.sandstoneWall);
  deck.position.set(18.8, 7.6, 0);
  deck.castShadow = true;
  scene.add(deck);

  const railTrack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 220), mats.darkIron);
  railTrack.position.set(18.8, 8.15, 0);
  scene.add(railTrack);

  for (let z = -88; z <= 88; z += 22) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8.2, 2.2), mats.sandstoneWall);
    pier.position.set(18.8, 3.6, z);
    pier.castShadow = true;
    scene.add(pier);

    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.7, 3.2), mats.creamPlaster);
    pierCap.position.set(18.8, 7.1, z);
    scene.add(pierCap);
  }

  // Animated Electric Monorail Tram
  const tramGroup = createMonorailTram(mats, harborLampsMat);
  tramGroup.position.set(18.8, 8.32, 0);
  scene.add(tramGroup);

  // 4. Grand Waterfront Mosque (Masjid Al-Noor) silhouetted over the turquoise harbor!
  const grandMosque = createGrandWaterfrontMosque(mats, harborLampsMat);
  grandMosque.position.set(74, 0, -28);
  scene.add(grandMosque);

  // 5. Distant Logistics Cargo Port & Container Ship (South-East Harbor)
  const dock = new THREE.Mesh(new THREE.BoxGeometry(26, 1.5, 42), mats.sandstoneWall);
  dock.position.set(78, 0.2, 48);
  scene.add(dock);

  const cargoHull = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 3.6, 26),
    new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.65 }),
  );
  cargoHull.position.set(92, 1.3, 46);
  scene.add(cargoHull);

  const containerColors = [0x9e3b24, 0x1c695b, 0xc78d2a, 0x2a5473];
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 2.6, 5.2),
      new THREE.MeshStandardMaterial({ color: containerColors[i], roughness: 0.6 }),
    );
    c.position.set(92, 4.4, 37 + i * 5.8);
    scene.add(c);
  }

  // Harbor Crane
  const craneTower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 15, 1.4), mats.brushedGold);
  craneTower.position.set(76, 7.5, 48);
  scene.add(craneTower);
  const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(18, 1.1, 1.2), mats.brushedGold);
  craneBoom.position.set(84, 14.5, 48);
  scene.add(craneBoom);

  // 6. Luxury Yachts & Harbor Boats bobbing on open turquoise bay
  const boats: THREE.Group[] = [];
  const boatConfigs: Array<[number, number, number, number]> = [
    [46, -18, 0.45, 0.92],
    [52, 14, -0.35, 1.1],
    [48, 36, 0.15, 0.78],
    [58, -2, 0.85, 0.84],
  ];
  for (const [bx, bz, rot, sc] of boatConfigs) {
    const yacht = createLuxuryYacht(mats, sc);
    yacht.position.set(bx, -0.15, bz);
    yacht.rotation.y = rot;
    scene.add(yacht);
    boats.push(yacht);
  }

  // 7. Futuristic Neo-Andalusian Glass Skyscrapers crowned with Solar Arrays (West Skyline!)
  const glassFacadeTex = createWindowFacadeTexture();
  const towerGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: glassFacadeTex,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.9,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1a3047,
    roughness: 0.2,
    metalness: 0.8,
  });

  const towerSpecs: Array<[number, number, number, number, number]> = [
    [-46, -54, 15, 58, 15],
    [-42, -26, 13, 44, 13],
    [-48, 2, 16, 52, 14],
    [-42, 32, 14, 38, 13],
    [-46, 58, 15, 46, 15],
    [-68, -40, 18, 66, 18],
    [-70, -8, 16, 72, 16],
    [-66, 26, 18, 54, 16],
  ];

  for (const [tx, tz, tw, th, td] of towerSpecs) {
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(tw + 2.4, 8, td + 2.4),
      mats.sandstoneWall,
    );
    podium.position.set(tx, 4, tz);
    scene.add(podium);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), towerGlassMat);
    tower.position.set(tx, 8 + th * 0.5, tz);
    tower.castShadow = !isSoftwareGl;
    scene.add(tower);

    // Rooftop green garden ledge & angled solar panel canopy
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(tw + 0.8, 1.2, td + 0.8),
      mats.creamPlaster,
    );
    crown.position.set(tx, 8 + th + 0.6, tz);
    scene.add(crown);

    const solar = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.72, 0.25, td * 0.65), solarMat);
    solar.position.set(tx, 8 + th + 2.3, tz);
    solar.rotation.z = -0.25;
    scene.add(solar);

    const topGlow = new THREE.Mesh(
      new THREE.BoxGeometry(tw * 0.9, 0.45, td * 0.9),
      skyScraperGlowMat,
    );
    topGlow.position.set(tx, 8 + th - 0.8, tz);
    scene.add(topGlow);
  }

  // 8. Interactive Supply Delivery Beacons (Port Warehouse Pickup & Dapur Umum Baitul Mal Dropoff)
  const supplyPickupMarker = createBeaconMarker(0xf5b942);
  supplyPickupMarker.position.set(11.5, 0, 38);
  scene.add(supplyPickupMarker);

  const supplyDropoffMarker = createBeaconMarker(0x28c794);
  supplyDropoffMarker.position.set(-13.5, 0, -28);
  supplyDropoffMarker.visible = false;
  scene.add(supplyDropoffMarker);

  // Subtle shared beacon materials for Al-Muhtasib (Hisbah) Patrol Vehicle
  const hisbahBeaconMatL = new THREE.MeshStandardMaterial({
    color: 0x1d8cf8,
    emissive: 0x1d8cf8,
    emissiveIntensity: 2.0,
  });
  const hisbahBeaconMatR = new THREE.MeshStandardMaterial({
    color: 0xe63946,
    emissive: 0xe63946,
    emissiveIntensity: 2.0,
  });

  const updateAnimations = (
    timeSec: number,
    isNight: boolean,
    lampGlow: number,
    supplyPhase: 'idle' | 'carrying' | 'delivered' | 'expired',
  ) => {
    // 1. Subtle shimmering sea ripples
    if (!isSoftwareGl) {
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const wave =
          Math.sin(vx * 0.14 + timeSec * 1.4) * 0.12 +
          Math.cos(vz * 0.12 + timeSec * 1.1) * 0.08;
        posAttr.setY(i, waterBaseZ[i] + wave);
      }
      posAttr.needsUpdate = true;
    }

    // 2. Smooth elevated monorail tram gliding across the viaduct (-76m .. +76m)
    tramGroup.position.z = Math.sin(timeSec * 0.14) * 74;

    // 3. Gentle harbor boat bobbing
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      b.position.y = -0.18 + Math.sin(timeSec * 1.2 + i * 1.6) * 0.12;
      b.rotation.z = Math.sin(timeSec * 0.9 + i * 2.1) * 0.032;
    }

    // 4. Night street lamps & skyscraper windows glow warmly at Maghrib/Isya
    harborLampsMat.emissiveIntensity = lampGlow;
    skyScraperGlowMat.emissiveIntensity = isNight ? 1.85 : 0.35;

    // 5. Alternating Hisbah patrol lightbar
    const pulse = Math.sin(timeSec * 9.5) > 0;
    hisbahBeaconMatL.emissiveIntensity = pulse ? 2.4 : 0.25;
    hisbahBeaconMatR.emissiveIntensity = pulse ? 0.25 : 2.4;

    // 6. Supply Mission markers
    supplyPickupMarker.visible = supplyPhase === 'idle' || supplyPhase === 'expired';
    supplyDropoffMarker.visible = supplyPhase === 'carrying';
    if (supplyPickupMarker.visible) {
      supplyPickupMarker.rotation.y = timeSec * 1.1;
    }
    if (supplyDropoffMarker.visible) {
      supplyDropoffMarker.rotation.y = timeSec * 1.4;
    }
  };

  return {
    waterMesh,
    waterBaseZ,
    tramGroup,
    boats,
    harborLampsMat,
    skyScraperGlowMat,
    supplyPickupMarker,
    supplyDropoffMarker,
    hisbahBeaconMatL,
    hisbahBeaconMatR,
    updateAnimations,
  };
}
