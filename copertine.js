"use strict";
/* =========================================================
   NEXUS ARENA - copertine delle modalità (SVG disegnati a mano,
   nessuna immagine esterna). Si inseriscono nelle card del menu.
   ========================================================= */
const COVERS = {
  // Singolo: arena in prospettiva, fulmine, carte domanda che volano
  single: `
  <defs>
    <radialGradient id="cv1g" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#d6efff" stop-opacity=".95"/><stop offset=".55" stop-color="#5ab0ff" stop-opacity=".35"/><stop offset="1" stop-color="#1a4fc4" stop-opacity="0"/></radialGradient>
    <linearGradient id="cv1b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbc4"/><stop offset="1" stop-color="#ffcc12"/></linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#cv1g)"/>
  <g class="cv-rays" fill="#fff" fill-opacity=".12">${[...Array(12)].map((_, i) => `<path d="M200 130 L${200 + 420 * Math.cos(i * Math.PI / 6)} ${130 + 420 * Math.sin(i * Math.PI / 6)} L${200 + 420 * Math.cos(i * Math.PI / 6 + 0.18)} ${130 + 420 * Math.sin(i * Math.PI / 6 + 0.18)}Z"/>`).join("")}</g>
  <g stroke="#fff" stroke-opacity=".28" stroke-width="2" fill="none">
    ${[-260, -170, -90, -30, 30, 90, 170, 260].map((x) => `<path d="M200 190 L${200 + x * 2} 320"/>`).join("")}
    <path d="M40 215 H360"/><path d="M-10 245 H410"/><path d="M-60 285 H460"/>
  </g>
  <g class="cv-float a" transform="translate(58 62) rotate(-16)"><rect width="58" height="76" rx="10" fill="#fff"/><rect x="5" y="5" width="48" height="66" rx="7" fill="#3a8dff"/><text x="29" y="56" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="46" fill="#fff">?</text></g>
  <g class="cv-float b" transform="translate(292 48) rotate(14)"><rect width="50" height="66" rx="9" fill="#fff"/><rect x="5" y="5" width="40" height="56" rx="6" fill="#ffcc12"/><text x="25" y="48" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="38" fill="#0c1442">?</text></g>
  <g class="cv-float c" transform="translate(316 168) rotate(-8)"><rect width="40" height="52" rx="8" fill="#fff" opacity=".85"/><text x="20" y="40" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="30" fill="#1a4fc4">?</text></g>
  <path class="cv-pulse" d="M218 30 L146 152 H192 L170 268 L264 116 H214 L244 30 Z" fill="url(#cv1b)" stroke="#0c1442" stroke-width="9" stroke-linejoin="round"/>
  <path d="M222 44 L170 136" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`,

  // Torneo: tabellone che converge su una coppa
  tourney: `
  <defs>
    <radialGradient id="cv2g" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fff1c9" stop-opacity=".95"/><stop offset=".6" stop-color="#ffb347" stop-opacity=".3"/><stop offset="1" stop-color="#c4520b" stop-opacity="0"/></radialGradient>
    <linearGradient id="cv2c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6a8"/><stop offset=".5" stop-color="#ffd21f"/><stop offset="1" stop-color="#e09a00"/></linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#cv2g)"/>
  <g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".55">
    <path d="M10 40 H60 V90 H100"/><path d="M10 140 H60 V90"/><path d="M10 190 H60 V240 H100"/><path d="M10 290 H60 V240"/>
    <path d="M100 90 H130 V165 H150"/><path d="M100 240 H130 V165"/>
    <path d="M390 40 H340 V90 H300"/><path d="M390 140 H340 V90"/><path d="M390 190 H340 V240 H300"/><path d="M390 290 H340 V240"/>
    <path d="M300 90 H270 V165 H250"/><path d="M300 240 H270 V165"/>
  </g>
  <g class="cv-pulse" stroke="#0c1442" stroke-width="8" stroke-linejoin="round">
    <path d="M150 78 C150 66 160 62 168 62 H232 C240 62 250 66 250 78 V112 C250 150 226 172 200 172 C174 172 150 150 150 112 Z" fill="url(#cv2c)"/>
    <path d="M150 88 H126 C114 88 110 100 114 112 C120 132 138 142 152 142" fill="none"/>
    <path d="M250 88 H274 C286 88 290 100 286 112 C280 132 262 142 248 142" fill="none"/>
    <path d="M188 172 H212 V204 H188 Z" fill="url(#cv2c)"/>
    <path d="M160 204 H240 L248 236 H152 Z" fill="url(#cv2c)"/>
  </g>
  <path d="M172 82 C170 110 176 134 192 150" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".85"/>
  <g fill="#fff">${[[118, 46, 1], [286, 40, .8], [330, 196, .7], [70, 210, .6]].map(([x, y, s]) => `<path class="cv-twinkle" style="--d:${x % 7 / 4}s" transform="translate(${x} ${y}) scale(${s})" d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z"/>`).join("")}</g>`,

  // Jeopardy: tabellone 6x5 in prospettiva
  jeo: `
  <defs>
    <radialGradient id="cv3g" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#f3dcff" stop-opacity=".9"/><stop offset=".6" stop-color="#b84dff" stop-opacity=".3"/><stop offset="1" stop-color="#6418c4" stop-opacity="0"/></radialGradient>
    <linearGradient id="cv3t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b8dff"/><stop offset="1" stop-color="#2a3fd0"/></linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#cv3g)"/>
  <g transform="translate(200 40) skewX(-10) translate(-160 0)">
    ${[0, 1, 2, 3, 4, 5].map((c) => `<rect x="${c * 54}" y="0" width="48" height="26" rx="5" fill="#ffcc12" stroke="#0c1442" stroke-width="3"/>` +
      [1, 2, 3, 4, 5].map((r) => {
        const hot = (c === 2 && r === 3) || (c === 4 && r === 2);
        return `<g class="${hot ? "cv-pulse" : ""}"><rect x="${c * 54}" y="${r * 42}" width="48" height="36" rx="6" fill="${hot ? "#ffcc12" : "url(#cv3t)"}" stroke="#0c1442" stroke-width="3"/>` +
          `<text x="${c * 54 + 24}" y="${r * 42 + 26}" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="17" fill="${hot ? "#0c1442" : "#ffe14d"}">${r * 100}</text></g>`;
      }).join("")).join("")}
  </g>`,

  // Music: vinile, equalizzatore e onde
  music: `
  <defs>
    <radialGradient id="cv4g" cx="40%" cy="45%" r="65%"><stop offset="0" stop-color="#ffe1f7" stop-opacity=".9"/><stop offset=".6" stop-color="#ff5fd9" stop-opacity=".3"/><stop offset="1" stop-color="#6a16c9" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="400" height="300" fill="url(#cv4g)"/>
  <g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5">
    <path d="M40 150 Q70 100 100 150 T160 150"/><path d="M20 190 Q60 130 100 190 T180 190" opacity=".6"/>
  </g>
  <g class="cv-spin" transform="translate(262 150)">
    <circle r="112" fill="#141436" stroke="#0c1442" stroke-width="6"/>
    ${[96, 82, 68, 54].map((r) => `<circle r="${r}" fill="none" stroke="#3a3a70" stroke-width="2"/>`).join("")}
    <path d="M-90 -40 A98 98 0 0 1 -30 -92" stroke="#fff" stroke-width="5" fill="none" opacity=".35" stroke-linecap="round"/>
    <circle r="36" fill="#ff5fd9" stroke="#fff" stroke-width="4"/><circle r="6" fill="#0c1442"/>
  </g>
  <g fill="#fff" stroke="#0c1442" stroke-width="4">
    ${[[40, 70], [70, 120], [100, 90], [130, 150], [160, 60]].map(([x, h], i) => `<rect class="cv-eq" style="--d:${i * 0.13}s" x="${x - 12}" y="${270 - h}" width="24" height="${h}" rx="6"/>`).join("")}
  </g>`,

  // Sfida RT: due lati che si scontrano, scintilla, VS
  rt: `
  <defs>
    <linearGradient id="cv5a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fd6ff"/><stop offset="1" stop-color="#1a4fc4"/></linearGradient>
    <linearGradient id="cv5b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#b3122e"/></linearGradient>
  </defs>
  <path d="M0 0 H236 L164 300 H0 Z" fill="url(#cv5a)" opacity=".9"/>
  <path d="M236 0 H400 V300 H164 Z" fill="url(#cv5b)" opacity=".9"/>
  <g stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45">
    <path d="M20 60 H120"/><path d="M40 100 H150"/><path d="M10 230 H100"/><path d="M280 70 H390"/><path d="M250 200 H370"/><path d="M300 250 H395"/>
  </g>
  <path class="cv-pulse" d="M200 70 L218 128 L276 112 L232 154 L280 196 L220 184 L206 244 L188 186 L128 204 L170 156 L124 116 L184 128 Z" fill="#fff6a8" stroke="#0c1442" stroke-width="7" stroke-linejoin="round"/>
  <text x="200" y="176" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="50" fill="#0c1442" transform="rotate(-6 200 160)">VS</text>`,
};

function mountCovers() {
  document.querySelectorAll(".mode-card[data-cover]").forEach((card) => {
    if (card.querySelector(".mode-cover")) return;
    const art = COVERS[card.dataset.cover];
    if (!art) return;
    const box = document.createElement("span");
    box.className = "mode-cover";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
    card.prepend(box);
  });
}
document.addEventListener("DOMContentLoaded", mountCovers);
