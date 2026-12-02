/* Claude Code 대화창 — 직원에게 맡긴 일을 Claude Code 가 처리하는 모습을 그 자리에서 보여 준다.
 * Paperclip 은 직원을 깨울 때 Claude Code 를 창 없이 실행한다. 이 창은 그 실행 기록을 1.5초마다 이어 읽어
 * 「무엇을 했는지」 한 줄씩 띄운다(명령어·파일 경로는 서버에서 걸러 오지 않는다 — bin/cc_log.py).
 * 아래 입력칸에 쓴 말은 그 업무 대화에 대표님 메시지로 남고, Paperclip 이 담당 직원을 다시 깨운다. */
const ccEl = document.getElementById('cc'), ccChip = document.getElementById('ccChip');
const CC_ON = ['queued', 'running'], CC_SOON = 'scheduled_retry';      // 일하는 중 · Paperclip 이 잠시 뒤 다시 깨울 예정
let CC = null, LIVE = [], liveKey = '';
const hhmm = d => clock(d).slice(-5);
const dur = ms => { const s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60); return m ? `${m}분 ${s % 60}초` : `${s}초` };
const mss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
const typing = () => { const a = document.activeElement; return !!a?.matches('textarea,input') && !ccEl.contains(a) };      // 대화창 입력칸은 뒤 화면 갱신과 상관없다
const iga = n => n + (batchim(n) ? '이' : '가'), eul = n => n + (batchim(n) ? '을' : '를');

function closeCC() { if (!CC) return; clearTimeout(CC.timer); clearInterval(CC.clockT); CC = null; ccEl.hidden = true; ccEl.innerHTML = '' }

async function openCC(issueId, opt = {}) {
  closeCC();
  const me = CC = { id: issueId, wait: opt.wait ? Date.now() : 0, late: false, runs: [], comments: [], aps: [], logs: {}, wasLive: new Set(), seen: 0, first: true, err: '' };
  ccEl.hidden = false; ccEl.classList.remove('min');
  ccEl.innerHTML = `
    <header class="cc-h">
      <span class="cc-mark mono" aria-hidden="true">&gt;_</span>
      <div class="cc-ttl"><b>Claude Code</b><span id="ccSub"></span></div>
      <span class="cc-state" id="ccState" role="status" aria-atomic="true"></span>
      <button type="button" class="cc-x" data-ccmin aria-label="접기 또는 펴기" title="접기 · 펴기"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
      <button type="button" class="cc-x" data-ccclose aria-label="닫기" title="닫기">${ic('x')}</button>
    </header>
    <ol class="cc-log" id="ccLog" aria-label="Claude Code가 한 일"></ol>
    <div class="cc-foot" id="ccFoot" hidden></div>
    <form class="cc-in" id="ccIn"><label for="ccMsg" class="sr">이 업무에 이어서 말하기</label><input id="ccMsg" autocomplete="off"><button type="submit" aria-label="보내기">${ic('send')}</button></form>`;
  ccEl.querySelector('#ccIn').addEventListener('submit', async ev => {
    ev.preventDefault(); const box = document.getElementById('ccMsg'), v = box.value.trim(); if (!v || CC !== me) return;
    box.value = '';
    try { await api(`/issues/${me.id}/comments`, { method: 'POST', body: JSON.stringify({ body: v }) }); me.wait = Date.now(); me.late = false }
    catch (e) { toast(`보내지 못했습니다: ${esc(e.message)}`); box.value = v }
    ccTick();
  });
  me.clockT = setInterval(ccState, 1000);
  await ccTick();
}

async function ccTick() {
  const me = CC; if (!me) return;
  clearTimeout(me.timer);
  try {
    const [runs, live, cs] = await Promise.all([api(`/issues/${me.id}/runs`), api(`/issues/${me.id}/live-runs`), api(`/issues/${me.id}/comments?order=asc`)]);
    if (CC !== me) return;
    const all = items(runs).slice();
    items(live).forEach(l => { if (!all.some(r => r.runId === l.id)) all.push(Object.assign({ runId: l.id }, l)) });
    me.runs = all.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    me.comments = items(cs);
    await Promise.all(me.runs.map(async r => {
      if (r.status === CC_SOON) return;
      if (!CC_ON.includes(r.status) && me.logs[r.runId] && !me.wasLive.has(r.runId)) return;      // 끝난 실행은 한 번만 읽는다
      try { const j = await (await fetch(`/local/cc?run=${r.runId}`)).json(); if (j.events) me.logs[r.runId] = j.events } catch { }
      me.logs[r.runId] = me.logs[r.runId] || [];
    }));
    if (CC !== me) return;
    const liveNow = new Set(me.runs.filter(r => CC_ON.includes(r.status)).map(r => r.runId));
    const ended = [...me.wasLive].some(id => !liveNow.has(id));
    me.wasLive = liveNow;
    if (me.wait && me.runs.some(r => +new Date(r.createdAt) >= me.wait - 5000)) me.wait = 0;
    if (me.wait && Date.now() - me.wait > 90000) { me.wait = 0; me.late = true }
    if (ended || me.first) { try { me.aps = items(await api(`/issues/${me.id}/approvals`)) } catch { } }
    if (ended) ccSoftRefresh();
    me.err = '';
  } catch (e) { me.err = e.message }
  if (CC !== me) return;
  ccRender(); me.first = false;
  if (me.wasLive.size || me.wait) me.timer = setTimeout(ccTick, 1500);
  else if (me.runs.some(r => r.status === CC_SOON)) me.timer = setTimeout(ccTick, 5000);
}

/* 실행이 시작되거나 끝나면 뒤 화면(직원 상태·결재 수)도 바로 맞춘다 */
async function ccSoftRefresh() {
  if (replaying || typing()) return;
  await load(); if (!drawer.classList.contains('on')) await go(cur, true);
  if (CC) ccRender();      // 업무 상태가 바뀌었으면 입력칸 안내도 맞춘다
}

function ccState() {
  const me = CC, el = document.getElementById('ccState'); if (!me || !el) return;
  const live = me.runs.filter(r => CC_ON.includes(r.status)).pop(), soon = me.runs.some(r => r.status === CC_SOON), last = me.runs.filter(r => r.status !== CC_SOON).pop();
  let cls = 'idle', txt = '실행 기록 없음';
  if (live) { cls = 'on'; txt = live.status === 'queued' && !live.startedAt ? '차례 기다리는 중' : `일하는 중 · ${mss(Date.now() - new Date(live.startedAt || live.createdAt))}` }
  else if (me.wait) { cls = 'on'; txt = '깨우는 중' }
  else if (soon) { cls = 'on'; txt = '다시 깨울 예정' }
  else if (me.late) { cls = 'bad'; txt = '시작되지 않음' }
  else if (last) [cls, txt] = last.status === 'succeeded' ? ['ok', '끝남'] : last.status === 'cancelled' ? ['idle', '멈춤'] : ['bad', '실패'];
  if (el.textContent !== txt) el.textContent = txt;
  el.className = 'cc-state ' + cls;
}

function ccRender() {
  const me = CC, i = issueOf(me.id), log = document.getElementById('ccLog'); if (!log) return;
  const stick = me.first || log.scrollHeight - log.scrollTop - log.clientHeight < 90;
  const owner = (i && who(i.assigneeAgentId)) || who(me.runs[me.runs.length - 1]?.agentId), tl = [];      // 담당이 대표님께 돌아온 업무는 마지막으로 일한 직원을 보여 준다
  const put = (t, html) => tl.push({ t: +new Date(t) || 0, n: tl.length, html });
  const said = (s, t, body, head) => `<li class="cc-c">${av(s, 'sm')}<div><div class="cc-meta"><b>${esc(s?.n || '?')}</b>${head}<time>${hhmm(t)}</time></div><div class="md">${md(body)}</div></div></li>`;
  const mine = (t, body) => `<li class="cc-u"><div class="cc-ub">${md(body)}</div><div class="cc-meta">대표님<time>${hhmm(t)}</time></div></li>`;
  if (i) put(i.createdAt, i.createdByAgentId ? said(who(i.createdByAgentId), i.createdAt, i.description || i.title, '의 요청') : mine(i.createdAt, i.description || i.title));
  me.comments.forEach(c => put(c.createdAt, c.authorAgentId ? said(who(c.authorAgentId), c.createdAt, c.body, ' · 업무 대화에 남긴 말') : mine(c.createdAt, c.body)));
  me.runs.forEach(r => {
    const s = who(r.agentId), ev = me.logs[r.runId] || [], live = CC_ON.includes(r.status), t0 = r.startedAt || r.createdAt;
    if (r.status === CC_SOON) { put(Date.now(), `<li class="cc-end">Paperclip이 ${esc(eul(s?.n || '직원'))} ${r.scheduledRetryAt ? `${hhmm(r.scheduledRetryAt)}에 ` : '잠시 뒤 '}다시 깨울 예정 — 업무가 끝나지 않은 채 남아 있어서</li>`); return }
    put(t0, `<li class="cc-run">${av(s, 'sm')}<span><b>${esc(s?.n || '직원')}</b> · Claude Code 시작</span><time>${hhmm(t0)}</time></li>`);
    let ended = false;
    ev.forEach(e => {
      const t = e.t || t0;
      if (e.k === 'step') put(t, `<li class="cc-s ${e.st}"><i aria-hidden="true"></i><span class="cc-l">${esc(e.label)}</span>${e.detail ? `<span class="cc-d">${esc(plain(e.detail))}</span>` : ''}${e.st === 'err' ? `<span class="cc-n">잘 안 됨${e.note ? ` — ${esc(plain(e.note))}` : ''}</span>` : ''}<span class="sr">${e.st === 'run' ? '하는 중' : e.st === 'ok' ? '마침' : ''}</span></li>`);
      else if (e.k === 'think') put(t, `<li class="cc-t">${esc(plain(e.text))}</li>`);
      else if (e.k === 'say') put(t, `<li class="cc-say"><div class="md">${md(e.text)}</div></li>`);
      else if (e.k === 'end') { ended = true; put(t, `<li class="cc-end ${e.ok ? 'ok' : 'bad'}">${e.ok ? '끝' : '끝 — 문제 있음'}${e.ms ? ` · ${dur(e.ms)}` : ''}</li>`) }
    });
    if (live) put(Date.now() + 1, `<li class="cc-wait"><span class="cc-dots" aria-hidden="true"><i></i><i></i><i></i></span>${r.status === 'queued' && !r.startedAt ? '차례를 기다리는 중' : `${esc(iga(s?.n || '직원'))} 일하는 중`}</li>`);
    else if (!ended) {
      const handed = ev.filter(e => e.k === 'step').pop()?.label === '다음 직원에게 넘기기';
      const [c, txt] = r.status === 'succeeded' ? ['ok', '끝'] : r.status === 'cancelled' ? ['', handed ? '다음 직원에게 넘기고 끝' : '멈춤'] : ['bad', `실패${r.error ? ` — ${esc(plain(String(r.error)).slice(0, 160))}` : ''}`];
      put(r.finishedAt || t0, `<li class="cc-end ${c}">${txt}${r.startedAt && r.finishedAt ? ` · ${dur(new Date(r.finishedAt) - new Date(r.startedAt))}` : ''}</li>`);
    }
  });
  tl.sort((a, b) => a.t - b.t || a.n - b.n);
  const seen = me.seen; me.seen = tl.length;
  let h = tl.map((x, k) => k >= seen && !me.first ? x.html.replace('<li class="', '<li class="new ') : x.html).join('');
  if (me.wait) h += `<li class="cc-wait"><span class="cc-dots" aria-hidden="true"><i></i><i></i><i></i></span>Paperclip이 ${esc(eul(owner?.n || '담당 직원'))} 깨우는 중</li>`;
  if (me.late) h += `<li class="cc-end bad">1분 30초가 지나도 시작되지 않았습니다. Paperclip이 켜져 있는지, 이 직원이 다른 일을 하는 중인지 확인해 주세요.</li>`;
  if (me.err) h += `<li class="cc-end bad">기록을 불러오지 못했습니다 — ${esc(me.err)}</li>`;
  if (!me.runs.length && !me.wait && !me.late && !me.err) h += `<li class="cc-end">이 업무로 Claude Code가 실행된 기록이 아직 없습니다.</li>`;
  log.innerHTML = h;
  if (stick) log.scrollTop = log.scrollHeight;

  document.getElementById('ccSub').textContent = i ? `${owner?.n || '담당 없음'} · ${plain(i.title)}` : '';
  const pend = me.aps.filter(a => a.status === 'pending'), foot = document.getElementById('ccFoot');
  foot.hidden = !pend.length && !i;
  foot.innerHTML = `${pend.length ? `<span class="cc-ap"><b>결재 ${pend.length}건</b>이 올라왔습니다</span><button type="button" class="cc-link" data-apopen="${pend[0].id}">결재함에서 열기 →</button>` : '<span></span>'}${i ? `<button type="button" class="cc-link" data-thread="${i.id}">업무 대화에서 보기 →</button>` : ''}`;
  const box = document.getElementById('ccMsg'), over = i && ['done', 'cancelled'].includes(i.status);
  box.disabled = !!over; box.nextElementSibling.disabled = !!over;
  const mine2 = i && !who(i.assigneeAgentId);
  box.placeholder = over ? '끝난 업무입니다 — 새 일은 직원 화면에서 맡겨 주세요' : mine2 ? '지금 담당이 대표님입니다 — 남긴 말은 업무 대화에 기록만 됩니다' : `${owner?.n || '담당 직원'}에게 이어서 말하기`;
  ccState();
}

/* ---------- 지금 돌아가는 실행 (위쪽 알림) ---------- */
async function livePoll() {
  if (document.hidden) return;
  try { LIVE = items(await api(`/companies/${COMPANY}/live-runs`)) } catch { return }
  const key = LIVE.map(r => r.id).sort().join();
  if (key !== liveKey) { const first = liveKey === ''; liveKey = key || '-'; if (!first && !(CC && CC.wasLive.size)) ccSoftRefresh() }
  const names = [...new Set(LIVE.map(r => who(r.agentId)?.n || r.agentName || '직원'))];
  ccChip.hidden = !LIVE.length;
  const txt = LIVE.length ? `Claude Code 실행 중 · ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` 외 ${names.length - 2}명` : ''}` : '';
  if (ccChip.dataset.t !== txt) { ccChip.dataset.t = txt; ccChip.innerHTML = `<i aria-hidden="true"></i>${esc(txt)}` }
}
async function issueOfRun(r) {
  if (r.issueId) return r.issueId;
  try { return (await api(`/heartbeat-runs/${r.id}`)).issueId || null } catch { return null }
}
async function openLive(agentId) {
  const r = LIVE.find(x => !agentId || x.agentId === agentId); if (!r) return;
  const id = await issueOfRun(r);
  if (id) openCC(id); else toast('이 실행에 연결된 업무를 찾지 못했습니다');
}
ccChip.onclick = () => openLive();
document.addEventListener('click', e => {
  const o = e.target.closest('[data-cc]'); if (o) { openCC(o.dataset.cc); return }
  const a = e.target.closest('[data-ccagent]'); if (a) { closeDrawer(); openLive(a.dataset.ccagent); return }
  if (e.target.closest('[data-ccclose]')) { closeCC(); return }
  if (e.target.closest('[data-ccmin]')) { ccEl.classList.toggle('min'); return }
  if (ccEl.contains(e.target) && e.target.closest('[data-thread],[data-apopen]')) ccEl.classList.add('min');   // 뒤 화면을 가리지 않게 접는다
});
livePoll(); setInterval(livePoll, 4000);
