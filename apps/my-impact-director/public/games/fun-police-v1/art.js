/* Original canvas illustration for Fun Police: World of Wonder.
   All positions are in the 600 × 480 arcade frame. Actors stand at a local foot origin. */
(() => {
  'use strict';
  const W = 600, H = 480, TAU = Math.PI * 2;
  const INK = '#302735', DEEP = '#49344d', PAPER = '#fff0c9', GOLD = '#ffcf53';
  const RED = '#f55a68', PINK = '#ff67a1', AQUA = '#56d9cd', JADE = '#247e85';
  const sin = Math.sin, cos = Math.cos, clamp = (n, a=0, b=1) => Math.min(b, Math.max(a,n));
  const paths = new Map();
  let c, background, grain, reducedMotion=false;
  function shape(d, fill, stroke=INK, width=1.6) {
    let p = paths.get(d);
    if (!p) { p = new Path2D(d); paths.set(d,p); }
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
  }
  function oval(x,y,rx,ry,f,st=null,w=1,rot=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,rot,0,TAU);
    if (f) { c.fillStyle=f; c.fill(); }
    if(st) { c.strokeStyle=st; c.lineWidth=w; c.stroke(); }
  }
  function poly(points,f,st=null,w=1) {
    c.beginPath(); c.moveTo(points[0], points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(f) { c.closePath(); c.fillStyle=f; c.fill(); }
    if(st) {c.lineWidth=w; c.strokeStyle=st; c.stroke();}
  }
  function line(x,y,u,v,st,w=1) {poly([x,y,u,v],null,st,w);}
  function rect(x,y,w,h,f) { c.fillStyle=f; c.fillRect(x,y,w,h); }
  function local(x,y,s,r,fn) {c.save(); c.translate(x,y); c.rotate(r); c.scale(s,s); fn(); c.restore();}
  function star(x,y,r,f,points=4) {
    const p=[];
    for(let i=0;i<points*2;i++) { const a=i*Math.PI/points-Math.PI/2, v=i%2?r*.32:r; p.push(x+cos(a)*v,y+sin(a)*v); }
    poly(p,f);
  }
  function flower(x,y,r,col,center=GOLD) {
    for(let i=0;i<5;i++) {const a=i*TAU/5;oval(x+cos(a)*r*.48,y+sin(a)*r*.48,r*.45,r*.3,col,null,1,a);}
    oval(x,y,r*.28,r*.28,center);
  }
  function heart(x,y,s,col,r=0,edge=null) {
    local(x,y,s,r,()=>shape('M0 4 C-3 1 -11 -4 -10 -10 C-9 -16 -2 -17 0 -11 C5 -17 11 -14 11 -9 C11 -4 4 2 0 4Z',col,edge,1));
  }
  function random(n) { const t=sin(n*127.1+311.7)*43758.5453; return t-Math.floor(t); }
  function canvas(scale) {
    const el=document.createElement('canvas'); el.width=W*scale; el.height=H*scale;
    const ctx=el.getContext('2d');ctx.scale(scale,scale);ctx.lineCap='round';ctx.lineJoin='round';return [el,ctx];
  }

  // The receding shopfronts share one surveyed street line. Each façade gets
  // its own roof, cornice, pilasters, mullions, striped blind and projecting sign.
  const facades = [
    ['#e29c90','#85506b','#f3be97','#754b66','#455d71','#fce3a8','#dc686d'],
    ['#edba82','#955b66','#ffe1a2','#785163','#426573','#fff0c1','#3f9d96'],
    ['#8db9ae','#4c7a85','#dce2bd','#497686','#544e66','#f9e3b3','#e77779'],
    ['#e29a83','#a25b69','#ffc997','#755568','#446c76','#fcdf9c','#c35968']
  ];
  function house(dir,a,b,h,index,dull) {
    const pal=dull?['#8e9da1','#687c83','#bac4c0','#657980','#50636e','#d1d2b9','#8e9691']:facades[index%4];
    const [wall,side,trim,roof,win,glass,awning]=pal;
    const x=(u)=>300+dir*393*(a+(b-a)*u);
    const y=(u,v)=>183+(a+(b-a)*u)*(224-v);
    const face=(pts,f,s=null,w=1)=>{
      const p=[];for(let i=0;i<pts.length;i+=2) p.push(x(pts[i]),y(pts[i],pts[i+1]));poly(p,f,s,w);
    };
    const band=(u,v,U,V,f,s=null,w=1)=>face([u,v,U,v,U,V,u,V],f,s,w);
    const d=(a+b)/2, edge=d*.9, shade=dull?'#74858c':'#926e73';
    band(0,0,1,h,wall,side,Math.max(.35,edge));
    band(.974,0,1,h,side);
    // A folded mansard makes a serrated, irregular skyline.
    face([0,h,.045,h+35,.962,h+35,1,h],roof,side,Math.max(.35,edge));
    band(.03,h+33,.97,h+36,side);
    band(.10,h+35,.16,h+57,side);
    band(.088,h+53,.17,h+59,trim);
    for(let k=0;k<3;k++) {
      const u=.18+k*.29;
      face([u-.067,h+1,u-.048,h+19,u,h+29,u+.045,h+18,u+.064,h+1],trim,side,edge*.85);
      band(u-.024,h+3,u+.025,h+15,win);
      face([u-.075,h+17,u,h+29,u+.064,h+18],null,roof,Math.max(.45,1.5*d));
    }
    band(0,h-9,1,h-4,shade);
    band(-.014,h-4,1.015,h+2,trim,side,Math.max(.4,edge));
    for(let k=0;k<4;k++) {
      const u=.044+k*.25;
      band(u,3,u+.018,h-13,trim);
      for(let row=0;row<2;row++) {
        const top=h-22-row*(h-96)/2, low=top-(h-111)/2;
        band(u+.021,low-5,u+.184,top,shade);
        face([u+.03,low,u+.03,top-6,u+.058,top,u+.152,top,u+.172,top-6,u+.172,low],win,trim,Math.max(.4,1.9*d));
        band(u+.04,top-17,u+.163,top-9,glass);
        band(u+.049,low+2,u+.093,top-19,dull?'#849498':'#7d9ca1');
        band(u+.1,low,u+.108,top-6,trim);
        band(u+.025,low-3,u+.183,low+1,trim);
        if ((k+index+row)%3===0) {
          // Louvered shutters in a quiet room, and flower boxes in the festival.
          if(dull) {
            band(u+.033,low+2,u+.09,top-10,side);
            for(let j=0;j<4;j++)band(u+.039,low+5+j*7,u+.087,low+6+j*7,'#91a1a1');
          } else {
            band(u+.02,low-7,u+.19,low-1,roof,side,.5*d);
            for(let j=0;j<5;j++) {
              const v=u+.035+j*.031;
              oval(x(v),y(v,low+1),3.4*d,3.8*d,'#538d7e');
              flower(x(v),y(v,low+3+(j%2)*3),3.2*d,j%2?GOLD:RED);
            }
          }
        }
        if((index+k)%4===2) {
          // Paired round arches interrupt the tall, straight sash windows.
          face([u+.018,top-7,u+.041,top+3,u+.097,top+9,u+.158,top+4,u+.185,top-6,
            u+.162,top-5,u+.148,top,u+.097,top+4,u+.058,top,u+.043,top-6],trim);
        }
      }
    }
    band(-.006,78,1.006,82,trim);
    band(0,0,1,72,side);
    for(let k=0;k<3;k++){
      const u=.04+k*.325;
      band(u,8,u+.264,63,win,trim,Math.max(.35,d*1.6));
      band(u+.016,35,u+.25,57,glass);
      // Painted reflection in a pane.
      face([u+.065,37,u+.085,37,u+.182,56,u+.158,56],trim);
      band(u+.115,9,u+.13,62,side);
    }
    for(let k=0;k<12;k++) {
      const u=k/12,U=(k+1)/12;
      face([u,73,U,73,U,61,u,61],k%2?awning:glass);
      face([u,61,U,61,U-.006,56,u+.01,56],k%2?awning:trim);
    }
    band(0,0,1,4,trim);
    // Cabinet sign hung from the pavement corner.
    if(d>.19){
      const xx=x(.84), yy=y(.84,113);
      line(xx,yy,xx-dir*19*d,yy,side,2.1*d);
      line(xx-dir*16*d,yy,xx-dir*16*d,yy+7*d,side,d);
      oval(xx-dir*16*d,yy+16*d,8*d,10*d,awning,trim,1.6*d);
      star(xx-dir*16*d,yy+16*d,4.6*d,glass);
    }
  }

  function skyline(dull) {
    const sky=dull?'#b5c5c6':'#ffbe9d', mist=dull?'#a1b2b6':'#eca58e';
    const pale=dull?'#e0dfc9':'#ffe8aa', ray=dull?'#bfcccb':'#ffd39d';
    rect(0,0,W,H,sky);
    for(let i=0;i<19;i++){
      const a=Math.PI+i*Math.PI/18;
      poly([322,177,322+cos(a)*700,177+sin(a)*700,322+cos(a+.065)*700,177+sin(a+.065)*700],ray);
    }
    oval(322,140,51,51,pale);
    // Horizontal overprint streaks, like the ink in a travel lithograph.
    for(let i=0;i<65;i++){
      const y=25+random(i+32)*130, x=random(i+87)*630;
      line(x,y,x+3+random(i+5)*34,y,dull?'#ccd4cb':'#ffdeb0',.6);
    }
    const cloud=dull?'#d2d8d1':'#ffdfb8';
    for(let i=0;i<7;i++){
      local(i*108-33,27+random(i+20)*68,.55+random(i+2)*.5,0,()=>{
        shape('M-60 10 Q-55 6 -42 7 Q-38 -1 -26 2 Q-25 -13 -9 -10 Q1 -25 17 -14 Q26 -15 33 -6 Q46 -8 54 2 L70 5 Q76 9 85 10Z',cloud,null);
      });
    }
    // Rooftops through successive atmospheric planes.
    for(let row=0;row<2;row++)for(let i=0;i<28;i++){
      const x=i*24-20+row*13, y=141+row*17-random(i+row*18)*22, w=15+random(i+101)*17;
      poly([x,192,x,y,x+4,y,x+4,y-6,x+w*.46,y-10,x+w*.8,y-8,x+w,y,x+w,192],row?(dull?'#93a4a7':'#b89198'):mist);
    }
    if(!dull) {
      // A small wheel rises behind the eastern terraces.
      local(358,134,.72,0,()=>{
        const metal='#967787';
        line(-17,34,0,1,metal,2);line(17,34,0,1,metal,2);
        oval(0,0,35,35,null,metal,1.7);oval(0,0,31,31,null,'#f6c5a2',1.1);
        for(let i=0;i<12;i++){
          const a=i*TAU/12, x=cos(a)*34,y=sin(a)*34;
          line(0,0,x,y,'#a9888d',.9);
          line(x,y,x,y+3,metal,.8);
          poly([x-2.8,y+3,x+2.8,y+3,x+2,y+6,x-2,y+6],i%2?'#cf7987':'#609796');
        }
        flower(0,0,5,GOLD);
      });
    }
    // Wonderland's municipal clock pavilion, visible at the vanishing point.
    local(300,201,1,0,()=>{
      const a=dull?'#82969b':'#9d7c87', b=dull?'#657e85':'#6e677f', lit=dull?'#c7cfbf':'#ffdaa0';
      shape('M-47 1 L-47 -29 -41 -34 -36 -28 -36 -39 -39 -40 -25 -47 -13 -42 -13 -59 -10 -61 -9 -75 -12 -78 -6 -83 -2 -95 0 -106 2 -95 5 -84 12 -79 9 -75 10 -62 14 -59 14 -42 25 -47 39 -40 36 -37 37 -29 42 -35 47 -29 47 1Z',a,b,.9);
      shape('M-12 -78 L-6 -84 0 -99 5 -84 12 -78Z',b,null);
      shape('M-14 0 L-14 -17 Q0 -37 14 -17 L14 0Z',b,null);
      oval(0,-57,7,7,lit,b,1.2);line(0,-57,0,-62,b,1.2);line(0,-57,4,-56,b,1.2);
      for(const s of [-1,1])for(let i=0;i<3;i++){rect(s*(19+i*7)-1,-32,3,13,b);rect(s*(18+i*7)-1,-14,3,12,lit);}
      line(-36,-37,-14,-39,lit,1.3);line(14,-39,36,-37,lit,1.3);
    });
  }
  function street(dull) {
    const walk=dull?'#acb4b1':'#dcac9c',curb=dull?'#71838a':'#9c7784';
    const road=dull?'#8f9fa3':'#c29ba0', roadLight=dull?'#98a6a8':'#d5aca5';
    const far=dull?'#c0c8c1':'#e4beaa';
    rect(0,194,W,286,walk);
    poly([300,183,766,480,-166,480],road);
    // Light falls diagonally across the paving.
    poly([300,183,615,480,195,480],roadLight);
    poly([300,183,315,226,264,236],far);
    for(const sign of [-1,1]){
      poly([300,183,300+sign*485,480,300+sign*454,480],curb);
      poly([300,183,300+sign*454,480,300+sign*448,480],far);
    }
    // Offset cobble courses become farther apart near the spectator.
    for(let r=1;r<20;r++){
      const d=r*r*.0032, y=183+d*240;
      if(y>483)break;
      for(let j=-15;j<=15;j++){
        const x=300+(j+(r%2)*.5)*52*d;
        if(Math.abs(x-300)>d*355)continue;
        if(random(r*233+j*7)>.36){
          line(x,y,x+26*d,y,curb,.3+d*.6);
          line(x+26*d,y,x+26*d+(x-300)*.014,y+2.5*d,curb,.3+d*.55);
        }
      }
    }
    const ds=[.095,.15,.227,.34,.50,.72,1.07];
    for(const dir of [-1,1]){
      for(let i=0;i<ds.length-1;i++) {
        const off=dir<0?0:.012;
        house(dir,ds[i]+off,ds[i+1]+off, [284,321,300,337,306,361][(i+(dir>0?2:0))%6],i+(dir>0?2:0),dull);
      }
    }
    for(let r=1;r<16;r++){
      const d=r*r*.0058, y=183+d*226;
      for(const sign of [-1,1]){
        line(300+sign*385*d,y,300+sign*355*d,y+4*d,curb,Math.max(.45,d));
      }
    }
    // Fin-de-siècle streetlamps, graduated in depth.
    if(!dull) {
      // Screenprinted pavement, revealed by impact as the colour plate fades in.
      for(const side of [-1,1])for(let i=0;i<13;i++){
        const d=.2+i*.081, x=300+side*(183+(i%3)*31)*d,y=183+d*240;
        c.save();c.translate(x,y);c.scale(d,d*.38);
        const chalk=['#dba9ac','#e8bd9b','#afaaa6'][i%3];
        for(let j=0;j<6;j++){const a=j*TAU/6;oval(cos(a)*7,sin(a)*7,5,2.7,null,chalk,1.8,a);}
        oval(0,0,3,3,null,chalk,1.4);c.restore();
      }
    }
    for(const dir of [-1,1])for(const d of [.23,.37,.59,.9]){
      local(300+dir*344*d,183+d*228,d,0,()=>{
        const metal=dull?'#526a74':'#4f5167';
        shape('M-7 0 L-6 -4 -3 -6 -2 -19 -1 -108 1 -108 2 -19 3 -6 6 -4 7 0Z',metal,null);
        shape('M-3 -105 L-2 -110 Q-9 -118 -9 -126 L-11 -129 -3 -132 0 -137 3 -132 11 -129 9 -126 Q8 -118 2 -110 L3 -105Z',metal,null);
        shape('M-7 -126 L7 -126 2 -113 -2 -113Z',dull?'#e0debf':'#ffe4a0',null);
        line(0,-125,0,-113,metal,1);
      });
    }
  }
  function prepare(){
    const old=c,scale=2;
    background=[true,false].map(dull=>{const [el,ctx]=canvas(scale);c=ctx;skyline(dull);street(dull);return el;});
    const tile=document.createElement('canvas');tile.width=tile.height=112;
    const g=tile.getContext('2d'), source=g.createImageData(112,112);
    for(let i=0;i<112*112;i++) {
      const shade=random(i)>0.49?255:28;source.data[i*4]=shade;source.data[i*4+1]=shade;
      source.data[i*4+2]=shade;source.data[i*4+3]=Math.floor(4+random(i+549)*16);
    }
    g.putImageData(source,0,0);grain=old.createPattern(tile,'repeat');c=old;
  }
  function limb(x,y,kx,ky,ex,ey,col,width) {
    poly([x,y,kx,ky,ex,ey],null,INK,width+2.8);
    poly([x,y,kx,ky,ex,ey],null,col,width);
  }
  function shoe(x,y,dir,col) {
    c.save();c.translate(x,y);c.scale(dir,1);
    shape('M-4 -3 Q-4 -7 2 -6 L5 -3 Q11 -3 12 0 Q12 3 -4 2Z',col,INK,1.2);
    line(4,-2,8,-1,'#faf0c8',.8);c.restore();
  }
  function badge(x,y,s,fill=PAPER) {
    local(x,y,s,0,()=>shape('M0 -5 L5 -3 4 2 0 5 -4 2 -5 -3Z',fill,INK,.8));
  }
  function headSkin(v,good) {
    return (good?['#e3ae8e','#b97657','#8d5948','#ffca93','#cf8966','#f8c193']:['#d4bea5','#dbc6b4','#c3ae9c','#ceb798','#c1a997','#d4c2b1'])[v];
  }
  function eyes(good,v) {
    if(good){
      shape('M-6 -57 Q-4 -60 -2 -57 M3 -58 Q5 -61 7 -58',null,INK,1.3);
      shape('M-3 -52 Q1 -48 6 -53 Q3 -44 -3 -52Z',INK,null);
      line(0,-51,3,-51,PAPER,1);
    } else {
      shape('M-9 -60 L-2 -58 M2 -58 L8 -61',null,INK,2.2);
      oval(-4,-56.7,1.25,1.5,INK);oval(4.2,-57.2,1.25,1.5,INK);
      shape('M-2 -50 Q1 -53 6 -51',null,INK,1.35);
      if(v===1||v===5) {
        oval(-4.5,-57,4.1,3.1,null,INK,.95);oval(5,-57.5,3.8,3,null,INK,.95);line(-.4,-57,1.2,-57,INK,1);
      }
    }
  }
  function cop(v,t,ph,dir,urgent) {
    const build=[[1,1],[1.15,.90],[.96,1.08],[1.12,.96],[.94,1.04],[.91,1.10]][v];
    c.scale(build[0],build[1]);
    const skin=headSkin(v,false), suit=['#637581','#566371','#8a9185','#656879','#77878b','#65727e'][v];
    const pale=['#91a0a3','#899197','#aeb1a3','#9694a1','#a3b0aa','#95a2a5'][v];
    const step=sin(t*(urgent?7:4.2)+ph), bounce=Math.abs(step)*1.8, sw=sin(t*1.8+ph);
    limb(-7,-26,-7+step*4,-14,-8+step*7,-3,suit,7);shoe(-8+step*7,-2,-1,DEEP);
    limb(6,-27,7-step*4,-16,9-step*6,-3,pale,7);shoe(9-step*6,-2,1,DEEP);
    c.save();c.translate(0,-bounce);c.rotate(sw*.019);
    // All officials wear a stern pale shirt, four-square lapels and a permit sash.
    shape('M-7 -49 L5 -50 16 -45 19 -26 14 -24 14 -19 2 -20 -1 -23 -3 -20 -16 -19 -15 -37 -19 -29 -24 -32 -20 -44Z',suit,INK,1.9);
    shape('M-8 -48 L-2 -49 5 -50 9 -47 2 -32Z',PAPER,INK,1);
    shape('M-2 -46 L2 -47 3 -44 2 -42 4 -36 2 -32 -1 -37 0 -42Z',INK,null);
    shape('M-9 -47 L-10 -41 -6 -41 -8 -38 1 -30 -5 -45Z M7 -48 L11 -43 7 -42 9 -39 2 -33Z',pale,INK,.9);
    line(-14,-25,-3,-26,INK,.85);oval(1,-27,1,1,PAPER);badge(11,-41,.65);
    shape('M-22 -36 L-16 -33 -18 -29 -24 -32Z',pale,INK,.8);
    if(v===1) {
      shape('M-7 -41 L-2 -34 4 -40 8 -32 3 -24 -4 -24 -8 -30Z','#777f84',INK,.9);
      for(let i=0;i<3;i++)oval(0,-33+i*3.3,.7,.7,GOLD);
      shape('M3 -27 Q10 -22 13 -29',null,'#e5cea4',1);
    }
    if(v===4) {
      shape('M-12 -42 L-5 -44 -7 -38 0 -36 10 -44 14 -39 12 -28 17 -16 3 -18 -1 -22 -6 -17 -17 -16 -14 -28Z','#889590',INK,1.3);
      line(-13,-28,12,-29,INK,1.7);badge(5,-28,.4,PAPER);
      shape('M-12 -43 L-6 -49 0 -45 -4 -36Z M10 -47 L15 -43 5 -36 7 -43Z',pale,INK,.8);
    }
    // Faces have a protruding nose, angular jowls and different hats.
    shape('M-11 -66 Q-10 -72 0 -71 Q10 -71 12 -64 L10 -59 12 -55 9 -54 9 -49 3 -46 -4 -47 -9 -51 -10 -55 Q-14 -54 -14 -58 Q-14 -61 -11 -60Z',skin,INK,1.65);
    shape('M-11 -66 Q-8 -71 -1 -72 L8 -69 11 -64 4 -66 -5 -64 -7 -58 -10 -58Z','#505261',null);
    shape('M0 -59 Q2 -57 3 -55 L0 -54',null,'#846f69',1.05);
    eyes(false,v);
    if(v===0||v===4) {
      shape('M-13 -68 Q-10 -73 -4 -74 L6 -77 14 -73 13 -68 8 -65 -9 -64Z',suit,INK,1.6);
      shape('M-12 -66 L10 -68 14 -65 Q8 -61 1 -63 L-10 -64Z',INK,null);badge(2,-70,.63,GOLD);
    } else if(v===1||v===3) {
      shape('M-12 -66 Q-11 -79 -2 -78 Q9 -80 10 -68 L15 -68 Q16 -64 -12 -63 L-15 -64Z',v===1?'#414752':suit,INK,1.5);
      shape('M-11 -68 L10 -70 10 -67 -12 -65Z',pale,null);
      if(v===3)shape('M-4 -53 Q-2 -56 1 -54 Q5 -57 8 -54 Q5 -51 1 -53 Q-2 -51 -4 -53Z',INK,null);
    } else if(v===2) {
      shape('M-11 -68 L-8 -80 6 -84 9 -70Z','#e2d9bd',INK,1.35);
      shape('M-8 -79 L5 -82 M-6 -76 L5 -79',null,'#8b8380',.9);
      shape('M-13 -68 L-3 -76 7 -74 12 -69 16 -67 -12 -63 -16 -65Z',pale,INK,1.6);
      shape('M-9 -70 L10 -73 12 -69 -12 -66Z',suit,INK,.8);
    } else {
      shape('M-12 -67 Q-8 -76 0 -74 L-2 -79 Q6 -79 8 -73 L11 -75 Q14 -70 10 -66 L6 -67 -1 -67 -9 -63Z','#d7d5c4',INK,1.5);
    }
    limb(13,-43,17,-34,10,-30,pale,5);
    const propY=-32+sw;
    c.save();c.translate(-10,propY);c.rotate(-.12+step*.035);
    if(v===3){
      shape('M-14 -14 Q-4 -16 0 -12 Q5 -15 14 -13 L14 9 Q5 8 0 12 Q-7 9 -14 11Z','#676577',INK,1.5);
      shape('M-12 -13 Q-5 -14 0 -11 Q6 -14 12 -12 L12 6 Q6 5 0 9 Q-6 7 -12 8Z',PAPER,INK,.9);
      line(0,-10,0,8,INK,.9);
      for(let i=0;i<4;i++){line(-10,-9+i*3,-3,-8+i*3,'#807980',.7);line(3,-8+i*3,10,-9+i*3,'#807980',.7);}
    } else if(v===2) {
      for(let i=0;i<4;i++) {
        c.save();c.rotate((i-2)*.07);rect(-10,-9-i*2,20,20,PAPER);poly([-10,-9-i*2,10,-9-i*2,10,11-i*2,-10,11-i*2,-10,-9-i*2],null,INK,1);c.restore();
      }
      for(let i=0;i<3;i++)line(-7,-10+i*3,6-i*1.5,-10+i*3,'#6c7274',.8);
      badge(4,-1,.65,RED);
    } else if(v===5) {
      // A handheld rubber stamp the size of the regulation it certifies.
      shape('M-7 -3 Q-9 -6 -6 -11 Q-4 -16 1 -14 Q6 -12 4 -7 L1 -3 2 2 7 3 8 7 -11 7 -10 3 -5 2Z','#9c7e71',INK,1.5);
      shape('M-12 6 L9 6 10 11 -13 11Z','#455564',INK,1.3);
      line(-11,11,9,11,'#ce7173',1.4);
    } else if(v===4) {
      line(2,0,-9,13,INK,5);line(1,1,-9,13,'#b49263',2);
      oval(6,-4,9,9,'#c7e1d4',INK,2.7);shape('M0 -5 Q1 -10 7 -10',null,PAPER,2);
    } else {
      shape('M-8 -12 L9 -12 10 12 -9 12Z','#a58d75',INK,1.4);rect(-6.7,-9.8,13.7,19,PAPER);
      shape('M-4 -14 L3 -14 5 -9 -5 -9Z','#6d7b80',INK,.9);
      for(let i=0;i<2;i++)line(-4,-6+i*2.7,5,-6+i*2.7,'#8c8582',.8);
      oval(1,3,3.25,3.25,null,'#c6555d',1.2);line(-1.4,5.4,3.4,.6,'#c6555d',1.2);
    }
    c.restore();
    oval(-18,propY+4,3.7,3.2,skin,INK,1);oval(8,-29,3.8,3.1,skin,INK,1);
    c.restore();
  }
  const outfits=[
    ['#1f5268','#4cccbf','#ffb45f'],['#ed725b','#f5c342','#776fbb'],['#d94471','#f4ad4e','#418e91'],
    ['#408e91','#ff9067','#474c6c'],['#3a9393','#63c4a2','#ff8b52'],['#88579a','#ff8fbb','#f4c552']
  ];
  function guitar() {
    shape('M-8 2 Q-16 -3 -12 -9 Q-8 -15 -3 -12 Q1 -11 4 -14 L13 -24 15 -22 7 -9 Q8 -6 4 -4 Q8 2 3 6 Q-3 11 -8 2Z','#eead55',INK,1.4);
    oval(-4,-4,2.8,2.6,'#5c4451');line(-6,-1,15,-24,PAPER,.9);line(-9,0,-5,3,INK,1.2);
  }
  function good(v,t,ph,dance,joy,flinch) {
    const [out,acc,detail]=outfits[v], skin=headSkin(v,true);
    const beat=sin(t*(dance?7.8:4.7)+ph),counter=cos(t*(dance?7.8:4.7)+ph);
    const amp=dance?1.35:1, hop=Math.abs(beat)*(dance?4:2)+sin(joy*Math.PI)*9;
    const kick=beat*amp, arm=counter*amp;
    c.save();c.translate(0,-hop-flinch*4);c.rotate((kick*.036)+(flinch*.13));
    limb(-6,-23,-9+kick*4,-12,-9+kick*8,-3,v===0?JADE:detail,5.2);
    limb(6,-23,10-kick*5,-13,9-kick*8,-3,v===0?JADE:acc,5.4);
    shoe(-9+kick*8,-2,-1,v===0?'#f4b745':out);shoe(9-kick*8,-2,1,v===0?'#f4b745':detail);
    if(v===4){
      // The bird suit has hand-inked eye feathers fanning above both shoulders.
      for(let i=0;i<7;i++){
        c.save();c.translate(0,-42);c.rotate((i-3)*.28+beat*.03);
        shape('M0 6 Q-12 -7 -7 -26 Q-2 -40 1 -40 Q12 -31 8 -17Z',i%2?'#236f7b':AQUA,INK,1.2);
        oval(0,-28,4.6,6.1,GOLD);oval(0,-28,2.3,3.5,'#675381');c.restore();
      }
    }
    if(v===1||v===0){
      shape('M-11 -67 Q0 -79 12 -67 Q14 -56 17 -43 L12 -36 -13 -37 -17 -43Z',v===0?'#244b60':'#765341',INK,1.4);
    }
    if(v===1||v===4||v===0){
      shape('M-7 -47 Q-1 -50 7 -47 L12 -42 11 -35 Q15 -27 19 -21 Q9 -16 0 -20 Q-8 -16 -18 -21 L-11 -36 -13 -42Z',out,INK,1.7);
      if(v===0)shape('M-13 -42 L-7 -46 0 -42 6 -47 13 -43 5 -37 -4 -37Z',PAPER,INK,.95);
      if(v===1)for(let i=0;i<4;i++)flower(-9+i*6,-24+(i%2)*2,2.4,i%2?GOLD:PINK);
      if(v===4)shape('M-11 -39 Q-4 -42 1 -33 Q4 -42 12 -39 L8 -25 2 -23 -6 -25Z',acc,INK,1);
    } else {
      shape('M-8 -48 L7 -48 14 -43 10 -31 12 -21 1 -22 -2 -25 -5 -21 -12 -22 -10 -32 -14 -41Z',out,INK,1.8);
      if(v===2){
        shape('M-10 -44 L9 -28 10 -34 -5 -46Z',GOLD,null);
        for(let i=0;i<3;i++)oval(4,-40+i*5,1.1,1.1,PAPER);
      }
      if(v===3)for(let i=0;i<4;i++)line(-9,-38+i*3,9,-38+i*3,PAPER,1.25);
      if(v===5){star(1,-37,6,GOLD,5);line(-10,-26,10,-26,PINK,3);}
    }
    const lx=-20-arm*2, ly=-46-arm*7, rx=19+arm*2, ry=-43+arm*6;
    if(v===1||v===2||v===3){
      limb(-11,-42,-17,-33,-8,-30,acc,4.7);limb(11,-42,18,-39,19,-48+arm*2,acc,4.7);
    } else {
      limb(-11,-42,-19,-38,lx,ly,acc,4.9);limb(11,-42,18,-37,rx,ry,acc,4.9);
      oval(lx,ly-1,3.2,3.3,skin,INK,.9);oval(rx,ry-1,3.2,3.3,skin,INK,.9);
    }
    if(v===0)shape('M-12 -66 Q-1 -79 12 -66 L13 -52 6 -46 -5 -46 -12 -53Z',PAPER,INK,1.15);
    shape('M-9 -64 Q-7 -71 1 -70 Q10 -69 10 -61 L10 -55 Q8 -48 2 -47 Q-6 -47 -9 -55 Q-13 -55 -12 -59 Q-12 -61 -9 -60Z',skin,INK,1.5);
    shape('M-9 -65 Q-6 -72 2 -71 Q10 -71 11 -64 Q6 -64 2 -67 Q-2 -62 -8 -62 L-8 -58 -10 -59Z',v===0?'#784849':'#714d45',null);
    eyes(true,v);
    if(v===0) {
      shape('M-11 -64 Q-8 -77 2 -75 Q11 -74 13 -64 Q8 -70 1 -69 Q-7 -69 -11 -61Z','#244b60',INK,1.3);flower(10,-67,3.7,GOLD);
      shape('M0 -44 L0 -38 M-2 -41 L2 -41',null,GOLD,1.2);
    }
    if(v===1) {
      for(let i=0;i<5;i++)flower(-9+i*4.5,-66-Math.sin(i*.8)*2,2.75,i%2?PINK:GOLD);
      oval(-4,-57.5,3.5,3.2,'#cf7590',INK,1);oval(5,-58,3.4,3.2,'#d48696',INK,1);line(-.2,-58,1.5,-58,INK,1);
      local(1,-28,.91,beat*.04,guitar);
    }
    if(v===2) {
      shape('M-12 -65 L-10 -76 Q0 -80 11 -76 L10 -66 13 -65 Q8 -62 0 -64 L-11 -63Z',out,INK,1.4);
      line(-10,-69,10,-70,GOLD,2);star(0,-73,3.6,PAPER,5);
      shape('M0 -77 Q-7 -85 -4 -90 Q5 -88 3 -79Z',AQUA,INK,1);
      // Curled brass tubing and the flared cornet bell.
      shape('M4 -52 L6 -52 10 -46 22 -44 25 -48 29 -48 26 -37 23 -38 22 -41 7 -43Z',GOLD,INK,1.15);
      shape('M10 -44 Q4 -35 14 -36 Q22 -36 18 -43',null,INK,3.6);shape('M10 -44 Q4 -35 14 -36 Q22 -36 18 -43',null,GOLD,2);
    }
    if(v===3) {
      shape('M-13 -66 Q-17 -70 -10 -74 Q-6 -78 0 -76 Q5 -80 12 -75 Q16 -69 8 -66 L-8 -64Z',detail,INK,1.4);
      shape('M-6 -47 L2 -44 10 -49 8 -43 3 -41 5 -33 -2 -37Z',RED,INK,.8);
      oval(-10,-30,9,7,'#d59a64',INK,1.1,-.26);
      for(let i=0;i<4;i++)oval(-15+i*3,-30+sin(i)*2,1.6,1.6,[AQUA,GOLD,RED,PAPER][i]);
      line(18,-44,24,-64,INK,2.3);shape('M23 -62 Q21 -65 26 -70 Q27 -63 23 -62Z',RED,INK,.7);
    }
    if(v===4) {
      shape('M-12 -63 Q-12 -76 -2 -76 Q8 -77 12 -66 L8 -63 1 -68 -6 -65Z',out,INK,1.4);
      shape('M6 -68 Q17 -68 18 -61 Q13 -64 8 -63Z',GOLD,INK,1);
      oval(2,-71,2.5,2.5,PAPER,INK,.7);oval(3,-71,1,1,INK);
    }
    if(v===5) {
      shape('M-10 -60 Q-15 -60 -13 -66 Q-15 -71 -9 -73 Q-9 -78 -3 -77 Q2 -82 6 -77 Q13 -79 13 -72 Q18 -69 13 -63 L8 -62 8 -66 4 -64 1 -67 -3 -64 -7 -66 -8 -59Z','#aa5372',INK,1.4);
      star(10,-68,4.5,GOLD,5);oval(-9,-54,1.8,2.6,GOLD,INK,.7);
    }
    if(v===1||v===2||v===3) {
      oval(-7,-31,3.2,2.8,skin,INK,.85);oval(18,-46+arm*1.2,2.8,2.9,skin,INK,.85);
    }
    c.restore();
  }
  function cow(t,ph=0){
    const wave=sin(t*3.6+ph), flutter=sin(t*7+ph);
    // Petunia, a flying strawberry cow in an embroidered stunt-pilot cape.
    c.save();c.rotate(wave*.034-.035);
    shape('M15 -34 Q32 -40 40 -32 Q48 -25 47 -38',null,INK,2.4);
    shape('M15 -34 Q32 -40 40 -32 Q48 -25 47 -38',null,'#ff91b0',1.25);
    shape('M46 -35 Q42 -44 49 -47 Q48 -44 51 -45 Q52 -39 46 -35Z','#c14073',INK,1.2);
    // Back legs and the small bifurcated hooves.
    function leg(x,y,r,f){
      local(x,y,1,r,()=>{
        shape('M-3 -2 Q0 -5 3 -2 L3 4 6 7 6 11 2 12 -2 7Z',f,INK,1.4);
        shape('M1 9 L5 7 8 9 Q8 13 5 14 L3 13 2 14 -1 12Z','#684258',INK,1);
        line(4,12,5,10,PAPER,.6);
      });
    }
    leg(16,-17,-.67+wave*.15,'#e36491');leg(-14,-16,.42-wave*.13,'#e36491');
    shape('M-24 -32 Q-24 -43 -10 -43 Q0 -43 13 -42 Q28 -44 31 -33 Q36 -22 29 -15 Q24 -9 14 -12 Q7 -10 0 -13 Q-11 -11 -22 -19Z','#ff74a7',INK,1.75);
    shape('M-15 -39 Q-10 -43 0 -40 Q6 -40 6 -35 Q3 -32 6 -29 Q7 -24 2 -24 Q-5 -24 -5 -31 Q-6 -34 -11 -33 Q-17 -32 -15 -39Z','#b74379',null);
    shape('M19 -40 Q28 -41 30 -32 Q31 -28 28 -26 Q21 -24 20 -29 Q21 -32 17 -33 Q14 -36 19 -40Z','#c5447d',null);
    shape('M8 -16 Q14 -13 22 -15 Q22 -10 19 -9 L18 -5 Q16 -3 15 -6 L15 -9 11 -9 10 -6 Q8 -4 7 -7Z','#ffb5b9',INK,1.05);
    leg(25,-17,-.82-wave*.16,'#ff91b2');leg(-13,-18,-.3+wave*.18,'#ff9aba');
    // The scarf and forked cape blow behind her.
    c.save();c.translate(-17,-40);c.rotate(flutter*.035);
    shape('M-2 0 Q8 -10 21 -8 Q32 -5 42 -12 L40 -5 47 -7 Q40 2 30 2 Q19 1 10 7 L0 6Z','#3caaa7',INK,1.5);
    shape('M2 1 Q10 -4 19 -4 Q29 -2 39 -7',null,'#b2ebc8',1.15);star(18,-.7,3.4,GOLD);
    c.restore();
    shape('M-25 -33 Q-19 -30 -12 -36 L-9 -32 Q-12 -26 -22 -26Z','#f5b34e',INK,1.2);
    line(-15,-28,-15,-24,INK,1.3);
    shape('M-18 -24 Q-16 -27 -13 -24 L-11 -19 -18 -18Z',GOLD,INK,1);oval(-15,-18.5,1.3,.9,INK);
    // Horns and folded ears.
    shape('M-27 -46 Q-33 -48 -33 -55 Q-31 -51 -25 -51 L-22 -48Z',PAPER,INK,1.4);
    shape('M-16 -48 Q-11 -51 -11 -57 Q-6 -53 -10 -47Z',GOLD,INK,1.3);
    shape('M-27 -44 Q-38 -53 -43 -49 Q-44 -42 -35 -40 L-28 -40Z','#f88eaf',INK,1.4);
    shape('M-40 -47 Q-37 -47 -31 -43 Q-38 -42 -40 -47Z','#bc4d79',null);
    shape('M-14 -45 Q-8 -51 -3 -48 Q-3 -41 -11 -39Z',PINK,INK,1.35);
    shape('M-29 -49 Q-19 -52 -12 -45 Q-9 -39 -15 -31 Q-22 -24 -32 -31 Q-39 -34 -34 -42Z','#ff88b0',INK,1.65);
    // A swooping spot and brass aviator frames are Petunia's face markings.
    shape('M-31 -47 Q-27 -50 -22 -47 Q-20 -44 -22 -40 Q-24 -37 -26 -38 Q-30 -41 -33 -41Z','#c5487a',null);
    shape('M-31 -44 Q-28 -49 -22 -50 Q-15 -52 -11 -46 L-12 -41 -17 -41 -21 -44Z','#775060',INK,1.15);
    oval(-28,-46,4.5,3.1,GOLD,INK,1.1,-.25);oval(-18.5,-48,4.9,3.3,GOLD,INK,1.1,-.12);
    oval(-28.2,-46.2,2.8,1.8,AQUA,INK,.6,-.3);oval(-18.5,-48.2,3.2,2,AQUA,INK,.6,-.14);
    line(-19.6,-48.7,-18,-49.2,PAPER,.65); line(-29.4,-46.4,-28.1,-47,PAPER,.6);
    oval(-29,-40,2.7,3.4,PAPER,INK,.85,-.15);oval(-21.5,-41,2.9,3.7,PAPER,INK,.85,-.12);
    oval(-29.8,-40.1,1.2,2,INK);oval(-22.4,-41,1.3,2.1,INK);
    shape('M-34 -38 Q-40 -38 -41 -33 Q-41 -28 -34 -26 Q-27 -24 -22 -29 Q-18 -33 -23 -36 Q-27 -38 -31 -36Z','#ffb2c3',INK,1.45);
    oval(-35.5,-32.7,1.65,1.1,'#a1436a',null,1,-.4);oval(-28.4,-32.3,1.8,1.1,'#a1436a',null,1,-.4);
    shape('M-35 -28 Q-31 -25 -27 -28',null,'#a1436a',.9);
    c.restore();
  }
  function flags(t,impact,title){
    const colors=[RED,GOLD,AQUA,'#e594ba',PAPER];
    for(let row=0;row<3;row++){
      const x1=[-9,146,274][row], x2=[624,532,489][row];
      const y1=[20,86,99][row], y2=[42,57,85][row], depth=[58,31,18][row];
      const pts=[], n=[29,23,18][row];const at=u=>y1+(y2-y1)*u+sin(Math.PI*u)*depth;
      for(let i=0;i<=34;i++)pts.push(x1+(x2-x1)*i/34,at(i/34));
      poly(pts,null,title?'#6b4857':'#716f76',row?1:1.6);
      for(let i=1;i<n;i++){
        const u=i/n, x=x1+(x2-x1)*u,y=at(u),w=(x2-x1)/n*.50,h= w*(.9+random(i)*.4);
        if(!title && random(i+row*87)>.18+impact*.85) continue;
        const color=impact>.23||title?colors[(i+row*7)%colors.length]:'#c4c6b9';
        const lift=sin(t*2+i*.9)*w*.17;
        poly([x-w*.5,y-.6,x+w*.5,at(u+w/(x2-x1))-.5,x+w*.03+lift,y+h],color,'#846d77',.55);
      }
    }
  }
  function planting(impact,t){
    for(const side of [-1,1]) for(let i=0;i<30;i++){
      const d=.21+random(i+46)*1.12;
      if(impact<.17+random(i+391)*.78)continue;
      const x=300+side*d*(322+random(i+771)*70), y=183+d*240;
      const h=(7+random(i+13)*18)*d, u=x+sin(t*1.7+i)*2*d;
      line(x,y,u,y-h,'#4b7976',Math.max(.6,1.9*d));
      oval(x+side*2*d,y-h*.3,4*d,1.6*d,'#4d9a82',null,1,side*-.52);
      flower(u,y-h,4*d,[PINK,GOLD,RED,PAPER,AQUA][i%5]);
    }
  }
  function skyLife(impact,t){
    if(impact<.4)return;
    // A tethered festival balloon and swallows return when the street comes alive.
    const alpha=clamp((impact-.4)*4);c.save();c.globalAlpha=alpha;
    const x=376+sin(t*.12)*8,y=69+cos(t*.28)*3;
    local(x,y,.64,0,()=>{
      shape('M0 13 Q-7 10 -12 0 Q-16 -13 -6 -16 Q0 -19 7 -15 Q17 -12 14 -1 Q10 9 3 13Z','#eda079','#936878',1.25);
      shape('M0 13 Q-9 0 -4 -15 Q0 -18 4 -15 Q9 -4 3 13Z',PAPER,null);
      line(-3,12,-2,18,'#805b6a',.9);line(5,12,3,18,'#805b6a',.9);rect(-3,17,7,5,'#83566a');
    });
    for(let i=0;i<3;i++){
      const bx=138+((t*6+i*27)%255),by=51+i*7+sin(t+i)*1.2;
      local(bx,by,.5+i*.06,0,()=>shape('M-7 -2 Q-2 -4 0 1 Q2 -3 8 -3',null,'#716976',1.8));
    }c.restore();
  }
  function shadow(x,y,s,kind){oval(x+1.5*s,y+1*s,(kind==='cow'?20:16)*s,3.4*s,'rgba(54,44,63,.25)');}
  function renderActor(a,t,dance){
    const s=a.s??1, v=Math.abs(a.variant||0)%6,ph=a.phase||0;
    if(a.kind!=='cow') shadow(a.x,a.y,s,a.kind);
    c.save();c.translate(a.x,a.y);c.scale(s,s);
    if(a.kind==='cow'){if(a.dir>0)c.scale(-1,1);cow(t,ph);}
    else if(a.kind==='cop')cop(v,t,ph,a.dir,!!a.urgent);
    else good(v,t,ph,dance||a.joy>.1,a.joy||0,a.flinch||0);
    c.restore();
    if(a.kind==='cow'){
      for(let i=0;i<4;i++){
        const v=t*2+i*1.61;star(a.x+(sin(v)*39+(a.dir||1)*7)*s,a.y-(29+cos(v)*18)*s,(1.2+(1+sin(v))*1.35)*s,i%2?PAPER:GOLD);
      }
    }
  }
  function title(t) {
    // Gig-poster composition. The heavy ink plate on the left carries the live lettering.
    flags(t,1,true);planting(1,t);
    const sunX=456,sunY=138;
    oval(sunX,sunY,91,91,'#f8a66f','#ffe6a6',1.2);
    oval(sunX,sunY,84,84,'#ffdc91','#b88079',.75);
    for(let i=0;i<43;i++){
      const a=i*TAU/43,b=a+.063;
      poly([sunX+cos(a)*61,sunY+sin(a)*61,sunX+cos(a)*83,sunY+sin(a)*83,sunX+cos(b)*83,sunY+sin(b)*83],'#f9c47f');
    }
    // Ribbon clouds and starbursts frame the flying mascot like an old air-race advert.
    local(533,105,.9,0,()=>shape('M-51 3 Q-21 -10 3 -7 Q32 -4 56 -17 Q33 1 7 -1 Q-20 -4 -51 3Z',PAPER,null));
    local(515,157,.8,0,()=>shape('M-15 9 Q18 4 48 -10 Q65 -18 88 -18 Q67 -12 50 -3 Q20 7 -15 9Z','#f8f0c0',null));
    for(const [x,y,r] of [[392,73,5],[401,180,5],[555,119,7],[536,64,4],[548,205,5],[354,131,3]])star(x,y,r,PAPER);
    local(454,225+sin(t*1.6)*4,2.55,-.12,()=>cow(t,.1));
    // Cast portraits double as visual clues: paper, brass, and a dancing wimple.
    renderActor({kind:'good',variant:5,x:545,y:352,s:1.12,phase:1},t,true);
    renderActor({kind:'good',variant:0,x:576,y:434,s:1.53,phase:1.3},t,true);
    renderActor({kind:'good',variant:2,x:385,y:414,s:1.56,phase:2},t,true);
    renderActor({kind:'cop',variant:0,x:479,y:469,s:2.22,phase:2},t,false);
    const wash=c.createLinearGradient(0,0,375,0);
    wash.addColorStop(0,'#30243b');wash.addColorStop(.59,'rgba(49,35,58,.97)');
    wash.addColorStop(.85,'rgba(55,36,62,.86)');wash.addColorStop(1,'rgba(55,36,62,0)');
    rect(0,0,377,H,wash);
    c.save();c.globalAlpha=.46;
    shape('M0 0 L258 0 Q182 19 103 21 Q60 35 0 69Z','#66344f',null);
    shape('M0 14 Q71 5 140 2 Q49 21 0 56Z','#a05168',null);
    shape('M0 386 Q19 422 14 480 L0 480Z','#9d5266',null);
    shape('M0 399 Q10 422 9 463',null,'#e0a485',1.25);
    for(let i=0;i<125;i++) {
      const x=random(i+95)*280,y=random(i+307)*H;
      if((x<32 || y<59 || y>453) && random(i)>0.3)oval(x,y,.7,.7,'#dbaf92');
    }
    c.restore();
    // Fine printer's corner ornaments on the dark side of the sheet.
    shape('M16 51 L16 19 58 19 M20 42 L20 23 43 23 M15 430 L15 463 58 463 M20 444 L20 459 41 459',null,'#c89181',1);
    star(16,19,4.4,'#e6b889');star(15,463,4.4,'#e6b889');
  }
  function loveSky(t,progress){
    const ramp=clamp(progress*12)*clamp((1-progress)*8);
    c.save();c.globalAlpha=.12*ramp;
    for(let i=0;i<9;i++){
      const x=60+i*65+sin(t*1.6+i)*42;
      poly([300,211,x-39,0,x+13,0],[PINK,GOLD,AQUA,PAPER][i%4]);
    }
    c.restore();
    for(let i=0;i<(reducedMotion?13:47);i++){
      const v=(progress*1.8+random(321+i))%1;
      const x=random(i+62)*610+sin(v*6+i)*9, y=v*426-28;
      if(y<173 || i%4===0){
        c.save();c.globalAlpha=.79*ramp;
        if(i%5===1) flower(x,y,2.2+random(i)*4,GOLD);
        else if(i%5===2) star(x,y,2+random(i)*5,PAPER);
        else heart(x,y,.2+random(i+57)*.48,[PINK,RED,AQUA][i%3],sin(v*3+i)*.6);
        c.restore();
      }
    }
  }
  function loveWave(f){
    const t=f.age, cx=300, cy=244;
    if(t>2.3)return;
    if(t<.86 && !reducedMotion){
      // Four ink plates expand from a single enormous, paper-cut heart.
      const v=t/.86;
      c.save();c.globalAlpha=(1-v)*.83;
      for(let i=0;i<4;i++){
        const s=Math.max(.1,v*48-i*2.3);
        local(cx,cy+s*4,s,0,()=>shape('M0 4 C-3 1 -11 -4 -10 -10 C-9 -16 -2 -17 0 -11 C5 -17 11 -14 11 -9 C11 -4 4 2 0 4Z',null,[PINK,GOLD,AQUA,PAPER][i],.6));
      }
      c.restore();
    }
    for(let i=0;i<(reducedMotion?10:64);i++){
      const start=random(i+9)*.47,age=t-start;if(age<0)continue;
      const a=i*2.39996, speed=80+random(i+67)*177, x=cx+cos(a)*speed*age,y=cy+sin(a)*speed*age+36*age*age;
      if(x<-20||x>620||y<-20||y>500)continue;
      c.save();c.globalAlpha=clamp((2.12-age)*2);
      const s=(.24+random(i)*.95)*(1+age*.42);
      if(i%6===0)star(x,y,s*9,GOLD);
      else heart(x,y,s,[RED,PINK,GOLD,AQUA,'#bba3df',PAPER][i%6],sin(a+t*4)*.75,INK);
      c.restore();
    }
  }
  function effect(f,t){
    if(f.type==='label')return;
    if(f.type==='love'){loveWave(f);return;}
    const p=clamp(f.age/Math.max(.01,f.life)),x=f.x,y=f.y,sd=f.seed||1;
    const colors=[PINK,GOLD,AQUA,'#ad95cd',RED,PAPER];
    c.save();
    if(f.type==='shot'||f.type==='boost'){
      // A quick printed ribbon traced along the actual aim line.
      const moo=f.type==='boost', px=301,py=443,fade=(1-p);
      c.globalAlpha=fade;
      for(let i=0;i<(moo?3:1);i++){
        const offset=moo?(i-1)*15:0,v1=clamp(p*2.2-.45), v2=clamp(.43+p*3),
          cx=px+(x-px)*.45+offset*3,cy=py+(y-py)*.47-11;
        const pts=[];
        for(let j=0;j<=12;j++){
          const u=v1+(v2-v1)*j/12;
          pts.push((1-u)*(1-u)*px+2*(1-u)*u*cx+u*u*(x+offset), (1-u)*(1-u)*py+2*(1-u)*u*cy+u*u*y);
        }
        poly(pts,null,moo?colors[i]:JADE,moo?5:4);poly(pts,null,moo?PAPER:GOLD,1.65);
      }
      if(p>.16){
        const r=(moo?10:5)+p*(moo?53:16);
        oval(x,y,r,r*.89,null,moo?PINK:PAPER,4*fade+.5);
        if(moo)oval(x,y,r*.83,r*.73,null,GOLD,2.6);
        for(let i=0;i<6;i++){const a=i*TAU/6+.2;line(x+cos(a)*r*.8,y+sin(a)*r*.8,x+cos(a)*r*1.26,y+sin(a)*r*1.26,GOLD,1.9);}
      }
    } else if(f.type==='transform'||f.type==='cow') {
      const moo=f.type==='cow', size=moo?1.4:1, r=(4+Math.pow(p,.65)*40)*size;
      if(p<.61){
        c.globalAlpha=.74*(1-p/.61);
        oval(x,y,r,r*.86,null,moo?PINK:GOLD,3);
        oval(x,y,r*.77,r*.66,null,PAPER,1.4);
      }
      c.globalAlpha=clamp((1-p)*2.1);
      for(let i=0;i<(moo?22:16);i++){
        const a=i*2.39996+random(sd+i)*.42, d=Math.pow(p,.65)*(21+random(i+sd+3)*31)*size;
        const u=x+cos(a)*d, v=y+sin(a)*d+p*p*12;
        const col=colors[(i+Math.abs(sd))%6], k=(2.1+random(i+936)*2.8)*size;
        if(i%5===0)flower(u,v,k*1.5,col);
        else if(i%5===1)heart(u,v,k*.11,col,a+p);
        else if(i%5===2||i%5===3)star(u,v,k,col);
        else local(u,v,1,a+p*3,()=>rect(-1.5,-k,3,k*1.4,col));
      }
    } else if(f.type==='oops'){
      c.globalAlpha=1-p;const r=7+p*21;
      oval(x,y,r,r,null,'#ef9b89',1.3);
      for(let i=0;i<4;i++){const a=i*TAU/4+.75;line(x+cos(a)*r,y+sin(a)*r,x+cos(a)*(r+5),y+sin(a)*(r+5),PAPER,1.7);}
    }
    c.restore();
  }
  function blaster(aim,boost,t,fx) {
    const x=aim?.x??300, y=aim?.y??260;
    const kick=fx.reduce((a,f)=>(f.type==='shot'||f.type==='boost')&&f.age<.13?Math.max(a,1-f.age/.13):a,0);
    // A handheld bulb atomiser with a fluted brass bell, a pressure dial and
    // a second pink, horned attachment when Petunia is in town.
    local(301+clamp((x-300)*.045,-13,13),485+kick*4,1.08,clamp((x-300)*.00095,-.32,.32),()=>{
      shape('M-17 4 Q-22 -5 -18 -13 L-13 -21 -13 -31 -5 -38 5 -37 15 -25 20 -10 16 4Z','#357d80',INK,2);
      shape('M-14 4 Q-18 -7 -12 -14 Q-5 -19 -3 -12 L-1 0 5 -1 7 5Z','#b77565',INK,1.7);
      shape('M1 -1 Q-1 -18 -7 -23 L-11 -33 7 -38 15 -20 17 -3Z','#e7a34f',INK,2);
      line(6,-6,10,-8,'#ffda8a',1.3);line(3,-13,9,-16,INK,1);
      oval(-9,-20,7,7,'#cf9a53',INK,1.5);oval(-9,-20,5,5,PAPER,INK,1);
      line(-9,-20,-9+cos(-1.6+sin(t*3)*.37)*3.3,-20+sin(-1.6+sin(t*3)*.37)*3.3,'#c94f65',1.2);
      if(boost>0){
        shape('M-11 -35 L-20 -47 Q-21 -58 -12 -60 Q0 -66 11 -57 Q17 -53 15 -44 L8 -35Z','#f27dab',INK,1.8);
        shape('M-15 -48 Q-27 -50 -22 -59 Q-19 -52 -13 -54Z',GOLD,INK,1.25);
        shape('M10 -52 Q20 -58 16 -64 Q24 -63 18 -50Z',GOLD,INK,1.25);
        oval(-2,-50,15,8,'#ffb2c7',INK,1.5,-.19);oval(-8,-49,2.9,2.3,'#9a476e');oval(3,-52,2.9,2.3,'#9a476e');
      } else{
        shape('M-12 -31 L-17 -42 -20 -46 Q-18 -51 -10 -52 L5 -53 10 -48 8 -36 10 -31Z','#d9a04c',INK,1.7);
        shape('M-16 -44 L-11 -34 -6 -35 -10 -48Z','#ffe299',null);
        oval(-5,-47,16,7.4,GOLD,INK,1.9,-.19);oval(-5,-47,11.5,4.6,'#4a7774',INK,1.1,-.19);
        oval(-5,-47,5.7,2.2,'#9cdbc4',null,1,-.19);
      }
      shape('M-13 -32 Q0 -35 10 -37 L12 -32 Q1 -28 -11 -26Z',boost?PINK:'#73c6ae',INK,1.2);
    });
  }
  function reticle(aim,boost){
    if(!aim||!aim.active)return;
    const x=aim.x,y=aim.y,col=boost>0?PINK:GOLD;
    c.save();c.translate(x,y);
    // Open framing leaves the target's face visible at mobile resolution.
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);
      for(const [color,w] of [[INK,3.7],[PAPER,1.7]]){
        c.beginPath();c.arc(0,0,10,.24,1.06);c.strokeStyle=color;c.lineWidth=w;c.stroke();
        line(0,-13,0,-7.5,color,w);
      }
    }
    oval(0,0,1.9,1.9,col,INK,.7);c.restore();
  }
  function draw(ctx,scene){
    c=ctx;c.save();c.lineJoin='round';c.lineCap='round';
    if(!background)prepare();
    reducedMotion=Boolean(scene.reducedMotion);
    const t=(scene.time||0)*(reducedMotion?.17:1),isTitle=scene.mode==='title', fiesta=scene.mode==='celebrate';
    const impact=isTitle||fiesta?1:clamp(scene.impact||0);
    c.drawImage(background[0],0,0,W,H);
    if(impact>.02) {c.globalAlpha=clamp((impact-.035)/.965);c.drawImage(background[1],0,0,W,H);c.globalAlpha=1;}
    if(isTitle)title(t);
    else{
      flags(t,impact,false);skyLife(impact,t);planting(impact,t);
      if(fiesta)loveSky(t,scene.celebration||0);
      for(const actor of scene.actors||[])renderActor(actor,t,fiesta);
      const fx=scene.fx||[];
      for(const f of fx)effect(f,t);
      blaster(scene.aim,scene.boost||0,t,fx);
      if(scene.mode==='play')reticle(scene.aim,scene.boost||0);
    }
    c.fillStyle=grain;c.fillRect(0,0,W,H);
    c.restore();
  }
  window.WonderArt=Object.freeze({draw});
})();
