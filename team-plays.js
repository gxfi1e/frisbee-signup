// Full-team drills. Positions use a right-handed forehand force, attacking up.
// Player moves are straight segments. An optional via point is the plant foot. A pass is
// [receiver, curveX, curveY, leadX, leadY] in the same field coordinates.
window.teamPlay = function teamPlay(id, size, second, scenario='swing') {
  const seven = size === 7;
  const back = seven ? 4 : 3;
  const handlers = {H1:[250,350], H2:[102,350], ...(seven ? {H3:[398,350]} : {})};
  const line = {};
  for (let i=1; i<=back; i++) line['C'+i] = [235,260-(i-1)*46];

  function vertical() {
    const tail = 'C'+back;
    const receiver = second ? 'C'+(back-1) : tail;
    const deep = 'C'+(back-(second ? 2 : 1));
    const plant = [235,line[tail][1]-34];
    const under = [369,252];
    const steps = [{
      cue:second
        ? [`${tail} sells the deep cut, plants and cuts under. H1 holds the disc when the lane closes.`,`${tail} 先向深区跑，蹬地急转回切。线路被封，H1 暂不出盘。`]
        : [`${tail} drives deep, plants and cuts sharply under. H1 leads the cut on the open side.`,`${tail} 从队尾直线向前，蹬地急转回切。H1 把盘送到开放侧的队友身前。`],
      active:[tail], via:{[tail]:plant}, moves:{[tail]:under},
      pass:second ? null : [tail,346,346,10,14]
    }];
    if (second) {
      const shift = {[tail]:[235,260],[receiver]:plant};
      for (let i=1; i<back-1; i++) shift['C'+i] = line['C'+(i+1)];
      steps.push({
        cue:[`${tail} clears to the front, closest to H1. As the stack moves up, ${receiver} heads deep.`,`${tail} 让出通道，回到靠近 H1 的队头。竖排整体前移，${receiver} 向深区启动。`],
        active:[tail,receiver],moves:shift
      },{
        cue:[`${receiver} plants and cuts back into the open lane. Catch in stride.`,`${receiver} 蹬地急转，沿刚腾出的通道回切，迎盘接住。`],
        active:[receiver],moves:{[receiver]:under},pass:[receiver,346,346,10,14]
      });
    }
    const follow = {H1:[289,301],H2:[118,293],...(seven?{H3:[419,308]}:{})};
    const remaining=Object.keys(line).filter(k=>k!==receiver);
    if (second) remaining.unshift(remaining.pop());
    remaining.forEach((k,i)=>follow[k]=[225,229-i*46]);
    steps.push({
      cue:[`${receiver} stops on the catch and dumps to H1. The stack advances.`,`${receiver} 接盘停稳，短传回给跟进的 H1。其余跑位手整体推进。`],
      active:[receiver,'H1'],moves:follow,pass:['H1',360,314,15,-8]
    },{
      cue:[`${receiver} clears wide after the dump. ${deep} shows an under, plants and sprints straight deep for H1’s huck.`,`${receiver} 回盘后立即拉到边路。${deep} 假装回切，急停转身，沿直线下底接 H1 的长传得分。`],
      active:[deep,receiver],via:{[deep]:[317,follow[deep][1]+41]},
      moves:{[deep]:[317,59],[receiver]:[441,220]},
      releaseAt:.43,pass:[deep,425,198,5,-16],score:true
    });
    return {start:{...handlers,...line},steps};
  }

  function horizontal() {
    const xs = seven ? [70,184,316,430] : [96,248,400];
    const start = {H1:[seven?211:166,349],H2:[349,345],...(seven?{H3:[76,342]}:{})};
    const order = xs.map((x,i)=>'C'+(i+1));
    order.forEach((id,i)=>start[id]=[xs[i],194]);
    const steps = [{
      cue:['Swing around the mark to H2. The cutters spread across the field.',
        '绕过封盘人转边给 H2。跑位手横向拉开，留出纵深空间。'],
      moves:{H2:[367,350]},active:['H1','H2'],pass:['H2',282,405,-17,0]
    }];

    // Each completed diamond swaps the two lanes. In 5v5 the returning wing
    // then shares the middle lane with the third cutter on the other side.
    function diamond(rightSide,outcome,y) {
      const i=rightSide ? back-2 : 0;
      const [left,right]=xs.slice(i,i+2), mid=(left+right)/2;
      const [far,near]=order.slice(i,i+2), active=[near,far];
      const height=y===194?64:51;
      const guide=[[left,y],[mid,y-height],[right,y],[mid,y+height]];
      const finish=outcome==='score', catchUnder=outcome==='catch';
      const moves=finish ? {[near]:[mid+12,y+height],[far]:[mid-32,y+2]}
                         : {[near]:[mid,y+height],[far]:[mid,y-height]};
      const cue=finish
        ? [`${near} cuts under first. ${far} fakes under, plants and cuts straight deep.`,`${near} 先回切。${far} 假装短切，蹬地急转，沿直线加速下底。`]
        : [`${near}, closer to the open side, cuts under first. ${far} goes deep a beat later. ${catchUnder?'Lead '+near+' for the catch.':'Neither is open. Hold the disc.'}`,
           `靠开放侧的 ${near} 先回切，${far} 晚半拍向深区跑。${catchUnder?'传到 '+near+' 身前接盘。':'两人都被跟住，暂不出盘。'}`];
      steps.push({
        cue,active,guide,moves,delay:{[far]:.13},
        via:{[near]:[right,y-32],[far]:[finish?mid-32:left,y+26]},
        releaseAt:.32,forehand:true,pass:catchUnder?[near,rightSide?434:seven?124:241,336,-10,14]:null
      });
      if (finish) {
        steps.push({
          cue:[`${near} fills ${far}’s starting spot. ${far} turns straight upfield to score.`,
            `${near} 补到 ${far} 原来的位置。${far} 折返后直接沿直线下底接盘得分。`],
          active,guide,moves:{[near]:[left,y],[far]:[mid-32,57]},
          pass:rightSide ? [far,385,220,16,-11] : [far,seven?184:252,183,10,-14],forehand:true,score:true
        });
        return;
      }
      [order[i],order[i+1]]=[near,far];
      if (!catchUnder) {
        steps.push({
          cue:[`No pass. ${near} and ${far} finish the diamond, swap lanes and clear the middle.`,
            `没有传盘机会。${near} 和 ${far} 跑完菱形另外两条边，交换位置，清空中路。`],
          active,guide,moves:{[near]:[left,y],[far]:[right,y]}
        });
        return;
      }
      const reset=rightSide?'H2':seven?'H3':'H1';
      const advance={H1:[seven?220:106,317],H2:[430,317],...(seven?{H3:[64,317]}:{})};
      order.forEach((key,n)=>{if(key!==near) advance[key]=[xs[n],148];});
      steps.push({
        cue:[`${near} stops on the catch. ${reset} follows up for the dump as the other cutters push upfield.`,
          `${near} 接盘停稳，短传回给跟进的 ${reset}。其他跑位手向前推进，重建横排。`],
        active:[near,reset],moves:advance,pass:rightSide ? [reset,380,321,-16,7] : [reset,mid-25,305,17,0]
      },{
        cue:[`After the dump, ${near} clears to the vacant lane. Reset the spacing before cutting again.`,
          `${near} 回盘后立即撤到空位。重新拉开间距，再发起下一轮跑位。`],
        active:[near],moves:{[near]:[left,148]}
      });
    }

    function swing(toRight,y) {
      const target=toRight?'H2':seven?'H3':'H1';
      const next=toRight ? back-2 : 0;
      const pair=order.slice(next,next+2).join(' + ');
      if (seven) steps.push({
        cue:['Swing through H1 while the first pair clears the lane.','先转到中路的 H1，刚跑完的两人让出通道。'],
        active:[toRight?'H3':'H2','H1'],moves:{H1:[217,y]},pass:['H1',toRight?131:306,y+48,toRight?-17:17,0]
      });
      const wing=order[1];
      steps.push({
        cue:seven ? [`Swing to ${target}. Activate ${pair} on the other side.`,`继续转边给 ${target}，由另一侧的 ${pair} 配合。`]
          : [`Swing to ${target}. The returning wing ${wing} joins the third cutter. Now ${pair} are active.`,
            `转边给 ${target}。回位的边路队员 ${wing} 与第三名队员搭档，轮到 ${pair} 配合。`],
        moves:{[target]:[toRight?377:seven?68:156,y]},active:[seven?'H1':toRight?'H1':'H2',target],
        pass:[target,toRight?292:seven?134:270,y+49,toRight?-17:17,0]
      });
    }
    if (second) {
      diamond(true,'covered',194);
      swing(false,345);
    }
    diamond(!second,'catch',194);
    diamond(!second,'covered',148);
    swing(second,304);
    diamond(second,'score',148);
    return {start,steps};
  }

  function manMark() {
    const start = {...handlers,...line,H2:[75,366],C1:[235,278]};
    if (seven) start.C3=[235,181];
    const shade = {};
    for (const [id,[x,y]] of Object.entries(start)) {
      if (id==='H1') continue;
      const side=id==='H3' ? -1 : 1;
      start['D'+id]=[x+side*32,y-19];
      shade['D'+id]=[x+side*42,y+5];
    }
    const tail='C'+back, defender='D'+tail;
    const steps=[{
      cue:['The mark takes away the break side. Cutter defenders shade open. Handler defenders stay between H1 and their resets.',
        '封盘人封住破防侧。跑位手的防守人守开放侧，控盘手的防守人站在 H1 与接应队员之间。'],
      active:['H1'],moves:shade
    }];
    if (!second) {
      steps.push({
        cue:[`${tail} sells the deep cut, then cuts hard under. The defender stays on the open side and reads H1’s throw.`,
          `${tail} 先向深区跑，再蹬地急转回切。防守人守在开放侧，观察 H1 的出盘。`],
        active:[tail],moves:{[tail]:[327,199],[defender]:[364,208]},
        via:{[tail]:[235,line[tail][1]-34],[defender]:[272,line[tail][1]-25]}
      },{
        cue:[`H1 throws an outside-in pass ahead of ${tail}. The defender cuts across the flight and blocks it before the catch.`,
          `H1 出外弧盘（OI），落点在 ${tail} 跑动前方。防守人抢先切入盘路，在接盘前拍落飞盘。`],
        active:[tail,defender],moves:{[tail]:[365,239],[defender]:[402,275]},
        pass:[tail,416,318,15,16],intercept:.78,blocked:true
      });
    } else {
      steps.push({
        cue:['C1 takes two hard steps toward the open side. The defender follows. H1 looks off the mark.',
          'C1 向开放侧快速垫两步，引防守人跟进。H1 先看开放侧，准备换侧出盘。'],
        active:['C1'],moves:{C1:[303,246],DC1:[340,255]}
      },{
        cue:['C1 plants and cuts to the break side. H1 pivots around the marker and leads C1 for the catch.',
          'C1 蹬地急转，斜切到破防侧。H1 跨步绕过封盘人，把盘送到 C1 身前。'],
        active:['C1','H1'],moves:{C1:[116,282],DC1:[159,266]},delay:{DC1:.13},
        pass:['C1',106,376,-15,8]
      },{
        cue:[`${tail} shows an under as C1 catches. C1 looks deep immediately. ${tail} plants and sprints straight into the end zone.`,
          `C1 接盘时，${tail} 假装回切。C1 直接长传，${tail} 急停转身，沿直线下底接盘得分。`],
        active:['C1',tail],via:{[tail]:[163,202],[defender]:[200,118]},
        moves:{[tail]:[163,57],[defender]:[191,90],DC2:[280,226]},
        releaseAt:.32,releaseFrom:[94,278],pass:[tail,49,132,-11,-14],score:true
      });
    }
    return {start,steps,man:true};
  }

  function zone() {
    const start = {...handlers,H2:[78,352],H3:[412,350],
      C1:[80,138],C2:[176,204],C3:[314,198],C4:[405,118],
      DP:[340,290],DC:[270,246],DL:[112,170],DM:[241,162],DR:[373,174],DD:[249,62]};
    const steps=[{
      cue:['The marker takes away the break side. The cup closes the middle and forces the throw toward the open sideline.',
        '封盘人封住破防侧，两名杯阵队友收紧中路，逼持盘人向开放侧边线出盘。'],
      moves:{DP:[316,300],DC:[267,289],DM:[251,174],DD:[270,65]},focus:'cup'
    },{
      cue:['As H1 swings to H3, the cup slides across. The near wing (W) takes away the next pass up the sideline.',
        'H1 转边给 H3 时，三名杯阵队员同步横移。近侧翼（W）封住 H3 沿边线向前的下一传。'],
      moves:{H3:[434,344],DP:[449,271],DC:[397,270],DL:[152,167],DM:[288,161],DR:[423,218],DD:[272,69],
        C1:[104,119],C2:[224,208],C3:[324,116],C4:[441,166]},
      pass:['H3',342,389,-17,0],focus:'mid'
    },{
      cue:['Trap H3 on the sideline. The marker turns to deny the reset. Keep the cup tight and protect the deep space.',
        '把 H3 困在边线。封盘人转身封回传，两名队友收紧杯阵，深区防守人留在跑位手身后。'],
      moves:{DP:[452,284],DC:[388,285],DL:[167,157],DM:[281,173],DR:[420,215],DD:[254,63],
        C2:[254,213],C3:[344,128],C4:[396,161]},
      focus:'trap'
    }];

    if (scenario==='break') {
      steps.push({
        cue:['The marker leans too far toward the reset. The middle cup defender chases C2, opening a gap.',
          '封盘人过度偏向回传侧，中间的杯阵队员又跟着 C2 离开。两人之间出现空隙。'],
        moves:{DC:[320,298],DP:[447,256],C2:[291,223]},focus:'gap'
      },{
        cue:['H3 breaks through the gap to C2. The cup is behind the disc and the middle is open.',
          'H3 把盘穿过缺口传给 C2。杯阵被甩在盘后，中路打开。'],
        active:['C2'],moves:{C2:[337,201],DM:[267,212],DD:[303,73]},
        pass:['C2',390,248,14,-9],focus:'gap'
      },{
        cue:['C2 throws immediately. C1 plants and goes straight deep before the deep defender can recover.',
          'C2 接盘后立即长传。C1 假装回切，蹬地直线下底，赶在深区防守人补位前接盘得分。'],
        active:['C1'],via:{C1:[91,151]},moves:{C1:[91,58],DD:[189,67],DL:[201,133],DM:[229,195]},
        releaseFrom:[329,178],pass:['C1',220,68,-9,-15],score:true,focus:'deep'
      });
    } else if (scenario==='swing' || scenario==='dump') {
      const swing=scenario==='swing';
      steps.push({
        cue:swing
          ? ['H2 goes wide for a swing. The mark stays tight. H3 reaches around it, but the throw sails past H2 and out.',
            'H2 向远侧拉开接转边。封盘人紧逼，H3 勉强绕防出盘，盘飞过 H2 出界。']
          : ['H1 drops behind H3 for a dump. The mark cuts off the easy reset and H3 throws too far behind H1.',
            'H1 后撤接短回传。封盘人封住回传线路，H3 仓促出盘，盘落在 H1 身后。'],
        active:[swing?'H2':'H1'],moves:swing?{H2:[69,309],H1:[254,311]}:{H1:[341,354]},
        releaseFrom:[419,376],pass:swing ? ['H2',186,409,-58,-4] : ['H1',365,409,-37,43],
        miss:true,focus:'sideline'
      });
    } else {
      const deep=scenario==='deep1'||scenario==='deep3';
      const [target,defender,run,stop,curve]={
        deep1:['C1','DD',[114,57],[163,83],[366,132]],
        deep3:['C3','DD',[332,57],[375,96],[388,161]],
        middle:['C2','DM',[279,226],[316,231],[420,251]],
        wing:['C4','DR',[380,155],[417,191],[430,232]]
      }[scenario];
      const role=deep?'deep defender':defender==='DM'?'middle defender':'near wing';
      const label=deep?'深区防守人':defender==='DM'?'中路防守人':'近侧翼';
      steps.push({
        cue:deep
          ? [`H3 forces a huck to ${target}. The ${role} reads the flight and knocks it down in front of ${target}.`,
             `H3 缺乏耐心，强行长传给 ${target}。${label} 提前判断盘路，抢在 ${target} 身前拍落飞盘。`]
          : [`H3 forces a pass through the cup to ${target}. The ${role} leaves their space to poach the lane and block the pass.`,
             `H3 强行穿透杯阵找 ${target}。${label} 离开原防区，切入传盘通道，协防封阻。`],
        active:[target,defender],moves:{[target]:run,[defender]:stop,...(scenario==='deep3' ? {DR:[454,215],C4:[450,134]} : {})},
        via:{[target]:deep?[run[0],run[1]+108]:[run[0]+(scenario==='wing'?30:-32),run[1]-45],
          ...(scenario==='deep3'?{DD:[369,54]}:{})},
        releaseFrom:[426,317],
        pass:[defender,...curve,16,5],blocked:true,focus:deep?'deep':'mid'
      });
    }
    return {start,steps,zone:true};
  }
  const play = id===8 ? vertical() : id===9 ? horizontal() : id===10 ? manMark() : zone();
  // Store the endpoints of each beat so stepping, mirroring and replay share the same poses.
  let owner='H1';
  let pose={...play.start,disc:[play.start.H1[0]+17,play.start.H1[1]]};
  for(const step of play.steps) {
    step.from=pose;
    step.holder=owner;
    pose={...pose,...step.moves};
    if(step.pass) {
      const [receiver,cx,cy,dx,dy]=step.pass;
      const [x,y]=pose[receiver];
      pose.disc=[x+dx,y+dy];
      if (step.intercept) {
        // The OI still aims in front of the cutter. Stop it at the defender's hand.
        const p=step.intercept, q=1-p;
        step.contact=[cx,cy].map((v,i)=>q*q*step.from.disc[i]+2*q*p*v+p*p*pose.disc[i]);
      }
      if (!step.blocked && !step.miss) owner=receiver;
    }
    step.receiver=owner;
    step.to=pose;
  }
  return play;
};
