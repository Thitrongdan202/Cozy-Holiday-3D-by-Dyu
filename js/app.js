(() => {
  'use strict';
  const scenes = window.FestiveScenes = {};
  const audio = window.FestiveAudio;
  const $ = (selector, root=document) => root.querySelector(selector);
  const cards = Object.fromEntries([...document.querySelectorAll('article[data-card]')].map(el=>[el.dataset.card, el]));
  const focus = $('#focus'), library = $('#library');
  const theme=$('#theme');
  function setDark(on) {
    document.documentElement.classList.toggle('dark',on);
    theme.setAttribute('aria-pressed',String(on));
    theme.title=on?'Chế độ sáng':'Chế độ tối';
    theme.setAttribute('aria-label',theme.title);
  }
  try { setDark(localStorage.getItem('holiday-glow-theme')==='dark'); } catch {}
  theme.onclick=()=>{
    const dark=!document.documentElement.classList.contains('dark');
    setDark(dark);
    try { localStorage.setItem('holiday-glow-theme',dark?'dark':'light'); } catch {}
  };
  const styles = ['Đa sắc','Trái tim','Mưa vàng','Hoa hồng'];
  const states = {
    tree:{angle:0,snow:true}, snowman:{angle:0,snow:true},
    fireworks:{style:styles[0],auto:false}, mai:{angle:0,spin:false}
  };

  // Keep the backing store sharp without acquiring a 2D or WebGL context.
  function resizeCanvas(canvas) {
    const width=canvas.clientWidth, height=canvas.clientHeight;
    const dpr=window.devicePixelRatio || 1;
    const w=Math.round(width*dpr), h=Math.round(height*dpr);
    const changed=!!(w && h && (w!==canvas.width || h!==canvas.height));
    if (changed) { canvas.width=w; canvas.height=h; }
    return {width,height,dpr,changed};
  }
  function resize(id,force=false) {
    const info = resizeCanvas($('canvas',cards[id]));
    if (info.width && info.height && (force || info.changed)) scenes[id]?.resize?.(info);
  }
  const observer = new ResizeObserver(entries => {
    for (const {target} of entries) resize(target.id.slice(7),true);
  });
  let pixelRatio=window.devicePixelRatio;
  const known = {};
  // Register from either scene script, e.g. FestiveScenes.tree = {
  //   setState({angle,snow}) {}, resize({width,height,dpr}) {}, render(time) {}
  // }. Angles are degrees, time is the requestAnimationFrame timestamp in ms.
  // Fireworks may also implement launch(style). Use FestiveUI.getState(id)
  // for initial state or listen on the canvas for festive:change / festive:launch.
  function frame(time) {
    requestAnimationFrame(frame);
    const densityChanged=pixelRatio!==window.devicePixelRatio;
    pixelRatio=window.devicePixelRatio;
    for (const [id,card] of Object.entries(cards)) {
      if (known[id]!==scenes[id]) {
        known[id]=scenes[id];
        card.classList.toggle('has-scene',!!scenes[id]);
        resize(id,true);
        scenes[id]?.setState?.({...states[id]});
      } else if (densityChanged) resize(id,true);
    }
    for (const scene of Object.values(scenes)) scene?.render?.(time);
  }
  window.FestiveUI = {resizeCanvas, getState:id=>({...states[id]}), styles:[...styles]};
  function change(id,patch) {
    Object.assign(states[id],patch);
    const detail = {...states[id]};
    scenes[id]?.setState?.(detail);
    $('canvas',cards[id]).dispatchEvent(new CustomEvent('festive:change',{detail,bubbles:true}));
  }

  // Deterministic CSS lights and a flat icon, removed together when a scene mounts.
  function placeholder(id, panel) {
    const layer=document.createElement('div');
    layer.className='placeholder';
    layer.setAttribute('aria-hidden','true');
    let seed=71*id.length+id.charCodeAt(0);
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    let lights='';
    for (let i=0; i<64; i++) {
      const glow=i<13;
      const x=random()*100,y=random()*100;
      if (Math.abs(x-50)<15 && Math.abs(y-45)<17) continue;
      const size=glow?9+random()*37:random()*2.6+1;
      const opacity=glow?.09+random()*.22:.26+random()*.65;
      lights+='<i class="'+(glow?'glow':'')+'" style="left:'+x+'%;top:'+y+'%;width:'+size+'px;height:'+size+'px;opacity:'+opacity+'"></i>';
    }
    for (const [x,y,size] of [[12,32,9],[25,64,13],[34,26,17],[66,52,14],[79,67,7],[89,38,11],[59,17,7],[40,65,6]]) {
      const px=size*(.72+random()*.52);
      lights+='<svg style="left:'+(x+random()*5-2.5)+'%;top:'+(y+random()*7-3.5)+'%;width:'+px+'px;height:'+px+'px"><use href="#star"/></svg>';
    }
    layer.innerHTML='<div class="sky">'+lights+'</div><svg class="mark" viewBox="0 0 96 96"><use href="#mark-'+id+'"/></svg>';
    panel.prepend(layer);
  }

  let returnTo, spacer, moving;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function move(panel,from,to) {
    if (reduced.matches || !panel.animate) return Promise.resolve();
    const dx=from.x+from.width/2-to.x-to.width/2;
    const dy=from.y+from.height/2-to.y-to.height/2;
    const transform='translate('+dx+'px,'+dy+'px) scale('+from.width/to.width+','+from.height/to.height+')';
    return panel.animate([{transform},{transform:'none'}],{
      duration:390,easing:'cubic-bezier(.21,.81,.23,1)',direction: moving==='close'?'reverse':'normal'
    }).finished.catch(()=>{});
  }
  function expand(card) {
    if (focus.open) return;
    const panel=$('.panel',card);
    const box=panel.getBoundingClientRect();
    returnTo=$('.expand',card);
    spacer=document.createElement('div');
    spacer.className='spacer';
    spacer.innerHTML='<div class="panel"></div>';
    card.replaceWith(spacer);
    focus.append(card);
    focus.setAttribute('aria-label',$('h2',card).textContent);
    focus.showModal();
    focus.focus({preventScroll:true});
    moving='open';
    move(panel,box,panel.getBoundingClientRect());
  }
  async function collapse() {
    if (!focus.open || moving==='close') return;
    moving='close';
    const panel=$('.panel',focus);
    for (const animation of panel.getAnimations()) animation.finish();
    await move(panel,$('.panel',spacer).getBoundingClientRect(),panel.getBoundingClientRect());
    focus.close();
    spacer.replaceWith($('article',focus));
    returnTo.focus({preventScroll:true});
    moving=null;
  }
  focus.addEventListener('cancel',e=>{ e.preventDefault();collapse(); });
  focus.addEventListener('click',e=>{if (e.target===focus) collapse();});
  for (const [id,card] of Object.entries(cards)) {
    const panel=$('.panel',card);
    if (card.dataset.season==='newyear') placeholder(id,panel);
    const clone=$('#player').content.cloneNode(true);
    $('.dock',panel).append($('.transport',clone));
    panel.append(clone);
    $('.expand',card).onclick=()=>expand(card);
    for (const button of card.querySelectorAll('[data-action]')) {
      const action=button.dataset.action;
      if (action!=='play' && audio.playlists[card.dataset.season].length===1) {button.remove();continue;}
      button.title=button.getAttribute('aria-label');
      button.onclick=()=>action==='play'?audio.toggle(id):audio.skip(id,action==='prev'?-1:1);
    }
    const slider=$('input',card);
    if (slider) slider.oninput=()=>{
      const angle=slider.valueAsNumber;
      slider.style.setProperty('--fill',(angle+180)/3.6+'%');
      $('output',card).value=angle+'°';
      change(id,{angle});
    };
    resize(id);
    observer.observe($('canvas',card));
  }
  requestAnimationFrame(frame);

  function toggle(selector,id,key,label) {
    const button=$(selector);
    button.onclick=()=>{
      const on=!states[id][key];
      button.setAttribute('aria-pressed',String(on));
      if (label) $('span',button).textContent=label+(on?'Bật':'Tắt');
      if (id==='fireworks' && on) audio.unlock();
      change(id,{[key]:on});
    };
  }
  toggle('#snow-btn-tree','tree','snow','Tuyết rơi: ');
  toggle('#snow-btn-snowman','snowman','snow','Tuyết rơi: ');
  toggle('#mai-spin-btn','mai','spin','Tự xoay: ');
  toggle('#autoFwBtn','fireworks','auto');
  $('#fw-style-btn').onclick=()=>{
    const style=styles[(styles.indexOf(states.fireworks.style)+1)%styles.length];
    $('#fw-style-btn span').textContent=style;
    change('fireworks',{style});
  };
  $('#launchFireworkBtn').onclick=()=>{
    audio.unlock();
    const {style}=states.fireworks;
    scenes.fireworks?.launch?.(style);
    $('#canvas-fireworks').dispatchEvent(new CustomEvent('festive:launch',{detail:{style},bubbles:true}));
    if (!scenes.fireworks) audio.playFireworkSfx();
  };
  const filters=document.querySelectorAll('[data-filter]');
  for (const button of filters) button.onclick=()=>{
    const filter=button.dataset.filter;
    for (const item of filters) item.setAttribute('aria-pressed',String(item===button));
    for (const card of Object.values(cards)) {
      card.hidden=filter!=='all' && card.dataset.season!==filter;
      if (card.hidden && card.classList.contains('playing')) audio.stop();
    }
  };
  let messageTimer;
  const titles = new ResizeObserver(entries=>{
    for(const {target} of entries) {
      const text=target.firstElementChild;
      if(!text || !target.clientWidth)continue;
      const offset=target.clientWidth-text.offsetWidth;
      text.style.setProperty('--shift',offset+'px');
      text.classList.toggle('scrolling',offset<0);
    }
  });
  for(const card of Object.values(cards))titles.observe($('.track strong',card));
  window.addEventListener('festive:audio',({detail:{id,playing,song,error,source}})=>{
    const card=cards[id], button=$('[data-action=play]',card), track=$('.track',card);
    if (playing && card.hidden) { audio.stop();return; }
    const title=$('strong',track);
    const label=document.createElement('span');
    label.textContent=song.title;
    title.replaceChildren(label);
    titles.unobserve(title);
    titles.observe(title);
    $('small',track).textContent=song.artist+(source==='synth'?' · Nhạc tổng hợp':'');
    track.setAttribute('aria-hidden',String(!playing));
    track.style.setProperty('--beat',60/song.bpm+'s');
    card.classList.toggle('playing',playing);
    button.title=playing?'Tạm dừng':'Phát nhạc';
    button.setAttribute('aria-label',button.title);
    $('use',button).setAttribute('href',playing?'#pause':'#play');
    if (error) {
      const target=library.open?$('#status'):$('#notice');
      target.textContent=error;
      clearTimeout(messageTimer);
      messageTimer=setTimeout(()=>target.textContent='',4200);
    }
  });

  $('#attach').onclick=()=>{ $('#status').textContent='';library.showModal(); };
  $('.dismiss').onclick=$('#done').onclick=()=>library.close();
  library.addEventListener('click',e=>{
    if (e.target!==library) return;
    const b=library.getBoundingClientRect();
    if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) library.close();
  });
  for (const song of Object.values(audio.playlists).flat()) {
    const row=document.createElement('div');
    row.className='song';
    row.innerHTML='<div><b></b><small></small></div><input type="file" accept=".mp3,audio/mpeg" hidden><button>Chọn MP3</button><button hidden>Gỡ</button>';
    const [choose,remove]=row.querySelectorAll('button');
    const input=$('input',row), caption=$('small',row);
    $('b',row).textContent=song.title;
    caption.textContent=song.artist;
    choose.setAttribute('aria-label','Chọn MP3 cho '+song.title);
    remove.setAttribute('aria-label','Gỡ MP3 của '+song.title);
    choose.onclick=()=>input.click();
    function update(file) {
      $('#status').textContent='';
      audio.attach(song,file);
      caption.textContent=file?file.name:song.artist;
      choose.textContent=file?'Đổi':'Chọn MP3';
      remove.hidden=!file;
    }
    input.onchange=()=>{
      const file=input.files[0];
      input.value='';
      if (!file) return;
      if (!/\.mp3$/i.test(file.name) || !file.size) {
        $('#status').textContent='Vui lòng chọn tệp .mp3 có dữ liệu.';
        return;
      }
      update(file);
    };
    remove.onclick=()=>update(null);
    $('#songs').append(row);
  }
})();
