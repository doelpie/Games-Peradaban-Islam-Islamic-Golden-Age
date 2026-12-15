import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { BuildableType, LandmarkKind, PrayerTimeId, VehicleState } from '../game/types';

export interface SharedWorldMaterials {
  sandstoneWall: THREE.MeshStandardMaterial;
  courtyardTile: THREE.MeshStandardMaterial;
  roadPaving: THREE.MeshStandardMaterial;
  asphaltRoad: THREE.MeshStandardMaterial;
  creamPlaster: THREE.MeshStandardMaterial;
  emeraldDome: THREE.MeshPhysicalMaterial;
  turquoiseDome: THREE.MeshPhysicalMaterial;
  brushedGold: THREE.MeshPhysicalMaterial;
  carvedWood: THREE.MeshStandardMaterial;
  darkIron: THREE.MeshStandardMaterial;
  chromeTrim: THREE.MeshPhysicalMaterial;
  windowGlass: THREE.MeshPhysicalMaterial;
  recessShadow: THREE.MeshStandardMaterial;
  contactShadowTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
}

export interface VehicleRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Group[];
  tailLightMat: THREE.MeshStandardMaterial;
}

export interface AnimatedEnvironmentHandles {
  frondPivotInst: THREE.InstancedMesh;
  frondBaseMatrices: THREE.Matrix4[];
  cloudSprites: THREE.Mesh[];
  fountainWater: THREE.Mesh;
  fountainStreams: THREE.InstancedMesh;
  lampHeadMat: THREE.MeshStandardMaterial;
  sky: Sky;
  updateSkyForPrayer: (pt: PrayerTimeId, sunDirOut: THREE.Vector3) => void;
}

export function createStoneBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Subtle horizontal mortar seams + mineral grain
  for (let y = 0; y < 128; y += 32) {
    ctx.fillStyle = 'rgb(96,96,96)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let i = 0; i < 2400; i++) {
    const x = Math.floor(rand() * 128);
    const y = Math.floor(rand() * 128);
    const v = Math.floor(104 + rand() * 54);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#404549';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  // Fine realistic asphalt aggregate & tire-wear tracks
  for (let i = 0; i < 7500; i++) {
    const x = Math.floor(rand() * 256);
    const y = Math.floor(rand() * 256);
    const v = Math.floor(46 + rand() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle darker wheel-path sheen bands
  ctx.fillStyle = 'rgba(20,24,28,0.18)';
  ctx.fillRect(46, 0, 32, 256);
  ctx.fillRect(178, 0, 32, 256);

  // Subtle side gutter lines
  ctx.fillStyle = 'rgba(225,214,190,0.45)';
  ctx.fillRect(8, 0, 4, 256);
  ctx.fillRect(244, 0, 4, 256);

  // Center dashed lane divider
  ctx.fillStyle = 'rgba(235, 224, 188, 0.72)';
  for (let y = 12; y < 256; y += 64) {
    ctx.fillRect(125, y, 6, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  const puffs: Array<[number, number, number, number]> = [
    [76, 74, 52, 0.42],
    [118, 56, 62, 0.56],
    [164, 66, 54, 0.46],
    [136, 78, 48, 0.36],
    [94, 82, 42, 0.3],
    [192, 78, 36, 0.28],
  ];
  for (const [cx, cy, r, a] of puffs) {
    const g = ctx.createRadialGradient(cx, cy - r * 0.12, r * 0.1, cx, cy, r);
    g.addColorStop(0, `rgba(255, 252, 245, ${a})`);
    g.addColorStop(0.55, `rgba(242, 246, 252, ${a * 0.65})`);
    g.addColorStop(1, 'rgba(240, 244, 250, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(8, 14, 12, 0.62)');
  grad.addColorStop(0.58, 'rgba(8, 14, 12, 0.28)');
  grad.addColorStop(1, 'rgba(8, 14, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createSharedMaterials(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): SharedWorldMaterials {
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const bumpTex = createStoneBumpTexture();
  const contactShadowTex = createContactShadowTexture();

  const loadTiled = (url: string, rx: number, ry: number) => {
    const t = loader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = maxAniso;
    return t;
  };

  const sandstoneTex = loadTiled(
    '/src/assets/images/tex_sandstone_masonry_1797079042970.jpg',
    3,
    2,
  );
  const courtyardTex = loadTiled(
    '/src/assets/images/tex_courtyard_tile_1797079042956.jpg',
    14,
    14,
  );
  const roadTex = loadTiled(
    '/src/assets/images/tex_city_paving_1797079043603.jpg',
    4,
    26,
  );
  const asphaltTex = createAsphaltTexture(maxAniso);
  asphaltTex.repeat.set(1, 16);

  return {
    sandstoneWall: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sandstoneTex,
      bumpMap: bumpTex,
      bumpScale: 0.04,
      roughness: 0.8,
      metalness: 0.04,
    }),
    courtyardTile: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: courtyardTex,
      bumpMap: bumpTex,
      bumpScale: 0.016,
      roughness: 0.42,
      metalness: 0.08,
    }),
    roadPaving: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roadTex,
      bumpMap: bumpTex,
      bumpScale: 0.025,
      roughness: 0.82,
      metalness: 0.05,
    }),
    asphaltRoad: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: asphaltTex,
      bumpMap: bumpTex,
      bumpScale: 0.02,
      roughness: 0.78,
      metalness: 0.08,
    }),
    creamPlaster: new THREE.MeshStandardMaterial({
      color: 0xf1e6d2,
      bumpMap: bumpTex,
      bumpScale: 0.018,
      roughness: 0.76,
      metalness: 0.03,
    }),
    emeraldDome: new THREE.MeshPhysicalMaterial({
      color: 0x125e4c,
      roughness: 0.24,
      metalness: 0.26,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    }),
    turquoiseDome: new THREE.MeshPhysicalMaterial({
      color: 0x166d6a,
      roughness: 0.22,
      metalness: 0.24,
      clearcoat: 0.82,
      clearcoatRoughness: 0.18,
    }),
    brushedGold: new THREE.MeshPhysicalMaterial({
      color: 0xd9a441,
      metalness: 0.94,
      roughness: 0.18,
      clearcoat: 0.6,
    }),
    carvedWood: new THREE.MeshStandardMaterial({
      color: 0x5c391c,
      bumpMap: bumpTex,
      bumpScale: 0.03,
      roughness: 0.68,
      metalness: 0.05,
    }),
    darkIron: new THREE.MeshStandardMaterial({
      color: 0x1e2524,
      roughness: 0.38,
      metalness: 0.8,
    }),
    chromeTrim: new THREE.MeshPhysicalMaterial({
      color: 0xe6ecee,
      metalness: 0.95,
      roughness: 0.12,
      clearcoat: 0.5,
    }),
    windowGlass: new THREE.MeshPhysicalMaterial({
      color: 0x2a4d57,
      roughness: 0.08,
      metalness: 0.22,
      transmission: isSoftwareGl ? 0 : 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
    recessShadow: new THREE.MeshStandardMaterial({
      color: 0x1e1b18,
      roughness: 0.95,
      metalness: 0.02,
    }),
    contactShadowTex,
    bumpTex,
  };
}

function createOnionDomeGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 0.5;
    const bulge = Math.sin(t * Math.PI) * 0.15;
    const r = Math.max(0.001, Math.cos(angle) * radius * (1 + bulge));
    const y = Math.sin(angle) * height;
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 28);
}

function createPointedArchGeometry(
  span: number,
  height: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  const hw = span * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  // Pointed Islamic arch cutout
  const hole = new THREE.Path();
  const aw = hw * 0.72;
  const springY = height * 0.56;
  const apexY = height * 0.88;
  hole.moveTo(-aw, 0);
  hole.lineTo(-aw, springY);
  hole.quadraticCurveTo(-aw * 0.72, apexY * 0.92, 0, apexY);
  hole.quadraticCurveTo(aw * 0.72, apexY * 0.92, aw, springY);
  hole.lineTo(aw, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

function createCrescentFinial(mats: SharedWorldMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028 * scale, 0.068 * scale, 0.95 * scale, 12),
    mats.brushedGold,
  );
  spire.position.y = 0.48 * scale;
  g.add(spire);

  const orb1 = new THREE.Mesh(new THREE.SphereGeometry(0.115 * scale, 12, 12), mats.brushedGold);
  orb1.position.y = 0.46 * scale;
  g.add(orb1);

  const orb2 = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 12, 12), mats.brushedGold);
  orb2.position.y = 0.72 * scale;
  g.add(orb2);

  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.22 * scale, 0.042 * scale, 10, 22, Math.PI * 1.48),
    mats.brushedGold,
  );
  crescent.position.y = 1.06 * scale;
  crescent.rotation.z = Math.PI * 0.78;
  g.add(crescent);
  return g;
}

export function createLandmarkMesh(
  kind: LandmarkKind,
  mats: SharedWorldMaterials,
): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'masjid_jami') {
    // 1. Stepped marble plinth + front grand steps
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(22, 0.55, 18), mats.courtyardTile);
    plinth.position.y = 0.275;
    plinth.receiveShadow = true;
    group.add(plinth);

    const step1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 1.4), mats.creamPlaster);
    step1.position.set(0, 0.11, 9.5);
    step1.receiveShadow = true;
    group.add(step1);

    const step2 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, 0.75), mats.creamPlaster);
    step2.position.set(0, 0.2, 9.1);
    step2.receiveShadow = true;
    group.add(step2);

    // 2. Main sandstone prayer hall with recessed arched side windows
    const hall = new THREE.Mesh(new THREE.BoxGeometry(15.2, 6.4, 11.6), mats.sandstoneWall);
    hall.position.set(0, 3.75, -0.8);
    hall.castShadow = true;
    hall.receiveShadow = true;
    group.add(hall);

    // Decorative gold calligraphy frieze band & stepped cornice
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.24, 11.9), mats.brushedGold);
    goldBand.position.set(0, 6.45, -0.8);
    group.add(goldBand);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.45, 12.4), mats.creamPlaster);
    cornice.position.set(0, 6.9, -0.8);
    cornice.castShadow = true;
    group.add(cornice);

    // Arched clerestory windows on facade
    for (const wx of [-4.6, -2.5, 2.5, 4.6]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.1, 0.24), mats.creamPlaster);
      frame.position.set(wx, 4.2, 5.02);
      group.add(frame);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.75, 0.18), mats.windowGlass);
      pane.position.set(wx, 4.2, 5.08);
      group.add(pane);
    }

    // 3. Sculpted Octagonal Drum with Clerestory & Grand Glazed Emerald Dome
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(3.85, 4.15, 1.45, 24),
      mats.creamPlaster,
    );
    drum.position.set(0, 7.8, -0.8);
    drum.castShadow = true;
    group.add(drum);

    const drumGold = new THREE.Mesh(
      new THREE.CylinderGeometry(3.96, 3.96, 0.18, 24),
      mats.brushedGold,
    );
    drumGold.position.set(0, 8.48, -0.8);
    group.add(drumGold);

    const mainDome = new THREE.Mesh(createOnionDomeGeometry(3.92, 4.55), mats.emeraldDome);
    mainDome.position.set(0, 8.45, -0.8);
    mainDome.castShadow = true;
    group.add(mainDome);

    const finial = createCrescentFinial(mats, 1.5);
    finial.position.set(0, 12.95, -0.8);
    group.add(finial);

    // 4. Four corner cupolas with gold finials
    const cupolaGeo = createOnionDomeGeometry(1.18, 1.42);
    for (const [cx, cz] of [
      [-5.6, -4.6],
      [5.6, -4.6],
      [-5.6, 3.0],
      [5.6, 3.0],
    ]) {
      const cup = new THREE.Mesh(cupolaGeo, mats.emeraldDome);
      cup.position.set(cx, 7.12, cz);
      cup.castShadow = true;
      group.add(cup);
      const cf = createCrescentFinial(mats, 0.45);
      cf.position.set(cx, 8.5, cz);
      group.add(cf);
    }

    // 5. Sculpted Pointed-Arch Front Portico Arcade (ExtrudeGeometry!)
    const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.42, 3.5), mats.creamPlaster);
    porticoRoof.position.set(0, 4.75, 6.6);
    porticoRoof.castShadow = true;
    group.add(porticoRoof);

    const porticoGold = new THREE.Mesh(new THREE.BoxGeometry(14.55, 0.14, 3.65), mats.brushedGold);
    porticoGold.position.set(0, 4.98, 6.6);
    group.add(porticoGold);

    const archGeo = createPointedArchGeometry(2.8, 4.15, 0.42);
    for (let i = -2; i <= 2; i++) {
      const arch = new THREE.Mesh(archGeo, mats.creamPlaster);
      arch.position.set(i * 2.8, 0.55, 8.05);
      arch.castShadow = true;
      arch.receiveShadow = true;
      group.add(arch);
    }

    // 6. Grand Recessed Portal Arch & Carved Wooden Double Doors with Brass Studs
    const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.4, 0.55), mats.creamPlaster);
    portalFrame.position.set(0, 2.75, 5.05);
    group.add(portalFrame);

    const door = new THREE.Mesh(new THREE.BoxGeometry(2.65, 3.65, 0.35), mats.carvedWood);
    door.position.set(0, 2.38, 5.22);
    group.add(door);

    const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.65, 0.4), mats.brushedGold);
    doorTrim.position.set(0, 2.38, 5.25);
    group.add(doorTrim);

    // 7. Twin Tall Sculpted Octagonal Minarets with Muqarnas-style Balconies
    for (const mx of [-9.4, 9.4]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.4, 2.3), mats.sandstoneWall);
      base.position.set(mx, 2.25, -5.2);
      base.castShadow = true;
      group.add(base);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.96, 10.8, 12),
        mats.creamPlaster,
      );
      shaft.position.set(mx, 9.2, -5.2);
      shaft.castShadow = true;
      group.add(shaft);

      // Two tiered balconies
      for (const by of [9.8, 13.0]) {
        const corbel = new THREE.Mesh(
          new THREE.CylinderGeometry(1.26, 0.85, 0.5, 12),
          mats.sandstoneWall,
        );
        corbel.position.set(mx, by - 0.35, -5.2);
        group.add(corbel);

        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(1.28, 1.24, 0.45, 12),
          mats.brushedGold,
        );
        rail.position.set(mx, by + 0.1, -5.2);
        group.add(rail);
      }

      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.72, 1.5, 10),
        mats.windowGlass,
      );
      lantern.position.set(mx, 14.3, -5.2);
      group.add(lantern);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.82, 3.0, 14), mats.emeraldDome);
      spire.position.set(mx, 16.5, -5.2);
      spire.castShadow = true;
      group.add(spire);

      const minFinial = createCrescentFinial(mats, 0.85);
      minFinial.position.set(mx, 17.95, -5.2);
      group.add(minFinial);
    }
    return group;
  }

  if (kind === 'souq_market') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(16, 0.32, 12), mats.courtyardTile);
    base.position.y = 0.16;
    base.receiveShadow = true;
    group.add(base);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.2, 4.6), mats.sandstoneWall);
    hall.position.set(0, 2.4, -2.2);
    hall.castShadow = true;
    hall.receiveShadow = true;
    group.add(hall);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.38, 5.0), mats.creamPlaster);
    parapet.position.set(0, 4.65, -2.2);
    group.add(parapet);

    // Colorful fabric bazaar canopies with timber posts & spice crates
    const canopyColors = [0x9e3b24, 0x1b634d, 0xb88028, 0x225475];
    const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.7, 8);
    for (let i = 0; i < 4; i++) {
      const sx = -4.5 + i * 3.0;
      const canopyMat = new THREE.MeshPhysicalMaterial({
        color: canopyColors[i],
        roughness: 0.84,
        metalness: 0.02,
        sheen: 0.45,
      });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 3.4), canopyMat);
      canopy.position.set(sx, 2.95, 1.65);
      canopy.rotation.x = 0.2;
      canopy.castShadow = true;
      group.add(canopy);

      for (const px of [-1.15, 1.15]) {
        const post = new THREE.Mesh(postGeo, mats.carvedWood);
        post.position.set(sx + px, 1.5, 3.05);
        post.castShadow = true;
        group.add(post);
      }

      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 1.15), mats.carvedWood);
      counter.position.set(sx, 0.82, 1.85);
      counter.castShadow = true;
      group.add(counter);

      // Produce/spice baskets on counter
      const basket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.24, 0.26, 10),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xd99b26 : 0xb24a2b,
          roughness: 0.85,
        }),
      );
      basket.position.set(sx - 0.5, 1.46, 1.85);
      group.add(basket);
    }

    // Golden Mizan (Scale of Justice) Monument
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.55, 8), mats.creamPlaster);
    pedestal.position.set(0, 0.58, 4.5);
    group.add(pedestal);

    const mizanPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 2.2, 12),
      mats.brushedGold,
    );
    mizanPillar.position.set(0, 1.9, 4.5);
    group.add(mizanPillar);

    const mizanBeam = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.08), mats.brushedGold);
    mizanBeam.position.set(0, 2.95, 4.5);
    group.add(mizanBeam);
    return group;
  }

  if (kind === 'jamiah_campus') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(17, 0.42, 13), mats.courtyardTile);
    base.position.y = 0.21;
    base.receiveShadow = true;
    group.add(base);

    const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(14.0, 5.4, 7.8), mats.sandstoneWall);
    mainBlock.position.set(0, 3.1, -0.8);
    mainBlock.castShadow = true;
    mainBlock.receiveShadow = true;
    group.add(mainBlock);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.4, 8.3), mats.creamPlaster);
    cornice.position.set(0, 5.95, -0.8);
    group.add(cornice);

    const dome = new THREE.Mesh(createOnionDomeGeometry(2.7, 3.0), mats.turquoiseDome);
    dome.position.set(0, 6.1, -0.8);
    dome.castShadow = true;
    group.add(dome);

    const finial = createCrescentFinial(mats, 1.05);
    finial.position.set(0, 9.0, -0.8);
    group.add(finial);

    // Scholarly Observatory Tower
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.8, 2.6), mats.creamPlaster);
    tower.position.set(5.6, 4.8, 2.3);
    tower.castShadow = true;
    group.add(tower);

    const towerCap = new THREE.Mesh(createOnionDomeGeometry(1.18, 1.5), mats.turquoiseDome);
    towerCap.position.set(5.6, 9.2, 2.3);
    group.add(towerCap);

    // Recessed framed windows
    for (let i = -2; i <= 1; i++) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.35, 0.25), mats.creamPlaster);
      frame.position.set(i * 2.6 - 0.6, 3.3, 3.12);
      group.add(frame);

      const win = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.95, 0.18), mats.windowGlass);
      win.position.set(i * 2.6 - 0.6, 3.3, 3.2);
      group.add(win);
    }
    return group;
  }

  if (kind === 'mustasyfa_hospital') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(17, 0.36, 13), mats.courtyardTile);
    base.position.y = 0.18;
    base.receiveShadow = true;
    group.add(base);

    const mainHospital = new THREE.Mesh(new THREE.BoxGeometry(14.0, 5.8, 8.2), mats.creamPlaster);
    mainHospital.position.set(0, 3.25, -0.5);
    mainHospital.castShadow = true;
    mainHospital.receiveShadow = true;
    group.add(mainHospital);

    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.3, 8.4), mats.emeraldDome);
    trimBand.position.set(0, 5.9, -0.5);
    group.add(trimBand);

    // Emergency Drop-Off Canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.32, 3.2), mats.emeraldDome);
    canopy.position.set(0, 3.3, 5.0);
    canopy.castShadow = true;
    group.add(canopy);

    for (const px of [-2.7, 2.7]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 3.0, 12),
        mats.sandstoneWall,
      );
      post.position.set(px, 1.75, 6.0);
      post.castShadow = true;
      group.add(post);
    }

    const roofDome = new THREE.Mesh(createOnionDomeGeometry(2.15, 2.1), mats.emeraldDome);
    roofDome.position.set(0, 6.1, -0.5);
    roofDome.castShadow = true;
    group.add(roofDome);

    const crescentSign = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.2, 10, 24, Math.PI * 1.42),
      mats.emeraldDome,
    );
    crescentSign.position.set(0, 4.9, 3.7);
    crescentSign.rotation.z = Math.PI * 0.75;
    group.add(crescentSign);

    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.2), mats.windowGlass);
      win.position.set(i * 2.5, 3.6, 3.62);
      group.add(win);
    }
    return group;
  }

  // baitul_mal
  const base = new THREE.Mesh(new THREE.BoxGeometry(15, 0.42, 12), mats.courtyardTile);
  base.position.y = 0.21;
  base.receiveShadow = true;
  group.add(base);

  const octHall = new THREE.Mesh(
    new THREE.CylinderGeometry(5.4, 5.6, 5.2, 8),
    mats.sandstoneWall,
  );
  octHall.position.set(0, 3.0, 0);
  octHall.castShadow = true;
  octHall.receiveShadow = true;
  group.add(octHall);

  const goldBand = new THREE.Mesh(
    new THREE.CylinderGeometry(5.65, 5.65, 0.24, 8),
    mats.brushedGold,
  );
  goldBand.position.set(0, 5.45, 0);
  group.add(goldBand);

  const goldDome = new THREE.Mesh(createOnionDomeGeometry(3.3, 3.15), mats.brushedGold);
  goldDome.position.set(0, 5.6, 0);
  goldDome.castShadow = true;
  group.add(goldDome);

  const portal = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.8, 2.5), mats.creamPlaster);
  portal.position.set(0, 2.3, 4.4);
  portal.castShadow = true;
  group.add(portal);

  return group;
}

export function createBuildableStructureMesh(
  type: BuildableType,
  mats: SharedWorldMaterials,
): THREE.Group {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.32, 10.4), mats.courtyardTile);
  plinth.position.y = 0.16;
  plinth.receiveShadow = true;
  group.add(plinth);

  if (type === 'rumah') {
    const houseBody = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.5, 5.5), mats.sandstoneWall);
    houseBody.position.set(0, 2.55, -1.2);
    houseBody.castShadow = true;
    houseBody.receiveShadow = true;
    group.add(houseBody);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.45, 5.9), mats.creamPlaster);
    parapet.position.set(0, 4.95, -1.2);
    group.add(parapet);

    const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.85, 0.36), mats.creamPlaster);
    frontWallL.position.set(-2.6, 1.24, 3.8);
    frontWallL.castShadow = true;
    group.add(frontWallL);

    const frontWallR = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.85, 0.36), mats.creamPlaster);
    frontWallR.position.set(2.6, 1.24, 3.8);
    frontWallR.castShadow = true;
    group.add(frontWallR);

    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.15, 0.32), mats.carvedWood);
    gate.position.set(0, 1.38, 3.8);
    group.add(gate);

    for (const wx of [-1.75, 1.75]) {
      const mashrabiya = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 0.55), mats.carvedWood);
      mashrabiya.position.set(wx, 3.35, 1.7);
      mashrabiya.castShadow = true;
      group.add(mashrabiya);
    }
    return group;
  }

  if (type === 'masjid') {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.5, 7.2), mats.sandstoneWall);
    hall.position.set(-0.4, 2.55, 0);
    hall.castShadow = true;
    group.add(hall);

    const dome = new THREE.Mesh(createOnionDomeGeometry(2.45, 2.65), mats.emeraldDome);
    dome.position.set(-0.4, 4.8, 0);
    dome.castShadow = true;
    group.add(dome);

    const finial = createCrescentFinial(mats, 0.92);
    finial.position.set(-0.4, 7.35, 0);
    group.add(finial);

    const minaret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.7, 8.4, 10),
      mats.creamPlaster,
    );
    minaret.position.set(3.8, 4.5, -3.2);
    minaret.castShadow = true;
    group.add(minaret);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.0, 12), mats.emeraldDome);
    spire.position.set(3.8, 9.6, -3.2);
    group.add(spire);
    return group;
  }

  if (type === 'sekolah') {
    const wingMain = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.3, 5.4), mats.sandstoneWall);
    wingMain.position.set(0, 2.45, -1.2);
    wingMain.castShadow = true;
    group.add(wingMain);

    const dome = new THREE.Mesh(createOnionDomeGeometry(1.95, 2.15), mats.turquoiseDome);
    dome.position.set(0, 4.6, -1.2);
    dome.castShadow = true;
    group.add(dome);

    const archGate = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.25, 2.2), mats.creamPlaster);
    archGate.position.set(0, 1.95, 2.2);
    group.add(archGate);

    for (const wx of [-2.6, 2.6]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.65, 0.22), mats.windowGlass);
      win.position.set(wx, 2.65, 1.52);
      group.add(win);
    }
    return group;
  }

  // rumah_sakit
  const clinic = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.9, 6.2), mats.creamPlaster);
  clinic.position.set(0, 2.75, -0.6);
  clinic.castShadow = true;
  group.add(clinic);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.3, 2.3), mats.emeraldDome);
  canopy.position.set(0, 2.65, 3.4);
  group.add(canopy);

  const dome = new THREE.Mesh(createOnionDomeGeometry(1.75, 1.75), mats.emeraldDome);
  dome.position.set(0, 5.2, -0.6);
  group.add(dome);

  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.15, 8, 20, Math.PI * 1.4),
    mats.emeraldDome,
  );
  crescent.position.set(0, 4.05, 2.62);
  crescent.rotation.z = Math.PI * 0.75;
  group.add(crescent);
  return group;
}

export function createUnbuiltPlotMarker(mats: SharedWorldMaterials): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.08, 10.0),
    new THREE.MeshStandardMaterial({
      color: 0xc9b38c,
      bumpMap: mats.bumpTex,
      bumpScale: 0.02,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  g.add(pad);

  const postGeo = new THREE.BoxGeometry(0.45, 0.85, 0.45);
  for (const [cx, cz] of [
    [-4.6, -4.6],
    [4.6, -4.6],
    [-4.6, 4.6],
    [4.6, 4.6],
  ]) {
    const post = new THREE.Mesh(postGeo, mats.brushedGold);
    post.position.set(cx, 0.45, cz);
    post.castShadow = true;
    g.add(post);
  }

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 8), mats.carvedWood);
  pole.position.set(0, 0.85, 4.4);
  g.add(pole);

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.78, 0.12), mats.carvedWood);
  board.position.set(0, 1.5, 4.4);
  g.add(board);

  return g;
}

function createSculptedCarProfileGeometry(isTall: boolean): THREE.ExtrudeGeometry {
  // Side profile in X (Z-forward -> -2.25 front, +2.25 rear), Y (height)
  // After extruding along +Z (width), we rotateY(-PI/2) so profile X maps to world Z!
  const shape = new THREE.Shape();
  if (isTall) {
    // Sleek modern van / crescent ambulance profile
    shape.moveTo(-2.22, 0.34);
    shape.lineTo(-2.18, 0.92); // front bumper & grille
    shape.lineTo(-1.58, 1.16); // short sloped hood
    shape.lineTo(-1.12, 2.08); // angled windshield
    shape.lineTo(1.96, 2.08); // long roof
    shape.lineTo(2.18, 1.88); // rear roof bevel
    shape.lineTo(2.22, 0.36); // rear hatch
    shape.closePath();
  } else {
    // Modern sculpted GTA-style executive sedan profile
    shape.moveTo(-2.24, 0.32);
    shape.lineTo(-2.16, 0.78); // front grille & bumper
    shape.lineTo(-1.28, 0.98); // aerodynamic hood
    shape.lineTo(-0.56, 1.56); // raked A-pillar windshield
    shape.lineTo(0.84, 1.56); // roofline
    shape.lineTo(1.52, 1.04); // fastback rear glass
    shape.lineTo(2.18, 0.96); // trunk deck
    shape.lineTo(2.24, 0.36); // rear bumper
    shape.closePath();
  }

  const width = isTall ? 1.88 : 1.86;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -width * 0.5);
  // Rotate so shape X (-2.24 = front hood) maps to world -Z (forward)
  geo.rotateY(-Math.PI * 0.5);
  return geo;
}

export function createVehicleMesh(
  veh: VehicleState,
  mats: SharedWorldMaterials,
): VehicleRig {
  const root = new THREE.Group();

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.4),
    new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.026;
  root.add(shadow);

  // Suspension body pivot so acceleration pitch & turn roll animate smoothly
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: veh.colorHex,
    metalness: 0.62,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const isTall = veh.kind === 'ambulance' || veh.kind === 'van';
  const hullMesh = new THREE.Mesh(createSculptedCarProfileGeometry(isTall), bodyMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  bodyPivot.add(hullMesh);

  // Dark tinted wrap-around cabin glass band
  const glassMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, isTall ? 0.62 : 0.44, isTall ? 3.18 : 2.18),
    mats.windowGlass,
  );
  glassMesh.position.set(0, isTall ? 1.62 : 1.24, isTall ? 0.36 : 0.14);
  bodyPivot.add(glassMesh);

  // Sloped front windshield glass highlight
  const ws = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, isTall ? 0.85 : 0.72, 0.08),
    mats.windowGlass,
  );
  ws.position.set(0, isTall ? 1.62 : 1.26, isTall ? -1.35 : -0.92);
  ws.rotation.x = isTall ? 0.44 : 0.85;
  bodyPivot.add(ws);

  // Front chrome grille & lower air intake
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.12), mats.darkIron);
  grille.position.set(0, 0.62, -2.26);
  bodyPivot.add(grille);

  const grilleTrim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.14), mats.chromeTrim);
  grilleTrim.position.set(0, 0.76, -2.27);
  bodyPivot.add(grilleTrim);

  // Side mirrors
  for (const sx of [-1.06, 1.06]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.18), bodyMat);
    mirror.position.set(sx, isTall ? 1.38 : 1.12, isTall ? -1.15 : -0.68);
    bodyPivot.add(mirror);
  }

  // Headlights & dynamic brake/taillights
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff8de,
    emissive: 0xffe8a3,
    emissiveIntensity: 1.1,
    roughness: 0.1,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xd92323,
    emissive: 0xb81414,
    emissiveIntensity: 0.75,
    roughness: 0.18,
  });

  for (const lx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), headMat);
    hl.position.set(lx, 0.72, -2.25);
    bodyPivot.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.1), tailLightMat);
    tl.position.set(lx, 0.76, 2.26);
    bodyPivot.add(tl);
  }

  if (veh.kind === 'ambulance') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.22, 4.44), mats.emeraldDome);
    stripe.position.set(0, 0.96, 0);
    bodyPivot.add(stripe);

    const lightBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.16, 0.34),
      new THREE.MeshStandardMaterial({
        color: 0x1eb98a,
        emissive: 0x18a57b,
        emissiveIntensity: 1.1,
      }),
    );
    lightBar.position.set(0, 2.22, -0.82);
    bodyPivot.add(lightBar);
  }

  // 4 Articulated Wheels with Tire + Alloy Rim + Spokes
  const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.3, 0.055, 0.42);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x181b1a,
    roughness: 0.88,
    metalness: 0.08,
  });

  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const wheelSpecs: Array<[number, number, boolean]> = [
    [-0.98, -1.36, true],
    [0.98, -1.36, true],
    [-0.98, 1.36, false],
    [0.98, 1.36, false],
  ];

  for (const [wx, wz, isFront] of wheelSpecs) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.38, wz);
    root.add(steerPivot);
    if (isFront) frontWheelPivots.push(steerPivot);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, mats.chromeTrim);
    spinGroup.add(rim);

    const spoke1 = new THREE.Mesh(spokeGeo, mats.darkIron);
    spinGroup.add(spoke1);
    const spoke2 = new THREE.Mesh(spokeGeo, mats.darkIron);
    spoke2.rotation.x = Math.PI * 0.5;
    spinGroup.add(spoke2);

    wheels.push(spinGroup);
  }

  return { root, bodyPivot, wheels, frontWheelPivots, tailLightMat };
}

function createArchedPalmFrondGeometry(): THREE.BufferGeometry {
  // Curved arching palm frond with tapered tip & natural V-fold leaflet droop
  const segs = 7;
  const positions: number[] = [];
  const indices: number[] = [];
  const length = 2.65;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = t * length;
    const archY = Math.sin(t * Math.PI * 0.82) * 0.65 - t * t * 0.68;
    const halfW = Math.sin(Math.pow(t, 0.68) * Math.PI) * 0.42;
    const droop = halfW * 0.36;

    // 3 vertices per cross-section: left edge, center spine, right edge
    positions.push(-halfW, archY - droop, z);
    positions.push(0, archY + 0.04, z);
    positions.push(halfW, archY - droop, z);

    if (i < segs) {
      const r0 = i * 3;
      const r1 = (i + 1) * 3;
      indices.push(r0, r0 + 1, r1);
      indices.push(r0 + 1, r1 + 1, r1);
      indices.push(r0 + 1, r0 + 2, r1 + 1);
      indices.push(r0 + 2, r1 + 2, r1 + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedMountainRingGeometry(): THREE.BufferGeometry {
  // Continuous organic sandstone mountain range around horizon (radius 105–155m)
  const radialSegs = 64;
  const ringSegs = 5;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= ringSegs; r++) {
    const rt = r / ringSegs;
    const radius = 92 + rt * 72;
    const ridgeProfile = Math.sin(rt * Math.PI);
    for (let s = 0; s <= radialSegs; s++) {
      const ang = (s / radialSegs) * Math.PI * 2;
      const noise =
        Math.sin(ang * 5 + 0.4) * 0.45 +
        Math.sin(ang * 11 + 1.8) * 0.25 +
        Math.cos(ang * 17 - 0.9) * 0.15 +
        0.95;
      const y = r === 0 || r === ringSegs ? -0.5 : ridgeProfile * noise * 19.5;
      positions.push(Math.cos(ang) * radius, y, Math.sin(ang) * radius);
    }
  }

  const stride = radialSegs + 1;
  for (let r = 0; r < ringSegs; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function populateEnvironmentInstancing(
  scene: THREE.Scene,
  mats: SharedWorldMaterials,
  isSoftwareGl: boolean,
): AnimatedEnvironmentHandles {
  // 1. Physical Atmospheric Scattering Sky (Three.js Sky.js)
  const sky = new Sky();
  sky.scale.setScalar(420);
  scene.add(sky);

  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 4.2;
  skyUniforms['rayleigh'].value = 1.65;
  skyUniforms['mieCoefficient'].value = 0.005;
  skyUniforms['mieDirectionalG'].value = 0.82;

  const updateSkyForPrayer = (pt: PrayerTimeId, sunDirOut: THREE.Vector3) => {
    const configs: Record<
      PrayerTimeId,
      { elev: number; azim: number; turbidity: number; rayleigh: number; mie: number }
    > = {
      Subuh: { elev: 9, azim: 75, turbidity: 5.5, rayleigh: 2.8, mie: 0.007 },
      Dzuhur: { elev: 32, azim: 142, turbidity: 2.1, rayleigh: 2.45, mie: 0.0028 },
      Ashar: { elev: 19, azim: 222, turbidity: 4.2, rayleigh: 2.4, mie: 0.0055 },
      Maghrib: { elev: 5.5, azim: 255, turbidity: 8.2, rayleigh: 3.4, mie: 0.01 },
      Isya: { elev: -3, azim: 270, turbidity: 2.0, rayleigh: 0.3, mie: 0.0025 },
    };
    const cfg = configs[pt];
    const phi = THREE.MathUtils.degToRad(90 - cfg.elev);
    const theta = THREE.MathUtils.degToRad(cfg.azim);
    sunDirOut.setFromSphericalCoords(1, phi, theta);
    skyUniforms['sunPosition'].value.copy(sunDirOut);
    skyUniforms['turbidity'].value = cfg.turbidity;
    skyUniforms['rayleigh'].value = cfg.rayleigh;
    skyUniforms['mieCoefficient'].value = cfg.mie;
  };

  // 2. Soft Drifting Cumulus Clouds high in the sky
  const cloudTex = createCloudTexture();
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const cloudGeo = new THREE.PlaneGeometry(46, 22);
  const cloudSprites: THREE.Mesh[] = [];
  const cloudLayout: Array<[number, number, number, number]> = [
    [-55, 48, -90, 1.3],
    [25, 54, -105, 1.5],
    [82, 46, -70, 1.15],
    [-88, 52, -25, 1.25],
    [65, 58, 35, 1.4],
    [-22, 62, 85, 1.35],
    [15, 44, -68, 0.95],
  ];
  for (const [cx, cy, cz, sc] of cloudLayout) {
    const cm = new THREE.Mesh(cloudGeo, cloudMat);
    cm.position.set(cx, cy, cz);
    cm.rotation.x = Math.PI * 0.42;
    cm.scale.setScalar(sc);
    scene.add(cm);
    cloudSprites.push(cm);
  }

  // 3. Raised Travertine Sidewalks, Crosswalks & Curb Planters along the Main Boulevards
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xe2d5be,
    bumpMap: mats.bumpTex,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.04,
  });
  for (const sx of [-6.9, 6.9]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 128), sidewalkMat);
    sw.position.set(sx, 0.07, 0);
    sw.receiveShadow = true;
    scene.add(sw);
  }

  // Crisp Pedestrian Crosswalk Stripes at central intersection (z = -2.2 and z = 10.2)
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe4,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const stripeGeo = new THREE.PlaneGeometry(0.68, 2.2);
  stripeGeo.rotateX(-Math.PI / 2);
  for (const cz of [-2.4, 10.4]) {
    for (let i = -3; i <= 3; i++) {
      const st = new THREE.Mesh(stripeGeo, stripeMat);
      st.position.set(i * 1.32, 0.048, cz);
      scene.add(st);
    }
  }

  // 4. Grand Octagonal Marble Courtyard Fountain on Masjid Plaza East Flank (clear of center road!)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(12.2, 0, -16.2);
  const basinOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.05, 0.62, 8),
    mats.creamPlaster,
  );
  basinOuter.position.y = 0.31;
  basinOuter.castShadow = true;
  basinOuter.receiveShadow = true;
  fountainGroup.add(basinOuter);

  const basinRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.14, 8, 8),
    mats.sandstoneWall,
  );
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.62;
  fountainGroup.add(basinRim);

  const fountainWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.58, 2.58, 0.08, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x268994,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.86,
    }),
  );
  fountainWater.position.y = 0.54;
  fountainGroup.add(fountainWater);

  const spoutTier1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.55, 1.35, 12),
    mats.creamPlaster,
  );
  spoutTier1.position.y = 1.05;
  spoutTier1.castShadow = true;
  fountainGroup.add(spoutTier1);

  const spoutBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 0.45, 0.34, 12),
    mats.creamPlaster,
  );
  spoutBowl.position.y = 1.65;
  fountainGroup.add(spoutBowl);

  const spoutFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    mats.brushedGold,
  );
  spoutFinial.position.y = 2.02;
  fountainGroup.add(spoutFinial);
  scene.add(fountainGroup);

  // Animated sparkling water droplets rising & arcing from the fountain
  const dropletGeo = new THREE.SphereGeometry(0.065, 6, 6);
  const dropletMat = new THREE.MeshBasicMaterial({
    color: 0xdff8ff,
    transparent: true,
    opacity: 0.78,
  });
  const fountainStreams = new THREE.InstancedMesh(dropletGeo, dropletMat, 24);
  fountainStreams.frustumCulled = false;
  scene.add(fountainStreams);

  // 5. Realistic Multi-Frond Date Palm Groves (NO dodecahedron blobs!)
  const palmCoords: Array<[number, number, number]> = [];
  for (let z = -56; z <= 56; z += 14) {
    if (Math.abs(z - 4) > 8) {
      palmCoords.push([-7.5, z, 1.0]);
      palmCoords.push([7.5, z, 1.04]);
    }
  }
  for (let x = -56; x <= 56; x += 14) {
    if (Math.abs(x) > 10) {
      palmCoords.push([x, -3.5, 0.96]);
      palmCoords.push([x, 11.5, 1.05]);
    }
  }
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const rad = 67 + (i % 3) * 5;
    palmCoords.push([Math.cos(ang) * rad, Math.sin(ang) * rad, 0.92 + (i % 4) * 0.12]);
  }

  const palmCount = palmCoords.length;
  // Gently curved segmented palm trunk with organic ring profile (LatheGeometry)
  const trunkPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const ringBump = i % 2 === 0 ? 0.025 : -0.015;
    const rad = THREE.MathUtils.lerp(0.32, 0.17, t) + ringBump;
    trunkPts.push(new THREE.Vector2(rad, t * 5.4));
  }
  const trunkGeo = new THREE.LatheGeometry(trunkPts, 10);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x735133,
    bumpMap: mats.bumpTex,
    bumpScale: 0.045,
    roughness: 0.92,
    metalness: 0.02,
  });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmCount);
  trunkInst.castShadow = !isSoftwareGl;
  trunkInst.receiveShadow = true;

  // Stone planter collars around boulevard palms
  const planterGeo = new THREE.CylinderGeometry(0.85, 0.95, 0.36, 8);
  planterGeo.translate(0, 0.18, 0);
  const planterInst = new THREE.InstancedMesh(planterGeo, mats.sandstoneWall, palmCount);

  // 8 individually arching fronds per palm tree
  const FRONDS_PER_PALM = 8;
  const totalFronds = palmCount * FRONDS_PER_PALM;
  const frondGeo = createArchedPalmFrondGeometry();
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const frondPivotInst = new THREE.InstancedMesh(frondGeo, frondMat, totalFronds);
  frondPivotInst.castShadow = !isSoftwareGl;
  frondPivotInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const frondBaseMatrices: THREE.Matrix4[] = [];

  palmCoords.forEach(([px, pz, sc], idx) => {
    const tiltX = Math.sin(idx * 2.1) * 0.06;
    const tiltZ = Math.cos(idx * 1.7) * 0.06;

    dummy.position.set(px, 0, pz);
    dummy.rotation.set(tiltX, idx * 1.1, tiltZ);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.rotation.set(0, idx * 0.4, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    planterInst.setMatrixAt(idx, dummy.matrix);

    const crownY = 5.32 * sc;
    const crownX = px + Math.sin(tiltZ) * -5.2 * sc;
    const crownZ = pz + Math.sin(tiltX) * 5.2 * sc;

    for (let f = 0; f < FRONDS_PER_PALM; f++) {
      const fi = idx * FRONDS_PER_PALM + f;
      const yaw = (f / FRONDS_PER_PALM) * Math.PI * 2 + idx * 0.45;
      const pitch = f % 2 === 0 ? -0.18 : 0.12;
      dummy.position.set(crownX, crownY, crownZ);
      dummy.rotation.set(pitch, yaw, 0, 'YXZ');
      dummy.scale.set(sc * (0.9 + (f % 3) * 0.08), sc, sc * (0.92 + (f % 2) * 0.14));
      dummy.updateMatrix();
      frondPivotInst.setMatrixAt(fi, dummy.matrix);
      frondBaseMatrices.push(dummy.matrix.clone());

      tint.setHSL(0.29 + ((idx + f) % 5) * 0.012, 0.48, 0.25 + ((idx + f) % 3) * 0.045);
      frondPivotInst.setColorAt(fi, tint);
    }
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  planterInst.instanceMatrix.needsUpdate = true;
  frondPivotInst.instanceMatrix.needsUpdate = true;
  if (frondPivotInst.instanceColor) frondPivotInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  planterInst.computeBoundingSphere();
  scene.add(trunkInst);
  scene.add(planterInst);
  scene.add(frondPivotInst);

  // 6. Ornate Islamic Boulevard Lantern Posts & Wooden Park Benches
  const lampCoords: Array<[number, number]> = [];
  for (let z = -48; z <= 48; z += 16) {
    lampCoords.push([-6.1, z]);
    lampCoords.push([6.1, z]);
  }
  const poleGeo = new THREE.CylinderGeometry(0.065, 0.12, 3.9, 10);
  poleGeo.translate(0, 1.95, 0);
  const lampBaseGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.55, 8);
  lampBaseGeo.translate(0, 0.275, 0);
  const lampHeadGeo = new THREE.OctahedronGeometry(0.26, 1);
  lampHeadGeo.translate(0, 4.08, 0);

  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb347,
    emissiveIntensity: 0.9,
    roughness: 0.18,
  });

  const poles = new THREE.InstancedMesh(poleGeo, mats.darkIron, lampCoords.length);
  const lampBases = new THREE.InstancedMesh(lampBaseGeo, mats.darkIron, lampCoords.length);
  const heads = new THREE.InstancedMesh(lampHeadGeo, lampHeadMat, lampCoords.length);

  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    lampBases.setMatrixAt(i, dummy.matrix);
    heads.setMatrixAt(i, dummy.matrix);
  });
  poles.instanceMatrix.needsUpdate = true;
  lampBases.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  lampBases.computeBoundingSphere();
  heads.computeBoundingSphere();
  scene.add(poles);
  scene.add(lampBases);
  scene.add(heads);

  // Wooden Sidewalk Benches
  const benchSeatGeo = new THREE.BoxGeometry(0.55, 0.12, 1.85);
  benchSeatGeo.translate(0, 0.48, 0);
  const benchCoords: Array<[number, number]> = [
    [-7.6, -2],
    [7.6, -2],
    [-7.6, 22],
    [7.6, 22],
    [-7.6, -22],
    [7.6, -22],
  ];
  const benches = new THREE.InstancedMesh(benchSeatGeo, mats.carvedWood, benchCoords.length);
  benchCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    benches.setMatrixAt(i, dummy.matrix);
  });
  benches.instanceMatrix.needsUpdate = true;
  benches.computeBoundingSphere();
  scene.add(benches);

  // 7. Continuous Sculpted Sandstone Mountain Range encircling the oasis valley
  const mountainMesh = new THREE.Mesh(
    createSculptedMountainRingGeometry(),
    new THREE.MeshStandardMaterial({
      color: 0xcab089,
      bumpMap: mats.bumpTex,
      bumpScale: 0.05,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  mountainMesh.receiveShadow = true;
  scene.add(mountainMesh);

  return {
    frondPivotInst,
    frondBaseMatrices,
    cloudSprites,
    fountainWater,
    fountainStreams,
    lampHeadMat,
    sky,
    updateSkyForPrayer,
  };
}
