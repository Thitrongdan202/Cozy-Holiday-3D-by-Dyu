/* Petting on the two lakes. Coordinates are in each artist's local brush units. */
(() => {
  'use strict';
  const {sin,cos,exp,min,max,PI}=Math, tau=PI*2;
  const clamp=(v,a=0,b=1)=>max(a,min(v,b));
  const ink='#2B1E26', now=()=>performance.now()*.001;
  const heart=new Path2D('M0 5C-2 3 -8 -1 -5 -4Q-2 -7 0 -3Q4 -7 6 -3Q7 0 0 5Z');
  const wave=new Path2D('M-7 1Q-4 -4 0 0T7 -1');
  const leaf=new Path2D('M-5 4Q-6 -4 5 -5Q6 3 -5 4Z');
  const note=new Path2D('M-2 2V-7Q3 -7 4 -3Q1 -5 -2 -4');
  const palm=new Path2D('M11 -24Q4 -24 -5 -21L-21 -14C-26 -12 -24 -6 -19 -7C-23 -3 -19 1 -15 0L-12 -1C-13 3 -9 5 -5 3L3 0C0 4 4 7 8 5L17 -1Q21 -4 25 -11L31 -16L21 -31Z');
  const cuff=new Path2D('M13 -26Q11 -29 15 -32L25 -38Q29 -40 32 -35L42 -19Q44 -15 40 -12L30 -6Q26 -4 24 -8Z');
  function hand(c){
    c.strokeStyle=ink;c.lineWidth=1.55;c.fillStyle='#ffebce';
    c.fill(palm);c.stroke(palm);
    c.save();c.clip(palm);
    c.fillStyle='#f2bc9e';c.fill(new Path2D('M-22 2L-5 0L4 -3Q13 -3 16 -12L24 -18L31 -5L6 9Z'));
    c.restore();c.stroke(palm);
    c.beginPath();c.moveTo(-19,-7);c.lineTo(-9,-11);
    c.moveTo(-12,-1);c.lineTo(-5,-5);c.moveTo(3,0);c.lineTo(8,-3);
    c.strokeStyle='#925e54';c.lineWidth=1.2;c.stroke();
    c.fillStyle='#aaa6cf';c.fill(cuff);c.strokeStyle=ink;c.lineWidth=1.5;c.stroke(cuff);
    c.beginPath();
    for(let i=0;i<4;i++){c.moveTo(17+i*3,-28+i*5);c.lineTo(24+i*3,-32+i*5);}
    c.lineWidth=1.4;c.strokeStyle='#eae0f3';c.stroke();
  }

  function joy(c,p,time){
    const dog=p.kind==='dog',cap=p.kind==='capy';
    const tint=cap?'#fff0c8':dog?'#ffb389':'#ffa9c4';
    for(let i=0;i<5;i++){
      const age=(time-p.pop-.095*i)/1.06;
      if(age<=0||age>=1)continue;
      const side=i%2?-1:1;
      const x=side*(23+age*12+6*sin(age*5+i)+i*5);
      const y=-89-(i%2)*9-age*69;
      c.save();c.translate(x,y);c.rotate(.28*side*sin(5*age+i));
      const s=min(1,age*6)*(1.1-.22*age)*(i===2 ? .8:1);
      c.scale(s,s);c.globalAlpha=clamp(3*(1-age));
      c.lineWidth=1.05;c.strokeStyle='#562f4666';c.fillStyle=tint;
      if(i<3){c.fill(heart);c.stroke(heart);}
      else if(dog){
        c.fillStyle=c.strokeStyle='#ffdfab';c.lineWidth=1.65;
        c.stroke(note);c.beginPath();c.ellipse(-4,3,3.4,2.3,-.4,0,tau);c.fill();
      }else if(cap){
        c.fillStyle='#c0d899';c.fill(leaf);c.stroke(leaf);
        c.beginPath();c.moveTo(-5,4);c.lineTo(1,-1);c.stroke();
      }else{
        c.globalAlpha*=.77;c.lineWidth=1.6;c.strokeStyle='#ffe4dc';c.stroke(wave);
      }
      c.restore();
    }
  }

  window.createPetInteraction=(canvas,kinds)=>{
    const pets=kinds.map(kind=>({
      kind,s:0,start:-Infinity,until:-Infinity,pop:-Infinity,toss:-Infinity,
      press:0,velocity:0,happy:0,wag:0,lift:0,jump:0,leaf:0
    }));
    const pointer={id:null,x:0,drag:false};
    const cursor=canvas.style.cursor;
    let hover=null,active=null,last=null,claimed=false;
    let hx=0,hy=0,alpha=0,angle=0,previous=now(),lastFrame=0;
    canvas.style.touchAction='pan-y pinch-zoom';
    function place(index,x,y,s){
      Object.assign(pets[index],{x,y,s});
    }
    function coords(e){
      const box=canvas.getBoundingClientRect();
      return {x:(e.clientX-box.left)*canvas.clientWidth/box.width,
              y:(e.clientY-box.top)*canvas.clientHeight/box.height};
    }
    function hit({x,y},pad=0){
      let best=null,score=Infinity;
      for(const p of pets){
        if(!p.s)continue;
        const dx=Math.abs((x-p.x)/p.s),dy=(p.y-y)/p.s,extra=pad/p.s;
        const r=p.kind==='dog'?43:p.kind==='capy'?40:39;
        if(dy < -3-extra||dy>107+extra||dx>r+extra)continue;
        if(dy<37&&dx>r-4+extra)continue;
        if(dy>90+extra && p.kind==='capy' && dx>16+extra)continue;
        if(dx<score){best=p;score=dx;}
      }
      return best;
    }
    function cursorFor(p){
      canvas.style.cursor=p?'none':cursor;
    }
    function pet(p,t){
      if(t>=p.until)p.start=t;
      if(t-p.pop>1.26)p.pop=t+.06;
      if(p.kind==='capy'&&t-p.toss>.93)p.toss=t+.105;
      p.until=t+1.2;
      active=p;
      window.FestiveAudio.playPetSfx();
    }
    // Keep vertical page scrolling available everywhere except an actual rub.
    canvas.addEventListener('touchstart',e=>{
      if(e.cancelable&&e.touches.length===1&&hit(coords(e.touches[0]),3))e.preventDefault();
    },{passive:false});
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      const pt=coords(e),p=hit(pt,e.pointerType==='touch'?3:0);
      claimed=!!p;
      if(!p)return;
      e.preventDefault();
      pointer.id=e.pointerId;pointer.drag=false;pointer.origin=pointer.x=pt.x;
      canvas.setPointerCapture(e.pointerId);
      hover=null;cursorFor(p);pet(p,now());
    });
    canvas.addEventListener('pointermove',e=>{
      if(!e.isPrimary)return;
      const pt=coords(e);
      if(e.pointerId===pointer.id){
        pointer.x=pt.x;
        if(Math.abs(pointer.origin-pt.x)>3)pointer.drag=true;
        const p=hit(pt,7);
        if(p&&active!==p)pet(p,now());
        return;
      }
      if(e.pointerType==='touch'||e.buttons)return;
      hover=hit(pt);
      if(hover&&active!==hover)active=null;
      cursorFor(hover);
    });
    function end(e){
      if(e.pointerId!==pointer.id)return;
      if(pointer.drag&&active)active.until=min(active.until,now()+.27);
      pointer.id=null;pointer.drag=false;
      cursorFor(e.pointerType==='mouse'&&active&&hit(coords(e))?active:null);
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
    canvas.addEventListener('pointerleave',()=>{
      hover=null;if(pointer.id===null)cursorFor(null);
    });
    // A captured drag can end high above the pet. Its synthetic click must
    // never reach the sky launcher, even when the release point misses.
    function consumes(e){return claimed||!!hit(coords(e));}

    function step(){
      const t=now(),dt=clamp(t-previous,0,.06);
      previous=t;
      if(pointer.id!==null&&active&&t>active.until-.12)pet(active,t);
      if(active&&t>=active.until){active=null;cursorFor(hover);}
      for(const p of pets){
        const age=t-p.start;
        const dog=p.kind==='dog',cap=p.kind==='capy';
        const on=t<p.until;
        const beat=on ? .5-.5*cos(tau*age/.4):0;
        const target=cap?(on?1:0):beat;
        // Substeps keep the spring response stable on low-refresh phones.
        const k=cap?9:33;
        for(let left=dt;left>0;left-=.008){
          const h=min(left,.008);
          p.velocity+=((target-p.press)*k*k-1.38*k*p.velocity)*h;
          p.press+=p.velocity*h;
        }
        p.happy+=((on?1:0)-p.happy)*(1-exp(-dt*12));
        p.wag+=dt*(dog?22:11);
        p.lift=dog?7*p.happy*(1-beat):0;
        const a=t-p.toss;
        const arc=(u,h)=>u>=0&&u<1?4*h*u*(1-u):0;
        p.jump=arc(a/.49,32)+arc((a-.49)/.22,6)+arc((a-.71)/.13,1.7);
        p.leaf=a>0&&a<1.3 ? .41*sin(26*a)*exp(-2*a):0;
      }
    }
    function pose(c,index){
      const p=pets[index],q=p.press;
      c.translate(0,-p.lift);
      c.scale(1+.07*q,1-(p.kind==='capy' ? .075:.09)*q);
      return p;
    }
    function overlay(c){
      const t=now();
      for(const p of pets){
        if(t-p.pop>1.6)continue;
        c.save();c.translate(p.x,p.y);c.scale(p.s,p.s);
        joy(c,p,t);c.restore();
      }
      const target=active||hover,p=target||last;
      if(!p||!p.s)return;
      const dt=last?clamp(t-lastFrame,0,.06):.016;lastFrame=t;
      const ease=1-exp(-dt*22);
      alpha+=((target?1:0)-alpha)*(1-exp(-dt*15));
      if(!target&&alpha<.01){last=null;alpha=0;return;}
      const age=t-p.start, cap=p.kind==='capy';
      const phase=tau*age/.4;
      const slide=pointer.drag?clamp((pointer.x-p.x)/p.s,-18,18):12*sin(phase);
      const dx=active?slide:0;
      const x=p.x+p.s*(cap?21+dx*.23:dx-2);
      const crown=cap?76:87;
      const y=p.y-p.s*(p.lift+crown*(1-p.press*(cap ? .075:.09))+
        (active?5-5*p.press+14*clamp(1-age/.14):19+sin(t*3)*1.8));
      if(!last){hx=x;hy=y;}
      hx+=(x-hx)*ease;hy+=(y-hy)*ease;
      angle+=((active ? .012*dx:-.14)-angle)*ease;
      last=p;
      const size=p.s*(cap ? .90:1);
      c.save();c.translate(hx,hy);c.scale(size,size);c.rotate(angle);
      c.globalAlpha=alpha;hand(c);c.restore();
    }
    return {place,step,pose,overlay,consumes};
  };
})();
