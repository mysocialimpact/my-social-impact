// Curved ocular surfaces nestled behind the two separated eyelid rims.
// Local coordinates are expressed in the orthographic reference camera.
export function corneas() {
  const out: number[] = [];
  for (const sign of [1, -1]) {
    const vertex = (u: number, v: number) => {
      const x = (sign === 1 ? 305 : 467) + u,
        y = (sign === 1 ? 352 : 354) + v;
      const z =
        (sign === 1 ? 635.1 : 637.3) +
        sign * 0.313 * u -
        0.014 * u * u -
        0.016 * v * v;
      out.push(
        (x - 400) * 56,
        (562.5 - y) * 56,
        (z - 400) * 56,
        0.028 * u - sign * 0.313,
        -0.032 * v,
        1,
        u,
        v,
      );
    };
    for (let u = -48; u < 48; u += 2)
      for (let v = -30; v < 30; v += 2) {
        vertex(u, v);
        vertex(u, v + 2);
        vertex(u + 2, v);
        vertex(u + 2, v);
        vertex(u, v + 2);
        vertex(u + 2, v + 2);
      }
  }
  return new Float32Array(out);
}
