// A single thread opens into twisted elliptical sections along a Catmull-Rom spline.
// Each station is [x, y, depth, radius] in the square plate's coordinate system.
const spine = [
  [0.54, 0.68, 0, 0],
  [0.341, 0.655, -0.012, 0.044],
  [0.219, 0.6, 0.03, 0.119],
  [0.226, 0.418, 0.11, 0.148],
  [0.45, 0.274, 0.068, 0.085],
  [0.696, 0.22, -0.035, 0.16],
  [0.785, 0.351, -0.046, 0.14],
  [0.665, 0.419, 0.031, 0.098],
  [0.542, 0.295, 0.126, 0.145],
  [0.358, 0.23, 0.012, 0.155],
  [0.17, 0.27, -0.148, 0.135],
  [0.329, 0.477, -0.16, 0.079],
  [0.481, 0.45, -0.096, 0.082],
  [0.438, 0.34, 0.085, 0.084],
  [0.29, 0.356, 0.132, 0.055],
];

function stations(count: number) {
  const points = new Float32Array((count + 1) * 4);
  for (let i = 0; i <= count; i++) {
    const t = (i / count) * (spine.length - 1);
    const k = Math.min(spine.length - 2, Math.floor(t)),
      u = t - k;
    for (let j = 0; j < 4; j++) {
      const a = spine[Math.max(0, k - 1)][j],
        b = spine[k][j],
        c = spine[k + 1][j],
        d = spine[Math.min(k + 2, spine.length - 1)][j];
      points[i * 4 + j] =
        b +
        0.5 *
          u *
          (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    }
  }
  return points;
}

const vertex = `#version 300 es
precision highp float;
in vec4 station;
in vec4 ahead;
uniform vec3 intent;
uniform vec2 steps;
uniform bool crosswise;
uniform float exposure;
out vec3 light;
const float tau=6.2831853;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 float t=float(crosswise ? gl_InstanceID*2 : gl_VertexID)/steps.x;
 float v=crosswise ? float(gl_VertexID)/96. : float(gl_InstanceID)/steps.y;
 float phase=intent.x;
 float weight=smoothstep(.0,.24,t);
 vec3 axis=normalize(ahead.xyz-station.xyz);
 vec3 n=normalize(vec3(-axis.y,axis.x,0.));
 vec3 up=cross(n,axis);
 // Twist the cross-section in the local normal plane. Three frequencies pleat the rim.
 float angle=tau*(v+.83*t)+.26*sin(phase-t*12.)+.42*intent.y;
 float twist=9.5*t + .72*sin(t*17.+.22*phase) + intent.z;
 vec2 rib=vec2(cos(angle),.57*sin(angle));
 rib*=1.+.154*sin(angle*3.+t*24.+phase*.3)+.044*cos(angle*7.-19.*t)+.024*sin(16.*angle+25.*t);
 rib=turn(twist)*rib;
 vec3 p=station.xyz+station.w*(n*rib.x+up*rib.y);
 // Fade rotation to zero at the hand so the strand cannot slip.
 p-=vec3(.48,.33,0.);
 p.xz=turn(weight*(.108*sin(.37*phase)+.33*intent.y))*p.xz;
 p.yz=turn(weight*(.12*cos(.31*phase)+.31*intent.z))*p.yz;
 p.xy*=1./(1.-.46*p.z);
 p.x*=1.-.047*weight;
 p.y*=1.-.046*weight;
 p.xy+=vec2(.48,.33);
 gl_Position=vec4(p.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 // The same strand changes from copper to ivory where it turns towards the light.
 float white=pow(.5+.5*cos(angle*2.-twist),9.)*smoothstep(.04,.20,t);
 float front=smoothstep(-.18,.18,p.z);
 float current=pow(.5+.5*cos(15.*t-phase),6.);
 float thread=mix(.059,1.,smoothstep(0.,.1,t));
 float strength=(1.-smoothstep(.83,1.,t))*thread*(.37+.92*front)*(.85+.3*current)*(.36+.64*(1.-smoothstep(.52,1.,t)));
 vec3 copper=vec3(.79,.123,.02);
 vec3 pearl=vec3(1.8,1.51,1.18);
 light=mix(copper,pearl,white)*strength*exposure*(crosswise ? 1. : .28+1.17*pow(.5+.5*cos(8.*tau*v),2.));
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 light;
out vec4 pixel;
void main(){ pixel=vec4(light,1.); }`;

export function start(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: false,
    powerPreference: "low-power",
  });
  if (!context) return;
  const gl = context;
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const sections = 576,
    threads = 240;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, stations(sections), gl.STATIC_DRAW);
  // Read the same stations along the length and around every other cross-section.
  const layers = [false, true].map((across) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    for (const [i, name] of ["station", "ahead"].entries()) {
      const attr = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(
        attr,
        4,
        gl.FLOAT,
        false,
        across ? 32 : 16,
        i * 16,
      );
      if (across) gl.vertexAttribDivisor(attr, 1);
    }
    return vao;
  });
  const intent = gl.getUniformLocation(program, "intent"),
    exposure = gl.getUniformLocation(program, "exposure"),
    across = gl.getUniformLocation(program, "crosswise");
  gl.uniform2f(gl.getUniformLocation(program, "steps"), sections, threads);
  return {
    draw(time: number, x: number, y: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(intent, time, x, y);
      gl.uniform1f(exposure, canvas.width / 1750);
      gl.bindVertexArray(layers[0]);
      gl.uniform1i(across, 0);
      gl.drawArraysInstanced(gl.LINE_STRIP, 0, sections, threads);
      gl.uniform1f(exposure, canvas.width / 2550);
      gl.bindVertexArray(layers[1]);
      gl.uniform1i(across, 1);
      gl.drawArraysInstanced(gl.LINE_STRIP, 0, 97, sections / 2);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      layers.forEach((vao) => gl.deleteVertexArray(vao));
      gl.deleteProgram(program);
    },
  };
}
