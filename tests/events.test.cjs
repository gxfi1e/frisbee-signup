const { test } = require('node:test');
const assert = require('node:assert/strict');
const {setup} = require('./sheets-fixture.cjs');
const monday = {action:'register', event:'monday', name:'Test Player', level:'3', skills:['moving','other'], comment:'Sprint starts'};
const friday = {action:'register', name:'Test Player', gender:'Male', throwing:'3', catch:'3', fitness:'3', experience:'3', preference:'Cutter', practice:'< 3 months'};

for(const [event,signup,start,cutoff,min,max] of [
  ['monday',monday,'2026-10-10T17:00:00.000Z','2026-10-12T12:00:00.000Z',10,20],
  ['friday',friday,'2026-10-14T12:00:00.000Z','2026-10-16T12:00:00.000Z',12,24]
]){
  test(event+' uses Jeddah time, includes opening, excludes cutoff even on direct writes',async()=>{
    const h=setup(new Date(Date.parse(start)-1));
    const st=await h.get(event);
    assert.equal(st.event,event);
    assert.equal(st.weekKey,cutoff.slice(0,10));
    assert.equal(st.opensIso,start);
    assert.equal(st.cutoffIso,cutoff);
    assert.equal(st.min,min);
    assert.equal(st.max,max);
    assert.equal(st.open,false);
    assert.equal(h.direct(signup).ok,false);
    h.setTime(start);
    assert.equal((await h.get(event)).open,true);
    const result=await h.post(signup);
    assert.equal(result.ok,true);
    assert.match(result.regId,event==='monday'?/^MON-/:/^FRI-/);
    assert.equal((await h.post(signup)).ok,false);
    h.setTime(new Date(Date.parse(cutoff)-1));
    assert.equal((await h.post({...signup,name:'Just in time'})).ok,true);
    h.setTime(cutoff);
    assert.equal((await h.get(event)).open,false);
    assert.equal(h.direct({...signup,name:'Late'}).ok,false);
    assert.equal((await h.post({action:'cancel',event,regId:result.regId,name:signup.name})).ok,false);
    assert.equal((await h.get(event)).count,2);
    assert.equal((await h.get(event)).isFull,false);
    if(event==='friday') assert.equal((await h.get(event,'teams')).ok,false);
  });

  test(event+' honors capacity and releases only the requested registration on cancellation',async()=>{
    const h=setup(start);
    let result;
    for(let i=0;i<max;i++){
      result=await h.post({...signup,name:'Player '+i});
      assert.equal(result.ok,true);
    }
    const st=await h.get(event);
    assert.equal(st.count,max);
    assert.equal(st.isFull,true);
    assert.equal(st.topicCounts,undefined);
    assert.equal(st.levelCounts,undefined);
    assert.equal(st.trainingGroups,undefined);
    assert.equal(st.open,false);
    assert.equal((await h.post(signup)).ok,false);
    const cancel={action:'cancel',event,name:'Player '+(max-1),regId:result.regId};
    assert.equal((await h.post({...cancel,regId:'bad'})).ok,false);
    assert.equal((await h.post({...cancel,name:'Player 1'})).ok,false);
    assert.equal((await h.post(cancel)).ok,true);
    assert.equal((await h.post(cancel)).ok,false);
    assert.equal((await h.get(event)).open,true);
    assert.equal((await h.post(signup)).ok,true);
    if(event==='friday'){
      h.setTime(cutoff);
      const teams=await h.get('friday','teams');
      assert.equal(teams.nTeams,4);
      assert.equal(teams.nPlayers,24);
      assert.ok(teams.teams.every(team=>team.players.length===6));
      assert.deepEqual(Object.keys(teams.teams[0].players[0]),['name']);
    }
  });
}

test('Monday survey validates both the proxy and the script; malformed inputs never write',async()=>{
  const h=setup();
  for(const changes of [
    {name:' '},{name:'a'.repeat(81)},{level:1},{level:'0'},{level:'6'},{level:'2.5'},{skills:'defense'},{skills:[]},
    {skills:['moving','other','basics','defense']},{skills:['unknown']},{skills:['any','defense']},
    {skills:['defense','defense']},{comment:' '},{comment:'a'.repeat(301)},{comment:42},{event:'sunday'}
  ]){
    const invalid={...monday,...changes};
    assert.equal((await h.post(invalid)).ok,false,JSON.stringify(changes));
    assert.equal(h.direct(invalid).ok,false,JSON.stringify(changes));
  }
  assert.equal(h.calls(),0);
  assert.equal(h.sheets.Monday,undefined);
  assert.equal((await h.get('monday','analytics')).ok,false);
  assert.equal((await h.get('monday','teams')).ok,false);
  assert.equal((await h.get('unknown')).ok,false);
  assert.equal((await h.get('monday')).count,0);
  assert.equal((await h.post({...monday,skills:['any'],comment:''})).ok,true);
  assert.equal((await h.post({...monday,name:'Three',skills:['advanced','defense','stacks'],comment:''})).ok,true);
});

test('Monday data stay private, separate from Friday and keyed to the event week',async()=>{
  const h=setup();
  const receipt=await h.post({...monday,comment:'=1+1'});
  assert.equal(receipt.ok,true);
  assert.equal(h.main.getLastRow(),1);
  assert.equal(h.sheets.RatingReview,undefined);
  assert.deepEqual((await h.get('monday','players')).players,[{name:monday.name}]);
  const row=h.sheets.Monday.rows[1];
  assert.equal(row[0],'2026-10-12');
  assert.equal(row[3],3);
  assert.equal(row[4],'moving, other');
  assert.equal(row[5],"'=1+1");
  assert.equal((await h.get('friday')).count,0);
  h.setTime('2026-10-14T12:00Z');
  const f=await h.post(friday);
  assert.equal(f.ok,true);
  assert.equal(f.ratingReview.status,'insufficient_history');
  assert.equal((await h.get('monday')).count,0);
  assert.equal((await h.get('friday')).count,1);
  h.setTime('2026-10-17T17:00Z');
  assert.equal((await h.post(monday)).ok,true);
  assert.equal((await h.post({action:'cancel',event:'monday',name:monday.name,regId:receipt.regId})).ok,false);
  assert.equal((await h.get('monday')).count,1);
  assert.equal((await h.get('friday','players')).count,0);
  h.setTime('2026-10-21T12:00Z');
  assert.equal((await h.post(friday)).ok,true);
  assert.equal((await h.get('friday')).count,1);
  h.context.autoArchive();
  assert.equal((await h.get('friday')).count,1);
  assert.equal(h.sheets.Monday.getLastRow(),3);
  h.setTime('2026-10-23T12:00Z');
  h.context.autoArchive();
  assert.equal(h.sheets.Archive.rows.filter(row=>row[0]==='2026-10-23').length,1);
});

test('Monday publishes only active, current-week topic and level totals from the cutoff until midnight', async()=>{
  const h=setup();
  await h.post(monday);
  await h.post({...monday,name:'Another',level:'1',skills:['defense','moving','basics']});
  await h.post({...monday,name:'Flexible',level:'5',skills:['any']});
  const cancelled=await h.post({...monday,name:'Out',level:'4',skills:['advanced']});
  await h.post({event:'monday',action:'cancel',name:'Out',regId:cancelled.regId});
  h.setTime('2026-10-12T11:59:59Z');
  assert.equal((await h.get('monday')).levelCounts,undefined);
  assert.equal((await h.get('monday')).topicCounts,undefined);
  h.setTime('2026-10-12T12:00:00Z');
  const status=await h.get('monday');
  assert.equal(status.count,3);
  assert.deepEqual(status.topicCounts,{basics:1,advanced:0,moving:2,stacks:0,defense:1,other:1,any:1});
  assert.deepEqual(status.levelCounts,[1,0,1,0,1]);
  assert.equal(status.trainingGroups,undefined);
  assert.doesNotMatch(JSON.stringify(status),/Sprint starts|Test Player|MON-|skills|level(?!Counts)|comment/);
  assert.deepEqual((await h.get('monday','players')).players,[{name:monday.name},{name:'Another'},{name:'Flexible'}]);
  assert.equal((await h.get('friday')).topicCounts,undefined);
  assert.equal((await h.get('friday')).levelCounts,undefined);
  h.setTime('2026-10-12T21:00Z');
  assert.equal((await h.get('monday')).levelCounts,undefined);
  assert.equal((await h.get('monday')).topicCounts,undefined);
  h.setTime('2026-10-19T12:00Z');
  assert.deepEqual((await h.get('monday')).levelCounts,[0,0,0,0,0]);
  assert.deepEqual((await h.get('monday')).topicCounts,{basics:0,advanced:0,moving:0,stacks:0,defense:0,other:0,any:0});
});

test('Malformed Monday level cells are skipped without losing players or topic votes',async()=>{
  const h=setup();
  const levels=[2,'4',4,'',0,6,2.5,'3abc',true,'not a level'];
  for (const [i,level] of levels.entries()) {
    assert.equal((await h.post({...monday,name:'Player '+i})).ok,true);
    h.sheets.Monday.rows.at(-1)[3]=level;
  }
  h.setTime('2026-10-12T20:59:59Z');
  const status=await h.get('monday');
  assert.equal(status.count,levels.length);
  assert.equal(status.topicCounts.moving,levels.length);
  assert.deepEqual(status.levelCounts,[0,1,0,2,0]);
  assert.equal(status.trainingGroups,undefined);
  assert.deepEqual((await h.get('monday','players')).players,levels.map((_,i)=>({name:'Player '+i})));
});

async function trainingSession(entries) {
  const h=setup();
  for (const [name,level] of entries) {
    assert.equal((await h.post({...monday,name,level:String(level)})).ok,true);
  }
  for(let i=entries.length;i<10;i++) {
    assert.equal((await h.post({...monday,name:'Player '+i})).ok,true);
  }
  h.setTime('2026-10-12T12:00Z');
  return h;
}

function insertFridays(h, people) {
  const archive=h.context.SpreadsheetApp.openById('mock-id').insertSheet('Archive');
  archive.appendRow(['ArchieveTime','Name','Status']);
  for (const [name,weeks] of people) {
    for (let i=0;i<weeks;i++) {
      const week=new Date(Date.UTC(2026,9,9-i*7)).toISOString().slice(0,10);
      archive.appendRow([week,name,'Active']);
    }
  }
  return archive;
}

test('Training groups use active current-week names only, after cutoff and at or above the minimum',async()=>{
  const h=await trainingSession([['Alex',1],['Bo',2],['Kai',4],['Sam',5],['Ying Luo',3]]);
  h.setTime('2026-10-12T11:59Z');
  const out=await h.post({...monday,name:'Maojin Gong'});
  assert.equal((await h.post({event:'monday',action:'cancel',name:'Maojin Gong',regId:out.regId})).ok,true);
  h.sheets.Monday.appendRow(['2026-10-05','','Maojin Gong',4,'moving','','OLD','Active']);
  assert.equal((await h.get('monday')).trainingGroups,undefined);
  h.setTime('2026-10-12T12:00Z');
  const status=await h.get('monday');
  assert.deepEqual(status.trainingGroups,{
    A:['Kai','Sam','Ying Luo','Player 5','Player 6','Player 7','Player 8','Player 9'],
    B:['Alex','Bo'],lead:'Ying Luo'
  });
  assert.doesNotMatch(JSON.stringify(status),/Sprint starts|Maojin Gong|MON-|skills|level(?!Counts)|comment|attendance|reason/);
  const players=await h.get('monday','players');
  assert.equal(players.trainingGroups,undefined);
  assert.ok(players.players.every(p=>Object.keys(p).join()==='name'));
  assert.equal((await h.get('friday')).trainingGroups,undefined);
  h.setTime('2026-10-12T21:00Z');
  assert.equal((await h.get('monday')).trainingGroups,undefined);
});

test('Monday lead requires 14 distinct past active Fridays and ranks level, attendance, then signup order',async()=>{
  const h=await trainingSession([['David',5],['Jo',3],['Anna Smith',4],['Max',4],['Ali',4],['Ying',5],['Bo',2]]);
  const a=insertFridays(h,[['David',13],['Jo',19],['  ANNA   Smith ',14],['Max',15],['Ali',15],['Bo',16]]);
  for (const [week,status] of [['2026-10-09','Active'],['2026-07-10','Cancelled'],['2026-10-16','Active'],
                              ['2026-10-12','Active'],['2026-10-04','Active'],['invalid','Active']]) {
    a.appendRow([week,'David',status]);
  }
  const lead=async()=>(await h.get('monday')).trainingGroups.lead;
  assert.equal(await lead(),'Max');
  a.appendRow(['2026-06-12','anna smith','Active']);
  assert.equal(await lead(),'Anna Smith');
  for (const header of ['WeekKey','ArchiveTime','AchieveTime','ArchieveTime']) {
    a.rows[0][0]=header;
    assert.equal(await lead(),'Anna Smith');
  }
  a.appendRow(['2026-07-10','David','Active']);
  assert.equal(await lead(),'David');
  h.sheets.Monday.rows[2][2]='MAOJIN   gong';
  assert.equal(await lead(),'MAOJIN   gong');
});

test('Monday lead uses exact name fallbacks when no one qualifies or Friday history is unavailable',async()=>{
  const h=await trainingSession([['David',3],['Daisy',4],['Maojin Gong Jr',3],['Player',3]]);
  const lead=async()=>(await h.get('monday')).trainingGroups.lead;
  assert.equal(await lead(),'');
  const a=insertFridays(h,[['Player',13]]);
  assert.equal(await lead(),'');
  h.sheets.Monday.rows[5][2]='Ying Luo';
  assert.equal(await lead(),'Ying Luo');
  h.sheets.Monday.rows[6][2]='Da';
  assert.equal(await lead(),'Da');
  h.sheets.Monday.rows[7][2]='Shuqi';
  assert.equal(await lead(),'Shuqi');
  h.sheets.Monday.rows[8][2]='SHUQI  li';
  assert.equal(await lead(),'SHUQI  li');
  a.appendRow(['2026-07-10','Player','Active']);
  assert.equal(await lead(),'Player');
  a.getRange=()=>{throw new Error('Archive unavailable');};
  assert.equal(await lead(),'SHUQI  li');
});

test('Monday recognizes confirmed short names without mistaking a different surname for the lead',async()=>{
  const h=await trainingSession([['Shuqi Li',3],['DA',4],['Ying Yuan',5]]);
  const archive=insertFridays(h,[['DALi',13],['Da Li',13],['Ying Luo',20]]);
  const lead=async()=>(await h.get('monday')).trainingGroups.lead;
  assert.equal(await lead(),'Shuqi Li');
  archive.appendRow(['2026-07-10','DALi-tired','Active']);
  assert.equal(await lead(),'DA');
  h.sheets.Monday.rows[2][2]='Da Li';
  assert.equal(await lead(),'Da Li');
  h.sheets.Monday.rows[1][2]='Daisy';
  h.sheets.Monday.rows[2][2]='David';
  assert.equal(await lead(),'');
  h.sheets.Monday.rows[3][2]='YING';
  assert.equal(await lead(),'YING');
  h.sheets.Monday.rows[4][2]='Maojin';
  assert.equal(await lead(),'Maojin');
});

test('All-A groups share both halves with the lead on A, and all-B groups stay together',async()=>{
  const h=await trainingSession(Array.from({length:11},(_,i)=>[i===9?'Maojin Gong':'Player '+i,4]));
  const {A,B,lead}=(await h.get('monday')).trainingGroups;
  assert.equal(A.length,6);
  assert.equal(B.length,5);
  assert.equal(lead,'Maojin Gong');
  assert.ok(A.includes(lead));
  assert.equal(new Set([...A,...B]).size,11);
  const rows=h.sheets.Monday.rows.slice(1);
  for(const row of rows) row[3]=1;
  assert.deepEqual((await h.get('monday')).trainingGroups,{A:[],B:rows.map(row=>row[2]),lead});
  rows[0][3]=3;
  assert.deepEqual((await h.get('monday')).trainingGroups.A,['Player 0',lead]);
});

test('11 players cannot form Friday teams',async()=>{
  const h=setup('2026-10-14T12:00Z');
  for(let i=0;i<11;i++) await h.post({...friday,name:'Player '+i});
  h.setTime('2026-10-16T12:00Z');
  assert.deepEqual(await h.get('friday','teams'),{ok:false,error:'At least 12 players are required.'});
});

test('12 players can form two Friday teams; Monday records never enter the Friday roster',async()=>{
  const h=setup();
  await h.post(monday);
  h.setTime('2026-10-14T12:00Z');
  for(let i=0;i<12;i++) await h.post({...friday,name:'Player '+i});
  h.setTime('2026-10-16T12:00Z');
  const teams=await h.get('friday','teams');
  assert.equal(teams.nTeams,2);
  assert.equal(teams.nPlayers,12);
  assert.ok(teams.teams.every(team=>team.players.length===6));
  assert.doesNotMatch(teams.teamsText,/Test Player/);
  h.context.autoArchive();
  assert.equal((await h.get("friday")).count,12);
  assert.deepEqual(await h.get("friday","teams"),teams);
});

test('before and after local midnight, the event week rolls forward, even across New Year',async()=>{
  const h=setup('2026-12-30T12:00Z');
  assert.equal((await h.get('friday')).weekKey,'2027-01-01');
  await h.post(friday);
  h.setTime('2027-01-01T20:59:59Z');
  assert.equal((await h.get('friday')).count,1);
  h.setTime('2027-01-01T21:00:00Z');
  assert.equal((await h.get('friday')).weekKey,'2027-01-08');
  assert.equal((await h.get('friday')).count,0);
  h.setTime('2027-01-02T17:00:00Z');
  assert.equal((await h.post(monday)).ok,true);
  assert.equal((await h.get('monday')).weekKey,'2027-01-04');
  h.setTime('2027-01-04T21:00:00Z');
  assert.equal((await h.get('monday')).weekKey,'2027-01-11');
  assert.equal((await h.get('monday')).count,0);
});

test('a Monday tab moved to the front cannot receive Friday scores or registrations',async()=>{
  const h=setup();
  await h.post(monday);
  const mondayRows=JSON.stringify(h.sheets.Monday.rows);
  const book=h.context.SpreadsheetApp.openById('mock-id');
  book.getSheets=()=>[h.sheets.Monday,h.main];
  h.setTime('2026-10-14T12:00Z');
  assert.equal((await h.post(friday)).ok,true);
  assert.equal(h.main.rows[1][1],friday.name);
  assert.equal(JSON.stringify(h.sheets.Monday.rows),mondayRows);
});

test('an older backend never receives the Friday cancel action for Monday',async()=>{
  const h=setup();
  h.context.doPost=e=>{
    const {action}=JSON.parse(e.postData.contents);
    return {ok:action==='cancel',error:'unknown action'};
  };
  const result=await h.post({event:'monday',action:'cancel',name:friday.name,regId:'FRI-TEST'});
  assert.equal(result.ok,false);
  assert.equal(h.calls(),1);
});

test('Friday uses one formula per signup, leaves it alone on reads, and archives from edited inputs',async()=>{
  const h=setup('2026-10-14T12:00Z');
  h.main.getRange(2,12).setFormula('=ARRAYFORMULA(D2:D)');
  h.main.getRange(3,12).setFormula('=E3');
  const before=JSON.stringify(h.main.rows);
  await h.get('friday');
  await h.get('friday','players');
  assert.equal(JSON.stringify(h.main.rows),before);
  for(const row of [2,3]){
    assert.equal((await h.post({...friday,name:'Player '+row})).ok,true);
    const formula=h.main.getRange(row,12).getFormula();
    assert.ok(formula.startsWith('=IF(B'+row+'="","",ROUND('));
    assert.ok(formula.includes('TRIM(H'+row+')'));
    assert.doesNotMatch(formula,/ARRAYFORMULA|:/);
  }
  h.main.rows[1][3]=4;
  h.main.rows[1][11]='#REF!';
  h.main.rows[2][11]=4.99;
  h.setTime('2026-10-16T12:00Z');
  h.context.autoArchive();
  const rows=h.sheets.Archive.rows.slice(1);
  assert.deepEqual(rows.map(r=>[r[2],r[12]]),[['Player 2',3.1],['Player 3',2.8]]);
  assert.equal(h.main.rows[1][1],'');
  assert.equal(h.main.rows[2][11],4.99);
});

test('A failed manual rearchive leaves both the prior week and the Friday signup data intact',async()=>{
  const h=setup('2026-10-14T12:00Z');
  await h.post(friday);
  await h.post({...friday,name:'Another'});
  h.setTime('2026-10-16T12:00Z');
  const archive=h.context.SpreadsheetApp.openById('mock-id').insertSheet('Archive');
  archive.appendRow(['WeekKey',...h.main.rows[0]]);
  archive.appendRow(['2026-10-16',...h.main.rows[1].slice(0,11),4.44]);
  h.main.rows[2][7]='Invalid';
  const before=JSON.stringify(h.sheets);
  assert.throws(()=>h.context.manualArchive(),/practice duration/);
  assert.equal(JSON.stringify(h.sheets),before);
  h.main.rows[2][7]='1–3 years';
  const prior=JSON.stringify(h.sheets);
  const getRange=archive.getRange.bind(archive);
  archive.getRange=(...args)=>{
    const range=getRange(...args);
    range.setValues=()=>{throw new Error('Write failed');};
    return range;
  };
  assert.throws(()=>h.context.manualArchive(),/Write failed/);
  assert.equal(JSON.stringify(h.sheets),prior);
  archive.getRange=getRange;
  h.context.manualArchive();
  assert.deepEqual(archive.rows.slice(1).map(r=>r[12]),[2.8,3.01]);
});

test('Friday Analytics matches Ranking without writing sheets or returning individual ratings or IDs',async()=>{
  const h=setup();
  const db=h.context.SpreadsheetApp.openById('mock-id');
  const archive=db.insertSheet('Archive');
  archive.appendRow(['ArchieveTime','Name','Status','Gender','Score','RegID']);
  for(const [week,name,status='Active'] of [
    ['2026-09-25','Da Li'],['2026-10-02','DA'],['2026-10-02','Da Li'],
    ['2026-10-02','Kai'],['2026-10-09','Kai'],['2026-10-09','Sam'],
    ['2026-10-09','Jo','Cancelled'],['2026-10-05','Monday player']
  ]) archive.appendRow([week,name,status,'Male',3,'private-id']);
  const before=JSON.stringify(h.sheets);
  const data=await h.get('friday','analytics');
  assert.equal(data.ok,true);
  assert.equal(data.latestWeek,'2026-10-09');
  assert.ok(data.latest.n>0 && data.trend.length);
  assert.deepEqual(data.attendance,[{name:'Da Li',count:2},{name:'Kai',count:2},{name:'Sam',count:1}]);
  assert.equal(JSON.stringify(h.sheets),before);
  assert.equal((await h.get('monday','analytics')).ok,false);
  h.context.buildAttendanceRanking();
  assert.deepEqual(h.sheets.Ranking.rows.slice(1),data.attendance.map(p=>[p.name,p.count]));
  archive.appendRow(['2026-10-16','Sam','Active','Male',4,'private-id']);
  assert.equal((await h.get('friday','analytics')).attendance.find(p=>p.name==='Sam').count,2);
});

test('Legacy Friday archives with scores only still return statistics without an attendance list',async()=>{
  const h=setup();
  const archive=h.context.SpreadsheetApp.openById('mock-id').insertSheet('Archive');
  archive.appendRow(['WeekKey','Gender','Score']);
  archive.appendRow(['2026-10-09','Female',3]);
  const data=await h.get('friday','analytics');
  assert.equal(data.latest.n,1);
  assert.equal(data.attendance,undefined);
});

test('Attendance ranks distinct active Fridays, folds aliases and leaves unrelated columns intact',()=>{
  const h=setup();
  const archive=insertFridays(h,[['Alex Lee',3],[' Alex  Lee ',1],['Da Li',2],['Da',1],['Ben',1]]);
  archive.appendRow(['2026-10-05','Ben','Active']);
  archive.appendRow(['2026-10-02','Ben','Cancelled']);
  const ranking=h.context.SpreadsheetApp.openById('mock-id').insertSheet('Ranking');
  ranking.appendRow(['Name','Appearances','Note']);
  for(let i=0;i<5;i++) ranking.appendRow(['Stale',1,'keep']);
  h.context.buildAttendanceRanking();
  assert.deepEqual(ranking.rows.slice(1),[
    ['Alex Lee',3,'keep'],['Da Li',2,'keep'],['Ben',1,'keep'],['','','keep'],['','','keep']
  ]);
});

// Synthetic, non-identifying copy of the reviewed sheet dimensions and error pattern.
function legacyFridaySheets(){
  const h=setup('2026-12-21T12:00Z');
  const db=h.context.SpreadsheetApp.openById('mock-id');
  const archive=db.insertSheet('Archive'), ranking=db.insertSheet('Ranking');
  const headers=['Timestamp','Name','Gender','Throwing','Catch','Fitness','Experience','PracticeDuration','Preference','RegID','Status','Score'];
  h.main.rows[0]=headers;
  h.main.getRange(2,12).setFormula('=ARRAYFORMULA(D2:D)');
  h.main.getRange(3,12).setFormula('=E3');
  archive.appendRow(['ArchieveTime',...headers]);
  for(let i=0;i<407;i++){
    const week=new Date(Date.UTC(2026,1,13+7*Math.floor(i/14))).toISOString().slice(0,10);
    const broken=i%14===0 && i>=22*14 && i!==28*14;
    archive.appendRow([week,week,'Player '+(i%71),'Male',3,3,3,3,'1–3 years','Handler','test'+i,'Active',broken?'#REF!':4.44]);
  }
  ranking.appendRow(['Name','Appearances']);
  for(let i=0;i<115;i++) ranking.appendRow(['Old '+i,1]);
  return h;
}

test('Editor-only repair fixes only seven first-row errors, respects overrides, and can safely retry',()=>{
  const h=legacyFridaySheets();
  const action='repairFridayScoresAndRanking';
  const old=JSON.stringify(h.sheets);
  assert.equal(h.context.doGet({parameter:{action}}).ok,false);
  assert.equal(h.direct({action}).ok,false);
  assert.equal(JSON.stringify(h.sheets),old);
  const expected=JSON.parse(old).Archive.rows;
  for(const row of expected) if(row[12]==='#REF!') row[12]=3.01;
  assert.deepEqual({...h.context.repairFridayScoresAndRanking()},{repaired:7,ranked:71,appearances:407});
  assert.deepEqual(h.sheets.Archive.rows,expected);
  assert.equal(h.main.rows[1][11],h.context.fridayScoreFormula_(2));
  assert.equal(h.main.rows[2][11],'=E3');
  const ranking=h.sheets.Ranking.rows.slice(1).filter(r=>r[0]);
  assert.equal(ranking.length,71);
  ranking.forEach(([name,n],i)=>{
    assert.equal(n,i<52?6:5);
    assert.equal(n,Number(name.split(' ')[1])<52?6:5);
  });
  const after=JSON.stringify(h.sheets);
  assert.equal(h.context.repairFridayScoresAndRanking().repaired,0);
  assert.equal(JSON.stringify(h.sheets),after);
  h.sheets.Archive.rows[407][12]='#REF!';
  assert.equal(h.context.repairFridayScoresAndRanking().repaired,1);
  assert.equal(JSON.stringify(h.sheets),after);
});

test('Repair checks for unexpected changes before writing any score or ranking',()=>{
  for(const mutate of [
    s=>s.main.rows[1][1]='New signup',
    s=>s.main.rows[1][11]=4,
    s=>s.Archive.rows[0][2]='Wrong header',
    s=>s.Archive.rows.pop(),
    s=>s.Archive.rows[407][4]=6,
    s=>s.Archive.rows[407][0]='2026-01-05',
    s=>s.Archive.rows[407][12]=3,
    s=>s.Archive.rows[2][12]='#REF!',
    s=>s.Ranking.rows[0][0]='Wrong header',
    s=>s.Ranking.rows[1][1]='=A2',
    s=>s.Ranking.rows[1][2]='Unrelated'
  ]){
    const h=legacyFridaySheets();
    mutate(h.sheets);
    const before=JSON.stringify(h.sheets);
    assert.throws(()=>h.context.repairFridayScoresAndRanking());
    assert.equal(JSON.stringify(h.sheets),before);
  }
});

test("Friday registration still validates all scores and its gender field",async()=>{
  const h=setup("2026-10-14T12:00Z");
  for(const bad of [{gender:"invalid"},{throwing:"0"},{catch:"NaN"},{experience:"6"},{fitness:""}]){
    assert.equal((await h.post({...friday,...bad})).ok,false);
  }
  assert.equal((await h.get("friday")).count,0);
});
