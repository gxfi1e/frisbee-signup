(() => {
  const root = document.getElementById('tactics');
  const groups = [['Handlers', '控盘手配合'], ['Cutters', '跑位手配合'], ['End zone', '得分区战术']];
  const handlers = {H:[360,268], S:[164,268]};
  const vStart = {H:[360,296], C:[250,139]};
  const upline = [
    ['Start level with the thrower. Step back to fake a short reset.', '副控盘手与主控盘手平行站位，先向后垫一步，做出回接的假动作。', {S:[145,294]}],
    ['Plant and accelerate past the thrower, up the sideline.', '蹬地变向，从主控盘手前方斜切，沿边线向前加速。', {S:[341,166]}]
  ];
  const upPass = ['Lead the runner with an outside-in (OI) throw up the open side.', '沿开放侧传一记外弧盘（OI），让副控盘手迎盘接住。', {S:[416,113], disc:[433,103,462,223]}];
  // Coordinates use force forehand. The field and throwing hands mirror together.
  const firstCut = {S:[389,105]};
  const firstPass = ['Hit the upline cut with an OI into the open lane.', '副控盘手前插到开放侧，主控盘手用外弧盘（OI）传到队友身前。', {...firstCut,disc:[406,94,466,201]}];
  const fakeUpline = ['The upline is covered. Show the OI, keep the disc and pivot to the other side.', '前插被封，主控盘手做出传 OI 的假动作，收盘后跨到另一侧。', firstCut, 'fake'];
  const sevenSetup = ['Start level and cut upline. Aim about 10° toward the open side from straight ahead of the thrower.', '从平行站位向前斜插，目标在主控盘手正前方偏开放侧约 10°。', {S:[265,195]}];
  const vSetup = ['Take a few strides deep from the vertical stack, then plant.', '从竖排直线向场地深处跑几步，蹬地准备变向。', {C:[250,60]}];
  const vUnder = {C:[390,200]};
  const vPass = ['Cut back at 45° into the open lane. Catch the OI in stride.', '沿 45° 斜向回切到开放侧，迎着外弧盘（OI）跑动接盘。', {...vUnder,disc:[405,217,456,265]}];
  const fakeUnder = ['Cut back at 45°. When the lane closes, the thrower fakes the OI and pivots across.', '跑位手沿 45° 斜向回切。路线被封时，主控盘手假装出 OI，收盘跨到另一侧。', vUnder, 'fake'];
  function crossPasses(run, target, around, open) {
    const passes = [
      ['Cut across. The thrower steps around the marker and leads with an OI.', '队友横切。主控盘手跨步绕过防守，用 OI 传到队友身前。', {...run,disc:[...target,...around]}]
    ];
    if (open) passes.push(['Cut across. The thrower pivots back to the open side and curves an OI ahead of the cut.', '队友横切。主控盘手转回开放侧，沿外弧线把盘送到队友身前。', {...run,disc:[...target,...open]}, 'return']);
    return passes;
  }
  const sevenPasses = crossPasses({S:[245,105]}, [230,122], [218,248], [465,170]);
  const vPasses = crossPasses({C:[104,200]}, [94,224], [199,315]);
  const resetLead = ['Start level with the thrower. Take a few strides upline at 45°.', '副控盘手与主控盘手平行站位，先以 45° 向前斜插几步。', {S:[207,225]}];
  const swing = [
    resetLead,
    ['Cut back at 45° toward the far sideline. The thrower pivots around the mark and leads with an OI.', '副控盘手转向另一侧边线，沿 45° 斜后方跑。主控盘手绕过防守，用外弧盘（OI）传到队友身前。', {S:[115,317], disc:[101,330,222,342]}, 'break']
  ];
  const dump = [
    resetLead,
    ['With the upline closed, cut to a spot four or five steps directly behind the thrower for a short reset.', '前插没有机会，副控盘手转向主控盘手正后方，在离主控盘手四五步的位置接短传。', {S:[360,318], disc:[377,325]}, 'short']
  ];
  const clears = [
    ['With both handlers level outside the end zone, cutter 1 breaks to one side.', '两位控盘手在得分区外平行站位。1 号先向一侧横切。', {C1:[79,160]}],
    ['Cutter 2 reads the first cut and clears to the opposite side.', '2 号观察 1 号的方向，往另一侧横切，带走防守人。', {C2:[421,106]}],
    ['With the middle clear, cutter 3 attacks the front of the end zone.', '中路腾空后，3 号向得分区前沿回切。', {C3:[250,153]}]
  ];
  function scorePass(index) {
    if (index===2) return {target:[250,198,212,260],right:false};
    const right = index!==direction;
    const y = clears[index][2]['C'+(index+1)][1]+12;
    return {target:right ? [440,y,478,240] : [60,y,153,289],right};
  }
  function scoreSteps(index) {
    const {target,right} = scorePass(index);
    const id = 'C'+(index+1);
    const [x,y] = clears[index][2][id];
    const startCut = [clears[index][0],clears[index][1],{[id]:index===2 ? [250,123] : [250+(x-250)*.6,y]}];
    const finish = index===2 ? [250,177] : [x,y];
    return [...clears.slice(0,index),startCut,
      [`Lead cutter ${index+1} with an OI for a catch inside the end zone.`,`把外弧盘（OI）送到 ${index+1} 号跑动前方，在得分区内接盘得分。`,{[id]:finish,disc:target}, right?'open':'break']];
  }
  const plays = [
    {name:['Upline', '前插'], start:handlers, steps:[...upline, upPass]},
    {name:['Seven cut', '7 字横切'], start:handlers, steps:[sevenSetup],
      chances:[[firstPass], ...sevenPasses.map(pass=>[fakeUpline,pass])]},
    {name:['Around swing', '绕防转边'], start:handlers, steps:swing},
    {name:['Dump', '短传回接'], start:handlers, steps:dump},
    {name:['Flow', '流动补位'], start:{...handlers,C:[250,76]},
      steps:[['The first cutter waits near the center of the goal line as the reset handler cuts upline.', '第一名跑位手在得分线中点附近等待，副控盘手先向前插。', {S:[293,195]}]],
      chances:[[firstPass], [
        fakeUpline,
        ['After the thrower pivots, cut diagonally back to the reset handler’s starting spot.', '主控盘手换侧后，跑位手斜向回切，补到副控盘手原来的位置。', {C:handlers.S}],
        ['Cut diagonally upfield and catch the OI in stride.', '补位后向斜前方切入，在跑动中接住外弧盘（OI）。', {C:[105,209],disc:[82,202,90,310]}]
      ]]},
    {name:['V → Seven', 'V 字回切 → 横切'], start:vStart, steps:[vSetup],
      chances:[[vPass], ...vPasses.map(pass=>[fakeUnder,pass])]},
    {name:['V → Deep', 'V 字回切 → 深切'], start:vStart, steps:[vSetup],
      chances:[[vPass], [
        fakeUnder,
        ['Turn straight back deep. The thrower fakes on the break side, pivots back and sends an OI huck ahead.', '跑位手直接转身下底。主控盘手在封堵侧做假动作，再转回开放侧，用 OI 长传到队友身前。', {C:[423,60],disc:[438,44,475,172]}, 'return']
      ]]},
    {name:['Isolation', '拉开单打'], goal:209, start:{...handlers,C1:[250,160],C2:[250,106],C3:[250,52]},
      directions:[['← Left','← 向左'],['Right →','向右 →']],
      choices:[['Score','得分'],['Swing','绕防转边'],['Dump','回传救盘']],
      get steps() {
        if (option===0) return scoreSteps(receiver);
        return [...clears,...(option===1 ? swing : dump)];
      }}
  ];
  const terms = [
    ['Marker / Force / Open side', '盯盘防守人 / 逼盘方向 / 开放侧', 'The marker guards the thrower and takes away one side. The force directs throws toward the open side. For a right-handed thrower facing upfield, force forehand leaves the right side open. Force backhand leaves the left open.', '黑色斜板代表防守持盘人的队员。防守人封住一侧，引导持盘人从另一侧（开放侧）出盘。图中按右手持盘、面向进攻方向示范。逼正手时右侧开放，逼反手时左侧开放。'],
    ['Forehand / Backhand', '正手 / 反手', 'A forehand flicks off the fingertips on the throwing side. A backhand starts across the body and releases as the arm unfolds.', '正手在投掷手一侧用手指拨盘发力，反手从身体另一侧引盘，向外挥臂出盘。'],
    ['Handler', '控盘手', 'Organizes the offense and offers a safe reset when a teammate holds the disc.', '组织进攻，在队友持盘时提供稳定的回传选择。'],
    ['Cutter', '跑位手', 'Changes speed and direction to get open, then clears space for others.', '通过变速、变向摆脱防守。没接到盘时及时让出空间。'],
    ['Stack', '排阵', 'A vertical stack lines up toward the end zone. A horizontal stack spreads across the field.', '竖排沿进攻方向排成一列，横排沿场地宽度展开。'],
    ['Under / Deep', '回切 / 深切', 'An under comes back toward the disc. A deep cut attacks space behind the defense.', '回切是朝持盘人跑，深切是跑向防守人身后的纵深空当。'],
    ['Upline / Seven cut', '前插 / 7 字横切', 'An upline gains ground near the sideline. A seven cut turns across the field if the first lane closes.', '前插是向边线前方切入。前插被封时，转向横切，形成“7”字。'],
    ['Dump / Swing', '回传 / 转边', 'A dump is a short reset behind the disc. A swing moves the attack across the field.', '回传是向身后接应的队友短传，转边是把进攻转移到场地另一侧。'],
    ['Inside-out (IO) / Outside-in (OI)', '内弧盘 / 外弧盘', 'An IO travels from the inside out. An OI curves from the outside back in. Either can be a forehand or backhand.', '内弧盘由内向外飞，外弧盘从外侧弯回内侧。正手、反手都可以投出这两种弧线。'],
    ['Huck', '长传', 'A long throw into open space downfield.', '传向前场纵深空当的远距离传盘。'],
    ['Flow / Isolation', '流动补位 / 拉开单打', 'Keep the offense moving by filling a vacated space, or clear a lane for a single cutter.', '流动补位是队友离开后有人及时接替。拉开单打是其他人带走防守，为一人腾出切入路线。']
  ];

  const icons = {
    restart:'M12 3a9 9 0 1 1-8.8 11h2.1A7 7 0 1 0 7 7l3 3H3V3l2.6 2.6A9 9 0 0 1 12 3',
    prev:'M4 5h2v14H4zM19 5v14L8 12z',
    next:'M18 5h2v14h-2zM5 5v14l11-7z',
    pause:'M5 4h5v16H5zM14 4h5v16h-5z',
    play:'M6 3v18l15-9z'
  };
  const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/></svg>`;
  const find = selector => root.querySelector(selector);
  let zh = false, selected = 0, option = 0, direction = 0, step = 0, speed = 1;
  let elapsed = 0, last = 0, frame = 0, visible = false;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let running = !reduceMotion.matches, singleStep = false;
  let steps, pieces;
  const t = (en, cn) => zh ? cn : en;
  const groupIndex = () => selected < 4 ? 0 : selected < 7 ? 1 : 2;
  const stepText = i => t(`Step ${i+1} of ${steps.length}`, `第 ${i+1} 步，共 ${steps.length} 步`);
  const duration = 3600;
  let force = 0, receiver = 2;
  const hand = open => (open !== Boolean(force)) ? ['Forehand OI','正手 OI'] : ['Backhand OI','反手 OI'];
  const fieldX = x => force ? 500-x : x;
  const forceSides = [['Force forehand →','逼正手 →'],['← Force backhand','← 逼反手']];
  const colors = {run:'#ffe196', pass:'#8edbff'};

  function field(play) {
    const goal = play.goal || 72;
    const [hx,hy] = play.start.H;
    const openSide = force ? t('← OPEN SIDE','← 开放侧') : t('OPEN SIDE →','开放侧 →');
    return `<svg class="playField" viewBox="0 0 500 350" role="img" aria-label="${t(...play.name)}" aria-describedby="playMessage">
      <defs>
        <pattern id="fieldGrass" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="50" fill="#fff" fill-opacity=".035"/>
        </pattern>
        ${Object.entries(colors).map(([type,color]) => `<marker id="${type}Tip" viewBox="0 0 12 12" markerWidth="5" markerHeight="5" refX="10" refY="6" orient="auto"><path fill="${color}" d="M0 0L12 6 0 12 3 6Z"/></marker>`).join('')}
      </defs>
      <path d="M0 0H500V350H0Z" fill="url(#fieldGrass)"/>
      <rect x="20" width="460" height="${goal}" fill="#72bd8e" opacity=".33"/>
      <path d="M20 0V350M480 0V350M20 ${goal}H480" stroke="white" stroke-width="2" opacity=".8"/>
      <path d="M20 ${goal+65}h12m-12 65h12m-12 65h12M480 ${goal+65}h-12m12 65h-12m12 65h-12" stroke="white" stroke-width="2" opacity=".65"/>
      <path d="M16 ${goal}h8m452 0h8" stroke="#ffc06a" stroke-linecap="round" stroke-width="7"/>
      <g fill="#e1f3e9" font-size="16" font-weight="600" letter-spacing="1">
        <text x="${fieldX(37)}" y="26" text-anchor="${force?'end':'start'}">${t('END ZONE','得分区')}</text>
        <text x="250" y="26" text-anchor="middle">${t('ATTACK ↑','进攻方向 ↑')}</text>
        <text x="${fieldX(463)}" y="26" text-anchor="${force?'start':'end'}" fill="#ffdf96">${openSide}</text>
      </g>
      <g id="playRoutes"></g>
      <rect id="playMarker" x="-21" y="-5" width="42" height="10" rx="1" transform="translate(${fieldX(hx-24)} ${hy-39}) rotate(${force?34:-34})" fill="#101415" stroke="#fff" stroke-width="2"/>
      ${Object.keys(play.start).map(id => {
        const cutter = id.startsWith('C');
        return `<g id="player${id}">
          <circle cy="3" r="14" fill="#062625" opacity=".22"/>
          <circle r="${id === 'S' ? 11 : 15}" fill="${cutter ? '#135949' : '#f54343'}" stroke="#fff" stroke-width="2.5"/>
          ${cutter ? '<circle r="12.5" fill="none" stroke="#ff5454" stroke-width="4.5"/>' : ''}
          ${id.length===2 ? `<text text-anchor="middle" fill="white" font-size="17" y="6" font-weight="700">${id[1]}</text>` : ''}
        </g>`;
      }).join('')}
      <circle id="playerdisc" r="8" stroke="white" stroke-width="2.5" fill="#1372ff"/>
    </svg>`;
  }

  // Every route is absolute in field coordinates. A second coordinate pair is
  // the quadratic curve control point for throws that bend around the mark.
  function move(id,x,y) {
    find('#player'+id).setAttribute('transform',`translate(${x} ${y})`);
  }
  function drawStep() {
    const start = plays[selected].start;
    const release = steps.length-1;
    const fake = steps.findIndex(s=>s[3]==='fake');
    const pivot = steps[release][3]==='break' || (fake>=0 && steps[release][3]!=='return');
    const [hx,hy] = start.H;
    const positions = {disc:[fieldX(hx+19),hy]};
    for (const [id,[x,y]] of Object.entries(start)) positions[id] = [fieldX(x),y];
    const routes = [];
    const paths = {...positions};
    pieces = [];
    for (let i=0; i<steps.length; i++) {
      if (pivot && i===release) paths.disc = [fieldX(hx-19),hy];
      for (const [id,[targetX,y,controlX,cy]] of Object.entries(steps[i][2])) {
        const x = fieldX(direction && (id==='C1' || id==='C2') ? 500-targetX : targetX);
        const cx = controlX == null ? null : fieldX(controlX);
        const [x0,y0] = paths[id];
        paths[id] = [x,y];
        const type = id === 'disc' ? 'pass' : 'run';
        const path = `M${x0} ${y0}${cx ? 'Q'+cx+' '+cy : 'L'} ${x} ${y}`;
        routes.push(`<path d="${path}" fill="none" stroke="${colors[type]}" stroke-width="3" stroke-dasharray="${id==='disc' ? 'none' : '7 6'}" opacity="${i===step ? 1 : i<step ? .58 : .32}" marker-end="url(#${type}Tip)"/>`);
        if(i < step) positions[id] = [x,y];
        else if (i===step) pieces.push({id, x0, y0, x, y, cx, cy});
      }
    }
    if (fake>=0 && step>fake && step<release) positions.disc = [fieldX(hx-19),hy];
    find('#playRoutes').innerHTML = routes.join('');
    for (const [id,[x,y]] of Object.entries(positions)) move(id,x,y);
    find('.playStep strong').textContent = stepText(step);
    root.querySelectorAll('.playCue p').forEach((p,i) => {
      p.setAttribute('aria-hidden',String(i!==step));
      if (i===step) p.id='playMessage';
      else p.removeAttribute('id');
    });
    root.querySelectorAll('.playProgress button').forEach((button,i) => {
      button.classList.toggle('done',i<step);
      button.setAttribute('aria-current', i===step ? 'step' : 'false');
    });
    find('#playPrev').disabled = step===0;
    find('#playNext').disabled = step===steps.length-1;
    drawMotion();
  }

  function drawMotion(){
    const [hx,hy] = plays[selected].start.H;
    const action = steps[step][3];
    const finish = steps.at(-1)[3];
    const lastStep = step===steps.length-1;
    const returning = lastStep && finish==='return';
    const pivot = step===steps.length-2 && finish==='break';
    const releaseTime = returning ? 1080 : finish==='short' ? 1690 : 650;
    // Run through each cut. Hold only after the catch or on a manual pause.
    const catchTime = lastStep ? 2590 : duration;
    for (const {id,x0,y0,x,y,cx,cy} of pieces) {
      const start = id==='disc' ? releaseTime : 0;
      const p = Math.max(0,Math.min(1,(elapsed-start)/(catchTime-start))), q = 1-p;
      move(id, cx ? q*q*x0+2*q*p*cx+p*p*x : x0+p*(x-x0),
        cy ? q*q*y0+2*q*p*cy+p*p*y : y0+p*(y-y0));
    }
    // Sell the fake with a short extension, then carry the disc around the pivot.
    if (action==='fake' || pivot || (returning && elapsed<releaseTime)) {
      const progress = returning ? elapsed/releaseTime : (elapsed-1850)/1550;
      const p = Math.max(0,Math.min(1,progress));
      const reach = pivot ? 0 : Math.sin(Math.PI*Math.min(1,p/.36));
      const angle = Math.PI*Math.max(0,(p-.32)/.68);
      const side = returning ? -1 : 1;
      move('disc',fieldX(hx+side*(22*reach+19*Math.cos(angle))),hy-(returning ? 9 : 14)*reach-19*Math.sin(angle));
    }
  }

  function animate(now) {
    elapsed += last ? Math.min(now-last,100)*speed : 0;
    last = now;
    if(elapsed >= duration) {
      if (singleStep) return seek(step);
      step = (step+1)%steps.length;
      elapsed -= duration;
      drawStep();
    } else drawMotion();
    frame = requestAnimationFrame(animate);
  }
  function syncPlayback() {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && running) frame = requestAnimationFrame(animate);
    const label = running ? t('Pause','暂停') : t('Play','播放');
    const toggle = find('#playToggle');
    toggle.innerHTML = icon(running ? 'pause':'play')+`<span>${label}</span>`;
    toggle.setAttribute('aria-label',label);
  }
  function seek(index, progress = duration) {
    step = index;
    elapsed = progress;
    running = singleStep = false;
    drawStep();
    syncPlayback();
  }

  function playOne(index) {
    if (reduceMotion.matches) return seek(index);
    step = index;
    elapsed = 0;
    running = singleStep = true;
    drawStep();
    syncPlayback();
  }
  const buttons = (items, attr, current, offset=0) => items.map((name,i) =>
    `<button type="button" data-${attr}="${i+offset}" aria-pressed="${i+offset===current}">${t(...name)}</button>`).join('');
  function render() {
    const openTerms = find('details')?.open;
    const play = plays[selected], group = groupIndex(), first = [0,4,7][group];
    steps = play.chances ? [...play.steps,...play.chances[option]] : play.steps;
    const firstChance = t('First chance','第一机会'), second = t('Second chance','第二机会');
    const scores = play.directions && option===0;
    const chances = play.chances?.map((route,i)=>hand(i===0 || route.at(-1)[3]==='return'));
    const cue = (s,i) => {
      if (scores && i===steps.length-1) {
        return `<strong>${t('Cutter '+(receiver+1),(receiver+1)+' 号')} · ${t(...hand(scorePass(receiver).right))}</strong> ${t(...s)}`;
      }
      if (!chances) return t(...s);
      const next = i>play.steps.length;
      return `<strong>${next ? second : firstChance} · ${t(...chances[next?option:0])}</strong> ${t(...s)}`;
    };
    const control = (id, label) => `<button type="button" id="play${id}" title="${label}" aria-label="${label}">${icon(id.toLowerCase())}</button>`;
    root.innerHTML = `
      <h2 id="playHeading">${t('Offensive playbook','进攻战术板')}</h2>
      <div class="playGroups" role="group" aria-label="${t('Play type','战术类别')}">${buttons(groups,'group',group)}</div>
      <div class="playList" role="group" aria-label="${t('Play','战术')}">${buttons(plays.slice(first,[4,7,8][group]).map(p=>p.name),'play',selected,first)}</div>
      ${play.directions ? `<div class="playOption" role="group" aria-label="${t('First cut','1 号跑位')}">${t('First cut','1 号跑位')}${buttons(play.directions,'direction',direction ^ force)}</div>` : ''}
      ${play.choices ? `<div class="playOption" role="group" aria-label="${t('Variation','战术变化')}">${t('Variation','变化')}${buttons(play.choices,'choice',option)}</div>` : ''}
      ${chances ? `<div class="playChances">
        <div role="group" aria-label="${firstChance}"><span>${firstChance}</span>${buttons(chances.slice(0,1),'choice',option)}</div>
        <div role="group" aria-label="${second}"><span>${second}</span>${buttons(chances.slice(1),'choice',option,1)}</div>
      </div>` : ''}
      ${scores ? `<div class="playOption playScores" role="group" aria-label="${t('Scoring pass','得分传盘')}">${buttons([0,1,2].map(i=>hand(scorePass(i).right).map(label=>(i+1)+' · '+label)),'receiver',receiver)}</div>` : ''}
      <div class="playForce" role="group" aria-label="${t('Force direction','逼盘方向')}">${buttons(forceSides,'force',force)}</div>
      ${field(play)}
      <div class="playKey${force?' mirrored':''}">
        <span><i></i>${t('Primary handler','主控盘手')}</span>
        ${play.start.S ? `<span><i class="support"></i>${t('Reset handler','副控盘手')}</span>` : ''}
        ${play.start.C || play.start.C1 ? `<span><i class="receiver"></i>${t('Cutter','跑位手')}</span>` : ''}
        <span><i class="marker"></i>${t('Marker','防守人')}</span>
        <span><i class="disc"></i>${t('Disc','飞盘')}</span>
        <span class="routes"><span><i class="run"></i>${t('Run','跑动')}</span><span><i class="pass"></i>${t('Throw','传盘')}</span></span>
      </div>
      <div class="playCue"><div class="playStep"><strong></strong><span>${t('Tap a bar to play one step','点下方进度条，分步播放')}</span></div>${steps.map((s,i)=>`<p>${cue(s,i)}</p>`).join('')}</div>
      <div class="playProgress">${steps.map((_,i)=>`<button type="button" data-step="${i}" title="${t('Play one step','单步播放')} · ${stepText(i)}" aria-label="${t('Play','播放')} ${stepText(i)}"></button>`).join('')}</div>
      <div class="playControls">
        ${control('Restart',t('Back to start','回到起点'))}
        ${control('Prev',t('Previous step','上一步'))}
        <button type="button" id="playToggle"></button>
        ${control('Next',t('Next step','下一步'))}
        <select aria-label="${t('Playback speed','播放速度')}">
          ${[0.5,0.75,1,1.5,2].map(value=>`<option value="${value}" ${value===speed?'selected':''}>${value}×</option>`).join('')}
        </select>
      </div>
      <details ${openTerms?'open':''}>
        <summary>${t('Offensive terms','进攻术语')}</summary>
        <dl>${terms.map(([key,label,en,cn])=>`<dt>${zh?label+' · ':''}${key}</dt><dd>${t(en,cn)}</dd>`).join('')}</dl>
      </details>`;
    drawStep();
    syncPlayback();
  }

  root.addEventListener('change',e => { if(e.target.matches('select')) speed=Number(e.target.value); });
  root.addEventListener('click',e => {
    const button=e.target.closest('button');
    if (!button) return;
    const {group,play,choice,direction:side,step:index,receiver:target} = button.dataset;
    if (button.dataset.force!=null) {
      if (force===Number(button.dataset.force)) return;
      force=Number(button.dataset.force);
      render();
      find('[data-force][aria-pressed=true]').focus({preventScroll:true});
    } else if (group!=null || play!=null || choice!=null || side!=null || target!=null) {
      if (button.getAttribute('aria-pressed') === 'true') return;
      if(group!=null) selected = [0,4,7][group];
      if(play!=null) selected = Number(play);
      if(side!=null) direction=Number(side) ^ force;
      else if(target!=null) receiver=Number(target);
      else if(choice!=null) option=Number(choice);
      else option=plays[selected].chances ? 1 : 0;
      step = elapsed = 0;
      singleStep=false;
      render();
      const key = Object.keys(button.dataset)[0];
      find(`[data-${key}="${button.dataset[key]}"]`).focus({preventScroll:true});
    } else if(index!=null) playOne(Number(index));
    else if(button.id==='playPrev') seek(step-1);
    else if(button.id==='playNext') seek(step+1);
    else if(button.id==='playRestart') seek(0,0);
    else if(button.id==='playToggle') {
      singleStep=false;
      running=!running;
      if (running && elapsed===duration) {
        step=(step+1)%steps.length;
        elapsed=0;
      }
      drawStep();
      syncPlayback();
    }
  });
  const observer = new IntersectionObserver(entries => {
    visible = entries[entries.length-1].isIntersecting;
    syncPlayback();
  });
  window.renderTactics = chinese => {
    zh = chinese;
    root.setAttribute('aria-labelledby','playHeading');
    render();
    observer.observe(root);
  };
})();
