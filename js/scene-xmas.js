/* Holiday Glow 3D | Evergreen & Blue Hour
   Three.js r147 classic. All geometry and texture data are built in memory. */
(() => {
  'use strict';
  const T=window.THREE;
  if (!T) throw Error('Missing local Three.js');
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
  function roundedBox(g,pos,dims,r,m){
    const geom=new T.BoxGeometry(...dims,8,8,8), a=geom.attributes.position;
    const outer=V(...dims).multiplyScalar(.5),inner=outer.clone().subScalar(r);
    const p=V(),q=V(),lo=inner.clone().negate();
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i);
      for(const k of ['x','y','z']) {
        const t=p[k]/outer[k];
        p[k]=Math.sign(t)*(inner[k]+r*max(0,abs(t)*4-1)/3);
      }
      q.copy(p).clamp(lo,inner);
      p.sub(q).normalize();
      geom.attributes.normal.setXYZ(i,p.x,p.y,p.z);
      p.multiplyScalar(r).add(q);
      a.setXYZ(i,p.x,p.y,p.z);
    }
    return mesh(g,geom,m,pos);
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
    const m=basic(0x1a2946,{map:softShadow,transparent:true,opacity,depthWrite:false});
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


  function winterNight(scene,isTree){
    const rand=random(isTree?1718:392);
    // Paint a distant treeline on the far plane. Near snow, banks, lights
    // and particles are separate, depth-tested objects in front of it.
    const back=texture(2048,1024,(ctx,w,h)=>{
      const grad=ctx.createLinearGradient(0,0,0,h);
      const colors=isTree?['#010609','#041215','#173036','#527772']:['#04091b','#0b1634','#1c3762','#658cb2'];
      colors.forEach((c,i)=>grad.addColorStop([0,.38,.66,1][i],c));
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      gradient(ctx,1090,518,640,[[0,isTree?'#83b8a833':'#86cdff38'],[1,'#52659600']]);
      for(let i=0;i<300;i++){
        const x=rand()*w,y=rand()*630,r=rand()*1.8+.4;
        ctx.fillStyle='rgba(225,242,255,'+(.12+rand()*.5)+')';
        ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
      }
      for(let layer=0;layer<3;layer++){
        ctx.filter='blur('+(7.2-layer*1.48)+'px)';
        for(let x=-20;x<w+30;x+=28+rand()*67){
          const f=abs(x/w-.5)*2,y=774+layer*38+rand()*67;
          const size=(.28+f*.86)*(.52+rand()*.65)*(665+layer*106);
          ctx.fillStyle=isTree?['#1631349f','#0c2528d1','#07191efa'][layer]:['#142c4b98','#102440da','#0b192ffe'][layer];
          ctx.beginPath();ctx.moveTo(x,y-size);
          for(const side of [1,-1]){
            for(let k=0;k<18;k++){
              const u=side===1?k/18:1-k/18;
              const spread=size*(.017+u*.21)*side;
              ctx.lineTo(x+spread*(.68+rand()*.4),y-size+u*size+abs(spread)*.45);
              ctx.lineTo(x+.45*spread,y-size+u*size+abs(spread)*.24);
            }
          }
          ctx.closePath();ctx.fill();
        }
      }
      ctx.filter='none';
      for(let i=0;i<134;i++){
        const x=rand()*w,y=288+rand()*374,r=4+rand()**3*31;
        const warm=rand()<(isTree?.87:.31);
        ctx.globalAlpha=(.16+.58*rand())*min(1,abs(x-w/2)/300);
        gradient(ctx,x,y,r*2.1,[[0,warm?'#ffda94':'#aadeff'],[.34,warm?'#ffd07996':'#9ad1ff9f'],[.52,warm?'#ffad5e2a':'#adcfff20'],[1,'#a7cdff00']]);
      }
    });
    const sky=mesh(scene,new T.PlaneGeometry(39,19),basic(0xffffff,{map:back,toneMapped:false,fog:false}),V(0,2,-15),false);
    scene.fog=new T.Fog(isTree?0x112b30:0x152847,14.2,21.6);
    const height=(x,z)=>{
      const r=Math.hypot(x,z);
      const edge=T.MathUtils.smoothstep(r,1.95,4.21);
      const wave=.135*sin(x*1.2+z*.9)+.043*sin(z*1.94-x*.9)+.059*cos(x*2.5);
      const hill=.44*exp(-((z+4.95)**2)/3.7)*(1+.53*sin(x*.98));
      return edge*(-.61+wave+hill-.14*max(0,-z-5));
    };
    const ground=surface(122,108,(u,v)=>{
      const x=(u-.5)*28,z=7-v*22;
      return V(x,height(x,z),z);
    },false);
    const tint=[],p=ground.attributes.position;
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i),x=p.getX(i);
      const t=T.MathUtils.smoothstep(Math.hypot(x,z),.62,3.93);
      const c=C(isTree?0xc7dce9:0xd4e4ff).lerp(C(isTree?0x385664:0x405478),t);
      c.lerp(C(isTree?0x1d394b:0x1b3055),T.MathUtils.smoothstep(z,1.5,3.12)*.89);
      c.multiplyScalar(1-.65*T.MathUtils.smoothstep(-z,2.5,6.3));
      c.toArray(tint,i*3);
    }
    ground.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    const snow=standard(0xffffff,.84,0,{vertexColors:true,bumpMap:grain(15),bumpScale:.0016});
    const floor=mesh(scene,ground,snow);floor.castShadow=false;
    const drifts=[];
    for(let i=0;i<22;i++){
      const a=rand()*tau,r=1.8+rand()*1.87,s=.016+pow(rand(),3)*.078;
      const p=polar(r,0,a);p.y=height(p.x,p.z)-.012;
      drifts.push({p,s:V(s*1.25,s*.59,s),c:C(0xe3f0ff)});
    }
    const banks=instances(scene,new T.SphereGeometry(1,16,10),standard(0xffffff,.92),drifts);
    banks.castShadow=false;
    return sky;
  }

  // World-space snowfall. Both size and occlusion depend on camera depth.
  function flakes(scene,rand){
    const pos=[],seeds=[];
    for(let i=0;i<540;i++){
      const z=i<330?-8+rand()*7:i<497?-1+rand()*3.25:2.25+rand()*3.5;
      pos.push((rand()-.5)*(z>2?9:17),rand()*9,z);
      seeds.push(rand(),rand(),rand());
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
    const uniforms={clock:{value:0},opacity:{value:1},pixels:{value:40}};
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms,
      vertexShader:`
        attribute vec3 seed;
        uniform float clock,pixels;
        varying float alpha,blur;
        void main(){
          vec3 p=position;
          p.y=mod(p.y-clock*(.41+seed.x*.65),9.)-.6;
          p.x+=.27*sin(clock*.82+seed.y*23.)+.15*sin(clock*.43+p.y);
          p.z+=.24*sin(clock*.63+seed.z*42.);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          blur=smoothstep(1.,5.8,p.z);
          alpha=(.4+.58*seed.y)*(1.-.59*blur)*smoothstep(-.4,.5,p.y);
          gl_PointSize=max(1.3,(.026+.059*seed.z+.104*blur)*pixels/(-mv.z));
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying float alpha,blur;
        uniform float opacity;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float d=length(p)*2.;
          float f=1.-smoothstep(.14*(1.-blur),1.,d);
          gl_FragColor=vec4(.94,.974,1.,alpha*f*opacity);
        }`
    });
    const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=8;scene.add(points);
    return {uniforms,points};
  }


  function fir(parent,rand) {
    // Compound drooping boughs. A single indexed mesh holds the folded
    // sprays, short side shoots, frosted ends and their darker undersides.
    const positions=[],colors=[],indices=[];
    const emit=(p,c)=>{
      positions.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);
    };
    function blade(p,dir,side,w,c,frost){
      const k=positions.length/3;
      const left=p.clone().addScaledVector(dir,.45).addScaledVector(side,w);
      const right=p.clone().addScaledVector(dir,.45).addScaledVector(side,-w);
      const tip=p.clone().add(dir);
      const ridge=p.clone().addScaledVector(dir,.54);ridge.y+=w*.64;
      const shade=c.clone().multiplyScalar(.56),edge=c.clone().multiplyScalar(1.08);
      const lit=c.clone().multiplyScalar(1.28).lerp(C(0xd9f0ef),frost);
      emit(p,shade);emit(left,edge);emit(ridge,lit);emit(right,edge);emit(tip,lit);
      indices.push(k,k+2,k+1,k,k+3,k+2,k+1,k+2,k+4,k+2,k+3,k+4);
    }
    for(let layer=0;layer<12;layer++){
      const t=layer/11,radius=1.46-1.279*t,y=.71+3.46*t;
      const n=16-Math.floor(10*t);
      for(let i=0;i<n;i++){
        const a=(i+.15*rand())/n*tau+layer*2.36;
        const out=polar(1,0,a),side=polar(1,0,a+PI/2);
        const len=radius*(.87+.17*rand());
        const droop=.63*(1-.47*t)+.23*rand();
        const y0=y+(rand()-.5)*.21;
        const center=f=>polar(len*f,y0+droop*pow(1-f,1.8)+.068*pow(f,5),a+.074*sin(f*4+layer));
        const hue=C([0x103b29,0x10422a,0x154534,0x0a3526][i%4]).multiplyScalar(.8+.46*rand());
        const steps=7+Math.floor(6*len);
        for(let j=1;j<=steps;j++){
          const u=j/steps;
          const stem=center(u);
          if(t>.78)stem.y=min(stem.y,4.26-.066*u+.057*sin(i*1.24));
          const lightness=.3+.84*u;
          const c=hue.clone().multiplyScalar(lightness*(.86+.34*rand()));
          const brush=(.13+.24*len)*(1-.57*u);
          for(const s of [-1,1]){
            const twig=out.clone().multiplyScalar(brush*(.72+.23*rand())).addScaledVector(side,brush*s*(.64+.22*rand()));
            twig.y=brush*(.74*u-.46+.34*rand());
            const snow=u>.58&&rand()<.23;
            blade(stem,twig,side,brush*.33,c,snow?.13:0);
            for(let l=0;l<5;l++){
              const f=l/5;
              const o=stem.clone().addScaledVector(twig,f);
              const d=twig.clone().multiplyScalar(.52+.19*rand());
              d.y+=brush*(rand()*.42-.085);
              d.addScaledVector(side,brush*(l%2?.23:-.19)*s);
              const frost=snow&&l>1?.27+.36*rand():.001*rand();
              blade(o,d,side,brush*(.076+.055*rand()),c,frost);
            }
          }
          const tip=out.clone().multiplyScalar(brush*.91);
          tip.y=brush*(u*.69-.28);
          blade(stem,tip,side,.31*brush,c,u>.87?.12:0);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    mesh(parent,geo,standard(0xffffff,.86,0,{side:T.DoubleSide,vertexColors:true}));
    cylinder(parent,2.14,.044,.17,4.34,standard(0x473123));
    contact(parent,0,0,3.6,3.3,.62);
  }

  function fairyLights(parent,rand){
    const points=[],wire=[],lamps=[],tints=[];
    const count=224;
    for(let i=0;i<count;i++){
      const f=(sqrt(.14*.14+1.28*i/(count-1))-.14)/1.0,a=f*6.11*tau+.49;
      const y=4.24-f*3.47+.054*sin(3*a+.4);
      const r=.208+f*1.343+.052*cos(a*3+1);
      const pos=polar(r,y,a);
      points.push(pos.x,pos.y,pos.z);
      wire.push(pos);
      const size= .018+.012*rand();
      lamps.push({p:pos,s:size,c:C(rand()>.33?0xffe5a9:0xfff5ce)});
      tints.push(rand(),rand(),rand());
    }
    path(parent,wire,.007,standard(0x91714a,.42,.53),420,5).castShadow=false;
    instances(parent,new T.SphereGeometry(1,7,5),basic(0xffffff,{toneMapped:false}),lamps,false);
    // One GPU batch of billboard sprites instead of one draw call per lamp.
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('seed',new T.Float32BufferAttribute(tints,3));
    const uniforms={clock:{value:0},pixels:{value:450}};
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
      vertexShader:`
        attribute vec3 seed;
        uniform float clock,pixels;
        varying float shimmer;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          p.z+=.048;
          gl_Position=projectionMatrix*p;
          shimmer=.72+.21*sin(clock*(1.5+seed.x)+seed.y*63.)+.11*seed.z;
          gl_PointSize=(.332+.204*seed.x)*pixels/(-p.z);
        }`,
      fragmentShader:`
        varying float shimmer;
        void main(){
          float r=length(gl_PointCoord-.5);
          float a=max(0.,exp(-r*8.4)-.015);
          vec3 col=mix(vec3(1.,.52,.14),vec3(1.,.94,.72),1.-smoothstep(.02,.13,r));
          gl_FragColor=vec4(col,shimmer*a*.93);
        }`
    });
    const lights=new T.Points(geo,m);lights.renderOrder=4;parent.add(lights);
    return uniforms;
  }

  function star(parent,brass) {
    const crown=group(parent,V(0,4.644,0)),tri=[];
    const point=(i,z)=>{const a=i*PI/5,r=i%2?.174:.359;return [r*sin(a),r*cos(a),z];};
    for(let i=0;i<10;i++){
      const a=point(i,.033),b=point(i+1,.033),d=point(i,-.033),e=point(i+1,-.033);
      tri.push(0,0,.144,...b,...a,0,0,-.144,...d,...e,...a,...b,...d,...d,...b,...e);
    }
    const starGeo=new T.BufferGeometry();
    starGeo.setAttribute('position',new T.Float32BufferAttribute(tri,3));starGeo.computeVertexNormals();
    const gilt=brass.clone();gilt.emissive=C(0xffbd63);gilt.emissiveIntensity=.306;
    mesh(crown,starGeo,gilt);cylinder(crown,-.303,.042,.061,.292,brass);
    glow(crown,V(0,0,.03),1.53,0xffc165,.58);
    for(const s of [1,-1])glow(crown,V(0,0,.155*s),.62,0xffd688,.46);
    const beam=new T.PointLight(C(0xffce82),1.15,1.65,2);
    beam.position.set(0,4.51,.33);parent.add(beam);
  }
  function gift(parent,x,z,w,h,angle,paper,ribbon){
    const p=group(parent,V(x,.001,z));p.rotation.y=angle;
    contact(p,0,0,w*2.26,w*2.04,.59);
    roundedBox(p,V(0,h*.45,0),[w,h*.93,w],.023,paper);
    roundedBox(p,V(0,h*.9,0),[1.064*w,h*.228,w*1.064],.019,paper);
    for(const a of [0,PI/2]){
      const g=group(p);g.rotation.y=a;
      roundedBox(g,V(0,h*.41,0),[w*.154,h*.812,w+.013],.005,ribbon);
      roundedBox(g,V(0,h*.905,0),[w*.154,h*.239,w*1.081],.007,ribbon);
    }
    for(const s of [-1,1]){
      const points=[V(0,0,0),V(.13*s,.2,.03),V(.31*s,.15,.01),V(.265*s,.053,-.02),V(0,.025,0)];
      const loop=new T.CatmullRomCurve3(points);
      mesh(p,surface(6,24,(u,v)=>{
        const q=loop.getPoint(v);
        q.z+=(u-.5)*.124;
        q.y+=.01*sin(u*PI);
        return q.multiplyScalar(w).addScaledVector(Y,h*1.01);
      },false),ribbon);
    }
    ball(p,V(0,h*1.04,0),V(.082,.06,.09).multiplyScalar(w),ribbon);
  }

  function christmasTree(parent,reflect,rand){
    fir(parent,rand);
    const brass=reflect(0xf7cf8a,.26,.82);
    const colors=[0xf2c788,0xc5897e,0xf5eee3];
    const baubles=[[],[],[]],caps=[];
    for(let j=0;j<6;j++){
      const n=11-j*1.51;
      for(let i=0;i<Math.floor(n);i++){
        const a=(i+.23*rand())*tau/Math.floor(n)+1.77*j;
        const f=(j+.27+.37*rand())/6;
        const size=(.123+rand()*.053)*(1-.31*f);
        const p=polar(1.59-f*1.3,.68+f*3.66,a);
        baubles[(i+j*2)%3].push({p,s:size});
        caps.push({p:p.clone().addScaledVector(Y,size),s:V(.35,.23,.35).multiplyScalar(size)});
      }
    }
    baubles.forEach((batch,i)=>{
      instances(parent,new T.SphereGeometry(1,24,16),reflect(colors[i],i===2?.25:.165,i===2?.29:.83),batch);
    });
    instances(parent,new T.CylinderGeometry(1,1,1.7,10),brass,caps);
    const wire=fairyLights(parent,rand);
    star(parent,brass);
    const wine=standard(0x681e34,.78),ivory=standard(0xf1ddc1,.87);
    const silk=reflect(0x9c5260,.37,.34);silk.side=brass.side=T.DoubleSide;
    gift(parent,-1.13,.75,.718,.669,-.36,wine,brass);
    gift(parent,-.564,1.262,.509,.457,.14,ivory,silk);
    gift(parent,.963,.977,.71,.563,.24,ivory,brass);
    gift(parent,.364,1.428,.442,.421,-.25,wine,brass);
    gift(parent,.42,-1.198,.61,.5,-.18,wine,brass);
    const fire=new T.PointLight(C(0xffb660),1.78,3.36,2);
    fire.position.set(-.44,1.12,1.66);parent.add(fire);
    return wire;
  }


  function lantern(parent,reflect){
    const g=group(parent,V(-1.37,.012,.63));g.rotation.y=-.23;
    const iron=reflect(0x46383a,.35,.74),trim=reflect(0xc09762,.28,.8);
    contact(g,0,0,1.06,.86,.62);
    cylinder(g,.065,.252,.292,.128,iron,8);
    cylinder(g,.131,.251,.256,.032,trim,8);
    cylinder(g,.179,.21,.23,.072,iron,8);
    const lamp=basic(0xffdb8e,{toneMapped:false});
    const glass=basic(0xffc76e,{toneMapped:false,opacity:.25,transparent:true,depthWrite:false});
    cylinder(g,.419,.205,.206,.466,glass,8).castShadow=false;
    cylinder(g,.313,.102,.119,.225,lamp).castShadow=false;
    ball(g,V(0,.495,0),V(.062,.145,.061),basic(0xfff8d6,{toneMapped:false}),false);
    for(let i=0;i<4;i++){
      const a=i*PI/2+PI/4;
      const rod=cylinder(g,.423,.016,.02,.494,iron,8);
      rod.position.copy(polar(.235,.423,a));
    }
    cylinder(g,.661,.27,.28,.059,trim,8);
    cylinder(g,.748,.119,.294,.132,iron,8);
    cylinder(g,.84,.097,.097,.082,iron,12);
    cylinder(g,.89,.128,.134,.032,trim,12);
    const handle=mesh(g,new T.TorusGeometry(.178,.016,8,32),trim,V(0,1.007,0));handle.scale.y=1.21;
    const flame=new T.PointLight(C(0xffa245),3.4,3.25,2);
    flame.position.set(.066,.494,.105);g.add(flame);
    glow(g,V(0,.454,.06),2.04,0xff9935,.685);
    glow(g,V(0,.462,.14),.697,0xffdf88,.84);
    return flame;
  }

  function knit(){
    const map=texture(128,128,(ctx,w,h)=>{
      ctx.fillStyle='#313131';ctx.fillRect(0,0,w,h);
      ctx.lineCap='round';
      for(let i=-1;i<=4;i++)for(let j=-1;j<=4;j++)for(const s of [-1,1]){
        const x=i*32,y=j*32;
        for(const [size,tint] of [[13,'#777'],[9,'#adadad'],[4,'#dedede']]){
          ctx.strokeStyle=tint;ctx.lineWidth=size;
          ctx.beginPath();ctx.moveTo(x+s*12,y-3);
          ctx.quadraticCurveTo(x+s*10,y+16,x+s*3,y+24);ctx.stroke();
        }
      }
    });
    map.encoding=T.LinearEncoding;map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(19,6);map.anisotropy=4;
    return map;
  }
  function beanie(parent,rand){
    const hat=group(parent,V(.012,2.914,.014));
    hat.rotation.z=-.135;hat.rotation.x=.032;
    const stitch=knit();
    const wine=standard(0x792337,.93,0,{bumpMap:stitch,bumpScale:.012});
    const ivory=standard(0xf4debd,.97,0,{bumpMap:stitch,bumpScale:.006});
    const profile=new T.CatmullRomCurve3([
      V(.805,-.143),V(.881,.099),V(.805,.29),V(.665,.493),V(.425,.663),V(.18,.736),V(.001,.757)
    ]);
    const dome=(u,v,extra=0)=>{
      const p=profile.getPoint(v),a=tau*u;
      const r=p.x+extra+(.009*cos(a*40)+.013*sin(a*8+v*2))*(1-v);
      return polar(r,p.y,a).addScaledVector(X,v*v*.21);
    };
    mesh(hat,surface(168,44,dome),wine);
    // A raised rib-knit cuff and a slender piping line in the same yarn.
    mesh(hat,surface(272,32,(u,v)=>{
      const a=tau*u,b=tau*v;
      return polar(.844+.101*cos(b)+.0125*cos(68*a),-.034+.151*sin(b),a);
    }),ivory);
    for(const v of [.281,.522]){
      mesh(hat,surface(144,3,(u,f)=>dome(u,v+.014*f,.008)),ivory);
    }
    const motifs=[];
    for(let i=0;i<26;i++){
      for(let row=-2;row<=2;row++)for(let dx=0;dx<(abs(row)===2?1:2);dx++){
        const off=(abs(row)===2?0:(2-abs(row))*(dx?1:-1));
        const u=(i+.15*off)/26,v=.404+.033*row;
        motifs.push({p:dome(u,v,.004),s:V(.016,.022,.016)});
      }
    }
    instances(hat,new T.SphereGeometry(1,7,6),ivory,motifs,false);
    const pom=V(.243,.865,0);
    ball(hat,pom,.248,ivory);
    const tufts=[];
    for(let i=0;i<270;i++){
      const y=rand()*2-1,d=polar(sqrt(1-y*y),y,i*2.4);
      tufts.push({p:pom.clone().addScaledVector(d,.213+rand()*.028),s:.026+.021*rand()});
    }
    instances(hat,new T.SphereGeometry(1,6,5),ivory,tufts);
  }
  function scarf(parent){
    const weave=knit();weave.repeat.set(22,5);
    const cloth=standard(0xb77272,.93,0,{bumpMap:weave,bumpScale:.008});
    const hem=standard(0xe3bca4,.89);
    const tailMap=knit();tailMap.repeat.set(4,6);
    const tailMat=cloth.clone();tailMat.bumpMap=tailMap;
    for(let i=0;i<2;i++){
      const length=i?.773:1.045;
      function tail(u,t,lift=0){
        const a=u*tau,spread=.157*min(1,sqrt(1-t)*5+.09);
        const k=i?.582:.305;
        const x=k+(i?.296:.158)*t+.04*sin(t*4);
        const y=1.733-length*t+.043*cos(a)*t;
        const z=.951*sqrt(max(.038,1-(x/1.083)**2-((y-.903)/.999)**2))+.09+.144*t**5;
        return V(x+spread*cos(a),y,z+.064*sin(a)+.027*cos(a*4)-.46*spread*cos(a)+lift*sin(a));
      }
      mesh(parent,surface(36,50,(u,v)=>tail(u,v)),tailMat);
      for(const t of [.784,.856]){
        mesh(parent,surface(36,4,(u,v)=>tail(u,t+.026*v,.007)),hem);
      }
      for(let j=-3;j<=3;j++){
        const p=tail(Math.acos(j/3)/tau,.952);
        path(parent,[p,p.clone().add(V(.012,-.07,.008)),p.clone().add(V(.032,-.14+.011*cos(j),.03))],.0135,cloth,6,6);
      }
    }
    mesh(parent,surface(144,46,(u,v)=>{
      const a=u*tau,b=v*tau;
      const fold=.013*cos(5*b+sin(3*a))+.018*sin(3*b+a*2);
      return polar(.798+(.162+fold)*cos(b),1.751+.194*sin(b)+.065*sin(a+.25)+.017*cos(3*a),a);
    }),cloth);
  }
  function snowman(parent,reflect,rand){
    const crystals=grain(66);
    const snow=standard(0xfffaf3,.83,0,{bumpMap:crystals,bumpScale:.00115,vertexColors:true});
    const charcoal=reflect(0x211922,.188,.22),wood=standard(0x785343,.93);
    const nose=standard(0xe28649,.76);
    function snowball(y,rx,ry,rz,isHead){
      const geometry=new T.SphereGeometry(1,96,68);
      const p=geometry.attributes.position,colors=[];
      for(let i=0;i<p.count;i++){
        const a=V().fromBufferAttribute(p,i);
        const wobble=.008*sin(4*a.x+3*a.y)*cos(5*a.z)+.006*sin(7*a.z+2*a.y);
        const belly=1+wobble-(isHead?.025:.084)*a.y;
        a.x*=rx*belly;a.z*=rz*belly;a.y*=ry*(1+wobble);
        p.setXYZ(i,a.x,a.y,a.z);
        const tint=C(0xffffff);
        if(isHead){
          const pink=exp(-(((abs(a.x)-.498)/.161)**2+((a.y+.142)/.111)**2));
          if(a.z>0)tint.lerp(C(0xea8582),pink*.92);
          tint.multiplyScalar(.73+.27*T.MathUtils.smoothstep(a.y,-.66,-.393));
        } else {
          tint.multiplyScalar(1-.28*T.MathUtils.smoothstep(a.y,.497,.856)-.24*T.MathUtils.smoothstep(-a.y,.53,.925));
        }
        tint.toArray(colors,i*3);
      }
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.computeVertexNormals();mesh(parent,geometry,snow,V(0,y,0));
    }
    snowball(.902,1.045,1.006,.964,false);
    snowball(2.355,.922,.829,.863,true);
    contact(parent,0,0,3.26,2.756,.56);
    contact(parent,0,0,1.982,1.98,.58);
    const face=(x,y)=>.863*sqrt(1-(x/.922)**2-((y-2.355)/.829)**2);
    const pearl=basic(0xfffff6);
    for(const sign of [-1,1]){
      const x=.314*sign,y=2.398,z=face(x,y);
      const eye=ball(parent,V(x,y,z),V(.082,.102,.061),charcoal);
      eye.rotation.y=.31*sign;
      ball(parent,V(x-.016,y+.035,z+.054),.0134,pearl,false);
      const arm=points=>points.map(([a,b,c])=>V(a*sign,b+(sign>0?(a-.84)*.256:0),c));
      const twig=(pts,r)=>{
        const v=arm(pts);
        path(parent,v,r,wood,17,9);
        ball(parent,v[v.length-1],r,wood);
      };
      twig([[.86,1.197,0],[1.095,1.298,.042],[1.29,1.53,.038],[1.548,1.674,.117]],.039);
      twig([[1.252,1.49,.048],[1.295,1.682,.045],[1.272,1.864,.076]],.03);
      twig([[1.416,1.604,.062],[1.484,1.57,.137],[1.611,1.599,.182]],.026);
    }
    for(let i=0;i<7;i++){
      const x=(i-3)*.066,y=2.079+x*x*1.42;
      ball(parent,V(x,y,face(x,y)+.011),i%2?.019:.021,charcoal,false);
    }
    mesh(parent,surface(40,24,(u,v)=>{
      const r=.134*pow(1-v,.725)+.001;
      return V(-.131*v+.017*v*v+r*cos(u*tau),2.291+.072*v*v+r*sin(u*tau),.796+.547*v);
    }),nose);
    for(const y of [.611,1.105]){
      const h=(y-.902)/1.006;
      const z=.964*sqrt(1-h*h)*(1-.084*h);
      ball(parent,V(0,y,z),V(.095,.094,.058),charcoal);
    }
    beanie(parent,rand);
    scarf(parent);
    parent.rotation.y=-.246;
  }


  function create(id){
    const isTree=id==='tree',canvas=document.getElementById('canvas-'+id);
    const panel=canvas.parentElement,card=panel.parentElement;
    const slider=document.getElementById('slider-'+id);
    const snowButton=document.getElementById('snow-btn-'+id);
    const focus=document.getElementById('focus');
    const rand=random(isTree?2353:8073);
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
    if(!gl){
      const note=document.createElement('span');
      note.className='gpu-warning';note.textContent='Bật WebGL 2 trong trình duyệt để xem mô hình 3D.';
      canvas.after(note);return;
    }
    const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:true});
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.90;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,55);
    scene.background=null;
    renderer.setClearColor(isTree?0x091c21:0x0c1b38,1);
    const env=studio(renderer);
    const reflect=(color,roughness,metalness)=>standard(color,roughness,metalness,{envMap:env,envMapIntensity:1.15});
    const sky=winterNight(scene,isTree);
    const world=group(scene),subject=group(world);
    const key=new T.DirectionalLight(C(isTree?0xffead3:0xb9d5ff),isTree?.94:.936);
    key.position.set(isTree?-4.36:4.87,7.55,4.63);
    key.target.position.set(0,1.33,0);
    key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-3.72,right:3.72,top:3.88,bottom:-3.88,near:.5,far:17});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias=-.0004;key.shadow.normalBias=.012;
    scene.add(key,key.target);
    const rim=new T.DirectionalLight(C(isTree?0xbbe5ff:0x94caff),isTree?1.37:1.98);
    rim.position.set(2.7,3.7,-4.85);scene.add(rim);
    const ambient=new T.HemisphereLight(C(0xc8e2ff),C(0x9a98b4),isTree?.344:.35);
    scene.add(ambient);
    const weather=flakes(scene,rand);
    const lamps=isTree?christmasTree(subject,reflect,rand):null;
    if(!isTree){snowman(subject,reflect,rand);lantern(world,reflect);}

    let lost=false,dirty=true,visible=true,previous=0,clock=0;
    let theta=0,goal=0,speed=0,pointer=null,syncing=false,wantSnow=true;
    const wrap=a=>((a+180)%360+360)%360-180;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});
    canvas.addEventListener('webglcontextrestored',()=>{lost=false;dirty=true;});
    const io=new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;
      if(visible)dirty=true;
    });
    io.observe(canvas);

    function report(){
      const value=Math.round(wrap(goal));
      if(value===slider.valueAsNumber)return;
      syncing=true;slider.value=value;
      slider.dispatchEvent(new Event('input',{bubbles:true}));
      syncing=false;
    }
    canvas.onpointerdown=e=>{
      if(pointer || e.button!==0)return;
      speed=0;
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,start:goal,drag:false,
        span:canvas.getBoundingClientRect().width};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(pointer?.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x;
      if(!pointer.drag && abs(dx)<4)return;
      pointer.drag=true;
      const next=pointer.start+dx*305/pointer.span;
      const dt=max(.008,(e.timeStamp-pointer.time)/1000);
      speed=clamp(.55*speed+.45*(next-goal)/dt,-490,490);
      goal=next;pointer.time=e.timeStamp;
      report();
    };
    canvas.onpointerup=e=>{
      if(pointer?.id!==e.pointerId)return;
      const box=canvas.getBoundingClientRect();
      if(!pointer.drag && abs(e.clientY-pointer.y)<7 && e.clientY-box.top<box.height*.48)snowButton.click();
      if(e.timeStamp-pointer.time>80 || !pointer.drag)speed=0;
      pointer=null;
    };
    canvas.onpointercancel=()=>{pointer=null;speed=0;};
    slider.addEventListener('pointerdown',()=>{speed=0;});
    const center=isTree?2.347:1.906;
    const target=V(0,center,0);
    camera.position.set(0,center+2.39,11.56);
    camera.lookAt(target);

    window.FestiveScenes[id]={
      setState({snow,angle}){
        wantSnow=snow;
        if(!syncing && angle!==Math.round(wrap(goal)) && !(angle===180&&wrap(goal)===-180)){
          speed=0;goal+=wrap(angle-goal);
        }
      },
      resize({width,height,dpr}){
        if(!width||!height)return;
        const bar=panel.querySelector('.dock');
        const top=height-bar.offsetTop,space=height-top;
        const distance=camera.position.distanceTo(target);
        const units=min((space-13)/(isTree?5.89:4.94),width/(isTree?4.56:4.74));
        const f=units*distance;
        camera.fov=2*Math.atan(height/(2*f))*180/PI;
        camera.setViewOffset(width,height,0,top/2+1,width,height);
        camera.updateProjectionMatrix();
        renderer.setSize(canvas.width,canvas.height,false);
        weather.uniforms.pixels.value=f*dpr;
        if(lamps)lamps.pixels.value=f*dpr;
        dirty=true;
      },
      render(time){
        if(lost||!visible||card.hidden||(focus.open && card.parentElement!==focus))return;
        const dt=clamp((time-previous)*.001,0,.05);previous=time;clock+=dt;
        if(!pointer && abs(speed)>.9){
          const decay=exp(-6.6*dt);goal+=speed*(1-decay)/6.6;speed*=decay;report();
        }
        if(abs(goal-theta)>.003){
          theta+=(goal-theta)*(1-exp(-(pointer?22:13)*dt));dirty=true;
        }
        const u=weather.uniforms;
        u.opacity.value+=((wantSnow?1:0)-u.opacity.value)*(1-exp(-6.5*dt));
        const falling=u.opacity.value>.002;
        if(!dirty&&!lamps&&!falling&&!weather.points.visible)return;
        weather.points.visible=falling;
        u.clock.value=clock;
        if(lamps)lamps.clock.value=clock;
        if(dirty){
          world.rotation.y=theta*PI/180;
          sky.position.x=-.58*sin(world.rotation.y);
          renderer.shadowMap.needsUpdate=true;
        }
        renderer.render(scene,camera);
        dirty=false;
      }
    };
  }
  create('tree');
  create('snowman');
})();
