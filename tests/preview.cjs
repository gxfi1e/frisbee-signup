// Local review only. Writes stay in memory. Pass --closed-monday to review the survey.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {setup} = require('./sheets-fixture.cjs');
const types = {'.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml'};
const files = ['index.html','config.js','friday-language.js','tactics.js','team-plays.js','sessions.js','tactics.css','sessions.css','practice.js','practice.css','flight.svg',
  'training-plan.js','training-viewer.js','training-drills.js','training-teams.js','training.css'];
const events = {
  monday:setup('2026-10-11T10:00Z'),
  friday:setup('2026-10-15T10:00Z')
};
const closedMonday = process.argv.includes('--closed-monday');
const port = Number(process.argv[2] || 4173);
const origin = 'http://127.0.0.1:'+port;

async function serve(req,res){
  res.setHeader('Cache-Control','no-store');
  const url = new URL(req.url,origin);
  if (req.headers.host !== '127.0.0.1:'+port || req.headers.origin && req.headers.origin !== origin)
    return res.writeHead(403).end();
  if (url.pathname === '/api/signup') {
    const post = req.method === 'POST';
    let input = '';
    for await (const chunk of req) {
      input += chunk;
      if (input.length > 16000) return res.writeHead(413).end();
    }
    const body = post ? JSON.parse(input) : Object.fromEntries(url.searchParams);
    const event = body.event || 'friday';
    if (!Object.hasOwn(events,event)) return res.writeHead(400).end();
    const data = post ? await events[event].post(body) : await events[event].get(event,body.action);
    if (!post && body.action === 'status') {
      const closed = event==='monday' && closedMonday;
      data.opensIso = new Date(Date.now()-2*3600000).toISOString();
      data.cutoffIso = new Date(Date.now()+(closed ? -3600000 : 86400000)).toISOString();
    }
    res.setHeader('Content-Type','application/json; charset=utf-8');
    return res.end(JSON.stringify(data));
  }
  const file = url.pathname.slice(1) || 'index.html';
  if (!files.includes(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(file)]+'; charset=utf-8');
  let text = fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  if (file === 'index.html') {
    const banner = closedMonday
      ? ['Local preview · Monday signup closed · Sample data', '本地预览 · 周一报名已截止 · 示例数据']
      : ['Local preview · Both sessions open for testing · No live signups', '本地预览 · 两场均可试报，数据仅保存在内存中'];
    text = text.replace(/<script defer src="https:.*?<\/script>/, '')
      .replace('<body>',`<body><div style="text-align:center;font-size:12px;color:#795518;padding:6px" data-zh="${banner[1]}">${banner[0]}</div>`)
      .replace('async function loadAqi(){','async function loadAqi(){ document.getElementById("aqiBox").hidden=true; return;');
  }
  res.end(text);
}

async function main(){
  for (const [event,app] of Object.entries(events)){
    if (event==='friday') {
      const archive=app.context.SpreadsheetApp.openById('mock-id').insertSheet('Archive');
      archive.appendRow(['WeekKey','Name','Status','Gender','Score']);
      const players=['Alex','Jules','Robin','Charlie','Lee','Kai','Ari','Sam','Jo','Pat','Taylor','Max','Morgan','Kim'];
      const appearances=[12,11,11,10,9,8,7,6,5,4,4,3,2,1];
      players.forEach((name,i)=>{
        for (let j=0;j<appearances[i];j++) {
          const week=new Date(Date.UTC(2026,9,9-7*j)).toISOString().slice(0,10);
          archive.appendRow([week,name,'Active',i%2?'Female':'Male',1+(i%5)]);
        }
      });
    }
    if (event==='monday' && closedMonday) {
      const archive=app.context.SpreadsheetApp.openById('mock-id').insertSheet('Archive');
      archive.appendRow(['WeekKey','Name','Status']);
      for(let i=0;i<16;i++) {
        const friday=new Date(Date.UTC(2026,9,9-7*i)).toISOString().slice(0,10);
        archive.appendRow([friday,'Robin','Active']);
      }
    }
    const status=await app.get(event);
    if (status.event!==event || !status.open) throw Error('Expected an open '+event+' fixture');
    const names = ['Alex','Sam','Jules','Charlie','Lee','Kai','Ari','Robin','Jo','Pat'];
    const preferences = [
      ['moving','stacks','basics'],['moving','advanced','basics'],['moving','stacks','advanced'],
      ['moving','advanced','basics'],['moving','basics'],['advanced'],['any'],['any'],['any'],['any']
    ];
    for (const [i,name] of names.entries()) {
      const fields = event==='monday' ? {level:String([1,2,2,2,3,3,3,4,4,5][i]),skills:preferences[i]} :
        {gender:i%2?'Female':'Male',throwing:'3',catch:'3',fitness:'3',experience:'3',practice:'1–3 years',preference:i%3?'Cutter':'Handler'};
      const signup=await app.post({action:'register',event,name,...fields});
      if (!signup.ok) throw Error('Preview signup failed for '+event);
    }
  }
  if (closedMonday) events.monday.setTime('2026-10-12T12:00Z');
  http.createServer((req,res)=>serve(req,res).catch(()=>res.writeHead(400).end()))
    .listen(port,'127.0.0.1',()=>console.log('Local preview '+origin+'/?event=monday'));
}
main();
