/* ============================================================
   ГРАФІКА: аватари, іконки, вишиті літери
   ============================================================ */
const K = '#1a0c26'; // контур
const eye = (x, y, r = 5, c = '#fff') => `<g class="blink"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x + r * .15}" cy="${y + r * .1}" r="${r * .5}" fill="${K}"/><circle cx="${x + r * .35}" cy="${y - r * .25}" r="${r * .18}" fill="#fff"/></g>`;

const AVATARS = {
  cossack: ['Козак-кіборг', c => `
    <path d="M18 100c2-20 16-26 32-26s30 6 32 26z" fill="#f4efe6"/><path d="M44 74h12v26H44z" fill="#ff2a6d"/><path d="M46 78l8 6m0-6l-8 6m0 4l8 6m0-6l-8 6" stroke="#fff" stroke-width="2"/>
    <path d="M24 44c0-20 12-30 26-30s26 10 26 30-10 36-26 36-26-16-26-36z" fill="#f0b98c"/>
    <path d="M50 14c14 0 26 10 26 30s-10 36-26 36z" fill="#8fa3b8"/><path d="M50 30h26M60 14v16M68 62l-12 6" stroke="#5c7086" stroke-width="2.5" fill="none"/><circle cx="71" cy="54" r="2" fill="#5c7086"/>
    <g class="wig" style="transform-origin:46px 16px"><path d="M44 16c-4-12 8-14 16-8 14 2 20 14 16 30-3-12-8-18-18-18-6 0-12-1-14-4z" fill="${K}"/></g>
    ${eye(39, 44)}<g class="pulse"><circle cx="62" cy="44" r="8" fill="${K}"/><circle cx="62" cy="44" r="5" fill="#ff2a2a"/><circle cx="64" cy="42" r="1.6" fill="#fff"/></g>
    <path d="M31 36l14 2" stroke="${K}" stroke-width="4" stroke-linecap="round"/>
    <path d="M50 58c-6-5-14-3-18 4-2 4-4 8-7 9 8 3 18-1 25-9 7 8 17 12 25 9-3-1-5-5-7-9-4-7-12-9-18-4z" fill="${K}"/>`],
  varenyk: ['Вареник у короні', (c, h) => `
    <g class="bob"><path d="M8 66c4-26 22-38 42-38s38 12 42 38c1 8-6 14-14 14H22c-8 0-15-6-14-14z" fill="#fff0cf"/>
    <path d="M8 66c4-26 22-38 42-38s38 12 42 38" fill="none" stroke="#e8c98d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 9"/>
    <path d="M20 74c18 5 42 5 60 0" stroke="#e8c98d" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="28" cy="62" r="5" fill="#ff9aa8"/><circle cx="72" cy="62" r="5" fill="#ff9aa8"/>
    ${eye(39, 53, 6)}${eye(61, 53, 6)}<path d="M42 64c4 6 12 6 16 0" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    ${h ? '' : `<g class="wig" style="transform-origin:50px 28px"><path d="M32 28l-4-20 12 9L50 4l10 13 12-9-4 20z" fill="#ffd700" stroke="#c78d00" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="20" r="3.5" fill="#ff2a6d"/><circle cx="38" cy="22" r="2.5" fill="#05d9e8"/><circle cx="62" cy="22" r="2.5" fill="#05d9e8"/></g>`}`],
  cat: ['Кіт-салоїд', c => `
    <path d="M20 40L18 10l20 14h24l20-14-2 30c4 8 4 18 2 24-4 12-16 18-32 18S22 76 18 64c-2-6-2-16 2-24z" fill="#ff9b3d"/>
    <path d="M23 18l2 12 8-6zM77 18l-2 12-8-6z" fill="#ffd0d8"/><path d="M50 24v12M42 25l2 9M58 25l-2 9" stroke="#c8641a" stroke-width="4" stroke-linecap="round"/>
    ${eye(36, 48, 8, '#e9ff8a')}${eye(64, 48, 8, '#e9ff8a')}<path d="M46 57h8l-4 5z" fill="#ff5c7a"/>
    <path d="M30 60l-18-3M30 65l-17 4M70 60l18-3M70 65l17 4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <g class="wig" style="transform-origin:50px 70px"><path d="M26 66h48l4 16H22z" fill="#fff4ea"/><path d="M24 74h52l2 8H22z" fill="#ffb3b0"/><path d="M27 70h46" stroke="#ffd0c4" stroke-width="3"/><path d="M26 66h48" stroke="#c98a4a" stroke-width="4" stroke-linecap="round"/></g>
    <path d="M42 66l2 6 3-6M53 66l3 6 2-6" fill="#fff"/>`],
  dog: ['Пес-сапер', (c, h) => `
    <path d="M22 100c0-14 12-20 28-20s28 6 28 20z" fill="#5a6b3a"/><path d="M38 82h24v18H38z" fill="#74884c"/>
    <path d="M24 46c0-18 12-26 26-26s26 8 26 26v12c0 14-10 26-26 26S24 72 24 58z" fill="#8a5a3a"/>
    <path d="M40 40h20l6 26c0 10-6 16-16 16s-16-6-16-16z" fill="#f0dcc0"/>
    <g class="wig" style="transform-origin:26px 40px"><path d="M26 38c-14 0-18 14-14 28 8 2 14-6 16-16z" fill="#5f3a22"/></g><g class="wig r" style="transform-origin:74px 40px"><path d="M74 38c14 0 18 14 14 28-8 2-14-6-16-16z" fill="#5f3a22"/></g>
    ${eye(38, 50, 6)}${eye(62, 50, 6)}<ellipse cx="50" cy="62" rx="7" ry="5" fill="${K}"/><path d="M50 67v4m0 0c-3 4-8 4-10 1m10-1c3 4 8 4 10 1" stroke="${K}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M46 74h8v5a4 4 0 01-8 0z" fill="#ff6d8a"/>
    ${h ? '' : `<path d="M20 38c0-20 14-30 30-30s30 10 30 30c-18-6-42-6-60 0z" fill="#6b7f45"/><path d="M18 38c20-7 44-7 64 0" stroke="#4b5c2c" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M50 14l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#ffd700"/>`}`],
  imp: ['Чортеня', c => `
    <g class="wig" style="transform-origin:50px 40px"><path d="M26 32C14 26 12 14 18 4c4 10 12 14 20 18zM74 32c12-6 14-18 8-28-4 10-12 14-20 18z" fill="#ffd700"/></g>
    <path d="M20 54c0-20 12-32 30-32s30 12 30 32-12 32-30 32-30-12-30-32z" fill="#e0245e"/>
    <path d="M20 48L4 42l14 18zM80 48l16-6-14 18z" fill="#b3164a"/><path d="M42 22c2-8 14-10 16-2-6 0-8 4-8 10-2-4-4-7-8-8z" fill="${K}"/>
    ${eye(38, 48, 8, '#fff6d8')}${eye(62, 48, 8, '#fff6d8')}<path d="M28 36l16 6M72 36l-16 6" stroke="${K}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="50" cy="61" rx="9" ry="6" fill="#ff6d96"/><circle cx="47" cy="61" r="1.8" fill="${K}"/><circle cx="53" cy="61" r="1.8" fill="${K}"/>
    <path d="M34 70c8 10 24 10 32 0-10 3-22 3-32 0z" fill="${K}"/><path d="M39 72l3 5 3-4zM61 72l-3 5-3-4z" fill="#fff"/>`],
  borsch: ['Борщ-мен', (c, h) => `
    ${h ? '' : `<g class="steam" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"><path d="M36 22c-5-6 5-8 0-16"/><path d="M50 20c-5-6 5-8 0-16"/><path d="M64 22c-5-6 5-8 0-16"/></g>`}
    <path d="M10 60L2 92l22-8zM90 60l8 32-22-8z" fill="#05d9e8"/>
    <path d="M12 38h76c2 30-12 50-38 50S10 68 12 38z" fill="#2b5cd6"/><path d="M14 52c22 8 50 8 72 0" stroke="#ffd700" stroke-width="4" fill="none" stroke-dasharray="6 5"/>
    <ellipse cx="50" cy="38" rx="40" ry="11" fill="#f4efe6"/><ellipse cx="50" cy="38" rx="34" ry="8" fill="#c4163f"/><path d="M40 36c4-6 16-5 18 1-2 5-16 5-18-1z" fill="#fff"/><path d="M64 38l8-3M28 38l6 2" stroke="#7bd13c" stroke-width="3" stroke-linecap="round"/>
    <path d="M22 54h56l-6 13c-8 2-16 0-22-5-6 5-14 7-22 5z" fill="${K}"/>${eye(38, 60, 5)}${eye(62, 60, 5)}
    <path d="M40 75c6 5 14 5 20 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>`],
  owl: ['Сова-зубрилка', (c, h) => `
    <path d="M20 40L16 14l18 8h32l18-8-4 26c4 26-4 48-30 48S16 66 20 40z" fill="#7a5638"/><path d="M34 62c0-8 32-8 32 0 0 14-6 24-16 24s-16-10-16-24z" fill="#e7c79a"/><path d="M42 68l4 4 4-4 4 4 4-4M44 76l3 3 3-3 3 3 3-3" stroke="#a3764a" stroke-width="2" fill="none"/>
    <circle cx="35" cy="44" r="15" fill="#fff" stroke="#ff2a6d" stroke-width="4"/><circle cx="65" cy="44" r="15" fill="#fff" stroke="#ff2a6d" stroke-width="4"/><path d="M47 42h6" stroke="#ff2a6d" stroke-width="4"/>
    <g class="blink"><circle cx="37" cy="45" r="7" fill="${K}"/><circle cx="63" cy="45" r="7" fill="${K}"/><circle cx="39" cy="42" r="2.4" fill="#fff"/><circle cx="65" cy="42" r="2.4" fill="#fff"/></g><path d="M45 54h10l-5 9z" fill="#ffb020"/>
    ${h ? '' : `<path d="M50 6l32 11-32 11-32-11z" fill="#2b1840"/><g class="wig" style="transform-origin:78px 18px"><path d="M78 18v14" stroke="#ffd700" stroke-width="3"/><circle cx="78" cy="34" r="4" fill="#ffd700"/></g>`}`],
  ghost: ['Привид Wi-Fi', (c, h) => `
    <g class="bob">${h ? '' : `<g class="pulse" fill="none" stroke="#05d9e8" stroke-width="5" stroke-linecap="round"><path d="M28 18c14-12 30-12 44 0"/><path d="M38 27c8-6 16-6 24 0"/></g>`}
    <path d="M22 90V56c0-16 12-26 28-26s28 10 28 26v34l-9-8-9 8-10-8-10 8-9-8z" fill="#eaf6ff"/><path d="M66 36c8 4 12 11 12 20v34l-9-8z" fill="#bcd9f0"/>
    <ellipse class="blink" cx="40" cy="54" rx="5" ry="7" fill="${K}"/><ellipse class="blink" cx="60" cy="54" rx="5" ry="7" fill="${K}"/><ellipse cx="50" cy="68" rx="5" ry="6" fill="${K}"/><circle cx="31" cy="63" r="4" fill="#ff9ac0"/><circle cx="69" cy="63" r="4" fill="#ff9ac0"/></g>`],
  granny: ['Бабця-хакерка', c => `
    <path d="M14 100c0-18 14-24 36-24s36 6 36 24z" fill="#2f8f5b"/>
    <path d="M14 48C14 22 30 10 50 10s36 12 36 38c0 14-6 26-14 34H28C20 74 14 62 14 48z" fill="#ff2a6d"/>
    <g fill="#ffd700"><circle cx="26" cy="32" r="3.5"/><circle cx="40" cy="19" r="3.5"/><circle cx="60" cy="19" r="3.5"/><circle cx="74" cy="32" r="3.5"/><circle cx="20" cy="50" r="3"/><circle cx="80" cy="50" r="3"/></g>
    <path d="M28 50c0-14 10-22 22-22s22 8 22 22-8 28-22 28-22-14-22-28z" fill="#ffd9b8"/><path d="M30 40c6-10 34-10 40 0-10-5-30-5-40 0z" fill="#e8e4f0"/>
    <path d="M26 44h48v8c0 6-6 10-12 10s-10-4-12-8c-2 4-6 8-12 8s-12-4-12-10z" fill="${K}"/><path class="pulse" d="M31 48h10M31 53h6M56 48h12M58 53h8" stroke="#39ff6a" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M42 68c4 4 12 4 16 0" stroke="#b3455a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M38 80l12 6 12-6-6 14H44z" fill="#ff2a6d"/>`],
  goose: ['Гусак-маршрутник', (c, h) => `
    <path d="M10 92c0-18 16-26 36-24 18 2 34 8 42 24z" fill="#fff"/><path d="M34 80V44c0-14 8-22 20-22s18 8 18 18-6 16-14 18v26z" fill="#fff"/><path d="M58 58v26H48V60z" fill="#d9e4f2"/>
    <g class="wig" style="transform-origin:66px 42px"><path d="M66 36l28 5-28 9z" fill="#ff8a1f"/><path d="M66 43l26-1" stroke="#c05f00" stroke-width="2"/></g>
    ${eye(57, 36, 5.5)}<path d="M49 27l14 4" stroke="${K}" stroke-width="4" stroke-linecap="round"/>
    ${h ? '' : `<path d="M32 24c2-12 34-14 40-2l10 4c-14 4-36 4-50-2z" fill="${K}"/><path d="M34 19c10-3 26-3 36 0" stroke="#ffd700" stroke-width="3" fill="none"/>`}
    <path d="M10 92h80v8H10z" fill="#ffd700"/><path d="M14 96h72" stroke="${K}" stroke-width="3" stroke-dasharray="7 6"/>`],
  sunflower: ['Соняшник-конспіролог', (c, h) => `
    <g class="spin">${Array.from({ length: 14 }, (_, i) => `<path d="M50 50C40 30 42 14 50 4c8 10 10 26 0 46z" fill="${i % 2 ? '#ffd700' : '#ffae00'}" transform="rotate(${i * 360 / 14} 50 50)"/>`).join('')}</g>
    <circle cx="50" cy="50" r="25" fill="#5b3417"/><circle cx="50" cy="50" r="25" fill="none" stroke="#7d4a22" stroke-width="4" stroke-dasharray="3 4"/>
    <g class="blink"><circle cx="41" cy="46" r="7" fill="#fff"/><circle cx="59" cy="46" r="7" fill="#fff"/></g><circle cx="44" cy="47" r="3" fill="${K}"/><circle cx="62" cy="47" r="3" fill="${K}"/>
    <path d="M34 36l12 3M66 34l-12 5" stroke="${K}" stroke-width="3.5" stroke-linecap="round"/><path d="M42 62c4-4 12-4 16 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${h ? '' : `<path d="M22 30L50 0l28 30c-16-7-40-7-56 0z" fill="#cfd8e3"/><path d="M50 0v24M36 15l6 10M64 15l-6 10" stroke="#9aa8b8" stroke-width="2"/>`}`],
  beetle: ['Жук із перфоратором', c => `
    <path d="M30 24C26 12 18 12 16 6M70 24c4-12 12-12 14-18" stroke="${K}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="16" cy="6" r="4" fill="#ff8a3d"/><circle cx="84" cy="6" r="4" fill="#ff8a3d"/>
    <ellipse cx="50" cy="60" rx="36" ry="34" fill="#ffb52e"/><path d="M50 40v54M34 42c-4 16-4 34 2 48M66 42c4 16 4 34-2 48M20 48c-3 10-3 20 1 30M80 48c3 10 3 20-1 30" stroke="${K}" stroke-width="5" fill="none"/>
    <path d="M20 44c0-16 12-26 30-26s30 10 30 26c-16 8-44 8-60 0z" fill="#ff8a3d"/>${eye(38, 34, 7)}${eye(62, 34, 7)}<path d="M42 45c5 3 11 3 16 0" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="buzz"><path d="M56 66h26v12H70l-2 14h-9l2-14h-5z" fill="#05a3b0"/><path d="M82 69h16v5H82z" fill="#cfd8e3"/><path d="M60 69h12" stroke="#fff" stroke-width="2.5"/></g>`]
};
const AV_KEYS = Object.keys(AVATARS);
/* av() малює аватар разом із речами, див. gear.js */

/* ---------- іконки ---------- */
const svg = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  home: svg('<path d="M3 11l9-8 9 8M6 9v11h12V9"/>'), sound: svg('<path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>'), mute: svg('<path d="M4 9v6h4l5 4V5L8 9zM17 9.5l5 5m0-5l-5 5"/>'),
  voice: svg('<path d="M4 5h16v11h-8l-5 4v-4H4zM8 10.5h.01M12 10.5h.01M16 10.5h.01"/>'), full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), help: svg('<path d="M9 9a3 3 0 116 0c0 2-3 2.5-3 5M12 18h.01"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), pass: svg('<path d="M7 3h10v18H7zM3 9l-2 3 2 3M21 9l2 3-2 3M11 18h2"/>'), keys: svg('<path d="M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'),
  net: svg('<path d="M5 4h6v12H5zM15 9h5v11h-5zM7 13h2M17 17h1M13 6c3 0 4 0 4.5 1M11 18c-2 0-3 0-4-.5"/>'), share: svg('<path d="M12 15V3m0 0L8 7m4-4l4 4M5 12v8h14v-8"/>'), copy: svg('<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>'),
  ok: svg('<path d="M4 13l5 5L20 6"/>'), bolt: svg('<path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="currentColor"/>'), edit: svg('<path d="M4 20l1-5L16 4l4 4L9 19z"/>'),
  crown: '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M8 40L2 10l15 12L30 2l13 20 15-12-6 30z" fill="#ffd700" stroke="#a86f00" stroke-width="3" stroke-linejoin="round"/><circle cx="30" cy="28" r="4.5" fill="#ff2a6d"/><circle cx="16" cy="30" r="3" fill="#05d9e8"/><circle cx="44" cy="30" r="3" fill="#05d9e8"/></svg>',
  coin: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#ffd700" stroke="#a86f00" stroke-width="3"/><circle cx="20" cy="20" r="11.5" fill="none" stroke="#c78d00" stroke-width="2"/><path d="M15 16c2-4 10-4 10 0s-10 4-10 8 8 4 10 0M12.5 20h15" stroke="#8a5a00" stroke-width="2.4" fill="none"/></svg>',
  weight: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M26 26C20 8 60 8 54 26" fill="none" stroke="#4a4458" stroke-width="9"/><path d="M14 74l6-40c1-6 4-9 10-9h20c6 0 9 3 10 9l6 40z" fill="#332c42" stroke="#0f0718" stroke-width="3"/><path d="M24 36l-4 32" stroke="#6d6580" stroke-width="4" stroke-linecap="round"/><text x="41" y="60" text-anchor="middle" font-family="Show,sans-serif" font-size="19" fill="#ffd700">16кг</text></svg>'
};
const PICON = {
  ink: '<path d="M32 8c6 0 6 8 12 9s12-3 12 4-8 7-7 13 11 8 7 14-11-1-15 3-2 9-9 9-5-8-11-9-12 4-14-2 7-8 6-14-9-8-6-14 10 1 14-3 3-10 11-10z" fill="#7a5cff"/><circle cx="25" cy="28" r="4" fill="#fff"/><circle cx="39" cy="28" r="4" fill="#fff"/><circle cx="26" cy="29" r="1.8" fill="#1a0c26"/><circle cx="40" cy="29" r="1.8" fill="#1a0c26"/><path d="M25 40c4 4 10 4 14 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  run: '<rect x="18" y="16" width="36" height="24" rx="7" fill="#05d9e8"/><path d="M27 40l-7 9 6 5M44 40l5 7 8-2" stroke="#05d9e8" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="27" r="3" fill="#1a0c26"/><circle cx="44" cy="27" r="3" fill="#1a0c26"/><path d="M4 20h9M2 29h10M6 38h7" stroke="#05d9e8" stroke-width="4" stroke-linecap="round"/>',
  flip: '<path d="M14 26a19 19 0 0133-7M50 38a19 19 0 01-33 7" stroke="#ff8a3d" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M52 8v14H38zM12 56V42h14z" fill="#ff8a3d"/><text x="32" y="25" transform="rotate(180 32 32)" text-anchor="middle" font-family="Show,sans-serif" font-size="20" fill="#ff8a3d" dy="14">А</text>',
  pocket: '<path d="M10 28h44v20c0 6-10 10-22 10S10 54 10 48z" fill="#2b5cd6"/><path d="M10 34h44" stroke="#ffd700" stroke-width="3" stroke-dasharray="4 4"/><path d="M20 28c0-10 5-15 12-15s12 5 12 15z" fill="#e0245e"/><path d="M22 17l-4-10 9 6M42 17l4-10-9 6" fill="#ffd700"/><circle cx="28" cy="22" r="2.5" fill="#fff"/><circle cx="36" cy="22" r="2.5" fill="#fff"/><circle cx="32" cy="46" r="6" fill="#ffd700"/>',
  glitch: '<path d="M8 14h48v30H8z" fill="#ff2a6d"/><path d="M4 22h30v5H4zM30 34h30v5H30z" fill="#05d9e8"/><text x="32" y="36" text-anchor="middle" font-family="Show,sans-serif" font-size="17" fill="#fff">#@%$</text><path d="M24 54h16" stroke="#ff2a6d" stroke-width="5" stroke-linecap="round"/>',
  shield: '<ellipse cx="32" cy="8" rx="13" ry="4" fill="none" stroke="#ffd700" stroke-width="3.5"/><path d="M32 16l20 7c0 18-6 30-20 37-14-7-20-19-20-37z" fill="#e8f7ff"/><path d="M32 16l20 7c0 18-6 30-20 37z" fill="#a9d8f0"/><path d="M23 37l7 7 12-14" stroke="#1a8fb0" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
};
const pic = k => `<svg class="pic" viewBox="0 0 64 64" aria-hidden="true">${PICON[k]}</svg>`;
const TICON = {
  wifi: '<path d="M8 26c14-14 34-14 48 0M17 36c9-8 21-8 30 0"/><circle cx="32" cy="48" r="4" fill="currentColor"/>', bus: '<path d="M8 14h42l6 18v16H8zM8 32h48M24 14v18M40 14v18"/><circle cx="19" cy="49" r="5" fill="#1a0c26"/><circle cx="45" cy="49" r="5" fill="#1a0c26"/>',
  pot: '<path d="M10 28h44v14c0 9-8 13-22 13s-22-4-22-13zM4 32h6M54 32h6M24 20c-4-5 4-7 0-12M38 20c-4-5 4-7 0-12"/>', note: '<path d="M22 48V14l28-6v34"/><circle cx="15" cy="48" r="7" fill="currentColor"/><circle cx="43" cy="42" r="7" fill="currentColor"/>',
  mace: '<path d="M10 56l24-24"/><circle cx="42" cy="22" r="12" fill="currentColor"/><path d="M42 4v5M42 35v5M24 22h5M55 22h5M29 9l4 4M51 31l4 4M55 9l-4 4"/>', pad: '<path d="M18 20h28c10 0 13 28 6 30-6 2-8-10-14-10H26c-6 0-8 12-14 10-7-2-4-30 6-30zM18 30h8M22 26v8M44 27h.1M40 33h.1"/>',
  horns: '<path d="M14 6c-6 16 2 24 12 26M50 6c6 16-2 24-12 26"/><path d="M18 38c0-10 28-10 28 0s-6 20-14 20-14-10-14-20zM26 42h.1M38 42h.1"/>', talk: '<path d="M6 10h40v26H26L14 46V36H6zM52 24h6v20h-6v8l-10-8H30"/>',
  pin: '<path d="M32 58C18 42 12 34 12 25a20 20 0 0140 0c0 9-6 17-20 33z"/><circle cx="32" cy="25" r="7" fill="currentColor"/>', eye: '<path d="M4 32c14-22 42-22 56 0-14 22-42 22-56 0z"/><circle cx="32" cy="32" r="9" fill="currentColor"/>'
};
const tic = k => `<svg class="tic" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TICON[k]}</svg>`;

/* ---------- вишиті хрестиком літери ---------- */
const GLYPH = {
  'Ч': '10001100011000101111000010000100001', 'О': '01110100011000110001100011000101110', 'Р': '11110100011000111110100001000010000', 'Т': '11111001000010000100001000010000100',
  'Й': '10101100011001110101110011000110001', 'Г': '11111100001000010000100001000010000', 'З': '11110000010000101110000010000111110', 'Н': '10001100011000111111100011000110001', 'А': '01110100011000111111100011000110001', ' ': ''
};
function stitchText(text, horns) {
  let x = 0, d = '';
  const put = (a, b) => { d += `M${a + .16} ${b + .16}l.68 .68m0 -.68l-.68 .68`; };
  [...text].forEach((ch, n) => {
    if (ch === ' ') { x += 3; return; }
    [...GLYPH[ch]].forEach((v, i) => v === '1' && put(x + i % 5, Math.floor(i / 5)));
    if (horns === n) [[0, -1], [-1, -2], [-1, -3], [4, -1], [5, -2], [5, -3]].forEach(([a, b]) => put(x + a, b));
    x += 6;
  });
  return { d, w: x - 1 };
}
function logo() {
  if (G3.ok) return '<div class="g3 logo logo3" data-g3="logo" role="img" aria-label="Чорт його зна"></div>';
  const a = stitchText('ЧОРТ', 1), b = stitchText('ЙОГО ЗНА', -1), k = a.w / b.w * 1.32, W = b.w * k;
  const H = 3.6 + 7 + 1.4 + 7 * k + .6;
  return `<svg class="logo" viewBox="-.6 -3.6 ${W + 1.2} ${H}" role="img" aria-label="Чорт його зна" fill="none" stroke-linecap="round">
    <g transform="translate(${(W - a.w) / 2} 0)"><path d="${a.d}" stroke="#ff2a6d" stroke-width=".62" opacity=".28"/><path class="neon1" d="${a.d}" stroke="#ff5a8f" stroke-width=".3"/></g>
    <g transform="translate(0 8.400) scale(${k})"><path d="${b.d}" stroke="#ffd700" stroke-width=".62" opacity=".22"/><path class="neon2" d="${b.d}" stroke="#ffe566" stroke-width=".3"/></g></svg>`;
}
/* рушник: повторюваний вишитий орнамент як фон CSS */
function rushnyk(c1, c2) {
  const rows = ['0001000', '0010100', '0100010', '1002001', '0100010', '0010100', '0001000', '0000000', '2000002', '0000000'];
  let p1 = '', p2 = '';
  rows.forEach((r, y) => [...r].forEach((v, x) => { const s = `M${x + .2} ${y + .2}l.6 .6m0-.6l-.6 .6`; if (v === '1') p1 += s; if (v === '2') p2 += s; }));
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 7 10' width='21' height='30' stroke-width='.34' stroke-linecap='round' fill='none'><path d='${p1}' stroke='${c1}'/><path d='${p2}' stroke='${c2}'/></svg>`)}")`;
}
document.documentElement.style.setProperty('--rushnyk', rushnyk('#ff2a6d', '#ffd700'));
