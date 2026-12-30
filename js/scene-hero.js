/* Wishes over the lake. All assets are drawn locally. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const canvas=$('canvas-hero'), card=canvas.closest('article');
  const dock=card.querySelector('.dock'), ctx=canvas.getContext('2d',{alpha:false});
  const input=$('hero-message'), count=$('hero-count'), swatch=$('hero-color');
  const audio=window.FestiveAudio;
  const pets=window.createPetInteraction(canvas,['cat','dog','capy']);
  const {min,max,cos,sin,PI,random,exp,abs}=Math, tau=2*PI;
  const ink='#2B1E26', butter='#fff2ca';
  const palettes=[
    ['Vàng kem','#ffd27c','#fff7c8','#ffa457'],
    ['Hồng đào','#ff9d99','#ffe5ce','#ff6689'],
    ['Ngọc băng','#83e9fa','#e2fffe','#82acff'],
    ['Đa sắc','#ff9eb5','#ffd885','#90edff','#d2afff']
  ];
  let palette=0, width,height,dpr,base,horizon,scale,compact,land,frame,letters,grain,drawPier;
  let flare='#ffd27c', shine=0, clock=0, prev=0, shot, visible=true;
  const unit=x=>min(1,max(0,x));

  const greeting=['Chúc mừng','năm mới 2027'];
  const clean=s=>s.replace(/[\/\n]+/g,' ').trim().replace(/\s+/g,' ');
  function edit(){
    const old=input.value;
    // Count words independently of a requested line break. Preserve the
    // caret and any trailing space while the next word is being composed.
    function limit(s){
      const text=s.normalize('NFC');
      const words=Array.from(text.matchAll(/[^\s/]+/gu));
      if(words.length<=12)return text;
      return text.slice(0,words[11].index+words[11][0].length);
    }
    const next=limit(old);
    if(next!==old){
      const pos=limit(old.slice(0,input.selectionStart)).length;
      input.value=next;input.setSelectionRange(pos,pos);
    }
    const n=clean(next).split(/\s+/).filter(Boolean).length;
    count.textContent=n+'/12';
    input.classList.toggle('multiline',next.includes('\n')||next.length>23);
  }
  input.addEventListener('compositionend',edit);
  input.addEventListener('input',e=>{if(!e.isComposing)edit();});
  function lines(){
    const parts=input.value.split(/[\/\n]+/).map(clean).filter(Boolean);
    if(!parts.length)return greeting;
    if(parts.length>1)return [parts[0],parts.slice(1).join(' ')];
    const words=parts[0].split(' ');
    pen.font=font(100);
    const span=s=>pen.measureText(s).width;
    if(words.length===1 || (words.length<=4 && span(parts[0])<min(860,width*95/(horizon*.29))))return parts;
    // Prefer visually balanced lines, including narrow letters and accents.
    let best=Infinity,result=parts;
    for(let i=1;i<words.length;i++){
      const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
      const cost=Math.abs(span(a)-span(b));
      if(cost<best){best=cost;result=[a,b];}
    }
    return result;
  }

  const tools=card.querySelector('.wish-tools'),mix=$('hero-mix');
  const flight=.6,openTime=1.4,holdTime=2.6,fadeTime=2;
  const fadeStart=openTime+holdTime,life=flight+fadeStart+fadeTime;
  const wishes=[greeting,['An khang','bình an'],['Mọi điều','như ý']];
  const shells=[],bag=[];
  let outgoing=null,mixed=false,nextShell=0,nextWish=0,phrase=0,side=1;
  let armed=false,lastSound=-Infinity,wishLit=false;
  function arm(){
    armed=true;audio.unlock();
  }
  function sound(){
    // One shared, pre-mixed sound for a group of closely spaced bursts.
    if(!armed||clock-lastSound<.72)return;
    lastSound=clock;audio.playFireworkSfx();
  }
  function launch(rows,demo=false){
    if(shot && clock-shot.start>=flight && clock-shot.start<life){
      outgoing=shot;outgoing.replaced=clock;
    }
    canvas.setAttribute('aria-label','Pháo hoa lời chúc · '+rows.join(' · '));
    shot={rows,index:palette,demo,start:clock};
    if(width)sample(shot);
    nextWish=clock+8+random();
  }
  $('hero-launch').onclick=()=>{edit();arm();launch(lines());};
  swatch.onclick=()=>{
    palette=(palette+1)%palettes.length;
    const [name,...colors]=palettes[palette];
    swatch.querySelector('span').textContent=name;
    swatch.style.setProperty('--flare',palette===3?'linear-gradient(135deg,'+colors.join(',')+')':colors[0]);
    if(shot && clock-shot.start<life){shot.index=palette;sample(shot);}
  };
  $('hero-burst').onclick=()=>{arm();scatter();};
  canvas.addEventListener('click',e=>{
    if(!width||pets.consumes(e))return;
    const box=canvas.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height*height/horizon;
    if(x<0||x>1||y<0||y>=1)return;
    arm();send(x,y,.23);
  });
  mix.onclick=()=>{
    mixed=!mixed;
    mix.setAttribute('aria-pressed',String(mixed));
    mix.querySelector('span').textContent='Hỗn hợp: '+(mixed?'Bật':'Tắt');
    if(mixed){
      arm();nextShell=clock+.12;
      if(!shot||clock-shot.start>=life)nextWish=clock+.9;
    }else{
      for(let i=shells.length-1;i>=0;i--)if(shells[i].start>clock)shells.splice(i,1);
    }
  };
  function schedule(){
    if(!shot){
      launch(greeting,true);phrase=1;
      // A silent pair for the opening wish only.
      scatter(0,true);scatter(.36,true);
    }
    if(!mixed)return;
    if(clock>=nextWish){
      const rows=clean(input.value)?lines():wishes[phrase++%wishes.length];
      launch(rows);
    }
    if(clock>=nextShell){
      scatter();
      if(random()<.26)scatter(.33+random()*.18);
      nextShell=clock+1.8+random();
    }
  }


  // The shared player only announces start/stop. Read duration from metadata
  // without a second playback stream, and pause the clock with the player.
  const transport=dock.querySelector('.transport');
  transport.insertAdjacentHTML('beforeend','<span class="wish-progress" role="progressbar" aria-label="Tiến độ bài hát" aria-valuenow="0"><i></i></span><span class="wish-time"></span>');
  const bar=transport.querySelector('.wish-progress'), time=transport.querySelector('.wish-time');
  const meta=document.createElement('audio'), song=audio.playlists.newyear[0];
  let lastTick=0,started=null,elapsed=0,objectURL,synthetic=false,lastSecond=-1;
  const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  function progress(){
    const length=synthetic?0:meta.duration;
    const total=elapsed+(started===null?0:(performance.now()-started)/1000);
    const now=length ? total%length : total;
    const ratio=length ? now/length : 0;
    bar.firstElementChild.style.transform='scaleX('+ratio+')';
    if(Math.floor(now)!==lastSecond){
      lastSecond=Math.floor(now);
      bar.setAttribute('aria-valuenow',Math.round(100*ratio));
      time.textContent=format(now)+(length?' / '+format(length):'');
    }
  }
  function duration(file){
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=file?URL.createObjectURL(file):null;
    meta.preload='metadata';meta.src=objectURL||'music/'+song.file;
    elapsed=0;lastSecond=-1;progress();
  }
  meta.onloadedmetadata=()=>{lastSecond=-1;progress();};
  duration();
  const row=Array.from($('songs').children).find(el=>el.querySelector('b').textContent===song.title);
  row.addEventListener('change',e=>{
    const file=e.target.files?.[0];
    if(file?.size && /\.mp3$/i.test(file.name))duration(file);
  },true);
  row.querySelector('button:last-child').addEventListener('click',()=>duration());
  window.addEventListener('festive:audio',({detail:d})=>{
    if(d.id!=='hero')return;
    if(started!==null)elapsed+=(performance.now()-started)/1000;
    started=d.playing?performance.now():null;
    synthetic=d.source==='synth';lastSecond=-1;progress();
  });

  let c=ctx;
  function path(shape,fill,stroke=ink,w=1.55){
    const p=typeof shape==='string'?new Path2D(shape):shape;
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke&&w){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p);}
    return p;
  }
  function oval(x,y,rx,ry,fill,stroke,w=1.8,angle=0){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
  }
  function halo(x,y,r,color,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.34,color+'66');g.addColorStop(1,color+'00');
    c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  function at(x,y,s,draw,rotation=0){
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(rotation);draw();c.restore();
  }


  function rim(p,w=1.36){
    if(shine<.01&&!lights.length)return;
    c.save();
    for(const [size,alpha] of [[4.8,.1],[2.7,.27],[w,.94]]){
      if(shine>.01){c.globalAlpha=shine*alpha;path(p,null,flare,size);}
      for(const light of lights){
        c.globalAlpha=light.power*alpha;path(p,null,light.glow,size);
      }
    }
    c.restore();
  }
  function resize(info){
    ({width,height,dpr}=info);
    base=max(90,dock.offsetTop);
    compact=width<650;
    scale=min(width/467,base/322,1.86);
    // Keep a strip of open water visible above the taller mobile controls.
    horizon=Math.round(min(height*.726,base-min(38,base*.13))*dpr)/dpr;
    land=landscape(width,horizon,dpr);
    frame=buffer(width,horizon,dpr);
    letters=buffer(width,horizon,dpr);
    drawPier=makePier();
    if(shot)sample(shot);
    if(outgoing)sample(outgoing);
  }
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(canvas);
  function render(ms){
    if(!frame||!visible||card.hidden||($('focus').open&&!card.closest('dialog'))){prev=0;return;}
    if(prev)clock+=min(.08,(ms-prev)/1000);
    prev=ms;
    if(started!==null && ms-lastTick>125){lastTick=ms;progress();}
    schedule();
    c=frame;c.lineJoin=c.lineCap='round';
    c.drawImage(land.sky,0,0,width,horizon);
    for(const s of land.stars){
      c.globalAlpha=.35+.34*sin(clock*1.88+s.phase);
      oval(s.x,s.y,.76,.76,'#fff5df');
    }
    c.globalAlpha=1;
    show();
    c.drawImage(land.ridge,0,0,width,horizon);
    c=ctx;c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin=c.lineCap='round';
    c.drawImage(frame.canvas,0,0,width,horizon);
    water();
    pets.step();
    drawPier();
    pets.overlay(c);
  }
  window.FestiveScenes.hero={resize,render};

  function water(){
    const depth=height-horizon;
    const reach=min(depth,max(12,base-horizon)*1.45);
    c.save();c.translate(0,horizon);
    wash(c,width,depth,[[0,'#272345'],[.26,'#131733'],[.74,'#0c1126'],[1,'#070b1d']]);
    // Compress a live copy of the sky and displace rows with crossing ripples.
    const src=frame.canvas;
    for(let y=0;y<reach;){
      const v=y/reach,dy=min(reach-y,.63+v*1.28);
      const a=sin(2.12*y+clock*2.4)+sin(y*.629-clock*1.96)+.58*sin(y*7.25+clock);
      const wobble=(.53+6.98*v)*a;
      const sy=max(0,min(src.height-2,src.height*(1-((y+dy)/reach)**.775)+(1+v*7)*a*dpr));
      c.globalAlpha=.55-.41*v;
      c.drawImage(src,0,sy,src.width,min(src.height-sy,dy*src.height/reach),wobble-7,y,width+14,dy+.31);
      y+=dy;
    }
    c.globalCompositeOperation='lighter';
    for(const x of land.village){
      c.fillStyle='#ec9965';
      for(let i=0;i<5;i++){
        c.globalAlpha=.39*(1-i*.17);
        c.fillRect(x+sin(clock*1.4+i*8+x)*2,i*1.55,2+sin(i+x),.68);
      }
    }
    for(const p of land.ripples){
      const dx=sin(p.phase+clock*1.1);
      c.globalAlpha=(.09+.075*dx)*(1-p.y);
      c.fillStyle=p.warm && (shine>.01||lights.length) ? flare :'#aaa9dc';
      c.fillRect(p.x+dx*4,p.y*reach,p.w,.65);
    }
    c.restore();
  }

  function seeded(seed) {
    return ()=> (seed=seed*16807%2147483647)/2147483647;
  }

  function gradient(ctx,x,y,r,stops){
    const grad=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [t,col] of stops)grad.addColorStop(t,col);
    ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function buffer(w,h,dpr=1){
    const c=document.createElement('canvas');
    c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
    const ctx=c.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return ctx;
  }
  function wash(ctx,w,h,colors){
    const grad=ctx.createLinearGradient(0,0,0,h);
    for(const [at,color] of colors)grad.addColorStop(at,color);
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  }
  function landscape(w,h,dpr){
    const rand=seeded(2739),sky=buffer(w,h,dpr),ridge=buffer(w,h,dpr);
    const unit=max(.85,min(w/660,h/244)),stars=[],village=[];
    wash(sky,w,h,[[0,'#070d22'],[.39,'#151936'],[.72,'#2c2c54'],[.91,'#675276'],[1,'#ab7689']]);
    gradient(sky,w*.334,h*.994,w*.46,[[0,'#ebada257'],[.47,'#a16baf20'],[1,'#49274f00']]);
    // Faint belt of stardust, with several warmer pinpoints shining through it.
    sky.globalCompositeOperation='source-over';
    for(let i=0;i<62;i++){
      const x=rand()*w,y=h*(.968-x/w*.8+(rand()-.5)*.335);
      const r=h*(.026+.19*rand());
      gradient(sky,x,y,r,[[0,'#47336609'],[1,'#18274300']]);
    }
    for(let i=0;i<w*h/365;i++){
      const x=rand()*w,y=rand()*h*.93,r=(.108+.458*rand()**3)*unit;
      sky.fillStyle='rgba(226,223,248,'+(.13+rand()*.7)+')';
      sky.beginPath();sky.arc(x,y,r,0,tau);sky.fill();
      if(r>unit*.492){
        gradient(sky,x,y,r*4,[[0,'#efe4ff45'],[1,'#c6d6ff00']]);
        stars.push({x,y,phase:rand()*tau});
      }
    }

    for(let j=0;j<12;j++){
      const x=w*rand(),y=h*(.52+rand()*.38),length=w*(.07+rand()*.21);
      sky.fillStyle='#deb2d010';
      sky.beginPath();sky.moveTo(x-length,y);
      sky.bezierCurveTo(x,y-1,x-length*.18,y-7*unit,x+length,y-2);
      sky.quadraticCurveTo(x,y+2,x-length,y);sky.fill();
    }
    const layers=[
      [0x514871,.274,.66],[0x353056,.217,1.06],[0x211e42,.165,2.9],[0x0d142d,.11,4.4]
    ];
    // Successively darker ridgelines meet in a distant valley.
    for(let layer=0;layer<layers.length;layer++){
      const [color,amount,phase]=layers[layer];
      const peaks=[];
      for(let k=0;k<=16;k++){
        const u=k/16;
        peaks.push((.18+.94*abs(u-.54)+.44*rand())*(.63+.38*cos(u*9+phase)));
      }
      ridge.beginPath();ridge.moveTo(0,h);
      for(let i=0;i<=640;i++){
        const u=i/640, j=min(15,Math.floor(16*u)),f=u*16-j;
        const n=peaks[j]*(1-f)+peaks[j+1]*f;
        const rise=n+.051*sin(41*u+phase)+.033*cos(97*u+layer)+.014*sin(301*u)+.023*rand();
        ridge.lineTo(u*w,h*(1-max(.015,.75*amount*rise)));
      }
      ridge.lineTo(w,h);ridge.closePath();
      ridge.fillStyle='#'+color.toString(16).padStart(6,'0');ridge.fill();
      if(layer<3){
        const fog=ridge.createLinearGradient(0,h*.72,0,h);
        fog.addColorStop(0,'#cb92b900');fog.addColorStop(1,'#b693bb4e');
        ridge.fillStyle=fog;ridge.fill();
      }
    }
    for(let i=0;i<72;i++){
      const zone=[.094,.252,.664,.87,.93][i%5];
      const x=w*(zone+(rand()+rand()-1)*.093), y=h-(.45+rand()*3.34)*unit;
      const r=(.21+rand()*.74)*unit;
      ridge.fillStyle=rand()>.23?'#fbc68d':'#f6eee3';
      ridge.fillRect(x,y,1.23*r,r);
      gradient(ridge,x,y,r*3.8,[[0,'#ffb56562'],[1,'#ffac5300']]);
      if(i%5===0)village.push(x);
    }

    const ripples=Array.from({length:150},()=>({x:w*rand(),y:rand(),w:rand()*23+1,phase:rand()*tau,warm:rand()<.28}));
    return {sky:sky.canvas,ridge:ridge.canvas,stars,village,ripples};
  }


  function makePier(){
    const w=width,H=height,rand=seeded(713);
    const x=w-147*scale,y=base-15*scale;
    const friends=[[-78,.98,cat],[0,1.035,puppy],[79,1,capy]];
    friends.forEach(([dx,s],i)=>pets.place(i,x+dx*scale,y,s*scale));
    const leftPx=max(0,Math.floor(x-165*scale-.72*(H-y)-10));
    const topPx=max(0,Math.floor(y-16*scale));
    const pier=buffer(w-leftPx,H-topPx,dpr);
    pier.translate(x-leftPx,y-topPx);pier.scale(scale,scale);
    pier.lineJoin=pier.lineCap='round';
    const edge=-160;
    // Rough planks, foreshortened at the far edge.
    let top=-10;
    for(let i=0;top<(H-y)/scale;i++){
      const bottom=top+13+i*3;
      const left=edge-.72*(top+10);
      const right=(w-x)/scale+6;
      pier.fillStyle=['#423449','#372d42','#2b253a','#221f32'][min(i,3)];
      pier.strokeStyle='#14162b';pier.lineWidth=1.8;
      pier.beginPath();pier.moveTo(left,top);
      pier.lineTo(right,top-3);pier.lineTo(right,bottom-3);
      pier.lineTo(left-.72*(bottom-top),bottom);pier.closePath();
      pier.fill();pier.stroke();
      for(let k=0;k<19;k++){
        const a=left+rand()*(right-left),b=top+2+rand()*(bottom-top-5);
        pier.strokeStyle=k%3?'#15132e55':'#ac7a7150';
        pier.lineWidth=.38+rand()*.8;
        pier.beginPath();pier.moveTo(a,b);
        pier.quadraticCurveTo(a+7,b-.6,a+9+rand()*21,b-.2);
        pier.stroke();
      }
      pier.strokeStyle=i?'#77607983':'#c49787ba';pier.lineWidth=.95;
      pier.beginPath();pier.moveTo(left+1,top+.7);pier.lineTo(right,top-2.3);pier.stroke();
      pier.fillStyle='#19172a';pier.beginPath();
      pier.ellipse(left+4,top+4,1.2,.68,0,0,tau);pier.fill();
      top=bottom;
    }
    pier.fillStyle='#16142b99';
    pier.beginPath();pier.ellipse(7,-.6,46,6,-.018,0,tau);pier.fill();

    const paper=buffer(96,96);
    for(let i=0;i<1300;i++){
      paper.fillStyle=i%2?'#46365416':'#fff3cf28';
      paper.fillRect(rand()*96,rand()*96,.5+rand()*1.2,.68);
    }
    grain=pier.createPattern(paper.canvas,'repeat');

    return ()=>{
      c.drawImage(pier.canvas,leftPx,topPx,w-leftPx,H-topPx);
      at(x,y,scale,()=>{
        rim('M-160 -10L149 -13',1.14);
        friends.forEach(([dx,s,draw],i)=>{
          if(wishLit && shot.index===3)flare=palettes[3][i+1];
          at(dx,0,s,()=>draw(pets.pose(c,i)));
        });
      });
    };
  }


  // Rounded ink contours and a very fine paper texture shared by the three friends.
  function fill(shape,tone,shade){
    const p=path(shape,tone,null);
    if(shade){
      c.save();c.clip(p);path(shade,'#5037553a',null);c.restore();
    }
    path(p,grain,null);path(p,null,ink,1.55);
    return p;
  }
  function cat(pet){
    const milk='#d2c9c2',honey='#93695b',breath=sin(clock*1.92);
    const age=clock-shot.start-flight;
    c.save();c.scale(1-.006*breath,1+.015*breath);
    fill('M-16 -48 C-17 -38 -29 -30 -29 -16 Q-29 0 -8 0 L10 0 Q31 -1 29 -19 C28 -30 18 -40 16 -48Z',
      milk,'M-32 -44L30 -45L32 3L-32 3L-32 -15Q-21 0 6 -6Q24 -10 18 -27Q15 -34 -24 -33Z');
    path('M11 -30 C24 -31 26 -14 15 -12 C3 -9 -1 -27 11 -30Z',honey,null);
    rim('M-20 -38 Q-29 -27 -29 -17 M20 -38 Q28 -28 29 -19');
    path('M-21 -44 Q-28 -34 -38 -32 L-34 -25 Q-23 -25 -17 -41Z','#58718a',ink,1.3);
    path('M-23 -47 Q-1 -42 22 -48 Q27 -44 22 -39 Q0 -32 -22 -39 Q-26 -41 -23 -47Z','#708ea0',ink,1.4);
    path('M-21 -41 Q0 -35 22 -42 M-34 -32 L-31 -27 M-28 -33 L-26 -30',null,'#bfd4d0',1.05);
    c.restore();
    at(-2,-65-.72*breath,1,()=>{
      for(const side of [-1,1]){
        const t=age-(side>0 ? .055 : 0);
        const flick=t>0 ? .31*sin(22*t)*exp(-7*t) : 0;
        c.save();c.translate(24*side,-13);c.scale(-side,1);c.rotate(-flick-.49*pet.happy);
        const ear='M-11 4 Q-11 -9 -7 -19 Q-5 -23 -2 -20 Q7 -15 13 -4';
        fill(ear+' Q7 1 -11 4Z',side===1?honey:milk);rim(ear);
        c.restore();
      }
      const cheeks='M-34 -11 Q-39 -5 -38 2L-40 1Q-39 8 -35 11L-37 11C-32 26 22 28 33 14Q39 8 38 0Q36 -9 32 -14';
      const p=path(cheeks+' Q10 -25 -12 -21Z',milk,null);
      c.save();c.clip(p);
      path('M11 -25 Q14 -11 25 -8 Q34 -4 39 -10 L38 -26Z',honey,null);
      path('M-42 1C-30 17 15 20 28 9Q34 5 37 -6L41 -5L41 26L-41 26Z','#5037553a',null);
      path('M-33 -4L-31 -8M-30 -5L-29 -7M24 -10L26 -13M27 -10L28 -12',null,'#ffebc58c',1.1);
      path(p,grain,null);c.restore();
      const crown='M-15 -20.5Q-1 -24 13 -21.4';
      path(cheeks+crown,null,ink,1.55);rim(crown);
    },-.104+.009*sin(clock*.72)-.124*pet.happy);
    const swing=sin(clock*1.25+.22*sin(clock*.79))+1.67*pet.happy*sin(pet.wag);
    const tail=new Path2D(),tip=new Path2D();
    tail.moveTo(-10,-7);tail.bezierCurveTo(-26,3,-47-swing*3,2,-53,-11);
    tip.moveTo(-53,-11);
    for(const p of [tail,tip])p.bezierCurveTo(-60,-20,-54-7*swing,-29,-58-6*swing,-33+3*swing);
    path(tail,null,ink,12.7);path(tail,null,'#b9aaab',10.2);path(tip,null,honey,10.2);
  }
  function puppy(pet){
    const biscuit='#E6BC8E',cream='#F5EAD8';
    const breath=sin(clock*1.75+2);
    c.scale(1-.005*breath,1+.012*breath);
    const sides='M-35 -16Q-35 -31 -21 -48M35 -16Q35 -31 21 -48';
    const coat=fill('M-21 -51 Q-37 -31 -35 -14Q-34 3 -12 1L16 1Q36 0 35 -15Q34 -34 20 -51Z',biscuit,
      'M-40 -49H39V5H-38V-14Q-17 3 16 -9Q37 -26 12 -36L-23 -37Z');
    c.save();c.clip(coat);
    path('M-37 -22Q-27 -29 -19 -21Q-7 -12 3 -17Q23 -30 34 -18L36 -6L18 -2Q-19 3 -36 -9Z','#e9d6bf',null);
    path('M-16 -21l2 -3m-6 2l1 -3',null,cream,1.15);
    c.restore();rim(sides);
    at(-2,-66,1,()=>{
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        c.translate(22,-12);c.rotate(pet.happy*(.13*sin(pet.wag+side)-.07));c.translate(-22,12);
        const outer='M10 -16Q23 -36 31 -36Q38 -36 35 -5';
        fill(outer+'L12 -10Z',biscuit,'M31 -37Q29 -20 22 -9L39 -4V-38Z');rim(outer);
        c.restore();
      }
      const edge='M-34 -9Q-43 -2 -42 7L-44 6Q-40 19 -26 22Q-1 31 27 21Q39 17 43 6L40 7Q41 -3 34 -10';
      const crown='M-19 -19Q0 -25 18 -19';
      const p=path(edge+'Q23 -23 0 -22Q-24 -23 -34 -9Z',biscuit,null);
      c.save();c.clip(p);
      path('M-46 1Q-33 -8 -23 7Q-12 21 2 19Q20 17 28 5Q33 -3 45 2V33H-45Z',cream,null);
      path('M-44 6Q-26 24 2 21Q33 19 42 -2V33H-44Z','#62436038',null);
      path('M-5 -11l2 3M0 -12l1 3M30 4l3 -2',null,'#fff1cb95',1.35);
      path(p,grain,null);c.restore();path(edge+crown,null,ink,1.6);rim(crown);
    },-.07+.01*cos(clock));
    // The curled brush pivots about its root, leaving the haunches still.
    at(3,-9,1,()=>{
      const curl='M0 0C19 1 20 -22 6 -24C-7 -27 -15 -17 -9 -10Q-5 -6 0 -10';
      path(curl,null,ink,15.2);path(curl,null,'#ce936a',12.3);
      path('M11 -18C7 -29 -15 -24 -9 -10Q-5 -6 0 -10',null,cream,11.7);
      rim('M-14 -21Q-7 -35 10 -29',1.15);
    },.13*sin(clock*3.05)+.61*pet.happy*sin(pet.wag));
  }
  function capy(pet){
    const cocoa='#9E7B64';
    c.scale(1,1+.012*sin(clock*1.55+3.7));
    const back='M-39 -15Q-43 -30 -33 -50Q-40 -56 -34 -66Q-26 -82 -4 -82Q24 -83 30 -59Q32 -52 30 -46Q42 -23 36 -10';
    fill(back+'Q30 2 2 1Q-31 3 -39 -15Z',cocoa,
      'M14 -83Q38 -56 16 -39Q40 -12 2 -6Q-25 -4 -42 -21V6H44V-80Z');
    rim('M-39 -19Q-41 -33 -33 -50M-34 -66Q-26 -82 -4 -82Q21 -83 27 -67M30 -46Q37 -33 37 -24');
    path('M-32 -49Q-28 -45 -23 -45M-30 -13Q-32 -18 -28 -24M25 -24Q31 -16 26 -10',null,'#604655',1.28);
    path('M-22 -34l2 -3M-17 -33l2 -3M13 -53l2 -3M15 -49l4 -3',null,'#d4ad879a',1.2);
    for(const side of [-1,1]){
      at(side*24-3,-70,1,()=>{
        fill('M-6 3Q-11 -7 -2 -8Q7 -9 6 2Q0 5 -6 3Z','#805c52');
        path('M-3 0Q-3 -6 2 -3',null,'#573d42',1.45);
        rim('M-7 -2Q-7 -8 0 -8');
      },side*.32);
    }
    at(-3-pet.jump*.19,-81-pet.jump,1,()=>{
      fill('M-12 -8C-13 -20 -4 -19 0 -18C9 -21 14 -14 12 -6Q10 1 0 1Q-12 1 -12 -8Z','#ee9643',
        'M10 -18Q9 0 -12 -6V3H16V-19Z');
      path('M-7 -12l2 -1',null,'#ffcf79',2);
      c.save();c.translate(0,-17);c.rotate(pet.leaf);
      path('M0 0Q5 -12 18 -7Q11 1 0 0Z','#82a36b',ink,1.25);
      c.restore();
      rim('M-12 -10Q-10 -20 0 -18',1.2);
    },.076*sin(2*clock)+.025*cos(clock*3.8)+.35*pet.leaf);
  }

  const mask=document.createElement('canvas');
  const pen=mask.getContext('2d',{willReadFrequently:true});
  const font=size=>'bold '+size+'px "Segoe UI", Arial, sans-serif';


  function sample(b){
    const rows=b.rows;
    // Use full ink bounds for Vietnamese vowels and stacked tone marks.
    const top=min(base*.34,max(tools.offsetTop+tools.offsetHeight+8,min(76,horizon*.235)));
    const bottom=min(horizon*.86,base-127*scale);
    const room=max(38,bottom-top);
    const maxWidth=width*(compact ? .91:.758);
    b.x=width*(compact ? .5:.478);
    b.y=top+room/2;
    pen.font=font(100);
    const widest=max(1,...rows.map(row=>pen.measureText(row).width));
    const size=min(100*maxWidth/widest,room/(rows.length===2?2.48:1.16),height*.21);
    pen.font=font(size);
    const metrics=rows.map(row=>pen.measureText(row));
    const lineHeight=max(1.42*size,rows.length===2 ?
      metrics[0].actualBoundingBoxDescent+metrics[1].actualBoundingBoxAscent+.22*size:0);
    const ascent=metrics[0].actualBoundingBoxAscent;
    const total=ascent+lineHeight*(rows.length-1)+metrics[rows.length-1].actualBoundingBoxDescent;
    const textWidth=widest*size/100;
    const mw=Math.ceil(textWidth+20),mh=Math.ceil(total+20);
    mask.width=mw*3;mask.height=mh*3;
    pen.scale(3,3);pen.font=font(size);pen.fillStyle='white';pen.textAlign='center';
    rows.forEach((row,i)=>pen.fillText(row,mw/2,10+ascent+lineHeight*i));
    const px=pen.getImageData(0,0,mask.width,mask.height).data;
    b.points=[];
    const step=b.step=max(.64,size/28,Math.sqrt(textWidth*total/23000));
    for(let j=0;j<mh;j+=step*.86){
      for(let i=random()*step;i<mw;i+=step){
        const x=i+random()*step*.24,y=j+random()*step*.24;
        if(x>=mw||y>=mh||px[(Math.floor(3*y)*mask.width+Math.floor(3*x))*4+3]<104)continue;
        b.points.push({x:x-mw/2,y:y-mh/2,phase:random()*tau,v:random(),drift:random()-.5,
          color:b.index===3 ? min(3,Math.floor(4*x/mw)) : Math.floor(random()*3)});
      }
    }
    // For small type keep an antialiased pigment layer beneath the sparks.
    // This also preserves marks narrower than one particle on a phone.
    const core=document.createElement('canvas');
    core.width=Math.ceil((mw+24)*dpr);core.height=Math.ceil((mh+24)*dpr);
    const layer=core.getContext('2d');
    layer.scale(dpr,dpr);layer.translate(mw/2+12,mh/2+12);
    if(size<58){
      layer.globalAlpha=unit((58-size)/32)*.97;
      layer.drawImage(mask,-mw/2,-mh/2,mw,mh);
      layer.globalCompositeOperation='source-in';layer.globalAlpha=1;
      const tint=layer.createLinearGradient(-mw/2,0,mw/2,0);
      const hues=palettes[b.index].slice(1);
      hues.forEach((h,i)=>tint.addColorStop(i/(hues.length-1),h));
      layer.fillStyle=tint;layer.fillRect(-mw/2,-mh/2,mw,mh);
      layer.globalCompositeOperation='source-over';
    }
    b.glints=[];
    for(const p of b.points){
      if(p.v<.032||p.v>.92){b.glints.push(p);continue;}
      const twinkle=sin(p.phase);
      const s=step*(2.65+p.v*1.22+.42*twinkle);
      layer.globalAlpha=.9+twinkle*.1;
      layer.drawImage(dots[b.index][p.color],p.x-s/2,p.y-s/2,s,s);
    }
    b.core=core;b.left=Math.round((b.x-mw/2-12)*dpr)/dpr;b.top=Math.round((b.y-mh/2-12)*dpr)/dpr;
    b.bounds={left:b.x-textWidth/2,right:b.x+textWidth/2,top:b.y-total/2,bottom:b.y+total/2};
  }

  function spark(color){
    const dot=document.createElement('canvas');dot.width=dot.height=40;
    const g=dot.getContext('2d'),glow=g.createRadialGradient(20,20,0,20,20,20);
    for(const [r,tint] of [[0,'#fff6da'],[.1,'#fff4d6'],[.23,color],[.29,color+'59'],[.52,color+'1c'],[1,color+'00']])glow.addColorStop(r,tint);
    g.fillStyle=glow;g.fillRect(0,0,40,40);return dot;
  }
  const dots=palettes.map(p=>p.slice(1).map(spark));

  // Random order without repeating a shape until all five have appeared.
  const types=['peony','willow','chrysanthemum','heart','crossette'];
  function scatter(delay=0,silent=false){
    side=-side;
    let x=.5+side*(.13+random()*.2),y=.24+random()*.34,r=.19+random()*.115;
    if(shot?.bounds && clock-shot.start<life){
      const b=shot.bounds;
      const gap=side<0?b.left:width-b.right;
      const edge=gap*.5/width;
      if(gap>86){
        x=side<0?edge:1-edge;
        y=(side<0 ? .46:.36)+random()*.13;
        r=min(r,gap*.415/horizon);
      }else{
        // Narrow portrait: the strips above and below the lettering have
        // more space than the side margins. Leave the music and pets clear.
        x=side<0 ? .14:.55;
        y=side<0?min(.79,(b.bottom+34)/horizon):max(.12,(b.top-37)/horizon);
        r=.095;
      }
    }
    send(x,y,r,delay,silent);
  }
  function send(x,y,r,delay=0,silent=false){
    if(shells.length>=12)return;
    if(!bag.length)bag.push(...types);
    const type=bag.splice(Math.floor(random()*bag.length),1)[0];
    const index=type==='willow'?0:palette;
    const rays=[],count={peony:108,willow:68,chrysanthemum:82,heart:72,crossette:14}[type];
    for(let j=0;j<count;j++){
      const a=tau*j/count;
      let dx,dy;
      if(type==='heart'){
        dx=sin(a)**3;
        dy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2)/16;
      }else{
        const radius=type==='peony'?Math.sqrt(1-(j/count)**2):
          type==='chrysanthemum'?(j%3 ? .95:.61):type==='crossette' ? .68:.62+random()*.37;
        const angle=type==='peony'?j*2.4:a+random()*.022;
        dx=radius*cos(angle);dy=radius*sin(angle);
      }
      const n=type==='heart'?1:.95+.09*random();
      rays.push({dx:dx*n,dy:dy*n,phase:tau*random(),tint:j%dots[index].length,
        life:(type==='willow'?3.65:type==='heart'?2.28:2.6)*(.73+random()*.32)});
    }
    shells.push({x,y,r,rays,type,index,start:clock+delay,silent,flight:.52+random()*.22,bend:(random()-.5)*.14});
  }
  function rocket(x,y,u,bend){
    c.save();
    const pathX=f=>x+width*bend*(1-f)+scale*9*sin(PI*f);
    const pathY=f=>y+(horizon-y)*(1-f)**1.53;
    for(let i=21;i>=0;i--){
      const f=max(0,u-i*.014),s=(1-i/22)*scale;
      c.globalAlpha=.84*(1-i/22);
      oval(pathX(f)+sin(i*7)*.65,pathY(f),s,s,'#ffda93');
    }
    halo(x+width*bend*(1-u)+scale*9*sin(PI*u),pathY(u),12*scale,'#ffc371',.68);
    oval(pathX(u),pathY(u),1.6*scale,1.6*scale,butter);
    c.restore();
  }
  const lights=[];
  function burst(b,t){
    const x=b.x*width,y=b.y*horizon,r=b.r*horizon;
    if(t<b.flight){rocket(x,y,t/b.flight,b.bend);return;}
    if(!b.fired){b.fired=true;if(!b.silent)sound();}
    const age=t-b.flight, willow=b.type==='willow',chrys=b.type==='chrysanthemum';
    const cross=b.type==='crossette',heart=b.type==='heart';
    const glow=palettes[b.index][1];
    const power=.58*exp(-age*2.1)+.24*unit(1-age/2.5);
    if(power>.01)lights.push({glow,power});
    const size=min(scale*1.22,max(.62,r/55));
    const drag=willow?1.32:2.68,gravity=willow ? .146:heart ? .066:.105;
    const reach=a=>1-exp(-a*drag);
    const radius=reach(age);
    const trail=willow?1.42:chrys ? .75:heart ? .085:.29;
    const segments=willow?9:chrys?5:3;
    // A common air-drag curve and gravity for every point on a trail.
    const steps=[];
    for(let k=0;k<=segments;k++){
      const a=max(0,age-trail*k/segments);
      steps.push([r*reach(a),r*a*a*gravity]);
    }
    c.save();
    c.globalCompositeOperation='lighter';c.lineWidth=max(.55,.78*size);
    halo(x,y,r*1.22,glow,.19*exp(-age*2.6));
    const behind=shot && clock-shot.start>=flight && clock-shot.start<life ? shot.bounds:null;
    for(const ray of b.rays){
      const {dx,dy,phase,tint}=ray;
      let fade=unit((ray.life-age)/.99);
      if(fade<=0)continue;
      const px=x+r*dx*radius,py=y+r*(dy*radius+gravity*age*age);
      if(behind){
        const d=max(behind.left-px,px-behind.right,behind.top-py,py-behind.bottom);
        fade*=.21+.79*unit((d+4)/19);
      }
      const flicker=.77+.22*sin(phase+age*12);
      c.strokeStyle=palettes[b.index][tint+1];
      let xx=px,yy=py;
      for(let k=1;k<=segments;k++){
        const [travel,drop]=steps[k];
        const tx=x+dx*travel,ty=y+dy*travel+drop;
        c.globalAlpha=fade*(1-k/(segments+1))*(chrys ? .76:willow ? .53:.33);
        c.beginPath();c.moveTo(xx,yy);c.lineTo(tx,ty);c.stroke();
        if(willow||chrys){
          const a=3.4*size;
          c.globalAlpha*=.62+.36*sin(phase+k*3+age*14);
          c.drawImage(dots[b.index][tint],tx-a,ty-a,2*a,2*a);
        }
        xx=tx;yy=ty;
      }
      const s=size*(heart?4.1:4.4)*flicker;
      c.globalAlpha=fade*flicker*unit(age*6)*(heart ? .82:1);
      c.drawImage(dots[b.index][tint],px-s,py-s,2*s,2*s);
      if(cross&&age>.52){
        const split=age-.52;
        for(let k=0;k<4;k++){
          const a=phase+k*PI*.5,dist=r*.34*reach(split);
          const ex=px+dist*cos(a),ey=py+dist*sin(a);
          c.globalAlpha=fade*exp(-split*3)*.72;
          c.beginPath();c.moveTo(px,py);c.lineTo(ex,ey);c.stroke();
          c.globalAlpha=fade*(.75+.24*sin(13*split+a));
          c.drawImage(dots[b.index][tint],ex-s,ey-s,2*s,2*s);
        }
      }
    }
    c.restore();
  }


  const smooth=x=>{const u=unit(x);return u*u*(3-2*u);};
  function display(b,opacity){
    const age=clock-b.start-flight;
    if(age<0){rocket(b.x,b.y,1+age/flight,-.084);return;}
    if(age>=fadeStart+fadeTime||opacity<=0)return;
    if(!b.fired){b.fired=true;if(!b.demo)sound();}
    const grow=unit(age/openTime),fall=unit((age-fadeStart)/fadeTime);
    const spread=1-(1-grow)**2.25;
    const alpha=opacity*(1-(1-grow)**2)*(1-smooth(fall));
    if(!alpha)return;
    const light=alpha*(.4+.065*cos(age*5));
    if(light>shine){shine=light;flare=palettes[b.index][1];wishLit=true;}
    // Composite the whole cloud once, so sparks packed near the centre
    // cannot turn the start of a wish into a bright flash.
    const layer=letters;
    layer.clearRect(0,0,width,horizon+1);
    const fixed=smooth((grow-.78)/.22)*(1-smooth(fall/.18));
    if(fixed>0){
      layer.globalAlpha=fixed;
      layer.drawImage(b.core,b.left,b.top,b.core.width/dpr,b.core.height/dpr);
    }
    for(const p of fixed===1?b.glints:b.points){
      const lively=p.v<.032||p.v>.92;
      const twinkle=sin((lively?age*5:min(age-openTime,0)*5+fall*8)+p.phase);
      const drift=fall*(1.5+.53*p.v);
      const arc=spread*(1-spread)*scale;
      const x=b.x+p.x*spread+p.drift*drift*32*scale+cos(p.phase)*arc*55+(lively ? .27*twinkle:0);
      const y=b.y+p.y*spread+drift*drift*(26+30*p.v)*scale+(sin(p.phase)*48-19)*arc;
      if(y>horizon+4)continue;
      const strength=(.9+twinkle*.1)*(lively?1:1-fixed);
      const s=b.step*(2.65+p.v*1.22+.42*twinkle)*(1-.25*fall);
      layer.globalAlpha=strength;
      layer.drawImage(dots[b.index][p.color],x-s/2,y-s/2,s,s);
      if(p.v<.032){
        const rad=age*.14+p.phase,dist=(4+age*6)*scale;
        layer.globalAlpha=strength*.66;
        layer.drawImage(dots[b.index][p.color],x+cos(rad)*dist-s/2,y+sin(rad)*dist-s/2,s,s);
      }
    }
    c.save();c.globalAlpha=alpha;
    c.drawImage(layer.canvas,0,0,width,horizon);
    c.restore();
  }

  function show(){
    lights.length=0;shine=0;wishLit=false;
    for(let i=shells.length-1;i>=0;i--){
      const b=shells[i],t=clock-b.start;
      if(t>b.flight+3.9)shells.splice(i,1);
      else if(t>=0)burst(b,t);
    }
    if(outgoing){
      const fade=(clock-outgoing.replaced)/.5;
      if(fade>=1)outgoing=null;
      else display(outgoing,1-smooth(fade));
    }
    display(shot,1);
    if(!wishLit&&lights.length)flare=lights[0].glow;
  }

})();
