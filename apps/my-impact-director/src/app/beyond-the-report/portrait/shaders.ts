// Source, lighting, occlusion and the grain of the transition are evaluated
// once. Both passes then read the exact same surface in portrait coordinates.
export const fullscreen = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
}`;

export function material(relief: string) {
  return `#version 300 es
precision highp float;
uniform sampler2D photo, matte;
uniform vec3 crop;
uniform vec2 farEye;
out vec4 surface;

float hash(vec2 p) {
  vec3 p3 = fract(p.xyx * .1031);
  p3 += dot(p3,p3.yzx + 33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
             mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y)-.5;
}
float oval(vec2 p, vec2 centre, vec2 spread) {
  vec2 d = (p-centre)/spread;
  return exp2(-dot(d,d));
}
float value(vec2 uv, float level) {
  return dot(textureLod(photo,uv,level).rgb,vec3(.26,.57,.17));
}
void main() {
  vec2 p = gl_FragCoord.xy;
  vec2 uv = (crop.xy + p * crop.z/1120.)/vec2(textureSize(photo,0));
  float silhouette = textureLod(matte,uv,0.).r;
  float soft = textureLod(matte,uv,3.).r;
  if (soft < .01) { surface = vec4(0.); return; }
  ${relief}
  float coverage = mix(silhouette,soft,.55);
  float luma = value(uv,0.);
  float detail = luma-value(uv,2.);
  float contrast = luma-value(uv,4.);
  float grain = hash(p)-.5;
  float exposure = smoothstep(.12,1.04,luma + .05*detail + .40*contrast);
  float tone = exposure * light + .054*grain*sqrt(exposure);
  tone = mix(tone, pow(max(0.,tone),.72),right);
  tone *= mix(.34,1.,smoothstep(.32,.74,coverage));
  tone = mix(tone, exposure*2.25,oval(p,farEye,vec2(57.,25.)));
  tone *= 1.-.78*smoothstep(814.,1075.,p.y);
  float edge = noise(p/92.)*125. + noise(p/34.)*59.
             + noise(p/11.)*33. + noise(p/3.)*24.;
  float dissolve = .5 + (p.x-frontier + edge + 23.*grain)/428.;
  float striation = .5 + .5*sin(.056*p.y+.019*p.x+.91*sin(.044*p.x));
  dissolve += .096*striation*noise(p/29.);

  // Let fine white dust lift off the silhouette and the base of the bust.
  dissolve = max(dissolve, .49*(1.-smoothstep(.12,.82,soft)) + .12*grain);
  dissolve = max(dissolve, smoothstep(707.,1005.,p.y)*.58 + .15*grain);
  dissolve = max(dissolve, (.45+.16*grain+edge/392.)*(1.-smoothstep(238.,336.,p.x)));
  surface = vec4(tone, dissolve, (depth+40.)/304., smoothstep(.02,.29,coverage)*smoothstep(86.,271.,p.x));
}`;
}

const projection = `
precision highp float;
uniform sampler2D field;
uniform vec4 frame; // seconds, yaw, pitch, drag
uniform vec2 size;
uniform vec2 farEye;
uniform vec3 pointer;
vec3 project(vec2 p, float z) {
  float yaw=frame.y, pitch=frame.z;
  vec3 q=vec3(p-vec2(527.,560.),z-90.);
  q.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*q.xz;
  q.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*q.yz;
  q.y+=1.9*sin(.86*frame.x);
  return q;
}
vec4 screen(vec3 q) {
  return vec4(q.xy*vec2(size.y/size.x,-1.)/560.,-q.z/1200.,1.);
}
float phase(vec2 p,float mask) {
  float t = frame.x;
  float wave = .036*sin(.72*t+p.y*.012) + .017*sin(p.y*.035-t*.44);
  return mask + (wave+.095*frame.w)*smoothstep(.05,.36,mask);
}
`;

// Tessellated photographic surface and point cloud share the same projection.
export const skinVertex = `#version 300 es
${projection}
layout(location=0) in vec2 position;
out vec2 uv;
void main() {
  uv=position;
  float depth=textureLod(field,uv,0.).b*304.-40.;
  gl_Position=screen(project(uv*1120.,depth));
}`;

export const skinFragment = `#version 300 es
${projection}
in vec2 uv;
out vec4 colour;
void main() {
  vec4 f=texture(field,uv);
  float m=phase(uv*1120.,f.g);
  float skin=1.-smoothstep(.20,.73,m);
  vec2 q=(uv*1120.-farEye)/vec2(52.,25.);
  float eye=exp2(-dot(q,q));
  float density=skin + (.38+.32*eye)*smoothstep(.33,.79,m);
  vec3 tint=mix(vec3(1.),vec3(1.,.27,.05),smoothstep(.29,.78,m));
  tint=mix(tint,vec3(1.,.65,.41),eye*smoothstep(.40,.95,f.r));
  colour=vec4(tint*f.r*f.a*density,1.);
}`;

export const dustVertex = `#version 300 es
${projection}
uniform float spacing;
out vec3 pigment;
out float focus;

// Each point has a stable address across frames, resizes and quality levels.
// Low-discrepancy XY sampling keeps the face legible at phone resolutions.
uint hash(uint n) {
  n=(n^(n>>16u))*0x7feb352du;
  n=(n^(n>>15u))*0x846ca68bu;
  return n^(n>>16u);
}
void main() {
  uint id=uint(gl_VertexID)+1u;
  vec2 uv=vec2(uvec2(3242174889u,2447445414u)*id)/4294967296.;
  vec2 p=vec2(86.,69.)+uv*vec2(837.,1036.);
  bool plume = id%4u==0u;
  if (plume) p=vec2(528.,85.)+vec2(194.,829.)*uv;
  p+=(vec2(hash(id+280701u),hash(id+141053u))/4294967296.-.5)*2.9;
  vec4 f=textureLod(field,p/1120.,0.);
  gl_Position=vec4(2.,2.,0.,1.);
  gl_PointSize=1.;
  if (f.a<.02 || f.r<.004 || (!plume && f.g<.044)) return;

  vec3 rnd=vec3(uvec3(hash(id),hash(id+313714u),hash(id+633201u)))/4294967296.;
  float m=phase(p,f.g);
  float ai=smoothstep(.22,.94,m);
  float white=smoothstep(.062,.546,m);
  float t=frame.x;
  float edge=smoothstep(659.,720.,p.x);
  float sweep=ai*(.011+.989*edge);
  float r=rnd.x, s=rnd.y, j=rnd.z;
  float amount=r*r*r*r*sweep;
  float free=smoothstep(.21,.87,r)*sweep;
  float drift=sin(t*.65 + 7.*s + .014*p.y);
  float scatter=amount*(675.+62.*drift+260.*frame.w);
  float dust=pow(s,27.)*(26.+94.*ai);
  if (plume) {
    float source=smoothstep(504.,690.,p.x+86.*cos(p.y*.006-.26*t));
    free=.56+.44*source;
    amount=pow(r,.90);
    scatter=free*(108.+623.*amount)*(1.+.25*frame.w+.036*drift);
    dust+=94.*pow(s,8.);
  }
  float travel=scatter + dust*(j-.38);
  float lift = pow(r,12.)*(1.-ai)*white;
  travel += lift*(132.*s-88.);
  float stream=smoothstep(0.,196.,travel);
  float curl=sin(p.y*.024+sin(p.y*.01-.24*t)+.003*travel-.35*t)
             + .32*sin(p.y*.062+.009*travel+.40*t);
  float fold=sin(p.y*.117+.005*travel-.42*t+2.*curl);
  float flow=stream*(42.*curl+6.*fold)
     +travel*(-.056+.043*(s-.5)+.105*sin(p.y*.008+.34*t+.009*travel));
  flow+=dust*(j-.5)*1.6;
  if (plume) {
    // Compress ribbons of the source into caustics, then advect them as
    // a sheet. A few deeper particles slip out of the main current.
    float x = p.x+travel-681.;
    float sheet = sin(.012*p.x+.16*t);
    float band = p.y+33.*sheet + 27.*sin(.017*p.y+.29*t);
    float ridge = band + 19.*sin(.059*band+.012*x+.37*t)
                      + 9.*sin(.112*band-.009*x-.43*t);
    float w = smoothstep(-82.,210.,x);
    float bend = 64.*sin(ridge*.017+x*.005-.29*t)
                + 31.*cos(.026*ridge+.009*x+.24*t)
                + 16.*sin(.042*ridge+.34*t-.014*x);
    flow = mix(flow*.42,ridge-p.y + bend - .12*x,w);
    flow+=w*41.*cos(x*.013+.19*t+.009*p.y);
    flow += (s-.5)*18. + (j-.5)*dust*1.7;
  }
  flow += lift*(97.*j-68.);
  float depth=f.b*304.-40. + (s-.5)*scatter*.9;
  vec3 q=project(p,depth);
  q.xy+=vec2(travel,flow + dust*(r-.48));
  q.xy+=vec2(2.1*drift,2.9*sin(.7*t+p.x*.023+6.*j))*free;
  vec2 d=q.xy-pointer.xy;
  float push=pointer.z*exp2(-dot(d,d)/9700.)*white;
  q.xy+=push*(.54*d+vec2(s-.45,j-.5)*68.);
  q.xy+=frame.w*(rnd.yz-.5)*white*42.;
  gl_Position=screen(q);

  float orange=smoothstep(.35,.84,m+.25*(s-.5)+.0025*travel);
  if(plume) orange=1.;
  vec3 pearl=vec3(1.,.986,.966);
  vec3 ember=mix(vec3(1.,.20,.033),vec3(1.,.41,.13),j*j);
  float hot=pow(j,12.);
  float light=mix(f.r, .045+1.35*pow(f.r,1.16),ai);
  light*=.52+.73*j+.76*hot;
  light+=free*(.46+.40*j);
  light+=lift*1.42+.31*white*(1.-ai);
  light+=.51*smoothstep(740.,980.,p.y)*white;
  vec2 v=(p-farEye)/vec2(63.,30.);
  float opacity=f.a*mix(white,1.,free)*(1.-.82*exp2(-dot(v,v)));
  opacity*=1.-.22*smoothstep(.19,.6,m);
  if(plume) {
    opacity=f.a*(.36+.61*j)*(.74+.26*sin(p.y*.079+.43*t));
    light=1.+hot+j*.35;
  }
  opacity*=1.-smoothstep(.62,1.,amount);
  pigment=mix(pearl,ember,orange)*light*opacity;
  focus=1.-.76*pow(s,14.)*free;
  gl_PointSize=clamp(spacing*(.47+.62*j+.48*hot+.09*free)/focus,1.,12.);
}`;

export const dustFragment = `#version 300 es
precision mediump float;
in vec3 pigment;
in float focus;
out vec4 colour;
void main() {
  float d=length(gl_PointCoord-.5);
  colour=vec4(pigment*(1.-smoothstep(.13*focus,.5,d))*focus,1.);
}`;
