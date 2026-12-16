import type { Identity } from "./marcus";
import {
  fullscreen,
  material,
  skinVertex,
  skinFragment,
  dustVertex,
  dustFragment,
} from "./shaders";

const extent = 1120;

function outline(image: HTMLImageElement, identity: Identity) {
  const mask = document.createElement("canvas");
  mask.width = image.naturalWidth;
  mask.height = image.naturalHeight;
  const ctx = mask.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(identity.head));
  ctx.fillStyle = "#555";
  ctx.fill(new Path2D(identity.shirt));
  return mask;
}

// A regular mesh in texture space. Depth is sampled on the GPU.
function grid(steps: number) {
  const vertices = new Float32Array((steps + 1) ** 2 * 2);
  const triangles = new Uint16Array(steps * steps * 6);
  let offset = 0;
  for (let row = 0; row <= steps; row++) {
    for (let col = 0; col <= steps; col++) {
      const a = row * (steps + 1) + col;
      vertices[a * 2] = col / steps;
      vertices[a * 2 + 1] = row / steps;
      if (row === steps || col === steps) continue;
      const b = a + steps + 1;
      triangles.set([a, b, a + 1, a + 1, b, b + 1], offset);
      offset += 6;
    }
  }
  return { vertices, triangles };
}

export function makePortrait(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  identity: Identity,
) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!context) return;
  const gl = context;
  const release: Array<() => void> = [];
  const dispose = () => {
    gl.useProgram(null);
    release.splice(0).forEach((free) => free());
  };

  function program(vertex: string, fragment: string) {
    const program = gl.createProgram()!;
    release.push(() => gl.deleteProgram(program));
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
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(
        gl.getProgramInfoLog(program) || "Could not compile portrait shaders",
      );
    }
    gl.useProgram(program);
    return program;
  }

  function texture(unit: number, source?: TexImageSource) {
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      source ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (source) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
    } else {
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, extent, extent);
    }
    return tex;
  }

  function prepare() {
    const bake = program(fullscreen, material(identity.relief));
    const photo = texture(0, image);
    const matte = texture(1, outline(image, identity));
    const field = texture(2);
    release.push(() => gl.deleteTexture(field));
    const target = gl.createFramebuffer();
    try {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        field,
        0,
      );
      if (
        !target ||
        gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE
      )
        throw new Error("Portrait surface unavailable");
      gl.viewport(0, 0, extent, extent);
      gl.uniform1i(gl.getUniformLocation(bake, "matte"), 1);
      gl.uniform3fv(gl.getUniformLocation(bake, "crop"), identity.crop);
      gl.uniform2fv(gl.getUniformLocation(bake, "farEye"), identity.farEye);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (gl.getError() !== gl.NO_ERROR)
        throw new Error("Portrait texture unavailable");
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(target);
      gl.deleteTexture(photo);
      gl.deleteTexture(matte);
    }
  }

  function pass(vertex: string, fragment: string) {
    const shader = program(vertex, fragment);
    const uniform = (name: string) => gl.getUniformLocation(shader, name);
    gl.uniform1i(uniform("field"), 2);
    gl.uniform2fv(uniform("farEye"), identity.farEye);
    const frame = uniform("frame"),
      size = uniform("size"),
      pointer = uniform("pointer"),
      spacing = uniform("spacing");
    return (
      time: number,
      yaw: number,
      pitch: number,
      energy: number,
      x: number,
      y: number,
      pressure: number,
      step: number,
    ) => {
      gl.useProgram(shader);
      gl.uniform4f(frame, time, yaw, pitch, energy);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform3f(pointer, x, y, pressure);
      gl.uniform1f(spacing, step);
    };
  }

  try {
    prepare();
    const face = pass(skinVertex, skinFragment),
      dust = pass(dustVertex, dustFragment);
    const { vertices, triangles } = grid(96);
    const uv = gl.createBuffer(),
      index = gl.createBuffer();
    release.push(
      () => gl.deleteBuffer(uv),
      () => gl.deleteBuffer(index),
    );
    gl.bindBuffer(gl.ARRAY_BUFFER, uv);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.blendEquation(gl.MAX);
    gl.blendFunc(gl.ONE, gl.ONE);
    let count = 0,
      step = 0,
      compact = false;
    function resize() {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const scale = Math.min(
        devicePixelRatio,
        compact ? 1 : 2,
        (compact ? 980 : 1700) / Math.max(1, width, height),
      );
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      count = (width < 520 ? 96000 : 206000) * (compact ? 0.5 : 1);
      step = (canvas.height / extent) * Math.sqrt((837 * 1036) / count) * 1.32;
    }
    return {
      dispose,
      resize,
      reduceLoad() {
        compact = true;
        resize();
      },
      draw(
        time: number,
        yaw: number,
        pitch: number,
        energy: number,
        x = 0,
        y = 0,
        pressure = 0,
      ) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.BLEND);
        face(time, yaw, pitch, energy, x, y, pressure, step);
        gl.enableVertexAttribArray(0);
        gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
        gl.disableVertexAttribArray(0);
        gl.enable(gl.BLEND);
        dust(time, yaw, pitch, energy, x, y, pressure, step);
        gl.drawArrays(gl.POINTS, 0, count);
      },
    };
  } catch (err) {
    dispose();
    throw err;
  }
}
