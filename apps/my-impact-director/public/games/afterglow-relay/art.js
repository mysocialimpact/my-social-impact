// All scenery and sprites are drawn on a 400 × 320 pixel grid.
const Art = (() => {
  const W=400,H=320;
  function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function poly(c,points,color){c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fillStyle=color;c.fill()}
  function line(c,x,y,X,Y,color){const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let i=0;i<=n;i++)rect(c,x+(X-x)*i/n,y+(Y-y)*i/n,1,1,color)}
  function backdrop(cover,act){
    const surf=document.createElement('canvas');surf.width=W;surf.height=H;const c=surf.getContext('2d');
    const rand=seeded(2181),range=(a,b)=>Math.floor(a+rand()*(b-a));
    let g=c.createLinearGradient(0,0,0,300);
    const colors=cover?['#141528','#28223f','#49314e','#935362','#ee9270','#f6ae76']:['#131729','#25243c','#37324b','#5b405c',act===3?'#bb6468':'#815165','#a36972'];
    [0,.32,.50,.68,.83,1].forEach((n,i)=>g.addColorStop(n,colors[i]));c.fillStyle=g;c.fillRect(0,0,W,H);
    for(let i=0;i<230;i++){let x=range(2,398),y=range(5,217);const alpha=rand()*.46+.13;c.globalAlpha=alpha;rect(c,x,y,1,1,'#fff2d7');if(i%34===0){rect(c,x-1,y,3,1,'#f9d4c4');rect(c,x,y-1,1,3,'#f9d4c4')}}c.globalAlpha=1;
    const sx=cover?228:304,sy=cover?189:245,r=cover?44:28;
    let glow=c.createRadialGradient(sx,sy,6,sx,sy,r*2.4);glow.addColorStop(0,'#ffc78c6c');glow.addColorStop(1,'#fcb48600');c.fillStyle=glow;c.fillRect(sx-r*3,sy-r*3,r*6,r*6);
    for(let y=-r;y<=r;y++){if((y>r*.18&&y<r*.65&&y%8===0)||(y>=r*.65&&y%6<2))continue;let w=Math.floor(Math.sqrt(r*r-y*y));let n=(y+r)/(r*2);rect(c,sx-w,sy+y,w*2,1,n<.25?'#ffdda0':n<.53?'#ffcd8d':n<.72?'#ffb780':'#fba27d')}
    // Wind-sheared clouds have ragged, stepped edges and bright undersides.
    for(let i=0;i<32;i++){let x=range(-45,405),y=range(125,234),w=range(15,91);c.globalAlpha=.15+rand()*.24;for(let j=0;j<4;j++){rect(c,x+range(-10,8),y+j*2,w-range(0,14),2,'#63445d')}rect(c,x+6,y+8,w-10,1,'#f7b280')}c.globalAlpha=1;
    function ridge(base,amplitude,color,step){let y=base;for(let x=0;x<W;x+=step){y=Math.max(base-amplitude,Math.min(base+amplitude,y+range(-4,5)));rect(c,x,y,step,H-y,color)}}
    ridge(235,20,'#8d5b70',3);ridge(242,16,'#79536a',2);
    function buildings(layer,base,low,high,minW,maxW,fill,edge,win){
      for(let x=-6;x<W;){const w=range(minW,maxW),h=range(low,high);let y=base-h;
        if(layer===3){y=cover?range(244,302):range(283,313);if(cover&&(x<48||x>350))y-=range(16,43)}
        rect(c,x,y,w,H-y,fill);rect(c,x,y,2,H-y,edge);rect(c,x,y,w,1,edge);
        if(rand()<.68){let rw=Math.max(3,Math.floor(w*.55));rect(c,x+2,y-range(2,6),rw,6,fill)}
        if(rand()<.32){let a=range(4,14);rect(c,x+3,y-a,1,a,fill);rect(c,x+3,y-a,1,1,layer>1?'#ffab7e':edge)}
        const ww=layer===3?2:1,spacing=layer===3?5:3;
        for(let row=y+4;row<H;row+=spacing+1)for(let col=x+3;col<x+w-2;col+=spacing){let v=rand();if(v<.57)rect(c,col,row,ww,layer===3?3:1,win[Math.floor(v/.57*win.length)])}
        if(layer===3&&w>20){rect(c,x+w-5,y+1,4,H-y,'#191a2c');for(let i=0;i<5;i++)rect(c,x+4,y+7+i*4,w-11,1,'#544259');if(rand()>.34){let p=x+3;rect(c,p,y+20,5,20,'#2e283c');for(let i=0;i<4;i++)rect(c,p+1,y+21+4*i,3,2,'#d78075')}}
        x+=w+range(1,5)
      }
    }
    buildings(0,256,9,39,4,12,'#76556c','#896176',['#a97679','#ac797b']);
    buildings(1,279,18,63,7,19,'#514056','#68506a',['#987078','#886978','#d49988']);
    buildings(2,298,16,cover?78:54,9,26,'#352e46','#504158',['#71546b','#a4717b','#d59a85']);
    buildings(3,320,20,66,15,36,'#211f33','#44364b',['#4a394f','#655064','#a26e72','#e5a782']);
    // Paired aerial cables link the near rooftops.
    if(cover){for(let x=0;x<114;x++){let y=Math.floor(237+x*.23+9*Math.sin(x/114*Math.PI));rect(c,x,y,1,1,'#262335');rect(c,x,y+3,1,1,'#332b3e')}rect(c,7,220,2,42,'#272433');rect(c,5,225,7,2,'#4c3a4b')}
    return surf;
  }
  // The courier has swept wings, copper nacelles and a mint canopy.
  function ship(c,x,y,size,time,tilt=0){
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(size,size);c.transform(1,0,tilt*.06,1,0,0);
    const R=(a,b,w,h,col)=>rect(c,a,b,w,h,col);
    let plume=Math.floor(time*14)%3;
    for(const s of [-1,1]){c.save();c.scale(s,1);poly(c,[4,6,8,6,8,11,7,11,7,15+plume,6,15+plume,6,19-plume,5,19-plume,5,13,4,13],'#ec7956');R(5,7,2,7+plume,'#ffcb80');R(5,7,2,4,'#fff3b3');poly(c,[1,-11,3,-8,3,-4,5,-1,6,-3,8,-3,8,0,11,3,11,4,16,7,16,10,12,10,9,8,8,9,4,9,3,6,0,7,0,-11],'#241f33');
    poly(c,[2,-4,4,0,7,2,9,3,9,4,14,7,15,7,15,9,10,7,7,6,4,4,2,3],'#da6a51');poly(c,[4,1,7,3,7,4,11,5,11,6,8,5,5,4,4,5],'#f7b071');R(13,7,2,1,'#ffe6a6');R(5,-2,2,2,'#ffe3ac');R(4,0,4,7,'#7e4a4e');R(5,0,2,6,'#f69d68');R(5,1,1,3,'#fff0ba');R(4,7,4,2,'#403b4c');R(4,8,4,1,'#b8b2a0');c.restore()}
    poly(c,[-1,-14,1,-14,1,-12,2,-12,2,-8,3,-6,3,4,2,5,2,7,-2,7,-2,5,-3,4,-3,-6,-2,-8,-2,-12,-1,-12],'#86525b');
    R(-1,-13,2,18,'#ffcd90');R(-2,-7,4,6,'#3b4b5c');R(-1,-7,2,2,'#e8f8ce');R(-2,-5,3,3,'#91ddd3');R(1,-4,1,3,'#578aa0');R(-1,1,2,5,'#e6b994');R(-1,6,2,2,'#444154');c.restore();
  }
  function drone(c,x,y,type,t){
    c.save();c.translate(Math.round(x),Math.round(y));let wing=Math.sin(t*10)>0?0:1;
    if(type==='boss'){
      for(let s of [-1,1]){c.save();c.scale(s,1);
        poly(c,[0,-10,6,-10,10,-6,13,-6,16,-3,20,-5,23,-9,27,-9,27,-2,25,2,21,4,20,8,17,8,17,5,10,5,7,10,0,10],'#38283e');
        poly(c,[0,-9,6,-9,10,-5,14,-4,18,-1,23,-6,26,-8,26,-3,24,1,18,5,10,3,5,7,0,7],'#b186ac');
        rect(c,8,-3,6,3,'#ecc0bc');rect(c,15,1,6,2,'#6b4c74');rect(c,18,4,2,6,'#e48d95');rect(c,20,-4,4,2,'#dfadbb');rect(c,3,-7,3,3,'#f6cfa6');c.restore()}
      poly(c,[0,-8,6,-4,7,2,3,8,-3,8,-7,2,-6,-4],'#76506d');
      spark(c,0,1,t,1.25+Math.sin(t*4)*.12);c.restore();return
    }
    if(type==='dart'){
      poly(c,[-9,-6,-4,-4,0,-6,4,-4,9,-6,6,1,3,2,1,8,-1,8,-3,2,-6,1],'#533c62');
      poly(c,[-8,-5,-4,-2,0,-4,4,-2,8,-5,5,0,2,1,0,6,-2,1,-5,0],'#b296de');
      rect(c,-2,-2,4,2,'#efcaff');rect(c,-1,1,2,3,'#ffc9a8');c.restore();return
    }
    if(type==='heavy'){
      poly(c,[-10,-3,-6,-6,6,-6,10,-3,11,2,8,6,5,6,5,2,-5,2,-5,6,-8,6,-11,2],'#785571');
      rect(c,-7,-4,14,5,'#b78caa');rect(c,-5,-5,10,2,'#e3b0b2');rect(c,-5,-2,10,3,'#593e56');rect(c,-3,-1,6,2,'#ffc49e');rect(c,-9,3,3,2,'#fb8c89');rect(c,6,3,3,2,'#fb8c89');c.restore();return
    }
    let shell=type==='dart'?'#af92cf':type==='heavy'?'#ad78ac':'#b076a8', glow=type==='dart'?'#e5b7ff':'#ff8a91';
    for(let s of [-1,1]){c.save();c.scale(s,1);poly(c,[0,-5,3,-5,5,-3,7,-4,8,-6+wing,10,-6+wing,9,-1,7,0,7,4,4,5,2,7,1,5,0,5],'#302437');poly(c,[1,-4,3,-4,5,-2,7,-3,9,-5+wing,8,-1,6,0,5,3,2,4,1,2],shell);rect(c,5,-2,2,1,'#f4bdcc');rect(c,3,2,2,2,glow);c.restore()}
    rect(c,-2,-2,4,4,'#513548');rect(c,-2,1,4,2,glow);rect(c,-1,2,2,2,'#ffe3af');c.restore()
  }
  function spark(c,x,y,t,s=1){c.save();c.translate(Math.round(x),Math.round(y));c.scale(s,s);poly(c,[0,-5,2,-2,5,0,2,2,0,5,-2,2,-5,0,-2,-2],'#c07c52');poly(c,[0,-4,1,-1,4,0,1,1,0,4,-1,1,-4,0,-1,-1],'#ffe4a1');rect(c,0,-1,1,2,'#fffadc');c.restore()}
  return {W,H,rect,line,poly,backdrop,ship,drone,spark};
})();
