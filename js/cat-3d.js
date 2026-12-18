/* Holiday Glow â€¢ hand-painted mochi kitten, Three.js classic */
(() => {
  'use strict';
  const T = window.THREE;
  const { PI, sin, cos, sqrt, exp } = Math;
  const TAU = 2*PI;
  const palettes=window.CAT_PALETTES=Object.freeze({
    calico:  {name:'Cam sữa',  body:'#F4ECE4', patch:'#E89858', tail:'#D8D3CE'},
    gray:    {name:'Xám khói', body:'#DFE3EC', patch:'#7D869C', tail:'#B6BDCB'},
    siamese: {name:'Trà sữa',  body:'#F1E4D1', patch:'#8C6250', tail:'#C7AE98'},
    tuxedo:  {name:'Bò sữa',   body:'#F5F2EE', patch:'#42404D', tail:'#42404D'}
  });

  // The controls move with the article into and out of the focus dialog.
  window.FestiveUI.addCatPalette = (canvas,setPalette)=>{
    const strip=document.createElement('div');
    strip.className='cat-palette glass';
    strip.setAttribute('role','group');
    strip.setAttribute('aria-label','Màu lông mèo · '+canvas.getAttribute('aria-label'));
    for(const [key,color] of Object.entries(palettes)){
      const swatch=document.createElement('button');
      swatch.type='button';
      swatch.dataset.palette=key;
      swatch.setAttribute('aria-label',color.name);
      swatch.setAttribute('aria-pressed',String(key==='calico'));
      swatch.style.setProperty('--coat',color.body);
      swatch.style.setProperty('--patch',color.patch);
      strip.append(swatch);
    }
    strip.addEventListener('pointerdown',e=>e.stopPropagation());
    strip.addEventListener('click',e=>{
      e.stopPropagation();
      const selected=e.target.closest('button[data-palette]');
      if(!selected||selected.getAttribute('aria-pressed')==='true')return;
      setPalette(selected.dataset.palette);
      for(const button of strip.children){
        button.setAttribute('aria-pressed',String(button===selected));
      }
    });
    canvas.parentElement.querySelector('.mode').after(strip);
    return strip;
  };

  const v = (x,y,z) => new T.Vector3(x,y,z);
  const tint = hex => new T.Color(hex).convertSRGBToLinear();
  const smooth = T.MathUtils.smoothstep;

  // Shared cel ramp and ink for both Christmas dioramas. No external assets.
  const ramp=new T.DataTexture(new Uint8Array([
    58,58,58,255, 144,144,144,255, 255,255,255,255
  ]),3,1,T.RGBAFormat);
  ramp.minFilter=ramp.magFilter=T.NearestFilter;
  ramp.generateMipmaps=false;
  ramp.needsUpdate=true;
  const toon=(hex,options={})=>new T.MeshToonMaterial({
    color:tint(hex),gradientMap:ramp,...options
  });
  const ink=toon(0,{emissive:tint('#2B1E26'),side:T.BackSide,toneMapped:false});
  function outline(object,scale=1.034,centerY=0){
    const line=new T.Mesh(object.geometry,ink);
    line.scale.setScalar(scale);
    line.position.y=centerY*(1-scale);
    object.add(line);
    return object;
  }
  // For a curved tube, offset along its local normals so the line stays
  // centred on every bend. Follow the same morph weights as the original.
  function contour(object,amount){
    const geo=object.geometry.clone();
    const {position:p,normal:n}=geo.attributes;
    for(let i=0;i<p.count;i++){
      p.setXYZ(i,p.getX(i)+n.getX(i)*amount,p.getY(i)+n.getY(i)*amount,p.getZ(i)+n.getZ(i)*amount);
    }
    const line=new T.Mesh(geo,ink);
    if(object.morphTargetInfluences)line.morphTargetInfluences=object.morphTargetInfluences;
    object.add(line);
    return object;
  }
  window.HolidayInk={toon,outline,contour,ink};

  // Painted maps use normalized UVs with the canvas origin at the top left.
  // Repaint the same backing canvases, independently for each mesh instance.
  function pigments() {
    const layers=[];
    function paint(w,h,draw,fixed=false) {
      const c=document.createElement('canvas');
      c.width=w; c.height=h;
      const ctx=c.getContext('2d');
      ctx.scale(w,h);
      const tex=new T.CanvasTexture(c);
      if(fixed)draw(ctx);
      else layers.push(color=>{
        ctx.fillStyle=color.body;
        ctx.fillRect(0,0,1,1);
        draw(ctx,color);
        tex.needsUpdate=true;
      });
      tex.encoding=T.sRGBEncoding;
      tex.wrapS=T.RepeatWrapping;
      return tex;
    }
    function dab(ctx,x,y,w,h,stops) {
      ctx.save();
      ctx.translate(x,y); ctx.scale(w,h);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      stops.forEach(([at,c])=>g.addColorStop(at,c));
      ctx.fillStyle=g; ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    const face=paint(1024,512,(ctx,color)=>{
      // A single marking from the nape over the cat’s right ear (right in rear view).
      ctx.save();
      ctx.fillStyle=color.patch;
      ctx.beginPath();
      ctx.moveTo(.068,.244);
      ctx.bezierCurveTo(.087,.087,.332,.037,.454,.116);
      ctx.bezierCurveTo(.493,.151,.453,.296,.401,.354);
      ctx.bezierCurveTo(.328,.439,.244,.47,.171,.407);
      ctx.bezierCurveTo(.113,.362,.071,.328,.068,.244);
      ctx.fill();
      ctx.restore();
      for (const s of [-1,1]) {
        dab(ctx,.5+s*.084,.578,.046,.063,
          [[0,'#ee8585c0'],[.45,'#fa9992a8'],[1,'#ffa08c00']]);
      }
    });
    const back=paint(512,256,(ctx,color)=>{
      ctx.fillStyle=color.patch;
      ctx.beginPath();ctx.ellipse(.452,.543,.064,.14,0,0,TAU);ctx.fill();
    });
    const tail=paint(256,64,(ctx,color)=>{
      ctx.fillStyle=color.tail;ctx.fillRect(0,0,1,1);
      ctx.fillStyle=color.patch;ctx.fillRect(.73,0,.27,1);
    });
    tail.wrapS=T.ClampToEdgeWrapping;
    const knit=paint(256,128,ctx=>{
      ctx.fillStyle='#ce5864';ctx.fillRect(0,0,1,1);
      ctx.fillStyle='#ffdfb6';ctx.fillRect(0,.438,1,.054);
      ctx.fillStyle='#933952';ctx.fillRect(0,.556,1,.096);
    },true);
    knit.wrapT=T.RepeatWrapping;
    knit.offset.y=.5;
    return {face,back,tail,knit,repaint(color){for(const draw of layers)draw(color);}};
  }

  function sculpt(geo,segments,warp) {
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) p.setXYZ(i,...warp(p.getX(i),p.getY(i),p.getZ(i)));
    geo.computeVertexNormals();
    // Average the normals at the duplicated UV seam.
    if(geo.type==='SphereGeometry') {
      const n=geo.attributes.normal;
      for(let i=0;i<p.count;i+=segments+1) {
        const a=new T.Vector3().fromBufferAttribute(n,i)
          .add(new T.Vector3().fromBufferAttribute(n,i+segments)).normalize();
        for(const j of [i,i+segments]) n.setXYZ(j,a.x,a.y,a.z);
      }
    }
    return geo;
  }
  function sphere(warp,segments=48) {
    return sculpt(new T.SphereGeometry(1,segments,segments/2,-PI/2),segments,warp);
  }

  window.createHolidayCat3D = function createHolidayCat3D(options={}) {
    const tex=pigments();
    const fur=toon(0xffffff),marking=toon(0xffffff),shell=toon('#f5ae9f');
    let activeKey;
    function setPalette(key){
      if(activeKey===key||!Object.prototype.hasOwnProperty.call(palettes,key))return;
      const color=palettes[key];
      fur.color.copy(tint(color.body));
      marking.color.copy(tint(color.patch));
      tex.repaint(color);
      activeKey=key;
    }
    setPalette('calico');
    const cocoa=toon('#372233'), pink=toon('#cb706a'), dot=toon('#211923');
    const ball=new T.SphereGeometry(1,36,24);
    function add(parent,obj,x=0,y=0,z=0) {
      obj.position.set(x,y,z);
      parent.add(obj);
      return obj;
    }
    function part(parent,geo,material,...xyz) {
      const obj=add(parent,new T.Mesh(geo,material),...xyz);
      obj.castShadow=obj.receiveShadow=true;
      return obj;
    }
    function oval(parent,material,x,y,z,w,h,d) {
      const obj=part(parent,ball,material,x,y,z);
      obj.scale.set(w,h,d);
      return obj;
    }
    const group=new T.Group();
    group.name='HolidayCat3D';
    const chest=add(group,new T.Group());
    const head=add(chest,new T.Group(),0,1.43,.055);

    // The haunches are shaped into the turned body, with a flat seating surface.
    const profile=new T.SplineCurve([
      [0,-.008],[.404,-.008],[.566,.064],[.643,.225],[.652,.388],
      [.611,.563],[.517,.771],[.456,.953],[.368,1.079],[0,1.127]
    ].map(([x,y])=>new T.Vector2(x,y)));
    const body=new T.LatheGeometry(profile.getPoints(52),88);
    sculpt(body,88,(x,y,z)=>{
      const hips=exp(-(((y-.261)/.203)**2))*(x/.65)**4;
      return [x*(1+.179*hips),y,z*(.932+.37*hips)-.064*(1-y)];
    });
    outline(part(chest,body,toon('#ffffff',{map:tex.back})),1.04,.53);
    for (const side of [-1,1]) {
      const paw=oval(group,fur,side*.184,.143,.543,.191,.161,.226);
      outline(paw,1.05);
      paw.rotation.y=-.11*side;
      paw.rotation.x=-.15;
    }

    // Face details follow the same curved surface as the cheeks.
    const width=y=>.827*(1-.105*y+.049*exp(-(((y+.27)/.419)**2)));
    const depth=y=>.668*(1-.057*y);
    const height=.577;
    const front=(x,y)=>{
      const f=y/height;
      return depth(f)*sqrt(1-f*f-(x/width(f))**2);
    };
    outline(part(head,sphere((x,y,z)=>[x*width(y),height*y,z*depth(y)],96),
      toon('#ffffff',{map:tex.face})),1.036).receiveShadow=false;
    const ear=sphere((x,y,z)=>[.283*x*(1-.51*y),.32*y,.205*z*(1-.48*y)]);
    const inside=sphere((x,y,z)=>[.156*x*(1-.45*y),.172*y,.044*z-.087*y]);
    const eyes=[];
    for(const s of [-1,1]) {
      const outer=part(head,ear,s<0?marking:fur,.486*s,.381,-.027);
      outline(outer,1.05);
      outer.rotation.z=-s*.298;
      outer.rotation.y=s*.23;
      part(outer,inside,shell,0,.044,.158);
      const x=s*.302, y=-.05;
      const eye=add(head,new T.Group(),x,y,front(x,y)+.003);
      eye.rotation.y=s*.301;
      oval(eye,dot,0,0,0,.064,.071,.031);
      eyes.push(eye);
      const smile=[[0,-.118],[.018,-.147],[.055,-.154],[.092,-.128]]
        .map(([u,h])=>v(u*s,h,front(u,h)+.007));
      part(head,new T.TubeGeometry(new T.CatmullRomCurve3(smile),16,.011,8),cocoa);
      oval(head,cocoa,...smile[3].toArray(),.011,.011,.011);
    }
    part(head,sphere((x,y,z)=>[.045*x*(1+.48*y),.032*y,.026*z],32),
      pink,0,-.09,front(0,-.09)+.006);
    head.rotation.x=-.225;

    // A rounded roll follows the neck, with a tiny knitted tie off to one side.
    const tet=options.accessory==='tet';
    const trim=tet?toon('#ad2433'):toon('#ffffff',{map:tex.knit});
    const band=new T.TorusGeometry(.55,tet?.063:.103,28,88);
    sculpt(band,88,(x,y,z)=>[x,-z*1.13-.047*y,y*.932+.01]);
    contour(part(chest,band,trim,0,.927,0),.016);
    if(tet) {
      const gold=toon('#efb751');
      part(chest,new T.TorusGeometry(.046,.013,10,28),gold,0,.84,.565);
      oval(chest,gold,0,.739,.593,.108,.112,.102);
      part(chest,new T.TorusGeometry(.104,.01,8,40),gold,0,.733,.593).rotation.x=PI/2;
      oval(chest,cocoa,0,.701,.688,.017,.021,.007);
    } else {
      const wool=toon('#ce5864');
      const end=add(chest,new T.Group(),.365,.69,.481);
      end.rotation.set(-.31,-.04,.235);
      const tab=sphere((x,y,z)=>[x*.126*(1+.34*y*y),y*.259,z*.066]);
      outline(part(end,tab,wool),1.05);
      oval(end,toon('#F4ECE4'),0,-.138,.047,.12,.02,.018);
      oval(chest,wool,.319,.878,.51,.138,.124,.113);
    }

    // The tip curls up on the viewer's right in rear view, as on the pier.
    const curve=new T.CatmullRomCurve3([
      v(-.083,.278,-.434),v(-.32,.164,-.629),v(-.689,.136,-.655),
      v(-.958,.182,-.521),v(-1.104,.36,-.339),v(-1.111,.526,-.204),
      v(-1.021,.646,-.156)
    ]);
    const tailGeo=new T.TubeGeometry(curve,60,.133,20);
    const p=tailGeo.attributes.position, uv=tailGeo.attributes.uv;
    const sway=v(-.092,.042,.096);
    const offsets=[];
    for(let i=0;i<p.count;i++) {
      const f=smooth(uv.getX(i),.655,1);
      offsets.push(sway.x*f,sway.y*f,sway.z*f);
    }
    tailGeo.morphTargetsRelative=true;
    tailGeo.morphAttributes.position=[new T.Float32BufferAttribute(offsets,3)];
    const tail=contour(part(group,tailGeo,toon('#ffffff',{map:tex.tail})),.015);
    const end=curve.getPoint(1);
    const tip=outline(oval(group,marking,...end.toArray(),.133,.133,.133),1.05);

    let nextBlink=2.3+Math.random()*1.4;
    // Seconds supplied by the card's own animation clock.
    function update(time) {
      const breath=sin(time*2.03);
      chest.scale.y=1+.007*breath;
      head.rotation.z=-.034+.03*sin(.95*time);
      head.rotation.y=.014+.039*sin(.61*time);
      const t=time-nextBlink;
      if(t>=.175) nextBlink=time+(Math.random()<.13?.21:2.6+Math.random()*3.6);
      const open=1-.932*(smooth(t,0,.066)-smooth(t,.083,.175));
      for(const eye of eyes) eye.scale.y=open;
      const wave=.5+.5*sin(1.68*time+.3*sin(time));
      tail.morphTargetInfluences[0]=wave;
      tip.position.copy(end).addScaledVector(sway,wave);
    }
    update(0);
    return {group,update,setPalette};
  };
})();
