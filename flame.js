/* شعلة الأيام: تظهر بعد تسجيل الفجر وبعد إتمام مهمة اليوم في التحديات */
const showFlame = (function () {

const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), seg=(t,a,b)=>cl((t-a)/(b-a));
const out=x=>1-Math.pow(1-x,3), back=x=>1+2.7*Math.pow(x-1,3)+1.7*Math.pow(x-1,2), mix=(a,b,k)=>a+(b-a)*k;
// شكل الشعلة: قاعدة دائرية ولسانان، القمة تتمايل
function flame(w,tip){return `M ${tip} -88 C ${tip*.4+14} -58 48 -40 50 2 C 52 38 28 60 0 60 C -28 60 -52 38 -50 4 C -49 -18 -40 -32 -30 -44 C -28 -30 -22 -22 -14 -20 C -20 -46 ${tip*.5-14} -68 ${tip} -88 Z`}
const star=(x,y,r)=>{let p='';for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,q=i%2?r*.55:r;p+=(x+q*Math.cos(a)).toFixed(1)+','+(y+q*Math.sin(a)).toFixed(1)+' '}return p};
const DAYS=['سبت','أحد','إثن','ثلا','أرب','خمي','جمعة'];
const ar=n=>n.toLocaleString('ar-EG',{useGrouping:false});
let o={n:1,done:[true,false,false,false,false,false,false],today:0,label:'',title:'',sub:''},shown='';

let s,g,SC=1.5,O;
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const sprites={};
function glow(x,y,r,col,al){if(r<=0||al<=0)return;let p=sprites[col];
  if(!p){p=sprites[col]=document.createElement('canvas');p.width=p.height=128;const c=p.getContext('2d'),q=c.createRadialGradient(64,64,0,64,64,64);
    q.addColorStop(0,`rgba(${col},1)`);q.addColorStop(.35,`rgba(${col},.45)`);q.addColorStop(1,`rgba(${col},0)`);c.fillStyle=q;c.fillRect(0,0,128,128);}
  g.globalAlpha=Math.min(1,al);g.drawImage(p,x-r,y-r,r*2,r*2);g.globalAlpha=1;}
// لسان لهب بحواف متموجة تصعد من الأسفل للأعلى
function tongue(x,y,W,H,t,seed,stops,blur,shadow){
  if(H<2||W<2)return; const N=36,L=[],R=[];
  for(let i=0;i<=N;i++){const u=i/N;
    const w=W*Math.pow(1-u,.95)*Math.min(1,Math.sqrt(u*3.2+.22));
    const sway=Math.pow(u,1.5)*(Math.sin(t*7.5-u*5+seed)*W*.24+Math.sin(t*13-u*11+seed*2)*W*.12);
    const e=side=>1+u*(.3*Math.sin(u*14-t*17+seed+side*2.1)+.17*Math.sin(u*27-t*29+side*4+seed));
    L.push([x+sway-w*e(0),y-u*H]); R.push([x+sway+w*e(1),y-u*H]);}
  const q=g.createLinearGradient(0,y+W*.6,0,y-H); stops.forEach(([o,c])=>q.addColorStop(o,c));
  g.beginPath(); g.moveTo(L[0][0],L[0][1]); L.forEach(p=>g.lineTo(p[0],p[1])); for(let i=N;i>=0;i--)g.lineTo(R[i][0],R[i][1]);
  g.bezierCurveTo(R[0][0]-W*.05,y+W*.72,L[0][0]+W*.05,y+W*.72,L[0][0],L[0][1]); g.closePath();
  if(blur){g.strokeStyle=shadow;g.lineJoin='round';g.globalAlpha=.16;g.lineWidth=blur*.6;g.stroke();g.globalAlpha=1;} g.fillStyle=q; g.fill();
}
function spark(x,y,vx,vy,r,al){ // شرارة بذيل
  if(al<=0)return; g.strokeStyle=`rgba(255,190,70,${al*.55})`; g.lineWidth=r*1.1; g.lineCap='round';
  g.beginPath(); g.moveTo(x,y); g.lineTo(x-vx,y-vy); g.stroke(); glow(x,y,r*4,'255,170,40',al*.7); g.fillStyle=`rgba(255,248,210,${al})`; g.beginPath(); g.arc(x,y,r*.8,0,7); g.fill();
}
function fire(t){
  g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-over'; g.fillStyle='#030f0d'; g.fillRect(0,0,g.canvas.width,g.canvas.height);
  g.setTransform(SC,0,0,SC,O[0],O[1]);
  let q=g.createRadialGradient(180,210,0,180,210,480); q.addColorStop(0,'#0c453d'); q.addColorStop(1,'#030f0d'); g.fillStyle=q; g.fillRect(-O[0]/SC,-O[1]/SC,g.canvas.width/SC,g.canvas.height/SC);
  const X=180, BASE=238;
  if(t<1.45) // الشعلة المطفأة
    tongue(X,BASE,56,170,0,1,[[0,'#2c453f'],[1,'#3f5a54']]), tongue(X,BASE+8,28,78,0,3,[[0,'#1f342f'],[1,'#27403a']]);
  g.globalCompositeOperation='lighter';
  // الصعود: جمرة تنطلق من أسفل الشاشة وتترك ذيلاً من نار
  const up=u=>600-(600-BASE)*(u*u*(3-2*u)), side=u=>X+Math.sin(u*9)*22*(1-u);
  if(t>.45&&t<1.75){
    const u=seg(t,.7,1.45), born=seg(t,.45,.7);
    for(let i=34;i>=0;i--){const v=u-i*.011; if(v<0)continue; const f=(1-i/35)*(t<1.45?1:1-seg(t,1.45,1.75));
      glow(side(v)+Math.sin(i*1.7+t*30)*i*.22,up(v)+i*1.2,26*f+4,i<8?'255,210,90':i<20?'255,130,20':'230,60,10',.34*f);}
    if(t<1.45){glow(side(u),up(u),52*born+Math.sin(t*40)*4,'255,140,20',.8); glow(side(u),up(u),22*born,'255,240,190',1);
      for(let i=0;i<34;i++){const p=(t*2.2+rnd(i))%1, v=Math.max(0,u-p*.22);
        spark(side(v)+(rnd(i+50)-.5)*(14+p*90),up(v)+p*46,(rnd(i+50)-.5)*9,8+p*10,1+rnd(i+9)*1.8,(1-p)*born);}}
  }
  if(t<1.45){g.globalCompositeOperation='source-over';return;}
  const age=t-1.45, grow=age<.35? out(age/.35)*1.42 : mix(1.42,1,back(seg(age,.35,.95))), wide=out(seg(age,0,.4));
  const fl=1+.05*Math.sin(t*23)+.035*Math.sin(t*37);
  // هالة وأشعة لامعة
  glow(X,BASE-50,215*wide*fl,'255,150,30',.36); glow(X,BASE-40,115*wide,'255,190,60',.4);
  for(let i=0;i<14;i++){const a=i*Math.PI/7+t*.25, len=(120+55*rnd(i))*wide*(1+.15*Math.sin(t*3+i));
    const r=g.createLinearGradient(X,BASE-55,X+Math.cos(a)*len,BASE-55+Math.sin(a)*len); r.addColorStop(0,'rgba(255,205,100,.2)'); r.addColorStop(1,'rgba(255,205,100,0)');
    g.fillStyle=r; g.beginPath(); g.moveTo(X,BASE-55); g.lineTo(X+Math.cos(a-.07)*len,BASE-55+Math.sin(a-.07)*len); g.lineTo(X+Math.cos(a+.07)*len,BASE-55+Math.sin(a+.07)*len); g.fill();}
  // نار متصاعدة حول الجسم
  for(let i=0;i<60;i++){const p=(t*(.9+rnd(i)*.8)+rnd(i+7))%1, x=X+(rnd(i+3)-.5)*104*(1-p*.75)*wide+Math.sin(t*5+i+p*6)*9*p;
    glow(x,BASE+14-p*(150+rnd(i+11)*80)*grow,(1-p)*(16+rnd(i+5)*12)*wide+1,p<.3?'255,170,40':p<.65?'255,100,10':'200,40,10',.2*(1-p));}
  g.globalCompositeOperation='source-over';
  const k=wide, H=grow*fl;
  // ألسنة جانبية
  tongue(X-27*k,BASE+8,25*k,(112+14*Math.sin(t*11))*H,t,4,[[0,'#d93a08'],[.6,'#ff7a12'],[1,'rgba(255,120,20,.15)']],14,'rgba(255,90,0,.8)');
  tongue(X+29*k,BASE+10,23*k,(96+16*Math.sin(t*9+2))*H,t,9,[[0,'#d93a08'],[.6,'#ff7a12'],[1,'rgba(255,120,20,.15)']],14,'rgba(255,90,0,.8)');
  tongue(X,BASE,58*k,178*H,t,1,[[0,'#c9300a'],[.3,'#f4560c'],[.7,'#ff8f17'],[1,'rgba(255,150,30,.25)']],30,'rgba(255,110,0,.9)');
  tongue(X-4*k,BASE+7,43*k,134*H,t*1.15,2.6,[[0,'#ff7a0d'],[.45,'#ffab1f'],[1,'rgba(255,205,60,.5)']],16,'rgba(255,170,30,.9)');
  tongue(X+3*k,BASE+12,29*k,96*H,t*1.3,5.2,[[0,'#ffc22e'],[.5,'#ffe066'],[1,'rgba(255,240,150,.55)']],14,'rgba(255,220,90,.9)');
  tongue(X,BASE+15,17*k,56*H,t*1.5,7,[[0,'#ffffff'],[.6,'#fff6c4'],[1,'rgba(255,240,170,.3)']],18,'#fff3bd');
  g.globalCompositeOperation='lighter';
  glow(X,BASE+27,26*k,'70,150,255',.45); glow(X,BASE+4,34*k*fl,'255,255,225',.55);
  // ألسنة صغيرة تنفصل وتطير للأعلى
  for(let i=0;i<5;i++){const p=(t*1.25+i*.21)%1; if(age>.4)tongue(X+(rnd(i+20)-.5)*60+Math.sin(t*4+i)*8,BASE-105-p*80,9*(1-p),30*(1-p),t,i*3,[[0,`rgba(255,150,30,${.8*(1-p)})`],[1,'rgba(255,90,10,0)']]);}
  // جمر وشرار صاعد
  for(let i=0;i<40;i++){const p=(t*(.35+rnd(i+1)*.45)+rnd(i+30))%1, amp=14+rnd(i+2)*26;
    const x=X+(rnd(i+4)-.5)*110*(1+p*.6)+Math.sin(p*7+i+t*2)*amp*p, y=BASE-30-p*(190+rnd(i+6)*90);
    spark(x,y,Math.cos(p*7+i+t*2)*3,-(5+rnd(i)*8),.5+rnd(i+8)*1.3,Math.sin(Math.PI*p)*seg(age,.1,.5)*(.6+.4*Math.sin(t*20+i)));}
  // ومضة وحلقة وانفجار شرار لحظة الاشتعال
  if(age<1){const e=out(age);
    glow(X,BASE-30,60+e*230,'255,235,170',.85*Math.pow(1-age,3));
    [[175,9,1],[125,4,.75]].forEach(([R,w,sp])=>{const a2=seg(age,0,sp); if(a2<1){g.strokeStyle=`rgba(255,214,120,${1-a2})`;g.lineWidth=w*(1-a2);g.beginPath();g.arc(X,BASE-40,20+out(a2)*R,0,7);g.stroke();g.globalAlpha=.22;g.lineWidth*=3;g.stroke();g.globalAlpha=1;}});
    for(let i=0;i<70;i++){const a=i*2.39996, d=e*(50+rnd(i+60)*150), vx=Math.cos(a)*d, vy=Math.sin(a)*d;
      spark(X+vx,BASE-40+vy+age*age*90,vx*.13,vy*.13+age*9,1+rnd(i)*2.2,1-age);}
    for(let i=0;i<10;i++){const a=i*.628+.3, d=40+e*90, sx=X+Math.cos(a)*d, sy=BASE-45+Math.sin(a)*d, r=(1-age)*(7+i%3*3);
      g.fillStyle=`rgba(255,252,225,${1-age})`; g.beginPath(); g.moveTo(sx,sy-r); g.quadraticCurveTo(sx,sy,sx+r,sy); g.quadraticCurveTo(sx,sy,sx,sy+r); g.quadraticCurveTo(sx,sy,sx-r,sy); g.quadraticCurveTo(sx,sy,sx,sy-r); g.fill();}
  }
  g.globalCompositeOperation='source-over';
  g.fillStyle='#0f8f82'; g.strokeStyle='#fff'; g.lineWidth=1.4; g.beginPath();
  star(X,BASE+8,(10+Math.sin(t*6))*k).trim().split(' ').forEach((p,i)=>{const [a,b]=p.split(',');g[i?'lineTo':'moveTo'](+a,+b)}); g.closePath(); g.fill(); g.stroke();
}
function render(t){
 let h=`<defs><radialGradient id="fl-bg" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#0d4a41"/><stop offset="1" stop-color="#041713"/></radialGradient>
 <linearGradient id="fl-o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd86b"/><stop offset=".55" stop-color="#ff9a1f"/><stop offset="1" stop-color="#e8530e"/></linearGradient>
 <linearGradient id="fl-i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#ffd24d"/></linearGradient>
 <radialGradient id="fl-gl"><stop offset="0" stop-color="#ffb52e" stop-opacity=".75"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient></defs>`;
 const lit=t>=1.45; fire(t);
 // العدد
 const flip=seg(t,1.75,2.15);
 const pop=1+.35*Math.sin(Math.PI*seg(t,1.95,2.35));
 h+=`<clipPath id="fl-nc"><rect x="60" y="282" width="240" height="92"/></clipPath><g clip-path="url(#fl-nc)" font-size="78" font-weight="900" text-anchor="middle">
  <text x="180" y="${356-out(flip)*92}" fill="${lit?'#ffc23d':'#3b5650'}">${ar(o.n-1)}</text></g>
  <g transform="translate(180 330) scale(${pop}) translate(-180 -330)" font-size="78" font-weight="900" text-anchor="middle"><g clip-path="url(#fl-nc)"><text x="180" y="${448-out(flip)*92}" fill="#ffc23d">${ar(o.n)}</text></g></g>
  <text x="180" y="404" text-anchor="middle" font-size="22" font-weight="800" fill="${lit?'#ffd86b':'#3b5650'}">${o.label}</text>`;
 // أيام الأسبوع
 const w=out(seg(t,2.4,2.9));
 if(w>0){h+=`<g opacity="${w}" transform="translate(0 ${(1-w)*24})">`;
  const i0=o.today; let from=i0; while(from>0&&o.done[from-1]) from--;
  const done=out(seg(t,3.25,3.65)), cells=i0-from+done;
  if(cells>0) h+=`<rect x="${330-from*42-cells*42}" y="454" width="${cells*42}" height="34" rx="17" fill="#ff9a1f" opacity=".35"/>`;
  DAYS.forEach((d,i)=>{const x=313-i*42, now=i===i0, on=now?t>=3.3:o.done[i], k=now?back(seg(t,3.3,3.7)):1;
   h+=`<text x="${x}" y="444" text-anchor="middle" font-size="12" fill="${now?'#ffd86b':'#8fb9ae'}">${d}</text><circle cx="${x}" cy="471" r="14" fill="#17403a"/>`;
   if(on) h+=`<g transform="translate(${x} 471) scale(${k})"><circle r="14" fill="url(#fl-o)"/><path d="M -6 0 L -1.5 5 L 7 -4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;});
  if(t>3.3&&t<3.9){const p=seg(t,3.3,3.9);for(let i=0;i<10;i++){const a=i*.628;h+=`<circle cx="${313-i0*42+Math.cos(a)*(14+p*26)}" cy="${471+Math.sin(a)*(14+p*26)}" r="${3*(1-p)}" fill="#ffd86b"/>`}}
  h+='</g>'}
 const m=out(seg(t,3.8,4.3));
 if(m>0) h+=`<g opacity="${m}" transform="translate(0 ${(1-m)*20})" text-anchor="middle"><text x="180" y="530" font-size="17" font-weight="800" fill="#fff">${o.title}</text><text x="180" y="553" font-size="13" fill="#8fb9ae">${o.sub}</text>
  <g data-go="1" style="cursor:pointer"><rect x="34" y="578" width="292" height="46" rx="23" fill="#0f8f82" stroke="#e8c877" stroke-width="2"/><text x="180" y="608" font-size="18" font-weight="800" fill="#fff">متابعة</text></g></g>`;
 if(h!==shown){shown=h;s.innerHTML=h;}
}

const sound=new Audio('flame.mp3'); sound.preload='auto';
let box=null, raf=0;
function close(){ if(!box)return; cancelAnimationFrame(raf); sound.pause(); box.remove(); box=null; }
window.addEventListener('popstate',close);
// الأيام السابقة من هذا الأسبوع (السبت أول الأسبوع)
function week(days,today){ const i=(today+5)%7; return {today:i, done:DAYS.map((_,k)=>k<=i&&days.includes(today-i+k))}; }
return function(kind,n,days,today){
  close();
  const fajr=kind==='fajr';
  o=Object.assign(week(days,today),{n:Math.max(1,n),
    label:(n===1?'يوم ':'أيام ')+(fajr?'مع صلاة الفجر':'في التحديات'),
    title:n>=40?'ما شاء الله! أنت من أهل الهمة':n>=30?'اقتربت من القمة':n>=14?'رائع! ثباتك يكبر':n===7?'ما شاء الله! أسبوع كامل من النور':n>7?'همة عالية، واصل':n>1?'ما شاء الله! شعلتك تكبر':'بداية مباركة',
    sub:fajr?'لا تطفئ شعلتك، موعدنا فجر الغد':'أتمم مهمة الغد حتى تبقى شعلتك'});
  box=document.createElement('div'); box.className='fl-full';
  const canvas=document.createElement('canvas'); s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 360 640'); s.setAttribute('direction','rtl');
  box.append(canvas,s); document.body.appendChild(box);
  const W=box.clientWidth, H=box.clientHeight, ratio=Math.min(window.devicePixelRatio||1,1.25), fit=Math.min(W/360,H/640);
  canvas.width=W*ratio; canvas.height=H*ratio; SC=fit*ratio; O=[(W-360*fit)/2*ratio,(H-640*fit)/2*ratio];
  g=canvas.getContext('2d'); shown='';
  s.addEventListener('click',e=>{ if(e.target.closest('[data-go]')) close(); });
  sound.currentTime=0; sound.play().catch(()=>{});
  const start=performance.now(), mine=box;
  let drawn=-99;
  (function frame(now){ if(box!==mine)return; if(now-drawn>=30){drawn=now; render(Math.max(0,(now-start)/1000));} raf=requestAnimationFrame(frame); })(start);
};
})();
