import test from 'node:test';
import assert from 'node:assert/strict';
import { clipPolygonNearPlane, projectViewPoint } from './canvas3dFallback';

test('clipPolygonNearPlane retains polygons fully in front of camera and clips crossing quads', () => {
  // Fully behind camera (z > -0.3) -> clipped out completely
  const behind = clipPolygonNearPlane([
    { x: -1, y: 0, z: 2 },
    { x: 1, y: 0, z: 2 },
    { x: 1, y: 1, z: 5 },
  ]);
  assert.equal(behind.length, 0);

  // Quad crossing from z = -10 (in front) to z = +4 (behind camera) -> clipped cleanly at z = -0.3
  const crossing = clipPolygonNearPlane(
    [
      { x: -2, y: 0, z: -10 },
      { x: 2, y: 0, z: -10 },
      { x: 2, y: 0, z: 4 },
      { x: -2, y: 0, z: 4 },
    ],
    0.3,
  );
  assert.equal(crossing.length, 4);
  for (const pt of crossing) {
    assert.ok(pt.z <= -0.3 + 1e-6);
  }
});

test('projectViewPoint maps camera center (-Z) to exact screen center', () => {
  const center = projectViewPoint({ x: 0, y: 0, z: -15 }, 1440, 900, 58);
  assert.equal(Math.round(center.x), 720);
  assert.equal(Math.round(center.y), 450);
});
