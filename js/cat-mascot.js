/* FestiveCat — hand-drawn kitten, in a separate transparent 2D layer.
   mount(webglCanvas) returns {resize({x,y,height,dpr}), render(seconds), destroy()}.
   x,y anchor the front paws in panel CSS pixels, independent of the camera orbit. */
(() => {
  'use strict';
  const palette=Object.freeze({
    ink:'#7c4d3b', umber:'#59382e', fur:'#fff6e5', cool:'#b3a1ad',
    apricot:'#f4b47f', blush:'#f18280', sunlight:'#ffda82'
  });
  const {ink,umber,fur,cool,apricot,blush,sunlight}=palette;
  const W=270,H=246,footX=151,footY=221,bodyHeight=208;
  const {PI,sin,cos}=Math;
  const path=d=>new Path2D(d);
  function line(c,d,width=1.45,color=ink){
    c.strokeStyle=color;c.lineWidth=width;c.stroke(path(d));
  }
  function oval(c,x,y,rx,ry,color,angle=0){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,PI*2);c.fillStyle=color;c.fill();
  }
  function fill(c,d,paint){
    c.fillStyle=paint;c.fill(typeof d==='string'?path(d):d);
  }
  function shade(c,x,y,x2,y2,...tints){
    const g=c.createLinearGradient(x,y,x2,y2);
    tints.forEach((t,i)=>g.addColorStop(i/(tints.length-1),t));
    return g;
  }
  function wash(c,x,y,rx,ry,color,alpha=1,rotation=0){
    c.save();c.translate(x,y);c.rotate(rotation);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(.45,color+'a0');g.addColorStop(1,color+'00');
    c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function clip(c,d,fn){
    c.save();c.clip(path(d));fn();c.restore();
  }
  // Two translucent passes, with colour lifting on the illuminated edge.
  function outline(c,d,weight=2.2){
    line(c,d,weight*1.65,'#91534229');
    line(c,d,weight,shade(c,86,134,225,71,'#714738e6','#92593fc9','#ba7e46a6'));
  }
  function shadow(c){
    wash(c,137,216,132,24,'#394361',.51,-.017);
    wash(c,144,217,86,14,'#313359',.56);
    wash(c,154,220,49,5,'#3c2d4a',.5);
    wash(c,59,213,45,9,'#475072',.43,.09);
    wash(c,210,213,47,14,'#ffde92',.33);
  }
  function tail(c){
    const d='M114 187 C87 192 66 192 53 182 Q44 176 41 164 L38 165 Q35 155 41 146 C50 133 40 122 30 124 C14 126 9 153 14 170 C19 188 26 196 40 204 L38 206 Q65 220 107 212 Z';
    fill(c,d,shade(c,60,154,53,216,'#ffefd6','#fff5dd','#d2bdba'));
    clip(c,d,()=>{
      fill(c,'M6 172 Q16 173 24 162 L23 169 Q31 167 37 156 L37 160 L52 153 L48 117 L8 118 Z',shade(c,13,147,42,158,'#d78959',apricot,'#ffd5a3'));
      wash(c,28,132,18,23,'#ffe0b0',.74);
      line(c,'M12 153 Q20 159 24 155 M14 144 Q22 149 26 147',3,'#c5774b6f');
      wash(c,74,186,32,16,cool,.6);
      line(c,'M32 130 C14 136 15 165 24 178 M32 191 Q45 205 67 206',2,'#fff9d389');
      line(c,'M23 181 l6 -3 M25 186 l4 -2 M64 206 l7 1',1.3,'#b9907453');
      line(c,'M41 165 Q44 188 77 192',4,'#ffeab8');
    });
    outline(c,d,2.05);
  }
  function body(c){
    const silhouette='M111 116 C93 135 79 158 80 182 Q75 194 82 205 Q88 215 110 215 Q136 219 172 215 C200 219 218 207 216 188 Q215 171 208 160 L211 161 Q208 150 197 136 L200 137 Q193 123 182 116 Z';
    fill(c,silhouette,shade(c,77,183,215,143,'#b4a4ad','#f2dfce',fur,'#fff3cf'));
    clip(c,silhouette,()=>{
      wash(c,138,130,89,42,'#94665a',.68);
      wash(c,101,185,34,30,'#fff7df',.67);
      wash(c,156,179,44,40,'#fffdf4',.99);
      wash(c,178,210,75,20,'#96788a',.52);
      wash(c,210,162,24,68,sunlight,.7,-.3);
      line(c,'M195 138 Q211 159 213 183 Q214 200 206 203',5,'#fff2b3');
      line(c,'M95 157 l-4 7 M91 169 l-4 9 M92 171 l-1 4 M199 164 l4 6',1.3,'#bc8e7469');
      fill(c,'M124 144 Q128 165 143 170 L141 165 L155 180 L159 173 Q175 171 185 146 Q150 153 124 144','#fffdf080');
      line(c,'M89 197 Q85 172 109 173 Q123 174 124 187 M193 171 Q206 170 209 184',1.75,'#986345a3');
      line(c,'M133 149 l6 6 1 -4 M149 161 l6 7 3 -5 3 2 M168 155 l4 -4',1.48,'#b481605c');
    });
    outline(c,silhouette);
    // Folded haunch, hind toes and the two front paws on the snow.
    fill(c,'M87 205 Q95 199 105 201 C123 199 130 218 112 218 Q90 221 87 205',shade(c,87,198,116,220,'#f6e6d4','#dcc6b9'));
    line(c,'M89 207 Q102 198 112 205 M87 207 Q91 221 113 218',1.75,'#886044b0');
    const left='M119 169 C117 180 124 194 123 202 C114 204 111 217 124 220 C144 224 156 220 155 211 Q153 200 153 186';
    const right='M161 187 Q161 196 160 207 C152 215 162 222 173 220 Q200 221 190 205 Q188 199 192 181 L192 170';
    for(const d of [right,left]){
      fill(c,d,shade(c,153,171,155,222,'#fff5e500','#fff4dc','#fff8eb','#e3cabc'));
      line(c,d,1.9,'#835541c9');
    }
    line(c,'M126 218 Q124 213 127 211 M135 219 Q134 214 136 212 M170 218 Q168 214 171 212 M179 218 Q177 213 180 212',1.45,'#aa785db3');
    line(c,'M121 208 Q125 204 131 204 M166 207 Q173 203 181 206 M190 181 l-1 6',2,'#fffdf3');
  }

  function head(c){
    const face='M84 73 C80 58 80 23 88 14 C93 8 111 24 125 36 Q135 33 142 33 L138 29 Q146 27 154 32 L152 28 Q159 29 164 34 Q176 34 183 37 C195 26 210 12 216 17 C222 22 221 49 219 67 Q227 78 227 92 L231 90 Q233 98 229 106 L234 106 Q231 118 221 124 L226 125 Q208 144 178 146 Q162 150 144 148 C120 148 94 142 83 131 L87 130 Q75 124 71 111 L76 112 Q72 106 73 98 L77 100 Q76 84 84 73 Z';
    fill(c,face,shade(c,136,32,121,147,'#fff8df','#fff8e9','#f9e6d5','#ddc7c1'));
    clip(c,face,()=>{
      wash(c,91,104,61,56,'#aa8e9a',.32);
      wash(c,157,79,66,54,'#ffffef',.83);
      wash(c,162,126,63,23,'#fff8ea',.94);
      wash(c,222,90,47,68,'#ffdc8e',.73);
      // Irregular marmalade wash, tapering into a few loose hairs.
      fill(c,'M68 12 L100 1 Q139 28 143 42 Q143 56 131 66 L133 58 Q127 70 113 73 L117 68 Q107 77 100 78 L103 74 Q90 83 74 82 Z',shade(c,98,24,121,82,'#efa870','#f9bf86','#ffd5a690'));
      wash(c,105,48,30,41,'#d87842',.41,-.65);
      wash(c,121,66,25,23,'#ffcc91',.57);
      fill(c,'M113 30 Q132 39 122 58 Q124 40 111 34 M128 33 Q143 41 133 52 Q134 41 123 35','#bd703c52');
      line(c,'M107 72 l6 -5 M113 74 l9 -8 M131 69 l6 -8 M88 82 l4 -4',1.6,'#d28c5f8c');
      // Warm, directional light breaks on the right cheek and ear.
      c.shadowColor='#ffc563';c.shadowBlur=12;
      line(c,'M180 37 Q210 10 215 17 Q224 22 218 67 Q239 104 220 124 Q210 137 193 140',8,'#ffde87cf');
      c.shadowBlur=0;
      line(c,'M197 26 L213 16 Q220 16 218 53 M222 75 Q231 97 226 110 M222 119 Q214 130 201 134',3.2,'#fff8ce');
    });
    outline(c,face,2.48);
    const earL='M91 58 Q87 39 93 26 Q103 29 117 48 Q104 48 91 58';
    const earR='M191 47 Q201 31 212 27 Q215 41 210 58 Q202 50 191 47';
    for(const d of [earL,earR]){
      fill(c,d,shade(c,100,27,102,58,'#c47364','#f6af9a','#ffcfb8'));
      line(c,d,1.3,'#b7684d96');
    }
    fill(c,'M88 59 Q92 52 93 45 L98 51 L99 43 L103 49 L107 45 L108 51 L114 49 L100 58 Z','#ffdaab');
    fill(c,'M189 49 L198 45 L198 49 L204 43 L204 50 L211 46 L207 53 L214 59 Q201 51 189 49','#fff3cd');
    line(c,'M87 26 Q85 39 87 49 M205 24 L213 19 M143 38 Q151 37 154 40',1.6,'#fff9d6');
    // Slightly asymmetrical blush, muzzle and soft pencil whiskers.
    for(const x of [106,207]){
      wash(c,x,112,20,12,blush,.64,.04);
      wash(c,x+2,113,16,7,'#fb8d7f',.28);
      for(let j=0;j<3;j++)line(c,'M'+(x-8+j*5)+' 115 l3 -5',1.36,'#cc655a94');
    }
    wash(c,163,114,30,15,'#fffcf3',.98);
    line(c,'M119 78 Q124 73 130 75 M183 73 Q188 70 193 74',2.25,'#98613ca8');
    fill(c,'M155 105 Q156 102 163 103 Q172 102 169 106 L164 110 Q162 111 161 110 Z','#a4594c');
    line(c,'M158 104 L162 104',1.45,'#ffd2aa');
    line(c,'M163 110 L163 113 Q158 120 152 114 M163 113 Q168 120 174 113',2.03,'#69382e');
    for(const [x,y] of [[136,110],[142,114],[133,115],[184,109],[181,115],[189,113]])oval(c,x,y,.98,.88,'#9868499f');
    line(c,'M98 111 Q78 103 57 104 M98 117 Q75 116 56 122 M99 122 Q83 125 70 134 M215 107 Q232 99 248 100 M216 113 Q235 110 251 114 M213 120 Q227 121 241 128',1.57,'#7f503ab8');
    line(c,'M80 117 Q63 117 57 121 M228 110 Q241 108 249 111',.86,'#ffefccab');
    line(c,'M97 87 l5 -2 M101 90 l6 -3 M200 81 l3 2 M116 135 l7 3 M122 135 l4 1',1.35,'#b691746b');
  }

  function eye(c,x,y,open){
    c.save();c.translate(x,y);
    if(open<.24){
      line(c,'M-10 1 Q-1 6 9 0',2.65,umber);
    }else{
      c.translate(0,(1-open)*1.4);c.scale(1,open);
      oval(c,0,0,9.1,11.05,shade(c,0,-10,0,11,'#3c2928','#5d3627','#b3703a'),.064);
      oval(c,1.15,-1.46,7.5,8.9,'#38252a');
      line(c,'M-9 -4 C-7 -13 5 -15 9 -5',1.65,'#673729');
      line(c,'M-5 7 Q0 11 5 7',1.2,'#ffd18f');
      oval(c,3.4,-5.15,2.94,3.01,'#fffdf4');
      oval(c,-3.93,2.83,1.38,1.3,'#ffebcc');
    }
    c.restore();
  }

  function layer(paint,seed){
    // Transparent pigment flecks stay attached to each painted part rather
    // than changing each frame. No external image, font or network request.
    const cv=document.createElement('canvas');
    cv.width=W*2;cv.height=H*2;
    const c=cv.getContext('2d');
    c.scale(2,2);c.lineJoin=c.lineCap='round';
    paint(c);
    if(seed){
      const rand=()=> (seed=seed*16807%2147483647)/2147483647;
      c.globalCompositeOperation='source-atop';
      for(let i=0;i<235;i++){
        wash(c,rand()*W,rand()*H,2+rand()*12,2+rand()*9,
          rand()<.52?'#af6641':'#fffaf0',.025+rand()*.055,rand()*PI);
      }
      const stamp=document.createElement('canvas');stamp.width=stamp.height=146;
      const ctx=stamp.getContext('2d'),data=ctx.createImageData(146,146);
      for(let i=0;i<data.data.length;i+=4){
        const warm=rand()<.46;
        data.data[i]=warm?106:255;data.data[i+1]=warm?59:250;
        data.data[i+2]=warm?49:231;data.data[i+3]=rand()*29;
      }
      ctx.putImageData(data,0,0);
      c.fillStyle=c.createPattern(stamp,'repeat');c.fillRect(0,0,W,H);
    }
    return cv;
  }

  let art;
  function mount(anchor){
    const canvas=document.createElement('canvas');
    canvas.className='cat-mascot';
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;inset:auto;display:block;pointer-events:none;user-select:none';
    anchor.after(canvas);
    const c=canvas.getContext('2d');
    if(!art)art={
      floor:layer(shadow),body:layer(body,263),head:layer(head,372),tail:layer(tail,985),
      rim:layer(ctx=>{
        wash(ctx,214,84,36,67,'#ffcb69',.31,-.1);
        wash(ctx,218,92,23,45,'#ffb936',.26);
      })
    };
    const draw=image=>c.drawImage(image,0,0,W,H);
    let nextBlink=1.9+Math.random()*2.1, blinkTime=-1, double=false;
    function eyelids(t){
      if(t>=nextBlink){
        blinkTime=t;
        double=!double&&Math.random()<.14;
        nextBlink=t+(double ? .36 : 2.75+Math.random()*4.6);
      }
      const phase=(t-blinkTime)/.21;
      if(phase>=1)return 1;
      return phase<.4?cos(phase*PI/.8):sin((phase-.4)*PI/1.2);
    }
    function resize({x,y,height,dpr=window.devicePixelRatio||1}){
      const s=height/bodyHeight;
      Object.assign(canvas.style,{
        left:(x-footX*s)+'px', top:(y-footY*s)+'px',
        width:W*s+'px',height:H*s+'px'
      });
      canvas.width=Math.ceil(W*s*dpr);canvas.height=Math.ceil(H*s*dpr);
      c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high';
    }
    function render(seconds){
      const breath=sin(seconds*1.95)+.13*sin(seconds*3.9-.7);
      const sway=.087*sin(seconds*1.31)+.027*sin(seconds*2.14+.86);
      c.clearRect(0,0,W,H);
      draw(art.floor);
      c.save();c.translate(98,198);c.rotate(sway);c.translate(-98,-198);
      draw(art.tail);c.restore();
      c.save();c.translate(footX,footY);
      c.scale(1+.009*breath,1+.021*breath);c.translate(-footX,-footY);
      draw(art.body);c.restore();
      c.save();c.translate(153,105-1.61*breath);
      c.rotate(-.061+.006*sin(seconds*1.32));c.translate(-153,-105);
      draw(art.rim);draw(art.head);
      const open=eyelids(seconds);
      eye(c,128,95,open);eye(c,190,93,open);
      c.restore();
    }
    return {resize,render,destroy:()=>canvas.remove()};
  }
  window.FestiveCat=Object.freeze({mount,palette});
})();
