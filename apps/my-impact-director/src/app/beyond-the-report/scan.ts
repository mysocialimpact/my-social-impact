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

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 rand;
uniform vec4 frame;
uniform vec2 size;
out vec3 pigment;
void main(){
 float time=frame.x;
 float yaw=frame.y;
 float pitch=frame.z;
 mat3 turn=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw));
 mat3 tilt=mat3(1.,0.,0.,0.,cos(pitch),sin(pitch),0.,-sin(pitch),cos(pitch));
 vec3 p=tilt*turn*(position-vec3(0.,.5,0.));
 vec3 n=tilt*turn*normalize(normal);
 float r=rand.x;
 float t=rand.y;
 float light=max(0.,dot(n,normalize(vec3(-.58,.72,.46))));
 float rim=pow(1.-abs(n.z),3.);
 float lum=(.07+1.18*light+.38*rim)*(.43+.82*t);
 float side=p.x+.16*p.y+.23*sin(p.y*4.+time*.4)+.19*cos(p.z*3.);
 float orange=smoothstep(-.63,.88,side+.82*(r-.5));
 float mask=smoothstep(-.76,2.5,side);
 float scatter=mask*(.14+3.*r*r*r)+pow(r,170.)*.57;
 scatter*=1.+.14*sin(time+3.*p.y)+frame.w;
 p.x+=scatter*(.7+.5*t);
 p.y+=scatter*(.19*sin(5.*p.y+p.x*.85+time*.72)+.6*pow(r,30.)*(t-.5));
 p.z+=scatter*(t-.5);
 float alpha=smoothstep(-.1,.16,n.z)*(1.-smoothstep(2.45,4.24,-p.y));
 alpha*=1.-smoothstep(2.2,5.1,scatter);
 vec3 white=vec3(.98,.97,.94)*lum;
 vec3 flame=vec3(1.,.245,.046)*(.42+light*.85+rim*.65+.56*t);
 pigment=mix(white,flame,orange)*alpha;
 gl_Position=vec4((p.x+.06)*size.y/size.x/4.12,(p.y+.13)/4.12,-p.z*.11,1.);
 if(alpha<.035)gl_Position=vec4(2.);
 gl_PointSize=max(1.,size.y/515.*(.58+1.07*r*r+.16*t));
}`;
const fragment = `#version 300 es
precision mediump float;
in vec3 pigment;
out vec4 colour;
void main(){
 float d=length(gl_PointCoord-.5);
 colour=vec4(pigment*(1.-smoothstep(.24,.5,d)),1.);
}`;
export function makeScan(canvas: HTMLCanvasElement, data: ArrayBuffer) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) return;
  const program = gl.createProgram()!;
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
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  const count = canvas.clientWidth < 520 ? 125000 : 282000;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, sample(data, count), gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i === 2 ? 2 : 3, gl.FLOAT, false, 32, i * 12);
  }
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.MAX);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 1);
  const size = gl.getUniformLocation(program, "size");
  const frame = gl.getUniformLocation(program, "frame");
  function draw(time: number, yaw: number, pitch: number, energy: number) {
    if (!gl) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(frame, time, yaw, pitch, energy);
    gl.drawArrays(gl.POINTS, 0, count);
  }
  return {
    draw,
    resize() {
      const scale = Math.min(devicePixelRatio, 2, 1500 / canvas.clientWidth);
      canvas.width = canvas.clientWidth * scale;
      canvas.height = canvas.clientHeight * scale;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
