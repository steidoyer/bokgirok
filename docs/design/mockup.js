// 복기록 화면 시안 동작. 모양을 확인하는 용도라 서버에 아무것도 보내지 않는다.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const params = new URLSearchParams(location.search);
const EMBED = params.has("embed");
const body = document.body;
const phone = () => innerWidth <= 640;
const compact = () => innerWidth < 1100; // 휴대폰과 태블릿: 메모 창이 아래에서 올라오고, 키보드가 없다고 본다
// 모아 보기 안에서는 저장하지 않는다 (화면끼리 섞이지 않게)
const store = {
  get(k) { if (EMBED) return null; try { return localStorage.getItem("bokgirok-" + k); } catch { return null; } },
  set(k, v) { if (EMBED) return; try { localStorage.setItem("bokgirok-" + k, v); } catch {} },
};

/* ===== 예시 데이터 ===== */
const NOTES = [
  { f: "docker", items: [["volume.md", "볼륨으로 데이터 남기기", "11월 10일"]] },
  { f: "git", items: [["branch.md", "브랜치 이름 바꾸기", "11월 12일"], ["reflog.md", "reflog로 잃어버린 커밋 되찾기", "11월 14일"], ["rebase.md", "rebase와 merge 차이", "11월 3일"]] },
  { f: "javascript", items: [["closure.md", "클로저가 값을 기억하는 방법", "10월 28일"], ["event-loop.md", "이벤트 루프 그림으로 보기", "10월 21일"], ["optional-chaining.md", "?. 연산자", "10월 2일"]] },
  { f: "terminal", items: [["basic-commands.txt", "basic-commands", "9월 18일"]] },
];
const FLAT = NOTES.flatMap(g => g.items.map(([file, title, when]) => ({ path: `${g.f}/${file}`, title, when })));
const MEMOS = () => [
  { id: 1, type: "note", text: "팀에 공유할 때는 '주의할 점'부터 보여 주면 좋겠다." },
  { id: 2, type: "block", b: 1, text: "reflog는 '브랜치 이름표가 움직인 일지'라고 설명하는 게 더 쉽다. checkout 대신 switch도 적어 두기." },
  { id: 3, type: "block", b: "li:1", text: "기간은 gc.reflogExpire 설정으로 바꿀 수 있다." },
  { id: 4, type: "block", lost: true, quote: "stash도 사실은 커밋이라서 git fsck로 찾을 수 있다.", text: "stash 되살리는 방법은 따로 글로 빼기." },
];
// 내 계정 쪽 화면의 [돌아가기]용으로 지나온 화면을 적어 둔다 (D-79)
let trail = [];
let memoPick = ""; // 가입할 때 고른 예전 메모 저장소 (D-85)
let oldMemo = false; // 예전에 쓰던 메모 저장소를 찾았는지
let orgApp = false; // 노트가 조직 저장소라 조직에도 앱이 설치된 경우 (D-80)
const BACK_NAME = { "home-first": "홈", my: "내 계정", note: "읽던 글", txt: "읽던 글", guide: "안내 글", home: "홈", bookmarks: "책갈피", "all-memos": "전체 메모" };
const backLink = () => `<button class="back-link" data-do="back">${ic("chev")}${BACK_NAME[trail[trail.length - 2]] || "돌아가기"}</button>`;
let screen = "note", user = true, memos = [], draft = null, filter = "all", nowMemo = null, nowBlk = null, noteOpen = false, noteFold = false, memoLook = store.get("memoLook") || "b", memoStay = store.get("memoStay") !== "off", memoV2 = true, v2Sort = "", picking = false, picked = new Set(), memoSort = "new", sel = null, extending = false, saveState = "";

/* ===== 보기 설정: 글자 크기, 줄 간격, 화면 모드 ===== */
// 가운데(0)가 기본값, 양쪽으로 4칸. 기기에는 px가 아니라 칸 번호를 저장한다.
const SIZE = [14, 15, 16, 17, 18, 20, 22, 24, 26].map(v => v / 18);
const LEAD = [1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.1, 2.2];
// 화면 글자 크기(본문 밖 메뉴·목록·버튼): 기준 크기 하나를 바꿔 rem으로 쓴 글자가 모두 따라간다 (D-87)
const UI = [14, 15, 16, 18, 20];
const view = { size: +(store.get("size") ?? 0), lead: +(store.get("lead") ?? 0), ui: +(store.get("ui") ?? 0), mode: store.get("mode") || "auto" };
let was = { ...view };
const label = { size: v => Math.round((phone() ? 17 : 18) * SIZE[v + 4]) + "px", lead: v => LEAD[v + 4].toFixed(1) };
const systemDark = matchMedia("(prefers-color-scheme: dark)");

// 화면 맨 위에 걸친 문단을 기억했다가, 크기를 바꾼 뒤에도 같은 자리에 오게 한다
function keepPlace(change) {
  const top = $(".topbar").getBoundingClientRect().bottom;
  const el = $$("[data-b]").find(e => e.getBoundingClientRect().bottom > Math.max(top, 0));
  if (!el || scrollY < 40) return change();
  const r = el.getBoundingClientRect(), ratio = Math.min(1, Math.max(0, (top - r.top) / r.height)), gap = r.top + ratio * r.height;
  change();
  const n = el.getBoundingClientRect();
  quiet = true; scrollBy(0, n.top + ratio * n.height - gap);
}
function applyView() {
  if (!sheet.isConnected) return; // 기기 틀 화면에는 보기 설정이 없다
  const root = document.documentElement;
  root.style.setProperty("--scale", SIZE[view.size + 4].toFixed(4));
  root.style.setProperty("--leading", LEAD[view.lead + 4]);
  root.style.setProperty("--ui", (UI[view.ui + 2] / 16).toFixed(4));
  root.dataset.theme = view.mode === "auto" ? (systemDark.matches ? "dark" : "light") : view.mode;
  $("#mTheme").value = root.dataset.theme;
  for (const k of ["size", "lead"]) {
    const box = $(`[data-adj="${k}"]`), v = view[k], w = was[k], input = $("input", box), changed = v !== w;
    input.value = v;
    input.setAttribute("aria-valuetext", label[k](v) + (changed ? `, 바꾸기 전 ${label[k](w)}` : ""));
    $(".rail", box).style.setProperty("--p", (v + 4) / 8);
    $(".rail", box).style.setProperty("--was", (w + 4) / 8);
    $(".was", box).hidden = !changed;
    $(".adj-val", box).innerHTML = changed ? `${label[k](w)} → <strong>${label[k](v)}</strong>` : `지금 ${label[k](v)}`;
    $('[data-step="-1"]', box).disabled = v === -4;
    $('[data-step="1"]', box).disabled = v === 4;
  }
  $("#undoView").disabled = view.size === was.size && view.lead === was.lead;
  $("#resetView").disabled = !view.size && !view.lead;
  $$(".mode").forEach(b => { const on = b.dataset.mode === view.mode; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
}
function setView(patch) {
  keepPlace(() => { Object.assign(view, patch); applyView(); });
  for (const k in patch) store.set(k, patch[k]);
}
const sheet = $("#viewSheet");
function openView(open = sheet.hidden) {
  if (open) { closeAll("view"); was = { ...view }; applyView(); }
  // 글자 크기·줄 간격은 글을 읽는 화면의 본문에만 적용된다. 다른 화면에서는 막대를 숨기고 화면 모드만 (D-86)
  if (open) { const read = readingScreen(); $$(".adj, .adj-foot", sheet).forEach(x => x.hidden = !read); $("#viewNote").hidden = read; }
  $("#viewHint").hidden = !(open && $$('[data-do="view"]').some(b => b.classList.contains("dot")));
  sheet.hidden = !open;
  $$('[data-do="view"]').forEach(b => { b.setAttribute("aria-expanded", open); if (open) b.classList.remove("dot"); });
}
$$(".adj").forEach(box => {
  const k = box.dataset.adj, input = $("input", box);
  const drag = on => { sheet.classList.toggle("adjusting", on); box.classList.toggle("active", on); };
  input.addEventListener("input", () => setView({ [k]: +input.value }));
  input.addEventListener("pointerdown", () => drag(true));
  for (const e of ["pointerup", "pointercancel", "blur"]) input.addEventListener(e, () => drag(false));
  $$("[data-step]", box).forEach(b => b.onclick = () => setView({ [k]: Math.max(-4, Math.min(4, view[k] + +b.dataset.step)) }));
});
$("#undoView").onclick = () => setView({ size: was.size, lead: was.lead });
$("#resetView").onclick = () => setView({ size: 0, lead: 0 });
$$(".mode").forEach((b, i, all) => {
  b.onclick = () => setView({ mode: b.dataset.mode });
  b.onkeydown = e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); const n = all[(i + d + all.length) % all.length]; n.click(); n.focus(); }
  };
});
systemDark.addEventListener("change", applyView);

/* ===== 글 목록 메뉴 ===== */
function renderTree() {
  const q = $("#q").value.trim().toLowerCase();
  const hit = t => q ? esc(t).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "<mark>$&</mark>") : esc(t);
  const groups = NOTES.map(g => ({ f: g.f, items: g.items.filter(i => i[1].toLowerCase().includes(q)) })).filter(g => g.items.length);
  $("#countLabel").textContent = groups.reduce((n, g) => n + g.items.length, 0) + "개";
  $("#tree").innerHTML = groups.map(g => `<div class="folder"><button aria-expanded="true">${ic("chev")}${g.f}/<span class="n">${g.items.length}</span></button>
    <ul>${g.items.map(i => `<li><a href="#note" data-note="${g.f}/${i[0]}" ${isCurrent(i[0]) ? 'aria-current="page"' : ""}>${hit(i[1])}</a></li>`).join("")}</ul></div>`).join("")
    || `<p class="no-hit">‘${esc(q)}’가 들어간 제목이 없어요.</p>`;
  $$(".folder > button").forEach(b => b.onclick = () => b.setAttribute("aria-expanded", !b.parentElement.classList.toggle("closed")));
}
const isCurrent = file => (screen === "note" && file === "reflog.md") || (screen === "txt" && file === "basic-commands.txt");
$("#q").oninput = renderTree;
const pinned = () => body.classList.contains("menu-pinned") && innerWidth >= 1100;
function openMenu(open) {
  if (pinned() && !open) return;
  if (open) closeAll("menu");
  // 휴대폰·태블릿: 화면을 덮는 글 목록은 기기 뒤로 가기로 닫히게 기록을 하나 쌓는다 (D-96)
  if (!EMBED && compact()) { if (open && !history.state?.panel) { keepY(); history.pushState({ panel: 1, app: 1 }, "", location.hash); } else if (!open && history.state?.panel) return history.back(); }
  body.classList.toggle("menu-open", open);
  $$('[data-do="menu"]').forEach(b => b.setAttribute("aria-expanded", open));
  if (open) $("#closeBtn").focus({ preventScroll: true });
}
$("#closeBtn").onclick = () => { openMenu(false); $$('[data-do="menu"]').find(b => b.offsetParent)?.focus(); };
$("#scrim").onclick = () => openMenu(false);
$("#pinBtn").onclick = e => { const on = body.classList.toggle("menu-pinned"); e.currentTarget.setAttribute("aria-pressed", on); body.classList.toggle("menu-open", on); };

/* ===== 물음 창과 알림 ===== */
let dlgN = 0;
function dialog(html, { big = false, onSetup, stack = false } = {}) {
  if (!stack) $$("dialog").forEach(x => x.remove()); // stack: 열린 창 위에 확인 창을 겹쳐 띄운다
  const d = document.createElement("dialog");
  d.className = big ? "big" : ""; d.innerHTML = html;
  d.addEventListener("close", () => { d.remove(); window.kbCheck?.(); });
  body.append(d); d.showModal();
  const h = $("h2", d); h.tabIndex = -1; h.id = "dlgH" + ++dlgN; d.setAttribute("aria-labelledby", h.id); h.focus({ preventScroll: true });
  $$("[data-x]", d).forEach(b => b.onclick = () => d.close());
  // 어두운 바깥(창 밖)을 누르거나 터치하면 닫는다 = [취소]와 같음 (D-73).
  // 창 안에서 누른 채 바깥에서 떼는 경우(글자 드래그 등)는 닫지 않으려고 누를 때와 뗄 때 모두 바깥인지 본다.
  // 창마다 d.onDim이 있으면 닫는 대신 그것을 부른다(예: 본문 수정 창에 고친 내용이 있으면 먼저 묻기).
  const outside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let downOut = false;
  d.addEventListener("pointerdown", e => downOut = outside(e));
  d.addEventListener("click", e => { if (downOut && outside(e)) d.onDim ? d.onDim() : d.close(); downOut = false; });
  onSetup?.(d); return d;
}
// 버튼: [글자, 할 일, 모양]
function ask(title, text, buttons, { stack = false } = {}) {
  return dialog(`<h2>${title}</h2>${text ? `<p>${text}</p>` : ""}<div class="dlg-acts">${buttons.map((b, i) => `<button class="btn wide ${b[2] || ""}" data-i="${i}">${b[0]}</button>`).join("")}</div>`,
    { stack, onSetup: d => $$("[data-i]", d).forEach(b => b.onclick = () => { d.close(); d.remove(); buttons[b.dataset.i][1]?.(); }) });
}
let toastTimer;
function toast(text, buttons = [], { stay = false, stack = false, ms = 6000 } = {}) {
  $(".toast")?.remove(); clearTimeout(toastTimer);
  const t = document.createElement("div");
  t.className = "toast" + (stack ? " stack" : ""); t.setAttribute("role", "status");
  t.innerHTML = `<span>${text}</span>${buttons.length ? `<div>${buttons.map((b, i) => `<button data-i="${i}">${b[0]}</button>`).join("")}</div>` : ""}`;
  $$("button", t).forEach(b => b.onclick = () => { t.remove(); buttons[b.dataset.i][1]?.(); });
  body.append(t);
  if (!stay && !EMBED) toastTimer = setTimeout(() => t.remove(), ms);
}
function closeAll(except) {
  if (except !== "view") openView(false);
  if (except !== "account") openAccount(false);
  if (except !== "memo" && phone()) openMemo(false);
  if (except !== "menu") openMenu(false);
}
function openAccount(open) { $("#account").hidden = !open; $("#accountBtn").setAttribute("aria-expanded", open); }

/* ===== 본문 블록: 고르기, 메모 표시, 책갈피 ===== */
const plain = el => { const c = el.cloneNode(true); $$(".memo-dot,.ribbon,.lang", c).forEach(x => x.remove()); return c.textContent.trim(); };
// 화면의 글을 md 원문 모양으로 되돌린다 (시안용. 실제로는 원문을 그대로 쓴다)
function source(el) {
  const c = el.cloneNode(true); $$(".memo-dot,.ribbon,.lang", c).forEach(x => x.remove());
  if (el.tagName === "PRE") return "```bash\n" + c.textContent + "\n```";
  $$("code", c).forEach(x => x.replaceWith("`" + x.textContent + "`"));
  $$("strong", c).forEach(x => x.replaceWith("**" + x.textContent + "**"));
  $$("em", c).forEach(x => x.replaceWith("*" + x.textContent + "*"));
  return ({ H2: "## ", H3: "### " }[el.tagName] || "") + c.textContent.trim();
}
// 고친 md를 화면에 되돌려 넣는다. 빈 줄로 나뉘면 새 블록이 된다 (시안용 간단 변환)
function putSource(el, md) {
  if (["LI", "BLOCKQUOTE"].includes(el.tagName)) { el.innerHTML = inline(md).replace(/\n+/g, "<br>"); return; }
  const parts = md.trim().match(/```[\s\S]*?\n```|(?:(?!\n\s*\n|```)[\s\S])+/g).map(x => x.trim()).filter(Boolean);
  const made = parts.map(x => {
    const h = x.match(/^(#{2,3}) (.*)$/), n = document.createElement(x.startsWith("```") ? "pre" : h ? "h" + h[1].length : "p");
    if (n.tagName === "PRE") { n.innerHTML = '<span class="lang">bash</span><code></code>'; $("code", n).textContent = x.replace(/^```\w*\n|\n```$/g, ""); } else n.innerHTML = inline(h ? h[2] : x);
    return n;
  });
  const owners = new Map(memos.map(m => [m, blockOf(m)])); // 블록 수가 달라져도 다른 메모가 제자리에 붙어 있게
  el.replaceWith(...made); markBlocks();
  owners.forEach((o, m) => { if (o) m.b = blocks().indexOf(o === el ? made.find(n => n.tagName === el.tagName) || made[0] : o); });
}
const inline = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
const blocks = () => $$("#main [data-b]");
const markBlocks = () => $$("#main .body > p:not([data-static]), #main .body > h2, #main .body > h3, #main .body > pre, #main .body > blockquote, #main .body li").forEach((e, i) => e.dataset.b = i);
const blockOf = m => m.b === undefined ? null : typeof m.b === "string" ? $$("#main .body li")[+m.b.split(":")[1]] : blocks()[m.b];
const quoteOf = m => m.lost ? m.quote : blockOf(m) ? plain(blockOf(m)) : "";
const readingScreen = () => !!$("#main .body[data-read]");
const guide = () => screen === "guide";

function drawMarks() {
  $$(".memo-dot").forEach(x => x.remove());
  const count = new Map();
  memos.forEach(m => { const el = !m.lost && blockOf(m); if (el) count.set(el, [...(count.get(el) || []), m]); });
  count.forEach((ms, el) => {
    const b = document.createElement("button");
    b.className = "memo-dot"; b.textContent = ms.length; b.setAttribute("aria-label", `메모 ${ms.length}개 열기`);
    b.onclick = e => { e.stopPropagation(); nowMemo = null; nowBlk = el; filter = "all"; openMemo(true); $(".memo.now")?.scrollIntoView({ block: "nearest" }); };
    el.append(b);
  });
  const n = memos.length;
  $$(".memo-n").forEach(x => x.textContent = n || "");
  $$('[data-do="memo"]').forEach(b => b.setAttribute("aria-label", n ? `메모 ${n}개` : "메모"));
  const lost = memos.filter(m => m.lost), box = $("#lostBox");
  if (box) {
    box.hidden = !lost.length;
    box.innerHTML = `<h2>위치를 못 찾은 메모</h2><p>노트가 바뀌어서 원래 문단을 찾지 못했어요.</p><ul class="memos">${lost.map(m => memoItem(m, true)).join("")}</ul>`;
  }
}
function pick(els) {
  $$(".sel").forEach(e => e.classList.remove("sel")); $(".block-bar")?.remove(); sel = els;
  if (!els?.length) { extending = false; return; }
  els.forEach(e => e.classList.add("sel"));
  const bar = document.createElement("div"); bar.className = "block-bar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "고른 블록");
  bar.innerHTML = extending
    ? `<span class="hint" style="flex:1">마지막 문단을 눌러 주세요</span><button class="icon-btn" data-c aria-label="고르기 취소">${ic("x")}</button>`
    : `<button class="btn small primary" data-m>메모 쓰기</button>${compact() ? `${els.length > 1 ? `<span class="hint">${els.length}개 고름</span>` : ""}<button class="btn small" data-r>범위 늘리기</button>` : `<span class="hint">${els.length > 1 ? `${els.length}개 고름` : "Shift+클릭으로 더 고르기"}</span>`}<button class="icon-btn" data-c aria-label="고르기 취소">${ic("x")}</button>`;
  $("[data-m]", bar)?.addEventListener("click", () => { const el = els[0]; startDraft({ type: "block", b: blocks().indexOf(el), quote: els.map(plain).join(" ") }); pick(null); });
  $("[data-r]", bar)?.addEventListener("click", () => { extending = true; pick(els); });
  $("[data-c]", bar).onclick = () => pick(null);
  body.append(bar);
  const r = els.at(-1).getBoundingClientRect();
  bar.style.top = r.bottom + scrollY + 12 + "px"; bar.style.left = r.left + scrollX - 5 + "px";
}
function pickRange(a, b) {
  const all = blocks(), [i, j] = [all.indexOf(a), all.indexOf(b)].sort((x, y) => x - y);
  extending = false; pick(all.slice(i, j + 1));
}
// Shift+클릭은 브라우저가 글자 선택을 늘리는 기본 동작이 있어, 문단을 고른 상태에서는 막는다
$("#main").addEventListener("mousedown", e => {
  if (e.shiftKey && sel?.length && e.target.closest("[data-b]") && !e.target.closest("a, button, summary")) e.preventDefault();
});
$("#main").addEventListener("click", e => {
  const el = e.target.closest("[data-b]");
  if (!el || e.target.closest("a, button, summary")) return;
  if (sel?.length && (extending || e.shiftKey)) { getSelection().removeAllRanges(); return pickRange(sel[0], el); }
  if (String(getSelection())) return; // 글자를 드래그해 고르는 중이면 문단을 고르지 않는다
  pick(sel?.length === 1 && sel[0] === el ? null : [el]);
  if (!drawer.hidden) { nowMemo = null; nowBlk = sel?.length && memos.some(m => !m.lost && blockOf(m) === el) ? el : null; renderMemos(); $(".memo.now")?.scrollIntoView({ block: "nearest" }); }
});
// 문단 말고 다른 곳을 누르면(터치 포함) 고른 문단과 [메모 쓰기] 막대를 닫는다 (D-71)
document.addEventListener("click", e => {
  if (sel?.length && !e.target.closest("[data-b], .block-bar")) pick(null);
});
// 떠 있는 창이 열려 있을 때 본문을 누르면 창만 닫고 블록은 고르지 않는다
$("#main").addEventListener("click", e => {
  if (sheet.hidden && $("#account").hidden) return;
  e.stopPropagation(); e.preventDefault(); openView(false); openAccount(false);
}, true);
function topBlock() { const y = Math.max($(".topbar").getBoundingClientRect().bottom, 0) + 28; return blocks().find(e => e.getBoundingClientRect().bottom > y); }
function toggleBookmark() {
  const old = $$(".ribbon").find(r => { const y = r.getBoundingClientRect().top; return y > 0 && y < innerHeight; });
  if (old) { old.remove(); toast("책갈피를 뺐어요"); } else {
    const el = topBlock(); if (!el) return;
    el.insertAdjacentHTML("afterbegin", `<span class="ribbon" aria-hidden="true">${ic("mark")}</span>`);
    toast("여기에 책갈피를 꽂았어요", [["취소", () => { $(".ribbon", el)?.remove(); syncBookmark(); }]]);
  }
  syncBookmark();
}
function syncBookmark() {
  const on = $$(".ribbon").some(r => { const y = r.getBoundingClientRect().top; return y > 0 && y < innerHeight; });
  $$('[data-do="bookmark"]').forEach(b => { b.setAttribute("aria-pressed", on); });
}

/* ===== 메모 창 ===== */
const drawer = $("#drawer");
function openMemo(open) {
  const was = drawer.hidden; drawer.hidden = !open; body.classList.toggle("memo-open", open);
  if (open && was) requestAnimationFrame(() => { if (!$(".memo.now")) $("#drawerBody").scrollTop = 0; });
  $$('[data-do="memo"]').forEach(b => b.setAttribute("aria-expanded", open));
  if (open) { openView(false); openAccount(false); renderMemos(); } else { nowMemo = null; nowBlk = null; noteOpen = false; picking = false; picked = new Set(); }
}
// 휴대폰·태블릿: 메모 창 머리(손잡이)를 아래로 밀면 닫힌다. 4분의 1 넘게 내리거나 빠르게 밀면 닫고, 아니면 제자리 (D-97)
(() => {
  const head = $("#drawer .sheet-head"); let y0 = null, dy = 0, t0 = 0;
  head.addEventListener("pointerdown", e => { if (!compact() || e.target.closest("button")) return; y0 = e.clientY; dy = 0; t0 = Date.now(); head.setPointerCapture(e.pointerId); drawer.classList.add("dragging"); });
  head.addEventListener("pointermove", e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); drawer.style.transform = `translateY(${dy}px)`; });
  const end = () => {
    if (y0 === null) return; y0 = null; drawer.classList.remove("dragging");
    if (dy > drawer.offsetHeight / 4 || (dy > 30 && dy / (Date.now() - t0) > .5)) { drawer.style.transform = "translateY(100%)"; setTimeout(() => { openMemo(false); drawer.style.transform = ""; }, 200); }
    else drawer.style.transform = "";
  };
  head.addEventListener("pointerup", end); head.addEventListener("pointercancel", end);
})();
function memoItem(m, bottom, inGroup) {
  const q = inGroup && !m.lost ? "" : quoteOf(m), now = !bottom && (m.id === nowMemo || (nowBlk && !m.lost && blockOf(m) === nowBlk));
  const pk = picking && !bottom, on = pk && picked.has(m.id);
  return `<li class="memo ${m.lost ? "lost" : ""} ${m.type === "note" ? "note" : ""} ${now && !pk ? "now" : ""} ${pk ? "picking" : ""} ${on ? "picked" : ""}" data-id="${m.id}">
    ${pk ? `<input type="checkbox" class="pick-box" data-a="pick" ${on ? "checked" : ""} aria-label="이 메모 고르기: ${esc(cut(m.text))}">` : ""}<button class="memo-go" data-a="${pk ? "pick" : "go"}" ${pk ? `aria-pressed="${on}"` : ""}>
      ${m.lost || (m.type === "note" && !inGroup) || m.applied ? `<span class="label">${m.lost ? `<svg class="i" role="img" aria-label="위치를 못 찾은 메모"><title>위치를 못 찾은 메모</title><use href="#i-lost"/></svg>` : ""}${m.type === "note" && !inGroup ? "이 글에 대한 메모" : ""}${m.applied ? '<span class="tag">적용함</span>' : ""}</span>` : ""}
      ${q ? `<span class="quote">${esc(q)}</span>` : ""}<p>${esc(m.text)}</p></button>
    <div class="acts">${m.lost ? `<button class="link-btn" data-a="reattach">다시 붙이기</button><button class="link-btn" data-a="tonote">글에 대한 메모로 바꾸기</button>` : `<button class="link-btn" data-a="edit">수정</button>${m.type === "block" && !m.applied ? '<button class="link-btn" data-a="apply">본문에 적용</button>' : ""}`}
      <button class="link-btn danger" data-a="del">지우기</button></div></li>`;
}
// 정렬: 최신순, 오래된순, 블록별 (D-93). 이 글에 대한 메모(글 전체 메모)는 늘 맨 위 (D-91)
// 이 글에 대한 메모는 소제목이 있는 상자로 묶고 화살표로 접고 편다 (D-95)
const noteSection = notes => `<section class="note-sec"><button class="note-head" data-do="note-fold" aria-expanded="${!noteFold}"><span>이 글에 대한 메모</span><span class="mg-n">${notes.length}</span>${ic("chev")}</button>${noteFold ? "" : `<ul class="memos">${notes.map(m => memoItem(m, false, true)).join("")}</ul>`}</section>`;
function memoListHTML(list) {
  const byOld = (a, b) => a.id - b.id;
  if (memoSort !== "block") {
    const o = memoSort === "new" ? (a, b) => b.id - a.id : byOld, notes = list.filter(m => m.type === "note").sort(o), rest = list.filter(m => m.type !== "note").sort(o);
    return `${notes.length ? noteSection(notes) : ""}${rest.length ? `<ul class="memos">${rest.map(m => memoItem(m)).join("")}</ul>` : ""}`;
  }
  const groups = [], notes = list.filter(m => m.type === "note").sort(byOld), lost = list.filter(m => m.lost).sort(byOld);
  blocks().forEach(el => { const ms = list.filter(m => m.type !== "note" && !m.lost && blockOf(m) === el).sort(byOld); if (ms.length) groups.push([plain(el), ms, "quote"]); });
  if (lost.length) groups.push(["위치를 못 찾은 메모", lost, "label"]);
  return (notes.length ? noteSection(notes) : "") + groups.map(([h, ms, k]) => `<section class="mgroup">${k === "quote" ? `<span class="quote">${esc(h)}</span>` : `<span class="mg-h">${h}</span>`}<span class="mg-n">메모 ${ms.length}개</span><ul class="memos">${ms.map(m => memoItem(m, false, true)).join("")}</ul></section>`).join("");
}
// 메모 보기 새 구성 (시안 2, 검토 중). 기존 구성은 그대로 두고 장면 memo-v2*에서만 쓴다
function memoV2HTML(lost, blockDraft, composerHTML) {
  const notes = memos.filter(m => m.type === "note").sort((a, b) => a.id - b.id), rest = memos.filter(m => m.type !== "note");
  const o = memoSort === "old" ? (a, b) => a.id - b.id : (a, b) => b.id - a.id;
  const lostOnly = filter === "lost";
  const fold = noteFold && !picking;
  const noteBox = `<section class="note-sec v2"><button class="note-head" data-do="note-fold" aria-expanded="${!fold}" ${picking ? "disabled" : ""}><span>이 글에 대한 메모</span><span class="mg-n">${notes.length}</span>${ic("chev")}</button>
    ${fold ? "" : `<div class="note-body">${notes.length ? `<ul class="memos">${notes.map(m => memoItem(m, false, true)).join("")}</ul>` : '<p class="note-empty">아직 없어요. 글 전체를 다시 읽고 든 생각을 남겨 보세요.</p>'}
      ${picking ? "" : `<button class="note-write" data-do="note-memo" aria-expanded="${noteOpen && !blockDraft}" aria-controls="memoText">${ic("memo")}<span>이 글에 대한 메모 쓰기</span>${!noteOpen && hasDraft() && !blockDraft ? "<small>쓰던 메모 있음</small>" : ""}${ic("chev")}</button>`}
      ${noteOpen && !blockDraft && !picking ? composerHTML(true) : ""}</div>`}</section>`;
  let listHTML;
  if (lostOnly) listHTML = `<ul class="memos">${lost.sort(o).map(m => memoItem(m)).join("")}</ul>`;
  else if (memoSort === "block") listHTML = memoListHTML(rest);
  else {
    const placed = rest.filter(m => !m.lost).sort(o), lostMs = lost.sort(o);
    listHTML = `${placed.length ? `<ul class="memos">${placed.map(m => memoItem(m)).join("")}</ul>` : ""}${lostMs.length ? `<p class="lost-h">${ic("lost")}위치를 못 찾은 메모 <span class="mg-n">${lostMs.length}</span></p><ul class="memos">${lostMs.map(m => memoItem(m)).join("")}</ul>` : ""}`;
  }
  return `${blockDraft ? composerHTML(false) : ""}${noteBox}
    <div class="list-row"><h3 class="list-h">메모 목록 <span class="mg-n">${rest.length}</span></h3>
    <div class="list-tools"><select class="memo-sort" id="memoSort" aria-label="메모 정렬">${[["new", "최신순"], ["old", "오래된순"], ["block", "블록별"]].map(([v, t]) => `<option value="${v}" ${v === memoSort ? "selected" : ""}>${t}</option>`).join("")}</select>
      ${lost.length ? `<button class="lost-chip" data-do="lost-filter" aria-pressed="${lostOnly}" aria-label="${lostOnly ? "모든 메모 보기" : `위치를 못 찾은 메모 ${lost.length}개만 보기`}" title="${lostOnly ? "모든 메모 보기" : "위치를 못 찾은 메모만 보기"}">${ic("lost")}<span>${lost.length}</span></button>` : ""}
      ${memos.length && !picking ? `<button class="icon-btn trash-btn" data-do="memo-del-menu" aria-label="메모 지우기" title="메모 지우기">${ic("trash")}</button>` : ""}</div></div>
    ${lostOnly ? `<p class="memo-count">위치를 못 찾은 메모만 보고 있어요 <button class="link-btn" data-f="all">전체 보기</button></p>` : ""}
    ${rest.length ? listHTML : '<p class="empty-note">아직 블록 메모가 없어요. 본문에서 문단을 누르면 그 부분에 메모를 달 수 있어요.</p>'}
    ${picking ? `<div class="pick-bar" role="toolbar" aria-label="고른 메모"><span aria-live="polite">${picked.size ? `${picked.size}개 골랐어요` : "지울 메모를 골라 주세요"}</span><button class="btn small" data-do="pick-all">${picked.size === memos.length ? "모두 풀기" : "모두 고르기"}</button><button class="btn small" data-do="pick-cancel">취소</button><button class="btn small danger" data-do="pick-del" ${picked.size ? "" : 'aria-disabled="true"'}>지우기</button></div>` : ""}`;
}
function renderMemos() {
  const lost = memos.filter(m => m.lost), list = filter === "lost" ? lost : memos, blockDraft = !!draft?.quote, composer = blockDraft || noteOpen;
  const st = {
    "": [guide() ? "페이지를 떠나면 사라져요" : "쓰는 동안 이 기기에 임시로 보관돼요", ""],
    saving: ["저장 중…", ""],
    fail: ["저장하지 못했어요. 쓰던 메모는 그대로 있어요. 인터넷 연결을 확인하고 다시 저장해 주세요.", "bad"],
  }[saveState];
  const keepY = $("#drawerBody").scrollTop; // 다시 그려도 보던 자리를 지킨다
  // 이 글에 대한 메모는 화살표 토글로 쓰는 칸을 열고 닫는다. 닫아도 쓰던 내용은 그대로 둔다 (D-92)
  const composerHTML = (inNote) => `<div class="composer ${inNote ? "in-note" : ""}">
      ${draft?.quote ? `<span class="quote">${esc(draft.quote)}</span>` : ""}
      <textarea class="input" id="memoText" aria-label="${draft?.quote ? "블록 메모" : "이 글에 대한 메모"}" placeholder="${draft?.quote ? "이 부분을 다시 읽으며 든 생각" : "이 글 전체를 다시 읽으며 든 생각"}" ${saveState === "saving" ? "readonly" : ""}>${esc(draft?.text || "")}</textarea>
      <div class="row"><p class="status ${st[1]}" role="status">${st[0]}</p>
        <span class="btns">${blockDraft || draft?.id ? '<button class="btn small" data-a="cancel">취소</button>' : ""}<button class="btn small primary" id="memoSave" title="Ctrl+Enter" ${saveState === "saving" ? "disabled" : draft?.text?.trim() ? "" : 'aria-disabled="true"'}>${saveState === "fail" ? "다시 저장" : guide() ? "남기기" : "메모 저장"}</button></span></div>
    </div>`;
  $("#drawer .sheet-head h2").textContent = memoV2 ? (picking ? "지울 메모 고르기" : "메모 보기") : "이 글의 메모";
  $("#drawerBody").classList.toggle("v2", memoV2); $("#drawerBody").classList.toggle("picking", picking);
  $("#drawerBody").innerHTML = memoV2 ? memoV2HTML(lost, blockDraft, composerHTML) : `
    ${blockDraft ? "" : `<button class="note-toggle" data-do="note-memo" aria-expanded="${noteOpen}" aria-controls="memoText">${ic("memo")}<span>이 글에 대한 메모 쓰기</span>${!noteOpen && hasDraft() ? "<small>쓰던 메모 있음</small>" : ""}${ic("chev")}</button>`}
    ${composer ? `<div class="composer">
      ${draft?.quote ? `<span class="quote">${esc(draft.quote)}</span>` : ""}
      <textarea class="input" id="memoText" aria-label="${draft?.quote ? "블록 메모" : "이 글에 대한 메모"}" placeholder="${draft?.quote ? "이 부분을 다시 읽으며 든 생각" : "이 글 전체를 다시 읽으며 든 생각"}" ${saveState === "saving" ? "readonly" : ""}>${esc(draft?.text || "")}</textarea>
      <div class="row"><p class="status ${st[1]}" role="status">${st[0]}</p>
        <span class="btns">${blockDraft || draft?.id ? '<button class="btn small" data-a="cancel">취소</button>' : ""}<button class="btn small primary" id="memoSave" title="Ctrl+Enter" ${saveState === "saving" ? "disabled" : draft?.text?.trim() ? "" : 'aria-disabled="true"'}>${saveState === "fail" ? "다시 저장" : guide() ? "남기기" : "메모 저장"}</button></span></div>
    </div>` : ""}
    <div class="memo-tools">
      <p class="memo-count">${filter === "lost" ? `위치를 못 찾은 메모 ${lost.length}개 <button class="link-btn" data-f="all">전체 보기</button>` : `메모 ${memos.length}개`}</p>
      <span class="tools-end"><select class="memo-sort" id="memoSort" aria-label="메모 정렬">${[["new", "최신순"], ["old", "오래된순"], ["block", "블록별"]].map(([v, t]) => `<option value="${v}" ${v === memoSort ? "selected" : ""}>${t}</option>`).join("")}</select>
        ${memos.length ? `<button class="icon-btn trash-btn" data-do="memo-clear" aria-label="이 글의 메모 모두 지우기" title="이 글의 메모 모두 지우기">${ic("trash")}</button>` : ""}</span></div>
    ${list.length ? memoListHTML(list) : `<p class="empty-note">${filter === "lost" ? "위치를 못 찾은 메모가 없어요." : "아직 메모가 없어요. 본문에서 문단을 누르면 그 부분에 메모를 달 수 있어요. 글 전체에 남기려면 위의 [이 글에 대한 메모 쓰기]를 누르세요."}</p>`}`;
  $("#drawerBody").scrollTop = keepY; window.kbCheck?.();
  $("#memoSort").onchange = e => { memoSort = e.target.value; renderMemos(); };
  const t = $("#memoText");
  if (t) {
    t.oninput = () => { draft = { type: "note", ...draft, text: t.value }; $("#memoSave").setAttribute("aria-disabled", !t.value.trim()); };
    $("#memoSave").onclick = () => $("#memoSave").getAttribute("aria-disabled") === "true" ? (toast("메모 내용을 먼저 써 주세요", [], { ms: 2000 }), t.focus()) : saveMemo();
  }
  $('[data-a="cancel"]', drawer)?.addEventListener("click", () => { draft = null; noteOpen = false; saveState = ""; renderMemos(); });
  $$("[data-f]", drawer).forEach(b => b.onclick = () => { filter = b.dataset.f; renderMemos(); });
  const lc = $("#lostChip"); lc.hidden = !lost.length || memoV2; $("span", lc).textContent = lost.length;
  lc.setAttribute("aria-pressed", filter === "lost"); lc.setAttribute("aria-label", filter === "lost" ? "모든 메모 보기" : `위치를 못 찾은 메모 ${lost.length}개만 보기`); lc.title = filter === "lost" ? "모든 메모 보기" : "위치를 못 찾은 메모만 보기";
}
// 메모 창이 아래에서 올라오는 기기에서는 그 블록을 창 위로 올려 가려지지 않게 한다
function showBlock(el) {
  if (!el) return;
  if (compact()) { quiet = true; scrollTo(0, el.getBoundingClientRect().top + scrollY - (phone() ? 72 : 90)); } else el.scrollIntoView({ block: "center" });
}
// 목록에서 고른 메모의 블록을 1초 남짓 옅은 초록으로 표시했다가 지운다. 문단 고르기(초록 테두리)와 다르게 보이게 (D-95)
function flash(el) {
  clearTimeout(el._f); el.classList.remove("flash", "flash-out"); void el.offsetWidth; el.classList.add("flash");
  el._f = setTimeout(() => { el.classList.add("flash-out"); el._f = setTimeout(() => el.classList.remove("flash", "flash-out"), 1500); }, 1200);
}
// 휴대폰에서 처음 메모를 눌러 이동했을 때 한 번만, 창을 열어 둔 것과 바꾸는 방법을 알린다 (D-97)
function tellStay() {
  if (!phone() || !memoStay || store.get("stayTold")) return;
  store.set("stayTold", "1");
  toast("메모 창을 열어 둔 채 이동했어요", [["닫히게 바꾸기", () => { memoStay = false; store.set("memoStay", "off"); openMemo(false); toast("다음부터 메모를 누르면 창이 닫혀요. 내 계정에서 다시 바꿀 수 있어요."); }]]);
}
function startDraft(d) { draft = d; if (!d.quote) noteOpen = true; saveState = ""; filter = "all"; openMemo(true); if (compact() && d.type === "block") showBlock(blockOf(d)); $("#drawerBody").scrollTop = 0; $("#memoText").focus({ preventScroll: true }); }
const hasDraft = () => !!draft?.text?.trim();
function saveMemo(after) {
  saveState = "saving"; renderMemos();
  setTimeout(() => {
    const { id, ...m } = { ...draft, id: draft.id || Date.now() };
    memos = memos.some(x => x.id === id) ? memos.map(x => x.id === id ? { ...x, ...m } : x) : [{ id, ...m }, ...memos];
    draft = null; noteOpen = false; saveState = ""; nowMemo = id; nowBlk = null; drawMarks(); renderMemos();
    toast(guide() ? "메모를 남겼어요. 페이지를 떠나면 사라져요." : "메모를 저장했어요");
    if (typeof after === "function") after();
  }, 700);
}
document.addEventListener("click", e => {
  const btn = e.target.closest(".memo [data-a]"); if (!btn) return;
  const id = +btn.closest(".memo").dataset.id, m = memos.find(x => x.id === id); if (!m) return;
  const redraw = () => { drawMarks(); if (!drawer.hidden) renderMemos(); };
  ({
    pick() { picked.has(id) ? picked.delete(id) : picked.add(id); renderMemos(); $(`.memo[data-id="${id}"] .memo-go`)?.focus({ preventScroll: true }); },
    go() { nowMemo = id; nowBlk = null; if (!drawer.hidden) renderMemos(); const el = blockOf(m); if (phone() && !memoStay && el) openMemo(false); if (el) { showBlock(el); flash(el); tellStay(); } },
    edit() { startDraft({ ...m, quote: quoteOf(m) }); },
    apply() { openEdit(m); },
    del() { askDel(m, () => { memos = memos.filter(x => x !== m); if (nowMemo === id) nowMemo = null; redraw(); toast("메모를 지웠어요"); }); },
    tonote() { m.text = `${m.text}`; m.type = "note"; m.lost = false; delete m.quote; redraw(); toast("글에 대한 메모로 바꿨어요"); },
    reattach() { if (phone()) openMemo(false); toast("메모를 붙일 문단을 눌러 주세요", [["취소"]], { stay: true });
      const on = ev => { const el = ev.target.closest("[data-b]"); if (!el) return; ev.stopPropagation(); $("#main").removeEventListener("click", on, true); m.b = blocks().indexOf(el); m.lost = false; redraw(); toast("메모를 다시 붙였어요"); };
      $("#main").addEventListener("click", on, true); },
  })[btn.dataset.a]?.();
});

/* ===== 본문 수정 ===== */
// 글자 단위 비교: 앞뒤 같은 부분을 잘라 내고 가운데만 비교한다
function diff(a, b) {
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  while (e < a.length - s && e < b.length - s && a.at(-1 - e) === b.at(-1 - e)) e++;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e), n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [["", a.slice(0, s)]], add = (t, c) => out.at(-1)[0] === t ? out.at(-1)[1] += c : out.push([t, c]);
  for (let i = 0, j = 0; i < n || j < m;) {
    if (i < n && j < m && A[i] === B[j]) { add("", A[i]); i++; j++; }
    else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) add("del", A[i++]);
    else add("ins", B[j++]);
  }
  add("", a.slice(a.length - e));
  // 바뀐 곳 사이에 우연히 같은 한두 글자가 끼면 함께 바뀐 것으로 묶는다 (switch와 checkout의 ch)
  const tidy = []; let del = "", ins = "";
  const flush = () => { if (del) tidy.push(["del", del]); if (ins) tidy.push(["ins", ins]); del = ins = ""; };
  out.forEach(([t, c], i) => {
    if (t === "del") del += c; else if (t === "ins") ins += c;
    else if (c.length < 3 && !/\s/.test(c) && (del || ins) && i < out.length - 1) { del += c; ins += c; }
    else { flush(); tidy.push([t, c]); }
  });
  flush();
  return tidy.map(([t, c]) => t ? `<${t}>${esc(c)}</${t}>` : esc(c)).join("");
}
function openEdit(m, { text, changed, pickWord, press } = {}) {
  const el = blockOf(m), src = source(el), start = text ?? src;
  dialog(`<form method="dialog">
    <div class="sheet-head"><h2>본문 수정</h2><button type="button" class="icon-btn" data-x aria-label="닫기">${ic("x")}</button></div>
    <div class="edit">
      ${changed ? `<div class="warn" role="alert"><strong>글이 바뀌었어요</strong>수정하는 동안 다른 곳에서 이 글이 바뀌어서 적용하지 않았어요. 수정한 내용은 그대로 있어요.<br><button type="button" class="btn small" id="reload">새 내용으로 다시 보기</button></div>` : ""}
      <h3>내 메모</h3>
      <p class="memo-src">${esc(m.text)}</p>
      <div class="ins" role="group" aria-label="메모 내용 넣기"><button type="button" class="link-btn" data-put="front">앞에 넣기</button><button type="button" class="link-btn" data-put="back">뒤에 넣기</button><button type="button" class="link-btn" data-put="swap">전체 바꾸기</button></div>
      <h3><label for="editText">수정할 내용</label><button type="button" class="link-btn" id="editUndo" disabled>되돌리기</button></h3>
      <textarea class="input" id="editText" aria-describedby="pickHint">${esc(start)}</textarea>
      <p class="status pick-hint" id="pickHint" role="status"></p>
      <h3>바뀌는 글자</h3>
      <p class="diff" id="diff" aria-live="polite"></p>
      <p class="legend"><span class="diff" style="padding:0;border:0;font-size:inherit"><del>지운 글자</del>  <ins>더한 글자</ins></span></p>
    </div>
    <div class="big-foot"><p class="status">${guide() ? "이 화면에서만 바뀌고, 페이지를 떠나면 사라져요." : "적용하면 이 글의 본문이 바뀌어요."}</p>
      <button type="button" class="btn" data-x>취소</button><button type="button" class="btn primary" id="applyEdit">적용</button></div></form>`,
    { big: true, onSetup: d => {
      // 고친 내용이 있으면 바깥을 누르거나 Esc를 눌렀을 때 바로 닫지 않고 지울지 묻는다. 없으면 그냥 닫는다 (D-74, 정책 4-20)
      const askClose = () => ask("창을 닫을까요?", "수정한 내용이 사라져요.", [["닫기", () => d.close(), "primary"], ["계속 수정하기"]], { stack: true });
      d.onDim = () => $("#editText", d).value !== src ? askClose() : d.close();
      d.addEventListener("cancel", e => { if ($("#editText", d).value !== src) { e.preventDefault(); askClose(); } });
      $$("[data-x]", d).forEach(b => b.onclick = d.onDim); // [×]·[취소]도 같은 규칙 (D-103)
      // 기기 뒤로 가기도 창 닫기와 같다: 열 때 기록을 하나 쌓고, 닫히면 그 기록을 되돌린다 (D-104)
      if (!EMBED) { history.pushState({ ...(history.state || {}), dlg: 1 }, "", location.hash); d.addEventListener("close", () => { if (history.state?.dlg) history.back(); }); }
      const t = $("#editText", d), show = () => { const same = t.value === src; $("#diff", d).innerHTML = same ? '<span style="color:var(--ink-muted)">아직 바뀐 글자가 없어요.</span>' : diff(src, t.value); $("#applyEdit", d).disabled = same || !!$(".warn", d); };
      // 되돌리기: 버튼을 누를 때와 글자를 고칠 때의 직전 내용을 쌓아 둔다
      const past = []; let prev = t.value, typedAt = 0;
      const remember = typed => { if (!typed || Date.now() - typedAt > 800) past.push(prev); typedAt = typed ? Date.now() : 0; };
      const grow = () => { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, innerHeight * .45) + "px"; }; // 수정 내용이 잘리지 않게 칸을 늘린다
      const after = () => { grow(); prev = t.value; $("#editUndo", d).disabled = !past.length; show(); picked(); };
      const range = () => [t.selectionStart, t.selectionEnd];
      const picked = () => {
        const [a, b] = range(), w = t.value.slice(a, b), on = !!w.trim();
        $('[data-put="swap"]', d).textContent = on ? "고른 글자 바꾸기" : "전체 바꾸기"; $('[data-put="swap"]', d).classList.toggle("on", on);
        $("#pickHint", d).innerHTML = on ? `바꿀 부분: <b>${esc(w.length > 24 ? w.slice(0, 24) + "…" : w)}</b>` : "원하는 내용으로 직접 수정할 수 있어요. 일부만 골라 메모 내용으로 바꿀 수도 있어요.";
      };
      const put = how => {
        const [a, b] = range(), all = !t.value.slice(a, b).trim(), gap = ["PRE", "H2", "H3"].includes(el.tagName) ? "\n\n" : " ";
        remember(false);
        const [value, caret] = how === "front" ? [m.text + gap + t.value, m.text.length]
          : how === "back" ? [t.value.trimEnd() + gap + m.text, Infinity]
          : all ? [m.text, Infinity] : [t.value.slice(0, a) + m.text + t.value.slice(b), a + m.text.length];
        t.value = value; t.focus({ preventScroll: true }); t.setSelectionRange(Math.min(caret, value.length), Math.min(caret, value.length)); after();
      };
      t.oninput = () => { remember(true); after(); };
      for (const e of ["select", "keyup", "pointerup"]) t.addEventListener(e, () => setTimeout(picked));
      const onSel = () => document.activeElement === t && picked();
      document.addEventListener("selectionchange", onSel); d.addEventListener("close", () => document.removeEventListener("selectionchange", onSel));
      $$("[data-put]", d).forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => put(b.dataset.put); }); // 누르는 동안 고른 글자가 풀리지 않게
      $("#editUndo", d).onclick = () => { t.value = past.pop(); typedAt = 0; after(); t.focus({ preventScroll: true }); };
      t.setSelectionRange(0, 0); after();
      if (pickWord) { const i = t.value.indexOf(pickWord); t.focus({ preventScroll: true }); t.setSelectionRange(i, i + pickWord.length); picked(); }
      if (press) put(press);
      $("#reload", d)?.addEventListener("click", () => { $(".warn", d).remove(); show(); });
      $("#applyEdit", d).onclick = () => { // 메모는 지우지 않고 ‘적용함’만 붙인다 (D-65)
        putSource(el, t.value); m.applied = true;
        d.close(); drawMarks(); if (!drawer.hidden) renderMemos();
        toast(guide() ? "이 화면에서만 수정했어요. 메모는 그대로 있어요." : "본문을 수정했어요. 메모는 그대로 있어요.");
      };
    } });
}

/* ===== 글 고르기, 물음 모음 ===== */
function pickNote() {
  dialog(`<h2>어느 글로 옮길까요?</h2><p>고른 글에 대한 메모가 돼요.</p>
    <input class="input" type="search" placeholder="제목으로 찾기" aria-label="제목으로 찾기"><ul class="pick"></ul><div class="dlg-acts"><button class="btn wide" data-x>취소</button></div>`,
    { onSetup: d => { const q = $("input", d), draw = () => { $(".pick", d).innerHTML = FLAT.filter(n => n.title.toLowerCase().includes(q.value.trim().toLowerCase())).map(n => `<li><button><strong>${esc(n.title)}</strong><span class="path">${n.path}</span></button></li>`).join("") || '<li class="empty-note">그 제목이 들어간 글이 없어요.</li>';
      $$(".pick button", d).forEach(b => b.onclick = () => { d.close(); go("note"); toast("메모를 옮겼어요"); }); }; q.oninput = draw; draw(); } });
}
// 메모 지우기는 하나든 모두든 반드시 먼저 묻는다 (D-65)
const cut = s => esc(s.length > 40 ? s.slice(0, 40) + "…" : s);
function askDel(m, done) {
  ask("이 메모를 지울까요?", `“${cut(m.text)}”<br>지운 메모는 되돌릴 수 없어요.`, [["지우기", done, "danger"], ["취소"]]);
}
// 휴지통: 지우는 방법을 아래쪽 창에서 고른다 [골라서 지우기] [모두 지우기] (D-98)
function askDelWay() {
  dialog(`<h2>메모 지우기</h2><p>이 글의 메모 ${memos.length}개 중에서 지워요.</p><div class="dlg-acts row"><button class="btn wide" data-w="pick">골라서 지우기</button><button class="btn wide danger" data-w="all">모두 지우기</button></div>`,
    { onSetup: d => { d.classList.add("action-sheet"); $$("[data-w]", d).forEach(b => b.onclick = () => { d.close(); d.remove(); if (b.dataset.w === "all") return askClear(); picking = true; picked = new Set(); nowMemo = null; nowBlk = null; renderMemos(); $(".pick-box")?.focus(); }); } });
}
function askDelPicked() {
  const n = picked.size; if (!n) return toast("지울 메모를 먼저 골라 주세요", [], { ms: 2000 });
  const lost = memos.filter(m => picked.has(m.id) && m.lost).length;
  ask(`고른 메모 ${n}개를 지울까요?`, `${lost ? `위치를 못 찾은 메모 ${lost}개가 들어 있어요. ` : ""}지운 메모는 되돌릴 수 없어요.`,
    [["지우기", () => { memos = memos.filter(m => !picked.has(m.id)); picking = false; picked = new Set(); drawMarks(); renderMemos(); toast(`메모 ${n}개를 지웠어요`); }, "danger"], ["취소"]]);
}
function askClear() {
  const n = memos.length, lost = memos.filter(m => m.lost).length;
  ask(`이 글의 메모 ${n}개를 모두 지울까요?`, `${lost ? `위치를 못 찾은 메모 ${lost}개도 함께 지워져요. ` : ""}${hasDraft() ? "쓰고 있는 메모는 지우지 않아요. " : ""}지운 메모는 되돌릴 수 없어요.`,
    [["모두 지우기", () => { memos = []; nowMemo = null; drawMarks(); if (!drawer.hidden) renderMemos(); toast(`메모 ${n}개를 지웠어요`); }, "danger"], ["취소"]]);
}
// 계정 메뉴의 메모 지우기: 저장소별, 모두 (D-67). 반드시 개수를 알리고 묻는다
const MEMO_REPOS = [["my-id/my-til", 24], ["my-id/cs-interview", 8], ["my-id/old-notes", 3, true]];
let memoRepos = [...MEMO_REPOS];
function askClearRepo(i) {
  const [r, n] = memoRepos[i];
  ask(`<code>${r}</code>의 메모 ${n}개를 모두 지울까요?`, "다른 저장소의 메모는 그대로 있어요. 지운 메모는 되돌릴 수 없어요.",
    [["모두 지우기", () => { memoRepos = memoRepos.filter((_, j) => j !== i); show("memo-manage"); toast(`메모 ${n}개를 지웠어요`); }, "danger"], ["취소"]]);
}
function askClearEvery() {
  const n = memoRepos.reduce((s, x) => s + x[1], 0);
  ask(`메모 ${n}개를 모두 지울까요?`, `저장소 ${memoRepos.length}개의 메모가 모두 지워져요. 메모 저장소는 비어 있는 채로 남아요. 지운 메모는 되돌릴 수 없어요.`,
    [["모두 지우기", () => { memoRepos = []; show("memo-manage"); toast(`메모 ${n}개를 지웠어요`); }, "danger"], ["취소"]]);
}
const ASK = {
  move: next => ask("저장하지 않은 메모가 있어요", '<strong class="danger-text">저장하지 않은 메모는 사라져요</strong>', [["저장하고 이동", () => saveMemo(next), "primary"], ["저장하지 않고 이동", () => { draft = null; next?.(); }], ["계속 쓰기"]]),
  logout: () => ask("저장하지 않은 메모가 있어요", "로그아웃하면 이 기기에 임시로 둔 메모가 지워져요.", [["저장하고 로그아웃", () => saveMemo(() => go("guide")), "primary"], ["저장하지 않고 로그아웃", () => { draft = null; go("guide"); }, "danger"], ["취소"]]),
  conflict: () => ask("다른 곳에서 이 글의 메모가 바뀌었어요", "아직 저장하지 않았어요. 쓰던 메모는 그대로 있어요.", [["내 메모를 뒤에 붙여 저장", saveMemo, "primary"], ["바뀐 내용 보기", () => ASK.compare()], ["나중에 저장"]]),
  compare: () => dialog(`<form method="dialog"><div class="sheet-head"><h2>바뀐 내용 보기</h2><button type="button" class="icon-btn" data-x aria-label="닫기">${ic("x")}</button></div>
    <div class="edit"><div class="compare"><div><h3>GitHub에 있는 메모</h3><div class="box"><p>팀에 공유할 때는 ‘주의할 점’부터 보여 주면 좋겠다.</p><p>기간은 gc.reflogExpire 설정으로 바꿀 수 있다.</p><p class="new">회사 저장소는 gc가 매일 돌아서 30일보다 짧을 수 있음. (새로 생김)</p></div></div>
      <div><h3>내가 쓰던 메모</h3><div class="box"><p>${esc(draft?.text || "")}</p></div></div></div></div>
    <div class="big-foot"><p class="status">둘 다 남기려면 뒤에 붙여 저장하세요.</p><button type="button" class="btn" data-x>나중에 저장</button><button type="button" class="btn primary" id="append">뒤에 붙여 저장</button></div></form>`,
    { big: true, onSetup: d => $("#append", d).onclick = () => { d.close(); saveMemo(); } }),
};

/* ===== 화면 만들기 ===== */
// 저장소 카드 (D-100): 처음 홈은 펼치고, 평소에는 접은 채로. 사용자가 바꾸면 이 기기에 기억
// 저장소 카드 (D-100, D-101): 늘 펼친 채로. 처음 홈에만 연결 안내 한 줄
const repoCard = first => `<section class="repo-card"><div class="repo-head">${ic("repo")}<span class="repo-name"><code>my-id/my-til</code><small>마지막 반영 3분 전</small></span></div>
    <div class="repo-body">${first ? '<p class="repo-hi">노트를 연결했어요. README나 아래 글부터 읽어 보세요.</p>' : ""}
      <dl class="repo-stats"><div><dt>글</dt><dd>${FLAT.length}</dd></div><div><dt>분류</dt><dd>${NOTES.length}</dd></div><div><dt>메모</dt><dd>${first ? 0 : 37}</dd></div></dl>
      <p class="repo-foot"><a href="#repo-change" data-go="repo-change">저장소 바꾸기</a></p></div></section>`;
const row = (n, when) => `<li><a class="row" href="#note" data-note="${n.path}"><strong>${esc(n.title)}</strong><time>${when}</time><span class="path">${n.path}</span></a></li>`;
const state = (glyph, h, p, action = "") => `<div class="state"><div class="glyph">${glyph}</div><h1>${h}</h1><p>${p}</p>${action}</div>`;
const lostIcon = `<svg class="i" role="img" aria-label="위치를 못 찾은 메모"><title>위치를 못 찾은 메모</title><use href="#i-lost"/></svg>`;
const memoLine = (q, t, lost) => `<li class="memo ${lost ? "lost" : ""} ${q ? "" : "note"}"><button class="memo-go" data-go="memo-list">${lost ? `<span class="label">${lostIcon}</span>` : ""}${q ? `<span class="quote">${q}</span>` : '<span class="label">이 글에 대한 메모</span>'}<p>${t}</p></button></li>`;
const OLD_MEMOS = [["my-id/bokgirok-memos", "마지막 메모 2026년 3월"], ["my-id/study-memos", "마지막 메모 2025년 11월"]];
let signupMade = false;
const REPOS = [["my-id/my-til", 0], ["my-id/cs-interview", 0], ["my-id/aws-cert-notes", 1]];
// 로그인과 회원가입은 같은 화면 틀을 쓴다. 회원가입에만 단계 표시가 붙는다 (D-90)
const authPage = signup => `<div class="narrow">${signup ? steps(0) : ""}<h1>${signup ? "복기록에 가입해요" : "복기록에 로그인해요"}</h1><p>${signup ? "GitHub 계정을 연결하고 노트가 있는 저장소를 고르면 바로 읽을 수 있어요." : "가입할 때 쓴 GitHub 계정으로 로그인해요."}</p>
  <button class="btn primary wide" data-go="${signup ? "repo-first" : "home"}">${ic("gh")}${signup ? "GitHub로 가입하기" : "GitHub로 로그인"}</button>
  <p class="fine">${signup ? `이미 가입했나요? <a href="#login" data-go="login">로그인</a>` : `처음이신가요? <a href="#signup" data-go="signup">회원가입</a>`}</p>
  <p class="fine">고른 저장소만 읽어요. <a href="#privacy" data-go="privacy">개인정보 안내</a></p></div>`;
const steps = n => `<ol class="steps" aria-label="가입 단계">${["GitHub 연결", "저장소 고르기", "완료"].map((t, i) => `<li class="${i < n ? "done" : ""}" ${i === n ? 'aria-current="step"' : ""}>${t}</li>`).join("")}</ol>`;
const repoPage = ({ h, p, value = "", list, first, again, warn, back }) => `<div class="narrow">${back ? backLink() : ""}${first ? steps(1) : ""}<h1>${h}</h1><p>${p}</p>
  ${warn ? `<div class="warn" role="alert"><strong>지난번 저장소를 열 수 없어요</strong><code>my-id/old-notes</code>가 지워졌거나 GitHub에서 허락이 취소됐어요. 다시 골라 주세요.</div>` : ""}
  <div class="field"><label for="repo">저장소 이름</label><div class="with"><input class="input" id="repo" value="${value}" placeholder="my-id/my-til" autocomplete="off" spellcheck="false"><button class="btn" id="browse" aria-expanded="${!!list}">찾아보기</button></div>
    <ul class="repo-list" id="repoList" role="listbox" aria-label="연결한 저장소" ${list ? "" : "hidden"}>${REPOS.map(([r, o]) => `<li><button role="option" aria-selected="${r === value}" data-repo="${r}">${r}<span class="vis">${ic(o ? "repo" : "lock")}${o ? "공개" : "비공개"}</span></button></li>`).join("")}</ul></div>
  <p class="repo-add" style="font-size:var(--text-sm)">목록에 없나요? <a href="#repo-browse" data-go="repo-browse">GitHub에서 저장소 추가</a></p>
  ${first ? (memoPick ? `<div class="memo-picked">${ic("lock")}<span>예전 메모 저장소 <code>${memoPick}</code>를 이어 써요.</span><button class="link-btn" data-go="memo-repo-pick">바꾸기</button></div>` : `${oldMemo ? `<a class="old-memo" href="#memo-repo-pick" data-go="memo-repo-pick"><span><strong>예전에 복기록을 쓰며 남긴 메모가 있어요</strong><small>그때 쓰던 메모 저장소를 골라 이어 쓸 수 있어요.</small></span>${ic("chev")}</a>` : ""}<label class="check"><input type="checkbox" id="makeMemo"><span>메모를 둘 저장소도 함께 만들기<small>내 GitHub에 비공개 저장소 <code>my-id/bokgirok-memos</code>를 만들어 모든 메모를 모아요. 복기록은 메모 내용을 저장하지 않아요. 지금 만들지 않으면 처음 메모를 저장할 때 만들어요.</small></span></label>`) : ""}
  <button class="btn primary wide" id="repoDone" ${value ? "" : "disabled"}>${again ? "내용 보기" : "완료"}</button></div>`;

const PAGES = {
  note: () => $("#t-note").innerHTML,
  txt: () => $("#t-txt").innerHTML,
  guide: () => $("#t-guide").innerHTML,
  home: () => `<div class="article">${repoCard(false)}<a class="resume-card" href="#resume" data-go="resume"><small>이어 읽기</small><strong>reflog로 잃어버린 커밋 되찾기</strong><span class="path">git/reflog.md</span><span class="progress" role="img" aria-label="60% 읽음"><span style="width:60%"></span></span></a>
    <h2 class="home-h">최근 읽은 글</h2><ul class="rows">${row(FLAT[4], "오늘")}${row(FLAT[1], "어제")}${row(FLAT[7], "3일 전")}${row(FLAT[0], "지난주")}</ul>
    <h2 class="home-h">최근 수정된 글</h2><ul class="rows">${[2, 1, 0, 3].map(i => row(FLAT[i], FLAT[i].when)).join("")}</ul></div>`,
  // 처음 들어온 홈: 읽은 기록이 없어 이어 읽기·최근 읽은 글 대신 저장소 카드(펼침)와 README
  "home-first": () => `<div class="article">${repoCard(true)}
    <a class="start-card" href="#note" data-go="note">${ic("file")}<span><small>저장소 소개부터 읽어 보세요</small><strong>README</strong><span class="path">README.md</span></span>${ic("chev")}</a>
    <h2 class="home-h">최근 수정된 글</h2><ul class="rows">${[2, 1, 0, 3].map(i => row(FLAT[i], FLAT[i].when)).join("")}</ul></div>`,
  bookmarks: () => `<div class="article">${backLink()}<h1 class="page-h">책갈피</h1><p class="lede">누르면 꽂아 둔 자리로 가요.</p><ul class="rows">
    ${[["reflog로 잃어버린 커밋 되찾기", "되돌리기", "어제"], ["이벤트 루프 그림으로 보기", "마이크로태스크가 먼저인 이유", "11월 20일"], ["basic-commands", "grep \"찾을말\" 파일", "9월 30일"]].map(([t, w, d]) => `<li><a class="row" href="#note" data-go="bookmark"><strong>${t}</strong><time>${d}</time><span class="path" style="font-family:inherit;font-size:var(--text-sm)">${esc(w)}</span></a></li>`).join("")}</ul></div>`,
  "all-memos": () => `<div class="article">${backLink()}<h1 class="page-h">전체 메모</h1><p class="lede">누르면 그 글의 메모 자리로 가요.</p>
    <section class="group"><h2>reflog로 잃어버린 커밋 되찾기</h2><span class="path">git/reflog.md</span><ul class="memos">${memoLine("", "팀에 공유할 때는 ‘주의할 점’부터 보여 주면 좋겠다.")}${memoLine("사라진 커밋을 찾는 열쇠가 reflog(reference log, 참조 기록)다.", "‘브랜치 이름표가 움직인 일지’라고 설명하는 게 더 쉽다.")}${memoLine("stash도 사실은 커밋이라서 git fsck로 찾을 수 있다.", "stash 되살리는 방법은 따로 글로 빼기.", true)}</ul></section>
    <section class="group"><h2>클로저가 값을 기억하는 방법</h2><span class="path">javascript/closure.md</span><ul class="memos">${memoLine("함수가 만들어질 때의 바깥 변수를 함께 들고 다닌다.", "면접에서는 메모리 이야기까지 이어서 답하기.")}${memoLine("", "예제를 setTimeout 대신 이벤트 핸들러로 바꾸기.")}</ul></section>
    <a class="more" href="#orphans" data-go="orphans">원본이 없는 메모 2개</a></div>`,
  orphans: () => `<div class="article">${backLink()}<h1 class="page-h">원본이 없는 메모</h1><p class="lede">노트가 지워졌거나 크게 바뀌어 옮겨진 메모예요. 자동으로 지우지 않아요.</p>
    ${[["git/stash.md", "stash에 이름을 붙이는 습관 들이기. git stash push -m"], ["javascript/var.md", "var 이야기는 closure 글에 합치는 게 낫겠다."]].map(([p, t]) => `<section class="group"><span class="path">${p}</span><ul class="memos"><li class="memo"><p style="margin:0">${t}</p><div class="acts"><button class="link-btn" data-do="pick-note">다른 글로 옮기기</button><button class="link-btn" data-do="copy">메모 복사</button><button class="link-btn danger" data-do="orphan-del">지우기</button></div></li></ul></section>`).join("")}</div>`,
  login: () => authPage(false),
  signup: () => authPage(true),
  "login-other": () => `<div class="narrow"><h1>아직 준비 중이라 로그인할 수 없어요</h1><p>첫 화면 안내 글에서 읽기와 메모 기능을 먼저 써 볼 수 있어요.</p><button class="btn primary wide" data-go="guide">안내 글로 가기</button></div>`,
  "repo-first": () => repoPage({ h: "읽을 저장소를 골라 주세요", p: "공부 노트가 있는 GitHub 저장소 하나를 열어요. 나중에 바꿀 수 있어요.", first: true }),
  "repo-browse": () => repoPage({ h: "읽을 저장소를 골라 주세요", p: "공부 노트가 있는 GitHub 저장소 하나를 열어요. 나중에 바꿀 수 있어요.", list: true, first: true }),
  "memo-repo-pick": () => `<div class="narrow">${steps(1)}<h1>메모로 쓰던 저장소를 골라 주세요</h1><p>복기록이 만든 표시 파일이 있는 내 저장소만 보여요. 고른 저장소에 메모를 이어서 모아요.</p>
    <ul class="repo-list" role="listbox" aria-label="예전 메모 저장소">${OLD_MEMOS.map(([r, d]) => `<li><button role="option" aria-selected="${r === memoPick}" data-old="${r}">${r}<span class="vis">${ic("lock")}비공개 · ${d}</span></button></li>`).join("")}</ul>
    <p class="repo-add" style="font-size:var(--text-sm)">목록에 없나요? <a href="#memo-repo-pick" data-go="memo-repo-pick">GitHub에서 저장소 추가</a></p>
    <button class="btn primary wide" id="oldDone" ${memoPick ? "" : "disabled"}>이 저장소에 이어 쓰기</button>
    <p class="fine">고르지 않으려면 이전 화면으로 돌아가세요. 메모 저장소는 새로 만들면 돼요.</p>
    <button class="btn wide" data-do="old-back">이전 화면으로</button></div>`,
  "signup-done": () => `<div class="narrow">${steps(3)}<h1>가입을 마쳤어요</h1><p>이제 노트를 읽고 메모를 남길 수 있어요.</p>
    <ul class="keep"><li>읽을 저장소 <code>my-id/my-til</code></li><li>메모 저장소 ${memoPick ? `<code>${memoPick}</code><small>예전 메모를 이어 써요.</small>` : (signupMade ? "<code>my-id/bokgirok-memos</code><small>만들었어요. 나만 볼 수 있는 비공개 저장소예요.</small>" : "<small>처음 메모를 저장할 때 만들어요.</small>")}</li></ul>
    <p class="cheer">복기록이 공부한 내용을 다시 돌아보고 내 것으로 만드는 데 도움이 되면 좋겠어요.<br>꾸준히 쌓아 가는 공부를 응원해요. 앞으로 함께해요!</p>
    <button class="btn primary wide" data-go="home-first">my-id/my-til 읽으러 가기</button></div>`,
  "repo-change": () => repoPage({ h: "어느 저장소를 열까요?", p: "지금 읽고 있는 저장소를 골라 뒀어요. 다른 저장소를 고르면 그 저장소의 글로 바뀌어요.", value: "my-id/my-til", again: true, back: true }),
  "repo-again": () => repoPage({ h: "어느 저장소를 열까요?", p: "지난번에 읽던 저장소를 골라 뒀어요.", value: "my-id/my-til", again: true }),
  "repo-gone": () => repoPage({ h: "읽을 저장소를 골라 주세요", p: "한 번에 저장소 하나만 열어요.", warn: true }),
  "repo-none": () => state("저장소 0개", "아직 연결한 저장소가 없어요", "GitHub에서 공부 노트가 있는 저장소를 골라 복기록에 허락해 주세요. 허락한 저장소만 읽어요.", '<button class="btn primary" data-go="repo-browse">GitHub에서 저장소 추가</button>'),
  "repo-loading": () => `<div class="article" aria-busy="true"><h1 class="page-h">노트를 불러오고 있어요</h1><p class="lede">글 제목과 날짜를 읽는 중이에요. 처음에는 조금 걸릴 수 있어요.</p>${[70, 45, 60, 52, 66].map(w => `<div class="skel" style="width:${w}%;margin:22px 4px"></div>`).join("")}</div>`,
  "memo-manage": () => `<div class="narrow">${backLink()}<h1>메모 지우기</h1>
    ${memoRepos.length ? `<ul class="keep memo-repos">${memoRepos.map(([r, n, gone], i) => `<li><span><code>${r}</code><small>메모 ${n}개${gone ? " · 지금은 열 수 없는 저장소" : ""}</small></span><button class="link-btn danger" data-do="memo-clear-repo" data-i="${i}">이 저장소의 메모 모두 지우기</button></li>`).join("")}</ul>
    <button class="btn danger strong wide" data-do="memo-clear-every">메모 모두 지우기</button>` : '<p class="empty-note">지울 메모가 없어요.</p>'}
    <p class="fine">메모 저장소는 복기록이 지우지 않아요. 직접 지우려면 GitHub에서 메모 저장소 → Settings → Delete this repository를 누르세요. 지우면 메모가 모두 사라져요.</p></div>`,
  my: () => `<div class="narrow">${backLink()}<div class="me-head"><span class="avatar">홍</span><span><strong>홍길동</strong>GitHub <code>my-id</code></span></div>
    <h2>저장소</h2><ul class="keep"><li class="row"><span>노트 <code>my-id/my-til</code><small>지금 읽고 있는 저장소예요.</small></span><button class="link-btn" data-go="repo-change">바꾸기</button></li><li>메모 <code>my-id/bokgirok-memos</code><small>비공개 저장소예요. 모든 노트 저장소의 메모가 여기에 모여요.</small></li></ul>
    <h2>보기</h2><div class="ui-size"><div class="adj-head"><span id="uiH">화면 글자 크기</span><span class="adj-val" id="uiVal">${UI[view.ui + 2]}px</span></div>
      <div class="seg" role="radiogroup" aria-labelledby="uiH">${UI.map((px, i) => `<button role="radio" aria-checked="${i - 2 === view.ui}" data-ui="${i - 2}" aria-label="${px}px"><span style="font-size:${px}px">가</span></button>`).join("")}</div>
      <p class="fine">메뉴, 목록, 버튼 같은 화면 글자에 적용돼요. 글 본문의 크기와 줄 간격은 글을 읽는 화면의 보기 설정에서 바꿔요.</p></div>
    <h2>메모</h2><div class="opt"><span class="opt-h" id="lookH">메모 목록 모양</span><div class="seg seg-text" role="radiogroup" aria-labelledby="lookH">${[["b", "메모 먼저", "내가 쓴 메모가 위, 원문은 아래 한 줄"], ["d", "위치 먼저", "원문 한 줄을 굵게 위에"]].map(([v, t, s]) => `<button role="radio" aria-checked="${memoLook === v}" data-opt="look" data-v="${v}"><span>${t}</span><small>${s}</small></button>`).join("")}</div></div>
    <div class="opt"><span class="opt-h" id="stayH">휴대폰에서 메모를 눌러 본문으로 갈 때</span><div class="seg seg-text" role="radiogroup" aria-labelledby="stayH">${[["on", "메모 창 열어 두기", "다른 메모를 이어서 보기 좋아요"], ["off", "메모 창 닫기", "본문을 화면 가득 읽기 좋아요"]].map(([v, t, s]) => `<button role="radio" aria-checked="${(memoStay ? "on" : "off") === v}" data-opt="stay" data-v="${v}"><span>${t}</span><small>${s}</small></button>`).join("")}</div></div>
    <ul class="keep my-links"><li><a href="#memo-manage" data-go="memo-manage">메모 지우기<svg class="i go-arrow" aria-hidden="true"><use href="#i-chev"/></svg></a></li></ul>
    <p class="fine my-foot"><a href="#privacy" data-go="privacy">개인정보 안내</a></p><p class="fine my-foot my-leave"><a class="muted-link" href="#leave" data-go="leave">탈퇴</a></p></div>`,
  privacy: () => `<article class="article">${backLink()}<h1>개인정보 안내</h1><div class="body"><p>복기록이 무엇을 저장하고 언제 지우는지 적었어요.</p>
    <h2>저장하는 것</h2><ul><li>GitHub 계정 번호, 사용자 이름, 프로필 사진 주소</li><li>GitHub 연결 열쇠 (암호로 바꿔서 저장)</li><li>열린 저장소 이름, 메모 저장소 이름과 저장소별 메모 폴더 이름</li><li>읽은 기록, 읽던 위치, 책갈피</li></ul>
    <h2>잠시 두는 것</h2><ul><li>화면에 보여 줄 글과 메모는 서버 메모리에만 잠시 있다가 사라져요.</li><li>저장하지 않은 메모와 수정 내용은 쓰는 동안 내 브라우저에만 있어요.</li></ul>
    <h2>저장하지 않는 것</h2><p>글과 메모 내용은 복기록에 저장하지 않아요. 글은 내 노트 저장소에, 메모는 내 GitHub의 메모 저장소(기본값: 비공개 저장소 <code>bokgirok-memos</code>)에만 있어요.</p>
    <h2>지우는 때</h2><ul><li>탈퇴하면 위에 적은 기록을 바로 모두 지워요.</li><li>90일 동안 열지 않은 글의 읽던 위치는 저절로 지워져요.</li></ul></div></article>`,
  leave: () => `<div class="narrow">${backLink()}<h1>탈퇴</h1><p>탈퇴하면 복기록에 있는 내 기록을 바로 지워요.</p>
    <h2>지워지는 것</h2><ul class="keep"><li>읽은 기록과 읽던 위치</li><li>책갈피 3개</li><li>저장소 설정과 GitHub 연결 열쇠</li><li>복기록 앱 연결<small>내 GitHub 계정에 설치한 복기록 앱과 로그인 허락을 복기록이 끊어요.</small></li></ul>
    <h2>내 GitHub에 남는 것</h2><ul class="keep"><li>노트<small>복기록이 지우지 않아요.</small></li><li>메모 저장소 <code>my-id/bokgirok-memos</code><small>복기록이 지우지 않아요. 저장소의 Settings 화면에서 직접 지울 수 있어요.</small></li>${orgApp ? "<li>조직 <code>my-org</code>에 설치한 복기록 앱<small>조직의 다른 사람도 쓰고 있을 수 있어 복기록이 끊지 않아요. 끊으려면 조직 관리자가 직접 지워 주세요.</small></li>" : ""}</ul>
    <button class="btn danger strong wide" data-do="leave-ask">탈퇴하기</button></div>`,
  left: () => `<div class="narrow"><h1>탈퇴했어요</h1><p>복기록에 있던 기록을 모두 지우고 앱 연결도 끊었어요. 노트와 메모는 내 GitHub에 그대로 있어요.</p>
    <h2>메모 저장소까지 지우려면</h2><ul class="keep"><li>GitHub → <code>bokgirok-memos</code> 저장소 → Settings → Delete this repository<small>지우면 메모가 모두 사라져요.</small></li></ul>${orgApp ? `<h2>조직의 앱 연결도 끊으려면</h2><ul class="keep"><li>GitHub → 조직 <code>my-org</code> → Settings → GitHub Apps → Bokgirok → Uninstall<small>조직 관리자만 할 수 있어요. 조직의 다른 사람도 복기록을 쓰고 있다면 그대로 두세요.</small></li></ul>` : ""}<p class="farewell">그동안 복기록을 써 주셔서 고마워요.<br>앞으로의 공부도 응원할게요.</p><button class="btn wide" data-go="guide">첫 화면으로</button></div>`,
  loading: () => `<div class="article" aria-busy="true" aria-label="글을 불러오는 중">${[["120px", 14, 16], ["70%", 32, 16], ["240px", 14, 56], ["100%", 14, 14], ["100%", 14, 14], ["96%", 14, 14], ["60%", 14, 14]].map(([w, h, m]) => `<div class="skel" style="width:${w};height:${h}px;margin-bottom:${m}px"></div>`).join("")}</div>`,
  empty: () => state("my-til/ (비어 있음)", "저장소에 글이 없어요", ".md 또는 .txt 파일을 push하면 몇 초 안에 여기에 나타나요."),
  notfound: () => state("404", "볼 수 없는 글이에요", "글이 없거나 옮겨졌어요.", '<button class="btn" data-go="home">홈으로</button>'),
  error: () => state("GitHub ✕", "저장소를 불러오지 못했어요", "GitHub에서 응답이 없어요. 잠시 뒤 다시 불러와 주세요. 계속 안 되면 로그아웃한 뒤 GitHub로 다시 로그인해 보세요.", '<button class="btn" data-go="home">다시 불러오기</button>'),
  offline: () => state("연결 ✕", "연결이 끊겼어요", "인터넷 연결을 확인하고 다시 시도해 주세요.", '<button class="btn" data-go="note">다시 시도</button>'),
};
const NO_USER = ["login", "signup", "login-other", "guide", "left"];
const NO_MENU = [...NO_USER, "repo-first", "repo-browse", "repo-again", "repo-change", "repo-gone", "repo-none", "repo-loading"];

function show(page) {
  $$("dialog").forEach(x => x.remove()); $(".toast")?.remove(); pick(null);
  openView(false); openAccount(false); openMemo(false); openMenu(false);
  $$(".dot").forEach(b => b.classList.remove("dot"));
  screen = page; if (page !== "privacy") user = !NO_USER.includes(page); // 개인정보 안내는 로그인 전에도 연다
  draft = null; noteOpen = false; nowBlk = null; picking = false; picked = new Set(); saveState = ""; filter = "all"; $("#q").value = "";
  memos = page === "note" ? MEMOS() : [];
  if (trail[trail.length - 1] !== page) trail = [...trail, page].slice(-20);
  $("#main").innerHTML = PAGES[page](); window.kbCheck?.();
  const read = ["note", "txt", "guide"].includes(page);
  if (read) {
    $("#main .body").dataset.read = "";
    markBlocks();
  }
  body.classList.toggle("reading", read); body.classList.remove("tucked");
  const noMenu = NO_MENU.includes(page) || !user;
  $$('[data-do="menu"]').forEach(b => b.hidden = noMenu);
  body.classList.toggle("menu-pinned", !noMenu && $("#pinBtn").getAttribute("aria-pressed") === "true");
  $$(".read-only[data-do=bookmark], .read-only[data-do=memo]").forEach(b => b.hidden = !read);
  $("#accountBtn").hidden = !user; const out = user || !["guide", "privacy"].includes(page); $("#loginBtn").hidden = out; $("#signupBtn").hidden = out;
  renderTree(); drawMarks(); applyView(); syncBookmark();
  $$(".my-records a").forEach(a => a.dataset.go === page ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  scrollTo(0, 0); lastY = 0; onScroll();
}

/* ===== 시안 장면: 목록의 주소 이름마다 화면을 그 상태로 만든다 ===== */
const NEWMEMO = "reflog는 ‘브랜치 이름표가 움직인 일지’라고 설명하면 더 쉽다.";
const at = (n, opt = "start") => { quiet = true; const e = blocks()[n]; if (opt === "start") scrollTo(0, e.getBoundingClientRect().top + scrollY - 90); else e.scrollIntoView({ block: opt }); };
const memoDraft = st => { show("note"); at(1); draft = { type: "block", b: 1, quote: plain(blocks()[1]), text: NEWMEMO }; saveState = st || ""; openMemo(true); };
const editText = el => source(el).replace("저장소 안에 그대로 남아", "저장소 안에 그대로 남아").replace("기록해 둔 일지라고 생각하면 된다", "적어 둔 ‘이름표 일지’라고 생각하면 된다").replace("checkout, rebase", "switch, rebase");
const editScene = o => { show("note"); at(1); const m = memos.find(x => x.id === 2); openEdit(m, { text: editText(blocks()[1]), ...o }); };
const SCENES = {
  "note-mid": () => { show("note"); quiet = true; scrollTo(0, 1500); body.classList.add("tucked"); },
  view: () => { show("note"); at(0); openView(true); },
  "view-changed": () => { show("note"); at(0); openView(true); was = { ...was, size: 0, lead: 0 }; Object.assign(view, { size: 1, lead: 2 }); applyView(); },
  "view-drag": () => { SCENES["view-changed"](); sheet.classList.add("adjusting"); $('[data-adj="size"]').classList.add("active"); },
  menu: () => { show("note"); openMenu(true); },
  search: () => { show("note"); openMenu(true); $("#q").value = "re"; renderTree(); },
  bookmark: () => { show("note"); at(4); toggleBookmark(); },
  resume: () => { show("note"); at(13); toast("지난번 읽던 위치로 이동했어요", [["처음부터 읽기", () => scrollTo(0, 0)]]); },
  "other-device": () => { show("note"); toast("다른 기기에서 읽던 곳으로 이동할까요?", [["이동", () => at(13)], ["그대로 읽기"]], { stay: true, stack: true }); },
  account: () => { show("home"); openAccount(true); },
  // 로그인을 눌렀는데 처음 온 계정이면 가입 2단계로, 회원가입을 눌렀는데 이미 가입한 계정이면 로그인 (D-90)
  "login-new": () => { show("repo-first"); toast("처음 오셨네요. 저장소를 고르면 가입이 끝나요."); },
  "signup-existing": () => { show("home"); toast("이미 가입한 계정이라 로그인했어요."); },
  "mode-toast": () => { show("guide"); toast("기기 설정에 맞춰 보여 드려요. 오래 읽을 때는 눈이 편한 모드도 있어요.", [["바꿔 보기", () => openView(true)], ["닫기"]], { stay: true, stack: true }); },
  keys: () => { show("note"); showKeys(); },
  "key-size": () => { show("note"); at(0); view.size = 1; applyView(); toast(`글자 크기 ${label.size(0)} → <b>${label.size(1)}</b>`); },
  "key-block": () => { show("note"); at(0); pick([blocks()[0]]); moveBlock(1); },
  "mode-dot": () => { show("note"); $$('[data-do="view"]').forEach(b => b.classList.add("dot")); },
  "mode-dot-open": () => { show("note"); $$('[data-do="view"]').forEach(b => b.classList.add("dot")); openView(true); },
  block: () => { show("note"); at(0); pick([blocks()[1]]); },
  "block-range": () => { show("note"); at(0); if (phone()) { extending = true; pick([blocks()[0]]); } else pick(blocks().slice(0, 2)); },
  "memo-write": () => memoDraft(),
  "memo-saving": () => memoDraft("saving"),
  "memo-saved": () => { show("note"); at(1); openMemo(true); nowMemo = 2; renderMemos(); toast("메모를 저장했어요"); },
  "memo-fail": () => memoDraft("fail"),
  "memo-list": () => { show("note"); at(1); openMemo(true); },
  "memo-del": () => { show("note"); at(1); openMemo(true); const m = memos.find(x => x.id === 2); askDel(m, () => { memos = memos.filter(x => x !== m); drawMarks(); renderMemos(); toast("메모를 지웠어요"); }); },
  "memo-clear": () => { show("note"); at(1); openMemo(true); askClear(); },
  "memo-sort-block": () => { show("note"); at(1); memoSort = "block"; memos.push({ id: 5, type: "block", b: 1, text: "reset 말고 revert와 비교하는 표도 붙이기." }); drawMarks(); openMemo(true); },
  "memo-block-now": () => { show("note"); at(1); memoSort = "new";memos.push({ id: 5, type: "block", b: 1, text: "reset 말고 revert와 비교하는 표도 붙이기." }); drawMarks(); $(".memo-dot").click(); },
  "memo-note-write": () => { show("note"); at(1); openMemo(true); noteOpen = true; renderMemos(); $("#memoText").focus({ preventScroll: true }); },
  "kb-memo": () => { SCENES["memo-write"](); $("#memoText")?.focus({ preventScroll: true }); },
  "kb-edit": () => { editScene(); $("#editText")?.focus({ preventScroll: true }); },
  "kb-search": () => { SCENES.search(); $("#q").focus({ preventScroll: true }); },
  "kb-repo": () => { show("repo-first"); $("#repo").focus({ preventScroll: true }); },
  "memo-v2": () => { show("note"); at(1); memoV2 = true; openMemo(true); },
  "edit-device-back": () => { editScene({ changed: true }); $("dialog.big").onDim(); }, // 기기 뒤로 가기를 누른 결과 (D-104)
  "edit-x-ask": () => { editScene({ changed: true }); $("dialog [data-x]").click(); },
  "memo-v2-write": () => { show("note"); at(1); memoV2 = true; noteOpen = true; openMemo(true); $("#memoText").focus({ preventScroll: true }); },
  "memo-v2-block": () => { show("note"); at(1); memoV2 = true; v2Sort = memoSort; memoSort = "block"; openMemo(true); },
  "memo-v2-lost": () => { show("note"); at(1); memoV2 = true; filter = "lost"; openMemo(true); },
  "memo-v2-tap": () => { show("note"); at(1); memoV2 = true; openMemo(true); $('.memo[data-id="2"] .memo-go').click(); },
  "memo-v2-trash": () => { show("note"); at(1); memoV2 = true; openMemo(true); askDelWay(); },
  "memo-v2-pick": () => { show("note"); at(1); memoV2 = true; picking = true; picked = new Set([2, 4]); openMemo(true); },
  "memo-v2-pick-ask": () => { show("note"); at(1); memoV2 = true; picking = true; picked = new Set([2, 4]); openMemo(true); askDelPicked(); },
  "memo-v2-none": () => { show("note"); at(1); memoV2 = true; memos = memos.filter(m => m.type !== "note"); drawMarks(); openMemo(true); },
  "memo-empty-save": () => { show("note"); at(1); openMemo(true); noteOpen = true; renderMemos(); $("#memoSave").click(); },
  "memo-stay-tell": () => { store.set("stayTold", ""); show("note"); openMemo(true); $('.memo[data-id="3"] .memo-go').click(); },
  "my-memo-opts": () => { show("my"); $(".opt")?.scrollIntoView({ block: "center" }); },
  ...Object.fromEntries(["a", "b", "c", "d"].map(k => [`quote-${k}`, () => { show("note"); at(1); memoSort = "new"; body.dataset.q = k; openMemo(true); }])),
  "memo-go-flash": () => { show("note"); openMemo(true); $('.memo[data-id="2"] .memo-go').click(); },
  "memo-lost": () => { show("note"); at(1); filter = "lost"; openMemo(true); },
  "lost-bottom": () => { show("note"); quiet = true; $("#lostBox").scrollIntoView({ block: "center" }); },
  "pick-note": () => { show("orphans"); pickNote(); },
  "ask-move": () => { memoDraft(); if (phone()) { const d = draft; openMemo(false); draft = d; } ASK.move(() => go("note")); },
  "ask-logout": () => { memoDraft(); ASK.logout(); },
  conflict: () => { memoDraft(); ASK.conflict(); },
  "conflict-view": () => { memoDraft(); ASK.compare(); },
  "no-origin": () => { show("note"); at(1); ask("이 메모의 원본 글이 없어졌어요", "메모는 저장했어요. 다른 글로 옮기지 않으면 ‘원본이 없는 메모’에서 볼 수 있어요.", [["다른 글로 옮기기", pickNote, "primary"], ["그대로 두기"]]); },
  moved: () => { show("note"); toast("글이 옮겨졌어요. 메모도 함께 옮길까요?", [["함께 옮기기", () => toast("메모 4개를 옮겼어요")], ["그대로 두기"]], { stay: true, stack: true }); },
  "public-memo": () => { memoDraft(); ask("메모 저장소가 공개로 바뀌었어요", "<code>my-id/bokgirok-memos</code>가 공개라서, 저장하면 메모를 누구나 볼 수 있어요. 공개 저장소에 올린 내용은 나중에 지워도 GitHub에 남아요. GitHub에서 비공개로 바꾼 뒤 저장하는 게 안전해요.", [["나중에 저장", null, "primary"], ["그래도 저장", saveMemo, "danger"]]); },
  "memo-public-open": () => { show("home"); ask("메모 저장소가 공개로 되어 있어요", "<code>my-id/bokgirok-memos</code>가 공개라서 메모 내용을 누구나 볼 수 있어요. 일부러 공개한 게 아니라면 GitHub에서 그 저장소의 Settings → Change visibility로 비공개로 바꿔 주세요. 일부러 공개했다면 [다시 보지 않기]를 눌러 주세요. 다음부터 이 알림을 띄우지 않아요.", [["GitHub에서 바꾸기", () => toast("GitHub 저장소 설정을 새 탭으로 열어요"), "primary"], ["닫기"], ["다시 보지 않기", () => toast("이제 이 알림을 띄우지 않아요. 비공개로 바꿨다가 다시 공개하면 그때 알려 드려요."), "quiet"]]); },
  "memo-repo-create": () => { memoDraft(); ask("메모를 둘 비공개 저장소를 만들게요", "처음 저장하는 메모예요. 내 GitHub에 비공개 저장소 <code>my-id/bokgirok-memos</code>를 만들고, 모든 저장소의 메모를 여기에 모아요. 나만 볼 수 있어요.", [["만들고 저장", saveMemo, "primary"], ["취소"]]); },
  "memo-manage-repo": () => { memoRepos = [...MEMO_REPOS]; show("memo-manage"); askClearRepo(0); },
  "memo-manage-all": () => { memoRepos = [...MEMO_REPOS]; show("memo-manage"); askClearEvery(); },
  edit: () => editScene(),
  "edit-changed": () => editScene({ changed: true }),
  applied: () => { show("note"); at(1); memos.find(m => m.id === 2).applied = true; nowMemo = 2; drawMarks(); openMemo(true); $("#drawerBody").scrollTop = $(".memo.now").offsetTop - $("#drawerBody").offsetTop; toast("본문을 수정했어요. 메모는 그대로 있어요."); },
  "edit-back": () => { show("note"); at(1); openEdit(Object.assign(memos.find(x => x.id === 2), { text: "브랜치 이름표가 언제 어디로 움직였는지 적은 일지다." }), { press: "back" }); },
  "edit-pick": () => { show("note"); at(1); openEdit(Object.assign(memos.find(x => x.id === 2), { text: "switch" }), { pickWord: "checkout" }); },
  "edit-picked": () => { show("note"); at(1); openEdit(Object.assign(memos.find(x => x.id === 2), { text: "switch" }), { pickWord: "checkout", press: "swap" }); },
  "edit-guide": () => { show("guide"); const b = blocks()[0], m = { id: 9, type: "block", b: 0, text: "‘어디서나’보다 ‘휴대폰에서도’가 더 와닿는다." }; memos = [m]; drawMarks(); openEdit(m, { text: source(b).replace("어디서나", "휴대폰에서도") }); },
  "view-other": () => { show("home"); openView(true); },
  "repo-rejoin": () => { memoPick = ""; oldMemo = true; show("repo-first"); },
  "repo-first-picked": () => { oldMemo = true; memoPick ||= OLD_MEMOS[0][0]; show("repo-first"); },
  "memo-repo-pick-scene": () => { oldMemo = true; show("memo-repo-pick"); },
  "leave-org": () => { orgApp = true; show("leave"); },
  "left-org": () => { orgApp = true; show("left"); },
  "leave-ask": () => { show("leave"); ask("정말 탈퇴할까요?", "읽은 기록, 읽던 위치, 책갈피는 되돌릴 수 없어요. 복기록 앱 연결도 끊어요.", [["탈퇴하기", () => go(orgApp ? "left-org" : "left"), "danger"], ["취소"]]); },
};
function go(id, mode) {
  orgApp = false;
  if (!["repo-first", "repo-browse", "repo-rejoin", "repo-first-picked", "memo-repo-pick", "memo-repo-pick-scene", "repo-loading", "signup-done"].includes(id)) { memoPick = ""; oldMemo = false; }
  if (!id.startsWith("quote-")) body.dataset.q = memoLook;
  if (v2Sort) { memoSort = v2Sort; v2Sort = ""; } memoV2 = true; // 메모 창은 새 구성이 기본 (D-101). 장면이 바꾼 정렬은 되돌린다
  if (!SCENES[id] && !PAGES[id]) id = "note";
  $("#mScreen").value = id;
  if (!EMBED && mode !== "pop") mode === "push" ? history.pushState({ app: 1 }, "", "#" + id) : history.replaceState(mode === "panel" ? { app: 1 } : null, "", "#" + id);
  SCENES[id] ? SCENES[id]() : show(id);
}

/* ===== 누르기 모음 ===== */
const leaving = next => hasDraft() ? ASK.move(next) : next();
document.addEventListener("click", e => {
  const a = e.target.closest("[data-go], [data-note], [data-do]");
  if (!a) { // 바깥을 누르면 떠 있는 창을 닫는다
    if (!sheet.hidden && !e.target.closest("#viewSheet")) openView(false);
    if (!$("#account").hidden && !e.target.closest("#account")) openAccount(false);
    return;
  }
  if (a.tagName === "A") e.preventDefault();
  if (a.dataset.go) return leaving(() => nav(a.dataset.go));
  if (a.dataset.note !== undefined) return leaving(() => { const pin = pinned(); nav(a.dataset.note.endsWith(".txt") ? "txt" : "note"); if (pin) body.classList.add("menu-open"); });
  ({
    menu: () => pinned() ? $("#pinBtn").click() : openMenu(!body.classList.contains("menu-open")),
    view: () => openView(), memo: () => openMemo(drawer.hidden), "memo-close": () => openMemo(false),
    "memo-del-menu": askDelWay,
    "pick-all": () => { picked = picked.size === memos.length ? new Set() : new Set(memos.map(m => m.id)); renderMemos(); },
    "pick-cancel": () => { picking = false; picked = new Set(); renderMemos(); $(".trash-btn")?.focus(); },
    "pick-del": askDelPicked, "note-fold": () => { noteFold = !noteFold; renderMemos(); $(".note-head")?.focus(); }, "lost-filter": () => { filter = filter === "lost" ? "all" : "lost"; renderMemos(); }, "note-memo": () => { noteOpen = !noteOpen; renderMemos(); if (!noteOpen) return $(".note-toggle, .note-write")?.focus(); $("#drawerBody").scrollTop = 0; $("#memoText").focus({ preventScroll: true }); },
    "old-back": () => { memoPick = ""; go("repo-rejoin"); },
    back: () => { if (history.state?.app) return history.back(); trail.pop(); go(trail.pop() || "home"); },
    bookmark: toggleBookmark, account: () => { const open = $("#account").hidden; closeAll("account"); openAccount(open); },
    "try-mode": () => openView(true), "pick-note": pickNote, "leave-ask": () => SCENES["leave-ask"](), keys: () => { openAccount(false); showKeys(); },
    copy: () => toast("메모를 복사했어요"), "memo-clear": askClear,
    "memo-clear-repo": () => askClearRepo(+a.dataset.i), "memo-clear-every": askClearEvery,
    "orphan-del": () => askDel({ text: $("p", a.closest(".memo")).textContent }, () => { a.closest(".group").remove(); toast("메모를 지웠어요"); }),
  })[a.dataset.do]?.();
});
$("#logout").onclick = () => hasDraft() ? ASK.logout() : go("guide");
$("#main").addEventListener("click", e => {
  const r = e.target.closest("[data-repo]");
  if (r) { $("#repo").value = r.dataset.repo; $$("[data-repo]").forEach(b => b.setAttribute("aria-selected", b === r)); checkRepo(); }
  if (e.target.closest("#browse")) { const l = $("#repoList"); l.hidden = !l.hidden; $("#browse").setAttribute("aria-expanded", !l.hidden); }
  if (e.target.closest("#repoDone")) { const first = !!$(".steps"), make = $("#makeMemo")?.checked; go("repo-loading"); setTimeout(() => { if (screen !== "repo-loading") return; if (first) { signupMade = make; return go("signup-done"); } go("home"); }, 1200); }
  const opt = e.target.closest("[data-opt]");
  if (opt) { const v = opt.dataset.v; if (opt.dataset.opt === "look") { memoLook = v; store.set("memoLook", v); body.dataset.q = v; } else { memoStay = v === "on"; store.set("memoStay", v); } $$(`[data-opt="${opt.dataset.opt}"]`).forEach(b => b.setAttribute("aria-checked", b === opt)); }
  const ui = e.target.closest("[data-ui]"); if (ui) { setView({ ui: +ui.dataset.ui }); $$("[data-ui]").forEach(b => b.setAttribute("aria-checked", b === ui)); $("#uiVal").textContent = UI[view.ui + 2] + "px"; }
  const old = e.target.closest("[data-old]"); if (old) { memoPick = old.dataset.old; $$("[data-old]").forEach(b => b.setAttribute("aria-selected", b === old)); $("#oldDone").disabled = false; }
  if (e.target.closest("#oldDone")) go("repo-first-picked");
});
$("#main").addEventListener("input", e => {
  if (e.target.id !== "repo") return;
  const v = e.target.value.trim(); $("#repoList").hidden = !v; $$("[data-repo]").forEach(b => b.parentElement.hidden = !b.dataset.repo.includes(v)); checkRepo();
});
function checkRepo() { const r = REPOS.find(x => x[0] === $("#repo").value.trim()); $("#repoDone").disabled = !r; }
// 터치 기기에 연결한 키보드 알아채기. 화면 키보드는 입력칸에서만 나타나므로 입력칸 밖의 입력만 본다
if (store.get("kbd")) body.classList.add("has-kbd");
document.addEventListener("keydown", e => {
  if (body.classList.contains("has-kbd") || e.target.closest?.("input:not([type=range], [type=checkbox]), textarea, [contenteditable]")) return;
  if (keyName(e) || /^(Arrow.+|Tab|Enter|Escape| )$/.test(e.key)) { body.classList.add("has-kbd"); store.set("kbd", "1"); }
}, true);
document.addEventListener("keydown", e => {
  if ($("dialog")) return;
  if (e.key === "Escape") {
    if (sel?.length) return pick(null);
    if (!sheet.hidden) return openView(false);
    if (!$("#account").hidden) return openAccount(false);
    if (body.classList.contains("menu-open") && !pinned()) return $("#closeBtn").click();
    if (!drawer.hidden) return openMemo(false);
  }
  if (e.isComposing) return;
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.id === "memoText") { e.preventDefault(); const s = $("#memoSave"); if (!s.disabled && s.getAttribute("aria-disabled") !== "true") saveMemo(); return; }
  // 글을 쓰는 중이거나 Ctrl, Alt와 함께 누르면 단축키로 보지 않는다 (브라우저 확대 같은 키를 건드리지 않게)
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input, textarea, [role=radio], [contenteditable]")) return;
  if (screen === "note" && sheet.hidden && /^Arrow(Left|Right)$/.test(e.key)) return leaving(() => go("note"));
  if (!keysOn) return;
  if (e.key === "Enter") { if (sel?.length && !e.target.closest("a, button, summary")) { e.preventDefault(); $(".block-bar [data-m]")?.click(); } return; }
  const act = KEYS[keyName(e)];
  if (act) { e.preventDefault(); act(e); }
});

/* ===== 단축키 ===== */
let keysOn = store.get("keys") !== "off";
// 한글 상태에서는 M이 'ㅡ'로 들어오므로, 영문·기호가 아니면 자판 위치로 알아챈다
const CODES = { Equal: "+", NumpadAdd: "+", Minus: "-", NumpadSubtract: "-", BracketRight: "]", BracketLeft: "[", Slash: "/" };
function keyName(e) {
  const k = /^[\x21-\x7e]$/.test(e.key) ? e.key.toLowerCase() : CODES[e.code] || (/^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : "");
  return k === "=" ? "+" : k === "/" && e.shiftKey ? "?" : k;
}
let step = null; // 이어서 여러 번 누르면 처음 값부터 보여 준다
function stepView(k, d) {
  if (!readingScreen()) return;
  if (!step || step.k !== k || Date.now() - step.at > 2000) step = { k, from: view[k] };
  step.at = Date.now();
  const v = Math.max(-4, Math.min(4, view[k] + d)), name = { size: "글자 크기", lead: "줄 간격" }[k];
  if (v !== view[k]) setView({ [k]: v });
  if (sheet.hidden) toast(`${name} ${step.from === v ? label[k](v) : `${label[k](step.from)} → <b>${label[k](v)}</b>`}${v === 4 * d ? " (끝이에요)" : ""}`, [], { ms: 2000 });
}
function moveBlock(d, extend) {
  const all = blocks(); if (!all.length) return;
  let next;
  if (!sel?.length) next = [topBlock() || all[0]];
  else if (extend) { const a = all.indexOf(sel[0]), z = Math.max(a, Math.min(all.length - 1, all.indexOf(sel.at(-1)) + d)); next = all.slice(a, z + 1); }
  else { const i = all.indexOf(d > 0 ? sel.at(-1) : sel[0]) + d; if (i < 0 || i >= all.length) return; next = [all[i]]; }
  const r = next.at(-1).getBoundingClientRect();
  if (r.top < 80 || r.bottom > innerHeight - 90) { quiet = true; scrollBy(0, r.top - Math.max(90, (innerHeight - r.height) / 3)); }
  extending = false; pick(next);
}
const canMenu = () => !$(".menu-btn").hidden;
const KEYS = {
  "+": () => stepView("size", 1), "-": () => stepView("size", -1), "]": () => stepView("lead", 1), "[": () => stepView("lead", -1),
  m: () => readingScreen() && openMemo(drawer.hidden),
  b: () => readingScreen() && toggleBookmark(),
  v: () => { openView(); if (!sheet.hidden) $("#r-size").focus({ preventScroll: true }); },
  l: () => canMenu() && $(".menu-btn").click(),
  "/": () => { if (!canMenu()) return; if (!pinned()) openMenu(true); $("#q").focus({ preventScroll: true }); },
  j: e => moveBlock(1, e.shiftKey), k: e => moveBlock(-1, e.shiftKey),
  "?": () => showKeys(),
};
for (const [q, k] of [['.topbar [data-do="menu"]', "L"], ['.topbar [data-do="bookmark"]', "B"], ['.topbar [data-do="memo"]', "M"], ['.topbar [data-do="view"]', "V"]]) {
  const b = $(q); b.title = `${{ L: "글 목록", B: "책갈피", M: "메모", V: "보기 설정" }[k]} (${k})`; b.setAttribute("aria-keyshortcuts", k);
}
function showKeys() {
  const K = s => s.split(" ").map(x => `<kbd>${x}</kbd>`).join(" ");
  const part = (h, rows) => `<h3>${h}</h3><dl class="keys">${rows.map(([k, t]) => `<div><dt>${K(k)}</dt><dd>${t}</dd></div>`).join("")}</dl>`;
  dialog(`<form method="dialog"><div class="sheet-head"><h2>키보드 단축키</h2><button type="button" class="icon-btn" data-x aria-label="닫기">${ic("x")}</button></div>
    <div class="edit"><div class="key-cols"><div>${part("읽기", [["← →", "이전 글, 다음 글"], ["+ -", "글자 크게, 작게"], ["] [", "줄 간격 넓게, 좁게"], ["V", "보기 설정"], ["B", "책갈피 꽂기, 빼기"]])}${part("찾기", [["L", "글 목록"], ["/", "제목으로 찾기"]])}</div>
      <div>${part("메모", [["J K", "다음 문단, 이전 문단 고르기"], ["Shift J", "여러 문단 고르기"], ["Enter", "고른 문단에 메모 쓰기"], ["Ctrl Enter", "메모 저장"], ["M", "메모 창 열고 닫기"]])}${part("공통", [["Esc", "열린 창 닫기"], ["?", "이 창 열기"]])}</div></div></div>
    <div class="big-foot"><label class="keys-on"><span>단축키 쓰기<small>끄면 ← → Esc Ctrl+Enter만 남아요</small></span><span class="switch"><input type="checkbox" id="keysOn" ${keysOn ? "checked" : ""}><i></i></span></label></div></form>`,
    { big: true, onSetup: d => $("#keysOn", d).onchange = e => { keysOn = e.target.checked; store.set("keys", keysOn ? "on" : "off"); } });
}

/* ===== 스크롤: 위아래 줄 숨기기, 진행 막대, 상단 글 제목 ===== */
let touched = !EMBED; // 모아 보기에서는 사람이 직접 움직이기 전까지 장면을 그대로 둔다
for (const e of ["wheel", "touchmove", "keydown"]) addEventListener(e, () => touched = true, { passive: true });
let lastY = 0, quiet = false; // quiet: 사람이 아니라 코드가 움직인 스크롤
function onScroll() {
  const y = scrollY, read = readingScreen(), busy = body.classList.contains("menu-open") || !sheet.hidden || !drawer.hidden;
  if (!quiet && touched && read) {
    if (busy || y < 120 || y < lastY - 4) body.classList.remove("tucked"); else if (y > lastY + 4) body.classList.add("tucked");
  }
  quiet = false; lastY = y;
  const max = document.documentElement.scrollHeight - innerHeight;
  $("#readProgress").style.width = read && max > 0 ? y / max * 100 + "%" : "0";
  const h1 = $("#main h1"), past = read && h1 && h1.getBoundingClientRect().bottom < 60, name = $("#siteName");
  name.textContent = past ? $("#main article").dataset.title : "복기록"; name.classList.toggle("is-title", !!past);
  if (read) syncBookmark();
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", applyView);

/* ===== 시안 조작판 ===== */
$("#mScreen").innerHTML = SCREENS.map(([g, list]) => `<optgroup label="${g}">${list.map(s => `<option value="${s[0]}">${s[1]}</option>`).join("")}</optgroup>`).join("");
$("#mScreen").onchange = e => go(e.target.value);
$("#mTheme").onchange = e => setView({ mode: e.target.value });
$("#mDevice").onchange = e => location.href = e.target.value === "pc" ? "mockup.html#" + $("#mScreen").value : `?device=${e.target.value}&s=${$("#mScreen").value}&theme=${$("#mTheme").value}`;
// 본문으로 건너뛰기: 주소를 바꾸지 않고 본문에 포커스만 옮긴다 (D-94)
$(".skip").addEventListener("click", e => { e.preventDefault(); $("#main").focus(); });
/* ===== 기기 뒤로 가기 (D-96) =====
   - 화면을 옮기면 기록을 하나 쌓는다. 뒤로 가기는 바로 전 화면으로 간다.
   - 휴대폰·태블릿에서 글 목록을 열면 기록을 하나 더 쌓아, 뒤로 가기가 글 목록만 닫게 한다.
   - 글 목록에서 다른 화면으로 가면 글 목록 기록을 그 화면으로 바꿔 쓴다. 그래서 뒤로 가기는 글 목록이 아니라 읽던 글로 간다. */
// 떠나는 화면의 스크롤 자리를 기록에 남겨, 돌아오면 그 자리로 (읽던 글은 읽던 곳으로)
const keepY = () => !EMBED && history.replaceState({ ...(history.state || {}), y: scrollY }, "", location.hash);
function nav(id) { if (!history.state?.panel) keepY(); go(id, history.state?.panel ? "panel" : "push"); }
addEventListener("popstate", () => {
  const id = location.hash.slice(1) || "home";
  // 본문 수정 창이 열린 채 뒤로 가기: 글을 옮기지 않고 창을 닫는다. 고친 내용이 있으면 "창을 닫을까요?" (D-104)
  const dlg = $("dialog.big"); if (dlg?.onDim && !history.state?.dlg) { history.pushState({ ...(history.state || {}), dlg: 1 }, "", location.hash); return dlg.onDim(); }
  if (body.classList.contains("menu-open") && !history.state?.panel && !pinned()) { body.classList.remove("menu-open"); $$('[data-do="menu"]').forEach(b => b.setAttribute("aria-expanded", false)); }
  if (id === screen || id === $("#mScreen").value) return; // 시안 장면은 주소 이름과 화면 이름이 다를 수 있다
  if (trail.at(-2) === id) trail = trail.slice(0, -2); // 돌아가기 이름이 맞게 지나온 화면도 되돌린다
  go(id, "pop");
  const y = history.state?.y; if (y) requestAnimationFrame(() => { quiet = true; scrollTo(0, y); });
});

const device = ["phone", "tablet"].find(d => d === params.get("device"));
if (device && !EMBED) {
  // 고른 기기 크기의 틀 안에 같은 시안을 띄운다
  const bar = $(".mock-bar"); body.className = "device-stage " + device; body.innerHTML = '<iframe title="기기 크기로 본 화면"></iframe>'; body.append(bar);
  const load = () => $("iframe").src = `?embed=1&s=${$("#mScreen").value}&theme=${$("#mTheme").value}&kb=${$("#mKb").value}`;
  $("#mKb").value = params.get("kb") || store.get("kbSim") || 300; $("#mKb").onchange = () => { store.set("kbSim", $("#mKb").value); load(); };
  $("#mScreen").value = params.get("s") || "note"; $("#mTheme").value = params.get("theme") || "light";
  $("#mScreen").onchange = $("#mTheme").onchange = load;
  $("#mDevice").value = device;
  load();
} else {
  if (EMBED) body.classList.add("embed");
  // 비교용(compare.html): 눈이 편한 모드 배경과 보기 설정 아이콘 후보를 바꿔 끼운다
  if (/^[0-9a-f]{6}$/i.test(params.get("warm") || "")) document.head.insertAdjacentHTML("beforeend", `<style>[data-theme="warm"]{--bg:#${params.get("warm")};--bg-soft:color-mix(in srgb,var(--bg) 95%,var(--ink));--surface:color-mix(in srgb,var(--bg) 55%,white);--rule:color-mix(in srgb,var(--bg) 88%,var(--ink));--inline-code-bg:color-mix(in srgb,var(--bg) 94%,var(--ink))}.sw-warm{background:#${params.get("warm")}}</style>`);
  if (/^[a-z-]+$/.test(params.get("icon") || "")) $$(".icon-btn .ga").forEach(g => g.outerHTML = ic(params.get("icon")));
  if (params.get("theme")) view.mode = params.get("theme");
  go(params.get("s") || location.hash.slice(1) || "note");
  if (params.has("top")) requestAnimationFrame(() => scrollTo(0, 0)); // 캡처용: 장면이 스크롤해도 맨 위에서
}

/* ===== 휴대폰 키보드 (D-75, D-99) =====
   - 키보드 높이를 --kb 하나에 담고, 화면은 이 값만 보고 키보드 위로 맞춘다.
   - 실제 기기(개발): VisualViewport로 잰다. 키보드 높이 = 화면 높이 - 보이는 화면 높이 - 위로 밀린 만큼. 미리 정한 값은 쓰지 않는다.
   - 시안(데스크톱 브라우저): 실제 키보드가 없으므로 휴대폰 폭에서 글자 입력칸에 포커스가 가면 가상 키보드(300px)를 띄워 같은 --kb를 준다. */
// 시안 도구줄에서 260 · 300 · 340px 중 고른다(기본 300, 812px 높이 휴대폰의 약 37%). 시안 전용 가정값
let KB_SIM = +(params.get("kb") || store.get("kbSim") || 300);
if ($("#mKb") && !body.classList.contains("device-stage")) { $("#mKb").value = KB_SIM; $("#mKb").onchange = e => { KB_SIM = +e.target.value; store.set("kbSim", KB_SIM); if (simKb) { setKb(KB_SIM); keepAboveKb(document.activeElement); } }; }
const kbEl = document.createElement("div");
kbEl.className = "fake-kb"; kbEl.setAttribute("aria-hidden", "true"); kbEl.popover = "manual";
kbEl.innerHTML = '<p>가상 키보드 · 시안 전용 (실제로는 기기에서 잰 높이)</p>' + ["qwertyuiop", "asdfghjkl", "zxcvbnm"].map(r => `<div>${[...r].map(() => "<i></i>").join("")}</div>`).join("") + "<div><b></b></div>";
body.append(kbEl);
kbEl.addEventListener("mousedown", e => e.preventDefault()); // 가상 키보드를 눌러도 입력칸 포커스를 잃지 않게
const typing = el => !!el?.matches?.('input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit]), textarea, [contenteditable="true"]');
let simKb = false;
function setKb(h) {
  document.documentElement.style.setProperty("--kb", h + "px"); body.classList.toggle("kb-open", h > 0);
  if (h > 0 && simKb) { if (kbEl.matches(":popover-open")) kbEl.hidePopover(); kbEl.showPopover(); } // 나중에 열린 창보다 위에
  else if (kbEl.matches(":popover-open")) kbEl.hidePopover();
}
// 입력칸이 키보드에 가리면 보이는 곳으로 올린다 (실제 브라우저가 하는 일을 시안에서 흉내)
function keepAboveKb(el) {
  const r = el.getBoundingClientRect(), limit = innerHeight - KB_SIM - 12;
  if (r.bottom <= limit) return;
  if ($("#main").contains(el)) { quiet = true; scrollBy(0, r.bottom - limit); } else el.scrollIntoView({ block: "nearest" });
}
const realKb = () => window.visualViewport && innerHeight - visualViewport.height > 120;
document.addEventListener("focusin", e => {
  if (!typing(e.target)) { if (simKb) { simKb = false; setKb(0); } return; }
  if (!phone() || realKb()) return;
  simKb = true; setKb(KB_SIM); requestAnimationFrame(() => keepAboveKb(e.target));
});
document.addEventListener("focusout", () => setTimeout(() => { if (simKb && !typing(document.activeElement)) { simKb = false; setKb(0); } }, 0));
// 화면을 다시 그려 입력칸이 사라지면 포커스 해제 알림이 오지 않으므로 직접 확인한다
window.kbCheck = () => setTimeout(() => {
  const el = document.activeElement, t = typing(el);
  if (t && !simKb && phone() && !realKb()) { simKb = true; setKb(KB_SIM); requestAnimationFrame(() => keepAboveKb(el)); }
  else if (!t && simKb) { simKb = false; setKb(0); }
}, 0);
// 처음 연 장면이 이미 입력칸에 포커스를 줬으면 바로 띄운다
if (phone() && typing(document.activeElement)) { simKb = true; setKb(KB_SIM); requestAnimationFrame(() => keepAboveKb(document.activeElement)); }
window.visualViewport?.addEventListener("resize", () => {
  if (simKb) return;
  const h = Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop);
  setKb(h > 120 ? h : 0);
});
