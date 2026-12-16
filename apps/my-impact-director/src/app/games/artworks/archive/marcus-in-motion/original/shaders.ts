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
  return smoothstep(-1.22,-.18,p.y)*(1.-smoothstep(1.75,2.9,abs(p.x)));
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
  vec3 p=orientation()*(position-vec3(-.08,1.5,.13));
  p.y+=.02;
  float radius=max(3.38,(2.34+.57*smoothstep(.1,1.13,abs(frame.y)))*size.y/size.x);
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

vec3 eye(vec2 xy) {
  float r=length(xy);
  float a=atan(xy.y,xy.x);
  float streak=.5+.24*sin(a*64.+.39*r)+.18*sin(a*39.-.21*r)+.12*cos(a*101.+r*.21);
  vec3 iris=mix(vec3(.19,.112,.064),vec3(.43,.289,.145),streak);
  iris*=.92+.29*sin(a);
  iris=mix(vec3(.045,.023,.012),iris,1.-smoothstep(10.7,13.,r));
  iris=mix(vec3(.028,.017,.012),iris,smoothstep(5.1,6.1,r));
  vec3 white=mix(vec3(.92,.835,.79),vec3(.51,.262,.212),smoothstep(14.,35.,r));
  vec3 eyeColor=mix(iris,white,smoothstep(12.5,14.,r));
  float shadow=1.-smoothstep(.25,1.1,length(vec2(xy.x/35.,(xy.y-4.)/16.)));
  eyeColor*=.37+.57*shadow;
  vec2 shine=xy+vec2(4.,3.)-vec2(frame.y,frame.z)*13.;
  eyeColor+=vec3(1.,.975,.89)*(.8*exp(-dot(shine,shine)*.44)+.19*exp(-dot(shine,shine)*.034));
  vec2 glint=shine-vec2(7.,-.5);
  eyeColor+=vec3(.91,.92,1.)*.5*exp(-dot(glint,glint)*.98);
  return eyeColor;
}
void main(){
  vec3 tex=texture(skin,uv).rgb;
  vec3 smoothN=normalize(viewNormal);
  vec3 n=smoothN;
  float tone=dot(tex,vec3(.29,.57,.14));
  vec3 key=normalize(vec3(-.80,.65,.52));
  float lambert=max(0.,dot(n,key)*.86+.14);
  float velvet=pow(1.-max(0.,smoothN.z),3.);
  float edge=pow(max(0.,dot(smoothN,normalize(vec3(-.86,.39,-.47)))),3.);
  float back=pow(max(0.,dot(smoothN,normalize(vec3(.92,.52,-.54)))),2.);
  float spec=pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),34.);
  float light=.053+.89*lambert+.07*max(0.,n.z)+.63*edge;
  float ao=.23+.77*max(0.,ambient);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;

  vec3 flesh=mix(tex,vec3(tone),.12)*(.65+.39*lambert+.12*max(0.,n.z)+.28*edge)*(.71+.29*ao);
  flesh+=vec3(1.,.88,.78)*(.046*spec+velvet*.135+.12*edge);
  flesh+=vec3(1.,.46,.21)*back*.48*ao+grain*.014;

  float side=division(local);
  float energy=signal(local);
  float lit=max(0.,dot(n,normalize(vec3(.65,.75,.65))));
  // A scan-space fill keeps the lids and lips legible in silhouette.
  vec3 fill=orientation()*normalize(vec3(-.28,.38,1.));
  float relief=pow(max(0.,dot(n,fill)),4.);
  float forged=(.124+.43*lit*lit+.07*lambert+.32*back+.5*velvet+.37*relief)*ao*mix(.54,1.,ao);
  float level=local.y*17.+local.z*6.+local.x*2.1+sin(local.x*4.+local.z*3.);
  float stripe=abs(fract(level)-.5);
  float contour=(1.-smoothstep(.015,.015+fwidth(level),stripe))*(1.-smoothstep(.26,.7,fwidth(level)));
  vec3 digital=vec3(1.,.237,.036)*forged*(.02+1.46*tone);
  digital+=vec3(1.,.33,.066)*(.11+.21*energy)*contour*ao;

  float socket=length((local.xy-vec2(.54,1.67))*vec2(1.65,2.55));
  digital+=smoothstep(1.39,1.75,local.z)*(1.-smoothstep(.32,1.2,socket))*
    vec3(1.,.35,.048)*(.067+.23*tone+.043*energy);
  if(ambient<0.){
    vec2 eyeUV=vec2((local.x<0. ? .25 : .75)+uv.x*.00437, .5+(uv.y*.74+uv.x*(local.x<0.?-.021:.051))*.016);
    vec3 gaze=texture(detail,eyeUV).rgb;
    flesh=mix(gaze,eye(uv),.21);
    vec2 reflection=uv+vec2(3.,3.)-6.*vec2(frame.y,frame.z);
    flesh+=vec3(1.,.98,.92)*.57*exp(-.62*dot(reflection,reflection));
    digital=flesh*vec3(.98,.56,.29)+vec3(.03,.01,.0)+vec3(1.,.69,.22)*.43*exp(-.46*dot(reflection,reflection));
  }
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
  if(layer==3){
    float luma=(.025+.145*r*r)*(.44+.56*max(0.,n.y))*(.42+pow(1.-abs(n.z),2.));
    vec3 glint=vec3(.98,.86,.72)*luma;
    vec3 filament=mix(vec3(1.,.201,.019),vec3(1.,.63,.19),r*r*pulse*.71)
     *(.075+.235*r*r+.16*pulse+.12*frame.w);
    pigment=mix(glint,filament,smoothstep(-.41,.25,side))*(1.-smoothstep(.44,1.,t));
    gl_PointSize=1.;
  } else if(layer==0) {
    float mask=smoothstep(-.24,.14,side+.2*(t-.5));
    mask*=mix(1.,smoothstep(.215,.365,length((position.xy-vec2(.54,1.67))*vec2(1.,2.32))),smoothstep(1.45,1.73,position.z));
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
    float strength=(.38+.62*smoothstep(-1.45,.35,side))*fade;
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
  if(layer!=1 && layer!=3){
    vec2 delta=gl_PointCoord-.5;
    float d=dot(delta,delta);
    alpha=layer==0 ? 1.-smoothstep(.012,.25,d) :
      2.6*exp2(-690.*d)+.46*exp2(-93.*d)+.12*exp2(-22.*d);
  }
  colour=vec4(pigment*alpha,1.);
}`;
