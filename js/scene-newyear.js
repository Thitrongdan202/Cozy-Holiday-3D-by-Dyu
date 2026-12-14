/* Holiday Glow | Spring lantern & fireworks on the lake
   Classic script. All geometry, reflections and textures are generated locally.
   Studio utilities mirror scene-xmas.js and stay private to this IIFE. */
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
  const standard=(h,roughness=.72,metalness=0,opts={})=>
    new T.MeshStandardMaterial({color:C(h),roughness,metalness,...opts});
  const basic=(color,extra={})=>new T.MeshBasicMaterial({color:C(color),...extra});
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
    const m=basic(0x1d0812,{map:softShadow,transparent:true,opacity,depthWrite:false});
    const obj=mesh(parent,new T.PlaneGeometry(w,d),m,V(x,.012,z),false);
    obj.rotation.x=-PI/2;
  }
  // Analytic studio panorama with high-dynamic-range softboxes. The filtered
  // environment remains in world space while the ornaments rotate through it.
  function studio(renderer){
    const w=256,h=128,data=new Float32Array(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const a=(x/w-.5)*tau,b=(y/h-.5)*PI;
      const v=V(cos(a)*cos(b),sin(b),sin(a)*cos(b));
      const i=(y*w+x)*4;
      const box=abs(v.x+.57)<.21&&abs(v.y-.53)<.22&&v.z>0?6:0;
      const strip=abs(v.x-.84)<.056&&abs(v.y-.14)<.54?3.5:0;
      const floor=v.y<-.23?.52:0,sky=max(v.y,0)*.62;
      const warm=pow(max(0,v.dot(V(-.89,.22,-.39))),56)*7;
      data[i]=.08+sky+floor+box+strip+warm;
      data[i+1]=.105+sky+floor+box*.92+strip+warm*.6;
      data[i+2]=.17+sky+floor+box*.83+strip+warm*.25;
      data[i+3]=1;
    }
    const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
    map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true;
    const gen=new T.PMREMGenerator(renderer), env=gen.fromEquirectangular(map);
    gen.dispose();map.dispose();
    return env.texture;
  }
  function grain(seed){
    const rand=random(seed),data=new Uint8Array(256*256*4);
    for(let i=0;i<data.length;i+=4){
      const n=rand()*255;data[i]=data[i+1]=data[i+2]=n;data[i+3]=255;
    }
    const map=new T.DataTexture(data,256,256,T.RGBAFormat);
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(5,3);map.needsUpdate=true;
    return map;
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
  function springBackground(scene,rand) {
    const backdrop=texture(1536,1024,(ctx,w,h)=>{
      ctx.fillStyle='#170813';ctx.fillRect(0,0,w,h);
      gradient(ctx,774,545,689,[[0,'#811f32'],[.4,'#500e24'],[.8,'#360d20'],[1,'#190913']]);
      gradient(ctx,470,680,430,[[0,'#ed6a364d'],[1,'#ab342400']]);
      for(let i=0;i<106;i++){
        const x=rand()*w,y=rand()*h,r=rand()**3*22+2;
        ctx.globalAlpha=(.17+.56*rand())*min(1,abs(x-768)/390);
        gradient(ctx,x,y,r*1.8,[[0,'#ffd7a3'],[.36,'#ffbb7080'],[.47,'#ff995747'],[1,'#ef814300']]);
      }
      // Out-of-focus hanging silk lanterns at the rear of the room.
      ctx.filter='blur(9px)';
      for(const [x,y,r] of [[310,338,72],[436,450,39],[1124,368,52],[1250,518,82],[1337,286,40]]){
        ctx.globalAlpha=.48;
        ctx.fillStyle='#b25032';ctx.fillRect(x-2,0,4,y+r*1.69);
        ctx.fillStyle='#ee8b52';ctx.fillRect(x-r*.32,y-r,.64*r,2*r);
        ctx.beginPath();ctx.ellipse(x,y,r,r*.87,0,0,tau);
        ctx.fillStyle='#c83221';ctx.fill();
        gradient(ctx,x,y,r,[[0,'#ffd386'],[.42,'#ff97387f'],[1,'#f3332200']]);
      }
    });
    const wall=mesh(scene,new T.PlaneGeometry(28,18),basic(0xffffff,{map:backdrop,toneMapped:false}),V(0,1.95,-12),false);
    return wall;
  }
  function tableAndPot(scene,world,env,metal,rand) {
    const grainMap=texture(1024,512,(ctx,w,h)=>{
      ctx.fillStyle='#29121a';ctx.fillRect(0,0,w,h);
      for(let i=0;i<940;i++){
        const y=rand()*h;
        ctx.strokeStyle=i%2?'#f6c0780d':'#10060844';ctx.lineWidth=.21+rand()*.89;
        ctx.beginPath();
        for(let x=0;x<=w;x+=8)ctx.lineTo(x,y+sin(.018*x+y*.04)*1.3+sin(x*.006)*5+rand()*.65);
        ctx.stroke();
      }
    });
    grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping;grainMap.repeat.set(3,3);
    const wood=standard(0xe6c0ba,.85,.026,{map:grainMap,envMap:env,envMapIntensity:.09});
    const table=mesh(scene,new T.PlaneGeometry(32,13),wood,V(0,-.006,2.8));
    table.rotation.x=-PI/2;table.castShadow=false;
    contact(scene,0,0,6.35,5.9,.77);
    const base=lathe(scene,[[.001,0],[2.02,0],[2.15,.028],[2.245,.115],[2.23,.165],[2.178,.2],[.001,.2]],standard(0x39171c,.46,.13,{envMap:env,envMapIntensity:.24}),112);
    base.castShadow=false;
    band(scene,.135,2.249,.009,metal);
    const top=group(world,V(0,.2,0));
    contact(top,0,0,2.38,1.86,.84);
    const glaze=standard(0xffeed6,.247,.035,{envMap:env,envMapIntensity:.31});
    lathe(top,[[.01,.002],[.51,.002],[.547,.02],[.556,.081],[.58,.105],[.625,.122],[.7,.188],[.76,.27],
      [.819,.39],[.855,.518],[.866,.612],[.867,.685],[.887,.715],[.91,.737],[.907,.773],
      [.883,.795],[.827,.795],[.799,.764],[.78,.638]],glaze,112);
    for(const [y,r,t] of [[.047,.555,.019],[.112,.6,.009],[.659,.868,.009],[.742,.91,.019],[.79,.883,.01]])band(top,y,r,t,metal);
    const earth=standard(0x2a160f,.97,0,{bumpMap:grain(863),bumpScale:.024});
    cylinder(top,.717,.803,.803,.045,earth,80);
    const stones=[];
    for(let i=0;i<145;i++){
      const r=.734*sqrt(rand()),p=polar(r,.741,rand()*tau),s=.023+.047*rand();
      stones.push({p,s:V(s,s*.53,s*.81),c:C([0x524021,0x725236,0x291d18,0x463323,0x645b29][i%5])});
    }
    instances(top,new T.SphereGeometry(1,7,4),standard(0xffffff,.947),stones,false);
    return top;
  }
  function lamp(top,brass) {
    const g=group(top,V(-1.348,0,.558));
    const lacquer=standard(0x4b1718,.47,.19);
    contact(g,0,0,1.17,.99,.76);
    cylinder(g,.066,.26,.294,.124,lacquer);
    band(g,.112,.27,.017,brass);
    const paper=standard(0xffae4f,.66,0,{emissive:C(0xff8e28),emissiveIntensity:1.38});
    const shell=surface(72,50,(u,v)=>{
      const r=.19+.17*pow(sin(PI*v),.75)+.006*sin(14*tau*v);
      return polar(r,.135+.654*v,tau*u);
    });
    mesh(g,shell,paper,V(),false);
    for(let i=0;i<12;i++){
      const a=i*tau/12,points=[];
      for(let k=0;k<=12;k++){
        const t=k/12;points.push(polar(.196+.17*pow(max(0,sin(PI*t)),.75),.135+.654*t,a));
      }
      path(g,points,.009,brass,16,5).castShadow=false;
    }
    for(const y of [.145,.787])cylinder(g,y,.219,.221,.054,brass);
    cylinder(g,.844,.133,.215,.086,lacquer);
    cylinder(g,.889,.104,.117,.033,brass);
    const ring=mesh(g,new T.TorusGeometry(.152,.016,8,36),brass,V(0,1,0));
    ring.rotation.y= .31;
    const light=new T.PointLight(C(0xffa347),3.17,3.33,2);
    light.position.set(.195,.546,.085);g.add(light);
    glow(g,V(0,.459,.01),2.21,0xff8f28,.58);
    glow(g,V(0,.446,.29),.98,0xffce79,.63);
    return light;
  }

  // Curved, cupped petals with a gold-to-lemon gradient, a rolled outer
  // edge and a shallow cleft. Local +Z faces out from a flower.
  function petalGeometry(){
    const colors=[];
    const geo=surface(6,8,(u,v)=>{
      const x=u*2-1, w=.48*pow(max(.009,sin(PI*pow(v,1.24))),.53);
      const y=.068+.937*v-.056*(1-x*x)*v**6;
      const bloom=C(0xff9e0b).lerp(C(0xffda21),min(1,v*1.77)).lerp(C(0xffdd47),v*v*.83);
      colors.push(bloom.r,bloom.g,bloom.b);
      return V(w*x,y,.065+.19*v*v+.13*x*x*sin(v*PI)+.036*sin(x*4+v*4)*v);
    },false);
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return geo;
  }
  function envelope(parent,anchor,metal,i){
    const holder=group(parent,anchor),w=.236,h=.361;
    const silk=standard(0xb91223,.53,.04,{emissive:C(0x4f0505),emissiveIntensity:.19});
    const ink=texture(192,288,(c,W,H)=>{
      const bg=c.createLinearGradient(0,0,W,H);
      bg.addColorStop(0,'#ef2630');bg.addColorStop(1,'#a9061a');
      c.fillStyle=bg;c.fillRect(0,0,W,H);
      c.strokeStyle='#ffcf6a';c.lineWidth=6;c.strokeRect(10,10,W-20,H-20);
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
    const packet=mesh(holder,new T.BoxGeometry(w,h,.022),silk,V(0,-.366,0));
    const foil=standard(0xffffff,.52,.04,{map:ink,emissiveMap:ink,emissive:C(0xffffff),emissiveIntensity:.242});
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
    const honey=standard(0xffffff,.697,0,{side:T.DoubleSide,vertexColors:true,emissive:C(0xff9700),emissiveIntensity:.155});
    const bark=standard(0x70412a,.932,0,{bumpMap:grain(974),bumpScale:.04,vertexColors:true});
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
          const shade=.73+.33*b+.08*f;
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
          .multiply(new T.Quaternion().setFromAxisAngle(X,(rand()-.5)*.37));
        petals.push({p,q,s:size*(.94+.12*rand()),c:C(k%2?0xfffbd6:0xfff4c1)});
      }
      hearts.push({p:p.clone().addScaledVector(n,.141*size),s:V(.251,.251,.144).multiplyScalar(size),q:rot});
      for(let j=0;j<8;j++){
        const a=j*tau/8+phi;
        const local=V(.247*sin(a),.247*cos(a),.264+rand()*.098).multiplyScalar(size);
        const point=local.applyQuaternion(rot).add(p);
        pollen.push({p:point,s:size*.054});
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
      const n=2+Math.floor(rand()*2);
      for(let j=0;j<n;j++){
        const t=.2+.76*(j+.28*rand())/(n-.55);
        const p=curve.getPointAt(min(1,t)),phi=rand()*tau;
        const direction=V(.78*cos(phi),.18+rand()*.69,.93*sin(phi)).normalize();
        if(rand()<.67)direction.z=abs(direction.z)+.32;
        direction.normalize();
        const center=p.clone().addScaledVector(direction,.054);
        const radius=(.111+rand()*.071)*strength;
        flower(center,direction,radius);
        if(j===1&&rand()<.55){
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
    limb(.293,[[.504,1.915,.183],[.962,1.838,.4],[1.314,1.942,.54],[1.866,1.984,.64],[2.19,2.27,.561]],.099,7,.72);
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
    geom.setIndex(woodIx);geom.computeVertexNormals();mesh(top,geom,bark);
    const leaf=surface(4,7,(u,v)=>V((u-.5)*.521*sin(PI*v),v,sin(v*PI)*(.16-.23*abs(u-.5))),false);
    instances(top,leaf,standard(0xffffff,.629,0,{side:T.DoubleSide}),leaves);
    instances(top,new T.SphereGeometry(1,9,7),standard(0xffffff,.6),buds);
    instances(top,petal,honey,petals);
    instances(top,new T.SphereGeometry(1,9,6),standard(0xf57608,.68),hearts,false);
    instances(top,new T.CylinderGeometry(1,1,1,3),basic(0xff931c),filaments,false);
    instances(top,new T.SphereGeometry(1,5,4),basic(0xffb626),pollen,false);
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
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.91;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.setClearColor(0x2c0717);
    const scene=new T.Scene(),env=studio(renderer),world=group(scene);
    const camera=new T.PerspectiveCamera(36,1,.1,46);
    const target=V(0,2.512,0);camera.position.set(0,4.862,12.19);camera.lookAt(target);
    const key=new T.DirectionalLight(C(0xfff3dd),1.23);
    key.position.set(4.58,7.8,4.96);key.target.position.set(0,1.68,0);
    key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:.42,far:17});
    key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00032;key.shadow.normalBias=.011;
    const rim=new T.DirectionalLight(C(0xffc06a),2.07);rim.position.set(-3.584,4.06,-4.436);
    scene.add(key,key.target,rim,new T.HemisphereLight(C(0xfff3ef),C(0xd39896),.384));
    const backdrop=springBackground(scene,rand);
    const metal=standard(0xf3c475,.216,.876,{envMap:env,envMapIntensity:1.23});
    const top=tableAndPot(scene,world,env,metal,rand);
    const lampLight=lamp(top,metal);
    const {petal,honey,packets}=apricot(top,metal,rand);
    const falling=Array.from({length:32},()=>({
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
      const r=.824+rand()*1.21,p=polar(r,.214,rand()*tau);
      fallen.push({p,s:.061+rand()*.06,q:new T.Quaternion().setFromEuler(new T.Euler(-PI/2,rand()*.33,rand()*tau))});
    }
    instances(world,petal,freePetal,fallen,false);
    let prev=0,clock=0,theta=0,goal=0,velocity=0,autoSpeed=0;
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
      resize({width,height}){
        const available=canvas.parentNode.querySelector('.dock').offsetTop;
        const scale=min((available-10)/6.39,width/6.67);
        const lens=scale*camera.position.distanceTo(target);
        camera.fov=360/PI*Math.atan(height/(2*lens));
        camera.setViewOffset(width,height,0,(height-available)/2+2,width,height);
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
        backdrop.position.x=-.46*sin(world.rotation.y);
        for(let i=0;i<packets.length;i++){
          const p=packets[i];
          p.rotation.z=.097*sin(clock*1.85+i*1.4)+.038*sin(clock*2.97+i);
          p.rotation.y=(i-2)*.22+.18*sin(clock*1.32+i*2.141);
        }
        lampLight.intensity=3.11+.055*sin(clock*4)+.038*sin(clock*7.86);
        for(let i=0;i<falling.length;i++){
          const f=falling[i],a=clock*f.speed+f.phase;
          const h=(f.y+6.2-(clock*f.speed)%6.2)%6.2;
          instance.position.set(f.x+.406*sin(a*2.23)+.14*cos(a*3.8),h+.23,f.z+.24*sin(a));
          instance.rotation.set(a*2.67,a*1.12,a*1.4+sin(a*3.26));
          instance.scale.setScalar(f.size*min(1,h*3,(6.2-h)*3));
          instance.updateMatrix();loose.setMatrixAt(i,instance.matrix);
        }
        loose.instanceMatrix.needsUpdate=true;
        if(dirty)renderer.shadowMap.needsUpdate=true;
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

  function fireworksScene(){
    const canvas=document.getElementById('canvas-fireworks');
    const ctx=canvas.getContext('2d',{alpha:false});
    const visible=visibility(canvas),rand=random(2027);
    canvas.style.touchAction='manipulation';canvas.style.cursor='crosshair';
    const styles=window.FestiveUI.styles;
    let w=0,h=0,H=0,dpr=1,land,sky;
    let prev=0,clock=0,auto=false,style=0,next=0,intro=true;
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
      if(!w)return;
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
        h=Math.round(canvas.parentNode.querySelector('.dock').offsetTop*.738*dpr)/dpr;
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
      }
    };
  }

  fireworksScene();
  maiScene();
})();
