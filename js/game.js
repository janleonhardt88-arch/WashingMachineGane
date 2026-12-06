'use strict';
const $=s=>document.querySelector(s);
const PI=Math.PI,TAU=PI*2;
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const lerp=(a,b,f)=>a+(b-a)*f;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hyp=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);

// ---------- tuning ----------
const WASH=10,DRY=8,MUSTY=20,DAYLEN=120;
const GOALS=[2,2,3,3,4,4,4,5];
const DAYN=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const INTRO=[
  'Korb → Maschine → Ständer → Schrank. Tippe an, was du tun willst. Tippe ein Kind an, wenn es dich braucht. Kaffee gibt es im Kühlschrank.',
  'Neu: Davi büxt aus! Tippe ihn an, bevor er Unsinn macht.',
  'Neu: Emilia verschüttet Saft. Pfützen wegwischen, sonst rutschst du aus. Und der Wäscheberg wächst schneller.',
  'Neu: Emilia will helfen – tippe sie an, wenn sie es anbietet. Und irgendwann kommt die Chaos-Welle.',
  'Alle werden ungeduldiger. Kaffee hilft.',
  'Zwei Chaos-Wellen heute. Viel Glück.',
  'Sonntag. Angeblich Ruhetag.',
];
const COLORS=['#ef5350','#42a5f5','#66bb6a','#ffca28','#ab47bc','#ff7043','#26c6da','#ec407a'];
const SIZE={fridge:[10.5,22],hamper:[11,9],machine:[15,17.5],rack:[18,17],wardrobe:[12,23]};
// all coordinates in u; the stage is W x H u
const LAYOUTS={
  land:{W:100,H:75,wallY:34,speed:36,baby:6.5,
    st:{fridge:{x:9,y:35.5,sx:16.5,sy:43},hamper:{x:27,y:35.5,sx:34.5,sy:43},machine:{x:48,y:35.5,sx:39.5,sy:43},rack:{x:71,y:35.5,sx:60.5,sy:43},wardrobe:{x:91,y:35.5,sx:83,sy:43}},
    win:{x:20.5,y:4,w:13,h:12},kHome:{x:19,y:64},bHome:{x:70,y:66},start:{x:50,y:54},area:[20,80,48,57]},
  port:{W:60,H:100,wallY:29,speed:46,baby:9,
    st:{hamper:{x:8,y:30.5,sx:15,sy:38.5},machine:{x:25,y:30.5,sx:18.5,sy:39},rack:{x:46,y:30.5,sx:36,sy:39},fridge:{x:7,y:62,sx:16.5,sy:62.5},wardrobe:{x:53,y:63,sx:43.5,sy:63.5}},
    win:{x:2.5,y:3,w:11,h:10},kHome:{x:17,y:87},bHome:{x:43,y:89},start:{x:30,y:52},area:[15,45,44,56]},
};
let L=LAYOUTS.land;
const LOOK={
  mama:{skin:'#f6c9a4',hair:'#7a4a2b',shirt:'#2fb5a5',pants:'#3d4b7a',shoe:'#fff',style:'mom',s:1.3},
  papa:{skin:'#f1c29b',hair:'#4a3626',shirt:'#f08a3c',pants:'#3d4b7a',shoe:'#fff',style:'dad',s:1.36},
  emilia:{skin:'#f8d0b0',hair:'#d9963c',shirt:'#ec5fa0',pants:'#f8d0b0',shoe:'#7c4dff',style:'girl',s:.9},
};
const KID_REQ=[
  {e:'🍎',t:'Hunger!',via:'fridge',dur:.9},
  {e:'🥤',t:'Durst!',via:'fridge',dur:.9},
  {e:'🖍️',t:'Guck, mein Bild!',dur:1.8},
  {e:'🧦',t:'Wo ist meine Socke?',via:'hamper',dur:.9},
  {e:'❓',t:'Warum ist Wasser nass?',dur:2.2},
  {e:'🧱',t:'Lego kaputt!',dur:2},
  {e:'🎲',t:'Laaangweilig!',dur:1.6},
  {e:'🩹',t:'Aua! Pflaster!',dur:1.4},
  {e:'🤸',t:'Guck, was ich kann!',dur:1.8},
  {e:'📖',t:'Liest du mir vor?',dur:2.4},
];
const BABY_REQ=[
  {e:'🍼',t:'WÄÄÄH!',via:'fridge',dur:1},
  {e:'💩',t:'Oh-oh …',dur:2.6},
  {e:'🤗',t:'Arm! Arm!',dur:1.6},
  {e:'🧸',t:'Teddy weg!',dur:1.3},
];
const EVIL={hamper:'Socken!',machine:'Knöpfe!',rack:'Hemden!'};

// ---------- settings ----------
let cfg={avatar:'mama',day:1,muted:false,best:{}};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('waschtag')||'{}'));}catch(e){}
const save=()=>{try{localStorage.setItem('waschtag',JSON.stringify(cfg));}catch(e){}};

// ---------- sound ----------
let AC=null;
function tone(f,d,type,v,when,f2){
  if(cfg.muted||!AC)return;
  const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(v||.07,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);
}
const SND={
  pop(){tone(520,.08,'triangle',.08);tone(780,.1,'triangle',.08,.08)},
  ok(){tone(660,.1);tone(990,.18,'sine',.07,.1)},
  beep(){[0,.2,.4].forEach(w=>tone(1400,.11,'square',.03,w))},
  cry(){tone(800,.45,'sawtooth',.05,0,350)},
  bad(){tone(220,.3,'square',.05,0,110)},
  uhoh(){tone(500,.12,'triangle',.07);tone(380,.2,'triangle',.07,.14)},
  win(){[523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.08,i*.11))},
  pick(){tone(440,.06,'triangle',.06)},
  slip(){tone(900,.5,'sine',.07,0,150)},
  coffee(){tone(300,.35,'triangle',.07,0,900)},
  wave(){[0,.18,.36].forEach(w=>tone(740,.14,'sawtooth',.05,w,560))},
  tap(){tone(900,.03,'triangle',.03)},
};
const sfx=n=>SND[n]&&SND[n]();
// ---------- music ----------
// A quiet, bouncy 8-bar loop, scheduled a little ahead from the frame loop. Tempo creeps up with the chaos.
const TUNE=[76,79,76,72,74,76,0,79, 81,0,81,79,77,0,81,0, 79,83,79,74,77,79,0,74, 76,74,72,0,67,0,72,0,
            69,72,76,72,69,72,76,0, 65,69,72,69,77,0,76,74, 74,0,79,0,71,74,79,77, 76,0,72,0,72,0,0,0];
const BASS=[48,53,55,48,45,53,55,48];
const MUSIC_VOL=.028;
let muT=0,muStep=0;
function mnote(midi,t,d,type,v){
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(440*Math.pow(2,(midi-69)/12),t);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);
}
function musicTick(){
  if(!AC||cfg.muted||!live()){muT=0;return;}
  const t=AC.currentTime,step=60/(124+G.chaos*.45)/2; // one eighth note
  if(muT<t)muT=t+.06;
  while(muT<t+.25){
    const i=muStep%TUNE.length,bar=BASS[(i>>3)%BASS.length],n=TUNE[i];
    if(n)mnote(n,muT,step*.9,'triangle',MUSIC_VOL);
    if(i%4===0)mnote(bar-12,muT,step*1.6,'sine',MUSIC_VOL*1.5);
    else if(i%4===2){mnote(bar+12,muT,step*.5,'square',MUSIC_VOL*.3);mnote(bar+19,muT,step*.5,'square',MUSIC_VOL*.3);}
    muT+=step;muStep++;
  }
}
const buzz=ms=>{try{if(!cfg.muted&&navigator.vibrate)navigator.vibrate(ms);}catch(e){}};

// ---------- state ----------
let G=null,P,K,B,M,now=0;
function newDay(n,idle){
  const f=Math.min(1,(n-1)/7);
  const c={n,f,goal:GOALS[Math.min(n,GOALS.length)-1],gapK:lerp(14,10,f),gapB:lerp(13,9.5,f),patK:lerp(17,12,f),patB:lerp(14,10.5,f),
    mischief:n>=2?lerp(.35,.55,f):0,spills:n>=3,helper:n>=4,waves:n>=6?[.3,.7]:n>=4?[.5]:[],pileGap:n>=3?lerp(20,12,f):26};
  G={n,cfg:c,idle:!!idle,t:0,over:false,paused:false,chaos:0,loads:0,helped:0,missed:0,score:0,combo:0,boost:0,coffee:0,beep:0,shake:0,
    pile:3,pileT:c.pileGap,pileB:0,spillT:rand(12,20),helpT:rand(14,22),waveI:0,waveT:0,banner:null,wardOpen:0,goalDone:false,
    machine:{state:'empty',left:0,paused:false,musty:0,load:null,ang:0},rack:[null,null,null],socks:[],puddles:[],parts:[],flyers:[]};
  P=G.P={who:'P',x:L.start.x,y:L.start.y,face:1,phase:0,speed:L.speed,carry:null,task:null,moving:false,stun:0,slipCd:0,joy:0,seed:1};
  K=G.K={who:'K',x:L.kHome.x,y:L.kHome.y,face:1,phase:0,speed:L.speed*.85,carry:null,task:null,moving:false,stun:0,req:null,next:rand(5,7),mood:'',moodT:0,last:null,offer:null,helping:false,seed:2.3};
  B=G.B={who:'B',x:L.bHome.x,y:L.bHome.y,face:-1,phase:0,req:null,next:rand(9,12),mood:'',moodT:0,last:null,state:'idle',target:null,seed:4.1};
  M=G.machine;
}
const live=()=>G&&!G.idle&&!G.over&&!G.paused;
function moveTo(o,t,step){
  const dx=t.x-o.x,dy=t.y-o.y,d=Math.hypot(dx,dy);
  if(d<=step||d<.01){o.x=t.x;o.y=t.y;return true;}
  o.x+=dx/d*step;o.y+=dy/d*step;return false;
}
function addChaos(n){G.chaos=clamp(G.chaos+n,0,100);}
const stTop=n=>L.st[n].y-SIZE[n][1]-(n==='hamper'?4:0);
function at(n,a){
  const s=L.st[n];
  if(a===K)return {x:clamp(s.sx-Math.sign(s.x-s.sx)*3.5,3,L.W-3),y:s.sy+1.5};
  return {x:s.sx,y:s.sy};
}

// ---------- effects ----------
function fx(type,x,y,o){if(G.parts.length<350)G.parts.push(Object.assign({type,x,y,vx:0,vy:0,g:0,life:1,age:0,size:1,rot:0,vr:0},o));}
function burst(type,x,y,n){
  for(let i=0;i<n;i++){
    if(type==='heart')fx('heart',x+rand(-2,2),y+rand(-1,1),{vx:rand(-3,3),vy:rand(-10,-5),life:rand(.8,1.3),size:rand(1,1.8)});
    else if(type==='star'){const a=rand(0,TAU),v=rand(7,15);fx('star',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.4,.7),size:rand(.8,1.5),vr:rand(-6,6)});}
    else if(type==='conf')fx('conf',x+rand(-2,2),y,{vx:rand(-16,16),vy:rand(-30,-12),g:55,life:rand(1,1.6),size:rand(.8,1.4),rot:rand(0,TAU),vr:rand(-12,12),c:pick(COLORS)});
    else if(type==='bubble')fx('bubble',x+rand(-3,3),y+rand(-2,2),{vx:rand(-3,3),vy:rand(-9,-3),life:rand(.8,1.6),size:rand(.5,1.4)});
    else if(type==='drop')fx('drop',x,y,{vx:rand(-7,7),vy:rand(-10,-4),g:40,life:.7,size:rand(.5,.8)});
    else if(type==='dust')fx('dust',x+rand(-1,1),y,{vx:rand(-3,3),vy:rand(-2,0),life:.45,size:rand(.8,1.4)});
  }
}
function say(w,text,color){
  const p=typeof w==='string'?{x:L.st[w].x,y:stTop(w)-1}:{x:w.x,y:w.y-(w===B?10:w===K?13:18)};
  fx('text',p.x,Math.max(4,p.y),{vy:-4.5,life:1.6,text,c:color||'#fff'});
}
function fly(kind,from,to,dur,c,done){G.flyers.push({kind,x0:from.x,y0:from.y,x1:to.x,y1:to.y,t:0,dur,c,done,rot:rand(0,TAU)});}
function shake(n){G.shake=Math.max(G.shake,n);}

// ---------- actors & tasks ----------
function setTask(a,steps,extra){
  if(a===P&&B.state==='carried')B.state='return';
  a.task=Object.assign({steps,i:0,p:0,w:0},extra);
}
const go=(steps,extra)=>setTask(P,steps,extra);
function cancelTask(a){
  if(a===P&&B.state==='carried')B.state='return';
  a.task=null;
  if(a===K&&K.helping){ // put down whatever she holds and trot home
    if(K.carry){if(K.carry.k==='clean')loadDone(K);else{G.pile=Math.min(10,G.pile+1);G.pileB=1;}K.carry=null;}
    say(K,'Och menno!');
    setTask(K,[{pos:()=>L.kHome,dur:0,done(){K.helping=false;K.face=1;K.next=nextGap(K);}}]);
  }
}
function updActor(a,dt){
  a.moving=false;
  if(a.slipCd>0)a.slipCd-=dt;
  if(a.stun>0){a.stun-=dt;return;}
  const T=a.task;if(!T)return;
  const st=T.steps[T.i],okNow=!st.ok||st.ok();
  if(!okNow&&!st.wait){cancelTask(a);return;}
  const p=st.pos?st.pos():at(st.at,a),sp=a.speed*(a===P&&G.boost>0?1.5:1);
  const dx=p.x-a.x;
  if(!moveTo(a,p,sp*dt)){
    a.moving=true;if(Math.abs(dx)>.3)a.face=dx>0?1:-1;
    a.phase+=dt*sp*.3;T.p=0;
    if(Math.random()<dt*7)burst('dust',a.x,a.y,1);
    if(a===P&&a.slipCd<=0)for(const pd of G.puddles)if(T.puddle!==pd&&Math.hypot(pd.x-a.x,(pd.y-a.y)*2)<pd.r*.8){
      a.stun=1;a.slipCd=2.5;addChaos(3);sfx('slip');buzz(60);shake(.6);burst('star',a.x,a.y-12,6);say(a,'Huiii!');break;
    }
    return;
  }
  if(st.at){const s=L.st[st.at];a.face=s.x>=a.x?1:-1;}else if(st.faceTo)a.face=st.faceTo().x>=a.x?1:-1;
  if(!okNow){T.w+=dt;if(T.w>8)cancelTask(a);return;}
  T.p+=dt;
  if(st.care&&Math.random()<dt*3)burst('heart',a.x+a.face*4,a.y-9,1);
  if(T.p>=st.dur){
    if(st.done)st.done();
    if(a.task!==T)return;
    T.i++;T.p=0;T.w=0;
    if(T.i>=T.steps.length)a.task=null;
  }
}

// ---------- laundry ----------
function startWash(){M.state='washing';M.left=WASH;M.paused=false;sfx('pick');burst('bubble',L.st.machine.x,L.st.machine.y-9,6);}
function loadDone(a){
  G.loads++;G.combo=Math.min(5,G.combo+1);
  const pts=100*G.combo;G.score+=pts;addChaos(-4);G.wardOpen=1;P.joy=1.2;
  const s=L.st.wardrobe;burst('conf',s.x,s.y-14,22);sfx('win');buzz(40);
  say('wardrobe','+'+pts+(G.combo>1?'  ×'+G.combo:''),'#fde047');
  if(G.loads===G.cfg.goal&&!G.goalDone){G.goalDone=true;G.banner={text:'Ziel geschafft!',t:2,c:'#86efac'};}
}
const STEP={
  take:a=>({at:'hamper',dur:.8,ok:()=>!a.carry&&G.pile>0&&!G.socks.length,done(){G.pile--;G.pileB=1;a.carry={k:'dirty',c:pick(COLORS)};sfx('pick');}}),
  load:a=>({at:'machine',dur:1.5,ok:()=>M.state==='empty'&&!!a.carry&&a.carry.k==='dirty',done(){M.load=a.carry;a.carry=null;startWash();}}),
  unpause:a=>({at:'machine',dur:.5,ok:()=>M.state==='washing'&&M.paused,done(){M.paused=false;sfx('pick');say('machine','Weiter geht\'s!');}}),
  rewash:a=>({at:'machine',dur:.9,ok:()=>M.state==='musty',done(){startWash();say('machine','Nochmal waschen …');}}),
  unload:a=>({at:'machine',dur:1.2,ok:()=>M.state==='done'&&!a.carry,done(){a.carry={k:'wet',c:M.load.c};M.load=null;M.state='empty';sfx('pick');burst('drop',L.st.machine.x,L.st.machine.y-8,5);}}),
  hang:a=>({at:'rack',dur:1.7,ok:()=>!!a.carry&&a.carry.k==='wet'&&G.rack.some(s=>!s),done(){G.rack[G.rack.findIndex(s=>!s)]={left:DRY,dry:false,c:a.carry.c,sw:1};a.carry=null;sfx('pick');}}),
  fold:a=>({at:'rack',dur:1.3,ok:()=>!a.carry&&G.rack.some(s=>s&&s.dry),done(){const i=G.rack.findIndex(s=>s&&s.dry);a.carry={k:'clean',c:G.rack[i].c};G.rack[i]=null;sfx('pick');}}),
  store:a=>({at:'wardrobe',dur:.8,ok:()=>!!a.carry&&a.carry.k==='clean',done(){a.carry=null;loadDone(a);}}),
};
const TAP={
  hamper(){
    if(G.socks.length)return say('hamper','Erst Socken aufsammeln!');
    if(P.carry&&P.carry.k!=='clean') // put the basket back, so full hands never lock the game
      return go([{at:'hamper',dur:.4,ok:()=>!!P.carry&&P.carry.k!=='clean',done(){P.carry=null;G.pile=Math.min(10,G.pile+1);G.pileB=1;say('hamper','Zurück in den Korb');sfx('pick');}}]);
    if(P.carry)return say(P,'Hände voll!');
    if(G.pile<=0)return say('hamper','Gerade nichts da');
    go([STEP.take(P)]);
  },
  machine(){
    if(M.state==='washing'){if(M.paused)return go([STEP.unpause(P)]);return say('machine','Wäscht noch …');}
    if(M.state==='done'){if(P.carry)return say(P,'Hände voll!');return go([STEP.unload(P)]);}
    if(M.state==='musty')return go([STEP.rewash(P)]);
    if(!P.carry||P.carry.k!=='dirty')return say('machine','Erst Schmutzwäsche holen!');
    go([STEP.load(P)]);
  },
  rack(){
    if(P.carry&&P.carry.k==='wet'){if(G.rack.every(s=>s))return say('rack','Ständer ist voll!');return go([STEP.hang(P)]);}
    if(G.rack.some(s=>s&&s.dry)){if(P.carry)return say(P,'Hände voll!');return go([STEP.fold(P)]);}
    say('rack',G.rack.some(s=>s)?'Trocknet noch …':'Noch nichts zum Aufhängen');
  },
  wardrobe(){
    if(!P.carry||P.carry.k!=='clean')return say('wardrobe','Nur trockene Wäsche!');
    go([STEP.store(P)]);
  },
  fridge(){
    if(G.coffee>0)return say('fridge','Kaffee kocht noch …');
    go([{at:'fridge',dur:1.1,ok:()=>G.coffee<=0,done(){G.coffee=30;G.boost=10;addChaos(-8);say(P,'Kaffee! Turbo!','#fde047');sfx('coffee');burst('star',P.x,P.y-14,10);}}]);
  },
};
function tapSock(s){
  go([{pos:()=>({x:s.x,y:s.y}),dur:.25,ok:()=>G.socks.includes(s),done(){G.socks=G.socks.filter(x=>x!==s);sfx('pick');burst('star',s.x,s.y-1,3);}}]);
}
function tapPuddle(p){
  go([{pos:()=>({x:clamp(p.x-p.r-1,3,L.W-3),y:p.y}),faceTo:()=>p,dur:.8,ok:()=>G.puddles.includes(p),
    done(){G.puddles=G.puddles.filter(x=>x!==p);sfx('pick');burst('star',p.x,p.y,5);G.score+=5;}}],{puddle:p});
}

// ---------- kids ----------
const nextGap=k=>(k===K?G.cfg.gapK:G.cfg.gapB)*(G.waveT>0?.5:1)+rand(0,4);
function mood(k,m,t){k.mood=m;k.moodT=t;}
function fulfil(k){
  const quick=k.req.left/k.req.total>.6;
  k.req=null;k.next=nextGap(k);G.helped++;addChaos(-4);mood(k,'love',1.6);G.score+=quick?20:10;
  burst('heart',k.x,k.y-9,7);sfx('ok');
  say(k,k===K?pick(['Danke!','Juhu!',cfg.avatar==='papa'?'Bester Papa!':'Beste Mama!','Hab dich lieb!']):pick(['Dada!','Hihi!','Brrrb!']));
}
function expire(k){
  k.req=null;k.next=nextGap(k);G.missed++;G.combo=0;addChaos(15);mood(k,'cry',2.6);
  say(k,k===K?'Nie hast du Zeit!!':'WÄÄÄÄH!','#fca5a5');sfx('cry');buzz(200);shake(.8);
}
function tapKid(k){
  if(k===B){if(B.state==='crawl')return chase();if(B.state!=='idle')return;}
  if(k===K){if(K.offer)return startHelp();if(K.helping)return say(K,'Ich mach schon!');}
  if(!k.req){burst('heart',k.x,k.y-9,2);return say(k,k===K?pick(['Hihi!','Hallo!']):'Dada!');}
  const r=k.req,steps=[],side=k.x<L.W/2?1:-1;
  if(r.via)steps.push({at:r.via,dur:.6,ok:()=>k.req===r});
  steps.push({pos:()=>({x:k.x+side*(k===K?6:5.5),y:k.y+.5}),faceTo:()=>k,dur:r.dur,care:true,ok:()=>k.req===r,done:()=>fulfil(k)});
  go(steps,{req:r});
}
function chase(){
  go([
    {pos:()=>({x:B.x,y:B.y+.4}),dur:.3,ok:()=>B.state==='crawl',done(){B.state='carried';sfx('pick');}},
    {pos:()=>({x:L.bHome.x-4,y:L.bHome.y}),dur:.2,ok:()=>B.state==='carried',
      done(){B.state='idle';B.x=L.bHome.x;B.y=L.bHome.y;B.face=-1;B.next=nextGap(B);G.helped++;G.score+=15;addChaos(-3);mood(B,'love',1.4);say(B,'Erwischt!');sfx('ok');burst('star',B.x,B.y-6,6);}},
  ],{chase:true});
}
function startMischief(){
  const o=[];
  if(!G.socks.length)o.push('hamper');
  if(M.state==='washing'&&!M.paused)o.push('machine','machine');
  if(G.rack.some(s=>s))o.push('rack');
  if(!o.length)return false;
  B.state='crawl';B.target=pick(o);sfx('uhoh');return true;
}
function mischief(t){
  const s=L.st[t];
  if(t==='machine'){
    if(M.state!=='washing'||M.paused)return say(B,'Hihi!');
    if(Math.random()<.5){M.paused=true;addChaos(6);say('machine','PAUSE gedrückt!','#fca5a5');}
    else{
      for(let i=0;i<3;i++)G.puddles.push({x:clamp(s.sx+rand(-7,12),5,L.W-5),y:s.sy+rand(0,8),r:rand(3,4),kind:'foam'});
      addChaos(6);say('machine','Schaumparty!','#fca5a5');burst('bubble',s.x,s.y-6,25);
    }
  }else if(t==='rack'){
    const i=G.rack.findIndex(x=>x);
    if(i<0)return say(B,'Hihi!');
    const c=G.rack[i].c;G.rack[i]=null;addChaos(8);say('rack','Wäsche runtergerissen!','#fca5a5');
    fly('shirt',{x:s.x,y:s.y-12},{x:L.st.hamper.x,y:L.st.hamper.y-11},.8,c,()=>{G.pile=Math.min(10,G.pile+1);G.pileB=1;});
  }else{
    if(G.socks.length)return say(B,'Hihi!');
    const a=L.area;
    for(let i=0;i<4;i++){
      const sock={x:rand(a[0],a[1]),y:rand(a[2],a[3]),rot:rand(-1,1),c:pick(COLORS),hid:true};
      G.socks.push(sock);
      fly('sock',{x:s.x,y:s.y-10},sock,.5+i*.08,sock.c,()=>{sock.hid=false;});
    }
    addChaos(5);say('hamper','Socken-Explosion!','#fca5a5');
  }
  sfx('bad');buzz(80);shake(.7);
}
function updKid(k,dt){
  if(k.moodT>0)k.moodT-=dt;
  if(k.req){
    const T=P.task,busy=T&&T.req===k.req&&!P.moving&&T.i===T.steps.length-1; // being helped right now
    if(!busy){k.req.left-=dt;if(k.req.left<=0)expire(k);}
    return;
  }
  if(k===B&&B.state!=='idle')return;
  if(k===K){
    if(K.helping)return;
    if(K.offer){K.offer.left-=dt;if(K.offer.left<=0)K.offer=null;return;}
  }
  k.next-=dt;
  if(k.next<=0){
    if(k===B&&Math.random()<G.cfg.mischief&&startMischief())return;
    const list=(k===K?KID_REQ:BABY_REQ).filter(r=>r!==k.last),d=pick(list),p=k===K?G.cfg.patK:G.cfg.patB;
    k.last=d;k.req=Object.assign({},d,{total:p,left:p});sfx('pop');
  }
}
function updBaby(dt){
  if(B.state==='carried'){B.x=P.x+P.face*3.4;B.y=P.y;B.face=P.face;}
  else if(B.state==='crawl'){
    if(P.task&&P.task.chase&&hyp(P,B)<3.5)return; // gotcha
    const s=L.st[B.target],t={x:s.sx+(B.target==='hamper'?2:0),y:s.sy-3};
    B.face=t.x>=B.x?1:-1;B.phase+=dt*9;
    if(moveTo(B,t,L.baby*dt)){mischief(B.target);B.state='return';B.next=nextGap(B);mood(B,'love',2);}
  }else if(B.state==='return'){
    B.face=L.bHome.x>=B.x?1:-1;B.phase+=dt*12;
    if(moveTo(B,L.bHome,L.baby*1.6*dt)){B.state='idle';B.face=-1;}
  }
}
// Emilia lends a hand: one pick-up-and-deliver job
function helperJob(){
  const wait=s=>(s.wait=true,s);
  if(M.state==='done'&&G.rack.some(s=>!s))return [STEP.unload(K),wait(STEP.hang(K))];
  if(G.rack.some(s=>s&&s.dry))return [STEP.fold(K),STEP.store(K)];
  if(M.state==='empty'&&G.pile>0&&!G.socks.length&&!(P.carry&&P.carry.k==='dirty'))return [STEP.take(K),wait(STEP.load(K))];
  return null;
}
function startHelp(){
  const j=helperJob();K.offer=null;
  if(!j)return say(K,'Och, nix zu tun!');
  const d=j[1].done;
  j[1].done=()=>{d();G.score+=20;say(K,'Geschafft!','#fde047');burst('star',K.x,K.y-12,8);};
  j.push({pos:()=>L.kHome,dur:0,done(){K.helping=false;K.face=1;K.next=nextGap(K);}});
  K.helping=true;setTask(K,j);say(K,'Ich helf dir!','#86efac');sfx('ok');
}
function updEvents(dt){
  const c=G.cfg,a=L.area,h=L.st.hamper;
  // the pile keeps growing
  G.pileT-=dt*(G.pile===0?4:1);
  if(G.pileT<=0){
    G.pileT=c.pileGap+rand(0,4);
    if(G.pile<10)fly('shirt',K.helping?{x:-3,y:L.wallY+12}:{x:K.x,y:K.y-8},{x:h.x,y:h.y-11},.9,pick(COLORS),()=>{G.pile=Math.min(10,G.pile+1);G.pileB=1;});
  }
  if(G.pile>=8)addChaos(1.2*dt);
  if(c.spills){
    G.spillT-=dt;
    if(G.spillT<=0){
      G.spillT=rand(16,26)*(G.waveT>0?.5:1);
      if(!K.helping&&G.puddles.filter(p=>p.kind==='juice').length<2){
        const t={x:rand(a[0],a[1]),y:rand(a[2],a[3])};
        fly('cup',{x:K.x,y:K.y-8},t,.7,'#fb923c',()=>{G.puddles.push({x:t.x,y:t.y,r:rand(3.4,4.4),kind:'juice'});addChaos(2);say(t,'Ups! Saft!','#fdba74');burst('drop',t.x,t.y,8);sfx('uhoh');});
      }
    }
  }
  if(c.helper&&!K.helping&&!K.offer){
    G.helpT-=dt;
    if(G.helpT<=0){
      if(!K.req&&helperJob()){K.offer={left:8};G.helpT=rand(22,32);sfx('pop');}
      else G.helpT=4;
    }
  }
  if(G.waveT>0)G.waveT-=dt;
  if(G.waveI<c.waves.length&&G.t>=c.waves[G.waveI]*DAYLEN){
    G.waveI++;G.waveT=12;G.banner={text:'CHAOS-WELLE!',t:2.2,c:'#fde047'};shake(1.2);sfx('wave');buzz(150);
    if(!K.req&&!K.helping){K.offer=null;K.next=0;}
    if(!B.req&&B.state==='idle')B.next=.7;
  }
}

// ---------- update ----------
function updMachine(dt){
  if(M.state==='washing'){
    if(M.paused)return;
    M.left-=dt;M.ang+=dt*(M.left<3?16:5);
    const s=L.st.machine;
    if(Math.random()<dt*(M.left<3?9:3))fx('bubble',s.x+rand(-6,6),s.y-17.5,{vx:rand(-2,2),vy:rand(-7,-3),life:rand(.7,1.3),size:rand(.4,1)});
    if(M.left<=0){M.state='done';M.musty=MUSTY;G.beep=0;say('machine','Fertig!','#86efac');burst('star',s.x,s.y-9,8);}
  }else if(M.state==='done'){
    M.musty-=dt;G.beep-=dt;
    if(G.beep<=0){sfx('beep');G.beep=6;}
    if(M.musty<=0){M.state='musty';addChaos(6);say('machine','Zu lange nass – müffelt!','#fca5a5');sfx('bad');}
  }
}
function updRack(dt){
  const r=L.st.rack;
  G.rack.forEach((s,i)=>{
    if(!s)return;
    if(s.sw>0)s.sw-=dt;
    if(!s.dry){
      s.left-=dt;
      if(Math.random()<dt*2.5)fx('drop',r.x+(i-1)*5.6+rand(-1.5,1.5),r.y-10.5,{g:30,life:.55,size:.45});
      if(s.left<=0){s.dry=true;say({x:r.x+(i-1)*5.6,y:r.y+2,who:'r'},'Trocken!','#fde047');sfx('pop');burst('star',r.x+(i-1)*5.6,r.y-13,5);}
    }else if(Math.random()<dt*1.5)fx('star',r.x+(i-1)*5.6+rand(-2,2),r.y-13+rand(-2,2),{life:.5,size:rand(.5,.9),vr:3});
  });
}
function updFx(dt){
  now+=dt;
  for(const p of G.parts){p.age+=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;}
  G.parts=G.parts.filter(p=>p.age<p.life);
  for(const f of G.flyers){f.t+=dt;if(f.t>=f.dur&&!f.fin){f.fin=true;f.done&&f.done();}}
  G.flyers=G.flyers.filter(f=>!f.fin);
  if(G.shake>0)G.shake=Math.max(0,G.shake-dt*2.5);
  if(G.pileB>0)G.pileB=Math.max(0,G.pileB-dt*3);
  if(G.wardOpen>0)G.wardOpen=Math.max(0,G.wardOpen-dt*.9);
  if(G.banner){G.banner.t-=dt;if(G.banner.t<=0)G.banner=null;}
  if(P.joy>0)P.joy-=dt;
}
function update(dt){
  G.t+=dt;
  if(G.coffee>0)G.coffee-=dt;
  if(G.boost>0){G.boost-=dt;if(P.moving&&Math.random()<dt*20)fx('star',P.x-P.face*2,P.y-rand(2,12),{life:.3,size:.6});}
  G.chaos=Math.max(0,G.chaos-.35*dt);
  updActor(P,dt);updActor(K,dt);updMachine(dt);updRack(dt);
  updKid(K,dt);updKid(B,dt);updBaby(dt);updEvents(dt);
  for(const k of[K,B])if(k.moodT>0&&k.mood==='cry'&&Math.random()<dt*14)burst('drop',k.x,k.y-(k===K?9:5),1);
  if(G.chaos>=100)return end('melt');
  if(G.t>=DAYLEN)end(G.loads>=G.cfg.goal?'win':'short');
}
function nextHint(){
  if(M.state==='musty'||(M.state==='washing'&&M.paused))return 'machine';
  const c=P.carry&&P.carry.k;
  if(c==='dirty')return M.state==='empty'?'machine':null;
  if(c==='wet')return G.rack.some(s=>!s)?'rack':null;
  if(c==='clean')return 'wardrobe';
  if(M.state==='done'&&G.rack.some(s=>!s))return 'machine';
  if(G.rack.some(s=>s&&s.dry))return 'rack';
  if(M.state==='empty'&&!G.socks.length&&G.pile>0)return 'hamper';
  return null;
}

// ---------- canvas helpers ----------
const cv=$('#cv'),ctx=cv.getContext('2d');
let KS=8; // device px per u
function rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function circ(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,TAU);}
function ell(x,y,rx,ry,rot){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot||0,0,TAU);}
function line(x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function fill(c){ctx.fillStyle=c;ctx.fill();}
function stroke(c,w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
// lazy image loader for art files: returns the Image once it has loaded, else null
const IMG={};
function img(src){let i=IMG[src];if(!i){i=IMG[src]=new Image();i.src=src;}return i.complete&&i.naturalWidth?i:null;}
const FONT='"Baloo 2","Segoe UI",system-ui,sans-serif';
function txtW(s,size){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.font='800 '+(size*KS)+'px '+FONT;const w=ctx.measureText(s).width/KS;ctx.restore();return w;}
function txt(s,x,y,size,color,o){
  o=o||{};ctx.save();ctx.translate(x,y);if(o.rot)ctx.rotate(o.rot);if(o.sc)ctx.scale(o.sc,o.sc);ctx.scale(1/KS,1/KS);
  ctx.font='800 '+(size*KS)+'px '+(o.mono?'ui-monospace,Consolas,monospace':FONT);ctx.textAlign=o.align||'center';ctx.textBaseline='middle';
  if(o.stroke){ctx.lineWidth=size*KS*.3;ctx.lineJoin='round';ctx.strokeStyle=o.stroke;ctx.strokeText(s,0,0);}
  ctx.fillStyle=color;ctx.fillText(s,0,0);ctx.restore();
}
function heart(x,y,s){ctx.beginPath();ctx.moveTo(x,y+s*.45);ctx.bezierCurveTo(x-s*1.2,y-s*.3,x-s*.55,y-s*1.05,x,y-s*.4);ctx.bezierCurveTo(x+s*.55,y-s*1.05,x+s*1.2,y-s*.3,x,y+s*.45);ctx.closePath();}
function star(x,y,r,rot){ctx.beginPath();for(let i=0;i<8;i++){const a=i*PI/4+(rot||0),q=i%2?r*.38:r;ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}ctx.closePath();}
function kidMood(k){
  if(k.moodT>0)return k.mood;
  if(k===B&&B.state==='crawl')return 'evil';
  if(k.req)return k.req.left/k.req.total<.3?'cry':'yell';
  return 'happy';
}
function draw(){
  ctx.setTransform(KS,0,0,KS,0,0);
  ctx.save();
  if(G.shake>0)ctx.translate(Math.sin(now*70)*G.shake*.6,Math.cos(now*63)*G.shake*.45);
  drawRoom();
  for(const p of G.puddles)drawPuddle(p);
  const list=[];
  const D={fridge:drawFridge,hamper:drawHamper,machine:drawMachine,rack:drawRack,wardrobe:drawWardrobe};
  for(const n in L.st)list.push({y:L.st[n].y,f:()=>D[n](L.st[n])});
  for(const s of G.socks)if(!s.hid)list.push({y:s.y,f:()=>{ell(s.x,s.y+1.2,1.8,.45);fill('rgba(0,0,0,.14)');sockShape(s.x,s.y-.8+Math.sin(now*4+s.x)*.15,s.rot,s.c);}});
  const stress=G.chaos/100,T=P.task;
  list.push({y:P.y,f:()=>drawPerson(P,LOOK[cfg.avatar]||LOOK.mama,{mood:P.stun>0||stress>.45?'stress':P.joy>0?'love':'happy',act:T&&!P.moving,frizz:stress>.65,sweat:stress>.35||G.boost>0,hop:P.joy>0?Math.abs(Math.sin(now*12))*1.2:0})});
  list.push({y:K.y,f:()=>drawPerson(K,LOOK.emilia,{mood:kidMood(K),wave:!!K.req||!!K.offer,act:K.task&&!K.moving,hop:K.req||K.offer?Math.abs(Math.sin(now*9))*(K.req&&K.req.left/K.req.total<.3?1.4:.7):K.moodT>0&&K.mood==='love'?Math.abs(Math.sin(now*10)):0})});
  list.push({y:B.state==='carried'?P.y+.1:B.y,f:()=>drawBaby(B,kidMood(B))});
  list.sort((a,b)=>a.y-b.y);
  for(const e of list)e.f();
  // progress ring over whoever is busy
  for(const a of[P,K]){const t=a.task;if(t&&!a.moving&&t.steps[t.i].dur>0){const s=a===P?(LOOK[cfg.avatar]||LOOK.mama).s:LOOK.emilia.s,x=a.x,y=a.y-13.5*s;
    circ(x,y,1.7);fill('rgba(0,0,0,.45)');ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,1.7,-PI/2,-PI/2+TAU*clamp(t.p/t.steps[t.i].dur,0,1));ctx.closePath();fill('#4ade80');}}
  drawFlyers();
  // evening tint
  const f=G.idle?0:G.t/DAYLEN;
  if(f>.55){ctx.fillStyle='rgba(50,40,120,'+(.24*Math.min(1,(f-.55)/.4))+')';ctx.fillRect(-2,-2,L.W+4,L.H+4);}
  drawParts();drawBubbles();drawHint();
  ctx.restore();
  drawOverlay();
}
const hudCache={};
function setText(id,v){if(hudCache[id]!==v){hudCache[id]=v;$(id).textContent=v;}}
function drawHud(){
  const mins=Math.min(180,Math.floor(G.t/DAYLEN*180));
  setText('#dayChip',DAYN[(G.n-1)%7].slice(0,2)+(G.n>7?' '+G.n:''));
  setText('#clock',(16+Math.floor(mins/60))+':'+String(mins%60).padStart(2,'0'));
  setText('#loads',G.loads+'/'+G.cfg.goal);
  setText('#score',String(G.score));
  setText('#face',G.chaos<30?'😌':G.chaos<60?'😬':G.chaos<85?'😵‍💫':'🤯');
  const bar=$('#chaosBar');bar.style.width=G.chaos+'%';bar.style.background='hsl('+(120-1.2*G.chaos)+' 80% 55%)';
}

// ---------- input ----------
function tap(x,y){
  if(!live())return;
  fx('ring',x,y,{life:.35});sfx('tap');
  for(const k of[B,K]){
    if(k===B&&B.state==='carried')continue;
    const b=k.bub;
    if(Math.hypot(k.x-x,k.y-5-y)<6.5||(b&&x>=b.x-1&&x<=b.x+b.w+1&&y>=b.y-1&&y<=b.y+b.h+1))return tapKid(k);
  }
  for(const s of G.socks)if(!s.hid&&Math.hypot(s.x-x,s.y-y)<4)return tapSock(s);
  for(const p of G.puddles)if(Math.hypot(p.x-x,(p.y-y)*1.6)<p.r+1.5)return tapPuddle(p);
  let best=null,bd=1e9;
  for(const n in L.st){
    const s=L.st[n],w=SIZE[n][0]/2+1.5,h=SIZE[n][1]+(n==='hamper'?8:n==='fridge'?5:3);
    if(x>=s.x-w&&x<=s.x+w&&y>=s.y-h&&y<=s.y+3){const d=Math.hypot(s.x-x,s.y-SIZE[n][1]/2-y);if(d<bd){bd=d;best=n;}}
  }
  if(best)return TAP[best]();
  if(y>L.wallY+4)go([{pos:()=>({x:clamp(x,3,L.W-3),y:clamp(y,L.wallY+5,L.H-2)}),dur:0}]);
}
cv.addEventListener('pointerdown',e=>{
  const r=cv.getBoundingClientRect();
  tap((e.clientX-r.left)/r.width*L.W,(e.clientY-r.top)/r.height*L.H);
  e.preventDefault();
});

// ---------- flow ----------
function showOnly(id){for(const o of['#start','#intro','#paused','#end'])$(o).classList.toggle('on',o===id);}
function intro(n){
  const wk=Math.floor((n-1)/7);
  $('#inDay').textContent='Tag '+n+(wk?' · Woche '+(wk+1):'');
  $('#inName').textContent=DAYN[(n-1)%7];
  $('#inText').textContent=n<=7?INTRO[n-1]:'Endlos-Modus. Alles wie gehabt, nur schneller.';
  $('#inGoal').textContent='Ziel: '+GOALS[Math.min(n,GOALS.length)-1]+' Ladungen bis 19:00';
  $('#inGo').dataset.n=n;
  showOnly('#intro');
}
function begin(n){
  try{const A=window.AudioContext||window.webkitAudioContext;if(A&&!AC)AC=new A();if(AC&&AC.state==='suspended')AC.resume();}catch(e){}
  applyLayout();newDay(n);showOnly(null);muStep=0;
}
function end(why){
  G.over=true;P.task=null;K.task=null;
  const win=why==='win',extra=G.loads-G.cfg.goal,stars=win?Math.min(3,1+extra):0;
  if(win){G.score+=Math.round(100-G.chaos);cfg.day=Math.max(cfg.day,G.n+1);}
  const best=cfg.best[G.n]||0,isBest=win&&G.score>best;
  if(isBest)cfg.best[G.n]=G.score;
  save();
  $('#endDay').textContent=DAYN[(G.n-1)%7]+' · Tag '+G.n;
  $('#endTitle').textContent=win?(G.n%7===0?'Woche geschafft!':'Gute Nacht!'):why==='melt'?'Totaler Zusammenbruch!':'Bettzeit …';
  $('#endStars').textContent='⭐'.repeat(stars)+'☆'.repeat(3-stars);
  $('#endText').textContent=why==='melt'?'Alle weinen. Du auch. Heute gibt es Pizza.'
    :why==='short'?'Nur '+G.loads+' von '+G.cfg.goal+' Ladungen. Der Wäscheberg bleibt über Nacht.'
    :stars===3?'Wäsche-Legende. Der Korb ist fast elf Minuten lang leer.'
    :stars===2?'Starker Tag! Die Kinder leben und die meisten Socken haben einen Partner.'
    :'Geschafft. Knapp, aber geschafft.';
  $('#eLoads').textContent=G.loads+'/'+G.cfg.goal;$('#eHelped').textContent=G.helped;$('#eMissed').textContent=G.missed;$('#eScore').textContent=G.score;
  $('#eBest').textContent=isBest?'Neuer Rekord für diesen Tag!':best?'Rekord: '+best:'';
  $('#endGo').textContent=win?'Weiter: '+DAYN[G.n%7]:'Nochmal versuchen';
  $('#endGo').dataset.n=win?G.n+1:G.n;$('#endGo').dataset.retry=win?'':'1';
  $('#endRetry').style.display=win?'':'none';
  showOnly('#end');
  sfx(win?'win':'cry');if(win)burst('conf',L.W/2,L.H*.4,40);
}
function setPaused(p){
  if(!G||G.idle||G.over)return;
  G.paused=p;$('#paused').classList.toggle('on',p);
}
function markAvatar(){$('#ppMama').classList.toggle('sel',cfg.avatar==='mama');$('#ppPapa').classList.toggle('sel',cfg.avatar==='papa');}
function refreshStart(){
  $('#go').textContent=cfg.day>1?'Weiter: '+DAYN[(cfg.day-1)%7]:'Los geht\'s';
  $('#reset').style.display=cfg.day>1?'':'none';
  markAvatar();
}
$('#ppMama').addEventListener('click',()=>{cfg.avatar='mama';save();markAvatar();});
$('#ppPapa').addEventListener('click',()=>{cfg.avatar='papa';save();markAvatar();});
$('#go').addEventListener('click',()=>intro(cfg.day));
$('#reset').addEventListener('click',()=>{cfg.day=1;save();refreshStart();});
$('#inGo').addEventListener('click',()=>begin(+$('#inGo').dataset.n));
$('#endGo').addEventListener('click',()=>{const n=+$('#endGo').dataset.n;if($('#endGo').dataset.retry)begin(n);else intro(n);});
$('#endRetry').addEventListener('click',()=>begin(G.n));
$('#resume').addEventListener('click',()=>setPaused(false));
$('#pause').addEventListener('click',()=>setPaused(!G.paused));
$('#mute').addEventListener('click',()=>{cfg.muted=!cfg.muted;save();$('#mute').textContent=cfg.muted?'🔇':'🔊';});
document.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='KeyP'){e.preventDefault();setPaused(!G.paused);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&live())setPaused(true);});
$('#mute').textContent=cfg.muted?'🔇':'🔊';

// ---------- layout & loop ----------
const elApp=$('#app'),elStage=$('#stage'),elHud=$('#hud');
function fit(){ // biggest stage that fits under the HUD
  const aw=elApp.clientWidth||800,ah=(elApp.clientHeight||700)-52;
  const w=Math.max(200,Math.floor(Math.min(aw,ah*L.W/L.H))),h=Math.floor(w*L.H/L.W),dpr=Math.min(3,window.devicePixelRatio||1);
  elStage.style.width=w+'px';elStage.style.height=h+'px';elHud.style.maxWidth=Math.max(300,w)+'px';
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);KS=cv.width/L.W;
  if(G&&typeof drawOverlay==='function')draw(); // resizing clears the canvas; repaint at once
}
function applyLayout(){ // phones held upright get the tall room
  L=window.innerHeight>window.innerWidth*1.1?LAYOUTS.port:LAYOUTS.land;
  fit();
}
window.addEventListener('resize',()=>{if(!G||G.idle||G.over){const o=L;applyLayout();if(o!==L)newDay(G?G.n:cfg.day,true);}else fit();});
if(window.ResizeObserver)new ResizeObserver(fit).observe(elApp);
applyLayout();newDay(cfg.day,true);refreshStart();

let last=0;
function frame(ts){
  requestAnimationFrame(frame);
  if(typeof drawOverlay!=='function')return; // art scripts still loading
  const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(!G.paused){if(live())update(dt);updFx(dt);}
  musicTick();
  draw();drawHud();
}
requestAnimationFrame(frame);

// installable app: the service worker makes it work offline (only on a real web address)
try{if(/^https?:/.test(location.protocol||'')&&navigator.serviceWorker)navigator.serviceWorker.register('sw.js').catch(()=>{});}catch(e){}

// dev hooks: ?demo=<day> jumps into a busy scene, window.__game is used by the bot test
window.__game={get G(){return G},update,updFx,draw,begin,tap,tapKid,tapSock,tapPuddle,TAP,nextHint,get L(){return L}};
const dm=/[?&]demo=(\d+)/.exec(location.search||'');
if(dm){
  begin(+dm[1]);G.t=DAYLEN*.5;G.chaos=48;G.loads=1;G.score=230;G.pile=6;
  M.state='washing';M.left=6;M.load={k:'dirty',c:COLORS[1]};G.rack[0]={left:5,dry:false,c:COLORS[0],sw:0};G.rack[2]={left:0,dry:true,c:COLORS[3],sw:0};
  P.carry={k:'wet',c:COLORS[4]};K.req=Object.assign({},KID_REQ[2],{total:10,left:6});B.state='crawl';B.target='machine';B.x=lerp(B.x,L.st.machine.sx,.5);B.y=lerp(B.y,L.st.machine.sy,.5);
  G.puddles.push({x:L.area[0]+6,y:L.area[3],r:4,kind:'juice'});G.socks.push({x:L.area[1]-4,y:L.area[2]+3,rot:.4,c:COLORS[5]});
  TAP.rack();for(let i=0;i<20;i++){update(.03);updFx(.03);}
}
