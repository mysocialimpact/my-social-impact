import { corneas } from "./eyes";
import { connections, strands } from "./original/connections";
import {
  surfaceVertex,
  surfaceFragment,
  particleVertex,
  particleFragment,
} from "./original/shaders";

// Adapted from Lee Perry-Smith, Infinite-Realities (CC BY 3.0).
// Quantised triangle indices, positions and normals. Sample the original surface
// locally so small screens can use the same mesh with a lower point budget.
function sample(data: ArrayBuffer, count: number) {
  const index = new Uint16Array(data, 0, 53052);
  const coords = new Int16Array(data, index.byteLength);
  const normal = coords.length / 2;
  const points = new Float32Array(count * 8);
  let seed = 227;
  const random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296;
  const area = new Float32Array(index.length / 3);
  let total = 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const x = coords[b] - coords[a],
      y = coords[b + 1] - coords[a + 1],
      z = coords[b + 2] - coords[a + 2];
    const u = coords[c] - coords[a],
      v = coords[c + 1] - coords[a + 1],
      w = coords[c + 2] - coords[a + 2];
    // Concentrate detail around the eyes, mouth and cheekbones.
    total +=
      Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) *
      (coords[a + 2] > 6800 && coords[a + 1] > -11000 ? 2.1 : 1);
    area[i / 3] = total;
  }
  let triangle = 0;
  for (let i = 0; i < count; i++) {
    while (area[triangle] < (total * i) / count) triangle++;
    const a = index[triangle * 3] * 3,
      b = index[triangle * 3 + 1] * 3,
      c = index[triangle * 3 + 2] * 3;
    const u = Math.sqrt(random()),
      v = random();
    for (let j = 0; j < 6; j++) {
      const k = j < 3 ? j : normal + j - 3;
      points[i * 8 + j] =
        (coords[a + k] * (1 - u) +
          u * (coords[b + k] * (1 - v) + coords[c + k] * v)) /
        7000;
    }
    points[i * 8 + 6] = random();
    points[i * 8 + 7] = random();
  }
  return points;
}

async function textureImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function binary(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Missing portrait data");
  return response.arrayBuffer();
}

export async function loadScan() {
  const [geometry, surface, skin, detail] = await Promise.all([
    binary("/games/artworks/marcus-in-motion/scan.bin"),
    binary("/games/artworks/marcus-in-motion/surface.bin"),
    textureImage("/games/artworks/marcus-in-motion/skin.jpg"),
    textureImage("/games/artworks/marcus-in-motion/eyes.jpg"),
  ]);
  return { geometry, surface, skin, detail };
}

export function makeScan(
  canvas: HTMLCanvasElement,
  assets: Awaited<ReturnType<typeof loadScan>>,
) {
  // Supersample the fine filaments via the drawing buffer so the slow
  // device path can drop that cost without rebuilding the GL context.
  const context = canvas.getContext("webgl2", {
    alpha: false,
    depth: true,
    antialias: false,
  });
  if (!context) return;
  const gl = context;
  const cleanup: (() => void)[] = [];
  function dispose() {
    gl.bindVertexArray(null);
    gl.useProgram(null);
    cleanup.splice(0).forEach((release) => release());
  }

  function pass(vertex: string, fragment: string) {
    const program = gl.createProgram()!;
    cleanup.push(() => gl.deleteProgram(program));
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(
        gl.getProgramInfoLog(program) || "Portrait shader failed",
      );
    gl.useProgram(program);
    const size = gl.getUniformLocation(program, "size");
    const frame = gl.getUniformLocation(program, "frame");
    function prepare(time: number, yaw: number, pitch: number, energy: number) {
      gl.useProgram(program);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform4f(frame, time, yaw, pitch, energy);
    }
    return { program, prepare };
  }

  function array() {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    cleanup.push(() => gl.deleteVertexArray(vao));
    return vao;
  }
  function buffer(
    data: ArrayBuffer | ArrayBufferView<ArrayBuffer>,
    type: number = gl.ARRAY_BUFFER,
  ) {
    const object = gl.createBuffer();
    cleanup.push(() => gl.deleteBuffer(object));
    gl.bindBuffer(type, object);
    gl.bufferData(type, data, gl.STATIC_DRAW);
    return object;
  }
  function particles(source: WebGLBuffer | null, stride = 32) {
    const vao = array();
    gl.bindBuffer(gl.ARRAY_BUFFER, source);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(
        i,
        i === 2 ? 2 : 3,
        gl.FLOAT,
        false,
        stride,
        i * 12,
      );
    }
    return vao;
  }
  try {
    const face = pass(surfaceVertex, surfaceFragment);
    for (const [unit, name, image] of [
      [0, "skin", assets.skin],
      [1, "detail", assets.detail],
    ] as const) {
      const texture = gl.createTexture();
      cleanup.push(() => gl.deleteTexture(texture));
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(face.program, name), unit);
    }
    const head = array();
    const triangles = new Uint16Array(assets.geometry, 0, 53052);
    const vertices = (assets.geometry.byteLength - triangles.byteLength) / 12;
    buffer(triangles, gl.ELEMENT_ARRAY_BUFFER);
    buffer(new Int16Array(assets.geometry, triangles.byteLength));
    gl.vertexAttribPointer(0, 3, gl.SHORT, false, 0, 0);
    gl.vertexAttribPointer(1, 3, gl.SHORT, false, 0, vertices * 6);
    // Matching UVs from the licensed source glTF, followed by per-vertex
    // ambient visibility baked against the original scan.
    buffer(assets.surface);
    gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 0, 0);
    gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, 0, vertices * 4);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);

    const eyeMesh = corneas();
    const eyes = particles(buffer(eyeMesh));
    gl.vertexAttrib1f(3, -1);
    const light = pass(particleVertex, particleFragment);
    const layer = gl.getUniformLocation(light.program, "layer");
    const points = sample(
      assets.geometry,
      canvas.clientWidth < 520 ? 54000 : 135000,
    );
    const hair = strands(points);
    const fibers = particles(buffer(hair));
    const { wires, sites } = connections(points);
    const lines = particles(buffer(wires)),
      nodes = particles(buffer(sites));
    // Keep only the points on the digital side. The grid stays fixed on drag.
    let count = 0;
    for (let i = 0; i < points.length; i += 8) {
      if (points[i] < -0.52 || points[i + 1] < -1.85) continue;
      points.copyWithin(count * 8, i, i + 8);
      count++;
    }
    const field = buffer(points.subarray(0, count * 8));
    // Every second sample covers the entire face. Share a single GPU buffer
    // and switch stride only if the motion controller detects sustained lag.
    const full = particles(field),
      lightField = particles(field, 64);
    let compact = false;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 1);
    gl.blendFunc(gl.ONE, gl.ONE);
    function draw(time: number, yaw: number, pitch: number, energy: number) {
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.bindVertexArray(head);
      face.prepare(time, yaw, pitch, energy);
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);

      gl.bindVertexArray(eyes);
      gl.drawArrays(gl.TRIANGLES, 0, eyeMesh.length / 8);
      gl.disable(gl.CULL_FACE);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      light.prepare(time, yaw, pitch, energy);
      gl.uniform1i(layer, 0);
      gl.bindVertexArray(compact ? lightField : full);
      gl.drawArrays(gl.POINTS, 0, compact ? Math.floor(count / 2) : count);
      gl.uniform1i(layer, 1);
      gl.bindVertexArray(lines);
      gl.drawArrays(gl.LINES, 0, wires.length / 8);
      gl.uniform1i(layer, 2);
      gl.bindVertexArray(nodes);
      gl.drawArrays(gl.POINTS, 0, sites.length / 8);
      gl.uniform1i(layer, 3);
      gl.bindVertexArray(fibers);
      gl.drawArrays(gl.LINES, 0, hair.length / 8);
    }
    return {
      draw,
      dispose,
      reduceLoad() {
        compact = true;
        this.resize();
      },
      resize() {
        const scale = Math.min(
          Math.max(1.45, devicePixelRatio),
          2,
          (compact ? 780 : 1440) / Math.max(1, canvas.clientWidth),
          (compact ? 540 : 1120) / Math.max(1, canvas.clientHeight),
        );
        canvas.width = Math.round(canvas.clientWidth * scale);
        canvas.height = Math.round(canvas.clientHeight * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
