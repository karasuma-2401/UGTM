// Local plan axes as seen from gate A: u increases to the right and v toward
// the entrance. Coordinates are relative to the MyUIT overhead view, in scene units.
export type PlanPoint = readonly [number, number];
export const campusScale = 1.28;

export function campusPoint(u: number, height: number, v: number): [number, number, number] {
  return [-v * campusScale, height * campusScale, u * campusScale];
}

export const boundary = [
  [-50, 52],
  [-39.3, -60],
  [22, -53.6],
  [62.7, -34.3],
  [53.4, 54],
] as const;

export const places = {
  hallA: [12, 13],
  library: [-5.5, 22],
  courtB: [6.9, -17.8],
  wingC: [33.8, -14.4],
  hallD: [42.3, -39.9],
  towerE: [33.3, 6.5],
  services: [-15.1, -36.3],
  flagCourt: [29.7, 18.3],
  gateA: [27.2, 52.9],
  gateB: [36.4, -45.6],
} as const satisfies Record<string, PlanPoint>;

// Junctions traced on the gate-facing reference. The pavement and its canopy
// share endpoints so the roof stays over the path when the plan is adjusted.
export const coveredWalk = {
  fromA: [22.4, 4.6],
  junction: [30, -1.7],
  toC: [35.2, -5.75],
  toE: [31.8, 2.0],
} as const satisfies Record<string, PlanPoint>;

// Both the paving in the GLB and the live visitor paths use these centre lines.
export const promenades = [
  [
    [24, 17],
    [25, 10],
    [19, 2],
    [15.8, -4.5],
    [15, -9],
  ],
  [
    [-36, 33],
    [-22, 21],
    [-13, 13],
    [-6, 7],
  ],
] as const;
