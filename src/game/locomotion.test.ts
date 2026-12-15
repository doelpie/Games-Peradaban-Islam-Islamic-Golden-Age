import test from 'node:test';
import assert from 'node:assert/strict';
import { computeHumanoidPose, computeVehicleBodyDynamics } from './locomotion';

test('idle humanoid pose keeps limbs near rest with subtle breathing', () => {
  const p0 = computeHumanoidPose({
    timeSec: 0,
    walkPhase: 0,
    speedNorm: 0,
    turnRate: 0,
    onGround: true,
    verticalVel: 0,
    isSprinting: false,
  });
  const p1 = computeHumanoidPose({
    timeSec: 0.75,
    walkPhase: 0,
    speedNorm: 0,
    turnRate: 0,
    onGround: true,
    verticalVel: 0,
    isSprinting: false,
  });

  assert.equal(Math.abs(p0.leftHipPitch) < 0.01, true);
  assert.equal(Math.abs(p0.rightHipPitch) < 0.01, true);
  assert.notEqual(p0.chestBreathScale, p1.chestBreathScale);
});

test('walking and sprinting produce counter-swinging limbs, knee flexion, and torso lean', () => {
  const walk = computeHumanoidPose({
    timeSec: 1.0,
    walkPhase: Math.PI * 0.35,
    speedNorm: 0.65,
    turnRate: 0.4,
    onGround: true,
    verticalVel: 0,
    isSprinting: false,
  });
  const sprint = computeHumanoidPose({
    timeSec: 1.0,
    walkPhase: Math.PI * 0.35,
    speedNorm: 1.0,
    turnRate: 0.4,
    onGround: true,
    verticalVel: 0,
    isSprinting: true,
  });

  // Opposite leg/arm swing
  assert.equal(walk.leftHipPitch > 0 && walk.rightHipPitch < 0, true);
  assert.equal(walk.leftShoulderPitch < 0 && walk.rightShoulderPitch > 0, true);
  // Knee flexion bends backward (negative angle)
  assert.equal(walk.leftKneePitch < -0.1, true);
  // Sprinting leans forward more aggressively and drives stronger elbow bend
  assert.equal(Math.abs(sprint.spinePitch) > Math.abs(walk.spinePitch), true);
  assert.equal(sprint.rightElbowPitch > walk.rightElbowPitch, true);
});

test('airborne jump pose tucks knees and raises arms naturally', () => {
  const air = computeHumanoidPose({
    timeSec: 2.0,
    walkPhase: 1.0,
    speedNorm: 0.7,
    turnRate: 0,
    onGround: false,
    verticalVel: 5.5,
    isSprinting: false,
  });
  assert.equal(air.leftKneePitch > 0.5, true);
  assert.equal(air.leftShoulderPitch < -0.5, true);
});

test('vehicle body dynamics tilt on throttle, lean on corners, and steer front wheels', () => {
  const accelTurn = computeVehicleBodyDynamics(1, 1, 12, 1.5);
  assert.equal(accelTurn.pitch > 0.01, true);
  assert.equal(accelTurn.roll < -0.02, true);
  assert.equal(accelTurn.steerAngle > 0.3, true);

  const braking = computeVehicleBodyDynamics(-1, 0, 10, 1.5);
  assert.equal(braking.pitch < -0.01, true);
});
