import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { campusSurfaces } from '../scripts/campus-textures.mjs';

import * as journey from '../src/features/landing/campusJourney.ts';
import { campusPoint } from '../src/features/landing/campusLayout.ts';

test('tour completes in 20 seconds and covers all sides of the map', () => {
  const { campusViews: views, TOUR_DURATION_MS: duration } = journey;
  assert.equal(views.length, 10);
  assert.equal(duration, 20000);
  assert.ok(views.some(({ position: [x] }) => x < -100));
  assert.ok(views.some(({ position: [x] }) => x > 100));
  assert.ok(views.some(({ position: [, , z] }) => z < -100));
  assert.ok(views.some(({ position: [, , z] }) => z > 100));
  assert.ok(views.some(({ position: [, y] }) => y > 150));
});

test('reload and reset start outside gate A, looking into the campus from the west', () => {
  const first = journey.campusViews[0];
  assert.equal(first.name, 'Cổng A');
  assert.ok(first.position[0] < -100);
  assert.ok(Math.abs(first.position[0]) > Math.abs(first.position[2]) * 2);
  assert.ok(Math.abs(first.target[0]) < 15 && Math.abs(first.target[2]) < 15);
});

const tourSource = readFileSync(
  new URL('../src/features/landing/campusTour.ts', import.meta.url),
  'utf8',
);
const tourCode = ts.transpileModule(tourSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const tourModule = {};
new Function('require', 'exports', tourCode)((name) => {
  if (name === 'three') return THREE;
  if (name === './campusJourney') return journey;
  throw new Error(`Unexpected module: ${name}`);
}, tourModule);

test('cinematic flight goes through the campus and keeps a smooth closed seam', () => {
  const tour = tourModule.createCampusTour();
  const target = new THREE.Vector3();
  const epsilon = 0.00001;
  const total = journey.campusFlightBeats.reduce((sum, beat) => sum + beat, 0);
  assert.equal(journey.campusFlightBeats.length, journey.campusFlight.length);
  assert.ok(Math.min(...journey.campusFlightBeats) > 0);
  assert.ok(Math.max(...journey.campusFlightBeats) / Math.min(...journey.campusFlightBeats) > 2);
  for (const axis of [0, 2]) {
    assert.ok(journey.campusFlight.some(({ position }) => position[axis] > 100));
    assert.ok(journey.campusFlight.some(({ position }) => position[axis] < -100));
  }
  let elapsed = 0;
  const at = (phase) => {
    const position = new THREE.Vector3();
    tour.sample(phase, position, target);
    return position;
  };
  for (let index = 0; index < journey.campusFlight.length; index++) {
    const phase = elapsed / total;
    elapsed += journey.campusFlightBeats[index];
    const position = at(phase);
    assert.ok(
      position.distanceTo(new THREE.Vector3(...journey.campusFlight[index].position)) < 0.001,
    );
    const incoming = position.clone().sub(at(phase - epsilon));
    const outgoing = at(phase + epsilon).sub(position);
    assert.ok(incoming.length() > 0.0001 && outgoing.length() > 0.0001);
    assert.ok(
      Math.abs(incoming.length() / outgoing.length() - 1) < 0.02,
      'Speed must join smoothly at each shot',
    );
    assert.ok(incoming.normalize().dot(outgoing.normalize()) > 0.999);
  }
  assert.ok(at(0).distanceTo(at(1)) < 1e-8);
  let inside = 0,
    aerial = 0;
  const views = new Set();
  const speeds = { inside: [], aerial: [] };
  for (let index = 0; index <= 1000; index++) {
    const position = new THREE.Vector3();
    const pose = tour.sample(index / 1000, position, target);
    views.add(pose.view);
    if (Math.abs(position.x) < 55 && Math.abs(position.z) < 55 && position.y < 20) inside++;
    if (Math.hypot(position.x, position.z) > 120 && position.y > 70) aerial++;
    const speed = at(index / 1000 + epsilon).distanceTo(position) / epsilon;
    if (Math.abs(position.x) < 55 && Math.abs(position.z) < 55 && position.y < 20)
      speeds.inside.push(speed);
    if (Math.hypot(position.x, position.z) > 120 && position.y > 70) speeds.aerial.push(speed);
    assert.ok(position.y > 4);
    assert.ok(position.distanceTo(target) > 8);
    assert.ok(pose.fov >= 34 && pose.fov <= 64);
  }
  assert.ok(inside > 200, 'The flight must spend time between buildings, not just outside the map');
  assert.ok(aerial > 200, 'The flight must also cover the full campus from above');
  const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  assert.ok(
    average(speeds.aerial) > average(speeds.inside) * 2,
    'Aerial transfers should be faster than architectural reveals',
  );
  assert.equal(views.size, journey.campusViews.length);
});

const framingCode = ts.transpileModule(
  readFileSync(new URL('../src/features/landing/campusFraming.ts', import.meta.url), 'utf8'),
  {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  },
).outputText;
const framing = {};
new Function('require', 'exports', framingCode)((name) => {
  if (name === 'three') return THREE;
  throw new Error(`Unexpected module: ${name}`);
}, framing);

test('campus surface images travel inside the GLB and have UVs on every textured mesh', () => {
  const bytes = readFileSync(new URL('../public/models/uit-campus.glb', import.meta.url));
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
  const binaryStart = 28 + jsonLength;
  for (const [name, file] of Object.entries(campusSurfaces)) {
    const materialIndex = gltf.materials.findIndex((material) => material.name === name);
    const descriptor = gltf.materials[materialIndex].pbrMetallicRoughness.baseColorTexture;
    const image = gltf.images[gltf.textures[descriptor.index].source];
    const view = gltf.bufferViews[image.bufferView];
    const start = binaryStart + (view.byteOffset ?? 0);
    const source = readFileSync(new URL('../assets/campus-materials/' + file, import.meta.url));
    assert.ok(view.byteLength >= source.length && view.byteLength < source.length + 4);
    assert.deepEqual(bytes.subarray(start, start + source.length), source);
    const primitives = gltf.meshes
      .flatMap((mesh) => mesh.primitives)
      .filter((primitive) => primitive.material === materialIndex);
    assert.ok(
      primitives.length > 0 && primitives.every((p) => p.attributes.TEXCOORD_0 != null),
      name,
    );
  }
});

async function loadModel() {
  const bytes = readFileSync(new URL('../public/models/uit-campus.glb', import.meta.url));
  // These tests raycast the real meshes. Browser QA covers image decoding and shading.
  const loader = new GLTFLoader().register(() => ({
    name: 'geometry-test-textures',
    loadTexture: async () => new THREE.Texture(),
  }));
  const { scene } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  );
  scene.updateMatrixWorld(true);
  return scene;
}

test('expanded overview canvas preserves camera distance and pixel scale without cutting the map', async () => {
  const points = framing.campusFramePoints(await loadModel());
  const views = journey.campusViews
    .filter((view) => !view.detailFov)
    .map((view) => ({
      position: new THREE.Vector3(...view.position),
      target: new THREE.Vector3(...view.target),
    }));
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8)
    for (const elevation of [0.3, 0.6, 1.1])
      views.push({
        position: new THREE.Vector3(
          170 * Math.cos(angle),
          170 * Math.tan(elevation),
          170 * Math.sin(angle),
        ),
        target: new THREE.Vector3(0, 6, 0),
      });
  const projected = new THREE.Vector3();
  for (const [width, height, availableWidth] of [
    [350, 210, 350],
    [771, 400, 771],
    [380, 390, 380],
    [534, 500, 1014],
    [771, 560, 1430],
    [771, 620, 1830],
  ]) {
    for (const view of views) {
      const camera = new THREE.PerspectiveCamera(
        framing.CAMPUS_OVERVIEW_FOV,
        width / height,
        0.25,
        700,
      );
      camera.position.copy(view.position);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      const size = framing.frameCampusOverview(camera, points, width, height, availableWidth);
      assert.ok(camera.position.equals(view.position), 'Framing must never back the camera away');
      assert.ok(size.width <= availableWidth + 1);
      if (availableWidth > 1000) {
        const referenceFov = THREE.MathUtils.radToDeg(
          2 *
            Math.atan(
              Math.tan(THREE.MathUtils.degToRad(34) / 2) * Math.max(1, (1.3 * height) / width),
            ),
        );
        assert.ok(
          Math.abs(camera.fov - referenceFov) < 1e-6,
          'Desktop framing must preserve the original magnification',
        );
      }
      for (const point of points) {
        projected.copy(point).project(camera);
        assert.ok(
          Math.abs(projected.x) < 0.963 && Math.abs(projected.y) < 0.963,
          `Clipped campus at width ${width}: ${projected.toArray()}`,
        );
      }
    }
  }
});

test('building views frame their subject in the desktop and mobile interaction viewport', async () => {
  const model = await loadModel();
  const buildings = {
    'Tòa nhà E': 'E_glass_tower',
    'Giảng đường C': 'C_long_teaching_wing',
    'Sân nhà B': 'B_curved_courtyard',
    'Nhà A · Thư viện': 'A_teaching_block',
  };
  for (const view of journey.campusViews.filter((v) => v.detailFov)) {
    const subject = model.getObjectByName(buildings[view.name]);
    for (const aspect of [1.5, 2.1]) {
      const camera = new THREE.PerspectiveCamera(view.detailFov, aspect, 0.25, 700);
      camera.position.fromArray(view.position);
      camera.lookAt(new THREE.Vector3(...view.target));
      camera.updateMatrixWorld();
      const projected = new THREE.Box2();
      const point = new THREE.Vector3();
      for (const mesh of subject.children) {
        const vertices = mesh.geometry.attributes.position;
        for (let i = 0; i < vertices.count; i++) {
          point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).project(camera);
          projected.expandByPoint(new THREE.Vector2(point.x, point.y));
        }
      }
      assert.ok(projected.containsPoint(new THREE.Vector2()), view.name);
      assert.ok(projected.max.x - projected.min.x > 0.4, view.name);
    }
  }
});

function groundRay(u, v) {
  return new THREE.Raycaster(
    new THREE.Vector3(...campusPoint(u, 100, v)),
    new THREE.Vector3(0, -1, 0),
  );
}

test('the two gates, parking and sports grounds sit inside a single continuous campus parcel', async () => {
  const scene = await loadModel();
  const land = scene.getObjectByName('Landscape');
  const foundation = land.children.find((child) => child.material.name === 'stone');
  for (const group of [
    land,
    ...scene
      .getObjectByName('UIT_reference_campus')
      .children.filter(
        (child) => child.name.startsWith('Sports_') || child.name === 'Parking_shelters',
      ),
  ]) {
    for (const mesh of group.children.filter((child) =>
      ['road', 'courtGreen', 'shelterBlue'].includes(child.material.name),
    )) {
      const vertices = mesh.geometry.attributes.position;
      const ray = groundRay(0, 0);
      for (let i = 0; i < vertices.count; i++) {
        const p = new THREE.Vector3()
          .fromBufferAttribute(vertices, i)
          .applyMatrix4(mesh.matrixWorld);
        ray.ray.origin.set(p.x, 100, p.z);
        assert.ok(
          ray.intersectObject(foundation).length,
          `${group.name} outside the campus at ${p.x},${p.z}`,
        );
      }
    }
  }
  for (const [u, v] of [
    [27.2, 51],
    [35.2, -45.1],
  ]) {
    assert.ok(
      groundRay(u, v)
        .intersectObject(land, true)
        .some((hit) => hit.object.material.name === 'road'),
    );
  }
});

test('gate-facing plan locates the connected A wings, B courtyard, diagonal C, D and tower E', async () => {
  const scene = await loadModel();
  function roof(name, u, v) {
    const group = scene.getObjectByName(name);
    assert.ok(group, name);
    const hit = groundRay(u, v).intersectObject(group, true)[0];
    assert.ok(hit, `Missing ${name} at ${u}, ${v}`);
    return hit.point.y;
  }
  const a = roof('A_teaching_block', 12, 13);
  roof('A_library', -5.5, 22);
  roof('A_connecting_wing', 2.7, 18.8);
  const b = roof('B_curved_courtyard', -4, -18);
  assert.ok(roof('B_curved_courtyard', 6.9, -17.8) < 1, 'Stage must be open to the sky');
  roof('C_long_teaching_wing', 22, -26);
  const c = roof('C_long_teaching_wing', 40, -5);
  const d = roof('D_student_union', 42.3, -39.9);
  const e = roof('E_glass_tower', 33.3, 6.5);
  assert.ok(e > b * 1.5 && b > a * 1.6 && b > c * 1.6 && c > d);
  roof('Student_services', -15.1, -36.3);
});

test('the C atrium exposes its pool and the football pitch sits behind C near gate B', async () => {
  const model = await loadModel();
  const wing = model.getObjectByName('C_long_teaching_wing');
  const water = wing.children.find((mesh) => mesh.material.name === 'water');
  assert.ok(water);
  const point = wing.localToWorld(new THREE.Vector3(-4.15, 20, 0));
  const ray = new THREE.Raycaster(point, new THREE.Vector3(0, -1, 0));
  assert.equal(ray.intersectObject(wing, true)[0].object, water);
  assert.ok(
    groundRay(38.8, -28.8).intersectObject(model.getObjectByName('Sports_football'), true).length,
  );
});

test('sports courts flank the service hall and the back of C, clear of the teaching buildings', async () => {
  const model = await loadModel();
  const root = model.getObjectByName('UIT_reference_campus');
  const courts = root.children.filter((group) => group.name.startsWith('Sports_'));
  const buildings = root.children.filter((group) =>
    /^(A_|B_|C_|D_|E_|Student_services)/.test(group.name),
  );
  const centres = courts.map((group) => group.position);
  assert.ok(centres.some((p) => p.x < -20 && p.z < -20));
  assert.ok(centres.some((p) => p.x > 38 && p.z < -10));
  for (const group of courts) {
    const base = group.children.find((mesh) => mesh.material.name === 'courtGreen');
    const positions = base.geometry.attributes.position;
    const ray = groundRay(0, 0);
    for (let i = 0; i < positions.count; i++) {
      const point = new THREE.Vector3()
        .fromBufferAttribute(positions, i)
        .applyMatrix4(base.matrixWorld);
      ray.ray.origin.set(point.x, 100, point.z);
      assert.equal(
        ray.intersectObjects(buildings, true).length,
        0,
        `${group.name} overlaps a building`,
      );
    }
  }
});

test('the cinematic rail clears the actual roofs, walls and trees while flying inside the campus', async () => {
  const scene = await loadModel();
  const tour = tourModule.createCampusTour();
  const position = new THREE.Vector3(),
    target = new THREE.Vector3();
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  for (let index = 0; index <= 2100; index++) {
    tour.sample(index / 2100, position, target);
    ray.ray.origin.set(position.x, 100, position.z);
    const hit = ray.intersectObject(scene, true)[0];
    assert.ok(
      !hit || hit.point.y < position.y - 0.7,
      `Flight intersects ${hit?.object.parent.name} at ${position.toArray()}`,
    );
  }
});

test('visitor path and gait are deterministic across viewers, finite and inside the campus', () => {
  for (let index = 0; index < 120; index++) {
    const seed = journey.visitorSeed(`visitor-${index}`);
    assert.equal(seed, journey.visitorSeed(`visitor-${index}`));
    const time = 1794900000 + index / 10;
    const pose = journey.walkingPose(seed, time);
    assert.deepEqual(pose, journey.walkingPose(seed, time));
    Object.values(pose).forEach((value) => assert.ok(Number.isFinite(value)));
    assert.ok(Math.abs(pose.x) < 59 && Math.abs(pose.z) < 57);
    const next = journey.walkingPose(seed, time + 0.01);
    assert.ok(Math.hypot(next.x - pose.x, next.z - pose.z) <= 0.02);
  }
});

test('walking routes have human headroom beneath canopies and clear columns, walls and furniture', async () => {
  const scene = await loadModel();
  scene.traverse((object) => {
    if (object.isMesh) object.material.side = THREE.DoubleSide;
  });
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  for (const path of journey.walkingPaths) {
    for (let index = 0; index < path.length; index++) {
      const start = path[index],
        end = path[(index + 1) % path.length];
      const steps = Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]));
      for (let step = 0; step <= steps; step++) {
        const t = step / steps;
        const x = start[0] + (end[0] - start[0]) * t;
        const z = start[1] + (end[1] - start[1]) * t;
        ray.ray.origin.set(x, 100, z);
        const hits = ray.intersectObject(scene, true);
        assert.ok(hits.length > 0, `No campus ground at ${x}, ${z}`);
        // A roof above a pedestrian is valid. Closed solid intervals intersecting
        // the figure's body are not; double-sided rays also detect starting inside a wall.
        const solids = new Map();
        for (const hit of hits) {
          const direction = hit.face.normal.y;
          if (Math.abs(direction) < 1e-5) continue;
          const state = solids.get(hit.object) ?? {
            depth: 0,
            top: 0,
            lastY: Infinity,
            lastDirection: 0,
          };
          if (
            Math.abs(hit.point.y - state.lastY) < 1e-5 &&
            Math.sign(direction) === state.lastDirection
          )
            continue;
          state.lastY = hit.point.y;
          state.lastDirection = Math.sign(direction);
          if (direction > 0) {
            if (state.depth === 0) state.top = hit.point.y;
            state.depth++;
          } else {
            state.depth--;
            if (state.depth === 0)
              assert.ok(
                state.top < 0.45 || hit.point.y > 2.5,
                `Body intersects ${hit.object.parent.name} (${hit.point.y}–${state.top}) at ${x}, ${z}`,
              );
          }
          solids.set(hit.object, state);
        }
      }
    }
  }
});
