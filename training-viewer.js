// Independent field viewer for the post-cutoff plan. All positions are in metres.
(() => {
  const dialog=document.getElementById('trainingViewer');
  const get=id=>document.getElementById('training'+id);
  const host=get('Screen'), stage=get('Stage'), field=get('Field'), slider=get('Scrub'), toggle=get('Play');
  const t=(en,cn)=>document.documentElement.lang==='zh-Hans'?cn:en;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=v=>Math.max(0,Math.min(1,v));
  const mix=([x,y],[u,v],p)=>[x+(u-x)*p,y+(v-y)*p];
  const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);
  const point=([x,y])=>[x*10,(mirror?20-y:y)*10];
  const xy=p=>point(p).join(' ');
  const move=(node,p)=>node.setAttribute('transform','translate('+xy(p)+')');
  const forceButtons=[...stage.querySelectorAll('[data-training-force]')];
  let active,groups,steps,mirror=false,playing=false,frame,last,position=0;

  function buildSteps(drill) {
    let from=drill.start,holder=drill.owner;
    let hand=[from[holder][0],from[holder][1]+1.12*(drill.steps[0].side||1)];
    return drill.steps.map(s=>{
      const to={...from,...s.moves};
      const [target,release,catchAt,cx,cy]=s.pass||[];
      const [x,y]=from[holder];
      const side=s.side||1;
      let end=hand;
      const start=[x,y+side*(s.reach||1.24)];
      if (target) {
        const receiver=to[target];
        const source=s.moves?.[target]?(s.via?.[target]||from[target]):cx==null?start:[cx,cy];
        const offset=s.moves?.[target]?1.18:-1.18;
        end=mix(receiver,source,-offset/Math.max(.01,dist(source,receiver)));
        // Some passes arrive over the shoulder. Meet them beside the runner.
        if (s.catchOffset) end=receiver.map((v,i)=>v+s.catchOffset[i]);
        end=[Math.min(49.4,Math.max(.6,end[0])),Math.min(19.4,Math.max(.6,end[1]))];
      } else if (s.fake) end=[x,y-side*1.12];
      else if (s.moves?.[holder]) end=hand.map((v,i)=>v+to[holder][i]-from[holder][i]);
      const beat={...s,from,to,holder,hand,start,end,target,release,catchAt,bend:cx==null?null:[cx,cy]};
      from=to;
      if (target) holder=target;
      if(s.rotate) {
        holder='H2';
        hand=[to.H2[0],to.H2[1]+1.12];
      } else hand=end;
      return beat;
    });
  }

  function player(id) {
    const marker=id==='M',defender=id.startsWith('D'),cutter=id.startsWith('C');
    const shape=marker?
      `<rect x="-13" y="-4" width="26" height="8" rx="1" transform="rotate(${mirror?-44:44})" fill="#101415" stroke="#fff" stroke-width="1.6"/>`:
      `<circle r="9.4" fill="${defender?'#162f54':cutter?'#125344':'#d73739'}" stroke="${defender?'#9ed5ff':'white'}" stroke-width="1.5"/>
      ${cutter||id==='D1'?'<circle class="cutterRing" r="8" fill="none" stroke="#ff6966" stroke-width="2"/>':''}
      <text text-anchor="middle" y="3.5" font-size="10.5" font-weight="750" fill="white">${id}</text>`;
    return `<g data-player="${id}">${shape}</g>`;
  }

  // For the first half hour each 20 m square has its own disc. Drill
  // coordinates stay in metres. Rotate both squares towards the near sideline.
  function group(drill,zone,primary=true) {
    return {drill,zone,primary,steps:buildSteps(drill),index:-1};
  }
  function parallelGroups(key,mode) {
    const drills=window.trainingDrills;
    const inB=key==='basic'||key==='trio';
    const other={basic:'distance',distance:'basic',curves:'basic',trio:'square',square:'trio'}[key];
    if(!other) return [group(drills[key])];
    const main=group(drills[key],inB?'B':'A');
    if(mode==='B') return [main];
    const partner=group(drills[mode==='A'?key:other],inB?'A':'B',false);
    if(mode!=='A') {
      // B's stationary and step-out sets coincide with two ten-minute A drills.
      if(key==='basic') partner.angles=buildSteps(drills.curves);
      if(key==='distance') partner.steps=partner.steps.slice(0,2);
      if(key==='curves') partner.steps=partner.steps.slice(2);
    }
    return [main,partner];
  }

  function drawGroup({drill,zone,primary}) {
    const cones=(drill.cones||[]).map(p=>`<path transform="translate(${xy(p)})${zone?' rotate(-90)':''}" d="M-5 5L0 -5L5 5Z" fill="#ffbc4c" stroke="white" stroke-width="1.3"/>`).join('');
    const lines=(drill.queues||[]).map(p=>`<g transform="translate(${xy(p)})" fill="#fff" opacity=".65">
      <circle cx="-3" r="3.5"/><circle cx="-12" r="3.5"/></g>`).join('');
    const x=zone==='B'?150:350;
    const placement=zone?`data-zone="${zone}" transform="translate(${x} 100) rotate(90) translate(-250 -100)"`:'';
    const color=zone==='B'?'#ffdc92':'#a2f2d7';
    return `${zone?`<g transform="translate(${x} 0)">
      <rect x="-98" y="2" width="196" height="196" rx="3" fill="${color}" fill-opacity="${primary ? .07 : .015}" stroke="${color}" stroke-width="${primary?2:1}" />
      <g transform="translate(${zone==='B'?-125:125} 0)" fill="${color}">
        <rect x="-14" y="20" width="28" height="28" rx="7"/>
        <text y="40" text-anchor="middle" font-size="18" font-weight="800" fill="#103f36">${zone}</text>
        <path d="M-1.6 61H1.6V148H7L0 163L-7 148H-1.6Z"/>
      </g>
    </g>`:''}
    <g data-group ${placement}>
      ${lines}<g data-routes></g>${cones}
      ${Object.keys(drill.start).map(player).join('')}
      ${drill.carryDisc?'<g id="trainingNextDisc" visibility="hidden"><circle r="5.7" fill="#176cff" stroke="white" stroke-width="1.6"/></g>':''}
      <g data-disc ${primary?'id="trainingDisc"':''}><circle r="5.7" fill="#176cff" stroke="#fff" stroke-width="1.6"/></g>
    </g>`;
  }

  function drawField() {
    const open=mirror?13:194,closed=mirror?194:13;
    field.innerHTML=`<defs>
      <pattern id="trainingGrass" width="100" height="200" patternUnits="userSpaceOnUse"><rect width="50" height="200" fill="#fff" opacity=".04"/></pattern>
      <marker id="trainingTip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10L3 5Z" fill="#ffe5a0"/></marker>
      <marker id="trainingPassTip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10L3 5Z" fill="#88dcff"/></marker>
    </defs>
    <rect width="500" height="200" fill="#105346"/>
    <rect width="500" height="200" fill="url(#trainingGrass)"/>
    <path d="M0 0H50V200H0Z M450 0H500V200H450Z" fill="#8bd8a0" opacity=".25"/>
    <path d="M1 1H499V199H1Z M50 0V200M450 0V200" fill="none" stroke="#dbf4e9" stroke-width="1.5"/>
    ${[100,150,200,250,300,350,400].map(x=>`<path d="M${x} 1v6M${x} 199v-6" stroke="#ceede1"/>`).join('')}
    ${groups[0].zone?'<path d="M250 2V198" stroke="#e5faf0" stroke-dasharray="4 4" stroke-opacity=".8"/>':`<g font-size="9.5" font-weight="650">
      <text transform="translate(488 ${active.carryDisc?(mirror?45:155):100}) rotate(-90)" text-anchor="middle" fill="#e3f6ec">${t('END ZONE','得分区')}</text>
      <text x="410" y="13" text-anchor="middle" fill="#fff">${t('ATTACK →','进攻方向 →')}</text>
      ${active.force?`<text x="55" y="${open}" fill="#ffe39a">${t('OPEN SIDE','开放侧')}</text>
      <text x="55" y="${closed}" fill="#ffd6cd">${t('BREAK SIDE','破防侧')}</text>`:''}
    </g>`}
    ${groups.map(drawGroup).join('')}`;
    field.querySelectorAll('[data-group]').forEach((node,i)=>{
      groups[i].node=node;
      groups[i].step=null;
    });
  }

  function drawStep(s,layer) {
    const routes=[];
    for(const id of Object.keys(s.moves||{})) {
      const turn=s.via?.[id];
      const defender=s.second||s.rotate?id==='C2'||id==='H1':id==='M'||id.startsWith('D');
      routes.push(`<path d="M${xy(s.from[id])}${turn?'L'+xy(turn):''}L${xy(s.to[id])}" fill="none"
        stroke="${defender?'#a3d8ff':'#ffe5a0'}" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#trainingTip)"/>`);
      if(turn) routes.push(`<circle cx="${point(turn)[0]}" cy="${point(turn)[1]}" r="2.6" fill="#ffdc80"/>`);
    }
    if(s.target) routes.push(`<path d="M${xy(s.start)}${s.bend?'Q'+xy(s.bend):'L'} ${xy(s.end)}" fill="none" stroke="#88dcff" stroke-width="2.6"${layer.zone?' marker-end="url(#trainingPassTip)"':''}/>`);
    if(s.marker) {
      const [x,y]=s.from[s.marker];
      routes.push(`<g transform="translate(${xy([x,y+(s.from[s.holder][1]>y?-1.6:1.6)])})"><rect x="-9" y="-2.6" width="18" height="5.2" rx="1" stroke="white" fill="#131d21"/></g>`);
    }
    layer.node.querySelector('[data-routes]').innerHTML=routes.join('');
    if(!layer.primary) return;
    const cue=t(...s.cue);
    get('Caption').textContent=mirror && active.start.D1?
      cue.replace('forehand OI','backhand OI').replace('正手 OI','反手 OI'):cue;
    get('Counter').textContent=(layer.index+1)+' / '+steps.length;
  }

  function draw(value) {
    position=clamp(value);
    slider.value=String(position*100);
    get('Prev').disabled=position===0;
    get('Next').disabled=position===1;
    for(const layer of groups) {
      const angles=layer.angles && position>=.5;
      const seq=angles?layer.angles:layer.steps;
      const progress=layer.angles?position*2-(angles?1:0):position;
      const i=Math.min(seq.length-1,Math.floor(progress*seq.length+1e-8));
      const s=seq[i];
      if(layer.step!==s) {
        layer.index=i;
        layer.step=s;
        drawStep(s,layer);
      }
      drawMotion(s,clamp(progress*seq.length-i),layer.node);
    }
  }

  function drawMotion(s,p,node) {
    let c1;
    for(const [id,start] of Object.entries(s.from)){
      const finish=s.to[id],via=s.via?.[id];
      const progress=clamp(p/(s.target===id?s.catchAt:1));
      let current=mix(start,finish,progress);
      if (via) {
        const split=dist(start,via)/(dist(start,via)+dist(via,finish));
        current=progress<split?mix(start,via,progress/split):mix(via,finish,(progress-split)/(1-split));
      }
      if(id==='C1' && active.carryDisc) c1=current;
      move(node.querySelector('[data-player="'+id+'"]'),current);
    }
    let disc=mix(s.hand,s.end,p);
    if(s.target || s.fake) {
      const q=clamp(p/(s.release||.45));
      // Pivot around the thrower, including when the previous catch came
      // from the opposite side. Keep the disc outside the player's marker.
      const center=s.from[s.holder];
      const angle=pt=>Math.atan2(pt[1]-center[1],pt[0]-center[0]);
      const turn=angle(s.start)-angle(s.hand);
      const a=angle(s.hand)+q*Math.atan2(Math.sin(turn),Math.cos(turn));
      const reach=dist(center,s.hand)*(1-q)+dist(center,s.start)*q;
      disc=[center[0]+reach*Math.cos(a),center[1]+reach*Math.sin(a)];
      if (s.fake && p>.45) {
        const a=(p-.45)/.55;
        disc=mix(s.start,s.end,a);
        disc[0]+=1.5*Math.sin(a*Math.PI);
      } else if(s.target && p>=s.release) {
        const f=clamp((p-s.release)/(s.catchAt-s.release));
        disc=s.bend?mix(mix(s.start,s.bend,f),mix(s.bend,s.end,f),f):mix(s.start,s.end,f);
      }
    }
    if (active.start.D1) {
      const change=s.second || (s.rotate && p>=.5);
      node.classList.toggle('secondRep',!!change);
      const mark=node.querySelector('[data-player="M"]');
      const former=node.querySelector('[data-player="H1"]');
      const ready=s.second || (s.rotate && p>=.85);
      mark.setAttribute('opacity',ready?1:s.rotate?Math.max(0,1-p*2):1);
      former.setAttribute('visibility',ready?'hidden':'visible');
      if(ready) move(mark,s.rotate?mix(s.from.H1,s.to.H1,p):s.from.H1);
      if(active.carryDisc) {
        // C1 takes the first disc out of play. H2 brings a fresh one.
        const spare=get('NextDisc');
        spare.setAttribute('visibility',s.rotate||s.second?'visible':'hidden');
        if(s.rotate||s.second) {
          const offset=s.rotate?mix(s.hand.map((v,i)=>v-s.from.C1[i]),[1.18,0],p):[1.18,0];
          move(spare,[c1[0]+offset[0],c1[1]+offset[1]]);
        }
        if(s.rotate) {
          const [x,y]=mix(s.from.H2,s.to.H2,p);
          disc=[x,y+1.12];
        }
      } else if(s.rotate) {
        // H1 sets the returned disc down at the handler cone for H2.
        disc=mix(s.hand,[s.to.H2[0],s.to.H2[1]+1.12],clamp(p*3));
      }
    }
    move(node.querySelector('[data-disc]'),disc);
  }

  function tick(now) {
    if(!playing) return;
    const delta=last?Math.min(now-last,100):0;
    last=now;
    draw(position+delta*Number(get('Speed').value)/(steps.length*3600));
    if(position===1) play(false);
    else frame=requestAnimationFrame(tick);
  }
  function play(on) {
    cancelAnimationFrame(frame);
    playing=on;
    last=0;
    if(on) {
      if(position===1) draw(0);
      frame=requestAnimationFrame(tick);
    }
    toggle.textContent=on?t('Pause','暂停'):position===1?t('Replay','重播'):t('Play','播放');
  }
  function mirrorField(value) {
    mirror=value;
    forceButtons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.trainingForce)===Number(mirror))));
    drawField();
    draw(position);
  }
  function expand(on) {
    stage.classList.toggle('wide',on);
    get('Full').textContent=on?t('Exit full screen','退出全屏'):t('Full screen','全屏');
  }
  // The browser can refuse fullscreen or orientation lock. CSS also provides a
  // landscape presentation on portrait phones without changing the device setting.
  get('Full').onclick=async()=>{
    if (stage.classList.contains('wide')) {
      if(document.fullscreenElement===host) await document.exitFullscreen();
      expand(false);
      return;
    }
    expand(true);
    try {
      await host.requestFullscreen();
      if (document.fullscreenElement===host) await screen.orientation?.lock?.('landscape');
    } catch (_) { /* Keep the fitted landscape view. */ }
  };
  document.addEventListener('fullscreenchange',()=>{
    if (document.fullscreenElement!==host) expand(false);
  });
  dialog.addEventListener('cancel',e=>{
    if (stage.classList.contains('wide')) {
      e.preventDefault();
      get('Full').click();
    }
  });
  get('Close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    play(false);
    if(document.fullscreenElement===host) document.exitFullscreen().catch(()=>{});
    expand(false);
  });
  toggle.onclick=()=>play(!playing);
  slider.oninput=()=>{draw(Number(slider.value)/100);play(false);};
  get('Prev').onclick=()=>{draw((Math.max(0,Math.ceil(position*steps.length-1e-6)-1))/steps.length);play(false);};
  get('Next').onclick=()=>{draw((groups[0].index+1)/steps.length);play(false);};
  forceButtons.forEach(b=>b.onclick=()=>mirrorField(b.dataset.trainingForce==='1'));
  document.getElementById('trainingPlan').addEventListener('click',event=>{
    const key=event.target.closest('[data-drill]')?.dataset.drill;
    if(!key) return;
    active=window.trainingDrills[key];
    groups=parallelGroups(key,get('Zones')?.dataset.mode);
    const {zone}=groups[0];
    steps=groups[0].steps;
    const name=(zone?t('Zone '+zone,zone+' 区')+' · ':'')+t(...active.title);
    get('Name').textContent=name;
    field.setAttribute('aria-label',name+' · 50 × 20 m'+(zone?t(' · B left, A right. Throw across the width.',' · 左 B 右 A，沿短边传盘。'):''));
    get('Close').textContent=t('Close','关闭');
    get('Force').hidden=!active.force;
    forceButtons[0].textContent=t('Force forehand','逼正手');
    forceButtons[1].textContent=t('Force backhand','逼反手');
    slider.setAttribute('aria-label',t('Animation position','动画进度'));
    get('Speed').setAttribute('aria-label',t('Speed','播放速度'));
    get('Prev').setAttribute('aria-label',t('Previous step','上一步'));
    get('Next').setAttribute('aria-label',t('Next step','下一步'));
    get('Key').textContent=t('Orange cones · Dashed run · Blue throw','橙色角标 · 虚线跑动 · 蓝线传盘');
    position=0;
    mirrorField(false);
    expand(false);
    dialog.showModal();
    dialog.scrollTop=0;
    play(!reduced.matches);
  });
})();
