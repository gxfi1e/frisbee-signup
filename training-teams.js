// Five attackers on a 50 × 20 m field. The goal line is at x = 45 m.
window.trainingTeams = {
  vertical:{
    title:['Vertical stack · Clear and continue','竖排进攻 · 清空与衔接'],
    start:{H1:[11,11],H2:[10,4.5],C1:[20,9],C2:[25,9],C3:[30,9]},
    owner:'H1',
    cones:[[19,2],[19,18],[34,2],[34,18]],
    steps:[{
      cue:['C3 starts from the back, sells the deep cut and plants to come under. H1 holds the disc.',
        '队尾 C3 先向深区加速，再蹬地急转回切。H1 暂不出盘。'],
      via:{C3:[34,9]},moves:{C3:[23,15.5]}
    },{
      cue:['C3 clears to the front, closest to H1. C1 moves up as C2 starts deep.',
        'C3 迅速清空，回到靠近 H1 的队头。C1 前移，C2 向深区启动。'],
      moves:{C3:[23,9],C1:[28,9],C2:[34,9]}
    },{
      cue:['C2 turns sharply into the open lane. H1 leads C2 for a running catch.',
        'C2 急转，沿刚腾出的通道回切。H1 把盘送到 C2 身前。'],
      moves:{C2:[24,15.5]},pass:['C2',.27,.86,16,17]
    },{
      cue:['C2 stops on the catch. H1 follows for a short reset as the stack moves up.',
        'C2 接稳停下，短传回给跟进接应的 H1。其余队员整体推进。'],
      moves:{H1:[19.5,12],H2:[18.5,4.5],C3:[28,9],C1:[34,9]},pass:['H1',.45,.92,21,15.6]
    },{
      cue:['C2 clears wide. C1 fakes under and sprints straight deep. H1 hucks only if C1 is open and in range.',
        'C2 拉到边路清空。C1 假装回切，转身直线下底。C1 摆脱防守、H1 有把握传到时，再出长传。'],
      via:{C1:[31,13]},moves:{C1:[47,13],C2:[26,17.5],C3:[33,9]},pass:['C1',.34,.93,33,17],catchOffset:[.45,1.3]
    }]
  },
  endzone:{
    title:['End zone · Isolate the third cutter','得分区 · 为第三人拉开空间'],
    start:{H1:[37,11.5],H2:[37,5.5],M:[39,9.8],C1:[45.5,13],C2:[47,11],C3:[48.5,9]},
    owner:'H1',
    cones:[[37,2],[37,18],[45,1.6],[45,18.4]],
    steps:[{
      cue:['H2 stays level with H1 for a reset. C1 picks a side and cuts across the front of the end zone.',
        'H2 与 H1 平行站位，准备接应。C1 自选一侧，沿得分区前沿横切。'],
      moves:{C1:[46.5,16.5]}
    },{
      cue:['C2 reads C1 and cuts to the opposite side. C3 waits for the middle to clear.',
        'C2 看清 C1 的方向再往另一侧横切。C3 等中路腾空。'],
      via:{C2:[45.5,10.5]},moves:{C2:[46.5,3.5]}
    },{
      cue:['C3 attacks the front of the end zone. H1 leads C3 for the goal. If the lane closes, reset to H2.',
        'C3 迎盘回切，留在得分线内接 H1 的盘得分。如果中路被封，H1 就回传给 H2。'],
      moves:{C3:[46.3,11.5]},pass:['C3',.25,.91,41,15]
    }]
  }
};
