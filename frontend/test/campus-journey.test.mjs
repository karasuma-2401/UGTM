import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { campusSurfaces } from '../scripts/campus-textures.mjs';

import * as journey from '../src/features/landing/campusJourney.ts';
import { boundary, campusPoint, coveredWalk } from '../src/features/landing/campusLayout.ts';

test('tour completes in 36 seconds and covers all sides of the map', () => {
  const { campusViews: views, TOUR_DURATION_MS: duration } = journey;
  assert.equal(views.length, 10);
  assert.equal(duration, 36000);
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

test('cinematic fly-through dives into the campus, pulls out to overview, and keeps a smooth closed seam', () => {
  const tour = tourModule.createCampusTour();
  const target = new THREE.Vector3();
  const epsilon = 0.00001;
  const total = journey.TOUR_DURATION_MS / 1000;
  let elapsed = 0;
  const at = (phase) => {
    const position = new THREE.Vector3();
    tour.sample(phase, position, target);
    return position;
  };
  for (let index = 0; index < journey.campusFlight.length; index++) {
    const phase = elapsed / total;
    elapsed += journey.campusFlight[index].seconds;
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
  const views = new Set();
  const elevations = [];
  let minRadius = Infinity;
  let maxRadius = 0;
  let minAltitude = Infinity;
  let maxAltitude = 0;
  for (let i = 0; i <= 360; i++) {
    const eye = new THREE.Vector3();
    const pose = tour.sample(i / 360, eye, target);
    views.add(pose.view);
    assert.ok(pose.fov >= 32 && pose.fov <= 46, `Unexpected cinema fov: ${pose.fov}`);
    const radius = Math.hypot(eye.x, eye.z);
    minRadius = Math.min(minRadius, radius);
    maxRadius = Math.max(maxRadius, radius);
    minAltitude = Math.min(minAltitude, eye.y);
    maxAltitude = Math.max(maxAltitude, eye.y);
    elevations.push(Math.atan2(eye.y - target.y, Math.hypot(eye.x - target.x, eye.z - target.z)));
  }
  assert.ok(minRadius < 75, 'Fly-through must dive close into the campus');
  assert.ok(maxRadius > 180, 'Fly-through must pull out to full overview');
  assert.ok(minAltitude < 20 && minAltitude > 10.5, 'Low reveal must fly below 20m and above canopy');
  assert.ok(maxAltitude > 110, 'Aerial pull-out must climb above 110m');
  assert.ok(Math.max(...elevations) - Math.min(...elevations) > 0.45);
  let phase = 0;
  for (const shot of journey.campusFlight) {
    const pose = tour.sample(phase, new THREE.Vector3(), target);
    assert.equal(pose.view, shot.view);
    assert.ok(Math.abs(pose.remainingMs - shot.seconds * 1000) < 0.01);
    phase = pose.nextPhase;
  }
  assert.equal(phase, 0);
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

test('the cutaway meets the parcel at every corner and tapers to a closed underside', async () => {
  const land = (await loadModel()).getObjectByName('Landscape');
  const bedrock = land.children.find((child) => child.material.name === 'bedrock');
  const vertices = bedrock.geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const rim = [];
  for (let i = 0; i < vertices.count; i++) {
    vertex.fromBufferAttribute(vertices, i);
    assert.ok(vertex.y < 0);
    if (Math.abs(vertex.y + 0.08) < 0.001) rim.push(vertex.clone());
  }
  const upward = new THREE.Raycaster(undefined, new THREE.Vector3(0, 1, 0));
  for (const [u, v] of boundary) {
    assert.ok(rim.some((p) => Math.hypot(p.x - u, p.z - v) < 0.001));
    let previous = -Infinity;
    for (const fraction of [0.05, 0.45, 0.9]) {
      upward.ray.origin.set(...campusPoint(u * fraction, -40, v * fraction));
      const [hit] = upward.intersectObject(bedrock);
      assert.ok(hit && hit.point.y < 0 && hit.point.y > previous);
      previous = hit.point.y;
    }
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

test('the C wings enclose an open court with two roofed connections', async () => {
  const wing = (await loadModel()).getObjectByName('C_long_teaching_wing');
  function topAt(x, z) {
    const origin = wing.localToWorld(new THREE.Vector3(x, 20, z));
    return new THREE.Raycaster(origin, new THREE.Vector3(0, -1, 0)).intersectObject(wing, true)[0]
      ?.object.material.name;
  }
  for (const x of [-15, -3, 5, 12]) {
    assert.equal(topAt(x, -3.25), 'mintRoof');
    assert.equal(topAt(x, 3.25), 'mintRoof');
    assert.equal(topAt(x, 0), undefined);
  }
  for (const x of [-9.1, 16.5]) assert.equal(topAt(x, 0), 'terracotta');
});

test('the B courtyard alternates between projecting stair blocks and recessed galleries', async () => {
  const building = (await loadModel()).getObjectByName('B_curved_courtyard');
  function radiusAt(angle) {
    const origin = building.localToWorld(new THREE.Vector3(0, 3.25, 0));
    const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)).transformDirection(
      building.matrixWorld,
    );
    const hit = new THREE.Raycaster(origin, direction).intersectObject(building, true)[0];
    assert.ok(hit);
    const p = building.worldToLocal(hit.point.clone());
    return Math.hypot(p.x, p.z);
  }
  for (const [front, recess] of [
    [1.36, 1.8],
    [2.04, 1.8],
    [2.4, 2.82],
    [3.12, 2.82],
    [3.37, 3.64],
    [4.06, 3.8],
  ])
    assert.ok(radiusAt(recess) - radiusAt(front) > 1.4);
});

test('the teaching block and library display the 20th anniversary logo on their roof discs', async () => {
  assert.equal(campusSurfaces.roofEmblem, 'uit-20-years.png');
  const scene = await loadModel();
  for (const name of ['A_teaching_block', 'A_library']) {
    const wing = scene.getObjectByName(name);
    const origin = wing.localToWorld(new THREE.Vector3(0, 20, 0));
    const ray = new THREE.Raycaster(origin, new THREE.Vector3(0, -1, 0));
    const hits = ray.intersectObject(wing, true);
    assert.equal(hits[0].object.material.name, 'roofEmblem');
    assert.ok(hits[0].object.material.transparent);
    const disc = hits.find((hit) => hit.object.material.name === 'white');
    assert.ok(disc && hits[0].point.y > disc.point.y);
  }
});

test('B has six descending roof terraces and an open lattice on the five lower ones', async () => {
  const building = (await loadModel()).getObjectByName('B_curved_courtyard');
  function surfaceAt(angle, radius) {
    const origin = building.localToWorld(
      new THREE.Vector3(radius * Math.cos(angle), 16, radius * Math.sin(angle)),
    );
    const hit = new THREE.Raycaster(origin, new THREE.Vector3(0, -1, 0)).intersectObject(
      building,
      true,
    )[0];
    return { name: hit.object.material.name, y: building.worldToLocal(hit.point.clone()).y };
  }
  let previous;
  for (let i = 0; i < 6; i++) {
    const middle = 1.09 + ((i + 0.5) * Math.PI) / 6;
    const deck = surfaceAt(middle, 10.2);
    assert.equal(deck.name, 'white');
    if (previous !== undefined) assert.ok(Math.abs(previous - deck.y - 1.04) < 0.02);
    previous = deck.y;
    // Halfway between crossbars: three rails with daylight in both gaps.
    const betweenBars = middle + 0.02;
    for (const radius of [11.38, 12.225, 13.07]) {
      const hit = surfaceAt(betweenBars, radius);
      assert.equal(hit.name, i === 0 ? 'white' : 'roofLattice');
      if (i > 0) assert.ok(hit.y - deck.y > 0.9);
    }
    for (const radius of [11.8, 12.65]) assert.equal(surfaceAt(betweenBars, radius).name, 'white');
    assert.equal(surfaceAt(middle, 11.8).name, i === 0 ? 'white' : 'roofLattice');
  }
});

test('the blue canopy follows the paved paths from A to C and E', async () => {
  const scene = await loadModel();
  const cover = scene.getObjectByName('Covered_walkways_and_event_square');
  const land = scene.getObjectByName('Landscape');
  for (const [a, b] of [
    [coveredWalk.fromA, coveredWalk.junction],
    [coveredWalk.junction, coveredWalk.toC],
    [coveredWalk.junction, coveredWalk.toE],
  ]) {
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const ray = groundRay(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
      assert.ok(
        ray.intersectObject(cover, true).some((hit) => hit.object.material.name === 'shelterBlue'),
      );
      assert.ok(
        ray.intersectObject(land, true).some((hit) => hit.object.material.name === 'paving'),
      );
    }
  }
});

test('the access road behind C clears the playing areas', async () => {
  const scene = await loadModel();
  const road = scene
    .getObjectByName('Landscape')
    .children.find((mesh) => mesh.material.name === 'road');
  for (const name of ['Sports_football', 'Sports_behind_C_1', 'Sports_behind_C_2']) {
    const court = scene.getObjectByName(name);
    const base = court.children.find((mesh) => mesh.material.name === 'courtGreen');
    const bounds = new THREE.Box3().setFromBufferAttribute(base.geometry.attributes.position);
    for (let i = 0; i <= 8; i++)
      for (let j = 0; j <= 8; j++) {
        const origin = court.localToWorld(
          new THREE.Vector3(
            THREE.MathUtils.lerp(bounds.min.x, bounds.max.x, i / 8),
            20,
            THREE.MathUtils.lerp(bounds.min.z, bounds.max.z, j / 8),
          ),
        );
        assert.equal(
          new THREE.Raycaster(origin, new THREE.Vector3(0, -1, 0)).intersectObject(road).length,
          0,
          name,
        );
      }
  }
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

test('continuous full-map gimbal one-shot covers all 10 campus views in 22s with smooth whip-pans, level horizon and zero collisions', async () => {
  const model = await loadModel();
  model.traverse((object) => {
    if (object.isMesh) object.material.side = THREE.DoubleSide;
  });
  const root = model.getObjectByName('UIT_reference_campus');
  const buildings = root.children.filter(
    (child) => child.name !== 'Landscape' && child.name !== 'Trees_and_paths',
  );
  const trees = root.getObjectByName('Trees_and_paths');
  const cinema = tourModule.createCampusCinemaTour();
  assert.equal(cinema.totalMs, 22000);
  const startEye = new THREE.Vector3();
  const endEye = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const target = new THREE.Vector3();
  cinema.sample(0, startEye, target);
  cinema.sample(1, endEye, target);
  assert.ok(startEye.distanceTo(endEye) < 1e-6, 'One-shot loop must close seamlessly');
  const dirs = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -1),
  ];
  let maxWhip = 0;
  let minRadius = Infinity;
  const seenViews = new Set();
  for (let i = 0; i < 540; i++) {
    const sample = cinema.sample(i / 540, eye, target);
    seenViews.add(sample.view);
    assert.ok(sample.fov >= 36 && sample.fov <= 52);
    assert.equal(sample.bank, 0, '3-axis cinema gimbal must keep a steady level horizon');
    maxWhip = Math.max(maxWhip, sample.whip);
    minRadius = Math.min(minRadius, Math.hypot(eye.x, eye.z));
    const fwd = target.clone().sub(eye);
    assert.ok(fwd.length() > 8, `Too close to subject at sample ${i}`);
    fwd.normalize();
    for (const d of [...dirs, fwd]) {
      const bHit = new THREE.Raycaster(eye, d, 0, 2.5).intersectObjects(buildings, true);
      assert.ok(
        !bHit.length || bHit[0].distance >= 2.0,
        `FPV one-shot clips building at sample ${i}`,
      );
      const tHit = new THREE.Raycaster(eye, d, 0, d === fwd ? 4.0 : 1.6).intersectObject(
        trees,
        true,
      );
      assert.ok(!tHit.length, `FPV one-shot hits tree at sample ${i}`);
    }
  }
  assert.equal(seenViews.size, journey.campusViews.length, 'Must cover all 10 campus viewpoints');
  assert.ok(minRadius < 30, 'FPV one-shot must weave right into the heart of the campus');
  assert.ok(maxWhip > 0.85, 'FPV one-shot should include crisp whip-pan bursts');
});

test('the cinema fly-through clears every building and keeps its gaze inside the campus', async () => {
  const model = await loadModel();
  const root = model.getObjectByName('UIT_reference_campus');
  const obstacles = root.children
    .filter((child) => child.name !== 'Landscape' && child.name !== 'Trees_and_paths')
    .map((child) => ({
      name: child.name,
      box: new THREE.Box3().setFromObject(child).expandByScalar(2),
    }));
  const tour = tourModule.createCampusTour();
  const eye = new THREE.Vector3();
  const target = new THREE.Vector3();
  for (let i = 0; i <= 360; i++) {
    tour.sample(i / 360, eye, target);
    assert.ok(eye.y >= 11, `Camera dips too low at step ${i}: y=${eye.y}`);
    assert.ok(eye.distanceTo(target) > 15, `Camera too close to target at step ${i}`);
    for (const obstacle of obstacles) {
      assert.ok(
        !obstacle.box.containsPoint(eye),
        `Camera collides with ${obstacle.name} at step ${i}: ${eye.toArray()}`,
      );
    }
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
