// Positions and cone spacing in metres. Attack to the right on a 50 × 20 field.
// A pass specifies receiver, release and catch fractions, then an optional bend.
window.trainingDrills = (() => {
  const pair={start:{1:[20,10],2:[30,10]},owner:'1',cones:[[20,12],[30,12]]};
  const basic={...pair,title:['Stationary & step-out throws','原地与跨步正反手'],steps:[
    {cue:['Stand still. 1 throws a flat backhand to 2 over 10 m.','两人相距 10 米。1 站立不跨步，用反手平盘传给 2。'],side:-1,pass:['2',.25,.85]},
    {cue:['2 throws a stationary forehand back to 1.','2 原地正手平盘回传给 1。'],side:-1,pass:['1',.25,.85]},
    {cue:['1 keeps the pivot foot planted, steps out and throws a backhand.','1 保持轴心脚不动，向反手侧跨步出盘。'],reach:2,side:-1,pass:['2',.38,.9]},
    {cue:['2 steps out on the forehand side. Switch forehand and backhand roles next round.','2 向正手侧跨步出盘。下一轮两人交换正反手。'],reach:2,side:-1,pass:['1',.38,.9]}
  ]};
  const distance={...pair,title:['Ten in a row · Add distance','连续十次 · 逐步拉远'],steps:[
    {cue:['Begin 10 m apart with backhands. Switch to forehands once steady.','先在 10 米距离练反手，稳定后换正手。'],side:-1,pass:['2',.2,.85]},
    {cue:['Choose a flat throw, IO or OI. Count ten consecutive completions per person.','直盘、IO、OI 均可。两人各连续传接成功 10 次。'],side:-1,pass:['1',.2,.85,26,6]},
    {cue:['After a set, both take four steps back. Reset the disc before the next set.','一组结束，两人各后退四步，站定后开始下一组。'],moves:{1:[17,10],2:[33,10]}},
    {cue:['Keep this distance only if both players can throw and catch consistently.','若双方都能稳定传接，再尝试退远。失误多就回到上一档距离。'],pass:['2',.24,.86]}
  ]};
  const curves={...pair,title:['Advanced throws · Both sides','进阶正反手 · 三种弧线'],
    steps:[-1,1].flatMap((side,i)=>['Flat','IO','OI'].map((shape,j)=>{
      const from=(i*3+j)%2===0?1:2;
      const release=from===1?side:-side;
      return {cue:[(i?'Forehand':'Backhand')+' · '+shape+'. Aim for the same catch point.',
        (i?'正手':'反手')+' · '+['直盘','内弧盘 IO','外弧盘 OI'][j]+'。瞄准同一个接盘点。'],
        side:release,reach:j===1?1.8:1.24,pass:[String(3-from),.23,.9,25,10+release*[0,-4,5][j]]};
    }))};
  const trio={
    title:['Three players · Backhands only','三人轮转 · 只练反手'],owner:'1',
    start:{1:[20,10],2:[22,12],3:[30,10]},cones:[[20,8],[30,12]],
    steps:[
      {cue:['2 marks 1. 1 throws a 10 m backhand to 3.','2 防 1。1 用反手传给相距 10 米的 3。'],marker:'2',side:-1,pass:['3',.25,.86]},
      {cue:['1 follows to mark 3. 2 fills 1’s spot to receive.','1 出盘后跑去防 3。2 补到 1 原来的点准备接盘。'],moves:{1:[28,8],2:[20,10]}},
      {cue:['3 throws a backhand to 2.','3 反手回传给 2。'],marker:'1',side:1,pass:['2',.25,.86]},
      {cue:['3 marks 2. 1 fills the far cone.','3 传完去防 2，1 补到远端接盘点。'],moves:{3:[22,12],1:[30,10]}},
      {cue:['2 throws a backhand to 1. Everyone has thrown, marked and received.','2 反手传给 1。每人都完成一次传盘、封盘和接盘。'],marker:'3',side:-1,pass:['1',.25,.86]},
      {cue:['2 marks 1. 3 is the next receiver. Keep rotating.','2 跟过去防 1。3 接下一盘，继续循环。'],moves:{2:[28,8],3:[20,10]}}
    ]
  };
  const square={
    title:['12 m square · Upline or return','12 米方框 · 前插或折返'],owner:'1',
    cones:[[19,4],[31,4],[31,16],[19,16]],start:{1:[19,16],2:[21,14],3:[31,4]},
    steps:[
      {cue:['Start diagonally opposite. 2 marks 1. 3 cuts across to the upline cone.','1 和 3 在对角，2 防 1。3 横向启动，跑到 1 正前方的角标。'],marker:'2',moves:{3:[31,16]}},
      {cue:['No throw. 3 plants and returns to the original cone for the pass.','1 没机会出盘，3 蹬地折返，在原角接盘。'],marker:'2',moves:{3:[31,4]},pass:['3',.28,.95,29,18],catchOffset:[-1.18,-.4]},
      {cue:['1 marks 3. 2 steps into 1’s old spot.','1 跑去防 3，2 补到 1 原来的位置。'],moves:{1:[29,6],2:[19,16]},via:{1:[25,17.8]}},
      {cue:['2 cuts across, then doubles back. 3 hits 2 on the return.','2 横切后折回原角，3 把盘传给 2。'],marker:'1',via:{2:[19,4]},moves:{2:[19,16]},side:-1,pass:['2',.56,.99,21,2],catchOffset:[1.18,.4]},
      {cue:['3 follows to mark 2. 1 fills the opposite corner.','3 跟出去防 2，1 回到对角准备接盘。'],moves:{3:[21,14],1:[31,4]},via:{3:[25,2.2]}},
      {cue:['This time the upline is open. 2 leads 1 to the cone. Rotate again.','这次前插线打开，2 传到 1 身前。随后 2 转防，继续轮换。'],marker:'3',moves:{1:[31,16]},pass:['1',.36,.96,26,18.5]}
    ]
  };
  function flow(open,inside=false) {
    const drill={title:open?['Flow · Hit the upline','流动 · 前插成功']:['Flow · Clear and fill','流动 · 清空与补位'],
      owner:'H1',force:true,start:{H1:[14,16],H2:[13,6],M:[16,14],C1:[41,10]},
      cones:[[14,16],[13,6],[41,10],[25,17]],queues:[[10,16],[9,6],[44,10]],steps:[
        {cue:['H1 is marked near the sideline. H2 starts just behind level and cuts upline. C1 waits.','H1 在边线附近持盘，M 封盘。H2 从平行稍靠后的位置前插，C1 先等。'],moves:{H2:[21,14.5]}}
      ]};
    if (open) drill.steps.push({cue:['The sideline is open. Lead H2 with an outside-in pass. C1 leaves the lane clear.','前插有机会，H1 用外弧盘传到 H2 身前。C1 让出通道。'],moves:{H2:[25,17]},pass:['H2',.1,.95,20,19.6]});
    else drill.steps.push(
      {cue:['H1 fakes and pivots. H2 clears deep. C1 reads the fake and immediately fills the vacated cone.','H1 假传换侧，H2 向深区清空。C1 看到收盘就启动，直奔 H2 原来的角标。'],moves:{H2:[28,16],C1:[31,60/7]},fake:true},
      {cue:['H2 stays clear. C1 runs straight through the catch. Reset the queues and rotate.','H2 继续拉开，C1 沿直线迎盘接稳。下一组从角标出发轮换。'],moves:{C1:[13,6],H2:[38,16]},side:-1,pass:['C1',.45,.98,8,11]}
    );
    if (inside) {
      drill.title=['Flow · Clear back inside','流动 · 中路后撤清空'];
      drill.steps[1].moves.H2=[22,10];
      drill.steps[1].cue=['H2 turns back toward the middle, away from the sideline. C1 attacks the vacant cone as H1 pivots.',
        'H2 从边线转向中路后撤，避开补位线。H1 转身时 C1 立刻启动。'];
      drill.steps[2].moves.H2=[18,11.8];
    }
    return drill;
  }
  function vCut(deep,hitBreak=false) {
    const target=deep?[47,4]:[29,16];
    const title=hitBreak?['V-cut · Hit the break','V 字切入 · 破防出盘']:
      deep?['V → Deep · Throw into space','V → 下底 · 长传到空当']:['V → Seven · Break to open','V → 横切 · 破防侧转开放侧'];
    const start={H1:[12,10],M:[14.6,7.8],H2:[7,10],C1:[35,10],D1:[36.5,12.5],C2:[41.4,10]};
    function rep(h,c,d) {
      const beats=[
        {cue:[`${d} guards ${c} on the open side, slightly deeper. ${c} takes a few hard steps deep.`,
          `${d} 在开放侧稍靠深区防 ${c}。${c} 先往深区跑几步。`],moves:{[c]:[39,10],[d]:[40,12.5]}}
      ];
      if(hitBreak) beats.push({
        cue:[`${c} plants and looks back. ${h} steps around the mark and leads ${c} to the break side.`,
          `${c} 蹬地变向，回头看 ${h}。${h} 跨步绕过封盘人，传到 ${c} 身前。`],
        moves:{[c]:[29,4],[d]:[32,7]},side:-1,reach:1.8,pass:[c,.32,.94,12,1]
      });
      else beats.push(
        {cue:[`${c} cuts under to the break side. ${d} gets in front and takes away the short pass. ${h} fakes and pivots.`,
          `${c} 向破防侧回切。${d} 抢到 ${c} 身前，封住短传。${h} 假传后转回开放侧。`],
          moves:{[c]:[29,4],[d]:[26.3,4.3]},via:{[d]:[31,9]},side:-1,fake:true},
        deep?{cue:[`${c} turns straight deep, leaving ${d} behind. ${h} throws a forehand OI huck only with the range and a clear lane.`,
            `${c} 转身直线下底，甩开身后的 ${d}。只有线路空出且 ${h} 有长传能力时，才用正手 OI 长传到身前。`],
          moves:{[c]:target,[d]:[42,5.5]},pass:[c,.22,.94,33,14],catchOffset:[1.03,.72]}:
          {cue:[`${c} plants and cuts across to the open side. With ${d} trailing, ${h} leads ${c} with a forehand OI.`,
            `${c} 急停横切到开放侧，${d} 落在身后。${h} 用正手 OI 把盘传到 ${c} 身前。`],
          moves:{[c]:target,[d]:[27.8,12.5]},pass:[c,.26,.94,23,19]}
      );
      return beats;
    }
    const first=rep('H1','C1','D1');
    if(!deep) first.push({
      cue:['C1 returns the disc to H1 before rejoining the line.','C1 接稳后回传给 H1，再准备回队尾。'],
      side:hitBreak?1:-1,pass:['H1',.2,.88,20,hitBreak?10:14.5],catchOffset:[1.1,.5]
    });
    const rotate={
      cue:deep?['C1 takes the disc to the back of the line. H1 marks H2, who has a fresh disc. D1 cuts next against C2.',
        'C1 带盘回队尾，H2 持新盘上前，H1 转封 H2。下一轮 D1 跑位，C2 防 D1。']:
        ['C1 goes to the back of the line. H1 leaves the disc at the cone and marks H2. D1 cuts next against C2.',
        'C1 空手回队尾。H1 把盘留在角标处，转去封 H2。下一轮 D1 跑位，C2 防 D1。'],
      moves:{M:[7,4],H1:start.M,H2:start.H1,D1:start.C1,C2:start.D1,C1:[45.6,10]},
      via:{M:[11,4],C1:deep?[47,8]:[44,hitBreak?3:17]},rotate:true
    };
    return {title,owner:'H1',force:true,start,
      cones:[start.H1,start.C1,[39,10],[29,4],...(hitBreak?[]:[target])],queues:[[5,10],[44.3,10]],carryDisc:deep,
      steps:[...first,rotate,...rep('H2','D1','C2').map(s=>({...s,second:true}))]};
  }
  return {basic,distance,curves,trio,square,flow:flow(false),inside:flow(false,true),upline:flow(true),
    break:vCut(false,true),seven:vCut(false),deep:vCut(true),...window.trainingTeams};
})();
