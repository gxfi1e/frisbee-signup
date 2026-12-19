// Keep the existing English form values and API payloads independent of the displayed language.
(() => {
  const ratings = {
    throwing: [
      "即使无人防守，短传也常不到位，经常丢掉盘权",
      "能完成反手短传，正手传盘或受防守干扰时容易失误",
      "比赛中能用正手和反手完成中短传，长传还不稳定",
      "面对贴身防守失误少，能稳定向空位长传，也能突破封堵传盘",
      "能主导进攻，在高强度对抗下仍能稳定突破封堵、精准长传，并控制失误风险"
    ],
    catch: [
      "无人干扰时也常漏接容易接的盘",
      "空位能接住，跑动中或传盘不到位时接盘较困难",
      "比赛中在空位或受到轻微干扰时通常能稳稳接住",
      "即使有人紧跟，也能在跑动中稳定接盘，关键时刻很少失手",
      "擅长争抢高盘和飞扑接盘，双方机会均等时也经常能抢到盘"
    ],
    fitness: [
      "很难打完一分，之后需要较长时间休息",
      "可以上场，但体能消耗快，需要频繁休息",
      "正常轮换休息时，能打大部分回合并保持稳定节奏",
      "能反复冲刺、快速恢复，连续打几分高强度对抗也能跟上",
      "能全程保持速度和耐力，比赛后段依然反应敏捷"
    ],
    experience: [
      "刚入门，正在学习规则和基本站位",
      "打过几次，了解基本规则和简单跑位",
      "经常参加约盘，熟悉基本攻防和对持盘人的防守",
      "参加过有组织的比赛，理解排阵、封堵方向和协防，能做出合理决策",
      "有竞技比赛经验，善于观察场上局势，能在压力下应变并组织攻防"
    ]
  };

  const phrases = {
    "Loading...": "加载中…",
    "Loading…": "加载中…",
    "Loading game info…": "正在加载比赛信息…",
    "Status pills (swipe)": "报名状态（可左右滑动）",
    "Checking status...": "正在查询报名状态…",
    "Status unavailable": "暂时无法获取报名状态",
    "UNKNOWN": "状态未知",
    "OPEN": "报名中",
    "CLOSED": "已截止",
    "FULL": "已满员",
    "OFF": "暂停报名",
    "CANCELLED": "已取消",
    "MODIFIED": "安排有调整",
    "NOT OPEN YET": "尚未开放",
    "Opens Wednesday at 3 PM": "周三 15:00 开放报名",
    "Opens Wed 3 PM": "周三 15:00 开放",
    "Registration: Wed 3:00 PM – Fri 3:00 PM · Jeddah time": "报名时间为周三 15:00 至周五 15:00（吉达时间）",
    "5v5 with substitutes · 14–24 players": "5 对 5，含替补 · 14–24 人",
    "Friday 7-10PM ·": "周五 19:00–22:00 ·",
    "KAUST Stadiums 🏟": "KAUST 运动场 🏟",
    "KAUST Stadium": "KAUST 运动场",
    "Bring: 💧 👟 🥏 🔥": "请带好水、运动鞋和飞盘 💧 👟 🥏",
    "Friday game cancelled ·": "周五比赛取消 ·",
    "Cancelled due to not enough players": "报名人数不足，比赛取消",
    "This Friday off": "本周五暂停报名",
    "Not enough players": "人数不足",
    "Registration off": "暂停报名",
    "Game cancelled": "比赛已取消",
    "Registration unavailable": "暂时无法报名",
    "Full": "已满员",
    "Registration closed": "报名已截止",
    "Register for modified session": "报名参加调整后的活动",
    "Time left: —": "剩余时间未定",
    "Registration is off this Friday": "本周五暂停报名",
    "Registration is turned off in config for this Friday.": "本周五暂停报名。",
    "This Friday has no open registration. Please check the announcement before coming.": "本周五不开放报名，请在出发前查看公告。",
    "Announcement": "公告",

    "Saved profile": "已保存的个人资料",
    "Your profile is saved on this browser when you submit.": "提交报名时，个人资料会自动保存在此浏览器中。",
    "Load saved profile": "填入已保存的资料",
    "Clear saved profile": "清除已保存的资料",
    "Auto-fill my saved profile next time": "下次自动填入已保存的资料",
    "No saved profile found on this browser yet.": "此浏览器中还没有保存你的资料。",
    "Saved profile loaded from this browser.": "已填入此浏览器中保存的资料。",
    "Loaded your saved profile from this browser.": "已自动填入此浏览器中保存的资料。",
    "No usable saved fields found.": "已保存的资料中没有可填入的内容。",
    "Saved profile is unreadable. Complete the form to save it again.": "无法读取已保存的资料，请重新填写并提交表单。",
    "Saved profile cleared from this browser.": "已清除此浏览器中保存的资料。",
    "Unable to clear the saved profile in this browser.": "无法清除此浏览器中保存的资料。",
    "Your saved profile will auto-fill next time.": "下次将自动填入已保存的资料。",
    "Auto-fill is off for future visits.": "已关闭自动填入。",
    "Unable to save this preference in this browser.": "无法在此浏览器中保存这项设置。",
    "Profile saved on this browser. Waiting for registration confirmation.": "资料已保存在此浏览器中，正在等待报名确认。",
    "This browser could not save your profile. Keep this page open until registration is confirmed.": "此浏览器无法保存资料。请保持页面打开，等待报名确认。",
    "Profile saved on this browser. Registration has not been confirmed; check the players list before submitting again.": "资料已保存在此浏览器中。尚未收到报名确认，请先查看已报名名单，以免重复提交。",
    "This browser could not save your profile. Registration has not been confirmed; check the players list before submitting again.": "此浏览器无法保存资料。尚未收到报名确认，请先查看已报名名单，以免重复提交。",
    "Profile saved on this browser.": "个人资料已保存在此浏览器中。",
    "Registration confirmed, but this browser could not save your profile. Keep your RegID for cancellation.": "报名成功。此浏览器无法保存资料，请记下报名编号（RegID），以便取消报名。",

    "Full Name *": "姓名（全名）*",
    "Full name": "请输入全名",
    "Select": "请选择",
    "Gender *": "性别 *",
    "Male": "男",
    "Female": "女",
    "Throwing *": "传盘能力 *",
    "Catch *": "接盘能力 *",
    "Fitness *": "体能 *",
    "Experience *": "比赛经验 *",
    "Preference *": "偏好位置 *",
    "Handler": "控盘手（Handler）",
    "Cutter": "跑位手（Cutter）",
    "Practice duration *": "练习飞盘的时长 *",
    "< 3 months": "不足 3 个月",
    "3–12 months": "3–12 个月",
    "1–3 years": "1–3 年",
    "3–5 years": "3–5 年",
    "> 5 years": "超过 5 年",

    "Submit": "提交报名",
    "Submitting…": "提交中…",
    "Submitting registration…": "正在提交报名…",
    "Please keep this page open.": "请保持页面打开。",
    "Do not close until you see confirmation.": "收到确认后再关闭页面。",
    "Submitting to Google Sheets…": "正在提交至 Google 表格…",
    "Still working… Google may be slow. Please wait.": "仍在处理，Google 表格响应较慢，请稍候。",
    "Almost done… Please keep this page open.": "即将完成，请保持页面打开。",
    "Please complete all required fields.": "请填写所有必填项。",
    "After you submit, a": "提交后，系统将生成报名编号",
    "will be generated and saved on this device. Keep it for cancellation. Please use your full name to avoid duplicate signups.": "并保存在此设备上。请记下编号，以便取消报名。请使用全名，避免与其他人重名。",
    "Copy RegID": "复制报名编号",
    "Saved on this device.": "已保存在此设备上。",
    "Submitted, but local save is unavailable in this browser.": "报名已提交，但无法在此浏览器保存编号。",
    "Cleared saved RegID.": "已清除保存的报名编号。",
    "No RegID saved yet.": "尚未保存报名编号。",
    "RegID copied ✅": "已复制报名编号 ✅",
    "✅ Submitted! RegID:": "✅ 报名成功！报名编号（RegID）",
    "✅ Updated! RegID:": "✅ 报名已更新！报名编号（RegID）",
    "Your ratings or matching history need an organizer review. Your registration is confirmed. Please tell the organizer if your ability or fitness has recently changed.": "报名成功。组织者需要核对你的评分或同名历史记录。若近期技术或体能有变化，请告知组织者。",
    "Not enough recent history for a rating comparison. Your registration is confirmed.": "报名成功。近期记录较少，暂时无法对比评分。",
    "The historical rating check could not be completed. Your registration is confirmed; please ask the organizer to review your ratings.": "报名成功。暂时无法核对历史评分，请联系组织者复核。",

    "Cancel registration": "取消报名",
    "Enter the same name and RegID used for the latest signup.": "请输入最近一次报名时使用的姓名和报名编号（RegID）。",
    "Name *": "姓名 *",
    "must match your signup name": "须与报名时填写的姓名一致",
    "RegID *": "报名编号（RegID）*",
    "e.g., FRI-20260212-ABCDEF12": "例如 FRI-20260212-ABCDEF12",
    "Cancel my registration": "确认取消报名",
    "Tip: your last RegID is saved on this device.": "上次报名的编号保存在此设备上。",
    "Please provide both Name and RegID.": "请填写姓名和报名编号。",
    "Cancelling…": "取消中…",
    "Cancelling registration…": "正在取消报名…",
    "✅ Cancelled.": "✅ 已取消报名。",
    "Cancellation could not be confirmed. Your saved RegID was kept.": "尚未确认是否取消成功。已保留你的报名编号。",
    "Cancel failed.": "取消报名失败。",
    "Registration failed.": "报名失败。",
    "Request failed": "请求失败",
    "The registration service returned a web page instead of a confirmation. Check the registered players list before submitting again.": "未收到有效的报名回执。请先查看已报名名单，以免重复提交。",
    "Registration confirmation is unavailable. Check the registered players list before submitting again.": "暂时无法确认报名结果。请先查看已报名名单，以免重复提交。",
    "The request may have been saved, but its confirmation could not be retrieved. Check the registered players list before submitting again.": "请求可能已处理，但未收到确认。请先查看已报名名单，以免重复提交。",
    "The request may have been saved, but confirmation could not be retrieved.": "请求可能已处理，但未收到确认。请先查看已报名名单，以免重复提交。",
    "The registration service is temporarily unavailable. Please try again later.": "报名服务暂时不可用，请稍后再试。",
    "The server response could not be read. Check the registered players list before trying again.": "无法读取服务器回复。请先查看已报名名单，以免重复提交。",
    "Request was sent, but registration could not be verified from the browser. Please refresh and check before submitting again.": "请求已发送，但此浏览器无法确认报名结果。请刷新页面查看已报名名单，以免重复提交。",
    "Confirmation timed out. The request may already have been saved. Check the registered players list before trying again.": "等待确认超时，系统可能已收到请求。请先查看已报名名单，以免重复提交。",
    "Unable to confirm the request because the connection was interrupted. Check the registered players list before trying again.": "连接中断，暂时无法确认结果。请先查看已报名名单，以免重复提交。",
    "Invalid signup request.": "提交的报名信息有误，请检查后重试。",
    "Invalid event.": "活动类型有误，请重新选择。",
    "name and regId required": "请填写姓名和报名编号。",
    "Active record not found (name/regId mismatch or already cancelled)": "未找到有效报名。请检查姓名和报名编号是否匹配，或确认是否已取消。",
    "missing required fields": "请填写所有必填项。",
    "Preference must be Handler or Cutter.": "请选择控盘手或跑位手作为偏好位置。",
    "Registration is full.": "报名人数已满。",
    "Registration is closed.": "当前不在报名时间内。",
    "This name is already registered. Please use your full name to avoid repeat registration with other people.": "此姓名已报名。请核对已报名名单，若与他人重名，请使用全名。",

    "Registered players": "已报名名单",
    "Show": "展开名单",
    "Hide": "收起名单",
    "Copy": "复制名单",
    "Loaded saved list.": "已显示上次保存的名单。",
    "Loaded.": "已加载名单。",
    "Updated.": "已更新。",
    "Showing saved list. Refresh later.": "正在显示上次保存的名单，请稍后刷新。",
    "Slow / failed. Tap Show again.": "加载失败，请重新展开名单。",
    "Copied.": "已复制。",
    "Copy failed.": "复制失败。",
    "Copy failed ❌": "复制失败 ❌",
    "Teams (auto after cutoff)": "分队（报名截止后自动生成）",
    "Teams are drawn after Friday 3 PM. With 14–23 players we form 2 teams. At": "周五 15:00 截止报名后自动分队。14–23 人分为 2 队，满",
    "players we form 4 teams.": "人分为 4 队。",
    "Teams available after cutoff": "报名截止后可查看分队",
    "Teams will be shown after cutoff.": "报名截止后可查看分队",
    "Refresh Teams": "刷新分队结果",
    "Refreshing…": "正在刷新…",
    "Teams unavailable": "暂时无法获取分队结果",
    "At least 14 players are required.": "至少需要 14 人才能开赛。",
    "Not generated yet": "尚未生成分队结果。",
    "This event has been archived and has no valid teams cache.": "本场比赛已归档，暂无可用的分队记录。",
    "Teams cache is corrupted": "无法读取缓存的分队记录。",
    "Copy teams text": "复制分队名单",
    "Share to WhatsApp": "分享到 WhatsApp",
    "✅ Teams copied to clipboard.": "✅ 分队名单已复制到剪贴板。",
    "❌ Copy failed.": "❌ 复制失败。",
    "↓ More below: Registered players · Teams · Analytics": "↓ 下方可查看报名名单、分队和统计",
    "More below": "下滑查看更多",
    "Go": "查看",
    "Scroll to sections below": "跳转到下方内容",
    "Close": "关闭",

    "Analytics": "数据统计",
    "(latest week + trends)": "（最近一周及历史趋势）",
    "Latest week": "最近一个比赛周",
    "Score Distribution": "综合评分分布",
    "Skill Level Distribution": "技术水平分布",
    "Male vs Female Avg": "男女球员平均分对比",
    "Score Percentiles": "评分统计与百分位数",
    "Weekly Avg & Std Trend": "每周平均分与标准差趋势",
    "Weekly Elite% Trend": "每周高水平球员占比",
    "No completed game week is available yet.": "暂无已结束的比赛数据。",
    "Loaded saved analytics. Weeks without games were skipped.": "已加载保存的统计数据，跳过了没有比赛的周。",
    "Loaded saved analytics.": "已加载保存的统计数据。",
    "Showing saved analytics. Refresh later.": "正在显示保存的统计数据，请稍后刷新。",
    "Updated - weeks without games were skipped.": "已更新，跳过了没有比赛的周。",
    "Analytics unavailable right now. Open this section again later.": "暂时无法加载统计数据，请稍后重新展开。",
    "Count": "人数",
    "Beginner": "入门",
    "Intermediate": "中级",
    "Advanced": "进阶",
    "Elite": "高水平",
    "Elite%": "高水平球员占比",
    "Avg": "平均分",
    "Std": "标准差",
    "Balance": "变异系数",
    "Min": "最低分",
    "Max": "最高分",
    "P25": "第 25 百分位",
    "P75": "第 75 百分位",
    "Median": "中位数",
    "Value": "数值",

    "KAUST air quality": "KAUST 空气质量",
    "Hourly PM": "逐小时浓度",
    "Local now": "本地实测",
    "Live monitor": "实时监测",
    "Now": "现在",
    "Loading PM forecast…": "正在加载颗粒物浓度预报…",
    "Loading PM forecast...": "正在加载颗粒物浓度预报…",
    "Decision source: loading...": "正在获取判断依据…",
    "Decision source: no live local source available.": "暂无本地实时监测数据。",
    "Unavailable": "暂无数据",
    "PM forecast is temporarily unavailable.": "暂时无法获取颗粒物浓度预报。",
    "Fri 7-10": "周五 19–22 时",
    "Fri eve | PM2.5": "周五晚 | PM2.5",
    "Local now | PM2.5": "本地实测 | PM2.5",
    "| Regular": "| 照常进行",
    "| Modified": "| 安排有调整",
    "| Delayed modified": "| 推迟开始",
    "| High": "| 浓度过高",
    "Daily trend": "每日趋势",
    "PM trend": "浓度趋势",
    "Daily mean PM2.5": "PM2.5 日均浓度",
    "Friday modified session ·": "周五活动安排有调整 ·",
    "Throwing: 8:00-8:30 PM": "传盘训练 20:00–20:30",
    "Game: 8:30-10:00 PM": "比赛 20:30–22:00",
    "Registration hidden automatically": "报名入口已自动关闭",
    "Live rule": "实测判定标准",
    "Forecast rule": "预报判定标准",
    "Live rule:": "实测判定标准",
    "Forecast rule:": "预报判定标准"
  };

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const sourceName = text => text.replace(" forecast", " 预报").replace(" live", " 实测");
  function translate(text) {
    if (Object.hasOwn(phrases, text)) return phrases[text];
    if (text.startsWith("Decision: ")) {
      return text.replace("Decision: Forecast", "依据预报").replace("Decision: No air-quality source", "无空气质量数据")
        .replace("Decision: ", "依据 ").replace(" final", " 最终实测").replace(" fallback", " 备用实测")
        .replace("Base: fixed caps", "基准为固定阈值").replace("Base: 2y Fri eve ", "基准为过去两年周五晚 ")
        .replace(/\b[A-Z][a-z]{2}\b/g, m => months.includes(m) ? (months.indexOf(m) + 1) + "月" : m)
        .replace("Local: unavailable", "暂无本地实测").replace("Local: ", "本地实测 ")
        .replace("Forecast: ", "预报来源 ");
    }
    const adjusted = "周五改为 20:00–20:30 练习传盘，20:30–22:00 比赛。";
    return text
      .replace(/^(\d+ \/ \d+) registered$/, "已报名 $1 人")
      .replace(/^(\d+)h left$/, "剩余 $1 小时")
      .replace(/^(\d+)m left$/, "剩余 $1 分钟")
      .replace(/^(\d+) players$/, "$1 人")
      .replace(/^Male: (\d+|—)\s+Female: (\d+|—)$/, "男 $1 人　女 $2 人")
      .replace(/^Handler: (\d+|—)\s+Cutter: (\d+|—)$/, "控盘手 $1 人　跑位手 $2 人")
      .replace(/^Registered players: (\d+)$/, "已报名 $1 人")
      .replace(/^Minimum needed: (\d+)$/, "至少需要 $1 人")
      .replace(/^Registration is closed and only (\d+) players signed up. At least (\d+) players are needed, so the Friday game is cancelled\.$/, "报名已截止，共 $1 人报名，未达到 $2 人的开赛要求。周五比赛取消。")
      .replace(/^Game cancelled: only (\d+) players registered. Minimum needed is (\d+)\.$/, "共 $1 人报名，未达到 $2 人的开赛要求，比赛取消。")
      .replace(/^✅ Teams ready \((\d+) teams \/ (\d+) players\)\.$/, "✅ 分队完成，共 $1 队，$2 人。")
      .replace(/^Team (\d+)$/, "第 $1 队")
      .replace(/^Players: (.+) \| Avg: (.+) \| Std: (.+) \| Elite: (.+)$/, "人数 $1 | 平均分 $2 | 标准差 $3 | 高水平球员占比 $4")
      .replace(/^Analytics unavailable: .+$/, "暂时无法加载统计数据，请稍后重新展开。")
      .replace(/^Network error: .+$/, "网络连接失败，请稍后重试。")
      .replace(/^(\d+) of 3 conditions$/, "满足以下 3 项中的 $1 项")
      .replace(/^Rank > (\d+)th pct$/, "超过历史第 $1 百分位")
      .replace(/^Decision source: (.+)$/, (_, source) => "判断依据为 " + sourceName(source))
      .replace(/^Forecast PM levels from (.+) are too dusty .+$/, (_, source) => sourceName(source) + "显示 19:00 颗粒物浓度过高，20:00 后有所改善。" + adjusted)
      .replace(/^(?:Current local|Forecast) PM levels from (.+) are above the regular range .+$/, (_, source) => sourceName(source) + "显示颗粒物浓度高于本季常规范围，尚未达到取消标准。" + adjusted)
      .replace(/^Outdoor play is cancelled because .+ PM levels from (.+) are too high .+PM2.5 is (.+) and (?:peak )?PM10 is (.+) ug\/m3,.+$/, (_, source, fine, coarse) => sourceName(source) + "显示颗粒物浓度超过本季限值（PM2.5 为 " + fine + "、PM10 为 " + coarse + " µg/m³），周五户外比赛取消。")
      .replace(/^Open-Meteo hourly PM is unavailable, so showing daily PM2.5 trend before Friday( and including [^.]+)?\.$/, (_, incl) => "暂无 Open-Meteo 逐小时预报，改为显示周五前的 PM2.5 日均浓度趋势" + (incl ? "（含周五）。" : "。"))
      .replace(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), ([A-Z][a-z]{2}) (\d+)(?: \(Fri\))?$/, (_, day, month, d) => (months.indexOf(month) + 1) + "月" + d + "日 周" + "日一二三四五六"[weekdays.indexOf(day)])
      .replace(/^(\d+) (AM|PM)$/, (_, h, part) => (Number(h) % 12 + (part === "PM" ? 12 : 0)) + ":00")
      .replace("ug/m3", "µg/m³").replace("n/a", "暂无数据")
      .replace("· Regular", "· 正常").replace("· Modified", "· 需调整").replace("· High", "· 过高");
  }

  // Only the display text changes. User-entered names, registration IDs and values stay intact.
  const originals = new WeakMap();
  function localize(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (!parent || parent.closest("script, style, .playerLine b, #teamsOutput li, #status b, [data-i18n-skip]")) return;
      const text = node.data.trim().replace(/\s+/g, " ");
      if (!text) return;
      const rating = parent.tagName === "OPTION" && ratings[parent.parentElement?.id]?.[Number(parent.value) - 1];
      const translated = rating ? parent.value + " — " + rating : translate(text);
      if (translated !== text) {
        originals.set(node, node.data);
        node.data = node.data.replace(node.data.trim(), () => translated);
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    for (const name of ["aria-label", "placeholder"]) {
      const attr = node.getAttributeNode(name);
      if (attr && Object.hasOwn(phrases, attr.value)) {
        originals.set(attr, attr.value);
        attr.value = phrases[attr.value];
      }
    }
    node.childNodes.forEach(localize);
  }

  function restore(node) {
    if (originals.has(node)) {
      node.nodeValue = originals.get(node);
      originals.delete(node);
    }
    if (node.attributes) Array.from(node.attributes).forEach(restore);
    node.childNodes.forEach(restore);
  }

  // A chart can load asynchronously when the user expands Analytics.
  const chartLabels = new WeakMap();
  function localizeChart(chart, zh) {
    if (!chart.canvas.closest("#fridayPage")) return;
    const data = chart.data;
    if (zh && !chartLabels.has(chart)) {
      chartLabels.set(chart, [data.labels, data.datasets.map(ds => ds.label)]);
      data.labels = data.labels.map(label => translate(String(label)));
      for (const ds of data.datasets) if (ds.label) ds.label = translate(ds.label);
    } else if (!zh && chartLabels.has(chart)) {
      const [labels, series] = chartLabels.get(chart);
      data.labels = labels;
      data.datasets.forEach((ds, i) => ds.label = series[i]);
      chartLabels.delete(chart);
    }
  }

  const page = document.getElementById("fridayPage");
  let chinese = false;
  function registerChartLanguage() {
    window.Chart?.register?.({
      id: "fridayLanguage",
      beforeInit(chart) { if (chinese) localizeChart(chart, true); }
    });
  }
  if (window.Chart) registerChartLanguage();
  else document.addEventListener("DOMContentLoaded", registerChartLanguage, {once: true});

  // Friday renders API results by assigning textContent or innerHTML. Translate new nodes
  // only. Our text-node edits are characterData changes and do not retrigger this observer.
  const updates = new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(localize);
  });
  window.setFridayLanguage = zh => {
    if (chinese === zh) return;
    chinese = zh;
    updates.disconnect();
    const render = zh ? localize : restore;
    render(page);
    const close = document.getElementById("pickClose");
    if (close) render(close);
    for (const canvas of page.querySelectorAll("canvas")) {
      const chart = window.Chart?.getChart?.(canvas);
      if (chart) {
        localizeChart(chart, zh);
        chart.update("none");
      }
    }
    if (zh) updates.observe(page, {childList: true, subtree: true});
  };
})();
