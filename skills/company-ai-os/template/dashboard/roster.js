/* 조직·직원 명부 — company.json 을 대시보드 서버(/local/company)에서 읽어 전역 값으로 만든다.
 * company.json 은 이 스킬이 대표님의 업무 문서를 읽고 만든다. 직접 고쳐도 된다(새로고침하면 반영). */
(function () {
  let C = { name: '우리 회사', owner: { n: '대표', title: '대표' }, ceo: 'ceo', teams: [], divisions: [], staff: [], companyId: '' };
  try {
    const x = new XMLHttpRequest();
    x.open('GET', '/local/company', false);      // 화면을 그리기 전에 명부가 있어야 해서 동기로 읽는다(로컬 전용 화면)
    x.send();
    if (x.status === 200) C = Object.assign(C, JSON.parse(x.responseText));
  } catch (e) { console.error('company.json 을 읽지 못했습니다', e); }

  const COLORS = ['#c2410c', '#1d4ed8', '#0f766e', '#a21caf', '#4d7c0f', '#b45309', '#be123c', '#4338ca', '#0e7490', '#71717a'];
  window.COMPANY = C.companyId;
  window.COMPANY_NAME = C.name;
  window.OWNER = C.owner;                         // 사람 대표 (결재하는 사람)
  window.CEO_ID = C.ceo;                          // 대표를 대신해 전 직원을 총괄하는 AI CEO 의 id
  window.TEAMS = [{ id: 'exec', name: '경영진', c: '#071909' }].concat(
    (C.teams || []).filter(t => t.id !== 'exec').map((t, i) => ({ id: t.id, name: t.name, c: t.color || COLORS[i % COLORS.length] })));
  window.DIVS = (C.divisions || []).map(d => ({ head: d.head, teams: d.teams }));
  window.STAFF = (C.staff || []).map(s => ({
    id: s.id, n: s.name, title: s.title, team: s.team || 'exec', role: s.role || '', lv: s.level ?? 2,
    skills: s.skills || [], look: s.look || null, rk: s.id
  }));
  window.ROLE = {};
  (C.staff || []).forEach(s => { ROLE[s.id] = { d: s.duties || [], src: (s.sources || []).map(x => [x, '']), conn: s.connections || [] }; });
  window.LV = [
    ['L0', '사람이 직접', 'AI는 손대지 않습니다.'],
    ['L1', '제안만', '직원이 방향을 제안하고, 대표가 매 단계 결정합니다.'],
    ['L2', '초안까지', '직원이 초안을 만들고, CEO 검토 뒤 대표가 승인해야 나갑니다.'],
    ['L3', '규칙대로 실행', '정해진 규칙 안에서는 CEO가 승인하고 처리합니다. 대표는 결과만 봅니다.'],
    ['L4', '완전 자율', '처음부터 끝까지 맡깁니다. 이상할 때만 알립니다.']
  ];
  window.IPT = () => false;                       // (원본의 업종 전용 표시는 쓰지 않는다)
  window.IPRULE = [];
})();
