/* Classic script. Local media stays on HTMLAudioElement so file:// playback
   does not rely on fetch, CORS or a MediaElementAudioSourceNode. */
(() => {
  'use strict';
  const playlists = {
    xmas: [
      {title:'Last Christmas', artist:'Beth', file:'last-christmas.mp3', bpm:108},
      {title:'All I Want for Christmas Is You', artist:'Mariah Carey', file:'all-i-want-for-christmas.mp3', bpm:132}
    ],
    newyear: [
      {title:'Happy New Year', artist:'ABBA', file:'happy-new-year.mp3', bpm:92}
    ]
  };
  const cards = {};
  for (const el of document.querySelectorAll('[data-card]')) {
    cards[el.dataset.card] = {list:playlists[el.dataset.season], index:0, position:0, source:null};
  }
  const files = new Map();
  let current = null, context, output, impulse;
  function unlock() {
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      context = new Context();
      output = context.createDynamicsCompressor();
      output.threshold.value = -15;
      output.ratio.value = 4;
      output.connect(context.destination);
      const size = Math.floor(context.sampleRate * 1.85);
      impulse = context.createBuffer(2, size, context.sampleRate);
      for (let i=0; i<2; i++) {
        const samples = impulse.getChannelData(i);
        for (let n=0; n<size; n++) samples[n] = (Math.random()*2-1) * (1-n/size)**3;
      }
    }
    if (context.state !== 'running') context.resume().catch(() => {});
    return context;
  }

  // Three original, instrumental sketches. Each eight-character bar uses
  // scale degrees at eighth-note intervals. A dot leaves space for decay.
  const scores = {
    'last-christmas.mp3': [62, [0,2,4,5,7,9,11],
      [1,5,6,4,2,3,4,5], ['3.5.6.53','2.7.5...','6.831.63','4.6.5...','24.62.4.','35.75.3.','6.54.32.','2.7.5.2.']],
    'all-i-want-for-christmas.mp3': [60,[0,2,4,5,7,9,11],
      [1,3,4,5,6,2,5,1], ['5.358.53','7.53.75.','6.46.86.','57.92.5.','3.68.63.','4.62.42.','2.579.75','8.53.1..']],
    'happy-new-year.mp3': [57,[0,2,4,5,7,9,11],
      [1,4,5,3,6,2,5,1], ['5..32.1.','6.5.4...','2..57.9.','8.7.3...','6.853.1.','4..62.4.','7.5.2.3.','1...5...']]
  };
  function synth(session) {
    const ctx = context;
    const [root,scale,harmony,melody] = scores[session.song.file];
    const step = 30/session.song.bpm;
    const bus = ctx.createGain(), send = ctx.createGain(), wet = ctx.createGain();
    // Reuse the impulse, isolate each player's tail when switching cards.
    const room = ctx.createConvolver();
    room.buffer = impulse;
    send.gain.value = .23;
    bus.connect(output);
    bus.connect(send).connect(room).connect(wet).connect(output);
    const voices = new Set();
    const note = d => root + scale[(d-1)%scale.length] + 12*Math.floor((d-1)/scale.length);
    function tone(midi, time, duration, level, partials, attack=.009) {
      const freq = 440 * 2**((midi-69)/12);
      for (const [ratio,weight,decay=1] of partials) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        const end = time + duration*decay;
        osc.frequency.value = freq*ratio;
        gain.gain.setValueAtTime(0,time);
        gain.gain.linearRampToValueAtTime(level*weight,time+attack);
        gain.gain.exponentialRampToValueAtTime(.00004,end);
        osc.connect(gain).connect(bus);
        osc.start(time);
        osc.stop(end+.01);
        voices.add(osc);
        osc.onended = () => { voices.delete(osc); osc.disconnect(); gain.disconnect(); };
      }
    }
    const piano = [[1,1],[2.002,.33,.62],[3.005,.13,.43],[4.006,.05,.3]];
    const celesta = [[1,1],[2.01,.21,.45],[3.96,.105,.32],[5.44,.035,.2]];
    const pad = [[.997,.56],[1.003,.54],[2,.12]];
    const bells = [[1,1],[1.49,.3,.7],[2.76,.34,.55],[4.1,.16,.4]];
    function schedule(tick,time) {
      const bar = Math.floor(tick/8)%8, k = tick%8;
      const variation = Math.floor(tick/64)%2;
      const degree = harmony[bar];
      const chord = (scale.length===5 ? [0,1,3] : [0,2,4]).map(i=>note(degree+i)-12);
      if (k===0) {
        for (const key of chord) tone(key,time,step*12,.036,pad,.24);
        tone(chord[0]-12,time,step*8,.112,piano);
      }
      if (k%2===0 || (variation && k===5)) {
        const arp = [0,2,1,2][Math.floor(k/2)];
        tone(chord[arp]+(k===5?12:0),time,step*5,.065,piano);
      }
      const digit = melody[bar][k];
      if (digit!=='.') {
        const key = note(+digit);
        tone(key+12,time,step*5,.064,celesta);
        tone(key,time,step*5,.085,piano);
        if (variation && k===0) tone(key+19,time,step*6,.017,bells);
      }
      if ((k===0 && bar%2===0) || (k===6 && bar%2)) {
        tone(chord[2]+24,time,step*7,.029,bells);
      }
    }
    let tick = Math.floor(session.state.position/step);
    const origin = ctx.currentTime+.035-tick*step;
    function pump() {
      tick = Math.max(tick,Math.ceil((ctx.currentTime-origin)/step));
      while (origin+step*tick < ctx.currentTime+.18) {
        schedule(tick,origin+step*tick);
        tick++;
      }
    }
    pump();
    const timer = setInterval(pump,45);
    session.stop = () => {
      clearInterval(timer);
      session.state.position = Math.max(0,ctx.currentTime-origin);
      const now = ctx.currentTime;
      for (const g of [bus,wet]) g.gain.linearRampToValueAtTime(0,now+.012);
      setTimeout(() => {
        for (const osc of voices) osc.stop();
        bus.disconnect(); send.disconnect(); room.disconnect(); wet.disconnect();
      },25);
    };
  }

  function announce(session,playing,error='') {
    window.dispatchEvent(new CustomEvent('festive:audio',{detail:{
      id:session.id, song:session.song, source:session.state.source, playing, error
    }}));
  }
  function stop() {
    const session = current;
    if (!session) return;
    current = null;
    if (session.stop) session.stop();
    announce(session,false);
  }
  function start(id) {
    stop();
    const state = cards[id], song = state.list[state.index];
    const session = current = {id,state,song};
    // Call synchronously in the click handler, before any media error event.
    const ctx = unlock();
    const custom = files.get(song.file);
    const player = new Audio();
    const src = custom ? 'attached' : 'local';
    let closed=false, timeout;
    function release() {
      closed=true;
      clearTimeout(timeout);
      player.onplaying=player.onerror=player.onended=player.onloadedmetadata=null;
      player.onwaiting=player.onpause=null;
      player.pause();
      player.removeAttribute('src');
      player.load();
    }
    function fallback() {
      if (current!==session || closed) return;
      release();
      if (!ctx || ctx.state==='closed') {
        current=null;
        announce(session,false,'Trình duyệt chưa hỗ trợ âm thanh. Hãy gắn MP3 và thử lại.');
        return;
      }
      if (state.source!=='synth') state.position=0;
      state.source='synth';
      synth(session);
      const ready = () => {
        if (current===session) announce(session,true, custom?'Không phát được MP3 đã chọn. Đang dùng nhạc tổng hợp.':'');
      };
      if (ctx.state==='running') ready();
      else ctx.resume().then(ready).catch(() => {
        if (current===session) {
          stop();
          announce(session,false,'Hãy cho phép phát âm thanh rồi thử lại.');
        }
      });
    }
    session.stop = () => {
      if (state.source===src && player.readyState>=1) state.position=player.currentTime;
      release();
    };
    player.onloadedmetadata = () => {
      if (state.source===src && state.position>0 && state.position<player.duration) player.currentTime=state.position;
    };
    player.onplaying = () => {
      if (current!==session || closed) return;
      clearTimeout(timeout);
      state.source=src;
      announce(session,true);
    };
    player.loop = state.list.length===1;
    player.onended = () => { if (current===session) skip(id,1); };
    player.onpause = () => { if (current===session && !player.ended) stop(); };
    player.onwaiting = () => { if (current===session) announce(session,false); };
    player.onerror = fallback;
    player.src = custom ? custom.url : 'music/'+song.file;
    timeout = setTimeout(fallback,3500);
    player.play().catch(fallback);
  }
  function skip(id,delta) {
    stop();
    const state = cards[id];
    state.index = (state.index+delta+state.list.length)%state.list.length;
    state.position=0;
    state.source=null;
    start(id);
  }
  function toggle(id) {
    if (current?.id===id) stop();
    else start(id);
  }
  function attach(song,file) {
    const previous = files.get(song.file);
    const restart = current?.song===song ? current.id : null;
    if (restart) stop();
    if (previous) URL.revokeObjectURL(previous.url);
    files.delete(song.file);
    if (file) files.set(song.file,{url:URL.createObjectURL(file),name:file.name});
    for (const state of Object.values(cards)) {
      if (state.list[state.index]===song) {state.position=0;state.source=null;}
    }
    if (restart) start(restart);
  }

  // The scene calls this once at the burst, independently of music playback.
  function playFireworkSfx() {
    const ctx = unlock();
    if (!ctx) return;
    const now = ctx.currentTime, length = Math.floor(ctx.sampleRate*1.22);
    const buffer = ctx.createBuffer(1,length,ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i=0; i<length; i++) {
      const t=i/ctx.sampleRate;
      const crackle=t>.13 && Math.random()<.0018 ? .45*Math.exp(-t*2) : 0;
      samples[i]=(Math.random()*2-1)*(.35*Math.exp(-t*6)+crackle);
    }
    const noise = ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    noise.buffer=buffer;
    filter.type='lowpass';
    filter.frequency.setValueAtTime(3800,now);
    filter.frequency.exponentialRampToValueAtTime(550,now+.32);
    filter.frequency.linearRampToValueAtTime(5800,now+.64);
    noise.connect(filter).connect(output);
    noise.start();
    const bass=ctx.createOscillator(), amp=ctx.createGain();
    bass.frequency.setValueAtTime(155,now);
    bass.frequency.exponentialRampToValueAtTime(38,now+.28);
    amp.gain.setValueAtTime(.31,now);
    amp.gain.exponentialRampToValueAtTime(.0001,now+.58);
    bass.connect(amp).connect(output);
    bass.start(); bass.stop(now+.6);
  }

  // A short, soft pop shared by both lakes. Limit rapid taps across pets.
  let lastPet=-Infinity;
  function playPetSfx(){
    const time=performance.now();
    if(time-lastPet<350)return;
    const ctx=unlock();
    if(!ctx)return;
    lastPet=time;
    const at=ctx.currentTime,osc=ctx.createOscillator(),amp=ctx.createGain();
    osc.frequency.setValueAtTime(315,at);
    osc.frequency.exponentialRampToValueAtTime(525,at+.055);
    osc.frequency.exponentialRampToValueAtTime(410,at+.14);
    amp.gain.setValueAtTime(0,at);
    amp.gain.linearRampToValueAtTime(.024,at+.014);
    amp.gain.exponentialRampToValueAtTime(.0001,at+.19);
    osc.connect(amp).connect(output);
    osc.start(at);osc.stop(at+.2);
    osc.onended=()=>{osc.disconnect();amp.disconnect();};
  }

  window.FestiveAudio = {playPetSfx,playlists,toggle,skip,stop,attach,unlock,playFireworkSfx};
})();
