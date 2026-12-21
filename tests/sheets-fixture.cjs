const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// In-memory Sheets + Apps Script runtime. No requests leave the test process.
class Sheet {
  constructor(rows=[]) { this.rows=rows; }
  getName(){return this.name || 'main';}
  getLastRow(){return this.rows.length;}
  getLastColumn(){return Math.max(0,...this.rows.map(r=>r.length));}
  getMaxRows(){return this.rows.length+2;}
  getMaxColumns(){return 30;}
  appendRow(row){this.rows.push(row);}
  deleteRow(row){this.rows.splice(row-1,1);}
  getRange(r,c,n=1,m=1){
    const cells = (fn) => Array.from({length:n}, (_,i)=>Array.from({length:m}, (_,j)=>fn(i,j)));
    const write = values => cells((i,j)=>{this.rows[r+i-1] ??= [];this.rows[r+i-1][c+j-1]=values[i][j];});
    return {
      getValues:()=>cells((i,j)=>this.rows[r+i-1]?.[c+j-1] ?? ''),
      getValue:()=>this.rows[r-1]?.[c-1],
      setValue:v=>write([[v]]), setValues:write,
      getFormula:()=>String(this.rows[r-1]?.[c-1] || '').startsWith('=') ? this.rows[r-1][c-1] : '',
      getFormulas:()=>cells((i,j)=>this.getRange(r+i,c+j).getFormula()),
      setFormula:v=>write([[v]]),
      clearContent:()=>write(cells(()=>''))
    };
  }
}

function setup(time='2026-10-10T17:00Z') {
  const source = fs.readFileSync(path.join(__dirname, "../apps-script/Code.gs"), "utf8");
  const proxy = fs.readFileSync(path.join(__dirname, "../api/signup.js"), "utf8");
  let now=time, locked=false;
  const main=new Sheet([['Timestamp','Name']]);
  const sheets={main}, props={SHEET_ID:'mock-id'};
  const db={
    getSheets:()=>Object.values(sheets),
    getSheetByName:name=>sheets[name],
    insertSheet:name=>sheets[name]=Object.assign(new Sheet(),{name})
  };
  class Clock extends Date {constructor(...args){super(...(args.length ? args : [now]));}}
  const context={
    Date:Clock, Logger:{log(){}}, Session:{getScriptTimeZone:()=>'Asia/Riyadh'},
    Utilities:{formatDate:d=>new Date(+d+3*3600000).toISOString().slice(0,10)},
    SpreadsheetApp:{openById:id=>{assert.equal(id,'mock-id');return db;}, flush(){}},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:str=>({setMimeType:()=>JSON.parse(str)})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})},
    LockService:{getScriptLock:()=>({waitLock(){assert.ok(!locked);locked=true;},releaseLock(){locked=false;}})}
  };
  vm.runInNewContext(source,context);
  let calls=0;
  const server={module:{exports:{}},require:()=>({endpoint:'https://script.google.com/mock'}), URL,Buffer,AbortController,setTimeout,clearTimeout,
    fetch:async(url,opts)=>{
      calls++;
      const result=opts.method==='POST' ? context.doPost({postData:{contents:opts.body}}) : context.doGet({parameter:Object.fromEntries(url.searchParams)});
      return Response.json(result);
    }
  };
  vm.runInNewContext(proxy,server);
  const request=async req=>{
    let result;
    await server.module.exports(req,{setHeader(){},end(str){result=JSON.parse(str);}});
    assert.equal(locked,false);
    return result;
  };
  return {context,main,sheets,setTime:t=>now=t, calls:()=>calls,
    get:(event,action='status')=>request({method:'GET',url:'/api/signup?action='+action+'&event='+event}),
    post:body=>request({method:'POST',body}),
    direct:body=>context.doPost({postData:{contents:JSON.stringify(body)}})};
}

module.exports={setup};
