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

test('Monday publishes only active, current-week topic totals from the cutoff until midnight', async()=>{
  const h=setup();
  await h.post(monday);
  await h.post({...monday,name:'Another',skills:['defense','moving','basics']});
  await h.post({...monday,name:'Flexible',skills:['any']});
  const cancelled=await h.post({...monday,name:'Out',skills:['advanced']});
  await h.post({event:'monday',action:'cancel',name:'Out',regId:cancelled.regId});
  h.setTime('2026-10-12T11:59:59Z');
  assert.equal((await h.get('monday')).topicCounts,undefined);
  h.setTime('2026-10-12T12:00:00Z');
  const status=await h.get('monday');
  assert.equal(status.count,3);
  assert.deepEqual(status.topicCounts,{basics:1,advanced:0,moving:2,stacks:0,defense:1,other:1,any:1});
  assert.doesNotMatch(JSON.stringify(status),/Sprint starts|Test Player|MON-|skills|level|comment/);
  assert.deepEqual((await h.get('monday','players')).players,[{name:monday.name},{name:'Another'},{name:'Flexible'}]);
  assert.equal((await h.get('friday')).topicCounts,undefined);
  h.setTime('2026-10-12T21:00Z');
  assert.equal((await h.get('monday')).topicCounts,undefined);
  h.setTime('2026-10-19T12:00Z');
  assert.deepEqual((await h.get('monday')).topicCounts,{basics:0,advanced:0,moving:0,stacks:0,defense:0,other:0,any:0});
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

test("Friday registration still validates all scores and its gender field",async()=>{
  const h=setup("2026-10-14T12:00Z");
  for(const bad of [{gender:"invalid"},{throwing:"0"},{catch:"NaN"},{experience:"6"},{fitness:""}]){
    assert.equal((await h.post({...friday,...bad})).ok,false);
  }
  assert.equal((await h.get("friday")).count,0);
});
