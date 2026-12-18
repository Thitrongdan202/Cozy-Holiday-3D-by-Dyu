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
  const {toon,outline,contour,ink}=window.HolidayInk;
  const flat=(hex,opts={})=>toon(0,{emissive:C(hex),toneMapped:false,...opts});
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
    return outline(mesh(g,geom,m,pos),1.04);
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
    const m=flat(0x383155,{map:softShadow,transparent:true,opacity,depthWrite:false});
    const obj=mesh(parent,new T.PlaneGeometry(w,d),m,V(x,.012,z),false);
    obj.rotation.x=-PI/2;
  }
  // A painted backdrop sits behind a real, shadow-receiving snow bank.
  function winterNight(scene,isTree){
    const land=surface(120,36,(u,v)=>{
      const x=(u-.5)*34;
      const z=7-v*(10.9+.77*sin(x*.82)+.46*sin(1.62*x+.4));
      const drift=T.MathUtils.smoothstep(abs(z),2.9,5);
      return V(x,drift*(.14*sin(x*1.21)-.16),z);
    },false);
    const colors=[],p=land.attributes.position;
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i),x=p.getX(i);
      const dusk=T.MathUtils.smoothstep(abs(z)+abs(x)*.24,1.22,4.72);
      C(0xd2d6e9).lerp(C(0x808cba),dusk)
        .multiplyScalar(1-.55*T.MathUtils.smoothstep(z,2.19,4.27)).toArray(colors,3*i);
    }
    land.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    mesh(scene,land,toon(0xffffff,{vertexColors:true})).castShadow=false;

    // Small horizontal strokes break up the foreground like dry gouache.
    const rand=random(5321),strokes=[];
    for(let i=0;i<98;i++){
      const x=(rand()-.5)*13,z=rand()*5.62-2.87;
      if(Math.hypot(x,z)<(isTree?2.63:1.86))continue;
      strokes.push({p:V(x,.009,z),s:V(.025+rand()**2*.105,.005,.028+rand()*.035)});
    }
    instances(scene,new T.SphereGeometry(1,10,6),toon(0xcdd7f2),strokes,false);
    let last='';
    return (width,height,space,dpr)=>{
      const key=[width,height,space,dpr].join('/');
      if(key===last)return;
      last=key;
      const rand=random(isTree?567:821);
      const ratio=max(1.5,dpr);
      const back=texture(Math.round(width*ratio),Math.round(height*ratio),(c,w,h)=>{
        const sky=space*ratio,u=min(w/490,sky/260);
        const paint=c.createLinearGradient(0,0,0,.66*sky);
        paint.addColorStop(0,'#1A1B33');paint.addColorStop(.75,'#343A63');
        paint.addColorStop(1,'#69618b');
        c.fillStyle=paint;c.fillRect(0,0,w,h);
        const mx=w*(isTree?.171:.195),my=sky*(isTree?.28:.269),r=13*u;
        gradient(c,mx,my,6.3*r,[[0,'#ffdfb23b'],[.36,'#ffd5961b'],[1,'#ffc49c00']]);
        for(let i=0;i<215;i++){
          const x=rand()*w,y=rand()*sky*.61,s=(.26+rand()**3*.77)*u;
          if(Math.hypot(x-mx,y-my)<1.64*r)continue;
          c.globalAlpha=.48+.5*rand();
          c.fillStyle=i%4?'#f5e7de':'#ffda97';
          c.beginPath();c.arc(x,y,s,0,tau);c.fill();
          if(s>.86*u)gradient(c,x,y,6*s,[[0,'#ffe5aa60'],[1,'#ffdca300']]);
        }
        c.globalAlpha=1;
        const moon=texture(Math.ceil(4*r),Math.ceil(4*r),ctx=>{
          ctx.fillStyle='#fff0c7';ctx.beginPath();ctx.arc(2*r,2*r,r,0,tau);ctx.fill();
          ctx.globalCompositeOperation='destination-out';
          ctx.beginPath();ctx.arc(2.415*r,1.678*r,1.02*r,0,tau);ctx.fill();
        });
        c.drawImage(moon.image,mx-2*r,my-2*r);moon.dispose();

        // The tree line and cottages share the same seeded ridge profiles.
        const wave=(layer,t)=>sky*(.523+.064*layer+.033*sin(7*t+layer*2)
          +.018*cos(15*t-layer*2.1)+.025*sin(PI*t));
        function pine(x,y,size,col){
          c.fillStyle=col;
          for(let j=0;j<3;j++){
            const top=y-size*(1-.26*j),half=size*(.119+.047*j);
            c.beginPath();c.moveTo(x,top);c.lineTo(x-half,top+.47*size);
            c.quadraticCurveTo(x,top+.52*size,x+half,top+.47*size);c.fill();
          }
        }
        function cabin(x,y,k){
          c.save();c.translate(x,y);c.scale(k,k);
          c.fillStyle='#392f50';c.fillRect(-8,-8,16,10);
          c.fillRect(3,-13,2,7);
          c.beginPath();c.moveTo(-11,-7);c.lineTo(0,-15);c.lineTo(11,-7);c.fill();
          c.strokeStyle='#d2c8e0';c.lineWidth=2;c.stroke();
          for(const a of [-5,1]){
            c.fillStyle='#ffd39a';c.fillRect(a,-6,3,4);
            gradient(c,a+1,-4,10,[[0,'#ffc07365'],[1,'#ffbf6000']]);
          }
          c.restore();
        }
        for(let j=0;j<4;j++){
          const color=['#515780','#6c75a1','#959dc5','#bac1df'][j];
          if(j===1||j===2){
            for(let i=0;i<93;i++){
              const t=rand(),size=(4+rand()**2*23)*(j===1?.68:1);
              pine(t*w,wave(j,t)+2*u,u*size,j===1?'#3c4166':'#53577e');
            }
            for(const t of (j===1?[.066,.1,.22,.78,.945]:[.14,.843,.888])){
              cabin(t*w,wave(j,t),u*(j===1?.58:.9));
            }
          }
          c.fillStyle=color;c.beginPath();c.moveTo(0,h);
          for(let i=0;i<=300;i++)c.lineTo(w*i/300,wave(j,i/300));
          c.lineTo(w,h);c.fill();
        }
      });
      if(scene.background)scene.background.dispose();
      scene.background=back;
    };
  }

  function flakes(scene,rand){
    const pos=[],seeds=[];
    for(let i=0;i<342;i++){
      const z=i<210?-8+rand()*7:i<315?-1+rand()*3.25:2.25+rand()*3.5;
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
          gl_PointSize=max(1.3,(.023+.046*seed.z+.044*blur)*pixels/(-mv.z));
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying float alpha,blur;
        uniform float opacity;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float d=length(p)*2.;
          float f=1.-smoothstep(.63*(1.-blur),1.,d);
          gl_FragColor=vec4(.94,.974,1.,alpha*f*opacity);
        }`
    });
    const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=8;scene.add(points);
    return {uniforms,points};
  }


  function fir(parent,rand,brass){
    const points=[],lamps=[],tints=[],baubles=[[],[],[]],caps=[];
    const greens=[0x265754,0x29665b,0x30705f,0x367b68,0x458972];
    const ribbon=toon(0xffda89,{side:T.DoubleSide});
    const piping=toon(0xffefbd);
    outline(cylinder(parent,.49,.135,.173,1.02,toon(0x654039)),1.05);
    contact(parent,0,0,3.6,3.3,.55);
    for(let j=0;j<5;j++){
      const radius=1.53-j*.259,base=.786+j*.658,peak=j===4?1.016:1.5;
      const count=14-2*j,phase=.63*j;
      // Rolled, scalloped hems on five overlapping evergreen skirts.
      const profile=new T.SplineCurve([
        [0,.024],[.62,.007],[.948,-.018],[1,.025],[.953,.112],
        [.795,.247],[.554,.48],[.327,.743],[.132,.937],[.001,1]
      ].map(([r,y])=>new T.Vector2(r,y)));
      const scallop=a=>cos(a*count+phase);
      const hem=a=>-.082*scallop(a)+.033*sin(3*a+phase);
      const branch=(a,r,y)=>polar(radius*r*(1+.029*scallop(a)*r),peak*y+hem(a)*r*r,a);
      const tier=surface(count*12,52,(u,v)=>{
        const q=profile.getPoint(v);
        return branch(u*tau,q.x,q.y);
      });
      const tone=[],p=tier.attributes.position;
      for(let i=0;i<p.count;i++){
        const col=C(greens[j]);
        const v=Math.floor(i/(count*12+1))/52;
        if(v<.292)col.multiplyScalar(.57);
        else if(v>.63&&j<4)col.multiplyScalar(.71);
        col.toArray(tone,3*i);
      }
      tier.setAttribute('color',new T.Float32BufferAttribute(tone,3));
      outline(mesh(parent,tier,toon(0xffffff,{vertexColors:true}),V(0,base,0)),1.03,.55);
      // Bind ornaments, garland and lights to the actual profile of each tier.
      function onBough(a,f,lift){
        const radial=1.063-1.05*f;
        const q=branch(a,radial,f);
        q.y+=base;
        return q.add(polar(lift,0,a));
      }
      const sweep=a=>(j===4?.35:.223)+.056*sin(a*2+.72*j)+.019*cos(a+phase);
      const tape=(u,v)=>onBough(tau*u,sweep(tau*u)+(v-.5)*.052,.029);
      mesh(parent,surface(192,4,tape),ribbon).castShadow=false;
      const edge=[];
      for(let i=0;i<=192;i++)edge.push(tape(i/192,1));
      path(parent,edge,.01,piping,256,5).castShadow=false;
      const n=12-2*j;
      for(let i=0;i<n;i++){
        const a=tau*(i+.29*j+.13)/n;
        const size=(.132+.034*rand())*(1-.104*j);
        const p=onBough(a,j===4?.15:.091,size*.64);
        baubles[(i+2*j)%3].push({p,s:size});
        caps.push({p:p.clone().addScaledVector(Y,size),s:V(.32,.215,.32).multiplyScalar(size)});
      }
      const bulbs=35-j*6;
      for(let i=0;i<bulbs;i++){
        const a=tau*(i+.45)/bulbs;
        const p=onBough(a,sweep(a)+.049,.049);
        points.push(p.x,p.y,p.z);
        lamps.push({p,s:.025+.014*rand()});
        tints.push(rand(),rand(),rand());
      }
    }
    const orb=new T.SphereGeometry(1,24,16);
    const colors=[0xffb4be,0xffd27e,0xfff3e6];
    baubles.forEach((batch,i)=>{
      instances(parent,orb,toon(colors[i]),batch);
      const edge=instances(parent,orb,ink,batch.map(({p,s})=>({p,s:s*1.05})),false);
      edge.renderOrder=1;
    });
    instances(parent,new T.CylinderGeometry(1,1,1.7,10),brass,caps);
    instances(parent,new T.SphereGeometry(1,9,7),flat(0xffedac),lamps,false);
    return fairyLights(parent,points,tints);
  }

  function fairyLights(parent,points,tints){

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
          gl_FragColor=vec4(col,shimmer*a*.78);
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
    const gilt=toon(0xffce56,{emissive:C(0x57300d)});
    outline(mesh(crown,starGeo,gilt),1.05);cylinder(crown,-.303,.042,.061,.292,brass);
    // Ink the sharp points as well as the silhouette when seen edge-on.
    for(const side of [-1,1]){
      const rim=new T.CurvePath();
      for(let i=0;i<10;i++)rim.add(new T.LineCurve3(V(...point(i,.034*side)),V(...point(i+1,.034*side))));
      mesh(crown,new T.TubeGeometry(rim,50,.012,6,true),flat(0x2b1e26)).castShadow=false;
    }
    glow(crown,V(0,0,0),1.55,0xffc165,.34);
    for(const s of [1,-1])glow(crown,V(0,0,.155*s),.48,0xffd688,.1);
    const beam=new T.PointLight(C(0xffce82),.38,1.45,2);
    beam.position.set(0,4.51,.33);parent.add(beam);
  }
  function gift(parent,x,z,w,h,angle,paper,ribbon){
    const p=group(parent,V(x,.001,z));p.rotation.y=angle;
    contact(p,0,0,w*2.26,w*2.04,.59);
    roundedBox(p,V(0,h*.45,0),[w,h*.93,w],.023,paper);
    roundedBox(p,V(0,h*.9,0),[1.064*w,h*.228,w*1.064],.019,paper);
    // Wrap both axes, including the overhang of the lid on all four faces.
    for(const a of [0,PI/2]){
      const g=group(p);g.rotation.y=a;
      roundedBox(g,V(0,h*.41,0),[w*.154,h*.812,w+.013],.005,ribbon);
      roundedBox(g,V(0,h*.905+(a?.003:0),0),[w*.154,h*.239,w*1.081],.005,ribbon);
    }
    for(const s of [-1,1]){
      const loop=new T.CatmullRomCurve3([
        V(0,.04,0),V(.155*s,.227,.018),V(.328*s,.177,.028),
        V(.272*s,.071,-.004),V(0,.046,0)
      ]);
      // Flatten the cross-section into a strip with rounded, visible edges.
      mesh(p,surface(12,32,(u,v)=>{
        const q=loop.getPoint(v),d=loop.getTangent(v);
        const b=.074*cos(tau*u),lift=.011*sin(tau*u)+.011*sin(v*tau)*b/.074;
        q.z+=b;q.x-=lift*d.y;q.y+=lift*d.x;
        return q.multiplyScalar(w).addScaledVector(Y,h*1.025);
      }),ribbon);
    }
    ball(p,V(0,h*1.04,0),V(.082,.06,.09).multiplyScalar(w),ribbon);
  }

  function christmasTree(parent,rand){
    const brass=toon(0xf4bc61,{side:T.DoubleSide});
    const wire=fir(parent,rand,brass);
    star(parent,brass);
    const wine=toon(0xb4445c),ivory=toon(0xffe3bb);
    const silk=toon(0xd86574,{side:T.DoubleSide});
    gift(parent,-1.219,.897,.694,.554,-.27,wine,brass);
    gift(parent,-.516,1.402,.509,.457,.14,ivory,silk);
    gift(parent,.927,1.092,.659,.509,.21,ivory,brass);
    gift(parent,.303,1.464,.442,.421,-.25,wine,brass);
    gift(parent,1.315,-.14,.544,.46,-.18,wine,brass);
    gift(parent,.825,-1.024,.612,.548,.25,ivory,silk);
    gift(parent,.043,-1.444,.527,.405,-.08,wine,brass);
    gift(parent,-.931,-1.148,.718,.542,-.31,ivory,brass);
    const fire=new T.PointLight(C(0xffb660),.4,3.15,2);
    fire.position.set(-.44,1.12,1.66);parent.add(fire);
    return wire;
  }


  function lantern(parent){
    const g=group(parent,V(-1.37,.012,.63));g.rotation.y=-.23;
    const iron=toon(0x56374a),trim=toon(0xe4a259);
    contact(g,0,0,1.06,.86,.62);
    outline(cylinder(g,.065,.252,.292,.128,iron,8),1.05);
    outline(cylinder(g,.131,.251,.256,.032,trim,8),1.05);
    outline(cylinder(g,.179,.21,.23,.072,iron,8),1.05);
    const lamp=flat(0xffdb8e,{toneMapped:false});
    const glass=flat(0xffc76e,{toneMapped:false,opacity:.25,transparent:true,depthWrite:false});
    cylinder(g,.419,.205,.206,.466,glass,8).castShadow=false;
    cylinder(g,.313,.102,.119,.225,lamp).castShadow=false;
    ball(g,V(0,.495,0),V(.062,.145,.061),flat(0xfff8d6,{toneMapped:false}),false);
    for(let i=0;i<4;i++){
      const a=i*PI/2+PI/4;
      const rod=cylinder(g,.423,.016,.02,.494,iron,8);
      contour(rod,.007);rod.position.copy(polar(.235,.423,a));
    }
    outline(cylinder(g,.661,.27,.28,.059,trim,8),1.05);
    outline(cylinder(g,.748,.119,.294,.132,iron,8),1.05);
    outline(cylinder(g,.84,.097,.097,.082,iron,12),1.05);
    outline(cylinder(g,.89,.128,.134,.032,trim,12),1.05);
    const handle=mesh(g,new T.TorusGeometry(.178,.016,8,32),trim,V(0,1.007,0));handle.scale.y=1.21;contour(handle,.009);
    const flame=new T.PointLight(C(0xffa245),1.04,2.72,2);
    flame.position.set(.066,.494,.105);g.add(flame);
    glow(g,V(0,.454,.06),2.04,0xff9935,.685);
    glow(g,V(0,.462,.14),.697,0xffdf88,.84);
    return flame;
  }

  function scarf(parent){
    const cloth=toon(0xce5864),hem=toon(0xffdfb6);
    for(let i=0;i<2;i++){
      const length=i?.773:1.045;
      function tail(u,t,lift=0){
        const a=u*tau,spread=.157*min(1,sqrt(1-t)*5+.09);
        const k=i?.582:.305;
        const x=k+(i?.296:.158)*t+.04*sin(t*4);
        const y=1.733-length*t+.043*cos(a)*t;
        const z=.951*sqrt(max(.038,1-(x/1.083)**2-((y-.903)/.999)**2))+.078+.061*t**5;
        return V(x+spread*cos(a),y,z+.064*sin(a)+.027*cos(a*4)-.46*spread*cos(a)+lift*sin(a));
      }
      contour(mesh(parent,surface(36,50,(u,v)=>tail(u,v)),cloth),.012);
      for(const t of [.29,.55,.794]){
        mesh(parent,surface(36,4,(u,v)=>tail(u,t+.059*v,.007)),hem);
      }
      for(let j=-3;j<=3;j++){
        const p=tail(Math.acos(j/3)/tau,.952);
        path(parent,[p,p.clone().add(V(.012,-.07,.008)),p.clone().add(V(.032,-.14+.011*cos(j),.03))],.0135,cloth,6,6);
      }
    }
    const stripes=texture(32,128,ctx=>{
      ctx.fillStyle='#ce5864';ctx.fillRect(0,0,32,128);
      ctx.fillStyle='#ffdfb6';ctx.fillRect(0,59,32,7);
      ctx.fillStyle='#933952';ctx.fillRect(0,72,32,12);
    });
    stripes.wrapT=T.RepeatWrapping;stripes.offset.y=.5;
    contour(mesh(parent,surface(144,46,(u,v)=>{
      const a=u*tau,b=v*tau;
      const fold=.013*cos(5*b+sin(3*a))+.018*sin(3*b+a*2);
      return polar(.798+(.162+fold)*cos(b),1.736+.19*sin(b)+.065*sin(a+.25)+.017*cos(3*a),a);
    }),toon(0xffffff,{map:stripes})),.016);
    const knot=group(parent,V(-.142,1.715,-.902));
    ball(knot,V(),V(.218,.191,.146),cloth).rotation.z=.34;
    for(const s of [-1,1]){
      ball(knot,V(.224*s,-.011,.042),V(.174,.121,.107),cloth).rotation.z=s*.41;
    }
  }
  function snowman(parent){
    const snow=toon(0xfff6ec);
    const painted=snow.clone();painted.vertexColors=true;
    const coal=toon(0x241924),twig=toon(0x472537);
    const pearl=flat(0xfffdf9,{toneMapped:false});
    const wood=toon(0x895139);
    const head=group(parent,V(0,2.544,0));
    head.rotation.x=-.205;
    head.rotation.z=.045;

    // A shared profile keeps the pebble eyes and curved twigs on the snow.
    const width=h=>1.211*(1-.112*h+.054*exp(-(((h+.29)/.425)**2)));
    const depth=h=>1.017*(1-.063*h);
    const front=(x,y)=>{
      const h=y/.907;
      return depth(h)*sqrt(max(0,1-h*h-(x/width(h))**2));
    };
    function sculpt(root,pos,warp,mat,paint,n=48){
      const geo=new T.SphereGeometry(1,n,n/2,-PI/2);
      const p=geo.attributes.position,colors=[];
      for(let i=0;i<p.count;i++){
        const q=warp(p.getX(i),p.getY(i),p.getZ(i));
        p.setXYZ(i,q.x,q.y,q.z);
        if(paint)paint(q).toArray(colors,i*3);
      }
      if(paint)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geo.computeVertexNormals();
      const normals=geo.attributes.normal;
      for(let i=0;i<p.count;i+=n+1){
        const a=V().fromBufferAttribute(normals,i).add(V().fromBufferAttribute(normals,i+n)).normalize();
        for(const j of [i,i+n])normals.setXYZ(j,a.x,a.y,a.z);
      }
      const part=mesh(root,geo,mat,pos);
      // Keep the graphic shadow shapes on the face clear of tiny cast shadows.
      if(root===head)part.receiveShadow=false;
      return mat===painted||mat===snow?outline(part,mat===snow?1.05:1.03):part;
    }
    sculpt(parent,V(0,.902,0),(x,y,z)=>{
      const k=1-.084*y+.006*sin(4*x+3*y)*cos(5*z);
      return V(1.045*x*k,1.006*y,.964*z*k);
    },painted,p=>C(0xffffff).multiplyScalar(1-.28*T.MathUtils.smoothstep(p.y,.47,.86)
      -.24*T.MathUtils.smoothstep(-p.y,.53,.925)),96);
    contact(parent,0,0,3.26,2.756,.56);
    contact(parent,0,0,1.982,1.98,.58);
    sculpt(head,V(),(x,y,z)=>V(x*width(y),.907*y,z*depth(y)),painted,p=>{
      const blush=exp(-(((abs(p.x)-.643)/.196)**2+((p.y+.221)/.112)**2));
      return C(0xffffff).lerp(C(0xff9794),p.z>0?.81*blush:0)
        .multiplyScalar(.8+.2*T.MathUtils.smoothstep(p.y,-.85,-.57));
    },128);

    function stroke(points,r){
      const pts=points.map(([x,y])=>V(x,y,front(x,y)+.009));
      path(head,pts,r,twig,18,9);
      for(const p of [pts[0],pts[pts.length-1]])ball(head,p,r,twig);
    }
    for(const s of [-1,1]){
      const ear=group(head,V(s*.751,.622,-.062));
      ear.rotation.z=-s*.25;ear.rotation.y=s*.242;
      sculpt(ear,V(),(x,y,z)=>V(.417*x*(1-.536*y),.519*y,.336*z*(1-.49*y)),snow);
      sculpt(ear,V(0,.074,.25),(x,y,z)=>V(.235*x*(1-.47*y),.282*y,.076*z-.142*y),
        toon(0xffbdb3));
      const x=.459*s,y=-.091;
      const eye=group(head,V(x,y,front(x,y)));
      eye.rotation.y=s*.31;
      ball(eye,V(),V(.089,.096,.052),coal);
      ball(eye,V(-.025,.035,.049),.014,pearl,false);
      stroke([[0,-.184],[s*.039,-.225],[s*.094,-.229],[s*.144,-.185]],.017);
      // Bend each fork away from the body, keeping the left tips above the lantern.
      function branch(coords,base,tip){
        const knots=coords.map(([x,y,z])=>V(s*x,y+(s>0?.22:0)*(x-.88),z));
        const line=new T.CatmullRomCurve3(knots);
        const tube=new T.TubeGeometry(line,18,base,9);
        const p=tube.attributes.position;
        for(let i=0;i<=18;i++){
          const u=i/18,center=line.getPointAt(u);
          const taper=1+(tip/base-1)*u;
          for(let j=i*10;j<(i+1)*10;j++){
            const q=V().fromBufferAttribute(p,j).sub(center).multiplyScalar(taper).add(center);
            p.setXYZ(j,q.x,q.y,q.z);
          }
        }
        tube.computeVertexNormals();
        contour(mesh(parent,tube,wood),.009);
        ball(parent,knots[knots.length-1],tip,wood);
      }
      branch([[.875,1.165,.113],[1.097,1.272,.123],[1.293,1.482,.09],
        [1.458,1.553,.088],[1.638,1.682,.129]],.055,.029);
      branch([[1.293,1.482,.09],[1.325,1.615,.081],[1.302,1.767,.115]],.037,.023);
      branch([[1.458,1.553,.088],[1.563,1.529,.132],[1.705,1.555,.164]],.031,.02);
    }
    // A short carrot shaped from a tapered, round-ended piece of clay.
    const carrot=group(head,V(0,-.098,front(0,-.098)));
    carrot.rotation.y=-.213;
    sculpt(carrot,V(0,0,.084),(x,y,z)=>{
      const r=.081*(1-.52*z);
      return V(x*r,y*r*.935+.009*z*z,.14*z);
    },toon(0xf48940)).castShadow=false;
    for(const y of [.654,1.107]){
      const h=(y-.902)/1.006;
      ball(parent,V(0,y,.964*sqrt(1-h*h)*(1-.084*h)),V(.091,.091,.052),toon(0x42272a));
    }

    // A small knit cap sits between the ears and follows the head tilt.
    const cap=group(head,V(.098,.837,.045));
    cap.rotation.z=-.203;
    const berry=toon(0xab334c),cream=toon(0xffe5be);
    const crown=(u,v)=>{
      const a=tau*u,b=v*PI/2;
      const r=(.383+.004*cos(28*a))*cos(b);
      return polar(r,.372*sin(b),a).addScaledVector(X,.055*v*v);
    };
    outline(mesh(cap,surface(128,32,crown),berry),1.045,.18);
    contour(mesh(cap,surface(240,28,(u,v)=>{
      const a=tau*u,b=tau*v;
      return polar(.377+.063*cos(b)+.006*cos(48*a),.012+.081*sin(b),a);
    }),cream),.011);
    const stitches=[];
    for(let i=0;i<20;i++){
      const u=i/20;
      for(const [du,dv] of [[0,0],[0,-.047],[0,.047],[-.012,0],[.012,0]]){
        const p=crown(u+du,.335+dv);
        stitches.push({p,s:V(.012,.015,.012)});
      }
    }
    instances(cap,new T.SphereGeometry(1,8,6),cream,stitches,false);
    const pom=V(.062,.456,0),tufts=[];
    outline(ball(cap,pom,.117,cream),1.05);
    for(let i=0;i<136;i++){
      const y=(i+.5)/68-1;
      const d=polar(sqrt(1-y*y),y,i*2.4);
      tufts.push({p:pom.clone().addScaledVector(d,.099+.006*sin(15*i)),s:.019+.005*cos(i)});
    }
    instances(cap,new T.SphereGeometry(1,7,5),cream,tufts);
    scarf(parent);
    const curl=new T.CatmullRomCurve3([
      V(.08,.492,-.699),V(.201,.383,-.958),V(.488,.402,-1.019),
      V(.687,.573,-.956),V(.726,.782,-.855),V(.651,.903,-.814)
    ]);
    contour(mesh(parent,new T.TubeGeometry(curl,44,.155,20),snow),.019);
    outline(ball(parent,curl.getPoint(1),.155,snow),1.05);
    parent.rotation.y=-.134;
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
    renderer.toneMapping=T.NoToneMapping;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,55);
    scene.background=null;
    renderer.setClearColor(0x1a1b33,1);
    const paintNight=winterNight(scene,isTree);
    const turntableGroup=group(scene),subject=group(turntableGroup);
    turntableGroup.name='turntableGroup';
    const key=new T.DirectionalLight(C(0xfff8ee),.72);
    key.position.set(isTree?-3.16:3.42,8.85,5.85);
    key.target.position.set(0,1.33,0);
    key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-3.72,right:3.72,top:3.88,bottom:-3.88,near:.5,far:17});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias=-.0004;key.shadow.normalBias=.012;
    scene.add(key,key.target);
    scene.add(new T.AmbientLight(C(0xbacfff),.438));
    const weather=flakes(scene,rand);
    const lamps=isTree?christmasTree(subject,rand):null;
    const cat=isTree?window.createHolidayCat3D({accessory:'none'}):null;
    if(isTree){
      subject.name='FirAndGifts';
      subject.position.x=.93;
      cat.group.scale.setScalar(.845);
      cat.group.position.set(-1.63,0,.665);
      cat.group.rotation.y=.17;
      turntableGroup.add(cat.group);
      window.FestiveUI.addCatPalette(canvas,cat.setPalette);
      contact(cat.group,0,.02,2.18,1.76,.57);
      contact(cat.group,0,.527,1.29,.68,.51);
      contact(cat.group,-.667,-.56,1.38,.79,.43);
    }else{
      snowman(subject);
      lantern(turntableGroup);
    }
    let shadowTime=0;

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
    const center=isTree?2.23:1.906;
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
        paintNight(width,height,space,dpr);
        const distance=camera.position.distanceTo(target);
        // On narrow cards the star sweeps under the snow control. Reserve
        // headroom for the full orbit without moving the horizontal pivot.
        const tight=isTree ? snowButton.offsetLeft-width/2 < 1.46*(space-13)/6.56
          : snowButton.offsetLeft-width/2 < 1.22*(space-13)/4.94;
        const inset=tight ? snowButton.offsetTop+snowButton.offsetHeight-6 : 0;
        const units=min((space-inset-13)/(isTree?6.56:4.94),width/(isTree?6.73:4.74));
        const f=units*distance;
        camera.fov=2*Math.atan(height/(2*f))*180/PI;
        camera.setViewOffset(width,height,0,(top-inset)/2+1,width,height);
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
          turntableGroup.rotation.y=theta*PI/180;
          renderer.shadowMap.needsUpdate=true;
        }
        if(cat){
          cat.update(clock);
          // Full-rate shadows while turning, lower cost for tiny idle movements.
          if(clock-shadowTime>=1/16){
            renderer.shadowMap.needsUpdate=true;
            shadowTime=clock;
          }
        }
        renderer.render(scene,camera);
        dirty=false;
      }
    };
  }
  create('tree');
  create('snowman');
})();
