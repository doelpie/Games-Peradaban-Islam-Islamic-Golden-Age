import * as THREE from 'three';
import { WORLD_LANDMARKS } from '../game/content';
import {
  BuildableType,
  BuildPlot,
  CharacterGender,
  PrayerTimeId,
  VehicleState,
} from '../game/types';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ScreenPt {
  x: number;
  y: number;
}

const NEAR_PLANE = 1.2;

export function clipPolygonNearPlane(viewPts: Vec3[], near = NEAR_PLANE): Vec3[] {
  const out: Vec3[] = [];
  const n = viewPts.length;
  if (n === 0) return out;

  for (let i = 0; i < n; i++) {
    const curr = viewPts[i];
    const prev = viewPts[(i + n - 1) % n];
    const currInside = curr.z <= -near;
    const prevInside = prev.z <= -near;

    if (currInside !== prevInside) {
      const denom = curr.z - prev.z;
      const t = Math.abs(denom) > 1e-6 ? (-near - prev.z) / denom : 0;
      out.push({
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y),
        z: -near,
      });
    }
    if (currInside) {
      out.push(curr);
    }
  }
  return out;
}

export function projectViewPoint(
  v: Vec3,
  width: number,
  height: number,
  fovDeg: number,
): ScreenPt {
  const fovRad = (fovDeg * Math.PI) / 180;
  const focal = (height * 0.5) / Math.tan(fovRad * 0.5);
  const invZ = 1 / Math.max(0.25, -v.z);
  return {
    x: width * 0.5 + v.x * invZ * focal,
    y: height * 0.5 - v.y * invZ * focal,
  };
}

function shadeHex(hex: number, factor: number): string {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

interface DrawItem {
  depth: number;
  draw: () => void;
}

const PALM_LOCATIONS: Array<[number, number, number]> = (() => {
  const arr: Array<[number, number, number]> = [];
  for (let z = -56; z <= 56; z += 14) {
    if (Math.abs(z - 4) > 8) {
      arr.push([-7.5, z, 1.0]);
      arr.push([7.5, z, 1.04]);
    }
  }
  for (let x = -56; x <= 56; x += 14) {
    if (Math.abs(x) > 10) {
      arr.push([x, -3.5, 0.96]);
      arr.push([x, 11.5, 1.05]);
    }
  }
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const rad = 68 + (i % 3) * 4;
    arr.push([Math.cos(ang) * rad, Math.sin(ang) * rad, 1.0]);
  }
  return arr;
})();

const LAMP_LOCATIONS: Array<[number, number]> = (() => {
  const arr: Array<[number, number]> = [];
  for (let z = -48; z <= 48; z += 16) {
    arr.push([-6.1, z]);
    arr.push([6.1, z]);
  }
  return arr;
})();

export interface FallbackWorldSnapshot {
  timeSec: number;
  prayerTime: PrayerTimeId;
  skyHex: number;
  plots: BuildPlot[];
  plotScales: Map<string, number>;
  missionTargetPos: { x: number; z: number } | null;
  vehicles: VehicleState[];
  player: {
    x: number;
    y: number;
    z: number;
    heading: number;
    gender: CharacterGender;
    visible: boolean;
    limbSwing: number;
    strideBob?: number;
  };
  citizens: Array<{
    x: number;
    z: number;
    heading: number;
    gender: CharacterGender;
    primaryHex: number;
    accentHex: number;
    limbSwing: number;
  }>;
}

export class Canvas3DFallbackRenderer {
  public readonly domElement: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private viewMatrix = new THREE.Matrix4();
  private tmpVec = new THREE.Vector3();
  private currentFov = 58;
  private camPos = new THREE.Vector3();

  constructor() {
    this.domElement = document.createElement('canvas');
    this.domElement.dataset.renderer = 'canvas2d-3d-fallback';
    const ctx = this.domElement.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = ctx;
  }

  public setSize(w: number, h: number) {
    this.width = Math.max(1, Math.floor(w));
    this.height = Math.max(1, Math.floor(h));
    this.domElement.width = this.width;
    this.domElement.height = this.height;
    this.domElement.style.width = `${w}px`;
    this.domElement.style.height = `${h}px`;
  }

  public dispose() {
    // No GPU resources to dispose
  }

  private toView(wx: number, wy: number, wz: number): Vec3 {
    this.tmpVec.set(wx, wy, wz).applyMatrix4(this.viewMatrix);
    return { x: this.tmpVec.x, y: this.tmpVec.y, z: this.tmpVec.z };
  }

  private fillWorldPolygon(pts: Vec3[], fillStyle: string, strokeStyle?: string) {
    const viewPts = pts.map((p) => this.toView(p.x, p.y, p.z));
    const clipped = clipPolygonNearPlane(viewPts);
    if (clipped.length < 3) return;

    const W = this.width;
    const H = this.height;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    const screenPts: ScreenPt[] = [];
    for (let i = 0; i < clipped.length; i++) {
      const sp = projectViewPoint(clipped[i], W, H, this.currentFov);
      const cx = Math.max(-W * 1.5, Math.min(W * 2.5, sp.x));
      const cy = Math.max(-H * 1.5, Math.min(H * 2.5, sp.y));
      minX = Math.min(minX, cx);
      maxX = Math.max(maxX, cx);
      minY = Math.min(minY, cy);
      maxY = Math.max(maxY, cy);
      screenPts.push({ x: cx, y: cy });
    }

    if (maxX < 0 || minX > W || maxY < 0 || minY > H) return;

    const ctx = this.ctx;
    ctx.beginPath();
    for (let i = 0; i < screenPts.length; i++) {
      if (i === 0) ctx.moveTo(screenPts[i].x, screenPts[i].y);
      else ctx.lineTo(screenPts[i].x, screenPts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  private drawRotatedBox(
    cx: number,
    baseY: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    rotY: number,
    colorHex: number,
    strokeColor?: string,
  ) {
    if (h <= 0.01) return;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);

    const tr = (lx: number, ly: number, lz: number): Vec3 => ({
      x: cx + lx * cos + lz * sin,
      y: baseY + ly,
      z: cz - lx * sin + lz * cos,
    });

    const b0 = tr(-hw, 0, -hd);
    const b1 = tr(hw, 0, -hd);
    const b2 = tr(hw, 0, hd);
    const b3 = tr(-hw, 0, hd);
    const t0 = tr(-hw, h, -hd);
    const t1 = tr(hw, h, -hd);
    const t2 = tr(hw, h, hd);
    const t3 = tr(-hw, h, hd);

    const faces: Array<{ pts: Vec3[]; shade: number; mid: Vec3 }> = [
      { pts: [b2, b1, t1, t2], shade: 1.08, mid: tr(hw, h * 0.5, 0) },
      { pts: [b0, b3, t3, t0], shade: 0.74, mid: tr(-hw, h * 0.5, 0) },
      { pts: [b3, b2, t2, t3], shade: 0.96, mid: tr(0, h * 0.5, hd) },
      { pts: [b1, b0, t0, t1], shade: 0.82, mid: tr(0, h * 0.5, -hd) },
      { pts: [t3, t2, t1, t0], shade: 1.15, mid: tr(0, h, 0) },
    ];

    faces.sort((a, b) => {
      const da =
        (a.mid.x - this.camPos.x) ** 2 +
        (a.mid.y - this.camPos.y) ** 2 +
        (a.mid.z - this.camPos.z) ** 2;
      const db =
        (b.mid.x - this.camPos.x) ** 2 +
        (b.mid.y - this.camPos.y) ** 2 +
        (b.mid.z - this.camPos.z) ** 2;
      return db - da;
    });

    for (const f of faces) {
      this.fillWorldPolygon(f.pts, shadeHex(colorHex, f.shade), strokeColor);
    }
  }

  private drawDome(
    cx: number,
    baseY: number,
    cz: number,
    radius: number,
    height: number,
    colorHex: number,
    withGoldFinial = false,
  ) {
    const vBase = this.toView(cx, baseY, cz);
    const vTop = this.toView(cx, baseY + height, cz);
    if (vBase.z > -1.5 || vTop.z > -1.5) return;

    const spBase = projectViewPoint(vBase, this.width, this.height, this.currentFov);
    if (
      spBase.x < -this.width * 0.5 ||
      spBase.x > this.width * 1.5 ||
      spBase.y < -this.height * 0.5 ||
      spBase.y > this.height * 1.5
    ) {
      return;
    }
    const spTop = projectViewPoint(vTop, this.width, this.height, this.currentFov);
    const fovRad = (this.currentFov * Math.PI) / 180;
    const focal = (this.height * 0.5) / Math.tan(fovRad * 0.5);
    const rPx = Math.min(this.width * 0.6, Math.max(2, (radius / -vBase.z) * focal));
    const hPx = Math.min(this.height * 0.6, Math.max(3, Math.abs(spBase.y - spTop.y)));

    const ctx = this.ctx;
    ctx.beginPath();
    ctx.ellipse(spBase.x, spBase.y, rPx, hPx, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = shadeHex(colorHex, 0.94);
    ctx.fill();

    // Sunlit ceramic glaze highlight crescent
    if (rPx > 4 && hPx > 4) {
      ctx.beginPath();
      ctx.ellipse(
        spBase.x - rPx * 0.2,
        spBase.y - hPx * 0.14,
        rPx * 0.54,
        hPx * 0.74,
        0,
        Math.PI,
        0,
      );
      ctx.closePath();
      ctx.fillStyle = shadeHex(colorHex, 1.24);
      ctx.fill();

      // Subtle architectural rib highlight
      ctx.beginPath();
      ctx.ellipse(
        spBase.x - rPx * 0.34,
        spBase.y - hPx * 0.28,
        rPx * 0.16,
        hPx * 0.44,
        0,
        Math.PI,
        0,
      );
      ctx.closePath();
      ctx.fillStyle = shadeHex(colorHex, 1.45);
      ctx.fill();
    }

    if (withGoldFinial) {
      ctx.strokeStyle = '#e5b852';
      ctx.lineWidth = Math.max(1.4, rPx * 0.08);
      ctx.beginPath();
      ctx.moveTo(spTop.x, spTop.y);
      ctx.lineTo(spTop.x, spTop.y - hPx * 0.28);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(spTop.x, spTop.y - hPx * 0.34, Math.max(2, rPx * 0.14), 0.3, Math.PI * 1.45);
      ctx.stroke();
    }
  }

  private drawCharacter(
    x: number,
    y: number,
    z: number,
    heading: number,
    gender: CharacterGender,
    primaryHex: number,
    accentHex: number,
    swing: number,
    strideBob = 0,
  ) {
    const vCheck = this.toView(x, y + 1.0, z);
    if (vCheck.z > -NEAR_PLANE || vCheck.z < -120) return;

    const cos = Math.cos(heading);
    const sin = Math.sin(heading);
    const localToWorld = (lx: number, lz: number) => ({
      wx: x + lx * cos + lz * sin,
      wz: z - lx * sin + lz * cos,
    });

    // Soft grounded shadow quad
    this.fillWorldPolygon(
      [
        { x: x - 0.46, y: 0.03, z: z - 0.46 },
        { x: x + 0.46, y: 0.03, z: z - 0.46 },
        { x: x + 0.46, y: 0.03, z: z + 0.46 },
        { x: x - 0.46, y: 0.03, z: z + 0.46 },
      ],
      'rgba(8, 16, 13, 0.36)',
    );

    const by = y + strideBob;

    if (gender === 'pria') {
      // Tariq: dark cargo trousers, olive-green utility field jacket, crossbody bag strap
      const lFoot = localToWorld(-0.12, -swing * 0.22);
      const rFoot = localToWorld(0.12, swing * 0.22);
      this.drawRotatedBox(lFoot.wx, y, lFoot.wz, 0.14, 0.58, 0.16, heading, 0x262b26);
      this.drawRotatedBox(rFoot.wx, y, rFoot.wz, 0.14, 0.58, 0.16, heading, 0x262b26);

      // Lower cargo & olive field jacket torso
      this.drawRotatedBox(x, by + 0.55, z, 0.48, 0.44, 0.3, heading, 0x2d362c);
      this.drawRotatedBox(x, by + 0.94, z, 0.52, 0.48, 0.33, heading, primaryHex);

      // Crossbody leather messenger bag at side
      const bagPos = localToWorld(0.28, -0.02);
      this.drawRotatedBox(bagPos.wx, by + 0.88, bagPos.wz, 0.14, 0.26, 0.3, heading, 0x4b3b2c);

      // Swinging articulated arms
      const lArm = localToWorld(-0.31, swing * 0.18);
      const rArm = localToWorld(0.31, -swing * 0.18);
      this.drawRotatedBox(lArm.wx, by + 0.88, lArm.wz, 0.13, 0.5, 0.13, heading, primaryHex);
      this.drawRotatedBox(rArm.wx, by + 0.88, rArm.wz, 0.13, 0.5, 0.13, heading, primaryHex);

      // Head + neat sculpted dark hair
      this.drawDome(x, by + 1.44, z, 0.15, 0.22, 0xd49c74, false);
      this.drawRotatedBox(x, by + 1.59, z, 0.25, 0.1, 0.25, heading, 0x241c17);
    } else {
      // Layla: slate-teal tailored modest abaya + draped cream hijab
      this.drawRotatedBox(x, by + 0.06, z, 0.58, 1.05, 0.46, heading, primaryHex);
      this.drawRotatedBox(x, by + 0.92, z, 0.62, 0.52, 0.48, heading, primaryHex);
      const lArm = localToWorld(-0.28, swing * 0.14);
      const rArm = localToWorld(0.28, -swing * 0.14);
      this.drawRotatedBox(lArm.wx, by + 0.84, lArm.wz, 0.12, 0.46, 0.12, heading, primaryHex);
      this.drawRotatedBox(rArm.wx, by + 0.84, rArm.wz, 0.12, 0.46, 0.12, heading, primaryHex);
      this.drawDome(x, by + 1.44, z, 0.18, 0.25, accentHex, false);
    }
  }

  private drawVehicle(v: VehicleState) {
    const isTall = v.kind === 'ambulance' || v.kind === 'van';
    const hullH = isTall ? 0.82 : 0.62;
    const cabH = isTall ? 0.92 : 0.56;
    const cabL = isTall ? 3.0 : 2.05;

    const cos = Math.cos(v.heading);
    const sin = Math.sin(v.heading);
    const tr = (lx: number, lz: number): Vec3 => ({
      x: v.x + lx * cos + lz * sin,
      y: 0.03,
      z: v.z - lx * sin + lz * cos,
    });
    this.fillWorldPolygon(
      [tr(-1.18, -2.35), tr(1.18, -2.35), tr(1.18, 2.35), tr(-1.18, 2.35)],
      'rgba(8, 14, 12, 0.42)',
    );

    // 4 Tires + Alloy Hubs
    for (const [wx, wz] of [
      [-0.96, -1.35],
      [0.96, -1.35],
      [-0.96, 1.35],
      [0.96, 1.35],
    ]) {
      const p = tr(wx, wz);
      this.drawRotatedBox(p.x, 0.04, p.z, 0.3, 0.54, 0.66, v.heading, 0x181b1a);
    }

    // Lower sculpted body + greenhouse + tinted glass + LED lights
    this.drawRotatedBox(v.x, 0.34, v.z, 2.04, hullH, 4.35, v.heading, v.colorHex);
    if (v.kind === 'ambulance') {
      this.drawRotatedBox(v.x, 0.78, v.z, 2.08, 0.22, 4.38, v.heading, 0x14614f);
    }
    this.drawRotatedBox(v.x, 0.34 + hullH, v.z, 1.76, cabH, cabL, v.heading, v.colorHex);
    const wsPos = tr(0, -cabL * 0.5 - 0.04);
    this.drawRotatedBox(wsPos.x, 0.4 + hullH, wsPos.z, 1.6, cabH * 0.72, 0.14, v.heading, 0x2b505b);

    // Glowing LED Headlights & Taillights
    for (const lx of [-0.68, 0.68]) {
      const hl = tr(lx, -2.2);
      this.drawRotatedBox(hl.x, 0.64, hl.z, 0.38, 0.15, 0.1, v.heading, 0xfff0b3);
      const tl = tr(lx, 2.2);
      this.drawRotatedBox(tl.x, 0.68, tl.z, 0.4, 0.15, 0.1, v.heading, 0xd62424);
    }
  }

  private drawPalmTree(px: number, pz: number, sc: number, timeSec: number) {
    // Stone planter & tapered trunk
    this.drawRotatedBox(px, 0, pz, 1.15 * sc, 0.35, 1.15 * sc, 0.2, 0xdccbb0);
    this.drawRotatedBox(px, 0.35, pz, 0.4 * sc, 4.9 * sc, 0.4 * sc, 0.3, 0x735133);

    // 6 Arching Feathered Palm Fronds swaying gently in the wind
    const topY = 5.15 * sc;
    const sway = Math.sin(timeSec * 1.45 + px * 0.2 + pz * 0.17) * 0.22;
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2 + 0.35;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      const midX = px + dx * 1.15 * sc;
      const midZ = pz + dz * 1.15 * sc;
      const tipX = px + dx * 2.25 * sc;
      const tipZ = pz + dz * 2.25 * sc;
      const perpX = -dz * 0.36 * sc;
      const perpZ = dx * 0.36 * sc;

      const shade = f % 2 === 0 ? '#2e6f3d' : '#3a8448';
      this.fillWorldPolygon(
        [
          { x: px, y: topY + 0.15, z: pz },
          { x: midX + perpX, y: topY + 0.58 * sc + sway * 0.5, z: midZ + perpZ },
          { x: tipX, y: topY - 0.12 * sc + sway, z: tipZ },
          { x: midX - perpX, y: topY + 0.58 * sc + sway * 0.5, z: midZ - perpZ },
        ],
        shade,
      );
    }
  }

  private drawBuildable(plot: BuildPlot, scaleY: number) {
    const { x, z, rotationY, builtType } = plot;
    if (!builtType) {
      this.drawRotatedBox(x, 0.02, z, 9.8, 0.1, 9.8, rotationY, 0xc9b38c, 'rgba(200,162,83,0.6)');
      for (const [bx, bz] of [
        [-4.5, -4.5],
        [4.5, -4.5],
        [-4.5, 4.5],
        [4.5, 4.5],
      ]) {
        this.drawRotatedBox(x + bx, 0.1, z + bz, 0.45, 0.75, 0.45, 0, 0xd9a441);
      }
      return;
    }

    const s = Math.max(0.15, scaleY);
    this.drawRotatedBox(x, 0.02, z, 10, 0.25 * s, 10, rotationY, 0xe4d7be);

    if (builtType === 'rumah') {
      this.drawRotatedBox(x, 0.27 * s, z - 1.0, 6.4, 4.2 * s, 5.2, rotationY, 0xeadbc2);
      this.drawRotatedBox(x, 0.27 * s, z + 3.7, 7.6, 1.7 * s, 0.35, rotationY, 0xf1e7d3);
      this.drawRotatedBox(x, 0.27 * s, z + 3.75, 1.8, 2.0 * s, 0.4, rotationY, 0x6b4423);
    } else if (builtType === 'masjid') {
      this.drawRotatedBox(x - 0.4, 0.27 * s, z, 7.4, 4.2 * s, 7.0, rotationY, 0xeadbc2);
      this.drawDome(x - 0.4, 4.45 * s, z, 2.4, 2.5 * s, 0x125e4c, true);
      this.drawRotatedBox(x + 3.7, 0.27 * s, z - 3.0, 1.2, 8.2 * s, 1.2, rotationY, 0xf3ead8);
      this.drawDome(x + 3.7, 8.45 * s, z - 3.0, 0.65, 1.5 * s, 0x125e4c, false);
    } else if (builtType === 'sekolah') {
      this.drawRotatedBox(x, 0.27 * s, z - 1.0, 8.2, 4.1 * s, 5.2, rotationY, 0xe8d9be);
      this.drawDome(x, 4.35 * s, z - 1.0, 2.0, 2.0 * s, 0x166d6a, true);
    } else {
      this.drawRotatedBox(x, 0.27 * s, z - 0.5, 8.2, 4.6 * s, 6.0, rotationY, 0xf3ece0);
      this.drawRotatedBox(x, 2.4 * s, z + 3.2, 4.2, 0.3 * s, 2.2, rotationY, 0x125e4c);
      this.drawDome(x, 4.85 * s, z - 0.5, 1.7, 1.6 * s, 0x125e4c, false);
    }
  }

  public render(camera: THREE.PerspectiveCamera, snap: FallbackWorldSnapshot) {
    camera.updateMatrixWorld(true);
    this.viewMatrix.copy(camera.matrixWorldInverse);
    this.camPos.copy(camera.position);
    this.currentFov = camera.fov;

    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;

    // 1. Atmospheric Multi-Stop Sunlit Sky + Horizon Haze + Soft Cumulus Clouds + Mountain Silhouette
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const fovRad = (camera.fov * Math.PI) / 180;
    const focal = (H * 0.5) / Math.tan(fovRad * 0.5);
    const pitchTan = fwd.y / Math.max(0.15, Math.hypot(fwd.x, fwd.z));
    const horizonY = Math.max(0, Math.min(H, H * 0.5 + pitchTan * focal));

    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(40, horizonY));
    skyGrad.addColorStop(0, shadeHex(snap.skyHex, 0.65));
    skyGrad.addColorStop(0.62, shadeHex(snap.skyHex, 1.02));
    skyGrad.addColorStop(1, '#f4e6cf');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle sunlit clouds drifting horizontally across the upper sky
    const cloudDrift = (snap.timeSec * 8) % (W + 320);
    ctx.fillStyle =
      snap.prayerTime === 'Isya' ? 'rgba(90, 110, 140, 0.16)' : 'rgba(255, 251, 244, 0.48)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 310 + cloudDrift) % (W + 320)) - 160;
      const cy = Math.max(24, horizonY * (0.2 + (i % 3) * 0.17));
      ctx.beginPath();
      ctx.ellipse(cx, cy, 85 + (i % 2) * 25, 18 + (i % 3) * 5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 38, cy - 8, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant organic mountain ridge silhouette right above horizon
    const camYaw = Math.atan2(fwd.x, fwd.z);
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 2);
    for (let x = 0; x <= W; x += 32) {
      const ang = camYaw + (x / W - 0.5) * 1.4;
      const ridgeH =
        Math.max(
          0,
          Math.sin(ang * 4.5 + 0.5) * 26 +
            Math.sin(ang * 9.5 + 2.1) * 14 +
            Math.cos(ang * 15) * 6 +
            28,
        ) * 0.85;
      ctx.lineTo(x, horizonY - ridgeH);
    }
    ctx.lineTo(W, horizonY + 2);
    ctx.closePath();
    ctx.fillStyle =
      snap.prayerTime === 'Isya' ? '#1c2c38' : '#cdb899';
    ctx.fill();

    // Warm sunlit desert valley ground gradient
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    groundGrad.addColorStop(0, '#d8c39e');
    groundGrad.addColorStop(1, '#bda074');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // 2. Ground Pavements, Sidewalks, Asphalt Boulevard & Crosswalks
    const drawGroundRect = (cx: number, cz: number, rw: number, rd: number, fill: string) => {
      const hw = rw * 0.5;
      const hd = rd * 0.5;
      this.fillWorldPolygon(
        [
          { x: cx - hw, y: 0.02, z: cz - hd },
          { x: cx + hw, y: 0.02, z: cz - hd },
          { x: cx + hw, y: 0.02, z: cz + hd },
          { x: cx - hw, y: 0.02, z: cz + hd },
        ],
        fill,
      );
    };

    // East Coastal Turquoise Harbor Water
    for (let hz = -84; hz <= 84; hz += 28) {
      drawGroundRect(66, hz, 102, 28.4, '#2a8f9a');
    }
    // East Campus Marble Quay Terrace
    drawGroundRect(27, 8, 24, 92, '#e3d8c3');

    // Central Civic Courtyard
    for (let gx = -18; gx <= 6; gx += 18) {
      for (let gz = -30; gz <= 6; gz += 18) {
        drawGroundRect(gx, gz, 18, 18, '#e3d8c3');
      }
    }
    // Segmented Asphalt Boulevards & Raised Sidewalks
    for (let seg = -60; seg <= 60; seg += 12) {
      drawGroundRect(-6.9, seg, 2.5, 12.1, '#e6d9c2');
      drawGroundRect(6.9, seg, 2.5, 12.1, '#e6d9c2');
      drawGroundRect(0, seg, 10.6, 12.1, '#474c50');
      if (seg <= 30) {
        drawGroundRect(seg, 4, 12.1, 10.2, '#474c50');
      }
      if (Math.abs(seg - 4) > 7) {
        drawGroundRect(0, seg, 0.24, 4.2, 'rgba(240, 228, 192, 0.72)');
      }
      if (seg <= 12 && seg >= -48) {
        drawGroundRect(seg, -52, 12.1, 8.5, '#43484c');
        drawGroundRect(seg, 52, 12.1, 8.5, '#43484c');
      }
      drawGroundRect(-52, seg, 8.5, 12.1, '#43484c');
    }

    // Crisp Crosswalk Zebra Stripes
    for (const cz of [-2.4, 10.4]) {
      for (let i = -3; i <= 3; i++) {
        drawGroundRect(i * 1.32, cz, 0.65, 2.1, 'rgba(245, 240, 228, 0.85)');
      }
    }

    // 3. Collect all 3D objects & Painter's-algorithm depth sort
    const items: DrawItem[] = [];
    const distSq = (x: number, z: number) =>
      (x - this.camPos.x) ** 2 + (z - this.camPos.z) ** 2;

    // Monorail Viaduct & Moving Tram on coastal harbor edge (x = 18.8)
    const tramZ = Math.sin(snap.timeSec * 0.14) * 60;
    items.push({
      depth: distSq(18.8, tramZ),
      draw: () => {
        this.drawRotatedBox(18.8, 7.6, tramZ, 3.0, 2.8, 18.0, 0, 0xf0f4f5);
        this.drawRotatedBox(18.8, 8.2, tramZ, 3.1, 0.7, 16.0, 0, 0x164a5b);
      },
    });
    for (let mz = -44; mz <= 44; mz += 22) {
      items.push({
        depth: distSq(18.8, mz),
        draw: () => {
          this.drawRotatedBox(18.8, 0, mz, 2.2, 7.6, 2.0, 0, 0xd9c7a6);
        },
      });
    }

    // Grand Waterfront Mosque silhouetted across the bay (x = 74, z = -28)
    items.push({
      depth: distSq(74, -28),
      draw: () => {
        this.drawRotatedBox(74, 0, -28, 36, 1.4, 32, 0, 0xe7dec9);
        this.drawRotatedBox(74, 1.4, -28, 22, 9.2, 20, 0, 0xeee5d3);
        this.drawDome(74, 10.6, -28, 6.8, 8.2, 0x1c7f8e, true);
        for (const [mx, mz] of [
          [-12, -11],
          [12, -11],
          [-12, 11],
          [12, 11],
        ]) {
          this.drawRotatedBox(74 + mx, 1.4, -28 + mz, 2.2, 27, 2.2, 0, 0xf2e9d8);
          this.drawDome(74 + mx, 28.4, -28 + mz, 1.15, 4.2, 0x1c7f8e, true);
        }
      },
    });

    // Courtyard Marble Fountain at (12.2, -16.2)
    items.push({
      depth: distSq(12.2, -16.2),
      draw: () => {
        this.drawRotatedBox(12.2, 0, -16.2, 4.8, 0.55, 4.8, 0.4, 0xf2e9d8);
        this.drawRotatedBox(12.2, 0.48, -16.2, 4.1, 0.14, 4.1, 0.4, 0x298d99);
        this.drawRotatedBox(12.2, 0.55, -16.2, 0.9, 1.3, 0.9, 0, 0xf4ecdc);
        const splashH = 0.35 + Math.abs(Math.sin(snap.timeSec * 4.5)) * 0.45;
        this.drawDome(12.2, 1.85, -16.2, 0.6, splashH, 0xcff4ff, false);
      },
    });

    // Landmarks
    for (const lm of WORLD_LANDMARKS) {
      items.push({
        depth: distSq(lm.x, lm.z),
        draw: () => {
          if (lm.kind === 'masjid_jami') {
            this.drawRotatedBox(lm.x, 0, lm.z, 22, 0.52, 18, 0, 0xe7dec9);
            this.drawRotatedBox(lm.x, 0.52, lm.z - 0.8, 15.2, 6.4, 11.6, 0, 0xe8d9be);
            this.drawRotatedBox(lm.x, 6.4, lm.z - 0.8, 15.5, 0.24, 11.9, 0, 0xd9a441);
            this.drawRotatedBox(lm.x, 0.52, lm.z + 5.0, 2.7, 3.7, 0.35, 0, 0x5c391c);
            for (const wx of [-4.6, -2.5, 2.5, 4.6]) {
              this.drawRotatedBox(lm.x + wx, 3.2, lm.z + 5.05, 1.0, 1.8, 0.18, 0, 0x2a4d57);
            }
            for (let i = -2; i <= 2; i++) {
              this.drawRotatedBox(lm.x + i * 2.8, 0.52, lm.z + 7.9, 0.55, 4.1, 0.55, 0, 0xf4ecdc);
            }
            this.drawRotatedBox(lm.x, 4.6, lm.z + 6.6, 14.2, 0.42, 3.4, 0, 0xf4ecdc);
            for (const [cx, cz] of [
              [-5.5, -4.5],
              [5.5, -4.5],
              [-5.5, 2.9],
              [5.5, 2.9],
            ]) {
              this.drawDome(lm.x + cx, 6.95, lm.z + cz, 1.18, 1.4, 0x125e4c, true);
            }
            this.drawDome(lm.x, 7.0, lm.z - 0.8, 3.92, 4.6, 0x125e4c, true);
            for (const mx of [-9.4, 9.4]) {
              this.drawRotatedBox(lm.x + mx, 0.52, lm.z - 5.2, 1.8, 14.0, 1.8, 0, 0xf3ead8);
              this.drawRotatedBox(lm.x + mx, 9.8, lm.z - 5.2, 2.35, 0.45, 2.35, 0, 0xd9a441);
              this.drawRotatedBox(lm.x + mx, 13.0, lm.z - 5.2, 2.35, 0.45, 2.35, 0, 0xd9a441);
              this.drawDome(lm.x + mx, 14.5, lm.z - 5.2, 0.85, 2.7, 0x125e4c, true);
            }
          } else if (lm.kind === 'souq_market') {
            this.drawRotatedBox(lm.x, 0, lm.z - 2.2, 13.2, 4.2, 4.6, 0, 0xe4d4b7);
            const cols = [0x9e3b24, 0x1b634d, 0xb88028, 0x225475];
            for (let i = 0; i < 4; i++) {
              const sx = lm.x - 4.5 + i * 3.0;
              this.drawRotatedBox(sx, 0, lm.z + 1.85, 2.3, 1.0, 1.15, 0, 0x5c391c);
              this.drawRotatedBox(sx, 2.7, lm.z + 1.65, 2.65, 0.2, 3.2, 0, cols[i]);
            }
          } else if (lm.kind === 'jamiah_campus') {
            this.drawRotatedBox(lm.x, 0, lm.z - 0.8, 14.0, 5.4, 7.8, 0, 0xe8d9be);
            this.drawDome(lm.x, 5.4, lm.z - 0.8, 2.7, 3.0, 0x166d6a, true);
            this.drawRotatedBox(lm.x + 5.6, 0, lm.z + 2.3, 2.5, 8.8, 2.5, 0, 0xf3ead8);
            this.drawDome(lm.x + 5.6, 8.8, lm.z + 2.3, 1.18, 1.45, 0x166d6a, false);
          } else if (lm.kind === 'mustasyfa_hospital') {
            this.drawRotatedBox(lm.x, 0, lm.z - 0.5, 14.0, 5.8, 8.2, 0, 0xf3ece0);
            this.drawRotatedBox(lm.x, 3.0, lm.z + 5.0, 6.4, 0.34, 3.0, 0, 0x125e4c);
            this.drawDome(lm.x, 5.8, lm.z - 0.5, 2.15, 2.1, 0x125e4c, true);
          } else {
            this.drawRotatedBox(lm.x, 0, lm.z, 10.6, 5.2, 10.0, 0, 0xe5d5b8);
            this.drawDome(lm.x, 5.2, lm.z, 3.3, 3.1, 0xd9a441, true);
          }
        },
      });
    }

    // Build Plots
    for (const pl of snap.plots) {
      const sc = snap.plotScales.get(pl.id) ?? 1.0;
      items.push({
        depth: distSq(pl.x, pl.z),
        draw: () => this.drawBuildable(pl, sc),
      });
    }

    // Multi-Frond Palms
    for (const [px, pz, sc] of PALM_LOCATIONS) {
      const d = distSq(px, pz);
      if (d > 115 * 115) continue;
      items.push({
        depth: d,
        draw: () => this.drawPalmTree(px, pz, sc, snap.timeSec),
      });
    }

    // Street Lanterns
    for (const [lx, lz] of LAMP_LOCATIONS) {
      items.push({
        depth: distSq(lx, lz),
        draw: () => {
          this.drawRotatedBox(lx, 0, lz, 0.16, 3.9, 0.16, 0, 0x1e2524);
          this.drawDome(lx, 3.9, lz, 0.24, 0.36, 0xffd578, false);
        },
      });
    }

    // Vehicles
    for (const veh of snap.vehicles) {
      items.push({
        depth: distSq(veh.x, veh.z),
        draw: () => this.drawVehicle(veh),
      });
    }

    // Citizens
    for (const c of snap.citizens) {
      items.push({
        depth: distSq(c.x, c.z),
        draw: () =>
          this.drawCharacter(
            c.x,
            0,
            c.z,
            c.heading,
            c.gender,
            c.primaryHex,
            c.accentHex,
            c.limbSwing,
            Math.abs(Math.cos(c.z * 2.2)) * 0.04,
          ),
      });
    }

    // Protagonist
    if (snap.player.visible) {
      const p = snap.player;
      items.push({
        depth: distSq(p.x, p.z),
        draw: () =>
          this.drawCharacter(
            p.x,
            p.y,
            p.z,
            p.heading,
            p.gender,
            p.gender === 'pria' ? 0x4c5844 : 0x1f3f4a,
            p.gender === 'pria' ? 0x2d362c : 0xe8dfd0,
            p.limbSwing,
            p.strideBob ?? 0,
          ),
      });
    }

    // Mission Waypoint Beacon
    if (snap.missionTargetPos) {
      const wx = snap.missionTargetPos.x;
      const wz = snap.missionTargetPos.z;
      items.push({
        depth: distSq(wx, wz) - 0.5,
        draw: () => {
          this.fillWorldPolygon(
            [
              { x: wx - 0.9, y: 0.1, z: wz },
              { x: wx + 0.9, y: 0.1, z: wz },
              { x: wx + 0.45, y: 13, z: wz },
              { x: wx - 0.45, y: 13, z: wz },
            ],
            'rgba(245, 196, 81, 0.24)',
          );
        },
      });
    }

    items.sort((a, b) => b.depth - a.depth);
    for (const item of items) {
      item.draw();
    }
  }
}
