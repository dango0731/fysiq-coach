/* =========================================================================
   DATA / CONSTANTS
   ========================================================================= */
const GOAL_DATE = '2027-02-21'; // 熊本城マラソン 本番日(2026-10-19 ユーザーからもらったマラソン練習表の最終週から確定。旧日付2027-03-07は誤りだったため修正)
const LS_PREFIX = 'fysiq_';
const TODAY_ISO = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD local

/* =========================================================================
   ハイブリッドトレーニング週間メニュー(2026-09-27 ユーザーと合意した内容)
   ・月/水/木/日はZone 2(有酸素ベース)中心のラン、木曜がメインラン(時間ベース、
     60分→75→90→120分と段階的に延長)
   ・火/日は基本休養(日曜は疲労が少なければ任意の軽いジョグ30分程度)
   ・長期目標: 熊本城マラソン サブ4、ベンチプレス100kg、筋肉量を維持しつつ持久力を伸ばす
   ========================================================================= */
const GROUP_LIFTS = {
  back:[ // 月曜: 背中 + Zone 2
    {name:'ラットプルダウン', targetReps:10, sets:3, starter:45, core:true},
    {name:'ローイング', targetReps:10, sets:3, starter:45, core:true},
    {name:'懸垂', targetReps:8, sets:3, starter:0, core:true},
    {name:'リアデルト', targetReps:13, sets:3, starter:7.5},
    {name:'アームカール', targetReps:12, sets:3, starter:12.5}],
  chest_heavy:[ // 水曜: 胸 + 軽いラン
    {name:'ベンチプレス', targetReps:6, sets:4, compound:true, big3:'bench', core:true},
    {name:'インクラインダンベルプレス', targetReps:10, sets:3, starter:20, core:true},
    {name:'チェストプレス', targetReps:10, sets:3, starter:20, core:true},
    {name:'サイドレイズ', targetReps:13, sets:3, starter:7.5},
    {name:'トライセプスプッシュダウン', targetReps:12, sets:3, starter:20}],
  legs:[ // 金曜: 脚トレ (RPE7〜8、限界まで追い込まない)
    {name:'スクワット', targetReps:6, sets:3, compound:true, big3:'squat', core:true},
    {name:'レッグプレス', targetReps:10, sets:3, starter:80, core:true},
    {name:'レッグカール', targetReps:12, sets:3, starter:25, core:true},
    {name:'カーフレイズ', targetReps:15, sets:3, starter:40}],
  chest_volume:[ // 土曜: 胸 + サッカー/フットサル(疲労が強ければ軽めに)
    {name:'ベンチプレス', targetReps:10, sets:3, compound:true, big3:'bench', core:true},
    {name:'インクラインダンベルプレス', targetReps:10, sets:3, starter:15, core:true},
    {name:'チェストプレス', targetReps:10, sets:3, starter:15, core:true},
    {name:'サイドレイズ', targetReps:13, sets:3, starter:7},
    {name:'トライセプスプッシュダウン', targetReps:12, sets:3, starter:18}],
  deadlift_day:[
    {name:'デッドリフト', targetReps:5, sets:3, compound:true, big3:'deadlift'}],
};
// 「種目を追加」時に部位ごとで出すおすすめ種目(固定メニューの代替・バリエーション)。
// トレーニングシートを開いた時だけ表示する(ホーム画面には出さない)。
const EXERCISE_SUGGESTIONS = {
  back: ['シーテッドロー','ダンベルロー','ワンハンドダンベルロー','リアデルトフライ','ダンベルカール'],
  chest_heavy: ['ダンベルベンチプレス','ペックフライ','ダンベルフライ','ケーブルクロスオーバー','ショルダープレス'],
  chest_volume: ['ダンベルベンチプレス','ペックフライ','ダンベルフライ','ケーブルクロスオーバー','ショルダープレス'],
  legs: ['レッグエクステンション'],
  deadlift_day: [],
};
const DAY_PLANS = {
  1:{label:'背中 + Zone 2', group:'back', lifts:GROUP_LIFTS.back,
     run:{minMin:30, minMax:30, hrLow:120, hrHigh:135, rpe:'5〜6', note:'Zone 2ラン 30分'}},
  2:{label:'休養日(任意で屋外スピード走)', group:null, lifts:[], rest:true,
     interval:{reps:3, distanceKm:1, paceNote:'5:00〜5:20/km目安(きつければ5:30/kmでもOK)', restNote:'本数間はjog 2〜3分、WU/CDに各jog 5〜10分', totalNote:'合計30〜40分想定', optional:true},
     restNote:'忙しい日も多いので基本は任意枠です。できる時だけでOK、無理せず柔軟に。'},
  3:{label:'胸 + 軽いラン', group:'chest_heavy', lifts:GROUP_LIFTS.chest_heavy,
     run:{minMin:20, minMax:30, hrLow:120, hrHigh:135, rpe:'5〜6', note:'軽いラン 20〜30分'}},
  4:{label:'ロング走(メイン)', group:'long_run', lifts:[],
     run:{kmMin:10, kmMax:12, hrLow:120, hrHigh:135,
          note:'Zone 2(心拍120〜135bpm)で「長く楽に」。10月末までに16km前後を目指して、週1〜2kmずつ距離を伸ばしていきましょう。'}},
  5:{label:'脚トレ', group:'legs', lifts:GROUP_LIFTS.legs,
     dayNote:'RPE 7〜8を目安に、限界まで追い込みすぎないようにしましょう。'},
  6:{label:'胸トレ', group:'chest_volume', lifts:GROUP_LIFTS.chest_volume},
  0:{label:'休養日', group:null, lifts:[], rest:true,
     run:{minMin:20, minMax:30, optional:true, hrLow:120, hrHigh:135, note:'木曜のロング走の疲労を抜くイージージョグ。疲労が強ければ無理せずスキップでOK。'},
     restNote:'基本は完全休養です。'},
};
const GROUP_LABEL = {back:'背中',chest_heavy:'胸(高重量)',chest_volume:'胸(高回数)',legs:'脚',run:'ラン',long_run:'ロングラン',deadlift_day:'デッドリフト'};
const GROUP_ICON_NAME = {back:'dumbbell',chest_heavy:'flame',chest_volume:'dumbbell',legs:'leg',deadlift_day:'dumbbell'};

/* =========================================================================
   マラソン練習ブロック (2026-10-19 ユーザーからもらった表をベースに、2026-10-26 ユーザー希望で
   火曜日をロングラン、日曜日を完全休養に変更。理由: 金曜の脚トレの疲労が日曜まで
   響くため。あわせて、ロングランが火曜に移ったことで木曜(すでに忙しい曜日)に
   テンポ走/インターバルのポイント練習を追加するのは避け、ポイント練習自体を廃止した
   (2026-10-19〜2026-10-22に導入した10kmペース基準のポイント練習機能は、この変更に伴い撤去)。
   2026-10-20週〜2027-02-21(本番)までの18週間、火・木・日のランを週ごとに指定する期間限定スケジュール。
   この期間は月(背中)・水(胸)のランを外し筋トレのみにする(ユーザーに確認済み)。
   火木の距離は[最小,最大]kmで持つ(幅が無い週は同じ値を2つ入れる)。
   通常週: 火=ロングラン(6:45〜7:30/km、距離優先・歩き可)、木=イージーペース(6:30〜7:15/km)、日=完全休養。
   ハーフマラソン(12/20)・30kmロングラン(1/24)は実際のイベント日として日曜のまま変更しない
   (この2週間だけ longDay:'sun' とし、火曜は軽めのランのままにする。2026-10-26 ユーザー確認)。
   期間外(ブロック開始前・本番後)はDAY_PLANSの元のスケジュールにそのままフォールバックする。
   ========================================================================= */
const RUN_PACE_EASY_NOTE = 'イージーペース 6:30〜7:15/km(会話できる強度で、無理に追い込まない)';
const RUN_PACE_LONG_NOTE = 'ロングラン 6:45〜7:30/km。距離優先、ペースが落ちても歩きを挟んでもOK';
const SUB4_PACE_SEC = 341; // サブ4(4時間切り)目標ペース 5:41/km

const MARATHON_BLOCK = [
  // longDay: その週の「ロング走(メイン)」をどちらの曜日に出すか('tue' または 'sun')。
  // 通常週は火曜がロング走・日曜は完全休養('rest')。ハーフマラソン/30km週だけ実イベント日の日曜のまま。
  {start:'2026-10-20', end:'2026-10-26', tue:[7,7],   thu:[5,5], sun:'rest', longDay:'tue'},
  {start:'2026-10-27', end:'2026-11-02', tue:[8,8],   thu:[6,6], sun:'rest', longDay:'tue'},
  {start:'2026-11-03', end:'2026-11-09', tue:[9,9],   thu:[6,6], sun:'rest', longDay:'tue'},
  {start:'2026-11-10', end:'2026-11-16', tue:[7,7],   thu:[5,5], sun:'rest', longDay:'tue'},
  {start:'2026-11-17', end:'2026-11-23', tue:[10,10], thu:[7,7], sun:'rest', longDay:'tue'},
  {start:'2026-11-24', end:'2026-11-30', tue:[12,12], thu:[7,7], sun:'rest', longDay:'tue'},
  {start:'2026-12-01', end:'2026-12-07', tue:[14,14], thu:[8,8], sun:'rest', longDay:'tue'},
  {start:'2026-12-08', end:'2026-12-14', tue:[10,10], thu:[6,6], sun:'rest', longDay:'tue'},
  // 12/20(日)はユーザーの希望でハーフマラソン(21.1km)に差し替え(2026-10-22合意)。本番までの通過点として位置づけ。
  // 実際のイベント日なので日曜固定のまま(2026-10-26のスケジュール変更後も据え置き)。火曜は軽めのランのままにする。
  {start:'2026-12-15', end:'2026-12-21', tue:[7,7],   thu:[8,8], sun:[21.1,21.1], longDay:'sun',
     sunLabel:'ハーフマラソン', sunNote:'ハーフマラソン(21.1km)。本番までの通過点として、入賞狙いではなく無理のないペースで。レース後は疲労に応じて週半ばの距離を調整してOK。'},
  {start:'2026-12-22', end:'2026-12-28', tue:[18,18], thu:[8,8], sun:'rest', longDay:'tue'},
  {start:'2026-12-29', end:'2027-01-04', tue:[12,12], thu:[7,7], sun:'rest', longDay:'tue'},
  {start:'2027-01-05', end:'2027-01-11', tue:[20,20], thu:[8,8], sun:'rest', longDay:'tue'},
  {start:'2027-01-12', end:'2027-01-18', tue:[22,22], thu:[9,9], sun:'rest', longDay:'tue'},
  // 1/24(日)はユーザーの希望で本番前最長距離の30kmロングランに差し替え(2026-10-22合意)。本番4週前。
  // 実際のイベント日なので日曜固定のまま(2026-10-26のスケジュール変更後も据え置き)。
  {start:'2027-01-19', end:'2027-01-25', tue:[8,8],   thu:[8,8], sun:[30,30], longDay:'sun',
     sunNote:'本番前、最長距離のロングランです(本番4週前)。ここをピークに、ここから少しずつ距離を落としてテーパーに入ります。'},
  {start:'2027-01-26', end:'2027-02-01', tue:[14,14], thu:[7,7], sun:'rest', longDay:'tue'},
  {start:'2027-02-02', end:'2027-02-08', tue:[20,22], thu:[8,8], sun:'rest', longDay:'tue'},
  {start:'2027-02-09', end:'2027-02-15', tue:[10,12], thu:[5,5], sun:'rest', longDay:'tue'},
  {start:'2027-02-16', end:'2027-02-21', tue:[3,4],   thu:'rest', sun:'race', longDay:'sun'},
];
function marathonWeekFor(iso){ return MARATHON_BLOCK.find(w=> iso>=w.start && iso<=w.end) || null; }
// 曜日(dow)と日付から、その日の実際のプランを返す。マラソン練習ブロック期間中の火・木・日はこの表の
// 距離に上書きし、月・水はランを外して筋トレのみにする。期間外はDAY_PLANSのスケジュールをそのまま使う。
function dayPlanFor(dow, iso){
  const base = DAY_PLANS[dow];
  const week = marathonWeekFor(iso);
  if(!week) return base;
  if(dow===1){ const {run, ...rest} = base; return {...rest, label:'背中'}; }
  if(dow===3){ const {run, ...rest} = base; return {...rest, label:'胸(高重量)'}; }
  if(dow===2 || dow===4 || dow===0){
    // base(旧スケジュール)のinterval/restNote/activityなどの古い付随情報を引き継がないよう、
    // ここでは必要なキーだけを持つプレーンなプランを新規に組み立てる(spreadで混ざらないように)。
    const key = dow===2 ? 'tue' : dow===4 ? 'thu' : 'sun';
    const v = week[key];
    if(v==='rest'){
      return {label:'休養日(本番前)', group:null, lifts:[], rest:true,
        restNote:'本番前の完全休養です。疲労を抜いて当日に備えましょう。'};
    }
    if(v==='race'){
      return {label:'本番 — 熊本城マラソン', group:'long_run', lifts:[], rest:false, isRace:true,
        run:{isRace:true, note:`サブ4目標ペース ${paceLabel(SUB4_PACE_SEC)}/km。42.195km、これまでの練習を信じて楽しみましょう！`}};
    }
    const [km, kmMax] = v;
    // その週の「ロング走(メイン)」として指定された曜日(week.longDay、通常は火曜)だけ
    // ロング走表記・RUN_PACE_LONG_NOTEにする。それ以外(通常は木曜)はイージーペースのラン。
    const isLongDay = key === week.longDay;
    // 週ごとにsunLabel/sunNote(ハーフマラソン・30kmロングランなどの特記、日曜固定の週のみ)が
    // 指定されていればそちらを優先する
    const specialLabel = (key==='sun' && week.sunLabel) ? week.sunLabel : null;
    const specialNote = (key==='sun' && week.sunNote) ? week.sunNote : null;
    const label = specialLabel || (isLongDay ? 'ロング走(メイン)' : 'ランニング(マラソン練習)');
    const note = specialNote || (isLongDay ? RUN_PACE_LONG_NOTE : RUN_PACE_EASY_NOTE);
    return {label, group: isLongDay ? 'long_run' : 'run', lifts:[], rest:false,
      run:{kmMin:km, kmMax, note}};
  }
  return base;
}

// 「今日は無理」でスキップする時に、代わりにやるのに良さそうな日(直近の完全休養日)を提案する。
// 2026-10-27 ユーザーの要望で追加。対象の日がそもそも完全休養日なら振替の必要が無いのでnullを返す。
// 10日先まで探しても完全休養日が見つからなければ(通常は起きない)nullを返す。
function suggestMakeupDay(dateIso){
  const baseIso = dateIso || TODAY_ISO();
  const baseDow = new Date(baseIso+'T00:00:00').getDay();
  const missedPlan = dayPlanFor(baseDow, baseIso);
  if(missedPlan.rest) return null;
  const weekdayNames = ['日','月','火','水','木','金','土'];
  for(let i=1; i<=10; i++){
    const iso = addDays(baseIso, i);
    const dow = new Date(iso+'T00:00:00').getDay();
    const dp = dayPlanFor(dow, iso);
    if(dp.rest){
      const [, mm, dd] = iso.split('-');
      return {iso, dateLabel: `${Number(mm)}/${Number(dd)}(${weekdayNames[dow]})`, missedLabel: missedPlan.label};
    }
  }
  return null;
}

const STARTER_WEIGHT = {
  'ラットプルダウン':45,'ローイング':45,'シーテッドロー':45,'ダンベルロー':17.5,'ワンハンドダンベルロー':17.5,
  '懸垂':0,'リアデルト':7.5,'リアデルトフライ':7.5,'アームカール':12.5,'ダンベルカール':12.5,
  'インクラインダンベルプレス':20,'ダンベルベンチプレス':20,'チェストプレス':20,'サイドレイズ':7.5,'ペックフライ':12,'トライセプスプッシュダウン':20,
  'レッグプレス':80,'レッグカール':25,'レッグエクステンション':30,'カーフレイズ':40,'ショルダープレス':15,
  'ダンベルフライ':10,'ケーブルクロスオーバー':15,
};

const SKIP_REASONS = [
  {k:'school',label:'🎓 学校'},{k:'work',label:'💼 仕事'},{k:'personal',label:'👥 私用'},
  {k:'travel',label:'🚗 移動・旅行'},{k:'fatigue',label:'😴 疲労'},{k:'sick',label:'🤒 体調不良'},
  {k:'soreness',label:'💪 筋肉痛'},{k:'pain',label:'⚠️ 痛み・違和感'},{k:'sleep',label:'💤 睡眠不足'},{k:'other',label:'その他'},
];
// 「痛み」は疲労・筋肉痛とは別扱いにする安全上重要な区分（ケガ予防を最優先するため）
const PAIN_REASON_KEYS = ['pain'];
const FATIGUE_REASON_KEYS = ['fatigue','soreness','sleep','sick'];

/* =========================================================================
   ICONS — hand-drawn line icons (stroke=currentColor) replacing emoji glyphs
   throughout the UI. 24x24 viewBox, 1.8 stroke, round caps/joins.
   ========================================================================= */
const ICONS = {
  home: '<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M5.5 10v9.5a1 1 0 0 0 1 1H10v-6.5h4V20.5h3.5a1 1 0 0 0 1-1V10"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/>',
  trophy: '<path d="M7.5 4h9v4.2a4.5 4.5 0 0 1-9 0V4Z"/><path d="M7.5 5.2H4.8a1 1 0 0 0-1 1.1c.2 2 1.7 3.8 3.8 4.3M16.5 5.2h2.7a1 1 0 0 1 1 1.1c-.2 2-1.7 3.8-3.8 4.3"/><path d="M10.3 15.8v2.1H8.2v2.1h7.6v-2.1h-2.1v-2.1"/>',
  chartBar: '<path d="M4.5 20V11M10.3 20V4.5M16 20v-8M21.5 20H4"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor" stroke="none"/>',
  dumbbell: '<path d="M5 8.5v7M8 6.5v11M16 6.5v11M19 8.5v7"/><path d="M8 12h8"/><path d="M2.5 10v4M21.5 10v4"/>',
  run: '<circle cx="15.3" cy="4.8" r="1.6" fill="currentColor" stroke="none"/><path d="M7.5 20.2 10 16l3-1.8-.9-3.6M12.7 9.8l2.7 2 3-1M7.5 13.6l2.3 1.6"/>',
  fork: '<path d="M7 3v6.5a2 2 0 0 0 4 0V3M9 9.5V21M7 3v4.5M11 3v4.5M17 3c-2 1.2-2 4.3-2 6.2 0 1.1.6 1.9 2 1.9s2-.8 2-1.9c0-1.9 0-5-2-6.2ZM17 11v10"/>',
  shaker: '<path d="M9.3 3h5.4l1 4-1.9 2.1V20a1 1 0 0 1-1 1h-1.6a1 1 0 0 1-1-1V9.1L8.3 7l1-4Z"/><path d="M8.4 11h7.2"/>',
  scale: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2.8"/>',
  x: '<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/>',
  building: '<rect x="5.5" y="3" width="13" height="18" rx="1"/><path d="M9 7h.8M14.2 7h.8M9 10.8h.8M14.2 10.8h.8M9 14.6h.8M14.2 14.6h.8M10 21v-4h4v4"/>',
  book: '<path d="M4.5 5.2a2 2 0 0 1 2-2H12v17.6H6.5a2 2 0 0 0-2 2Z"/><path d="M19.5 5.2a2 2 0 0 0-2-2H12v17.6h5.5a2 2 0 0 1 2 2Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.6 2.1"/>',
  notepad: '<rect x="5.5" y="3" width="13" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3.5"/>',
  bookmark: '<path d="M7.5 3h9v17l-4.5-3.6L7.5 20Z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M5 7l2 1.1M17 15.9l2 1.1M3.5 12h2.3M18.2 12h2.3M5 17l2-1.1M17 8.1l2-1.1M7.6 4.4l1.1 2M15.3 17.6l1.1 2M7.6 19.6l1.1-2M15.3 6.4l1.1-2"/>',
  brain: '<path d="M9.3 4.3a2.8 2.8 0 0 0-2.8 2.8A2.9 2.9 0 0 0 5.6 12a2.9 2.9 0 0 0 2.5 5.5h1.2V4.3Z"/><path d="M14.7 4.3a2.8 2.8 0 0 1 2.8 2.8A2.9 2.9 0 0 1 18.4 12a2.9 2.9 0 0 1-2.5 5.5h-1.2V4.3Z"/>',
  flame: '<path d="M12 3.3c1 2.8-2.6 3.9-2.6 6.5a2.6 2.6 0 0 0 5.2 0c0-.8-.4-1.6-.4-1.6 1.3.9 2.2 2.7 2.2 4.1a5 5 0 1 1-10 0c0-4 3.2-5.9 5.6-9Z"/>',
  trendUp: '<path d="M4 17.5 9.5 12l3.5 3.5L20 8"/><path d="M14.5 8H20v5.5"/>',
  moon: '<path d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.6 6.6 0 0 0 9.7 9.7Z"/>',
  leg: '<path d="M10 3h4.5l.6 6.2 2 8.8h-3.3l-1.6-6.4-1.6 6.4H7.3l2-8.8Z"/>',
  check: '<path d="M5 12.5 10 17.5 19.5 7"/>',
  refresh: '<path d="M4.5 4.5v5h5M19.5 19.5v-5h-5"/><path d="M6 15.3A7.5 7.5 0 0 0 19.3 12M18 8.7A7.5 7.5 0 0 0 4.7 12"/>',
  bulb: '<path d="M9.3 18h5.4M10.2 21h3.6"/><path d="M12 3.3a5.7 5.7 0 0 0-3.3 10.3c.5.4.8 1 .8 1.5v.4h5v-.4c0-.6.3-1.1.8-1.5A5.7 5.7 0 0 0 12 3.3Z"/>',
  warn: '<path d="M12 3.3 2.5 20h19L12 3.3Z"/><path d="M12 10v4M12 17h.01"/>',
  star: '<path d="M12 3.3l2.5 5.6 6 .7-4.4 4 1.2 6-5.3-3.2-5.3 3.2 1.2-6-4.4-4 6-.7Z"/>',
  search: '<circle cx="10.3" cy="10.3" r="6"/><path d="M20 20 14.7 14.7"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.3h5V7M6.5 7l1 13a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1l1-13"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  droplet: '<path d="M12 3.5S6 10 6 14.5a6 6 0 0 0 12 0C18 10 12 3.5 12 3.5Z"/>',
  cake: '<path d="M4.5 12.5h15v7a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-7Z"/><path d="M4.5 12.5c1.6-.6 2.4-1.7 2.4-2.9S6.1 7.7 4.5 7c2.6 0 4 1.4 4 2.6M11 9.6c0-1.2 1.4-2 1.4-3.2S11.6 4.3 11 3.6c2.6 0 4 1.4 4 2.6s-1.2 1.9-2.4 2.4M17 9.6c0-1.2 1.4-2 1.4-3.2"/>',
  car: '<path d="M4 15.5V12l2-4.5h12L20 12v3.5"/><path d="M4 15.5h16v2.5a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-1H8.5v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-2.5Z"/><circle cx="7.5" cy="15.3" r="1.2" fill="currentColor" stroke="none"/><circle cx="16.5" cy="15.3" r="1.2" fill="currentColor" stroke="none"/>',
  graduate: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14Z"/><path d="M6.5 11.6v4.4c0 1.3 2.5 3 5.5 3s5.5-1.7 5.5-3v-4.4M21 9.5V15"/>',
  briefcase: '<rect x="3" y="8" width="18" height="11.5" rx="1.5"/><path d="M8.5 8V5.8a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V8M3 13.2h18"/>',
  bandage: '<path d="M8.3 4.8 19.2 15.7a3.2 3.2 0 0 1-4.5 4.5L4.8 9.3a3.2 3.2 0 0 1 4.5-4.5Z"/><path d="M9.5 10.5l4 4"/>',
  thermometer: '<path d="M12 3.5a2 2 0 0 0-2 2v9.2a4 4 0 1 0 4 0V5.5a2 2 0 0 0-2-2Z"/><circle cx="12" cy="17.8" r="1.6" fill="currentColor" stroke="none"/>',
  restaurant: '<path d="M5 9c0-3.3 3.1-6 7-6s7 2.7 7 6c0 2.4-1.6 4.5-4 5.4V21H9v-6.6C6.6 13.5 5 11.4 5 9Z"/><path d="M9 21h6M8 10h8"/>',
  grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
};
function icon(name, size){
  const d = ICONS[name]; if(!d) return '';
  const s = size||18;
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px" aria-hidden="true">${d}</svg>`;
}

/* =========================================================================
   食品成分データベース（文部科学省「日本食品標準成分表（八訂）増補2023年」より）
   出典: https://fooddb.mext.go.jp/
   可食部100gあたり kcal/たんぱく質(p)/脂質(f)/炭水化物(c)/食物繊維(fiber)
   「生」「ゆで」「焼き」など調理状態が違う食品は別項目として区別しています。
   ※家庭での調理・個体差により実際の数値と多少前後する場合があります（概算値として利用）。
   ========================================================================= */
const MEXT_FOODS = [
  {id:'rice_white',   name:'白米ごはん',        variant:'めし',   category:'穀類', per100:{kcal:156,p:2.5,f:0.3,c:37.1,fiber:1.5}, defaultG:150, favorite:true, aliases:['白米','ご飯','ごはん','白ごはん','米']},
  {id:'rice_brown',   name:'玄米ごはん',        variant:'めし',   category:'穀類', per100:{kcal:152,p:2.8,f:1.0,c:35.6,fiber:1.4}, defaultG:150, aliases:['玄米']},
  {id:'oatmeal',      name:'オートミール',       variant:'乾燥',   category:'穀類', per100:{kcal:380,p:13.7,f:5.7,c:69.1,fiber:9.4}, defaultG:30, aliases:['オートミール']},
  {id:'chicken_breast_skin_raw',  name:'鶏むね肉(皮つき)', variant:'生',  category:'肉類', per100:{kcal:133,p:21.3,f:5.9,c:0.1,fiber:0}, defaultG:150, favorite:true, aliases:['鶏むね肉','鶏胸肉','むね肉']},
  {id:'chicken_breast_skin_baked',name:'鶏むね肉(皮つき)', variant:'焼き', category:'肉類', per100:{kcal:215,p:34.7,f:9.1,c:0.1,fiber:0}, defaultG:120, aliases:['鶏むね肉焼き']},
  {id:'chicken_breast_noskin_raw',name:'鶏むね肉(皮なし)', variant:'生',  category:'肉類', per100:{kcal:105,p:23.3,f:1.9,c:0.1,fiber:0}, defaultG:150, aliases:['鶏むね肉皮なし','サラダチキン風むね肉']},
  {id:'chicken_thigh_skin_raw',   name:'鶏もも肉(皮つき)', variant:'生',  category:'肉類', per100:{kcal:190,p:16.6,f:14.2,c:0,fiber:0}, defaultG:150, aliases:['鶏もも肉','もも肉']},
  {id:'pork_leg_raw', name:'豚もも肉(皮下脂肪なし)', variant:'生', category:'肉類', per100:{kcal:138,p:21.5,f:6.0,c:0.2,fiber:0}, defaultG:150, aliases:['豚肉','豚もも肉']},
  {id:'beef_leg_raw', name:'牛もも肉(輸入・赤肉)', variant:'生', category:'肉類', per100:{kcal:117,p:21.2,f:4.3,c:0.4,fiber:0}, defaultG:150, aliases:['牛肉','牛もも肉']},
  {id:'egg_raw',      name:'卵(全卵)',          variant:'生',    category:'卵類', per100:{kcal:142,p:12.2,f:10.2,c:0.4,fiber:0}, defaultG:50, favorite:true, aliases:['卵','たまご','鶏卵']},
  {id:'egg_boiled',   name:'ゆで卵',            variant:'ゆで',   category:'卵類', per100:{kcal:134,p:12.5,f:10.4,c:0.3,fiber:0}, defaultG:50, favorite:true, aliases:['ゆで卵','ゆでたまご']},
  {id:'natto',        name:'糸引き納豆',         variant:'',      category:'豆類', per100:{kcal:184,p:16.5,f:10.0,c:12.1,fiber:9.5}, defaultG:45, favorite:true, aliases:['納豆']},
  {id:'tofu_momen',   name:'木綿豆腐',          variant:'',      category:'豆類', per100:{kcal:73,p:7.0,f:4.9,c:1.5,fiber:1.1}, defaultG:150, aliases:['豆腐','木綿豆腐']},
  {id:'tofu_kinu',    name:'絹ごし豆腐',         variant:'',      category:'豆類', per100:{kcal:56,p:5.3,f:3.5,c:2.0,fiber:0.9}, defaultG:150, aliases:['絹豆腐','絹ごし豆腐']},
  {id:'broccoli',     name:'ブロッコリー',       variant:'生',    category:'野菜類', per100:{kcal:37,p:5.4,f:0.6,c:6.6,fiber:5.1}, defaultG:100, favorite:true, aliases:['ブロッコリー']},
  {id:'cabbage',      name:'キャベツ',          variant:'生',    category:'野菜類', per100:{kcal:23,p:1.2,f:0.1,c:5.2,fiber:1.8}, defaultG:100, aliases:['キャベツ']},
  {id:'tomato',       name:'トマト',            variant:'生',    category:'野菜類', per100:{kcal:20,p:0.7,f:0.1,c:4.7,fiber:1.0}, defaultG:100, aliases:['トマト']},
  {id:'onion',        name:'たまねぎ',          variant:'生',    category:'野菜類', per100:{kcal:33,p:1.0,f:0.1,c:8.4,fiber:1.5}, defaultG:100, aliases:['玉ねぎ','たまねぎ']},
  {id:'carrot',       name:'にんじん',          variant:'生',    category:'野菜類', per100:{kcal:35,p:0.7,f:0.2,c:9.3,fiber:2.8}, defaultG:50, aliases:['にんじん','人参']},
  {id:'potato',       name:'じゃがいも',         variant:'生',    category:'野菜類', per100:{kcal:59,p:1.8,f:0.1,c:17.3,fiber:8.9}, defaultG:100, aliases:['じゃがいも']},
  {id:'sweet_potato', name:'さつまいも',         variant:'生',    category:'野菜類', per100:{kcal:126,p:1.2,f:0.2,c:31.9,fiber:2.2}, defaultG:100, aliases:['さつまいも']},
  {id:'banana',       name:'バナナ',            variant:'生',    category:'果実類', per100:{kcal:93,p:1.1,f:0.2,c:22.5,fiber:1.1}, defaultG:100, favorite:true, aliases:['バナナ']},
  {id:'apple',        name:'りんご(皮なし)',     variant:'生',    category:'果実類', per100:{kcal:53,p:0.1,f:0.2,c:15.5,fiber:1.4}, defaultG:250, aliases:['りんご']},
  {id:'milk',         name:'普通牛乳',          variant:'',      category:'乳類', per100:{kcal:61,p:3.3,f:3.8,c:4.8,fiber:0}, defaultG:200, aliases:['牛乳']},
  {id:'yogurt',       name:'ヨーグルト(全脂無糖)', variant:'',    category:'乳類', per100:{kcal:56,p:3.6,f:3.0,c:4.9,fiber:0}, defaultG:100, aliases:['ヨーグルト','無糖ヨーグルト']},
  {id:'salmon',       name:'しろさけ',          variant:'生',    category:'魚類', per100:{kcal:124,p:22.3,f:4.1,c:0.1,fiber:0}, defaultG:100, aliases:['鮭','さけ','サーモン']},
  {id:'tuna_kihada',  name:'まぐろ(きはだ)',     variant:'生',    category:'魚類', per100:{kcal:102,p:24.3,f:1.0,c:0.1,fiber:0}, defaultG:100, aliases:['まぐろ','マグロ']},
  {id:'tuna_kuro',    name:'まぐろ(くろまぐろ・赤身)', variant:'生', category:'魚類', per100:{kcal:115,p:26.4,f:1.4,c:0.1,fiber:0}, defaultG:100, aliases:['本まぐろ','クロマグロ']},
  {id:'tuna_can',     name:'ツナ缶(水煮)',       variant:'',      category:'魚類', per100:{kcal:70,p:16.0,f:0.7,c:0.2,fiber:0}, defaultG:70, aliases:['ツナ缶','ツナ']},
];
// 上記データベースに無い食品向けの簡易概算値（コンビニ食品・加工食品など。MEXTデータではありません）
const FOOD_DB_LEGACY = {
  '食パン':[264,9.3,4.4,46.7],'うどん':[105,2.6,0.4,21.6],'そば':[132,4.8,1.0,26.0],
  'パスタ':[149,5.2,0.9,28.4],'鶏ささみ':[105,23.0,0.8,0],'サラダチキン':[115,24.0,1.5,0.5],
  '豚ロース':[263,19.3,19.2,0.2],'ラム肉':[198,19.3,13.6,0.2],'サバ':[202,20.7,12.1,0.3],
  'ほうれん草':[18,2.2,0.4,2.8],'もやし':[14,1.7,0.1,2.3],'きゅうり':[13,1.0,0.1,2.0],
  'オクラ':[26,2.1,0.2,4.0],'かぼちゃ':[78,1.6,0.2,17.1],'豆乳':[44,3.2,1.8,3.7],
  'チーズ':[313,22.7,26.0,1.4],'バター':[700,0.6,74.5,0.2],'アーモンド':[598,19.6,51.8,10.8],
  'プロテイン':[400,80.0,4.0,8.0],'ロールパン':[316,10.1,9.0,48.6],'白菜':[13,0.8,0.1,1.9],'味噌汁':[40,3.0,1.5,3.5],
  'ソーセージ':[319,11.5,30.6,3.3],'ウインナー':[319,11.5,30.6,3.3],'フランクフルト':[298,12.7,24.7,6.2],
  'ベーコン':[400,12.9,39.1,0.3],'ハム':[196,18.6,14.5,1.3],'ちくわ':[121,12.2,2.0,13.5],'かまぼこ':[95,12.0,0.5,9.7],
  'から揚げ':[290,17.4,17.7,14.0],'唐揚げ':[290,17.4,17.7,14.0],'焼き鳥':[200,17.2,13.9,0],
};
const UNIT_WEIGHT = { // grams per "unit" for count-based entries
  '卵':50,'たまご':50,'バナナ':100,'食パン':60,'ロールパン':30,'納豆':45,'豆腐':150,'木綿豆腐':150,'絹豆腐':150,'りんご':250,'ご飯':150,'白米':150,'味噌汁':180,
  'ソーセージ':15,'ウインナー':15,'フランクフルト':50,'ちくわ':30,'かまぼこ':15,
};
function mextFoodLabel(f){ return f.variant ? `${f.name}・${f.variant}` : f.name; }
function findMextFood(name){
  const exact = MEXT_FOODS.find(f=> f.aliases.includes(name) || f.name===name);
  if(exact) return exact;
  return MEXT_FOODS.find(f=> f.aliases.some(a=> name.includes(a) || a.includes(name)));
}

/* =========================================================================
   STATE + STORE (db capability w/ localStorage fallback)
   ========================================================================= */
const state = { workouts:[], runs:[], meals:[], proteinLogs:[], proteinPresets:[], weights:[], skips:[], conditions:[], coachPlans:[], feedback:[],
  studySessions:[], dishPresets:[],
  profile:null, baseline:null, ready:false, usingDb:false };

let dbNs = null;
function lsKey(name){ return LS_PREFIX+name; }
function lsGetAll(name){ try{return JSON.parse(localStorage.getItem(lsKey(name))||'[]');}catch(e){return [];} }
function lsSaveAll(name,arr){ try{localStorage.setItem(lsKey(name), JSON.stringify(arr));}catch(e){} }
function lsGetDoc(path){ try{return JSON.parse(localStorage.getItem(lsKey(path))||'null');}catch(e){return null;} }
function lsSetDoc(path,data){ try{localStorage.setItem(lsKey(path), JSON.stringify(data));}catch(e){} }
function uid(){ return 'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); }

const COLLECTIONS = ['workouts','runs','meals','proteinLogs','proteinPresets','weights','skips','conditions','coachPlans','feedback','studySessions','dishPresets'];
const COLLECTION_LABEL = {workouts:'筋トレ',runs:'ラン',meals:'食事',proteinLogs:'プロテイン',proteinPresets:'プロテイン登録',weights:'体重',skips:'休養',conditions:'コンディション',coachPlans:'AIプラン',feedback:'今日のメニュー',studySessions:'勉強セッション',dishPresets:'料理登録'};

async function storeGetAll(col){
  if(dbNs){ const snap = await dbNs.collection(col).get(); return snap.docs.map(d=>({id:d.id,...d.data()})); }
  return lsGetAll(col);
}
async function storeAdd(col, data){
  if(dbNs){ const ref = await dbNs.collection(col).add(data); return ref.id; }
  const arr = lsGetAll(col); const id = uid(); arr.push({id,...data}); lsSaveAll(col, arr); return id;
}
async function storeUpdate(col, id, data){
  if(dbNs){ await dbNs.doc(col+'/'+id).update(data); return; }
  const arr = lsGetAll(col); const i = arr.findIndex(x=>x.id===id); if(i>-1){ arr[i]={...arr[i],...data}; lsSaveAll(col,arr); }
}
async function storeGetDoc(path){
  if(dbNs){ const snap = await dbNs.doc(path).get(); return snap.exists ? snap.data() : null; }
  return lsGetDoc(path);
}
async function storeSetDoc(path, data){
  if(dbNs){ await dbNs.doc(path).set(data); return; }
  lsSetDoc(path, data);
}
// Merge-only write: never wipes fields this tab doesn't know about (e.g. a stale tab
// with older in-memory state). Prefer this over storeSetDoc for any partial update.
async function storeMergeDoc(path, patch){
  if(dbNs){
    try{ await dbNs.doc(path).update(patch); return; }
    catch(e){ await dbNs.doc(path).set(patch); return; }
  }
  const cur = lsGetDoc(path) || {};
  lsSetDoc(path, {...cur, ...patch});
}
// Optimistic local state updates for collections, so the UI reflects a write the
// instant it completes instead of waiting on a full refetch of every collection
// (refreshAll() is expensive: it re-fetches all 12 collections + 2 settings docs).
// In db mode the live onSnapshot listener (see init()) reconciles shortly after
// anyway; in localStorage fallback mode these ARE the source of truth already.
function localUpsert(col, id, data){
  const arr = state[col]||[];
  const i = arr.findIndex(x=>x.id===id);
  if(i>-1){ arr[i] = {...arr[i], ...data}; }
  else { state[col] = [...arr, {id, ...data}].sort((a,b)=>(a.date||'').localeCompare(b.date||'')); }
}
function localDelete(col, id){
  state[col] = (state[col]||[]).filter(x=>x.id!==id);
}

async function refreshAll(){
  const results = await Promise.all(COLLECTIONS.map(c=>storeGetAll(c)));
  COLLECTIONS.forEach((c,i)=>{ state[c] = results[i].sort((a,b)=> (a.date||'').localeCompare(b.date||'') ); });
  state.profile = await storeGetDoc('settings/profile');
  state.baseline = await storeGetDoc('settings/baseline');
}

async function seedIfEmpty(){
  if(!state.profile){
    state.profile = {
      heightCm:170, weightGoalMin:65, weightGoalMax:70, benchGoalKg:100, benchGoalDate:GOAL_DATE,
      marathonGoalDate:GOAL_DATE, marathonTargetTimeSec:4*3600, calorieTarget:2300, proteinTarget:140, fatTarget:65, carbTarget:290, createdAt:TODAY_ISO(),
      favoriteFoodIds: MEXT_FOODS.filter(f=>f.favorite).map(f=>f.id),
      studyWeeklyTargetHours:8,
      workoutWeeklyTarget:4, runWeeklyTargetKm:25,
      workoutMonthlyTarget:16, runMonthlyTargetKm:100,
      studyMonthlyTargetHours:35,
      benchMonthlyTargetKg:null, weightMonthlyTargetKg:null,
      customGoals: [
        {id: uid(), name:'TOEIC 800', date: addDays(TODAY_ISO(),30)},
        {id: uid(), name:'基本情報技術者試験', date: addDays(TODAY_ISO(),60)},
      ],
      achievedGoals: [],
      age:null, maxHrBpm:null, restingHrBpm:null,
      lastBackupAt: null,
      exerciseSkipStreak: {}, disabledExercises: [],
    };
    await storeSetDoc('settings/profile', state.profile);
  } else {
    const patch = {};
    if(!state.profile.favoriteFoodIds){ patch.favoriteFoodIds = MEXT_FOODS.filter(f=>f.favorite).map(f=>f.id); }
    if(!state.profile.fatTarget){ patch.fatTarget = round1(state.profile.calorieTarget*0.25/9); }
    if(!state.profile.carbTarget){ patch.carbTarget = round1(Math.max(0,state.profile.calorieTarget - state.profile.proteinTarget*4 - (patch.fatTarget??state.profile.fatTarget)*9)/4); }
    if(!state.profile.studyWeeklyTargetHours){ patch.studyWeeklyTargetHours = 8; }
    if(!state.profile.workoutWeeklyTarget){ patch.workoutWeeklyTarget = 4; }
    if(!state.profile.runWeeklyTargetKm){ patch.runWeeklyTargetKm = 25; }
    if(!state.profile.workoutMonthlyTarget){ patch.workoutMonthlyTarget = 16; }
    if(!state.profile.runMonthlyTargetKm){ patch.runMonthlyTargetKm = 100; }
    if(!state.profile.studyMonthlyTargetHours){ patch.studyMonthlyTargetHours = 35; }
    if(!state.profile.marathonTargetTimeSec){ patch.marathonTargetTimeSec = 4*3600; }
    // 本番日が旧データ(2027-03-07)のままなら、正しい日付(2027-02-21)に一度だけ修正する
    if(state.profile.marathonGoalDate==='2027-03-07'){ patch.marathonGoalDate = GOAL_DATE; }
    if(state.profile.age===undefined){ patch.age = null; }
    if(state.profile.maxHrBpm===undefined){ patch.maxHrBpm = null; }
    if(state.profile.restingHrBpm===undefined){ patch.restingHrBpm = null; }
    if(state.profile.benchMonthlyTargetKg===undefined){ patch.benchMonthlyTargetKg = null; }
    if(state.profile.weightMonthlyTargetKg===undefined){ patch.weightMonthlyTargetKg = null; }
    // 2026-11-17 機能追加: 試験目標を「studyGoal1/2」の固定2枠から、好きな数だけ追加できる
    // customGoals配列に移行。既存ユーザーの保存済みstudyGoal1/2があれば一度だけ移行する
    // (===undefinedガードなので、移行後にcustomGoalsを[]に空にしても再移行されない)。
    if(state.profile.customGoals===undefined){
      const migrated = [];
      if(state.profile.studyGoal1Name) migrated.push({id: uid(), name: state.profile.studyGoal1Name, date: state.profile.studyGoal1Date||null});
      if(state.profile.studyGoal2Name) migrated.push({id: uid(), name: state.profile.studyGoal2Name, date: state.profile.studyGoal2Date||null});
      patch.customGoals = migrated;
    }
    if(state.profile.achievedGoals===undefined){ patch.achievedGoals = []; }
    if(state.profile.lastBackupAt===undefined){ patch.lastBackupAt = null; }
    if(!state.profile.exerciseSkipStreak){ patch.exerciseSkipStreak = {}; }
    if(!state.profile.disabledExercises){ patch.disabledExercises = []; }
    if(Object.keys(patch).length){
      state.profile = {...state.profile, ...patch};
      await storeMergeDoc('settings/profile', patch);
    }
  }
  if(!state.baseline){
    state.baseline = {
      bench:{weight:70,reps:5,date:'2026-09-05'},
      squat:{weight:80,reps:10,date:'2026-09-04'},
      deadlift:null,
      run5kmTimeSec: 30*60,
      longestRunKm: 5,
    };
    await storeSetDoc('settings/baseline', state.baseline);
  }
  if(state.weights.length===0){
    await storeAdd('weights', {date:TODAY_ISO(), weightKg:68, note:'初期登録'});
  }
}

/* =========================================================================
   INIT
   ========================================================================= */
async function init(){
  try{
    if(window.claude && window.claude.use){
      dbNs = await window.claude.use('db');
    }
  }catch(e){ dbNs = null; }
  state.usingDb = !!dbNs;
  renderSyncBanner();
  await refreshAll();
  await seedIfEmpty();
  await refreshAll();
  state.ready = true;
  document.getElementById('topDate').textContent = fmtDateHeader(new Date());
  renderAll();

  if(dbNs){
    COLLECTIONS.forEach(col=>{
      dbNs.collection(col).onSnapshot(snap=>{
        state[col] = snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
        if(state.ready) renderAll();
      }, ()=>{});
    });
  }

  setInterval(()=>{
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if(activeTab!=='home') return;
    const se = document.getElementById('study-elapsed');
    if(se){ const s = activeSession('studySessions'); if(s) se.textContent = fmtElapsed(s.startAt); }
  }, 1000);
}
function renderSyncBanner(){
  const wrap = document.getElementById('syncBannerWrap');
  if(!state.usingDb){
    wrap.innerHTML = `<div style="padding:0 16px"><div class="sync-banner">この端末のみに保存されています（複数端末同期は無効）</div></div>`;
  } else { wrap.innerHTML=''; }
}

/* =========================================================================
   UTILITIES
   ========================================================================= */
function fmtDateHeader(d){
  const days=['日','月','火','水','木','金','土'];
  return `${d.getMonth()+1}/${d.getDate()} (${days[d.getDay()]})`;
}
function fmtDateShort(iso){
  const d = new Date(iso+'T00:00:00');
  const days=['日','月','火','水','木','金','土'];
  return `${d.getMonth()+1}/${d.getDate()} (${days[d.getDay()]})`;
}
function daysUntil(iso){
  const target = new Date(iso+'T00:00:00');
  const now = new Date(TODAY_ISO()+'T00:00:00');
  return Math.round((target-now)/86400000);
}
function epley1RM(weight, reps){ if(!weight||!reps) return 0; return weight*(1+reps/30); }
function round1(n){ return Math.round(n*10)/10; }
function clamp(n,a,b){ return Math.max(a,Math.min(b,n)); }
// ユーザーが入力した種目名などをonclick="...('${...}')"のシングルクォート文字列に
// 埋め込む時用の簡易エスケープ(2026-10-28、種目名のおすすめチップに動的な値を使うようになったため追加)。
function escJs(s){ return String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"); }
function toast(msg, ms=2600){
  const el = document.getElementById('toast');
  el.textContent = msg; el.style.display='block';
  clearTimeout(el._t); el._t = setTimeout(()=>{el.style.display='none';}, ms);
}
function startOfWeek(iso){ // Monday
  const d = new Date(iso+'T00:00:00');
  const day = (d.getDay()+6)%7; // 0=Mon
  d.setDate(d.getDate()-day);
  return d.toLocaleDateString('sv-SE');
}
function addDays(iso, n){ const d = new Date(iso+'T00:00:00'); d.setDate(d.getDate()+n); return d.toLocaleDateString('sv-SE'); }
function isInWeek(dateIso, weekStartIso){ return dateIso >= weekStartIso && dateIso < addDays(weekStartIso,7); }

function paceStr(distanceKm, timeSec){
  if(!distanceKm) return '-';
  const secPerKm = timeSec/distanceKm;
  const m = Math.floor(secPerKm/60), s = Math.round(secPerKm%60);
  return `${m}:${String(s).padStart(2,'0')}/km`;
}
function speedKmh(distanceKm, timeSec){ if(!timeSec) return 0; return round1(distanceKm/(timeSec/3600)); }
function runCalories(distanceKm, weightKg){ return Math.round(distanceKm*weightKg*1.036); }
function timeStr(sec){ const m=Math.floor(sec/60), s=Math.round(sec%60); return `${m}:${String(s).padStart(2,'0')}`; }

function latestWeight(){
  if(state.weights.length) return state.weights[state.weights.length-1].weightKg;
  return state.baseline ? 68 : 68;
}

/* =========================================================================
   PR AGGREGATION
   ========================================================================= */
function aggregateExercisePRs(){
  // returns { exerciseName: {weight,reps,date,e1rm} }
  const prs = {};
  function consider(name, weight, reps, date){
    if(!weight||!reps) return;
    const e1 = epley1RM(weight,reps);
    const cur = prs[name];
    if(!cur || weight>cur.weight || (weight===cur.weight && reps>cur.reps)){
      prs[name] = {weight, reps, date, e1rm: Math.max(e1, cur?cur.e1rm:0, weight)};
    } else if (e1 > cur.e1rm){
      cur.e1rm = e1;
    }
  }
  const b = state.baseline;
  if(b){
    if(b.bench) consider('ベンチプレス', b.bench.weight, b.bench.reps, b.bench.date);
    if(b.squat) consider('スクワット', b.squat.weight, b.squat.reps, b.squat.date);
    if(b.deadlift) consider('デッドリフト', b.deadlift.weight, b.deadlift.reps, b.deadlift.date);
  }
  state.workouts.forEach(w=>{
    (w.exercises||[]).forEach(ex=>{
      (ex.sets||[]).forEach(s=> consider(ex.name, s.weight, s.reps, w.date));
    });
  });
  return prs;
}
function big3Data(){
  const prs = aggregateExercisePRs();
  const p = state.profile;
  return {
    bench: {...(prs['ベンチプレス']||null), goal:p?.benchGoalKg||100, goalDate:p?.benchGoalDate||GOAL_DATE},
    squat: {...(prs['スクワット']||null)},
    deadlift: {...(prs['デッドリフト']||null)},
  };
}
// running PR buckets
const RUN_BUCKETS = [
  {key:'1km', target:1, tol:0.15},{key:'3km', target:3, tol:0.3},{key:'5km', target:5, tol:0.4},
  {key:'10km', target:10, tol:0.6},{key:'half', target:21.1, tol:1.5},{key:'full', target:42.195, tol:1.5},
];
function aggregateRunPRs(){
  const best = {}; RUN_BUCKETS.forEach(b=>best[b.key]=null);
  let longest = {km: state.baseline?.longestRunKm||0, date:null};
  if(state.baseline?.run5kmTimeSec){
    best['5km'] = {timeSec: state.baseline.run5kmTimeSec, distanceKm:5, date:null, pace: paceStr(5, state.baseline.run5kmTimeSec)};
  }
  state.runs.forEach(r=>{
    if(r.distanceKm > longest.km){ longest = {km:r.distanceKm, date:r.date}; }
    RUN_BUCKETS.forEach(b=>{
      if(Math.abs(r.distanceKm-b.target) <= b.tol){
        const pace = r.timeSec/r.distanceKm;
        const curPace = best[b.key] ? best[b.key].timeSec/best[b.key].distanceKm : Infinity;
        if(pace < curPace){ best[b.key] = {timeSec:r.timeSec, distanceKm:r.distanceKm, date:r.date, pace: paceStr(r.distanceKm, r.timeSec)}; }
      }
    });
  });
  return {best, longest};
}
function timeStrHMS(sec){
  if(sec==null || !isFinite(sec)) return '-';
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60), s = sec%60;
  return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
// Jack Daniels の VDOT(vdoto2.comなどのVDOT計算機と同じ式)で走力を1つの指標にし、
// そこから他距離の予想タイムを逆算する。単純な距離比例(Riegel)より、ペース-持久力の
// 非線形な関係を反映できるとされる方式。
// 参考: Daniels' Running Formula
//   v(m/分) = 距離(m) / タイム(分)
//   VO2(ml/kg/分) = -4.60 + 0.182258*v + 0.000104*v^2
//   %VO2max = 0.8 + 0.1894393*e^(-0.012778*t) + 0.2989558*e^(-0.1932605*t)  (t=タイム/分)
//   VDOT = VO2 / %VO2max
function vo2ForVelocity(vMetersPerMin){
  return -4.60 + 0.182258*vMetersPerMin + 0.000104*vMetersPerMin*vMetersPerMin;
}
function pctVO2max(tMin){
  return 0.8 + 0.1894393*Math.exp(-0.012778*tMin) + 0.2989558*Math.exp(-0.1932605*tMin);
}
function computeVDOT(distanceKm, timeSec){
  if(!distanceKm || !timeSec) return null;
  const tMin = timeSec/60;
  const v = (distanceKm*1000)/tMin;
  return vo2ForVelocity(v) / pctVO2max(tMin);
}
// 指定VDOTで、距離distanceKmを走った時の予想タイム(分)を二分探索で逆算する。
function predictMinutesFromVDOT(vdot, distanceKm){
  if(vdot==null) return null;
  let lo = 1, hi = 600; // 1分〜10時間の範囲で探索
  for(let i=0;i<60;i++){
    const mid = (lo+hi)/2;
    const v = (distanceKm*1000)/mid;
    const est = vo2ForVelocity(v) / pctVO2max(mid);
    if(est > vdot) lo = mid; else hi = mid; // タイムが短い(速い)ほどVDOTは高く出る
  }
  return (lo+hi)/2;
}
// 手持ちの一番信頼できる記録(ハーフ>10km>5km>3km>1kmの順、無ければタイム付きの最長ラン)からVDOTを算出する。
function currentVDOT(){
  const rp = aggregateRunPRs();
  const order = ['half','10km','5km','3km','1km'];
  for(const key of order){
    const b = rp.best[key];
    if(b && b.timeSec && b.distanceKm) return computeVDOT(b.distanceKm, b.timeSec);
  }
  const runsWithTime = state.runs.filter(r=>r.distanceKm>=3 && r.timeSec>0);
  if(runsWithTime.length){
    const longest = runsWithTime.reduce((a,b)=> b.distanceKm>a.distanceKm? b:a);
    return computeVDOT(longest.distanceKm, longest.timeSec);
  }
  return null;
}
// 現在のVDOTからフルマラソンの予想タイム(秒)を算出する。あくまで現在の走力からの参考値で、
// レース特有の失速やペース戦略までは考慮していない。
function predictedMarathonSec(){
  const vdot = currentVDOT();
  if(vdot==null) return null;
  const min = predictMinutesFromVDOT(vdot, 42.195);
  return min * 60;
}

/* =========================================================================
   心拍ゾーン(5ゾーン方式)
   安静時心拍数が設定されていればKarvonen法(心拍予備 = 最大心拍-安静時心拍)、
   無ければ単純に最大心拍に対する%で計算する。最大心拍が未設定なら年齢から
   Tanakaの式(208 - 0.7×年齢)で概算する(無難な220-年齢よりやや精度が高いとされる)。
   Zone 2 は有酸素ベース作り(いわゆる「ゾーン2トレーニング」)の目安ゾーン。
   ========================================================================= */
const HR_ZONE_DEFS = [
  {key:'z1', label:'Zone 1 リカバリー', lo:0.50, hi:0.60},
  {key:'z2', label:'Zone 2 有酸素ベース', lo:0.60, hi:0.70},
  {key:'z3', label:'Zone 3 テンポ', lo:0.70, hi:0.80},
  {key:'z4', label:'Zone 4 閾値', lo:0.80, hi:0.90},
  {key:'z5', label:'Zone 5 VO2max', lo:0.90, hi:1.00},
];
function estimateMaxHr(age){ return age ? Math.round(208 - 0.7*age) : 190; }
function currentMaxHr(){
  const p = state.profile;
  return p.maxHrBpm || estimateMaxHr(p.age);
}
function hrZones(){
  const p = state.profile;
  const maxHr = currentMaxHr();
  const restHr = p.restingHrBpm || null;
  return HR_ZONE_DEFS.map(z=>{
    const loBpm = restHr!=null ? Math.round(restHr + z.lo*(maxHr-restHr)) : Math.round(maxHr*z.lo);
    const hiBpm = restHr!=null ? Math.round(restHr + z.hi*(maxHr-restHr)) : Math.round(maxHr*z.hi);
    return {...z, loBpm, hiBpm};
  });
}
function hrZoneForBpm(bpm){
  if(!bpm) return null;
  const zones = hrZones();
  for(const z of zones){ if(bpm>=z.loBpm && bpm<=z.hiBpm) return z; }
  if(bpm < zones[0].loBpm) return null;
  return zones[zones.length-1]; // 最大ゾーン超は Zone 5 扱い
}

/* ---- shared chart data helpers (used by History + Goals) ---- */
function weightChartPoints(){
  return state.weights.map(w=>({x:w.date, y:w.weightKg}));
}
function big3ChartPoints(exerciseName, baselineObj){
  // 推定1RMではなく、その日に実際に挙げた最大重量をそのままプロットする（1日1点にまとめる）
  const pts = [];
  if(baselineObj && baselineObj.weight) pts.push({x:baselineObj.date||'baseline', y: baselineObj.weight});
  const maxByDate = {};
  state.workouts.forEach(w=>{
    (w.exercises||[]).filter(e=>e.name===exerciseName).forEach(e=>{
      (e.sets||[]).forEach(s=>{
        if(!s.weight) return;
        if(maxByDate[w.date]===undefined || s.weight > maxByDate[w.date]) maxByDate[w.date] = s.weight;
      });
    });
  });
  Object.keys(maxByDate).forEach(d=> pts.push({x:d, y: maxByDate[d]}));
  return pts;
}
function run5kChartPoints(){
  const pts = state.runs.filter(r=>Math.abs(r.distanceKm-5)<=0.4).map(r=>({x:r.date, y: round1(r.timeSec/60)}));
  if(state.baseline?.run5kmTimeSec) pts.unshift({x:'baseline', y: round1(state.baseline.run5kmTimeSec/60)});
  return pts;
}
function weeklyMileageChartPoints(){
  const weeks = [];
  let ws = startOfWeek(TODAY_ISO());
  for(let i=7;i>=0;i--){ weeks.push(addDays(ws,-7*i)); }
  return weeks.map(w=>({x:w, y: round1(weeklyMileageSoFar(w))}));
}

/* =========================================================================
   STUDY TIMERS — active-session helpers, totals, formatting
   ========================================================================= */
function activeSession(col){ return state[col].find(s=>!s.endAt); }
function fmtDurationShort(sec){
  sec = Math.max(0, Math.round(sec||0));
  const h = Math.floor(sec/3600), m = Math.round((sec%3600)/60);
  if(h>0) return `${h}時間${m}分`;
  return `${m}分`;
}
function fmtElapsed(startAtIso){
  const sec = Math.max(0, Math.round((Date.now()-new Date(startAtIso).getTime())/1000));
  const h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60), s = sec%60;
  return h>0 ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`;
}
// h:mm形式のコンパクト表示（ホーム画面の統計タイルなど、幅が狭い場所向け）
function fmtHM(sec){
  sec = Math.max(0, Math.round(sec||0));
  const h = Math.floor(sec/3600), m = Math.round((sec%3600)/60);
  return `${h}:${String(m).padStart(2,'0')}`;
}
function hhmm(d){ return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function secToHHMM(sec){
  sec = Math.max(0, Math.round(sec||0));
  const h = Math.floor(sec/3600), m = Math.round((sec%3600)/60);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}
function hhmmToSec(str){
  const m = String(str||'').match(/^(\d{1,3}):(\d{2})$/);
  if(!m) return null;
  return parseInt(m[1],10)*3600 + parseInt(m[2],10)*60;
}
function timeInputToDate(baseDateIso, hhmmStr){
  const [h,m] = (hhmmStr||'00:00').split(':').map(Number);
  const d = new Date(baseDateIso+'T00:00:00');
  d.setHours(h||0,m||0,0,0);
  return d;
}
function sessionsTotalSec(col, dateIso){
  let total = 0;
  state[col].forEach(s=>{
    if(s.date!==dateIso) return;
    if(s.endAt){ total += s.durationSec||0; }
    else { total += Math.max(0, Math.round((Date.now()-new Date(s.startAt).getTime())/1000)); }
  });
  return total;
}
function weekSessionsTotalSec(col, weekStartIso){
  let total = 0;
  state[col].forEach(s=>{
    if(!isInWeek(s.date, weekStartIso)) return;
    if(s.endAt){ total += s.durationSec||0; }
    else { total += Math.max(0, Math.round((Date.now()-new Date(s.startAt).getTime())/1000)); }
  });
  return total;
}
// 2026-11-17 機能追加: 試験目標は固定2枠(studyGoal1/2)をやめ、state.profile.customGoals
// (配列・個数上限なし)が一次データになった。各要素は{id, name, date(nullあり)}。
function studyExamGoalsList(){
  const p = state.profile||{};
  return (p.customGoals||[]).map(g=>({id:g.id, name:g.name, date:g.date||null}));
}
// daysUntil()はdateIsoが無いと計算できないため、試験目標の表示箇所で共通して使う
// 「あとN日」文言のヘルパー。日付未設定ならその旨を返す。
function examGoalDaysLeftLabel(dateIso){
  if(!dateIso) return '目標日未設定';
  const dLeft = daysUntil(dateIso);
  return dLeft<0 ? '期日超過' : `あと${dLeft}日`;
}
// 設定した試験目標の名前(例: TOEIC 900)を「・」区切りでまとめたラベル。
// カレンダー凡例・AI貼り付け用テキストなど、アプリ内で試験目標名を文言に出す箇所は
// すべてここ経由にして、設定を変えたら全箇所に反映されるようにする
// (2026-11-16 ユーザー要望: 以前は一部の文言に"IELTS"が固定で書かれており、設定を変えても
// その文言だけ古い名前のままになっていた)。どちらの目標欄も空なら汎用の「勉強」を返す。
function studyExamGoalsLabel(){
  const names = studyExamGoalsList().map(g=>g.name);
  return names.length ? names.join('・') : '勉強';
}
function monthKeyOf(dateIso){ return dateIso.slice(0,7); }
function isInMonth(dateIso, monthKey){ return dateIso && dateIso.slice(0,7)===monthKey; }
function monthWorkoutsCount(monthKey){ return state.workouts.filter(w=>isInMonth(w.date, monthKey)).length; }
function monthRunKm(monthKey){ return round1(state.runs.filter(r=>isInMonth(r.date, monthKey)).reduce((s,r)=>s+(r.distanceKm||0),0)); }
function monthSessionsTotalSec(col, monthKey){
  let total = 0;
  state[col].forEach(s=>{
    if(!isInMonth(s.date, monthKey)) return;
    if(s.endAt){ total += s.durationSec||0; }
    else { total += Math.max(0, Math.round((Date.now()-new Date(s.startAt).getTime())/1000)); }
  });
  return total;
}
function isInYear(dateIso, year){ return dateIso && dateIso.slice(0,4)===String(year); }

/* =========================================================================
   期間内訳(週間/月間/年間のGOALSタブで使う) — ランの種類別距離、トレーニング部位別
   回数、勉強の科目別時間を、指定した期間のログから集計する。
   ========================================================================= */
// その日に予定されていたランの種類(イージー/テンポ走/インターバル/ロング走/本番)を
// dayPlanFor()から判定する。ランの記録そのものには種類を持たせていないので、
// 記録した日の「予定」を見て逆引きする。
function runTypeFor(dateIso){
  const dow = new Date(dateIso+'T00:00:00').getDay();
  const dp = dayPlanFor(dow, dateIso);
  if(dp.run && dp.run.isRace) return {key:'race', label:'本番'};
  if(dp.label && dp.label.includes('テンポ走')) return {key:'tempo', label:'テンポ走'};
  if(dp.label && dp.label.includes('インターバル')) return {key:'interval', label:'インターバル'};
  if(dp.group==='long_run') return {key:'long', label:'ロング走'};
  if(dp.group==='run') return {key:'easy', label:'イージーラン'};
  return {key:'other', label:'その他'};
}
const RUN_TYPE_COLOR = {race:'var(--danger)', tempo:'var(--accent)', interval:'#FF8A5C', long:'var(--run)', easy:'#7FE0E2', other:'var(--text-faint)'};
function runKmBreakdown(runs){
  const buckets = {};
  runs.forEach(r=>{
    const t = runTypeFor(r.date);
    buckets[t.key] = buckets[t.key] || {key:t.key, label:t.label, km:0, count:0};
    buckets[t.key].km += r.distanceKm||0;
    buckets[t.key].count += 1;
  });
  return Object.values(buckets).sort((a,b)=>b.km-a.km);
}
function workoutGroupBreakdown(workouts){
  const buckets = {};
  workouts.forEach(w=>{
    const key = w.group || 'other';
    buckets[key] = buckets[key] || {key, label:GROUP_LABEL[key]||'その他', count:0};
    buckets[key].count += 1;
  });
  return Object.values(buckets).sort((a,b)=>b.count-a.count);
}
function studySubjectBreakdownList(sessions){
  const buckets = {};
  sessions.forEach(s=>{
    if(!s.endAt) return;
    const key = s.subject || '勉強';
    buckets[key] = buckets[key] || {key, label:key, sec:0};
    buckets[key].sec += s.durationSec||0;
  });
  return Object.values(buckets).sort((a,b)=>b.sec-a.sec);
}
// items: [{label, value, color?}]。colorVarは各itemにcolorが無い時のデフォルト。
function breakdownListHtml(items, colorVar, valueFmt, emptyMsg){
  if(!items.length) return `<div class="empty-note" style="padding:8px 0">${emptyMsg||'この期間の記録はありません'}</div>`;
  const total = items.reduce((s,it)=>s+it.value,0);
  return items.map(it=>{
    const pct = total>0? clamp(it.value/total*100,0,100) : 0;
    return `<div class="breakdown-row">
      <div class="br-top"><span>${it.label}</span><span class="br-val">${valueFmt(it.value)} <span class="faint">(${Math.round(pct)}%)</span></span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${it.color||colorVar}"></div></div>
    </div>`;
  }).join('');
}
function studySubjectStats(){
  const freq = {};
  state.studySessions.forEach(s=>{ if(s.subject) freq[s.subject] = (freq[s.subject]||0)+1; });
  return Object.entries(freq).sort((a,b)=>b[1]-a[1]).map(([name])=>name);
}
function studySubjectBreakdownStrToday(){
  const map = {};
  const todayIso = TODAY_ISO();
  state.studySessions.forEach(s=>{
    if(s.date!==todayIso) return;
    const sec = s.endAt ? (s.durationSec||0) : Math.max(0, Math.round((Date.now()-new Date(s.startAt).getTime())/1000));
    if(sec<=0) return;
    const key = s.subject||'勉強';
    map[key] = (map[key]||0)+sec;
  });
  const entries = Object.entries(map).sort((a,b)=>b[1]-a[1]);
  if(!entries.length) return '';
  return ' ・ ' + entries.slice(0,3).map(([n,sec])=>`${n} ${fmtDurationShort(sec)}`).join('・');
}
function weeklyHoursChartPoints(col){
  const weeks = [];
  let ws = startOfWeek(TODAY_ISO());
  for(let i=7;i>=0;i--){ weeks.push(addDays(ws,-7*i)); }
  return weeks.map(w=>({x:w, y: round1(weekSessionsTotalSec(col,w)/3600)}));
}

/* =========================================================================
   COACHING LOGIC — today's plan & set suggestions
   ========================================================================= */
function lastSessionsFor(exerciseName, count=2){
  const out = [];
  for(let i=state.workouts.length-1; i>=0 && out.length<count; i--){
    const w = state.workouts[i];
    const ex = (w.exercises||[]).find(e=>e.name===exerciseName);
    if(ex) out.push({date:w.date, sets:ex.sets, targetReps: ex.targetReps});
  }
  return out;
}
// 実際に記録された中で最も重い重量のセット（同重量なら回数が多い方）を返す＝実際に挙げた重量・回数
function topSetOf(sets){
  return sets.reduce((best,s)=> (s.weight>best.weight || (s.weight===best.weight && s.reps>best.reps)) ? s : best, sets[0]);
}
function suggestSet(lift){
  const hist = lastSessionsFor(lift.name, 2);
  const targetReps = lift.targetReps;
  if(hist.length===0){
    let starter = STARTER_WEIGHT[lift.name];
    if(lift.big3==='bench' && state.baseline?.bench) starter = state.baseline.bench.weight;
    if(lift.big3==='squat' && state.baseline?.squat) starter = state.baseline.squat.weight;
    return {weight: starter||20, reps: targetReps, sets: lift.sets, note:'初回の目安重量。楽なら増やし、きつければ減らしてOK'};
  }
  // 自動で重量や回数を増減させることはしない。前回の実測トップセット（最も重い重量、
  // 同重量なら回数が多い方）をそのまま次回の目安として表示し、重量を上げる/下げるかは
  // ユーザー自身の判断に委ねる(2026-10-02 ユーザーの要望により、自動増量・減量の提案を廃止)。
  const last = hist[0];
  const lastTop = topSetOf(last.sets);
  const lastWeight = lastTop.weight; // 記録上の実際の最大重量
  const lastReps = lastTop.reps;     // その重量で実際に挙げた回数
  const note = lastReps >= targetReps
    ? `前回 ${lastWeight}kg×${lastReps}回 → 目標達成。同じ重量で安定させるか、ご自身のペースで調整しましょう`
    : `前回 ${lastWeight}kg×${lastReps}回 → 前回と同じ重量で続けましょう`;
  return {weight: lastWeight, reps: targetReps, sets: lift.sets, note};
}
function weeklyMileageSoFar(weekStartIso){
  return state.runs.filter(r=>isInWeek(r.date, weekStartIso)).reduce((s,r)=>s+r.distanceKm,0);
}
function recentFatigueFlags(days=4){
  const cutoff = addDays(TODAY_ISO(), -days);
  return state.skips.filter(s=>s.date>=cutoff && FATIGUE_REASON_KEYS.includes(s.reason));
}
// 「痛み」は疲労とは別集計。ケガ予防を最優先するため、より慎重な調整に使う
function recentPainFlags(days=5){
  const cutoff = addDays(TODAY_ISO(), -days);
  return state.skips.filter(s=>s.date>=cutoff && PAIN_REASON_KEYS.includes(s.reason));
}
// その部位（group）を最後にトレーニングしてから何日経っているか
function daysSinceGroupTrained(group){
  const done = state.workouts.filter(w=>w.group===group);
  if(!done.length) return null;
  const last = done[done.length-1].date;
  return Math.round((new Date(TODAY_ISO()+'T00:00:00') - new Date(last+'T00:00:00'))/86400000);
}
// 直近N日のRUN走行距離合計（筋トレのボリューム判断に使う）
function recentRunLoadKm(days=7){
  const cutoff = addDays(TODAY_ISO(), -days);
  return round1(state.runs.filter(r=>r.date>=cutoff).reduce((s,r)=>s+r.distanceKm,0));
}
// 今日の日付でAIバッチ（毎朝の判断キャッシュ）が生成済みのプランを探す
function todaysCachedCoachPlan(){
  const todayIso = TODAY_ISO();
  return (state.coachPlans||[]).find(p => (p.date===todayIso || p.id===todayIso) && p.lifts);
}
function computeTodayPlan(){
  const todayIso = TODAY_ISO();
  const dow = new Date(todayIso+'T00:00:00').getDay();
  const base = dayPlanFor(dow, todayIso);
  const skippedToday = state.skips.find(s=>s.date===todayIso);
  const alreadyLogged = {
    workout: state.workouts.some(w=>w.date===todayIso),
    run: state.runs.some(r=>r.date===todayIso),
  };
  const weekStart = startOfWeek(todayIso);

  // 毎朝のAIバッチ判断（実際の記録を根拠にClaudeが分析した結果）がキャッシュされていれば、
  // それを優先して使う。無ければ端末内のルールベース判断にフォールバックする（オフラインでも必ず動く）。
  const cached = todaysCachedCoachPlan();
  if(cached){
    // Zone 2の時間ベースの日は距離(km)ではなく分数で表現するため、AIの回答(cached.run)・
    // 固定スケジュール(base.run)のどちらも「km系」と「分系」の両方をフォールバック込みで見る。
    const disabledNamesAi = new Set(state.profile?.disabledExercises||[]);
    let plan = {
      ...base,
      lifts: (cached.lifts||[]).filter(l=>!disabledNamesAi.has(l.name)),
      runTarget: cached.run?.target,
      runRange: cached.run?.range || (base.run?.kmMin!=null ? (base.run.kmMax!=null && base.run.kmMax!==base.run.kmMin ? `${base.run.kmMin}〜${base.run.kmMax}km` : `${base.run.kmMin}km`) : base.run?.km ? `${base.run.km}km` : undefined),
      runTargetMin: cached.run?.targetMin,
      runRangeMin: (cached.run?.targetMin!=null ? cached.run?.range : undefined)
        || (base.run?.minMin!=null ? (base.run.minMax && base.run.minMax!==base.run.minMin ? `${base.run.minMin}〜${base.run.minMax}分` : `${base.run.minMin}分`) : undefined),
      runHr: cached.run?.hr || (base.run?.hrLow!=null ? `${base.run.hrLow}〜${base.run.hrHigh}bpm` : null),
      runPaceNote: cached.run?.note || base.run?.paceNote || base.run?.note || null,
      runOptional: !!base.run?.optional,
      notes: cached.notes || [],
      reasoning: cached.reasoning || '',
      source: 'ai',
    };
    if(base.run?.isRace && plan.runTarget==null){
      plan.runTarget = 42.2;
      plan.runRange = 'フルマラソン(42.195km)';
      plan.runPaceNote = plan.runPaceNote || base.run.note;
      plan.isRace = true;
    }
    plan.skippedToday = skippedToday;
    plan.alreadyLogged = alreadyLogged;
    plan.mileageSoFar = round1(weeklyMileageSoFar(weekStart));
    return plan;
  }

  // ---- フォールバック: 端末内ルールベースの判断 ----
  const fatigueFlags = recentFatigueFlags(3);
  const painFlags = recentPainFlags(5);
  const mileageSoFar = weeklyMileageSoFar(weekStart);
  const runLoad7 = recentRunLoadKm(7);

  const disabledNames = new Set(state.profile?.disabledExercises||[]);
  let plan = { ...base, lifts: base.lifts.filter(l=>!disabledNames.has(l.name)).map(l=>({...l, suggestion: suggestSet(l)})) };
  let notes = [];
  let reasoningParts = [];

  // 痛み: ケガ予防を最優先する安全対応。増量は行わず、繰り返し痛みが出ている場合はさらに軽くする。
  if(painFlags.length && plan.lifts.length){
    plan.lifts = plan.lifts.map(l=>{
      const hist = lastSessionsFor(l.name, 1);
      const lastMaxWeight = hist.length ? topSetOf(hist[0].sets).weight : null;
      if(lastMaxWeight===null) return l;
      const safeWeight = painFlags.length>=2 ? round1(lastMaxWeight*0.9) : lastMaxWeight;
      if(l.suggestion.weight > safeWeight){
        return {...l, suggestion:{...l.suggestion, weight: safeWeight, note: icon('warn',12)+' 痛みの記録を考慮し、無理のない範囲に調整しました'}};
      }
      return l;
    });
    notes.push(icon('warn',13)+' 直近に痛み・違和感の記録があります。痛みが出る種目は無理をせず、悪化するようなら中止し、必要に応じて専門家に相談してください。ケガをしないことが最優先です。');
    reasoningParts.push('直近の痛みの記録を考慮し安全側に調整');
  }

  // fatigue guard: don't increase weight if recent fatigue/soreness/sickness flags are present,
  // and trim non-core accessory exercises (never drop below the core compound+accessory movements)
  if(fatigueFlags.length >= 2 && plan.lifts.length){
    plan.lifts = plan.lifts.map(l=>{
      const hist = lastSessionsFor(l.name, 1);
      const lastMaxWeight = hist.length ? topSetOf(hist[0].sets).weight : null;
      if(lastMaxWeight!==null && l.suggestion.weight > lastMaxWeight){
        return {...l, suggestion:{...l.suggestion, weight: lastMaxWeight, note: l.suggestion.note.split('→')[0] + '→ 直近の疲労を考慮し増量は見送り、同重量で'}};
      }
      return l;
    });
    const coreCount = plan.lifts.filter(l=>l.core).length;
    if(plan.lifts.length > Math.max(coreCount,3)){
      const dropped = plan.lifts.filter(l=>!l.core).slice(-1)[0];
      plan.lifts = plan.lifts.filter(l=> l.core || l!==dropped);
      if(dropped) notes.push(`${icon('trendUp',13)} 疲労を考慮し「${dropped.name}」は今日は見送り、メイン種目に集中しましょう。`);
    }
    notes.push(icon('moon',13)+' 直近で疲労・不調の記録が複数あります。無理せず調整してください。');
    reasoningParts.push('直近の疲労の記録を考慮しボリュームを調整');
  }

  // 直近のRUN負荷が高い場合は筋トレのボリュームにも配慮する
  if(runLoad7 >= 30 && plan.lifts.length){
    notes.push(`${icon('run',13)} 直近7日のRUN距離が${runLoad7}kmと多めです。筋トレは無理のない範囲で行いましょう。`);
    reasoningParts.push(`直近7日のRUN距離(${runLoad7}km)を考慮`);
  }

  // 同じ部位のトレーニングから間が空きすぎていないか
  if(base.group && plan.lifts.length){
    const gap = daysSinceGroupTrained(base.group);
    if(gap!==null && gap>=10){
      notes.push(`${icon('calendar',13)} ${GROUP_LABEL[base.group]}のトレーニングは${gap}日ぶりです。最初の種目は軽めから様子を見ましょう。`);
    }
  }

  // running distance/time suggestion — 距離(km)ベースの日と、Zone 2の分ベースの日を分けて扱う
  if(base.run && base.run.isRace){
    plan.runTarget = 42.2;
    plan.runRange = 'フルマラソン(42.195km)';
    plan.runPaceNote = base.run.note;
    plan.isRace = true;
  } else if(base.run && (base.run.km!=null || base.run.kmMin!=null)){
    let target = base.run.km || Math.round((base.run.kmMin+base.run.kmMax)/2);
    if(base.run.kmMin){
      target = fatigueFlags.length ? base.run.kmMin : Math.round((base.run.kmMin+base.run.kmMax)/2);
    }
    if(base.group==='long_run' && fatigueFlags.length>=2){
      target = Math.max(base.run.kmMin, Math.round(target*0.7));
      notes.push(icon('leg',13)+' 疲労が見えるためロング走の距離を控えめに調整しました。');
    }
    plan.runTarget = target;
    plan.runRange = base.run.kmMin!=null ? (base.run.kmMax!=null && base.run.kmMax!==base.run.kmMin ? `${base.run.kmMin}〜${base.run.kmMax}km` : `${base.run.kmMin}km`) : `${base.run.km}km`;
    plan.runPaceNote = base.run.note || base.run.paceNote || null;
  } else if(base.run && base.run.minMin!=null){
    let targetMin = base.run.minMax!=null ? Math.round((base.run.minMin+base.run.minMax)/2) : base.run.minMin;
    if(fatigueFlags.length) targetMin = base.run.minMin;
    if(fatigueFlags.length>=2 && !base.run.optional){
      notes.push(icon('leg',13)+' 疲労が見えるため今日はランの時間を控えめにしても大丈夫です。');
    }
    plan.runTargetMin = targetMin;
    plan.runRangeMin = (base.run.minMax!=null && base.run.minMax!==base.run.minMin) ? `${base.run.minMin}〜${base.run.minMax}分` : `${base.run.minMin}分`;
    plan.runHr = base.run.hrLow!=null ? `${base.run.hrLow}〜${base.run.hrHigh}bpm` : null;
    plan.runPaceNote = base.run.paceNote || null;
    plan.runOptional = !!base.run.optional;
  }

  // 進歩の一言：重量だけでなく、同重量での回数の伸びなど「総合的な進歩」も評価する
  if(plan.lifts.length && !skippedToday){
    const topLift = plan.lifts.find(l=>l.core) || plan.lifts[0];
    if(topLift){
      const hist = lastSessionsFor(topLift.name, 2);
      if(hist.length>=2){
        const t1 = topSetOf(hist[0].sets), t0 = topSetOf(hist[1].sets);
        if(t1.weight===t0.weight && t1.reps>t0.reps){
          reasoningParts.unshift(`前回同重量(${t1.weight}kg)で回数が${t0.reps}→${t1.reps}回に伸びており順調`);
        } else if(t1.weight>t0.weight){
          reasoningParts.unshift(`前回重量が${t0.weight}→${t1.weight}kgに伸びています`);
        }
      }
    }
  }

  // makeup note: was a lifting day missed this week for a group not yet covered?
  const weekSkips = state.skips.filter(s=>isInWeek(s.date, weekStart));
  const missedGroups = [];
  weekSkips.forEach(s=>{
    const d = new Date(s.date+'T00:00:00').getDay();
    const p = dayPlanFor(d, s.date);
    if(p.lifts.length){
      const doneForGroup = state.workouts.some(w=>isInWeek(w.date,weekStart) && w.group===p.group);
      if(!doneForGroup) missedGroups.push(GROUP_LABEL[p.group]);
    }
  });
  if(missedGroups.length && !skippedToday){
    notes.push(`${icon('notepad',13)} 今週 ${[...new Set(missedGroups)].join('・')} を実施できていません。余裕があれば埋め合わせを検討してください。`);
  }

  plan.notes = notes;
  plan.skippedToday = skippedToday;
  plan.alreadyLogged = alreadyLogged;
  plan.mileageSoFar = round1(mileageSoFar);
  plan.reasoning = reasoningParts.length ? reasoningParts.join('。')+'。' : (plan.lifts[0] ? plan.lifts[0].suggestion.note : '');
  plan.source = 'local';
  return plan;
}

/* =========================================================================
   IN-APP AI COACH (sample capability) — computed on-device when ユーザー taps the
   button, no external scheduled trigger involved.
   ========================================================================= */
function todaysMenu(type){
  const todayIso = TODAY_ISO();
  const wantId = todayIso+'_'+type;
  return (state.feedback||[]).find(f => (f.date===todayIso && f.type===type) || f.id===wantId);
}

function buildCoachPlanPrompt(){
  const todayIso = TODAY_ISO();
  const dow = new Date(todayIso+'T00:00:00').getDay();
  const weekdayNames = ['日','月','火','水','木','金','土'];
  // 各曜日の「今週の実際の日付」を求め、マラソン練習ブロック中はその週の距離をAIにも正しく伝える
  const weekDates = {};
  for(let d=0; d<7; d++){ weekDates[d] = addDays(todayIso, d-dow); }

  const scheduleLines = Object.keys(DAY_PLANS).map(d=>{
    const p = dayPlanFor(Number(d), weekDates[d]);
    const parts = [];
    if(p.run){
      if(p.run.isRace) parts.push(`本番(フルマラソン42.195km、サブ4目標${paceLabel(SUB4_PACE_SEC)}/km)`);
      else if(p.run.km!=null) parts.push(`run ${p.run.km}km`);
      else if(p.run.kmMin!=null) parts.push(`run ${p.run.kmMin}〜${p.run.kmMax}km`);
      else if(p.run.minMin!=null){
        const rangeTxt = (p.run.minMax!=null && p.run.minMax!==p.run.minMin) ? `${p.run.minMin}〜${p.run.minMax}分` : `${p.run.minMin}分`;
        const hrTxt = (p.run.hrLow!=null) ? `, HR${p.run.hrLow}〜${p.run.hrHigh}bpm(Zone 2)` : '';
        parts.push(`run ${rangeTxt}${hrTxt}${p.run.optional?' [任意]':''}`);
      }
    }
    if(p.activity) parts.push(`${p.activity.label} ${p.activity.minMin}〜${p.activity.maxMin}分${p.activity.optional?' [任意]':''}`);
    if(p.interval) parts.push(`interval ${p.interval.distanceKm}km×${p.interval.reps}本${p.interval.optional?' [任意]':''}`);
    if(p.rest && !parts.length) parts.push('完全休養');
    return `${weekdayNames[d]}: group "${p.group}" (${p.label}) / ${parts.join(', ')||'休み'}`;
  }).join('\n');

  const disabledExNames = new Set(state.profile?.disabledExercises||[]);
  const compLines = Object.entries(GROUP_LIFTS).map(([g,lifts])=>{
    const items = lifts.filter(l=>!disabledExNames.has(l.name)).map(l=>`${l.name}(目標${l.targetReps}回×${l.sets}set${l.core?', core':', accessory'}${l.compound?', compound':''})`).join(', ');
    return `- ${g}: ${items}`;
  }).join('\n');

  const starterLines = Object.entries(STARTER_WEIGHT).map(([n,w])=>`${n}:${w}kg`).join(', ');

  const recentWorkouts = [...state.workouts].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,40);
  const recentRuns = [...state.runs].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20);
  const recentSkips = [...state.skips].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20);
  const recentWeights = [...state.weights].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,14);

  return `あなたは ユーザー の個人トレーニングArtifact「フィジークコーチ」のAIパーソナルコーチです。今日(${todayIso}, ${weekdayNames[dow]}曜)の推奨トレーニングプランを、実際の記録データに基づいて、経験豊富で安全重視の実在のコーチのように判断してください。

【週間スケジュール(固定)】
${scheduleLines}

【グループごとの基本種目構成(通常はこの通りに全種目を提案する。疲労/痛み/RUN負荷など根拠がある時だけ削る)】
${compLines}

【初回(記録なし)の開始重量(kg)。big3種目(ベンチプレス/スクワット)は下のbaselineを使うこと】
${starterLines}

【baseline】${JSON.stringify(state.baseline)}
【profile(目標)】${JSON.stringify(state.profile)}

【直近のトレーニング記録(最大40件, 新しい順)】
${JSON.stringify(recentWorkouts)}

【直近のRUN記録(最大20件, 新しい順)】
${JSON.stringify(recentRuns)}

【直近の休養/スキップ記録(最大20件, 新しい順。reason="pain"はケガの可能性があり、fatigue/soreness/sleep/sickより重く扱うこと。noteフィールドに部位などの自由記述がある場合がある)】
${JSON.stringify(recentSkips)}

【直近の体重記録(最大14件, 新しい順。参考情報でありこれ自体で重量を変えない)】
${JSON.stringify(recentWeights)}

【判断ルール】
1. 重量は自動で増やしたり減らしたりしないこと(2026-10-02 ユーザーの要望により、勝手な増量・減量の提案は廃止)。記録がある種目は、直近セッションの「実測トップセット」(最も重い重量、同重量なら回数が多い方)の重量をそのまま次回の目安(suggestion.weight)として提示する。重量を上げるかどうかはユーザー自身が判断するので、達成状況はnoteで一言伝える程度にとどめ、増量そのものを提案しない。
2. 直近5日以内にreason="pain"の記録が1件あれば現状維持。2件以上なら前回実測重量から約10%減らす(安全のための減量のみ例外的に許可)。痛みが出そうな種目は代替や中止を勧める一言をnotesかper-exercise noteに入れ、深刻/継続的なら受診も勧める。ケガ予防を最優先。
3. 直近3日以内にfatigue/soreness/sleep/sickの記録が2件以上あれば種目数がcore+3を超える場合にaccessory種目を1つ減らす(coreは絶対に削らない)。重量は元々増やさない方針なのでこの観点での調整は不要。
4. 直近7日のRUN距離合計が30km以上なら、筋トレのボリューム/強度をやや控えめにする。
5. 同じグループを10日以上やっていなければ最初の種目は軽めから、という一言を添える。
6. 進歩は重量だけでなく、同重量での回数増加や完遂なども評価してreasoningに反映してよい。
7. RUNがある日のうち、距離(km)ベースの日は具体的な目標km数値を、Zone 2など分ベースの日は具体的な分数値を、それぞれ範囲内で提案する(疲労/痛みの兆候があれば低め寄り)。上記【週間スケジュール】でgroupが"long_run"となっている曜日(ロング走)は、直近の実施距離の傾向を見て無理のない範囲で少しずつ伸ばす方向で提案する。interval[任意]の枠がある曜日は、忙しければ本数を減らす/見送ってよい旨を伝えること。
8. ユーザーの長期目標は「熊本城マラソンでサブ4」「ベンチプレス100kg」「筋肉量を維持・向上しつつ持久力を伸ばす」「サッカー/フットサルでも長時間動ける身体を作る」というハイブリッド(筋トレ+Zone 2ラン)方針。筋トレの強度を上げすぎてランの疲労回復を妨げないよう、また逆にランを優先しすぎて筋力が落ちないよう、バランスを意識すること。

今日の曜日から今日のgroup/labelは上記スケジュールの通りに決めること。もし今日すでに休養(skip)記録があっても、通常通りプランは作成してよい(アプリ側で休養日UIに切り替える)。上記【週間スケジュール】で完全休養やinterval[任意]となっている曜日はアプリ側が固定で表示するので、それらの日はliftsのみ(該当あれば)を判断し、runフィールドは省略してよい。土曜はサッカー/フットサルを前提にせず、胸トレのみとして判断すること。

以下のJSON形式でのみ回答してください(説明文は不要):
{
  "group": "<今日のgroup key>",
  "label": "<今日のlabel>",
  "lifts": [ {"name":"<種目名。上記構成の名称と完全一致させる>", "core": true|false, "suggestion": {"weight": <kg数値。直近の実測トップセット重量をそのまま使うこと(自動で増やさない。安全上の理由でのみ減らしてよい)>, "reps": <目標回数>, "sets": <目標セット数>, "note": "<前回の実測とこの種目の状態を一言、日本語>"} } ],
  "run": {"target": <km数値、距離ベースの日のみ>, "targetMin": <分数値、Zone 2など時間ベースの日のみ>, "range": "<例 9〜12km、または30分>", "hr": "<例 120〜135bpm、任意>", "note": "<任意>"},
  "notes": ["<0〜3件、安全上の注意や補足を日本語で>"],
  "reasoning": "<今日のプラン全体の理由を1文、30〜70字程度の日本語で、ユーザーが一目で分かるように>",
  "judgmentLog": { "weekday":"${weekdayNames[dow]}", "decision":"hold|decrease|rest_recommended" }
}
RUNのみの日(group "run")はliftsを空配列[]にし、runフィールドを入れてください。RUNが無い日(火・日の完全休養日など)はrunフィールドを省略してください。距離ベースの日はtarget/rangeをkmで、時間ベースの日はtargetMin/rangeを分で入れてください(両方は入れない)。`;
}

async function generateAiCoachPlan(){
  let sample = null;
  try{ if(window.claude && window.claude.use) sample = await window.claude.use('sample'); }catch(e){ sample = null; }
  const btn = document.getElementById('ai-plan-btn');
  const statusEl = document.getElementById('ai-plan-status');
  if(!sample){
    if(statusEl) statusEl.textContent = 'この環境ではAIプラン生成が使えません。通常の自動プランをご利用ください。';
    return;
  }
  if(btn) btn.disabled = true;
  if(statusEl) statusEl.textContent = 'AIコーチが分析中...(30秒〜2分ほどかかります)';
  try{
    const prompt = buildCoachPlanPrompt();
    const data = await sample.json(prompt, {modelTier:'complex', cache:false});
    if(!data || !Array.isArray(data.lifts)) throw {code:'bad_shape'};
    const todayIso = TODAY_ISO();
    const planDoc = {
      group: data.group, label: data.label, icon: data.icon,
      lifts: data.lifts, run: data.run||null, notes: data.notes||[],
      reasoning: data.reasoning||'', judgmentLog: data.judgmentLog||{},
      date: todayIso, generatedAt: new Date().toISOString(), source:'ai-inapp',
    };
    await storeSetDoc('coachPlans/'+todayIso, planDoc);
    localUpsert('coachPlans', todayIso, planDoc);
    renderAll();
    toast('AIコーチのプランを反映しました');
  }catch(e){
    if(statusEl){
      if(e && e.code==='not_granted') statusEl.textContent = 'AI機能の利用が許可されていません。';
      else if(e && e.code==='rate_limited') statusEl.textContent = '混み合っています。少し時間をおいて試してください。';
      else statusEl.textContent = 'プラン生成に失敗しました。もう一度試すか、通常のプランをご利用ください。';
    }
    if(btn) btn.disabled = false;
  }
}

function buildMenuPrompt(type){
  const todayIso = TODAY_ISO();

  if(type==='study'){
    const todayStudy = state.studySessions.filter(s=>s.date===todayIso);
    const weekStart = startOfWeek(todayIso);
    const weekStudyHours = round1(weekSessionsTotalSec('studySessions', weekStart)/3600);
    const studyTargetHours = state.profile.studyWeeklyTargetHours||8;
    const goals = studyExamGoalsList().map(g=>`${g.name}(${g.date?`目標日 ${g.date}、`:''}${examGoalDaysLeftLabel(g.date)})`).join(' / ') || '(未設定)';
    return `あなたは ユーザー の学習コーチです。以下の試験目標と今週の進捗を踏まえて、今日やるとよい勉強メニューを具体的に提案してください(科目・内容・目安時間)。過去の記録へのコメントではなく、これから今日やることの提案にしてください。

ユーザー の試験目標: ${goals}
今週の勉強時間目標: ${studyTargetHours}時間 ・ 今週ここまでの実績: ${weekStudyHours}時間
今日すでに記録された勉強(あれば、重複しない内容を提案する参考に): ${JSON.stringify(todayStudy)}

書き方:
- 複数の試験目標がある場合は、残り日数や進捗のバランスを見て優先度も一言添える
- 「今日は〇〇を△△分」のように具体的に
- 3〜5文程度、前向きなトーンで
- 説明文やJSONは不要です。提案本文だけを日本語のプレーンテキストで返してください。`;
  }

  if(type==='meal'){
    const todayMeals = state.meals.filter(m=>m.date===todayIso);
    const n = todayNutrition(todayIso);
    const p = state.profile;
    return `あなたは ユーザー の栄養コーチ兼料理の先生です。ユーザー は基本的に1日2食(だいたい昼食と夕食)です。以下の1日の栄養目標と、今日ここまでの摂取量を踏まえて、今日の昼食(すでに昼食を記録済みならこれからの食事)として何を食べるとよいか、実際に自炊できる具体的な料理案をちょうど3パターン提案してください。過去の記録へのコメントではなく、これから食べるもの・作るものの提案にしてください。

1日の栄養目標: カロリー${p.calorieTarget}kcal ・ タンパク質${p.proteinTarget}g ・ 脂質${p.fatTarget}g ・ 炭水化物${p.carbTarget}g
今日ここまでの摂取量: カロリー${n.kcal}kcal ・ タンパク質${n.protein}g ・ 脂質${n.fat}g ・ 炭水化物${n.carb}g
今日すでに記録された食事: ${JSON.stringify(todayMeals)}

条件:
- 3パターンは方向性を変える(例: 高タンパク重視/時短・コンビニ活用/しっかりめの自炊、など)
- 残りの目標(特にタンパク質)に対して過不足がなさそうな内容にする
- 材料は分量(g・個数など)付きで、実際に自炊できる現実的な手順にする(コンビニ食品を使う場合は手順を短くしてよい)
- 材料ごとにカロリー・PFCを見積もり、その料理の合計はそれら材料の合計と一致させること(ユーザー が後から「ご飯を抜く」のように材料単位で増減できるようにするため)。調味料など影響が小さいものは0で構わない
- 材料は主菜・主要な材料を先頭に、調味料など補助的なものを後ろに並べる

以下のJSON形式でのみ回答してください(説明文は不要。optionsは必ずちょうど3件、優先度が高いと思う順に並べる):
{"options":[
  {"name":"<料理名、15字程度>", "summary":"<なぜこれを勧めるか、25字程度の日本語>",
   "ingredients":[{"name":"<材料名>", "amount":"<分量、例: 150g、1個、大さじ1>", "kcal":<この材料のkcal数値>, "protein":<g数値>, "fat":<g数値>, "carb":<g数値>}, "..."],
   "steps":["<手順1文目>", "<手順2文目>", "..."]}
]}`;
  }
}

async function generateAiMenu(type){
  let sample = null;
  try{ if(window.claude && window.claude.use) sample = await window.claude.use('sample'); }catch(e){ sample = null; }
  const btn = document.getElementById('ai-menu-btn-'+type);
  const statusEl = document.getElementById('ai-menu-status-'+type);
  if(!sample){
    if(statusEl) statusEl.textContent = 'この環境ではAIメニュー提案が使えません。';
    return;
  }
  if(btn) btn.disabled = true;
  if(statusEl) statusEl.textContent = '今日のメニューを考えています...(5〜30秒ほど)';
  try{
    const prompt = buildMenuPrompt(type);
    const todayIso = TODAY_ISO();
    const docId = todayIso+'_'+type;
    if(type==='meal'){
      const data = await sample.json(prompt, {modelTier:'default', cache:false});
      // 材料ごとにkcal/PFCを持たせておくと、後で ユーザー が「ご飯を抜く」のように
      // 材料単位で外したり足したりした時にその場で合計を再計算できる。
      const options = Array.isArray(data?.options) ? data.options.slice(0,3).map(o=>{
        const ingredients = Array.isArray(o.ingredients) ? o.ingredients.map(ing=>{
          if(ing && typeof ing==='object' && !Array.isArray(ing)){
            return {
              name: String(ing.name||'材料'), amount: String(ing.amount||''),
              kcal: Math.round(Number(ing.kcal)||0), protein: round1(Number(ing.protein)||0),
              fat: round1(Number(ing.fat)||0), carb: round1(Number(ing.carb)||0),
            };
          }
          return {name:String(ing), amount:'', kcal:0, protein:0, fat:0, carb:0};
        }) : [];
        const sum = ingredients.reduce((a,it)=>({kcal:a.kcal+it.kcal,protein:a.protein+it.protein,fat:a.fat+it.fat,carb:a.carb+it.carb}),{kcal:0,protein:0,fat:0,carb:0});
        return {
          name: String(o.name||'メニュー'), summary: String(o.summary||''),
          kcal: sum.kcal || Math.round(Number(o.kcal)||0),
          protein: round1(sum.protein || Number(o.protein)||0),
          fat: round1(sum.fat || Number(o.fat)||0),
          carb: round1(sum.carb || Number(o.carb)||0),
          ingredients,
          steps: Array.isArray(o.steps) ? o.steps.map(String) : [],
        };
      }) : [];
      if(options.length<2) throw {code:'bad_shape'};
      const doc = { date: todayIso, type, options, generatedAt: new Date().toISOString() };
      await storeSetDoc('feedback/'+docId, doc);
      localUpsert('feedback', docId, doc);
    } else {
      const result = await sample(prompt, {modelTier:'default', cache:false});
      const text = (result && result.text || '').trim();
      if(!text) throw {code:'empty'};
      const doc = { date: todayIso, type, text, generatedAt: new Date().toISOString() };
      await storeSetDoc('feedback/'+docId, doc);
      localUpsert('feedback', docId, doc);
    }
    renderAll();
  }catch(e){
    if(statusEl){
      if(e && e.code==='not_granted') statusEl.textContent = 'AI機能の利用が許可されていません。';
      else if(e && e.code==='rate_limited') statusEl.textContent = '混み合っています。少し時間をおいて試してください。';
      else statusEl.textContent = 'メニュー生成に失敗しました。もう一度試してください。';
    }
    if(btn) btn.disabled = false;
  }
}

/* =========================================================================
   NUTRITION
   ========================================================================= */
function findFood(name){
  const mf = findMextFood(name);
  if(mf) return {name: mextFoodLabel(mf), per100:[mf.per100.kcal, mf.per100.p, mf.per100.f, mf.per100.c], unitWeight: mf.defaultG||100, mext:true};
  if(FOOD_DB_LEGACY[name]) return {name, per100:FOOD_DB_LEGACY[name], unitWeight: UNIT_WEIGHT[name]||50, mext:false};
  const key = Object.keys(FOOD_DB_LEGACY).find(k=> name.includes(k) || k.includes(name));
  return key ? {name:key, per100:FOOD_DB_LEGACY[key], unitWeight: UNIT_WEIGHT[key]||50, mext:false} : null;
}
function parseMealLine(line){
  line = line.trim(); if(!line) return null;
  const m = line.match(/^(.+?)\s*([0-9]+(?:\.[0-9]+)?)\s*(g|ｇ|グラム|ml|個|コ|杯|枚|本|パック)?$/);
  if(!m) return {name:line, weightG:null, kcal:0,protein:0,fat:0,carb:0, unmatched:true};
  let [, rawName, amountStr, unit] = m;
  const name = rawName.trim();
  const amount = parseFloat(amountStr);
  const food = findFood(name);
  let weightG = amount;
  if(unit && ['個','コ','杯','枚','本','パック'].includes(unit)){
    weightG = amount * (food ? food.unitWeight : (UNIT_WEIGHT[name]||50));
  }
  if(!food){
    return {name, weightG, kcal:0,protein:0,fat:0,carb:0, unmatched:true};
  }
  const f = weightG/100;
  return {name: food.name, weightG, kcal: Math.round(food.per100[0]*f), protein: round1(food.per100[1]*f), fat: round1(food.per100[2]*f), carb: round1(food.per100[3]*f), unmatched:false, mext:food.mext};
}
/* --- MEXT food picker: search + favorites (used by the meal sheet's 🔍検索 mode) --- */
function isFavoriteFood(id){ return (state.profile?.favoriteFoodIds||[]).includes(id); }
async function toggleFavoriteFood(id, skipRender){
  const list = state.profile.favoriteFoodIds ? [...state.profile.favoriteFoodIds] : [];
  const i = list.indexOf(id);
  if(i>-1) list.splice(i,1); else list.push(id);
  state.profile.favoriteFoodIds = list;
  await storeMergeDoc('settings/profile', {favoriteFoodIds: list});
  if(!skipRender) renderFoodSearchTab();
}
function addMextFoodToMeal(id, weightG){
  const mf = MEXT_FOODS.find(f=>f.id===id); if(!mf) return;
  const w = weightG>0 ? weightG : mf.defaultG;
  const f = w/100;
  const item = { id:mf.id, name: mextFoodLabel(mf), weightG:w, kcal:Math.round(mf.per100.kcal*f), protein:round1(mf.per100.p*f), fat:round1(mf.per100.f*f), carb:round1(mf.per100.c*f), unmatched:false, mext:true };
  window._mealItems = (window._mealItems||[]).concat([item]);
  renderMealPreview();
  toast(`${item.name} を追加しました`, 1400);
}
// 直近の記録から「最近使った食品」を拾う(star登録の手間なしで、実際によく食べているものが
// すぐ出てくるようにするため・2026-10-27 ユーザーの要望「食事をもっと使いやすく」より)。
// 2026-10-27以前に記録した項目にはidが無いため、それらはここには出てこない(今後の記録から
// 徐々に効くようになる)。
function recentlyUsedFoodIds(limit){
  const ids = [];
  const mealsDesc = [...state.meals].sort((a,b)=> (b.createdAt||0)-(a.createdAt||0));
  for(const m of mealsDesc){
    for(const it of (m.items||[])){
      if(it.id && !ids.includes(it.id)){
        ids.push(it.id);
        if(ids.length>=limit) return ids;
      }
    }
  }
  return ids;
}
function renderFoodSearchTab(){
  const box = document.getElementById('food-search-box');
  if(!box) return;
  box.innerHTML = `
    <div id="food-recent-box"></div>
    <div id="food-fav-box"></div>
    <div class="field"><label>食品を検索</label><input type="text" id="food-query" placeholder="例: 鶏むね、ブロッコリー" oninput="renderFoodResults()"></div>
    <div id="food-results-box"></div>
  `;
  renderFoodRecent();
  renderFoodFavorites();
  renderFoodResults();
}
function renderFoodRecent(){
  const box = document.getElementById('food-recent-box');
  if(!box) return;
  const favIds = state.profile?.favoriteFoodIds || [];
  const recentIds = recentlyUsedFoodIds(10).filter(id=>!favIds.includes(id)).slice(0,6);
  const recentFoods = recentIds.map(id=>MEXT_FOODS.find(f=>f.id===id)).filter(Boolean);
  box.innerHTML = recentFoods.length ? `
    <div class="field"><label>${icon('clock',13)} 最近使った食品</label>
      <div class="chip-row">${recentFoods.map(f=>`<span class="chip" onclick="addMextFoodToMeal('${f.id}', ${f.defaultG})">${mextFoodLabel(f)} (${f.defaultG}g)</span>`).join('')}</div>
    </div>` : '';
}
function renderFoodFavorites(){
  const box = document.getElementById('food-fav-box');
  if(!box) return;
  const favIds = state.profile?.favoriteFoodIds || [];
  const favFoods = MEXT_FOODS.filter(f=>favIds.includes(f.id));
  box.innerHTML = favFoods.length ? `
    <div class="field"><label>${icon('star',13)} よく使う食品</label>
      <div class="chip-row">${favFoods.map(f=>`<span class="chip" onclick="addMextFoodToMeal('${f.id}', ${f.defaultG})">${mextFoodLabel(f)} (${f.defaultG}g)</span>`).join('')}</div>
    </div>` : '';
}
function renderFoodResults(){
  const box = document.getElementById('food-results-box');
  if(!box) return;
  const favIds = state.profile?.favoriteFoodIds || [];
  const query = (document.getElementById('food-query')?.value||'').trim();
  const results = query ? MEXT_FOODS.filter(f=> f.name.includes(query) || f.aliases.some(a=>a.includes(query)) ) : MEXT_FOODS;
  box.innerHTML = results.slice(0,25).map(f=>`
    <div class="food-row">
      <div class="food-row-main">
        <div class="food-row-name">${mextFoodLabel(f)}</div>
        <div class="food-row-macro">100gあたり ${f.per100.kcal}kcal・P${f.per100.p}g F${f.per100.f}g C${f.per100.c}g</div>
      </div>
      <button class="fav-star ${favIds.includes(f.id)?'on':''}" onclick="toggleFavoriteFoodInline('${f.id}')">${favIds.includes(f.id)?'⭐':'☆'}</button>
      <input type="number" class="food-row-g" id="fg-${f.id}" value="${f.defaultG}" step="1">
      <button class="btn small" style="margin:0" onclick="addMextFoodToMeal('${f.id}', parseFloat(document.getElementById('fg-${f.id}').value)||${f.defaultG})">＋</button>
    </div>`).join('') || `<div class="empty-note">見つかりませんでした</div>`;
}
async function toggleFavoriteFoodInline(id){
  await toggleFavoriteFood(id, true);
  renderFoodRecent();
  renderFoodFavorites();
  renderFoodResults();
}
function todayNutrition(dateIso){
  let kcal=0, p=0, f=0, c=0;
  state.meals.filter(m=>m.date===dateIso).forEach(m=>{
    (m.items||[]).forEach(it=>{ kcal+=it.kcal||0; p+=it.protein||0; f+=it.fat||0; c+=it.carb||0; });
  });
  state.proteinLogs.filter(pl=>pl.date===dateIso).forEach(pl=>{
    kcal += (pl.kcal||0)*(pl.count||1); p += (pl.protein||0)*(pl.count||1);
    f += (pl.fat||0)*(pl.count||1); c += (pl.carb||0)*(pl.count||1);
  });
  return {kcal:Math.round(kcal), protein:round1(p), fat:round1(f), carb:round1(c)};
}
// 今日の目標に対して「あと食べられる」栄養素の余裕。目標を超えている場合はマイナス値を
// そのまま返す(呼び出し側でAIへの指示や表示メッセージを調整するため)。
function remainingNutritionToday(){
  const n = todayNutrition(TODAY_ISO());
  const p = state.profile;
  return {
    kcal: Math.round(p.calorieTarget - n.kcal),
    protein: round1(p.proteinTarget - n.protein),
    fat: round1(p.fatTarget - n.fat),
    carb: round1(p.carbTarget - n.carb),
  };
}
// 目標に対する進捗バー1行分のHTML。overIsBad=trueの栄養素(カロリー/脂質/炭水化物)は
// 目標超えでバーが警告色になり「⚠️ オーバー」と出る。overIsBad=false(タンパク質)は
// 目標超えを良いこととして扱い、通常色のまま「✅」を出す。
function nutriBarRow(label, value, target, unit, colorVar, overIsBad, marginTop){
  const t = target>0 ? target : 1;
  const pct = clamp(value/t*100,0,100);
  const isOver = target>0 && value>target;
  const barColor = (isOver && overIsBad) ? 'var(--danger)' : colorVar;
  const tag = isOver ? (overIsBad ? ' <span style="color:var(--danger);font-weight:700">'+icon('warn',12)+' オーバー</span>' : ' '+icon('check',12)) : '';
  return `<div class="nutri-row"${marginTop?' style="margin-top:8px"':''}><span>${label}</span><span class="num">${value} / ${target}${unit}${tag}</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${barColor}"></div></div>`;
}

/* =========================================================================
   RENDER: TAB SWITCHING
   ========================================================================= */
function switchTab(tab){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-'+tab).classList.add('active');
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.toggle('active', b.dataset.tab===tab));
  renderView(tab);
  window.scrollTo(0,0);
}
function renderAll(){
  renderSyncBanner();
  const active = document.querySelector('.tab-btn.active')?.dataset.tab || 'home';
  renderView(active);
}
function renderView(tab){
  if(tab==='home') renderHome();
  else if(tab==='history') renderHistory();
  else if(tab==='pr') renderPR();
  else if(tab==='weekly') renderWeekly();
  else if(tab==='goals') renderGoals();
}

/* =========================================================================
   RENDER: HOME
   ========================================================================= */
let homeOpenSection = 'physique'; // フィジーク/食事/勉強のうち今開いているセクション（アコーディオン、再描画をまたいで保持）
function setHomeSection(name, ev){
  if(ev) ev.preventDefault();
  homeOpenSection = (homeOpenSection===name) ? null : name; // 同じ見出しをもう一度押したら閉じる
  renderHome();
}
function renderHome(){
  const el = document.getElementById('view-home');
  if(!state.ready){ el.innerHTML = `<div class="empty-note">読み込み中…</div>`; return; }
  const plan = computeTodayPlan();
  const big3 = big3Data();
  const bench = big3.bench;
  const benchToGo = bench.weight ? round1(bench.goal - bench.weight) : bench.goal;
  const runWeeklyTargetKm = state.profile.runWeeklyTargetKm||25;
  const w = latestWeight();
  const wGoalDist = w > state.profile.weightGoalMax ? round1(w-state.profile.weightGoalMax) : (w < state.profile.weightGoalMin ? round1(state.profile.weightGoalMin-w) : 0);

  // 今日の主目的(リフト日なら筋トレ、RUNのみの日ならラン)が記録済みなら、
  // 「今日の予定」は用済みなので詳細プランではなく「お疲れ様でした」の完了表示にする
  // 完全休養日(plan.rest)はそもそもやることがないので、記録の有無に関わらず「用済み」扱いにする
  const primaryDone = !plan.skippedToday && (plan.rest ? true : (plan.lifts.length ? plan.alreadyLogged.workout : plan.alreadyLogged.run));

  let planHtml = '';
  if(plan.skippedToday){
    const reasonLabel = SKIP_REASONS.find(r=>r.k===plan.skippedToday.reason)?.label || plan.skippedToday.reason;
    const makeup = suggestMakeupDay(TODAY_ISO());
    const makeupHtml = makeup
      ? `<div class="plan-note" style="text-align:left;max-width:none;margin-top:8px;color:var(--text-dim)">${icon('calendar',13)} 代わりに <b style="color:var(--text)">${makeup.dateLabel}</b>(次の完全休養日)に「${makeup.missedLabel}」をやるのはどうですか？</div>`
      : '';
    planHtml = `<div class="rest-badge">${icon('moon',15)} 今日は休養日 — ${reasonLabel}</div>
      <div class="plan-note" style="max-width:none;margin-top:8px">無理せずしっかり休んでください。スケジュールは自動で調整されます。</div>${makeupHtml}`;
  } else {
    const liftsDone = plan.lifts.length>0 && plan.alreadyLogged.workout;
    const runDone = !!plan.run && plan.alreadyLogged.run;
    // Zone 2など「分」ベースのランかどうかは、固定スケジュール(plan.run)の形で判定する
    const runIsTimeBased = !!(plan.run && plan.run.minMin!=null);

    if(plan.restNote){
      planHtml += `<div class="rest-badge">${icon('moon',15)} 休養日</div>
        <div class="plan-note" style="max-width:none;margin-top:8px">${plan.restNote}</div>`;
    }

    if(liftsDone){
      planHtml += `<div class="rest-badge" style="background:var(--success-soft);color:#9BFFC2;font-weight:700">${icon('check',15)} お疲れ様でした！筋トレ記録済みです</div>`;
    } else {
      planHtml += plan.lifts.map(l=>`
        <div class="plan-row">
          <div>
            <div class="plan-name">${l.name}</div>
            <div class="plan-sub">${l.suggestion.note}</div>
          </div>
          <div style="text-align:right">
            <div class="plan-target">${l.suggestion.weight}kg×${l.suggestion.reps}</div>
            <div class="plan-note">${l.suggestion.sets}セット</div>
          </div>
        </div>`).join('');
    }
    if(plan.run && !runDone){
      const targetHtml = runIsTimeBased ? `${plan.runTargetMin}分` : `${plan.runTarget}km`;
      const rangeHtml = runIsTimeBased ? plan.runRangeMin : plan.runRange;
      const subHtml = runIsTimeBased
        ? (plan.runHr ? `心拍${plan.runHr}` : 'Zone 2ラン')
        : `${plan.mileageSoFar}km / 週（現時点）`;
      planHtml += `<div class="plan-row">
        <div><div class="plan-name">${icon('run',15)} RUN${plan.runOptional?` <span class="faint" style="font-weight:400">(任意)</span>`:''}</div><div class="plan-sub">${subHtml}</div></div>
        <div style="text-align:right"><div class="plan-target">${targetHtml}</div><div class="plan-note">目安 ${rangeHtml}</div></div>
      </div>`;
      if(plan.runPaceNote){
        planHtml += `<div class="plan-note" style="text-align:left;max-width:none;margin-top:4px;color:var(--text-dim)">${icon('run',12)} ${plan.runPaceNote}</div>`;
      }
    } else if(runDone && plan.lifts.length===0 && !plan.rest){
      // RUNのみの日でランが完了 → 筋トレ日と同じ「お疲れ様」表示
      planHtml += `<div class="rest-badge" style="background:var(--success-soft);color:#9BFFC2;font-weight:700">${icon('check',15)} お疲れ様でした！ラン記録済みです</div>`;
    } else if(runDone && liftsDone){
      planHtml += `<div class="plan-note" style="text-align:left;max-width:none;margin-top:8px;color:var(--text-dim)">${icon('run',13)} ランも記録済みです。しっかり栄養と睡眠を摂って、回復させましょう。</div>`;
    } else if(liftsDone){
      planHtml += `<div class="plan-note" style="text-align:left;max-width:none;margin-top:8px;color:var(--text-dim)">しっかり栄養と睡眠を摂って、回復させましょう。</div>`;
    }

    if(plan.activity){
      const a = plan.activity;
      const activityRange = (a.maxMin && a.maxMin!==a.minMin) ? `${a.minMin}〜${a.maxMin}分` : `${a.minMin}分`;
      planHtml += `<div class="plan-row">
        <div><div class="plan-name">${icon('run',15)} ${a.label}${a.optional?` <span class="faint" style="font-weight:400">(任意)</span>`:''}</div>${a.note?`<div class="plan-sub">${a.note}</div>`:''}</div>
        <div style="text-align:right"><div class="plan-target">${activityRange}</div></div>
      </div>`;
    }
    if(plan.interval){
      const iv = plan.interval;
      planHtml += `<div class="plan-row">
        <div><div class="plan-name">${icon('run',15)} インターバル${iv.optional?` <span class="faint" style="font-weight:400">(任意)</span>`:''}</div>${iv.restNote?`<div class="plan-sub">${iv.restNote}</div>`:''}</div>
        <div style="text-align:right"><div class="plan-target">${iv.distanceKm}km×${iv.reps}本</div><div class="plan-note">${iv.paceNote||''}</div></div>
      </div>`;
      if(iv.totalNote){
        planHtml += `<div class="plan-note" style="text-align:left;max-width:none;margin-top:4px;color:var(--text-dim)">${icon('run',12)} ${iv.totalNote}</div>`;
      }
    }
    if(plan.dayNote){
      planHtml += `<div class="plan-note" style="text-align:left;max-width:none;margin-top:8px;color:var(--text-dim)">${icon('warn',13)} ${plan.dayNote}</div>`;
    }
  }
  const goalLine = (plan.skippedToday || primaryDone) ? '' : plan.lifts.length ? `<div class="today-goal">${icon('target',15)} ${plan.lifts[0].name} ${plan.lifts[0].suggestion.weight}kg×${plan.lifts[0].suggestion.reps} を狙いましょう(${(plan.lifts[0].suggestion.note.split('→')[1]||'前回と同じ重量で').trim()})</div>` : `<div class="today-goal">${icon('target',15)} 今日はラン中心の日。無理のないペースで走りましょう</div>`;
  const notesHtml = (plan.skippedToday || primaryDone) ? '' : plan.notes.map(n=>`<div class="plan-note" style="text-align:left;max-width:none;margin-top:6px;color:#F6D497">${n}</div>`).join('');
  const reasoningHtml = (!plan.skippedToday && !primaryDone && plan.reasoning) ? `<div class="plan-note" style="text-align:left;max-width:none;margin:2px 0 10px;color:var(--text-dim);font-size:12px">${icon('brain',13)} ${plan.reasoning}${plan.source==='ai'?' <span class="faint">(AIコーチ分析)</span>':''}</div>` : '';
  const aiPlanSectionHtml = (plan.skippedToday || primaryDone) ? '' : (plan.source==='ai'
    ? `<div class="card-divider" style="text-align:left"><a href="javascript:void(0)" onclick="generateAiCoachPlan()" style="color:var(--text-dim);font-size:11px;text-decoration:underline">${icon('refresh',12)} AIプランを再生成</a></div>`
    : `<div class="card-divider">
         <button class="btn secondary" id="ai-plan-btn" style="width:100%" onclick="generateAiCoachPlan()">AIコーチにプランを作ってもらう</button>
         <div id="ai-plan-status" class="faint" style="font-size:11px;margin-top:6px"></div>
       </div>`);

  const nutrition = todayNutrition(TODAY_ISO());
  const studySecToday_stat = sessionsTotalSec('studySessions', TODAY_ISO());

  const dayIcon = plan.rest ? icon('moon',22) : (plan.group==='run' || plan.group==='long_run') ? icon('run',22) : icon('dumbbell',22);

  el.innerHTML = `
    <div class="today-card">
      <div class="today-eyebrow">${dayIcon} 今日のメニュー</div>
      <div class="today-title">${plan.label}</div>
      ${goalLine}
      ${planHtml}
      ${notesHtml}
      ${reasoningHtml}
    </div>
    ${aiPlanSectionHtml}

    <div class="stat-grid">
      <div class="stat-tile"><div class="icon">${icon('book',17)}</div><div class="val">${fmtHM(studySecToday_stat)}</div><div class="lbl">今日の勉強時間</div></div>
      <div class="stat-tile"><div class="icon">${icon('run',17)}</div><div class="val">${round1(Math.max(0,runWeeklyTargetKm-plan.mileageSoFar))>0? round1(Math.max(0,runWeeklyTargetKm-plan.mileageSoFar))+'km' : '達成'}</div><div class="lbl">今週RUN目標まで</div></div>
      <div class="stat-tile"><div class="icon">${icon('scale',17)}</div><div class="val">${wGoalDist>0? wGoalDist+'kg':'✓'}</div><div class="lbl">${w}kg → 目標</div></div>
    </div>

    <details class="home-section physique" ${homeOpenSection==='physique'?'open':''}>
      <summary onclick="setHomeSection('physique',event)"><span class="hs-ic">${icon('dumbbell',20)}</span>フィジーク<span class="hs-arrow">${icon('chevron',14)}</span></summary>
      <div class="home-section-body">
        <div class="section-title">クイック入力</div>
        <div class="action-grid two">
          <button class="action-btn" onclick="openWorkoutSheet()"><span class="ic">${icon('dumbbell',22)}</span><span class="lb">トレーニング</span></button>
          <button class="action-btn" onclick="openRunSheet()"><span class="ic">${icon('run',22)}</span><span class="lb">ランニング</span></button>
          <button class="action-btn" onclick="openWeightSheet()"><span class="ic">${icon('scale',22)}</span><span class="lb">体重</span></button>
          <button class="action-btn warn" onclick="openSkipSheet()"><span class="ic">${icon('x',22)}</span><span class="lb">今日無理</span></button>
        </div>
      </div>
    </details>

    <details class="home-section meal" ${homeOpenSection==='meal'?'open':''}>
      <summary onclick="setHomeSection('meal',event)"><span class="hs-ic">${icon('fork',20)}</span>食事<span class="hs-arrow">${icon('chevron',14)}</span></summary>
      <div class="home-section-body">
        <div class="section-title">クイック入力</div>
        <div class="action-grid">
          <button class="action-btn" onclick="openMealSheet()"><span class="ic">${icon('fork',22)}</span><span class="lb">食事</span></button>
          <button class="action-btn" onclick="openProteinSheet()"><span class="ic">${icon('shaker',22)}</span><span class="lb">プロテイン</span></button>
          <button class="action-btn" onclick="openDishSheet()"><span class="ic">${icon('notepad',22)}</span><span class="lb">料理</span></button>
        </div>

        <div class="section-title">${icon('fork',14)} TODAY'S NUTRITION</div>
        <div class="card">
          ${nutriBarRow('Calories', nutrition.kcal, state.profile.calorieTarget, 'kcal', 'var(--food)', true, false)}
          ${nutriBarRow('Protein', nutrition.protein, state.profile.proteinTarget, 'g', 'var(--accent)', false, true)}
          ${nutriBarRow('脂質 Fat', nutrition.fat, state.profile.fatTarget, 'g', 'var(--weight)', true, true)}
          ${nutriBarRow('炭水化物 Carb', nutrition.carb, state.profile.carbTarget, 'g', 'var(--run)', true, true)}
          ${nutritionAdvice(nutrition, plan)}
        </div>

        <div class="section-title">${icon('bulb',14)} 小腹が空いたら</div>
        <div class="card">
          <p class="faint" style="font-size:12px;margin:0 0 10px">残りのカロリー・栄養素から、ちょうどいい量をAIが提案します。</p>
          <div class="action-grid">
            <button class="action-btn" onclick="openSnackSheet('home')"><span class="ic">${icon('fork',22)}</span><span class="lb">作れるやつ</span></button>
            <button class="action-btn" onclick="openSnackSheet('conbini')"><span class="ic">${icon('building',22)}</span><span class="lb">コンビニ</span></button>
            <button class="action-btn" onclick="openSnackSheet('eatout')"><span class="ic">${icon('restaurant',22)}</span><span class="lb">外食</span></button>
          </div>
        </div>
      </div>
    </details>

    <details class="home-section study" ${homeOpenSection==='study'?'open':''}>
      <summary onclick="setHomeSection('study',event)"><span class="hs-ic">${icon('book',20)}</span>勉強<span class="hs-arrow">${icon('chevron',14)}</span></summary>
      <div class="home-section-body">
        ${renderStudyTimerHtml()}
      </div>
    </details>
  `;
}
function renderStudyTimerHtml(){
  const studyActive = activeSession('studySessions');
  const studySecToday = sessionsTotalSec('studySessions', TODAY_ISO());
  return `
    <div class="section-title">${icon('clock',14)} 勉強タイマー</div>
    <div class="card">
      <div class="plan-row">
        <div>
          <div class="plan-name">${icon('book',15)} 勉強${studyActive? `・${studyActive.subject||'勉強'}` : ''}</div>
          <div class="plan-sub">今日の合計 ${fmtDurationShort(studySecToday)}${studySubjectBreakdownStrToday()}</div>
        </div>
        <div style="text-align:right">
          ${studyActive
            ? `<button class="btn small study" onclick="openStudyStopSheet()">■ <span id="study-elapsed" class="timer-elapsed">${fmtElapsed(studyActive.startAt)}</span></button>`
            : `<button class="btn small secondary" onclick="openStudyStartSheet()">▶ 開始</button>`}
        </div>
      </div>
    </div>

    <div class="section-title">${icon('bookmark',14)} 試験目標 <button class="btn small ghost" style="width:auto;padding:5px 10px;font-size:11px;margin:0;text-transform:none" onclick="addCustomGoal()">${icon('plus',11)} 追加</button></div>
    <div class="card">
      ${studyExamGoalsList().length ? studyExamGoalsList().map(g=>{
        return `<div class="wk-stat-row"><span class="wk-label">${icon('bookmark',15)} ${g.name}</span><span class="num">${examGoalDaysLeftLabel(g.date)}</span></div>`;
      }).join('') : `<p class="faint" style="font-size:12px;margin:0">まだ目標がありません。「追加」から試験・資格の目標を登録できます(GOALSタブでも追加・編集できます)</p>`}
    </div>`;
}
function ingredientLabel(ing){
  if(typeof ing==='string') return ing;
  return `${ing.name}${ing.amount ? ' '+ing.amount : ''}`;
}
function parseWeightFromAmount(amount){
  const m = String(amount||'').match(/([\d.]+)\s*g/);
  return m ? parseFloat(m[1]) : null;
}
function menuCardBodyHtml(type){
  const menu = todaysMenu(type);
  if(menu && type==='meal' && Array.isArray(menu.options)){
    const optsHtml = menu.options.map((o,i)=>`
      <div class="meal-opt-card">
        <div class="meal-opt-head">
          <span class="meal-opt-name">${o.name}</span>
          <span class="meal-opt-kcal">${o.kcal}kcal</span>
        </div>
        <div class="faint" style="font-size:11.5px;margin-top:2px">${o.summary}</div>
        <div class="faint" style="font-size:11px;margin-top:4px">P${o.protein}g ・ F${o.fat}g ・ C${o.carb}g</div>
        ${o.steps.length ? `<details class="meal-opt-recipe"><summary>${icon('book',12)} 作り方を見る</summary>
          ${o.ingredients.length ? `<div class="meal-opt-ingredients"><b>材料</b><br>${o.ingredients.map(ingredientLabel).join('・')}</div>` : ''}
          <ol class="meal-opt-steps">${o.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
        </details>` : ''}
        <button class="btn small" style="width:100%;margin-top:10px" onclick="openMealOptionSheet(${i})">${icon('check',13)} これに決める</button>
      </div>`).join('');
    return `${optsHtml}
      <div style="margin-top:6px"><a href="javascript:void(0)" onclick="generateAiMenu('meal')" style="color:var(--text-dim);font-size:11px;text-decoration:underline">${icon('refresh',12)} 3つ作り直す</a></div>`;
  }
  if(menu && menu.text){
    return `<div style="font-size:13px;line-height:1.6;white-space:pre-wrap">${menu.text}</div>
      <div style="margin-top:10px"><a href="javascript:void(0)" onclick="generateAiMenu('${type}')" style="color:var(--text-dim);font-size:11px;text-decoration:underline">${icon('refresh',12)} 作り直す</a></div>`;
  }
  const label = type==='meal' ? '昼食の候補を3つ、作り方つきでAIコーチが提案します。' : '目標に向けて、今日やるとよいことをAIコーチが提案します。';
  return `<p class="muted" style="font-size:13px;margin:0 0 10px">${label}</p>
    <button class="btn secondary" id="ai-menu-btn-${type}" style="width:100%" onclick="generateAiMenu('${type}')">今日のメニューを提案してもらう</button>
    <div id="ai-menu-status-${type}" class="faint" style="font-size:11px;margin-top:6px"></div>`;
}
function openMealOptionSheet(idx){
  const menu = todaysMenu('meal');
  const o = menu && menu.options && menu.options[idx];
  if(!o) return;
  const structured = Array.isArray(o.ingredients) && o.ingredients.length && typeof o.ingredients[0]==='object';
  if(!structured){ openMealOptionSheetLegacy(idx); return; }
  window._mealOptionIdx = idx;
  const stepsHtml = o.steps.length ? `<div class="field"><label>${icon('book',12)} 作り方</label><ol class="meal-opt-steps" style="margin:0">${o.steps.map(s=>`<li>${s}</li>`).join('')}</ol></div>` : '';
  openSheet(`
    <div class="sheet-head"><h2>${o.name}</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <p class="muted" style="font-size:12.5px;margin-top:-8px">${o.summary}</p>
    ${stepsHtml}
    <div class="section-title" style="margin-top:14px">${icon('target',13)} 材料（不要なものは✕で外せます）</div>
    <div id="meal-preview"></div>
    <details class="meal-opt-recipe">
      <summary>${icon('plus',12)} 材料を追加する</summary>
      <div class="field" style="margin-top:10px"><label>材料名</label><input type="text" id="mm-name" placeholder="例: 白米 追加分"></div>
      <div class="field"><label>カロリー(kcal)</label><input type="number" id="mm-kcal"></div>
      <div style="display:flex;gap:8px">
        <div class="field" style="flex:1"><label>P(g)</label><input type="number" id="mm-p"></div>
        <div class="field" style="flex:1"><label>F(g)</label><input type="number" id="mm-f"></div>
        <div class="field" style="flex:1"><label>C(g)</label><input type="number" id="mm-c"></div>
      </div>
      <button class="btn secondary" onclick="addManualMealItem()">追加</button>
    </details>
    <div class="field" style="margin-top:14px"><label>時刻</label><input type="time" id="mo-time" value="${new Date().toTimeString().slice(0,5)}"></div>
    <button class="btn" onclick="saveMeal()">${icon('check',14)} この内容で記録する</button>
  `);
  window._mealItems = o.ingredients.map(ing=>({
    name: ing.name, weightG: parseWeightFromAmount(ing.amount),
    kcal: ing.kcal, protein: ing.protein, fat: ing.fat, carb: ing.carb,
    unmatched:false, estimated:true,
  }));
  renderMealPreview();
}
// 旧形式(材料が文字列の配列)で生成済みの今日のメニュー向けフォールバック。
// 材料単位でのkcal内訳を持たないため、合計値をまとめて編集する形のまま残す。
function openMealOptionSheetLegacy(idx){
  const menu = todaysMenu('meal');
  const o = menu && menu.options && menu.options[idx];
  if(!o) return;
  window._mealOptionIdx = idx;
  const ingredientsHtml = o.ingredients.length ? `<div class="field"><label>${icon('fork',12)} 材料</label><p class="muted" style="font-size:13px;margin:0">${o.ingredients.map(ingredientLabel).join('・')}</p></div>` : '';
  const stepsHtml = o.steps.length ? `<div class="field"><label>${icon('book',12)} 作り方</label><ol class="meal-opt-steps" style="margin:0">${o.steps.map(s=>`<li>${s}</li>`).join('')}</ol></div>` : '';
  openSheet(`
    <div class="sheet-head"><h2>${o.name}</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <p class="muted" style="font-size:12.5px;margin-top:-8px">${o.summary}</p>
    ${ingredientsHtml}
    ${stepsHtml}
    <div class="section-title" style="margin-top:14px">${icon('target',13)} 記録する内容（必要に応じて修正できます）</div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>カロリー(kcal)</label><input type="number" id="mo-kcal" value="${o.kcal}"></div>
      <div class="field" style="flex:1"><label>時刻</label><input type="time" id="mo-time" value="${new Date().toTimeString().slice(0,5)}"></div>
    </div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>P(g)</label><input type="number" id="mo-p" value="${o.protein}"></div>
      <div class="field" style="flex:1"><label>F(g)</label><input type="number" id="mo-f" value="${o.fat}"></div>
      <div class="field" style="flex:1"><label>C(g)</label><input type="number" id="mo-c" value="${o.carb}"></div>
    </div>
    <button class="btn" onclick="saveMealOptionChoice()">${icon('check',14)} この内容で記録する</button>
  `);
}
async function saveMealOptionChoice(){
  const menu = todaysMenu('meal');
  const o = menu && menu.options && menu.options[window._mealOptionIdx];
  if(!o) return;
  const kcal = Math.round(parseFloat(document.getElementById('mo-kcal').value)||0);
  const protein = round1(parseFloat(document.getElementById('mo-p').value)||0);
  const fat = round1(parseFloat(document.getElementById('mo-f').value)||0);
  const carb = round1(parseFloat(document.getElementById('mo-c').value)||0);
  const time = document.getElementById('mo-time').value || new Date().toTimeString().slice(0,5);
  const items = [{name:o.name, weightG:null, kcal, protein, fat, carb, unmatched:false, estimated:true}];
  const mealDoc = { date: TODAY_ISO(), time, items, kcal, protein, fat, carb, createdAt: Date.now() };
  const id = await storeAdd('meals', mealDoc);
  localUpsert('meals', id, mealDoc);
  closeSheet(); renderAll(); toast('食事を記録しました');
}
function nutritionAdvice(n, plan){
  const p = state.profile;
  const msgs = [];
  if(n.kcal===0) return '';
  if(n.kcal < p.calorieTarget*0.7) msgs.push('今日はもう少し食べた方が良さそうです。');
  if(n.protein >= p.proteinTarget) msgs.push('タンパク質は十分摂れています。');
  else if(n.protein < p.proteinTarget*0.6) msgs.push('タンパク質が不足気味です。');
  if(plan.runTarget && plan.runTarget>=8 && n.carb < 150) msgs.push('ランニング量に対して炭水化物がやや少なめです。');
  if(!msgs.length) return '';
  return `<div class="advice-box">${icon('bulb',13)} ${msgs.join(' ')}</div>`;
}

/* =========================================================================
   RENDER: HISTORY
   ========================================================================= */
// カレンダーの日付タップ時に「その日は何をやる予定か」(距離・ペース・心拍ゾーンなど)を表示する。
// dayPlanFor()はマラソン練習ブロックの週別距離も織り込んだ実際の予定を返すので、
// 未来の日付でも当日の目標距離・ペースがそのまま見える。
function dayPlanSummaryHtml(dateIso){
  const dow = new Date(dateIso+'T00:00:00').getDay();
  const dp = dayPlanFor(dow, dateIso);
  const parts = [];
  if(dp.rest){
    parts.push(`<div class="hist-row"><span class="hi">${icon('moon',15)}</span><span class="hc"><b>${dp.label||'休養日'}</b>${dp.restNote?`<br><span class="faint">${dp.restNote}</span>`:''}</span></div>`);
  }
  if(dp.run){
    const r = dp.run;
    let distStr = '';
    if(r.isRace) distStr = '';
    else if(r.km!=null) distStr = `${r.km}km`;
    else if(r.kmMin!=null) distStr = (r.kmMax!=null && r.kmMax!==r.kmMin) ? `${r.kmMin}〜${r.kmMax}km` : `${r.kmMin}km`;
    else if(r.minMin!=null) distStr = (r.minMax!=null && r.minMax!==r.minMin) ? `${r.minMin}〜${r.minMax}分` : `${r.minMin}分`;
    const hrStr = (r.hrLow!=null && r.hrHigh!=null) ? `心拍${r.hrLow}〜${r.hrHigh}bpm` : '';
    const subParts = [r.note, hrStr].filter(Boolean);
    // 「走るだけの日」(group: run/long_run)はdp.labelにテンポ走・インターバル・
    // ハーフマラソンなど具体的な内容が入っているのでそちらを見出しに使う。
    // 筋トレ+任意ランのような混在日はdp.labelが日全体のラベルになるので汎用表記のままにする。
    const title = r.isRace ? '本番' : (dp.group==='run' || dp.group==='long_run') ? dp.label : (r.optional ? '予定ラン(任意)' : '予定ラン');
    parts.push(`<div class="hist-row"><span class="hi">${icon('run',15)}</span><span class="hc"><b>${title}</b>${distStr?` ${distStr}`:''}${subParts.length?`<br><span class="faint">${subParts.join(' ・ ')}</span>`:''}</span></div>`);
  }
  if(dp.interval){
    const iv = dp.interval;
    const sub = [iv.paceNote, iv.restNote, iv.totalNote].filter(Boolean).join(' ・ ');
    parts.push(`<div class="hist-row"><span class="hi">${icon('run',15)}</span><span class="hc"><b>予定ラン(任意・インターバル)</b> ${iv.distanceKm}km×${iv.reps}本${sub?`<br><span class="faint">${sub}</span>`:''}</span></div>`);
  }
  if(dp.lifts && dp.lifts.length){
    const label = GROUP_LABEL[dp.group] || dp.label;
    const sub = dp.dayNote || '';
    parts.push(`<div class="hist-row"><span class="hi">${icon('dumbbell',15)}</span><span class="hc"><b>予定 筋トレ</b> ${label}${sub?`<br><span class="faint">${sub}</span>`:''}</span></div>`);
  }
  return parts.join('');
}
function dayDetailHtml(date){
  const planRows = dayPlanSummaryHtml(date);
  const rows = [];
  state.workouts.filter(w=>w.date===date).forEach(w=>{
    rows.push(`<div class="hist-row"><span class="hi">${icon('dumbbell',15)}</span><span class="hc"><b>${GROUP_LABEL[w.group]||w.label}</b><br>${(w.exercises||[]).map(e=>`${e.name} ${e.sets.map(s=>`${s.weight}×${s.reps}`).join(', ')}`).join('<br>')}</span></div>`);
  });
  state.runs.filter(r=>r.date===date).forEach(r=>{
    const z = r.avgHrBpm ? hrZoneForBpm(r.avgHrBpm) : null;
    const hrStr = r.avgHrBpm ? ` · ${r.avgHrBpm}bpm${z?` (${z.label})`:''}` : '';
    rows.push(`<div class="hist-row"><span class="hi">${icon('run',15)}</span><span class="hc"><b>RUN</b> ${r.distanceKm}km / ${timeStr(r.timeSec)} · ${paceStr(r.distanceKm,r.timeSec)}${hrStr}</span></div>`);
  });
  state.studySessions.filter(s=>s.date===date && s.endAt).forEach(s=>{
    rows.push(`<div class="hist-row"><span class="hi">${icon('book',15)}</span><span class="hc"><b>${s.subject||'勉強'}</b> ${fmtDurationShort(s.durationSec)}${s.note?`<br><span class="faint">${s.note}</span>`:''}</span></div>`);
  });
  const meals = state.meals.filter(m=>m.date===date);
  const plogs = state.proteinLogs.filter(pl=>pl.date===date);
  meals.forEach(m=>{
    const itemsStr = (m.items||[]).map(it=>`${it.name}${it.weightG?`(${Math.round(it.weightG)}g)`:''}`).join('・') || '(内容なし)';
    rows.push(`<div class="hist-row"><span class="hi">${icon('fork',15)}</span><span class="hc">${m.time?`<b>${m.time}</b> `:''}${itemsStr}<br><span class="faint">${Math.round(m.kcal)}kcal · P${round1(m.protein)}g F${round1(m.fat)}g C${round1(m.carb)}g</span></span></div>`);
  });
  if(plogs.length){
    const grouped = {};
    plogs.forEach(pl=>{ grouped[pl.name] = (grouped[pl.name]||0) + (pl.count||1); });
    const str = Object.entries(grouped).map(([name,count])=>`${name} ×${count}`).join('・');
    rows.push(`<div class="hist-row"><span class="hi">${icon('shaker',15)}</span><span class="hc">${str}</span></div>`);
  }
  if(meals.length || plogs.length){
    const n = todayNutrition(date);
    rows.push(`<div class="hist-row"><span class="hi">Σ</span><span class="hc"><b>1日の合計</b> ${n.kcal}kcal / P${n.protein}g F${round1(n.fat)}g C${round1(n.carb)}g</span></div>`);
  }
  state.weights.filter(w=>w.date===date).forEach(w=>{
    rows.push(`<div class="hist-row"><span class="hi">${icon('scale',15)}</span><span class="hc">体重 ${w.weightKg}kg</span></div>`);
  });
  state.skips.filter(s=>s.date===date).forEach(s=>{
    const label = SKIP_REASONS.find(r=>r.k===s.reason)?.label||s.reason;
    rows.push(`<div class="hist-row"><span class="hi">${icon('x',15)}</span><span class="hc">休養: ${label}</span></div>`);
  });
  let html = '';
  if(planRows) html += `<div class="cal-legend-title" style="margin-bottom:6px">予定</div>${planRows}`;
  if(rows.length){
    if(planRows) html += `<div class="cal-legend-title" style="margin:14px 0 6px">記録</div>`;
    html += rows.join('');
  } else if(planRows){
    html += `<div class="empty-note" style="padding:10px 0">この日の記録はまだありません</div>`;
  } else {
    html += `<div class="empty-note">この日の記録はありません</div>`;
  }
  return html;
}
function dayDetailText(date){
  const lines = [`${fmtDateShort(date)} の記録`, ''];
  state.workouts.filter(w=>w.date===date).forEach(w=>{
    lines.push(`【筋トレ】${GROUP_LABEL[w.group]||w.label}`);
    (w.exercises||[]).forEach(e=>{ lines.push(`${e.name} ${e.sets.map(s=>`${s.weight}kg×${s.reps}`).join(', ')}`); });
    lines.push('');
  });
  state.runs.filter(r=>r.date===date).forEach(r=>{
    const z = r.avgHrBpm ? hrZoneForBpm(r.avgHrBpm) : null;
    const hrStr = r.avgHrBpm ? `・心拍${r.avgHrBpm}bpm${z?`(${z.label})`:''}` : '';
    lines.push(`【ラン】${r.distanceKm}km / ${timeStr(r.timeSec)}（ペース${paceStr(r.distanceKm,r.timeSec)}）${hrStr}`);
    lines.push('');
  });
  state.studySessions.filter(s=>s.date===date && s.endAt).forEach(s=>{
    lines.push(`【勉強】${s.subject||'勉強'} ${fmtDurationShort(s.durationSec)}${s.note?`（${s.note}）`:''}`);
  });
  const meals = state.meals.filter(m=>m.date===date);
  const plogs = state.proteinLogs.filter(pl=>pl.date===date);
  if(meals.length || plogs.length){
    lines.push('【食事】');
    meals.forEach(m=>{
      const itemsStr = (m.items||[]).map(it=>`${it.name}${it.weightG?`${Math.round(it.weightG)}g`:''}`).join('、') || '(内容なし)';
      lines.push(`${m.time?`${m.time} `:''}${itemsStr} — ${Math.round(m.kcal)}kcal/P${round1(m.protein)}g/F${round1(m.fat)}g/C${round1(m.carb)}g`);
    });
    if(plogs.length){
      const grouped = {};
      plogs.forEach(pl=>{ grouped[pl.name] = (grouped[pl.name]||0) + (pl.count||1); });
      lines.push('プロテイン: '+Object.entries(grouped).map(([name,count])=>`${name}×${count}`).join('、'));
    }
    const n = todayNutrition(date);
    lines.push(`合計: ${n.kcal}kcal / P${n.protein}g / F${round1(n.fat)}g / C${round1(n.carb)}g`);
    lines.push('');
  }
  state.weights.filter(w=>w.date===date).forEach(w=> lines.push(`【体重】${w.weightKg}kg`));
  state.skips.filter(s=>s.date===date).forEach(s=>{
    const label = SKIP_REASONS.find(r=>r.k===s.reason)?.label||s.reason;
    lines.push(`【休養】理由: ${label}${s.note?`（${s.note}）`:''}`);
  });
  if(lines.length<=2) return `${fmtDateShort(date)} の記録\n\nこの日の記録はありません。`;
  return lines.join('\n').trim();
}
async function copyDayText(date){
  const text = dayDetailText(date);
  try{
    if(!navigator.clipboard) throw new Error('no clipboard api');
    await navigator.clipboard.writeText(text);
    toast('コピーしました。AIチャットなどに貼り付けてください');
  }catch(e){
    const ta = document.getElementById('day-copy-fallback');
    if(ta){ ta.classList.remove('hidden'); ta.value = text; ta.focus(); ta.select(); }
    toast('自動コピーできませんでした。下のテキストを長押しでコピーしてください', 3400);
  }
}

/* =========================================================================
   期間(週/月)まとめのAI貼り付け用テキスト
   1日ごとの記録だけでなく、直近の傾向と主要な目標(マラソン サブ4・ベンチプレス/
   筋肉量・IELTSなどの勉強目標・体重)をまとめて出力し、外部のAIチャットに貼り付けて
   進捗を判断してもらうための機能。
   ========================================================================= */
let periodCopyMode = 'week';
function setPeriodCopyMode(mode){
  periodCopyMode = mode;
  document.getElementById('period-copy-week')?.classList.toggle('active', mode==='week');
  document.getElementById('period-copy-month')?.classList.toggle('active', mode==='month');
  const fb = document.getElementById('period-copy-fallback');
  if(fb) fb.classList.add('hidden');
}
function periodDetailText(startIso, endIso, periodLabel){
  const inRange = d => !!d && d>=startIso && d<=endIso;
  const lines = [`${periodLabel}の記録（${fmtDateShort(startIso)}〜${fmtDateShort(endIso)}）`, ''];

  const workouts = state.workouts.filter(w=>inRange(w.date));
  if(workouts.length){
    lines.push(`【筋トレ】計${workouts.length}回`);
    workouts.forEach(w=>{
      const setsStr = (w.exercises||[]).map(e=>`${e.name} ${(e.sets||[]).map(s=>`${s.weight}kg×${s.reps}`).join(',')}`).join(' / ') || '(内容なし)';
      lines.push(`${fmtDateShort(w.date)} ${GROUP_LABEL[w.group]||w.label}: ${setsStr}`);
    });
  } else {
    lines.push('【筋トレ】記録なし');
  }
  lines.push('');

  const runs = state.runs.filter(r=>inRange(r.date));
  if(runs.length){
    const totalKm = round1(runs.reduce((s,r)=>s+(r.distanceKm||0),0));
    const totalSec = runs.reduce((s,r)=>s+(r.timeSec||0),0);
    lines.push(`【ラン】計${runs.length}回・合計${totalKm}km・合計${timeStr(totalSec)}`);
    runs.forEach(r=>{
      const z = r.avgHrBpm ? hrZoneForBpm(r.avgHrBpm) : null;
      const hrStr = r.avgHrBpm ? `・心拍${r.avgHrBpm}bpm${z?`(${z.label})`:''}` : '';
      lines.push(`${fmtDateShort(r.date)} ${r.distanceKm}km / ${timeStr(r.timeSec)}（ペース${paceStr(r.distanceKm,r.timeSec)}）${hrStr}`);
    });
  } else {
    lines.push('【ラン】記録なし');
  }
  lines.push('');

  const skips = state.skips.filter(s=>inRange(s.date));
  if(skips.length){
    lines.push('【休養】');
    skips.forEach(s=>{
      const label = SKIP_REASONS.find(r=>r.k===s.reason)?.label||s.reason;
      lines.push(`${fmtDateShort(s.date)}: ${label}`);
    });
    lines.push('');
  }

  const weights = state.weights.filter(w=>inRange(w.date)).sort((a,b)=>a.date.localeCompare(b.date));
  if(weights.length){
    const first = weights[0], last = weights[weights.length-1];
    const delta = round1(last.weightKg - first.weightKg);
    lines.push(`【体重】${weights.length}件記録・${first.weightKg}kg → ${last.weightKg}kg（${delta>=0?'+':''}${delta}kg）`);
    lines.push('');
  }

  const days = []; for(let d=startIso; d<=endIso; d=addDays(d,1)) days.push(d);
  const nutriDays = days.map(d=>todayNutrition(d)).filter(n=>n.kcal>0);
  if(nutriDays.length){
    const avg = k => round1(nutriDays.reduce((s,n)=>s+n[k],0)/nutriDays.length);
    lines.push(`【食事】記録日数 ${nutriDays.length}/${days.length}日・平均 ${Math.round(avg('kcal'))}kcal / P${avg('protein')}g / F${avg('fat')}g / C${avg('carb')}g`);
    lines.push(`(目標: ${state.profile.calorieTarget}kcal / P${state.profile.proteinTarget}g / F${state.profile.fatTarget}g / C${state.profile.carbTarget}g)`);
  } else {
    lines.push('【食事】記録なし');
  }
  lines.push('');

  const studySessions = state.studySessions.filter(s=>inRange(s.date) && s.endAt);
  if(studySessions.length){
    const totalSec = studySessions.reduce((s,x)=>s+(x.durationSec||0),0);
    const bySubject = {};
    studySessions.forEach(s=>{ const key=s.subject||'勉強'; bySubject[key]=(bySubject[key]||0)+(s.durationSec||0); });
    const subjStr = Object.entries(bySubject).map(([k,v])=>`${k} ${fmtDurationShort(v)}`).join('・');
    lines.push(`【勉強】合計 ${fmtDurationShort(totalSec)}（${subjStr}）`);
  } else {
    lines.push('【勉強】記録なし');
  }
  lines.push('');

  const bench = big3Data().bench;
  const w = latestWeight();
  const rp = aggregateRunPRs();
  const predictedSec = predictedMarathonSec();
  const marathonTargetSec = state.profile.marathonTargetTimeSec||14400;
  lines.push('【目標に対する現状】');
  lines.push(`ベンチプレス: ${bench.weight? bench.weight+'kg':'記録なし'} / 目標 ${state.profile.benchGoalKg}kg`);
  lines.push(`体重: ${w}kg / 目標 ${state.profile.weightGoalMin}〜${state.profile.weightGoalMax}kg`);
  lines.push(`マラソン最長距離: ${round1(rp.longest.km)}km・現在ペースの予想フルタイム: ${predictedSec? timeStrHMS(predictedSec):'記録不足'}（目標 サブ${round1(marathonTargetSec/3600)}）`);
  studyExamGoalsList().forEach(g=>{
    lines.push(`${g.name}: ${examGoalDaysLeftLabel(g.date)}${g.date?`（目標日 ${g.date}）`:''}`);
  });
  lines.push('');
  lines.push('---');
  lines.push('上記は直近の記録です。次の目標への進捗を客観的に判断し、改善点があれば指摘してください：');
  lines.push('・熊本城マラソン サブ4');
  lines.push('・体を仕上げる（筋肉量アップ・減量を含む）');
  lines.push(`・${studyExamGoalsLabel()}などの勉強目標`);
  lines.push('その他、記録から気になる点があれば教えてください。');

  return lines.join('\n').trim();
}
async function copyPeriodText(){
  const todayIso = TODAY_ISO();
  let startIso, endIso = todayIso, label;
  if(periodCopyMode==='month'){
    startIso = todayIso.slice(0,8)+'01';
    label = '今月';
  } else {
    startIso = startOfWeek(todayIso);
    label = '今週';
  }
  const text = periodDetailText(startIso, endIso, label);
  try{
    if(!navigator.clipboard) throw new Error('no clipboard api');
    await navigator.clipboard.writeText(text);
    toast('コピーしました。AIチャットなどに貼り付けてください');
  }catch(e){
    const ta = document.getElementById('period-copy-fallback');
    if(ta){ ta.classList.remove('hidden'); ta.value = text; ta.focus(); ta.select(); }
    toast('自動コピーできませんでした。下のテキストを長押しでコピーしてください', 3400);
  }
}
function openDayPopup(date){
  const hasData = [...state.workouts,...state.runs,...state.meals,...state.proteinLogs,...state.weights,...state.skips].some(x=>x.date===date);
  openSheet(`
    <div class="sheet-head"><h2>${fmtDateShort(date)}</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="card">${dayDetailHtml(date)}</div>
    ${hasData ? `
      <button class="btn secondary" style="margin-top:12px" onclick="copyDayText('${date}')">${icon('notepad',14)} この日の記録をコピー（AI貼り付け用）</button>
      <textarea id="day-copy-fallback" class="copy-fallback hidden" readonly></textarea>
    ` : ''}
  `);
}

const CAL_DOT_COLOR = {meal:'var(--food)', weight:'var(--weight)', study:'var(--study)'};
const CAL_DOT_LABEL = {meal:'食事/プロテイン', weight:'体重', study:'勉強'};
const CAL_STATUS_LABEL = {complete:'その日の予定を完遂', partial:'一部だけ実施', missed:'未実施', rest:'休養'};
// その日の曜日スケジュール(DAY_PLANS)に対して、実際どれだけ記録できたかで信号色を決める。
// complete=緑(予定を完遂) / partial=黄(一部だけ) / missed=赤(何もしていない) / rest=グレー(休養を記録)
function dayStatus(dateIso, f, todayIso){
  if(f.skip) return 'rest';
  if(dateIso>todayIso) return 'none';
  if(state.profile?.createdAt && dateIso<state.profile.createdAt) return 'none';
  const dow = new Date(dateIso+'T00:00:00').getDay();
  const dayPlan = dayPlanFor(dow, dateIso);
  const needsWorkout = dayPlan.lifts.length>0;
  const needsRun = !!dayPlan.run && !dayPlan.run.optional;
  const workoutOk = !needsWorkout || f.workout;
  const runOk = !needsRun || f.run;
  if(workoutOk && runOk) return 'complete';
  if(f.workout || f.run) return 'partial';
  if(dateIso===todayIso) return 'none'; // 今日はまだ終わっていないので「未実施(赤)」とは判定しない
  return 'missed';
}

// カレンダーのマスに表示する「その日は何をやる日か」の短いタグ(背中/胸/脚/走/本番/休など)。
// dayPlanFor()の結果(曜日+マラソン練習ブロックを考慮した実際の予定)から導出する。
const CAL_TAG_LABEL = {back:'背中', chest_heavy:'胸', chest_volume:'胸', legs:'脚', run:'走', long_run:'ロング'};
const CAL_TAG_COLOR = {back:'var(--accent)', chest_heavy:'var(--accent)', chest_volume:'var(--accent)', legs:'var(--accent)', run:'var(--run)', long_run:'var(--run)'};
function calDayTag(dateIso){
  const dow = new Date(dateIso+'T00:00:00').getDay();
  const dp = dayPlanFor(dow, dateIso);
  if(dp.run && dp.run.isRace) return {text:'本番', color:'var(--danger)'};
  if(dp.group==='long_run' && dp.label && dp.label.includes('ハーフ')) return {text:'ハーフ', color:'var(--run)'};
  if(dp.group && CAL_TAG_LABEL[dp.group]) return {text:CAL_TAG_LABEL[dp.group], color:CAL_TAG_COLOR[dp.group]};
  if(dp.rest) return {text:'休', color:'var(--text-faint)'};
  return null;
}
// 試験目標(customGoals)の日付だけを対象月について返す。{dateIso: [name,...]}
function calExamDates(ym){
  const map = {};
  studyExamGoalsList().forEach(g=>{
    if(g.date && g.date.slice(0,7)===ym){ map[g.date] = map[g.date]||[]; map[g.date].push(g.name); }
  });
  return map;
}

function calNav(delta){
  const [y,m] = window._calMonth.split('-').map(Number);
  const d = new Date(y, m-1+delta, 1);
  window._calMonth = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
  renderCalendar();
}
function calNavToday(){
  window._calMonth = TODAY_ISO().slice(0,7);
  renderCalendar();
}
function renderCalendar(){
  if(!window._calMonth) window._calMonth = TODAY_ISO().slice(0,7);
  const [y,m] = window._calMonth.split('-').map(Number);
  const label = document.getElementById('cal-label');
  if(label) label.textContent = `${y}年${m}月`;
  const first = new Date(y, m-1, 1);
  const startDow = first.getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const todayIso = TODAY_ISO();

  const flags = {};
  function mark(date, key){
    if(!date || date.slice(0,7)!==window._calMonth) return;
    flags[date] = flags[date]||{}; flags[date][key]=true;
  }
  state.workouts.forEach(w=>mark(w.date,'workout'));
  state.runs.forEach(r=>mark(r.date,'run'));
  state.meals.forEach(mm=>mark(mm.date,'meal'));
  state.proteinLogs.forEach(p=>mark(p.date,'meal'));
  state.weights.forEach(w=>mark(w.date,'weight'));
  state.skips.forEach(s=>mark(s.date,'skip'));
  state.studySessions.forEach(s=>{ if(s.endAt) mark(s.date,'study'); });
  const examDates = calExamDates(window._calMonth);

  const dows = ['日','月','火','水','木','金','土'];
  let html = dows.map(d=>`<div class="cal-dow">${d}</div>`).join('');
  for(let i=0;i<startDow;i++) html += `<div class="cal-cell empty"></div>`;
  for(let day=1; day<=daysInMonth; day++){
    const dateIso = `${y}-${String(m).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const f = flags[dateIso] || {};
    const status = dayStatus(dateIso, f, todayIso);
    const dots = ['meal','weight','study'].filter(k=>f[k]).map(k=>`<span class="cal-dot" style="background:${CAL_DOT_COLOR[k]}"></span>`).join('');
    const tag = calDayTag(dateIso);
    const examNames = examDates[dateIso];
    const cls = ['cal-cell'];
    if(status!=='none') cls.push('st-'+status);
    if(dateIso===todayIso) cls.push('today');
    if(dateIso>todayIso) cls.push('future');
    if(tag && tag.text==='本番') cls.push('is-race');
    html += `<div class="${cls.join(' ')}" onclick="openDayPopup('${dateIso}')">
      ${examNames ? `<span class="cal-exam-badge" title="${examNames.join(' / ')}">${icon('graduate',10)}</span>` : ''}
      <span class="cal-daynum">${day}</span>
      ${tag ? `<span class="cal-tag" style="color:${tag.color}">${tag.text}</span>` : ''}
      <div class="cal-dots">${dots}</div>
    </div>`;
  }
  const CAL_STATUS_SWATCH_STYLE = {
    complete:'background:rgba(70,209,122,.3);border:1px solid var(--success)',
    partial:'background:rgba(242,184,75,.26);border:1px solid var(--food)',
    missed:'background:rgba(255,77,99,.22);border:1px solid var(--danger)',
    rest:'background:var(--surface-3);border:1px solid transparent',
  };
  const statusLegend = Object.keys(CAL_STATUS_LABEL).map(k=>`<span><span class="cal-swatch" style="${CAL_STATUS_SWATCH_STYLE[k]}"></span>${CAL_STATUS_LABEL[k]}</span>`).join('');
  const dotLegend = Object.keys(CAL_DOT_LABEL).map(k=>`<span><span class="cal-dot" style="background:${CAL_DOT_COLOR[k]}"></span>${CAL_DOT_LABEL[k]}</span>`).join('');
  const tagLegendItems = [
    {t:'背中',c:'var(--accent)'},{t:'胸',c:'var(--accent)'},{t:'脚',c:'var(--accent)'},
    {t:'走',c:'var(--run)'},{t:'ロング/ハーフ',c:'var(--run)'},{t:'本番',c:'var(--danger)'},{t:'休',c:'var(--text-faint)'},
  ];
  const tagLegend = tagLegendItems.map(x=>`<span><b style="color:${x.c};font-family:var(--font-display)">${x.t}</b></span>`).join('')
    + `<span>${icon('graduate',11)} 試験日(${studyExamGoalsLabel()}など)</span>`;
  const card = document.getElementById('cal-card');
  if(card) card.innerHTML = `<div class="cal-grid">${html}</div>
    <div class="cal-legend-group"><span class="cal-legend-title">今日の予定</span><div class="cal-legend">${tagLegend}</div></div>
    <div class="cal-legend-group"><span class="cal-legend-title">予定の達成度</span><div class="cal-legend">${statusLegend}</div></div>
    <div class="cal-legend-group"><span class="cal-legend-title">記録の種類</span><div class="cal-legend">${dotLegend}</div></div>`;
}

function renderHistory(){
  const el = document.getElementById('view-history');
  el.innerHTML = `
    <div class="section-title">${icon('trendUp',14)} 推移グラフ <span class="faint" style="text-transform:none">体重・BIG3(kg)</span></div>
    <div class="card">
      <div class="chart-wrap" style="height:220px"><canvas id="chartHistCombined"></canvas></div>
    </div>

    <div class="section-title">
      <span>${icon('calendar',14)} カレンダー</span>
      <span style="display:flex;gap:6px;align-items:center">
        <button class="cal-nav-btn cal-today-btn" onclick="calNavToday()">今日</button>
        <button class="cal-nav-btn" onclick="calNav(-1)">‹</button>
        <span class="cal-label" id="cal-label">-</span>
        <button class="cal-nav-btn" onclick="calNav(1)">›</button>
      </span>
    </div>
    <div class="card" id="cal-card"></div>

    <div class="section-title">${icon('notepad',14)} 期間の記録をコピー <span class="faint" style="text-transform:none">AI判断用</span></div>
    <div class="card">
      <div class="tag-toggle" style="margin-bottom:12px">
        <button id="period-copy-week" class="active" onclick="setPeriodCopyMode('week')">今週</button>
        <button id="period-copy-month" onclick="setPeriodCopyMode('month')">今月</button>
      </div>
      <p class="faint" style="font-size:11.5px;margin:0 0 10px">直近の記録と、サブ4・体づくり・${studyExamGoalsLabel()}などの目標をまとめてコピーします。AIチャットに貼り付けて、進捗を判断してもらいましょう。</p>
      <button class="btn secondary" onclick="copyPeriodText()">${icon('notepad',14)} コピーする</button>
      <textarea id="period-copy-fallback" class="copy-fallback hidden" readonly></textarea>
    </div>
  `;
  drawHistoryCharts();
  renderCalendar();
}
function drawHistoryCharts(){
  drawCombinedChart('chartHistCombined', [
    {label:'体重', pts: weightChartPoints(), colorVar:'var(--weight)'},
    {label:'ベンチ', pts: big3ChartPoints('ベンチプレス', state.baseline?.bench), colorVar:'var(--accent)'},
    {label:'スクワット', pts: big3ChartPoints('スクワット', state.baseline?.squat), colorVar:'var(--run)'},
    {label:'デッドリフト', pts: big3ChartPoints('デッドリフト', state.baseline?.deadlift), colorVar:'var(--food)'},
  ]);
}
function drawCombinedChart(canvasId, series){
  const ctx = document.getElementById(canvasId); if(!ctx) return;
  const wrap = ctx.parentElement;
  if(charts[canvasId]) charts[canvasId].destroy();

  const allDatesSet = new Set();
  series.forEach(s=>s.pts.forEach(p=>{ if(p.x!=='baseline') allDatesSet.add(p.x); }));
  const allDates = [...allDatesSet].sort();

  if(!allDates.length || typeof Chart==='undefined'){
    ctx.style.display='none';
    const msg = typeof Chart==='undefined' ? 'グラフの読み込みに失敗しました(通信環境をご確認のうえ、開き直してください)' : 'まだ記録がありません';
    if(wrap){ const existing = wrap.querySelector('.chart-empty'); if(existing) existing.remove(); const n=document.createElement('div'); n.className='chart-empty empty-note'; n.textContent=msg; wrap.appendChild(n); }
    return;
  }
  ctx.style.display='';
  if(wrap){ const existingEmpty = wrap.querySelector('.chart-empty'); if(existingEmpty) existingEmpty.remove(); }

  Chart.defaults.color = '#9CA3B2';
  Chart.defaults.font.family = "'Noto Sans JP',sans-serif";
  Chart.defaults.borderColor = '#2B3040';

  const datasets = series.filter(s=>s.pts.length).map(s=>{
    const color = cssv(s.colorVar).trim() || '#FF5A36';
    const map = {}; s.pts.forEach(p=>{ map[p.x]=p.y; });
    return { label:s.label, data: allDates.map(d=> map[d]!==undefined ? map[d] : null), borderColor:color, backgroundColor:color+'22', spanGaps:true, tension:.3, pointRadius:3, pointBackgroundColor:color };
  });
  charts[canvasId] = new Chart(ctx, {
    type:'line',
    data:{ labels: allDates, datasets },
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ display:true, position:'bottom', labels:{boxWidth:10, font:{size:10.5}, color:'#9CA3B2'} } },
      scales:{ x:{ticks:{maxTicksLimit:6,font:{size:10}}, grid:{color:'#2B3040'}}, y:{ticks:{font:{size:10}}, grid:{color:'#2B3040'}} } }
  });
}

/* =========================================================================
   RENDER: PR
   ========================================================================= */
function renderPR(){
  const el = document.getElementById('view-pr');
  const big3 = big3Data();
  const prs = aggregateExercisePRs();
  const rp = aggregateRunPRs();
  const marathonTargetSec = state.profile.marathonTargetTimeSec||14400;
  const predictedSec = predictedMarathonSec();
  const vdot = currentVDOT();
  const zones = hrZones();

  function big3Row(key, label){
    const d = big3[key];
    if(!d || !d.weight) return `<div class="big3-card"><div class="big3-head"><span class="big3-name">${label}</span><span class="faint" style="font-size:12px">記録なし</span></div></div>`;
    const goal = key==='bench' ? d.goal : null;
    return `<div class="big3-card">
      <div class="big3-head"><span class="big3-name">${label}</span><span class="big3-weight">${d.weight}kg</span></div>
      <div class="big3-grid">
        <div>達成日<b>${d.date? fmtDateShort(d.date).split(' ')[0]:'-'}</b></div>
        <div>その重量の最高回数<b>${d.reps}回</b></div>
        <div>推定1RM<b>${round1(d.e1rm)}kg</b></div>
      </div>
      ${goal? `<div class="pr-goal-bar"><div class="goal-progress-text"><span>目標 ${goal}kg</span><span>あと${round1(Math.max(0,goal-d.weight))}kg</span></div><div class="bar-track"><div class="bar-fill" style="width:${clamp(d.weight/goal*100,0,100)}%;background:var(--accent)"></div></div></div>`:''}
    </div>`;
  }

  const otherEx = Object.keys(prs).filter(n=>!['ベンチプレス','スクワット','デッドリフト'].includes(n));
  const otherHtml = otherEx.length ? otherEx.map(n=>`<div class="exlist-row"><span>${n}</span><span class="num">${prs[n].weight}kg×${prs[n].reps}</span></div>`).join('') : `<div class="empty-note">その他種目の記録はまだありません</div>`;

  const bucketLabel = {'1km':'1km','3km':'3km','5km':'5km','10km':'10km','half':'ハーフ','full':'フル 42.195km'};
  const runHtml = RUN_BUCKETS.map(b=>{
    const d = rp.best[b.key];
    return `<div class="exlist-row"><span>${bucketLabel[b.key]}</span><span class="num">${d? `${timeStr(d.timeSec)} (${d.pace})` : '記録なし'}</span></div>`;
  }).join('');

  el.innerHTML = `
    <div class="section-title">${icon('trophy',14)} BIG3</div>
    ${big3Row('bench','ベンチプレス')}
    ${big3Row('squat','スクワット')}
    ${big3Row('deadlift','デッドリフト')}

    <div class="section-title">その他種目 PR</div>
    <div class="card">${otherHtml}</div>

    <div class="section-title">${icon('run',14)} 5km PR</div>
    <div class="card">
      <div class="exlist-row" style="border:none;padding-top:0">
        <span style="font-size:15px;font-weight:700">5km ベスト</span>
        <span class="big3-weight" style="font-size:22px">${rp.best['5km']? timeStr(rp.best['5km'].timeSec) : '-'}</span>
      </div>
    </div>

    <div class="section-title">${icon('run',14)} Marathon Progress <span class="faint" style="text-transform:none">目標 サブ${round1(marathonTargetSec/3600)}</span></div>
    <div class="card">
      <div class="exlist-row" style="border:none;padding-top:0"><span>最長距離</span><span class="num">${rp.longest.km}km</span></div>
      <div class="exlist-row"><span>42.195kmまで</span><span class="num">${round1(Math.max(0,42.195-rp.longest.km))}km</span></div>
      <div class="exlist-row"><span>VDOT</span><span class="num">${vdot? round1(vdot) : '-'}</span></div>
      <div class="exlist-row"><span>${icon('flame',13)} 現在ペースの予想タイム</span><span class="num">${predictedSec? timeStrHMS(predictedSec) : '記録不足'}</span></div>
      <div class="exlist-row"><span>サブ${round1(marathonTargetSec/3600)}まで</span><span class="num">${predictedSec!=null ? (predictedSec<=marathonTargetSec ? '達成ペース ✓' : timeStrHMS(predictedSec-marathonTargetSec)) : '-'}</span></div>
    </div>

    <div class="section-title">${icon('flame',14)} 心拍ゾーン <span class="faint" style="text-transform:none">最大 ${currentMaxHr()}bpm${state.profile.restingHrBpm?` ・ 安静時 ${state.profile.restingHrBpm}bpm`:''}</span></div>
    <div class="card">
      ${zones.map(z=>`<div class="exlist-row" style="${z.key==='z2'?'background:var(--run-soft);margin:0 -16px;padding-left:16px;padding-right:16px':''}"><span>${z.label}</span><span class="num">${z.loBpm}〜${z.hiBpm} bpm</span></div>`).join('')}
      ${!state.profile.age && !state.profile.maxHrBpm ? `<div class="faint" style="font-size:11.5px;margin-top:10px">${icon('bulb',13)} 設定で年齢か最大心拍数を入れると、このゾーンがより正確になります(現在は最大心拍を仮の190bpmとして計算)</div>` : ''}
    </div>

    <div class="section-title">ランニング全PR</div>
    <div class="card">${runHtml}</div>
  `;
}

/* =========================================================================
   RENDER: WEEKLY
   ========================================================================= */
function renderWeekly(){
  const el = document.getElementById('view-weekly');
  const todayIso = TODAY_ISO();
  const weekStart = startOfWeek(todayIso);
  const prevWeekStart = addDays(weekStart,-7);

  const wkWorkouts = state.workouts.filter(w=>isInWeek(w.date,weekStart));
  const wkRuns = state.runs.filter(r=>isInWeek(r.date,weekStart));
  const wkSkips = state.skips.filter(s=>isInWeek(s.date,weekStart));
  const wkWeights = state.weights.filter(w=>isInWeek(w.date,weekStart));
  const wkMeals7 = [0,1,2,3,4,5,6].map(i=>addDays(weekStart,i)).map(d=>todayNutrition(d));

  const totalDistance = round1(wkRuns.reduce((s,r)=>s+r.distanceKm,0));
  const longest = wkRuns.length? Math.max(...wkRuns.map(r=>r.distanceKm)) : 0;
  const avgWeight = wkWeights.length? round1(wkWeights.reduce((s,w)=>s+w.weightKg,0)/wkWeights.length) : latestWeight();

  // scoring 0-100 each
  const trainScore = clamp(wkWorkouts.length/(state.profile.workoutWeeklyTarget||4)*100,0,100);
  const runScore = clamp(totalDistance/(state.profile.runWeeklyTargetKm||25)*100,0,100);
  const fatigueSkips = wkSkips.filter(s=>['fatigue','soreness','sick','sleep'].includes(s.reason)).length;
  const recoveryScore = clamp(100 - fatigueSkips*20, 20,100);
  const goodNutritionDays = wkMeals7.filter(n=>n.protein>=state.profile.proteinTarget*0.85 && n.kcal>0).length;
  const nutritionScore = clamp(goodNutritionDays/7*100,0,100);
  const bench = big3Data().bench;
  const progressScore = clamp((wkWorkouts.length>0?60:30) + (totalDistance>0?30:0),0,100);
  const weekStudySec = weekSessionsTotalSec('studySessions', weekStart);
  const studyTargetHours = state.profile.studyWeeklyTargetHours||8;
  const studyScore = clamp((weekStudySec/3600)/studyTargetHours*100,0,100);
  const overall = Math.round((trainScore+runScore+recoveryScore+nutritionScore+progressScore+studyScore)/6);

  function meterRow(icon,label,score,colorVar){
    return `<div class="meter-row">
      <span class="meter-label">${icon} ${label}</span>
      <span class="meter-right">
        <span class="meter-bar"><span class="meter-fill" style="width:${clamp(score,0,100)}%;background:${colorVar}"></span></span>
        <span class="meter-val">${Math.round(score)}</span>
      </span>
    </div>`;
  }
  const lowestKey = Object.entries({筋トレ:trainScore, RUN:runScore, Recovery:recoveryScore, Nutrition:nutritionScore, 勉強:studyScore}).sort((a,b)=>a[1]-b[1])[0][0];
  const focusMsg = {
    '筋トレ':'来週はトレーニング頻度の確保を優先しましょう。',
    'RUN':'来週は走行距離を少し増やしてマラソンに備えましょう。',
    'Recovery':'来週は睡眠と回復を最優先にしましょう。',
    'Nutrition':'来週はタンパク質摂取を意識しましょう。',
    '勉強':'来週は勉強時間の確保を優先しましょう。',
  }[lowestKey];

  // prev week bench/longest for progress line
  const prevWorkouts = state.workouts.filter(w=>isInWeek(w.date,prevWeekStart));
  const prevBenchSets = prevWorkouts.flatMap(w=>(w.exercises||[]).filter(e=>e.name==='ベンチプレス').flatMap(e=>e.sets));
  const prevBenchE1 = prevBenchSets.length? Math.max(...prevBenchSets.map(s=>epley1RM(s.weight,s.reps))) : (bench.weight? epley1RM(bench.weight,bench.reps)*0.97 : 0);

  el.innerHTML = `
    <div class="section-title">${icon('chartBar',14)} THIS WEEK <span class="faint" style="text-transform:none">${fmtDateShort(weekStart)}〜</span></div>
    <div class="card">
      <div class="score-hero">
        <div class="score-num">${overall}<span style="font-size:20px;color:var(--text-faint)"> / 100</span></div>
        <div class="faint" style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;margin-top:2px">総合スコア</div>
      </div>
      <div class="card-divider">
        ${meterRow(icon('dumbbell',14),'筋トレ',trainScore,'var(--accent)')}
        ${meterRow(icon('run',14),'RUN',runScore,'var(--run)')}
        ${meterRow(icon('moon',14),'Recovery',recoveryScore,'var(--success)')}
        ${meterRow(icon('fork',14),'Nutrition',nutritionScore,'var(--food)')}
        ${meterRow(icon('trendUp',14),'Progress',progressScore,'var(--weight)')}
        ${meterRow(icon('book',14),'勉強',studyScore,'var(--study)')}
      </div>
    </div>

    <div class="card" style="margin-top:12px;background:var(--accent-soft);border-color:transparent">
      <div style="font-size:13px;color:#FFCEBB;display:flex;gap:8px;align-items:flex-start">${icon('bulb',14)}<span>${focusMsg}</span></div>
    </div>

    <div class="section-title">今週の記録</div>
    <div class="card">
      <div class="wk-stat-row"><span class="wk-label">${icon('dumbbell',14)} 筋トレ</span><span class="num">${wkWorkouts.length}回</span></div>
      <div class="wk-stat-row"><span class="wk-label">${icon('run',14)} RUN</span><span class="num">${wkRuns.length}回</span></div>
      <div class="wk-stat-row"><span class="wk-label">${icon('target',14)} 走行距離</span><span class="num">${totalDistance}km</span></div>
      <div class="wk-stat-row"><span class="wk-label">${icon('trophy',14)} 最長距離</span><span class="num">${round1(longest)}km</span></div>
      <div class="wk-stat-row"><span class="wk-label">${icon('scale',14)} 体重平均</span><span class="num">${avgWeight}kg</span></div>
      <div class="wk-stat-row"><span class="wk-label">${icon('book',14)} 勉強</span><span class="num">${round1(weekStudySec/3600)}h</span></div>
    </div>

    <div class="section-title">${icon('trendUp',14)} Progress</div>
    <div class="card">
      <div class="wk-stat-row"><span class="wk-label">${icon('flame',14)} Bench 推定1RM</span><span class="num">${round1(prevBenchE1)}kg → ${bench.weight? round1(bench.e1rm):'-'}kg</span></div>
      <div class="wk-stat-row"><span class="wk-label">${icon('run',14)} Marathon 最長距離</span><span class="num">${round1(aggregateRunPRs().longest.km)}km</span></div>
    </div>
  `;
}

/* =========================================================================
   RENDER: GOALS
   ========================================================================= */
let charts = {};
let goalsPeriod = 'weekly';
function setGoalsPeriod(period){ goalsPeriod = period; renderGoals(); }
function examGoalCardHtml(id, name, dateIso){
  return `<div class="card goal-card">
      <div class="goal-top"><span class="goal-name">${icon('bookmark',16)} ${name}</span><span class="goal-progress-pct">${examGoalDaysLeftLabel(dateIso)}</span></div>
      <div style="font-size:13px" class="muted">${dateIso ? `目標日 ${dateIso}` : '目標日が未設定です。編集ボタンから設定できます'}</div>
      <div class="goal-actions" style="display:flex;gap:8px;margin-top:10px">
        <button class="btn small secondary" onclick="markCustomGoalAchieved('${id}')">${icon('check',13)} 達成</button>
        <button class="btn small ghost" onclick="promptEditCustomGoal('${id}')">✏️ 編集</button>
      </div>
    </div>`;
}
// 達成/編集ボタン(ベンチ・マラソン完走・サブ4・体重など「組み込みの」長期目標カード用)。
// 2026-11-17 ユーザー要望: 目標は追加式にして、期日に達成か延期(→編集)を選べるようにしたい、との
// 要望を既存の自動進捗バー付き目標にも適用する。
// 2026-11-18 ユーザー要望「目標変えたら反映されない」対応: 当初は「延期」ボタンで目標日しか
// 変更できなかったが、名前・数値目標そのものを直接編集したいという声に合わせ、目標の値
// (ベンチなら重量、サブ4ならタイム)と目標日を一緒に編集できる「編集」に変更した。
// 編集は「目標の値」を持つ種類(bench/subfour)のみ表示(weight=範囲・marathonFinish=距離は
// 設定画面側で調整する想定のため達成ボタンのみ)。
function builtinGoalActionsHtml(kind){
  const editBtn = (kind==='bench'||kind==='subfour')
    ? `<button class="btn small ghost" onclick="promptEditBuiltinGoal('${kind}')">✏️ 編集</button>` : '';
  return `<div class="goal-actions" style="display:flex;gap:8px;margin-top:10px">
      <button class="btn small secondary" onclick="markBuiltinGoalAchieved('${kind}')">${icon('check',13)} 達成</button>
      ${editBtn}
    </div>`;
}
function goalCardHtml(iconHtml, name, pct, curLine, colorVar, extra){
  return `<div class="card goal-card">
      <div class="goal-top"><span class="goal-name">${iconHtml} ${name}</span><span class="goal-progress-pct">${Math.round(pct)}%</span></div>
      <div style="font-size:13px" class="muted">${curLine}</div>
      <div class="bar-track" style="margin-top:8px"><div class="bar-fill" style="width:${clamp(pct,0,100)}%;background:${colorVar}"></div></div>
      ${extra||''}
    </div>`;
}
function renderGoals(){
  const el = document.getElementById('view-goals');
  const p = state.profile;
  const bench = big3Data().bench;
  const rp = aggregateRunPRs();
  const w = latestWeight();
  const daysLeft = daysUntil(p.benchGoalDate);
  const benchPct = bench.weight? clamp(bench.weight/p.benchGoalKg*100,0,100) : 0;
  const marathonPct = clamp(rp.longest.km/42.195*100,0,100);
  const marathonTargetSec = p.marathonTargetTimeSec||14400;
  const predictedMarathonSecVal = predictedMarathonSec();
  const subPct = predictedMarathonSecVal ? clamp(marathonTargetSec/predictedMarathonSecVal*100,0,100) : 0;
  const weightInRange = w<=p.weightGoalMax && w>=p.weightGoalMin;
  const weightPct = weightInRange?100:clamp(100-Math.abs(w-((p.weightGoalMin+p.weightGoalMax)/2))/10*100,0,100);

  // ---- 週間 (weekly) ----
  const weekStart = startOfWeek(TODAY_ISO());
  const studyTargetHours = p.studyWeeklyTargetHours||8;
  const workoutWeeklyTarget = p.workoutWeeklyTarget||4;
  const runWeeklyTargetKm = p.runWeeklyTargetKm||25;
  const weekStudyHours = round1(weekSessionsTotalSec('studySessions', weekStart)/3600);
  const wkRunsList = state.runs.filter(x=>isInWeek(x.date,weekStart));
  const wkWorkoutsList = state.workouts.filter(x=>isInWeek(x.date,weekStart));
  const wkStudyList = state.studySessions.filter(x=>isInWeek(x.date,weekStart));
  const wkWorkoutsCount = wkWorkoutsList.length;
  const wkRunKm = round1(wkRunsList.reduce((s,x)=>s+(x.distanceKm||0),0));
  const studyPct = clamp(weekStudyHours/studyTargetHours*100,0,100);
  const workoutWeeklyPct = clamp(wkWorkoutsCount/workoutWeeklyTarget*100,0,100);
  const runWeeklyPct = clamp(wkRunKm/runWeeklyTargetKm*100,0,100);

  // ---- 月間 (monthly) ----
  const monthKey = monthKeyOf(TODAY_ISO());
  const monthLabel = monthKey.split('-')[0]+'年'+parseInt(monthKey.split('-')[1],10)+'月';
  const workoutMonthlyTarget = p.workoutMonthlyTarget||16;
  const runMonthlyTargetKm = p.runMonthlyTargetKm||100;
  const studyMonthlyTargetHours = p.studyMonthlyTargetHours||35;
  const mRunsList = state.runs.filter(x=>isInMonth(x.date, monthKey));
  const mWorkoutsList = state.workouts.filter(x=>isInMonth(x.date, monthKey));
  const mStudyList = state.studySessions.filter(x=>isInMonth(x.date, monthKey));
  const mWorkouts = mWorkoutsList.length;
  const mRunKm = round1(mRunsList.reduce((s,x)=>s+(x.distanceKm||0),0));
  const mStudyHours = round1(monthSessionsTotalSec('studySessions', monthKey)/3600);
  const workoutMonthlyPct = clamp(mWorkouts/workoutMonthlyTarget*100,0,100);
  const runMonthlyPct = clamp(mRunKm/runMonthlyTargetKm*100,0,100);
  const studyMonthlyPct = clamp(mStudyHours/studyMonthlyTargetHours*100,0,100);
  const benchMonthlyTarget = p.benchMonthlyTargetKg;
  const weightMonthlyTarget = p.weightMonthlyTargetKg;
  const benchMonthlyPct = benchMonthlyTarget? clamp((bench.weight||0)/benchMonthlyTarget*100,0,100) : 0;
  const weightMonthlyDist = weightMonthlyTarget? round1(Math.abs(w-weightMonthlyTarget)) : 0;
  const weightMonthlyPct = weightMonthlyTarget? clamp(100-weightMonthlyDist/5*100,0,100) : 0;

  // ---- 年間 (yearly, カレンダー年) ----
  const yearKey = TODAY_ISO().slice(0,4);
  const yRunsList = state.runs.filter(x=>isInYear(x.date, yearKey));
  const yWorkoutsList = state.workouts.filter(x=>isInYear(x.date, yearKey));
  const yStudyList = state.studySessions.filter(x=>isInYear(x.date, yearKey));

  // 週間/月間/年間共通: ラン種類別距離・トレーニング部位別回数・勉強科目別時間の内訳
  function periodBreakdownHtml(runs, workouts, studySessions){
    const runItems = runKmBreakdown(runs).map(it=>({label:it.label, value:round1(it.km), color:RUN_TYPE_COLOR[it.key]}));
    const groupItems = workoutGroupBreakdown(workouts).map(it=>({label:it.label, value:it.count}));
    const studyItems = studySubjectBreakdownList(studySessions).map(it=>({label:it.label, value:round1(it.sec/3600)}));
    return `
    <div class="section-title">${icon('run',14)} ラン内訳 <span class="faint" style="text-transform:none">距離(km)</span></div>
    <div class="card">${breakdownListHtml(runItems, 'var(--run)', v=>`${v}km`, 'この期間のランはまだありません')}</div>

    <div class="section-title">${icon('dumbbell',14)} トレーニング部位の割合 <span class="faint" style="text-transform:none">回数</span></div>
    <div class="card">${breakdownListHtml(groupItems, 'var(--accent)', v=>`${v}回`, 'この期間の筋トレはまだありません')}</div>

    <div class="section-title">${icon('book',14)} 勉強内訳 <span class="faint" style="text-transform:none">科目別(時間)</span></div>
    <div class="card">${breakdownListHtml(studyItems, 'var(--study)', v=>`${v}h`, 'この期間の勉強記録はまだありません')}</div>
    `;
  }

  // 長期目標(ベンチ・マラソン・体重・試験)は週間/月間/年間のどのタブを見ていても
  // 常に見えるようにする(以前は年間タブの中にしか無く、設定で試験目標を変更しても
  // デフォルト表示の週間タブには何も反映されず「変えても変わらない」と誤解されていた)。
  const longTermGoalsHtml = `
    ${goalCardHtml(icon('dumbbell',16),`Bench ${p.benchGoalKg}kg`, benchPct, `現在 ${bench.weight||'-'}kg ・ あと${bench.weight?round1(Math.max(0,p.benchGoalKg-bench.weight)):p.benchGoalKg}kg${p.benchGoalDate? ` ・ 目標日 ${p.benchGoalDate}` : ''}`, 'var(--accent)',
      (bench.weight>=p.benchGoalKg? `<div class="advice-box" style="margin-top:10px;background:var(--success-soft);color:#9BFFC2">${icon('check',14)} 目標達成！次の目標を設定しましょう →<button class="btn small secondary" style="margin-top:8px" onclick="promptNextBenchGoal()">次の目標を設定</button></div>`:'')
      + builtinGoalActionsHtml('bench'))}
    ${goalCardHtml(icon('run',16),'Marathon 完走 42.195km', marathonPct, `最長 ${round1(rp.longest.km)}km ・ あと${round1(Math.max(0,42.195-rp.longest.km))}km`, 'var(--run)', builtinGoalActionsHtml('marathonFinish'))}
    ${goalCardHtml(icon('flame',16),`サブ${round1(marathonTargetSec/3600)} (${timeStrHMS(marathonTargetSec)}切り)`, subPct,
      (predictedMarathonSecVal
        ? (predictedMarathonSecVal<=marathonTargetSec
            ? `現在のペースなら ${timeStrHMS(predictedMarathonSecVal)} 予想 ・ 達成ペースです ✓`
            : `現在のペースなら ${timeStrHMS(predictedMarathonSecVal)} 予想 ・ あと${timeStrHMS(predictedMarathonSecVal-marathonTargetSec)}縮める必要`)
        : 'タイム付きのラン(3km以上)を記録すると予想タイムが出ます')
      + (p.marathonGoalDate? ` ・ 目標日 ${p.marathonGoalDate}` : ''),
      'var(--run)', builtinGoalActionsHtml('subfour'))}
    ${goalCardHtml(icon('scale',16),`Weight ${p.weightGoalMin}〜${p.weightGoalMax}kg`, weightPct, `現在 ${w}kg ・ ${weightInRange? '目標範囲内 ✓' : `あと${round1(w>p.weightGoalMax?w-p.weightGoalMax:p.weightGoalMin-w)}kg`}`, 'var(--weight)', builtinGoalActionsHtml('weight'))}
    ${studyExamGoalsList().map(g=>examGoalCardHtml(g.id, g.name, g.date)).join('')}
    <button class="btn small secondary" style="width:100%;margin-top:4px" onclick="addCustomGoal()">${icon('plus',14)} 目標を追加</button>
    <div class="faint" style="font-size:11px;margin:10px 4px 0">${icon('target',12)} ベンチ目標日まであと${daysLeft}日</div>
  `;

  // 2026-11-17 機能追加: 達成した目標(試験/資格などのカスタム目標 + ベンチ・マラソン等の
  // 組み込み目標のスナップショット)を新着順で一覧表示する「達成した目標」セクション。
  const achievedGoalsHtml = (p.achievedGoals && p.achievedGoals.length) ? `
    <div class="section-title" style="margin-top:16px">${icon('trophy',14)} 達成した目標 <span class="faint" style="text-transform:none">${p.achievedGoals.length}件</span></div>
    <div class="card">
      ${[...p.achievedGoals].sort((a,b)=> (b.achievedAt||'').localeCompare(a.achievedAt||'')).map(g=>`
        <div class="exlist-row"><span>${icon('trophy',14)} ${g.name}${g.detail?` <span class="faint">(${g.detail})</span>`:''}</span><span class="faint" style="font-size:11.5px">${g.achievedAt}</span></div>
      `).join('')}
    </div>` : '';

  const yearlyHtml = `
    <div class="faint" style="font-size:11px;margin:2px 4px 8px">${icon('calendar',12)} ${yearKey}年</div>
    ${periodBreakdownHtml(yRunsList, yWorkoutsList, yStudyList)}
  `;

  const weeklyAvgPct = Math.round((workoutWeeklyPct+runWeeklyPct+studyPct)/3);
  const weeklyHtml = `
    <div class="goals-summary"><div class="goals-summary-num">${weeklyAvgPct}<span>%</span></div><div class="goals-summary-lb">今週の目標 平均達成率</div></div>
    ${goalCardHtml(icon('dumbbell',16),`週${workoutWeeklyTarget}回 筋トレ`, workoutWeeklyPct, `今週 ${wkWorkoutsCount}回 ・ あと${Math.max(0,workoutWeeklyTarget-wkWorkoutsCount)}回`, 'var(--accent)')}
    ${goalCardHtml(icon('run',16),`週${runWeeklyTargetKm}km RUN`, runWeeklyPct, `今週 ${wkRunKm}km ・ あと${round1(Math.max(0,runWeeklyTargetKm-wkRunKm))}km`, 'var(--run)')}
    ${goalCardHtml(icon('book',16),`週${studyTargetHours}時間 勉強`, studyPct, `今週 ${weekStudyHours}h ・ あと${round1(Math.max(0,studyTargetHours-weekStudyHours))}h`, 'var(--study)')}
    ${periodBreakdownHtml(wkRunsList, wkWorkoutsList, wkStudyList)}
  `;

  const monthlyAvgPct = Math.round((workoutMonthlyPct+runMonthlyPct+studyMonthlyPct)/3);
  const monthlyHtml = `
    <div class="faint" style="font-size:11px;margin:2px 4px 8px">${icon('calendar',12)} ${monthLabel}</div>
    <div class="goals-summary"><div class="goals-summary-num">${monthlyAvgPct}<span>%</span></div><div class="goals-summary-lb">今月の目標 平均達成率</div></div>
    ${goalCardHtml(icon('dumbbell',16),`月${workoutMonthlyTarget}回 筋トレ`, workoutMonthlyPct, `今月 ${mWorkouts}回 ・ あと${Math.max(0,workoutMonthlyTarget-mWorkouts)}回`, 'var(--accent)')}
    ${goalCardHtml(icon('run',16),`月${runMonthlyTargetKm}km RUN`, runMonthlyPct, `今月 ${mRunKm}km ・ あと${round1(Math.max(0,runMonthlyTargetKm-mRunKm))}km`, 'var(--run)')}
    ${goalCardHtml(icon('book',16),`月${studyMonthlyTargetHours}時間 勉強`, studyMonthlyPct, `今月 ${mStudyHours}h ・ あと${round1(Math.max(0,studyMonthlyTargetHours-mStudyHours))}h`, 'var(--study)')}
    ${benchMonthlyTarget? goalCardHtml(icon('flame',16),`今月チェックポイント Bench ${benchMonthlyTarget}kg`, benchMonthlyPct, `現在 ${bench.weight||'-'}kg ・ あと${bench.weight?round1(Math.max(0,benchMonthlyTarget-bench.weight)):benchMonthlyTarget}kg`, 'var(--accent)') : ''}
    ${weightMonthlyTarget? goalCardHtml(icon('scale',16),`今月チェックポイント 体重 ${weightMonthlyTarget}kg`, weightMonthlyPct, `現在 ${w}kg ・ 差 ${weightMonthlyDist}kg`, 'var(--weight)') : ''}
    ${(!benchMonthlyTarget && !weightMonthlyTarget) ? `<div class="faint" style="font-size:11.5px;margin:4px 4px 0">${icon('bulb',13)} 設定からベンチ・体重の今月チェックポイントも追加できます</div>` : ''}
    ${periodBreakdownHtml(mRunsList, mWorkoutsList, mStudyList)}
  `;

  const periodContent = {weekly:weeklyHtml, monthly:monthlyHtml, yearly:yearlyHtml}[goalsPeriod] || weeklyHtml;

  el.innerHTML = `
    <div class="section-title">${icon('target',14)} GOALS</div>

    ${longTermGoalsHtml}
    ${achievedGoalsHtml}

    <div class="section-title" style="margin-top:16px">${icon('calendar',14)} 期間ごとの達成率</div>
    <div class="period-tabs">
      <button class="period-btn ${goalsPeriod==='weekly'?'active':''}" onclick="setGoalsPeriod('weekly')">週間</button>
      <button class="period-btn ${goalsPeriod==='monthly'?'active':''}" onclick="setGoalsPeriod('monthly')">月間</button>
      <button class="period-btn ${goalsPeriod==='yearly'?'active':''}" onclick="setGoalsPeriod('yearly')">年間</button>
    </div>

    ${periodContent}

    <div class="section-title">優先順位</div>
    <div class="card">
      <div class="priority-list">
        <div class="priority-item"><span class="priority-num">1</span>ケガをしない</div>
        <div class="priority-item"><span class="priority-num">2</span>ベンチプレス ${p.benchGoalKg}kg</div>
        <div class="priority-item"><span class="priority-num">3</span>フルマラソン サブ${round1(marathonTargetSec/3600)}</div>
        <div class="priority-item"><span class="priority-num">4</span>体重 ${p.weightGoalMin}〜${p.weightGoalMax}kg</div>
      </div>
    </div>

    <div class="section-title">グラフ</div>
    <div class="card">
      <details class="chart-details" open><summary>ベンチプレス推移</summary><div class="chart-wrap"><canvas id="chartBench"></canvas></div></details>
      <details class="chart-details card-divider"><summary>体重推移</summary><div class="chart-wrap"><canvas id="chartWeight"></canvas></div></details>
      <details class="chart-details card-divider"><summary>週間走行距離</summary><div class="chart-wrap"><canvas id="chartMileage"></canvas></div></details>
      <details class="chart-details card-divider"><summary>5kmタイム推移</summary><div class="chart-wrap"><canvas id="chart5k"></canvas></div></details>
    </div>

    <div class="section-title">${icon('fork',14)} 栄養(直近14日) <span class="faint" style="text-transform:none">点線=目標・赤=オーバー</span></div>
    <div class="card">
      <details class="chart-details" open><summary>タンパク質(g)</summary><div class="chart-wrap"><canvas id="chartProtein"></canvas></div></details>
      <details class="chart-details card-divider"><summary>脂質(g)</summary><div class="chart-wrap"><canvas id="chartFat"></canvas></div></details>
      <details class="chart-details card-divider"><summary>炭水化物(g)</summary><div class="chart-wrap"><canvas id="chartCarb"></canvas></div></details>
    </div>

    <div class="section-title">${icon('book',14)} 勉強の推移 <span class="faint" style="text-transform:none">週間合計(h)</span></div>
    <div class="card">
      <details class="chart-details" open><summary>週間 勉強時間</summary><div class="chart-wrap"><canvas id="chartStudy"></canvas></div></details>
    </div>
  `;
  document.querySelectorAll('#view-goals details').forEach(d=>d.addEventListener('toggle', ()=>{ if(d.open) drawGoalCharts(); }));
  drawGoalCharts();
}

function drawGoalCharts(){
  if(typeof Chart!=='undefined'){
    Chart.defaults.color = '#A7AEC0';
    Chart.defaults.font.family = "'Noto Sans JP',sans-serif";
    Chart.defaults.borderColor = '#2B3040';
  }
  drawLineChart('chartBench', big3ChartPoints('ベンチプレス', state.baseline?.bench), 'var(--accent)', '記録重量(kg)');
  drawLineChart('chartWeight', weightChartPoints(), 'var(--weight)', '体重(kg)');
  drawBarChart('chartMileage', weeklyMileageChartPoints(), 'var(--run)', 'km');
  drawLineChart('chart5k', run5kChartPoints(), 'var(--run)', '分');
  const p = state.profile;
  drawNutrientBarChart('chartProtein', 'protein', p.proteinTarget, 'var(--accent)', 'g');
  drawNutrientBarChart('chartFat', 'fat', p.fatTarget, 'var(--weight)', 'g');
  drawNutrientBarChart('chartCarb', 'carb', p.carbTarget, 'var(--run)', 'g');
  drawBarChart('chartStudy', weeklyHoursChartPoints('studySessions'), 'var(--study)', 'h');
}
function nutrientChartPoints(days=14){
  const todayIso = TODAY_ISO();
  const arr = [];
  for(let i=days-1;i>=0;i--){
    const d = addDays(todayIso, -i);
    arr.push({x:d, ...todayNutrition(d)});
  }
  return arr;
}
function drawNutrientBarChart(canvasId, key, target, colorVar, unit){
  const ctx = document.getElementById(canvasId); if(!ctx) return;
  const wrap = ctx.parentElement;
  if(charts[canvasId]) charts[canvasId].destroy();
  const pts = nutrientChartPoints(14);
  const hasData = pts.some(p=>p[key]>0);
  if(!hasData || typeof Chart==='undefined'){
    ctx.style.display='none';
    const msg = typeof Chart==='undefined' ? 'グラフの読み込みに失敗しました(通信環境をご確認のうえ、開き直してください)' : 'まだ記録がありません';
    if(wrap){ const existing = wrap.querySelector('.chart-empty'); if(existing) existing.remove(); const n=document.createElement('div'); n.className='chart-empty empty-note'; n.textContent=msg; wrap.appendChild(n); }
    return;
  }
  ctx.style.display='';
  if(wrap){ const existingEmpty = wrap.querySelector('.chart-empty'); if(existingEmpty) existingEmpty.remove(); }
  const color = colorVar.startsWith('var(') ? cssv(colorVar).trim() || '#2FC6C9' : colorVar;
  const danger = (cssv('var(--danger)').trim()) || '#FF4D63';
  const faint = (cssv('var(--text-faint)').trim()) || '#868CA0';
  const values = pts.map(p=>p[key]);
  const barColors = values.map(v => (target>0 && v>target) ? danger : color);
  charts[canvasId] = new Chart(ctx, {
    data:{
      labels: pts.map(p=>p.x.slice(5)),
      datasets:[
        { type:'bar', label:unit, data:values, backgroundColor:barColors, borderRadius:4, order:2 },
        { type:'line', label:'目標', data: pts.map(()=>target), borderColor:faint, borderDash:[5,4], borderWidth:1.5, pointRadius:0, fill:false, order:1 },
      ]
    },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{ x:{ticks:{maxTicksLimit:7,font:{size:10}}, grid:{display:false}}, y:{ticks:{font:{size:10}}, grid:{color:'#2B3040'}} } }
  });
}
function cssv(v){ return getComputedStyle(document.body).getPropertyValue(v.replace('var(','').replace(')','')) || v; }
function drawLineChart(canvasId, pts, colorVar, label){
  const ctx = document.getElementById(canvasId); if(!ctx) return;
  const wrap = ctx.parentElement;
  if(charts[canvasId]) charts[canvasId].destroy();
  if(!pts.length || typeof Chart==='undefined'){
    ctx.style.display='none';
    const msg = typeof Chart==='undefined' ? 'グラフの読み込みに失敗しました(通信環境をご確認のうえ、開き直してください)' : 'まだ記録がありません';
    if(wrap){ const existing = wrap.querySelector('.chart-empty'); if(existing) existing.remove(); const n=document.createElement('div'); n.className='chart-empty empty-note'; n.textContent=msg; wrap.appendChild(n); }
    return;
  }
  ctx.style.display='';
  if(wrap){ const existingEmpty = wrap.querySelector('.chart-empty'); if(existingEmpty) existingEmpty.remove(); }
  const color = colorVar.startsWith('var(') ? cssv(colorVar).trim() || '#FF5A36' : colorVar;
  charts[canvasId] = new Chart(ctx, {
    type:'line',
    data:{ labels: pts.map(p=>p.x), datasets:[{ label, data: pts.map(p=>p.y), borderColor:color, backgroundColor:color+'33', fill:true, tension:.3, pointRadius:3, pointBackgroundColor:color }]},
    options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{ x:{ticks:{maxTicksLimit:5,font:{size:10}}, grid:{color:'#2B3040'}}, y:{ticks:{font:{size:10}}, grid:{color:'#2B3040'}} } }
  });
}
function drawBarChart(canvasId, pts, colorVar, label){
  const ctx = document.getElementById(canvasId); if(!ctx) return;
  const wrap = ctx.parentElement;
  if(charts[canvasId]) charts[canvasId].destroy();
  if(!pts.length || typeof Chart==='undefined'){
    ctx.style.display='none';
    const msg = typeof Chart==='undefined' ? 'グラフの読み込みに失敗しました(通信環境をご確認のうえ、開き直してください)' : 'まだ記録がありません';
    if(wrap){ const existing = wrap.querySelector('.chart-empty'); if(existing) existing.remove(); const n=document.createElement('div'); n.className='chart-empty empty-note'; n.textContent=msg; wrap.appendChild(n); }
    return;
  }
  ctx.style.display='';
  if(wrap){ const existing = wrap.querySelector('.chart-empty'); if(existing) existing.remove(); }
  const color = colorVar.startsWith('var(') ? cssv(colorVar).trim() || '#2FC6C9' : colorVar;
  charts[canvasId] = new Chart(ctx, {
    type:'bar',
    data:{ labels: pts.map(p=>p.x.slice(5)), datasets:[{ label, data: pts.map(p=>p.y), backgroundColor:color, borderRadius:4 }]},
    options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{ x:{ticks:{font:{size:10}}, grid:{display:false}}, y:{ticks:{font:{size:10}}, grid:{color:'#2B3040'}} } }
  });
}

function promptNextBenchGoal(){
  const prevGoal = state.profile.benchGoalKg;
  const next = prevGoal + 5;
  openSheet(`
    <div class="sheet-head"><h2>${icon('star',18)} 次の目標</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <p class="muted" style="font-size:13px">Bench ${prevGoal}kg達成おめでとうございます！次の目標を設定しましょう。</p>
    <div class="field"><label>目標重量(kg)</label><input type="number" id="nbg-weight" value="${next}" step="2.5"></div>
    <div class="field"><label>目標日</label><input type="date" id="nbg-date" value="${addDays(TODAY_ISO(),90)}"></div>
    <button class="btn" onclick="saveNextBenchGoal()">設定する</button>
  `);
}
async function saveNextBenchGoal(){
  const weight = parseFloat(document.getElementById('nbg-weight').value);
  const date = document.getElementById('nbg-date').value;
  state.profile.benchGoalKg = weight; state.profile.benchGoalDate = date;
  await storeMergeDoc('settings/profile', {benchGoalKg: weight, benchGoalDate: date});
  closeSheet(); renderAll(); toast('新しい目標を設定しました');
}

// サブXマラソン目標も、ベンチと同じ「達成→次の目標を設定」の流れにする
// (2026-11-17 ユーザー要望: べんちプラス・サブ4のような組み込み目標にも達成/延期を追加)。
function promptNextMarathonGoal(){
  const prevSec = state.profile.marathonTargetTimeSec||14400;
  const nextSec = Math.max(1800, prevSec - 600); // 10分短縮した目標を初期値に
  openSheet(`
    <div class="sheet-head"><h2>${icon('star',18)} 次の目標</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <p class="muted" style="font-size:13px">サブ${round1(prevSec/3600)}達成おめでとうございます！次の目標を設定しましょう。</p>
    <div class="field"><label>目標タイム</label><input type="time" id="nmg-time" value="${secToHHMM(nextSec)}"></div>
    <div class="field"><label>目標日</label><input type="date" id="nmg-date" value="${addDays(TODAY_ISO(),120)}"></div>
    <button class="btn" onclick="saveNextMarathonGoal()">設定する</button>
  `);
}
async function saveNextMarathonGoal(){
  const sec = hhmmToSec(document.getElementById('nmg-time').value);
  const date = document.getElementById('nmg-date').value;
  if(sec) state.profile.marathonTargetTimeSec = sec;
  state.profile.marathonGoalDate = date;
  await storeMergeDoc('settings/profile', {marathonTargetTimeSec: state.profile.marathonTargetTimeSec, marathonGoalDate: date});
  closeSheet(); renderAll(); toast('新しい目標を設定しました');
}

// 組み込み目標(ベンチ/マラソン完走/サブ4/体重)を「達成」として履歴(achievedGoals)に
// 記録する。ベンチとサブ4は達成後すぐ次の目標を設定できるようにする(promptNextBenchGoal/
// promptNextMarathonGoal を続けて開く)。
// 2026-11-18 ユーザー要望対応: 達成/編集はどのタブから操作しても他の画面(ホームの勉強カードなど)に
// 即座に反映されるよう、再描画はrenderGoals()ではなくrenderAll()(今アクティブなタブをまるごと
// 再描画)にしている。
async function markBuiltinGoalAchieved(kind){
  const p = state.profile;
  const bench = big3Data().bench;
  const rp = aggregateRunPRs();
  const w = latestWeight();
  const rec = {id: uid(), kind, achievedAt: TODAY_ISO()};
  if(kind==='bench'){ rec.name = `Bench ${p.benchGoalKg}kg`; rec.detail = bench.weight? `${bench.weight}kg` : ''; }
  else if(kind==='marathonFinish'){ rec.name = 'Marathon 完走 42.195km'; rec.detail = `最長 ${round1(rp.longest.km)}km`; }
  else if(kind==='subfour'){ const sec=p.marathonTargetTimeSec||14400; rec.name = `サブ${round1(sec/3600)} (${timeStrHMS(sec)}切り)`; const pred=predictedMarathonSec(); rec.detail = pred? `予想 ${timeStrHMS(pred)}` : ''; }
  else if(kind==='weight'){ rec.name = `Weight ${p.weightGoalMin}〜${p.weightGoalMax}kg`; rec.detail = `${w}kg`; }
  else return;
  const achievedGoals = [...(p.achievedGoals||[]), rec];
  state.profile.achievedGoals = achievedGoals;
  await storeMergeDoc('settings/profile', {achievedGoals});
  renderAll(); toast('🎉 達成しました！おめでとうございます');
  if(kind==='bench') promptNextBenchGoal();
  else if(kind==='subfour') promptNextMarathonGoal();
}
// 組み込み目標を編集する(目標の値そのもの + 目標日をまとめて変更できる)。
// 2026-11-18 ユーザー要望「目標変えたら反映されない」対応: 以前は「延期」で目標日しか
// 変えられず、ベンチの目標重量やサブ4の目標タイム自体を直接変えたい時に変更できなかった。
// 体重=範囲目標・完走=距離固定で、どちらも「目標の値」という概念が無い(体重は設定画面で
// 調整する想定)ため、編集ボタンはbench/subfourのみに表示している。
function promptEditBuiltinGoal(kind){
  const p = state.profile;
  if(kind==='bench'){
    openSheet(`
      <div class="sheet-head"><h2>✏️ 目標を編集</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
      <div class="field"><label>目標重量(kg)</label><input type="number" id="ebg-weight" value="${p.benchGoalKg}" step="2.5"></div>
      <div class="field"><label>目標日</label><input type="date" id="ebg-date" value="${p.benchGoalDate||''}"></div>
      <button class="btn" onclick="saveEditBuiltinGoal('bench')">保存する</button>
    `);
  } else if(kind==='subfour'){
    const sec = p.marathonTargetTimeSec||14400;
    openSheet(`
      <div class="sheet-head"><h2>✏️ 目標を編集</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
      <div class="field"><label>目標タイム</label><input type="time" id="emg-time" value="${secToHHMM(sec)}"></div>
      <div class="field"><label>目標日</label><input type="date" id="emg-date" value="${p.marathonGoalDate||''}"></div>
      <button class="btn" onclick="saveEditBuiltinGoal('subfour')">保存する</button>
    `);
  }
}
async function saveEditBuiltinGoal(kind){
  if(kind==='bench'){
    const weight = parseFloat(document.getElementById('ebg-weight').value);
    const date = document.getElementById('ebg-date').value || null;
    if(!weight){ toast('重量を入力してください'); return; }
    state.profile.benchGoalKg = weight; state.profile.benchGoalDate = date;
    await storeMergeDoc('settings/profile', {benchGoalKg: weight, benchGoalDate: date});
  } else if(kind==='subfour'){
    const sec = hhmmToSec(document.getElementById('emg-time').value);
    const date = document.getElementById('emg-date').value || null;
    if(!sec){ toast('タイムを入力してください'); return; }
    state.profile.marathonTargetTimeSec = sec; state.profile.marathonGoalDate = date;
    await storeMergeDoc('settings/profile', {marathonTargetTimeSec: sec, marathonGoalDate: date});
  }
  closeSheet(); renderAll(); toast('目標を更新しました');
}

// カスタム目標(試験・資格など、customGoals配列)の追加・達成・編集。
// 2026-11-17 ユーザー要望: 目標は二個固定ではなく追加式にし、期日に達成/延期を選べるようにする。
// 2026-11-18 ユーザー要望「目標変えたら反映されない」対応: 名前自体を直接編集する手段が無く
// (追加・達成・目標日の延期しか無かった)、名前を直したい時に不便だったため、名前+目標日を
// まとめて編集できる編集画面に変更した。
function addCustomGoal(){
  openSheet(`
    <div class="sheet-head"><h2>${icon('plus',18)} 目標を追加</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <p class="muted" style="font-size:13px">試験・資格など、好きな目標をいくつでも追加できます。</p>
    <div class="field"><label>目標名</label><input type="text" id="acg-name" placeholder="例: TOEIC 900"></div>
    <div class="field"><label>目標日(任意)</label><input type="date" id="acg-date"></div>
    <button class="btn" onclick="saveNewCustomGoal()">追加する</button>
  `);
}
async function saveNewCustomGoal(){
  const name = document.getElementById('acg-name').value.trim();
  if(!name){ toast('目標名を入力してください'); return; }
  const date = document.getElementById('acg-date').value || null;
  const customGoals = [...(state.profile.customGoals||[]), {id: uid(), name, date}];
  state.profile.customGoals = customGoals;
  await storeMergeDoc('settings/profile', {customGoals});
  closeSheet(); renderAll(); toast('目標を追加しました');
}
async function markCustomGoalAchieved(id){
  const p = state.profile;
  const goal = (p.customGoals||[]).find(g=>g.id===id);
  if(!goal) return;
  const customGoals = (p.customGoals||[]).filter(g=>g.id!==id);
  const achievedGoals = [...(p.achievedGoals||[]), {id: uid(), kind:'custom', name: goal.name, detail: goal.date? `目標日 ${goal.date}` : '', achievedAt: TODAY_ISO()}];
  state.profile.customGoals = customGoals;
  state.profile.achievedGoals = achievedGoals;
  await storeMergeDoc('settings/profile', {customGoals, achievedGoals});
  renderAll(); toast('🎉 達成しました！おめでとうございます');
}
function promptEditCustomGoal(id){
  const goal = (state.profile.customGoals||[]).find(g=>g.id===id);
  if(!goal) return;
  openSheet(`
    <div class="sheet-head"><h2>✏️ 目標を編集</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="field"><label>目標名</label><input type="text" id="ecg-name" value="${goal.name}"></div>
    <div class="field"><label>目標日(任意)</label><input type="date" id="ecg-date" value="${goal.date||''}"></div>
    <button class="btn" onclick="saveEditCustomGoal('${id}')">保存する</button>
  `);
}
async function saveEditCustomGoal(id){
  const name = document.getElementById('ecg-name').value.trim();
  if(!name){ toast('目標名を入力してください'); return; }
  const date = document.getElementById('ecg-date').value || null;
  const customGoals = (state.profile.customGoals||[]).map(g=> g.id===id ? {...g, name, date} : g);
  state.profile.customGoals = customGoals;
  await storeMergeDoc('settings/profile', {customGoals});
  closeSheet(); renderAll(); toast('目標を更新しました');
}

/* =========================================================================
   SHEETS: generic open/close
   ========================================================================= */
// シート(モーダル)を開いている間、背面のホーム画面側がタッチで一緒にスクロールして
// しまう問題への対策。bodyをposition:fixedで固定し、閉じる時に元のスクロール位置へ
// 戻す(iOS Safariで背景スクロールを確実に止めるための定番パターン)。
let _bodyScrollLocked = false;
let _scrollLockY = 0;
function lockBodyScroll(){
  if(_bodyScrollLocked) return;
  _bodyScrollLocked = true;
  _scrollLockY = window.scrollY || document.documentElement.scrollTop || 0;
  document.body.style.position = 'fixed';
  document.body.style.top = (-_scrollLockY) + 'px';
  document.body.style.left = '0';
  document.body.style.right = '0';
  document.body.style.width = '100%';
}
function unlockBodyScroll(){
  if(!_bodyScrollLocked) return;
  _bodyScrollLocked = false;
  document.body.style.position = '';
  document.body.style.top = '';
  document.body.style.left = '';
  document.body.style.right = '';
  document.body.style.width = '';
  window.scrollTo(0, _scrollLockY);
}
function openSheet(html){
  document.getElementById('sheetBody').innerHTML = `<div class="sheet-handle"></div>${html}`;
  document.getElementById('sheetBackdrop').classList.add('active');
  lockBodyScroll();
}
// トレーニング入力中に(前回の記録を確認するため等で)シートを閉じても、入力済みの
// 種目・重量・回数・並び順が消えないよう下書きとして保持しておく。同じ日のうちに
// トレーニングを開き直すと続きから入力できる(2026-10-14 ユーザーの要望)。保存完了時は
// saveWorkout側で下書きを明示的に消してから閉じるので、ここでは保存前の「閉じる」
// だけを捕捉する。
// 注: input.value はDOMプロパティであり、innerHTMLの文字列には反映されないため、
// シートのHTMLをそのまま保存するだけでは入力値が復元できない。各セット行の値を
// 個別に読み取って構造化データとして保存する。
function closeSheet(){
  if(document.getElementById('workout-title')){
    window._workoutDraft = captureWorkoutDraft();
  }
  document.getElementById('sheetBackdrop').classList.remove('active');
  unlockBodyScroll();
}
function captureWorkoutDraft(){
  const blocks = [...document.querySelectorAll('#ex-blocks .exercise-block')].map(block=>{
    const isCustom = block.dataset.custom === '1';
    return {
      exKey: block.dataset.ex,
      isCustom,
      name: isCustom ? (block.querySelector('.ex-name-input')?.value || '') : undefined,
      sets: [...block.querySelectorAll('.set-row')].map(row=>({
        weight: row.querySelector('.w-input').value,
        reps: row.querySelector('.r-input').value
      }))
    };
  });
  return { date: TODAY_ISO(), group: window._workoutGroup, customBlocks: window._customBlocks, blocks };
}
// ドラフトの値・並び順を、renderWorkoutBlocks()で一度組み立て直した#ex-blocksの上に適用する。
function applyWorkoutDraftBlocks(draft){
  const container = document.getElementById('ex-blocks');
  if(!container) return;
  const findBlock = saved => saved.isCustom
    ? container.querySelector(`.exercise-block[data-custom="1"][data-ex="${saved.exKey}"]`)
    : container.querySelector(`.exercise-block[data-ex="${saved.exKey}"]:not([data-custom])`);
  const keep = new Set();
  draft.blocks.forEach(saved=>{
    const block = findBlock(saved);
    if(!block) return; // (例: 種目が自動非表示になった等で)もう存在しない場合はスキップ
    keep.add(block);
    const setsContainer = document.getElementById('sets-'+saved.exKey);
    if(setsContainer){ setsContainer.innerHTML=''; saved.sets.forEach(s=>addSetRow(saved.exKey, s.weight, s.reps)); }
    if(saved.isCustom){
      const nameInput = block.querySelector('.ex-name-input');
      if(nameInput) nameInput.value = saved.name || '';
    }
  });
  // 保存前に「今日は使わない」で外した固定種目は、復元後も非表示のままにする
  [...container.querySelectorAll('.exercise-block')].forEach(block=>{ if(!keep.has(block)) block.remove(); });
  if(!container.querySelector('.exercise-block')) container.innerHTML = EX_BLOCKS_EMPTY_HTML;
  // ドラッグで変更した並び順を復元
  draft.blocks.forEach(saved=>{ const block = findBlock(saved); if(block) container.appendChild(block); });
  renderSuggestionChips();
}

/* ---- STUDY TIMERS ---- */
function openStudyStartSheet(){
  const subjects = studySubjectStats().slice(0,8);
  openSheet(`
    <div class="sheet-head"><h2>${icon('book',18)} 勉強を開始</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="field"><label>科目</label>
      <div class="chip-row" id="subj-chips">${subjects.map(s=>`<span class="chip" data-s="${s}" onclick="selectSubjectChip(this)">${s}</span>`).join('')}</div>
      <input type="text" id="study-subject-input" placeholder="例: 英語、数学、資格勉強" style="margin-top:8px" value="${subjects[0]||''}">
    </div>
    <button class="btn study" onclick="startStudySession()">▶ 開始する</button>
  `);
}
function selectSubjectChip(el){
  document.querySelectorAll('#subj-chips .chip').forEach(c=>c.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('study-subject-input').value = el.dataset.s;
}
async function startStudySession(){
  const subject = (document.getElementById('study-subject-input').value||'').trim() || '勉強';
  const doc = {date:TODAY_ISO(), subject, startAt:new Date().toISOString(), endAt:null, durationSec:0, note:'', createdAt:Date.now()};
  const id = await storeAdd('studySessions', doc);
  localUpsert('studySessions', id, doc);
  closeSheet(); renderAll(); toast(`${subject} を開始しました`);
}
function openStudyStopSheet(){
  const s = activeSession('studySessions');
  if(!s){ toast('計測中の記録が見つかりません'); return; }
  const start = new Date(s.startAt), now = new Date();
  // time input(時:分のみ)は日付情報を持たないため、開始からどれだけ日をまたいでいるかを
  // 実際のタイムスタンプ(startAt〜今)から先に求めておき、プレビュー再計算のたびの基準にする。
  // これが無いと「終了時刻<=開始時刻なら+24時間」という単純な補正だけになり、
  // タイマーを1日以上つけっぱなしにした時に実際とかけ離れた時間(例: 24時間)が記録されてしまう。
  const realDayOffset = Math.max(0, Math.floor((now - start) / (24*3600*1000)));
  window._stopCtx = {col:'studySessions', id:s.id, dateIso:s.date, subjectFieldId:'stop-study-subject', realStartAt:s.startAt, realNowAt:now.toISOString(), realDayOffset};
  const longSessionHint = realDayOffset>0
    ? `<p class="muted" style="font-size:12px;margin:-6px 0 10px">⚠ 開始から${realDayOffset}日以上経過しています。時間を付けっぱなしにしていた場合は、実際に勉強していた時間になるよう開始・終了を修正してください。</p>`
    : '';
  openSheet(`
    <div class="sheet-head"><h2>${icon('book',18)} 勉強を終了</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="field"><label>科目</label><input type="text" id="stop-study-subject" value="${s.subject||''}"></div>
    ${longSessionHint}
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>開始</label><input type="time" id="stop-time-start" value="${hhmm(start)}"></div>
      <div class="field" style="flex:1"><label>終了</label><input type="time" id="stop-time-end" value="${hhmm(now)}"></div>
    </div>
    <div class="card" style="margin-bottom:14px"><div class="wk-stat-row" style="border:none;padding:0"><span>時間</span><span class="num" id="stop-dur-preview">-</span></div></div>
    <div class="field"><label>メモ (任意)</label><input type="text" id="stop-note" placeholder="任意"></div>
    <button class="btn study" onclick="saveStopSession()">保存する</button>
    <button class="btn ghost" style="margin-top:8px" onclick="discardSession('studySessions','${s.id}')">${icon('trash',14)} この記録を破棄</button>
  `);
  ['stop-time-start','stop-time-end'].forEach(id=>document.getElementById(id).addEventListener('input', updateStopPreview));
  updateStopPreview();
}
function updateStopPreview(){
  const ctx = window._stopCtx; if(!ctx) return;
  const startStr = document.getElementById('stop-time-start').value;
  const endStr = document.getElementById('stop-time-end').value;
  if(!startStr || !endStr) return;
  let startD = timeInputToDate(ctx.dateIso, startStr);
  let endD = timeInputToDate(ctx.dateIso, endStr);
  // 実際の経過日数(sheetを開いた時点でのstartAt〜現在時刻の差)を先に加味してから、
  // それでも終了<=開始になる場合だけさらに1日繰り上げる。こうすることで、
  // タイマーを24時間以上つけっぱなしにしていた場合に「+24時間」に固定されてしまうのを防ぐ。
  endD = new Date(endD.getTime() + (ctx.realDayOffset||0)*24*3600*1000);
  if(endD <= startD) endD = new Date(endD.getTime()+24*3600*1000);
  const durSec = Math.round((endD-startD)/1000);
  const el = document.getElementById('stop-dur-preview');
  if(el) el.textContent = fmtDurationShort(durSec);
  ctx.computedStartAt = startD.toISOString();
  ctx.computedEndAt = endD.toISOString();
  ctx.durationSec = durSec;
}
async function saveStopSession(){
  const ctx = window._stopCtx; if(!ctx) return;
  if(!ctx.durationSec || ctx.durationSec<=0){ toast('時間を確認してください'); return; }
  const note = document.getElementById('stop-note')?.value || '';
  const data = { endAt: ctx.computedEndAt, startAt: ctx.computedStartAt, durationSec: ctx.durationSec, note };
  if(ctx.subjectFieldId){
    const subjEl = document.getElementById(ctx.subjectFieldId);
    if(subjEl){ const subj = subjEl.value.trim(); if(subj) data.subject = subj; }
  }
  await storeUpdate(ctx.col, ctx.id, data);
  localUpsert(ctx.col, ctx.id, data);
  closeSheet(); renderAll();
  toast(`${ctx.col==='studySessions'?'勉強':'ジム滞在'} ${fmtDurationShort(ctx.durationSec)} を記録しました`);
}
async function discardSession(col, id){
  if(dbNs){ await dbNs.doc(col+'/'+id).delete(); }
  else { const arr = lsGetAll(col).filter(x=>x.id!==id); lsSaveAll(col, arr); }
  localDelete(col, id);
  closeSheet(); renderAll(); toast('記録を破棄しました');
}

/* ---- WORKOUT ---- */
function openWorkoutSheet(){
  // 前回の記録を確認するために一旦閉じてまた開いた場合、同じ日の下書きが残っていれば
  // それをそのまま復元する(入力し直しを防ぐ)。
  const draft = (window._workoutDraft && window._workoutDraft.date===TODAY_ISO()) ? window._workoutDraft : null;
  if(draft){
    window._workoutGroup = draft.group;
    window._customBlocks = draft.customBlocks;
  } else {
    const plan = computeTodayPlan();
    window._workoutGroup = plan.lifts.length ? plan.group : null;
    window._customBlocks = [];
  }
  const groupKeys = ['back','chest_heavy','chest_volume','legs','deadlift_day'];
  const chipsHtml = groupKeys.map(g=>`<span class="chip ${window._workoutGroup===g?'selected':''}" data-group="${g}" onclick="selectGroupChip(this)">${icon(GROUP_ICON_NAME[g]||'dumbbell',14)} ${GROUP_LABEL[g]}</span>`).join('');
  openSheet(`
    <div class="sheet-head"><h2 id="workout-title">${icon('dumbbell',18)} ${window._workoutGroup? GROUP_LABEL[window._workoutGroup] : 'トレーニング'}</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="field"><label>部位（違う部位で振替も可能）</label><div class="chip-row" id="group-chips">${chipsHtml}</div></div>
    <p class="faint" style="font-size:11px;margin:-4px 0 2px">${icon('dumbbell',11)} 種目の左のハンドルを長押しすると並び替えできます</p>
    <div id="ex-blocks"></div>
    <div id="ex-suggestions"></div>
    <button class="btn ghost small" type="button" onclick="addCustomExercise()">＋ 種目を追加</button>
    <button class="btn" style="margin-top:14px" onclick="saveWorkout()">保存する</button>
  `);
  renderWorkoutBlocks();
  if(draft) applyWorkoutDraftBlocks(draft);
}
function selectGroupChip(el){
  document.querySelectorAll('#group-chips .chip').forEach(c=>c.classList.remove('selected'));
  el.classList.add('selected');
  window._workoutGroup = el.dataset.group;
  document.getElementById('workout-title').innerHTML = icon(GROUP_ICON_NAME[window._workoutGroup]||'dumbbell',18)+' '+GROUP_LABEL[window._workoutGroup];
  renderWorkoutBlocks();
}
function currentGroupLifts(){
  const g = window._workoutGroup;
  if(!g) return [];
  // 今日のAIバッチ判断が今から記録する部位と一致する場合は、ホームと同じ提案値を使う（一貫性を保つ）
  const cached = todaysCachedCoachPlan();
  const cachedByName = {};
  if(cached && cached.group===g) (cached.lifts||[]).forEach(cl=>{ cachedByName[cl.name]=cl.suggestion; });
  const disabled = new Set(state.profile?.disabledExercises||[]);
  return (GROUP_LIFTS[g]||[]).filter(l=>!disabled.has(l.name)).map(l=>({...l, suggestion: cachedByName[l.name] || suggestSet(l)}));
}
function customBlockHtml(c){
  return `
    <div class="exercise-block" data-ex="${c.id}" data-custom="1">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">
        <div class="ex-drag-handle" title="長押しして並び替え" draggable="false" ondragstart="return false">${icon('grip',16)}</div>
        <input type="text" class="ex-name-input" data-id="${c.id}" placeholder="種目名を入力（例: デッドリフト）" value="${c.name||''}" style="margin-bottom:0;flex:1" onchange="onCustomExerciseNameChange('${c.id}')">
        <button class="rm-set" type="button" onclick="removeCustomBlock('${c.id}')" title="この種目を削除">✕</button>
      </div>
      <div id="sets-${c.id}"></div>
      <button class="btn ghost small" type="button" onclick="addSetRow('${c.id}', 20, 8)">＋ セット追加</button>
    </div>`;
}
const EX_BLOCKS_EMPTY_HTML = `<p class="muted" style="font-size:12.5px">上で部位を選ぶか、下の「種目を追加」から記録してください</p>`;
// フル再描画。部位を切り替えた時や最初にシートを開いた時だけ呼ぶこと。
// 既に入力済みの種目(重量・回数・追加セット)がある状態でこれを呼ぶと、その入力内容が
// 初期値にリセットされてしまうため、種目を1つ追加するだけの場合は addCustomExercise() が
// 個別にDOMを追加する（このフル再描画は呼ばない）。
function renderWorkoutBlocks(){
  const container = document.getElementById('ex-blocks');
  const lifts = currentGroupLifts();
  window._standardLifts = lifts;
  let html = lifts.map((l,li)=>`
    <div class="exercise-block" data-ex="${li}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div class="ex-drag-handle" title="長押しして並び替え" draggable="false" ondragstart="return false">${icon('grip',16)}</div>
        <div style="flex:1;min-width:0">
          <div class="ex-name">${l.name}</div>
          <div class="ex-hint">${l.suggestion.note}</div>
        </div>
        <button class="rm-set" type="button" onclick="skipFixedExercise(${li}, '${l.name}')" title="今日は使わない">✕</button>
      </div>
      <div id="sets-${li}"></div>
      <button class="btn ghost small" type="button" onclick="addSetRow(${li}, ${l.suggestion.weight}, ${l.suggestion.reps})">＋ セット追加</button>
    </div>`).join('');
  html += (window._customBlocks||[]).map(customBlockHtml).join('');
  container.innerHTML = html || EX_BLOCKS_EMPTY_HTML;
  lifts.forEach((l,li)=>{ for(let s=0;s<l.suggestion.sets;s++) addSetRow(li, l.suggestion.weight, l.suggestion.reps); });
  (window._customBlocks||[]).forEach(c=>{ for(let s=0;s<3;s++) addSetRow(c.id, c.weight||20, c.reps||8); });
  renderSuggestionChips();
  initExerciseDragReorder();
}
// 種目ブロックのハンドルを長押しするとドラッグで並び替えできるようにする(2026-10-14 ユーザーの要望)。
// data-ex属性(固定種目のインデックス/カスタム種目のid)は見た目の並びを変えても
// 書き換えないので、保存時(saveWorkout)のDOM検索はそのまま正しく動く。
function initExerciseDragReorder(){
  const container = document.getElementById('ex-blocks');
  if(!container || container._dragBound) return;
  container._dragBound = true;
  container.addEventListener('pointerdown', onExDragHandlePointerDown);
}
const EX_DRAG_HOLD_MS = 280;
// 長押し後、ブロックをposition:fixedで画面上の実座標に置いて指に追従させる
// (これをせずtransformだけで動かすと、ブラウザ標準のドラッグ(コピーのような
// 半透明ゴースト)と衝突して「コピーになる」ように見えてしまう)。
// 元の位置には高さだけ確保したプレースホルダーを差し込み、指の位置に応じて
// プレースホルダーを並べ替える。指を離した時にプレースホルダーの位置へ本体を戻す。
function onExDragHandlePointerDown(e){
  const handle = e.target.closest('.ex-drag-handle');
  const container = document.getElementById('ex-blocks');
  const block = handle && handle.closest('.exercise-block');
  if(!handle || !block || !container) return;
  e.preventDefault();
  const startY = e.clientY;
  let dragging = false;
  let placeholder = null, grabOffsetY = 0, blockHeight = 0;
  const holdTimer = setTimeout(()=>{
    dragging = true;
    const r = block.getBoundingClientRect();
    grabOffsetY = startY - r.top;
    blockHeight = r.height;
    placeholder = document.createElement('div');
    placeholder.className = 'exercise-block drag-placeholder';
    placeholder.style.height = blockHeight+'px';
    block.parentNode.insertBefore(placeholder, block);
    block.classList.add('dragging');
    block.style.position = 'fixed';
    block.style.left = r.left+'px';
    block.style.width = r.width+'px';
    block.style.top = (startY-grabOffsetY)+'px';
    block.style.margin = '0';
    block.style.pointerEvents = 'none';
    if(navigator.vibrate) navigator.vibrate(12);
  }, EX_DRAG_HOLD_MS);
  function onMove(ev){
    if(!dragging){
      if(Math.abs(ev.clientY - startY) > 12) clearTimeout(holdTimer); // 保持前に動いたら並び替えとはみなさない
      return;
    }
    ev.preventDefault();
    const top = ev.clientY - grabOffsetY;
    block.style.top = top+'px';
    const centerY = top + blockHeight/2;
    const siblings = [...container.querySelectorAll('.exercise-block')].filter(b=>b!==block && b!==placeholder);
    const target = siblings.find(b=>{
      const r = b.getBoundingClientRect();
      return centerY < r.top + r.height/2;
    });
    if(target) container.insertBefore(placeholder, target);
    else container.appendChild(placeholder);
  }
  function onUp(){
    clearTimeout(holdTimer);
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onUp);
    if(dragging){
      container.insertBefore(block, placeholder);
      placeholder.remove();
      block.classList.remove('dragging');
      block.style.position = '';
      block.style.left = '';
      block.style.top = '';
      block.style.width = '';
      block.style.margin = '';
      block.style.pointerEvents = '';
    }
  }
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onUp);
}
// 現在シートに表示されている種目名(固定+追加分)の集合。おすすめ種目の重複表示を避けるのに使う。
function namesAlreadyInSheet(){
  const names = new Set((window._standardLifts||[]).map(l=>l.name));
  (window._customBlocks||[]).forEach(c=>{
    const input = document.querySelector(`.ex-name-input[data-id="${c.id}"]`);
    const n = (input ? input.value : c.name || '').trim();
    if(n) names.add(n);
  });
  return names;
}
// 過去にこの部位(group)で記録したことがある種目名のうち、固定メニュー(GROUP_LIFTS)にも
// デフォルトのおすすめ(EXERCISE_SUGGESTIONS)にも無いもの(=「種目を追加」で手入力した種目)を集める。
// 記録した回数が多い順に並べる。一度でも記録した種目は、次回以降もおすすめ種目として
// 選べるようにする(2026-10-28 ユーザーの要望:「一回やったメニューは次追加できるように」)。
function loggedCustomExerciseNames(group){
  if(!group) return [];
  const fixedNames = new Set((GROUP_LIFTS[group]||[]).map(l=>l.name));
  const builtinSuggestions = new Set(EXERCISE_SUGGESTIONS[group]||[]);
  const freq = {};
  state.workouts.forEach(w=>{
    if(w.group!==group) return;
    (w.exercises||[]).forEach(e=>{
      if(!e.name || fixedNames.has(e.name) || builtinSuggestions.has(e.name)) return;
      freq[e.name] = (freq[e.name]||0)+1;
    });
  });
  return Object.entries(freq).sort((a,b)=>b[1]-a[1]).map(([name])=>name);
}
// トレーニングシートを開いた時だけ、部位に応じたおすすめ種目(固定メニューの代替・これまでに
// 自分で追加して記録したことがある種目)をチップで表示する。すでにシートに追加済みの種目は
// 候補から外す。ホーム画面には出さない。
function renderSuggestionChips(){
  const el = document.getElementById('ex-suggestions');
  if(!el) return;
  const g = window._workoutGroup;
  const builtin = (g && EXERCISE_SUGGESTIONS[g]) || [];
  const logged = loggedCustomExerciseNames(g);
  const suggestions = [...builtin, ...logged.filter(n=>!builtin.includes(n))];
  const already = namesAlreadyInSheet();
  const remaining = suggestions.filter(n=>!already.has(n));
  if(!remaining.length){ el.innerHTML = ''; return; }
  el.innerHTML = `<div class="faint" style="font-size:11px;margin:10px 2px 6px">${icon('bulb',12)} おすすめの種目</div>
    <div class="chip-row">${remaining.map(n=>`<span class="chip" onclick="addSuggestedExercise('${escJs(n)}')">＋ ${n}</span>`).join('')}</div>`;
}
// おすすめチップから種目を追加。手入力の追加と同じ仕組み(カスタムブロック)を使うので、
// 後から名前を変えたり削除したりもできる。重量・回数は前回その種目を実際に記録した
// トップセット(前回と同じ重量・回数)を初期値にする。記録が無ければ初回の目安重量
// (STARTER_WEIGHT、無ければ20kg)×8回にフォールバックする(2026-10-28 ユーザーの要望)。
function addSuggestedExercise(name){
  window._customBlocks = window._customBlocks || [];
  const c = {id: 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), name};
  window._customBlocks.push(c);
  const container = document.getElementById('ex-blocks');
  if(container){
    if(!container.querySelector('.exercise-block')) container.innerHTML = '';
    container.insertAdjacentHTML('beforeend', customBlockHtml(c));
  }
  const hist = lastSessionsFor(name, 1);
  const top = hist.length ? topSetOf(hist[0].sets) : null;
  const w = top ? top.weight : (STARTER_WEIGHT[name]||20);
  const r = top ? top.reps : 8;
  for(let s=0;s<3;s++) addSetRow(c.id, w, r);
  renderSuggestionChips();
}
// 種目を1つ追加するだけなので、他の種目の入力(重量・回数・セット)を消さないよう
// DOMに1ブロック分だけ追加する（renderWorkoutBlocks()のようなフル再描画はしない）。
// 名前はまだ空なので、ここでは初期値(20kg×8回)のまま追加する。名前を入力した時点で
// onCustomExerciseNameChange()が過去の記録を調べて前回の重量・回数に差し替える。
function addCustomExercise(){
  window._customBlocks = window._customBlocks || [];
  const c = {id: 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)};
  window._customBlocks.push(c);
  const container = document.getElementById('ex-blocks');
  if(container){
    if(!container.querySelector('.exercise-block')) container.innerHTML = '';
    container.insertAdjacentHTML('beforeend', customBlockHtml(c));
  }
  for(let s=0;s<3;s++) addSetRow(c.id, 20, 8);
}
// カスタム種目の名前欄で入力を確定した時(フォーカスを外した時)、同じ名前の記録が過去に
// あれば、前回の実測トップセット(重量・回数)をそのままセット行に反映する
// (2026-10-28 ユーザーの要望:「ジムのメニュー追加を押したら前回の重さと回数でなるように」)。
// まだ一度も記録が無い種目名なら、追加時のデフォルト(20kg×8回)のままにして何もしない。
function onCustomExerciseNameChange(id){
  const input = document.querySelector(`.ex-name-input[data-id="${id}"]`);
  const name = input ? input.value.trim() : '';
  if(!name) return;
  const hist = lastSessionsFor(name, 1);
  if(hist.length){
    const top = topSetOf(hist[0].sets);
    const rowsContainer = document.getElementById('sets-'+id);
    if(rowsContainer){
      [...rowsContainer.querySelectorAll('.set-row')].forEach(row=>{
        row.querySelector('.w-input').value = top.weight;
        row.querySelector('.r-input').value = top.reps;
      });
    }
  }
  renderSuggestionChips(); // 記録のある種目だと分かった場合、おすすめチップの重複表示を更新する
}
function removeCustomBlock(id){
  window._customBlocks = (window._customBlocks||[]).filter(c=>c.id!==id);
  const el = document.querySelector(`.exercise-block[data-ex="${id}"][data-custom="1"]`);
  if(el) el.remove();
  const container = document.getElementById('ex-blocks');
  if(container && !container.querySelector('.exercise-block')) container.innerHTML = EX_BLOCKS_EMPTY_HTML;
  renderSuggestionChips();
}
// 固定種目を「今日は使わない」として今回のシートから外す。同じ種目を連続で
// (THRESHOLD回)スキップし続けると、使えない種目と判断して今後のメニューから自動で外す
// (2026-10-03 ユーザーの要望。設定画面の「種目の管理」からいつでも復活できる)。
const EXERCISE_DISABLE_THRESHOLD = 3;
async function skipFixedExercise(li, name){
  const el = document.querySelector(`.exercise-block[data-ex="${li}"]`);
  if(el) el.remove();
  const container = document.getElementById('ex-blocks');
  if(container && !container.querySelector('.exercise-block')) container.innerHTML = EX_BLOCKS_EMPTY_HTML;
  await recordExerciseSkip(name);
  renderSuggestionChips();
}
async function recordExerciseSkip(name){
  const streak = {...(state.profile.exerciseSkipStreak||{})};
  streak[name] = (streak[name]||0) + 1;
  state.profile.exerciseSkipStreak = streak;
  if(streak[name] >= EXERCISE_DISABLE_THRESHOLD){
    const disabled = [...(state.profile.disabledExercises||[])];
    if(!disabled.includes(name)){
      disabled.push(name);
      state.profile.disabledExercises = disabled;
      await storeMergeDoc('settings/profile', {exerciseSkipStreak:streak, disabledExercises:disabled});
      toast(`「${name}」を${EXERCISE_DISABLE_THRESHOLD}回連続でスキップしたため、今後のメニューから外しました(設定から戻せます)`);
      return;
    }
  }
  await storeMergeDoc('settings/profile', {exerciseSkipStreak:streak});
}
async function restoreDisabledExercise(name){
  const disabled = (state.profile.disabledExercises||[]).filter(n=>n!==name);
  const streak = {...(state.profile.exerciseSkipStreak||{})};
  delete streak[name];
  state.profile.disabledExercises = disabled;
  state.profile.exerciseSkipStreak = streak;
  await storeMergeDoc('settings/profile', {disabledExercises:disabled, exerciseSkipStreak:streak});
  toast(`「${name}」を元に戻しました`);
  openSettings();
}
function addSetRow(containerKey, weight, reps){
  const container = document.getElementById('sets-'+containerKey);
  if(!container) return;
  const w = weight!==undefined? weight : 20;
  const r = reps!==undefined? reps : 8;
  const idx = container.children.length+1;
  const row = document.createElement('div');
  row.className = 'set-row';
  row.innerHTML = `
    <span class="idx">${idx}</span>
    <div class="stepper"><button onclick="stepVal(this,-2.5)" type="button">−</button><input type="number" class="w-input" step="0.5" value="${w}"><button onclick="stepVal(this,2.5)" type="button">+</button></div>
    <div class="stepper"><button onclick="stepVal(this,-1)" type="button">−</button><input type="number" class="r-input" step="1" value="${r}"><button onclick="stepVal(this,1)" type="button">+</button></div>
    <button class="rm-set" onclick="this.closest('.set-row').remove()">✕</button>`;
  container.appendChild(row);
}
function stepVal(btn, delta){
  const input = btn.parentElement.querySelector('input');
  let v = parseFloat(input.value)||0; v = Math.max(0, round1(v+delta)); input.value = v;
}
async function saveWorkout(){
  const group = window._workoutGroup || 'custom';
  const exercises = [];
  (window._standardLifts||[]).forEach((l,li)=>{
    const rows = [...document.querySelectorAll(`.exercise-block[data-ex="${li}"] .set-row`)];
    const sets = rows.map(r=>({ weight: parseFloat(r.querySelector('.w-input').value)||0, reps: parseInt(r.querySelector('.r-input').value)||0 })).filter(s=>s.weight>0 && s.reps>0);
    if(sets.length) exercises.push({ name: l.name, targetReps: l.targetReps, sets });
  });
  (window._customBlocks||[]).forEach(c=>{
    const nameInput = document.querySelector(`.ex-name-input[data-id="${c.id}"]`);
    const name = nameInput ? nameInput.value.trim() : '';
    if(!name) return;
    const rows = [...document.querySelectorAll(`.exercise-block[data-ex="${c.id}"] .set-row`)];
    const sets = rows.map(r=>({ weight: parseFloat(r.querySelector('.w-input').value)||0, reps: parseInt(r.querySelector('.r-input').value)||0 })).filter(s=>s.weight>0 && s.reps>0);
    if(sets.length) exercises.push({ name, sets });
  });
  if(!exercises.length){ toast('種目とセットを入力してください'); return; }
  // 実際に行った種目は「使えない種目」の連続スキップ扱いから外す(1回でも使えばカウントをリセット)
  const streak = {...(state.profile.exerciseSkipStreak||{})};
  let streakChanged = false;
  exercises.forEach(e=>{ if(streak[e.name]){ delete streak[e.name]; streakChanged = true; } });
  if(streakChanged){
    state.profile.exerciseSkipStreak = streak;
    await storeMergeDoc('settings/profile', {exerciseSkipStreak:streak});
  }
  const prevPRs = aggregateExercisePRs();
  const doc = { date: TODAY_ISO(), group, label: GROUP_LABEL[group]||'トレーニング', exercises, createdAt: Date.now() };
  const wid = await storeAdd('workouts', doc);
  localUpsert('workouts', wid, doc);
  const newPRs = aggregateExercisePRs();
  const prUps = Object.keys(newPRs).filter(n=> !prevPRs[n] || newPRs[n].weight > prevPRs[n].weight);
  // 保存できたので下書きは消す(closeSheet()は下書きを残す動作のため、ここでは直接閉じる)
  window._workoutDraft = null;
  document.getElementById('sheetBackdrop').classList.remove('active');
  unlockBodyScroll();
  renderAll();
  if(prUps.length){ toast(`PR更新！ ${prUps[0]} ${newPRs[prUps[0]].weight}kg`); }
  else toast('トレーニングを記録しました');
}

/* ---- WHEEL PICKER (共通) ----
   数値を直接キーボードで打つのではなく、iPhoneの時刻設定のように縦にスクロールして
   選ぶ「ドラム式」の入力。体重・ラン(距離・タイム)の入力で使う(2026-10-21 ユーザーの要望)。
   CSSのscroll-snapでネイティブのフリック/慣性スクロールに任せ、中央に来た値を
   現在値として読み取る。 ---- */
const WHEEL_ITEM_H = 40;
function wheelColHtml(id, values){
  return `<div class="wheel-col" id="${id}">${values.map(v=>`<div class="wheel-item" data-v="${v}">${v}</div>`).join('')}</div>`;
}
function wheelRange(start, end, step){
  const out = []; const n = Math.round((end-start)/step);
  for(let i=0;i<=n;i++) out.push(round1(start + i*step));
  return out;
}
function initWheel(id, initialValue){
  const el = document.getElementById(id);
  if(!el) return;
  const items = [...el.children];
  let idx = items.findIndex(it=>parseFloat(it.dataset.v)===parseFloat(initialValue));
  if(idx<0) idx = 0;
  el.scrollTop = idx*WHEEL_ITEM_H;
  updateWheelActive(el);
  let raf = null;
  el.addEventListener('scroll', ()=>{
    if(raf) return;
    raf = requestAnimationFrame(()=>{ updateWheelActive(el); raf=null; });
  }, {passive:true});
}
function updateWheelActive(el){
  const idx = Math.round(el.scrollTop / WHEEL_ITEM_H);
  [...el.children].forEach((it,i)=> it.classList.toggle('active', i===idx));
}
// スクロールの慣性(スナップ)が収まりきる前に読むと1つずれることがあるため、
// 保存ボタン押下時は最寄りの値にスナップさせてから読む。
function wheelValue(id){
  const el = document.getElementById(id);
  if(!el) return null;
  const idx = Math.max(0, Math.min(Math.round(el.scrollTop / WHEEL_ITEM_H), el.children.length-1));
  const it = el.children[idx];
  return it ? parseFloat(it.dataset.v) : null;
}
function setWheelValue(id, value){
  const el = document.getElementById(id);
  if(!el) return;
  const items = [...el.children];
  let idx = items.findIndex(it=>parseFloat(it.dataset.v)===parseFloat(value));
  if(idx<0) return;
  const top = idx*WHEEL_ITEM_H;
  if(typeof el.scrollTo==='function'){ el.scrollTo({top, behavior:'smooth'}); }
  else { el.scrollTop = top; }
  updateWheelActive(el);
}

/* ---- RUN ---- */
const KM_INT_VALUES = wheelRange(0,42,1);
const KM_DEC_VALUES = wheelRange(0,9,1);
const RUN_MIN_VALUES = wheelRange(0,240,1);
const RUN_SEC_VALUES = wheelRange(0,59,1);
// よく使うペースをワンタップで選べるショートカット(2026-10-28 ユーザーの要望。
// 5:00/kmはインターバル走、5:40・6:00/kmはZone 2のイージーラン目安でよく使うとのこと)。
const PRESET_PACES_SEC = [300, 340, SUB4_PACE_SEC, 360]; // 5:00, 5:40, 5:41(サブ4), 6:00 /km
const PACE_CHIP_LABELS = {[SUB4_PACE_SEC]: 'サブ4'}; // 紛らわしい5:40/5:41を区別するための注記
function paceLabel(sec){ return `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`; }
function splitKmParts(km){
  const r = Math.round((km||0)*10)/10;
  const intPart = Math.floor(r);
  const decPart = Math.round((r-intPart)*10);
  return {intPart, decPart: decPart>9?9:decPart};
}
function openRunSheet(){
  const plan = computeTodayPlan();
  const presetKms = [2,3,5,8,10,12,15,18,20,21.1,42.2];
  const initKm = splitKmParts(plan.runTarget||0);
  openSheet(`
    <div class="sheet-head"><h2>${icon('run',18)} ランニング</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="field"><label>距離 (km)</label>
      <div class="chip-row" id="km-chips">${presetKms.map(k=>`<span class="chip" data-km="${k}" onclick="selectKmChip(this)">${k}</span>`).join('')}</div>
      <div class="wheel-group" style="margin-top:8px">
        <div class="wheel-center-line"></div>
        <div class="wheel-fade-top"></div>
        <div class="wheel-fade-bottom"></div>
        ${wheelColHtml('run-km-int', KM_INT_VALUES)}
        <div class="wheel-sep">.</div>
        ${wheelColHtml('run-km-dec', KM_DEC_VALUES)}
        <div class="wheel-unit">km</div>
      </div>
    </div>
    <div class="field"><label>タイム</label>
      <p class="faint" style="font-size:11px;margin:-2px 0 8px">ペースから計算 <span class="faint" style="font-size:10.5px">(先に距離を選んでください)</span></p>
      <div class="chip-row" id="pace-chips" style="margin-bottom:10px">${PRESET_PACES_SEC.map(s=>`<span class="chip" data-pace="${s}" onclick="selectPaceChip(this)">${paceLabel(s)}/km${PACE_CHIP_LABELS[s]?` (${PACE_CHIP_LABELS[s]})`:''}</span>`).join('')}</div>
      <div class="wheel-group">
        <div class="wheel-center-line"></div>
        <div class="wheel-fade-top"></div>
        <div class="wheel-fade-bottom"></div>
        ${wheelColHtml('run-min', RUN_MIN_VALUES)}
        <div class="wheel-unit">分</div>
        ${wheelColHtml('run-sec', RUN_SEC_VALUES)}
        <div class="wheel-unit">秒</div>
      </div>
    </div>
    <div class="field"><label>平均心拍数(bpm) <span class="faint" style="font-weight:400">任意</span></label><input type="number" id="run-hr" placeholder="例: 145" oninput="updateRunPreview()"></div>
    <div class="card" id="run-preview" style="display:none;margin-bottom:14px">
      <div class="wk-stat-row"><span>ペース</span><span class="num" id="rp-pace">-</span></div>
      <div class="wk-stat-row"><span>速度</span><span class="num" id="rp-speed">-</span></div>
      <div class="wk-stat-row"><span>消費カロリー(概算)</span><span class="num" id="rp-cal">-</span></div>
      <div class="wk-stat-row" id="rp-zone-row" style="display:none"><span>${icon('flame',13)} 心拍ゾーン</span><span class="num" id="rp-zone">-</span></div>
    </div>
    <button class="btn run" onclick="saveRun()">保存する</button>
  `);
  initWheel('run-km-int', initKm.intPart);
  initWheel('run-km-dec', initKm.decPart);
  initWheel('run-min', 0);
  initWheel('run-sec', 0);
  ['run-km-int','run-km-dec','run-min','run-sec'].forEach(id=>document.getElementById(id).addEventListener('scroll', updateRunPreview, {passive:true}));
  updateRunPreview();
}
function selectKmChip(el){
  document.querySelectorAll('#km-chips .chip').forEach(c=>c.classList.remove('selected','run'));
  el.classList.add('selected','run');
  const parts = splitKmParts(parseFloat(el.dataset.km));
  setWheelValue('run-km-int', parts.intPart);
  setWheelValue('run-km-dec', parts.decPart);
  // 距離が変わると、既に選んでいたペースショートカットとタイムが噛み合わなくなるため選択解除する
  document.querySelectorAll('#pace-chips .chip').forEach(c=>c.classList.remove('selected','run'));
  setTimeout(updateRunPreview, 260); // smooth scrollのアニメーション分待ってから読む
}
// ペースのショートカット(5:00/km等)をタップすると、今選んでいる距離から
// タイム(分・秒)を自動計算してホイールにセットする。
function selectPaceChip(el){
  const km = currentRunKm();
  if(!km){ toast('先に距離を選んでください'); return; }
  document.querySelectorAll('#pace-chips .chip').forEach(c=>c.classList.remove('selected','run'));
  el.classList.add('selected','run');
  const secPerKm = parseFloat(el.dataset.pace);
  const totalSec = Math.round(secPerKm * km);
  const mm = Math.min(Math.floor(totalSec/60), 240);
  const ss = totalSec - Math.floor(totalSec/60)*60;
  setWheelValue('run-min', mm);
  setWheelValue('run-sec', ss);
  setTimeout(updateRunPreview, 260);
}
function currentRunKm(){
  const i = wheelValue('run-km-int'); const d = wheelValue('run-km-dec');
  if(i==null || d==null) return 0;
  return round1(i + d/10);
}
function currentRunSec(){
  const min = wheelValue('run-min')||0; const sec = wheelValue('run-sec')||0;
  return min*60+sec;
}
function updateRunPreview(){
  const km = currentRunKm();
  const t = currentRunSec();
  const hr = parseFloat(document.getElementById('run-hr')?.value)||0;
  const box = document.getElementById('run-preview');
  if(km>0 && t>0){
    box.style.display='block';
    document.getElementById('rp-pace').textContent = paceStr(km,t);
    document.getElementById('rp-speed').textContent = speedKmh(km,t)+' km/h';
    document.getElementById('rp-cal').textContent = runCalories(km, latestWeight())+' kcal';
    const zoneRow = document.getElementById('rp-zone-row');
    if(hr>0){
      const z = hrZoneForBpm(hr);
      zoneRow.style.display='flex';
      document.getElementById('rp-zone').textContent = z ? `${z.label} (${hr}bpm)` : `Zone未満 (${hr}bpm)`;
    } else { zoneRow.style.display='none'; }
  } else box.style.display='none';
}
async function saveRun(){
  const km = currentRunKm();
  const t = currentRunSec();
  const hr = parseFloat(document.getElementById('run-hr')?.value)||null;
  if(!km || !t){ toast('距離とタイムを入力してください'); return; }
  const prevRP = aggregateRunPRs();
  const runDoc = { date: TODAY_ISO(), distanceKm: km, timeSec: t, avgHrBpm: hr, createdAt: Date.now() };
  const rid = await storeAdd('runs', runDoc);
  localUpsert('runs', rid, runDoc);
  const newRP = aggregateRunPRs();
  closeSheet(); renderAll();
  if(newRP.longest.km > prevRP.longest.km) toast(`PR更新！ 最長距離 ${round1(newRP.longest.km)}km`);
  else toast('ランを記録しました');
}

/* ---- MEAL ---- */
function openMealSheet(){
  openSheet(`
    <div class="sheet-head"><h2>${icon('fork',18)} 食事を記録</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="tag-toggle" style="margin-bottom:14px">
      <button id="mode-search" class="active" onclick="setMealMode('search')">${icon('search',13)}検索</button>
      <button id="mode-eatout" onclick="setMealMode('eatout')">${icon('fork',13)}外食・その他</button>
    </div>
    <div id="meal-search">
      <div id="food-search-box"></div>
    </div>
    <div id="meal-eatout" class="hidden">
      <div class="field"><label>食べたものを自由に入力</label>
        <textarea id="eatout-text" placeholder="例: 焼肉屋でカルビ・タン・白米・キムチ&#10;から揚げ定食(ご飯普通盛り)"></textarea>
      </div>
      <p class="faint" style="font-size:11px;margin-top:-8px">外食やパッケージのない料理など、正確なカロリーが分からない時に。AIにおおよそのカロリー・PFCを概算してもらえます(あくまで目安です)。</p>
      <button class="btn secondary" id="eatout-estimate-btn" onclick="estimateEatoutMeal()">${icon('brain',14)} AIに概算してもらう</button>
      <button class="btn ghost" onclick="addEatoutPlain()">概算なしでそのまま記録</button>
      <div id="eatout-status" class="faint" style="font-size:12px;margin-top:6px"></div>
    </div>
    <div id="meal-preview"></div>
    <button class="btn" onclick="saveMeal()" style="margin-top:14px">保存する</button>
  `);
  window._mealItems = [];
  renderFoodSearchTab();
}
function setMealMode(mode){
  document.getElementById('mode-search').classList.toggle('active', mode==='search');
  document.getElementById('mode-eatout').classList.toggle('active', mode==='eatout');
  document.getElementById('meal-search').classList.toggle('hidden', mode!=='search');
  document.getElementById('meal-eatout').classList.toggle('hidden', mode!=='eatout');
}
// 元は「材料名を直接入力」用だったが、商品パッケージのPFC手打ち登録(2026-10-27
// 利用実績なしのため廃止)からも使われていた名残りの汎用関数。今日のメニューで
// 材料を追加する画面(openMealOptionSheet)から今も使われているため残す。
function addManualMealItem(){
  const name = document.getElementById('mm-name').value.trim();
  if(!name) return;
  const kcal = parseFloat(document.getElementById('mm-kcal').value)||0;
  const p = parseFloat(document.getElementById('mm-p').value)||0;
  const f = parseFloat(document.getElementById('mm-f').value)||0;
  const c = parseFloat(document.getElementById('mm-c').value)||0;
  window._mealItems = (window._mealItems||[]).concat([{name, weightG:null, kcal, protein:p, fat:f, carb:c, unmatched:false}]);
  document.getElementById('mm-name').value=''; document.getElementById('mm-kcal').value='';
  document.getElementById('mm-p').value=''; document.getElementById('mm-f').value=''; document.getElementById('mm-c').value='';
  renderMealPreview();
}
function renderMealPreview(){
  const items = window._mealItems||[];
  const box = document.getElementById('meal-preview');
  if(!items.length){ box.innerHTML=''; return; }
  const totals = items.reduce((a,it)=>({kcal:a.kcal+it.kcal,protein:a.protein+it.protein,fat:a.fat+it.fat,carb:a.carb+it.carb}),{kcal:0,protein:0,fat:0,carb:0});
  box.innerHTML = `<div class="card" style="margin-top:12px">` + items.map((it,i)=>{
    const badge = it.estimated ? ' (概算)' : (it.unmatched ? ' (未登録)' : '');
    const noteLine = it.estimated && it.note ? `<div class="pi-macro" style="margin-top:1px">${it.note}</div>` : '';
    return `
    <div class="preview-item">
      <div><div class="pi-name">${it.name}${badge}</div><div class="pi-macro">${it.kcal}kcal · P${it.protein}g F${it.fat}g C${it.carb}g</div>${noteLine}</div>
      <button class="rm-set" onclick="removeMealItem(${i})">✕</button>
    </div>`;
  }).join('') + `
    <div class="preview-item" style="border-top:2px solid var(--border)">
      <div class="pi-name">合計</div>
      <div class="pi-macro" style="font-size:12.5px;color:var(--text)">${Math.round(totals.kcal)}kcal ・ P${round1(totals.protein)}g F${round1(totals.fat)}g C${round1(totals.carb)}g</div>
    </div>` + `</div>`;
}
async function estimateEatoutMeal(){
  const text = document.getElementById('eatout-text').value.trim();
  if(!text){ toast('食べたものを入力してください'); return; }
  const btn = document.getElementById('eatout-estimate-btn');
  const statusEl = document.getElementById('eatout-status');
  let sample = null;
  try{ if(window.claude && window.claude.use) sample = await window.claude.use('sample'); }catch(e){ sample = null; }
  if(!sample){
    statusEl.textContent = 'この環境ではAI概算が使えません。「概算なしでそのまま記録」をお使いください。';
    return;
  }
  btn.disabled = true;
  statusEl.textContent = '考え中...(5〜60秒ほどかかります)';
  try{
    const prompt = `以下は、あるユーザーが今しがた食べた料理の自由記述です。日本の一般的な外食・家庭料理の常識的な一人前のポーションを仮定して、おおよそのカロリーとPFC(たんぱく質/脂質/炭水化物)を概算してください。複数の料理が書かれている場合は合計値にしてください。数値が分からない場合でも、一般的な目安として最も妥当と思われる推定値を必ず出してください。

料理の内容:
"""
${text}
"""

以下のJSON形式でのみ回答してください(説明文などは不要です):
{"kcal": <数値、合計kcal>, "protein": <数値、g>, "fat": <数値、g>, "carb": <数値、g>, "note": "<30字程度の日本語で、想定したポーション量など概算の前提を一言>"}`;
    const data = await sample.json(prompt, {modelTier:'quick', cache:false});
    const kcal = Math.round(Number(data.kcal)||0);
    const protein = round1(Number(data.protein)||0);
    const fat = round1(Number(data.fat)||0);
    const carb = round1(Number(data.carb)||0);
    const note = typeof data.note==='string' ? data.note : '';
    const displayName = text.replace(/\n+/g,' / ').slice(0,60);
    window._mealItems = (window._mealItems||[]).concat([{name:displayName, weightG:null, kcal, protein, fat, carb, unmatched:false, estimated:true, note}]);
    document.getElementById('eatout-text').value = '';
    statusEl.textContent = '';
    renderMealPreview();
  }catch(e){
    if(e.code==='not_granted'){ statusEl.textContent = 'AI概算の利用が許可されていません。「概算なしでそのまま記録」をお使いください。'; }
    else if(e.code==='rate_limited'){ statusEl.textContent = '少し混み合っています。時間をおいて試すか、「概算なしでそのまま記録」をお使いください。'; }
    else { statusEl.textContent = '概算に失敗しました。もう一度試すか、「概算なしでそのまま記録」をお使いください。'; }
  } finally {
    btn.disabled = false;
  }
}
function addEatoutPlain(){
  const text = document.getElementById('eatout-text').value.trim();
  if(!text){ toast('食べたものを入力してください'); return; }
  const displayName = text.replace(/\n+/g,' / ').slice(0,60);
  window._mealItems = (window._mealItems||[]).concat([{name:displayName, weightG:null, kcal:0, protein:0, fat:0, carb:0, unmatched:true, estimated:false}]);
  document.getElementById('eatout-text').value = '';
  document.getElementById('eatout-status').textContent = '';
  renderMealPreview();
}
function removeMealItem(i){ window._mealItems.splice(i,1); renderMealPreview(); }
async function saveMeal(){
  const items = window._mealItems||[];
  if(!items.length){ toast('食品を追加してください'); return; }
  const totals = items.reduce((a,it)=>({kcal:a.kcal+it.kcal,protein:a.protein+it.protein,fat:a.fat+it.fat,carb:a.carb+it.carb}),{kcal:0,protein:0,fat:0,carb:0});
  const timeEl = document.getElementById('mo-time');
  const time = timeEl ? (timeEl.value || new Date().toTimeString().slice(0,5)) : new Date().toTimeString().slice(0,5);
  const mealDoc = { date: TODAY_ISO(), time, items, ...totals, createdAt: Date.now() };
  const id = await storeAdd('meals', mealDoc);
  localUpsert('meals', id, mealDoc);
  closeSheet(); renderAll(); toast('食事を記録しました');
}

/* ---- DISH PRESETS(よく作る料理をまとめて登録し、次回からワンタップで記録) ---- */
function openDishSheet(){
  const presets = state.dishPresets;
  openSheet(`
    <div class="sheet-head"><h2>${icon('notepad',18)} 料理を登録</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    ${presets.length? `<div class="section-title" style="margin-top:0">登録済みの料理</div>` + presets.map(p=>`
      <div class="preview-item">
        <div><div class="pi-name">${p.name}</div><div class="pi-macro">${p.kcal}kcal ・ P${p.protein}g F${p.fat}g C${p.carb}g</div></div>
        <div style="display:flex;gap:6px">
          <button class="btn small secondary" onclick="logDishPreset('${p.id}')">＋記録</button>
          <button class="rm-set" onclick="deleteDishPreset('${p.id}')">✕</button>
        </div>
      </div>`).join('') : `<p class="muted" style="font-size:13px">まだ登録がありません。よく作る料理を登録しておくと、次からワンタップで記録できます。</p>`}
    <div class="section-title" style="margin:16px 2px 8px">新しい料理を登録</div>
    <div class="field"><label>材料と重量(1行に1つ)</label>
      <textarea id="dish-text" placeholder="ブロッコリー 100g&#10;白米 150g"></textarea>
    </div>
    <p class="faint" style="font-size:11px;margin-top:-8px">文部科学省の食品成分データベースで自動計算します。「生」「ゆで」などで数値が変わるため、プレビューで確認してください。</p>
    <button class="btn secondary" onclick="parseDishPreview()">材料から計算する</button>
    <div id="dish-preview"></div>
    <div class="field" style="margin-top:12px"><label>料理名</label><input type="text" id="dish-name" placeholder="例: ブロッコリーご飯"></div>
    <button class="btn" onclick="saveDishPreset()">この料理を登録する</button>
  `);
  window._dishItems = [];
}
function parseDishPreview(){
  const textEl = document.getElementById('dish-text');
  const items = textEl.value.split('\n').map(parseMealLine).filter(Boolean);
  window._dishItems = (window._dishItems||[]).concat(items);
  textEl.value = '';
  renderDishPreview();
}
function removeDishItem(i){ window._dishItems.splice(i,1); renderDishPreview(); }
function renderDishPreview(){
  const items = window._dishItems||[];
  const box = document.getElementById('dish-preview');
  if(!box) return;
  if(!items.length){ box.innerHTML=''; return; }
  const totals = items.reduce((a,it)=>({kcal:a.kcal+it.kcal,protein:a.protein+it.protein,fat:a.fat+it.fat,carb:a.carb+it.carb}),{kcal:0,protein:0,fat:0,carb:0});
  box.innerHTML = `<div class="card" style="margin-top:12px">` + items.map((it,i)=>{
    const badge = it.unmatched ? ' (未登録)' : '';
    return `
    <div class="preview-item">
      <div><div class="pi-name">${it.name}${badge}</div><div class="pi-macro">${it.kcal}kcal · P${it.protein}g F${it.fat}g C${it.carb}g</div></div>
      <button class="rm-set" onclick="removeDishItem(${i})">✕</button>
    </div>`;
  }).join('') + `
    <div class="preview-item" style="border-top:2px solid var(--border)">
      <div class="pi-name">合計</div>
      <div class="pi-macro" style="font-size:12.5px;color:var(--text)">${Math.round(totals.kcal)}kcal ・ P${round1(totals.protein)}g F${round1(totals.fat)}g C${round1(totals.carb)}g</div>
    </div>` + `</div>`;
}
async function saveDishPreset(){
  const name = document.getElementById('dish-name').value.trim();
  if(!name){ toast('料理名を入力してください'); return; }
  const items = window._dishItems||[];
  if(!items.length){ toast('材料を入力して「材料から計算する」を押してください'); return; }
  const totals = items.reduce((a,it)=>({kcal:a.kcal+it.kcal,protein:a.protein+it.protein,fat:a.fat+it.fat,carb:a.carb+it.carb}),{kcal:0,protein:0,fat:0,carb:0});
  const presetDoc = { name, items, kcal:Math.round(totals.kcal), protein:round1(totals.protein), fat:round1(totals.fat), carb:round1(totals.carb) };
  const pid = await storeAdd('dishPresets', presetDoc);
  localUpsert('dishPresets', pid, presetDoc);
  openDishSheet(); toast(`${name} を登録しました`);
}
async function logDishPreset(presetId){
  const preset = state.dishPresets.find(p=>p.id===presetId);
  if(!preset) return;
  const items = (preset.items && preset.items.length) ? preset.items : [{name:preset.name, weightG:null, kcal:preset.kcal, protein:preset.protein, fat:preset.fat, carb:preset.carb, unmatched:false}];
  const mealDoc = { date: TODAY_ISO(), time: new Date().toTimeString().slice(0,5), items, kcal:preset.kcal, protein:preset.protein, fat:preset.fat, carb:preset.carb, createdAt: Date.now() };
  const id = await storeAdd('meals', mealDoc);
  localUpsert('meals', id, mealDoc);
  closeSheet(); renderAll(); toast(`${preset.name} を記録しました`);
}
async function deleteDishPreset(id){
  if(dbNs){ await dbNs.doc('dishPresets/'+id).delete(); }
  else { const arr = lsGetAll('dishPresets').filter(x=>x.id!==id); lsSaveAll('dishPresets', arr); }
  localDelete('dishPresets', id);
  openDishSheet();
}

/* ---- 小腹が空いたら(残りの栄養素からAIが軽食を提案) ---- */
function openSnackSheet(kind){
  const remaining = remainingNutritionToday();
  const kindMeta = {
    home:    {icon:'fork',       title:'小腹対策・家で作れるもの'},
    conbini: {icon:'building',   title:'小腹対策・コンビニで買えるもの'},
    eatout:  {icon:'restaurant', title:'外食メニュー提案'},
  }[kind] || {icon:'fork', title:'提案'};
  const overBudget = remaining.kcal<=0;
  openSheet(`
    <div class="sheet-head"><h2>${icon(kindMeta.icon,18)} ${kindMeta.title}</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="card">
      <div class="wk-stat-row"><span class="wk-label">${icon('flame',14)} 残りカロリー</span><span class="num">${remaining.kcal}kcal</span></div>
      <div class="wk-stat-row"><span class="wk-label">${icon('dumbbell',14)} 残りP/F/C</span><span class="num">P${remaining.protein}g / F${remaining.fat}g / C${remaining.carb}g</span></div>
    </div>
    ${overBudget ? `<p class="faint" style="font-size:11.5px;margin:8px 2px 0">今日はすでに目標に近い/超えています。ごく軽めの提案になります。</p>` : ''}
    <button class="btn secondary" id="snack-suggest-btn" style="margin-top:12px" onclick="generateSnackSuggestion('${kind}')">${icon('brain',14)} AIに提案してもらう</button>
    <div id="snack-status" class="faint" style="font-size:11px;margin-top:6px"></div>
    <div id="snack-result"></div>
  `);
  window._snackOptions = [];
}
async function generateSnackSuggestion(kind){
  const remaining = remainingNutritionToday();
  const btn = document.getElementById('snack-suggest-btn');
  const statusEl = document.getElementById('snack-status');
  const resultEl = document.getElementById('snack-result');
  let sample = null;
  try{ if(window.claude && window.claude.use) sample = await window.claude.use('sample'); }catch(e){ sample = null; }
  if(!sample){
    if(statusEl) statusEl.textContent = 'この環境ではAI提案が使えません。';
    return;
  }
  if(btn) btn.disabled = true;
  if(statusEl) statusEl.textContent = '考え中...(5〜30秒ほどかかります)';
  if(resultEl) resultEl.innerHTML = '';
  try{
    const kindInstruction = kind==='conbini'
      ? '日本のコンビニ(セブンイレブン、ファミリーマート、ローソンなど)で実際に買えそうな、一般的な商品ジャンルで提案してください(例: サラダチキン、ゆで卵、ギリシャヨーグルト、プロテインバー、おにぎりなど)。特定店舗限定の商品名までは不要です。'
      : kind==='eatout'
      ? '日本でよくある外食先(定食屋、牛丼チェーン、ラーメン店、ファミレス、居酒屋、焼肉店など)で、実際に注文できそうな具体的なメニューを提案してください(例: 鶏の胸肉定食〈ご飯少なめ〉、牛丼の並盛〈つゆだく抜き〉など)。合わせて「ご飯を少なめにする」「タレ・ソースを少なめにしてもらう」など、残りの栄養素に収めるための簡単な注文時の工夫があれば一言添えてください。'
      : '家にある一般的な食材で、できれば調理時間10分以内で簡単に作れるものを提案してください。';
    const situationLine = kind==='eatout'
      ? 'ユーザーはこれから外食する(または外食中にメニューを選ぶ)予定です。'
      : 'ユーザーは今、小腹が空いています。';
    const dishWord = kind==='eatout' ? 'メニュー' : '軽食';
    const prompt = `あなたは筋トレ・マラソン・減量を目指すユーザーの栄養コーチです。${situationLine}以下の「今日残っている栄養素の目安」の範囲に収まるような${dishWord}を2つ提案してください。

【今日残っている栄養素の目安】
カロリー: 約${remaining.kcal}kcal
たんぱく質: 約${remaining.protein}g
脂質: 約${remaining.fat}g
炭水化物: 約${remaining.carb}g
(マイナスの場合はすでに目標を超えていることを意味するので、無理に食べさせず、ごく軽め・高たんぱくで低カロリーな選択肢にしてください)

${kindInstruction}

以下のJSON形式でのみ回答してください(説明文は不要です):
{"options":[{"name":"<名称>","kcal":<数値>,"protein":<数値g>,"fat":<数値g>,"carb":<数値g>,"note":"<一言、日本語、30字程度>"},{"name":"<名称>","kcal":<数値>,"protein":<数値g>,"fat":<数値g>,"carb":<数値g>,"note":"<一言>"}]}`;
    const data = await sample.json(prompt, {modelTier:'quick', cache:false});
    if(!data || !Array.isArray(data.options) || !data.options.length) throw {code:'bad_shape'};
    window._snackOptions = data.options;
    if(resultEl){
      resultEl.innerHTML = data.options.map((o,i)=>`
        <div class="meal-opt-card" style="margin-top:10px">
          <div class="meal-opt-head"><span class="meal-opt-name">${o.name}</span><span class="meal-opt-kcal">${Math.round(o.kcal)||0}kcal</span></div>
          ${o.note?`<div class="faint" style="font-size:11.5px;margin-top:2px">${o.note}</div>`:''}
          <div class="faint" style="font-size:11px;margin-top:4px">P${round1(o.protein)||0}g ・ F${round1(o.fat)||0}g ・ C${round1(o.carb)||0}g</div>
          <button class="btn small" style="width:100%;margin-top:10px" onclick="logSnackOption(${i})">${icon('check',13)} これを記録する</button>
        </div>`).join('');
    }
    if(statusEl) statusEl.textContent = '';
  }catch(e){
    if(!statusEl){}
    else if(e.code==='not_granted'){ statusEl.textContent = 'AI提案の利用が許可されていません。'; }
    else if(e.code==='rate_limited'){ statusEl.textContent = '少し混み合っています。時間をおいて試してください。'; }
    else { statusEl.textContent = '提案に失敗しました。もう一度試してください。'; }
  } finally {
    if(btn) btn.disabled = false;
  }
}
async function logSnackOption(i){
  const o = (window._snackOptions||[])[i];
  if(!o) return;
  const mealDoc = { date: TODAY_ISO(), time: new Date().toTimeString().slice(0,5),
    items:[{name:o.name, weightG:null, kcal:Math.round(o.kcal)||0, protein:round1(o.protein)||0, fat:round1(o.fat)||0, carb:round1(o.carb)||0, unmatched:false}],
    kcal:Math.round(o.kcal)||0, protein:round1(o.protein)||0, fat:round1(o.fat)||0, carb:round1(o.carb)||0, createdAt: Date.now() };
  const id = await storeAdd('meals', mealDoc);
  localUpsert('meals', id, mealDoc);
  closeSheet(); renderAll(); toast(`${o.name} を記録しました`);
}

/* ---- PROTEIN ---- */
function openProteinSheet(){
  const presets = state.proteinPresets;
  openSheet(`
    <div class="sheet-head"><h2>${icon('shaker',18)} プロテイン</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    ${presets.length? presets.map(p=>`
      <div class="preview-item">
        <div><div class="pi-name">${p.name}</div><div class="pi-macro">${p.kcal}kcal · P${p.protein}g / 杯</div></div>
        <div style="display:flex;gap:6px">
          <button class="btn small secondary" onclick="logProtein('${p.id}')">＋1杯</button>
          <button class="rm-set" onclick="deleteProteinPreset('${p.id}')">✕</button>
        </div>
      </div>`).join('') : `<p class="muted" style="font-size:13px">まだ登録がありません。よく使うプロテインを登録しましょう。</p>`}
    <div class="section-title" style="margin:16px 2px 8px">新しいプロテインを登録</div>
    <div class="field"><label>商品名</label><input type="text" id="pp-name" placeholder="例: ゴールドスタンダード"></div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>kcal / 杯</label><input type="number" id="pp-kcal" value="120"></div>
      <div class="field" style="flex:1"><label>Protein(g)</label><input type="number" id="pp-p" value="20"></div>
    </div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>Fat(g)</label><input type="number" id="pp-f" value="1"></div>
      <div class="field" style="flex:1"><label>Carb(g)</label><input type="number" id="pp-c" value="2"></div>
    </div>
    <button class="btn secondary" onclick="addProteinPreset()">登録する</button>
  `);
}
async function addProteinPreset(){
  const name = document.getElementById('pp-name').value.trim();
  if(!name){ toast('商品名を入力してください'); return; }
  const kcal = parseFloat(document.getElementById('pp-kcal').value)||0;
  const protein = parseFloat(document.getElementById('pp-p').value)||0;
  const fat = parseFloat(document.getElementById('pp-f').value)||0;
  const carb = parseFloat(document.getElementById('pp-c').value)||0;
  const presetDoc = {name, kcal, protein, fat, carb};
  const pid = await storeAdd('proteinPresets', presetDoc);
  localUpsert('proteinPresets', pid, presetDoc);
  openProteinSheet(); toast('登録しました');
}
async function deleteProteinPreset(id){
  if(dbNs){ await dbNs.doc('proteinPresets/'+id).delete(); }
  else { const arr = lsGetAll('proteinPresets').filter(x=>x.id!==id); lsSaveAll('proteinPresets', arr); }
  localDelete('proteinPresets', id);
  openProteinSheet();
}
async function logProtein(presetId){
  const preset = state.proteinPresets.find(p=>p.id===presetId);
  if(!preset) return;
  const logDoc = { date: TODAY_ISO(), time: new Date().toTimeString().slice(0,5), name:preset.name, kcal:preset.kcal, protein:preset.protein, fat:preset.fat, carb:preset.carb, count:1 };
  const lid = await storeAdd('proteinLogs', logDoc);
  localUpsert('proteinLogs', lid, logDoc);
  closeSheet(); renderAll(); toast(`${preset.name} を記録しました`);
}

/* ---- WEIGHT ---- */
const WT_INT_VALUES = wheelRange(30,150,1);
const WT_DEC_VALUES = wheelRange(0,9,1);
function openWeightSheet(){
  const cur = latestWeight() || 65;
  const intPart = Math.floor(cur);
  const decPart = Math.round((cur-intPart)*10)%10;
  openSheet(`
    <div class="sheet-head"><h2>${icon('scale',18)} 体重</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="field"><label>日付</label><input type="date" id="wt-date" value="${TODAY_ISO()}"></div>
    <div class="field"><label>体重 (kg)</label>
      <div class="wheel-group">
        <div class="wheel-center-line"></div>
        <div class="wheel-fade-top"></div>
        <div class="wheel-fade-bottom"></div>
        ${wheelColHtml('wt-int', WT_INT_VALUES)}
        <div class="wheel-sep">.</div>
        ${wheelColHtml('wt-dec', WT_DEC_VALUES)}
        <div class="wheel-unit">kg</div>
      </div>
    </div>
    <button class="btn" onclick="saveWeight()">保存する</button>
  `);
  initWheel('wt-int', intPart);
  initWheel('wt-dec', decPart);
}
async function saveWeight(){
  const date = document.getElementById('wt-date').value;
  const intPart = wheelValue('wt-int');
  const decPart = wheelValue('wt-dec');
  if(intPart==null || decPart==null){ toast('体重を入力してください'); return; }
  const val = round1(intPart + decPart/10);
  const existing = state.weights.find(w=>w.date===date);
  if(existing){ await storeUpdate('weights', existing.id, {weightKg:val}); localUpsert('weights', existing.id, {weightKg:val}); }
  else { const wid = await storeAdd('weights', {date, weightKg:val}); localUpsert('weights', wid, {date, weightKg:val}); }
  closeSheet(); renderAll(); toast('体重を記録しました');
}

/* ---- SKIP ---- */
function openSkipSheet(){
  const makeup = suggestMakeupDay(TODAY_ISO());
  const makeupHtml = makeup
    ? `<div class="field" style="background:var(--surface-2);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:14px">
        <div style="font-size:12.5px;color:var(--text-dim)">${icon('calendar',13)} 代わりに <b style="color:var(--text)">${makeup.dateLabel}</b>(次の完全休養日)に「${makeup.missedLabel}」をやるのはどうですか？</div>
      </div>`
    : '';
  openSheet(`
    <div class="sheet-head"><h2>${icon('x',18)} 今日は無理</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <p class="muted" style="font-size:12.5px;margin-top:-8px">休むのは失敗じゃありません。理由を教えてください。</p>
    ${makeupHtml}
    <div class="field"><label>理由</label><div class="chip-row" id="skip-chips">${SKIP_REASONS.map(r=>`<span class="chip" data-k="${r.k}" onclick="selectSkipChip(this)">${r.label}</span>`).join('')}</div></div>
    <div class="field"><label>メモ (任意)</label><input type="text" id="skip-note" placeholder="任意"></div>
    <button class="btn secondary" onclick="saveSkip()">記録する</button>
  `);
}
function selectSkipChip(el){
  document.querySelectorAll('#skip-chips .chip').forEach(c=>c.classList.remove('selected'));
  el.classList.add('selected'); el.dataset.selected='1';
}
async function saveSkip(){
  const sel = document.querySelector('#skip-chips .chip.selected');
  if(!sel){ toast('理由を選んでください'); return; }
  const note = document.getElementById('skip-note').value;
  const existing = state.skips.find(s=>s.date===TODAY_ISO());
  const data = {date: TODAY_ISO(), reason: sel.dataset.k, note};
  if(existing){ await storeUpdate('skips', existing.id, data); localUpsert('skips', existing.id, data); }
  else{ const sid = await storeAdd('skips', data); localUpsert('skips', sid, data); }
  closeSheet(); renderAll(); toast('了解です。無理せずいきましょう');
}

/* ---- SETTINGS ---- */
function openSettings(){
  const p = state.profile;
  openSheet(`
    <div class="sheet-head"><h2>${icon('gear',18)} 設定・目標</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
    <div class="field"><label>身長 (cm)</label><input type="number" id="st-height" value="${p.heightCm}"></div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>体重目標 下限(kg)</label><input type="number" id="st-wmin" step="0.5" value="${p.weightGoalMin}"></div>
      <div class="field" style="flex:1"><label>体重目標 上限(kg)</label><input type="number" id="st-wmax" step="0.5" value="${p.weightGoalMax}"></div>
    </div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>ベンチ目標(kg)</label><input type="number" id="st-bench" step="2.5" value="${p.benchGoalKg}"></div>
      <div class="field" style="flex:1"><label>目標日</label><input type="date" id="st-bdate" value="${p.benchGoalDate}"></div>
    </div>
    <div class="field"><label>${icon('run',12)} マラソン目標タイム</label><input type="time" id="st-marathon-target" value="${secToHHMM(p.marathonTargetTimeSec||14400)}"></div>
    <div class="section-title" style="margin-top:16px">${icon('flame',14)} 心拍ゾーン</div>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">年齢か最大心拍数のどちらかがあればゾーンを計算します(両方空欄なら仮に190bpmで計算)。安静時心拍数を入れるとより精度の高い計算方法になります。すべて任意です。</p>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>年齢</label><input type="number" id="st-age" placeholder="任意" value="${p.age??''}"></div>
      <div class="field" style="flex:1"><label>最大心拍数(bpm)</label><input type="number" id="st-maxhr" placeholder="任意・未入力なら年齢から概算" value="${p.maxHrBpm??''}"></div>
    </div>
    <div class="field"><label>安静時心拍数(bpm)</label><input type="number" id="st-restinghr" placeholder="任意" value="${p.restingHrBpm??''}"></div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>カロリー目標</label><input type="number" id="st-kcal" value="${p.calorieTarget}"></div>
      <div class="field" style="flex:1"><label>タンパク質目標(g)</label><input type="number" id="st-p" value="${p.proteinTarget}"></div>
    </div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>脂質目標(g)</label><input type="number" id="st-f" value="${p.fatTarget}"></div>
      <div class="field" style="flex:1"><label>炭水化物目標(g)</label><input type="number" id="st-c" value="${p.carbTarget}"></div>
    </div>
    <div class="section-title" style="margin-top:16px">${icon('calendar',14)} 週間目標</div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>週間 筋トレ目標(回)</label><input type="number" id="st-workout-wtarget" step="1" value="${p.workoutWeeklyTarget||4}"></div>
      <div class="field" style="flex:1"><label>週間 RUN目標(km)</label><input type="number" id="st-run-wtarget" step="1" value="${p.runWeeklyTargetKm||25}"></div>
    </div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>週間 勉強目標(h)</label><input type="number" id="st-study-target" step="0.5" value="${p.studyWeeklyTargetHours||8}"></div>
    </div>

    <div class="section-title" style="margin-top:16px">${icon('calendar',14)} 月間目標</div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>月間 筋トレ目標(回)</label><input type="number" id="st-workout-mtarget" step="1" value="${p.workoutMonthlyTarget||16}"></div>
      <div class="field" style="flex:1"><label>月間 RUN目標(km)</label><input type="number" id="st-run-mtarget" step="1" value="${p.runMonthlyTargetKm||100}"></div>
    </div>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>月間 勉強目標(h)</label><input type="number" id="st-study-mtarget" step="1" value="${p.studyMonthlyTargetHours||35}"></div>
    </div>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">今月のベンチ・体重チェックポイント（任意・空欄でOK）</p>
    <div style="display:flex;gap:8px">
      <div class="field" style="flex:1"><label>今月 ベンチ(kg)</label><input type="number" id="st-bench-mtarget" step="2.5" placeholder="任意" value="${p.benchMonthlyTargetKg??''}"></div>
      <div class="field" style="flex:1"><label>今月 体重(kg)</label><input type="number" id="st-weight-mtarget" step="0.5" placeholder="任意" value="${p.weightMonthlyTargetKg??''}"></div>
    </div>

    <div class="section-title" style="margin-top:16px">${icon('graduate',14)} 勉強の試験目標</div>
    <p class="muted" style="font-size:12.5px;margin:0 0 4px">試験・資格などの目標はGOALSタブの「${icon('plus',11)} 目標を追加」から追加・管理できます(個数の上限なし。各目標カードから達成/延期も選べます)。</p>
    <button class="btn" onclick="saveSettings()">保存する</button>

    <div class="section-title" style="margin-top:16px">${icon('dumbbell',14)} 種目の管理</div>
    <div class="card">
      <p class="faint" style="font-size:11.5px;margin:0 0 10px">連続${EXERCISE_DISABLE_THRESHOLD}回スキップして自動で非表示になった種目です。いつでも元に戻せます。</p>
      ${(p.disabledExercises && p.disabledExercises.length) ? p.disabledExercises.map(n=>`
        <div class="exlist-row"><span>${n}</span><button class="btn ghost small" onclick="restoreDisabledExercise('${n}')">${icon('refresh',12)} 復活</button></div>
      `).join('') : `<p class="faint" style="font-size:12px;margin:0">非表示になった種目はありません</p>`}
    </div>

    <div class="section-title" style="margin-top:16px">${icon('bandage',14)} データのバックアップ</div>
    <div class="card">
      <div class="faint" style="font-size:11.5px;margin-bottom:10px" id="backup-last-line">${backupLastLineText()}</div>
      <button class="btn secondary" onclick="exportBackup()" id="backup-export-btn">${icon('notepad',14)} バックアップをダウンロード</button>
      <p class="faint" style="font-size:11px;margin:8px 0 10px">全ての記録・設定をひとつのファイルに書き出します。端末やブラウザを変えても、このファイルがあればいつでも記録を復元できます。週1回程度、忘れずに保存しておくのがおすすめです。</p>
      <input type="file" id="backup-file-input" accept="application/json,.json" class="hidden" onchange="previewImportBackup(this.files[0])">
      <button class="btn ghost" onclick="document.getElementById('backup-file-input').click()">${icon('refresh',13)} ファイルから復元する</button>
      <div id="backup-import-preview"></div>
    </div>
  `);
}
function backupLastLineText(){
  const at = state.profile?.lastBackupAt;
  if(!at) return `${icon('warn',12)} まだバックアップを取っていません`;
  const days = Math.floor((Date.now()-new Date(at).getTime())/86400000);
  const whenText = days<=0 ? '今日' : `${days}日前`;
  return `最終バックアップ: ${whenText}${days>=7? ` <span style="color:var(--food)">・そろそろ更新しましょう</span>`:''}`;
}
async function buildBackupPayload(){
  const data = {};
  COLLECTIONS.forEach(col=>{ data[col] = (state[col]||[]).map(({id, ...rest})=>rest); });
  return {
    __app:'fysiq-coach', __type:'backup', __version:1,
    exportedAt: new Date().toISOString(),
    profile: state.profile, baseline: state.baseline,
    data,
  };
}
async function exportBackup(){
  const btn = document.getElementById('backup-export-btn');
  if(btn) btn.disabled = true;
  try{
    let downloads = null;
    try{ if(window.claude && window.claude.use) downloads = await window.claude.use('downloads'); }catch(e){ downloads = null; }
    const payload = await buildBackupPayload();
    const json = JSON.stringify(payload, null, 2);
    const filename = `fysiq_backup_${TODAY_ISO()}.json`;
    if(downloads){
      await downloads.save({ filename, data: json });
    } else {
      // ダウンロード機能が使えない環境向けのフォールバック：コピーできるテキストとして表示
      openSheet(`
        <div class="sheet-head"><h2>${icon('notepad',18)} バックアップ</h2><button class="sheet-close" onclick="closeSheet()">✕</button></div>
        <p class="muted" style="font-size:12.5px">この環境では直接ダウンロードできません。下のテキストを全選択してコピーし、テキストファイルとして保存してください。</p>
        <textarea class="copy-fallback" readonly style="min-height:240px" onclick="this.select()">${json.replace(/</g,'&lt;')}</textarea>
      `);
    }
    state.profile.lastBackupAt = new Date().toISOString();
    await storeMergeDoc('settings/profile', {lastBackupAt: state.profile.lastBackupAt});
    const line = document.getElementById('backup-last-line');
    if(line) line.innerHTML = backupLastLineText();
    toast('バックアップを保存しました');
  }catch(e){
    if(e && e.code==='declined'){ /* ユーザーがキャンセルした場合は何もしない */ }
    else toast('バックアップに失敗しました。もう一度お試しください');
  }
  if(btn) btn.disabled = false;
}
function previewImportBackup(file){
  const box = document.getElementById('backup-import-preview');
  if(!file || !box) return;
  const reader = new FileReader();
  reader.onload = () => {
    let parsed = null;
    try{ parsed = JSON.parse(reader.result); }catch(e){}
    if(!parsed || parsed.__app!=='fysiq-coach' || !parsed.data){
      box.innerHTML = `<div class="advice-box" style="margin-top:10px;background:var(--danger-soft);color:#FFB3BD">${icon('warn',13)} このファイルはバックアップ形式として認識できませんでした。</div>`;
      return;
    }
    window._pendingImport = parsed;
    const counts = COLLECTIONS.map(col=>{
      const n = (parsed.data[col]||[]).length;
      return n>0 ? `${COLLECTION_LABEL[col]||col} ${n}件` : null;
    }).filter(Boolean).join(' ・ ') || '記録なし';
    box.innerHTML = `
      <div class="card-divider" style="margin-top:10px">
        <p class="muted" style="font-size:12px">書き出し日時: ${fmtDateShort(parsed.exportedAt.slice(0,10))} / 内容: ${counts}</p>
        <p class="faint" style="font-size:11px">復元すると、このファイルの記録が現在のデータに追加されます（重複には注意してください）。設定・目標はこのファイルの内容で上書きされます。</p>
        <button class="btn" style="background:var(--danger);color:#2b0006" onclick="applyImportBackup()">${icon('check',14)} この内容で復元を実行</button>
      </div>`;
  };
  reader.readAsText(file);
}
async function applyImportBackup(){
  const parsed = window._pendingImport;
  if(!parsed) return;
  const box = document.getElementById('backup-import-preview');
  if(box) box.innerHTML = `<p class="faint" style="font-size:12px;margin-top:10px">復元中…</p>`;
  try{
    for(const col of COLLECTIONS){
      for(const rec of (parsed.data[col]||[])) await storeAdd(col, rec);
    }
    if(parsed.profile) { state.profile = {...state.profile, ...parsed.profile}; await storeMergeDoc('settings/profile', parsed.profile); }
    if(parsed.baseline) { state.baseline = {...state.baseline, ...parsed.baseline}; await storeMergeDoc('settings/baseline', parsed.baseline); }
    window._pendingImport = null;
    await refreshAll(); closeSheet(); renderAll();
    toast('復元しました');
  }catch(e){
    if(box) box.innerHTML = `<div class="advice-box" style="margin-top:10px;background:var(--danger-soft);color:#FFB3BD">${icon('warn',13)} 復元に失敗しました。もう一度お試しください。</div>`;
  }
}
async function saveSettings(){
  state.profile.heightCm = parseFloat(document.getElementById('st-height').value)||state.profile.heightCm;
  state.profile.weightGoalMin = parseFloat(document.getElementById('st-wmin').value);
  state.profile.weightGoalMax = parseFloat(document.getElementById('st-wmax').value);
  state.profile.benchGoalKg = parseFloat(document.getElementById('st-bench').value);
  state.profile.benchGoalDate = document.getElementById('st-bdate').value;
  const marathonTargetVal = hhmmToSec(document.getElementById('st-marathon-target').value);
  if(marathonTargetVal) state.profile.marathonTargetTimeSec = marathonTargetVal;
  state.profile.calorieTarget = parseFloat(document.getElementById('st-kcal').value);
  state.profile.proteinTarget = parseFloat(document.getElementById('st-p').value);
  state.profile.fatTarget = parseFloat(document.getElementById('st-f').value)||state.profile.fatTarget;
  state.profile.carbTarget = parseFloat(document.getElementById('st-c').value)||state.profile.carbTarget;
  state.profile.studyWeeklyTargetHours = parseFloat(document.getElementById('st-study-target').value)||state.profile.studyWeeklyTargetHours;
  state.profile.workoutWeeklyTarget = parseFloat(document.getElementById('st-workout-wtarget').value)||state.profile.workoutWeeklyTarget;
  state.profile.runWeeklyTargetKm = parseFloat(document.getElementById('st-run-wtarget').value)||state.profile.runWeeklyTargetKm;
  state.profile.workoutMonthlyTarget = parseFloat(document.getElementById('st-workout-mtarget').value)||state.profile.workoutMonthlyTarget;
  state.profile.runMonthlyTargetKm = parseFloat(document.getElementById('st-run-mtarget').value)||state.profile.runMonthlyTargetKm;
  state.profile.studyMonthlyTargetHours = parseFloat(document.getElementById('st-study-mtarget').value)||state.profile.studyMonthlyTargetHours;
  const benchMVal = document.getElementById('st-bench-mtarget').value;
  const weightMVal = document.getElementById('st-weight-mtarget').value;
  state.profile.benchMonthlyTargetKg = benchMVal===''? null : parseFloat(benchMVal);
  state.profile.weightMonthlyTargetKg = weightMVal===''? null : parseFloat(weightMVal);
  const ageVal = document.getElementById('st-age').value;
  const maxHrVal = document.getElementById('st-maxhr').value;
  const restingHrVal = document.getElementById('st-restinghr').value;
  state.profile.age = ageVal==='' ? null : parseInt(ageVal,10);
  state.profile.maxHrBpm = maxHrVal==='' ? null : parseInt(maxHrVal,10);
  state.profile.restingHrBpm = restingHrVal==='' ? null : parseInt(restingHrVal,10);
  const p = state.profile;
  await storeMergeDoc('settings/profile', {
    heightCm:p.heightCm, weightGoalMin:p.weightGoalMin, weightGoalMax:p.weightGoalMax,
    benchGoalKg:p.benchGoalKg, benchGoalDate:p.benchGoalDate, marathonTargetTimeSec:p.marathonTargetTimeSec,
    calorieTarget:p.calorieTarget, proteinTarget:p.proteinTarget, fatTarget:p.fatTarget, carbTarget:p.carbTarget,
    studyWeeklyTargetHours:p.studyWeeklyTargetHours,
    workoutWeeklyTarget:p.workoutWeeklyTarget, runWeeklyTargetKm:p.runWeeklyTargetKm,
    workoutMonthlyTarget:p.workoutMonthlyTarget, runMonthlyTargetKm:p.runMonthlyTargetKm,
    studyMonthlyTargetHours:p.studyMonthlyTargetHours,
    benchMonthlyTargetKg:p.benchMonthlyTargetKg, weightMonthlyTargetKg:p.weightMonthlyTargetKg,
    age:p.age, maxHrBpm:p.maxHrBpm, restingHrBpm:p.restingHrBpm,
  });
  closeSheet(); renderAll(); toast('設定を保存しました');
}

/* =========================================================================
   下タブバーのスマホ対策 — アドレスバーの出し引きでレイアウトビューポートと
   実際に見えている範囲(visual viewport)がズレると、position:fixed;bottom:0の
   要素が一瞬ズレたり消えたりして見える。visualViewport APIでそのズレを常に
   打ち消し、タブバーが画面下端にぴったり張り付くようにする。
   ========================================================================= */
(function pinTabbarToVisualViewport(){
  const tabbar = document.querySelector('.tabbar');
  if(!tabbar || !window.visualViewport) return; // 非対応環境はCSSのfixedのみに任せる
  const vv = window.visualViewport;
  function update(){
    const offset = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
    tabbar.style.transform = `translateX(-50%) translateZ(0) translateY(${-offset}px)`;
  }
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  update();
})();

init();
