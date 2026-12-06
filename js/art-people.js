'use strict';
// Parent, Emilia, Davi, the carried basket.
// Art only. Game state is read-only here: never change G, P, K, B, M or call game logic.

const ppl_INK='#4a3426';
const ppl_SHAD='rgba(60,30,10,.18)';
const ppl_SHAD_IN='rgba(60,30,10,.11)';
const ppl_colCache={};

function ppl_hexToRgb(h){
  if(!h||h[0]!=='#')return [180,140,110];
  let s=h.slice(1);
  if(s.length===3)s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
  const n=parseInt(s,16);
  return [(n>>16)&255,(n>>8)&255,n&255];
}
function ppl_shade(h,amt){
  const k=h+'|'+amt;
  if(ppl_colCache[k])return ppl_colCache[k];
  let [r,g,b]=ppl_hexToRgb(h);
  if(amt<0){
    const f=1+amt;
    r=Math.round(clamp(r*f+14*(-amt),0,255));
    g=Math.round(clamp(g*f+5*(-amt),0,255));
    b=Math.round(clamp(b*f,0,255));
  }else{
    r=Math.round(clamp(r+(255-r)*amt,0,255));
    g=Math.round(clamp(g+(252-g)*amt,0,255));
    b=Math.round(clamp(b+(238-b)*amt,0,255));
  }
  return ppl_colCache[k]='rgb('+r+','+g+','+b+')';
}

const ppl_PAL={
  mom:{
    hairD:'#56311a',hairH:'#b07449',
    skinD:'#e3a982',skinH:'#fde4cc',
    shirtD:'#1e8d80',shirtH:'#68d6c8',
    pantsD:'#2b365c',pantsH:'#5e6fa6',
    apron:'#fff8ed',apronD:'#e7d4b8',
    accent:'#f97316',shoeAcc:'#2fb5a5',
  },
  dad:{
    hairD:'#302116',hairH:'#7c5c42',
    skinD:'#dca176',skinH:'#fbdcc2',
    shirtD:'#c8641d',shirtH:'#fab372',
    pantsD:'#2b365c',pantsH:'#5e6fa6',
    collar:'#fff6e6',belt:'#6e4527',buckle:'#fde047',
    accent:'#fde047',shoeAcc:'#f97316',
  },
  girl:{
    hairD:'#b67520',hairH:'#fae088',
    skinD:'#e6b38c',skinH:'#ffe9d4',
    shirtD:'#c83d7d',shirtH:'#f998c6',
    collar:'#fffaf4',dot1:'#fde047',dot2:'#fffaf4',
    tie:'#ef4444',tieH:'#fca5a5',
    shoeD:'#5a32c8',shoeH:'#b398ff',
  },
  baby:{
    skin:'#fbd5b5',skinD:'#e5b089',skinH:'#ffeedc',
    hair:'#a56e38',hairD:'#7a4d22',hairH:'#d8a268',
    suit:'#6bbcf0',suitD:'#4094ce',suitH:'#ade0fc',
    trim:'#fde047',trimD:'#dfb722',
    shoe:'#fffaf2',shoeD:'#dad0c4',sole:'#fde047',
  },
};

function ppl_stroke(lw){
  ctx.strokeStyle=ppl_INK;
  ctx.lineWidth=lw;
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.stroke();
}

// Guaranteed-safe fill + clipped cel shading + re-pathed warm brown outline
function ppl_shape(pathFn,fillCol,clipFn,lw){
  pathFn();fill(fillCol);
  if(clipFn){ctx.save();pathFn();ctx.clip();clipFn();ctx.restore();}
  if(lw){pathFn();ppl_stroke(lw);}
}

// Chunky cel-shaded cartoon head silhouette (soft full cheeks)
function ppl_headPath(hx,hy,rx,ry){
  ctx.beginPath();
  ctx.moveTo(hx,hy-ry);
  ctx.bezierCurveTo(hx+rx*1.02,hy-ry,hx+rx*1.08,hy-ry*.08,hx+rx*1.03,hy+ry*.44);
  ctx.bezierCurveTo(hx+rx*.95,hy+ry*.96,hx+rx*.44,hy+ry*1.04,hx,hy+ry*1.03);
  ctx.bezierCurveTo(hx-rx*.44,hy+ry*1.04,hx-rx*.95,hy+ry*.96,hx-rx*1.03,hy+ry*.44);
  ctx.bezierCurveTo(hx-rx*1.08,hy-ry*.08,hx-rx*1.02,hy-ry,hx,hy-ry);
  ctx.closePath();
}

function ppl_tearDrop(x,y,s){
  ctx.beginPath();
  ctx.moveTo(x,y-s*1.25);
  ctx.bezierCurveTo(x+s*.95,y-s*.05,x+s*.95,y+s*.95,x,y+s*.95);
  ctx.bezierCurveTo(x-s*.95,y+s*.95,x-s*.95,y-s*.05,x,y-s*1.25);
  ctx.closePath();
}

// Rounded limb capsule with base + underside shade + top-left highlight + brown outline (no clip for 60fps mobile)
function ppl_limb(x1,y1,x2,y2,r,col,shadeCol,hlCol,lw){
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
  if(len<.01){
    circ(x1,y1,r);fill(col);ppl_stroke(lw);return;
  }
  const ang=Math.atan2(dy,dx);
  ctx.save();
  ctx.translate(x1,y1);
  ctx.rotate(ang);
  rr(-r,-r,len+r*2,r*2,r);fill(col);
  rr(-r*.68,r*.14,len+r*1.36,r*.78,r*.39);fill(shadeCol);
  if(hlCol){rr(r*.05,-r*.74,Math.max(r*.55,len-r*.1),r*.42,r*.21);fill(hlCol);}
  rr(-r,-r,len+r*2,r*2,r);ppl_stroke(lw);
  ctx.restore();
}

function ppl_hand(x,y,r,skin,skinD,skinH,lw){
  circ(x,y,r);fill(skin);
  ctx.beginPath();ctx.arc(x,y,r*.84,PI*.05,PI*.88);ctx.strokeStyle=skinD;ctx.lineWidth=r*.36;ctx.lineCap='round';ctx.stroke();
  circ(x-r*.26,y-r*.28,r*.34);fill(skinH);
  circ(x,y,r);ppl_stroke(lw);
}

// Two-segment bent arm with sleeve/skin split (or seamless single-color sleeve) + hand (no clip for 60fps mobile)
function ppl_bentArm(shX,shY,elX,elY,hx,hy,r,upCol,upD,upH,loCol,loD,loH,handR,skin,skinD,skinH,lw){
  if(upCol===loCol){
    const strokeArm=(ox,oy,w,col)=>{
      ctx.beginPath();ctx.moveTo(shX+ox,shY+oy);ctx.lineTo(elX+ox,elY+oy);ctx.lineTo(hx+ox,hy+oy);
      ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
    };
    const inner=Math.max(.1,r*2-lw);
    strokeArm(0,0,r*2+lw,ppl_INK);
    strokeArm(0,0,inner,upCol);
    strokeArm(r*.18,r*.2,inner*.58,upD);
    if(upH)strokeArm(-r*.22,-r*.24,inner*.3,upH);
  }else{
    ppl_limb(elX,elY,hx,hy,r*.82,loCol,loD,loH,lw);
    ppl_limb(shX,shY,elX,elY,r,upCol,upD,upH,lw);
  }
  ppl_hand(hx,hy,handR,skin,skinD,skinH,lw);
}

function ppl_shoe(x,y,f,col,shadeCol,accCol,lw,isGirl){
  const dir=f||1;
  const w=isGirl?1.04:1.14,h=isGirl?.58:.62;
  ctx.save();
  ctx.translate(x+dir*.3,y);
  const sPath=()=>{
    ctx.beginPath();
    ctx.moveTo(-dir*w*.84,h*.45);
    ctx.quadraticCurveTo(-dir*w*.92,-h*.75,0,-h*.86);
    ctx.quadraticCurveTo(dir*w*.96,-h*.84,dir*w*1.04,h*.35);
    ctx.quadraticCurveTo(dir*w*1.04,h*.65,0,h*.65);
    ctx.quadraticCurveTo(-dir*w*.84,h*.65,-dir*w*.84,h*.45);
    ctx.closePath();
  };
  ppl_shape(sPath,col,()=>{
    ctx.fillStyle=shadeCol;ctx.fillRect(-w*1.1,h*.12,w*2.2,h*.8);
    ctx.fillStyle=isGirl?'#fff8f0':'#e2d4c0';ctx.fillRect(-w*1.1,h*.32,w*2.2,h*.5);
    if(isGirl){
      ctx.strokeStyle=accCol;ctx.lineWidth=lw*1.2;ctx.lineCap='round';
      line(-dir*w*.18,-h*.75,dir*w*.18,h*.2);
    }else{
      rr(dir>0?-w*.28:-w*.46,-h*.22,w*.74,h*.36,h*.16);fill(accCol);
    }
    ell(dir*w*.18,-h*.38,w*.32,h*.22);fill('rgba(255,255,255,.55)');
  },lw);
  ctx.restore();
}

function ppl_headBase(hx,hy,rx,ry,skin,skinD,skinH,lw,f,isDad){
  for(const sd of[-1,1]){
    const ex=hx+sd*(rx*.98),ey=hy+ry*.1;
    ell(ex,ey,rx*.22,ry*.25);fill(skin);
    ell(ex+sd*.04,ey+.06,rx*.12,ry*.14);fill(skinD);
    ell(ex,ey,rx*.22,ry*.25);ppl_stroke(lw);
  }
  ppl_shape(()=>ppl_headPath(hx,hy,rx,ry),skin,()=>{
    ctx.beginPath();
    ctx.arc(hx+rx*.28,hy+ry*.28,rx*1.08,0,TAU);
    ctx.arc(hx-rx*.18,hy-ry*.18,rx*1.02,0,TAU,true);
    ctx.fillStyle=skinD;ctx.fill();
    ell(hx-rx*.36,hy-ry*.42,rx*.42,ry*.26,-.35);fill(skinH);
    if(isDad){
      // warm subtle lower-jaw beard/stubble tint
      ctx.beginPath();
      ctx.arc(hx+f*.2,hy+ry*.28,rx*.96,PI*.08,PI*.92);
      ctx.quadraticCurveTo(hx+f*.2,hy+ry*.62,hx+f*.2+Math.cos(PI*.08)*rx*.96,hy+ry*.28+Math.sin(PI*.08)*rx*.96);
      ctx.closePath();
      fill('rgba(92,58,34,.15)');
    }
  },lw);
}

// ---------- drawing: carried laundry basket ----------
function drawCarry(c,x,y){
  const lw=.24,col=c.c||'#ef5350',colD=ppl_shade(col,-.28),colH=ppl_shade(col,.38);
  ctx.save();

  if(c.k==='clean'){
    const layers=[
      {w:4.1,y:y-.95,c:col,d:colD,h:colH},
      {w:3.9,y:y-1.78,c:'#fffdf8',d:'#dfd4c4',h:'#ffffff'},
      {w:3.7,y:y-2.58,c:ppl_shade(col,.18),d:colD,h:ppl_shade(col,.5)},
    ];
    for(const l of layers){
      ppl_shape(()=>rr(x-l.w/2,l.y,l.w,.9,.34),l.c,()=>{
        ctx.fillStyle=l.d;ctx.fillRect(x-l.w/2,l.y+.54,l.w,.42);
        ctx.fillRect(x+l.w*.22,l.y,l.w*.35,.95);
        rr(x-l.w/2+.25,l.y+.12,l.w*.55,.22,.1);fill(l.h);
      },lw*.9);
      ctx.strokeStyle=l.d;ctx.lineWidth=lw*.65;ctx.lineCap='round';
      line(x-l.w*.18,l.y+.46,x+l.w*.18,l.y+.46);
    }
    const sp1=.78+.2*Math.sin(now*7),sp2=.48+.15*Math.sin(now*7+2.2);
    star(x+2.15,y-3.15,sp1,now*1.8);fill('#fde047');ppl_stroke(lw*.6);
    star(x+2.15,y-3.15,sp1*.45,now*1.8);fill('#fffef0');
    star(x-1.95,y-2.85,sp2,-now*1.5);fill('#fffef0');
  }else if(c.k==='dirty'){
    const secCol='#d6cdc2',secD='#afa396',secH='#eee8e0';
    ppl_shape(()=>ell(x-1.2,y-.7,1.35,1.05,-.2),col,()=>{
      circ(x-.8,y-.2,1.1);fill(colD);
      ell(x-1.6,y-1.1,.55,.35,-.2);fill(colH);
    },lw*.9);
    ppl_shape(()=>ell(x+1.15,y-.85,1.3,1.08,.25),secCol,()=>{
      circ(x+1.55,y-.35,1.05);fill(secD);
      ell(x+.8,y-1.3,.5,.32,.2);fill(secH);
    },lw*.9);
    ppl_shape(()=>ell(x-.05,y-1.45,1.45,1.02,-.08),col,()=>{
      circ(x+.45,y-.9,1.2);fill(colD);
      ell(x-.45,y-1.9,.6,.35,-.15);fill(colH);
    },lw*.9);

    ell(x-.25,y-1.55,.42,.3,.3);fill('#854d1e');
    circ(x+.25,y-1.25,.24);fill('#9a5b25');
    ell(x-1.35,y-.75,.32,.24,-.2);fill('#854d1e');

    ctx.strokeStyle='rgba(120,165,30,.78)';ctx.lineWidth=.2;ctx.lineCap='round';
    for(const sx of[-.8,.8]){
      ctx.beginPath();
      for(let j=0;j<=4;j++)ctx.lineTo(x+sx+Math.sin(now*4.5+j*1.2+sx)*.25,y-2.6-j*.35);
      ctx.stroke();
    }
  }else{
    const wetCol=ppl_shade(col,-.14),wetD=ppl_shade(col,-.38),wetSec='#7dc4f8',wetSecD='#4c98d4';
    ppl_shape(()=>ell(x-1.1,y-.55,1.3,1.0,-.15),wetCol,()=>{
      circ(x-.7,y-.05,1.0);fill(wetD);
      ell(x-1.45,y-.95,.5,.26,-.2);fill('rgba(210,242,255,.65)');
    },lw*.9);
    ppl_shape(()=>ell(x+1.05,y-.65,1.28,.98,.2),wetSec,()=>{
      circ(x+1.45,y-.15,1.0);fill(wetSecD);
      ell(x+.7,y-1.05,.52,.25,.15);fill('rgba(235,248,255,.78)');
    },lw*.9);
    ppl_shape(()=>ell(x,y-1.2,1.38,.95,.05),wetCol,()=>{
      circ(x+.45,y-.65,1.15);fill(wetD);
      ell(x-.45,y-1.58,.58,.28,-.18);fill('rgba(220,245,255,.75)');
    },lw*.9);
    ppl_tearDrop(x+.8,y-1.35,.26);fill('#bae6fd');
  }

  // woven wicker basket body
  const bPath=()=>{
    ctx.beginPath();
    ctx.moveTo(x-2.65,y-.15);
    ctx.lineTo(x+2.65,y-.15);
    ctx.quadraticCurveTo(x+2.45,y+2.2,x+1.85,y+2.42);
    ctx.lineTo(x-1.85,y+2.42);
    ctx.quadraticCurveTo(x-2.45,y+2.2,x-2.65,y-.15);
    ctx.closePath();
  };
  ppl_shape(bPath,'#e0a660',()=>{
    ctx.fillStyle='#bd7f3c';
    ctx.fillRect(x+.8,y-.2,2.2,2.8);
    ctx.fillRect(x-2.8,y+1.72,5.6,.9);
    ctx.fillStyle='#f3c88b';
    ctx.fillRect(x-2.6,y-.1,1.3,1.85);
    ctx.strokeStyle='rgba(122,74,32,.48)';ctx.lineWidth=.17;ctx.lineCap='round';
    for(let r=0;r<3;r++){const wy=y+.52+r*.62;line(x-2.7,wy,x+2.7,wy);}
    for(let i=-2;i<=2;i++)line(x+i*1.05,y-.15,x+i*.82,y+2.45);
    ctx.fillStyle='rgba(74,52,38,.2)';ctx.fillRect(x-2.8,y-.15,5.6,.38);
  },lw);

  // basket top rim
  ppl_shape(()=>rr(x-3.0,y-.58,6.0,.8,.38),'#c88642',()=>{
    ctx.fillStyle='#9f6229';ctx.fillRect(x-3.0,y-.08,6.0,.38);
    rr(x-2.65,y-.48,3.6,.24,.12);fill('#eab77a');
  },lw);

  // wet drips falling deterministically beneath basket
  if(c.k==='wet'){
    for(let i=0;i<2;i++){
      const p=(now*1.9+i*.52)%1;
      const dx=x+(i===0?-1.1:.95),dy=y+2.45+p*2.1;
      const sc=.36*(1-p*.45);
      if(sc>.12){
        ppl_tearDrop(dx,dy,sc);fill('#38bdf8');ppl_stroke(lw*.55);
        circ(dx-sc*.22,dy-sc*.05,sc*.24);fill('#e0f2fe');
      }
    }
  }

  // dangling dirty sock peeking over rim
  if(c.k==='dirty'){
    ctx.save();ctx.translate(x+1.85,y+.25);ctx.rotate(.25);
    ppl_shape(()=>rr(-.42,-.65,.84,1.35,.36),'#f97316',()=>{
      rr(-.38,-.58,.76,.32,.12);fill('#fff9f0');
    },lw*.75);
    ctx.restore();
  }

  ctx.restore();
}

// ---------- drawing: face ----------
function drawFace(hx,hy,f,moodName,seed,skin,opts){
  const o=opts||{};
  const lw=o.lw||.24;
  const ex=(f||0)*.4;
  const isGirl=o.style==='girl',isMom=o.style==='mom',isBaby=o.style==='baby';
  const cycle=(now+(seed||0)*1.37)%3.8;
  const blink=cycle<.13||(cycle>.24&&cycle<.33&&(Math.floor((now+(seed||0)*1.37)/3.8)%3===0));

  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';

  // rosy cheeks
  const blushA=moodName==='love'||moodName==='cry'?.48:.34;
  ctx.fillStyle='rgba(255,108,125,'+blushA+')';
  const cy=hy+(isBaby?.72:.76),cxOff=isBaby?1.52:1.42;
  ell(hx+ex-cxOff,cy,.56,.34);ctx.fill();
  ell(hx+ex+cxOff,cy,.56,.34);ctx.fill();
  if(isGirl){
    ctx.fillStyle='rgba(176,102,52,.45)';
    for(const sd of[-1,1]){
      circ(hx+ex+sd*1.2,cy-.12,.085);ctx.fill();
      circ(hx+ex+sd*1.5,cy+.05,.085);ctx.fill();
    }
  }

  // cute button nose
  const nx=hx+ex*1.12,ny=hy+(isBaby?.32:.38);
  ell(nx,ny,.23,.16);fill(ppl_shade(skin||'#f6c9a4',-.18));
  circ(nx-.06,ny-.05,.075);fill('rgba(255,255,255,.48)');

  // eyes & brows
  const eyeSp=isBaby?.94:.88,eyeY=hy+(isBaby?.04:.02);
  for(const sd of[-1,1]){
    const x=hx+ex+sd*eyeSp,y=eyeY;

    if(moodName==='love'){
      ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*1.25;
      ctx.beginPath();ctx.arc(x,y+.22,.42,PI*1.12,PI*1.88);ctx.stroke();
      if(isGirl||isMom){
        ctx.lineWidth=lw*.8;
        line(x+sd*.36,y-.04,x+sd*.54,y-.2);
      }
    }else if(moodName==='cry'){
      ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*1.2;
      ctx.beginPath();
      ctx.moveTo(x-sd*.36,y-.26);ctx.lineTo(x+sd*.24,y);ctx.lineTo(x-sd*.36,y+.26);
      ctx.stroke();
      ell(x+sd*.18,y+.36,.32,.18);fill('#7dd3fc');
      const tp=(now*2.6+(sd>0?.5:0)+(seed||0))%1;
      ppl_tearDrop(x+sd*.32,y+.55+tp*1.05,.22*(1-tp*.35));fill('#38bdf8');
    }else if(blink){
      ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*1.15;
      ctx.beginPath();ctx.arc(x,y-.05,.36,PI*.15,PI*.85);ctx.stroke();
    }else if(moodName==='stress'){
      ell(x,y+.02,.39,.41);fill('#fffef8');ppl_stroke(lw*.82);
      circ(x+ex*.12,y+.04,.24);fill('#3a2318');
      circ(x-.11,y-.1,.1);fill('#fff');
      ctx.strokeStyle='rgba(120,76,54,.38)';ctx.lineWidth=lw*.62;
      ctx.beginPath();ctx.arc(x,y+.18,.38,PI*.2,PI*.8);ctx.stroke();
    }else if(moodName==='evil'){
      ell(x,y+.05,.42,.38);fill('#fffef8');ppl_stroke(lw*.8);
      circ(x+ex*.24,y+.08,.24);fill('#3a2318');
      circ(x+ex*.24-.09,y-.04,.1);fill('#fff');
      // slanted mischievous upper eyelid matching the V-shaped brow (inner low, outer high)
      ctx.fillStyle=skin||'#fbd5b5';
      ctx.beginPath();
      ctx.moveTo(x-sd*.52,y-.48);ctx.lineTo(x+sd*.52,y-.48);
      ctx.lineTo(x+sd*.52,y-.28);ctx.lineTo(x-sd*.52,y-.02);
      ctx.closePath();ctx.fill();
      ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*.85;
      line(x-sd*.42,y-.04,x+sd*.42,y-.26);
    }else{
      const er=isBaby?.42:isGirl?.4:.36;
      ell(x,y,er*.92,er*1.05);fill('#3a2318');
      circ(x-er*.3,y-er*.34,er*.36);fill('#fff');
      circ(x+er*.24,y+er*.32,er*.16);fill('rgba(255,255,255,.75)');
      if(isGirl||isMom){
        ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*.85;
        line(x+sd*er*.75,y-er*.45,x+sd*(er*1.32),y-er*.72);
      }
    }

    // expressive eyebrows
    ctx.strokeStyle=o.browCol||ppl_INK;
    ctx.lineWidth=lw*(moodName==='evil'?1.35:1.05);
    const by=y-.74;
    if(moodName==='evil'){
      line(x-sd*.48,by+.22,x+sd*.45,by-.24);
    }else if(moodName==='stress'||moodName==='cry'){
      line(x-sd*.44,by-.14,x+sd*.42,by+.22);
    }else if(moodName==='yell'){
      ctx.beginPath();ctx.arc(x,by+.15,.4,PI*1.15,PI*1.85);ctx.stroke();
    }else if(moodName==='love'){
      ctx.beginPath();ctx.arc(x,by+.24,.38,PI*1.18,PI*1.82);ctx.stroke();
    }else{
      ctx.lineWidth=lw*.88;
      ctx.beginPath();ctx.arc(x,by+.28,.38,PI*1.2,PI*1.8);ctx.stroke();
    }
  }

  // mouth
  const mx=hx+ex,my=hy+(isBaby?1.02:1.06);
  if(moodName==='cry'){
    const wob=Math.sin(now*18)*.08;
    const mPath=()=>{
      ctx.beginPath();
      ctx.moveTo(mx-.65,my+.42+wob);
      ctx.quadraticCurveTo(mx,my-.45-wob,mx+.65,my+.42+wob);
      ctx.quadraticCurveTo(mx,my+.78,mx-.65,my+.42+wob);
      ctx.closePath();
    };
    ppl_shape(mPath,'#7f2222',()=>{
      ell(mx,my+.58,.42,.28);fill('#fb7185');
    },lw*.95);
  }else if(moodName==='yell'){
    const wob=Math.sin(now*15)*.06;
    ppl_shape(()=>ell(mx,my+.08,.56+wob,.62-wob),'#7f2222',()=>{
      rr(mx-.45,my-.52,.9,.28,.1);fill('#fffef8');
      ell(mx,my+.48,.4,.3);fill('#fb7185');
    },lw*.95);
  }else if(moodName==='stress'){
    const jit=Math.sin(now*16)*.04;
    ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*1.1;
    ctx.beginPath();
    ctx.moveTo(mx-.64,my+.12+jit);
    ctx.quadraticCurveTo(mx-.42,my-.16,mx-.21,my+.12-jit);
    ctx.quadraticCurveTo(mx,my+.3,mx+.21,my+.08+jit);
    ctx.quadraticCurveTo(mx+.42,my-.16,mx+.64,my+.12-jit);
    ctx.stroke();
  }else if(moodName==='evil'){
    const mPath=()=>{
      ctx.beginPath();
      ctx.moveTo(mx-.82,my-.16);
      ctx.quadraticCurveTo(mx,my+.02,mx+.82,my-.16);
      ctx.quadraticCurveTo(mx+.7,my+.68,mx,my+.68);
      ctx.quadraticCurveTo(mx-.7,my+.68,mx-.82,my-.16);
      ctx.closePath();
    };
    ppl_shape(mPath,'#7f2222',()=>{
      rr(mx-.7,my-.22,1.4,.28,.1);fill('#fffef8');
      ell(mx+.12,my+.55,.42,.32);fill('#fb7185');
    },lw*.9);
  }else if(moodName==='love'){
    const mPath=()=>{
      ctx.beginPath();
      ctx.moveTo(mx-.78,my-.16);
      ctx.quadraticCurveTo(mx,my-.04,mx+.78,my-.16);
      ctx.quadraticCurveTo(mx+.64,my+.66,mx,my+.66);
      ctx.quadraticCurveTo(mx-.64,my+.66,mx-.78,my-.16);
      ctx.closePath();
    };
    ppl_shape(mPath,'#8a2626',()=>{
      ell(mx,my+.54,.44,.3);fill('#fb7185');
    },lw*.9);
  }else{
    ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*1.12;
    ctx.beginPath();
    ctx.arc(mx,my-.34,isBaby?.62:.66,PI*.18,PI*.82);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------- drawing: person (Mama, Papa, Emilia) ----------
function drawPerson(a,lk,o){
  o=o||{};
  const s=lk.s,ph=a.phase,mv=a.moving,f=a.face||1;
  const st=lk.style,girl=st==='girl',mom=st==='mom',dad=st==='dad';
  const pal=ppl_PAL[st]||ppl_PAL.mom;
  const lw=.3/s;
  const hop=o.hop||0;
  const breath=Math.sin(now*2.4+a.seed);
  const bob=mv?-Math.abs(Math.sin(ph))*.46:breath*.11;
  const sw=mv?Math.sin(ph):0,cw=mv?Math.cos(ph):0;
  const carry=a.carry;
  const boosted=a===P&&G&&G.boost>0;
  const holdingBaby=a===P&&typeof B!=='undefined'&&B&&B.state==='carried';

  ctx.save();
  ctx.translate(a.x,a.y);

  // soft contact shadow on the floor (shrinks when hopping)
  const shSc=clamp(1-hop*.13,.55,1);
  ell(0,.12,3.05*s*shSc,.86*s*shSc);fill(ppl_SHAD);
  ell(0,.12,1.9*s*shSc,.48*s*shSc);fill(ppl_SHAD_IN);

  ctx.translate(0,-hop);
  ctx.scale(s,s);

  // gentle squash & stretch
  let scx=1,scy=1;
  if(hop>.15){const hAmt=Math.min(1,hop/1.4);scx=1-hAmt*.06;scy=1+hAmt*.06;}
  else if(mv){const stp=Math.abs(Math.sin(ph));scx=1+(1-stp)*.04-stp*.03;scy=1-(1-stp)*.04+stp*.03;}
  else{scx=1+breath*.016;scy=1-breath*.016;}

  if(a.stun>0){
    ctx.translate(0,-6.0);
    ctx.rotate((1-a.stun)*TAU*2*f);
    ctx.translate(0,6.0);
  }else{
    const lean=mv?f*(boosted?.09:carry?.07:.05):o.act?f*.07:0;
    if(lean)ctx.rotate(lean);
    ctx.scale(scx,scy);
  }

  const hy=-9.62+bob;
  const hair=lk.hair,hairD=pal.hairD,hairH=pal.hairH;
  const skin=lk.skin,skinD=pal.skinD,skinH=pal.skinH;
  const shirtCol=lk.shirt,shirtD=pal.shirtD,shirtH=pal.shirtH;
  const pantsCol=lk.pants,pantsD=pal.pantsD||skinD,pantsH=pal.pantsH||skinH;

  // --- 1. BACK HAIR ---
  if(mom){
    const pb=mv?Math.sin(ph*2)*.32:breath*.12;
    const pRot=f*(.34+(mv?Math.sin(ph)*.12:breath*.04));
    ctx.save();
    ctx.translate(-f*2.25,hy+.1+pb*.5);
    ctx.rotate(pRot);
    const ponyPath=()=>{
      ctx.beginPath();
      ctx.moveTo(0,-.75);
      ctx.bezierCurveTo(-f*1.35,-1.05,-f*1.9,.6,-f*1.18,2.28);
      ctx.bezierCurveTo(-f*.55,2.98,f*.38,2.35,f*.46,1.15);
      ctx.bezierCurveTo(f*.55,.2,.45,-.65,0,-.75);
      ctx.closePath();
    };
    ppl_shape(ponyPath,hair,()=>{
      ell(-f*.2,1.35,1.1,1.35);fill(hairD);
      ell(-f*.78,.15,.46,.95,-f*.2);fill(hairH);
    },lw);
    ctx.restore();

    ppl_shape(()=>ell(-f*2.15,hy-.18+pb*.3,.48,.62,f*.25),pal.accent,()=>{
      circ(-f*2.28,hy-.32+pb*.3,.2);fill('#fed7aa');
    },lw*.85);

    ppl_shape(()=>ell(-f*.15,hy-.05,2.68,2.55),hair,()=>{
      ell(-f*.15+.5,hy+.5,2.5,2.4);fill(hairD);
    },lw);
  }else if(girl){
    ppl_shape(()=>ell(0,hy-.1,2.65,2.52),hair,()=>{
      ell(.5,hy+.45,2.5,2.3);fill(hairD);
    },lw);
    for(const sd of[-1,1]){
      ctx.save();
      ctx.translate(sd*2.48,hy-.36);
      ctx.rotate(-sd*(.24+(mv?Math.sin(ph*2)*.15:hop*.16+Math.sin(now*3.2+a.seed)*.05)));
      const pgPath=()=>{
        ctx.beginPath();
        ctx.moveTo(0,-.35);
        ctx.bezierCurveTo(sd*1.45,-.55,sd*1.85,.95,sd*1.15,2.15);
        ctx.bezierCurveTo(sd*.45,2.65,-sd*.28,2.05,-sd*.2,.9);
        ctx.closePath();
      };
      ppl_shape(pgPath,hair,()=>{
        ell(sd*.88,1.28,.88,1.18);fill(hairD);
        ell(sd*.28,.32,.36,.78);fill(hairH);
      },lw);
      ctx.restore();
      ppl_shape(()=>circ(sd*2.32,hy-.54,.42),pal.tie,()=>{
        circ(sd*2.2,hy-.66,.15);fill(pal.tieH);
      },lw*.8);
      ppl_shape(()=>circ(sd*2.68,hy-.26,.25),pal.dot1,null,lw*.65);
    }
  }

  // --- 2. ARM HELPERS (in 3/4 view: facing side f is FAR/back, -f is NEAR/front!) ---
  const farSd=f,nearSd=-f;
  const basketX=f*(girl?2.65:2.75),basketY=(girl?-4.05:-4.25)+bob;
  const armPose=sd=>{
    const shX=sd*(dad?2.05:girl?1.38:1.72),shY=-6.65+bob;
    if(a.stun>0){
      return {shX,shY,elX:sd*2.45,elY:-7.5+sd*.25+bob,hx:sd*3.15,hy:-8.75+sd*.55+bob};
    }
    if(carry){
      if(sd===farSd){
        return {shX,shY,elX:shX+f*.75,elY:-5.2+bob,hx:basketX+f*1.75,hy:basketY-.05};
      }
      return {shX,shY,elX:shX+f*.15,elY:-4.9+bob,hx:basketX-f*1.82,hy:basketY+.18};
    }
    if(holdingBaby){
      if(sd===farSd){
        return {shX,shY,elX:shX+f*.55,elY:-5.15+bob,hx:f*2.75,hy:-4.45+bob};
      }
      return {shX,shY,elX:shX+f*.2,elY:-4.85+bob,hx:f*1.72,hy:-4.1+bob};
    }
    if(o.wave){
      const wv=Math.sin(now*13.5+sd*1.1);
      const liftY=Math.cos(now*13.5+sd)*.46;
      if(girl){
        // curve elbows wide below pigtails and wave hands cleanly outside them
        return {shX,shY,elX:sd*(2.82+wv*.14),elY:-7.62+bob,hx:sd*(3.92+wv*.38),hy:-10.62+liftY+bob};
      }
      return {shX,shY,elX:sd*(2.75+wv*.16),elY:-8.0+bob,hx:sd*(3.35+wv*.36),hy:-10.35+liftY+bob};
    }
    if(o.act){
      const actY=Math.sin(now*16+sd*1.7)*.52;
      const actX=Math.cos(now*16+sd*1.7)*.22;
      if(sd===farSd){
        return {shX,shY,elX:shX+f*.75,elY:-5.45+bob,hx:f*3.05+actX,hy:-5.55+actY+bob};
      }
      return {shX,shY,elX:shX+f*.48,elY:-4.78+bob,hx:f*2.25+actX,hy:-5.3+actY+bob};
    }
    if(mv){
      // arms swing opposite to legs; fwd > 0 means swinging forward in facing direction f
      const fwd=-sd*sw*f;
      const lift=Math.abs(fwd)*.34+Math.max(0,fwd)*.32;
      if(sd===nearSd){
        // elbow stays cleanly visible at side while forearm pumps forward or swings back
        const reach=fwd>0?fwd*2.05+.25:fwd*1.32-.1;
        return {
          shX,shY,
          elX:shX+f*(fwd>0?-.16:fwd*.5-.15),
          elY:-5.15+bob-Math.max(0,fwd)*.18,
          hx:shX+f*reach,
          hy:-4.0+bob-lift,
        };
      }
      const farReach=fwd>0?fwd*1.45+.32:fwd*.65+.15;
      return {
        shX,shY,
        elX:shX+f*(fwd>0?fwd*.58+.18:fwd*.2+.15),
        elY:-5.18+bob-Math.max(0,fwd)*.2,
        hx:shX+f*farReach,
        hy:-4.02+bob-lift,
      };
    }
    const idleSway=Math.sin(now*2.4+a.seed+sd)*.12;
    return {
      shX,shY,
      elX:sd*(dad?2.42:girl?1.94:2.18),
      elY:-5.25+bob+idleSway*.45,
      hx:sd*(dad?2.32:girl?2.05:2.1),
      hy:-3.88+bob+idleSway,
    };
  };
  const drawArm=sd=>{
    const p=armPose(sd);
    const rArm=dad?.54:girl?.47:.48;
    const handR=dad?.56:girl?.48:.52;
    const loCol=(mom||dad)?skin:shirtCol;
    const loD=(mom||dad)?skinD:shirtD;
    const loH=(mom||dad)?skinH:shirtH;
    ppl_bentArm(p.shX,p.shY,p.elX,p.elY,p.hx,p.hy,rArm,shirtCol,shirtD,shirtH,loCol,loD,loH,handR,skin,skinD,skinH,lw);
  };

  // far arm behind torso & basket
  drawArm(farSd);

  // --- 3. LEGS & SHOES ---
  for(const sd of[farSd,nearSd]){
    const hipIdle=dad?.92:girl?.84:.84;
    const hipX=mv?0:sd*hipIdle,hipY=-3.05+bob;
    const fx_=a.stun>0?(sd*hipIdle+sd*1.25):mv?(sd*sw*1.38):hipX;
    const fwdLift=mv?Math.max(0,sd*cw*f)*.78:0;
    const heelLift=mv?Math.max(0,-sd*sw*f)*.24:0;
    const lift=a.stun>0?.85:(fwdLift+heelLift);
    const fy_=-.52-lift;
    const legR=dad?.56:girl?.52:.5;

    ppl_limb(hipX,hipY,fx_,fy_,legR,pantsCol,pantsD,pantsH,lw);
    if(girl){
      ppl_shape(()=>rr(fx_-.5,fy_-.36,1.0,.48,.22),'#fffdf8',null,lw*.75);
    }else{
      ppl_shape(()=>rr(fx_-.54,fy_-.38,1.08,.36,.16),pantsH,null,lw*.7);
    }
    ppl_shoe(fx_,fy_+.22,f,lk.shoe,girl?pal.shoeD:'#dad0c4',girl?pal.shoeH:pal.shoeAcc,lw,girl);
  }

  // --- 4. TORSO / OUTFIT ---
  if(girl){
    const dPath=()=>{
      ctx.beginPath();
      ctx.moveTo(-1.35,-7.25+bob);
      ctx.lineTo(1.35,-7.25+bob);
      ctx.quadraticCurveTo(2.05,-4.9+bob,2.75,-2.38+bob);
      ctx.quadraticCurveTo(0,-1.78+bob,-2.75,-2.38+bob);
      ctx.quadraticCurveTo(-2.05,-4.9+bob,-1.35,-7.25+bob);
      ctx.closePath();
    };
    ppl_shape(dPath,shirtCol,()=>{
      ctx.beginPath();
      ctx.moveTo(.45,-7.4+bob);ctx.lineTo(3,-7.4+bob);ctx.lineTo(3,-1.6+bob);ctx.lineTo(.95,-1.6+bob);
      ctx.closePath();fill(shirtD);
      ctx.fillStyle='rgba(120,25,65,.2)';ctx.fillRect(-3,-2.52+bob,6,.9);
      ctx.beginPath();
      ctx.moveTo(-1.3,-7.1+bob);ctx.lineTo(-.4,-7.1+bob);ctx.lineTo(-1.35,-2.3+bob);ctx.lineTo(-2.25,-2.45+bob);
      ctx.closePath();fill(shirtH);
      circ(-1.55,-3.32+bob,.3);fill(pal.dot1);
      circ(0,-3.08+bob,.32);fill(pal.dot2);
      circ(1.5,-3.32+bob,.3);fill(pal.dot1);
      circ(-.78,-4.45+bob,.22);fill(pal.dot2);
      circ(.85,-4.45+bob,.22);fill(pal.dot1);
    },lw);

    for(const sd of[-1,1]){
      ppl_shape(()=>ell(sd*.62,-7.05+bob,.64,.38,sd*.35),pal.collar,null,lw*.8);
    }
  }else{
    const tw=dad?4.35:3.95,th=dad?5.05:4.95,tx=-tw/2,ty=-7.45+bob;
    ppl_shape(()=>rr(tx,ty,tw,th,1.55),shirtCol,()=>{
      ctx.fillStyle=shirtD;
      ctx.fillRect(tx+tw*.64,ty,tw*.42,th);
      ctx.fillRect(tx,ty+th*.78,tw,th*.3);
      ell(tx+tw*.28,ty+th*.22,tw*.26,th*.22,-.3);fill(shirtH);

      if(mom){
        rr(tx-.1,ty+2.45,tw+.2,th-2.3,.65);fill(pal.apron);
        ctx.fillStyle=pal.apronD;ctx.fillRect(tx+tw*.64,ty+2.45,tw*.42,th);
        ctx.fillStyle=pal.accent;ctx.fillRect(tx,ty+2.36,tw,.32);
        ctx.strokeStyle='rgba(74,52,38,.45)';ctx.lineWidth=lw*.65;
        rr(-.88,ty+3.12,1.76,1.12,.32);fill('#fffdf8');ctx.stroke();
      }else if(dad){
        ctx.beginPath();ctx.arc(0,ty+.05,.82,0,PI);ctx.closePath();fill(pal.collar);ppl_stroke(lw*.8);
        ctx.strokeStyle=shirtD;ctx.lineWidth=lw*.9;ctx.lineCap='round';line(0,ty+.85,0,ty+2.25);
        circ(0,ty+1.35,.16);fill(pal.collar);circ(0,ty+1.95,.16);fill(pal.collar);
        ppl_shape(()=>rr(.65,ty+1.45,.95,.95,.22),shirtD,null,lw*.65);
        ctx.fillStyle=pal.belt;ctx.fillRect(tx,ty+th-.78,tw,.78);
        ppl_shape(()=>rr(-.42,ty+th-.72,.84,.62,.15),pal.buckle,null,lw*.65);
      }
    },lw);

    if(mom){
      ctx.beginPath();ctx.arc(0,ty+.08,.85,PI*.1,PI*.9);
      ctx.strokeStyle=pal.apron;ctx.lineWidth=lw*1.7;ctx.lineCap='round';ctx.stroke();
      ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*.75;ctx.stroke();
    }
  }

  // if waving, draw near arm behind the head so the face stays unobstructed
  if(o.wave)drawArm(nearSd);

  // --- 5. NECK ---
  ppl_shape(()=>rr(-.52,-7.95+bob,1.04,.85,.32),skinD,()=>{
    ctx.fillStyle=skin;ctx.fillRect(-.52,-7.95+bob,.62,.85);
  },lw*.85);

  // --- 6. HEAD ---
  const hrx=dad?2.42:girl?2.38:2.38,hry=dad?2.3:girl?2.32:2.28;
  ppl_headBase(0,hy,hrx,hry,skin,skinD,skinH,lw,f,dad);

  // --- 7. FRONT HAIR / BANGS ---
  if(mom){
    const bPath=()=>{
      ctx.beginPath();
      ctx.moveTo(-2.45,hy-.12);
      ctx.bezierCurveTo(-2.55,hy-2.45,-.4,hy-2.85,1.2,hy-2.55);
      ctx.bezierCurveTo(2.45,hy-2.25,2.55,hy-.9,2.42,hy-.15);
      ctx.quadraticCurveTo(f*.5+1.1,hy-1.22,f*.55,hy-1.35);
      ctx.quadraticCurveTo(f*.5-1.1,hy-.95,-2.45,hy-.12);
      ctx.closePath();
    };
    ppl_shape(bPath,hair,()=>{
      ell(.9,hy-1.8,1.8,.85,.25);fill(hairD);
      ell(-.75,hy-1.95,1.15,.42,-.2);fill(hairH);
    },lw);
  }else if(dad){
    // friendly tousled quiff swooping slightly in facing direction + sideburns
    const dHair=()=>{
      ctx.beginPath();
      ctx.moveTo(-2.38,hy-.12);
      ctx.bezierCurveTo(-2.62,hy-1.65,-1.85,hy-2.85,-.25,hy-2.88);
      ctx.bezierCurveTo(.55,hy-3.28,1.75,hy-3.05,2.38,hy-2.05);
      ctx.bezierCurveTo(2.68,hy-1.55,2.58,hy-.65,2.35,hy-.12);
      ctx.quadraticCurveTo(2.02,hy-.82,1.78,hy-1.18);
      ctx.lineTo(1.25,hy-.98);
      ctx.quadraticCurveTo(.35,hy-1.58,-.85,hy-1.35);
      ctx.quadraticCurveTo(-1.78,hy-1.15,-2.02,hy-.16);
      ctx.closePath();
    };
    ppl_shape(dHair,hair,()=>{
      ell(1.15,hy-1.9,1.5,.75,.22);fill(hairD);
      ell(-.35,hy-2.32,1.15,.4,-.18);fill(hairH);
    },lw);
  }else{
    const gHair=()=>{
      ctx.beginPath();
      ctx.moveTo(-2.42,hy-.25);
      ctx.bezierCurveTo(-2.5,hy-2.35,-1.0,hy-2.72,0,hy-2.7);
      ctx.bezierCurveTo(1.0,hy-2.72,2.5,hy-2.35,2.42,hy-.25);
      ctx.quadraticCurveTo(1.65,hy-1.08,.95,hy-1.12);
      ctx.lineTo(.62,hy-.72);
      ctx.lineTo(.22,hy-1.15);
      ctx.quadraticCurveTo(-.9,hy-1.2,-2.42,hy-.25);
      ctx.closePath();
    };
    ppl_shape(gHair,hair,()=>{
      ell(.9,hy-1.85,1.5,.7,.2);fill(hairD);
      ell(-.65,hy-2.05,1.1,.38,-.18);fill(hairH);
    },lw);
    ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(.1,hy-2.62);ctx.quadraticCurveTo(.45,hy-3.22,.85,hy-2.95);
    ctx.strokeStyle=ppl_INK;ctx.lineWidth=lw*1.65;ctx.stroke();
    ctx.strokeStyle=hair;ctx.lineWidth=lw*.9;ctx.stroke();
  }

  // --- 8. FRIZZ (high chaos bouncy frazzled hair wisps) ---
  if(o.frizz){
    ctx.lineCap='round';
    for(let i=0;i<6;i++){
      const an=PI*(1.12+i*.152),w=Math.sin(now*14+i*1.7)*.22;
      const x0=Math.cos(an)*2.38,y0=hy+Math.sin(an)*2.32;
      const xm=Math.cos(an+w*.9)*2.98,ym=hy+Math.sin(an+w*.9)*2.92;
      const x1=Math.cos(an-w*.8)*3.38,y1=hy+Math.sin(an-w*.8)*3.28;
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(xm,ym,x1,y1);
      ctx.strokeStyle=hairD;ctx.lineWidth=lw*.95;ctx.stroke();
      ctx.strokeStyle=hair;ctx.lineWidth=lw*.5;ctx.stroke();
    }
  }

  // --- 9. FACE ---
  drawFace(0,hy+.08,f,o.mood,a.seed,skin,{style:st,lw:lw*.95,browCol:hairD});

  // --- 10. SWEAT DROP (on facing temple so ponytail never covers it) ---
  if(o.sweat){
    const p=(now*2.1+a.seed)%1;
    const sx=f*2.62,sy=hy-1.55+p*1.75,ss=.54*(1-p*.32);
    ppl_tearDrop(sx,sy,ss);fill('#7dd3fc');ppl_stroke(lw*.75);
    circ(sx-ss*.22,sy-ss*.08,ss*.25);fill('#fff');
  }

  // --- 11. DIZZY STARS WHEN STUNNED ---
  if(a.stun>0){
    for(let i=0;i<3;i++){
      const ang=now*7+i*TAU/3;
      star(Math.cos(ang)*2.2,hy-2.5+Math.sin(ang)*.55,.55,now*4+i);
      fill('#fde047');ppl_stroke(lw*.6);
    }
  }

  // --- 12. CARRIED BASKET + NEAR ARM ---
  if(carry)drawCarry(carry,basketX,basketY);
  if(!o.wave)drawArm(nearSd);

  ctx.restore();
}

// ---------- drawing: baby (Davi, 1yo toddler) ----------
function drawBaby(b,moodName){
  const f=b.face||1;
  const mode=b.state==='crawl'||b.state==='return'?'walk':'sit';
  const carried=b.state==='carried';
  const pal=ppl_PAL.baby;
  const lw=carried?.32:.3;
  const breath=Math.sin(now*2.8+b.seed);

  ctx.save();
  ctx.translate(b.x,b.y);

  if(carried){
    const carryBob=typeof P!=='undefined'&&P?(P.moving?-Math.abs(Math.sin(P.phase))*.45:Math.sin(now*2.4+P.seed)*.12):0;
    ctx.translate(f*.28,-4.6+carryBob);
    ctx.scale(.84,.84);
  }else{
    const hopB=(mode==='sit'&&b.req)?Math.abs(Math.sin(now*10))*.55:0;
    const shSc=clamp(1-hopB*.18,.78,1);
    ell(0,.12,3.1*shSc,.84*shSc);fill(ppl_SHAD);
    ell(0,.12,1.95*shSc,.46*shSc);fill(ppl_SHAD_IN);
    ctx.translate(0,-hopB);
  }

  let hx=0,hy=-6;

  if(mode==='walk'){
    const ph=b.phase;
    const waddle=Math.sin(ph)*.15+(b.state==='crawl'?f*.09:0);
    const bounce=Math.abs(Math.sin(ph))*.36;
    ctx.rotate(waddle);

    const farSd=f,nearSd=-f;
    const armY=sd=>-4.45+Math.sin(ph+sd*1.4)*.62-bounce*.4;
    const drawBabyArm=sd=>{
      const ax=sd*2.95,ay=armY(sd);
      ppl_limb(sd*1.55,-4.2-bounce*.3,ax,ay,.52,pal.suit,pal.suitD,pal.suitH,lw);
      ppl_hand(ax,ay,.58,pal.skin,pal.skinD,pal.skinH,lw);
    };
    drawBabyArm(farSd);

    for(const sd of[farSd,nearSd]){
      const lift=Math.max(0,Math.sin(ph+(sd>0?0:PI)))*.92;
      const stride=-sd*Math.sin(ph)*.65*f;
      const fx_=sd*.95+stride,fy_=-.58-lift;
      ppl_limb(sd*.85,-2.1,fx_,fy_-.15,.54,pal.suit,pal.suitD,pal.suitH,lw);
      ppl_shoe(fx_,fy_+.18,f,pal.shoe,pal.shoeD,pal.suit,lw,false);
    }

    const by=-3.35-bounce*.25;
    ppl_shape(()=>ell(0,by,2.28,2.52),pal.suit,()=>{
      ell(.7,by+.65,2.15,2.35);fill(pal.suitD);
      ell(-.75,by-.75,1.0,1.1,-.3);fill(pal.suitH);
      ctx.beginPath();ctx.arc(f*.2,by-2.15,1.02,0,PI);ctx.closePath();fill(pal.trim);ppl_stroke(lw*.75);
      star(f*.42,by+.38,.64,0);fill(pal.trim);ppl_stroke(lw*.58);
      circ(f*.42,by-.78,.24);fill('#fffdf8');ppl_stroke(lw*.52);
    },lw);

    drawBabyArm(nearSd);

    hx=f*.38;hy=-7.22-bounce*.35;
  }else{
    const clap=carried?0:Math.max(0,Math.sin(now*2.8+b.seed))*.45;
    const wig=carried?Math.sin(now*7+b.seed)*.35:0;

    // when b.req is set, raise both chubby arms wide & up outside his ears so they wave clearly!
    const drawSitArms=()=>{
      for(const sd of[-1,1]){
        if(b.req){
          const wv=Math.sin(now*13+sd*1.2);
          const elX=sd*(2.52+wv*.12),elY=-4.15+breath*.08;
          const ax=sd*(3.55+wv*.32),ay=-5.45+Math.cos(now*13+sd)*.5;
          ppl_bentArm(sd*1.68,-3.35+breath*.08,elX,elY,ax,ay,.52,pal.suit,pal.suitD,pal.suitH,pal.suit,pal.suitD,pal.suitH,.6,pal.skin,pal.skinD,pal.skinH,lw);
        }else{
          const ax=sd*(2.38-clap*.88),ay=-3.18-clap*.5+breath*.1;
          ppl_limb(sd*1.65,-3.35+breath*.08,ax,ay,.52,pal.suit,pal.suitD,pal.suitH,lw);
          ppl_hand(ax,ay,.6,pal.skin,pal.skinD,pal.skinH,lw);
        }
      }
    };

    const by=-2.55+breath*.08;
    ppl_shape(()=>ell(0,by,2.38,2.35),pal.suit,()=>{
      ell(.75,by+.65,2.2,2.2);fill(pal.suitD);
      ell(-.8,by-.75,1.05,1.0,-.3);fill(pal.suitH);
      ctx.beginPath();ctx.arc(0,by-2.0,1.02,0,PI);ctx.closePath();fill(pal.trim);ppl_stroke(lw*.75);
      star(0,by+.36,.66,0);fill(pal.trim);ppl_stroke(lw*.58);
      circ(0,by-.75,.24);fill('#fffdf8');ppl_stroke(lw*.52);
    },lw);

    for(const sd of[-1,1]){
      const lx=sd*1.68,ly=-.65+wig*sd;
      ppl_shape(()=>ell(sd*1.12,-1.05+wig*sd*.4,.82,.6,sd*.18),pal.suit,()=>{
        ell(sd*1.32,-.82,.72,.5);fill(pal.suitD);
      },lw*.9);
      ppl_shape(()=>ell(lx,ly,1.08,.74,sd*.22),pal.shoe,()=>{
        ell(lx+sd*.25,ly+.28,.95,.62);fill(pal.shoeD);
        ell(lx+sd*.15,ly+.08,.56,.42);fill(pal.sole);
      },lw);
    }

    drawSitArms();

    hx=0;hy=-5.95+breath*.12;
  }

  // big adorable chubby-cheeked toddler head
  ppl_headBase(hx,hy,2.62,2.42,pal.skin,pal.skinD,pal.skinH,lw,mode==='walk'?f:0,false);

  // bouncy baby hair tuft (3 shaded curls)
  const tuftWob=mode==='walk'?Math.sin(b.phase*2)*.14:Math.sin(now*3.5+b.seed)*.07;
  ctx.save();
  ctx.translate(hx,hy-2.26);
  ctx.rotate(tuftWob);
  const curls=[
    {x:-.68,y:-.08,rx:.46,ry:.72,rot:-.48},
    {x:.68,y:-.06,rx:.44,ry:.66,rot:.5},
    {x:.02,y:-.32,rx:.54,ry:.84,rot:.1},
  ];
  for(const cr of curls){
    ell(cr.x,cr.y,cr.rx,cr.ry,cr.rot);fill(pal.hair);
    ell(cr.x+.08,cr.y+.1,cr.rx*.68,cr.ry*.68,cr.rot);fill(pal.hairD);
    ell(cr.x-.12,cr.y-.16,cr.rx*.4,cr.ry*.38,cr.rot);fill(pal.hairH);
    ell(cr.x,cr.y,cr.rx,cr.ry,cr.rot);ppl_stroke(lw*.85);
  }
  ctx.restore();

  // expressive baby face
  drawFace(hx,hy+.16,mode==='walk'?f:0,moodName,b.seed,pal.skin,{style:'baby',lw:lw*.9,browCol:pal.hairD});

  ctx.restore();
}
