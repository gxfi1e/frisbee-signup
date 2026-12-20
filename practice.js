// Monday teaching clips have their own timeline. No playbook selection or game clock is shared.
(() => {
  const dialog=document.getElementById('practiceDialog');
  const get=id=>dialog.querySelector('#practice'+id);
  const t=(en,cn)=>document.documentElement.lang==='zh-Hans'?cn:en;
  // Each track has a label, a route, and a start and end on a shared 0–100 timeline.
  // The route is also the motion path, so both panels can be scrubbed together.
  const handler=['H','M108 224'];
  const held=['disc','M125 224'];
  const under=['C1','M82 130 L82 54 L177 154',7,81];
  const complete=['disc','M125 224 Q210 216 185 167',46,81];
  const first=['C1','M102 74 L102 42 L185 150',4,48];
  const catchOne=['disc','M125 224 Q198 212 190 165',23,48];
  const force=['mark','M87 196'];
  const passLane=['C1','M100 91 L100 49 L172 140',6,80];
  const cases={
    banana:{
      name:['Banana cut vs. V-cut','香蕉形跑位与 V 字切入'],
      cue:['Watch how much space C1 gains at the turn.','看 C1 在变向时能甩开防守人多远。'],
      bad:['C1 rounds the turn. D takes the shortcut and covers the pass.','C1 绕弯，防守人 D 抄近路封住了传盘线。'],
      good:['C1 sells the deep cut, plants and accelerates back to the disc.','C1 先向深区加速，蹬地急转，直线回切迎盘。'],
      drill:['Three players. Mark the turn with a cone. Give the defender a half-step head start, then switch roles after three cuts.',
        '三人一组，用标志碟设变向点。让防守人先走半步，跑位手连续切入三次后轮换。'],
      left:[handler,['C1','M82 130 C82 10 221 39 177 154',7,81],['D','M122 116 L155 121 L160 181',12,80],held],
      right:[handler,under,['D','M122 116 L122 42 L183 106',8,81],complete]
    },
    crowd:{
      name:['Two cutters in one lane','两人同时抢一条线'],
      cue:['Watch C2 when C1 starts the cut.','C1 启动时，观察 C2 怎么选空间。'],
      bad:['Both cutters come under. The thrower has no clear target.','两人同时回切到同一块空地，持盘人难以判断传给谁。'],
      good:['C1 comes under. C2 waits a beat and goes deep in a separate lane.','C1 回切，C2 晚半拍从另一条线深切。'],
      drill:['Use a thrower and two cutters. One calls “under” or “deep” on the first step. The other attacks the opposite space. Switch the caller every three reps.',
        '一人持盘，两人跑位。第一人启动时喊“回切”或“深切”，搭档立刻跑向相反的空间。每三次换人领跑。'],
      left:[handler,under,['C2','M170 112 L170 71 L207 163',7,81],held],
      right:[handler,under,['C2','M170 112 L170 141 L208 45',21,81],complete]
    },
    reset:{
      name:['No reset after the catch','接盘后无人接应'],
      cue:['After C1 catches, follow H. Who offers the next short pass?','C1 接稳后看 H，谁来提供下一传的短接应？'],
      bad:['H stays back. The defender sits in the only return lane.','H 留在原地，防守人挡住了唯一的回传线。'],
      good:['H changes the angle and gives C1 a short pass behind the disc.','H 横移到防守人外侧，给停稳的 C1 提供短回传。'],
      drill:['Two attackers and one defender. After every pass the thrower moves to a new angle. Count five catches with a clear reset available.',
        '两攻一防。每次出盘后，原持盘人都换个角度接应。目标是连续五次接盘后都有清晰的回传线。'],
      left:[handler,first,['D','M132 184 L146 192',23,52],catchOne],
      right:[['H','M108 224 L197 220',48,78],first,['D','M132 184 L146 192',23,52],
        catchOne,['disc','M190 165 L197 204',74,93]]
    },
    clear:{
      name:['Slow clear','清空太慢'],
      cue:['H holds the disc. Watch the lane C2 needs next.','H 没有出盘，看看 C2 下一步需要哪条通道。'],
      bad:['C1 drifts back slowly. C2 has to stop short.','C1 慢慢往回走，C2 被迫提前停下。'],
      good:['C1 clears to the front of the stack. C2 cuts into the free lane.','C1 迅速回到靠近持盘人的队头，C2 随即回切。'],
      drill:['One thrower and two cutters. Look off the first cut. The second cutter attacks as soon as the first clears. Repeat with no overlap three times.',
        '一人持盘，两人跑位。第一人回切时持盘人示意不传，第一人清空后第二人立刻启动。连续三轮不挤在同一条线上。'],
      left:[handler,['C1','M91 119 L184 165',4,35],['C1','M184 165 L155 165',35,89],['C2','M66 84 L66 44 L138 124',39,77],held],
      right:[handler,['C1','M91 119 L184 165',4,35],['C1','M184 165 L91 165',35,63],
        ['C2','M66 84 L66 44 L177 154',39,88],['disc','M125 224 Q210 216 185 167',66,88]]
    },
    basics:{
      name:['Stationary throws','原地正反手传盘'],
      cue:['Right-handed thrower. Compare the release point on each side.','以右手持盘为例，比较正反手的出手位置。'],
      labels:[['Forehand','正手'],['Backhand','反手']],
      bad:['Step out on your throwing side and release a flat forehand.','向持盘手一侧跨步，正手平盘出手。'],
      good:['Pivot across your body. Reach past the marker and release flat.','跨向身体另一侧，伸出手臂绕过封盘人，反手平盘出手。'],
      drill:['Work in pairs, five metres apart. Alternate forehand and backhand. Aim for ten catches without the receiver moving their feet.',
        '两人相距五米，正反手交替传盘。目标是接盘人双脚无需挪动，连续接稳十次。'],
      left:[handler,['C1','M125 54'],['mark','M84 184'],['disc','M125 224 L154 217',8,28],['disc','M154 217 L125 70',34,85]],
      right:[handler,['C1','M125 54'],['mark','M155 184'],['disc','M125 224 Q108 184 65 217',8,28],['disc','M65 217 L125 70',34,85]]
    },
    advanced:{
      name:['Forehand curves','正手弧线传盘'],
      cue:['Same right-handed release, same target. Compare the flight paths.','同一位右手传盘人，同一个目标，比较两种飞行弧线。'],
      labels:[['Inside-out · IO','内弧盘 · IO'],['Outside-in · OI','外弧盘 · OI']],
      bad:['The disc starts left of the target line and bends back to the right.','先飞向目标线左侧，再向右弯回目标。'],
      good:['The disc starts right of the target line and bends back to the left.','先飞向目标线右侧，再向左弯回目标。'],
      drill:['Place a cone halfway to your partner. Send three throws around each side of the cone to the same receiver.',
        '在两人中间放一个标志碟，正手分别从标志碟两侧绕过，各传三次给同一名接盘人。'],
      left:[handler,['C1','M125 54'],['cone','M125 143'],['disc','M132 220 Q12 139 125 70',13,87]],
      right:[handler,['C1','M125 54'],['cone','M125 143'],['disc','M132 220 Q238 139 125 70',13,87]]
    },
    defense:{
      name:['Protect the open side','封盘与开放侧防守'],
      cue:['Force forehand. The black marker takes the left. Where should D be?','逼正手，黑色封盘人守左侧。防守人 D 该怎么站？'],
      bad:['D protects the same side as the marker. C1 gets an easy catch on the right.','D 与封盘人都守左侧，C1 在右侧轻松接盘。'],
      good:['D guards the open shoulder and denies the easy pass. H keeps the disc.','D 守住开放侧肩位，封住轻松的短传，H 只能收盘。'],
      drill:['Play 2v2. Call the force before the cut. Count a point when the thrower has to look away. Switch the force after three reps.',
        '两攻两防，先喊逼盘方向。只要迫使持盘人放弃第一传就记一分，每三次换边。'],
      left:[handler,force,passLane,['D','M66 91 L66 50 L140 132',12,80],['disc','M125 224 Q213 197 180 153',46,80]],
      right:[handler,force,passLane,['D','M134 91 L134 62 L202 152',7,80],held]
    }
  };

  const picker=get('Case'), time=get('Time'), toggle=get('Toggle'), speed=get('Speed');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame, last, progress=0, running=false, motions=[];

  function symbol(id) {
    if (id==='disc') return '<circle r="7" fill="#1978ff" stroke="white" stroke-width="2"/>';
    if (id==='mark') return '<rect x="-20" y="-4" width="40" height="8" rx="1" transform="rotate(-34)" fill="#101415" stroke="white" stroke-width="2"/>';
    if (id==='cone') return '<path d="M-9 7L0 -9L9 7Z" fill="#ffc56e" stroke="#fff" stroke-width="2"/>';
    const defender=id==='D';
    return `<circle r="13.5" fill="${defender?'#17345d':id==='H'?'#e34544':'#135949'}" stroke="white" stroke-width="2"/>
      ${id.startsWith('C')?'<circle r="11.5" fill="none" stroke="#ff605c" stroke-width="3"/>':''}
      <text y="1" fill="white" font-size="14" text-anchor="middle" dominant-baseline="middle" font-weight="700">${id}</text>`;
  }

  function diagram(tracks,label) {
    const paths=tracks.map(([id,d])=>{
      const color=id==='disc'?'#8edbff':id==='D'?'#b5d5ff':'#ffe196';
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.7" stroke-dasharray="${id==='disc'?'none':'6 4'}"/>`;
    }).join('');
    const players=[...new Set(tracks.map(track=>track[0]))].map(id=>`<g data-piece="${id}">${symbol(id)}</g>`).join('');
    return `<svg viewBox="0 0 250 248" role="img" aria-label="${label}">
      <rect width="250" height="248" fill="#125746"/>
      <path d="M0 0H250V33H0Z M0 80H250V123H0Z M0 168H250V211H0Z" fill="#fff" opacity=".06"/>
      <path d="M9 0V248M241 0V248M9 33H241M9 92h6M9 151h6M241 92h-6M241 151h-6" stroke="#e0f4e8" opacity=".8" stroke-width="1.6"/>
      <text x="125" y="22" font-size="14" letter-spacing="1" text-anchor="middle" fill="#fff7d7" font-weight="650">${t('ATTACK ↑','进攻方向 ↑')}</text>
      <g class="practiceRoutes">${paths}</g>${players}</svg>`;
  }

  function draw(value) {
    progress=value;
    time.value=Math.round(value);
    for (const {node,path,length,begin,end,continuation} of motions) {
      path.setAttribute('opacity',value<begin ? .36 : value>=end ? .56 : 1);
      if (continuation && value<begin) continue;
      const amount=Math.min(1,Math.max(0,(value-begin)/(end-begin)));
      const p=path.getPointAtLength(length*amount);
      node.setAttribute('transform',`translate(${p.x} ${p.y})`);
    }
  }
  function advance(now) {
    if (!running) return;
    const value=progress+(last?Math.min(100,now-last)*Number(speed.value)/65:0);
    last=now;
    draw(Math.min(100,value));
    if (progress===100) play(false);
    else frame=requestAnimationFrame(advance);
  }
  function play(on) {
    cancelAnimationFrame(frame);
    last=0;
    running=on;
    if (on) {
      if (progress===100) draw(0);
      frame=requestAnimationFrame(advance);
    }
    toggle.textContent=on?t('Pause','暂停'):progress===100?t('Replay','重播'):t('Play','播放');
  }
  function showCase() {
    const item=cases[picker.value];
    const labels=item.labels || [['Mistake','常见错误'],['Correction','正确做法']];
    get('Cue').textContent=t(...item.cue);
    get('Drill').textContent=t(...item.drill);
    const key=t('H · Handler　 C · Cutter','H · 控盘手　 C · 跑位手');
    const defender=item.left.some(([id])=>id==='D')?t('　 D · Defender','　 D · 防守人'):'';
    get('Key').textContent=key+defender;
    const panels=get('Panels');
    const tracks=[item.left,item.right];
    panels.innerHTML=tracks.map((track,i)=>{
      const label=t(...labels[i]), summary=t(...(i?item.good:item.bad));
      return `<figure class="${item.labels?'technique':i?'correct':'mistake'}">
        <strong>${item.labels?'':i?'✓ ':'× '}${label}</strong>
        ${diagram(track,label+' · '+summary)}
        <figcaption>${summary}</figcaption>
      </figure>`;
    }).join('');
    motions=[];
    panels.querySelectorAll('svg').forEach((field,i)=>{
      const paths=field.querySelectorAll('.practiceRoutes path');
      const seen=new Set();
      tracks[i].forEach(([id,,begin=0,end=100],n)=>{
        const node=field.querySelector('[data-piece="'+id+'"]');
        const path=paths[n];
        motions.push({node,path,length:path.getTotalLength(),begin,end,continuation:seen.has(id)});
        seen.add(id);
      });
    });
    draw(0);
    play(!reduced.matches);
  }

  function openCase(key) {
    get('Heading').textContent=t('Compare the plays','战术对比');
    get('Close').textContent=t('Close','关闭');
    get('Try').textContent=t('Try it on the field','场上练法');
    picker.setAttribute('aria-label',t('Choose a drill','选择训练场景'));
    picker.innerHTML=Object.entries(cases).map(([id,c])=>`<option value="${id}">${t(...c.name)}</option>`).join('');
    picker.value=key;
    time.setAttribute('aria-label',t('Scrub both animations','同步调节两侧动画进度'));
    speed.setAttribute('aria-label',t('Playback speed','播放速度'));
    dialog.showModal();
    dialog.scrollTop=0;
    showCase();
  }

  const focusClips={basics:'basics',advanced:'advanced',moving:'banana',stacks:'crowd',defense:'defense'};
  document.getElementById('tactics').addEventListener('click',e=>{
    if (e.target.closest('#compareCuts')) openCase('banana');
  });
  document.getElementById('weeklyFocus').addEventListener('click',e=>{
    const button=e.target.closest('button[data-focus]');
    if (button) openCase(focusClips[button.dataset.focus]);
  });
  picker.onchange=showCase;
  toggle.onclick=()=>play(!running);
  time.oninput=()=>{draw(Number(time.value));play(false);};
  get('Close').onclick=()=>dialog.close();
  dialog.onclose=()=>play(false);
})();
