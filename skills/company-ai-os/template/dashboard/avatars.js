/* 직원 일러스트 — 머리 모양·옷차림을 조합한 플랫 SVG.
 * dashboard/img/<직원id>.jpg|png 를 넣으면 그 사진을 대신 쓴다. company.json 의 look 이 없으면 id 로 자동으로 고른다.
 * look: { skin, hair, hc(머리색), outfit, suit, tie, glasses, beard, smirk, ear } */
const SKIN = { light: ['#F2CFB0', '#d9ad8c'], fair: ['#EBC09A', '#caa584'], tan: ['#D8A47F', '#b9845f'], brown: ['#A86F4C', '#8a5536'], deep: ['#7A4A2E', '#5f3720'] };

function avatarSVG(look, label) {
  const L = Object.assign({ skin: 'fair', hair: 'short', hc: '#4a3a2c', outfit: 'suit', suit: '#1f2a3a', tie: '#7a1f2b', bg: '#EFE6D3' }, look);
  const [sk, sk2] = SKIN[L.skin] || SKIN.fair;
  const hc = L.hc, p = [];
  p.push(`<rect width="64" height="64" fill="${L.bg}"/>`);
  // 뒤쪽 머리(긴 머리)
  const back = {
    long: `<path d="M18 30 C16 46 18 56 22 60 L42 60 C46 56 48 46 46 30 Z" fill="${hc}"/>`,
    wave: `<path d="M17 28 C13 40 15 52 20 60 C24 58 26 61 30 59 L36 59 C40 61 42 58 46 60 C51 52 51 40 47 28 Z" fill="${hc}"/>`,
    red: `<path d="M16 27 C11 40 14 53 19 61 C23 58 27 62 31 59 L35 59 C39 62 43 58 47 61 C52 53 53 40 48 27 Z" fill="${hc}"/>`,
    bun: `<circle cx="32" cy="12.5" r="5.5" fill="${hc}"/>`,
    curlylong: `<path d="M15 26 C10 38 12 52 18 60 L46 60 C52 52 54 38 49 26 Z" fill="${hc}"/>`
  }[L.hair];
  if (back) p.push(back);
  // 몸·옷
  const body = 'M8 64 C8 51 18 45 32 45 C46 45 56 51 56 64 Z';
  if (L.outfit === 'blouse' || L.outfit === 'dress') {
    p.push(`<path d="${body}" fill="${L.suit}"/>`);
    p.push(`<path d="M25 45.6 Q32 53 39 45.6 L37 45 Q32 49 27 45 Z" fill="${sk}"/>`);
    if (L.outfit === 'dress') p.push(`<path d="M24 46 L32 58 L40 46" fill="none" stroke="${L.tie}" stroke-width="1.4" opacity=".8"/>`);
    if (L.pearl) p.push(`<path d="M26.5 47 Q32 52.5 37.5 47" fill="none" stroke="#f4f1ea" stroke-width="1.6" stroke-dasharray="0.1 2.1" stroke-linecap="round"/>`);
  } else if (L.outfit === 'cardigan' || L.outfit === 'hoodie') {
    p.push(`<path d="${body}" fill="${L.suit}"/>`);
    p.push(`<path d="M27 45.6 L32 52 L37 45.6 Z" fill="${L.outfit === 'hoodie' ? L.tie : '#f4f1ea'}"/>`);
    if (L.outfit === 'hoodie') p.push(`<path d="M22 47 Q32 55 42 47" fill="none" stroke="${L.tie}" stroke-width="3"/>`);
  } else {
    p.push(`<path d="${body}" fill="${L.suit}"/>`);
    p.push(`<path d="M26.6 45.6 L32 54.5 L37.4 45.6 Z" fill="#ffffff"/>`);
    p.push(`<path d="M26.6 45.6 L32 54.5 L29 64 L22 64 Z" fill="#000" opacity=".22"/><path d="M37.4 45.6 L32 54.5 L35 64 L42 64 Z" fill="#000" opacity=".22"/>`);
    if (L.outfit === 'suit3') p.push(`<path d="M28.5 50 L32 56 L35.5 50 L35 64 L29 64 Z" fill="${L.suit}" opacity=".9"/><circle cx="32" cy="59" r=".7" fill="#ddd"/>`);
    if (L.outfit !== 'open') p.push(`<path d="M31 47.2 L33 47.2 L33.9 55 L32 57.6 L30.1 55 Z" fill="${L.tie}"/>`);
    if (L.pocket) p.push(`<path d="M41 53 L45 52.5 L44.6 54 Z" fill="#fff"/>`);
  }
  // 목·귀·얼굴
  p.push(`<rect x="28.5" y="36.5" width="7" height="9.5" rx="3" fill="${sk2}"/>`);
  p.push(`<circle cx="21.6" cy="28.6" r="2.3" fill="${sk2}"/><circle cx="42.4" cy="28.6" r="2.3" fill="${sk2}"/>`);
  if (L.ear) p.push(`<circle cx="21.4" cy="31.6" r="1" fill="${L.ear}"/><circle cx="42.6" cy="31.6" r="1" fill="${L.ear}"/>`);
  p.push(`<ellipse cx="32" cy="27.5" rx="10.5" ry="12" fill="${sk}"/>`);
  // 앞머리
  const front = {
    slick: `<path d="M21 26 C20 15 26 12.5 33 12.5 C40 12.5 44.5 16 43 26 C42 20 39 18 34 17.6 C29 17.4 23.5 19 21 26 Z" fill="${hc}"/><path d="M25 17.5 C29 15.6 35 15.4 40 17.2" fill="none" stroke="#000" stroke-opacity=".18" stroke-width=".8"/>`,
    short: `<path d="M21 27 C19.5 16 26 13 32.5 13 C39.5 13 44.5 16.5 43 27 C41.5 23 40 21 37 20.5 C35 22 30 22 27 20.6 C24.5 21.4 22.5 23.5 21 27 Z" fill="${hc}"/>`,
    recede: `<path d="M21 26.5 C20.5 20 22 17.5 24.5 16.6 C24 20 23 22.6 21 26.5 Z M43 26.5 C43.5 20 42 17.5 39.5 16.6 C40 20 41 22.6 43 26.5 Z" fill="${hc}"/><path d="M26 16 C29 14.6 35 14.6 38 16 C35.5 15.6 28.5 15.6 26 16 Z" fill="${hc}"/>`,
    buzz: `<path d="M21.5 25 C21 16.5 26 14 32 14 C38 14 43 16.5 42.5 25 C41 20 37 18.6 32 18.6 C27 18.6 23 20 21.5 25 Z" fill="${hc}"/>`,
    bald: `<path d="M21.3 27 C21 24 21.5 22.5 22.4 21.6 L22.8 27 Z M42.7 27 C43 24 42.5 22.5 41.6 21.6 L41.2 27 Z" fill="${hc}"/>`,
    curly: `<g fill="${hc}"><circle cx="24" cy="20" r="4"/><circle cx="29" cy="16" r="4.4"/><circle cx="35" cy="15.6" r="4.4"/><circle cx="40" cy="19.4" r="4"/><circle cx="22" cy="25" r="3"/><circle cx="42" cy="25" r="3"/></g>`,
    side: `<path d="M21 27 C19.5 15.5 26.5 12.5 33 12.6 C40 12.8 44.6 16.6 43 27 C42 21.5 40 19.6 37.5 19 C33 20.6 26 19.4 23 23 C22 24.2 21.4 25.6 21 27 Z" fill="${hc}"/>`,
    long: `<path d="M20.5 30 C19 16 25.5 12.5 32 12.5 C38.5 12.5 45 16 43.5 30 C42.5 22 39 18.6 32 18.6 C27 19.6 23 22 20.5 30 Z" fill="${hc}"/>`,
    wave: `<path d="M20 31 C17.5 16 25 12 32 12 C39 12 46.5 16 44 31 C43 23 40 18.5 34 18 C28 19.5 23.5 22.5 20 31 Z" fill="${hc}"/>`,
    red: `<path d="M19.5 31 C16.5 15 24.5 11.5 32 11.5 C39.5 11.5 47.5 15 44.5 31 C43.5 22 39 17.5 31 17.6 C26 18.6 22 23 19.5 31 Z" fill="${hc}"/>`,
    bob: `<path d="M19.5 34 C18 16 25 12.5 32 12.5 C39 12.5 46 16 44.5 34 L41.5 34 C42 25 39.5 19.5 32 19 C24.5 19.5 22 25 22.5 34 Z" fill="${hc}"/>`,
    pixie: `<path d="M21 28 C19.5 16 25.5 12.6 32 12.6 C39 12.6 44.5 16 43 26 C40 19.5 33 18 27.5 20.5 C24.5 22 22.4 24.5 21 28 Z" fill="${hc}"/>`,
    bun: `<path d="M21.2 27 C20.5 17 26 14.6 32 14.6 C38 14.6 43.5 17 42.8 27 C41.5 21 37.5 19 32 19 C26.5 19 22.5 21 21.2 27 Z" fill="${hc}"/>`,
    curlylong: `<g fill="${hc}"><circle cx="23" cy="21" r="4.4"/><circle cx="28.5" cy="16" r="4.8"/><circle cx="35.5" cy="15.6" r="4.8"/><circle cx="41" cy="20.6" r="4.4"/><circle cx="21" cy="27.5" r="3.4"/><circle cx="43" cy="27.5" r="3.4"/></g>`
  }[L.hair] || '';
  p.push(front);
  // 눈썹·눈·입
  const br = L.hair === 'bald' ? '#3a332e' : hc;
  p.push(`<path d="M25.8 25.3 Q27.8 24.2 29.8 25" fill="none" stroke="${br}" stroke-width="1.15" stroke-linecap="round"/><path d="M34.2 25 Q36.2 24.2 38.2 25.3" fill="none" stroke="${br}" stroke-width="1.15" stroke-linecap="round"/>`);
  p.push(`<circle cx="27.8" cy="28.7" r="1.35" fill="#2a2321"/><circle cx="36.2" cy="28.7" r="1.35" fill="#2a2321"/>`);
  if (L.lash) p.push(`<path d="M26 27.6 L25.2 27 M38 27.6 L38.8 27" stroke="#2a2321" stroke-width=".8" stroke-linecap="round"/>`);
  if (L.glasses) p.push(`<g fill="none" stroke="#2b2b2b" stroke-width="1"><rect x="24.6" y="26.2" width="6.4" height="5" rx="1.6"/><rect x="33" y="26.2" width="6.4" height="5" rx="1.6"/><path d="M31 28.4 H33"/></g>`);
  if (L.beard) p.push(`<path d="M22.6 30 C23 37 27 40 32 40 C37 40 41 37 41.4 30 C40 34.5 37 36.4 32 36.4 C27 36.4 24 34.5 22.6 30 Z" fill="${L.beard}" opacity=".92"/>`);
  if (L.stubble) p.push(`<path d="M23.4 31 C24.4 36.6 28 39 32 39 C36 39 39.6 36.6 40.6 31" fill="none" stroke="${hc}" stroke-opacity=".35" stroke-width="2.2"/>`);
  p.push(L.smirk
    ? `<path d="M28.6 34 Q32 35.4 35.8 33.2" fill="none" stroke="#7a4a3a" stroke-width="1.15" stroke-linecap="round"/>`
    : `<path d="M28.8 33.6 Q32 35.8 35.2 33.6" fill="none" stroke="#7a4a3a" stroke-width="1.15" stroke-linecap="round"/>`);
  if (L.lip) p.push(`<path d="M29.4 33.9 Q32 35.6 34.6 33.9 Q32 34.6 29.4 33.9 Z" fill="${L.lip}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${label || ''}">${p.join('')}</svg>`;
}

/* company.json 에 look 이 없을 때 id 로 늘 같은 모습을 고른다 */
function autoLook(id) {
  let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = (a) => a[(h = (h * 1103515245 + 12345) >>> 0) % a.length];
  const hair = pick(['short', 'side', 'slick', 'long', 'bob', 'pixie', 'wave', 'bun']);
  const fem = ['long', 'bob', 'pixie', 'wave', 'bun'].includes(hair);
  return { skin: pick(['light', 'fair', 'tan', 'brown']), hair, hc: pick(['#2e2620', '#4a3a2c', '#6b4a2e', '#1b1412']),
           outfit: fem ? pick(['blouse', 'dress', 'suit']) : pick(['suit', 'suit3', 'cardigan', 'hoodie']),
           suit: pick(['#1f2a3a', '#2d3036', '#3a3f4a', '#3c4a3e', '#5b6068']), tie: pick(['#7a1f2b', '#16233a', '#6b2d5c', '#2a332c']), lash: fem ? 1 : 0 };
}
