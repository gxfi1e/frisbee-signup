(() => {
  const root = document.getElementById('tactics');
  const groups = [['Handlers', '控盘手配合'], ['Cutters', '跑位手配合'], ['End zone', '得分区战术'], ['Stacks','排阵进攻']];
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
        ['After the thrower pivots, cut diagonally back and catch the OI in stride at the reset handler’s starting spot.', '主控盘手换侧后，跑位手斜向回切，在副控盘手原来的位置直接接住外弧盘（OI）。', {C:handlers.S,disc:[155,288,228,320]}]
      ]]},
    {name:['V → Seven', 'V 字回切 → 横切'], start:vStart, steps:[vSetup],
      chances:[[vPass], ...vPasses.map(pass=>[fakeUnder,pass])]},
    {name:['V → Deep', 'V 字回切 → 深切'], start:vStart, steps:[vSetup],
      chances:[[vPass], [
        fakeUnder,
        ['Turn straight back deep. The thrower fakes on the break side, pivots back and sends an OI huck ahead.', '跑位手直接转身下底。主控盘手在破防侧做假动作，再转回开放侧，用 OI 长传到队友身前。', {C:[390,60],disc:[398,44,475,172]}, 'return']
      ]]},
    {name:['Isolation', '拉开单打'], goal:209, start:{...handlers,C1:[250,160],C2:[250,106],C3:[250,52]},
      directions:[['← Left','← 向左'],['Right →','向右 →']],
      choices:[['Score','得分'],['Swing','绕防转边'],['Dump','回传救盘']],
      get steps() {
        if (option===0) return scoreSteps(receiver);
        return [...clears,...(option===1 ? swing : dump)];
      }},
    {name:['Vertical stack','竖排进攻'],choices:[['First under','首次回切'],['Next under','轮转后回切']]},
    {name:['Horizontal stack','横排进攻'],choices:[['First pair','第一对接盘'],['Switch pairs','转边换组']]},
    {name:['Mark and Force Manman','封盘与逼盘 · 人盯人'],choices:[['Open-side block','开放侧封阻'],['Break throw','破防传盘']]},
    {name:['Zone defense','区域防守']}
  ];
  const forceTerm=['Open side / Break side', '开放侧 / 破防侧', 'The mark steers the thrower toward the open side. A throw to the side the marker protects is a break throw.', '封盘人引导持盘人出盘的一侧叫开放侧。封盘人试图封住的另一侧叫破防侧，传到这一侧的盘叫破防盘。'];
  const defenseTerms = [
    forceTerm,
    ['Mark / Force','封盘 / 逼盘方向','The black bar is the marker. Facing upfield, a right-handed thrower has the right side open on a forehand force and the left on a backhand force.', '黑色斜板代表封盘人。以右手持盘、面朝得分区为例，逼正手时右侧开放，逼反手时左侧开放。'],
    ['Man-to-man / Person defense','人盯人防守','Match your label. Guard cutters on their open side. When defending a reset, stay between your player and the thrower in this drill.', '深蓝色防守人按字母和编号对位。这组练习中，防跑位手时守住他的开放侧，防回传接应时站在他与持盘人之间。'],
    ['Block / Break throw','封阻 / 破防传盘','A block stops the pass before it reaches the cutter. A break throw gets past the marker to a teammate on the protected side.', '封阻是在接盘前把盘拦下。破防传盘是绕过封盘人，把盘送到破防侧的队友手中。'],
    ['Poach','协防抢断','A defender reads the throw and leaves their usual space to block a pass intended for another receiver.', '防守人预判传盘，暂时离开本来的防区，抢入传盘线路协防。'],
    ['Cup','杯阵','The marker and two cup defenders (C) move together to restrict forward throws. Only the marker stays close to the thrower.', '封盘人和另外两名杯阵队员（C）一起移动，限制向前传盘。只有封盘人贴近持盘人。'],
    ['Wings / Middle / Deep','两翼 / 中路 / 深区','Two wings (W) and a middle (M) cover gaps behind the cup. The deep (D) protects against long throws.', '两翼（W）和中路（M）协同保护杯阵身后的空当，深区防守人（D）防长传。']
  ];
  const terms = [
    forceTerm,
    ['V-cut / Clear','V 字切入 / 清空','Sell the first direction, plant firmly, then explode along a straight line. If the throw is off, clear the lane. On a catch, stop and look upfield. If the next pass is covered, reset and then fill the open space.', '先向一个方向加速，蹬地急转后沿直线摆脱。没有机会就及时让出通道。接盘后停稳，先看前场。向前的线路被封时，回传再补到空位。'],
    ['Active pair / Diamond','跑位搭档 / 菱形跑位','The active pair attacks opposite spaces. One cutter comes under while the other goes deep. If neither gets the disc, finish the diamond to clear the lane.', '轮到配合的两名跑位手沿菱形的两边跑动，一人回切，另一人深切。两人都没接到盘时，继续跑完菱形，让出通道。'],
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

  // Pause at the end of a setup step. Reveal only the part that answers the read.
  const courses = [
    {name:['Beginner','入门'], lessons:[
      {
        play:5, pause:0, focus:'C', title:['V-cut','V 字回切'],
        question:['You took three hard steps deep. The open side is free underneath. How do you get back to the disc?',
          '你已经向深区冲了三步，开放侧的短传空间空着。怎么回来接盘？'],
        answers:[['Loop back in a wide arc','绕大弧线回来'],['Plant and cut back sharply','蹬地变向，直线回切']], correct:1,
        hint:['A wide turn gives your defender time to follow. How could you change direction faster?',
          '绕大弯会给防守人跟上的时间。怎样能更快地改变方向？'],
        why:['A sharp turn creates separation. Run through the catch so the defender can’t step in front.',
          '急转能拉开距离。迎着盘跑到接稳为止，别停下来等盘。'],
        drill:['In pairs, mark a turning point with a cone. Take three strides deep, plant and catch on the move. Swap after three catches.',
          '两人一组，用标志碟设一个变向点。先冲三步，再蹬地回切，跑动中接盘。接稳三次后换位。']
      },
      {
        play:3, pause:0, focus:'S', title:['Short reset','短传接应'],
        question:['You’re the smaller red dot. Your defender cuts off the upline. The space behind the thrower is free. Where do you go?',
          '你是小红点。防守人封住了前插路线，持盘人身后没人。你往哪跑？'],
        answers:[['Cut behind the thrower','变向到持盘人身后'],['Keep going up the line','继续沿边线前插']], correct:0,
        hint:['The defender already owns that lane. Find a short pass the thrower can see.',
          '防守人已经抢占了这条线。找个持盘人看得见、能短传的位置。'],
        why:['Show your hands early. A short reset gives the next thrower time to look upfield.',
          '提前亮手示意。接到短回传后，你就有时间重新观察前场。'],
        drill:['Use a thrower, a reset and a defender. The defender takes away the upline or the reset. Take the free lane. Rotate after each rep.',
          '三人一组，持盘、接应、防守各一人。防守任选封前插或封回传，接应者读防守跑空位。每次轮换。']
      },
      {
        play:8, option:1, pause:0, through:2, focus:'C3', title:['Clear the lane','竖排清空'],
        question:['You’re C3. H1 holds the disc and C2 is ready to cut. How do you give C2 a clear lane?',
          '你是 C3。H1 没有出盘，C2 已经准备启动。你怎么给 C2 让路？'],
        answers:[['Wait in the lane for a pass','留在通道里等盘'],['Clear to the front of the stack','回到靠近 H1 的队头']], correct:1,
        hint:['If you stay, your defender stays too. Look at the space C2 needs to run into.',
          '你留下，防守人也会留下。看看 C2 接下来需要哪块空间。'],
        why:['Clear as hard as you cut. As you leave the lane, C2 can attack it without bringing two defenders together.',
          '清空和切入一样要快。你一让出通道，C2 就能启动，避免两名防守人挤在一起。'],
        drill:['One thrower and three cutters. The thrower looks off the first cut. The next cutter starts as the lane clears. Aim for three reps with no overlap.',
          '一人持盘，三人竖排。第一人回切时持盘人示意不传，通道一空第二人就启动。连做三轮，两人不抢同一条线。']
      },
      {
        play:10, pause:1, focus:'DC3', title:['Mark and force','封盘与逼盘'],
        question:['You’re the blue C3. The marker covers the break side. Which space do you protect as red C3 cuts under?',
          '你是蓝色 C3。封盘人负责破防侧，红色 C3 正在回切。你重点守哪里？'],
        answers:[['The open side, ahead of C3','C3 身前的开放侧'],['The break side, behind C3','C3 身后的破防侧']], correct:0,
        hint:['The black bar already covers one side. Which pass is easiest for H1?',
          '黑色斜板已经封住一侧。现在 H1 最容易往哪传？'],
        why:['The marker and the downfield defender split the work. Hold the open shoulder and play the disc only if the path is clear.',
          '封盘人和场上防守人分工。你守住对手靠开放侧的肩位，有安全空间再抢盘。'],
        drill:['Play 2v2. Call the force before the cut. Switch sides after three reps. Count every time the thrower has to look away, even without a block.',
          '两攻两防。先喊清逼盘方向，每三次换边。只要逼得持盘人放弃这条线就记一次，不必拍到盘。']
      }
    ]},
    {name:['Intermediate','进阶'], lessons:[
      {
        play:4, option:1, pause:1, focus:'C', title:['Upline covered','前插被封'],
        question:['The reset handler went upline. The thrower faked and pivoted away. As the cutter in the middle, where can you help?',
          '副控盘手已经前插，持盘人假传后转向另一侧。你是中间的跑位手，应该去哪接应？'],
        answers:[['Cut to the vacated reset spot','斜切到副控盘手原位'],['Follow the upline cut','跟着副控盘手前插']], correct:0,
        hint:['Two cuts up the same line bring both defenders. Which space just opened behind the first cut?',
          '同一路线会带来两名防守人。第一人前插后，哪里刚刚空出来了？'],
        why:['Read the pivot. Arrive on the move as the thrower turns to you, with no extra turn before the catch.',
          '看到持盘人换侧就启动。沿斜线直接迎盘，接盘前不用再拐弯。'],
        drill:['Use two handlers, a cutter and one defender on the reset. Alternate between an open and a covered upline. Check that only one receiver attacks each lane.',
          '两名控盘手、一名跑位手和一名防接应的队员。交替放开或封住前插，观察每条通道是否始终只有一人切入。']
      },
      {
        play:9, option:1, pause:1, through:4, focus:'C3', title:['Switch pairs','横排换组'],
        question:['C3 came under and C2 went deep. Both are covered. Before H2 swings across, what should the pair do?',
          'C3 回切、C2 深切，两人都没摆脱。H2 准备转边，这一对先做什么？'],
        answers:[['Reverse along the same lanes','沿原路折返再切一次'],['Finish the diamond and swap lanes','跑完菱形，交换通道']], correct:1,
        hint:['A return along the same line can crowd the next pass. Look at the two empty corners of the diamond.',
          '原路折返会挤占下一传的空间。看看菱形还空着的两个角。'],
        why:['C2 fills the wing. C3 comes back to the middle and pairs with C1 as the disc swings across.',
          'C2 补到边路。C3 回到中间，盘转移到另一侧时，和 C1 搭档启动。'],
        drill:['Set up 5v0. Hold the first pass to the cutters, then swing. Freeze on the catch and ask the next two cutters to call each other’s names.',
          '五人无防守演练。第一组跑位时先不传，等他们清空再转边。转边接稳时喊停，下一对互喊名字确认搭档。']
      },
      {
        play:10, option:1, size:7, pause:2, focus:'C4', title:['After a break','破防后衔接'],
        question:['C1 just caught the break throw. You’re red C4. If your defender follows your first step under and the deep lane opens, what next?',
          'C1 刚接到破防盘。你是红色 C4。如果你假装回切，防守人跟上来，身后有了空当，下一步怎么跑？'],
        answers:[['Keep coming toward C1','继续回切靠近 C1'],['Turn and sprint straight deep','转身直线下底']], correct:1,
        hint:['The defender is moving toward the disc. Which space will take longer for them to reach?',
          '防守人正朝飞盘移动。他要转身才能追回哪块空间？'],
        why:['Time the change of direction with C1’s catch. C1 looks deep immediately and throws only if the lane stays open.',
          '配合 C1 接盘的时机变向。C1 接稳立刻看深区，传盘线仍然安全才出长传。'],
        drill:['Use three attackers and a defender on the last cutter. Vary the defender’s depth. Reward a safe short pass just as much as a completion deep.',
          '三攻一防，防守人盯最后一名跑位手，交替守短或守深。安全短传和长传接稳同样得分。']
      },
      {
        play:11, pause:2, focus:'DM', title:['Sideline trap','边线夹击'],
        question:['H3 is trapped near the sideline and looks through the cup at C2. You’re M, the middle defender. What do you protect?',
          'H3 被困在边线，想穿过杯阵找 C2。你是中路防守人 M，应该重点保护哪里？'],
        answers:[['The passing lane to C2','通往 C2 的传盘线'],['The sideline beside the marker','封盘人旁边的边线']], correct:0,
        hint:['The cup already pressures H3. Who covers the space behind those three defenders?',
          '杯阵已经在给 H3 施压。谁来守住这三人身后的空当？'],
        why:['Stay behind the cup. Read the release and close the lane to C2 while the deep defender stays deep.',
          '留在杯阵身后，读出盘方向再封住 C2 的接盘线，让深区防守人继续守深。'],
        drill:['Play 4v4 in a narrow channel. Defend with a cup of three and one middle. After each swing, freeze and check who covers the gap behind the cup.',
          '缩窄场地打四对四。防守用三人杯阵加一名中路。每次转边后定格，检查谁在保护杯阵身后的缺口。']
      }
    ]}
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
  let steps, pieces, team, size=5;
  const zoneCases={
    swing:['Break swing out','破防转边出界'],
    dump:['Missed dump','短回传失误'],
    deep3:['Deep block · C3','深区封阻 · C3'],
    deep1:['Deep block · C1','深区封阻 · C1'],
    middle:['Middle poach · C2','中路协防 · C2'],
    wing:['Wing poach · C4','侧翼协防 · C4'],
    break:['Cup broken · Goal','打穿杯阵得分']
  };
  let scenario, zoneAuto=true, queue=[];
  function nextCase() {
    if (!queue.length) {
      queue=Object.keys(zoneCases);
      for(let i=queue.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
      if (queue.at(-1)===scenario) queue.unshift(queue.pop());
    }
    scenario=queue.pop();
  }
  const t = (en, cn) => zh ? cn : en;
  const groupIndex = () => selected < 4 ? 0 : selected < 7 ? 1 : selected < 8 ? 2 : selected < 10 ? 3 : 4;
  const stepText = i => t(`Step ${i+1} of ${steps.length}`, `第 ${i+1} 步，共 ${steps.length} 步`);
  const duration = 3600;
  let force = 0, receiver = 2;
  const hand = open => (open !== Boolean(force)) ? ['Forehand OI','正手 OI'] : ['Backhand OI','反手 OI'];
  const fieldX = x => force ? 500-x : x;
  const forceSides = [['Force forehand →','逼正手 →'],['← Force backhand','← 逼反手']];
  const colors = {run:'#ffe196', pass:'#8edbff'};

  function field(play) {
    const goal = play.goal || 72;
    const height = team ? 410 : 350;
    const [hx,hy] = play.start.H || play.start.H1;
    const breakSide = force ? t('BREAK SIDE →','破防侧 →') : t('← BREAK SIDE','← 破防侧');
    const openSide = force ? t('← OPEN SIDE','← 开放侧') : t('OPEN SIDE →','开放侧 →');
    return `<svg class="playField" viewBox="0 0 500 ${height}" role="img" aria-label="${t(...play.name)}" aria-describedby="${guide && !guide.solved?'lessonQuestion':'playMessage'}">
      <defs>
        <pattern id="fieldGrass" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="50" fill="#fff" fill-opacity=".035"/>
        </pattern>
        ${Object.entries(colors).map(([type,color]) => `<marker id="${type}Tip" viewBox="0 0 12 12" markerWidth="5" markerHeight="5" refX="10" refY="6" orient="auto"><path fill="${color}" d="M0 0L12 6 0 12 3 6Z"/></marker>`).join('')}
      </defs>
      <path d="M0 0H500V${height}H0Z" fill="url(#fieldGrass)"/>
      <rect x="20" width="460" height="${goal}" fill="#72bd8e" opacity=".33"/>
      <path d="M20 0V${height}M480 0V${height}M20 ${goal}H480" stroke="white" stroke-width="2" opacity=".8"/>
      <path d="M20 ${goal+65}h12m-12 65h12m-12 65h12M480 ${goal+65}h-12m12 65h-12m12 65h-12" stroke="white" stroke-width="2" opacity=".65"/>
      <path d="M16 ${goal}h8m452 0h8" stroke="#ffc06a" stroke-linecap="round" stroke-width="7"/>
      <g fill="#e1f3e9" font-size="16" font-weight="600" letter-spacing="1">
        <text x="${fieldX(37)}" y="26" text-anchor="${force?'end':'start'}" fill="#ffd2c9">${breakSide}</text>
        <text x="250" y="26" text-anchor="middle">${t('END ZONE ↑','得分区 ↑')}</text>
        <text x="${fieldX(463)}" y="26" text-anchor="${force?'start':'end'}" fill="#ffdf96">${openSide}</text>
      </g>
      ${team ? teamPieces(play) : `<g id="playRoutes"></g>
      <rect id="playMarker" x="-21" y="-5" width="42" height="10" rx="1" transform="translate(${fieldX(hx-24)} ${hy-39}) rotate(${force?34:-34})" fill="#101415" stroke="#fff" stroke-width="2"/>
      ${Object.keys(play.start).map(id => {
        const cutter = id.startsWith('C');
        return `<g id="player${id}">
          <circle cy="3" r="14" fill="#062625" opacity=".22"/>
          <circle r="${id === 'S' ? 11 : 15}" fill="${cutter ? '#135949' : '#f54343'}" stroke="#fff" stroke-width="2.5"/>
          ${cutter ? '<circle r="12.5" fill="none" stroke="#ff5454" stroke-width="4.5"/>' : ''}
          ${id.length===2 ? `<text text-anchor="middle" fill="white" font-size="17" y="6" font-weight="700">${id[1]}</text>` : ''}
        </g>`;
      }).join('')}`}
      <circle id="playerdisc" r="8" stroke="white" stroke-width="2.5" fill="#1372ff"/>
      ${team ? '<g id="playOutcome" opacity="0"></g>' : ''}
    </svg>`;
  }

  // Every route is absolute in field coordinates. A second coordinate pair is
  // the quadratic curve control point for throws that bend around the mark.
  function move(id,x,y) {
    find('#player'+id).setAttribute('transform',`translate(${x} ${y})`);
  }
  function teamPieces(play) {
    const players = Object.keys(play.start).map(id=>{
      const defender = id.startsWith('D');
      const cutter = id.startsWith('C');
      const label = !defender ? id : play.zone
        ? ({DC:'C',DP:'C',DL:'W',DM:'M',DR:'W',DD:'D'})[id] : id.slice(1);
      return `<g id="player${id}">
        <circle class="focusRing" r="20" stroke="#ffdb70" stroke-width="3" fill="none" opacity="0"/>
        <circle r="${defender ? 13 : 15}" fill="${defender ? '#192f50' : cutter ? '#135949' : '#e84445'}" stroke="${defender?'#a6dfff':'white'}" stroke-width="2"/>
        ${cutter ? '<circle r="13" fill="none" stroke="#ff6161" stroke-width="3.5"/>' : ''}
        <text fill="white" text-anchor="middle" y="5" font-size="${defender ? 14 : 15}" font-weight="700">${label}</text>
      </g>`;
    });
    return `<g id="coverage"></g>
      <g id="playRoutes"></g>
      ${players.join('')}
      <rect id="playMarker" x="${team.zone?-22:-17}" y="-4.5" width="${team.zone?44:34}" height="9" rx="1" fill="#101415" stroke="#fff" stroke-width="2"/>`;
  }

  function teamRoutes() {
    const s=steps[step], routes=[];
    pieces=[];
    if (team.man) find('#playerDC1 text').textContent=s.holder==='C1'?'H1':'C1';
    if (s.guide) {
      const points=s.guide.map(([x,y])=>fieldX(x)+','+y).join(' ');
      routes.push(`<polygon points="${points}" fill="#fff" fill-opacity=".05" stroke="#fff" stroke-opacity=".6" stroke-dasharray="3 6" stroke-width="2"/>`);
    }
    for (const [id,[x0,y0]] of Object.entries(s.from)) {
      const node=find('#player'+id);
      const disc=id==='disc';
      const [x,y]=s.to[id];
      const active=s.active?.includes(id);
      if (!disc) node.querySelector('.focusRing').setAttribute('opacity',active?1:0);
      const pivot=disc && s.pass && (s.forehand ? 1 : x-x0)*(x0-s.from[s.holder][0])<0;
      const release=disc && s.releaseFrom ? s.releaseFrom[0] : pivot ? 2*s.from[s.holder][0]-x0 : x0;
      const releaseY=disc && s.releaseFrom ? s.releaseFrom[1] : y0;
      const via=s.via?.[id];
      const delay=disc ? s.releaseAt ?? .23 : s.delay?.[id]||0;
      // Use the same two segments for the route and the moving player.
      const turn=via && Math.hypot(via[0]-x0,via[1]-y0);
      const split=via && turn/(turn+Math.hypot(x-via[0],y-via[1]));
      pieces.push({id,node,x0,y0,x,y,release,releaseY,delay,via,split});
      if ((id.startsWith('D') && !active) || (!via && Math.hypot(x-release,y-y0)<23)) continue;
      const type=disc?'pass':'run';
      const stroke=id.startsWith('D') ? '#a6dfff' : colors[type];
      const bend=disc ? `Q${fieldX(s.pass[1])} ${s.pass[2]} ` : via ? `L${fieldX(via[0])} ${via[1]}L` : 'L';
      const d=`M${fieldX(release)} ${releaseY}${bend}${fieldX(x)} ${y}`;
      routes.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${disc?3.5:2.8}" stroke-dasharray="${disc?'none':'7 6'}" opacity="${disc && s.intercept ? .5 : active||disc?1:.55}" marker-end="url(#${type}Tip)"/>`);
      if (disc && s.intercept) {
        const [,cx,cy]=s.pass;
        const [ix,iy]=s.contact;
        const ax=release+(cx-release)*s.intercept, ay=releaseY+(cy-releaseY)*s.intercept;
        routes.push(`<path d="M${fieldX(release)} ${releaseY}Q${fieldX(ax)} ${ay} ${fieldX(ix)} ${iy}" fill="none" stroke="${colors.pass}" stroke-width="3.5" marker-end="url(#passTip)"/>`);
      }
      if (via) routes.push(`<circle cx="${fieldX(via[0])}" cy="${via[1]}" r="4.5" fill="#ffe196"/>`);
    }
    find('#playRoutes').innerHTML=routes.join('');
    const cover=find('#coverage');
    if (team.zone) {
      cover.innerHTML=`<rect x="${force?21:400}" y="83" width="79" height="327" fill="#ffdf87" opacity="${s.holder==='H3' ? .18 : .09}"/>
        <path class="cup" stroke="#ffdf87" stroke-width="4" fill="none"/>
        <path class="mid" stroke="#acdffd" stroke-width="3" stroke-dasharray="7 5" fill="none"/>
        <ellipse class="deep" rx="62" ry="24" fill="#a6dfff" fill-opacity=".16" stroke="#acdffd" stroke-dasharray="5 4"/>`;
    } else if (team.man) {
      const [x,y]=s.from[s.holder];
      const axis=`M${fieldX(x)} ${y}V83`;
      cover.innerHTML=`<path d="${axis}H${fieldX(21)}V${y-80}Z" fill="#ff8c82" fill-opacity=".27"/>
        <path d="${axis}H${fieldX(479)}V${y-80}Z" fill="#ffdf80" fill-opacity=".23"/>
        <path d="${axis}" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-dasharray="5 6"/>`;
    } else cover.innerHTML='';
    const outcome=s.blocked ? t('BLOCK','封阻成功') : s.miss ? t('TURNOVER','传盘失误') : s.score ? t('GOAL','得分') : '';
    find('#playOutcome').innerHTML=outcome ? `<rect x="${s.miss?45:182}" y="${s.miss?42:374}" width="136" height="29" rx="14" fill="#0c3432"/>
      <text x="${s.miss?113:250}" y="${s.miss?62:394}" text-anchor="middle" fill="#ffe196" font-size="16" font-weight="700">${outcome}</text>` : '';
    if (s.blocked) {
      const [x,y]=s.contact || s.to.disc;
      cover.insertAdjacentHTML('beforeend',`<g id="blockImpact"><circle cx="${fieldX(x)}" cy="${y}" r="17" fill="none" stroke="#ffc359" stroke-width="7" stroke-dasharray="3 7.68"/></g>`);
    }
  }

  function drawTeamMotion() {
    const s=steps[step], time=elapsed/duration, pos={};
    const stop=s.pass ? .84 : 1;
    const fraction=start=>Math.min(1,Math.max(0,(time-start)/(stop-start)));
    const flight=fraction(s.releaseAt ?? .23);
    const mix=([x,y],[tx,ty],p)=>[x+(tx-x)*p,y+(ty-y)*p];
    for (const {id,x0,y0,x,y,release,releaseY,delay,via,split} of pieces) {
      const p=fraction(delay)*(id==='disc' ? s.intercept ?? 1 : 1), q=1-p;
      if (id==='disc' && s.releaseFrom && time<delay) {
        const progress=time/delay;
        pos[id]=mix([x0,y0],s.releaseFrom,progress);
        if (s.holder==='C2') pos[id][1]-=7*Math.sin(Math.PI*progress);
      } else if (release!==x0 && time<delay) {
        const angle=Math.PI*time/delay;
        pos[id]=[x0+(release-x0)*(1-Math.cos(angle))/2,y0+17*Math.sin(angle)];
      } else if (id==='disc' && s.pass) {
        pos[id]=[q*q*release+2*q*p*s.pass[1]+p*p*x,q*q*releaseY+2*q*p*s.pass[2]+p*p*y];
      } else if (via) {
        pos[id]=p<split ? mix([x0,y0],via,p/split) : mix(via,[x,y],(p-split)/(1-split));
      } else pos[id]=mix([x0,y0],[x,y],p);
    }
    // A stopped pass drops off the defender's hand instead of becoming a catch.
    if (s.blocked && time>stop) {
      const drop=(time-stop)/(1-stop);
      pos.disc[0]+=(team.zone?-7:7)*drop;
      pos.disc[1]+=14*drop*drop;
    }
    const plate=find('#playMarker');
    const mark=([x,y])=>[x-20,y-30];
    let marker=mark(pos[team.man || flight<.6 ? s.holder : s.receiver]);
    let angle=34, opacity=team.man || !s.pass ? 1 : Math.max(0,1-4*flight,s.score?0:4*flight-3);
    if (team.zone) {
      // Keep the mark on H3 for forced errors. Only a completed pass moves the cup.
      const [x,y]=s.holder==='H1' && s.pass ? mix(pos.H1,pos.H3,flight) : pos[s.holder];
      const trap=s.focus==='trap' ? fraction(0) : Number(s.holder==='H3');
      const loose=s.focus==='gap' ? (s.pass?1:fraction(0)) : 0;
      const slide=s.holder==='H1' && s.pass ? Math.sin(Math.PI*flight) : 0;
      pos.DC[1]-=24*slide;
      marker=[x-20-16*trap-12*loose,y-30+31*trap+28*loose-15*slide];
      angle=34+52*trap-28*loose;
      if (s.holder==='C2') marker=mix([386,373],[368,263],fraction(0));
      opacity=1;
    } else if (team.man && s.holder==='C1') {
      marker=mix(s.from.DC1,[150,261],fraction(0));
      pos.DC1=mix(mark(pos.H1),[215,327],fraction(0));
      angle=-34;
    }
    plate.setAttribute('transform',`translate(${fieldX(marker[0])} ${marker[1]}) rotate(${force?angle:-angle})`);
    plate.setAttribute('opacity',opacity);
    if(s.blocked) find('#blockImpact').setAttribute('opacity',flight>=.98?1:0);
    const result=find('#playOutcome');
    if (result) result.setAttribute('opacity',flight>=.985?1:0);
    for(const {id,node} of pieces) {
      const [x,y]=pos[id];
      node.setAttribute('transform',`translate(${fieldX(x)} ${y})`);
    }
    if (team.zone) {
      const point=([x,y])=>fieldX(x)+' '+y;
      const cup=find('#coverage .cup');
      cup.setAttribute('d',`M${point(marker)} ${s.focus==='gap'?'M':'L'}${point(pos.DC)} L${point(pos.DP)}`);
      if (s.holder==='C2') cup.setAttribute('visibility','hidden');
      find('#coverage .mid').setAttribute('d',`M${point(pos.DL)} L${point(pos.DM)} L${point(pos.DR)}`);
      find('#coverage .deep').setAttribute('transform',`translate(${point(pos.DD)})`);
      for (const role of ['cup','mid','deep']) find('#coverage .'+role).setAttribute('opacity',s.focus===role || s.focus==='trap' ? 1 : .58);
    }
  }

  function drawIndividualRoutes() {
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
      if (guide && !guide.solved && i>step) break;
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
  }

  function drawStep() {
    if (team) teamRoutes();
    else drawIndividualRoutes();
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
    if (team) return drawTeamMotion();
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

  function advanceStep() {
    step=(step+1)%steps.length;
    if (team?.zone && zoneAuto && step===0) {
      nextCase();
      render();
      return true;
    }
    return false;
  }
  function animate(now) {
    if (practiceDialog.open || trainingViewer.open) return;
    elapsed += last ? Math.min(now-last,100)*speed : 0;
    last = now;
    if(elapsed >= duration) {
      if (singleStep || (guide && step===steps.length-1)) return seek(step);
      elapsed -= duration;
      if (advanceStep()) return;
      drawStep();
    } else drawMotion();
    frame = requestAnimationFrame(animate);
  }
  const practiceDialog=document.getElementById('practiceDialog');
  const trainingViewer=document.getElementById('trainingViewer');
  trainingViewer.addEventListener('close',syncPlayback);
  practiceDialog.addEventListener('close',syncPlayback);
  function syncPlayback() {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && running && !practiceDialog.open && !trainingViewer.open) frame = requestAnimationFrame(animate);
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
  // Free play keeps its own place while the player works through a course.
  let guide;
  function startLesson(index) {
    guide.index=index;
    guide.lesson=guide.course.lessons[index];
    guide.retry=guide.solved=false;
    const lesson=guide.lesson;
    selected=lesson.play;
    option=lesson.option || 0;
    size=lesson.size || 5;
    if (selected===11) {
      scenario='middle';
      zoneAuto=false;
    }
    step=lesson.pause;
    elapsed=duration;
    running=singleStep=false;
    render();
    focusLesson('#lessonQuestion');
  }

  function focusLesson(selector) {
    find(selector).focus({preventScroll:true});
    root.scrollIntoView({block:'start'});
  }

  function exitCourse() {
    const {course,previous}=guide;
    ({selected,option,step,elapsed,size,force,speed,running,singleStep,scenario,zoneAuto}=previous);
    guide=null;
    render();
    focusLesson('[data-course="'+courses.indexOf(course)+'"]');
  }

  function answerLesson(index) {
    if (index!==guide.lesson.correct) {
      guide.retry=true;
      find('#lessonHint').hidden=false;
      find('[data-answer="'+index+'"]').setAttribute('aria-describedby','lessonHint');
      return;
    }
    guide.solved=true;
    step=guide.lesson.pause+1;
    elapsed=0;
    running=!reduceMotion.matches;
    render();
    focusLesson('#lessonWhy');
  }

  function lessonHeader() {
    const {course,index}=guide;
    const players=team?.zone?7:size;
    return `<div class="lessonHeader">
      <div>
        <h2 id="playHeading">${t(...course.name)} · ${index+1} / ${course.lessons.length}${team?' · '+players+'v'+players:''}</h2>
        <select id="lessonPicker" aria-label="${t('Choose a situation','选择跟练场景')}">
          ${course.lessons.map((item,i)=>`<option value="${i}" ${i===index?'selected':''}>${t(...item.title)}</option>`).join('')}
        </select>
      </div>
      <button type="button" id="lessonExit">${t('Exit','退出跟练')}</button>
    </div>`;
  }

  function lessonPanel() {
    const {lesson,retry}=guide;
    if (guide.solved) return `<div class="lessonWhy" id="lessonWhy" tabindex="-1">
      <strong>${t('Good read.','判断正确。')}</strong> ${t(...lesson.why)}
    </div>`;
    return `<div class="lessonQuiz" role="group" aria-labelledby="lessonQuestion">
      <p id="lessonQuestion" tabindex="-1">${t(...lesson.question)}</p>
      ${lesson.answers.map((answer,i)=>`<button type="button" data-answer="${i}" ${retry && i!==lesson.correct?'aria-describedby="lessonHint"':''}>
        <span aria-hidden="true">${i?'B':'A'}</span>${t(...answer)}</button>`).join('')}
      <div id="lessonHint" role="status" ${retry?'':'hidden'}>${t(...lesson.hint)}</div>
    </div>`;
  }

  function lessonFinish() {
    const last=guide.index===guide.course.lessons.length-1;
    return `<div id="lessonDrill">
      <strong>${t('Try it on the field','场上练法')}</strong>
      <p>${t(...guide.lesson.drill)}</p>
      <button type="button" id="lessonNext">${last?t('Back to playbook','返回战术板'):t('Next read →','下一题 →')}</button>
    </div>`;
  }

  function render() {
    const openTerms = find('details')?.open;
    const defense = selected>=10, group = groupIndex(), first = [0,4,7,8,10][group];
    if (selected===11 && !scenario) nextCase();
    team = selected>=8 ? window.teamPlay(selected,selected===11 ? 7 : size,option===1,scenario) : null;
    const play = team ? {...plays[selected],...team,goal:83} : plays[selected];
    const playButtons = buttons(plays.slice(first,[4,7,8,10,12][group]).map(p=>p.name),'play',selected,first);
    const format = size===5 ? t('2 handlers · 3 cutters','2 名控盘手 · 3 名跑位手') : t('3 handlers · 4 cutters','3 名控盘手 · 4 名跑位手');
    steps = play.chances ? [...play.steps,...play.chances[option]] : play.steps;
    if (guide?.lesson.through!=null) steps=steps.slice(0,guide.lesson.through+1);
    const firstChance = t('First chance','第一机会'), second = t('Second chance','第二机会');
    const scores = play.directions && option===0;
    const chances = play.chances?.map((route,i)=>hand(i===0 || route.at(-1)[3]==='return'));
    const cue = (s,i) => {
      if (team) return t(...s.cue);
      if (scores && i===steps.length-1) {
        return `<strong>${t('Cutter '+(receiver+1),(receiver+1)+' 号')} · ${t(...hand(scorePass(receiver).right))}</strong> ${t(...s)}`;
      }
      if (!chances) return t(...s);
      const next = i>play.steps.length;
      return `<strong>${next ? second : firstChance} · ${t(...chances[next?option:0])}</strong> ${t(...s)}`;
    };
    const control = (id, label) => `<button type="button" id="play${id}" title="${label}" aria-label="${label}">${icon(id.toLowerCase())}</button>`;
    const zoneMenu=team?.zone ? `<div class="zoneMenu">
      <select id="zoneCase" aria-label="${t('Zone scenario','联防案例')}">
        ${Object.entries(zoneCases).map(([key,label])=>`<option value="${key}" ${key===scenario?'selected':''}>${t(...label)}</option>`).join('')}
      </select>
      <button id="zoneAuto" type="button" aria-pressed="${zoneAuto}" title="${t('Play all seven scenarios in random order','随机播放全部七个案例')}">${t('Shuffle','随机轮播')}</button>
    </div>` : '';
    const navigation = guide ? lessonHeader() : `
      <div class="courseMenu">
        <strong>${t('Guided practice','战术跟练')}</strong>
        ${courses.map((c,i)=>`<button type="button" data-course="${i}">${t(...c.name)} <span aria-hidden="true">›</span></button>`).join('')}
      </div>
      <button type="button" id="compareCuts" aria-haspopup="dialog">
        <span aria-hidden="true">↔</span>${t('Mistakes & corrections','常见错误对比')}
        <span aria-hidden="true">›</span>
      </button>
      <h2 id="playHeading">${buttons([['Offensive playbook','进攻战术板'],['Defensive playbook','防守战术板']],'board',Number(defense))}</h2>
      <div class="playGroups" role="group" aria-label="${t('Play type','战术类别')}">${defense ? playButtons : buttons(groups,'group',group)}</div>
      ${!defense ? `<div class="playList" role="group" aria-label="${t('Play','战术')}">${playButtons}</div>` : ''}
      ${team?.zone ? `<div class="playFormat"><strong>7v7</strong> ${t('3 in the cup · 3 mids · 1 deep','3 人杯阵 · 3 人中场 · 1 人深区')}</div>${zoneMenu}`
        : team ? `<div class="playFormat" role="group" aria-label="${t('Team size','每队人数')}">
          ${[5,7].map(n=>`<button type="button" data-size="${n}" aria-pressed="${n===size}">${n}v${n}</button>`).join('')}
          <span>${format}</span>
        </div>` : ''}
      ${play.directions ? `<div class="playOption" role="group" aria-label="${t('First cut','1 号跑位')}">${t('First cut','1 号跑位')}${buttons(play.directions,'direction',direction ^ force)}</div>` : ''}
      ${play.choices ? `<div class="playOption" role="group" aria-label="${t('Variation','战术变化')}">${team ? t('Read','机会') : t('Variation','变化')}${buttons(play.choices,'choice',option)}</div>` : ''}
      ${chances ? `<div class="playChances">
        <div role="group" aria-label="${firstChance}"><span>${firstChance}</span>${buttons(chances.slice(0,1),'choice',option)}</div>
        <div role="group" aria-label="${second}"><span>${second}</span>${buttons(chances.slice(1),'choice',option,1)}</div>
      </div>` : ''}
      ${scores ? `<div class="playOption playScores" role="group" aria-label="${t('Scoring pass','得分传盘')}">${buttons([0,1,2].map(i=>hand(scorePass(i).right).map(label=>(i+1)+' · '+label)),'receiver',receiver)}</div>` : ''}
    `;
    const asking=guide && !guide.solved;
    root.innerHTML = `
      ${navigation}
      <div class="playForce" role="group" aria-label="${t('Force direction','逼盘方向')}">${buttons(forceSides,'force',force)}</div>
      ${field(play)}
      <div class="playKey${force?' mirrored':''}">
        <span><i></i>${team ? t('H · Handler','H · 控盘手') : t('Primary handler','主控盘手')}</span>
        ${play.start.S ? `<span><i class="support"></i>${t('Reset handler','副控盘手')}</span>` : ''}
        ${play.start.C || play.start.C1 ? `<span><i class="receiver"></i>${team ? t('C · Cutter','C · 跑位手') : t('Cutter','跑位手')}</span>` : ''}
        ${defense ? `<span><i class="defender"></i>${t('Defender','防守人')}</span>` : ''}
        <span><i class="marker"></i>${t('Marker','封盘人')}</span>
        ${asking || team ? `<span><i class="highlight"></i>${asking?t('You','你'):t('Active','重点队员')}</span>` : ''}
        <span><i class="disc"></i>${t('Disc','飞盘')}</span>
        ${team ? `<span><i class="plant"></i>${t('Plant','蹬地变向')}</span>` : ''}
        <span class="routes"><span><i class="run"></i>${t('Run','跑动')}</span><span><i class="pass"></i>${t('Throw','传盘')}</span></span>
      </div>
      ${team?.zone ? `<div class="zoneKey">${t('C · Cup　 W · Wing　 M · Middle　 D · Deep','C · 杯阵　 W · 侧翼　 M · 中路　 D · 深区')}</div>` : ''}
      ${guide?lessonPanel():''}
      <div ${asking?'hidden':''}>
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
      </div>
      ${guide?.solved?lessonFinish():''}
      <details ${openTerms?'open':''}>
        <summary>${defense ? t('Defensive terms','防守术语') : t('Offensive terms','进攻术语')}</summary>
        <dl>${(defense ? defenseTerms : terms).map(([key,label,en,cn])=>`<dt>${zh?label+' · ':''}${key}</dt><dd>${t(en,cn)}</dd>`).join('')}</dl>
      </details>`;
    drawStep();
    if (asking) {
      // Mark the player making the decision, without showing the next route.
      root.querySelectorAll('.focusRing').forEach(r=>r.setAttribute('opacity',0));
      find('#player'+guide.lesson.focus).insertAdjacentHTML('afterbegin',
        '<circle class="lessonFocus" r="20" fill="none" stroke="#ffdb70" stroke-width="3"/>');
    }
    syncPlayback();
  }

  root.addEventListener('change',e => {
    if (e.target.id==='lessonPicker') {
      startLesson(Number(e.target.value));
    } else if (e.target.id==='zoneCase') {
      scenario=e.target.value;
      zoneAuto=singleStep=false;
      queue=[];
      step=elapsed=0;
      render();
      find('#zoneCase').focus({preventScroll:true});
    } else if(e.target.matches('.playControls select')) speed=Number(e.target.value);
  });
  root.addEventListener('click',e => {
    const button=e.target.closest('button');
    if (!button) return;
    const {board,size:count,group,play,choice,direction:side,step:index,receiver:target} = button.dataset;
    if (button.dataset.course!=null) {
      guide={
        course:courses[Number(button.dataset.course)],
        previous:{selected,option,step,elapsed,size,force,speed,running,singleStep,scenario,zoneAuto}
      };
      startLesson(0);
    } else if (button.id==='lessonExit') exitCourse();
    else if (button.id==='lessonNext') {
      if (guide.index+1===guide.course.lessons.length) exitCourse();
      else startLesson(guide.index+1);
    } else if (button.dataset.answer!=null) answerLesson(Number(button.dataset.answer));
    else if (button.id==='zoneAuto') {
      zoneAuto=!zoneAuto;
      button.setAttribute('aria-pressed',String(zoneAuto));
    } else if (button.dataset.force!=null) {
      if (force===Number(button.dataset.force)) return;
      force=Number(button.dataset.force);
      render();
      find('[data-force][aria-pressed=true]').focus({preventScroll:true});
    } else if (board!=null || count!=null || group!=null || play!=null || choice!=null || side!=null || target!=null) {
      if (button.getAttribute('aria-pressed') === 'true') return;
      if(board!=null) selected = board==='1' ? 10 : 0;
      if(count!=null) size=Number(count);
      if(group!=null) selected = [0,4,7,8][group];
      if(play!=null) selected = Number(play);
      if(side!=null) direction=Number(side) ^ force;
      else if(target!=null) receiver=Number(target);
      else if(choice!=null) option=Number(choice);
      else if(count==null) option=plays[selected].chances ? 1 : 0;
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
        elapsed=0;
        if (advanceStep()) return;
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
