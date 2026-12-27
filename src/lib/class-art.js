'use strict';
// PeerEd - the drawings of the class map: people, the object each subject puts on a desk, and the sign over
// someone who waits. Own drawings, inline SVG strings, picked by the place in the list: a person has no
// picture here, no gender and no name, only a role and a number.

const SK = ['#f3c9a5', '#d99a6c', '#a9693f', '#7a4a2e', '#eab68c'], HC = ['#2a1c17', '#5a3420', '#c98a3a', '#1b1b24', '#8a3b1c'];
const GR = ['#0f6b4b', '#14806a', '#2f7a34', '#0c5a63', '#4b7f1f'], PK = ['#d81e5b', '#e5476b', '#b3156b', '#ec5f45', '#c92a86'];
const hairs = [
  c => `<path d="M21 32Q17 8 40 8T59 32Q56 21 47 19 34 24 25 20 22 24 21 32Z" fill="${c}"/>`,
  c => `<path d="M20 58Q14 8 40 8T60 58Q53 60 53 46V26Q40 27 30 19 27 26 27 46 27 60 20 58Z" fill="${c}"/>`,
  c => `<g fill="${c}"><circle cx="27" cy="19" r="9"/><circle cx="40" cy="13" r="10"/><circle cx="53" cy="19" r="9"/><circle cx="21" cy="28" r="6"/><circle cx="59" cy="28" r="6"/></g>`,
  c => `<circle cx="40" cy="5" r="8" fill="${c}"/><path d="M21 31Q18 10 40 10T59 31Q54 19 40 19T21 31Z" fill="${c}"/>`,
  c => `<path d="M21 28Q18 7 41 7 62 7 59 28 57 17 45 17L49 12Q34 18 26 17 22 21 21 28Z" fill="${c}"/>`,
  c => `<path d="M22 30Q17 9 40 9T58 30Q54 20 40 20T22 30ZM57 24Q72 24 68 46 66 56 62 52 63 38 56 32Z" fill="${c}"/>`,
  c => `<path d="M19 44Q14 7 40 7T61 44L54 46 54 27 26 27 26 46Z" fill="${c}"/>`
];
const back = { 1: 1, 6: 1 };
// i picks the face, the hair and the colours. o.sit: arms on the desk; o.dir: 1 looks to the left of the picture, -1 to the right.
function person(i, role, o = {}) {
  const st = role === 'student', sk = SK[(i * 3 + (st ? 1 : 0)) % 5], hc = HC[(i * 2 + (st ? 3 : 0)) % 5], cl = (st ? GR : PK)[i % 5], h = (i * 5 + (st ? 2 : 0)) % 7, d = (o.dir || 0) * 3, gl = (i + (st ? 0 : 1)) % 4 === 0;
  const leg = `<g class="legs"><path class="l1" d="M31 98V126" stroke="#23324a" stroke-width="12" stroke-linecap="round"/><path class="l2" d="M49 98V126" stroke="#23324a" stroke-width="12" stroke-linecap="round"/><path d="M26 131h11M44 131h11" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`;
  const hood = `<path d="M14 108Q12 62 30 57H50Q68 62 66 108Z" fill="${cl}"/><path d="M29 57.500H51Q40 73 29 57.500Z" fill="rgba(0,0,0,.24)"/>`;
  const kit = st ? `<path d="M32 59L40 82 48 59" fill="none" stroke="#ffd23f" stroke-width="2.6"/><rect x="34" y="80" width="12" height="15" rx="2" fill="#fff"/><path d="M37 86h6M37 90h4" stroke="${cl}" stroke-width="1.8"/>` : `<path d="M26 58Q22 76 25 100M54 58Q58 76 55 100" fill="none" stroke="#23324a" stroke-width="5"/><path d="M36 62V74M44 62V74" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`;
  const arms = o.sit ? `<path d="M17 74Q8 98 28 101M63 74Q72 98 52 101" fill="none" stroke="${cl}" stroke-width="12" stroke-linecap="round"/><path d="M17 74Q8 98 28 101M63 74Q72 98 52 101" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="12" stroke-linecap="round"/><circle cx="31" cy="101" r="5.5" fill="${sk}"/><circle cx="49" cy="101" r="5.5" fill="${sk}"/>` : `<path d="M17 70Q9 84 13 100M63 70Q71 84 67 100" fill="none" stroke="${cl}" stroke-width="11" stroke-linecap="round"/><circle cx="13.5" cy="104" r="5" fill="${sk}"/><circle cx="66.5" cy="104" r="5" fill="${sk}"/>`;
  const face = `<g transform="translate(${-d} 0)"><circle cx="33.5" cy="33" r="2.3" fill="#1d1a22"/><circle cx="46.5" cy="33" r="2.3" fill="#1d1a22"/><path d="M34 41Q40 47 46 41" fill="none" stroke="#1d1a22" stroke-width="2.2" stroke-linecap="round"/><circle cx="29" cy="39" r="3" fill="#e5476b" opacity=".28"/><circle cx="51" cy="39" r="3" fill="#e5476b" opacity=".28"/>${gl ? '<g fill="rgba(255,255,255,.35)" stroke="#1d1a22" stroke-width="2"><circle cx="33" cy="33" r="6"/><circle cx="47" cy="33" r="6"/></g>' : ''}</g>`;
  return `<svg viewBox="0 0 80 138" aria-hidden="true">${leg}${back[h] ? `<g>${hairs[h](hc)}</g>` : ''}<g class="tor">${hood}${kit}${arms}</g><g class="hd"><rect x="34" y="46" width="12" height="13" fill="${sk}"/><path d="M34 52Q40 57 46 52V50H34Z" fill="rgba(0,0,0,.14)"/><circle cx="${40 - d * .2}" cy="33" r="18" fill="${sk}"/>${face}${back[h] ? `<path d="M22 31Q21 14 40 14T58 31Q54 23 46 20 34 28 22 31Z" fill="${hc}"/>` : hairs[h](hc)}</g></svg>`;
}
const P = {
  MATH: '<path d="M6 40L40 40 40 10Z" fill="#ffd23f" stroke="#12372a" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 34h10V24Z" fill="#fff" stroke="#12372a" stroke-width="2"/><path d="M14 40v-4M20 40v-3M26 40v-4M32 40v-3" stroke="#12372a" stroke-width="1.8"/>',
  PHYSICS: '<path d="M6 40V8H42V40" fill="none" stroke="#12372a" stroke-width="3"/><path d="M18 8v20M24 8v20M30 8v20M12 8L5 25" stroke="#12372a" stroke-width="1.4"/><g fill="#5a7d95"><circle cx="18" cy="31" r="4"/><circle cx="25" cy="31" r="4"/><circle cx="32" cy="31" r="4"/><circle cx="6" cy="27" r="4" fill="#d81e5b"/></g>',
  CHEMISTRY: '<path d="M19 7h10M21 8v11L9 37q-1 4 3 4h24q4 0 3-4L27 19V8" fill="#fff" stroke="#12372a" stroke-width="2.5" stroke-linejoin="round"/><path d="M15 30h18l4.5 7.500q.5 2-1.5 2H12q-2 0-1.5-2z" fill="#36b6a4"/><circle cx="21" cy="34" r="2" fill="#fff"/><circle cx="27" cy="36" r="1.5" fill="#fff"/>',
  BIOLOGY: '<path d="M15 28h18l-2 13H17z" fill="#d9713c"/><path d="M24 28V15" stroke="#1a6b3c" stroke-width="2.5"/><path d="M24 20Q8 20 7 6 22 5 24 20ZM24 16Q26 4 41 4 41 16 24 20Z" fill="#3a9b4f"/>',
  ENGLISH: '<path d="M24 14Q14 8 4 12V38Q14 34 24 40 34 34 44 38V12Q34 8 24 14Z" fill="#fff" stroke="#12372a" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 14V40" stroke="#12372a" stroke-width="2"/><text x="14" y="29" font-size="14" font-weight="800" text-anchor="middle" fill="#d81e5b" font-family="Assistant">A</text><text x="34" y="29" font-size="14" font-weight="800" text-anchor="middle" fill="#0c5a63" font-family="Assistant">z</text>',
  HEBREW: '<path d="M10 6H36q4 0 4 4V41H12q-4 0-4-4V10q0-4 4-4Z" fill="#0c5a63"/><path d="M8 37q0-4 4-4H40V41H12q-4 0-4-4Z" fill="#fff" stroke="#12372a" stroke-width="1.5"/><text x="24" y="27" font-size="19" text-anchor="middle" fill="#ffd23f" font-family="Suez One">א</text>',
  HISTORY: '<path d="M8 12h32M10 40h28" stroke="#12372a" stroke-width="5"/><path d="M13 15h22v22H13z" fill="#efe2c4"/><path d="M17 15v22M24 15v22M31 15v22" stroke="#b59b63" stroke-width="3"/>',
  CS: '<rect x="9" y="9" width="30" height="21" rx="2" fill="#12372a"/><rect x="12" y="12" width="24" height="15" fill="#8ef0c4"/><path d="M17 16l-3 3.5 3 3.500M31 16l3 3.5-3 3.500M26 15l-4 9" fill="none" stroke="#12372a" stroke-width="1.8"/><path d="M4 32h40l-3 7H7z" fill="#8ba39a"/>',
  CIVICS: '<path d="M18 4h15v20H18z" fill="#fff" stroke="#12372a" stroke-width="2.2"/><path d="M22 11l3 3 5-6" fill="none" stroke="#d81e5b" stroke-width="2.5"/><path d="M6 20h36v21H6z" fill="#4a86c5"/><path d="M14 21h21" stroke="#12372a" stroke-width="3.5"/>'
};
const prop = s => `<svg viewBox="0 0 48 44" aria-hidden="true">${P[s]}</svg>`;
const IC = { NO_PARENT_CONSENT: '<path d="M5 19l1-5L16 4l4 4L10 18zM13 7l4 4M4 22h16"/>', NO_SHARED_HOUR: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>', NO_ONE_IN_REGION: '<path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13z"/><circle cx="12" cy="9" r="2"/>', NO_SHARED_SUBJECT: '<path d="M4 5q4-2 8 1 4-3 8-1v14q-4-2-8 1-4-3-8-1zM12 6v14"/>' };
IC.NO_HOUR_AND_SUBJECT_TOGETHER = IC.NO_SHARED_HOUR; IC.PARTNERS_TAKEN = '<path d="M6 12h.1M12 12h.1M18 12h.1"/>';
const icon = r => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[r]}</svg>`;

module.exports = { person, prop, icon };
