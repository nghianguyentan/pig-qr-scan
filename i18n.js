// Vietnamese / Chinese UI text. Data stays as recorded (notes, line
// names go to the Sheet unchanged); only what is shown is translated.

export const LANGS = ["vi", "zh"];
let lang = "vi";

const T = {
  vi: {
    appName: "Quét thẻ heo",
    langBtn: "中文",
    unitPigs: "con",
    camStart: "▶ Bật camera quét",
    tapToEdit: "chạm để sửa",
    dirTitle: "Chiều quét",
    endShort: "Hết dãy",
    skip: "⏭ Ô trống",
    manual: "⌨ Nhập tay",
    undo: "↶ Hoàn tác",
    lastScanned: "Con vừa quét:",
    searchPh: "Tìm số tai / ô (vd A12)",
    secSession: "Đợt quét",
    newSessionName: "Tên đợt quét mới",
    newSessionPh: "vd Kiểm nái P1 15/12",
    newSessionBtn: "＋ Bắt đầu đợt quét mới",
    sessionHint: "Số tai chỉ bị chặn trùng trong cùng một đợt quét.",
    switchSession: "Chuyển sang đợt cũ",
    secSync: "Đồng bộ & xuất dữ liệu",
    syncNow: "⟳ Gửi dữ liệu ngay",
    exportCsv: "⤓ Xuất file CSV / chia sẻ",
    syncUrl: "Địa chỉ nhận dữ liệu (URL)",
    syncHint: "Không có mạng: dữ liệu vẫn lưu trên máy. Có mạng lại sẽ tự gửi.",
    secSettings: "Cài đặt",
    scannerName: "Tên người quét",
    scannerPh: "vd Anh Tuấn",
    prefixesLbl: "Đầu số tai (cách nhau dấu phẩy)",
    notesLbl: "Ghi chú nhanh (cách nhau dấu phẩy)",
    sound: "Âm thanh",
    vibrate: "Rung (Android)",
    saveSettings: "Lưu cài đặt",
    tabScan: "📷 Quét",
    tabList: "📋 Danh sách",
    tabSet: "⚙ Đồng bộ",
    tabHelp: "❓ Hướng dẫn",
    posTitle: "Vị trí ô bắt đầu quét",
    dirDown: "⬇ Xuống ({a}→{b})",
    dirUp: "⬆ Lên ({b}→{a})",
    cancel: "Huỷ",
    setPos: "Đặt vị trí",
    manTitle: "Nhập tay số tai — ô",
    save: "✓ Lưu",
    editTitle: "Sửa bản ghi",
    fTag: "Số tai",
    fLine: "Chuyền",
    fHouse: "Nhà",
    fRow: "Dãy",
    fCell: "Ô",
    fPiglets: "Số heo con",
    fMemo: "Ghi chú thêm",
    del: "Xoá",
    saveEdit: "Lưu",
    cellOne: "Ô 1",
    cellRange: "ô 1–{n}",
    house: "Nhà {h}",
    row: "Dãy {r}",
    allLines: "Mọi chuyền",
    allHouses: "Mọi nhà",
    allRows: "Mọi dãy",
    // toasts and messages
    occWarn: "⚠ {pos} đã có {tag} — kiểm tra lại vị trí",
    okScan: "✓ {tag} → {pos}",
    dup: "✖ TRÙNG {tag} — đã quét ở {pos}",
    dupAlert: "TRÙNG: {tag} đã quét ở {pos}",
    endRow: "Hết dãy — chọn dãy tiếp theo",
    skipped: "⏭ Bỏ qua ô trống {pos}",
    nothingUndo: "Không còn gì để hoàn tác",
    undoneScan: "↶ Đã xoá {tag}, quay lại {pos}",
    undoneSkip: "↶ Quay lại {pos}",
    camFail: "Không mở được camera: {e}",
    noTorch: "Máy không hỗ trợ đèn",
    endText: "Đã hết dãy {row} ({house}) — chọn dãy tiếp theo:",
    nextRowFrom: "Dãy {row} từ ô {cell} {arrow}",
    nextHouse: "Nhà {house} dãy A từ ô 1 ⬇",
    otherPos: "Chọn vị trí khác…",
    manualTag: " · nhập tay",
    moreNote: "＋ Ghi chú khác",
    notePrompt: "Ghi chú cho {tag} ({pos}):",
    pigletAsk: "Số heo con của {tag}:",
    pigletSet: "Số heo con: {n} con",
    pigletShort: " · {n} con",
    emptyCell: "— ô trống —",
    startFrom: "{line} · bắt đầu từ {pos} {arrow}",
    dirDownToast: "⬇ Quét xuống (ô tăng dần)",
    dirUpToast: "⬆ Quét lên (ô giảm dần)",
    noDigits: "Chưa nhập số",
    manCustomPh: "✎ Đầu số khác — tự gõ (vd. HWAB)",
    houseTap: "Nhà {house} ({line}) — chạm dãy để xem:",
    houseTotal: "Tổng nhà {house}: {n} con",
    rowHead: "Nhà {house} · Dãy {row} ({line})",
    rowBig: "{n} con",
    cellsUsed: "{a}/{b} ô có heo",
    cellsFree: "{n} ô chưa quét/trống",
    nManual: "{n} nhập tay",
    nConflict: "⚠ {n} con trùng ô",
    pigletsSum: "heo con: {n} (đã đếm {a}/{b} nái)",
    listSum: "Cả đợt: {n} con · {m} nhập tay · {k} có ghi chú",
    listConflicts: " · ⚠ {n} ô bị trùng vị trí",
    listShown: " · đang hiện {n}",
    synced: "✓ đã gửi",
    unsynced: "• chưa gửi",
    confirmDel: "Xoá {tag} ở {pos}?",
    tagEmpty: "Số tai trống",
    cellRangeErr: "Nhà {house}: ô phải từ 1 đến {max}",
    pigletErr: "Số heo con không hợp lệ",
    dupConfirm: "{tag} đã có ở {pos}. Vẫn lưu?",
    sessionDefault: "Đợt {d}",
    sessionNow: "Đang quét: {name} — {n} con",
    sessionOpt: "{name} ({n} con)",
    pendingN: "{n} bản ghi chưa gửi.",
    allSent: "Đã gửi hết.",
    settingsSaved: "Đã lưu cài đặt",
    confirmNewSession: "Bắt đầu đợt quét mới \"{name}\"?\nĐợt cũ vẫn được giữ lại.",
    sessionCreated: "Đã tạo đợt quét mới",
    netOffN: "Mất mạng · {n} chờ",
    netOff: "Mất mạng",
    sending: "Đang gửi…",
    pendingShort: "{n} chờ gửi",
    netOk: "✓ Đã gửi",
    nothingToSend: "Không có gì cần gửi",
    noUrl: "Chưa cài địa chỉ nhận dữ liệu (URL)",
    offlineKept: "Đang mất mạng — dữ liệu vẫn lưu trên máy",
    sentN: "Đã gửi {n} bản ghi",
    sendErr: "Gửi lỗi: {e}",
    version: "Quét thẻ heo v{v}",
  },
  zh: {
    appName: "母猪扫码盘点",
    langBtn: "Tiếng Việt",
    unitPigs: "头",
    camStart: "▶ 打开相机扫码",
    tapToEdit: "点击修改",
    dirTitle: "扫码方向",
    endShort: "本排已完",
    skip: "⏭ 空栏",
    manual: "⌨ 手工录入",
    undo: "↶ 撤销",
    lastScanned: "刚扫的猪:",
    searchPh: "搜耳牌号 / 栏位 (如 A12)",
    secSession: "盘点批次",
    newSessionName: "新批次名称",
    newSessionPh: "如 P1母猪盘点 15/12",
    newSessionBtn: "＋ 开始新的盘点批次",
    sessionHint: "同一批次内耳牌号不能重复。",
    switchSession: "切换到以前的批次",
    secSync: "同步与导出",
    syncNow: "⟳ 立即上传数据",
    exportCsv: "⤓ 导出 CSV / 分享",
    syncUrl: "数据接收地址 (URL)",
    syncHint: "没有网络时数据保存在手机上,有网后自动上传。",
    secSettings: "设置",
    scannerName: "扫码人",
    scannerPh: "如 小王",
    prefixesLbl: "耳牌号前缀 (用逗号隔开)",
    notesLbl: "快捷备注 (用逗号隔开)",
    sound: "声音",
    vibrate: "震动 (安卓)",
    saveSettings: "保存设置",
    tabScan: "📷 扫码",
    tabList: "📋 列表",
    tabSet: "⚙ 同步",
    tabHelp: "❓ 说明",
    posTitle: "开始扫码的栏位",
    dirDown: "⬇ 向下 ({a}→{b})",
    dirUp: "⬆ 向上 ({b}→{a})",
    cancel: "取消",
    setPos: "确定栏位",
    manTitle: "手工录入耳牌号 — 栏位",
    save: "✓ 保存",
    editTitle: "修改记录",
    fTag: "耳牌号",
    fLine: "线",
    fHouse: "舍",
    fRow: "排",
    fCell: "栏",
    fPiglets: "仔猪数量",
    fMemo: "其他备注",
    del: "删除",
    saveEdit: "保存",
    cellOne: "第1栏",
    cellRange: "栏 1–{n}",
    house: "{h}舍",
    row: "{r}排",
    allLines: "所有线",
    allHouses: "所有舍",
    allRows: "所有排",
    occWarn: "⚠ {pos} 已有 {tag} — 请检查栏位",
    okScan: "✓ {tag} → {pos}",
    dup: "✖ 重复 {tag} — 已在 {pos} 扫过",
    dupAlert: "重复: {tag} 已在 {pos} 扫过",
    endRow: "本排已完 — 请选择下一排",
    skipped: "⏭ 跳过空栏 {pos}",
    nothingUndo: "没有可撤销的操作",
    undoneScan: "↶ 已删除 {tag}, 回到 {pos}",
    undoneSkip: "↶ 回到 {pos}",
    camFail: "无法打开相机: {e}",
    noTorch: "此手机不支持手电筒",
    endText: "{house} {row}排已完 — 请选择下一排:",
    nextRowFrom: "{row}排 从第{cell}栏 {arrow}",
    nextHouse: "{house}舍 A排 从第1栏 ⬇",
    otherPos: "选择其他栏位…",
    manualTag: " · 手工录入",
    moreNote: "＋ 其他备注",
    notePrompt: "{tag} ({pos}) 的备注:",
    pigletAsk: "{tag} 的仔猪数量:",
    pigletSet: "仔猪: {n} 头",
    pigletShort: " · 仔猪{n}头",
    emptyCell: "— 空栏 —",
    startFrom: "{line} · 从 {pos} 开始 {arrow}",
    dirDownToast: "⬇ 向下扫 (栏号递增)",
    dirUpToast: "⬆ 向上扫 (栏号递减)",
    noDigits: "还没有输入数字",
    manCustomPh: "✎ 其他前缀 — 自己输入 (如 HWAB)",
    houseTap: "{house}舍 ({line}) — 点击某排查看:",
    houseTotal: "{house}舍合计: {n} 头",
    rowHead: "{house}舍 · {row}排 ({line})",
    rowBig: "{n} 头",
    cellsUsed: "{a}/{b} 栏有猪",
    cellsFree: "{n} 栏未扫/空栏",
    nManual: "手工录入 {n}",
    nConflict: "⚠ {n} 头栏位重复",
    pigletsSum: "仔猪: {n} 头 (已数 {a}/{b} 头母猪)",
    listSum: "本批次: {n} 头 · 手工录入 {m} · 有备注 {k}",
    listConflicts: " · ⚠ {n} 个栏位重复",
    listShown: " · 显示 {n}",
    synced: "✓ 已上传",
    unsynced: "• 未上传",
    confirmDel: "删除 {pos} 的 {tag}?",
    tagEmpty: "耳牌号为空",
    cellRangeErr: "{house}舍: 栏位只能是 1 到 {max}",
    pigletErr: "仔猪数量不正确",
    dupConfirm: "{tag} 已在 {pos}。仍然保存?",
    sessionDefault: "盘点 {d}",
    sessionNow: "当前批次: {name} — {n} 头",
    sessionOpt: "{name} ({n} 头)",
    pendingN: "{n} 条记录未上传。",
    allSent: "已全部上传。",
    settingsSaved: "设置已保存",
    confirmNewSession: "开始新的盘点批次 \"{name}\"?\n以前的批次会保留。",
    sessionCreated: "已创建新批次",
    netOffN: "无网络 · {n} 条待传",
    netOff: "无网络",
    sending: "上传中…",
    pendingShort: "{n} 条待传",
    netOk: "✓ 已上传",
    nothingToSend: "没有需要上传的数据",
    noUrl: "还没有设置数据接收地址 (URL)",
    offlineKept: "没有网络 — 数据仍保存在手机上",
    sentN: "已上传 {n} 条记录",
    sendErr: "上传失败: {e}",
    version: "母猪扫码盘点 v{v}",
  },
};

// Default quick notes are stored in Vietnamese; show them in Chinese.
const NOTE_ZH = {
  "Rớt 1 bên tai": "掉一边耳牌",
  "Rớt 2 bên tai": "两边耳牌都掉",
  "2 bên tai khác nhau": "两边耳牌不一致",
  "Không có thẻ": "无档案卡",
  "Thẻ hỏng": "档案卡损坏",
};
const LINE_ZH = { "Chuyền 2": "二线", "Chuyền 3": "三线" };

export function setLang(l) { lang = LANGS.includes(l) ? l : "vi"; }
export function getLang() { return lang; }

export function t(key, vars) {
  let s = (T[lang] && T[lang][key]) ?? T.vi[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split(`{${k}}`).join(String(v));
    }
  }
  return s;
}

export const noteLabel = (n) => (lang === "zh" && NOTE_ZH[n]) || n;
export const lineLabel = (l) => (lang === "zh" && LINE_ZH[l]) || l || "?";
export const lineShort = (l) =>
  lang === "zh" ? (LINE_ZH[l] || "?") : String(l || "?").replace("Chuyền ", "C");

// Static page text: data-i18n (text), data-i18n-ph (placeholder),
// data-i18n-title (title).
export function applyStatic(root = document) {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "vi";
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });
  const help = document.getElementById("helpBody");
  if (help) help.innerHTML = HELP[lang];
  document.title = t("appName");
}

export const KEYS = { vi: Object.keys(T.vi), zh: Object.keys(T.zh) };

const HELP = {
  vi: `
<section class="card"><h3>1. Cài app lên điện thoại</h3>
<p><b>Android:</b> mở link bằng Chrome → bấm ⋮ → <i>Thêm vào màn hình chính</i>.<br>
<b>iPhone:</b> mở link bằng Safari → bấm nút Chia sẻ → <i>Thêm vào MH chính</i>.<br>
Mở app 1 lần khi có mạng. Sau đó dùng được cả khi <b>không có Wi‑Fi/4G</b>.</p></section>

<section class="card"><h3>2. Chọn chỗ bắt đầu quét</h3>
<p>Chạm vào ô vị trí lớn (vd <b>C2 P1 A1</b>) để chọn:</p>
<ul><li><b>Chuyền</b>: Chuyền 2 hoặc Chuyền 3.</li>
<li><b>Nhà</b>: P1, P2 (dãy A–L, ô 1–110) hoặc nhà đẻ C1–C10 (dãy A–D, ô 1–15).</li>
<li><b>Dãy</b> và <b>số ô</b> (gõ số, hoặc bấm −10 / −1 / +1 / +10).</li>
<li><b>Chiều</b>: ⬇ Xuống (ô 1, 2, 3…) hoặc ⬆ Lên (ô 110, 109…).</li></ul>
<p>Nút ⬇/⬆ to bên phải đổi chiều nhanh mà không cần mở bảng.</p></section>

<section class="card"><h3>3. Quét thẻ</h3>
<ul><li>Bấm <b>▶ Bật camera quét</b>, đưa mã QR của thẻ vào khung vuông. <b>Không cần bấm nút</b> — quét được là app kêu “bíp”, màn hình nháy xanh, tự ghi số tai vào ô hiện tại rồi <b>tự nhảy sang ô kế</b>.</li>
<li>Thẻ vẫn còn trong khung sau khi quét thì không bị ghi lại lần nữa. Cứ đưa sang thẻ tiếp theo.</li>
<li><b>Nháy đỏ + bíp 3 lần</b>: số tai này đã quét rồi (app báo ở ô nào) → không ghi.</li>
<li><b>Nháy vàng</b>: ô này đã có con khác → kiểm tra lại vị trí đang đứng có đúng không.</li>
<li>Bộ đếm số con đã quét nằm ở góc trên.</li></ul></section>

<section class="card"><h3>4. Ô trống, quét nhầm, hết dãy</h3>
<ul><li><b>⏭ Ô trống</b>: gặp chuồng không có heo → bấm 1 lần để nhảy qua 1 ô.</li>
<li><b>↶ Hoàn tác</b>: xoá lần quét (hoặc lần bỏ qua) gần nhất và lùi về ô đó.</li>
<li>Gặp cả đoạn chuồng trống: chạm ô vị trí và gõ thẳng số ô cần đến.</li>
<li><b>Hết dãy</b>: app ngừng quét và hiện nút chọn dãy kế. Nút đầu tiên là đi zíc‑zắc (hết dãy A ở ô cuối thì quay đầu đi dãy B ngược lại).</li></ul></section>

<section class="card"><h3>5. Không có thẻ / thẻ không quét được</h3>
<p>Bấm <b>⌨ Nhập tay</b> → chọn đầu số (HWDP, HWPR, LXGP1, HWZD, HWQH…) hoặc tự gõ đầu số khác vào ô ✎ → bấm số tai trên bàn phím số to → <b>✓ Lưu</b>. Có thể chọn luôn ghi chú như “Không có thẻ”.</p></section>

<section class="card"><h3>6. Ghi chú</h3>
<p>Dưới “Con vừa quét” có các nút: <i>Rớt 1 bên tai, Rớt 2 bên tai, 2 bên tai khác nhau, Không có thẻ, Thẻ hỏng</i>. Chạm để gắn cho con vừa quét (chạm lại để bỏ). <b>＋ Ghi chú khác</b> để gõ chữ tự do. Danh sách nút ghi chú sửa được trong tab Đồng bộ → Cài đặt.</p></section>

<section class="card"><h3>7. Nhà đẻ: đếm heo con</h3>
<p>Ở nhà C1–C10, quét nái xong sẽ hiện bảng số <b>0–20</b>. Chạm số heo con của nái đó. Không bắt buộc, không làm chậm việc quét — có thể sửa sau trong Danh sách.</p></section>

<section class="card"><h3>8. Kiểm tra số con từng dãy</h3>
<p>Tab <b>📋 Danh sách</b> → chọn chuyền + nhà → thấy số con của từng dãy. Chạm 1 dãy để xem số lớn: bao nhiêu con, bao nhiêu ô trống. So với số heo thực tế ngoài chuồng. Chạm vào một dòng để sửa hoặc xoá.</p></section>

<section class="card"><h3>9. Gửi dữ liệu</h3>
<ul><li>Không có mạng: dữ liệu vẫn nằm an toàn trên máy (góc trên hiện “Mất mạng · N chờ”).</li>
<li>Ra chỗ có mạng: app <b>tự gửi</b> về Google Sheet. Muốn gửi ngay: tab Đồng bộ → <b>⟳ Gửi dữ liệu ngay</b>.</li>
<li>Góc trên hiện <b>✓ Đã gửi</b> là xong.</li>
<li>Có thể <b>⤓ Xuất file CSV</b> để gửi qua Zalo.</li></ul></section>

<section class="card"><h3>10. Đợt quét</h3>
<p>Mỗi lần kiểm kê nên tạo <b>đợt quét mới</b> (tab Đồng bộ). Số tai chỉ bị chặn trùng trong cùng một đợt. Đợt cũ vẫn giữ lại.</p></section>

<section class="card"><h3>Mẹo</h3>
<ul><li>Chuồng tối: bấm 🔦 để bật đèn (chỉ Android).</li>
<li>Đổi ngôn ngữ: nút ở góc trên bên trái.</li>
<li>Không xoá dữ liệu trình duyệt / không gỡ app khi còn dữ liệu “chờ gửi”.</li></ul></section>`,
  zh: `
<section class="card"><h3>1. 安装到手机</h3>
<p><b>安卓:</b> 用 Chrome 打开链接 → 点 ⋮ → <i>添加到主屏幕</i>。<br>
<b>iPhone:</b> 用 Safari 打开链接 → 点分享按钮 → <i>添加到主屏幕</i>。<br>
有网时先打开一次。之后<b>没有 Wi‑Fi/4G 也能用</b>。</p></section>

<section class="card"><h3>2. 选择开始扫码的栏位</h3>
<p>点击大的栏位框 (如 <b>二线 P1 A1</b>) 选择:</p>
<ul><li><b>线</b>: 二线 或 三线。</li>
<li><b>舍</b>: P1、P2 (A–L 排, 1–110 栏) 或产房 C1–C10 (A–D 排, 1–15 栏)。</li>
<li><b>排</b> 和 <b>栏号</b> (直接输入数字, 或按 −10 / −1 / +1 / +10)。</li>
<li><b>方向</b>: ⬇ 向下 (1, 2, 3…栏) 或 ⬆ 向上 (110, 109…栏)。</li></ul>
<p>右边的大 ⬇/⬆ 按钮可以直接切换方向。</p></section>

<section class="card"><h3>3. 扫码</h3>
<ul><li>点 <b>▶ 打开相机扫码</b>, 把卡片二维码放进方框。<b>不用按按钮</b> — 扫到后会“嘀”一声、屏幕闪绿, 自动把耳牌号记到当前栏位, 并<b>自动跳到下一栏</b>。</li>
<li>扫完后卡片还在画面里不会重复记录, 直接扫下一张。</li>
<li><b>闪红 + 嘀 3 声</b>: 这个耳牌号已经扫过 (会提示在哪一栏) → 不记录。</li>
<li><b>闪黄</b>: 这个栏位已有别的猪 → 请检查站的位置对不对。</li>
<li>已扫头数显示在顶部。</li></ul></section>

<section class="card"><h3>4. 空栏、扫错、本排结束</h3>
<ul><li><b>⏭ 空栏</b>: 遇到没有猪的栏, 按一次跳过一栏。</li>
<li><b>↶ 撤销</b>: 删除最近一次扫码 (或跳过), 并回到那个栏位。</li>
<li>遇到一大段空栏: 点击栏位框直接输入要去的栏号。</li>
<li><b>本排结束</b>: 停止扫码并显示下一排按钮。第一个按钮是 S 形走法 (A 排走到最后一栏, 掉头从 B 排反方向走)。</li></ul></section>

<section class="card"><h3>5. 没有卡 / 扫不出来</h3>
<p>点 <b>⌨ 手工录入</b> → 选前缀 (HWDP, HWPR, LXGP1, HWZD, HWQH…) 或在 ✎ 框里自己输入其他前缀 → 用大数字键盘输入耳牌号 → <b>✓ 保存</b>。也可以同时选备注, 如“无档案卡”。</p></section>

<section class="card"><h3>6. 备注</h3>
<p>“刚扫的猪”下面有按钮: <i>掉一边耳牌、两边耳牌都掉、两边耳牌不一致、无档案卡、档案卡损坏</i>。点击给刚扫的猪加备注 (再点取消)。<b>＋ 其他备注</b> 可以自己写字。备注按钮可在 同步 → 设置 里修改。</p></section>

<section class="card"><h3>7. 产房: 数仔猪</h3>
<p>在产房 C1–C10, 扫完母猪会出现 <b>0–20</b> 数字。点该母猪的仔猪数量。不是必须的, 不影响扫码速度 — 之后可在列表里修改。</p></section>

<section class="card"><h3>8. 核对每排头数</h3>
<p><b>📋 列表</b> → 选线 + 舍 → 看到每排头数。点某一排看大数字: 多少头、多少空栏。和栏里实际的猪对比。点某一行可以修改或删除。</p></section>

<section class="card"><h3>9. 上传数据</h3>
<ul><li>没有网络: 数据安全保存在手机上 (顶部显示“无网络 · N 条待传”)。</li>
<li>到有网的地方: <b>自动上传</b>到 Google 表格。想马上上传: 同步 → <b>⟳ 立即上传数据</b>。</li>
<li>顶部显示 <b>✓ 已上传</b> 就完成了。</li>
<li>也可以 <b>⤓ 导出 CSV</b> 发 Zalo。</li></ul></section>

<section class="card"><h3>10. 盘点批次</h3>
<p>每次盘点最好在 同步 里<b>开始新的盘点批次</b>。同一批次内耳牌号不能重复。以前的批次会保留。</p></section>

<section class="card"><h3>小提示</h3>
<ul><li>栏舍太暗: 点 🔦 开手电筒 (仅安卓)。</li>
<li>切换语言: 左上角按钮。</li>
<li>还有“待传”数据时, 不要清除浏览器数据或删除 app。</li></ul></section>`,
};
