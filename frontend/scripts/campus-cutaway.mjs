import { BufferGeometry, Color, Float32BufferAttribute, Vector2 } from 'three';

// Cross section from the edge of the lawn to the underside. Inset and depth
// are in the same local units as the campus plan.
const strata = [
  { inset: 0, depth: 0.08, relief: 0, tint: '#7b7853' },
  { inset: 0.12, depth: 0.55, relief: 0.16, tint: '#8e7558' },
  { inset: 0.4, depth: 1.65, relief: 0.43, tint: '#ae8e71' },
  { inset: 0.95, depth: 2.9, relief: 0.65, tint: '#d0bba3' },
  { inset: 1.55, depth: 4.8, relief: 1.05, tint: '#efdfc4' },
  { inset: 2.2, depth: 7.4, relief: 1.55, tint: '#d8c9b4' },
  { inset: 5.7, depth: 9.4, relief: 1.8, tint: '#c3b7a9' },
  { inset: 14, depth: 11.1, relief: 1.6, tint: '#b5aa9e' },
  { inset: 31, depth: 13.2, relief: 1.15, tint: '#b0a496' },
];

export function campusCutaway(boundary) {
  const outline = boundary.map(([u, v]) => new Vector2(u, v));
  const perimeter = [];
  let length = 0;
  for (const [i, start] of outline.entries()) {
    const end = outline[(i + 1) % outline.length];
    const distance = start.distanceTo(end);
    const count = Math.ceil(distance / 2.6);
    for (let j = 0; j < count; j++) {
      const t = j / count;
      perimeter.push({ point: start.clone().lerp(end, t), along: length + distance * t });
    }
    length += distance;
  }
  // Duplicate the first column at a whole number of texture repeats.
  perimeter.push({ point: perimeter[0].point, along: length });
  const repeats = Math.round(length / 13);
  const positions = [],
    colors = [],
    uvs = [],
    indices = [];
  const core = new Vector2(-4, 5);
  const row = perimeter.length;
  for (const [level, { inset, depth, relief, tint }] of strata.entries()) {
    for (const [column, { point, along }] of perimeter.entries()) {
      const { x, y: z } = point;
      // Broad shelves continue across successive layers, while narrow fissures
      // cut farther inward at irregular intervals around the perimeter.
      const fold = Math.sin(x * 0.082 + z * 0.067);
      const shelf =
        Math.sin(x * 0.17 + z * 0.11 + fold) * 0.55 + Math.sin(z * 0.24 - x * 0.09) * 0.45;
      const fissure = Math.max(0, Math.cos(x * 0.43 - z * 0.37 + 2.1 * fold + level * 0.21)) ** 4;
      const retreat = Math.max(0, inset + relief * (1.4 * fissure - shelf));
      const p = point.clone().addScaledVector(core.clone().sub(point).normalize(), retreat);
      const y = -depth + relief * (shelf + 0.25 * Math.sin(x * 0.41 + z * 0.27 + level));
      positions.push(p.x, y, p.y);
      const color = new Color(tint).multiplyScalar(1 + relief * (0.09 * shelf - 0.13 * fissure));
      colors.push(color.r, color.g, color.b);
      uvs.push((along / length) * repeats, (y - retreat * 0.63) / 13);
      if (level && column) {
        const i = level * row + column;
        indices.push(i - row - 1, i - row, i, i - row - 1, i, i - 1);
      }
    }
  }

  // Close the broad underside with planar UVs so the rock grain stays at
  // the same scale all the way across the slightly off-centre bottom.
  const bottom = positions.length / 3;
  for (let i = (strata.length - 1) * row; i < bottom; i++) {
    const [x, y, z] = positions.slice(3 * i, 3 * i + 3);
    positions.push(x, y, z);
    uvs.push(x / 13, z / 13);
    colors.push(...colors.slice(3 * i, 3 * i + 3));
  }
  const center = positions.length / 3;
  positions.push(core.x, -15.8, core.y);
  uvs.push(core.x / 13, core.y / 13);
  colors.push(...new Color('#a99e92').toArray());
  for (let i = 1; i < row; i++) indices.push(center, bottom + i - 1, bottom + i);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
