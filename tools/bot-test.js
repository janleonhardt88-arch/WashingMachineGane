const fs=require('fs');
// Headless bot test: plays every day 8 times with stubbed DOM/canvas. Prints loads/goal/missed per run.
// Usage: node tools/bot-test.js   (run from the repo root; any exception = broken game)
const path=require('path'),root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const inline=html.match(/<script>([\s\S]*?)<\/script>/);
const code=inline?inline[1]:[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(root,m[1]),'utf8').replace("'use strict';",'')).join(';');
const noop=new Proxy(function(){},{get:(t,k)=>k==='measureText'?()=>({width:40}):(k==='createLinearGradient'?()=>({addColorStop(){}}):noop),set:()=>true,apply:()=>undefined});
class El{constructor(){this.style={setProperty(){}};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.dataset={};this.textContent='';this.clientWidth=390;this.clientHeight=800;this.h={}}
 addEventListener(t,f){this.h[t]=f} getContext(){return noop} getBoundingClientRect(){return{left:0,top:0,width:390,height:650}} }
function run(port,day,skill){
  const q={},doc={querySelector:s=>q[s]??=new El,addEventListener(){},hidden:false};
  const win={innerWidth:port?390:1200,innerHeight:port?800:700,addEventListener(){},devicePixelRatio:1};
  new Function('document','window','localStorage','requestAnimationFrame','navigator','location','Image',"'use strict';"+code)(doc,win,{getItem:()=>null,setItem(){}},()=>{},{},{search:''},function(){});
  const g=win.__game;g.begin(day);
  const G=g.G;let t=0,think=0;
  while(!G.over&&t<130){
    const P=G.P,K=G.K,B=G.B;
    think-=1/30;
    if(think<=0){ // skill = reaction delay in seconds
      const kidTask=P.task&&(P.task.req||P.task.chase);
      const urgent=[K,B].find(k=>k.req&&!(P.task&&P.task.req===k.req)&&(!P.task||k.req.left/k.req.total<.55));
      let acted=true;
      if(B.state==='crawl'&&!(P.task&&P.task.chase))g.tapKid(B);
      else if(K.offer)g.tapKid(K);
      else if(urgent&&!kidTask)g.tapKid(urgent);
      else if(!P.task){
        const s=G.socks.find(s=>!s.hid);
        if(s)g.tapSock(s);else if(G.puddles.length)g.tapPuddle(G.puddles[0]);
        else{const h=g.nextHint();const c=P.carry&&P.carry.k;if(h)g.TAP[h]();else if((c==='dirty'&&G.machine.state!=='empty'&&G.machine.state!=='washing')||(c==='wet'&&G.rack.every(x=>x&&x.dry)))g.TAP.hamper();else if(G.coffee<=0&&G.chaos>30)g.TAP.fridge();else acted=false;}
      }else acted=false;
      if(acted)think=skill;
    }
    g.update(1/30);g.updFx(1/30);g.draw();t+=1/30;
  }
  return `${port?'port':'land'} day${day} skill${skill}: loads ${G.loads}/${G.cfg.goal} helped ${G.helped} missed ${G.missed} chaos ${Math.round(G.chaos)} t ${Math.round(G.t)} score ${G.score}`;
}
for(const d of [1,2,3,4,5,6,7,9]){let o=[];for(let i=0;i<8;i++)o.push(run(i%2,d,i<4?0.3:1).match(/loads (\d+)\/(\d+).*missed (\d+)/).slice(1,4).join('/'));console.log('day'+d,o.join('  '));}
