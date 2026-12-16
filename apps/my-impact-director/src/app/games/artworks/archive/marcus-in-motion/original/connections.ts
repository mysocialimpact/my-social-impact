// Select widely spaced sites on the skull. Each connection leaves one
// surface normal and lands on another, with the longest arcs over the temple.
export function connections(points: Float32Array) {
  const sites: number[] = [];
  const wires: number[] = [];
  const distance = (a: number, b: number) =>
    Math.hypot(
      sites[a] - sites[b],
      sites[a + 1] - sites[b + 1],
      sites[a + 2] - sites[b + 2],
    );

  // The original sampler walks triangles in order. Stride through that
  // sequence to keep the first junctions spread around both hemispheres.
  for (let i = 0; i < 2800; i++) {
    const offset = ((i * 997) % (points.length / 8)) * 8;
    const [x, y, z] = points.subarray(offset, offset + 3);
    const temple = x > 1.12 && y > 1.2;
    const brow = y > 2.25 && x > -1.16;
    const bridge = y > 0.46 && y < 1.22 && x > -0.44;
    if (!(temple || brow || bridge || (x > 0.19 && y > -0.92 && y < 0.47)))
      continue;
    if (z < -1.6 || (x < 0.78 && y < 0.4 && y > -0.18 && z > 1.9)) continue;
    const current = sites.length;
    sites.push(...points.subarray(offset, offset + 8));
    const gap = temple ? 0.205 : x < 0 ? 0.39 : 0.28;
    for (let j = 0; j < current; j += 8) {
      if (distance(j, current) < gap) {
        sites.length = current;
        break;
      }
    }
  }

  function vertex(a: number, b: number, t: number, arch: number) {
    const h = 4 * t * (1 - t) * arch;
    for (let j = 0; j < 3; j++)
      wires.push(
        (sites[a + j] + h * sites[a + j + 3]) * (1 - t) +
          (sites[b + j] + h * sites[b + j + 3]) * t,
      );
    wires.push(0, 0, 1, sites[a + 6], sites[b + 7]);
  }

  for (let a = 0; a < sites.length; a += 8) {
    for (let b = a + 8; b < sites.length; b += 8) {
      const length = distance(a, b);
      const crown = sites[a + 1] > 2 && sites[b + 1] > 2;
      const long = crown && sites[a + 6] > 0.84 && sites[b + 6] > 0.64;
      const range = long ? 1.4 : crown ? 0.65 : 0.49;
      if (length > range) continue;
      const arch = long
        ? length * (0.21 + 0.46 * sites[b + 7])
        : length * (crown ? 0.08 + 0.13 * sites[b + 7] : 0.065);
      const steps = long ? 22 : 6;
      for (let k = 0; k < steps; k++) {
        vertex(a, b, k / steps, arch);
        vertex(a, b, (k + 1) / steps, arch);
      }
    }
  }
  return { wires: new Float32Array(wires), sites: new Float32Array(sites) };
}

// Swept guides follow the tangent plane of the fitted scalp. Short at the
// temples, longer at the crown, passing continuously from silver to copper.
export function strands(points: Float32Array) {
  const hair: number[] = [];
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  for (let i = 0; i < points.length; i += 8) {
    const [x, y, z, nx, ny, nz, s, r] = points.subarray(i, i + 8);
    if (s > (points.length > 700000 ? 0.25 : 0.29)) continue;
    const crown = clamp((y - 2.65) * 1.25);
    const hairline =
      2.1 +
      clamp((z - 0.65) * 0.94) * 1.39 -
      0.08 * Math.cos(x * 3.9) -
      clamp((-z - 0.3) * 1.06) * 1.16;
    if (
      y < hairline + 0.14 * (r - 0.5) ||
      (z > 0.45 && y < 2.56 && Math.abs(x) < 1.21)
    )
      continue;
    const digital = clamp((x + 0.35) * 1.6);
    const length =
      (0.13 + crown * 0.26) * (0.78 + 0.72 * r) * (1 + digital * 0.35);
    const lift = (0.026 + crown * 0.075) * (r + 0.24) * (1 + 0.49 * digital);
    const angle = Math.sin(217 * r + x * 3) * 0.2;
    const vx = crown * 0.81 + angle,
      vy = 0.52 + crown * 0.38 + 0.35 * Math.cos(x * 4) - 0.84 * clamp(-z),
      vz = -0.94 + angle;
    const dot = nx * vx + ny * vy + nz * vz;
    const len = Math.max(
      0.35,
      Math.hypot(vx - nx * dot, vy - ny * dot, vz - nz * dot),
    );
    const push = (t: number) => {
      const d = (length * t) / len;
      const h =
        0.002 +
        lift * (3.65 * t * (1 - t) + 0.18 * t) -
        0.42 * length * length * t * t;
      hair.push(
        x + d * (vx - dot * nx) + h * nx,
        y + d * (vy - dot * ny) + h * ny,
        z + d * (vz - dot * nz) + h * nz,
        nx,
        ny,
        nz,
        r,
        t,
      );
    };
    for (let j = 0; j < 7; j++) {
      push(j / 7);
      push((j + 1) / 7);
    }
  }
  return new Float32Array(hair);
}
