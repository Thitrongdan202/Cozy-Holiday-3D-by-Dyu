/* Holiday Glow | Spring lantern & fireworks on the lake
   Classic script. All geometry, reflections and textures are generated locally.
   The mai diorama shares its ink and cel ramp with the Christmas cards. */
(() => {
  'use strict';
  const T=window.THREE;

  const {PI,cos,sin,sqrt,pow,abs,max,min,exp}=Math, tau=2*PI;
  const clamp=T.MathUtils.clamp, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const C=h=>new T.Color(h).convertSRGBToLinear();
  const polar=(r,y,a)=>V(r*sin(a),y,r*cos(a));
  const Y=V(0,1,0), X=V(1,0,0), Z=V(0,0,1);
  function random(seed) {
    return ()=> (seed=seed*16807%2147483647)/2147483647;
  }
  const {toon,ink,outline,contour}=window.HolidayInk;
  const flat=(hex,options={})=>toon(0,{emissive:C(hex),...options});
  const sphere=new T.SphereGeometry(1,32,20);
  function mesh(group,geometry,material,pos=V(),shadow=true) {
    const obj=new T.Mesh(geometry,material);
    obj.position.copy(pos);
    obj.castShadow=obj.receiveShadow=shadow;
    group.add(obj);
    return obj;
  }
  function ball(group,pos,size,mat,shadow=true) {
    const m=mesh(group,sphere,mat,pos,shadow);
    if (typeof size==='number') m.scale.setScalar(size);
    else m.scale.copy(size);
    return m;
  }
  function group(parent,pos=V()) {
    const g=new T.Group(); parent.add(g); g.position.copy(pos);return g;
  }
  function cylinder(g,y,rt,rb,height,m,n=32) {
    return mesh(g,new T.CylinderGeometry(rt,rb,height,n),m,V(0,y,0));
  }
  function path(g,points,r,m,segments=24,sides=9){
    const curve=new T.CatmullRomCurve3(points);
    return mesh(g,new T.TubeGeometry(curve,segments,r,sides),m);
  }
  // Generate a smooth surface, sharing normals across the longitude seam.
  function surface(nx,ny,fn,closed=true){
    const p=[],idx=[],uv=[],stride=nx+1;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,k=j*stride+i;
      fn(u,v).toArray(p,k*3);uv.push(u,v);
      if(i<nx&&j<ny)idx.push(k,k+1,k+stride,k+1,k+1+stride,k+stride);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    if(closed){
      const n=geo.attributes.normal;
      for(let j=0;j<=ny;j++){
        const k=j*stride, a=V().fromBufferAttribute(n,k).add(V().fromBufferAttribute(n,k+nx)).normalize();
        for(const i of [k,k+nx])n.setXYZ(i,a.x,a.y,a.z);
      }
    }
    return geo;
  }
  function instances(g,geo,m,items,shadow=true){
    const inst=new T.InstancedMesh(geo,m,items.length),tmp=new T.Object3D();
    items.forEach(({p,s,c,q},i)=>{
      tmp.position.copy(p);
      if(typeof s==='number')tmp.scale.setScalar(s);else tmp.scale.copy(s);
      if(q)tmp.quaternion.copy(q);else tmp.quaternion.identity();
      tmp.updateMatrix();inst.setMatrixAt(i,tmp.matrix);
      if(c)inst.setColorAt(i,c);
    });
    inst.castShadow=inst.receiveShadow=shadow;inst.frustumCulled=false;g.add(inst);
    return inst;
  }
  function texture(w,h,paint) {
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    paint(cv.getContext('2d'),w,h);
    const map=new T.CanvasTexture(cv);map.encoding=T.sRGBEncoding;
    return map;
  }
  function gradient(ctx,x,y,r,stops){
    const grad=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [t,col] of stops)grad.addColorStop(t,col);
    ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  const halo=texture(128,128,ctx=>gradient(ctx,64,64,64,[
    [0,'#ffffffff'],[.07,'#ffffffef'],[.16,'#ffffff9a'],[.34,'#ffffff44'],[.62,'#ffffff12'],[1,'#ffffff00']
  ]));
  function glow(parent,p,size,color,opacity){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,color:C(color),opacity,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
    sprite.position.copy(p);sprite.scale.setScalar(size);parent.add(sprite);return sprite;
  }
  const softShadow=texture(128,128,ctx=>gradient(ctx,64,64,64,[
    [0,'#ffffffff'],[.39,'#ffffffc9'],[.72,'#ffffff46'],[1,'#ffffff00']
  ]));
  function contact(parent,x,z,w,d,opacity){
    const m=flat(0x28172c,{map:softShadow,transparent:true,opacity,depthWrite:false});
    const obj=mesh(parent,new T.PlaneGeometry(w,d),m,V(x,.012,z),false);
    obj.rotation.x=-PI/2;
  }
  const focus=document.getElementById('focus');
  function visibility(canvas) {
    const card=canvas.closest('article');
    let visible=true;
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(canvas);
    return ()=>visible&&!document.hidden&&!card.hidden&&(!focus.open||card.parentNode===focus);
  }
  function lathe(g,shape,mat,n=80) {
    return mesh(g,new T.LatheGeometry(shape.map(([r,y])=>new T.Vector2(r,y)),n),mat);
  }
  function band(g,y,r,w,m) {
    const b=mesh(g,new T.TorusGeometry(r,w,8,80),m,V(0,y,0),false);
    b.rotation.x=PI/2;
    return b;
  }
// A painted spring night, sized to keep the distant lanterns clear of the crown.
  function springBackground(scene){
    let previous='';
    return (width,height,available,dpr)=>{
      const key=[width,height,available,dpr].join('/');
      if(key===previous)return;
      previous=key;
      const density=max(1.5,dpr||1),rand=random(126);
      const map=texture(Math.ceil(width*density),Math.ceil(height*density),(ctx,w,h)=>{
        const sky=available*density,u=max(.1,min(w/480,sky/300));
        const night=ctx.createLinearGradient(0,0,0,sky*.79);
        night.addColorStop(0,'#221833');
        night.addColorStop(.4,'#4f203d');
        night.addColorStop(.8,'#842f43');
        night.addColorStop(1,'#b55446');
        ctx.fillStyle=night;ctx.fillRect(0,0,w,h);
        gradient(ctx,.42*w,.51*sky,.48*w,[[0,'#c348343d'],[1,'#c3483400']]);
        for(let i=0;i<148;i++){
          const x=rand()*w,y=rand()*.71*sky,r=(.23+rand()**4*.81)*u;
          ctx.fillStyle=i%3?'#ffcf9270':'#fff4daa0';
          ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
          if(r>.83*u)gradient(ctx,x,y,6*r,[[0,'#ffb06666'],[1,'#ffb06600']]);
        }
        // Overlapping tiled eaves and warm windows along the distant street.
        for(let k=0;k<2;k++){
          const color=k?'#47233b':'#632a43';
          for(let x=-22*u;x<w;){
            const size=(21+rand()*29)*u;
            const y=sky*(.62+k*.068+.07*rand());
            ctx.fillStyle=color;ctx.fillRect(x,y,size,h-y);
            ctx.beginPath();ctx.moveTo(x-.15*size,y);
            ctx.quadraticCurveTo(x+.04*size,y+.03*size,x+.24*size,y-.25*size);
            ctx.lineTo(x+.77*size,y-.25*size);
            ctx.quadraticCurveTo(x+.95*size,y+.04*size,x+1.15*size,y);
            ctx.lineTo(x+.94*size,y+u);ctx.lineTo(x,y+u);ctx.fill();
            ctx.strokeStyle='#d886734d';ctx.lineWidth=.65*u;ctx.stroke();
            ctx.fillStyle=k?'#ffb7659a':'#e791607a';
            for(let i=0;i<5;i++)if(rand()>.32)ctx.fillRect(x+(.15+.15*i)*size,y+4*u,size*.083,4*u);
            x+=size;
          }
        }
        const lamps=texture(w,h,(c,W,H)=>{
          for(const [a,b,size] of [[.061,.197,20],[.159,.32,12],[.244,.115,8],
            [.771,.215,10],[.89,.366,19],[.98,.235,11]]){
            const x=a*w,y=b*sky,r=size*u;
            c.save();c.translate(x,y);c.scale(r,r);
            c.lineWidth=.06;c.strokeStyle='#ad6254';
            c.beginPath();c.moveTo(0,-H/r);c.lineTo(0,1.54);c.stroke();
            c.fillStyle='#d49455';c.fillRect(-.35,-.98,.7,1.96);c.fillRect(-.1,1.23,.2,.57);
            c.beginPath();c.ellipse(0,0,1,.89,0,0,tau);
            c.fillStyle='#c93336';c.fill();
            gradient(c,0,0,1.24,[[0,'#ffbc6e'],[.56,'#fd6c3880'],[1,'#91233d00']]);
            c.lineWidth=.035;c.strokeStyle='#9420389c';
            for(const s of [-1,1]){
              c.beginPath();c.moveTo(.23*s,-.86);c.quadraticCurveTo(1.07*s,0,.23*s,.86);c.stroke();
            }
            c.restore();
            gradient(ctx,x,y,r*2.76,[[0,'#ff6f3355'],[1,'#ff6f3300']]);
          }
        });
        ctx.filter='blur('+1.13*u+'px)';ctx.globalAlpha=.62;
        ctx.drawImage(lamps.image,0,0);lamps.dispose();
      });
      if(scene.background)scene.background.dispose();
      scene.background=map;
    };
  }

  function tableAndPot(scene,world,gold,rand){
    const grainMap=texture(1024,512,(ctx,w,h)=>{
      const grain=random(64);
      ctx.fillStyle='#502838';ctx.fillRect(0,0,w,h);
      for(let i=0;i<130;i++){
        const y=grain()*h,x=grain()*w;
        ctx.strokeStyle=i%3?'#e3927d21':'#2d192c78';ctx.lineWidth=1+grain()*2;
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+60,y-3,x+grain()*200,y);ctx.stroke();
      }
    });
    grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping;grainMap.repeat.set(5,3);
    const table=mesh(scene,new T.PlaneGeometry(32,13),toon(0xffffff,{map:grainMap}),V(0,-.006,2.8));
    table.rotation.x=-PI/2;table.castShadow=table.receiveShadow=false;
    contact(scene,0,0,6.4,5.9,.77);
    const base=lathe(world,[[.001,0],[2.08,0],[2.23,.028],[2.32,.115],[2.31,.165],
      [2.26,.2],[.001,.2]],toon(0x88473b),112);
    base.castShadow=false;
    contour(base,.022);
    band(world,.135,2.322,.013,gold);
    band(world,.201,2.137,.009,toon(0xc98050));
    const top=group(world,V(0,.2,0));
    contact(top,0,0,2.38,1.86,.74);
    const pot=lathe(top,[[.01,.002],[.51,.002],[.547,.02],[.556,.081],[.58,.105],[.625,.122],[.7,.188],[.76,.27],
      [.819,.39],[.855,.518],[.866,.612],[.867,.685],[.887,.715],[.91,.737],[.907,.773],
      [.883,.795],[.827,.795],[.799,.764],[.78,.638]],toon(0xfff1db),112);
    outline(pot,1.032,.436);
    for(const [y,r,t] of [[.047,.555,.023],[.112,.6,.013],[.653,.866,.012],[.742,.91,.024],[.79,.883,.014]])band(top,y,r,t,gold);
    // Gold five-petal motifs follow the curvature of the porcelain.
    for(let i=0;i<6;i++){
      const badge=group(top,polar(.833,.423,i*tau/6));
      badge.rotation.order='YXZ';
      badge.rotation.y=i*tau/6;
      badge.rotation.x=.305;
      for(let j=0;j<5;j++){
        const a=j*tau/5;
        const mark=ball(badge,V(.075*sin(a),.075*cos(a),.002),V(.044,.057,.011),gold,false);
        mark.rotation.z=-a;
      }
      ball(badge,V(0,0,.009),.022,gold,false);
    }
    cylinder(top,.717,.803,.803,.045,toon(0x452329),80);
    const stones=[];
    for(let i=0;i<145;i++){
      const r=.734*sqrt(rand()),p=polar(r,.741,rand()*tau),s=.023+.047*rand();
      stones.push({p,s:V(s,s*.53,s*.81),c:C([0x6c442e,0x97523b,0x593428,0x503032,0x938245][i%5])});
    }
    instances(top,new T.SphereGeometry(1,7,4),toon(0xffffff),stones,false);
    return top;
  }

  function lamp(top,brass) {
    const g=group(top,V(-1.348,0,.558));
    const lacquer=toon(0x762e37);
    contact(g,0,0,1.17,.99,.76);
    outline(cylinder(g,.066,.26,.294,.124,lacquer),1.05);
    band(g,.112,.27,.017,brass);
    const paper=toon(0xffb645,{emissive:C(0xff8e28),emissiveIntensity:.56});
    const shell=surface(72,50,(u,v)=>{
      const r=.19+.17*pow(sin(PI*v),.75)+.006*sin(14*tau*v);
      return polar(r,.135+.654*v,tau*u);
    });
    outline(mesh(g,shell,paper,V(),false),1.05,.461);
    const ribs=toon(0xd86b31);
    for(let i=0;i<12;i++){
      const a=i*tau/12,points=[];
      for(let k=0;k<=12;k++){
        const t=k/12;points.push(polar(.196+.17*pow(max(0,sin(PI*t)),.75),.135+.654*t,a));
      }
      path(g,points,.009,ribs,16,5).castShadow=false;
    }
    for(const y of [.145,.787])cylinder(g,y,.219,.221,.054,brass);
    outline(cylinder(g,.844,.133,.215,.086,lacquer),1.05);
    cylinder(g,.889,.104,.117,.033,brass);
    const ring=mesh(g,new T.TorusGeometry(.152,.016,8,36),brass,V(0,1,0));
    ring.rotation.y=.31;contour(ring,.009);
    const light=new T.PointLight(C(0xffa347),1.16,3.22,2);
    light.position.set(.195,.546,.085);g.add(light);
    glow(g,V(0,.459,.01),2.21,0xff8f28,.58);
    glow(g,V(0,.446,.29),.98,0xffce79,.63);
    return light;
  }

  // A shallow closed petal has a readable silhouette from either side.
  // The two flat pigments are baked into the mesh shared by every blossom.
  function petalGeometry(){
    const geo=new T.SphereGeometry(1,12,8),p=geo.attributes.position,colors=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      p.setXYZ(i,.455*x*(1+.23*y),.525+.507*y,.059*z+.095*y*y+.073*y);
      C(y<-.23?0xffac20:0xffdb49).toArray(colors,i*3);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    return geo;
  }
  function envelope(parent,anchor,metal,i){
    const holder=group(parent,anchor),w=.26,h=.396;
    const silk=toon(0xb12b40);
    const design=texture(192,288,(c,W,H)=>{
      c.fillStyle='#dc3040';c.fillRect(0,0,W,H);
      c.strokeStyle='#ffcf6a';c.lineWidth=8;c.strokeRect(10,10,W-20,H-20);
      c.beginPath();c.moveTo(12,27);c.quadraticCurveTo(96,120,180,27);c.stroke();
      c.save();c.translate(96,154);c.rotate(PI/4);c.lineWidth=4;c.strokeRect(-44,-44,88,88);c.restore();
      c.fillStyle='#ffdc85';
      for(let k=0;k<5;k++){
        const a=k*tau/5;
        c.beginPath();c.ellipse(96+sin(a)*19,154-cos(a)*19,10,15,a,0,tau);c.fill();
      }
      c.beginPath();c.arc(96,154,7,0,tau);c.fill();
    });
    path(holder,[V(),V(.002,-.107,.009),V(0,-.188,0)],.007,metal,9,5);
    const packet=outline(mesh(holder,new T.BoxGeometry(w,h,.022),silk,V(0,-.373,0)),1.05);
    const foil=toon(0xffffff,{map:design,emissiveMap:design,emissive:C(0xffffff),emissiveIntensity:.195});
    for(const s of [-1,1]){
      const face=mesh(packet,new T.PlaneGeometry(w,h),foil,V(0,0,s*.0115),false);
      if(s<0)face.rotation.y=PI;
    }
    ball(holder,V(0,-.162,0),.027,metal,false);
    holder.rotation.y=(i-1.4)*.26;
    return holder;
  }


  function apricot(top,metal,rand) {
    const woodPos=[],woodIx=[],woodUV=[],woodTint=[];
    const petals=[],pollen=[],filaments=[],hearts=[],buds=[],leaves=[],packets=[];
    const petal=petalGeometry();
    const honey=toon(0xffffff,{vertexColors:true,emissive:C(0xffab0d),emissiveIntensity:.24});
    const bark=toon(0x9d5940,{vertexColors:true});
    // Taper each Frenet ring along arc length. Merge all woody branches into
    // one indexed buffer so the entire bonsai needs just one bark draw call.
    function stem(nodes,r0,r1,steps=18,sides=8){
      const curve=new T.CatmullRomCurve3(nodes);
      const tube=new T.TubeGeometry(curve,steps,1,sides,false);
      const a=tube.attributes.position,base=woodPos.length/3;
      const p=V(),phase=rand()*tau;
      for(let j=0;j<=steps;j++){
        const f=j/steps,o=curve.getPointAt(f);
        const r=r1+(r0-r1)*pow(1-f,1.14);
        for(let k=0;k<=sides;k++){
          const u=k/sides,b=cos(u*tau*5+f*3.7+phase)+.42*sin(u*tau*3-f*8);
          p.fromBufferAttribute(a,j*(sides+1)+k).sub(o).multiplyScalar(r*(1+.093*b)).add(o);
          woodPos.push(p.x,p.y,p.z);woodUV.push(u,f);
          const shade=b<-.43?.85:1;
          woodTint.push(shade,shade,shade);
        }
      }
      for(const k of tube.index.array)woodIx.push(k+base);
      tube.dispose();return curve;
    }
    function flower(p,dir,size){
      const n=dir.clone().normalize(),rot=new T.Quaternion().setFromUnitVectors(Z,n);
      const phi=rand()*tau;
      for(let k=0;k<5;k++){
        const spin=phi+tau*k/5+(rand()-.5)*.14;
        const q=rot.clone().multiply(new T.Quaternion().setFromAxisAngle(Z,spin))
          .multiply(new T.Quaternion().setFromAxisAngle(X,(rand()-.5)*.144));
        petals.push({p,q,s:size*(.94+.12*rand()),c:C(k%2?0xfffff4:0xfff6c8)});
      }
      hearts.push({p:p.clone().addScaledVector(n,.079*size),s:V(.249,.249,.219).multiplyScalar(size),q:rot});
      for(let j=0;j<8;j++){
        const a=j*tau/8+phi;
        const local=V(.247*sin(a),.247*cos(a),.264+rand()*.098).multiplyScalar(size);
        const point=local.applyQuaternion(rot).add(p);
        pollen.push({p:point,s:size*.062});
        const root=p.clone().addScaledVector(n,.106*size);
        const stalk=point.clone().sub(root);
        filaments.push({p:root.lerp(point,.5),s:V(.012*size,stalk.length(),.012*size),
          q:new T.Quaternion().setFromUnitVectors(Y,stalk.normalize())});
      }
    }
    function shoot(curve,f,side,scale){
      const p=curve.getPointAt(f),d=curve.getTangentAt(f);
      const v=V(side*(.5+rand()*.7),.15+rand(),rand()*2-1).addScaledVector(d,.46).normalize();
      const q=new T.Quaternion().setFromUnitVectors(Y,v);
      const len=.13*scale;
      const tip=p.clone().addScaledVector(v,len*.67);
      buds.push({p:tip,s:V(.032,.064,.032).multiplyScalar(scale),q,c:C(rand()<.42?0xc6cc42:0x7aaa39)});
      if(rand()>.29){
        const out=v.clone().add(V(.4*side,-.36,.31)).normalize();
        leaves.push({p,q:new T.Quaternion().setFromUnitVectors(Y,out),s:scale*.218,c:C(rand()<.5?0x8fa439:0x477338)});
      }
    }
    function cluster(curve,strength){
      const n=1+Math.floor(rand()*2);
      for(let j=0;j<n;j++){
        const t=.37+.61*(j+.23*rand())/(n-.56);
        const p=curve.getPointAt(min(1,t)),phi=rand()*tau;
        const direction=V(.78*cos(phi),.18+rand()*.69,.93*sin(phi)).normalize();
        direction.z=(rand()<.69?1:-1)*(abs(direction.z)+.83);
        direction.normalize();
        const center=p.clone().addScaledVector(direction,.092);
        const radius=(.134+rand()*.064)*strength;
        flower(center,direction,radius);
        if(j===1&&rand()<.35){
          const other=V(-direction.x,.36,-direction.z).normalize();
          flower(p.clone().addScaledVector(other,.083),other,radius*.83);
        }
      }
      shoot(curve,.48,1,.95);shoot(curve,1,-1,.95+rand()*.47);
    }
    for(let k=0;k<8;k++){
      const a=k*tau/8;
      stem([V(-.095,.978,.004),polar(.22,.815,a),polar(.388,.76,a+.24),polar(.616,.724,a+.32)],.102,.018,12);
    }
    const trunk=stem([
      V(0,.696,0),V(-.131,1.004,.013),V(-.334,1.322,.063),V(-.297,1.566,.079),
      V(.082,1.845,.036),V(.364,2.174,-.064),V(.279,2.526,-.01),V(-.121,2.854,.109),
      V(-.218,3.159,.078),V(.083,3.448,-.04),V(.285,3.727,-.071),V(.19,4.018,-.04),
      V(.375,4.34,.01),V(.652,4.62,.09)
    ],.228,.016,80,17);
    // Offset branch scaffolds give the crown several distinct silhouettes.
    function limb(t,tips,radius,count,packetT=0) {
      const pts=[trunk.getPointAt(t),...tips.map(p=>V(...p))];
      const branch=stem(pts,radius,.012,30,10);
      if(packetT)packets.push(envelope(top,branch.getPointAt(packetT),metal,packets.length));
      for(let k=0;k<count;k++){
        const f=.22+.76*k/(count-1);
        const start=branch.getPointAt(f),d=branch.getTangentAt(f);
        const side=k%2?1:-1;
        const a=Math.atan2(d.x,d.z)+side*(.59+.89*rand());
        const l=(.28+rand()*.42)*(1.24-.5*f);
        const mid=start.clone().add(polar(l*.62,l*(.14+.38*rand()),a));
        const end=mid.clone().add(polar(l*.39,l*(.24+.34*rand()),a+.37*side));
        const twig=stem([start,mid,end],.031*(1.21-.46*f),.006,9,6);
        cluster(twig,.998+rand()*.16);
        if(k%2===0){
          const base=twig.getPointAt(.41);
          const fork=stem([base,base.clone().add(polar(.17,.061,a-side*1.26)),
            base.clone().add(polar(.28,.28,a-side*1.08))],.014,.004,7,5);
          shoot(fork,.92,side,1.07);
          const q=fork.getPointAt(.66);
          flower(q,V(side*.38,.47,rand()-.23),.113+.04*rand());
        }
      }
    }
    limb(.202,[[-.744,1.79,.12],[-1.144,1.85,.26],[-1.589,2.087,.34],[-2.086,2.047,.27],[-2.42,2.337,.19]],.106,7,.737);
    limb(.293,[[.504,1.915,.183],[.962,1.838,.4],[1.314,1.942,.54],[1.866,1.984,.64],[2.19,2.27,.561]],.099,7,.935);
    limb(.321,[[.14,2.13,-.62],[-.28,2.327,-1.053],[-.632,2.338,-1.44],[-.883,2.675,-1.72]],.093,5);
    limb(.405,[[.876,2.592,-.23],[1.394,2.57,-.33],[1.798,2.924,-.43],[2.16,3.085,-.26]],.101,7,.594);
    limb(.494,[[.137,2.694,.44],[.306,2.833,.976],[.666,2.86,1.293],[.94,3.102,1.608]],.068,5);
    limb(.507,[[-.58,2.866,-.13],[-1.04,2.873,-.293],[-1.401,3.229,-.313],[-1.897,3.366,-.381]],.086,6,.552);
    limb(.604,[[-.555,3.291,.46],[-.563,3.58,.829],[-.968,3.734,1.225]],.058,4);
    limb(.638,[[.129,3.514,-.635],[.518,3.61,-1.028],[.57,3.991,-1.501]],.049,4);
    limb(.743,[[.648,3.675,.078],[1.09,3.803,.098],[1.47,4.158,.23]],.064,5,.589);
    limb(.832,[[-.279,4.178,-.005],[-.838,4.143,-.093],[-1.092,4.429,.019]],.047,5);
    limb(.921,[[.133,4.467,.193],[.01,4.745,.264]],.033,3);
    cluster(trunk,.97);
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(woodPos,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(woodUV,2));
    geom.setAttribute('color',new T.Float32BufferAttribute(woodTint,3));
    geom.setIndex(woodIx);geom.computeVertexNormals();contour(mesh(top,geom,bark),.013).receiveShadow=false;
    const leaf=surface(4,7,(u,v)=>V((u-.5)*.521*sin(PI*v),v,sin(v*PI)*(.16-.23*abs(u-.5))),false);
    instances(top,leaf,toon(0xffffff,{side:T.DoubleSide}),leaves);
    instances(top,new T.SphereGeometry(1,9,7),toon(0xffffff),buds);
    instances(top,petal,honey,petals,false);
    const pen=petal.clone(),pos=pen.attributes.position;
    for(let i=0;i<pos.count;i++){
      pos.setXYZ(i,pos.getX(i)*1.102,.52+(pos.getY(i)-.52)*1.081,pos.getZ(i)*1.08);
    }
    instances(top,pen,ink,petals,false);
    instances(top,new T.SphereGeometry(1,9,6),flat(0xe96d13),hearts,false);
    instances(top,new T.CylinderGeometry(1,1,1,3),flat(0xeb6c11),filaments,false);
    instances(top,new T.SphereGeometry(1,5,4),flat(0xff9a15),pollen,false);
    return {packets,petal,honey};
  }


  function maiScene(){
    const canvas=document.getElementById('canvas-mai'),slider=document.getElementById('slider-mai');
    const visible=visibility(canvas),rand=random(7813);
    const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
    if(!gl){
      const info=document.createElement('span');info.className='gpu-warning';
      info.textContent='Bật WebGL 2 trong trình duyệt để xem cây mai 3D.';canvas.after(info);return;
    }
    const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.toneMapping=T.NoToneMapping;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.setClearColor(0x2c0717);
    const scene=new T.Scene(),world=group(scene);
    world.name='MaiTurntable';
    const camera=new T.PerspectiveCamera(36,1,.1,46);
    const target=V(0,2.512,0);camera.position.set(0,4.862,12.19);camera.lookAt(target);
    const key=new T.DirectionalLight(C(0xfff5df),.756);
    key.position.set(4.58,7.8,4.96);key.target.position.set(0,1.68,0);
    key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:.42,far:17});
    key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00032;key.shadow.normalBias=.011;
    scene.add(key,key.target,new T.AmbientLight(C(0xd3c6ff),.446));
    const backdrop=springBackground(scene);
    const gold=toon(0xf1b854,{emissive:C(0x5c2f09)});
    const top=tableAndPot(scene,world,gold,rand);
    const lampLight=lamp(top,gold);
    const {petal,honey,packets}=apricot(top,gold,rand);
    const cat=window.createHolidayCat3D({accessory:'tet'});
    cat.group.scale.setScalar(.664);
    cat.group.position.set(1.555,0,.604);
    cat.group.rotation.y=-.809;
    // Adjust only this instance's head. The shared cat animates yaw and roll.
    const chest=cat.group.children.find(child=>child.isGroup);
    const head=chest?.children.find(child=>child.isGroup);
    if(head)head.rotation.x=-.517;
    cat.group.traverse(part=>{if(part.isMesh)part.receiveShadow=false;});
    top.add(cat.group);
    const paletteStrip=window.FestiveUI.addCatPalette(canvas,cat.setPalette);
    contact(cat.group,0,0,2.14,1.87,.63);
    contact(cat.group,0,.53,1.28,.62,.45);
    contact(cat.group,-.701,-.56,1.36,.78,.44);
    const falling=Array.from({length:23},()=>({
      x:rand()*8.9-4.45,y:rand()*6.2,z:rand()*5.2-2.6,
      size:.062+rand()*.063,speed:.36+rand()*.44,phase:rand()*tau
    }));
    const freePetal=honey.clone();
    freePetal.emissiveIntensity=.48;
    const loose=new T.InstancedMesh(petal,freePetal,falling.length);
    loose.frustumCulled=false;scene.add(loose);
    const instance=new T.Object3D();
    const fallen=[];
    for(let i=0;i<30;i++){
      const r=1.015+rand()*1.123,p=polar(r,.214,rand()*tau);
      if(p.distanceTo(cat.group.position)<.68||p.distanceToSquared(V(-1.348,0,.558))<.22)continue;
      fallen.push({p,s:.061+rand()*.06,q:new T.Quaternion().setFromEuler(new T.Euler(-PI/2,rand()*.33,rand()*tau))});
    }
    instances(world,petal,freePetal,fallen,false);
    let prev=0,clock=0,theta=0,goal=0,velocity=0,autoSpeed=0;
    let shadowTime=0;
    let active=null,syncing=false,auto=false,hold=false,dirty=true,lost=false;
    const wrap=a=>((a+180)%360+360)%360-180;
    canvas.style.touchAction='pan-y';canvas.style.cursor='grab';
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});
    canvas.addEventListener('webglcontextrestored',()=>{dirty=true;lost=false;});
    function sync(){
      const angle=Math.round(wrap(goal));
      if(slider.valueAsNumber===angle)return;
      syncing=true;slider.value=angle;
      slider.dispatchEvent(new Event('input',{bubbles:true}));syncing=false;
    }
    canvas.onpointerdown=e=>{
      if(active||e.button!==0)return;
      velocity=0;autoSpeed=0;
      active={id:e.pointerId,x:e.clientX,start:goal,width:canvas.getBoundingClientRect().width,t:e.timeStamp};
      canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
    };
    canvas.onpointermove=e=>{
      if(e.pointerId!==active?.id)return;
      const next=active.start+(e.clientX-active.x)*305/active.width;
      velocity=clamp(.55*velocity+.45*(next-goal)/max(.008,(e.timeStamp-active.t)*.001),-435,435);
      goal=next;active.t=e.timeStamp;sync();
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(e.pointerId!==active?.id)return;
      if(e.timeStamp-active.t>82||e.type==='pointercancel')velocity=0;
      active=null;canvas.style.cursor='grab';
    };
    slider.addEventListener('pointerdown',()=>{hold=true;velocity=0;autoSpeed=0;});
    for(const event of ['pointerup','pointercancel','lostpointercapture','blur']){
      slider.addEventListener(event,()=>{hold=false;});
    }
    window.FestiveScenes.mai={
      setState({angle,spin}){
        auto=spin;
        if(!syncing && angle!==Math.round(wrap(goal)) && abs(wrap(angle-goal))>.5){
          goal+=wrap(angle-goal);velocity=0;
        }
      },
      resize({width,height,dpr}){
        const available=canvas.parentNode.querySelector('.dock').offsetTop;
        backdrop(width,height,available,dpr);
        const spinButton=document.getElementById('mai-spin-btn');
        const reserve=spinButton.offsetLeft-width/2 < 1.62*(available-10)/6.68
          ? max(0,spinButton.offsetTop+spinButton.offsetHeight-.12*available) : 0;
        const scale=min((available-reserve-10)/6.68,width/6.78);
        const lens=scale*camera.position.distanceTo(target);
        camera.fov=360/PI*Math.atan(height/(2*lens));
        // Keep the high branches clear of the swatches on narrow cards.
        const clearance=paletteStrip.offsetLeft-width/2;
        const shift=clamp(1.94*scale+5-clearance,0,width*.065);
        camera.setViewOffset(width,height,shift,(height-available-reserve)/2+2,width,height);
        renderer.setSize(canvas.width,canvas.height,false);
        dirty=true;
      },
      render(time){
        if(lost||!visible())return;
        const dt=clamp((time-prev)*.001,0,.05);prev=time;clock+=dt;
        if(!active&&!hold){
          autoSpeed+=((auto?10.6:0)-autoSpeed)*(1-exp(-5.5*dt));
          const decay=exp(-6.46*dt);
          goal+=velocity*(1-decay)/6.46+autoSpeed*dt;
          velocity*=decay;
          if(abs(velocity)+abs(autoSpeed)>.045)sync();
        }
        const change=goal-theta;
        if(abs(change)>.002){
          theta+=change*(1-exp(-(active?22:13)*dt));dirty=true;
        }
        world.rotation.y=theta*PI/180;
        cat.update(clock);
        for(let i=0;i<packets.length;i++){
          const p=packets[i];
          p.rotation.z=.097*sin(clock*1.85+i*1.4)+.038*sin(clock*2.97+i);
          p.rotation.y=(i-2)*.22+.18*sin(clock*1.32+i*2.141);
        }
        lampLight.intensity=1.14+.055*sin(clock*4)+.038*sin(clock*7.86);
        for(let i=0;i<falling.length;i++){
          const f=falling[i],a=clock*f.speed+f.phase;
          const h=(f.y+6.2-(clock*f.speed)%6.2)%6.2;
          instance.position.set(f.x+.406*sin(a*2.23)+.14*cos(a*3.8),h+.23,f.z+.24*sin(a));
          instance.rotation.set(a*2.67,a*1.12,a*1.4+sin(a*3.26));
          instance.scale.setScalar(f.size*min(1,h*3,(6.2-h)*3));
          instance.updateMatrix();loose.setMatrixAt(i,instance.matrix);
        }
        loose.instanceMatrix.needsUpdate=true;
        if(dirty||clock-shadowTime>=1/16){
          renderer.shadowMap.needsUpdate=true;
          shadowTime=clock;
        }
        renderer.render(scene,camera);dirty=false;
      }
    };
  }


  // Midnight lake. All drawing coordinates use CSS pixels. Backing buffers
  // are DPR-sized, including the sky sampled by the water below the ridge.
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
    const rand=random(2739),sky=buffer(w,h,dpr),ridge=buffer(w,h,dpr);
    const unit=max(.85,min(w/480,h/203)),stars=[],village=[];
    wash(sky,w,h,[[0,'#070d22'],[.39,'#151936'],[.72,'#2c2c54'],[.91,'#675276'],[1,'#ab7689']]);
    gradient(sky,w*.334,h*.994,w*.46,[[0,'#ebada257'],[.47,'#a16baf20'],[1,'#49274f00']]);
    // Faint belt of stardust, with several warmer pinpoints shining through it.
    sky.globalCompositeOperation='source-over';
    for(let i=0;i<108;i++){
      const x=rand()*w,y=h*(.968-x/w*.8+(rand()-.5)*.335);
      const r=h*(.026+.19*rand());
      gradient(sky,x,y,r,[[0,'#47336609'],[1,'#18274300']]);
    }
    for(let i=0;i<575;i++){
      const x=rand()*w,y=rand()*h*.93,r=(.108+.458*rand()**3)*unit;
      sky.fillStyle='rgba(226,223,248,'+(.13+rand()*.7)+')';
      sky.beginPath();sky.arc(x,y,r,0,tau);sky.fill();
      if(r>unit*.492){
        gradient(sky,x,y,r*4,[[0,'#efe4ff45'],[1,'#c6d6ff00']]);
        stars.push({x,y,phase:rand()*tau});
      }
    }
    const mx=w*.168,my=h*.304,mr=unit*12.5;
    sky.globalCompositeOperation='source-over';
    gradient(sky,mx,my,mr*5.8,[[0,'#ffe6ba3f'],[.33,'#fff2d416'],[1,'#d9d5ff00']]);
    const moon=buffer(4*mr,4*mr,dpr);
    moon.fillStyle='#fff1c9';
    moon.beginPath();moon.arc(2*mr,2*mr,mr,0,tau);moon.fill();
    moon.globalCompositeOperation='destination-out';
    moon.beginPath();moon.arc(mr*2.375,mr*1.694,mr*1.038,0,tau);moon.fill();
    sky.drawImage(moon.canvas,mx-2*mr,my-2*mr,4*mr,4*mr);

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
        ridge.lineTo(u*w,h*(1-max(.015,amount*rise)));
      }
      ridge.lineTo(w,h);ridge.closePath();
      ridge.fillStyle='#'+color.toString(16).padStart(6,'0');ridge.fill();
      if(layer<3){
        const fog=ridge.createLinearGradient(0,h*.72,0,h);
        fog.addColorStop(0,'#cb92b900');fog.addColorStop(1,'#b693bb4e');
        ridge.fillStyle=fog;ridge.fill();
      }
    }
    for(let i=0;i<107;i++){
      const zone=[.094,.252,.664,.87,.93][i%5];
      const x=w*(zone+(rand()+rand()-1)*.093), y=h-(.45+rand()*3.34)*unit;
      const r=(.21+rand()*.74)*unit;
      ridge.fillStyle=rand()>.23?'#fbc68d':'#f6eee3';
      ridge.fillRect(x,y,1.23*r,r);
      gradient(ridge,x,y,r*3.8,[[0,'#ffb56562'],[1,'#ffac5300']]);
      if(i%5===0)village.push(x);
    }
    return {sky:sky.canvas,ridge:ridge.canvas,stars,village,mx,unit};
  }

  const palette=['#ffd58d','#fff3d7','#f7ac99','#f88a9a','#ffe9ef','#db526a','#edaf59'];
  const dots=palette.map(color=>{
    const c=buffer(40,40);
    gradient(c,20,20,20,[[0,'#fffdf7'],[.082,color],[.197,color+'95'],[.45,color+'30'],[1,color+'00']]);
    return c.canvas;
  });
  function dot(ctx,x,y,r,color,opacity){
    if(opacity<.004)return;
    ctx.globalAlpha=min(1,opacity);
    ctx.drawImage(dots[color],x-r,y-r,2*r,2*r);
  }
  function water(ctx,frame,land,w,h,H,dpr,time,bursts){
    const depth=H-h,unit=land.unit;
    ctx.save();ctx.translate(0,h);
    wash(ctx,w,depth,[[0,'#272345'],[.26,'#131733'],[.74,'#0c1126'],[1,'#070b1d']]);
    // Mirror the completed sky (including the moving trails), compress it
    // toward the horizon, and offset each narrow strip by two travelling waves.
    ctx.save();ctx.translate(0,depth);ctx.scale(1,-1);
    const top=frame.height;
    for(let y=0;y<depth;){
      const v=y/depth,dy=min(depth-y,(.92+v*1.97)*max(1,unit*.78));
      const a=sin(2.12*y+time*2.4)+sin(y*.629-time*1.96)+.58*sin(y*7.25+time);
      const wobble=unit*(.53+6.988*v)*a;
      const sourceY=clamp(top*(1-pow((y+dy)/depth,.707))+(1+v*8)*a*dpr,0,top-2);
      const srcH=min(top-sourceY,max(1,dy*top/depth));
      ctx.globalAlpha=.62-.328*v;
      ctx.drawImage(frame,0,sourceY,frame.width,srcH,wobble-4*unit,depth-y-dy,w+8*unit,dy+.36);
      y+=dy;
    }
    ctx.restore();
    ctx.globalCompositeOperation='lighter';
    for(const x of land.village){
      ctx.fillStyle='#ec9965';
      for(let i=0;i<5;i++){
        ctx.globalAlpha=.5*(1-i*.153);
        ctx.fillRect(x+sin(time*1.4+i*8+x)*unit,i*1.47*unit,(1+sin(i+x)+1)*unit,.64*unit);
      }
    }
    // Broken columns of specular reflections from the moon and active shells.
    function onLake(x,light,power,reach,phase){
      if(power<.01)return;
      ctx.fillStyle=light;
      for(let i=0;i<64;i++){
        const v=(i+.47)/64;
        const y=depth*reach*v;
        const k=sin(i*52.14+phase+time*2.42);
        const drift=unit*(.6+v)*(sin(i*7.51+time*1.45)*8+k*7.9);
        const width=unit*(1+v*7)*(1.16+.87*sin(i*.81+time*2.27));
        ctx.globalAlpha=power*(.18+.82*k*k)*(1-v);
        ctx.fillRect(x+drift-width/2,y,width,(.47+v*.68)*unit);
      }
    }
    onLake(land.mx,'#f9d6a3',.343,.84,.24);
    for(const b of bursts){
      const t=b.age;
      const brightness=(.55*exp(-t*6)+.38*exp(-t*.93))*min(1,max(0,b.life-t));
      onLake(b.x*w,palette[b.tint],brightness,.912,b.x*563);
      if(t<.5){
        ctx.globalAlpha=.28*exp(-t*8);
        gradient(ctx,w*b.x,0,h*.6,[[0,palette[b.tint]],[1,palette[b.tint]+'00']]);
      }
    }
    ctx.restore();
  }


  // Analytic drag and gravity keep the arc independent of refresh rate.
  // Each sample is evaluated at its actual age so trails survive zooming.
  function bloom(shot,rand){
    const type=shot.type,heart=type===1,willow=type===2,rose=type===3;
    const count=willow?108:heart?148:rose?171:158;
    const b={x:shot.x,y:shot.y,age:0,type,tint:[0,3,0,2][type],life:0,spokes:[]};
    for(let i=0;i<count;i++){
      const a=tau*(i+rand()*.26)/count;
      const depth=rand()*2-1;
      const spread=sqrt(1-depth*depth);
      let vx,vy,color,drag,gravity,length,life;
      const amplitude=shot.size;
      const noise=rand();
      if(heart){
        const r=(i%5===0?.78:1)*(.981+.038*noise)*amplitude;
        vx=.578*sin(a)**3*r;
        vy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2.3)*.0368*r;
        color=i%7===0?4:i%3===0?5:3;
        drag=1.56;gravity=.108;life=1.55+.61*rand();length=.21;
      }else if(willow){
        const speed=(.46+.23*spread+.09*noise)*amplitude;
        vx=cos(a)*speed;vy=sin(a)*speed*.71-.347*amplitude;
        color=i%6===0?1:i%3===0?6:0;
        drag=1.76;gravity=.816;life=2.11+1.36*rand();length=.65+.56*rand();
      }else{
        const ring=rose?(.72+.19*cos(5*a)+.12*noise):1;
        const scale=(i%4===0?.53:1)*(.63+.18*noise)*(.43+.57*spread)*amplitude*ring;
        vx=cos(a)*scale;vy=sin(a)*scale-.069;
        color=rose?(i%4===0?4:i%3===0?3:2):[0,0,1,2,3,4,5,6][Math.floor(rand()*8)];
        drag=1.41+.23*noise;gravity=.236+.085*rand();
        life=1.28+1.06*rand();length=.246+.342*rand();
      }
      b.life=max(b.life,life);
      b.spokes.push({vx,vy,color,drag,gravity,length,life,phase:rand()*tau,size:.68+.69*rand()});
    }
    return b;
  }

  function drawBurst(ctx,b,w,h,u){
    const cx=b.x*w,cy=b.y*h,t=b.age,willow=b.type===2;
    const f=exp(-t*7.8);
    ctx.globalAlpha=.228*f+.051*exp(-t);
    gradient(ctx,cx,cy,h*(.76+t*.18),[[0,palette[b.tint]],[1,palette[b.tint]+'00']]);
    dot(ctx,cx,cy,(.092+.44*exp(-t*4))*h,b.tint,.69*exp(-t*3.55));
    dot(ctx,cx,cy,h*.147,1,1.5*f);
    ctx.lineCap='round';
    for(const s of b.spokes){
      if(t>=s.life)continue;
      const age=t/s.life,fade=(1-pow(age,1.55))**1.23;
      const flicker=.68+.32*sin(s.phase+27*t+5*sin(s.phase*7+t*2));
      // Avoid a white disk while the first few sparks still overlap.
      const open=.09+.91*T.MathUtils.smoothstep(t,.035,.524);
      const shine=open*fade*(1-age+age*flicker);
      const k=s.drag,g=s.gravity/k;
      const spread=(1-exp(-k*t))/k;
      const x=cx+s.vx*spread*h,y=cy+(s.vy*spread+g*(t-spread))*h;
      if(y>h*1.34)continue;
      const trail=min(t,s.length*(.954+.22*sin(s.phase+t*4)));
      let px=x,py=y;
      const parts=willow?8:4;
      ctx.strokeStyle=palette[s.color];
      ctx.lineWidth=u*s.size*(willow?.91:.978);
      for(let j=1;j<=parts;j++){
        const z=j/parts,q=t-trail*z,d=(1-exp(-k*q))/k;
        const tx=cx+s.vx*d*h,ty=cy+(s.vy*d+g*(q-d))*h;
        ctx.globalAlpha=shine*(1.05-z)**1.45*(willow?.97:.91);
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(tx,ty);ctx.stroke();
        if(j<parts && (willow || s.phase>3.7) && sin(q*42+s.phase+j*8)>.135){
          dot(ctx,tx,ty,u*s.size*2.23,s.color,open*fade*(1-z)*.82);
        }
        px=tx;py=ty;
      }
      dot(ctx,x,y,u*s.size*(3.86-.89*age),s.color,shine*1.16);
      if(flicker>.62){
        ctx.fillStyle=palette[s.color];
        ctx.globalAlpha=shine;
        const r=u*s.size*(1-.41*age);
        ctx.fillRect(x-r*.52,y-r*.52,r,r);
      }
    }
  }

  // Foreground in local brush units, with the kitten's seat at (0, 0).
  // The pier and paper flecks are static. Rebuild them only on resize.
  function lakeside(w,H,dockTop,dpr,pets){
    const scale=min(w/456,dockTop/301);
    if(!(scale>0))return ()=>{};
    const x=.805*w,y=dockTop-18*scale;
    pets.place(0,x,y,scale);
    const rand=random(713),ink='#28243c';
    const leftPx=max(0,Math.floor(x-70*scale-.72*(H-y)-10));
    const topPx=max(0,Math.floor(y-16*scale));
    const pier=buffer(w-leftPx,H-topPx,dpr);
    pier.translate(x-leftPx,y-topPx);pier.scale(scale,scale);
    pier.lineJoin=pier.lineCap='round';
    const edge=-67;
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
    const flecks=pier.createPattern(paper.canvas,'repeat');
    const body=new Path2D('M-16 -48 C-17 -38 -29 -30 -29 -16 Q-29 0 -8 0 L10 0 Q31 -1 29 -19 C28 -30 18 -40 16 -48 Z');
    const cheeks='M-34 -11 Q-39 -5 -38 2 L-40 1 Q-39 8 -35 11 L-37 11 C-32 26 22 28 33 14 Q39 8 38 0 Q36 -9 32 -14';
    const profile=new Path2D(cheeks+' Q10 -25 -12 -21 Z');
    const scarf=new Path2D('M-23 -47 Q-1 -42 22 -48 Q27 -44 22 -39 Q0 -32 -22 -39 Q-26 -41 -23 -47 Z');
    const ear=new Path2D('M-11 4 Q-11 -9 -7 -19 Q-5 -23 -2 -20 Q7 -15 13 -4 Q7 1 -11 4 Z');
    const earRim=new Path2D('M-11 2 Q-11 -9 -7 -19 Q-5 -23 -2 -20 Q7 -15 13 -4');
    const crown=new Path2D('M-15 -20.5 Q-1 -24 13 -21.4');
    const shoulders=new Path2D('M-20 -38 Q-29 -27 -29 -17 M20 -38 Q28 -28 29 -19');


    const bodyShade=new Path2D('M-32 -44 L30 -45 L32 3 L-32 3 L-32 -15 Q-21 0 6 -6 Q24 -10 18 -27 Q15 -34 -24 -33 Z');
    const spot=new Path2D('M-14 -29 C-27 -23 -15 -10 -7 -13 Q1 -14 0 -24 Q-2 -33 -14 -29');
    const scarfEnd=new Path2D('M-21 -44 Q-28 -34 -38 -32 L-34 -25 Q-23 -25 -17 -41 Z');
    const edging=new Path2D('M-21 -41 Q0 -35 22 -42');
    const stitches=new Path2D('M-34 -32 L-31 -27 M-28 -33 L-26 -30');
    const orangePatch=new Path2D('M11 -25 Q14 -11 25 -8 Q34 -4 39 -10 L38 -26 Z');
    const headShade=new Path2D('M-42 1 C-30 17 15 20 28 9 Q34 5 37 -6 L41 -5 L41 26 L-41 26 Z');
    const bristles=new Path2D('M-33 -4 L-31 -8 M-30 -5 L-29 -7 M24 -10 L26 -13 M27 -10 L28 -12');
    const outline=new Path2D(cheeks);

    return function draw(ctx,time,bursts,coat){
      const {body:milk,shade,patch:honey}=coat;
      ctx.save();
      ctx.drawImage(pier.canvas,leftPx,topPx,w-leftPx,H-topPx);
      ctx.translate(x,y);ctx.scale(scale,scale);
      ctx.lineJoin=ctx.lineCap='round';
      function stroke(p,c,width){
        ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke(p);
      }
      function paint(p,c,outline=0){
        ctx.fillStyle=c;ctx.fill(p);
        if(outline)stroke(p,ink,outline);
      }
      // Borrow each shell's actual tint and lifetime. Layers overlap when
      // several shells open together, without turning the edges solid white.
      function rim(p,side=0){
        for(const b of bursts){
          const falloff=1-b.age/b.life;
          const strength=falloff*(.58*exp(-b.age*4.4)+.52*falloff);
          const light=palette[b.tint],dir=clamp((b.x*w-x)/w*2,-1,1);
          const power=min(1,strength*(1+side*dir*.34));
          if(power<.012)continue;
          ctx.globalAlpha=.11*power;stroke(p,light,5.4);
          ctx.globalAlpha=.31*power;stroke(p,light,3);
          ctx.globalAlpha=.94*power;stroke(p,light,1.48);
        }
        ctx.globalAlpha=1;
      }
      const pet=pets.pose(ctx,0);
      const breath=sin(time*1.92),swing=sin(time*1.25+.22*sin(time*.79))+1.67*pet.happy*sin(pet.wag);
      ctx.save();
      ctx.scale(1-.006*breath,1+.015*breath);
      paint(body,milk,1.6);
      ctx.save();ctx.clip(body);
      paint(bodyShade,shade);
      paint(spot,honey);
      paint(body,flecks);
      ctx.restore();
      rim(shoulders);
      // A folded, muted berry scarf with a loose end to the lake side.
      paint(scarfEnd,'#92465b',1.3);
      paint(scarf,'#ac5360',1.4);
      stroke(edging,'#e59a82',1.1);
      stroke(stitches,'#e59a82',1.05);
      ctx.restore();

      // The crown and ears share the head tilt. A short recoil and a smaller
      // return follow the explosion, with a slight delay in the far ear.
      ctx.save();
      ctx.translate(-3,-65-.72*breath);
      ctx.rotate(-.104+.009*sin(time*.72)-.124*pet.happy);
      for(const s of [-1,1]){
        let flick=0;
        for(const b of bursts){
          const age=b.age-(s>0?.05:0);
          if(age>0&&age<.58)flick+=sin(22*age)*exp(-7*age);
        }
        ctx.save();
        ctx.translate(24*s,-13);ctx.scale(-s,1);
        ctx.rotate(-clamp(.37*flick,-.115,.25)-.49*pet.happy);
        paint(ear,s===1?honey:milk,1.6);
        paint(ear,flecks);
        rim(earRim,s);
        ctx.restore();
      }
      paint(profile,milk);
      ctx.save();ctx.clip(profile);
      paint(orangePatch,honey);
      paint(headShade,shade);
      stroke(bristles,'#ffebc58c',1.1);
      paint(profile,flecks);
      ctx.restore();
      stroke(outline,ink,1.55);
      stroke(crown,ink,1.45);
      rim(crown);
      ctx.restore();

      // Curved brush strokes keep the root stationary as the tip sways.
      const endX=49+6.2*swing,endY=-27+2.6*cos(time*1.25);
      const bendX=53+3*swing;
      const tail=new Path2D(),tip=new Path2D();
      tail.moveTo(10,-7);tail.bezierCurveTo(26,3,47+swing*3,2,bendX,-11);
      tip.moveTo(bendX,-11);
      for(const p of [tail,tip]){
        p.bezierCurveTo(bendX+2,-16,endX+5,endY+2,endX,endY);
      }
      stroke(tail,ink,12.6);stroke(tail,coat.tail,10.4);
      stroke(tip,honey,10.4);
      ctx.restore();
    };
  }

  function fireworksScene(){
    const canvas=document.getElementById('canvas-fireworks');
    const ctx=canvas.getContext('2d',{alpha:false});
    const visible=visibility(canvas),rand=random(2027);
    canvas.style.touchAction='manipulation';canvas.style.cursor='crosshair';
    const pets=window.createPetInteraction(canvas,['cat']);
    const styles=window.FestiveUI.styles;
    let w=0,h=0,H=0,dpr=1,land,sky,foreground;
    let prev=0,clock=0,auto=false,style=0,next=0,intro=true;
    // Mix the selected pigments with the night sky once per selection.
    // Keep the palette outside lakeside() so resizing never resets the coat.
    let coat;
    function setPalette(activeKey){
      const color=window.CAT_PALETTES[activeKey];
      const dusk=new T.Color('#302942');
      const dim=(hex,amount)=>'#'+new T.Color(hex).lerp(dusk,amount).getHexString();
      coat={
        body:dim(color.body,.2),shade:dim(color.body,.46),
        patch:dim(color.patch,.14),tail:dim(color.tail,color.tail===color.patch ? .14 : .28)
      };
    }
    setPalette('calico');
    window.FestiveUI.addCatPalette(canvas,setPalette);
    const shots=[],bursts=[];
    function send(x,y,type,delay=0,size=1,silent=false,automatic=false){
      if(shots.length>=12)return;
      shots.push({x,y,type,age:-delay,size,silent,automatic,start:clamp(x+.18*(rand()-.5),.09,.91),
        flight:.618+rand()*.291,bend:(rand()-.5)*.069});
    }
    function salvo(type,automatic=false){
      const count=automatic?2:rand()>.5?3:2;
      const left=rand()<.5;
      for(let i=0;i<count;i++){
        const offset=i===2 ? .5 : ((i===0)===left ? .325 : .68);
        send(offset+.111*(rand()-.5),i===2?.309:.374+.158*rand(),
          type,i*(.293+rand()*.151),i===2?.74:.811+.17*rand(),false,automatic);
      }
    }
    function rocket(s){
      const u=land.unit;
      const f=s.age/s.flight;
      const point=t=>{
        const rise=1-(1-t)**1.53;
        return [w*(s.start+(s.x-s.start)*t+s.bend*sin(t*PI)),h*(.989+(s.y-.989)*rise)];
      };
      const [x,y]=point(f);
      sky.strokeStyle='#ffe6b6';
      for(let j=0;j<24;j++){
        const q=f-(j+1)*.014;
        if(q<0)break;
        const [px,py]=point(q),[xx,yy]=point(q+.014);
        const alpha=(1-j/24)**2;
        sky.globalAlpha=alpha*.91;sky.lineWidth=(1.21-.032*j)*u;
        sky.beginPath();sky.moveTo(xx,yy);sky.lineTo(px,py);sky.stroke();
        dot(sky,px+u*sin(49*q)*j*.137,py+u*.29*j,2.6*u,0,alpha*.82);
      }
      dot(sky,x,y,u*9.5,0,1);dot(sky,x,y,u*3.8,1,1);
    }
    canvas.addEventListener('click',e=>{
      if(!w||pets.consumes(e))return;
      const box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height*H/h;
      if(y<0||y>=1||x<0||x>1)return;
      window.FestiveAudio.unlock();
      send(x,y,style);
    });
    window.FestiveScenes.fireworks={
      setState(state){
        style=max(0,styles.indexOf(state.style));
        if(state.auto&&!auto)next=clock;
        if(auto&&!state.auto){
          for(let i=shots.length-1;i>=0;i--)if(shots[i].automatic&&shots[i].age<0)shots.splice(i,1);
        }
        auto=state.auto;
      },
      launch(name){salvo(max(0,styles.indexOf(name)));},
      resize({width,height,dpr:ratio}){
        w=width;H=height;dpr=ratio;
        const dockTop=canvas.parentNode.querySelector('.dock').offsetTop;
        h=Math.round(dockTop*.738*dpr)/dpr;
        foreground=lakeside(w,H,dockTop,dpr,pets);
        land=landscape(w,h,dpr);sky=buffer(w,h,dpr);
        ctx.setTransform(dpr,0,0,dpr,0,0);
      },
      render(time){
        if(!land||!visible())return;
        const dt=clamp((time-prev)*.001,0,.06);prev=time;clock+=dt;
        if(intro){
          intro=false;
          send(.423,.43,0,0,1.078,true);
          shots[shots.length-1].age=shots[shots.length-1].flight-.079;
          send(.713,.496,3,.104,.829,true);
        }
        if(auto&&clock>=next){salvo(style,true);next=clock+2.35+rand()*.56;}
        sky.globalCompositeOperation='source-over';sky.globalAlpha=1;
        sky.drawImage(land.sky,0,0,w,h);
        sky.globalCompositeOperation='lighter';
        for(const star of land.stars)dot(sky,star.x,star.y,1.966*land.unit,4,.231*(1+sin(clock*1.88+star.phase)));
        for(let i=shots.length-1;i>=0;i--){
          const s=shots[i];s.age+=dt;
          if(s.age<0)continue;
          if(s.age>=s.flight){
            shots.splice(i,1);
            if(bursts.length>=9)bursts.shift();
            bursts.push(bloom(s,rand));
            if(!s.silent)window.FestiveAudio.playFireworkSfx();
          }else rocket(s);
        }
        for(let i=bursts.length-1;i>=0;i--){
          const b=bursts[i];b.age+=dt;
          if(b.age>=b.life)bursts.splice(i,1);
          else drawBurst(sky,b,w,h,land.unit);
        }
        sky.globalAlpha=1;sky.globalCompositeOperation='source-over';
        sky.drawImage(land.ridge,0,0,w,h);
        ctx.drawImage(sky.canvas,0,0,w,h);
        water(ctx,sky.canvas,land,w,h,H,dpr,clock,bursts);
        pets.step();
        foreground(ctx,clock,bursts,coat);
        pets.overlay(ctx);
      }
    };
  }

  fireworksScene();
  maiScene();
})();
