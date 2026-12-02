/* 회사 AI OS 대시보드 — Paperclip 실제 기록을 읽어 보여 준다. 예시 데이터 없음.
 * 회사·조직·직원 정보는 roster.js 가 company.json 에서 읽어 둔다(COMPANY, CEO_ID, OWNER, STAFF, TEAMS, DIVS). */
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  talk: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  board: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 7v7M12 7v4M16 7v9"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  org: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-3h14v3"/>',
  brain: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M8 7h8M8 11h6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>', send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  mega: '<path d="m3 11 18-5v12L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>', shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>', eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>', term: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 10 3 2.5L7 15M12.5 15H17"/>', file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* 직원 글에 섞인 파일 경로·명령어·도구 이름을 사람 말로 바꾼다. 「원문 보기」를 켜면 바꾸지 않는다. */
let rawMode = false; try { rawMode = localStorage.getItem('aios.raw') === '1' } catch { }
const TERMS = [
  [/(?:python3?\s+)?(?:[\w.~\/-]*\/)?pc\.py(?:\s+(?:say|ask|pass|approval|report|thread|tasks|me))?(?:\s+--[\w-]+(?:\s+(?!--)[\w."'-]+)?)*/g, '보고 도구'], 
  [/\s*\(unblockDescriptor\)/g, ''], [/unblockDescriptor/g, '해제 조건'], [/\b[A-Z]{2,4}=(?=[\w가-힣])/g, ''], [/resultCode\s*=?\s*(\d+)/g, '오류 코드 $1'], [/\bblocked\b/g, '막힘'], [/\bsay(?=[로을를에\s])/g, '말풍선'],
  [/\/(?:tmp|private|var)\/[\w.\-*\/~]*/g, '임시 파일'], [/(?:~|\/(?:Users|opt|home))\/[\w.\-*\/~ ]*[\w*]/g, '파일'],
  [/\bhttps?:\/\/[^\s)]+/g, '웹 주소']
];
const batchim = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0 };
const JOSA = { '은': '는', '는': '는', '을': '를', '를': '를', '과': '와', '와': '와', '가': '가', '로': '로', '으로': '로' }, JOSA_B = { '는': '은', '를': '을', '와': '과', '가': '이', '로': '으로' };
function plain(t) {
  if (rawMode || !t) return t || '';
  let s = String(t).replace(/`([^`\n]+)`/g, '$1');
  s = s.replace(/\s*\(\s*[A-Z]{2,}_[A-Z0-9_]+[^)\n]*\)/g, '');                       // (TM_FILING_BASE) 같은 내부 코드
  s = s.replace(/\s*\((?=[^)\n]*[=?&\/_*])[^)\n가-힣]*\)/g, '');                     // 한글 없이 기호만 있는 괄호 (주소·검색식)
  for (const [re, to] of TERMS) s = s.replace(new RegExp(re.source + '(?:(으로|[은는을를과와가로])(?![가-힣]))?', re.flags), (...m) => {
    const groups = m.slice(1, -2), josa = groups[groups.length - 1], word = to.replace(/\$(\d)/g, (_, k) => groups[k - 1] ?? '');
    if (!josa || !word) return word + (josa || '');
    const base = JOSA[josa], b = batchim(word);
    return word + (b && !(base === '로' && b === 8) ? JOSA_B[base] : base);
  }).replace(re, to);
  return s.replace(/(\d{4}-\d\d-\d\d)T(\d\d:\d\d)(?::\d\d(?:\.\d+)?)?Z?/g, '$1 $2').replace(/\b(?:python3?|node|npx)\s+(?=[\w.\/~-])/g, '').replace(/\s--[a-z][\w-]*/g, '').replace(/\(\s*\)/g, '').replace(/[ \t]{2,}/g, ' ').replace(/ ([,.)])/g, '$1');
}
/* 직원이 쓴 글 — 이스케이프 뒤 굵게·목록·줄바꿈만 살린다 */
function md(t) {
  const lines = esc(plain(t)).split('\n');
  let out = '', list = false, tbl = null;
  const flushT = () => { if (tbl) { out += `<div class="mt"><table>${tbl.map((r, k) => `<tr>${r.map(c => k ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>`; tbl = null } };
  for (let l of lines) {
    l = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
    if (/^\s*\|.*\|\s*$/.test(l)) { if (/^\s*\|[\s:|-]+\|\s*$/.test(l)) continue; (tbl = tbl || []).push(l.trim().slice(1, -1).split('|').map(c => c.trim())); continue }
    flushT();
    const q = l.match(/^&gt;\s?(.*)/); if (q) { out += `<p class="mq">${q[1]}</p>`; continue }
    const li = l.match(/^\s*[-*•]\s+(.*)/) || l.match(/^\s*\d+[.)]\s+(.*)/);
    const h = l.match(/^#{1,4}\s+(.*)/);
    if (li) { if (!list) { out += '<ul>'; list = true } out += `<li>${li[1]}</li>`; continue }
    if (list) { out += '</ul>'; list = false }
    if (h) out += `<p class="mh">${h[1]}</p>`; else if (l.trim()) out += `<p>${l}</p>`;
  }
  flushT();
  return out + (list ? '</ul>' : '');
}

/* ---------- 명부 ---------- */
const team = id => TEAMS.find(t => t.id === id);
const byId = id => STAFF.find(s => s.id === id);
let PHOTOS = [];
function av(s, cls = '') {
  if (!s) return `<span class="av ${cls}" style="background:var(--gold);color:var(--brand)" aria-hidden="true">대</span>`;
  const ph = PHOTOS.find(f => f.replace(/\.\w+$/, '') === s.id);
  if (ph) return `<span class="av pic ${cls}" aria-hidden="true"><img src="img/${esc(ph)}" alt=""></span>`;
  return `<span class="av pic ${cls}" aria-hidden="true">${avatarSVG(Object.assign({ bg: '#EFE6D3' }, s.look || autoLook(s.id)), s.n)}</span>`;
}
const BOSS = { id: 'boss', n: '대표', title: 'Founder', team: 'exec' };

/* ---------- Paperclip 데이터 ---------- */
const D = { ok: false, err: '', agents: [], issues: [], approvals: [], activity: [], at: null };
const AG = {};           // Paperclip agent id → 명부 직원
const api = async (p, opt) => {
  const r = await fetch('/api' + p, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opt));
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null } catch { }
  if (!r.ok) throw new Error((j && (j.error || j.message)) || `Paperclip ${r.status}`);
  return j;
};
const items = v => Array.isArray(v) ? v : (v && Array.isArray(v.items) ? v.items : []);
async function load() {
  try {
    const [ag, is, ap, act] = await Promise.all([
      api(`/companies/${COMPANY}/agents`), api(`/companies/${COMPANY}/issues`),
      api(`/companies/${COMPANY}/approvals`), api(`/companies/${COMPANY}/activity?limit=200`)
    ]);
    D.agents = items(ag); D.issues = items(is); D.approvals = items(ap); D.activity = items(act);
    D.agents.forEach(a => { const s = byId(String(a.name || '').toLowerCase()); if (s) { AG[a.id] = s; s.agent = a } });
    D.ok = true; D.err = ''; D.at = new Date();
  } catch (e) { D.ok = false; D.err = e.message }
  try { PHOTOS = await (await fetch('/local/photos')).json() } catch { PHOTOS = [] }
}
const who = id => AG[id] || null;
const issueOf = id => D.issues.find(i => i.id === id);
const pendingApprovals = () => D.approvals.filter(a => a.status === 'pending');
const ST = { backlog: ['보관', 'st-idle'], todo: ['대기', 'st-wait'], in_progress: ['진행 중', 'st-work'], in_review: ['검토 중', 'st-review'], blocked: ['막힘', 'st-block'], done: ['완료', 'st-idle'], cancelled: ['취소', 'st-idle'] };
const pill = st => { const s = ST[st] || [st, 'st-idle']; return `<span class="pill ${s[1]}">${st === 'blocked' ? '! ' : ''}${s[0]}</span>` };
const CAT = {
  send: { n: '고객 발송', ic: 'send', ok: '승인하고 발송' }, pub: { n: '콘텐츠 발행', ic: 'mega', ok: '승인하고 예약 발행' },
  int: { n: '내부 승인', ic: 'check', ok: '이대로 결정' }
};
const catChip = c => CAT[c] ? `<span class="cat ${c}">${ic(CAT[c].ic)}${CAT[c].n}</span>` : '';
const isReport = i => /^\[보고\]/.test(i.title || '');
/* 문제 신호: 실행 오류(영문)·막힘·실패 보고. 설명 속 낱말('실패 댓글')에는 붙지 않게 동사형만 본다 */
const BADRE = /\bFailed\b|API Error|\bError:|denied|\b40[13]\b|verdict=FAIL|막혔|막힘|확인 불가|하지 못했|못 했습니다|실패했|오류가 났/;
function ago(d) {
  if (!d) return ''; const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return '방금'; if (m < 60) return `${m}분 전`; const h = Math.round(m / 60);
  if (h < 24) return `${h}시간 전`; return `${Math.round(h / 24)}일 전`;
}
const clock = d => { const t = new Date(d); return `${t.getMonth() + 1}.${String(t.getDate()).padStart(2, '0')} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` };
/* 직원 상태: 막힘 > 진행 중 > 검토 중 > 대기 > 쉬는 중 / 미배치 */
function staffState(s) {
  if (s.id !== CEO_ID && !s.agent) return 'none';
  if (s.agent?.status === 'running') return 'running';
  const mine = D.issues.filter(i => i.assigneeAgentId === s.agent?.id && !isReport(i));
  if (pendingApprovals().some(a => a.requestedByAgentId === s.agent?.id)) return 'approve';
  for (const k of ['blocked', 'in_progress', 'in_review', 'todo']) if (mine.some(i => i.status === k)) return k;
  return 'idle';
}
const SS = { none: ['배치 전', 'st-none'], running: ['지금 일하는 중', 'st-work'], approve: ['대표 결재 대기', 'st-approve'], blocked: ['! 막힘', 'st-block'], in_progress: ['진행 중', 'st-work'], in_review: ['검토 중', 'st-review'], todo: ['일 받음', 'st-wait'], idle: ['쉬는 중', 'st-idle'] };
const spill = s => { const x = SS[staffState(s)]; return `<span class="pill ${x[1]}">${x[0]}</span>` };
const tline = s => `<span class="ttl-ko">${esc(s.title)}</span> · ${esc(s.role)}`;

/* ---------- 화면 틀 ---------- */
const VIEWS = [['home', '오늘', 'home'], ['inbox', '결재함', 'inbox'], ['talk', '업무 대화', 'talk'], ['board', '업무 보드', 'board'], ['staff', '직원', 'users'], ['org', '조직도', 'org'], ['brain', 'CEO의 두뇌', 'brain']];
const nav = document.getElementById('nav'), content = document.getElementById('content');
let cur = 'home', curAp = null, curThread = null, talkFilter = null, apTab = 'pending', confirmId = null;
function renderNav() {
  const pend = pendingApprovals().length, blocked = D.issues.filter(i => i.status === 'blocked').length;
  nav.innerHTML = VIEWS.map(([id, l, i]) => `<button type="button" data-v="${id}" ${id === cur ? 'aria-current="page"' : ''}>${ic(i)}<span class="lbl">${l}</span>${id === 'inbox' && pend ? `<span class="badge">${pend}</span>` : ''}${id === 'talk' && blocked ? `<span class="badge bad" title="막힌 업무">${blocked}</span>` : ''}</button>`).join('');
  nav.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.v));
}
function status() {
  const el = document.getElementById('live');
  el.className = 'live ' + (D.ok ? 'on' : 'off');
  el.textContent = D.ok ? `Paperclip 연결됨 · ${clock(D.at).slice(-5)} 갱신` : `Paperclip 연결 안 됨 — ${D.err}`;
}
async function go(v, quiet = false) {
  cur = v;
  renderNav(); status();
  document.getElementById('pageTitle').textContent = VIEWS.find(x => x[0] === v)[1];
  content.innerHTML = `<div class="view on${quiet ? ' quiet' : ''}">${D.ok || v === 'brain' ? await R[v]() : offline()}</div>`;
  bind[v] && bind[v]();
}
const offline = () => `<section class="card empty-big">${ic('alert')}<h2>Paperclip에 연결할 수 없습니다</h2><p>${esc(D.err)}</p><p>컴퓨터에서 Paperclip이 켜져 있는지 확인해 주세요 (터미널에서 npx paperclipai run).</p></section>`;
function toast(html) { const t = document.getElementById('toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 3600) }
async function refresh(keep = true) { await load(); if (keep) go(cur, true) }

/* ---------- 화면 ---------- */
const R = {
  home() {
    const pend = pendingApprovals(), nc = c => pend.filter(a => a.payload?.category === c).length;
    const work = D.issues.filter(i => !isReport(i));
    const blocked = work.filter(i => i.status === 'blocked'), doing = work.filter(i => i.status === 'in_progress'), review = work.filter(i => i.status === 'in_review');
    const reports = D.issues.filter(isReport).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const brief = reports[0];
    const placed = STAFF.filter(s => s.agent).length;
    return `
    <section class="brief" aria-label="CEO 브리핑">
      ${av(byId(CEO_ID), 'lg')}
      <div>
        <div class="who">${esc(byId(CEO_ID)?.n || 'CEO')} · ${esc(byId(CEO_ID)?.title || '')} · ${esc(byId(CEO_ID)?.role || '')} · ${clock(D.at)} 기준</div>
        <h2>${pend.length ? `대표, 결재 ${pend.length}건만 봐 주시면 됩니다.` : '대표, 지금 결재하실 것은 없습니다.'}</h2>
        <ul>
          <li><b>${pend.length}</b><span>대표 결재가 필요한 일 — 고객 발송 ${nc('send')} · 콘텐츠 발행 ${nc('pub')} · 내부 승인 ${nc('int')}</span></li>
          <li><b>${blocked.length}</b><span>${blocked.length ? `막힌 일 — ${blocked.slice(0, 2).map(i => `${esc(who(i.assigneeAgentId)?.n || '?')}: ${esc(i.title)}`).join(' · ')}` : '막힌 일 없음'}</span></li>
          <li><b>${doing.length + review.length}</b><span>진행 중 ${doing.length} · 검토 중 ${review.length}</span></li>
          <li><b>${placed}</b><span>지금 일하는 직원 (명부 ${STAFF.length}명 중) — 나머지는 아직 배치 전</span></li>
        </ul>
        <div class="acts"><button class="btn gold" data-go="inbox">${ic('inbox')}결재함 열기</button>${blocked.length ? `<button class="btn ghost-l" data-thread="${blocked[0].id}">${ic('alert')}막힌 일 대화 보기</button>` : ''}<button class="btn ghost-l" data-go="talk">${ic('talk')}업무 대화</button></div>
      </div>
    </section>
    <div class="grid kpis" style="margin-top:16px">
      <div class="card kpi ${pend.length ? 'hot' : ''}"><div class="l">대표 결재 대기</div><div class="v">${pend.length}</div><div class="s">${pend[0] ? `가장 오래된 것 ${ago(pend.map(a => a.createdAt).sort()[0])}` : '없음'}</div></div>
      <div class="card kpi"><div class="l">진행 중</div><div class="v">${doing.length}</div><div class="s">일하는 직원 ${placed}명</div></div>
      <div class="card kpi"><div class="l">검토 중</div><div class="v">${review.length}</div><div class="s">총괄·CEO 검토</div></div>
      <div class="card kpi ${blocked.length ? 'bad' : ''}"><div class="l">막힘</div><div class="v">${blocked.length}</div><div class="s">${blocked.length ? '업무 대화에서 원인 확인' : '없음'}</div></div>
    </div>
    <section class="card" style="margin-top:16px"><div class="card-h"><h2>최근 보고</h2><span class="sub">${brief ? `${esc(who(brief.assigneeAgentId || brief.createdByAgentId)?.n || '')} · ${clock(brief.createdAt)} · ${esc(brief.title.replace(/^\[보고\]\s*/, ''))}` : ''}</span></div>
      <div class="brief-doc">${brief ? md(brief.description) : '<p class="none">아직 올라온 보고가 없습니다. 직원이 보고 도구로 보고를 남기면 여기에 그대로 보입니다.</p>'}</div>
    </section>
    <div class="grid home-2" style="margin-top:16px">
      <section class="card"><div class="card-h"><h2>팀별 현황</h2><button class="more" data-go="staff">직원 전체 →</button></div>
        <div class="teams">${TEAMS.map(t => { const m = STAFF.filter(s => s.team === t.id && s.id !== CEO_ID); return `<div class="team-row"><div class="tn"><i style="background:${t.c}"></i>${t.name}</div><div class="mini">${m.map(s => `<button type="button" data-staff="${s.id}" class="mav ${s.agent ? '' : 'off'}" aria-label="${esc(s.n)} ${SS[staffState(s)][0]}" title="${esc(s.n)} · ${SS[staffState(s)][0]}">${av(s, 'sm')}<span class="dot ${SS[staffState(s)][1]}"></span></button>`).join('')}</div></div>` }).join('')}</div>
      </section>
      <section class="card"><div class="card-h"><h2>${esc(byId(CEO_ID)?.n || 'CEO')}에게 들어온 보고</h2><span class="sub">최근 순</span></div>
        <ul class="feed">${reports.slice(0, 6).map(i => { const s = who(i.assigneeAgentId || i.createdByAgentId); return `<li>${av(s)}<div><div><b>${esc(s?.n || '?')}</b> ${esc(i.title.replace(/^\[보고\]\s*/, ''))}</div><div class="fm"><button class="linkish" data-thread="${i.id}">${esc(i.identifier)} 보기</button><span class="t">${ago(i.createdAt)}</span></div></div></li>` }).join('') || '<li class="none">아직 보고가 없습니다.</li>'}</ul>
      </section>
    </div>`;
  },

  async inbox() {
    const list = (apTab === 'pending' ? pendingApprovals() : D.approvals.filter(a => a.status !== 'pending'))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (!list.find(a => a.id === curAp)) curAp = list[0]?.id || null;
    const ca = D.approvals.find(a => a.id === curAp);
    if (ca && ca._thread === undefined) { try { ca._thread = items(await api(`/approvals/${ca.id}/issues`))[0]?.id || null } catch { ca._thread = null } }
    return `
    <section class="card inbox">
      <div class="inbox-list">
        <div class="filters" role="group" aria-label="결재 목록"><button type="button" data-aptab="pending" aria-pressed="${apTab === 'pending'}">대기 ${pendingApprovals().length}</button><button type="button" data-aptab="done" aria-pressed="${apTab === 'done'}">처리한 결재 ${D.approvals.length - pendingApprovals().length}</button></div>
        <ul class="ilist">${list.map(a => { const s = who(a.requestedByAgentId), p = a.payload || {}; return `<li><button type="button" data-ap="${a.id}" ${a.id === curAp ? 'aria-current="true"' : ''}>${av(s)}<div><div class="ti">${esc(p.title || '(제목 없음)')}</div><div class="meta">${catChip(p.category)}<span>${esc(s?.n || '?')}</span><span>${ago(a.createdAt)}</span>${a.status !== 'pending' ? `<span class="res ${a.status}">${APS[a.status] || a.status}</span>` : ''}</div></div></button></li>` }).join('') || `<li class="none" style="padding:24px 18px">${apTab === 'pending' ? '결재 대기가 없습니다.' : '처리한 결재가 없습니다.'}</li>`}</ul>
      </div>
      <div class="detail" id="detail">${apDetail()}</div>
    </section>`;
  },

  async talk() {
    let th = D.issues.filter(i => i.status !== 'cancelled').filter(i => !talkFilter || i.assigneeAgentId === byId(talkFilter)?.agent?.id || i.createdByAgentId === byId(talkFilter)?.agent?.id)
      .sort((a, b) => new Date(b.lastActivityAt || b.updatedAt) - new Date(a.lastActivityAt || a.updatedAt));
    if (!th.find(i => i.id === curThread)) curThread = th[0]?.id || null;
    const f = talkFilter && byId(talkFilter);
    return `
    <section class="card talk">
      <div class="tlist">
        <div class="tl-h">${f ? `<span>${av(f, 'sm')} <b>${esc(f.n)}</b>의 업무</span><button class="linkish" data-tf="">전체 보기</button>` : `<span>업무 ${th.length}건 · 최근 대화 순</span>`}</div>
        <ul>${th.map(i => { const a = who(i.assigneeAgentId), c = who(i.createdByAgentId), bad = i.status === 'blocked' || revised(i); return `<li><button type="button" data-thread="${i.id}" ${i.id === curThread ? 'aria-current="true"' : ''} class="${bad ? 'bad' : ''}"><span class="pair">${av(c || null, 'sm')}${a && a !== c ? av(a, 'sm') : ''}</span><div><div class="ti">${bad ? `<span class="warn-ic" aria-label="문제 있음">${ic('alert')}</span>` : ''}${esc(plain(i.title))}</div><div class="meta"><span class="mono">${esc(i.identifier)}</span>${pill(i.status)}<span>${ago(i.lastActivityAt || i.updatedAt)}</span></div></div></button></li>` }).join('') || '<li class="none" style="padding:24px 18px">아직 직원끼리 주고받은 업무가 없습니다.</li>'}</ul>
      </div>
      <div class="thread" id="thread">${curThread ? await threadView(curThread) : '<div class="none" style="padding:40px">왼쪽에서 업무를 고르세요.</div>'}</div>
    </section>`;
  },

  board() {
    const cols = [['대기', ['todo', 'backlog']], ['진행 중', ['in_progress']], ['검토 중', ['in_review']], ['막힘', ['blocked']], ['완료', ['done']]];
    const work = D.issues.filter(i => !isReport(i));
    return `<div class="board">${cols.map(([h, ks]) => { const it = work.filter(i => ks.includes(i.status)); return `<section class="col ${h === '막힘' ? 'bad-col' : ''}"><h3>${h}<span class="n">${it.length}</span></h3>${it.map(i => { const s = who(i.assigneeAgentId); return `<button type="button" class="task" data-thread="${i.id}"><div class="tt">${esc(i.title)}</div><div class="who">${av(s, 'sm')}<span>${esc(s?.n || '담당 없음')}</span><span class="mono" style="margin-left:auto">${esc(i.identifier)}</span></div></button>` }).join('') || '<div class="none">없음</div>'}</section>` }).join('')}</div>
    ${work.length ? '' : '<p class="none" style="margin-top:14px">아직 보고가 아닌 업무가 없습니다. 직원이 <code>pc.py ask</code>로 일을 넘기거나 대표이 위에서 지시하면 여기에 쌓입니다.</p>'}`;
  },

  staff() {
    return TEAMS.map(t => `<section class="staff-team"><h3><i style="background:${t.c}"></i>${t.name}</h3><div class="staff-grid">${STAFF.filter(s => s.team === t.id).map(s => {
      const now = s.agent ? D.issues.filter(i => i.assigneeAgentId === s.agent.id && !isReport(i) && i.status !== 'done' && i.status !== 'cancelled') : [];
      return `<button type="button" class="scard ${s.agent ? '' : 'off'}" data-staff="${s.id}">
        <div class="row">${av(s)}<div><div class="nm">${esc(s.n)}</div><div class="rl">${tline(s)}</div></div><span style="margin-left:auto">${spill(s)}</span></div>
        <div class="cur">${s.agent ? (now[0] ? esc(now[0].title) : '맡은 일 없음') : 'Paperclip에 아직 등록하지 않음'}</div>
        <div class="ft"><span class="lv">L${s.lv}</span><span>${LV[s.lv][1]}</span><span class="last">${s.agent?.lastHeartbeatAt ? ago(s.agent.lastHeartbeatAt) : ''}</span></div>
      </button>` }).join('')}</div></section>`).join('');
  },

  org() {
    const h = byId(CEO_ID);
    return `<section class="card org">
      <div class="org-top">
        <div class="onode ceo"><span class="av" style="background:var(--gold);color:var(--brand)">${esc((OWNER.n || '대')[0])}</span><div><div class="nm">${esc(OWNER.n || '대표')}</div><div class="rl">${esc(OWNER.title || '대표')} · 최종 결재 · 사람</div></div></div>
        <div class="vline"></div>
        <button type="button" class="onode mgr" data-staff="${h.id}">${av(h)}<div><div class="nm">${h.n} <span class="ttl">${h.title}</span></div><div class="rl">${h.role}</div></div></button>
        <div class="vline"></div>
      </div>
      <div class="org-divs">${DIVS.map(d => { const x = byId(d.head); return `<div class="odiv"><button type="button" class="onode exec" data-staff="${x.id}">${av(x)}<div><div class="nm">${esc(x.n)} <span class="ttl">${esc(x.title)}</span></div><div class="rl">${esc(x.role)}</div></div></button>${d.teams.map(tid => { const t = team(tid); return `<div class="oteam"><div class="th"><i style="background:${t.c}"></i>${t.name}</div>${STAFF.filter(s => s.team === tid).map(s => `<button type="button" class="onode omem ${s.agent ? '' : 'off'}" data-staff="${s.id}">${av(s)}<div><div class="nm">${esc(s.n)}</div><div class="rl">${esc(s.title)}</div></div></button>`).join('')}</div>` }).join('')}</div>` }).join('')}</div>
    </section>`;
  },

  async brain() {
    let b = { rules: [], decisions: '' };
    try { b = await (await fetch('/local/brain')).json() } catch { }
    return `<section class="card"><div class="card-h"><h2>${esc(byId(CEO_ID)?.n || 'CEO')}가 따르는 규칙</h2><span class="sub">규칙 폴더 <code>rules/</code> 그대로</span></div>
      <div class="rules-doc">${b.rules.map(r => `<details><summary>${esc(r.title)} <span class="mono">${esc(r.file)}</span></summary><div class="md">${md(r.text)}</div></details>`).join('') || '<p class="none">규칙 파일을 읽지 못했습니다.</p>'}</div></section>
      <section class="card" style="margin-top:16px"><div class="card-h"><h2>대표 결정 기록</h2><span class="sub"><code>decisions/log.md</code> 최근 부분</span></div><div class="md brief-doc">${md(b.decisions) || '<p class="none">없음</p>'}</div></section>
      <section class="card" style="margin-top:16px"><div class="card-h"><h2>자율 단계</h2></div><table class="levels"><tbody>${LV.map(l => `<tr><td>${l[0]}</td><td>${l[1]}</td><td>${l[2]}</td></tr>`).join('')}</tbody></table></section>`;
  }
};
const APS = { approved: '승인', rejected: '반려', revision_requested: '수정 지시', cancelled: '취소' };
const revised = i => D.activity.some(a => a.action === 'approval.revision_requested' && (a.details?.linkedIssueIds || []).includes(i.id));

/* ---------- 결재 상세 ---------- */
function apDetail() {
  const a = D.approvals.find(x => x.id === curAp); if (!a) return '<div class="none" style="padding:40px">결재를 고르세요.</div>';
  const p = a.payload || {}, s = who(a.requestedByAgentId), c = CAT[p.category], dl = p.deadlines || {};
  const v = x => x && x !== 'None' ? esc(x) : '<span class="miss">미기재</span>';
  const dls = (dl.legal || dl.due) ? `<span class="dls">${dl.legal ? `<span class="dl legal"><b>필수</b>${esc(dl.legal)}<i class="srcb">${esc(dl.legalSource || '출처 미기재')}</i></span>` : '<span class="dl legal none"><b>필수</b>기한 없음</span>'}${dl.due ? `<span class="dl due"><b>내부</b>${esc(dl.due)}</span>` : ''}</span>` : '';
  return `
    <div class="dhd">${catChip(p.category)}${s ? `<span class="tag" style="color:${team(s.team).c}">${team(s.team).name}</span>` : ''}${dls}</div>
    <h2>${esc(p.title || '(제목 없음)')}</h2>
    <div class="from">${av(s)}<span><b>${esc(s?.n || '?')}</b> · ${esc(s?.title || '')} · ${clock(a.createdAt)} 요청</span></div>
    ${p.category === 'send' ? `<dl class="meta2"><dt>받는 사람</dt><dd>${v(p.to)}</dd><dt>보내는 방법</dt><dd>${v(p.via)}</dd></dl>` : ''}
    ${p.category === 'pub' ? `<dl class="meta2"><dt>채널</dt><dd>${v(p.channel)}</dd><dt>발행 시점</dt><dd>${v(p.when)}</dd></dl>` : ''}
    <div class="look"><div class="h">대표이 보실 것 <span>${(p.look || []).length}개</span></div><ol>${(p.look || []).map(l => `<li><b>${esc(l.where)}</b><span>${esc(l.question)}</span></li>`).join('') || '<li><span class="miss">직원이 짚은 것이 없습니다 — 수정 지시로 돌려보내세요</span></li>'}</ol></div>
    ${p.body ? `<div class="opinion"><div class="h">${ic('file')}보고 내용</div><div class="md">${md(p.body)}</div></div>` : ''}
    ${(p.choices || []).length ? `<div class="choices-ro"><div class="h">고를 것</div><ul>${p.choices.map(ch => `<li>${esc(ch)}</li>`).join('')}</ul></div>` : ''}
    ${a.status !== 'pending' ? `<div class="decided ${a.status}">${a.status === 'approved' ? '✓' : a.status === 'rejected' ? '✕' : '↩'} ${APS[a.status] || a.status} · ${a.decidedAt ? clock(a.decidedAt) : ''}${a.decisionNote ? ` — ${esc(a.decisionNote)}` : ''}</div>` : confirmId === a.id ? `
    <div class="confirm" role="alertdialog" aria-labelledby="cft"><p id="cft"><b>${confirmText(a)}</b></p><div class="decide"><button class="btn primary" data-act="approve">${ic('check')}네, 승인합니다</button><button class="btn" data-act="cancel">취소</button></div></div>` : `
    <div class="decide">
      <button class="btn primary" data-act="ask">${ic(c?.ic || 'check')}${c?.ok || '승인'}…</button>
      <button class="btn" data-act="request-revision">${ic('edit')}수정 지시</button>
      <button class="btn danger" data-act="reject">${ic('x')}반려</button>
    </div>
    <label class="note"><span>대표 메모 (수정 지시·반려 때 직원에게 전달)</span><textarea id="apNote" rows="2" placeholder="예: 42류는 빼고 다시 올려 주세요"></textarea></label>`}
    ${a._thread ? `<button class="linkish" data-thread="${a._thread}" style="margin-top:12px">${ic('talk')}이 결재가 나온 업무 대화 보기</button>` : ''}`;
}
function confirmText(a) {
  const p = a.payload || {}, or = (v, d) => (v && v !== 'None' ? esc(v) : d);
  if (p.category === 'send') return `고객 발송 — ${or(p.to, '받는 사람 미기재')}에게 ${or(p.via, '발송 방법 미기재')}로 보냅니다. 승인하면 바로 발송됩니다.`;
  if (p.category === 'pub') return `콘텐츠 발행 — ${or(p.channel, '채널 미기재')}에 ${or(p.when, '시점 미기재')} 발행합니다. 승인하면 공개됩니다.`;
  return `내부 승인 — 「${esc(p.title || '')}」을 이대로 결정합니다.`;
}
const busy = new Set();
async function decide(a, act) {
  if (busy.has(a.id)) return; busy.add(a.id); confirmId = null;
  const note = (document.getElementById('apNote')?.value || '').trim();
  const label = { approve: '승인', reject: '반려', 'request-revision': '수정 지시' }[act];
  try {
    await api(`/approvals/${a.id}/${act}`, { method: 'POST', body: JSON.stringify({ decisionNote: `대표 ${label} (대시보드)${note ? ` — ${note}` : ''}` }) });
    toast(`<b>${label}</b> — ${esc(a.payload?.title || '')}`);
  } catch (e) { toast(`처리하지 못했습니다: ${esc(e.message)}`) }
  finally { busy.delete(a.id) }
  await refresh();
}

/* ---------- 업무 대화 (말풍선) ---------- */
async function threadView(id) {
  const i = issueOf(id); if (!i) return '';
  let cs = [], acts = [], aps = [];
  try { [cs, acts, aps] = await Promise.all([api(`/issues/${id}/comments?order=asc`), api(`/issues/${id}/activity`), api(`/issues/${id}/approvals`)]) } catch (e) { return `<div class="none" style="padding:30px">대화를 불러오지 못했습니다: ${esc(e.message)}</div>` }
  cs = items(cs); acts = items(acts); aps = items(aps);
  const ev = [];
  const creator = who(i.createdByAgentId);
  ev.push({ t: i.createdAt, k: 'msg', s: creator, boss: !i.createdByAgentId, body: i.description || '(내용 없음)', head: `${i.createdByAgentId ? '' : '대표 지시 · '}${who(i.assigneeAgentId) ? `→ ${who(i.assigneeAgentId).n}에게` : ''}` });
  cs.forEach(c => ev.push({ t: c.createdAt, k: 'msg', s: who(c.authorAgentId), boss: !c.authorAgentId, body: c.body }));
  acts.forEach(a => {
    const d = a.details || {}, ch = d.changes || {};
    if (a.action !== 'issue.updated') return;
    if (ch.status && ch.status.to !== ch.status.from) {
      const by = who(a.actorId)?.n || (a.actorType === 'user' ? '대표' : '?');
      ev.push({ t: a.createdAt, k: 'sys', bad: ch.status.to === 'blocked', text: `${by} — 상태를 「${(ST[ch.status.from] || [ch.status.from || '?'])[0]}」에서 「${(ST[ch.status.to] || [ch.status.to])[0]}」(으)로 바꿈` });
    }
    if (ch.assigneeAgentId && ch.assigneeAgentId.to !== ch.assigneeAgentId.from) ev.push({ t: a.createdAt, k: 'sys', text: `담당이 ${who(ch.assigneeAgentId.to)?.n || '?'}(으)로 바뀜` });
  });
  aps.forEach(a => {
    a._thread = id;
    const ap = D.approvals.find(x => x.id === a.id); if (ap) ap._thread = id;
    ev.push({ t: a.createdAt, k: 'ap', a });
    if (a.status !== 'pending' && a.decidedAt) ev.push({ t: a.decidedAt, k: 'sys', boss: true, bad: a.status !== 'approved', text: `대표 ${APS[a.status] || a.status} — ${a.payload?.title || ''}${a.decisionNote ? ` · ${a.decisionNote}` : ''}` });
  });
  ev.sort((a, b) => new Date(a.t) - new Date(b.t));
  const people = [...new Set(ev.filter(e => e.s).map(e => e.s.id))].map(byId);
  const firstBad = ev.findIndex(e => e.bad || (e.k === 'msg' && BADRE.test(e.body || '')));
  return `
    <div class="th-h"><div><div class="mono th-id">${esc(i.identifier)}</div><h2>${esc(plain(i.title))}</h2>
      <div class="th-meta">${pill(i.status)}<span>담당 ${esc(who(i.assigneeAgentId)?.n || '없음')}</span><span>요청 ${esc(creator?.n || '대표')}</span><span class="ppl">${people.map(p => av(p, 'sm')).join('')}</span></div></div>
      <div class="th-acts">${firstBad >= 0 ? `<button class="btn sm danger-soft" data-jump="ev${firstBad}">${ic('alert')}문제가 처음 생긴 곳</button>` : ''}
        <button class="btn sm" type="button" data-cc="${i.id}">${ic('term')}Claude Code 대화창</button>
        <button class="btn sm" type="button" data-replay>${ic('play')}다시 보기</button>
        <button class="btn sm" type="button" data-raw aria-pressed="${rawMode}">${ic('eye')}${rawMode ? '읽기 쉽게' : '원문 보기'}</button></div></div>
    <div class="rp" id="rp" role="status"><span id="rpTxt">다시 보기</span><div class="bar"><i id="rpBar"></i></div><span class="mono">실제 걸린 시간 ${esc(span(ev))}</span><button class="btn sm" type="button" data-rpstop>${ic('stop')}멈춤</button></div>
    <ol class="bubbles" aria-label="업무 대화">${ev.map((e, n) => bubble(e, n, firstBad)).join('')}</ol>
    <form class="reply" id="reply"><label for="replyIn" class="sr">대표 메시지</label><textarea id="replyIn" rows="2" placeholder="대표 메시지 — 이 업무 대화에 남깁니다 (끝나지 않은 업무면 담당 직원이 바로 깨어나 읽습니다)"></textarea><button class="btn primary" type="submit">${ic('send')}남기기</button></form>`;
}

/* ---------- 다시 보기: 실제로 오간 말을 처음부터 순서대로 다시 띄운다 (기다린 시간은 줄인다) ---------- */
function span(ev) {
  const ts = ev.map(e => +new Date(e.t)).filter(Boolean); if (ts.length < 2) return '-';
  const sec = Math.round((Math.max(...ts) - Math.min(...ts)) / 1000), m = Math.floor(sec / 60);
  return m ? `${m}분 ${sec % 60}초` : `${sec}초`;
}
let replaying = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function startReplay() {
  const box = content.querySelector('.bubbles'); if (!box || replaying) return;
  const tok = replaying = { stop: false }, lis = [...box.children];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const txt = document.getElementById('rpTxt'), bar = document.getElementById('rpBar');
  const topOf = el => box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top;
  const wait = async ms => { for (let t = 0; t < ms && !tok.stop; t += 100) await sleep(100) };
  lis.forEach(li => li.hidden = true); box.scrollTop = 0; document.body.classList.add('replaying');
  const tip = document.createElement('li');
  for (let n = 0; n < lis.length && !tok.stop; n++) {
    const li = lis[n], len = li.textContent.length, isMsg = li.classList.contains('msg');
    txt.textContent = `다시 보기 ${n + 1}/${lis.length}`; bar.style.width = `${(n + 1) / lis.length * 100}%`;
    if (isMsg && !still) {
      const me = li.classList.contains('me'), avh = li.querySelector(':scope > .av')?.outerHTML || '', name = li.querySelector('.bh b')?.textContent || '';
      const inner = `<div class="bwrap"><div class="bh"><b>${esc(name)}</b><span>쓰는 중</span></div><div class="bub dots" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
      tip.className = 'msg typing' + (me ? ' me' : ''); tip.innerHTML = me ? inner + avh : avh + inner;
      box.insertBefore(tip, li); box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
      await wait(Math.min(1700, 700 + len * 3)); tip.remove(); if (tok.stop) break;
    }
    li.hidden = false; li.classList.add('rp-in');
    box.scrollTo({ top: Math.max(0, topOf(li) - 14), behavior: still ? 'auto' : 'smooth' });
    const hold = still ? 0 : isMsg ? Math.min(7500, Math.max(1500, 800 + len * 24)) : 800;
    const over = topOf(li) + li.offsetHeight - (box.scrollTop + box.clientHeight);
    if (over > 0 && isMsg) { await wait(hold * .45); box.scrollTo({ top: topOf(li) + li.offsetHeight - box.clientHeight + 18, behavior: 'smooth' }); await wait(hold * .55) } else await wait(hold);
  }
  tip.remove(); lis.forEach(li => { li.hidden = false; li.classList.remove('rp-in') });
  document.body.classList.remove('replaying'); document.body.dataset.replayDone = '1'; replaying = null;
  if (!tok.stop) box.scrollTop = box.scrollHeight;
}
function bubble(e, n, firstBad) {
  const mark = n === firstBad ? ' first-bad' : '';
  if (e.k === 'sys') return `<li id="ev${n}" class="sys ${e.bad ? 'bad' : ''}${mark}">${e.bad ? `<span class="warn-ic" aria-label="문제">${ic('alert')}</span>` : ''}<span>${esc(e.text)}</span><time>${clock(e.t)}</time></li>`;
  if (e.k === 'ap') {
    const p = e.a.payload || {}, s = who(e.a.requestedByAgentId);
    return `<li id="ev${n}" class="msg${mark}">${av(s)}<div class="bwrap"><div class="bh"><b>${esc(s?.n || '?')}</b><span>${esc(s?.title || '')}</span><time>${clock(e.t)}</time></div><div class="bub apb">${catChip(p.category)}<b>결재 요청</b> · ${esc(p.title || '')}<button class="linkish" data-apopen="${e.a.id}">결재함에서 열기 →</button></div></div></li>`;
  }
  const s = e.s, boss = e.boss && !s, bad = BADRE.test(e.body || '');
  return `<li id="ev${n}" class="msg ${boss ? 'me' : ''} ${bad ? 'bad' : ''}${mark}">${boss ? '' : av(s)}<div class="bwrap"><div class="bh"><b>${esc(boss ? '대표' : s?.n || '?')}</b><span>${esc(boss ? 'Founder' : s?.title || '')}</span>${e.head ? `<span class="to">${esc(e.head)}</span>` : ''}<time>${clock(e.t)}</time></div><div class="bub">${bad ? `<span class="badtag">${ic('alert')}문제 신호</span>` : ''}${md(e.body)}</div></div>${boss ? av(null) : ''}</li>`;
}

/* ---------- 연결 ---------- */
const bind = {
  inbox() {
    content.querySelectorAll('[data-aptab]').forEach(b => b.onclick = () => { apTab = b.dataset.aptab; curAp = null; confirmId = null; go('inbox') });
    content.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => { curAp = b.dataset.ap; confirmId = null; go('inbox') });
    content.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = D.approvals.find(x => x.id === curAp); const k = b.dataset.act;
      if (k === 'ask') { confirmId = a.id; go('inbox') } else if (k === 'cancel') { confirmId = null; go('inbox') } else decide(a, k);
    });
  },
  talk() {
    content.querySelector('#reply')?.addEventListener('submit', async ev => {
      ev.preventDefault(); const t = document.getElementById('replyIn').value.trim(); if (!t) return;
      try { await api(`/issues/${curThread}/comments`, { method: 'POST', body: JSON.stringify({ body: t }) }); toast('대표 메시지를 남겼습니다') } catch (e) { toast(`남기지 못했습니다: ${esc(e.message)}`) }
      refresh();
    });
    content.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { talkFilter = b.dataset.tf || null; curThread = null; go('talk') });
    content.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => { const el = document.getElementById(b.dataset.jump); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.classList.add('flash'); setTimeout(() => el?.classList.remove('flash'), 1600) });
    content.querySelector('[data-replay]')?.addEventListener('click', startReplay);
    content.querySelector('[data-rpstop]')?.addEventListener('click', () => { if (replaying) replaying.stop = true });
    content.querySelector('[data-raw]')?.addEventListener('click', () => { rawMode = !rawMode; try { localStorage.setItem('aios.raw', rawMode ? '1' : '0') } catch { } go('talk') });
    const box = content.querySelector('.bubbles'); if (box) box.scrollTop = box.scrollHeight;
  }
};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return }
  const t = e.target.closest('[data-thread]'); if (t) { closeDrawer(); curThread = t.dataset.thread; go('talk'); return }
  const ao = e.target.closest('[data-apopen]'); if (ao) { const a = D.approvals.find(x => x.id === ao.dataset.apopen); apTab = a?.status === 'pending' ? 'pending' : 'done'; curAp = ao.dataset.apopen; go('inbox'); return }
  const st = e.target.closest('[data-staff]'); if (st) { openDrawer(st.dataset.staff); return }
});

/* ---------- 직원 상세 ---------- */
const drawer = document.getElementById('drawer'), scrim = document.getElementById('scrim');
function openDrawer(id) {
  const s = byId(id), t = team(s.team), r = (s.rk && ROLE[s.rk]) || { d: [], src: [], conn: [] };
  const mine = s.agent ? D.issues.filter(i => i.assigneeAgentId === s.agent.id || i.createdByAgentId === s.agent.id).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)) : [];
  drawer.innerHTML = `
   <div class="dh">${av(s, 'lg')}<div><div style="font-weight:700;font-size:18px">${esc(s.n)}</div><div style="font-size:13px;color:var(--ink-3)"><span class="ttl">${esc(s.title)}</span>${t.name} · ${esc(s.role)}</div></div><button class="x" type="button" aria-label="닫기" id="dx">×</button></div>
   <div class="db">
     <div><h4>지금 상태</h4><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${spill(s)}${s.agent ? '' : '<span class="none">Paperclip에 등록하면 일을 받을 수 있습니다</span>'}${s.agent && LIVE.some(r => r.agentId === s.agent.id) ? `<button class="linkish" type="button" data-ccagent="${s.agent.id}">${ic('term')}Claude Code 대화창 보기</button>` : ''}</div></div>
     ${mine.length ? `<div><h4>업무 대화 ${mine.length}건</h4><ul class="hist">${mine.slice(0, 6).map(i => `<li><button class="linkish" data-thread="${i.id}">${esc(i.identifier)} ${esc(i.title)}</button><span>${pill(i.status)}</span></li>`).join('')}</ul></div>` : ''}
     ${r.d.length ? `<div><h4>맡는 일</h4><ul class="duty">${r.d.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
     ${r.src.length ? `<div><h4>이 역할의 근거 문서</h4><ul class="srcl">${r.src.map(([w, n]) => `<li><span>${w}</span><b>${n}</b></li>`).join('')}</ul></div>` : ''}
     ${r.conn.length ? `<div><h4>연결</h4><div class="chips">${r.conn.map(c => `<span>${esc(c)}</span>`).join('')}</div></div>` : ''}
     <div><h4>자율 단계</h4><div class="autodesc"><b>L${s.lv} ${LV[s.lv][1]}</b> — ${LV[s.lv][2]}</div></div>
     ${s.skills.length ? `<div><h4>쓰는 스킬</h4><div class="chips">${s.skills.map(k => `<span>${esc(k)}</span>`).join('')}</div></div>` : ''}
   </div>
   <div class="df">${s.agent ? `<button class="btn primary" type="button" data-tfopen="${s.id}">${ic('talk')}${esc(s.n)}의 업무 대화</button><form id="dtask" class="dtask"><input id="dtaskIn" placeholder="${esc(s.n)}에게 맡길 일 (대표 지시로 등록)" autocomplete="off"><button class="btn" type="submit">${ic('send')}맡기기</button></form>` : '<span class="none">아직 배치 전인 직원입니다.</span>'}</div>`;
  drawer.classList.add('on'); scrim.classList.add('on'); drawer.setAttribute('aria-hidden', 'false');
  document.getElementById('dx').onclick = closeDrawer; document.getElementById('dx').focus();
  drawer.querySelector('[data-tfopen]')?.addEventListener('click', () => { talkFilter = s.id; curThread = null; closeDrawer(); go('talk') });
  drawer.querySelector('#dtask')?.addEventListener('submit', async ev => { ev.preventDefault(); const v = document.getElementById('dtaskIn').value.trim(); if (!v) return; await assign(s, v); closeDrawer() });
}
function closeDrawer() { drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true') }
scrim.onclick = closeDrawer; document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer() });

async function assign(s, text) {
  let made = null, again = false;
  try {
    const r = await api(`/companies/${COMPANY}/issues`, { method: 'POST', body: JSON.stringify({ title: text.slice(0, 120), description: text, status: 'todo', priority: 'medium', assigneeAgentId: s.agent.id }) });
    // Paperclip 은 조금 전과 제목이 같은 지시를 새로 만들지 않고 먼저 것을 돌려준다 → 맡겨진 것처럼 보이지 않게 알린다
    made = r; again = D.issues.some(i => i.id === r.id);
    if (again) toast(`같은 지시가 이미 있습니다 — ${esc(r.identifier || '')}. 새로 맡기려면 문장을 조금 바꿔 주세요.`);
    else toast(`<b>${esc(s.n)}</b>에게 맡겼습니다 — ${esc(r.identifier || '')}. Paperclip이 ${esc(s.n)}을(를) 깨워 이 맥에서 바로 시작합니다.`);
  } catch (e) { toast(`맡기지 못했습니다: ${esc(e.message)}`) }
  await refresh();
  if (made?.id) openCC(made.id, { wait: !again });      // 맡긴 자리에서 Claude Code 가 일하는 모습을 바로 띄운다 (cc.js)
}
document.getElementById('cmd').onsubmit = async e => {
  e.preventDefault(); const v = document.getElementById('cmdIn').value.trim(); if (!v) return;
  const h = byId(CEO_ID); if (!h || !h.agent) { toast('CEO 직원이 Paperclip에 없습니다'); return }
  await assign(h, v); document.getElementById('cmdIn').value = '';
};

(async () => {
  await load();
  const want = new URLSearchParams(location.search).get('replay'), hit = want && D.issues.find(i => i.identifier === want);
  if (hit) { curThread = hit.id; await go('talk'); await sleep(900); startReplay() } else go('home');
  setInterval(async () => { if (!replaying && !document.hidden && !drawer.classList.contains('on') && !(document.activeElement?.matches('textarea,input') && !document.activeElement.closest('#cc'))) { await load(); go(cur, true) } }, 30000) })();
