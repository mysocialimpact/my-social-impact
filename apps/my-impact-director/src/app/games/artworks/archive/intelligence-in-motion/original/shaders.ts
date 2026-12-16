// Each pass uses the original scan's local coordinates. The colour boundary
// and the timing of a signal belong to the tissue, even in profile.
const common = `
precision highp float;
uniform vec4 frame; // time, yaw, pitch, drag
float division(vec3 p) {
  return p.x+.083+.035*sin(3.7*p.y+.7*p.z)+.045*sin(p.y*1.7-1.5);
}
float signal(vec3 p) {
  float a = p.x+.23*p.y+.35*sin(2.2*p.y+p.z);
  float b = p.x-.41*p.y+.27*p.z;
  float outflow = fract(.24*a-.23*frame.x+.48)-.5;
  float returnFlow = fract(.21*b+.17*frame.x+.66)-.5;
  return exp2(-250.*outflow*outflow)+.74*exp2(-390.*returnFlow*returnFlow);
}
float baseFade(vec3 p) {
  return smoothstep(-1.42,-.19,p.y)*(1.-smoothstep(1.75,2.9,abs(p.x)));
}
`;

const projection = `
uniform vec2 size;
mat3 orientation() {
  float yaw=frame.y, pitch=frame.z;
  mat3 turn=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw));
  mat3 tilt=mat3(1.,0.,0.,0.,cos(pitch),sin(pitch),0.,-sin(pitch),cos(pitch));
  return tilt*turn;
}
vec4 project(vec3 position) {
  vec3 p=orientation()*(position-vec3(-.08,1.29,.16));
  p.y+=.02;
  float radius=max(3.17,2.82*size.y/size.x);
  return vec4(p.xy*vec2(size.y/size.x,1.)/radius,-p.z*.12,1.);
}
`;

export const surfaceVertex = `#version 300 es
${common}
${projection}
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 texcoord;
layout(location=3) in float exposure;
out vec3 local, viewNormal, view;
out vec2 uv;
out float ambient;
void main() {
  local=position/7000.;
  gl_Position=project(local);
  view=orientation()*local;
  viewNormal=orientation()*normalize(normal);
  uv=texcoord;
  ambient=exposure;
}`;

export const surfaceFragment = `#version 300 es
${common}
${projection}
uniform sampler2D skin, detail;
in vec3 local, viewNormal, view;
in vec2 uv;
in float ambient;
out vec4 colour;

vec3 skinNormal(vec3 n, vec3 map) {
  vec3 u=dFdx(view), v=dFdy(view);
  vec2 a=dFdx(uv), b=dFdy(uv);
  vec3 tangent=normalize(u*b.y-v*a.y);
  vec3 bitangent=normalize(v*a.x-u*b.x);
  // The scan uses a top-down texture coordinate system.
  return normalize(n + .65*(tangent*map.x - bitangent*map.y)*sign(a.x*b.y-a.y*b.x));
}
void main(){
  vec3 tex=texture(skin,uv).rgb;
  vec3 smoothN=normalize(viewNormal);
  vec3 n=skinNormal(smoothN,texture(detail,uv).xyz*2.-1.);
  float tone=dot(tex,vec3(.29,.57,.14));
  vec3 key=normalize(vec3(-.80,.65,.52));
  float lambert=max(0.,dot(n,key)*.86+.14);
  float velvet=pow(1.-max(0.,smoothN.z),3.);
  float edge=pow(max(0.,dot(smoothN,normalize(vec3(-.86,.39,-.47)))),3.);
  float back=pow(max(0.,dot(smoothN,normalize(vec3(.92,.52,-.54)))),2.);
  float spec=pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),34.);
  float light=.053+.89*lambert+.07*max(0.,n.z)+.63*edge;
  float ao=.15+.85*ambient;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  float value=light*pow(tone*1.18,1.84)+.22*spec+.25*velvet;
  value=1.02*(1.-exp(-1.82*value*sqrt(value)))+.15*value/(.5+value);
  vec3 flesh=mix(vec3(1.),tex/max(.1,tone),.24)*value*ao;
  flesh+=vec3(1.,.46,.21)*back*.48*ao;
  flesh+=grain*.034*sqrt(value);

  float side=division(local);
  float energy=signal(local);
  float lit=max(0.,dot(n,normalize(vec3(.65,.75,.65))));
  // A scan-space fill keeps the lids and lips legible in silhouette.
  vec3 fill=orientation()*normalize(vec3(-.28,.38,1.));
  float relief=pow(max(0.,dot(n,fill)),4.);
  float forged=(.017+.43*lit*lit+.07*lambert+.32*back+.5*velvet+.37*relief)*ao*mix(.54,1.,ao);
  float level=local.y*17.+local.z*6.+local.x*2.1+sin(local.x*4.+local.z*3.);
  float stripe=abs(fract(level)-.5);
  float contour=(1.-smoothstep(.015,.015+fwidth(level),stripe))*(1.-smoothstep(.26,.7,fwidth(level)));
  vec3 digital=vec3(1.,.237,.036)*forged*(.02+1.46*tone);
  digital+=vec3(1.,.33,.066)*(.11+.21*energy)*contour*ao;
  float blend=smoothstep(-.19,.17,side);
  vec3 c=mix(flesh,digital,blend);
  c+=vec3(1.,.285,.063)*exp2(-abs(side)*7.)*ao*(.09+.18*energy);
  colour=vec4(c*baseFade(local),1.);
}`;

export const particleVertex = `#version 300 es
${common}
${projection}
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 rand;
out vec3 pigment;
uniform highp int layer; // surface points, connections, junctions
void main(){
  vec3 n=orientation()*normalize(normal);
  float side=division(position);
  float pulse=signal(position);
  float r=rand.x, t=rand.y;
  float face=smoothstep(-.1,.36,n.z);
  float fade=baseFade(position);
  float scale=size.y/680.;
  gl_Position=project(position);
  gl_Position.z-=.00056;
  if(layer==0) {
    float mask=smoothstep(-.24,.14,side+.2*(t-.5));
    float light=max(0.,dot(n,normalize(vec3(.58,.72,.55))));
    float rim=pow(1.-abs(n.z),3.);
    float heat=.07+.83*light*light+.74*rim+.13*max(0.,n.z);
    float spark=pow(r,7.)*(.75+.65*pulse);
    float intensity=heat*(.26+.6*t+.22*pulse+.09*frame.w);
    pigment=mix(vec3(1.,.24,.03),vec3(1.,.8,.44),min(1.,spark))*
            intensity*mask*fade*face;
    gl_PointSize=max(1.,scale*(1.05+.9*r+.8*spark));
    if(face*mask*fade<.01) gl_Position=vec4(2.,2.,2.,1.);
  } else {
    float flash=.5+.5*sin(frame.x*1.55+8.*r+position.y*2.);
    float strength=(.32+.68*smoothstep(-1.45,.35,side))*fade;
    float activity=pow(pulse,2.)+.38*frame.w;
    if(layer==1){
      pigment=vec3(1.,.33,.068)*(.225+.24*r+.82*activity)*strength*(.65+.35*flash);
    } else {
      pigment=vec3(1.,.37,.076)*(.88+.85*flash+1.95*activity)*strength;
    }
    gl_PointSize=max(4.,scale*(13.+13.*t+9.*activity));
  }
}`;

export const particleFragment = `#version 300 es
precision mediump float;
uniform highp int layer;
in vec3 pigment;
out vec4 colour;
void main(){
  float alpha=1.;
  if(layer!=1){
    vec2 delta=gl_PointCoord-.5;
    float d=dot(delta,delta);
    alpha=layer==0 ? 1.-smoothstep(.012,.25,d) :
      2.6*exp2(-690.*d)+.46*exp2(-93.*d)+.12*exp2(-22.*d);
  }
  colour=vec4(pigment*alpha,1.);
}`;
