// Run with Playwright installed, or set FRISBEE_PLAYWRIGHT_PATH to its module directory.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.FRISBEE_PLAYWRIGHT_PATH || 'playwright');
const root = path.join(__dirname, '..');
const savedProfile = {name:'Test Player', gender:'Male', throwing:'3', catch:'3', fitness:'3', experience:'3', preference:'Cutter', practice:'< 3 months'};

async function completeForm(page) {
  await page.locator('#name').fill(savedProfile.name);
  for (const key of ['gender','throwing','catch','fitness','experience']) await page.locator('#'+key).selectOption(savedProfile[key]);
  await page.locator('#pref').selectOption(savedProfile.preference);
  await page.locator('#pd').selectOption(savedProfile.practice);
}

test('signup works in a real browser without Google login', async t => {
  const server = http.createServer((req,res) => {
    const file = req.url.split('?')[0].slice(1) || 'index.html';
    if (!/^[a-z-]+\.(js|css|html|svg)$/.test(file) || !fs.existsSync(path.join(root,file))) return res.writeHead(404).end();
    const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'};
    res.setHeader('Content-Type', types[path.extname(file)]);
    res.end(fs.readFileSync(path.join(root,file)));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({channel:process.env.FRISBEE_BROWSER_CHANNEL || 'msedge', headless:true});
    async function session(options={}) {
      const context = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true});
      const errors = [], posts = [], urls = [];
      const status = {ok:true, event:'friday', open:true, count:4, min:12, max:24, opensIso:'2026-10-14T12:00:00Z',cutoffIso:'2026-10-16T12:00:00Z',...options.friday};
      const monday = {ok:true, event:'monday', open:true, count:6, min:10, max:20, opensIso:'2026-10-10T17:00:00Z', cutoffIso:'2026-10-12T12:00:00Z', ...options.monday};
      const page = await context.newPage();
      page.setDefaultTimeout(6000);
      const time = new Date(options.time || (options.event==='monday' ? '2026-10-11T12:00Z' : '2026-10-15T12:00Z'));
      if (options.movingClock) await page.clock.install({time});
      else await page.clock.setFixedTime(time);
      page.on('pageerror', err => errors.push(err.message));
      await context.route('**/*', async route => {
        const req = route.request(), url = req.url();
        urls.push(url);
        if (url.startsWith(origin + '/api/signup')) {
          let data;
          if (req.method() === 'POST') {
            const body = req.postDataJSON();
            posts.push(body);
            if (options.delayPost) await new Promise(resolve => setTimeout(resolve,100));
            if (options.htmlResponse) return route.fulfill({status:502,contentType:'text/html',body:'<!doctype html><html><div>云端硬盘</div><p>Unable to open file</p></html>'});
            if (options.unconfirmed) return route.fulfill({status:502,json:{ok:false,uncertain:true,error:'The request may have been saved, but confirmation could not be retrieved.'}});
            data = body.action === 'register' ? {ok:true, regId:body.event==='monday'?'MON-TEST':'TEST-123', ...(options.ratingReview ? {ratingReview:{status:options.ratingReview}} : {})} : {ok:true};
          } else {
            const action = new URL(url).searchParams.get('action');
            const selected = new URL(url).searchParams.get('event') === 'monday' ? monday : status;
            data = action === 'status' ? selected : action === 'players' ? {ok:true, players:[]} : {ok:false};
            if (action==='analytics' && selected===status && options.analytics) data=options.analytics;
            if (action==='players' && selected===monday) {
              const players = options.mondayPlayers || [];
              data = {ok:true,event:'monday',weekKey:'2026-10-12',count:players.length,players};
            }
          }
          return route.fulfill({json:data}).catch(() => {});
        }
        if (url.startsWith(origin)) return route.continue();
        if (req.resourceType() === 'script') return route.fulfill({contentType:'text/javascript',body:''});
        return route.fulfill({json:{}});
      });
      if (options.noStorage) await context.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled');}}));
      if (options.delayPost) await context.addInitScript(() => {
        const nativeSetTimeout = window.setTimeout.bind(window);
        window.setTimeout = (fn,ms,...args) => nativeSetTimeout(fn,ms===30000 && document.getElementById("btn")?.textContent === "Submitting…" ? 20 : ms,...args);
      });
      await page.goto(origin+(options.event ? '/?event='+options.event : '/'));
      if (await page.locator('#mondayPage').isVisible()) await page.waitForFunction(() => document.getElementById('mState').dataset.state !== 'loading');
      else await page.waitForFunction(() => document.getElementById('statusPill').textContent !== 'Loading...');
      return {context,page,errors,posts,urls};
    }

    const fridayAnalytics={ok:true,latestWeek:'2026-10-09',latest:{n:14,avg:3,std:0.4,eliteFrac:0},trend:[]};
    await t.test('Friday attendance displays ties, protects names, and expands in both languages without charts',async()=>{
      const names=['Max','Kim <b>Lee</b>','王小明','A'.repeat(80),'Joy','Rae','Sky','Pat','Robin','Sam','Lee','Jo'];
      const attendance=names.map((name,i)=>({name,count:[12,11,11,10,9,8,7,6,5,4,4,1][i]}));
      const h=await session({event:'friday',analytics:{...fridayAnalytics,attendance}});
      try {
        const {page}=h;
        await page.setViewportSize({width:320,height:800});
        await page.locator('#language').click();
        await page.locator('#analyticsDetails > summary').click();
        const board=page.locator('#attendanceCard'), visible=board.locator('tbody tr:visible');
        await visible.first().waitFor();
        assert.equal(await board.locator('h3').innerText(),'参加次数排行榜');
        assert.deepEqual(await board.locator('th').allTextContents(),['名次','球员','参加次数']);
        assert.deepEqual(await visible.locator('td:first-child').allTextContents(),['1','2','2','4','5','6','7','8','9','10','10']);
        assert.deepEqual(await visible.locator('td:nth-child(2)').allTextContents(),names.slice(0,11));
        assert.equal(await board.locator('tbody b').count(),0);
        assert.ok(await page.locator('#latestSummary').isVisible());
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        const button=board.locator('button');
        assert.equal(await button.innerText(),'查看全部 12 人');
        await button.click();
        assert.equal(await visible.count(),12);
        assert.equal(await button.getAttribute('aria-expanded'),'true');
        await page.locator('#language').click();
        assert.equal(await board.locator('h3').innerText(),'Attendance leaderboard');
        assert.equal(await button.innerText(),'Show top 10');
        assert.deepEqual(await visible.locator('td:nth-child(2)').allTextContents(),names);
        assert.deepEqual(await visible.locator('td:last-child').allTextContents(),attendance.map(p=>String(p.count)));
        await button.click();
        assert.equal(await visible.count(),11);
        assert.equal(await button.getAttribute('aria-expanded'),'false');
        const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('frisbee_analytics_cache_v1')));
        assert.equal(saved.data.latest.n,14);
        assert.equal('attendance' in saved.data,false);
        assert.deepEqual(h.errors,[]);
        assert.deepEqual(h.posts,[]);
      } finally {await h.context.close();}
    });

    await t.test('Short, missing or invalid attendance lists leave the other Friday statistics usable',async()=>{
      for (const attendance of [[{name:'Kim',count:1}],undefined,[],[{name:'Lee',count:-1}], [null]]) {
        const h=await session({event:'friday',analytics:{...fridayAnalytics,attendance}});
        try {
          const {page}=h;
          await page.locator('#analyticsDetails > summary').click();
          await page.locator('#latestCard').waitFor();
          assert.match(await page.locator('#latestSummary').innerText(),/Players: 14/);
          assert.equal(await page.locator('#attendanceCard').isVisible(),attendance?.[0]?.count===1);
          assert.equal(await page.locator('#attendanceToggle').isVisible(),false);
          assert.deepEqual(h.errors,[]);
          assert.deepEqual(h.posts,[]);
        } finally {await h.context.close();}
      }
    });

    await t.test('signup, local restore, opt-out, clear and cancellation', async () => {
      const h=await session();
      try {
        assert.equal(await h.page.locator('#googleSignInButton, #profileEmail').count(),0);
        assert.equal(h.urls.some(url=>url.includes('accounts.google.com') || url.includes('script.google.com')),false);
        await completeForm(h.page);
        await h.page.locator('#btn').click();
        await h.page.waitForFunction(()=>document.getElementById('status').textContent.includes('TEST-123'));
        assert.equal(await h.page.locator('#cancelName').inputValue(),savedProfile.name);
        assert.equal(await h.page.locator('#cancelId').inputValue(),'TEST-123');
        assert.equal(await h.page.locator('#name').inputValue(),savedProfile.name);
        assert.equal(h.posts.length,1);
        assert.equal(h.posts[0].action,'register');
        assert.match(await h.page.locator('#profileStatus').textContent(),/Profile saved/);
        await h.page.reload();
        await h.page.waitForFunction(()=>!document.getElementById('btn').disabled);
        assert.equal(await h.page.locator('#name').inputValue(),savedProfile.name);
        assert.equal(await h.page.locator('#throwing').inputValue(),'3');
        await h.page.locator('#saveProfileOpt').uncheck();
        await h.page.reload();
        await h.page.waitForFunction(()=>!document.getElementById('btn').disabled);
        assert.equal(await h.page.locator('#name').inputValue(),'');
        assert.equal(await h.page.locator('#saveProfileOpt').isChecked(),false);
        await h.page.locator('#loadProfileBtn').click();
        assert.equal(await h.page.locator('#name').inputValue(),savedProfile.name);
        await h.page.locator('#clearProfileBtn').click();
        assert.equal(await h.page.evaluate(()=>localStorage.getItem('frisbee_profile_auto_v2')),null);
        await h.page.locator('#cancelOpenBtn').click();
        h.page.on('dialog',dialog=>dialog.accept());
        await h.page.locator('#cancelBtn').click();
        await h.page.waitForFunction(()=>document.getElementById('cancelStatus').textContent.includes('Cancelled'));
        assert.equal(h.posts[1].action,'cancel');
        assert.equal(h.posts[1].regId,'TEST-123');
        assert.equal(await h.page.locator('#cancelId').inputValue(),'');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('storage blocked: successful registration and RegID remain usable', async () => {
      const h=await session({noStorage:true});
      try {
        await completeForm(h.page);
        await h.page.locator('#btn').click();
        await h.page.waitForFunction(()=>document.getElementById('status').textContent.includes('TEST-123'));
        assert.match(await h.page.locator('#profileStatus').textContent(),/could not save/);
        await h.page.evaluate(() => Object.defineProperty(navigator,'clipboard',{
          configurable:true, value:{writeText:async text => {window.copiedRegId = text;}}
        }));
        await h.page.locator('#copyRegBtn').click();
        assert.equal(await h.page.evaluate(()=>window.copiedRegId),'TEST-123');
        assert.equal(await h.page.locator('#cancelId').inputValue(),'TEST-123');
        assert.equal(await h.page.locator('#name').inputValue(),savedProfile.name);
        assert.equal(await h.page.locator('#btn').isDisabled(),false);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('real fetch abort recovers without duplicate POST or raw AbortError', async () => {
      const h=await session({delayPost:true});
      try {
        await completeForm(h.page);
        await h.page.locator('#btn').click();
        await h.page.waitForFunction(()=>document.getElementById('status').textContent.includes('Confirmation timed out'));
        assert.equal(await h.page.locator('#btn').isDisabled(),false);
        assert.equal(await h.page.locator('#overlay').isVisible(),false);
        assert.equal(await h.page.locator('#scrollHint').isVisible(),false);
        assert.equal(h.posts.length,1);
        assert.equal(await h.page.locator('#cancelId').inputValue(),'');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    for (const failure of ['htmlResponse','unconfirmed']) {
      await t.test(failure + ': profile is saved/restored without claiming success or repeating signup', async () => {
        const h=await session({[failure]:true});
        try {
          await completeForm(h.page);
          await h.page.locator('#btn').click();
          await h.page.waitForFunction(()=>document.getElementById('status').classList.contains('warnText'));
          const message=await h.page.locator('#status').textContent();
          assert.doesNotMatch(message,/云端硬盘|Submitted!/);
          assert.match(await h.page.locator('#profileStatus').textContent(),/Profile saved/);
          assert.equal(h.posts.length,1);
          assert.equal(await h.page.locator('#cancelId').inputValue(),'');
          await h.page.reload();
          await h.page.waitForFunction(()=>!document.getElementById('btn').disabled);
          assert.equal(await h.page.locator('#name').inputValue(),savedProfile.name);
          assert.equal(await h.page.locator('#throwing').inputValue(),'3');
          assert.equal(h.posts.length,1);
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      });
    }

    for (const reviewStatus of ['pending','insufficient_history','unavailable']) {
      await t.test('rating review ' + reviewStatus + ' preserves signup success, profile and cancellation receipt', async () => {
        const h=await session({ratingReview:reviewStatus});
        try {
          await completeForm(h.page);
          await h.page.locator('#btn').click();
          await h.page.waitForFunction(()=>document.getElementById('status').textContent.includes('TEST-123'));
          const note=h.page.locator('#status .ratingReviewNote');
          assert.equal(await note.count(),1);
          const message=await note.textContent();
          assert.match(message, reviewStatus==='pending' ? /organizer.*review/i : reviewStatus==='unavailable' ? /could not be completed/i : /not enough recent history/i);
          assert.match(await h.page.locator('#status').getAttribute('class'),/okText/);
          assert.equal(await h.page.locator('#cancelId').inputValue(),'TEST-123');
          assert.equal(await h.page.locator('#throwing').inputValue(),'3');
          assert.equal(await h.page.locator('#btn').isDisabled(),false);
          assert.equal(h.posts.length,1);
          const profile=await h.page.evaluate(()=>JSON.parse(localStorage.getItem('frisbee_profile_auto_v2')));
          assert.equal(profile.throwing,'3');
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      });
    }

    await t.test('Monday automatically shows names, copies only the numbered list and handles clipboard failure', async () => {
      const h=await session({event:'monday',monday:{count:2},mondayPlayers:[{name:'Alex',level:3},{name:'王 小明',regId:'private'}]});
      try {
        const {page}=h;
        const copy=page.locator('#mCopyList');
        await page.locator('#mList li').first().waitFor();
        assert.deepEqual(await page.locator('#mList li').allTextContents(),['Alex','王 小明']);
        assert.equal(h.urls.filter(url=>url.includes('action=players&event=monday')).length,1);
        assert.equal(await copy.innerText(),'Copy list');
        await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.listCopy=text;}}}));
        await copy.click();
        assert.equal(await page.evaluate(()=>window.listCopy),'1. Alex\n2. 王 小明');
        assert.equal(await page.locator('#mListNotice').textContent(),'List copied.');
        await page.locator('#language').click();
        assert.equal(await copy.innerText(),'复制名单');
        await page.evaluate(()=>{
          navigator.clipboard.writeText=async()=>{throw Error('denied');};
          document.execCommand=()=>false;
        });
        await copy.click();
        assert.match(await page.locator('#mListNotice').textContent(),/复制失败/);
        await page.locator('#mPlayers summary').click();
        await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
        assert.equal(await copy.isVisible(),false);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Friday does not fetch the Monday list and empty or invalid lists cannot be copied', async () => {
      for (const players of [[],[{name:null}]]) {
        const h=await session({monday:{count:players.length},mondayPlayers:players});
        try {
          assert.equal(h.urls.some(url=>url.includes('action=players&event=monday')),false);
          await h.page.locator('#mondayTab').click();
          const notice=h.page.locator('#mListNotice');
          await notice.filter({hasText:players.length?'Couldn’t load':'No players yet'}).waitFor();
          assert.equal(await h.page.locator('#mCopyList').isDisabled(),true);
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      }
    });

    await t.test('Monday protects the skill limit, translates in place and keeps a separate receipt', async () => {
      const h=await session({event:'monday'});
      const {page}=h;
      try {
        assert.equal(await page.locator('html').getAttribute('lang'),'en');
        assert.equal(await page.locator('#form').isVisible(),false);
        assert.equal(await page.locator('#topics input').count(),7);
        await page.locator('#mName').fill('Test Player');
        await page.locator('#levels label').nth(3).click();
        await page.locator('#mSubmit').click();
        assert.match(await page.locator('#mResult').textContent(),/Choose/);
        await page.locator('#topics [value=other]').check();
        await page.locator('#mSubmit').click();
        assert.equal(h.posts.length,0);
        await page.locator('#mComment').fill('Break throws');
        await page.locator('#topics [value=advanced]').check();
        await page.locator('#topics [value=defense]').check();
        assert.equal(await page.locator('#topics [value=moving]').isDisabled(),true);
        await page.locator('#language').click();
        assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
        assert.equal(await page.locator('#mComment').inputValue(),'Break throws');
        assert.match(await page.locator('#levelDescription').textContent(),/熟练/);
        await page.locator('#mSubmit').click();
        await page.locator('#mResult.okText').waitFor();
        assert.match(await page.locator('#mResult').textContent(),/报名成功.*MON-TEST/);
        assert.deepEqual(h.posts,[{action:'register',name:'Test Player',event:'monday',level:'4',skills:['advanced','defense','other'],comment:'Break throws'}]);
        await page.reload();
        assert.equal(await page.locator('#language').innerText(),'English');
        assert.equal(await page.locator('#mName').inputValue(),'Test Player');
        assert.equal(await page.locator('#mCancelId').inputValue(),'MON-TEST');
        assert.equal(await page.locator('#cancelId').inputValue(),'');
        assert.equal(await page.locator('#name').inputValue(),'');
        await page.locator('#topics [value=any]').check();
        assert.equal(await page.locator('#topics [value=other]').isDisabled(),true);
        await page.locator('#mCancel summary').click();
        page.once('dialog',d=>d.accept());
        await page.locator('#mCancelBtn').click();
        await page.locator('#mCancelResult.okText').waitFor();
        assert.deepEqual(h.posts[1], {action:'cancel',event:'monday',name:'Test Player',regId:'MON-TEST'});
        assert.equal(await page.locator('#mCancelId').inputValue(),'');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Friday shows one game summary and a bilingual signup progress bar', async () => {
      const h=await session({event:'friday',friday:{count:10}});
      try {
        const {page}=h;
        const hero=page.locator('#fridayTimes');
        assert.match(await hero.innerText(),/19:20 – approx\. 21:20/);
        assert.match(await hero.innerText(),/5v5 or 7v7 with substitutes/);
        assert.equal(await page.getByRole('link',{name:/KAUST Stadiums/}).count(),1);
        assert.doesNotMatch(await page.locator('#fridayPage').innerText(),/5v5|7v7|7-10PM|19:20/);
        assert.equal(await page.locator('#countPill').textContent(),'10 / 24 registered');
        assert.equal(await page.locator('#fridayMinimum').textContent(),'12 needed to play');
        const [fill,tick]=await page.locator('#fridayCapacity').evaluate(bar=>[
          bar.firstElementChild.offsetWidth/bar.clientWidth,
          parseFloat(getComputedStyle(bar,'::after').left)/bar.clientWidth
        ]);
        assert.ok(Math.abs(fill-10/24)<.005 && Math.abs(tick-12/24)<.005);
        await page.locator('#language').click();
        assert.match(await hero.innerText(),/19:20 – 约 21:20/);
        assert.match(await hero.innerText(),/5 对 5 或 7 对 7，含替补/);
        assert.equal(await page.locator('#fridayMinimum').textContent(),'至少 12 人成行');
        assert.match(await page.locator('#teamsSection .hint').textContent(),/12–23 人分为 2 队，满 24 人分为 4 队/);
        assert.match(await page.locator('#fridayPage .signWindow').innerText(),/周三 15:00 至周五 15:00/);
        await page.evaluate(()=>{ airQualityPolicy.mode='modified'; applyAirQualityPolicy(); });
        assert.match(await hero.innerText(),/20:00 传盘 · 20:30 – 22:00 比赛/);
        await page.evaluate(()=>{ airQualityPolicy.mode='cancelled'; applyAirQualityPolicy(); });
        assert.equal(await hero.innerText(),'比赛取消');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Friday language switch preserves form values and translates live status and receipt', async () => {
      const h=await session();
      try {
        const {page}=h;
        await completeForm(page);
        await page.locator('#language').click();
        assert.match(await page.locator('#countPill').textContent(),/已报名 4 \/ 24 人/);
        assert.match(await page.locator('#throwing option:checked').textContent(),/正手/);
        assert.equal(await page.locator('#throwing').inputValue(),'3');
        assert.equal(await page.locator('#name').inputValue(),savedProfile.name);
        await page.locator('#btn').click();
        await page.locator('#status.okText').waitFor();
        assert.match(await page.locator('#status').textContent(),/报名.*TEST-123/);
        await page.locator('#language').click();
        assert.match(await page.locator('#status').textContent(),/Submitted!.*TEST-123/);
        assert.equal(await page.locator('#gender').inputValue(),'Male');
        await page.locator('#mondayTab').click();
        assert.equal(await page.locator('#mCancelId').inputValue(),'');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Monday requires a valid receipt, preserves profile on HTML and never retries a write', async () => {
      const h=await session({event:'monday',htmlResponse:true});
      try {
        const {page}=h;
        await page.locator('#mName').fill('Test Player');
        await page.locator('#levels label').first().click();
        await page.locator('#topics [value=any]').check();
        await page.locator('#mSubmit').click();
        await page.locator('#mResult.warnText').waitFor();
        assert.match(await page.locator('#mResult').textContent(),/Check the Monday player list/);
        assert.equal(await page.locator('#mCancelId').inputValue(),'');
        await page.reload();
        assert.equal(await page.locator('#mName').inputValue(),'Test Player');
        assert.equal(h.posts.length,1);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('The homepage follows Jeddah dates and keeps each session visible past its cutoff', async () => {
      const h=await session({time:'2026-10-10T16:59:00Z',movingClock:true});
      try {
        const {page}=h;
        const check=async (event)=>{
          assert.equal(await page.locator('#'+event+'Tab').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#'+event+'Page').isVisible(),true);
          const link=page.locator('#sessionLocation');
          assert.equal(await link.getAttribute('href'),event==='monday'
            ?'https://maps.app.goo.gl/pMdgNQmvps1X4VCE9':'https://maps.app.goo.gl/EMWe4tmD6z9rHBqU7');
          if (event==='monday') assert.equal(await link.textContent(),'Pitch 4');
        };
        await check('monday');
        await page.clock.fastForward(60000); // Sat 20:00
        await check('monday');
        await page.locator('#language').click();
        await check('monday');
        await page.clock.fastForward(43*3600000); // Mon 15:00
        await check('monday');
        await page.clock.fastForward(9*3600000-60000); // Mon 23:59
        await check('monday');
        await page.clock.fastForward(60000); // Tue 00:00
        await check('monday');
        await page.clock.fastForward(24*3600000-60000); // Tue 23:59
        await check('monday');
        await page.clock.fastForward(60000); // Wed 00:00
        await check('friday');
        assert.equal(await page.locator('#sessionLocation').textContent(),'KAUST 运动场');
        await page.clock.fastForward(15*3600000); // Wed 15:00
        await check('friday');
        await page.clock.fastForward(48*3600000); // Fri 15:00
        await check('friday');
        await page.clock.fastForward(9*3600000-60000);
        await check('friday');
        await page.clock.fastForward(60000); // Sat 00:00
        await check('monday');
        assert.equal(h.posts.length,0);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Resuming recalculates the default but respects manual and linked sessions', async () => {
      const h=await session({time:'2026-10-11T08:00Z'});
      try {
        const {page}=h;
        const resume=()=>page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
        assert.equal(await page.locator('#mondayPage').isVisible(),true);
        await page.clock.setFixedTime(new Date('2026-10-14T12:00Z'));
        await resume();
        assert.equal(await page.locator('#fridayPage').isVisible(),true);
        await page.locator('#mondayTab').click();
        await resume();
        assert.equal(await page.locator('#mondayPage').isVisible(),true);
        await page.reload();
        assert.equal(await page.locator('#sessionLocation').textContent(),'Pitch 4');
        await page.clock.setFixedTime(new Date('2026-10-10T17:00Z'));
        await page.goto(origin+'/?event=friday');
        await resume();
        assert.equal(await page.locator('#fridayPage').isVisible(),true);
        assert.equal(await page.locator('#sessionLocation').textContent(),'KAUST Stadiums');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Registration windows, minimums and capacity are independent of local timezone', async () => {
      for (const [time,count,expected] of [
        ['2026-10-10T16:59Z',0,'early'],['2026-10-10T17:00Z',0,'open'],
        ['2026-10-12T11:58Z',19,'open'],['2026-10-12T11:59Z',20,'full'],
        ['2026-10-12T12:00Z',9,'cancelled'],['2026-10-12T12:00Z',10,'closed']
      ]) {
        const h=await session({event:'monday',time,monday:{count}});
        try {
          assert.equal(await h.page.locator('#mState').getAttribute('data-state'),expected);
          assert.equal(await h.page.locator('#mSubmit').isEnabled(),expected==='open');
          assert.equal(await h.page.locator('#mCancelBtn').isEnabled(),['open','full'].includes(expected));
          assert.equal(await h.page.locator('#tactics').isVisible(),true);
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      }
      for (const [time,count,expected] of [
        ['2026-10-14T11:59Z',0,'NOT OPEN YET'],['2026-10-14T12:00Z',0,'OPEN'],
        ['2026-10-16T11:59Z',24,'FULL'],['2026-10-16T12:00Z',11,'CANCELLED'],['2026-10-16T12:00Z',12,'CLOSED']
      ]) {
        const h=await session({event:'friday',time,friday:{count}});
        try {
          assert.equal(await h.page.locator('#statusPill').textContent(),expected);
          assert.equal(await h.page.locator('#btn').isEnabled(),expected==='OPEN');
          assert.equal(h.urls.some(url=>url.includes('action=teams')), expected==='CLOSED');
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      }
    });

    await t.test('The previous backend limits remain usable during the rollout', async()=>{
      const h=await session({event:'monday',monday:{min:12,max:18},friday:{min:14}});
      try {
        const {page}=h;
        assert.equal(await page.locator('#mSubmit').isEnabled(),true);
        assert.equal(await page.locator('#mCount').textContent(),'6 / 18 registered');
        assert.equal(await page.locator('#mMinimum').textContent(),'12 needed to play');
        await page.locator('#fridayTab').click();
        await page.getByText('14 needed to play',{exact:true}).waitFor();
        assert.equal(await page.locator('#twoTeamRange').textContent(),'14–23');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Monday shows bilingual topic totals only after cutoff, even below the minimum', async()=>{
      const topicCounts={basics:1,advanced:0,moving:4,stacks:2,defense:1,other:1,any:1};
      const h=await session({event:'monday',time:'2026-10-12T11:59Z',movingClock:true,monday:{topicCounts}});
      try {
        const {page}=h;
        assert.equal(await page.locator('#mTopicResults').isVisible(),false);
        assert.equal(await page.locator('#mCount').textContent(),'6 / 20 registered');
        assert.equal(await page.locator('#mMinimum').textContent(),'10 needed to play');
        await page.clock.fastForward(60000);
        await page.locator('#mTopicResults').waitFor();
        assert.equal(await page.locator('#trainingForm').isVisible(),false);
        assert.equal(await page.locator('#mTopicList li').count(),7);
        assert.equal(await page.locator('#trainingPlan').isVisible(),false);
        assert.match(await page.locator('#mTopicList li').first().innerText(),/Throwing and catching on the move\s*4/);
        assert.equal(await page.locator('#mPlayers').isVisible(),true);
        await page.locator('#language').click();
        assert.match(await page.locator('#mTopicList li').first().innerText(),/动态传接盘\s*4/);
        assert.match(await page.locator('#mTopicList').innerText(),/进阶传盘.*\s*0/);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Monday signup stays closed on invalid status and is still usable without storage', async () => {
      for (const monday of [{event:'friday'},{opensIso:'bad date'},{count:-1},{min:0},{min:21},{max:0},{max:21},{cutoffIso:'bad date'},{open:'false'}]) {
        const h=await session({event:'monday',monday});
        try {
          assert.equal(await h.page.locator('#mSubmit').isDisabled(),true);
          assert.equal(await h.page.locator('#mRetry').isVisible(),true);
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      }
      const h=await session({event:'monday',noStorage:true});
      try {
        await h.page.locator('#mName').fill('Test');
        await h.page.locator('#levels label').first().click();
        await h.page.locator('#topics [value=any]').check();
        await h.page.locator('#mSubmit').click();
        await h.page.locator('#mResult.okText').waitFor();
        assert.match(await h.page.locator('#mResult').textContent(),/Keep this ID/);
        assert.equal(await h.page.locator('#mCancelId').inputValue(),'MON-TEST');
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('A page left open past the deadline blocks writes even before the next refresh', async () => {
      for (const event of ['monday','friday']) {
        const h=await session({event});
        try {
          const {page}=h;
          if (event==='monday'){
            await page.locator('#mName').fill('Test');
            await page.locator('#levels label').first().click();
            await page.locator('#topics [value=any]').check();
          } else await completeForm(page);
          await page.clock.setFixedTime(new Date(event==='monday'?'2026-10-12T12:00Z':'2026-10-16T12:00Z'));
          await page.locator(event==='monday'?'#trainingForm':'#form').evaluate(node=>node.requestSubmit());
          assert.equal(h.posts.length,0);
          assert.equal(await page.locator(event==='monday'?'#mSubmit':'#btn').isDisabled(),true);
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      }
    });

    await t.test('Eight plays with stepping, speed, flow and all isolation finishes', async () => {
      const h=await session({event:'monday'});
      try {
        const {page}=h;
        await page.locator('#tactics').scrollIntoViewIfNeeded();
        await page.locator('#playRestart').click();
        await page.locator('#tactics select').selectOption('0.5');
        for (let i=0;i<8;i++){
          if([0,4,7].includes(i)) await page.locator('[data-group]').nth([0,4,7].indexOf(i)).click();
          await page.locator('[data-play="'+i+'"]').click();
          assert.equal(await page.locator('#tactics .playField').count(),1);
          assert.equal(await page.locator('#tactics [id^=player] circle:first-child').count(),[2,2,2,2,3,2,2,5][i]);
          await page.locator('#playNext').click();
          await page.locator('#playPrev').click();
          if (i===7) {
            await page.locator('[data-direction="1"]').click();
            await page.locator('#playNext').click();
            assert.equal(await page.locator('#playerC1').getAttribute('transform'),'translate(421 160)');
            assert.equal(await page.locator('#playerC2').getAttribute('transform'),'translate(79 106)');
          }
          if ([1,4,5,6,7].includes(i)) {
            const routes=new Set();
            for (const choice of await page.locator('[data-choice]').all()){
              await choice.click();
              await page.locator('[data-step]').last().click();
              assert.ok(await page.locator('#playMessage').textContent());
              routes.add(await page.locator('#playRoutes path').last().getAttribute('d'));
            }
            assert.equal(routes.size,[1,7].includes(i)?3:2);
            if (i===5) assert.equal(await page.locator('.playChances [role=group]').last().locator('button').count(),1);
          }
        }
        await page.locator('#language').click();
        assert.equal(await page.locator('#tactics select').inputValue(),'0.5');
        assert.match(await page.locator('#playHeading').textContent(),/进攻/);
        await page.locator('#tactics summary').click();
        assert.match(await page.locator('#tactics dl').innerText(),/Huck/);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('All plays mirror the force, flights and catches without resetting the play', async () => {
      const h=await session({event:'monday'});
      try {
        const {page}=h;
        await page.locator('#playRestart').click();
        const frames=await page.evaluate(()=>{
          const find=s=>document.querySelector(s);
          const click=s=>find(s).click();
          const point=node=>{
            const {e,f}=node.transform.baseVal.getItem(0).matrix;
            return [e,f];
          };
          const frame=()=>({
            pieces:[...document.querySelectorAll('.playField [transform]')].map(point),
            routes:[...document.querySelectorAll('#playRoutes path')].map(path=>{
              const {x,y}=path.getPointAtLength(path.getTotalLength()/2);
              return [x,y];
            }),
            step:find('[data-step][aria-current=step]').dataset.step,
            choice:find('[data-choice][aria-pressed=true]')?.textContent,
            direction:find('[data-direction][aria-pressed=true]')?.dataset.direction
          });
          const result=[];
          for (let play=0;play<8;play++) {
            if (play===4 || play===7) click('[data-group="'+(play===4?1:2)+'"]');
            click('[data-play="'+play+'"]');
            const options=document.querySelectorAll('[data-choice]').length;
            for (let i=0;i<(options||1);i++){
              if (options) click('[data-choice="'+i+'"]');
              click('#playRestart');
              const initial=['H','disc',...(find('#playerS') ? ['S'] : [])].map(id=>point(find('#player'+id)));
              const marker=point(find('#playMarker'));
              const plate=find('#playMarker');
              if (plate.width.baseVal.value<3*plate.height.baseVal.value || plate.transform.baseVal.getItem(1).angle>=0) throw Error('marker');
              const cutter=find('#playerC') && point(find('#playerC'));
              const run=find('#playRoutes path');
              const {x,y}=run.getPointAtLength(run.getTotalLength());
              click('#playNext');
              const fake=['S','C','disc'].map(id=>find('#player'+id) && point(find('#player'+id)));
              while (!find('#playNext').disabled) click('#playNext');
              const receiver=point(find(play===5 || play===6 || (play===4 && i===1) ? '#playerC' : play===7 && !i ? '#playerC3' : '#playerS'));
              const disc=point(find('#playerdisc'));
              const pass=find('#playRoutes path:last-child');
              const release=pass.getPointAtLength(0).x;
              // Check the disc's clearance in the diagonal marker's own coordinates.
              const local=plate.getCTM().inverse().multiply(pass.getCTM());
              const box=plate.getBBox();
              for (let d=0;d<pass.getTotalLength();d+=3) {
                const {x,y}=pass.getPointAtLength(d).matrixTransform(local);
                const gap=Math.hypot(Math.max(0,Math.abs(x)-box.width/2),Math.max(0,Math.abs(y)-box.height/2));
                if (gap<10) throw Error('Throw hits marker in play '+play+', choice '+i);
              }
              const right=frame();
              click('[data-force="1"]');
              const left=frame();
              if(find('#playMarker').transform.baseVal.getItem(1).angle<=0) throw Error('mirror marker');
              click('[data-force="0"]');
              result.push({play,i,initial,marker,cutter,fake,release,turn:[x,y],receiver,disc,right,left,restored:frame()});
            }
          }
          return result;
        });
        for (const {play,i,initial:[[hx,hy],[dx],[sx]=[]],marker:[mx,my],cutter,fake,release,turn:[tx,ty],receiver:[x,y],disc,right,left,restored} of frames){
          assert.ok(dx>hx && hx>300 && mx<hx && my<hy);
          assert.deepEqual(right,restored);
          assert.equal(right.step,left.step);
          const mirrored=left.pieces.concat(left.routes);
          right.pieces.concat(right.routes).forEach(([x,y],j)=>{
            assert.ok(Math.abs(x+mirrored[j][0]-500)<0.01 && Math.abs(y-mirrored[j][1])<0.01);
          });
          if ([1,4,5,6].includes(play)) {
            const forehand=i!==1 || play===6;
            assert.equal(release>hx,forehand);
            assert.equal(right.choice,forehand?'Forehand OI':'Backhand OI');
            assert.equal(left.choice,forehand?'Backhand OI':'Forehand OI');
            if (i) assert.deepEqual(fake[2],[hx-19,hy]);
            else assert.ok(x>hx && disc[0]>x);
          }
          if (play===1 && i) {
            const [ax,ay]=fake[0];
            assert.ok(Math.abs(Math.atan2(ax-hx,hy-ay)*180/Math.PI-10)<0.5);
            assert.ok(disc[0]<x && 500-disc[0]>=243 && 500-disc[0]<=303 && disc[1]<=127);
          }
          if (play===4) {
            assert.deepEqual(cutter,[250,76]);
            assert.deepEqual(fake[1],cutter);
            if (i) {
              const [midX,midY]=right.routes[2];
              assert.ok(Math.abs(midX-(cutter[0]+sx)/2)<.01 && Math.abs(midY-(cutter[1]+hy)/2)<.01);
              assert.equal(right.step,'2'); // The fill and catch finish together on step 3.
              assert.equal(right.routes.length,4); // Two handler runs, one cutter run, one throw.
              assert.deepEqual([x,y],[sx,hy]);
              assert.ok(disc[0]<x && disc[1]>y && Math.hypot(disc[0]-x,disc[1]-y)<24);
            }
          }
          if (play===5 && i) assert.ok(disc[0]<x && x<hx && y===fake[1][1]);
          if (play===6 && i) assert.ok(disc[1]<y && y<72 && x>hx);
          if (play===2 || play===3) assert.ok(ty<hy && (tx-sx)===hy-ty);
          if (play===2) assert.ok(y>hy && tx-x===y-ty);
          if (play===3 || (play===7 && i===2)) assert.deepEqual([x,y],[hx,hy+50]);
          if (play===7) assert.notEqual(right.direction,left.direction);
        }
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('End zone OI throws lead each numbered cutter on either force and first cut', async () => {
      const h=await session({event:'monday'});
      try {
        const {page}=h;
        await page.locator('#playRestart').click();
        await page.locator('[data-group="2"]').click();
        const passes=await page.evaluate(()=>{
          const find=s=>document.querySelector(s);
          const select=(key,i)=>find('[data-'+key+'="'+i+'"]').click();
          const records=[];
          for (const force of [0,1]) for (const direction of [0,1]) for (const i of [0,1,2]){
            select('force',force);
            select('direction',direction);
            select('receiver',i);
            while (!find('#playNext').disabled) find('#playNext').click();
            const pass=find('#playRoutes path:last-child');
            const {x,y}=pass.getPointAtLength(pass.getTotalLength());
            const hand=find('[data-receiver][aria-pressed=true]').textContent;
            const cutter=find('#playerC'+(i+1)).transform.baseVal.getItem(0).matrix;
            records.push({force,direction,i,x,y,hand,cx:cutter.e,cy:cutter.f,from:pass.getPointAtLength(0).x,d:pass.getAttribute('d')});
          }
          return records;
        });
        for (const {force,direction,i,x,y,hand,cx,cy,from,d} of passes) {
          const right=i===2 ? !!force : i!==direction;
          assert.equal(from>(force?140:360),right);
          assert.equal(hand,(i+1)+' · '+(right?'Forehand':'Backhand')+' OI');
          assert.match(d,/Q/);
          assert.ok(y<209 && Math.hypot(x-cx,y-cy)<26);
          assert.ok(i===2 ? y>cy : right ? x>cx : x<cx);
        }
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Team boards mirror every formation, keep the disc with the receiver and fit mobile screens', async()=>{
      const h=await session({event:'monday'});
      try {
        const {page}=h;
        await page.setViewportSize({width:320,height:720});
        const runs=await page.evaluate(()=>{
          const board=document.querySelector('#tactics');
          const find=s=>board.querySelector(s);
          const all=s=>[...board.querySelectorAll(s)];
          const select=(key,value)=>find('[data-'+key+'="'+value+'"]').click();
          const point=node=>{
            const {e,f}=node.transform.baseVal.getItem(0).matrix;
            return [e,f];
          };
          const positions=()=>Object.fromEntries(all('.playField [id^="player"][transform],#playMarker')
            .map(node=>[node.id.replace(/^player/,''),point(node)]));
          const labels=patterns=>patterns.map(pattern=>{
            const text=all('.playField text').find(node=>pattern.test(node.textContent));
            if (!text) throw Error('Missing field label '+pattern);
            const box=text.getBoundingClientRect(), field=find('.playField').getBoundingClientRect();
            return (box.x+box.width/2-field.x)/field.width;
          });
          const step=()=>Number(find('[data-step][aria-current="step"]').dataset.step);
          const fits=()=>board.scrollWidth<=board.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1;
          const runs=[];
          const zoneCases=['swing','dump','deep3','deep1','middle','wing','break'];
          select('group',2);
          select('direction',1); // Isolation's left/right choice must not flip the stack.
          select('group',3);
          if (!find('[data-size="5"][aria-pressed="true"]')) throw Error('Expected 5v5 by default');
          for (const play of [8,9,10,11]) {
            if (play===10) {
              select('board',1);
              if (all('[data-play]').length!==2) throw Error('Expected person and zone defense');
            }
            select('play',play);
            for (const size of play===11 ? [7] : [5,7]) {
              if (play!==11) select('size',size);
              else {
                if (find('[data-size="5"]:enabled,[data-choice]')) throw Error('Zone must stay 7v7');
                if (!find('#zoneAuto[aria-pressed="true"]')) throw Error('Zone should cycle by default');
                find('#zoneAuto').click();
                if (!find('#zoneAuto[aria-pressed="false"]')) throw Error('Cannot pause zone cycling');
                find('#zoneAuto').click();
                if (!find('#zoneAuto[aria-pressed="true"]')) throw Error('Cannot resume zone cycling');
              }
              for (const choice of play===11 ? zoneCases : [0,1]) {
                if (play!==11) select('choice',choice);
                else {
                  const menu=find('#zoneCase');
                  menu.value=choice;
                  menu.dispatchEvent(new Event('change',{bubbles:true}));
                  if (!find('#zoneAuto[aria-pressed="false"]') || find('#zoneCase').value!==choice) {
                    throw Error('Cannot pin zone case '+choice);
                  }
                }
                find('#playRestart').click();
                const start=positions(), frames=[];
                const count=all('[data-step]').length;
                if (count>1) { find('#playNext').click(); find('#playPrev').click(); } // Seek to end of step 1.
                for (let i=0;i<count;i++) {
                  if (i) find('#playNext').click();
                  const right=positions();
                  const path=find('#playRoutes path[marker-end*="passTip"]');
                  const end=path?.getPointAtLength(path.getTotalLength());
                  const pass=path && {end:[end.x,end.y],curve:path.getAttribute('d').includes('Q'),
                    blocked:!!find('#blockImpact[opacity="1"]')};
                  for (const path of all('#playRoutes path:not([marker-end*="passTip"])')) {
                    if (!/^M[-.\d,\s]+(?:L[-.\d,\s]+)+$/.test(path.getAttribute('d'))) {
                      throw Error('Expected straight running lanes in play '+play+' step '+i);
                    }
                  }
                  const hasPlant=all('#playRoutes path[marker-end*="runTip"]').some(p=>p.getAttribute('d').split('L').length===3);
                  const pair=find('#playRoutes polygon')
                    ? all('.focusRing[opacity="1"]').map(r=>r.parentNode.id.slice(6)).sort() : [];
                  if (play===10 && !pass && Math.hypot(right.disc[0]-right.H1[0],right.disc[1]-right.H1[1])<26) {
                    const labels=all('[id^="playerD"] text').map(node=>node.textContent);
                    if (new Set(labels).size!==size-1 || labels.includes('H1')) throw Error('Incorrect defensive matchup');
                    for (const id of labels) {
                      const x=right['D'+id][0];
                      if (id==='H3' ? !(right.H1[0]<x && x<right.H3[0]) : x<=right[id][0]) {
                        throw Error('Defender on wrong side of '+id);
                      }
                    }
                    if (right.playMarker[0]>=right.H1[0]) throw Error('Marker on open side');
                  }
                  select('force',1);
                  const left=positions();
                  if (step()!==i) throw Error('Force switch lost step in play '+play);
                  select('force',0);
                  frames.push({right,left,pass,pair,hasPlant});
                }
                const en=labels([/break side/i,/end zone/i,/open side/i]), enFits=fits();
                select('force',1);
                document.querySelector('#language').click();
                const zh=labels([/开放侧/,/得分区/,/破防侧/]), zhFits=fits();
                if (play===11 && find('#zoneCase').value!==choice) throw Error('Lost pinned case '+choice);
                if (step()!==count-1) throw Error('Language switch lost step in play '+play);
                document.querySelector('#language').click();
                select('force',0);
                runs.push({play,size,choice,start,frames,en,zh,fits:enFits&&zhFits});
              }
            }
          }
          select('board',0);
          return runs;
        });
        assert.equal(runs.length,19);
        for (const {play,size,choice,start,frames,en,zh,fits} of runs) {
          const label='play '+play+', '+size+'v'+size+', choice '+choice;
          const ids=Object.keys(start);
          const cutters=ids.filter(id=>id.startsWith('C'));
          const handlers=ids.filter(id=>id.startsWith('H'));
          assert.equal(cutters.length,size===5?3:4,label);
          assert.equal(handlers.length,size-cutters.length,label);
          if (play>=10) {
            assert.ok(start.playMarker,label);
            assert.equal(ids.filter(id=>id.startsWith('D')).length+1,size,label);
          }
          assert.ok(fits,label+' width');
          assert.ok(frames.length,label+' steps');
          for (const [left,center,right] of [en,zh]) assert.ok(left<.35 && Math.abs(center-.5)<.08 && right>.65,label);
          for (const {right,left} of frames) for (const id of ids) {
            const [x,y]=right[id], [mx,my]=left[id];
            assert.ok(x>=0 && x<=500 && y>=0 && y<=410,label+' '+id+' outside field');
            assert.ok(Math.abs(x+mx-500)<.01 && Math.abs(y-my)<.01,label+' '+id+' mirror');
          }
          if (play<10) assert.ok(frames.some(f=>f.hasPlant),label+' sharp plant');
          const final=frames.at(-1).right;
          const gap=(frame,id)=>Math.hypot(frame[id][0]-frame.disc[0],frame[id][1]-frame.disc[1]);
          const caught=(frame,id)=>gap(frame,id)<26;
          if (play<10) {
            const axis=play===8 ? 0 : 1;
            const line=cutters.map(id=>start[id][axis]);
            assert.ok(Math.max(...line)-Math.min(...line)<45,label+' stack alignment');
            assert.ok(final.disc[1]<83 && cutters.some(id=>caught(final,id)),label+' score');
          }
          if (play===8) {
            const tail='C'+cutters.length, under=frames[0].right[tail];
            assert.ok(under[0]>start[tail][0] && under[1]>start[tail][1],label);
            const catchIndex=frames.findIndex(({right})=>caught(right,'C'+(cutters.length-choice)));
            assert.ok(catchIndex>=0 && frames.slice(catchIndex+1,-1).some(({right})=>caught(right,'H1')),label);
          }
          const passes=frames.filter(f=>f.pass);
          if (play===9) {
            const pairs=size===5 ? [['C2','C3'],['C1','C3']] : [['C3','C4'],['C1','C2']];
            const first=frames.findIndex(f=>f.pass && cutters.some(id=>caught(f.right,id)));
            assert.ok(first>0,label+' swing precedes cutter catch');
            const diamonds=frames.slice(0,first+1).filter(f=>f.pair.length);
            assert.deepEqual(diamonds[0]?.pair,pairs[0],label+' open-side diamond');
            assert.deepEqual(diamonds.at(-1)?.pair,pairs[choice],label+' receiving pair');
            assert.ok(pairs[choice].some(id=>caught(frames[first].right,id)),label+' initial catch');
            assert.ok(caught(passes[0].right,'H2'),label+' opening swing');
            const dump=frames.findIndex((f,i)=>i>first && f.pass);
            const handler=f=>handlers.find(id=>caught(f.right,id));
            const swing=frames.findLastIndex(f=>f.pass && handler(f));
            assert.ok(dump>first && swing>dump && handler(frames[dump]),label+' dump then swing');
            const receiver=cutters.find(id=>caught(frames[first].right,id));
            assert.deepEqual(frames[dump].right[receiver],frames[first].right[receiver],label+' stationary until dump');
            assert.ok(frames[dump+1].right[receiver][1]<frames[dump].right[receiver][1]-40,label+' reset after dump');
            const scorer=cutters.find(id=>caught(final,id));
            const finish=frames.at(-2).right;
            const partner=frames.at(-1).pair.find(id=>id!==scorer);
            assert.ok(final[scorer][0]===finish[scorer][0] && final[scorer][1]<finish[scorer][1],label+' straight deep finish');
            assert.deepEqual(final[partner],frames.at(-3).right[scorer],label+' fill vacated lane');
            assert.ok(frames.slice(dump+1,swing).some(f=>f.pair.length===2 && !f.pass),label+' covered diamond');
            assert.notEqual(handler(frames[dump]),handler(frames[swing]),label+' switch handlers');
            assert.ok(frames.slice(swing+1).some(f=>f.pair.some(id=>caught(final,id))),label+' scoring pair');
            const depth=frame=>cutters.concat(handlers).reduce((sum,id)=>sum+frame[id][1],0);
            assert.ok(depth(final)<depth(start),label+' advance');
          }
          if (play>=10) assert.ok(caught(start,'H1'),label+' starts with H1');
          if (play===10) {
            const target='C'+cutters.length;
            assert.equal(passes.length,choice?2:1,label+' throws');
            const first=passes[0], before=frames[frames.indexOf(first)-1]?.right || start;
            if (choice) {
              assert.ok(before.C1[0]>start.C1[0] && first.right.C1[0]<start.C1[0],label+' plant across steps');
              assert.ok(caught(first.right,'C1') && first.right.disc[0]<start.H1[0],label+' break throw');
              assert.ok(caught(final,target) && final.disc[1]<83,label+' continuation score');
            } else {
              assert.ok(frames.some(f=>f.hasPlant),label+' sharp under');
              assert.ok(first.pass.curve && first.pass.blocked,label+' OI block');
              const [x,y]=first.pass.end;
              assert.ok(x>final[target][0] && y>final[target][1],label+' lead the under');
              assert.ok(Math.hypot(x-final.disc[0],y-final.disc[1])>10,label+' blocked before target');
              assert.ok(gap(final,'D'+target)<=23 && !caught(final,target),label+' disc drops at defender');
            }
          }
          if (play===11) {
            assert.equal(passes.length,choice==='break'?3:2,label+' throws');
            const edge=passes[0].right, before=frames[frames.indexOf(passes[0])-1]?.right || start;
            assert.ok(caught(edge,'H3') && edge.H3[0]>400,label+' right sideline');
            for (const id of ['DP','DC','DL','DM','DR','DD','playMarker']) {
              assert.ok(edge[id][0]>before[id][0],label+' slide right '+id);
            }
            const block={deep3:['DD','C3'],deep1:['DD','C1'],middle:['DM','C2'],wing:['DR','C4']}[choice];
            if (block) {
              const [defender,target]=block;
              assert.ok(passes[1].pass.blocked && gap(final,defender)<=23 && !caught(final,target),label+' denied by '+defender);
              if (defender==='DD') assert.ok(final[target][1]<edge[target][1],label+' deep cut by '+target);
            } else if (choice==='break') {
              assert.ok(caught(passes[1].right,'C2') && caught(final,'C1') && final.disc[1]<83,label+' C2 to C1 score');
            } else {
              const target=choice==='swing'?'H2':'H1';
              assert.ok(!passes[1].pass.blocked && !handlers.concat(cutters).some(id=>caught(final,id)),label+' incomplete');
              assert.equal(gap(final,target),Math.min(...handlers.map(id=>gap(final,id))),label+' missed '+target);
            }
          }
        }
        assert.deepEqual(h.posts,[]);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Monday courses support retries, bilingual feedback and returning to the original play on mobile', async()=>{
      const h=await session({event:'monday',movingClock:true});
      try {
        const {page}=h, board=page.locator('#tactics');
        await page.setViewportSize({width:320,height:720});
        await page.emulateMedia({reducedMotion:'no-preference'});
        const click=selector=>board.locator(selector).click();
        const fits=()=>board.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1);
        const state=()=>board.evaluate(el=>({
          selected:[...el.querySelectorAll('[aria-pressed=true]')].map(b=>({...b.dataset})),
          step:el.querySelector('[aria-current=step]').dataset.step,
          disc:el.querySelector('#playerdisc').getAttribute('transform'),
          speed:el.querySelector('.playControls select').value
        }));
        await click('#playRestart');
        await click('[data-play="1"]');
        await click('[data-choice="2"]');
        await board.locator('.playControls select').selectOption('1.5');
        await click('#playNext');
        const original=await state();
        for (const [course,answers] of [[1,0,1,0],[0,1,1,0]].entries()) {
          await click('[data-course="'+course+'"]');
          for (const [index,correct] of answers.entries()) {
            const question=board.locator('#lessonQuestion');
            assert.match(await question.innerText(),/[a-z]/i);
            assert.equal(await board.locator('[data-play]:visible,#playToggle:visible,#lessonDrill:visible').count(),0);
            await click('[data-answer="'+(1-correct)+'"]');
            assert.ok(await board.locator('#lessonHint').isVisible());
            assert.equal(await board.locator('#lessonDrill').isVisible(),false);
            if (index===1) {
              await page.locator('#language').click();
              assert.match(await question.innerText(),/[\u4e00-\u9fff]/);
              await click('[data-force="1"]');
              assert.ok(await board.locator('[data-force="1"][aria-pressed=true]').isVisible());
              assert.ok(await fits());
            }
            await click('[data-answer="'+correct+'"]');
            assert.ok(await board.locator('#lessonDrill').isVisible());
            assert.ok(await fits());
            if (course===0 && index===0) {
              const toggle=board.locator('#playToggle');
              assert.equal(await toggle.getAttribute('aria-label'),'Pause');
              await page.clock.runFor(5000);
              assert.equal(await toggle.getAttribute('aria-label'),'Play');
              assert.equal(await board.locator('[data-step]').last().getAttribute('aria-current'),'step');
            }
            if (index===1) {
              await page.locator('#language').click();
              assert.ok(await board.locator('#lessonDrill').isVisible());
            }
            await click('#lessonNext');
          }
          assert.equal(await board.locator('#lessonQuestion').isVisible(),false);
          assert.deepEqual(await state(),original);
        }
        assert.deepEqual(h.posts,[]);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Reduced motion keeps the drill paused until manual playback and allows an early exit', async()=>{
      const h=await session({event:'monday'});
      try {
        const {page}=h, toggle=page.locator('#playToggle');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.locator('[data-group="3"]').click();
        await page.locator('#playNext').click();
        await page.locator('[data-course="0"]').click();
        const picker=page.locator('#lessonPicker');
        await picker.selectOption('2');
        assert.ok(await page.locator('#playerC3 .lessonFocus').isVisible());
        await page.locator('[data-answer="0"]').click();
        await picker.selectOption('0');
        assert.ok(await page.locator('#playerC .lessonFocus').isVisible());
        assert.equal(await page.locator('#lessonHint').isVisible(),false);
        await page.locator('[data-answer="1"]').click();
        assert.equal(await toggle.getAttribute('aria-label'),'Play');
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-label'),'Pause');
        await page.locator('#lessonExit').click();
        assert.ok(await page.locator('[data-play="8"][aria-pressed=true]').isVisible());
        assert.ok(await page.locator('[data-step="1"][aria-current=step]').isVisible());
        assert.equal(await toggle.getAttribute('aria-label'),'Play');
        assert.deepEqual(h.posts,[]);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Monday comparison drills scrub independently and return to the paused play', async()=>{
      const h=await session({event:'monday',movingClock:true});
      try {
        const {page}=h, dialog=page.locator('#practiceDialog');
        await page.setViewportSize({width:320,height:720});
        await page.emulateMedia({reducedMotion:'reduce'});
        const state=()=>page.locator('#tactics').evaluate(el=>({
          active:[...el.querySelectorAll('[aria-pressed=true]')].map(b=>({...b.dataset})),
          step:el.querySelector('[aria-current=step]').dataset.step,
          speed:el.querySelector('.playControls select').value,
          disc:el.querySelector('#playerdisc').getAttribute('transform'),
          playback:el.querySelector('#playToggle').getAttribute('aria-label')
        }));
        await page.locator('#playRestart').click();
        await page.locator('[data-play="1"]').click();
        await page.locator('[data-choice="2"]').click();
        await page.locator('[data-force="1"]').click();
        await page.locator('.playControls select').selectOption('1.5');
        await page.locator('#playNext').click();
        const original=await state();
        await page.locator('#tactics #compareCuts').click();
        assert.ok(await dialog.evaluate(el=>el.matches('dialog:modal')));
        const time=dialog.locator('#practiceTime'), toggle=dialog.locator('#practiceToggle');
        assert.deepEqual(await time.evaluate(el=>[el.type,el.min,el.max]),['range','0','100']);
        const diagrams=()=>dialog.locator('svg:visible').evaluateAll(nodes=>
          nodes.filter(el=>el.getBoundingClientRect().width>70).map(el=>el.innerHTML));
        const scenes=new Set();
        for (const name of ['banana','crowd','reset','clear']) {
          await dialog.locator('#practiceCase').selectOption(name);
          await time.fill('40');
          const pair=await diagrams();
          assert.equal(pair.length,2,name);
          assert.notEqual(pair[0],pair[1],name);
          scenes.add(pair.join());
          assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().width<=innerWidth));
        }
        assert.equal(scenes.size,4);
        const paused=await diagrams();
        await toggle.click();
        await page.clock.runFor(800);
        assert.ok(Number(await time.inputValue())>40);
        assert.notDeepEqual(await diagrams(),paused);
        await toggle.click();
        const stopped=await time.inputValue();
        await page.clock.runFor(500);
        assert.equal(await time.inputValue(),stopped);
        await toggle.click();
        await time.fill('20');
        await page.clock.runFor(500);
        assert.equal(await time.inputValue(),'20');
        const early=await diagrams();
        await time.fill('100');
        await time.fill('20');
        assert.deepEqual(await diagrams(),early);
        await dialog.locator('#practiceClose').click();
        assert.equal(await dialog.isVisible(),false);
        assert.deepEqual(await state(),original);
        // A moving play should resume from the same pose, even after Escape.
        await page.locator('#playRestart').click();
        await page.locator('#playToggle').click();
        await page.locator('#compareCuts').click();
        const runner=page.locator('#tactics #playerS');
        const during=await runner.getAttribute('transform');
        await page.clock.runFor(800);
        assert.equal(await runner.getAttribute('transform'),during);
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        // Native dialog close is dispatched by the browser, outside the mocked clock.
        await page.waitForFunction(before=>document.querySelector('#playerS').getAttribute('transform')!==before,during);
        assert.deepEqual(h.posts,[]);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Monday recommends all top actionable topics only after cutoff and links each to a drill', async()=>{
      const drills={basics:'basics',advanced:'advanced',moving:'banana',stacks:'crowd',defense:'defense'};
      const counts={basics:0,advanced:0,moving:0,stacks:0,defense:0,other:6,any:6};
      for (const [votes,winners] of [
        [{moving:3,stacks:3,defense:3,advanced:2},['moving','stacks','defense']],
        [{basics:3,advanced:3,moving:2},['basics','advanced']],
        [{},[]], [{moving:4,basics:13},[]]
      ]) {
        const h=await session({event:'monday',time:'2026-10-12T11:59Z',movingClock:true,
          monday:{count:12,topicCounts:{...counts,...votes}}});
        try {
          const {page}=h, focus=page.locator('#weeklyFocus');
          await page.setViewportSize({width:320,height:720});
          assert.equal(await focus.isVisible(),false);
          await page.clock.fastForward(60000);
          await page.locator('#mTopicResults').waitFor();
          assert.equal(await focus.isVisible(),!!winners.length);
          if (winners.length) {
            await page.locator('#language').click();
            assert.match(await focus.innerText(),/[\u4e00-\u9fff]/);
            assert.ok(await focus.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
            const topics=await focus.locator('[data-focus]').evaluateAll(nodes=>nodes.map(n=>n.dataset.focus).sort());
            assert.deepEqual(topics,[...winners].sort());
            for (const topic of winners) {
              await focus.locator('[data-focus="'+topic+'"]').click();
              assert.equal(await page.locator('#practiceDialog:modal #practiceCase').inputValue(),drills[topic]);
              await page.locator('#practiceClose').click();
            }
          }
          assert.deepEqual(h.posts,[]);
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      }
    });

    const trainingVotes={basics:4,advanced:2,moving:8,stacks:1,defense:2,other:0,any:0};
    await t.test('Monday training uses the actual level average and Stack votes to select the final drills', async()=>{
      for (const [levelCounts,stacks,average,drills] of [
        [[8,2,0,0,0],1,1.2,['seven']],
        [[6,3,1,0,0],1,1.5,['seven','deep']],
        [[0,1,4,4,1],4,3.5,['seven','deep']],
        [[0,1,3,5,1],1,3.6,['vertical','endzone']],
        [[1,2,4,2,1],5,3,['vertical']],
        [[0,0,1,6,3],5,4.2,['vertical']],
        [undefined,1,null,['seven','deep']],
        [[0,1,3,4,1],1,null,['seven','deep']]
      ]) {
        const h=await session({event:'monday',time:'2026-10-12T12:00Z',
          monday:{open:false,count:10,levelCounts,topicCounts:{...trainingVotes,stacks}}});
        try {
          const plan=h.page.locator('#trainingPlan');
          assert.ok(await plan.isVisible() && await plan.evaluate(el=>el.open));
          if (average===null) {
            assert.ok(await plan.locator('#trainingMissing').isVisible());
            assert.equal(await plan.locator('#trainingLead').innerText(),'Roster unavailable');
            assert.equal(await plan.locator('[data-group-list]').count(),0);
          } else {
            assert.ok((await plan.locator('#trainingAverage').innerText()).includes(String(average)));
            assert.ok(await plan.locator('#trainingZones').isVisible());
          }
          const keys=await plan.locator('[data-drill]:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.drill));
          for (const key of ['flow',...drills]) assert.ok(keys.includes(key),key+' missing at '+average+' with '+stacks+' votes');
          if (stacks===5) assert.ok(!keys.includes('seven') && !keys.includes('endzone'));
          if (average===1.2) assert.ok(!keys.includes('deep'));
          if (average!==null) {
            const zones=await plan.locator('.zoneTitle b').evaluateAll(nodes=>nodes.map(n=>parseInt(n.textContent,10)));
            assert.equal(zones[0]+zones[1],10);
            if (average===3) assert.deepEqual(zones,[3,7]);
          }
          assert.deepEqual(h.posts,[]);
          assert.deepEqual(h.errors,[]);
        } finally {await h.context.close();}
      }
    });

    await t.test('Monday shows both group lists and the lead as plain names in either language', async()=>{
      const lead='Kai <em>J</em>';
      const trainingGroups={B:['Lee <b>B</b>','王小明','Alex'],A:['Kim','Robin',lead,'Jo','Sam','Bo','Pat'],lead};
      const h=await session({event:'monday',time:'2026-10-12T12:00Z',
        monday:{open:false,count:10,levelCounts:[1,2,4,2,1],topicCounts:trainingVotes,trainingGroups}});
      try {
        const {page}=h;
        for (const lang of ['en','zh-Hans']) {
          if (lang==='zh-Hans') await page.locator('#language').click();
          assert.equal(await page.locator('html').getAttribute('lang'),lang);
          for (const zone of ['B','A']) {
            const names=page.locator('#trainingZones [data-group-list="'+zone+'"] li:visible');
            assert.deepEqual(await names.allTextContents(),trainingGroups[zone]);
          }
          assert.equal(await page.locator('.planLead span').innerText(),lang==='en'?'Team lead':'本周负责人');
          assert.equal(await page.locator('#trainingLead:visible').innerText(),lead);
          assert.doesNotMatch(await page.locator('.planLead').innerText(),/Archive|14\s*(?:次|Fridays)/i);
        }
        assert.deepEqual(h.posts,[]);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Pitch 4 shows both groups throwing across the short side before the combined drills', async()=>{
      const h=await session({event:'monday',time:'2026-10-12T12:00Z',
        monday:{open:false,count:10,levelCounts:[1,2,4,2,1],topicCounts:trainingVotes}});
      try {
        const {page}=h, field=page.locator('#trainingField');
        await page.emulateMedia({reducedMotion:'reduce'});
        for (const drill of ['basic','distance','curves','trio','square','flow']) {
          await page.locator('#trainingPlan [data-drill="'+drill+'"]').click();
          await field.waitFor();
          if (drill==='flow') assert.equal(await field.locator('[data-zone]').count(),0);
          else await field.evaluate((svg,key)=>{
            const scrub=document.querySelector('#trainingScrub');
            const triples=key==='trio' || key==='square';
            for (let t=0;t<=100;t+=10) {
              scrub.value=t;
              scrub.dispatchEvent(new Event('input'));
              const inverse=svg.getScreenCTM().inverse();
              for (const [zone,left] of [['B',50],['A',250]]) {
                const group=svg.querySelector('g[data-zone="'+zone+'"]');
                const point=node=>inverse.multiply(node.getScreenCTM());
                const player=n=>point(group.querySelector('[data-player="'+n+'"]'));
                if (t===0) {
                  const a=player(1), b=player(triples?3:2);
                  const square=zone==='A' && triples;
                  if (Math.abs(Math.abs(b.e-a.e)-(square?120:0))>.01 || Math.abs(b.f-a.f-(square?120:100))>.01)
                    throw Error(key+' in '+zone+' starts with incorrect spacing or direction');
                }
                for (const node of [...group.querySelectorAll('[data-player]'),group.querySelector('[data-disc]')]) {
                  const {e:x,f:y}=point(node);
                  if (!(x>=left && x<=left+200 && y>=0 && y<=200)) throw Error(key+' outside zone '+zone+' at '+t+'%');
                }
              }
            }
          },drill);
          await page.locator('#trainingClose').click();
        }
        assert.deepEqual(h.posts,[]);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('V-cut rotations finish with D1 receiving against C2 on either force', async()=>{
      const h=await session({event:'monday',time:'2026-10-12T12:00Z',
        monday:{open:false,count:10,levelCounts:[1,2,4,2,1],topicCounts:trainingVotes}});
      try {
        const {page}=h, scrub=page.locator('#trainingScrub');
        await page.emulateMedia({reducedMotion:'reduce'});
        const checkHolder=holder=>page.locator('#trainingField').evaluate((svg,id)=>{
          const point=selector=>svg.getScreenCTM().inverse().multiply(svg.querySelector(selector).getScreenCTM());
          const p=point('[data-player="'+id+'"]');
          const gap=({e,f})=>Math.hypot(p.e-e,p.f-f);
          if (Math.abs(gap(point('#trainingDisc'))-12)>3) throw Error('Expected '+id+' to hold the disc');
          if (id==='D1') {
            const defender=gap(point('[data-player="C2"]'));
            if (defender<20 || defender>70) throw Error('C2 should defend D1');
          }
        },holder);
        for (const drill of ['break','seven','deep']) {
          await page.locator('#trainingPlan [data-drill="'+drill+'"]').click();
          const steps=await page.evaluate(key=>window.trainingDrills[key].steps,drill);
          const swap=steps.findIndex(s=>s.rotate);
          const seek=(i,fraction)=>scrub.fill(String(Math.round(1000*(i+fraction)/steps.length)/10));
          assert.ok(swap>0);
          if (drill!=='deep') {
            await seek(swap-1,.98);
            await checkHolder('H1');
          }
          await seek(swap,.99);
          await checkHolder('H2');
          assert.ok(await page.locator('#trainingField').evaluate((field,deep)=>{
            const xy=s=>field.querySelector(s).transform.baseVal.getItem(0).matrix;
            const c=xy('[data-player="C1"]');
            if(c.e<445) return false;
            if(!deep) return !field.querySelector('#trainingNextDisc');
            const other=xy('#trainingNextDisc');
            return Math.hypot(c.e-other.e,c.f-other.f)<14;
          },drill==='deep'));
          if(drill!=='break') {
            for(const [offset,c,d] of [[0,'C1','D1'],[swap+1,'D1','C2']]){
              await seek(offset+1,.99);
              assert.ok(await page.locator('#trainingField').evaluate((field,[c,d])=>{
                const xy=id=>field.querySelector('[data-player="'+id+'"]').transform.baseVal.getItem(0).matrix;
                return xy(d).e<xy(c).e-20 && Math.abs(xy(d).f-xy(c).f)<15;
              },[c,d]),d+' should get in front of '+c+' before the turn');
            }
          }
          await scrub.fill('100');
          await checkHolder('D1');
          await page.locator('[data-training-force="1"]').click();
          await checkHolder('D1');
          await scrub.fill('0');
          await checkHolder('H1');
          await page.locator('#trainingClose').click();
        }
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('Monday plan opens at 15:00, keeps its fold and uses an independent 50 × 20 field on mobile', async()=>{
      const h=await session({event:'monday',movingClock:true,time:'2026-10-12T11:59Z',
        monday:{count:10,levelCounts:[1,2,4,2,1],topicCounts:trainingVotes}});
      try {
        const {page}=h, plan=page.locator('#trainingPlan'), viewer=page.locator('#trainingViewer');
        await page.setViewportSize({width:320,height:720});
        const fits=el=>el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1;
        assert.equal(await plan.isVisible(),false);
        await page.clock.fastForward(60000);
        await plan.waitFor();
        assert.ok(await plan.evaluate(fits));
        assert.match(await plan.innerText(),/19:30[\s\S]*20:40/);
        await page.locator('#playRestart').click();
        await page.locator('#playNext').click();
        const pose=()=>page.locator('#tactics #playerS').getAttribute('transform');
        const before=await pose();
        await plan.locator('summary').first().click();
        await page.locator('#language').click();
        assert.equal(await plan.evaluate(el=>el.open),false);
        await plan.locator('summary').first().click();
        assert.match(await plan.innerText(),/[\u4e00-\u9fff]/);
        assert.ok(await plan.evaluate(fits));
        await plan.locator('[data-drill="seven"]').first().click();
        await viewer.waitFor();
        assert.ok(await viewer.evaluate(fits));
        const field=page.locator('#trainingField'), scrub=page.locator('#trainingScrub');
        assert.equal(await field.getAttribute('viewBox'),'0 0 500 200');
        await scrub.fill('42');
        const right=await field.innerHTML();
        await page.clock.runFor(500);
        assert.equal(await scrub.inputValue(),'42');
        await page.locator('[data-training-force="1"]').click();
        assert.notEqual(await field.innerHTML(),right);
        // Simulate a phone that declines the native fullscreen request.
        await page.locator('#trainingScreen').evaluate(el=>{el.requestFullscreen=()=>Promise.reject(new Error('unsupported'));});
        await page.locator('#trainingFull').click();
        assert.ok(await field.evaluate(el=>el.clientWidth>el.clientHeight*2 && el.clientWidth>innerWidth));
        await page.locator('#trainingFull').click();
        await page.locator('#trainingClose').click();
        await viewer.waitFor({state:'hidden'});
        assert.equal(await pose(),before);
        assert.equal(await page.locator('#playToggle').getAttribute('aria-label'),'播放');
        await page.clock.fastForward(9*3600000);
        await plan.waitFor({state:'hidden'});
        assert.deepEqual(h.posts,[]);
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });

    await t.test('malformed saved profiles do not break startup or set invalid options', async () => {
      const h=await session();
      try {
        for (const raw of ['not json','null','[]',JSON.stringify({name:'Saved Player',gender:'invalid',throwing:'999'})]) {
          await h.page.evaluate(value=>localStorage.setItem('frisbee_profile_auto_v2',value),raw);
          await h.page.reload();
          await h.page.waitForFunction(()=>!document.getElementById('btn').disabled);
          assert.equal(await h.page.locator('#gender').inputValue(),'');
          assert.equal(await h.page.locator('#throwing').inputValue(),'');
        }
        assert.deepEqual(h.errors,[]);
      } finally {await h.context.close();}
    });
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
});
