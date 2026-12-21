(() => {
  const el = id => document.getElementById(id);
  let selectedEvent = new URLSearchParams(location.search).get('event');
  function showMondayToday(){
    if (selectedEvent === 'monday' || selectedEvent === 'friday') return selectedEvent === 'monday';
    // Friday pickup is the default from Wednesday through Friday in Jeddah.
    const day = nowInRiyadh().getDay();
    return day === 6 || day <= 2;
  }
  let monday = showMondayToday();
  let zh = storageGet('frisbee_language') === 'zh';
  const t = (en,cn) => zh ? cn : en;
  const labels = [...document.querySelectorAll('[data-zh]')].map(node => [node,node.textContent]);
  const levels = [
    ['Beginner · I’m learning the rules and basic throws and catches.', '新手 · 正在学习规则和基本传接盘。'],
    ['Developing · I can catch and make short backhand passes when open.', '入门 · 无人防守时，能接住来盘并完成短距离反手传盘。'],
    ['Intermediate · I can throw forehands and backhands and cut into open space.', '中级 · 比赛中能用正反手传盘，能通过变向跑出空当。'],
    ['Advanced · I can pass under pressure, time my cuts and help organize the offense.', '熟练 · 有防守压力时仍能稳定传盘，能把握启动时机、配合组织进攻。'],
    ['Competitive · I can read the defense, break the mark and create scoring chances.', '高阶 · 能阅读防守，突破封盘，主动创造得分机会。']
  ];
  const topics = [
    ['basics','Stationary throwing · Forehand and backhand','原地传盘 · 正手与反手'],
    ['advanced','Advanced throws · Inside-out (IO) and outside-in (OI)','进阶传盘 · 内弧盘（IO）与外弧盘（OI）'],
    ['moving','Throwing and catching on the move','动态传接盘'],
    ['stacks','Vertical and horizontal stack offense','竖排与横排进攻战术'],
    ['defense','Defensive fundamentals','防守基本概念'],
    ['other','Other · Suggest a drill','其他 · 写下想练的内容'],
    ['any','No preference · Happy to join any drill','都可以，听从训练安排']
  ];
  el('levels').innerHTML = levels.map((_,i) =>
    '<label><input type="radio" name="level" required value="'+(i+1)+'"><span>'+(i+1)+'</span></label>').join('');
  el('topics').innerHTML = topics.map(([key]) =>
    '<label><input type="checkbox" name="skill" value="'+key+'"><span></span></label>').join('');
  const checks = Array.from(el('topics').querySelectorAll('input'));
  const radios = Array.from(el('levels').querySelectorAll('input'));
  const skills = () => checks.filter(box => box.checked).map(box => box.value);
  const level = () => el('trainingForm').elements.level.value;
  let monStatus, statusFailed = false, busy = '', receipt = '', roster, listFailed = false;
  let result, cancellation;
  const savedKey = 'frisbee_monday_receipt';
  const profileKey = 'frisbee_monday_profile';
  try {
    const profile = JSON.parse(storageGet(profileKey) || 'null');
    if (profile && typeof profile.name === 'string') {
      el('mName').value = profile.name;
      el('trainingForm').elements.level.value = String(profile.level);
    }
    const saved = JSON.parse(storageGet(savedKey) || 'null');
    if (saved?.regId && saved?.name) {
      el('mCancelName').value = saved.name;
      el('mCancelId').value = saved.regId;
    }
  } catch (_) { /* A malformed local record must not prevent a new signup. */ }

  function renderChoices(){
    const selected = skills();
    el('choiceCount').textContent = selected.length + ' / 3';
    const other = selected.includes('other');
    el('suggestion').hidden = !other;
    el('mComment').required = other;
    for (const box of checks) {
      box.disabled = !box.checked && (selected.length >= 3 || selected.includes('any'));
    }
    el('levelDescription').textContent = level()
      ? t(...levels[Number(level())-1])
      : t('1 = Beginner · 5 = Competitive. Choose a level to see what it means.', '1 分为新手，5 分为高阶。点选分数查看对应的能力描述。');
  }
  el('topics').addEventListener('change', e => {
    if (e.target.value === 'any' && e.target.checked) {
      for (const box of checks) if (box !== e.target) box.checked = false;
    }
    renderChoices();
  });
  el('levels').addEventListener('change', renderChoices);

  function renderHero(){
    const date = nowInRiyadh();
    date.setDate(date.getDate() + ((monday ? 1 : 5) - date.getDay() + 7) % 7);
    el('sessionDate').textContent = date.toLocaleDateString(zh ? 'zh-CN' : 'en-GB', {
      weekday:'long', month:'short', day:'numeric'
    });
    el('sessionTitle').textContent = monday ? t('Training & pickup','训练与比赛') : t('Friday pickup','周五比赛');
    el('sessionLocation').textContent = monday ? CFG.mondayLocationText : t(CFG.locationText.replace('🏟','').trim(), 'KAUST 运动场');
    el('sessionLocation').href = monday ? CFG.mondayGoogleMapsLink : CFG.googleMapsLink;
    el('mondayTimes').hidden = !monday;
    el('fridayTimes').hidden = monday;
    renderFridayTime();
  }

  function renderFridayTime(){
    const adjusted = airQualityPolicy.mode === 'modified';
    const cancelled = airQualityPolicy.mode === 'cancelled' || isCancelledForLowPlayers(latestStatusData);
    el('fridayFormat').hidden = cancelled || !isRegistrationEnabledByConfig();
    el('fridayTime').textContent = !isRegistrationEnabledByConfig() ? t('Registration off','暂停报名') :
      cancelled ? t('Game cancelled','比赛取消') : adjusted ? t('20:00 throws · 20:30 – 22:00 game','20:00 传盘 · 20:30 – 22:00 比赛') :
      t(CFG.gameTimeText, '19:20 – 约 21:20');
  }
  window.renderFridayTime = renderFridayTime;

  function state(){
    if (!monStatus) return statusFailed ? 'unknown' : 'loading';
    if (Date.now() < Date.parse(monStatus.opensIso)) return 'early';
    if (isAfterCutoffFromIso(monStatus.cutoffIso)) return monStatus.count < monStatus.min ? 'cancelled' : 'closed';
    if (monStatus.count >= monStatus.max) return 'full';
    return monStatus.open === true ? 'open' : 'closed';
  }
  function showResult(node, data){
    node.hidden = !data;
    if (!data) { node.textContent = ''; return; }
    node.className = data.type + 'Text';
    node.textContent = t(data.en,data.cn);
  }
  const focusTopics={
    basics:['Alternate flat forehands and backhands to a stationary partner.','两人定点，交替练习正反手平盘。'],
    advanced:['Bend a forehand around either side of a cone using IO and OI.','用正手 IO 和 OI 从标志碟两侧绕过，传到同一目标。'],
    moving:['Plant on the V-cut and catch the pass in stride.','练习 V 字急转回切，在跑动中迎盘接稳。'],
    stacks:['Work in pairs. One cuts under as the other goes deep.','两名跑位手错开启动，一人回切，一人深切。'],
    defense:['Agree on the force and protect the open side together.','先喊清逼盘方向，再配合封盘人守住开放侧。']
  };
  function renderFocus(counts) {
    const section=el('weeklyFocus');
    // "Any" is exclusive. Neither it nor a private comment identifies a drill.
    if (topics.some(([id])=>id!=='any' && counts[id]>monStatus.count-counts.any)) return;
    const options=topics.filter(([id])=>focusTopics[id]);
    const high=Math.max(...options.map(([id])=>counts[id]));
    const leaders=options.filter(([id])=>counts[id]===high);
    if (!high) return;
    const heading=el('focusHeading');
    heading.textContent=t('Weekly focus','本周训练重点');
    el('focusCount').textContent=leaders.length>1
      ? t('Tied · '+high+' votes each','并列第一 · 各 '+high+' 人')
      : t(high+' of '+monStatus.count+' players',monStatus.count+' 人中有 '+high+' 人选择');
    const list=el('focusDrills');
    // Keep the launching button in place during the periodic status refresh.
    const clips=leaders.map(([id,en,cn])=>
      `<div>
        <strong>${t(en,cn)}</strong>
        <p>${t(...focusTopics[id])}</p>
        <button type="button" data-focus="${id}" aria-haspopup="dialog" aria-label="${t('Watch drill · '+en,'观看动画 · '+cn)}">${t('Watch drill','观看动画')} <span aria-hidden="true">↗</span></button>
      </div>`).join('');
    if (list.innerHTML!==clips) list.innerHTML=clips;
    section.hidden=false;
  }
  function renderTopicResults(afterCutoff){
    el('weeklyFocus').hidden=true;
    el('trainingForm').hidden = afterCutoff;
    el('mCancel').hidden = afterCutoff;
    el('mTopicResults').hidden = !afterCutoff;
    const list = el('mTopicList');
    list.replaceChildren();
    if (!afterCutoff) return;
    const counts = monStatus.topicCounts;
    if (!topics.every(([id]) => Number.isInteger(counts?.[id]) && counts[id] >= 0 && counts[id] <= monStatus.count)) {
      el('mTopicNote').textContent = t('Results are unavailable. Refresh to try again.', '暂时无法获取统计结果，请刷新重试。');
      return;
    }
    // On Monday the public counts cover only the hours from 15:00 to midnight.
    if (Date.now()<Date.parse(monStatus.cutoffIso)+9*3600000) renderFocus(counts);
    el('mTopicNote').textContent = t('Players per topic · Up to 3 choices per player', '按选择人数排序，每人最多可选 3 项。');
    for (const [id,en,cn] of [...topics].sort((a,b) => counts[b[0]] - counts[a[0]])) {
      const row = document.createElement('li');
      const label = document.createElement('span');
      const total = document.createElement('strong');
      label.textContent = t(en,cn);
      total.textContent = t(String(counts[id]),counts[id]+' 人');
      row.style.setProperty('--share', (monStatus.count ? counts[id]*100/monStatus.count : 0)+'%');
      row.append(label,total);
      list.append(row);
    }
  }
  function renderStatus(){
    const current = state();
    const states = {
      unknown:['Unavailable','暂时无法查询'],
      loading:['Checking…','查询中…'],
      early:['Not open yet','尚未开放'],
      open:['Open','报名中'],
      full:['Full','已满员'],
      cancelled:['Cancelled','活动取消'],
      closed:['Closed','已截止']
    };
    el('mState').dataset.state = current;
    el('mState').textContent = t(...states[current]);
    const count = monStatus?.count ?? '—';
    const min = monStatus?.min ?? 10;
    const max = monStatus?.max ?? 20;
    el('mCount').textContent = t(count+' / '+max+' registered', '已报名 '+count+' / '+max+' 人');
    el('mMinimum').textContent = t(min+' needed to play', '至少 '+min+' 人成行');
    el('mFill').parentElement.style.setProperty('--minimum', (min * 100 / max)+'%');
    el('mFill').style.width = Math.min(100, (monStatus?.count || 0) * 100 / max)+'%';
    renderTopicResults(isAfterCutoffFromIso(monStatus?.cutoffIso));
    window.renderTrainingPlan(monStatus);
    const notices = {
      cancelled: [`Fewer than ${min} players signed up. Monday training and the game are cancelled.`, `报名人数不足 ${min} 人，本周一训练和比赛取消。`],
      full: [`All ${max} places are taken. If you can’t attend, please cancel before the deadline.`, `${max} 个名额已满。如无法参加，请在截止前取消报名。`],
      unknown: ['Couldn’t check availability. Refresh the status to sign up.', '暂时无法查询名额，请刷新报名状态后再报名。']
    };
    el('mNotice').hidden = !notices[current];
    el('mNotice').textContent = notices[current] ? t(...notices[current]) : '';
    el('mRetry').hidden = current !== 'unknown';
    el('mSubmit').disabled = !!busy || current !== 'open';
    el('mSubmit').textContent = busy === 'register' ? t('Submitting…','提交中…') :
      current === 'open' ? t('Sign up for Monday','报名周一活动') : t(...states[current]);
    el('mCancelBtn').disabled = !!busy || !['open','full'].includes(current);
    el('mCancelBtn').textContent = busy === 'cancel' ? t('Cancelling…','取消中…') : t('Confirm cancellation','确认取消报名');
    showResult(el('mResult'),result);
    showResult(el('mCancelResult'),cancellation);
    el('mCopy').hidden = !receipt;
  }

  let query = 0;
  async function loadMonday(){
    const token = ++query;
    try {
      const data = await safeGetJson(ENDPOINT+'?action=status&event=monday',{attempts:[30000],cacheBust:true});
      if (token !== query) return;
      if (data?.ok !== true || data.event !== 'monday' || typeof data.open !== 'boolean' ||
          !Number.isInteger(data.count) || data.count < 0 ||
          !Number.isInteger(data.min) || data.min < 1 || data.min > data.max ||
          !Number.isInteger(data.max) || data.max > 20 ||
          !(Date.parse(data.opensIso) < Date.parse(data.cutoffIso))) throw new Error('Invalid Monday status');
      if (monStatus && monStatus.weekKey !== data.weekKey) {
        renderHero();
        roster = null;
        result = cancellation = null;
        receipt = '';
        if (monday && el('mPlayers').open) loadRoster();
      }
      if (monday && el('mPlayers').open && roster && roster.length !== data.count) loadRoster();
      monStatus = data;
      statusFailed = false;
    } catch (_) {
      if (token !== query) return;
      monStatus = null;
      statusFailed = true;
    }
    renderStatus();
  }
  el('mRetry').onclick = loadMonday;
  let rosterStarted = false;
  function renderRoster(){
    const list = el('mList');
    list.replaceChildren();
    for (const player of roster || []) {
      const row = document.createElement('li');
      row.textContent = player.name;
      list.appendChild(row);
    }
    el('mCopyList').disabled = !roster?.length;
    el('mListNotice').textContent = listFailed ? t('Couldn’t load the list. Reopen to try again.','名单加载失败，请重新展开重试。') :
      !roster ? t('Loading…','加载中…') : !roster.length ? t('No players yet.','暂时无人报名。') : '';
  }
  let listQuery = 0;
  async function loadRoster(){
    const token = ++listQuery;
    roster = null;
    listFailed = false;
    renderRoster();
    try {
      const data = await safeGetJson(ENDPOINT+'?action=players&event=monday',{attempts:[30000],cacheBust:true});
      if (token !== listQuery) return;
      if (!data?.ok || data.event !== 'monday' || !Array.isArray(data.players) ||
          data.players.some(p=>typeof p?.name !== 'string' || !p.name.trim())) throw new Error('Invalid roster');
      roster = data.players;
    } catch (_) {
      if (token !== listQuery) return;
      listFailed = true;
    }
    renderRoster();
  }
  el('mPlayers').ontoggle = () => { if (monday && el('mPlayers').open) loadRoster(); };
  el('mCopyList').onclick = async () => {
    if (!roster?.length) return;
    const current = roster;
    const text = current.map((player,i) => (i+1)+'. '+player.name).join('\n');
    const copied = await copyText(text).catch(() => false);
    if (roster !== current) return;
    el('mListNotice').textContent = copied ? t('List copied.','名单已复制。')
      : t('Copy failed. Select the names above to copy manually.','复制失败，请手动选择上方姓名复制。');
  };
  function errorMessage(reply){
    if (reply.uncertain) return {type:'warn',
      en:'Couldn’t confirm this request. Check the Monday player list before trying again.',
      cn:'暂时无法确认操作结果，请先查看周一报名名单，再决定是否重试。'};
    const message = reply.error || '';
    const [en,cn] = /already registered/i.test(message)
      ? ['This name is already registered. Check the player list or use your full name.', '该姓名已报名。请查看名单，如有重名请填写全名。']
      : /full\b/i.test(message) ? ['All places are taken.', '报名已满。']
      : /closed/i.test(message) ? ['Registration is closed.', '当前不在报名时间内。']
      : /not found|mismatch/i.test(message) ? ['Check the name and Monday RegID. The booking may already be cancelled.', '请核对姓名和周一报名编号，该报名也可能已取消。']
      : ['Request not accepted. Check your entries and try again.', '提交未通过，请检查填写内容后重试。'];
    return {type:'bad',en,cn};
  }

  async function sendMonday(payload){
    busy = payload.action;
    const registering = busy === 'register';
    if (registering) {
      result = null;
      receipt = '';
    } else cancellation = null;
    renderStatus();
    try {
      const reply = await postJsonStrict(ENDPOINT, {event:'monday',...payload});
      if (!reply.confirmed) {
        if (registering) result = errorMessage(reply);
        else cancellation = errorMessage(reply);
      } else if (registering) {
        receipt = reply.data.regId;
        el('mCopy').textContent = t('Copy RegID','复制报名编号');
        el('mCancelName').value = payload.name;
        el('mCancelId').value = receipt;
        const saved = storageSet(savedKey, JSON.stringify({name:payload.name,regId:receipt}));
        result = {type:'ok',
          en:'Monday signup confirmed! RegID: '+receipt+(saved ? '. Saved on this device for cancellation.' : '. Keep this ID for cancellation.'),
          cn:'周一报名成功！报名编号为 '+receipt+(saved ? '。编号已保存在本机，可用于取消报名。' : '。请保留此编号以便取消报名。')};
        cancellation = null;
      } else {
        if (receipt === payload.regId || !receipt) {
          receipt = '';
          result = null;
          storageRemove(savedKey);
        }
        el('mCancelForm').reset();
        cancellation = {type:'ok',en:'Monday signup cancelled.',cn:'周一报名已取消。'};
      }
    } finally {
      busy = '';
      renderStatus();
      if (monday) el(registering ? 'mResult' : 'mCancelResult').scrollIntoView({block:'nearest'});
      loadMonday();
      if (monday && el('mPlayers').open) loadRoster();
    }
  }

  el('trainingForm').onsubmit = e => {
    e.preventDefault();
    if (busy || state() !== 'open') { renderStatus(); return; }
    const name = el('mName').value.trim();
    const selected = skills();
    const comment = selected.includes('other') ? el('mComment').value.trim() : '';
    const warn = (id,en,cn) => {
      result = {type:'bad',en,cn};
      renderStatus();
      const target = el(id).querySelector('input') || el(id);
      target.focus();
      target.setCustomValidity(t(en,cn));
      target.reportValidity();
      target.setCustomValidity('');
    };
    if (!name) return warn('mName','Enter your full name.','请填写姓名。');
    if (!level()) return warn('levels','Choose your overall skill level.','请选择综合水平。');
    if (selected.length < 1 || selected.length > 3 || (selected.includes('any') && selected.length > 1)) {
      return warn('topics','Choose 1 to 3 topics, or select “No preference” on its own.','请选择 1 至 3 项，或单独选择“都可以”。');
    }
    if (selected.includes('other') && !comment) return warn('mComment','Describe what you’d like to practice.','请写下想练的内容。');
    storageSet(profileKey, JSON.stringify({name,level:level()}));
    sendMonday({action:'register',name,level:level(),skills:selected,comment});
  };
  el('mCancelForm').onsubmit = e => {
    e.preventDefault();
    if (busy || !['open','full'].includes(state())) { renderStatus(); return; }
    const name = el('mCancelName').value.trim();
    const regId = el('mCancelId').value.trim();
    if (!name || !regId) {
      cancellation = {type:'bad', en:'Enter your name and Monday RegID.',cn:'请填写姓名和周一报名编号。'};
      renderStatus();
      return;
    }
    if (confirm(t('Cancel your Monday signup?','确定取消周一报名吗？'))) sendMonday({action:'cancel',name,regId});
  };
  el('mCopy').onclick = async () => {
    const copied = await copyText(receipt);
    el('mCopy').textContent = copied ? t('Copied','已复制') : t('Copy the ID above manually','请手动复制上方编号');
  };

  function renderLanguage(){
    document.documentElement.lang = zh ? 'zh-Hans' : 'en';
    document.title = t('KAUST Happy Frisbee Signup','KAUST 快乐飞盘报名');
    const lang = el('language').querySelector('span');
    lang.lang = zh ? 'en' : 'zh-Hans';
    lang.textContent = t('中文','English');
    document.querySelector('.eventNav').setAttribute('aria-label',t('Sessions','选择活动'));
    for (const [node,en] of labels) node.textContent = t(en,node.dataset.zh);
    radios.forEach((radio,i) => radio.setAttribute('aria-label',(i+1)+' · '+t(...levels[i])));
    checks.forEach((box,i) => box.nextElementSibling.textContent = t(topics[i][1],topics[i][2]));
    renderHero();
    renderChoices();
    renderStatus();
    renderRoster();
    window.setFridayLanguage(zh);
    window.renderTactics(zh);
  }
  el('language').onclick = () => {
    zh = !zh;
    storageSet('frisbee_language', zh ? 'zh' : 'en');
    renderLanguage();
  };

  function showSession(isMonday){
    monday = isMonday;
    el('mondayPage').hidden = !monday;
    fridayPage.hidden = monday;
    el('mondayTab').setAttribute('aria-pressed',String(monday));
    el('fridayTab').setAttribute('aria-pressed',String(!monday));
    renderHero();
    if (monday) {
      renderStatus();
      loadMonday();
      if (!rosterStarted) {
        rosterStarted = true;
        el('mPlayers').open = true;
      } else if (el('mPlayers').open) loadRoster();
    } else startFriday();
  }
  for (const event of ['monday','friday']){
    el(event+'Tab').onclick = () => {
      selectedEvent = event;
      const url = new URL(location.href);
      url.searchParams.set('event',event);
      url.hash = '';
      if (location.protocol !== 'file:') history.replaceState(null,'',url);
      showSession(event === 'monday');
    };
  }
  renderLanguage();
  showSession(monday);
  setInterval(() => {
    if (document.hidden || busy || submitting) return;
    const nextMonday = showMondayToday();
    if (monday !== nextMonday) return showSession(nextMonday);
    if (monday) {
      renderStatus();
      loadMonday();
    }
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !busy && !submitting) showSession(showMondayToday());
  });
})();
