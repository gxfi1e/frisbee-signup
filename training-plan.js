// Monday's plan uses survey totals and the names assigned to each area.
(() => {
  const plan=document.getElementById('trainingPlan');
  const body=document.getElementById('trainingBody');
  const t=(en,cn)=>document.documentElement.lang==='zh-Hans'?cn:en;
  const watch=(id,en,cn)=>`<button type="button" data-drill="${id}" aria-haspopup="dialog"><span aria-hidden="true">▶</span>${t(en,cn)}</button>`;
  const duration=n=>t(n+' min',n+' 分钟');
  const time=(range,n)=>`<div class="planTime"><b>${range}</b><span>${duration(n)}</span></div>`;
  function block(range,n,title,description,buttons=''){
    return `<div class="planBlock">${time(range,n)}<div><strong>${title}</strong><p>${description}</p></div><div class="planActions">${buttons}</div></div>`;
  }

  function checkedGroups(groups,count) {
    if(!Array.isArray(groups?.A)||!Array.isArray(groups.B)) return null;
    const names=[...groups.A,...groups.B];
    if(names.length!==count || names.some(name=>typeof name!=='string'||!name.trim())) return null;
    const keys=names.map(name=>name.trim().replace(/\s+/g,' ').toLowerCase());
    return new Set(keys).size===count?groups:null;
  }

  function showNames(groups) {
    const lead=groups && [...groups.A,...groups.B].includes(groups.lead)?groups.lead:'';
    document.getElementById('trainingLead').textContent=groups
      ? lead||t('To be confirmed','待确认')
      : t('Roster unavailable','名单暂时无法加载');
    if(!groups) return;
    for(const list of body.querySelectorAll('[data-group-list]')) {
      for(const name of groups[list.dataset.groupList]) {
        const item=document.createElement('li');
        item.textContent=name;
        list.append(item);
      }
    }
  }

  function zones(levels,groups) {
    const b=levels && levels[0]+levels[1];
    const a=levels && levels[2]+levels[3]+levels[4];
    const shareA=b===0;
    const bCount=groups?groups.B.length:shareA?Math.floor(a/2):b;
    const aCount=groups?groups.A.length:shareA?a-bCount:a;
    const players=n=>t(n+(n===1?' player':' players'),n+' 人');
    const assignment=(zone,n,from,to)=>`<div class="zoneTitle">
      <span class="zoneLetter">${zone}</span><strong>${t('Level '+from+'–'+to,from+'–'+to+' 分')}</strong>
      ${n!==null?`<b>${players(n)}</b>`:''}
    </div>
    ${groups && n?`<ul data-group-list="${zone}" aria-label="${t('Group '+zone,zone+' 区队员')}"></ul>`:''}`;
    const row=(range,title,note,button)=>`<div class="zoneDrill"><small>${range}</small><strong>${title}</strong><p>${note}</p>${button}</div>`;
    return `<div class="planCoach">${t('Use one pitch, B on the left and A on the right. Throw across the width within each area.',
      '同一块场地，左 B 区、右 A 区。沿短边往返传盘，留出中间通道。')} ${shareA?t('Both groups follow the A drills.','两区均练 A 区内容。'):groups?t('The lists show starting groups before the mentor moves.','名单按现场指定带练前的分组显示。'):''}
      ${!groups?t('Group lists are unavailable. Confirm the groups on site.','暂时无法加载分区名单，请现场确认分组。'):''}</div>
      <div id="trainingZones" data-mode="${shareA?'A':aCount!==null && aCount<=1?'B':'both'}" role="group" aria-label="${t('Pitch 4 groups','4 号场分区')}">
        <section>${assignment('B',bCount,shareA?3:1,shareA?5:2)}
          ${b===0?`<p>${t('Use this half for a second A group.','这半场安排第二组 A 区队员。')}</p>`:
          row('19:30–19:50',t('10 m · Stationary throws','10 米 · 定点正反手'),
            t('Pairs face each other. Throw backhands and forehands from a standstill, then step out to each side. The mentor checks one release at a time.',
              '两人相距 10 米。先站立练反手、正手，再练向两侧跨步出盘。带练者逐人看出手。'),watch('basic','Standing & step-out','站立与跨步'))+
          row('19:50–20:00',t('10 m · Backhand only','10 米 · 三人反手轮转'),
            t('2 marks 1. After 1 throws to 3, 1 marks 3 and 2 takes 1’s spot. Continue 3 → 2 → 1.',
              '2 防 1，1 传给 3 后跑去防 3，2 补到 1 的原位。接着 3 传 2，2 传 1。全程只用反手。'),watch('trio','Three-player rotation','三人轮转'))}
        </section>
        <section>${assignment('A',aCount,3,5)}
          ${aCount!==null && aCount<=1?`<p>${t('Fewer than two players remain in A. Join B for partner work and rotate through the teaching roles.','A 区剩余不足两人，到 B 区搭档练习，轮换带练。')}</p>`:
          row('19:30–19:40',t('10 m · Build distance','10 米 · 逐步拉远'),
            t('Backhands first, then forehands. Flat, IO or OI. After ten consecutive completions each, step back four paces. Stay at the longest reliable distance.',
              '先反手再正手，直盘、IO、OI 均可。每人连续传接成功 10 次后退 4 步，保持在能稳定传接的最远距离。'),watch('distance','Add distance','拉远练习'))+
          row('19:40–19:50',t('Advanced throws','进阶正反手'),
            t('Alternate a flat throw, inside-out (IO) and outside-in (OI) to one target. Repeat with the other hand position.',
              '对准同一目标，依次传直盘、内弧盘（IO）和外弧盘（OI）。正反手都练。'),watch('curves','Release angles','出盘弧线'))+
          row('19:50–20:00',t('12 m square · Three players','边长 12 米 · 三人方框'),
            t('1 and 3 start diagonally opposite. 2 marks 1. 3 cuts across to the upline cone, then doubles back if covered. The thrower becomes the mark.',
              '四角放碟，1 和 3 站对角，2 防 1。3 横切到前插点，没机会就折回原角。传盘者转防，原防守人补位。'),watch('square','Four cones','四角轮转'))}
        </section>
      </div>
      <p class="planNote">${t('Work in threes. If a group is short, borrow a player from the other half. Extras rotate in after each round.',
        '三人一组。不足三人时从邻组借人，多出的队员每轮换入。')}</p>`;
  }

  function finalDrill(stack,advanced,beginner) {
    if (stack) return block('20:20–20:40',20,t('Vertical stack · One lane at a time','竖排优先 · 逐个切入'),
      t('Start with a walk-through. The last cutter comes under, clears to the front if covered, then the next cutter goes. Add a reset and a deep continuation.',
        '先走位。队尾回切，被封就清到队头，下一人再启动。接稳后练短回传，再衔接队尾下底。'),watch('vertical','Vertical stack','竖排轮转'));
    if (advanced) return block('20:20–20:30',10,t('Vertical stack','竖排轮转'),
      t('Clear after a covered under. Hit the next cutter, reset and look deep.','首次回切被封就清空，找第二人，回传后再看深区。'),watch('vertical','Vertical stack','竖排动画'))+
      block('20:30–20:40',10,t('End zone isolation','得分区拉开单打'),
      t('The first two cutters split. The third attacks the front of the end zone. Reset if the lane closes.',
        '前两名跑位手往两侧拉开，第三人切向得分区前沿。没有机会就回传。'),watch('endzone','End zone','得分区动画'));
    return block('20:20–20:40',20,t('V-cut · Read the break side','V 字切入 · 先看破防侧'),
      t('Queue handlers in the middle, away from the end zone. The next cutter in line guards the first from slightly deeper on the open side. Cut to the break side and look at H1. If covered, cut across to the open side.',
        '控盘手在远离得分区的中路角标排队，H1 有人封盘。跑位手在得分区前排队，第二人防第一人，站在开放侧稍靠后。先切向破防侧看 H1，传不出来就横切到开放侧。')+' '+
      (beginner?t('Walk it first, then run with light pressure. Keep all throws short.','先慢走，再加轻防守，只练短传。'):
        t('Go deep only if H1 can reliably reach the cutter and the lane is open.','只有 H1 有稳定长传能力且深区有空当，才转身下底接长传。'))+' '+
      t('After a break or seven cut, C1 throws back to H1 before rejoining the line.','破防或横切接盘后，C1 回传给 H1 再回队尾。')+' '+
      (beginner?'':t('After a deep catch, C1 takes the disc to the back.','下底接盘后，C1 带盘回队尾。')+' ')+
      t('H1 marks H2. D1 cuts for H2 and C2 guards D1.','下一轮 H1 封 H2，D1 接 H2 的盘，C2 防 D1。'),
      watch('break','Break throw','破防出盘')+watch('seven','V → Seven','V → 横切')+(beginner?'':watch('deep','V → Deep','V → 下底')));
  }

  let previous='';
  window.renderTrainingPlan=status=>{
    if (!status || status.count<status.min || Date.now()<Date.parse(status.cutoffIso) ||
        Date.now()>=Date.parse(status.cutoffIso)+9*3600000) {
      plan.hidden=true;
      if(previous) body.replaceChildren();
      previous='';
      return;
    }
    const {count,levelCounts,topicCounts}=status;
    const groups=checkedGroups(status.trainingGroups,count);
    const key=JSON.stringify([document.documentElement.lang,status.weekKey,count,levelCounts,topicCounts,groups]);
    plan.hidden=false;
    if (key===previous) return;
    previous=key;
    const levels=Array.isArray(levelCounts) && levelCounts.length===5 &&
      levelCounts.every(n=>Number.isInteger(n) && n>=0) && levelCounts.reduce((a,b)=>a+b,0)===count ? levelCounts : null;
    const average=levels?levels.reduce((s,n,i)=>s+n*(i+1),0)/count:null;
    const votes=topicCounts?.stacks;
    const valid=Number.isInteger(votes) && votes>=0 && votes<=count && votes+(topicCounts.any??0)<=count;
    const stack=valid && votes*2>=count;
    const advanced=average>3.5;
    const beginner=average!==null && average<1.5;
    const priorities={
      basics:['Stationary throws','定点正反手'],advanced:['Throwing angles','进阶弧线盘'],
      moving:['Catch in stride','动态传接盘'],stacks:['Stack spacing','排阵间距'],defense:['Marking','封盘防守']
    };
    const picked=Object.keys(priorities).filter(id=>Number.isInteger(topicCounts?.[id]) && topicCounts[id]>0 && topicCounts[id]<=count);
    const top=picked.filter(id=>picked.every(other=>topicCounts[other]<=topicCounts[id]));
    const focus=top.map(id=>t(...priorities[id])).join(t(' / ','、'));
    const reason=stack?t('At least half chose stacks. The last 20 minutes go to vertical stack.','至少一半选择排阵，最后 20 分钟改练竖排。'):
      advanced?t('Average above 3.5. Split the last 20 minutes between vertical stack and end zone.','均分高于 3.5，最后 20 分钟练竖排和得分区。'):
      beginner?t('Average below 1.5. Start at walking pace and keep the final cuts short.','均分低于 1.5，先走位，最后只练短切。'):
      t('Finish with V-cuts and a second option when the first lane closes.','最后练 V 字切入，第一条线路被封后再选第二条。');
    body.innerHTML=`<div class="planStats">
        <span>${t('Registered','已报名')} <b>${count}</b></span>
        <span>${t('Average level','平均分')} <b id="trainingAverage">${levels?Number(average.toFixed(2)):'—'}</b> / 5</span>
        <span>${t('Stack votes','排阵票数')} <b>${valid?votes:'—'}</b> / ${count}</span>
        ${top.length?`<span>${t('Most requested','意向最高')} <b>${focus}</b> · ${topicCounts[top[0]]}${t(' votes',' 票')}</span>`:''}
      </div>
      ${!levels || !valid?`<p id="trainingMissing">${t('Some totals are unavailable. Confirm the groups and final drill on site.','部分汇总数据暂缺，分区和最后一项训练请现场确认。')}</p>`:''}
      <div class="planLead">
        <div><span>${t('Team lead','本周负责人')}</span><strong id="trainingLead"></strong></div>
        <div>
          <p>${t('Book Pitch 4, set up the field for this week’s drills, and run practice and the game.',
            '预订 4 号场，按本周计划布置场地，组织训练和比赛。')}</p>
          <p>${t('Choose one mentor for B on site. Train mainly with A and check in with both groups to observe and coach.',
            '现场指定一人到 B 区带练。负责人主要在 A 区参训，期间往返两区，观察、交流并指导。')}</p>
        </div>
      </div>
      <div class="planSection"><b>19:30–20:00</b><strong>${t('Split Pitch 4 into two areas','4 号场分区带练')}</strong><span>${duration(30)}</span></div>
      ${zones(levels,groups)}
      ${block('20:00–20:05',5,t('Water break','休息补水'),t('Join the two groups. B starts as cutters. A rotates through both cutter and handler roles.','两区合练。B 区先做跑位手，A 区轮换控盘手和跑位手。'))}
      ${block('20:05–20:20',15,t('Flow & clear','流动补位与清空'),
        t('H1 starts near the sideline with a marker. H2 starts level or slightly behind and cuts upline. If H1 holds, H2 clears deep or back toward the middle. C1 immediately fills H2’s cone from the center near the end zone.',
          'H1 在边线附近持盘，有人封盘。H2 在平行略靠后的角标前插。H1 没传，H2 就向深区或中路后方清空，得分区前中路的 C1 立即启动补到 H2 原位。'),
        watch('upline','Open upline','前插接盘')+watch('flow','Clear deep','下底清空')+watch('inside','Clear inside','中路后撤'))}
      <p class="planDecision">${reason}</p>
      <details class="planRules">
        <summary>${t('How we choose the last 20 minutes','最后 20 分钟如何安排')}</summary>
        <dl>
          <dt>${t('Stack votes ≥ 50%','排阵票 ≥ 50%')}</dt><dd>${t('Vertical stack takes priority at any level.','各分段均优先练竖排。')}</dd>
          <dt>${t('Below 1.5','低于 1.5 分')}</dt><dd>${t('Walk through the V-cut and seven cut.','慢速 V 字回切接横切。')}</dd>
          <dt>${t('1.5 to 3.5','1.5–3.5 分')}</dt><dd>${t('V-cut to seven or deep, depending on the thrower’s range.','V 字回切接横切，或在传盘能力允许时接下底。')}</dd>
          <dt>${t('Above 3.5','高于 3.5 分')}</dt><dd>${t('Vertical stack and end zone, ten minutes each.','竖排和得分区各 10 分钟。')}</dd>
        </dl>
      </details>
      ${finalDrill(stack,advanced,beginner)}
      <div class="planGame">20:40–21:40　${t('Pickup game','自由比赛')}</div>`;
    showNames(groups);
  };
})();
