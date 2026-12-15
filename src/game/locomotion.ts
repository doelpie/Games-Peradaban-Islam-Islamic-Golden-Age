export interface HumanoidPose {
  pelvisY: number;
  pelvisRoll: number;
  pelvisYaw: number;
  spinePitch: number;
  spineYaw: number;
  spineRoll: number;
  chestBreathScale: number;
  headYaw: number;
  headPitch: number;
  leftHipPitch: number;
  leftKneePitch: number;
  leftAnklePitch: number;
  rightHipPitch: number;
  rightKneePitch: number;
  rightAnklePitch: number;
  leftShoulderPitch: number;
  leftShoulderRoll: number;
  leftElbowPitch: number;
  rightShoulderPitch: number;
  rightShoulderRoll: number;
  rightElbowPitch: number;
  hemFlareScale: number;
  hemTiltPitch: number;
}

export interface LocomotionInput {
  timeSec: number;
  walkPhase: number;
  speedNorm: number; // 0 = idle, ~0.6 = walk, 1.0 = sprint
  turnRate: number; // rad/s (+ left, - right)
  onGround: boolean;
  verticalVel: number;
  isSprinting: boolean;
}

export function computeHumanoidPose(input: LocomotionInput): HumanoidPose {
  const { timeSec, walkPhase, turnRate, onGround, verticalVel, isSprinting } = input;
  const speed = Math.max(0, Math.min(1.2, input.speedNorm));
  const moveBlend = Math.min(1, speed * 1.35);
  const sprintBoost = isSprinting ? 1.28 : 1.0;

  // Idle breathing & subtle natural weight shift
  const breath = Math.sin(timeSec * 2.1);
  const idleShift = Math.sin(timeSec * 0.85) * (1 - moveBlend);
  const idleHeadScan = Math.sin(timeSec * 0.52) * 0.14 * (1 - moveBlend);

  if (!onGround) {
    const airFactor = Math.max(-1, Math.min(1, verticalVel / 7));
    return {
      pelvisY: 0.04,
      pelvisRoll: 0,
      pelvisYaw: 0,
      spinePitch: 0.12 - airFactor * 0.08,
      spineYaw: 0,
      spineRoll: Math.max(-0.18, Math.min(0.18, turnRate * 0.06)),
      chestBreathScale: 1.02,
      headYaw: 0,
      headPitch: -0.06,
      leftHipPitch: -0.45 - airFactor * 0.25,
      leftKneePitch: 0.85 + Math.max(0, airFactor) * 0.35,
      leftAnklePitch: 0.25,
      rightHipPitch: -0.22 - airFactor * 0.15,
      rightKneePitch: 0.55 + Math.max(0, airFactor) * 0.2,
      rightAnklePitch: 0.18,
      leftShoulderPitch: -0.65 - airFactor * 0.3,
      leftShoulderRoll: 0.28,
      leftElbowPitch: -0.75,
      rightShoulderPitch: -0.5 - airFactor * 0.25,
      rightShoulderRoll: -0.28,
      rightElbowPitch: -0.68,
      hemFlareScale: 1.08,
      hemTiltPitch: -0.14,
    };
  }

  // Two-phase realistic bipedal stride cycle
  const sinL = Math.sin(walkPhase);
  const sinR = Math.sin(walkPhase + Math.PI);
  const cosL = Math.cos(walkPhase);
  const cosR = Math.cos(walkPhase + Math.PI);

  const strideAmp = (0.58 + (isSprinting ? 0.32 : 0)) * moveBlend;

  // Hip swings forward (+negative pitch in Three.js -Z forward convention -> leg forward is +X rotation?
  // Note: With character facing -Z and legs pointing -Y, rotating leg around +X by positive angle swings foot backward (+Z) or forward (-Z):
  // R_x(theta) * (0, -1, 0) = (0, -cos(theta), -sin(theta)). So positive theta swings limb FORWARD (-Z)!
  // Knee bends backward (+Z), so knee flexion is NEGATIVE rotation around +X.
  // Elbow bends forward (-Z), so elbow flexion is POSITIVE rotation around +X.
  const leftHipPitch = sinL * strideAmp;
  const rightHipPitch = sinR * strideAmp;

  // Knee bends strongly during swing-through (when cos > 0) and softens at heel-strike
  const leftSwingKnee = Math.max(0, cosL) * (0.72 + (isSprinting ? 0.45 : 0)) * moveBlend;
  const rightSwingKnee = Math.max(0, cosR) * (0.72 + (isSprinting ? 0.45 : 0)) * moveBlend;
  const leftStanceKnee = Math.max(0, -sinL) * 0.18 * moveBlend;
  const rightStanceKnee = Math.max(0, -sinR) * 0.18 * moveBlend;

  const leftKneePitch = -(leftSwingKnee + leftStanceKnee);
  const rightKneePitch = -(rightSwingKnee + rightStanceKnee);

  const leftAnklePitch = (Math.max(0, -cosL) * 0.28 - Math.max(0, cosL) * 0.18) * moveBlend;
  const rightAnklePitch = (Math.max(0, -cosR) * 0.28 - Math.max(0, cosR) * 0.18) * moveBlend;

  // Opposite arm counter-swing + natural relaxed elbow bend
  const armAmp = (0.48 + (isSprinting ? 0.42 : 0)) * moveBlend;
  const leftShoulderPitch = sinR * armAmp;
  const rightShoulderPitch = sinL * armAmp;

  const baseElbow = 0.16 + (isSprinting ? 0.62 : 0.18) * moveBlend;
  const leftElbowPitch = baseElbow + Math.max(0, sinR) * 0.48 * moveBlend * sprintBoost;
  const rightElbowPitch = baseElbow + Math.max(0, sinL) * 0.48 * moveBlend * sprintBoost;

  // Double-frequency vertical stride bob (lowest at double support, highest at mid-stance)
  const strideBob = Math.abs(Math.cos(walkPhase)) * (isSprinting ? 0.095 : 0.052) * moveBlend;
  const pelvisY = strideBob + breath * 0.006 * (1 - moveBlend);

  // Pelvis & shoulder counter-rotation + banking into turns
  const pelvisYaw = sinL * 0.11 * moveBlend;
  const spineYaw = -sinL * 0.13 * moveBlend + Math.max(-0.22, Math.min(0.22, turnRate * 0.08));
  const pelvisRoll = cosL * 0.045 * moveBlend + idleShift * 0.025;
  const spineRoll =
    -cosL * 0.04 * moveBlend +
    Math.max(-0.16, Math.min(0.16, -turnRate * 0.055 * moveBlend)) -
    idleShift * 0.02;

  // Forward torso lean scales with speed & sprint
  const spinePitch = -((0.06 + (isSprinting ? 0.16 : 0.04)) * moveBlend) + breath * 0.012;

  const headYaw = idleHeadScan + Math.max(-0.32, Math.min(0.32, turnRate * 0.12));
  const headPitch = -spinePitch * 0.65 + breath * 0.015;

  const hemFlareScale = 1 + moveBlend * (isSprinting ? 0.11 : 0.055) + Math.abs(sinL) * 0.03 * moveBlend;
  const hemTiltPitch = -moveBlend * (isSprinting ? 0.14 : 0.06);

  return {
    pelvisY,
    pelvisRoll,
    pelvisYaw,
    spinePitch,
    spineYaw,
    spineRoll,
    chestBreathScale: 1 + breath * 0.018,
    headYaw,
    headPitch,
    leftHipPitch,
    leftKneePitch,
    leftAnklePitch,
    rightHipPitch,
    rightKneePitch,
    rightAnklePitch,
    leftShoulderPitch,
    leftShoulderRoll: 0.07 + 0.05 * moveBlend,
    leftElbowPitch,
    rightShoulderPitch,
    rightShoulderRoll: -(0.07 + 0.05 * moveBlend),
    rightElbowPitch,
    hemFlareScale,
    hemTiltPitch,
  };
}

export interface VehicleBodyDynamics {
  pitch: number; // + nose up (accelerating), - nose down (braking)
  roll: number; // body lean during corners
  steerAngle: number; // front wheel yaw angle
  heaveY: number; // subtle road suspension vibration
}

export function computeVehicleBodyDynamics(
  throttle: number,
  steer: number,
  speedMs: number,
  timeSec: number,
): VehicleBodyDynamics {
  const speedRatio = Math.min(1, Math.abs(speedMs) / 14);
  const pitch = throttle * 0.042 * (1 - speedRatio * 0.35);
  const roll = -steer * 0.068 * speedRatio * Math.sign(speedMs || 1);
  const steerAngle = steer * 0.42;
  const heaveY =
    Math.sin(timeSec * 14 + speedMs * 0.5) * 0.012 * speedRatio +
    Math.sin(timeSec * 2.8) * 0.004;
  return { pitch, roll, steerAngle, heaveY };
}
