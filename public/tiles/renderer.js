// renderer.js — SVG tile rendering for Fatema Tiles (azulejo spatial-zone design)
// viewBox 0 0 100 100 — four spatially distinct zones rendered back-to-front

// Seeded PRNG for deterministic random positions (sprinkles, sequins, etc.)
function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function renderRomanticBg(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
  if (variant === 0) {
    for (let y = 14; y <= 86; y += 12) {
      const bend = (family % 3) * 3 + 2;
      s += `<path d="M8,${y} C30,${y-bend} 67,${y+bend} 92,${y}" fill="none" stroke="${c}" stroke-width="${0.65 + family*0.05}" opacity="${o*0.28}"/>`;
    }
  } else if (variant === 1) {
    for (let x = 10; x <= 90; x += 13) {
      const slant = 4 + family * 2;
      s += `<path d="M${x},8 C${x-slant},30 ${x+slant},66 ${x-2},92" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.25}"/>`;
    }
  } else if (variant === 2) {
    const step = 14 + family;
    for (let y = 12; y <= 88; y += step) {
      s += `<path d="M8,${y+7} L${28+family*2},${y-4} L${52-family},${y+5} L92,${y-6}" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.25}"/>`;
    }
  } else if (variant === 3) {
    for (let y = 12; y <= 88; y += 10) {
      const inset = (y + family * 7) % 20;
      s += `<line x1="${8+inset}" y1="${y}" x2="${92-inset/2}" y2="${y+family%2}" stroke="${c}" stroke-width="0.65" stroke-dasharray="${5+family} ${3+(family%3)}" opacity="${o*0.24}"/>`;
    }
  } else {
    for (let y = 18; y <= 82; y += 16) {
      s += `<path d="M8,${y} C25,${y-9-family} 48,${y+8} 92,${y-3}" fill="none" stroke="${c}" stroke-width="${4+family*0.5}" stroke-linecap="round" opacity="${o*0.09}"/>`;
    }
  }
  return s;
}

function renderRomanticRing(family, variant, c) {
  const inset = 8 + family % 3;
  if (variant === 0) {
    return `<rect x="${inset}" y="${inset}" width="${100-inset*2}" height="${100-inset*2}" rx="${12+family}" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
           `<path d="M50,${inset-1} C45,${inset-7} 36,${inset-1} 50,${inset+9} C64,${inset-1} 55,${inset-7} 50,${inset-1}Z" fill="${c}" opacity="0.8"/>`;
  }
  if (variant === 1) {
    return `<rect x="${inset}" y="${inset}" width="${100-inset*2}" height="${100-inset*2}" rx="${5+family}" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="${7+family} 4" opacity="0.78"/>` +
           `<rect x="${inset+5}" y="${inset+5}" width="${90-inset*2}" height="${90-inset*2}" rx="4" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.5"/>`;
  }
  return `<path d="M12,22 Q50,${5+family} 88,22 V78 Q50,${95-family} 12,78 Z" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.76"/>` +
         `<path d="M20,18 Q50,${11+family} 80,18 M20,82 Q50,${89-family} 80,82" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.52"/>`;
}

function renderRomanticStickerRing(family, variant, c) {
  return `<g transform="translate(2.5 3)">${renderRomanticRing(family, variant, '#172033')}</g>` +
         `<g transform="translate(-2.5 -2.5) scale(1.05)">${renderRomanticRing(family, variant, '#fff4d6')}</g>` +
         renderRomanticRing(family, variant, c);
}

function renderRomanticShape(icon, c, o) {
  if (icon === 0) return `<rect x="28" y="35" width="44" height="31" rx="3" fill="${c}" opacity="${o}"/><path d="M28,38 L50,55 L72,38 M28,66 L43,51 M72,66 L57,51" fill="none" stroke="white" stroke-width="2.5" opacity="0.58"/>`;
  if (icon === 1) return `<path d="M31,69 L65,29 L72,36 L38,76 L27,79 Z" fill="${c}" opacity="${o}"/><path d="M65,29 L72,24 L77,29 L72,36" fill="${c}" opacity="${o*0.78}"/><path d="M31,69 L38,76" stroke="white" stroke-width="2" opacity="0.55"/>`;
  if (icon === 2) return `<circle cx="50" cy="50" r="22" fill="${c}" opacity="${o}"/><path d="M50,62 C31,50 38,35 50,44 C62,35 69,50 50,62Z" fill="white" opacity="0.58"/>`;
  if (icon === 3) return `<path d="M31,28 H69 V72 H31 Z" fill="${c}" opacity="${o}"/><path d="M31,28 L45,42 H69 M36,51 H63 M36,59 H58" fill="none" stroke="white" stroke-width="2.5" opacity="0.58"/>`;
  if (icon === 4) return `<path d="M63,27 A25,25 0 1,0 69,68 A20,20 0 1,1 63,27Z" fill="${c}" opacity="${o}"/>`;
  if (icon === 5) return `<path d="M36,37 H64 L69,70 H31 Z" fill="${c}" opacity="${o}"/><path d="M41,37 Q41,25 50,25 Q59,25 59,37 M38,54 H62" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/><circle cx="50" cy="54" r="8" fill="white" opacity="0.42"/>`;
  if (icon === 6) return `<path d="M30,39 L61,27 L67,40 L36,52 Z" fill="${c}" opacity="${o}"/><path d="M48,48 L40,75 M55,45 L65,75 M44,62 H61" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/><circle cx="65" cy="33" r="9" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>`;
  if (icon === 7) return `<circle cx="43" cy="51" r="17" fill="none" stroke="${c}" stroke-width="6" opacity="${o}"/><circle cx="58" cy="51" r="17" fill="none" stroke="${c}" stroke-width="6" opacity="${o*0.82}"/>`;
  if (icon === 8) return `<g fill="${c}" opacity="${o}"><circle cx="50" cy="39" r="10"/><circle cx="39" cy="49" r="10"/><circle cx="61" cy="49" r="10"/><circle cx="44" cy="61" r="10"/><circle cx="56" cy="61" r="10"/></g><circle cx="50" cy="51" r="7" fill="white" opacity="0.5"/>`;
  if (icon === 9) return `<g fill="${c}" opacity="${o}"><circle cx="40" cy="40" r="9"/><circle cx="53" cy="36" r="10"/><circle cx="62" cy="48" r="9"/><circle cx="45" cy="52" r="10"/></g><path d="M43,55 L36,75 M54,54 L55,76 M61,54 L70,74" stroke="${c}" stroke-width="4" opacity="${o}"/>`;
  if (icon === 10) return `<path d="M31,43 H62 L67,70 H28 Z" fill="${c}" opacity="${o}"/><path d="M61,47 Q77,45 76,59 Q73,65 67,64 M35,43 Q36,29 51,31 Q60,32 61,43" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/><path d="M75,47 L84,42" stroke="${c}" stroke-width="4" opacity="${o}"/>`;
  if (icon === 11) return `<path d="M28,46 H72 V60 H28 Z M31,60 H36 V75 H31 Z M64,60 H69 V75 H64 Z M32,32 H68 V43 H32 Z" fill="${c}" opacity="${o}"/><path d="M36,43 V32 M50,43 V32 M64,43 V32" stroke="white" stroke-width="2" opacity="0.5"/>`;
  if (icon === 12) return `<path d="M24,49 L50,27 L76,49 V75 H24 Z" fill="${c}" opacity="${o}"/><rect x="43" y="55" width="14" height="20" fill="white" opacity="0.5"/><rect x="29" y="53" width="10" height="10" fill="white" opacity="0.5"/><rect x="61" y="53" width="10" height="10" fill="white" opacity="0.5"/>`;
  if (icon === 13) return `<path d="M27,43 H47 V59 Q47,68 37,68 Q27,68 27,59 Z M53,43 H73 V59 Q73,68 63,68 Q53,68 53,59 Z" fill="${c}" opacity="${o}"/><path d="M47,48 Q56,48 51,57 M73,48 Q82,48 77,57" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/><path d="M43,33 C48,27 42,24 47,19 M61,33 C66,27 60,24 65,19" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.7}"/>`;
  if (icon === 14) return `<path d="M37,31 H63 L69,51 H31 Z" fill="${c}" opacity="${o}"/><rect x="47" y="51" width="6" height="22" fill="${c}" opacity="${o}"/><path d="M37,75 H63" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity="${o}"/>`;
  if (icon === 15) return `<circle cx="41" cy="43" r="13" fill="none" stroke="${c}" stroke-width="6" opacity="${o}"/><path d="M51,52 L74,75 M63,64 L69,58 M69,70 L75,64" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity="${o}"/>`;
  if (icon === 16) return `<circle cx="50" cy="50" r="25" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/><polygon points="50,27 58,47 73,50 56,56 50,74 44,56 27,50 42,44" fill="${c}" opacity="${o}"/><circle cx="50" cy="50" r="4" fill="white" opacity="0.6"/>`;
  if (icon === 17) return `<rect x="29" y="36" width="42" height="37" rx="5" fill="${c}" opacity="${o}"/><path d="M41,36 V29 H59 V36 M37,36 V73 M63,36 V73" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/><rect x="45" y="47" width="10" height="12" rx="2" fill="white" opacity="0.5"/>`;
  if (icon === 18) return `<path d="M50,25 L57,46 L76,54 L57,56 L59,75 L50,65 L41,75 L43,56 L24,54 L43,46 Z" fill="${c}" opacity="${o}"/>`;
  if (icon === 19) return `<rect x="25" y="37" width="50" height="36" rx="6" fill="${c}" opacity="${o}"/><path d="M36,37 L41,29 H57 L63,37" fill="${c}" opacity="${o}"/><circle cx="50" cy="55" r="12" fill="white" opacity="0.5"/><circle cx="50" cy="55" r="7" fill="${c}" opacity="${o}"/>`;
  if (icon === 20) return `<path d="M38,27 H68 V37 H49 V47 H64 V57 H49 V74 H38 Z" fill="${c}" opacity="${o}"/>`;
  if (icon === 21) return `<path d="M50,67 C28,54 31,35 44,38 C49,39 50,44 50,44 C50,44 51,39 56,38 C69,35 72,54 50,67Z" fill="none" stroke="${c}" stroke-width="6" opacity="${o}"/><path d="M31,52 C36,38 46,38 50,52 C54,66 64,66 69,52" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.8}"/>`;
  if (icon === 22) return `<circle cx="42" cy="51" r="17" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><circle cx="59" cy="51" r="17" fill="none" stroke="${c}" stroke-width="5" opacity="${o*0.78}"/><polygon points="59,29 64,36 59,41 54,36" fill="${c}" opacity="${o}"/>`;
  if (icon === 23) return `<path d="M28,43 L38,58 L50,37 L62,58 L72,43 L67,72 H33 Z" fill="${c}" opacity="${o}"/><circle cx="28" cy="41" r="4" fill="${c}" opacity="${o}"/><circle cx="50" cy="34" r="4" fill="${c}" opacity="${o}"/><circle cx="72" cy="41" r="4" fill="${c}" opacity="${o}"/>`;
  if (icon === 24) return `<path d="M24,49 Q50,22 76,49 Q63,43 50,49 Q37,43 24,49Z" fill="${c}" opacity="${o}"/><path d="M50,47 V69 Q50,76 43,72" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/>`;
  if (icon === 25) return `<rect x="28" y="27" width="44" height="47" rx="3" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M50,29 V72 M30,50 H70" stroke="${c}" stroke-width="3" opacity="${o*0.85}"/><path d="M34,66 Q43,56 50,66 Q58,55 66,65" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.7}"/>`;
  if (icon === 26) return `<path d="M29,40 H65 V66 Q65,74 57,74 H37 Q29,74 29,66Z" fill="${c}" opacity="${o}"/><path d="M65,45 Q78,44 76,56 Q74,63 65,62 M39,34 Q35,27 42,22 M52,34 Q48,27 55,22" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/>`;
  if (icon === 27) return `<path d="M27,31 H44 V58 L48,70 H24 L28,57 Z M56,31 H73 L72,57 L76,70 H52 L56,58 Z" fill="${c}" opacity="${o}"/><path d="M27,51 H44 M56,51 H73" stroke="white" stroke-width="2.5" opacity="0.5"/>`;
  if (icon === 28) return `<path d="M24,31 Q38,27 50,36 Q62,27 76,31 V69 Q62,65 50,73 Q38,65 24,69Z" fill="${c}" opacity="${o}"/><path d="M50,36 V72 M29,38 Q39,35 46,40 M54,40 Q63,35 71,38" fill="none" stroke="white" stroke-width="2" opacity="0.55"/>`;
  if (icon === 29) return `<path d="M37,34 H63 L68,49 H32 Z" fill="${c}" opacity="${o}"/><path d="M50,49 V70 M39,73 H61" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/><circle cx="50" cy="28" r="4" fill="${c}" opacity="${o}"/>`;
  if (icon === 30) return `<circle cx="39" cy="51" r="14" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><circle cx="61" cy="51" r="14" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M53,49 Q50,45 47,49 M25,48 L18,44 M75,48 L82,44" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/>`;
  if (icon === 31) return `<path d="M37,25 H63 V76 L50,65 L37,76Z" fill="${c}" opacity="${o}"/><path d="M44,35 H57 M44,43 H57 M44,51 H54" stroke="white" stroke-width="2.5" opacity="0.55"/>`;
  if (icon === 32) return `<path d="M40,25 H60 V37 L68,45 V73 H32 V45 L40,37Z" fill="${c}" opacity="${o}"/><rect x="42" y="18" width="16" height="9" rx="2" fill="${c}" opacity="${o}"/><path d="M39,51 Q50,43 61,51 V65 H39Z" fill="white" opacity="0.45"/>`;
  if (icon === 33) return `<ellipse cx="50" cy="46" rx="22" ry="26" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M50,72 V79 M37,80 H63" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/><path d="M39,39 Q50,29 61,39" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.65}"/>`;
  if (icon === 34) return `<path d="M50,45 C35,25 24,33 31,49 C37,59 45,52 50,47 C55,52 63,59 69,49 C76,33 65,25 50,45Z" fill="${c}" opacity="${o}"/><path d="M46,50 L36,75 L50,67 L64,75 L54,50" fill="${c}" opacity="${o*0.82}"/>`;
  if (icon === 35) return `<g fill="${c}" opacity="${o}"><ellipse cx="50" cy="34" rx="7" ry="15"/><ellipse cx="65" cy="48" rx="15" ry="7"/><ellipse cx="50" cy="63" rx="7" ry="15"/><ellipse cx="35" cy="48" rx="15" ry="7"/></g><circle cx="50" cy="48" r="8" fill="white" opacity="0.5"/>`;
  if (icon === 36) return `<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="M39,72 C34,64 35,54 36,47 L34,34 Q34,29 38,29 Q42,29 43,34 L45,44 L45,27 Q45,22 49,22 Q53,22 53,27 V43 L56,29 Q57,24 61,25 Q65,26 64,31 L61,46 L66,37 Q69,33 72,35 Q76,38 73,42 L64,61 Q60,72 50,75Z" stroke-width="2.8"/><path d="M44,57 Q50,48 57,56 Q53,64 44,57Z M49,51 Q49,58 54,61 M40,65 Q49,68 58,64" stroke-width="1.8"/><circle cx="50" cy="57" r="1.8" fill="${c}" stroke="none"/></g>`;
  if (icon === 37) return `<g fill="none" stroke="${c}" opacity="${o}"><ellipse cx="50" cy="49" rx="21" ry="12" stroke-width="2.8"/><ellipse cx="50" cy="54" rx="19" ry="11" stroke-width="2.2"/><ellipse cx="50" cy="59" rx="17" ry="10" stroke-width="1.8"/><circle cx="34" cy="44" r="2.5" fill="${c}" stroke="none"/><circle cx="50" cy="38" r="2.5" fill="${c}" stroke="none"/><circle cx="66" cy="44" r="2.5" fill="${c}" stroke="none"/></g>`;
  if (icon === 38) return `<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="M52,27 C68,35 70,52 58,65 C48,76 32,69 32,56 C32,44 44,42 52,27Z" stroke-width="2.8"/><path d="M51,38 C59,43 59,53 53,59 C47,64 40,60 41,53 C42,47 48,46 51,38Z" stroke-width="1.8"/><path d="M55,33 Q62,28 67,31 M37,61 Q31,65 31,71" stroke-width="1.7"/><circle cx="52" cy="50" r="2.2" fill="${c}" stroke="none"/></g>`;
  if (icon === 39) return `<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="M35,66 L58,34 L66,42 L43,72Z" stroke-width="2.6"/><path d="M58,34 L63,27 L73,37 L66,42 M38,63 L45,69" stroke-width="2"/><path d="M34,70 Q29,73 27,68 M32,74 Q28,78 24,75" stroke-width="1.7"/><circle cx="30" cy="65" r="2" fill="${c}" stroke="none"/></g>`;
  if (icon === 40) return `<circle cx="50" cy="45" r="19" fill="${c}" opacity="${o}"/><path d="M24,64 Q38,56 50,64 Q63,55 76,64 M25,71 H75" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/>`;
  if (icon === 41) return `<path d="M25,62 H75 M29,62 V76 M71,62 V76 M35,44 H47 V63 H35Z M53,44 H65 V63 H53Z" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" opacity="${o}"/><path d="M38,42 Q41,32 44,42 M56,42 Q59,32 62,42" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
  if (icon === 42) return `<circle cx="39" cy="35" r="9" fill="${c}" opacity="${o}"/><circle cx="61" cy="35" r="9" fill="${c}" opacity="${o}"/><path d="M25,72 Q28,48 39,47 Q50,50 50,66 Q50,50 61,47 Q72,48 75,72Z" fill="${c}" opacity="${o}"/>`;
  if (icon === 43) return `<path d="M32,24 H68 M32,76 H68 M37,27 Q38,43 50,50 Q62,43 63,27 M37,73 Q38,57 50,50 Q62,57 63,73" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/><path d="M42,32 H58 Q56,42 50,46 Q44,42 42,32Z" fill="${c}" opacity="${o*0.75}"/>`;
  if (icon === 44) return `<g stroke="${c}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="M34,45 H66 L63,68 Q50,73 37,68Z" fill="${c}" fill-opacity="0.18" stroke-width="2.8"/><path d="M40,45 Q40,31 50,31 Q60,31 60,45 M36,53 H64 M38,61 H63 M43,46 L41,68 M50,46 V70 M57,46 L59,68" fill="none" stroke-width="2"/><path d="M42,43 Q48,38 54,44 L59,50 H39Z" fill="white" fill-opacity="0.58" stroke-width="1.6"/><path d="M45,43 L49,48 M52,42 L56,47" fill="none" stroke-width="1.2"/></g>`;
  if (icon === 45) return `<g stroke="${c}" stroke-linejoin="round" opacity="${o}"><path d="M33,38 H67 V65 H33Z" fill="${c}" fill-opacity="0.22" stroke-width="2.4"/><path d="M33,47 H67 M33,56 H67 M44,38 V65 M56,38 V65" fill="none" stroke-width="1.7"/><path d="M33,65 L38,71 M42,65 L47,71 M53,65 L58,71 M62,65 L67,71" fill="none" stroke-width="1.8"/><path d="M50,49 C45,43 40,48 43,53 Q46,57 50,60 Q54,57 57,53 C60,48 55,43 50,49Z" fill="${c}" stroke="none"/></g>`;
  if (icon === 46) return `<g fill="${c}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="M34,47 Q40,38 46,47 Q47,57 40,64 Q33,57 34,47Z M48,41 Q54,31 61,41 Q62,52 54,59 Q47,52 48,41Z M57,52 Q63,43 69,52 Q70,61 63,67 Q56,61 57,52Z" fill-opacity="0.82" stroke-width="1.8"/><path d="M36,44 L34,39 L40,41 L43,37 L44,44 M51,38 L49,33 L55,35 L58,31 L59,38 M59,49 L58,44 L64,47 L67,43 L68,50" fill="none" stroke-width="1.8"/><circle cx="39" cy="52" r="1" fill="white" stroke="none"/><circle cx="54" cy="46" r="1" fill="white" stroke="none"/><circle cx="63" cy="57" r="1" fill="white" stroke="none"/></g>`;
  if (icon === 47) return `<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="M37,38 H63 L60,70 H40Z" fill="${c}" fill-opacity="0.18" stroke-width="2.6"/><path d="M41,48 Q50,44 60,48 M43,55 Q51,51 59,55" stroke-width="1.5"/><path d="M55,39 L64,24" stroke-width="2.2"/><circle cx="62" cy="34" r="7" fill="white" fill-opacity="0.55" stroke-width="2"/><path d="M62,27 V41 M55,34 H69" stroke-width="1.2"/><path d="M50,58 C46,53 42,57 44,61 Q47,65 50,67 Q53,65 56,61 C58,57 54,53 50,58Z" fill="${c}" stroke="none"/></g>`;
  if (icon === 48) return `<path d="M29,27 H40 V44 H60 V27 H71 V73 H60 V55 H40 V73 H29Z" fill="${c}" opacity="${o}"/>`;
  if (icon === 49) return `<path d="M31,27 H71 V38 H43 V47 H66 V58 H43 V73 H31Z" fill="${c}" opacity="${o}"/>`;
  if (icon === 50) return `<path d="M20,29 H31 V45 H45 V29 H56 V72 H45 V55 H31 V72 H20Z M61,29 H82 V39 H71 V47 H80 V57 H71 V72 H61Z" fill="${c}" opacity="${o}"/>`;
  return `<path d="M50,70 C25,55 28,34 42,37 Q50,39 50,48 Q50,39 58,37 C72,34 75,55 50,70Z" fill="${c}" opacity="${o}"/><path d="M28,54 Q38,45 50,56 Q62,45 72,54" fill="none" stroke="white" stroke-width="3" opacity="0.5"/>`;
}

function renderRomanticStickerShape(icon, c, o) {
  return `<g transform="translate(3 4)">${renderRomanticShape(icon, '#172033', 0.92)}</g>` +
         `<g transform="translate(-4 -4) scale(1.08)">${renderRomanticShape(icon, '#fff4d6', 0.98)}</g>` +
         renderRomanticShape(icon, c, o);
}

function renderRomanticAccent(family, variant, c, cx, cy) {
  if (family === 6) {
    if (variant === 0) return `<path d="M${cx},${cy-8} Q${cx-7},${cy+1} ${cx},${cy+7} Q${cx+7},${cy+1} ${cx},${cy-8}Z" fill="${c}" opacity="0.78"/>`;
    if (variant === 1) return `<rect x="${cx-5}" y="${cy-5}" width="10" height="10" rx="2" fill="${c}" opacity="0.75"/><path d="M${cx},${cy-5} V${cy+5} M${cx-5},${cy} H${cx+5}" stroke="white" stroke-width="1" opacity="0.45"/>`;
    if (variant === 2) return `<path d="M${cx-7},${cy+2} Q${cx},${cy-7} ${cx+7},${cy+2} Q${cx+3},${cy-1} ${cx},${cy+2} Q${cx-3},${cy-1} ${cx-7},${cy+2}Z" fill="${c}" opacity="0.76"/>`;
    return `<ellipse cx="${cx}" cy="${cy}" rx="8" ry="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.76"/><ellipse cx="${cx}" cy="${cy}" rx="4" ry="2" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.62"/>`;
  }
  if (family === 7) {
    if (variant === 0) return `<rect x="${cx-6}" y="${cy-5}" width="12" height="10" rx="1.5" fill="${c}" opacity="0.76"/>`;
    if (variant === 1) return `<circle cx="${cx-3}" cy="${cy}" r="3" fill="${c}" opacity="0.78"/><circle cx="${cx+4}" cy="${cy-3}" r="2.5" fill="${c}" opacity="0.68"/>`;
    if (variant === 2) return `<circle cx="${cx-4}" cy="${cy}" r="4" fill="none" stroke="${c}" stroke-width="2"/><circle cx="${cx+4}" cy="${cy}" r="4" fill="none" stroke="${c}" stroke-width="2"/><path d="M${cx},${cy-1} H${cx}" stroke="${c}" stroke-width="2"/>`;
    return `<path d="M${cx-5},${cy-7} H${cx+5} V${cy+7} L${cx},${cy+3} L${cx-5},${cy+7}Z" fill="${c}" opacity="0.76"/>`;
  }
  if (family === 8) {
    if (variant === 0) return `<path d="M${cx},${cy-7} Q${cx-7},${cy+1} ${cx},${cy+7} Q${cx+7},${cy+1} ${cx},${cy-7}Z" fill="${c}" opacity="0.76"/>`;
    if (variant === 1) return `<path d="M${cx},${cy} Q${cx-8},${cy-8} ${cx-7},${cy+2} Q${cx-5},${cy+7} ${cx},${cy+2} Q${cx+5},${cy+7} ${cx+7},${cy+2} Q${cx+8},${cy-8} ${cx},${cy}Z" fill="${c}" opacity="0.75"/>`;
    if (variant === 2) return `<ellipse cx="${cx-3}" cy="${cy}" rx="4" ry="7" transform="rotate(-35 ${cx-3} ${cy})" fill="${c}" opacity="0.72"/><ellipse cx="${cx+3}" cy="${cy}" rx="4" ry="7" transform="rotate(35 ${cx+3} ${cy})" fill="${c}" opacity="0.72"/>`;
    return `<path d="M${cx},${cy-8} V${cy+8} M${cx-8},${cy} H${cx+8} M${cx-5},${cy-5} L${cx+5},${cy+5} M${cx-5},${cy+5} L${cx+5},${cy-5}" stroke="${c}" stroke-width="1.8" opacity="0.75"/>`;
  }
  if (family === 9) {
    if (variant === 0) return `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}" opacity="0.8"/><circle cx="${cx-6}" cy="${cy}" r="2" fill="${c}" opacity="0.65"/><circle cx="${cx+6}" cy="${cy}" r="2" fill="${c}" opacity="0.65"/>`;
    if (variant === 1) return `<path d="M${cx-7},${cy+5} Q${cx-2},${cy-8} ${cx+7},${cy-4} Q${cx+6},${cy+6} ${cx-7},${cy+5}Z" fill="${c}" opacity="0.76"/>`;
    if (variant === 2) return `<path d="M${cx},${cy} Q${cx-10},${cy-9} ${cx-8},${cy+2} Q${cx-5},${cy+7} ${cx},${cy+2} Q${cx+5},${cy+7} ${cx+8},${cy+2} Q${cx+10},${cy-9} ${cx},${cy}Z" fill="${c}" opacity="0.74"/>`;
    return `<polygon points="${cx},${cy-8} ${cx+7},${cy} ${cx},${cy+8} ${cx-7},${cy}" fill="${c}" opacity="0.78"/>`;
  }
  if (family === 10) {
    if (variant === 0) return `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}" opacity="0.78"/><path d="M${cx},${cy-8} V${cy-6} M${cx},${cy+6} V${cy+8} M${cx-8},${cy} H${cx-6} M${cx+6},${cy} H${cx+8}" stroke="${c}" stroke-width="2"/>`;
    if (variant === 1) return `<path d="M${cx-8},${cy+2} Q${cx-4},${cy-4} ${cx},${cy+1} Q${cx+4},${cy-4} ${cx+8},${cy+2}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.76"/>`;
    if (variant === 2) return `<path d="M${cx},${cy-8} L${cx+2},${cy-2} L${cx+8},${cy} L${cx+2},${cy+2} L${cx},${cy+8} L${cx-2},${cy+2} L${cx-8},${cy} L${cx-2},${cy-2}Z" fill="${c}" opacity="0.78"/>`;
    return `<path d="M${cx-8},${cy-3} H${cx+8} M${cx-6},${cy+2} H${cx+6} M${cx-4},${cy+7} H${cx+4}" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>`;
  }
  if (family === 11) {
    if (variant === 0) return `<circle cx="${cx-3}" cy="${cy}" r="4" fill="${c}" opacity="0.78"/><circle cx="${cx+4}" cy="${cy+1}" r="4" fill="${c}" opacity="0.72"/>`;
    if (variant === 1) return `<g fill="${c}" opacity="0.76"><circle cx="${cx}" cy="${cy-5}" r="3"/><circle cx="${cx+5}" cy="${cy}" r="3"/><circle cx="${cx}" cy="${cy+5}" r="3"/><circle cx="${cx-5}" cy="${cy}" r="3"/></g><circle cx="${cx}" cy="${cy}" r="2.5" fill="white" opacity="0.5"/>`;
    if (variant === 2) return `<path d="M${cx-7},${cy+5} Q${cx-2},${cy-8} ${cx+7},${cy-4} Q${cx+6},${cy+6} ${cx-7},${cy+5}Z" fill="${c}" opacity="0.76"/>`;
    return `<rect x="${cx-6}" y="${cy-6}" width="12" height="12" rx="1.5" fill="${c}" opacity="0.75"/><path d="M${cx-6},${cy} H${cx+6} M${cx},${cy-6} V${cy+6}" stroke="white" stroke-width="1.5" opacity="0.5"/>`;
  }
  if (family === 12) {
    if (variant === 0) return `<text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="10" font-weight="800" fill="${c}" opacity="0.82">HF</text>`;
    if (variant === 1) return `<path d="M${cx},${cy+6} C${cx-12},${cy-1} ${cx-6},${cy-10} ${cx},${cy-4} C${cx+6},${cy-10} ${cx+12},${cy-1} ${cx},${cy+6}Z" fill="${c}" opacity="0.78"/>`;
    if (variant === 2) return `<circle cx="${cx-4}" cy="${cy}" r="5" fill="none" stroke="${c}" stroke-width="2.5"/><circle cx="${cx+4}" cy="${cy}" r="5" fill="none" stroke="${c}" stroke-width="2.5"/>`;
    return `<path d="M${cx},${cy-8} L${cx+2},${cy-2} L${cx+8},${cy} L${cx+2},${cy+2} L${cx},${cy+8} L${cx-2},${cy+2} L${cx-8},${cy} L${cx-2},${cy-2}Z" fill="${c}" opacity="0.8"/>`;
  }
  if (family === 0 && variant === 0 || family === 3 && variant === 2 || family === 5 && variant === 1) return `<path d="M${cx},${cy+6} C${cx-12},${cy-1} ${cx-6},${cy-10} ${cx},${cy-4} C${cx+6},${cy-10} ${cx+12},${cy-1} ${cx},${cy+6}Z" fill="${c}" opacity="0.78"/>`;
  if (family === 0 && variant === 1 || family === 3 && variant === 0) return `<rect x="${cx-6}" y="${cy-6}" width="12" height="12" rx="2" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.78"/><path d="M${cx-4},${cy} H${cx+4} M${cx},${cy-4} V${cy+4}" stroke="${c}" stroke-width="1.5" opacity="0.7"/>`;
  if (family === 0 && variant === 2) return `<path d="M${cx},${cy-7} C${cx-7},${cy+1} ${cx-6},${cy+7} ${cx},${cy+8} C${cx+6},${cy+7} ${cx+7},${cy+1} ${cx},${cy-7}Z" fill="${c}" opacity="0.76"/>`;
  if (family === 0 || family === 4 && variant === 2) return `<path d="M${cx-5},${cy-5} L${cx+5},${cy+5} M${cx+5},${cy-5} L${cx-5},${cy+5}" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="0.76"/>`;
  if (family === 1 && variant === 1) return `<path d="M${cx+3},${cy-7} A8,8 0 1,0 ${cx+5},${cy+6} A6,6 0 1,1 ${cx+3},${cy-7}Z" fill="${c}" opacity="0.78"/>`;
  if (family === 1 && variant === 2) return `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${c}" opacity="0.82"/><path d="M${cx-7},${cy} H${cx+7} M${cx},${cy-7} V${cy+7}" stroke="${c}" stroke-width="1.5" opacity="0.55"/>`;
  if (family === 2 && variant === 0) return `<ellipse cx="${cx-3}" cy="${cy}" rx="4" ry="7" transform="rotate(-35 ${cx-3} ${cy})" fill="${c}" opacity="0.72"/><ellipse cx="${cx+3}" cy="${cy}" rx="4" ry="7" transform="rotate(35 ${cx+3} ${cy})" fill="${c}" opacity="0.72"/>`;
  if (family === 2 && variant === 1) return `<path d="M${cx-7},${cy+5} Q${cx-2},${cy-8} ${cx+7},${cy-4} Q${cx+6},${cy+6} ${cx-7},${cy+5}Z" fill="${c}" opacity="0.75"/><path d="M${cx-5},${cy+3} L${cx+5},${cy-3}" stroke="white" stroke-width="1" opacity="0.45"/>`;
  if (family === 2 && variant === 2) return `<circle cx="${cx}" cy="${cy}" r="5" fill="${c}" opacity="0.75"/><path d="M${cx},${cy+4} V${cy+9}" stroke="${c}" stroke-width="2"/>`;
  if (family === 2 && variant === 3) return `<path d="M${cx},${cy} Q${cx-10},${cy-9} ${cx-8},${cy+2} Q${cx-5},${cy+7} ${cx},${cy+2} Q${cx+5},${cy+7} ${cx+8},${cy+2} Q${cx+10},${cy-9} ${cx},${cy}Z" fill="${c}" opacity="0.72"/>`;
  if (family === 3 && variant === 1) return `<rect x="${cx-7}" y="${cy-5}" width="14" height="10" rx="4" fill="${c}" opacity="0.75"/><path d="M${cx-5},${cy-3} L${cx+5},${cy+3}" stroke="white" stroke-width="1.5" opacity="0.45"/>`;
  if (family === 4 && variant === 0) return `<path d="M${cx},${cy+8} C${cx-9},${cy} ${cx-7},${cy-8} ${cx},${cy-8} C${cx+7},${cy-8} ${cx+9},${cy} ${cx},${cy+8}Z" fill="${c}" opacity="0.76"/><circle cx="${cx}" cy="${cy-2}" r="2.5" fill="white" opacity="0.55"/>`;
  if (family === 4 && variant === 1) return `<rect x="${cx-7}" y="${cy-5}" width="14" height="10" rx="1.5" fill="${c}" opacity="0.76"/><path d="M${cx-3},${cy-5} V${cy+5} M${cx+3},${cy-5} V${cy+5}" stroke="white" stroke-width="1" opacity="0.5"/>`;
  if (family === 4 && variant === 3) { const dx = cx < 50 ? 1 : -1; return `<path d="M${cx-6*dx},${cy-5} L${cx+6*dx},${cy} L${cx-6*dx},${cy+5}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.78"/>`; }
  if (family === 5 && variant === 0) return `<path d="M${cx-5},${cy-7} H${cx+6} V${cy-3} H${cx} V${cy} H${cx+5} V${cy+4} H${cx} V${cy+8} H${cx-5} Z" fill="${c}" opacity="0.78"/>`;
  if (family === 5 && variant === 2) return `<polygon points="${cx},${cy-8} ${cx+7},${cy} ${cx},${cy+8} ${cx-7},${cy}" fill="${c}" opacity="0.78"/>`;
  return `<path d="M${cx},${cy-8} L${cx+2},${cy-2} L${cx+8},${cy} L${cx+2},${cy+2} L${cx},${cy+8} L${cx-2},${cy+2} L${cx-8},${cy} L${cx-2},${cy-2}Z" fill="${c}" opacity="0.78"/>`;
}

function renderRomanticStickerAccent(family, variant, c, cx, cy) {
  return `<g transform="translate(2 3)">${renderRomanticAccent(family, variant, '#172033', cx, cy)}</g>` +
         `<g transform="translate(${cx} ${cy}) scale(1.2) translate(${-cx} ${-cy})">${renderRomanticAccent(family, variant, '#fff4d6', cx, cy)}</g>` +
         renderRomanticAccent(family, variant, c, cx, cy);
}

function renderLoveLetterBgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
  if (family === 'strawberry') {
    if (variant === 0) {
      for (let y = 14; y <= 86; y += 14) s += `<path d="M9,${y} Q16,${y-6} 23,${y} T37,${y} T51,${y} T65,${y} T79,${y} T93,${y}" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.26}"/>`;
    } else if (variant === 1) {
      for (let y = 13; y <= 87; y += 12) for (let x = 12 + (y % 24 ? 5 : 0); x <= 88; x += 16) s += `<ellipse cx="${x}" cy="${y}" rx="1.2" ry="2.5" fill="${c}" opacity="${o*0.3}"/>`;
    } else if (variant === 2) {
      for (let x = 12; x <= 88; x += 15) s += `<path d="M${x},8 V${28+(x%4)} Q${x+5},35 ${x},43 V92" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" opacity="${o*0.24}"/>`;
    } else if (variant === 3) {
      for (let x = -4; x <= 92; x += 16) s += `<path d="M${x},96 L${x+32},4" stroke="${c}" stroke-width="3.5" opacity="${o*0.12}"/>`;
    } else {
      for (let y = 14; y <= 86; y += 13) s += `<path d="M8,${y} Q20,${y-7} 32,${y} T56,${y} T80,${y} T92,${y}" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.27}"/>`;
    }
  } else if (family === 'butterfly') {
    if (variant === 0) {
      for (let x = -12; x <= 84; x += 16) s += `<path d="M${x},92 L${x+36},8 M${x+10},92 L${x+31},42" stroke="${c}" stroke-width="0.8" opacity="${o*0.27}"/>`;
    } else if (variant === 1) {
      for (let y = 17; y <= 83; y += 17) s += `<path d="M8,${y} C28,${y-13} 67,${y+13} 92,${y-2}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o*0.08}"/>`;
    } else if (variant === 2) {
      s += `<path d="M8,78 C21,46 37,76 48,42 S77,44 92,15 M8,55 C27,20 43,54 59,25 S82,35 92,12" fill="none" stroke="${c}" stroke-width="0.9" stroke-dasharray="5 4" opacity="${o*0.28}"/>`;
    } else if (variant === 3) {
      for (let y = 12; y <= 88; y += 10) s += `<path d="M8,${y} Q18,${y-5} 28,${y} T48,${y} T68,${y} T88,${y}" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o*0.2}"/>`;
    } else {
      for (let x = 12; x <= 88; x += 12) s += `<path d="M${x},8 Q${x-6},28 ${x},48 T${x},92" fill="none" stroke="${c}" stroke-width="0.8" stroke-dasharray="2 5" opacity="${o*0.28}"/>`;
    }
  } else if (family === 'tea') {
    if (variant === 0) {
      for (let x = 12; x <= 88; x += 16) s += `<line x1="${x}" y1="8" x2="${x}" y2="92" stroke="${c}" stroke-width="0.7" opacity="${o*0.2}"/>`;
      for (let y = 12; y <= 88; y += 16) s += `<line x1="8" y1="${y}" x2="92" y2="${y}" stroke="${c}" stroke-width="0.7" opacity="${o*0.2}"/>`;
    } else if (variant === 1) {
      for (let x = 10; x <= 90; x += 9) s += `<line x1="${x}" y1="8" x2="${x}" y2="92" stroke="${c}" stroke-width="${x%18 ? 0.6 : 1.4}" opacity="${o*0.23}"/>`;
    } else if (variant === 2) {
      for (let x = 14; x <= 86; x += 14) s += `<path d="M${x},92 C${x-5},73 ${x+5},57 ${x},39 S${x-3},18 ${x+2},8" fill="none" stroke="${c}" stroke-width="0.85" opacity="${o*0.27}"/>`;
    } else if (variant === 3) {
      for (let i = -6; i <= 96; i += 14) {
        s += `<line x1="${i}" y1="8" x2="${i+34}" y2="92" stroke="${c}" stroke-width="0.65" opacity="${o*0.22}"/>`;
        s += `<line x1="${i+34}" y1="8" x2="${i}" y2="92" stroke="${c}" stroke-width="0.65" opacity="${o*0.22}"/>`;
      }
    } else {
      for (let y = 14; y <= 86; y += 18) s += `<line x1="8" y1="${y}" x2="92" y2="${y}" stroke="${c}" stroke-width="0.7" stroke-dasharray="2 5 7 5" opacity="${o*0.26}"/>`;
    }
  } else if (family === 'lovebird') {
    if (variant === 0) {
      for (let y = 15; y <= 85; y += 14) s += `<path d="M8,${y} C27,${y-6} 43,${y+6} 62,${y} S82,${y-4} 92,${y}" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.25}"/>`;
    } else if (variant === 1) {
      for (let y = 15; y <= 85; y += 14) s += `<line x1="8" y1="${y}" x2="92" y2="${y}" stroke="${c}" stroke-width="${y%28 ? 1.5 : 0.6}" opacity="${o*0.22}"/>`;
    } else if (variant === 2) {
      for (let y = 14; y <= 86; y += 14) s += `<path d="M8,${y-5} L19,${y+3} L30,${y-5} M38,${y-5} L49,${y+3} L60,${y-5} M68,${y-5} L79,${y+3} L90,${y-5}" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.25}"/>`;
    } else if (variant === 3) {
      for (let y = 18; y <= 82; y += 16) s += `<path d="M8,${y} H92 M18,${y-4} V${y+4} M43,${y-4} V${y+4} M68,${y-4} V${y+4}" stroke="${c}" stroke-width="0.7" opacity="${o*0.23}"/>`;
    } else {
      for (let r = 18; r <= 58; r += 10) s += `<path d="M${50-r},88 A${r},${r} 0 0 1 ${50+r},88" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.24}"/>`;
    }
  } else if (family === 'ribbons') {
    if (variant === 0) {
      for (let x = -8; x <= 88; x += 20) {
        s += `<path d="M${x},8 C${x+30},35 ${x+5},65 ${x+35},92" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o*0.14}"/>`;
        s += `<path d="M${x+35},8 C${x+5},35 ${x+30},65 ${x},92" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.2}"/>`;
      }
    } else if (variant === 1) {
      s += `<path d="M50,50 C25,25 16,65 45,72 C78,80 88,37 58,25 C31,14 13,39 26,57" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.28}"/>`;
    } else if (variant === 2) {
      for (let y = 14; y <= 86; y += 12) s += `<path d="M8,${y} H22 M28,${y} H34 M42,${y} H66 M72,${y} H80 M86,${y} H92" stroke="${c}" stroke-width="2" opacity="${o*0.24}"/>`;
    } else if (variant === 3) {
      for (let i = -30; i <= 90; i += 18) s += `<path d="M${i},8 L${i+48},92 M${i+12},8 L${i-36},92" stroke="${c}" stroke-width="1.4" opacity="${o*0.17}"/>`;
    } else {
      for (let y = 14; y <= 86; y += 18) s += `<path d="M8,${y} C23,${y-14} 38,${y+14} 53,${y} S78,${y-11} 92,${y}" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.25}"/>`;
    }
  } else {
    if (variant === 0) {
      for (let y = 14; y <= 86; y += 14) s += `<path d="M12,${y+5} Q18,${y-7} 25,${y+5} M25,${y+5} Q32,${y-7} 39,${y+5} M58,${y+5} Q65,${y-7} 72,${y+5} M72,${y+5} Q79,${y-7} 86,${y+5}" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.24}"/>`;
    } else if (variant === 1) {
      for (let y = 15; y <= 85; y += 14) s += `<path d="M8,${y} Q18,${y-8} 28,${y} T48,${y} T68,${y} T88,${y}" fill="none" stroke="${c}" stroke-width="0.9" stroke-dasharray="7 3" opacity="${o*0.25}"/>`;
    } else if (variant === 2) {
      for (let x = 13; x <= 87; x += 15) s += `<path d="M${x},92 Q${x-5},71 ${x+2},52 T${x},8" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.25}"/>`;
    } else if (variant === 3) {
      for (let x = 10; x <= 90; x += 16) s += `<path d="M${x-6},18 L${x},8 L${x+6},18 M${x-6},50 L${x},40 L${x+6},50 M${x-6},82 L${x},72 L${x+6},82" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.25}"/>`;
    } else {
      for (let x = -8; x <= 92; x += 12) s += `<path d="M${x},92 L${x+28},8" stroke="${c}" stroke-width="0.65" opacity="${o*0.22}"/>`;
    }
  }
  return s;
}

function renderLoveLetterBg(family, variant, c, o) {
  return `<g stroke-linecap="round" stroke-linejoin="round">${renderLoveLetterBgInner(family, variant, c, o)}</g>`;
}

function renderLoveLetterRingInner(family, variant, c) {
  if (family === 'strawberry') {
    if (variant === 0) return `<path d="M10,18 H90 V82 H10Z M10,30 H90 M10,70 H90" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" opacity="0.78"/><path d="M20,12 V24 M35,12 V24 M50,12 V24 M65,12 V24 M80,12 V24" stroke="${c}" stroke-width="2" opacity="0.62"/>`;
    if (variant === 1) return `<path d="M9,12 H91 V70 Q84,70 84,82 Q77,70 70,70 Q63,70 63,82 Q56,70 49,70 Q42,70 42,82 Q35,70 28,70 Q21,70 21,82 Q16,70 9,70Z" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/>`;
    return `<path d="M12,31 Q20,10 50,10 Q80,10 88,31 M16,31 H84 V84 H16Z M34,13 L34,31 M50,10 V31 M66,13 V31" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" opacity="0.78"/>`;
  }
  if (family === 'butterfly') {
    if (variant === 0) return `<path d="M49,12 C34,1 14,11 15,31 C16,43 27,47 38,41 C29,52 30,71 45,86 M51,12 C66,1 86,11 85,31 C84,43 73,47 62,41 C71,52 70,71 55,86" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/>`;
    if (variant === 1) return `<path d="M12,25 Q20,9 35,15 Q50,4 65,15 Q80,9 88,25 V75 Q80,91 65,85 Q50,96 35,85 Q20,91 12,75Z" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="10 3" opacity="0.78"/>`;
    return `<path d="M15,12 Q50,25 85,12 L78,88 Q50,75 22,88Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M26,18 L36,84 M50,22 V80 M74,18 L64,84" stroke="${c}" stroke-width="1.5" opacity="0.5"/>`;
  }
  if (family === 'tea') {
    if (variant === 0) return `<ellipse cx="50" cy="50" rx="42" ry="34" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><ellipse cx="50" cy="50" rx="36" ry="28" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.5"/>`;
    if (variant === 1) return `<path d="M12,18 H88 V82 H12Z M12,30 H88 M22,18 V30 M38,18 V30 M54,18 V30 M70,18 V30" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" opacity="0.78"/><circle cx="20" cy="50" r="3" fill="${c}"/><circle cx="80" cy="50" r="3" fill="${c}"/>`;
    return `<path d="M8,30 Q50,10 92,30 V70 Q50,90 8,70Z" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><path d="M18,34 Q50,20 82,34 M18,66 Q50,80 82,66" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.52"/>`;
  }
  if (family === 'lovebird') {
    if (variant === 0) return `<path d="M12,76 H88 M20,76 V86 M80,76 V86 M28,18 Q50,4 72,18 M31,18 V32 M69,18 V32" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" opacity="0.78"/>`;
    if (variant === 1) return `<path d="M13,18 Q26,8 39,18 Q50,5 61,18 Q74,8 87,18 V82 Q74,92 61,82 Q50,95 39,82 Q26,92 13,82Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M25,18 L34,30 M50,14 V29 M75,18 L66,30" stroke="${c}" stroke-width="1.5" opacity="0.55"/>`;
    return `<path d="M10,24 Q50,6 90,24 M10,33 Q50,15 90,33 M10,76 Q50,94 90,76 M10,67 Q50,85 90,67 M10,24 V76 M90,24 V76" fill="none" stroke="${c}" stroke-width="2.4" opacity="0.76"/>`;
  }
  if (family === 'ribbons') {
    if (variant === 0) return `<path d="M8,18 C30,5 37,29 50,18 C63,7 70,31 92,18 M8,82 C30,95 37,71 50,82 C63,93 70,69 92,82 M18,8 C5,30 29,37 18,50 C7,63 31,70 18,92 M82,8 C95,30 71,37 82,50 C93,63 69,70 82,92" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/>`;
    if (variant === 1) return `<path d="M50,8 C18,8 8,24 8,50 C8,82 29,92 50,92 C82,92 92,71 92,50 C92,18 71,8 50,8Z" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="14 5 3 5" opacity="0.78"/>`;
    return `<path d="M50,8 V92 M8,24 Q50,42 92,24 M8,76 Q50,58 92,76 M13,15 Q50,31 87,15 M13,85 Q50,69 87,85" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.76"/>`;
  }
  if (variant === 0) return `<path d="M50,8 Q61,20 73,13 Q76,28 91,29 Q82,42 91,54 Q76,58 76,73 Q62,70 50,92 Q38,70 24,73 Q24,58 9,54 Q18,42 9,29 Q24,28 27,13 Q39,20 50,8Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/>`;
  if (variant === 1) return `<path d="M10,28 L19,12 L28,28 L37,12 L46,28 L55,12 L64,28 L73,12 L82,28 L90,12 V88 H10Z" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" opacity="0.78"/>`;
  return `<path d="M13,82 Q24,65 19,47 Q16,28 31,15 M87,82 Q76,65 81,47 Q84,28 69,15 M22,84 Q50,75 78,84 M31,15 Q50,24 69,15" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="0.78"/>`;
}

function renderLoveLetterRing(family, variant, c) {
  return `<g stroke-linecap="round" stroke-linejoin="round">${renderLoveLetterRingInner(family, variant, c)}</g>`;
}

function renderLoveLetterShapeInner(family, variant, c, o) {
  const text = (x, y, value, size = 8) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="white" opacity="0.84">${value}</text>`;
  if (family === 'strawberry') {
    if (variant === 0) return `<g fill="${c}" stroke="${c}" stroke-linejoin="round" opacity="${o}"><path d="M25,38 Q35,24 45,38 Q46,52 35,67 Q24,52 25,38Z"/><path d="M55,38 Q65,24 75,38 Q76,52 65,67 Q54,52 55,38Z"/><path d="M27,37 L24,29 L33,33 L38,27 L42,36 M57,37 L54,29 L63,33 L68,27 L72,36" fill="none" stroke-width="3"/></g><path d="M24,50 Q35,60 46,50 L43,61 Q35,72 27,61Z M54,50 Q65,60 76,50 L73,61 Q65,72 57,61Z" fill="white" opacity="0.58"/>${text(35,48,'H')}${text(65,48,'F')}`;
    if (variant === 1) return `<path d="M35,30 H65 L62,74 H38Z" fill="${c}" opacity="${o}"/><rect x="39" y="24" width="22" height="9" rx="3" fill="${c}" opacity="${o}"/><path d="M42,44 Q50,39 58,44 M42,54 Q50,49 58,54" fill="none" stroke="white" stroke-width="2" opacity="0.6"/>${text(50,68,'H/F',7)}`;
    if (variant === 2) return `<path d="M20,48 Q50,16 80,48 Q65,41 50,49 Q35,41 20,48Z" fill="${c}" opacity="${o}"/><path d="M50,46 V72 Q50,79 42,74" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/><path d="M31,42 L42,28 M50,45 V22 M69,42 L58,28" stroke="white" stroke-width="2" opacity="0.55"/>`;
    return `<path d="M31,45 H69 L65,72 H35Z" fill="${c}" opacity="${o}"/><ellipse cx="50" cy="45" rx="22" ry="8" fill="${c}" opacity="${o}"/><path d="M36,43 Q41,31 47,42 Q52,27 58,42 Q64,32 67,44" fill="white" opacity="0.6"/><path d="M45,56 Q50,51 55,56" fill="none" stroke="white" stroke-width="2" opacity="0.58"/>${text(42,66,'H',7)}${text(58,66,'F',7)}`;
  }
  if (family === 'butterfly') {
    if (variant === 0) return `<circle cx="50" cy="51" r="12" fill="${c}" opacity="${o}"/><g fill="${c}" opacity="${o}"><path d="M45,48 C28,21 16,36 28,52 Q36,61 47,53Z"/><path d="M55,48 C72,21 84,36 72,52 Q64,61 53,53Z"/><path d="M46,56 Q27,52 31,69 Q37,80 49,59Z"/><path d="M54,56 Q73,52 69,69 Q63,80 51,59Z"/></g>${text(39,50,'H',7)}${text(61,50,'F',7)}`;
    if (variant === 1) return `<polygon points="50,22 72,49 50,72 28,49" fill="${c}" opacity="${o}"/><path d="M50,22 V72 M28,49 H72 M50,72 Q64,77 57,85" fill="none" stroke="white" stroke-width="2" opacity="0.58"/><path d="M57,85 L53,80 M57,85 L63,81" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;
    if (variant === 2) return `<path d="M39,32 H61 L66,70 H34Z" fill="${c}" opacity="${o}"/><rect x="42" y="24" width="16" height="10" rx="3" fill="${c}" opacity="${o}"/><path d="M34,47 Q22,34 26,58 Q31,67 38,57 M66,47 Q78,34 74,58 Q69,67 62,57" fill="${c}" opacity="${o}"/><path d="M42,48 Q50,41 58,48 M43,57 Q50,51 57,57" fill="none" stroke="white" stroke-width="2" opacity="0.58"/>`;
    return `<circle cx="50" cy="57" r="20" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M50,57 L50,36 M50,57 L66,48 M31,71 H69" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/><path d="M45,33 Q50,24 55,33" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;
  }
  if (family === 'tea') {
    if (variant === 0) return `<rect x="29" y="31" width="42" height="43" rx="5" fill="${c}" opacity="${o}"/><path d="M29,42 H71 M40,31 V42 M60,31 V42 M35,51 H65 M35,60 H65" stroke="white" stroke-width="2" opacity="0.55"/>${text(42,70,'H',8)}${text(58,70,'F',8)}`;
    if (variant === 1) return `<path d="M50,28 V73 M35,73 H65" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/><ellipse cx="50" cy="43" rx="23" ry="6" fill="${c}" opacity="${o}"/><ellipse cx="50" cy="61" rx="28" ry="7" fill="${c}" opacity="${o}"/><g fill="white" opacity="0.62"><ellipse cx="39" cy="42" rx="6" ry="3"/><ellipse cx="50" cy="42" rx="6" ry="3"/><ellipse cx="61" cy="42" rx="6" ry="3"/><ellipse cx="36" cy="60" rx="7" ry="3"/><ellipse cx="50" cy="60" rx="7" ry="3"/><ellipse cx="64" cy="60" rx="7" ry="3"/></g>`;
    if (variant === 2) return `<path d="M30,45 H63 L67,70 H27Z" fill="${c}" opacity="${o}"/><path d="M61,48 Q79,45 77,59 Q74,67 66,64 M35,45 Q37,29 50,30 Q60,31 62,45 M75,45 L84,40" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/><path d="M41,29 C35,21 44,17 50,24 C56,17 65,21 59,29 Q50,39 41,29Z" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;
    return `<circle cx="50" cy="51" r="23" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M50,51 V36 M50,51 L62,58 M39,25 H61 M43,75 H57" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/><circle cx="50" cy="51" r="3" fill="${c}" opacity="${o}"/>`;
  }
  if (family === 'lovebird') {
    if (variant === 0) return `<path d="M23,30 Q50,12 77,30 M31,30 V65 M69,30 V65 M25,67 Q50,61 75,67" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/><g fill="${c}" opacity="${o}"><ellipse cx="40" cy="53" rx="12" ry="9"/><circle cx="48" cy="47" r="7"/><ellipse cx="60" cy="53" rx="12" ry="9"/><circle cx="52" cy="47" r="7"/></g>${text(38,56,'H',6)}${text(62,56,'F',6)}`;
    if (variant === 1) return `<path d="M30,70 Q45,49 58,27 Q65,20 69,28 Q71,34 64,39 Q48,53 30,70Z M70,70 Q55,49 42,27 Q35,20 31,28 Q29,34 36,39 Q52,53 70,70Z" fill="${c}" opacity="${o}"/><path d="M34,63 L61,34 M66,63 L39,34" stroke="white" stroke-width="2" opacity="0.55"/>`;
    if (variant === 2) return `<path d="M22,66 H78 M30,66 V76 M70,66 V76 M37,35 H63 V61 H37Z M50,35 V24" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/><path d="M37,35 L50,25 L63,35" fill="${c}" opacity="${o}"/><circle cx="50" cy="48" r="6" fill="${c}" opacity="${o}"/>`;
    return `<path d="M25,67 Q50,79 75,67 Q70,49 50,53 Q30,49 25,67Z" fill="${c}" opacity="${o}"/><path d="M20,50 Q50,18 80,50 M27,50 Q50,29 73,50" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/><ellipse cx="42" cy="52" rx="6" ry="8" fill="white" opacity="0.62"/><ellipse cx="58" cy="52" rx="6" ry="8" fill="white" opacity="0.62"/>`;
  }
  if (family === 'ribbons') {
    if (variant === 0) return `<circle cx="48" cy="29" r="7" fill="${c}" opacity="${o}"/><path d="M47,36 Q38,49 43,62 L35,77 M44,49 L31,57 M44,49 L59,41 M43,62 L59,74" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/><path d="M58,31 C74,39 62,52 75,60 C63,64 72,78 55,79" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
    if (variant === 1) return `<circle cx="36" cy="48" r="12" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><circle cx="64" cy="52" r="12" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M36,36 C46,24 54,70 64,64 M36,60 C46,72 54,28 64,40" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>${text(36,52,'H',7)}${text(64,56,'F',7)}`;
    if (variant === 2) return `<path d="M25,47 Q36,35 47,45 L43,66 Q33,77 23,67Z M53,45 Q64,35 75,47 L77,67 Q67,77 57,66Z" fill="${c}" opacity="${o}"/><path d="M27,46 Q32,31 43,31 M57,31 Q68,31 73,46 M24,69 Q35,76 45,68 M55,68 Q65,76 76,69" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
    return `<path d="M50,23 V76 M24,35 Q50,49 76,35 M28,76 H72" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/><path d="M28,76 C17,65 24,55 35,62 M72,76 C83,65 76,55 65,62" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>${text(39,49,'H',7)}${text(61,49,'F',7)}`;
  }
  if (variant === 0) return `<path d="M25,58 Q30,37 41,44 Q50,24 59,44 Q70,37 75,58 Q50,73 25,58Z" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" opacity="${o}"/><path d="M31,53 Q38,42 45,53 Q52,38 59,53 Q66,42 72,53" fill="${c}" opacity="${o}"/><path d="M38,65 Q50,73 62,65" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>${text(42,64,'H',7)}${text(58,64,'F',7)}`;
  if (variant === 1) return `<rect x="27" y="27" width="46" height="48" rx="5" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M34,64 Q38,45 45,58 Q50,36 56,57 Q63,43 68,64" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/><circle cx="40" cy="42" r="5" fill="${c}" opacity="${o}"/><circle cx="59" cy="39" r="6" fill="${c}" opacity="${o}"/>`;
  if (variant === 2) return `<ellipse cx="50" cy="52" rx="25" ry="17" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/><path d="M30,52 Q37,39 44,52 Q50,36 56,52 Q63,39 70,52" fill="${c}" opacity="${o}"/><circle cx="50" cy="52" r="5" fill="white" opacity="0.58"/>`;
  return `<path d="M35,25 H68 V36 H48 V47 H64 V58 H48 V75 H35Z" fill="${c}" opacity="${o}"/><path d="M28,70 Q35,61 42,70 M28,58 Q35,49 42,58" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
}

function renderLoveLetterShape(family, variant, c, o) {
  return `<g stroke-linecap="round" stroke-linejoin="round">${renderLoveLetterShapeInner(family, variant, c, o)}</g>`;
}

function renderLoveLetterAccentInner(family, variant, c, cx, cy) {
  if (family === 'strawberry') {
    if (variant === 0) return `<circle cx="${cx}" cy="${cy}" r="6" fill="${c}" opacity="0.78"/><path d="M${cx},${cy-6} V${cy+6} M${cx-5},${cy-2} L${cx+5},${cy+2}" stroke="white" stroke-width="1.2" opacity="0.55"/>`;
    if (variant === 1) return `<path d="M${cx-7},${cy-5} H${cx+7} V${cy} Q${cx+4},${cy+7} ${cx},${cy} Q${cx-4},${cy+7} ${cx-7},${cy}Z" fill="${c}" opacity="0.8"/>`;
    if (variant === 2) return `<g fill="${c}" opacity="0.8"><ellipse cx="${cx-4}" cy="${cy}" rx="1.6" ry="3"/><ellipse cx="${cx+1}" cy="${cy-4}" rx="1.6" ry="3"/><ellipse cx="${cx+5}" cy="${cy+2}" rx="1.6" ry="3"/></g>`;
    return `<path d="M${cx-7},${cy+3} Q${cx-3},${cy-5} ${cx+1},${cy+1} Q${cx+5},${cy+7} ${cx+8},${cy-2}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" opacity="0.78"/>`;
  }
  if (family === 'butterfly') {
    if (variant === 0) return `<path d="M${cx-5},${cy+5} Q${cx-8},${cy-4} ${cx},${cy-2} Q${cx+8},${cy-4} ${cx+5},${cy+5}" fill="none" stroke="${c}" stroke-width="2" opacity="0.8"/>`;
    if (variant === 1) return `<path d="M${cx-7},${cy+5} Q${cx-4},${cy-6} ${cx},${cy+2} Q${cx+4},${cy-6} ${cx+7},${cy+5}" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.78"/>`;
    if (variant === 2) return `<path d="M${cx-8},${cy+3} C${cx-3},${cy-8} ${cx+3},${cy+8} ${cx+8},${cy-3}" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.8"/>`;
    return `<path d="M${cx-6},${cy-6} L${cx-2},${cy-2} L${cx-6},${cy+2} M${cx+2},${cy-2} L${cx+6},${cy+2} L${cx+2},${cy+6}" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.78"/>`;
  }
  if (family === 'tea') {
    if (variant === 0) return `<path d="M${cx-6},${cy-5} H${cx+3} L${cx+7},${cy} L${cx+3},${cy+5} H${cx-6}Z" fill="none" stroke="${c}" stroke-width="2" opacity="0.78"/><circle cx="${cx-3}" cy="${cy}" r="1.5" fill="${c}"/>`;
    if (variant === 1) return `<path d="M${cx},${cy} L${cx+7},${cy+6} A9,9 0 0 0 ${cx+6},${cy-7}Z" fill="${c}" opacity="0.78"/><path d="M${cx+1},${cy} L${cx+6},${cy+3}" stroke="white" stroke-width="1.2" opacity="0.55"/>`;
    if (variant === 2) return `<path d="M${cx-7},${cy-4} Q${cx},${cy} ${cx+7},${cy-4} M${cx-7},${cy+4} Q${cx},${cy} ${cx+7},${cy+4}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>`;
    return `<g fill="${c}" opacity="0.78"><circle cx="${cx-6}" cy="${cy}" r="2.5"/><circle cx="${cx}" cy="${cy}" r="2.5"/><circle cx="${cx+6}" cy="${cy}" r="2.5"/></g>`;
  }
  if (family === 'lovebird') {
    if (variant === 0) return `<path d="M${cx-7},${cy+5} Q${cx},${cy-8} ${cx+7},${cy+5} M${cx-4},${cy+1} L${cx},${cy+5} L${cx+4},${cy+1}" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.78"/>`;
    if (variant === 1) return `<path d="M${cx-7},${cy} L${cx+2},${cy-5} L${cx+7},${cy} L${cx+2},${cy+5}Z" fill="${c}" opacity="0.8"/>`;
    if (variant === 2) return `<g fill="none" stroke="${c}" stroke-width="2" opacity="0.78"><circle cx="${cx-4}" cy="${cy+2}" r="3"/><circle cx="${cx+2}" cy="${cy-2}" r="4"/><circle cx="${cx+7}" cy="${cy+4}" r="2"/></g>`;
    return `<path d="M${cx-7},${cy-2} L${cx-2},${cy-7} L${cx+2},${cy-2} L${cx+7},${cy-7} M${cx-7},${cy+4} L${cx-2},${cy-1} L${cx+2},${cy+4} L${cx+7},${cy-1}" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.78"/>`;
  }
  if (family === 'ribbons') {
    if (variant === 0) return `<path d="M${cx-7},${cy-5} H${cx-1} V${cy+1} H${cx+5} V${cy+7}" fill="none" stroke="${c}" stroke-width="2.6" opacity="0.8"/>`;
    if (variant === 1) return `<circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.8"/><path d="M${cx-6},${cy} H${cx+6}" stroke="${c}" stroke-width="2"/>`;
    if (variant === 2) return `<path d="M${cx},${cy} C${cx-8},${cy-8} ${cx-12},${cy+2} ${cx-5},${cy+5} C${cx},${cy+8} ${cx+5},${cy+8} ${cx+5},${cy+1} C${cx+12},${cy-2} ${cx+8},${cy-8} ${cx},${cy}Z" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.8"/>`;
    return `<path d="M${cx-7},${cy-5} V${cy+5} M${cx-2},${cy-2} V${cy+2} M${cx+3},${cy-6} V${cy+6} M${cx+8},${cy-3} V${cy+3}" stroke="${c}" stroke-width="2.3" opacity="0.8"/>`;
  }
  if (variant === 0) return `<path d="M${cx-6},${cy+5} Q${cx-1},${cy-6} ${cx+6},${cy-4} M${cx-3},${cy+3} Q${cx+1},${cy-3} ${cx+5},${cy-1}" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.8"/>`;
  if (variant === 1) return `<g fill="${c}" opacity="0.78"><circle cx="${cx-5}" cy="${cy}" r="2.5"/><circle cx="${cx}" cy="${cy-4}" r="2"/><circle cx="${cx+5}" cy="${cy+1}" r="2.5"/><circle cx="${cx}" cy="${cy+5}" r="1.8"/></g>`;
  if (variant === 2) return `<path d="M${cx-8},${cy} Q${cx-4},${cy-5} ${cx},${cy} Q${cx+4},${cy+5} ${cx+8},${cy}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.8"/><circle cx="${cx}" cy="${cy}" r="2" fill="${c}"/>`;
  return `<polygon points="${cx},${cy-7} ${cx+6},${cy} ${cx},${cy+7} ${cx-6},${cy}" fill="${c}" opacity="0.8"/><circle cx="${cx}" cy="${cy}" r="2" fill="white" opacity="0.6"/>`;
}

function renderLoveLetterAccent(family, variant, c, cx, cy) {
  return `<g stroke-linecap="round" stroke-linejoin="round">${renderLoveLetterAccentInner(family, variant, c, cx, cy)}</g>`;
}

function renderCoffee_BgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
  if (variant === 0) {
    for (const y of [18, 34, 50, 66, 82]) s += `<path d="M16,${y} C26,${y-10} 34,${y+8} 48,${y-2} C60,${y-10} 68,${y+12} 82,${y+2}" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.22}"/>`;
  } else if (variant === 1) {
    for (const [x, y, r] of [[18,18,4],[34,30,3],[62,20,4],[78,36,3],[24,60,4],[50,52,3],[72,70,4],[40,80,3]]) {
      s += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r*0.68).toFixed(1)}" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o*0.22}" transform="rotate(-18 ${x} ${y})"/>`;
      s += `<path d="M${x-r/2},${y} Q${x},${y+r+2} ${x+r/2},${y}" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.18}"/>`;
    }
  } else if (variant === 2) {
    for (let y = 14; y <= 86; y += 14) s += `<path d="M8,${y} Q28,${y-4} 50,${y} Q72,${y+4} 92,${y}" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.18}"/>`;
    for (let x = 14; x <= 86; x += 18) s += `<line x1="${x}" y1="10" x2="${x+4}" y2="90" stroke="${c}" stroke-width="0.7" opacity="${o*0.12}"/>`;
  } else if (variant === 3) {
    for (const y of [16, 32, 48, 64, 80]) s += `<rect x="8" y="${y}" width="84" height="8" rx="4" fill="${c}" opacity="${o*0.12}"/>`;
  } else {
    s += `<path d="M10,76 H90" stroke="${c}" stroke-width="2" opacity="${o*0.18}"/>`;
    s += `<path d="M20,24 L26,76 M40,18 L44,76 M60,20 L58,76 M78,16 L72,76" stroke="${c}" stroke-width="0.9" opacity="${o*0.14}"/>`;
  }
  return s;
}

function renderCoffee_RingInner(family, variant, c) {
  if (variant === 0) return `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><circle cx="50" cy="50" r="31" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.46"/><path d="M28,82 Q50,90 72,82" fill="none" stroke="${c}" stroke-width="2" opacity="0.55"/>`;
  if (variant === 1) return `<path d="M18,18 H82 V82 H18Z M18,28 H82 M18,72 H82" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><circle cx="24" cy="50" r="3" fill="${c}" opacity="0.82"/><circle cx="76" cy="50" r="3" fill="${c}" opacity="0.82"/>`;
  return `<path d="M14,30 Q18,12 40,16 Q50,6 60,16 Q82,12 86,30 V70 Q82,88 60,84 Q50,94 40,84 Q18,88 14,70Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M24,18 Q30,24 24,30 M76,18 Q70,24 76,30" fill="none" stroke="${c}" stroke-width="1.7" opacity="0.54"/>`;
}

function renderCoffee_ShapeInner(family, variant, c, o) {
  // ☕ Coffee & Our Mornings: Two mugs with steam hearts, paired drinking moment
  if (variant === 0) {
    // Two mugs clinking together (cheers!)
    return `
      <!-- Left mug -->
      <path d="M24,35 H42 V68 Q42,73 33,73 Q24,73 24,68Z" fill="${c}" opacity="${o}"/>
      <path d="M24,42 H42" stroke="white" stroke-width="2.5" opacity="0.6"/>
      <path d="M44,40 Q48,38 50,43 Q48,48 44,46" fill="none" stroke="${c}" stroke-width="4.5" opacity="${o}"/>
      <!-- Right mug (slightly smaller, tilted) -->
      <path d="M58,38 H74 V69 Q74,74 66,74 Q58,74 58,69Z" fill="${c}" opacity="${o}" transform="rotate(8 66 56)"/>
      <path d="M58,46 H74" stroke="white" stroke-width="2.5" opacity="0.6"/>
      <path d="M52,40 Q56,38 58,43 Q56,48 52,46" fill="none" stroke="${c}" stroke-width="4.5" opacity="${o}"/>
      <!-- Steam hearts (romantic!) -->
      <path d="M35,28 C34,24 38,22 40,26 C42,22 46,24 45,28 C45,30 40,32 40,32 C40,32 35,30 35,28Z" fill="${c}" opacity="${o*0.95}"/>
      <path d="M65,26 C64,22 68,20 70,24 C72,20 76,22 75,26 C75,28 70,30 70,30 C70,30 65,28 65,26Z" fill="${c}" opacity="${o*0.95}"/>
      <!-- Connection: hands or table between mugs -->
      <path d="M45,72 Q50,75 55,72" stroke="white" stroke-width="2" opacity="0.45"/>
    `;
  }
  if (variant === 1) {
    // Coffee bean heart shape
    return `
      <path d="M50,28 C62,30 70,40 68,50 C66,65 50,76 36,65 C24,56 28,40 40,36 C45,34 48,35 50,38 C52,35 55,34 60,36 C68,40 72,50 70,60" fill="${c}" opacity="${o}"/>
      <path d="M50,70 C30,55 28,40 40,34 C55,27 68,40 68,55 C68,68 58,78 45,78 C35,78 28,70 28,60" fill="none" stroke="white" stroke-width="3" opacity="0.52"/>
      <!-- Shine spots (coffee shine) -->
      <ellipse cx="42" cy="45" rx="5" ry="7" fill="white" opacity="0.48"/>
      <ellipse cx="58" cy="52" rx="4" ry="6" fill="white" opacity="0.38"/>
    `;
  }
  if (variant === 2) {
    // Coffee brewing in pour-over (intimate view)
    return `
      <path d="M30,25 L38,32 L40,65 Q40,72 33,72 Q26,72 26,65Z" fill="${c}" opacity="${o}"/>
      <path d="M60,25 L68,32 L66,65 Q66,72 59,72 Q52,72 52,65Z" fill="${c}" opacity="${o}"/>
      <path d="M38,32 L52,25 M38,32 L62,32" fill="none" stroke="white" stroke-width="2" opacity="0.55"/>
      <!-- Pouring water/steam flowing down -->
      <path d="M44,28 Q42,40 40,58" fill="none" stroke="white" stroke-width="3" opacity="0.65" stroke-linecap="round"/>
      <path d="M56,28 Q58,40 66,58" fill="none" stroke="white" stroke-width="3" opacity="0.65" stroke-linecap="round"/>
      <!-- Heart forming in steam -->
      <path d="M48,35 C47,31 50,29 52,33 C54,29 57,31 56,35 C56,37 52,39 52,39 C52,39 48,37 48,35Z" fill="${c}" opacity="${o*0.9}"/>
    `;
  }
  // Variant 3: Coffee date moment - two cups with hearts rising
  return `
    <!-- Left cup -->
    <circle cx="35" cy="60" r="14" fill="none" stroke="${c}" stroke-width="4.5" opacity="${o}"/>
    <path d="M35,46 V60 M23,60 H47" stroke="${c}" stroke-width="3.5" opacity="${o*0.7}"/>
    <!-- Right cup -->
    <circle cx="65" cy="60" r="14" fill="none" stroke="${c}" stroke-width="4.5" opacity="${o}"/>
    <path d="M65,46 V60 M53,60 H77" stroke="${c}" stroke-width="3.5" opacity="${o*0.7}"/>
    <!-- Hearts rising from cups -->
    <path d="M33,40 C32,34 36,31 38,36 C40,31 44,34 43,40 C43,43 38,45 38,45 C38,45 33,43 33,40Z" fill="${c}" opacity="${o*0.95}"/>
    <path d="M63,35 C62,27 67,23 70,30 C72,23 77,27 76,35 C76,39 70,42 70,42 C70,42 63,39 63,35Z" fill="${c}" opacity="${o*0.95}"/>
    <!-- Connecting line/spark -->
    <path d="M48,50 L52,50" stroke="white" stroke-width="2.5" opacity="0.52"/>
  `;
}

function renderCoffee_AccentInner(family, variant, c, cx, cy) {
  if (variant === 0) return `<ellipse cx="${cx-3}" cy="${cy}" rx="4.2" ry="2.8" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.95" transform="rotate(-20 ${cx-3} ${cy})"/><ellipse cx="${cx+3}" cy="${cy}" rx="4.2" ry="2.8" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.95" transform="rotate(20 ${cx+3} ${cy})"/>`;
  if (variant === 1) return `<path d="M${cx-3},${cy+5} C${cx-8},${cy-1} ${cx-1},${cy-8} ${cx-1},${cy-2} M${cx+3},${cy+5} C${cx+8},${cy-1} ${cx+1},${cy-8} ${cx+1},${cy-2}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.92"/>`;
  if (variant === 2) return `<path d="M${cx-5},${cy+4} H${cx+3} L${cx+6},${cy} L${cx+3},${cy-4} H${cx-5}Z" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.90"/><circle cx="${cx-2}" cy="${cy}" r="2.2" fill="${c}" opacity="0.90"/>`;
  return `<circle cx="${cx}" cy="${cy}" r="6.8" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.85"/><circle cx="${cx}" cy="${cy}" r="3.4" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.65"/>`;
}

function renderMoonlit_BgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
  if (variant === 0) {
    for (const [x, y, r] of [[20,20,7],[52,16,8],[78,28,6],[28,56,7],[68,60,8],[46,82,6]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o*0.12}"/>`;
  } else if (variant === 1) {
    for (let x = 16; x <= 84; x += 17) s += `<path d="M${x},90 Q${x+8},50 ${x},12" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.18}"/>`;
  } else if (variant === 2) {
    for (let y = 18; y <= 82; y += 16) s += `<path d="M10,${y} C24,${y-6} 36,${y+6} 50,${y} C64,${y-6} 76,${y+6} 90,${y}" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.18}"/>`;
  } else if (variant === 3) {
    for (const y of [18, 34, 50, 66, 82]) s += `<rect x="8" y="${y}" width="84" height="6" rx="3" fill="${c}" opacity="${o*0.1}"/>`;
  } else {
    for (let x = 12; x <= 88; x += 16) for (let y = 12; y <= 88; y += 16) s += `<path d="M${x-4},${y} Q${x},${y-7} ${x+4},${y} Q${x},${y+7} ${x-4},${y}Z" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.16}"/>`;
  }
  return s;
}

function renderMoonlit_RingInner(family, variant, c) {
  if (variant === 0) return `<path d="M15,82 V34 Q30,12 50,12 Q70,12 85,34 V82" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><path d="M26,24 H74" stroke="${c}" stroke-width="1.6" opacity="0.5"/><circle cx="50" cy="28" r="4" fill="${c}" opacity="0.8"/>`;
  if (variant === 1) return `<path d="M14,22 H86 V78 H14Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/><path d="M24,22 V78 M76,22 V78" stroke="${c}" stroke-width="1.6" opacity="0.5"/><path d="M14,22 Q50,8 86,22" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.56"/>`;
  return `<ellipse cx="50" cy="52" rx="39" ry="31" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><path d="M18,70 C26,56 34,52 50,52 C66,52 74,56 82,70" fill="none" stroke="${c}" stroke-width="1.7" opacity="0.54"/><path d="M50,21 V84" stroke="${c}" stroke-width="1.2" opacity="0.38" stroke-dasharray="4 6"/>`;
}

function renderMoonlit_ShapeInner(family, variant, c, o) {
  // 🌙 Moonlit Walks Together: Couple silhouettes, moon, connected path
  if (variant === 0) {
    // Crescent moon with walking couple silhouette
    return `
      <!-- Crescent moon -->
      <path d="M60,20 A18,18 0 1,1 65,55 A14,14 0 1,0 60,20Z" fill="${c}" opacity="${o}"/>
      <!-- Walking couple silhouettes under moon -->
      <ellipse cx="25" cy="72" rx="8" ry="12" fill="white" opacity="0.65"/>
      <circle cx="20" cy="58" r="4.5" fill="white" opacity="0.68"/>
      <path d="M17,63 L16,72 M23,63 L25,73" stroke="white" stroke-width="2.5" opacity="0.65"/>
      <ellipse cx="45" cy="72" rx="8" ry="12" fill="white" opacity="0.65"/>
      <circle cx="50" cy="58" r="4.5" fill="white" opacity="0.68"/>
      <path d="M47,63 L48,73 M53,63 L55,72" stroke="white" stroke-width="2.5" opacity="0.65"/>
      <!-- Connected hands -->
      <path d="M28,71 L42,71" stroke="white" stroke-width="3" opacity="0.72"/>
      <!-- Path they walk on -->
      <path d="M18,75 Q50,80 65,75" fill="none" stroke="white" stroke-width="2" opacity="0.48"/>
    `;
  }
  if (variant === 1) {
    // Lantern with warm glow, couple silhouette inside light
    return `
      <!-- Lantern structure -->
      <path d="M30,35 H70 L68,65 Q50,72 32,65 Z" fill="none" stroke="${c}" stroke-width="4.5" opacity="${o}"/>
      <path d="M38,35 V60 M62,35 V60" stroke="${c}" stroke-width="2.5" opacity="${o*0.7}"/>
      <!-- Warm glow (interior light) -->
      <ellipse cx="50" cy="52" rx="15" ry="18" fill="${c}" opacity="${o*0.4}"/>
      <!-- Couple silhouettes in lantern light -->
      <circle cx="42" cy="50" r="4" fill="white" opacity="0.72"/>
      <circle cx="58" cy="50" r="4" fill="white" opacity="0.72"/>
      <!-- Connection/arm reaching across -->
      <path d="M45,51 L55,51" stroke="white" stroke-width="2.2" opacity="0.68"/>
      <!-- Lantern handle -->
      <path d="M35,32 Q50,18 65,32" fill="none" stroke="${c}" stroke-width="3.2" opacity="${o}"/>
    `;
  }
  if (variant === 2) {
    // Star constellation forming heart shape with couple beneath
    return `
      <!-- Star points forming constellation -->
      <circle cx="35" cy="32" r="3.5" fill="${c}" opacity="${o*0.95}"/>
      <circle cx="65" cy="32" r="3.5" fill="${c}" opacity="${o*0.95}"/>
      <circle cx="50" cy="20" r="4" fill="${c}" opacity="${o}"/>
      <circle cx="42" cy="46" r="3.5" fill="${c}" opacity="${o*0.95}"/>
      <circle cx="58" cy="46" r="3.5" fill="${c}" opacity="${o*0.95}"/>
      <circle cx="50" cy="58" r="4" fill="${c}" opacity="${o}"/>
      <!-- Constellation lines forming heart -->
      <path d="M35,32 L50,20 L65,32 M35,32 L42,46 L50,58 M65,32 L58,46 L50,58" stroke="${c}" stroke-width="2.2" opacity="${o*0.6}"/>
      <!-- Couple silhouettes -->
      <ellipse cx="38" cy="68" rx="6" ry="10" fill="white" opacity="0.64"/>
      <ellipse cx="62" cy="68" rx="6" ry="10" fill="white" opacity="0.64"/>
      <!-- Connected hands reaching up to stars -->
      <path d="M43,62 L42,46 M57,62 L58,46" stroke="white" stroke-width="2" opacity="0.55"/>
    `;
  }
  // Variant 3: Shooting star with romantic trail, couple wishing together
  return `
    <!-- Crescent moon accent -->
    <path d="M25,28 A12,12 0 1,1 28,48 A10,10 0 1,0 25,28Z" fill="${c}" opacity="${o*0.8}"/>
    <!-- Shooting star with trail -->
    <path d="M72,25 L45,50 L40,55" fill="none" stroke="${c}" stroke-width="3.2" opacity="${o}" stroke-linecap="round"/>
    <circle cx="72" cy="25" r="4.5" fill="${c}" opacity="${o*0.95}"/>
    <!-- Star points along trail -->
    <circle cx="62" cy="33" r="2" fill="${c}" opacity="${o*0.85}"/>
    <circle cx="52" cy="42" r="2" fill="${c}" opacity="${o*0.85}"/>
    <!-- Couple silhouettes looking up at stars -->
    <ellipse cx="32" cy="70" rx="7" ry="11" fill="white" opacity="0.64"/>
    <circle cx="28" cy="56" r="4" fill="white" opacity="0.66"/>
    <ellipse cx="68" cy="70" rx="7" ry="11" fill="white" opacity="0.64"/>
    <circle cx="72" cy="56" r="4" fill="white" opacity="0.66"/>
    <!-- Hands/hearts reaching toward stars -->
    <path d="M30,60 L35,42 M70,60 L65,42" stroke="white" stroke-width="2.3" opacity="0.60"/>
  `;
}

function renderMoonlit_AccentInner(family, variant, c, cx, cy) {
  if (variant === 0) return `<path d="M${cx-4},${cy+5} L${cx},${cy-5} L${cx+4},${cy+5}Z" fill="${c}" opacity="0.92"/><circle cx="${cx}" cy="${cy-7}" r="2.2" fill="${c}" opacity="0.95"/>`;
  if (variant === 1) return `<path d="M${cx},${cy-6} V${cy+6} M${cx-6},${cy} H${cx+6} M${cx-4},${cy-4} L${cx+4},${cy+4} M${cx-4},${cy+4} L${cx+4},${cy-4}" stroke="${c}" stroke-width="2.2" opacity="0.92"/>`;
  if (variant === 2) return `<path d="M${cx},${cy-5} C${cx+2},${cy-7} ${cx+5},${cy-4} ${cx+4},${cy-1} C${cx+7},${cy} ${cx+6},${cy+3} ${cx+2},${cy+3} C${cx+1},${cy+6} ${cx-1},${cy+6} ${cx-2},${cy+3} C${cx-6},${cy+3} ${cx-7},${cy} ${cx-4},${cy-1} C${cx-5},${cy-4} ${cx-2},${cy-7} ${cx},${cy-5} Z" fill="none" stroke="${c}" stroke-width="2" opacity="0.94"/>`;
  return `<path d="M${cx-6},${cy+4} Q${cx-2},${cy-5} ${cx},${cy} Q${cx+2},${cy+5} ${cx+6},${cy-4}" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.92"/>`;
}

function renderFlowers_BgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
  if (variant === 0) {
    for (const y of [18, 34, 50, 66, 82]) s += `<line x1="12" y1="${y}" x2="88" y2="${y}" stroke="${c}" stroke-width="0.9" opacity="${o*0.16}"/>`;
  } else if (variant === 1) {
    for (const x of [20, 36, 52, 68, 84]) s += `<path d="M${x},14 C${x-6},32 ${x+6},55 ${x},84" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.18}"/><path d="M${x},34 L${x-8},28 M${x},52 L${x+8},46" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.14}"/>`;
  } else if (variant === 2) {
    for (let d = -50; d <= 90; d += 18) s += `<line x1="${d}" y1="96" x2="${d+48}" y2="4" stroke="${c}" stroke-width="0.7" opacity="${o*0.13}"/>`;
  } else if (variant === 3) {
    for (const [x, y] of [[22,22],[50,28],[76,20],[30,58],[66,54],[48,80]]) s += `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.15}"/><circle cx="${x}" cy="${y}" r="3" fill="${c}" opacity="${o*0.12}"/>`;
  } else {
    const fibers = [[14,16,26,14],[36,20,50,18],[60,14,78,16],[18,42,32,40],[48,38,64,39],[74,44,88,42],[14,70,26,68],[40,76,58,73],[70,84,88,80]];
    for (const [x1, y1, x2, y2] of fibers) s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="0.8" opacity="${o*0.15}"/>`;
  }
  return s;
}

function renderFlowers_RingInner(family, variant, c) {
  if (variant === 0) return `<path d="M18,18 H82 V82 H18Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M18,18 L32,32 M82,18 L68,32 M18,82 L32,68 M82,82 L68,68" stroke="${c}" stroke-width="2" opacity="0.56"/><path d="M26,14 H74" stroke="${c}" stroke-width="1.5" opacity="0.44"/>`;
  if (variant === 1) return `<path d="M13,22 H87 V78 H13Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M13,50 H87 M50,22 V78" stroke="${c}" stroke-width="1.2" opacity="0.38" stroke-dasharray="6 6"/><path d="M20,22 Q50,8 80,22 M20,78 Q50,92 80,78" fill="none" stroke="${c}" stroke-width="2" opacity="0.52"/>`;
  return `<path d="M12,70 Q20,15 50,15 Q80,15 88,70" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><path d="M20,70 Q50,88 80,70" fill="none" stroke="${c}" stroke-width="3" opacity="0.68"/><circle cx="50" cy="20" r="5" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.5"/>`;
}

function renderFlowers_ShapeInner(family, variant, c, o) {
  // 💌 Love Letters & Envelope: Open envelope, sealed letter, wax hearts, ribbons
  if (variant === 0) {
    // Open envelope with letter peeking out, handwritten words visible
    return `
      <!-- Envelope back -->
      <path d="M22,38 H78 V68 Q78,74 50,74 Q22,74 22,68Z" fill="${c}" opacity="${o}"/>
      <!-- Envelope flap -->
      <path d="M22,38 L50,52 L78,38" fill="none" stroke="${c}" stroke-width="3.8" opacity="${o*0.85}"/>
      <!-- Letter peeking out -->
      <rect x="28" y="44" width="44" height="26" fill="white" opacity="0.72"/>
      <!-- Handwritten "I love you" text impression -->
      <path d="M32,48 Q42,50 52,48 Q60,50 68,48" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.68"/>
      <path d="M32,56 Q45,58 58,56 Q65,57 68,55" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.68"/>
      <path d="M32,64 Q40,65 50,63 Q62,65 68,63" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.68"/>
      <!-- Red wax seal with heart -->
      <circle cx="32" cy="52" r="6" fill="#E85A5A" opacity="0.88"/>
      <path d="M30,50 C29,47 31,45 32,48 C33,45 35,47 34,50 C34,51 32,52 32,52 C32,52 30,51 30,50Z" fill="${c}" opacity="0.95"/>
      <!-- Ribbon bow -->
      <path d="M50,30 L45,36 L50,34 L55,36 L50,30" fill="${c}" opacity="${o*0.9}"/>
    `;
  }
  if (variant === 1) {
    // Wax seal with heart imprint (close-up), letter lines
    return `
      <!-- Decorative wax seal circle -->
      <circle cx="50" cy="50" r="18" fill="${c}" opacity="${o}"/>
      <!-- Heart imprint in seal -->
      <path d="M48,42 C47,38 50,36 52,40 C54,36 57,38 56,42 C56,45 52,48 52,48 C52,48 48,45 48,42Z" fill="white" opacity="0.75"/>
      <!-- Seal drip -->
      <path d="M46,68 L43,72 M54,68 L57,72" stroke="${c}" stroke-width="3" opacity="${o*0.8}"/>
      <!-- Letter folds/lines around seal -->
      <path d="M28,30 H72 M28,38 H72 M28,60 H72 M28,68 H72" stroke="white" stroke-width="2" opacity="0.55"/>
      <!-- Text impressions -->
      <path d="M32,34 L68,34 M32,42 L65,42 M32,52 L68,52 M32,64 L60,64" stroke="white" stroke-width="1.5" opacity="0.48"/>
    `;
  }
  if (variant === 2) {
    // Pressed flowers with ribbon bow, letter beneath
    return `
      <!-- Ribbon bow at top -->
      <path d="M40,20 Q42,26 50,24 Q58,26 60,20 M50,24 V35" fill="none" stroke="${c}" stroke-width="3.2" opacity="${o*0.95}"/>
      <path d="M38,26 Q40,30 45,28 Q50,32 52,26" fill="none" stroke="${c}" stroke-width="2.2" opacity="${o*0.8}"/>
      <path d="M48,26 Q50,30 55,28 Q60,32 62,26" fill="none" stroke="${c}" stroke-width="2.2" opacity="${o*0.8}"/>
      <!-- Pressed flower 1 (left) -->
      <path d="M35,45 C32,40 36,35 40,36 C42,35 45,38 43,42 C41,45 39,48 35,45Z" fill="${c}" opacity="${o*0.8}"/>
      <circle cx="38" cy="42" r="2.5" fill="white" opacity="0.62"/>
      <!-- Pressed flower 2 (center) -->
      <path d="M50,40 C48,34 52,30 56,31 C58,30 60,33 59,37 C57,42 54,46 50,40Z" fill="${c}" opacity="${o*0.8}"/>
      <circle cx="53" cy="37" r="2.5" fill="white" opacity="0.62"/>
      <!-- Pressed flower 3 (right) -->
      <path d="M65,45 C62,40 66,35 70,36 C72,35 75,38 73,42 C71,45 69,48 65,45Z" fill="${c}" opacity="${o*0.8}"/>
      <circle cx="68" cy="42" r="2.5" fill="white" opacity="0.62"/>
      <!-- Letter beneath -->
      <rect x="28" y="56" width="44" height="18" fill="white" opacity="0.68"/>
      <path d="M32,60 L68,60 M32,66 L65,66" stroke="${c}" stroke-width="1.2" opacity="0.62"/>
    `;
  }
  // Variant 3: Folded letter with wax seal and ribbon wrap
  return `
    <!-- Folded letter (envelope style) -->
    <rect x="28" y="32" width="44" height="38" rx="3" fill="white" opacity="0.75"/>
    <path d="M28,32 L50,46 L72,32" fill="${c}" opacity="${o*0.4}"/>
    <!-- Wax seal (bottom right corner) -->
    <circle cx="68" cy="64" r="7" fill="#E85A5A" opacity="0.88"/>
    <path d="M66,61 C65,57 67,55 68,59 C69,55 71,57 70,61 C70,63 68,65 68,65 C68,65 66,63 66,61Z" fill="${c}" opacity="0.95"/>
    <!-- Ribbon wrap -->
    <path d="M28,50 L72,50" stroke="${c}" stroke-width="3.5" opacity="${o*0.9}"/>
    <!-- Ribbon bow knot -->
    <path d="M48,48 L52,48 M48,52 L52,52 M48,50 H52" fill="${c}" opacity="${o*0.85}"/>
    <!-- Postage stamp impression -->
    <rect x="32" y="36" width="12" height="10" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.75" stroke-dasharray="2 2"/>
    <path d="M36,38 C36,37 37,37 37,38 C37,39 36,39 36,38Z" fill="${c}" opacity="0.70"/>
  `;
}

function renderFlowers_AccentInner(family, variant, c, cx, cy) {
  if (variant === 0) return `<path d="M${cx},${cy-5} Q${cx+3},${cy-2} ${cx},${cy+1} Q${cx-3},${cy-2} ${cx},${cy-5}Z M${cx+5},${cy} Q${cx+8},${cy+3} ${cx+5},${cy+6} Q${cx+2},${cy+3} ${cx+5},${cy}Z M${cx},${cy+5} Q${cx+3},${cy+8} ${cx},${cy+11} Q${cx-3},${cy+8} ${cx},${cy+5}Z" fill="${c}" opacity="0.90" transform="translate(0 -3)"/>`;
  if (variant === 1) return `<path d="M${cx-5},${cy-4} L${cx+1},${cy+2} M${cx+1},${cy+2} L${cx+5},${cy-5} M${cx+1},${cy+2} L${cx+1},${cy+7}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.92"/>`;
  if (variant === 2) return `<circle cx="${cx}" cy="${cy}" r="6.2" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.90"/><circle cx="${cx}" cy="${cy}" r="2.4" fill="${c}" opacity="0.90"/>`;
  return `<path d="M${cx-6},${cy+1} Q${cx-1},${cy-5} ${cx+4},${cy-1} M${cx-4},${cy+5} Q${cx+1},${cy-1} ${cx+6},${cy+3}" fill="none" stroke="${c}" stroke-width="2.6" opacity="0.92"/>`;
}

function renderVelvet_BgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
  if (variant === 0) {
    for (const y of [18, 34, 50, 66, 82]) s += `<path d="M8,${y} C22,${y-6} 38,${y+6} 52,${y} C66,${y-6} 80,${y+6} 92,${y}" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.07}"/>`;
  } else if (variant === 1) {
    for (const [x, y, r] of [[20,18,2.5],[44,14,3],[74,20,2.5],[30,44,2.8],[60,40,3.1],[84,54,2.6],[18,74,2.4],[50,78,2.8],[78,82,2.4]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o*0.2}"/>`;
  } else if (variant === 2) {
    for (let x = -10; x <= 88; x += 20) s += `<path d="M${x},8 C${x+22},28 ${x+10},72 ${x+34},92" fill="none" stroke="${c}" stroke-width="1.6" opacity="${o*0.14}"/>`;
  } else if (variant === 3) {
    for (const y of [20, 38, 56, 74]) s += `<path d="M14,${y} Q32,${y-8} 50,${y} T86,${y}" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.14}"/>`;
  } else {
    for (let d = -60; d <= 92; d += 18) {
      s += `<line x1="${d}" y1="96" x2="${d+50}" y2="4" stroke="${c}" stroke-width="0.7" opacity="${o*0.1}"/>`;
      s += `<line x1="${d}" y1="4" x2="${d+50}" y2="96" stroke="${c}" stroke-width="0.7" opacity="${o*0.08}"/>`;
    }
  }
  return s;
}

function renderVelvet_RingInner(family, variant, c) {
  if (variant === 0) return `<path d="M18,18 H82 V82 H18Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/><path d="M50,18 C42,9 32,14 34,24 C36,31 43,31 50,25 C57,31 64,31 66,24 C68,14 58,9 50,18Z" fill="${c}" opacity="0.8"/><path d="M30,82 Q50,92 70,82" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.5"/>`;
  if (variant === 1) return `<path d="M13,22 H87 V78 H13Z" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><path d="M22,22 C30,11 39,20 32,30 C40,19 50,27 50,35 C50,27 60,19 68,30 C61,20 70,11 78,22" fill="none" stroke="${c}" stroke-width="2" opacity="0.54"/><path d="M22,78 C30,89 39,80 32,70 C40,81 50,73 50,65 C50,73 60,81 68,70 C61,80 70,89 78,78" fill="none" stroke="${c}" stroke-width="2" opacity="0.54"/>`;
  return `<ellipse cx="50" cy="50" rx="39" ry="31" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><circle cx="26" cy="50" r="2.5" fill="${c}" opacity="0.72"/><circle cx="38" cy="25" r="2.5" fill="${c}" opacity="0.72"/><circle cx="62" cy="25" r="2.5" fill="${c}" opacity="0.72"/><circle cx="74" cy="50" r="2.5" fill="${c}" opacity="0.72"/><circle cx="38" cy="75" r="2.5" fill="${c}" opacity="0.72"/><circle cx="62" cy="75" r="2.5" fill="${c}" opacity="0.72"/>`;
}

function renderVelvet_ShapeInner(family, variant, c, o) {
  // 💜 Velvet Ribbons & Whispered Promises: Ribbons, bows, wrapped gifts, silk texture
  if (variant === 0) {
    // Wrapped gift with ribbon bow
    return `
      <!-- Gift box -->
      <rect x="32" y="38" width="36" height="30" rx="2" fill="${c}" opacity="${o}"/>
      <!-- Ribbon wrapping around -->
      <path d="M32,53 L68,53" stroke="white" stroke-width="4.5" opacity="0.68"/>
      <path d="M50,38 V68" stroke="white" stroke-width="4.5" opacity="0.68"/>
      <!-- Bow on top -->
      <ellipse cx="42" cy="34" rx="6" ry="8" fill="${c}" opacity="${o*0.95}"/>
      <ellipse cx="58" cy="34" rx="6" ry="8" fill="${c}" opacity="${o*0.95}"/>
      <circle cx="50" cy="36" r="5" fill="white" opacity="0.62"/>
      <!-- Ribbon tail flourish -->
      <path d="M45,42 Q35,50 32,60" fill="none" stroke="white" stroke-width="3" opacity="0.60"/>
      <path d="M55,42 Q65,50 68,60" fill="none" stroke="white" stroke-width="3" opacity="0.60"/>
    `;
  }
  if (variant === 1) {
    // Silk ribbon cascade with knot
    return `
      <!-- Ribbon flowing down -->
      <path d="M30,25 Q40,35 45,50 Q48,65 50,75" fill="none" stroke="${c}" stroke-width="6.5" opacity="${o}" stroke-linecap="round"/>
      <path d="M70,25 Q60,35 55,50 Q52,65 50,75" fill="none" stroke="${c}" stroke-width="6.5" opacity="${o}" stroke-linecap="round"/>
      <!-- Center knot/bow -->
      <circle cx="50" cy="50" r="8" fill="${c}" opacity="${o*0.95}"/>
      <ellipse cx="44" cy="48" rx="4" ry="6" fill="white" opacity="0.65"/>
      <ellipse cx="56" cy="48" rx="4" ry="6" fill="white" opacity="0.65"/>
      <!-- Ribbon frill edge detail -->
      <path d="M32,32 Q38,28 44,32" fill="none" stroke="white" stroke-width="2" opacity="0.55"/>
      <path d="M68,32 Q62,28 56,32" fill="none" stroke="white" stroke-width="2" opacity="0.55"/>
    `;
  }
  if (variant === 2) {
    // Heart locket on ribbon chain
    return `
      <!-- Chain links -->
      <circle cx="35" cy="30" r="2.5" fill="white" opacity="0.60"/>
      <circle cx="45" cy="28" r="2.5" fill="white" opacity="0.60"/>
      <circle cx="55" cy="28" r="2.5" fill="white" opacity="0.60"/>
      <circle cx="65" cy="30" r="2.5" fill="white" opacity="0.60"/>
      <path d="M35,30 L45,28 L55,28 L65,30" stroke="white" stroke-width="1.5" opacity="0.50"/>
      <!-- Locket case -->
      <circle cx="50" cy="50" r="14" fill="${c}" opacity="${o}"/>
      <!-- Heart inside locket -->
      <path d="M47,46 C46,43 48,41 50,44 C52,41 54,43 53,46 C53,49 50,52 50,52 C50,52 47,49 47,46Z" fill="white" opacity="0.75"/>
      <!-- Locket shine -->
      <path d="M40,45 Q45,40 48,46" fill="none" stroke="white" stroke-width="2.2" opacity="0.58"/>
      <!-- Ribbon hanging down -->
      <path d="M45,64 Q48,72 50,78 Q52,72 55,64" fill="none" stroke="${c}" stroke-width="4.8" opacity="${o*0.95}"/>
    `;
  }
  // Variant 3: Bow with trailing ribbon loops
  return `
    <!-- Left ribbon bow -->
    <ellipse cx="38" cy="50" rx="8" ry="12" fill="${c}" opacity="${o*0.95}"/>
    <circle cx="38" cy="50" r="3.5" fill="white" opacity="0.65"/>
    <!-- Right ribbon bow -->
    <ellipse cx="62" cy="50" rx="8" ry="12" fill="${c}" opacity="${o*0.95}"/>
    <circle cx="62" cy="50" r="3.5" fill="white" opacity="0.65"/>
    <!-- Center knot -->
    <circle cx="50" cy="50" r="6" fill="white" opacity="0.70"/>
    <!-- Ribbon tails flowing down -->
    <path d="M42,58 Q40,68 38,75" fill="none" stroke="${c}" stroke-width="4.2" opacity="${o}" stroke-linecap="round"/>
    <path d="M58,58 Q60,68 62,75" fill="none" stroke="${c}" stroke-width="4.2" opacity="${o}" stroke-linecap="round"/>
    <!-- Decorative loop accents -->
    <path d="M35,55 Q30,62 35,70" fill="none" stroke="white" stroke-width="2.5" opacity="0.56"/>
    <path d="M65,55 Q70,62 65,70" fill="none" stroke="white" stroke-width="2.5" opacity="0.56"/>
  `;
}

function renderVelvet_AccentInner(family, variant, c, cx, cy) {
  if (variant === 0) return `<circle cx="${cx-3}" cy="${cy}" r="3.6" fill="${c}" opacity="0.92"/><circle cx="${cx+3}" cy="${cy-1}" r="3.2" fill="${c}" opacity="0.88"/><circle cx="${cx}" cy="${cy+4}" r="3.2" fill="${c}" opacity="0.90"/>`;
  if (variant === 1) return `<path d="M${cx-7},${cy} C${cx-3},${cy-6} ${cx+1},${cy-6} ${cx+5},${cy} C${cx+1},${cy+6} ${cx-3},${cy+6} ${cx-7},${cy}Z" fill="${c}" opacity="0.90"/><circle cx="${cx-1}" cy="${cy}" r="3" fill="${c}" opacity="0.96"/>`;
  if (variant === 2) return `<path d="M${cx-6},${cy+5} Q${cx},${cy-6} ${cx+6},${cy+5} M${cx-4},${cy+3} Q${cx},${cy-2} ${cx+4},${cy+3}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.92"/>`;
  return `<path d="M${cx},${cy+5} C${cx-7},${cy-1} ${cx-3},${cy-8} ${cx},${cy-3} C${cx+3},${cy-8} ${cx+7},${cy-1} ${cx},${cy+5}Z" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.92"/>`;
}

function renderConstellation_BgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
  if (variant === 0) {
    for (const [x, y] of [[14,18],[30,10],[48,22],[70,14],[84,28],[24,44],[44,40],[64,54],[82,66],[18,76],[40,82],[62,78],[80,86]]) s += `<circle cx="${x}" cy="${y}" r="2" fill="${c}" opacity="${o*0.3}"/>`;
  } else if (variant === 1) {
    for (const y of [24, 50, 76]) s += `<path d="M8,${y} C26,${y-10} 44,${y+8} 62,${y-3} C74,${y-10} 84,${y+3} 92,${y}" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.18}"/>`;
  } else if (variant === 2) {
    const lines = ['16,20 32,12 48,22 68,16 82,30','24,46 42,40 60,54 78,44','18,76 40,82 62,78 84,86'];
    for (const pts of lines) {
      const pairs = pts.split(' ');
      for (let i = 0; i < pairs.length - 1; i++) {
        const [x1, y1] = pairs[i].split(',');
        const [x2, y2] = pairs[i+1].split(',');
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="0.8" opacity="${o*0.16}"/>`;
      }
    }
  } else if (variant === 3) {
    for (const y of [18, 34, 50, 66, 82]) s += `<rect x="8" y="${y}" width="84" height="7" rx="3.5" fill="${c}" opacity="${o*0.08}"/>`;
  } else {
    const dust = [[18,14],[38,18],[56,12],[76,20],[88,38],[16,56],[32,64],[52,58],[70,72],[84,82],[44,86]];
    for (const [x, y] of dust) s += `<polygon points="${x},${y-3} ${x+3},${y} ${x},${y+3} ${x-3},${y}" fill="${c}" opacity="${o*0.16}"/>`;
  }
  return s;
}

function renderConstellation_RingInner(family, variant, c) {
  if (variant === 0) return `<path d="M18,24 Q50,6 82,24 V76 Q50,94 18,76Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><circle cx="18" cy="24" r="3" fill="${c}" opacity="0.8"/><circle cx="82" cy="24" r="3" fill="${c}" opacity="0.8"/><circle cx="18" cy="76" r="3" fill="${c}" opacity="0.8"/><circle cx="82" cy="76" r="3" fill="${c}" opacity="0.8"/>`;
  if (variant === 1) return `<ellipse cx="50" cy="50" rx="40" ry="31" fill="none" stroke="${c}" stroke-width="3.1" opacity="0.78"/><path d="M20,24 C36,16 64,16 80,24" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.5" stroke-dasharray="3 6"/><path d="M20,76 C36,84 64,84 80,76" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.5" stroke-dasharray="3 6"/>`;
  return `<path d="M15,50 A35,24 0 1,1 85,50 A35,24 0 1,1 15,50Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M50,14 V86 M16,50 H84" stroke="${c}" stroke-width="1.2" opacity="0.36" stroke-dasharray="5 7"/>`;
}

function renderConstellation_ShapeInner(family, variant, c, o) {
  // ✨ Written in the Stars: Constellation patterns, shooting stars, cosmic love
  if (variant === 0) {
    // Love constellation: stars forming heart shape
    return `
      <!-- Upper left stars -->
      <circle cx="30" cy="35" r="3.5" fill="${c}" opacity="${o}"/>
      <circle cx="40" cy="28" r="3.8" fill="${c}" opacity="${o}"/>
      <!-- Upper right stars -->
      <circle cx="70" cy="35" r="3.5" fill="${c}" opacity="${o}"/>
      <circle cx="60" cy="28" r="3.8" fill="${c}" opacity="${o}"/>
      <!-- Center top star (brightest) -->
      <circle cx="50" cy="20" r="4.2" fill="${c}" opacity="${o*1.05}"/>
      <!-- Lower stars forming heart point -->
      <circle cx="42" cy="52" r="3.5" fill="${c}" opacity="${o}"/>
      <circle cx="58" cy="52" r="3.5" fill="${c}" opacity="${o}"/>
      <circle cx="50" cy="62" r="4" fill="${c}" opacity="${o}"/>
      <!-- Constellation lines -->
      <path d="M30,35 L40,28 L50,20 L60,28 L70,35" fill="none" stroke="${c}" stroke-width="2.2" opacity="${o*0.65}"/>
      <path d="M40,28 L42,52 M60,28 L58,52" fill="none" stroke="${c}" stroke-width="2.2" opacity="${o*0.65}"/>
      <path d="M42,52 L50,62 L58,52" fill="none" stroke="${c}" stroke-width="2.2" opacity="${o*0.65}"/>
    `;
  }
  if (variant === 1) {
    // Big Dipper/Plough constellation
    return `
      <!-- Cup of dipper -->
      <circle cx="30" cy="28" r="3" fill="${c}" opacity="${o}"/>
      <circle cx="40" cy="24" r="3" fill="${c}" opacity="${o}"/>
      <circle cx="48" cy="26" r="3" fill="${c}" opacity="${o}"/>
      <circle cx="42" cy="36" r="3" fill="${c}" opacity="${o}"/>
      <!-- Handle of dipper -->
      <circle cx="52" cy="44" r="3" fill="${c}" opacity="${o}"/>
      <circle cx="58" cy="52" r="3" fill="${c}" opacity="${o}"/>
      <circle cx="62" cy="60" r="3.2" fill="${c}" opacity="${o}"/>
      <!-- Lines connecting stars -->
      <path d="M30,28 L40,24 L48,26 L42,36 Z" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.68}"/>
      <path d="M42,36 L52,44 L58,52 L62,60" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.68}"/>
      <!-- Shooting star trail -->
      <path d="M65,18 L50,35" fill="none" stroke="white" stroke-width="2.5" opacity="0.65"/>
      <circle cx="65" cy="18" r="2.5" fill="white" opacity="0.75"/>
    `;
  }
  if (variant === 2) {
    // Orion constellation
    return `
      <!-- Shoulders -->
      <circle cx="25" cy="32" r="3" fill="${c}" opacity="${o}"/>
      <circle cx="75" cy="32" r="3" fill="${c}" opacity="${o}"/>
      <!-- Belt (iconic 3-star line) -->
      <circle cx="38" cy="45" r="3.2" fill="${c}" opacity="${o*1.1}"/>
      <circle cx="50" cy="45" r="3.2" fill="${c}" opacity="${o*1.1}"/>
      <circle cx="62" cy="45" r="3.2" fill="${c}" opacity="${o*1.1}"/>
      <!-- Feet -->
      <circle cx="30" cy="62" r="3" fill="${c}" opacity="${o}"/>
      <circle cx="70" cy="62" r="3" fill="${c}" opacity="${o}"/>
      <!-- Sword hanging from belt -->
      <circle cx="50" cy="56" r="2.5" fill="${c}" opacity="${o*0.95}"/>
      <!-- Constellation lines -->
      <path d="M25,32 L38,45 L30,62 M75,32 L62,45 L70,62" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.60}"/>
      <path d="M38,45 L50,45 L62,45" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o*0.70}"/>
    `;
  }
  // Variant 3: Scorpio constellation with lover's message
  return `
    <!-- Scorpio arc pattern -->
    <circle cx="32" cy="40" r="3" fill="${c}" opacity="${o}"/>
    <circle cx="44" cy="32" r="3" fill="${c}" opacity="${o}"/>
    <circle cx="56" cy="32" r="3" fill="${c}" opacity="${o}"/>
    <circle cx="68" cy="40" r="3" fill="${c}" opacity="${o}"/>
    <circle cx="70" cy="52" r="3" fill="${c}" opacity="${o}"/>
    <circle cx="65" cy="62" r="3" fill="${c}" opacity="${o}"/>
    <!-- Tail curl -->
    <circle cx="58" cy="68" r="3" fill="${c}" opacity="${o}"/>
    <circle cx="50" cy="70" r="3.2" fill="${c}" opacity="${o}"/>
    <!-- Constellation lines -->
    <path d="M32,40 L44,32 L56,32 L68,40 L70,52 L65,62 L58,68 L50,70" fill="none" stroke="${c}" stroke-width="2.2" opacity="${o*0.68}"/>
    <!-- Lover's heart nearby -->
    <path d="M28,60 C27,56 29,54 31,57 C33,54 35,56 34,60 C34,62 31,64 31,64 C31,64 28,62 28,60Z" fill="white" opacity="0.68"/>
  `;
}

function renderConstellation_AccentInner(family, variant, c, cx, cy) {
  if (variant === 0) return `<path d="M${cx},${cy-6} V${cy+6} M${cx-6},${cy} H${cx+6} M${cx-4},${cy-4} L${cx+4},${cy+4} M${cx-4},${cy+4} L${cx+4},${cy-4}" stroke="${c}" stroke-width="2" opacity="0.92"/>`;
  if (variant === 1) return `<path d="M${cx-6},${cy+4} C${cx-1},${cy-5} ${cx+3},${cy-4} ${cx+7},${cy-8}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.92"/><circle cx="${cx+7}" cy="${cy-8}" r="2.4" fill="${c}" opacity="0.95"/>`;
  if (variant === 2) return `<path d="M${cx},${cy-5} V${cy+5} M${cx-5},${cy} H${cx+5}" stroke="${c}" stroke-width="2.3" opacity="0.92"/><circle cx="${cx}" cy="${cy}" r="2.8" fill="${c}" opacity="0.92"/>`;
  return `<circle cx="${cx-4}" cy="${cy+1}" r="2.8" fill="${c}" opacity="0.92"/><circle cx="${cx+1}" cy="${cy-4}" r="2.8" fill="${c}" opacity="0.88"/><circle cx="${cx+5}" cy="${cy+3}" r="2.8" fill="${c}" opacity="0.92"/><path d="M${cx-4},${cy+1} L${cx+1},${cy-4} L${cx+5},${cy+3}" fill="none" stroke="${c}" stroke-width="1.9" opacity="0.86"/>`;
}

function renderRoses_BgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
  if (variant === 0) {
    for (const x of [18, 36, 54, 72, 88]) s += `<path d="M${x},10 C${x-6},26 ${x+6},52 ${x},90" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.18}"/><path d="M${x},34 L${x-8},28 M${x},54 L${x+8},48" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.14}"/>`;
  } else if (variant === 1) {
    for (const [x, y] of [[16,20],[34,30],[60,18],[80,34],[24,56],[50,50],[74,68],[38,82]]) s += `<path d="M${x},${y+4} C${x-5},${y} ${x-2},${y-5} ${x},${y-2} C${x+2},${y-5} ${x+5},${y} ${x},${y+4}Z" fill="${c}" opacity="${o*0.18}"/>`;
  } else if (variant === 2) {
    for (const y of [18, 36, 54, 72]) s += `<rect x="8" y="${y}" width="84" height="8" rx="4" fill="${c}" opacity="${o*0.1}"/>`;
  } else if (variant === 3) {
    for (let x = 12; x <= 88; x += 16) for (let y = 12; y <= 88; y += 16) s += `<path d="M${x-6},${y+6} L${x},${y} L${x+6},${y+6} M${x},${y} V${y+12}" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.16}"/>`;
  } else {
    for (const y of [24, 48, 72]) s += `<path d="M10,${y} C30,${y-8} 60,${y+8} 90,${y}" fill="none" stroke="${c}" stroke-width="6" opacity="${o*0.05}" stroke-linecap="round"/>`;
  }
  return s;
}

function renderRoses_RingInner(family, variant, c) {
  if (variant === 0) return `<path d="M16,24 Q50,8 84,24 V76 Q50,92 16,76Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M18,24 L24,18 M30,16 L36,22 M70,16 L64,22 M82,24 L76,18 M18,76 L24,82 M82,76 L76,82" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.52"/>`;
  if (variant === 1) return `<path d="M13,18 H87 V82 H13Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/><path d="M18,18 C28,10 38,18 34,28 C42,20 50,26 50,35 C50,26 58,20 66,28 C62,18 72,10 82,18" fill="none" stroke="${c}" stroke-width="2" opacity="0.54"/><path d="M18,82 C28,90 38,82 34,72 C42,80 50,74 50,65 C50,74 58,80 66,72 C62,82 72,90 82,82" fill="none" stroke="${c}" stroke-width="2" opacity="0.54"/>`;
  return `<path d="M14,70 Q22,16 50,16 Q78,16 86,70" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.78"/><path d="M24,70 Q50,88 76,70" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.7"/><circle cx="50" cy="19" r="4" fill="${c}" opacity="0.78"/>`;
}

function renderRoses_ShapeInner(family, variant, c, o) {
  // 🌹 Roses in Full Bloom: Rose petals, romantic stems, intertwined couples
  if (variant === 0) {
    // Single full rose bloom
    return `
      <!-- Outer petals -->
      <circle cx="42" cy="35" r="5" fill="${c}" opacity="${o*0.80}"/>
      <circle cx="58" cy="35" r="5" fill="${c}" opacity="${o*0.80}"/>
      <circle cx="38" cy="48" r="5.2" fill="${c}" opacity="${o*0.80}"/>
      <circle cx="62" cy="48" r="5.2" fill="${c}" opacity="${o*0.80}"/>
      <circle cx="50" cy="28" r="5.2" fill="${c}" opacity="${o*0.85}"/>
      <!-- Middle petals -->
      <circle cx="45" cy="42" r="5.5" fill="${c}" opacity="${o*0.90}"/>
      <circle cx="55" cy="42" r="5.5" fill="${c}" opacity="${o*0.90}"/>
      <!-- Center petals (brightest) -->
      <circle cx="50" cy="40" r="6" fill="${c}" opacity="${o}"/>
      <circle cx="48" cy="48" r="4" fill="white" opacity="0.62"/>
      <!-- Stem -->
      <path d="M50,56 Q48,68 45,78" fill="none" stroke="white" stroke-width="3.2" opacity="0.62"/>
      <!-- Leaves -->
      <path d="M48,65 Q42,66 41,72" fill="none" stroke="white" stroke-width="2.5" opacity="0.58"/>
      <path d="M50,70 Q56,71 57,76" fill="none" stroke="white" stroke-width="2.5" opacity="0.58"/>
    `;
  }
  if (variant === 1) {
    // Two roses intertwined (couple roses)
    return `
      <!-- Left rose bloom -->
      <circle cx="32" cy="30" r="4.5" fill="${c}" opacity="${o*0.85}"/>
      <circle cx="40" cy="32" r="4.8" fill="${c}" opacity="${o*0.85}"/>
      <circle cx="36" cy="42" r="5" fill="${c}" opacity="${o}"/>
      <!-- Right rose bloom -->
      <circle cx="68" cy="30" r="4.5" fill="${c}" opacity="${o*0.85}"/>
      <circle cx="60" cy="32" r="4.8" fill="${c}" opacity="${o*0.85}"/>
      <circle cx="64" cy="42" r="5" fill="${c}" opacity="${o}"/>
      <!-- Center connecting rose -->
      <circle cx="50" cy="38" r="6" fill="${c}" opacity="${o*0.95}"/>
      <circle cx="50" cy="42" r="3.5" fill="white" opacity="0.65"/>
      <!-- Intertwined stems -->
      <path d="M36,48 Q40,58 42,70" fill="none" stroke="white" stroke-width="3" opacity="0.60"/>
      <path d="M64,48 Q60,58 58,70" fill="none" stroke="white" stroke-width="3" opacity="0.60"/>
      <!-- Connection point -->
      <path d="M42,70 L58,70" fill="none" stroke="white" stroke-width="2.5" opacity="0.55"/>
    `;
  }
  if (variant === 2) {
    // Rose garden - multiple small blooms with green leaves
    return `
      <!-- Left rose -->
      <circle cx="30" cy="35" r="4.2" fill="${c}" opacity="${o*0.90}"/>
      <circle cx="33" cy="28" r="4" fill="${c}" opacity="${o*0.85}"/>
      <!-- Center rose (largest) -->
      <circle cx="50" cy="28" r="5" fill="${c}" opacity="${o}"/>
      <circle cx="48" cy="35" r="5.2" fill="${c}" opacity="${o*0.90}"/>
      <circle cx="52" cy="35" r="5.2" fill="${c}" opacity="${o*0.90}"/>
      <circle cx="50" cy="42" r="4" fill="white" opacity="0.65"/>
      <!-- Right rose -->
      <circle cx="67" cy="35" r="4.2" fill="${c}" opacity="${o*0.90}"/>
      <circle cx="70" cy="28" r="4" fill="${c}" opacity="${o*0.85}"/>
      <!-- Stems and leaves -->
      <path d="M30,42 L28,55 M50,48 L50,68 M70,42 L72,55" stroke="white" stroke-width="2.8" opacity="0.58"/>
      <!-- Leaf accents -->
      <path d="M32,52 Q28,54 27,58" fill="none" stroke="white" stroke-width="2" opacity="0.52"/>
      <path d="M48,58 L45,65 M52,58 L55,65" fill="none" stroke="white" stroke-width="2" opacity="0.52"/>
    `;
  }
  // Variant 3: Rose with thorns and ribbon (classic romantic gift)
  return `
    <!-- Rose bloom (full) -->
    <circle cx="50" cy="28" r="5.5" fill="${c}" opacity="${o}"/>
    <circle cx="45" cy="35" r="5" fill="${c}" opacity="${o*0.92}"/>
    <circle cx="55" cy="35" r="5" fill="${c}" opacity="${o*0.92}"/>
    <circle cx="50" cy="40" r="4" fill="white" opacity="0.68"/>
    <!-- Stem with thorns -->
    <path d="M50,48 L50,72" stroke="white" stroke-width="3.5" opacity="0.62"/>
    <!-- Thorns -->
    <path d="M48,54 L45,55 M52,60 L55,61 M48,68 L45,69" stroke="white" stroke-width="2" opacity="0.52"/>
    <!-- Ribbon wrap around stem -->
    <path d="M48,55 Q46,60 48,65" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.85}"/>
    <path d="M52,55 Q54,60 52,65" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.85}"/>
    <!-- Ribbon bow -->
    <path d="M48,72 L50,75 L52,72" fill="${c}" opacity="${o*0.90}"/>
  `;
}

function renderRoses_AccentInner(family, variant, c, cx, cy) {
  if (variant === 0) return `<path d="M${cx},${cy+4} C${cx-5},${cy} ${cx-2},${cy-5} ${cx},${cy-2} C${cx+2},${cy-5} ${cx+5},${cy} ${cx},${cy+4}Z" fill="${c}" opacity="0.92"/>`;
  if (variant === 1) return `<path d="M${cx},${cy+4} C${cx-4},${cy+1} ${cx-2},${cy-4} ${cx},${cy-1} C${cx+2},${cy-4} ${cx+4},${cy+1} ${cx},${cy+4}Z" fill="${c}" opacity="0.90"/><path d="M${cx},${cy+4} V${cy+8}" stroke="${c}" stroke-width="1.8" opacity="0.88"/>`;
  if (variant === 2) return `<path d="M${cx-7},${cy} C${cx-3},${cy-6} ${cx+1},${cy-6} ${cx+5},${cy} C${cx+1},${cy+6} ${cx-3},${cy+6} ${cx-7},${cy}Z" fill="${c}" opacity="0.90"/><circle cx="${cx-1}" cy="${cy}" r="2.8" fill="${c}" opacity="0.95"/>`;
  return `<path d="M${cx},${cy-6} V${cy+6} M${cx},${cy-1} L${cx-5},${cy-4} M${cx},${cy+2} L${cx+5},${cy-1}" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.92"/>`;
}

function renderHandwritten_BgInner(family, variant, c, o) {
  let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
  if (variant === 0) {
    for (const y of [20, 36, 52, 68, 84]) s += `<line x1="10" y1="${y}" x2="90" y2="${y}" stroke="${c}" stroke-width="0.9" opacity="${o*0.16}"/>`;
  } else if (variant === 1) {
    for (const y of [22, 46, 70]) s += `<path d="M10,${y} q6,-8 12,0 t12,0 t12,0 t12,0 t12,0 t12,0" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.18}"/>`;
  } else if (variant === 2) {
    for (const x of [18, 42, 66]) s += `<path d="M${x},18 C${x+8},8 ${x+14},28 ${x+6},34 C${x-2},40 ${x+6},52 ${x+14},46" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.16}"/>`;
  } else if (variant === 3) {
    const hearts = [[18,20],[42,18],[70,28],[30,54],[58,48],[78,68],[46,80]];
    for (const [x, y] of hearts) s += `<path d="M${x},${y+5} C${x-6},${y} ${x-2},${y-6} ${x},${y-2} C${x+2},${y-6} ${x+6},${y} ${x},${y+5}Z" fill="${c}" opacity="${o*0.16}"/>`;
  } else {
    for (let d = -40; d <= 90; d += 18) s += `<line x1="${d}" y1="96" x2="${d+42}" y2="4" stroke="${c}" stroke-width="0.7" opacity="${o*0.1}"/>`;
  }
  return s;
}

function renderHandwritten_RingInner(family, variant, c) {
  if (variant === 0) return `<path d="M17,24 Q24,14 36,18 Q50,8 64,18 Q76,14 83,24 Q87,50 83,76 Q76,86 64,82 Q50,92 36,82 Q24,86 17,76 Q13,50 17,24Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M24,24 Q34,20 44,24 M56,24 Q66,20 76,24 M24,76 Q34,80 44,76 M56,76 Q66,80 76,76" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.48"/>`;
  if (variant === 1) return `<path d="M14,18 H86 V82 H14Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/><path d="M20,28 C28,12 42,24 36,36 C45,20 58,20 50,40 C58,20 72,12 80,28" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.56"/><path d="M20,72 C28,88 42,76 36,64 C45,80 58,80 50,60 C58,80 72,88 80,72" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.56"/>`;
  return `<path d="M18,76 Q50,94 82,76" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M24,28 Q50,10 76,28" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/><path d="M24,28 V76 M76,28 V76" fill="none" stroke="${c}" stroke-width="2" opacity="0.54"/><path d="M30,16 L24,28 L36,28" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.54"/>`;
}

function renderHandwritten_ShapeInner(family, variant, c, o) {
  if (variant === 0) return `<path d="M32,54 C38,42 47,42 50,50 C53,42 62,42 68,54 C62,70 50,75 50,75 C50,75 38,70 32,54Z" fill="none" stroke="${c}" stroke-width="5.2" opacity="${o*1.1}"/><path d="M24,60 Q34,48 42,60 M58,60 Q66,48 76,60" fill="none" stroke="${c}" stroke-width="4" opacity="${o*1.1}"/>`;
  if (variant === 1) return `<path d="M32,60 L56,36 L64,44 L40,68 Z" fill="${c}" opacity="${o}"/><path d="M56,36 L62,28 L72,38 L64,44" fill="${c}" opacity="${o*0.98}"/><path d="M32,73 Q28,76 25,71 M38,66 Q42,69 45,74" fill="none" stroke="${c}" stroke-width="3" opacity="${o*1.05}"/>`;
  if (variant === 2) return `<rect x="29" y="31" width="42" height="40" rx="4" fill="${c}" opacity="${o}"/><path d="M35,45 q6,-6 12,0 t12,0" fill="none" stroke="white" stroke-width="2.8" opacity="0.76"/><path d="M35,55 q6,-6 12,0 t12,0" fill="none" stroke="white" stroke-width="2.8" opacity="0.76"/><path d="M29,39 L71,39" stroke="${c}" stroke-width="4" opacity="${o*1.1}"/>`;
  return `<path d="M24,58 Q32,42 42,50 Q50,34 58,50 Q68,42 76,58" fill="none" stroke="${c}" stroke-width="5.2" opacity="${o*1.1}"/><path d="M30,62 q6,10 12,0 t12,0 t12,0" fill="none" stroke="${c}" stroke-width="4" opacity="${o*1.1}"/><path d="M46,38 q4,-6 8,0" fill="none" stroke="${c}" stroke-width="2.8" opacity="${o}"/>`;
}

function renderHandwritten_AccentInner(family, variant, c, cx, cy) {
  if (variant === 0) return `<circle cx="${cx-3}" cy="${cy}" r="2.4" fill="${c}" opacity="0.95"/><circle cx="${cx+2}" cy="${cy+3}" r="2" fill="${c}" opacity="0.90"/><circle cx="${cx+5}" cy="${cy-2}" r="2.2" fill="${c}" opacity="0.92"/>`;
  if (variant === 1) return `<path d="M${cx},${cy+5} C${cx-6},${cy} ${cx-3},${cy-6} ${cx},${cy-2} C${cx+3},${cy-6} ${cx+6},${cy} ${cx},${cy+5}Z" fill="${c}" opacity="0.92"/>`;
  if (variant === 2) return `<path d="M${cx-5},${cy+5} Q${cx},${cy-6} ${cx+5},${cy-2}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.92"/><circle cx="${cx+5}" cy="${cy-2}" r="2.2" fill="${c}" opacity="0.95"/>`;
  return `<path d="M${cx-4},${cy-4} Q${cx+2},${cy-8} ${cx+4},${cy-2} Q${cx+6},${cy+4} ${cx},${cy+5}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.92"/>`;
}

// ── Background Zone (full tile, 4-96 inset) ──

function renderShowTexture(d, c, o) {
  return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.26}"/>`;
}

function renderShowSticker(d, detail, c, o = 0.85, width = 5) {
  const offset = width === 5 ? '2 3' : '1 1.5';
  return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="${d}" transform="translate(${offset})" fill="#172033" stroke="#172033" stroke-width="${width}" fill-rule="evenodd"/>` +
    `<path d="${d}" fill="${c}" stroke="#fff4d6" stroke-width="${width}" paint-order="stroke" fill-rule="evenodd"/>` +
    `<path d="${detail}" fill="none" stroke="#fff4d6" stroke-width="${width === 5 ? 2.5 : 1.5}"/>` +
    `</g>`;
}

function renderShowFrame(d, c) {
  return `<g fill="none" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="${d}" transform="translate(1.5 2)" stroke="#172033" stroke-width="7"/>` +
    `<path d="${d}" stroke="#fff4d6" stroke-width="7"/>` +
    `<path d="${d}" stroke="${c}" stroke-width="3.5"/></g>`;
}

function renderDramaFrame(d, c) {
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" opacity="0.92" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function renderDramaIllustration(d, detail, c, o) {
  return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${d}" fill="${c}" fill-rule="evenodd"/>` +
    `<path d="${detail}" fill="none" stroke="#fffaf4" stroke-width="2.4"/></g>`;
}

function renderBg(attr) {
  const c = attr.color;
  const o = 0.35;
  switch (attr.pattern) {
    // ── Azulejo ──
    case 'checkerboard': {
      let rects = '';
      const s = 23;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          if ((r + col) % 2 === 0) {
            rects += `<rect x="${4 + col * s}" y="${4 + r * s}" width="${s}" height="${s}" fill="${c}" opacity="${o}"/>`;
          }
        }
      }
      return rects;
    }
    case 'diagonal':
      return `<polygon points="4,4 96,4 4,96" fill="${c}" opacity="${o}"/>` +
             `<polygon points="96,96 96,4 4,96" fill="${c}" opacity="${o * 0.35}"/>`;
    case 'hBars':
      return `<rect x="4" y="4" width="92" height="20" rx="3" fill="${c}" opacity="${o}"/>` +
             `<rect x="4" y="76" width="92" height="20" rx="3" fill="${c}" opacity="${o}"/>`;
    case 'vBars':
      return `<rect x="4" y="4" width="20" height="92" rx="3" fill="${c}" opacity="${o}"/>` +
             `<rect x="76" y="4" width="20" height="92" rx="3" fill="${c}" opacity="${o}"/>`;
    case 'solid':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o}"/>`;
    // ── Celestial (base tint fill + decorative overlay) ──
    case 'starfield': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const stars = [[15,20],[30,12],[55,25],[75,15],[88,30],[20,50],[45,45],[70,55],[85,70],[25,80],[50,75],[75,85],[40,90],[60,10],[10,65]];
      for (const [x,y] of stars) s += `<circle cx="${x}" cy="${y}" r="2" fill="${c}" opacity="${o}"/>`;
      return s;
    }
    case 'nebula':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             `<ellipse cx="35" cy="40" rx="30" ry="20" fill="${c}" opacity="${o*0.4}"/>` +
             `<ellipse cx="65" cy="60" rx="28" ry="22" fill="${c}" opacity="${o*0.3}"/>` +
             `<ellipse cx="50" cy="50" rx="20" ry="30" fill="${c}" opacity="${o*0.25}"/>`;
    case 'aurora':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             `<path d="M4,30 Q25,20 50,30 Q75,40 96,28" fill="none" stroke="${c}" stroke-width="8" opacity="${o*0.5}"/>` +
             `<path d="M4,50 Q25,40 50,50 Q75,60 96,48" fill="none" stroke="${c}" stroke-width="8" opacity="${o*0.4}"/>` +
             `<path d="M4,70 Q25,60 50,70 Q75,80 96,68" fill="none" stroke="${c}" stroke-width="8" opacity="${o*0.3}"/>`;
    case 'cosmic-dust': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const dots = [[10,10],[22,18],[35,8],[48,22],[62,12],[78,20],[90,8],[15,38],[28,45],[42,35],[58,42],[72,38],[88,48],[8,58],[25,65],[40,55],[55,68],[70,60],[85,52],[18,78],[32,88],[50,82],[65,90],[80,75],[92,85]];
      for (const [x,y] of dots) s += `<circle cx="${x}" cy="${y}" r="1.5" fill="${c}" opacity="${o*0.7}"/>`;
      return s;
    }
    case 'void':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             `<circle cx="50" cy="50" r="38" fill="${c}" opacity="${o*0.3}"/>` +
             `<circle cx="50" cy="50" r="25" fill="${c}" opacity="${o*0.2}"/>`;
    // ── Garden ──
    case 'polkadots': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) {
        s += `<circle cx="${16 + col * 23}" cy="${16 + r * 23}" r="6" fill="${c}" opacity="${o}"/>`;
      }
      return s;
    }
    case 'stripes':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` + Array.from({length:5}, (_,i) =>
        `<rect x="4" y="${8 + i*18}" width="92" height="9" rx="2" fill="${c}" opacity="${o}"/>`
      ).join('');
    case 'crosshatch':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` + `<path d="M4,4L96,96 M4,28 L72,96 M28,4 L96,72 M4,52 L48,96 M52,4 L96,48 M4,76 L24,96 M76,4 L96,24" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>` +
             `<path d="M96,4 L4,96 M96,28 L28,96 M72,4 L4,72 M96,52 L52,96 M48,4 L4,48 M96,76 L76,96 M24,4 L4,24" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>`;
    case 'petals':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` + `<ellipsecx="50" cy="30" rx="10" ry="22" fill="${c}" opacity="${o*0.5}" transform="rotate(0,50,50)"/>` +
             `<ellipse cx="50" cy="30" rx="10" ry="22" fill="${c}" opacity="${o*0.5}" transform="rotate(90,50,50)"/>` +
             `<ellipse cx="50" cy="30" rx="10" ry="22" fill="${c}" opacity="${o*0.5}" transform="rotate(45,50,50)"/>` +
             `<ellipse cx="50" cy="30" rx="10" ry="22" fill="${c}" opacity="${o*0.5}" transform="rotate(135,50,50)"/>`;
    case 'meadow': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const items = [[15,25,5],[35,15,4],[60,20,6],[80,30,3],[25,50,5],[50,45,4],[75,55,5],[15,70,4],[40,75,6],[65,80,3],[85,70,5],[30,90,4]];
      for (const [x,y,r] of items) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o*0.45}"/>`;
      return s;
    }
    // ── Deco ──
    case 'fan': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 5; i++) {
        const r = 25 + i * 15;
        s += `<path d="M50,96 m-${r},0 a${r},${r} 0 0,1 ${r*2},0" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.5}"/>`;
      }
      return s;
    }
    case 'sunray': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 9; i++) {
        const angle = -180 + i * 22.5;
        const rad = angle * Math.PI / 180;
        const x2 = 50 + Math.cos(rad) * 90;
        const y2 = 96 + Math.sin(rad) * 90;
        s += `<line x1="50" y1="96" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="2.5" opacity="${o*0.4}"/>`;
      }
      return s;
    }
    case 'chevron':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` + `<path d="M4,25L50,10 L96,25" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M4,50 L50,35 L96,50" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.7}"/>` +
             `<path d="M4,75 L50,60 L96,75" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.4}"/>`;
    case 'scales': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const x = 10 + col * 24 + (row % 2 ? 12 : 0);
          const y = 10 + row * 22;
          s += `<path d="M${x-10},${y+10} A10,10 0 0,1 ${x+10},${y+10}" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>`;
        }
      }
      return s;
    }
    case 'zigzag':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` + `<path d="M4,20L16,10 L28,20 L40,10 L52,20 L64,10 L76,20 L88,10 L96,17" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<path d="M4,50 L16,40 L28,50 L40,40 L52,50 L64,40 L76,50 L88,40 L96,47" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.7}"/>` +
             `<path d="M4,80 L16,70 L28,80 L40,70 L52,80 L64,70 L76,80 L88,70 L96,77" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.4}"/>`;
    // ── Mosaic ──
    case 'triangles': {
      let s = '';
      const sz = 23;
      for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) {
        const x = 4 + col * sz; const y = 4 + r * sz;
        s += `<polygon points="${x},${y+sz} ${x+sz/2},${y} ${x+sz},${y+sz}" fill="${c}" opacity="${(r+col)%2===0?o:o*0.3}"/>`;
      }
      return s;
    }
    case 'hexgrid': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const pts = (cx,cy,r) => Array.from({length:6},(_,i)=>{const a=i*60-30;return `${(cx+r*Math.cos(a*Math.PI/180)).toFixed(1)},${(cy+r*Math.sin(a*Math.PI/180)).toFixed(1)}`;}).join(' ');
      const positions = [[25,20],[55,20],[85,20],[10,45],[40,45],[70,45],[25,70],[55,70],[85,70]];
      for (const [x,y] of positions) s += `<polygon points="${pts(x,y,13)}" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>`;
      return s;
    }
    case 'brickwork': {
      let s = '';
      for (let r = 0; r < 5; r++) {
        const off = r % 2 ? 20 : 0;
        for (let col = -1; col < 3; col++) {
          const x = 4 + off + col * 40;
          s += `<rect x="${x}" y="${4+r*18}" width="36" height="14" rx="2" fill="${c}" opacity="${o*0.4}" stroke="${c}" stroke-width="1" stroke-opacity="${o*0.3}"/>`;
        }
      }
      return s;
    }
    case 'pinwheel':
      return `<polygon points="50,50 20,10 50,10" fill="${c}" opacity="${o*0.6}"/>` +
             `<polygon points="50,50 90,20 90,50" fill="${c}" opacity="${o*0.45}"/>` +
             `<polygon points="50,50 80,90 50,90" fill="${c}" opacity="${o*0.6}"/>` +
             `<polygon points="50,50 10,80 10,50" fill="${c}" opacity="${o*0.45}"/>`;
    case 'terrazzo': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const pieces = [[15,20,8,'c'],[40,12,6,'r'],[70,25,7,'c'],[88,45,5,'r'],[25,55,9,'c'],[55,50,6,'r'],[75,70,8,'c'],[20,85,5,'r'],[50,80,7,'c'],[85,88,6,'r']];
      for (const [x,y,r,t] of pieces) {
        if (t==='c') s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o*0.4}"/>`;
        else s += `<rect x="${x-r/2}" y="${y-r/2}" width="${r}" height="${r}" rx="1" fill="${c}" opacity="${o*0.4}" transform="rotate(${x*3},${x},${y})"/>`;
      }
      return s;
    }
    // ── Candy ──
    case 'sprinkles': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const sp = [[12,15,30],[30,25,-45],[50,10,60],[72,20,-20],[88,35,45],[18,45,-60],[42,40,15],[65,50,-35],[82,60,70],[10,70,-15],[35,75,50],[55,65,-40],[75,80,25],[90,90,-55],[25,90,40]];
      for (const [x,y,a] of sp) s += `<rect x="${x-4}" y="${y-1.5}" width="8" height="3" rx="1.5" fill="${c}" opacity="${o}" transform="rotate(${a},${x},${y})"/>`;
      return s;
    }
    case 'swirl': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 1; i <= 4; i++) {
        const r = i * 12;
        s += `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="${i*8} ${i*6}" opacity="${o*0.4}" transform="rotate(${i*30},50,50)"/>`;
      }
      return s;
    }
    case 'wafer': {
      let s = '';
      for (let r = 0; r < 5; r++) for (let col = 0; col < 5; col++) {
        s += `<rect x="${6+col*18}" y="${6+r*18}" width="14" height="14" rx="2" fill="${c}" opacity="${o*0.35}"/>`;
      }
      return s;
    }
    case 'gingham': {
      let s = '';
      const sz = 23;
      for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) {
        const op = (r+col)%2===0 ? o*0.5 : o*0.2;
        s += `<rect x="${4+col*sz}" y="${4+r*sz}" width="${sz}" height="${sz}" fill="${c}" opacity="${op}"/>`;
      }
      return s;
    }
    case 'frosted':
      return `<rect x="4" y="4" width="92" height="92" rx="8" fill="${c}" opacity="${o*0.2}"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="6" fill="${c}" opacity="${o*0.15}"/>`;
    // ── Noir ──
    case 'halftone': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let r = 0; r < 6; r++) for (let col = 0; col < 6; col++) {
        const radius = 2 + ((r + col) % 3) * 1.5;
        s += `<circle cx="${10 + col * 16}" cy="${10 + r * 16}" r="${radius}" fill="${c}" opacity="${o * 0.6}"/>`;
      }
      return s;
    }
    case 'film-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const grains = [[8,12],[22,8],[38,18],[52,6],[68,14],[82,10],[15,32],[30,28],[48,38],[62,26],[78,34],[92,28],[10,52],[25,48],[42,56],[58,44],[72,54],[88,46],[18,72],[34,68],[50,78],[66,64],[80,74],[12,88],[28,82],[46,92],[60,86],[76,90],[90,80],[40,10]];
      for (const [x,y] of grains) s += `<rect x="${x}" y="${y}" width="2" height="2" fill="${c}" opacity="${o*0.5}"/>`;
      return s;
    }
    case 'scanlines':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:10}, (_,i) =>
        `<rect x="4" y="${6 + i*9}" width="92" height="1.5" fill="${c}" opacity="${o*0.4}"/>`
      ).join('');
    case 'gradient-fade':
      return `<rect x="4" y="4" width="92" height="30" fill="${c}" opacity="${o*0.5}"/>` +
             `<rect x="4" y="34" width="92" height="20" fill="${c}" opacity="${o*0.3}"/>` +
             `<rect x="4" y="54" width="92" height="20" fill="${c}" opacity="${o*0.15}"/>` +
             `<rect x="4" y="74" width="92" height="22" fill="${c}" opacity="${o*0.05}"/>`;
    case 'ink-blot':
      return `<ellipse cx="40" cy="45" rx="25" ry="20" fill="${c}" opacity="${o*0.35}"/>` +
             `<ellipse cx="62" cy="55" rx="22" ry="18" fill="${c}" opacity="${o*0.3}"/>` +
             `<ellipse cx="50" cy="50" rx="15" ry="25" fill="${c}" opacity="${o*0.2}"/>`;
    // ── Sepia ──
    case 'parchment':
      return `<rect x="4" y="4" width="92" height="92" rx="4" fill="${c}" opacity="${o*0.3}"/>` +
             `<line x1="8" y1="20" x2="92" y2="22" stroke="${c}" stroke-width="0.5" opacity="${o*0.2}"/>` +
             `<line x1="6" y1="45" x2="94" y2="44" stroke="${c}" stroke-width="0.5" opacity="${o*0.2}"/>` +
             `<line x1="10" y1="70" x2="90" y2="71" stroke="${c}" stroke-width="0.5" opacity="${o*0.2}"/>`;
    case 'woodgrain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 7; i++) {
        const y = 8 + i * 13;
        s += `<path d="M4,${y} Q25,${y-4} 50,${y} Q75,${y+4} 96,${y}" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.35}"/>`;
      }
      return s;
    }
    case 'linen': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      for (let i = 0; i < 12; i++) {
        s += `<line x1="4" y1="${6+i*8}" x2="96" y2="${6+i*8}" stroke="${c}" stroke-width="0.8" opacity="${o*0.25}"/>`;
        s += `<line x1="${6+i*8}" y1="4" x2="${6+i*8}" y2="96" stroke="${c}" stroke-width="0.8" opacity="${o*0.15}"/>`;
      }
      return s;
    }
    case 'coffee-stain':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>` +
             `<circle cx="55"cy="50" r="30" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.25}"/>` +
             `<circle cx="55" cy="50" r="28" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.15}"/>` +
             `<ellipse cx="45" cy="55" rx="18" ry="15" fill="${c}" opacity="${o*0.1}"/>`;
    case 'aged-paper':
      return `<rect x="4" y="4" width="92" height="92" rx="4" fill="${c}" opacity="${o*0.25}"/>` +
             `<path d="M4,4 Q20,10 4,20" fill="${c}" opacity="${o*0.2}"/>` +
             `<path d="M96,96 Q80,90 96,80" fill="${c}" opacity="${o*0.2}"/>` +
             `<path d="M96,4 Q85,12 96,22" fill="${c}" opacity="${o*0.15}"/>`;
    // ── Neon ──
    case 'grid-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i <= 8; i++) {
        const p = 4 + i * 11.5;
        s += `<line x1="${p}" y1="4" x2="${p}" y2="96" stroke="${c}" stroke-width="0.8" opacity="${o*0.35}"/>`;
        s += `<line x1="4" y1="${p}" x2="96" y2="${p}" stroke="${c}" stroke-width="0.8" opacity="${o*0.35}"/>`;
      }
      return s;
    }
    case 'circuit': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const paths = [
        'M10,20 L30,20 L30,40', 'M70,15 L70,35 L90,35',
        'M15,60 L35,60 L35,80 L55,80', 'M60,55 L80,55 L80,75',
        'M20,85 L40,85 L40,65', 'M65,85 L85,85 L85,65'
      ];
      for (const d of paths) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>`;
      const dots = [[30,20],[30,40],[70,15],[70,35],[90,35],[35,60],[35,80],[55,80],[80,55],[80,75],[40,85],[40,65],[85,85],[85,65]];
      for (const [x,y] of dots) s += `<circle cx="${x}" cy="${y}" r="2" fill="${c}" opacity="${o*0.6}"/>`;
      return s;
    }
    case 'pixel-blocks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const blocks = [[8,10],[28,8],[52,14],[76,6],[88,22],[12,34],[40,30],[64,38],[84,44],[18,52],[48,56],[72,50],[8,68],[36,72],[60,66],[82,78],[24,88],[56,84],[78,92],[44,48]];
      for (const [x,y] of blocks) s += `<rect x="${x}" y="${y}" width="8" height="8" fill="${c}" opacity="${o*0.4}"/>`;
      return s;
    }
    case 'laser-beams':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` + `<line x1="4"y1="4" x2="96" y2="96" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>` +
             `<line x1="96" y1="4" x2="4" y2="96" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>` +
             `<line x1="4" y1="50" x2="96" y2="50" stroke="${c}" stroke-width="1.5" opacity="${o*0.3}"/>` +
             `<line x1="50" y1="4" x2="50" y2="96" stroke="${c}" stroke-width="1.5" opacity="${o*0.3}"/>`;
    case 'digital-rain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const cols = [10, 22, 34, 46, 58, 70, 82];
      const heights = [60, 40, 75, 30, 55, 45, 65];
      for (let i = 0; i < cols.length; i++) {
        const x = cols[i];
        for (let y = 4; y < 4 + heights[i]; y += 8) {
          s += `<rect x="${x}" y="${y}" width="5" height="5" rx="1" fill="${c}" opacity="${o * (0.2 + 0.4 * (y / 96))}"/>`;
        }
      }
      return s;
    }
    // ── Tropical ──
    case 'waves':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             `<path d="M4,20Q20,12 35,20 Q50,28 65,20 Q80,12 96,20" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.5}"/>` +
             `<path d="M4,40 Q20,32 35,40 Q50,48 65,40 Q80,32 96,40" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.45}"/>` +
             `<path d="M4,60 Q20,52 35,60 Q50,68 65,60 Q80,52 96,60" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.4}"/>` +
             `<path d="M4,80 Q20,72 35,80 Q50,88 65,80 Q80,72 96,80" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.35}"/>`;
    case 'palm-fronds': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 7; i++) {
        const angle = -70 + i * 20;
        const rad = angle * Math.PI / 180;
        const x2 = (10 + Math.cos(rad) * 85).toFixed(1);
        const y2 = (90 + Math.sin(rad) * 85).toFixed(1);
        s += `<line x1="10" y1="90" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2" opacity="${o*0.35}"/>`;
      }
      return s;
    }
    case 'sand-ripples': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      for (let i = 0; i < 6; i++) {
        const y = 12 + i * 15;
        s += `<path d="M4,${y} Q25,${y-4} 50,${y} Q75,${y+4} 96,${y}" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.35}"/>`;
      }
      return s;
    }
    case 'bamboo': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const cols = [18, 40, 62, 84];
      for (const x of cols) {
        s += `<rect x="${x-3}" y="4" width="6" height="92" rx="3" fill="${c}" opacity="${o*0.25}"/>`;
        for (let y = 20; y < 90; y += 25) {
          s += `<line x1="${x-5}" y1="${y}" x2="${x+5}" y2="${y}" stroke="${c}" stroke-width="1.5" opacity="${o*0.4}"/>`;
        }
      }
      return s;
    }
    case 'sunset-gradient':
      return `<rect x="4" y="4" width="92" height="46" fill="${c}" opacity="${o*0.25}"/>` +
             `<rect x="4" y="50" width="92" height="46" fill="${c}" opacity="${o*0.5}"/>`;

    // ── Indian ──
    case 'rangoli': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 8; i++) {
        const a = i * 45 * Math.PI / 180;
        const x2 = (50 + 42 * Math.cos(a)).toFixed(1);
        const y2 = (50 + 42 * Math.sin(a)).toFixed(1);
        s += `<line x1="50" y1="50" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.5" opacity="${o*0.4}"/>`;
      }
      s += `<circle cx="50" cy="50" r="30" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>`;
      s += `<circle cx="50" cy="50" r="18" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.35}"/>`;
      for (let i = 0; i < 8; i++) {
        const a = i * 45 * Math.PI / 180;
        const dx = (50 + 30 * Math.cos(a)).toFixed(1);
        const dy = (50 + 30 * Math.sin(a)).toFixed(1);
        s += `<circle cx="${dx}" cy="${dy}" r="3" fill="${c}" opacity="${o*0.6}"/>`;
      }
      return s;
    }
    case 'paisley': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 6; i++) {
        const x = 10 + rng() * 75, y = 10 + rng() * 75, sc = 0.6 + rng() * 0.4;
        const flip = rng() > 0.5 ? -1 : 1;
        s += `<path d="M${x},${y} C${x+10*sc*flip},${y-15*sc} ${x+18*sc*flip},${y-5*sc} ${x+8*sc*flip},${y+12*sc} C${x+2*sc*flip},${y+6*sc} ${x-2*sc*flip},${y+2*sc} ${x},${y}Z" fill="${c}" opacity="${o*0.35}"/>`;
      }
      return s;
    }
    case 'mehndi-swirls': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<path d="M20,80Q20,20 50,20 Q80,20 80,50" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.4}"/>`;
      s += `<path d="M30,85 Q30,35 50,35 Q70,35 70,55" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.3}"/>`;
      s += `<circle cx="80" cy="50" r="3" fill="${c}" opacity="${o*0.5}"/>`;
      s += `<circle cx="70" cy="55" r="2" fill="${c}" opacity="${o*0.4}"/>`;
      for (let i = 0; i < 5; i++) {
        const a = i * 72 * Math.PI / 180;
        s += `<circle cx="${(25 + 8*Math.cos(a)).toFixed(1)}" cy="${(75 + 8*Math.sin(a)).toFixed(1)}" r="2" fill="${c}" opacity="${o*0.3}"/>`;
      }
      return s;
    }
    case 'block-print': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const sz = 18;
      for (let r = 0; r < 5; r++) {
        for (let col = 0; col < 5; col++) {
          if ((r + col) % 2 === 0) {
            const x = 5 + col * sz, y = 5 + r * sz;
            s += `<rect x="${x+2}" y="${y+2}" width="${sz-4}" height="${sz-4}" fill="${c}" opacity="${o*0.25}"/>`;
            s += `<circle cx="${x+sz/2}" cy="${y+sz/2}" r="3" fill="${c}" opacity="${o*0.4}"/>`;
          }
        }
      }
      return s;
    }
    case 'jali-lattice': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          const cx = 16 + col * 24, cy = 16 + r * 24;
          s += `<circle cx="${cx}" cy="${cy}" r="8" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.35}"/>`;
        }
      }
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 3; col++) {
          const cx = 28 + col * 24, cy = 28 + r * 24;
          s += `<rect x="${cx-3}" y="${cy-3}" width="6" height="6" fill="${c}" opacity="${o*0.2}" transform="rotate(45,${cx},${cy})"/>`;
        }
      }
      return s;
    }

    // ── Bollywood ──
    case 'spotlight': {
      // Diagonal shimmer stripes instead of concentric circles (which looked like ring elements)
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.12}"/>`;
      for (let i = -60; i < 120; i += 20) {
        s += `<rect x="${i}" y="0" width="8" height="100" fill="${c}" opacity="${o*0.10}" transform="rotate(35 50 50)"/>`;
      }
      return s;
    }
    case 'sequins': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 25; i++) {
        const x = 6 + rng() * 86, y = 6 + rng() * 86, r = 2 + rng() * 4;
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" opacity="${(0.15 + rng()*0.35).toFixed(2)}"/>`;
      }
      return s;
    }
    case 'film-strip': {
      let s = '';
      s += `<rect x="4" y="4" width="14" height="92" fill="${c}" opacity="${o*0.3}"/>`;
      s += `<rect x="82" y="4" width="14" height="92" fill="${c}" opacity="${o*0.3}"/>`;
      for (let y = 8; y < 92; y += 14) {
        s += `<rect x="6" y="${y}" width="10" height="8" rx="1" fill="${c}" opacity="${o*0.15}"/>`;
        s += `<rect x="84" y="${y}" width="10" height="8" rx="1" fill="${c}" opacity="${o*0.15}"/>`;
      }
      return s;
    }
    case 'curtain-drapes': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 18;
        s += `<path d="M${x},4 Q${x+9},50 ${x},96" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o*0.3}"/>`;
      }
      return s;
    }
    case 'disco-floor': {
      let s = '';
      const sz = 18;
      const rng = mulberry32(c.charCodeAt(1));
      for (let r = 0; r < 5; r++) {
        for (let col = 0; col < 5; col++) {
          const x = 5 + col * sz, y = 5 + r * sz;
          const bright = 0.15 + rng() * 0.4;
          s += `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" fill="${c}" opacity="${bright.toFixed(2)}"/>`;
        }
      }
      return s;
    }

    // ── Arithmetic ──
    case 'graph-paper': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.85"/>`;
      for (let i = 0; i <= 9; i++) {
        const pos = 4 + i * 9.2;
        s += `<line x1="${pos.toFixed(1)}" y1="4" x2="${pos.toFixed(1)}" y2="96" stroke="#fff" stroke-width="0.5" opacity="0.2"/>`;
        s += `<line x1="4" y1="${pos.toFixed(1)}" x2="96" y2="${pos.toFixed(1)}" stroke="#fff" stroke-width="0.5" opacity="0.2"/>`;
      }
      return s;
    }
    case 'chalkboard': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.35"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 18; i++) {
        const x = 6 + rng() * 84, y = 6 + rng() * 84;
        const w = 4 + rng() * 20, a = rng() * 180;
        s += `<line x1="${x}" y1="${y}" x2="${x + w * Math.cos(a*Math.PI/180)}" y2="${y + w * Math.sin(a*Math.PI/180)}" stroke="#fff" stroke-width="1.2" opacity="${(0.08 + rng()*0.12).toFixed(2)}"/>`;
      }
      return s;
    }
    case 'notebook-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.82"/>`;
      for (let y = 14; y < 96; y += 10) {
        s += `<line x1="4" y1="${y}" x2="96" y2="${y}" stroke="#fff" stroke-width="0.8" opacity="0.2"/>`;
      }
      s += `<line x1="16" y1="4" x2="16" y2="96" stroke="#ffe0e0" stroke-width="1.2" opacity="0.35"/>`;
      return s;
    }
    case 'dot-grid': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.85"/>`;
      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 8; col++) {
          s += `<circle cx="${10 + col * 12}" cy="${10 + r * 12}" r="1.4" fill="#fff" opacity="0.3"/>`;
        }
      }
      return s;
    }
    case 'equation-scribbles': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.85"/>`;
      s += `<text x="12" y="25" font-size="14" fill="#fff" opacity="0.15" font-family="serif" font-weight="bold">+</text>`;
      s += `<text x="55" y="20" font-size="12" fill="#fff" opacity="0.12" font-family="serif" font-weight="bold">=</text>`;
      s += `<text x="30" y="55" font-size="16" fill="#fff" opacity="0.15" font-family="serif" font-weight="bold">÷</text>`;
      s += `<text x="70" y="70" font-size="13" fill="#fff" opacity="0.12" font-family="serif" font-weight="bold">×</text>`;
      s += `<text x="15" y="82" font-size="12" fill="#fff" opacity="0.1" font-family="serif" font-weight="bold">−</text>`;
      s += `<text x="75" y="35" font-size="11" fill="#fff" opacity="0.1" font-family="serif" font-weight="bold">%</text>`;
      return s;
    }

    // ── Sky ──
    case 'sky-gradient': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.3"/>`;
      s += `<rect x="4" y="4" width="92" height="30" rx="6" fill="#fff" opacity="0.12"/>`;
      s += `<rect x="4" y="66" width="92" height="30" fill="${c}" opacity="0.1"/>`;
      return s;
    }
    case 'fluffy-clouds': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.3"/>`;
      s += `<circle cx="25" cy="35" r="10" fill="#fff" opacity="0.3"/>`;
      s += `<circle cx="35" cy="30" r="12" fill="#fff" opacity="0.25"/>`;
      s += `<circle cx="45" cy="35" r="9" fill="#fff" opacity="0.3"/>`;
      s += `<circle cx="65" cy="70" r="8" fill="#fff" opacity="0.2"/>`;
      s += `<circle cx="75" cy="66" r="10" fill="#fff" opacity="0.18"/>`;
      s += `<circle cx="82" cy="70" r="7" fill="#fff" opacity="0.2"/>`;
      return s;
    }
    case 'rainbow-arc': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.6"/>`;
      const rc = ['#e53935','#ff9800','#fdd835','#4caf50','#2196f3','#7b1fa2'];
      for (let i = 0; i < 6; i++) {
        s += `<path d="M10,85 A${42-i*3},${42-i*3} 0 0,1 90,85" fill="none" stroke="${rc[i]}" stroke-width="2.5" opacity="0.5"/>`;
      }
      return s;
    }
    case 'cirrus-wisps': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.72"/>`;
      s += `<path d="M8,20 Q30,15 55,22 T95,18" fill="none" stroke="#fff" stroke-width="1.5" opacity="0.35"/>`;
      s += `<path d="M5,40 Q25,34 50,42 T92,36" fill="none" stroke="#fff" stroke-width="1" opacity="0.25"/>`;
      s += `<path d="M10,60 Q35,55 60,62 T96,57" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.3"/>`;
      s += `<path d="M8,78 Q40,72 70,80 T94,75" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.2"/>`;
      return s;
    }
    case 'sunset-glow': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.6"/>`;
      s += `<rect x="4" y="55" width="92" height="41" fill="#ff9800" opacity="0.25"/>`;
      s += `<rect x="4" y="70" width="92" height="26" fill="#e53935" opacity="0.15"/>`;
      s += `<circle cx="50" cy="75" r="18" fill="#fdd835" opacity="0.2"/>`;
      s += `<circle cx="50" cy="75" r="10" fill="#ffeb3b" opacity="0.25"/>`;
      return s;
    }

    // ── Street Food ──
    case 'checkered-tablecloth': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.3"/>`;
      for (let r = 0; r < 6; r++) for (let col = 0; col < 6; col++) {
        if ((r + col) % 2 === 0)
          s += `<rect x="${8 + col * 14}" y="${8 + r * 14}" width="13" height="13" fill="#fff" opacity="0.12"/>`;
      }
      return s;
    }
    case 'food-truck-stripe': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.7"/>`;
      for (let i = 0; i < 5; i++)
        s += `<rect x="4" y="${12 + i * 18}" width="92" height="6" rx="2" fill="#fff" opacity="0.15"/>`;
      s += `<rect x="20" y="30" width="60" height="40" rx="8" fill="#fff" opacity="0.08"/>`;
      return s;
    }
    case 'brick-wall': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.7"/>`;
      for (let r = 0; r < 7; r++) {
        const off = (r % 2) * 16;
        for (let col = 0; col < 4; col++)
          s += `<rect x="${4 + off + col * 28}" y="${6 + r * 13}" width="24" height="10" rx="1.5" fill="#fff" opacity="0.12"/>`;
      }
      return s;
    }
    case 'napkin-fold': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.7"/>`;
      s += `<path d="M4,4 L96,96" stroke="#fff" stroke-width="1" opacity="0.15"/>`;
      s += `<path d="M96,4 L4,96" stroke="#fff" stroke-width="1" opacity="0.15"/>`;
      s += `<rect x="20" y="20" width="60" height="60" rx="4" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.12"/>`;
      s += `<rect x="30" y="30" width="40" height="40" rx="3" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.1"/>`;
      return s;
    }
    case 'grease-paper': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.65"/>`;
      const spots = [[20,25],[55,15],[75,45],[30,70],[65,80],[45,50],[85,20],[15,50]];
      for (const [sx,sy] of spots)
        s += `<circle cx="${sx}" cy="${sy}" r="${3 + (sx % 3)}" fill="#fff" opacity="0.1"/>`;
      return s;
    }
    // ── Arctic ──
    case 'ice-crystals': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.3"/>`;
      const pts = [[25,30],[70,25],[50,55],[30,80],[75,75]];
      for (const [px,py] of pts) {
        for (let a = 0; a < 6; a++) {
          const ang = a * 60 * Math.PI / 180;
          s += `<line x1="${px}" y1="${py}" x2="${px + 8 * Math.cos(ang)}" y2="${py + 8 * Math.sin(ang)}" stroke="#fff" stroke-width="0.8" opacity="0.2"/>`;
        }
      }
      return s;
    }
    case 'snowfall': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.7"/>`;
      const flakes = [[15,12],[40,20],[70,10],[25,45],[55,40],[85,35],[10,70],[45,65],[75,60],[30,90],[60,85]];
      for (const [fx,fy] of flakes)
        s += `<circle cx="${fx}" cy="${fy}" r="${1 + (fx % 2)}" fill="#fff" opacity="0.25"/>`;
      return s;
    }
    case 'frozen-lake': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.7"/>`;
      s += `<ellipse cx="50" cy="55" rx="40" ry="28" fill="#fff" opacity="0.1"/>`;
      s += `<line x1="20" y1="50" x2="55" y2="42" stroke="#fff" stroke-width="0.7" opacity="0.15"/>`;
      s += `<line x1="45" y1="60" x2="80" y2="48" stroke="#fff" stroke-width="0.5" opacity="0.12"/>`;
      s += `<line x1="30" y1="65" x2="60" y2="70" stroke="#fff" stroke-width="0.6" opacity="0.1"/>`;
      return s;
    }
    case 'blizzard-wind': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.7"/>`;
      for (let i = 0; i < 6; i++)
        s += `<path d="M${5 + i * 4},${15 + i * 13} Q${40 + i * 5},${10 + i * 12} ${90 - i * 3},${18 + i * 13}" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.15"/>`;
      return s;
    }
    case 'arctic-layers': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.7"/>`;
      s += `<path d="M4,30 Q30,25 50,32 Q70,38 96,28" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.15"/>`;
      s += `<path d="M4,50 Q25,45 50,52 Q75,58 96,48" fill="none" stroke="#fff" stroke-width="1" opacity="0.12"/>`;
      s += `<path d="M4,70 Q35,64 55,72 Q80,78 96,68" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.1"/>`;
      s += `<rect x="4" y="78" width="92" height="18" rx="2" fill="#fff" opacity="0.06"/>`;
      return s;
    }

    // ── Apps ──
    case 'app-grid': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let r = 0; r < 3; r++)
        for (let col = 0; col < 3; col++)
          s += `<rect x="${18 + col * 24}" y="${18 + r * 24}" width="16" height="16" rx="4" fill="#fff" opacity="0.08"/>`;
      return s;
    }
    case 'status-bar': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<rect x="4" y="4" width="92" height="12" rx="2" fill="#fff" opacity="0.06"/>`;
      s += `<rect x="8" y="7" width="14" height="5" rx="1" fill="#fff" opacity="0.1"/>`;
      s += `<rect x="75" y="7" width="18" height="5" rx="1" fill="#fff" opacity="0.1"/>`;
      return s;
    }
    case 'home-screen': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<rect x="30" y="80" width="40" height="5" rx="2.5" fill="#fff" opacity="0.1"/>`;
      for (let i = 0; i < 4; i++)
        s += `<rect x="${20 + i * 18}" y="${35 + (i % 2) * 4}" width="12" height="12" rx="3" fill="#fff" opacity="0.07"/>`;
      return s;
    }
    case 'swipe-trail': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<path d="M20,80 Q30,40 50,50 Q70,60 80,20" fill="none" stroke="#fff" stroke-width="1.5" opacity="0.1" stroke-linecap="round"/>`;
      s += `<path d="M22,82 Q32,42 52,52 Q72,62 82,22" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.06" stroke-linecap="round"/>`;
      return s;
    }
    case 'notification-shade': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let i = 0; i < 3; i++)
        s += `<rect x="12" y="${20 + i * 22}" width="76" height="14" rx="3" fill="#fff" opacity="0.06"/>`;
      return s;
    }
    // ── Laundry ──
    case 'clothesline': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<line x1="8" y1="30" x2="92" y2="28" stroke="#fff" stroke-width="1" opacity="0.12"/>`;
      s += `<line x1="8" y1="60" x2="92" y2="58" stroke="#fff" stroke-width="1" opacity="0.1"/>`;
      for (let i = 0; i < 4; i++)
        s += `<rect x="${15 + i * 20}" y="${26 + (i % 2)}" width="8" height="14" rx="1" fill="#fff" opacity="0.06"/>`;
      return s;
    }
    case 'fabric-weave': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let i = 0; i < 10; i++) {
        s += `<line x1="${10 + i * 9}" y1="4" x2="${10 + i * 9}" y2="96" stroke="#fff" stroke-width="0.5" opacity="0.08"/>`;
        s += `<line x1="4" y1="${10 + i * 9}" x2="96" y2="${10 + i * 9}" stroke="#fff" stroke-width="0.5" opacity="0.08"/>`;
      }
      return s;
    }
    case 'tumble-dry': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<path d="M30,50 Q50,20 70,50 Q50,80 30,50Z" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.1"/>`;
      s += `<path d="M35,50 Q50,28 65,50 Q50,72 35,50Z" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.07"/>`;
      return s;
    }
    case 'soap-suds': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      const r = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 8; i++)
        s += `<ellipse cx="${15 + r() * 70}" cy="${15 + r() * 70}" rx="${3 + r() * 5}" ry="${3 + r() * 5}" fill="#fff" opacity="0.06"/>`;
      return s;
    }
    case 'laundry-basket': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let i = 0; i < 6; i++)
        s += `<path d="M10,${22 + i * 12} Q50,${18 + i * 12} 90,${22 + i * 12}" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.08"/>`;
      return s;
    }
    // ── Jeweler ──
    case 'velvet-cushion': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<rect x="10" y="10" width="80" height="80" rx="10" fill="#fff" opacity="0.04"/>`;
      s += `<path d="M10,50 Q50,40 90,50" fill="none" stroke="#fff" stroke-width="0.7" opacity="0.08"/>`;
      s += `<path d="M50,10 Q40,50 50,90" fill="none" stroke="#fff" stroke-width="0.7" opacity="0.08"/>`;
      return s;
    }
    case 'display-case': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<rect x="15" y="15" width="70" height="70" rx="2" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.1"/>`;
      s += `<line x1="15" y1="50" x2="85" y2="50" stroke="#fff" stroke-width="0.5" opacity="0.07"/>`;
      s += `<line x1="50" y1="15" x2="50" y2="85" stroke="#fff" stroke-width="0.5" opacity="0.07"/>`;
      return s;
    }
    case 'chain-links': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let i = 0; i < 5; i++)
        s += `<ellipse cx="${15 + i * 18}" cy="50" rx="8" ry="5" fill="none" stroke="#fff" stroke-width="0.7" opacity="0.1"/>`;
      return s;
    }
    case 'gem-facets': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<polygon points="50,15 75,40 65,75 35,75 25,40" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.1"/>`;
      s += `<line x1="50" y1="15" x2="35" y2="75" stroke="#fff" stroke-width="0.4" opacity="0.07"/>`;
      s += `<line x1="50" y1="15" x2="65" y2="75" stroke="#fff" stroke-width="0.4" opacity="0.07"/>`;
      s += `<line x1="25" y1="40" x2="75" y2="40" stroke="#fff" stroke-width="0.4" opacity="0.07"/>`;
      return s;
    }
    case 'jewel-box': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<rect x="20" y="30" width="60" height="40" rx="3" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.1"/>`;
      s += `<line x1="20" y1="42" x2="80" y2="42" stroke="#fff" stroke-width="0.6" opacity="0.08"/>`;
      s += `<path d="M44,42 L50,30 L56,42" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.08"/>`;
      return s;
    }
    // ── Royal Court ──
    case 'royal-damask': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let r = 0; r < 3; r++)
        for (let col = 0; col < 3; col++) {
          const x = 18 + col * 28, y = 18 + r * 28;
          s += `<path d="M${x},${y-6} Q${x+6},${y} ${x},${y+6} Q${x-6},${y} ${x},${y-6}Z" fill="#fff" opacity="0.06"/>`;
        }
      return s;
    }
    case 'throne-room': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<rect x="35" y="45" width="30" height="45" rx="2" fill="#fff" opacity="0.05"/>`;
      s += `<path d="M35,45 Q50,30 65,45" fill="#fff" opacity="0.06"/>`;
      s += `<line x1="4" y1="90" x2="96" y2="90" stroke="#fff" stroke-width="1" opacity="0.08"/>`;
      return s;
    }
    case 'castle-stone': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let r = 0; r < 4; r++)
        for (let col = 0; col < 3; col++) {
          const off = r % 2 === 0 ? 0 : 15;
          s += `<rect x="${8 + col * 30 + off}" y="${10 + r * 20}" width="26" height="16" rx="1" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.08"/>`;
        }
      return s;
    }
    case 'tapestry-weave': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      for (let i = 0; i < 8; i++) {
        s += `<line x1="${12 + i * 11}" y1="4" x2="${12 + i * 11}" y2="96" stroke="#fff" stroke-width="0.4" opacity="0.08"/>`;
        s += `<line x1="4" y1="${12 + i * 11}" x2="96" y2="${12 + i * 11}" stroke="#fff" stroke-width="0.4" opacity="0.08"/>`;
      }
      return s;
    }
    case 'herald-banner': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="0.22"/>`;
      s += `<rect x="30" y="10" width="40" height="60" rx="1" fill="#fff" opacity="0.05"/>`;
      s += `<polygon points="30,70 50,80 70,70" fill="#fff" opacity="0.05"/>`;
      s += `<line x1="50" y1="4" x2="50" y2="10" stroke="#fff" stroke-width="1.2" opacity="0.1"/>`;
      return s;
    }

    // ── Origami ──
    case 'washi-texture': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 8; i++) s += `<line x1="${4+i*12}" y1="4" x2="${4+i*12}" y2="96" stroke="#fff" stroke-width="0.3" opacity="0.15"/>`;
      for (let i = 0; i < 8; i++) s += `<line x1="4" y1="${4+i*12}" x2="96" y2="${4+i*12}" stroke="#fff" stroke-width="0.3" opacity="0.1"/>`;
      return s;
    }
    case 'fold-grid': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<line x1="4" y1="50" x2="96" y2="50" stroke="#fff" stroke-width="0.6" opacity="0.15" stroke-dasharray="4,3"/>`;
      s += `<line x1="50" y1="4" x2="50" y2="96" stroke="#fff" stroke-width="0.6" opacity="0.15" stroke-dasharray="4,3"/>`;
      s += `<line x1="4" y1="4" x2="96" y2="96" stroke="#fff" stroke-width="0.4" opacity="0.1" stroke-dasharray="3,4"/>`;
      s += `<line x1="96" y1="4" x2="4" y2="96" stroke="#fff" stroke-width="0.4" opacity="0.1" stroke-dasharray="3,4"/>`;
      return s;
    }
    case 'paper-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const rng = mulberry32(42);
      for (let i = 0; i < 20; i++) {
        const x = 8 + rng() * 84, y = 8 + rng() * 84;
        s += `<line x1="${x}" y1="${y}" x2="${x + rng()*6 - 3}" y2="${y + rng()*2}" stroke="#fff" stroke-width="0.3" opacity="0.1"/>`;
      }
      return s;
    }
    case 'crease-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<line x1="25" y1="4" x2="25" y2="96" stroke="#fff" stroke-width="0.5" opacity="0.12"/>`;
      s += `<line x1="75" y1="4" x2="75" y2="96" stroke="#fff" stroke-width="0.5" opacity="0.12"/>`;
      s += `<line x1="4" y1="33" x2="96" y2="33" stroke="#fff" stroke-width="0.5" opacity="0.12"/>`;
      s += `<line x1="4" y1="66" x2="96" y2="66" stroke="#fff" stroke-width="0.5" opacity="0.12"/>`;
      return s;
    }
    case 'tatami': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 2; col++) {
          const x = 8 + col * 44, y = 8 + r * 22;
          const horiz = (r + col) % 2 === 0;
          if (horiz) {
            s += `<rect x="${x}" y="${y}" width="40" height="18" rx="1" fill="none" stroke="#fff" stroke-width="0.4" opacity="0.12"/>`;
          } else {
            s += `<rect x="${x}" y="${y}" width="40" height="18" rx="1" fill="none" stroke="#fff" stroke-width="0.4" opacity="0.12"/>`;
          }
        }
      }
      return s;
    }

    // ── Apothecary ──
    case 'stone-shelf': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      s += `<line x1="4" y1="35" x2="96" y2="35" stroke="#fff" stroke-width="1" opacity="0.1"/>`;
      s += `<line x1="4" y1="65" x2="96" y2="65" stroke="#fff" stroke-width="1" opacity="0.1"/>`;
      s += `<rect x="4" y="34" width="92" height="3" fill="#fff" opacity="0.05"/>`;
      s += `<rect x="4" y="64" width="92" height="3" fill="#fff" opacity="0.05"/>`;
      return s;
    }
    case 'herb-wall': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const rng = mulberry32(77);
      for (let i = 0; i < 12; i++) {
        const x = 10 + rng() * 80, y = 10 + rng() * 80, l = 4 + rng() * 6;
        s += `<line x1="${x}" y1="${y}" x2="${x + l * 0.5}" y2="${y - l}" stroke="#fff" stroke-width="0.5" opacity="0.1"/>`;
      }
      return s;
    }
    case 'alchemy-symbols': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<polygon points="50,20 58,34 42,34" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.1"/>`;
      s += `<polygon points="30,65 38,79 22,79" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.1" transform="rotate(180,30,72)"/>`;
      s += `<circle cx="70" cy="72" r="7" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.1"/>`;
      return s;
    }
    case 'cobweb': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      s += `<path d="M4,4 Q50,30 96,4" fill="none" stroke="#fff" stroke-width="0.3" opacity="0.1"/>`;
      s += `<path d="M4,4 Q30,50 4,96" fill="none" stroke="#fff" stroke-width="0.3" opacity="0.1"/>`;
      s += `<line x1="4" y1="4" x2="40" y2="40" stroke="#fff" stroke-width="0.3" opacity="0.08"/>`;
      return s;
    }
    case 'apothecary-jars': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<rect x="20" y="60" width="14" height="20" rx="3" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.1"/>`;
      s += `<rect x="23" y="57" width="8" height="4" rx="1" fill="none" stroke="#fff" stroke-width="0.4" opacity="0.1"/>`;
      s += `<rect x="60" y="60" width="18" height="22" rx="5" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.1"/>`;
      s += `<rect x="64" y="57" width="10" height="4" rx="1" fill="none" stroke="#fff" stroke-width="0.4" opacity="0.1"/>`;
      return s;
    }

    // ── Circus ──
    case 'big-top-stripes': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 5; i++) {
        s += `<rect x="${4 + i * 20}" y="4" width="10" height="92" fill="#fff" opacity="0.08"/>`;
      }
      return s;
    }
    case 'circus-banner': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<path d="M4,20 Q15,28 26,20 Q37,12 48,20 Q59,28 70,20 Q81,12 96,20" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.12"/>`;
      s += `<path d="M4,80 Q15,88 26,80 Q37,72 48,80 Q59,88 70,80 Q81,72 96,80" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.12"/>`;
      return s;
    }
    case 'sawdust': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      const rng = mulberry32(99);
      for (let i = 0; i < 25; i++) {
        const x = 8 + rng() * 84, y = 8 + rng() * 84;
        s += `<circle cx="${x}" cy="${y}" r="${0.5 + rng() * 1}" fill="#fff" opacity="0.08"/>`;
      }
      return s;
    }
    case 'tent-canvas': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<line x1="50" y1="4" x2="4" y2="96" stroke="#fff" stroke-width="0.4" opacity="0.1"/>`;
      s += `<line x1="50" y1="4" x2="96" y2="96" stroke="#fff" stroke-width="0.4" opacity="0.1"/>`;
      s += `<line x1="50" y1="4" x2="50" y2="96" stroke="#fff" stroke-width="0.3" opacity="0.08"/>`;
      return s;
    }
    case 'ticket-stub': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<line x1="65" y1="4" x2="65" y2="96" stroke="#fff" stroke-width="0.6" opacity="0.1" stroke-dasharray="3,3"/>`;
      s += `<rect x="10" y="25" width="50" height="50" rx="3" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.08"/>`;
      return s;
    }

    // ── Luau ──
    case 'luau-palms': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 6; i++) {
        s += `<line x1="${5+i*18}" y1="4" x2="${5+i*18+15}" y2="96" stroke="${c}" stroke-width="0.7" opacity="${o*0.35}"/>`;
        s += `<line x1="${12+i*18}" y1="96" x2="${12+i*18-10}" y2="4" stroke="${c}" stroke-width="0.4" opacity="${o*0.2}"/>`;
      }
      return s;
    }
    case 'tiki-torch': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<line x1="50" y1="96" x2="50" y2="30" stroke="${c}" stroke-width="1.2" opacity="${o*0.3}"/>`;
      s += `<path d="M44,30 Q50,15 56,30" fill="${c}" opacity="${o*0.35}"/>`;
      s += `<path d="M46,25 Q50,12 54,25" fill="${c}" opacity="${o*0.2}"/>`;
      return s;
    }
    case 'ocean-waves': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 20; y < 95; y += 18) {
        s += `<path d="M4,${y} Q20,${y-8} 35,${y} Q50,${y+8} 65,${y} Q80,${y-8} 96,${y}" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.3}"/>`;
      }
      return s;
    }
    case 'bamboo-fence': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 15; x < 90; x += 20) {
        s += `<line x1="${x}" y1="4" x2="${x}" y2="96" stroke="${c}" stroke-width="1.5" opacity="${o*0.25}"/>`;
        s += `<line x1="${x-1}" y1="${35+x%7}" x2="${x+1}" y2="${35+x%7}" stroke="${c}" stroke-width="2" opacity="${o*0.15}"/>`;
      }
      s += `<line x1="4" y1="35" x2="96" y2="35" stroke="${c}" stroke-width="0.8" opacity="${o*0.2}"/>`;
      s += `<line x1="4" y1="65" x2="96" y2="65" stroke="${c}" stroke-width="0.8" opacity="${o*0.2}"/>`;
      return s;
    }
    case 'lei-garland': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<path d="M4,50 Q25,38 50,50 Q75,62 96,50" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.3}"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let t = 0; t < 8; t++) {
        const x = 10 + t * 11;
        const y = 50 + Math.sin(t * 0.8) * 10;
        s += `<circle cx="${x}" cy="${y}" r="${1.5+rng()*1}" fill="${c}" opacity="${o*0.35}"/>`;
      }
      return s;
    }

    // ── Skyline ──
    case 'skyline-gradient': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 10) {
        const p = (y - 14) / 72;
        s += `<line x1="10" y1="${y}" x2="90" y2="${y}" stroke="${c}" stroke-width="1.2" opacity="${0.12 + p * 0.16}" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'skyline-haze': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 18; i++) {
        const x = 12 + rng() * 62;
        const y = 20 + rng() * 52;
        const w = 8 + rng() * 14;
        s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + w).toFixed(1)}" y2="${(y + rng() * 1.5 - 0.75).toFixed(1)}" stroke="${c}" stroke-width="1.4" opacity="${0.12 + rng() * 0.1}" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'skyline-reflection': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 18; x <= 82; x += 10) {
        const sway = ((x / 10) % 2) ? 2 : -2;
        s += `<path d="M${x},32 Q${x + sway},50 ${x},68 Q${x - sway},80 ${x},90" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.16" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'skyline-clouds': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const y of [26, 46, 66]) {
        s += `<path d="M10,${y} Q22,${y-5} 34,${y} Q46,${y+5} 58,${y} Q70,${y-5} 82,${y} Q88,${y+2} 90,${y}" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.14" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'skyline-rays': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 10; x <= 90; x += 10) {
        s += `<line x1="50" y1="10" x2="${x}" y2="90" stroke="${c}" stroke-width="1.1" opacity="0.12" stroke-linecap="round"/>`;
      }
      return s;
    }

    // ── Dusk ──
    case 'dusk-horizon': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<line x1="10" y1="68" x2="90" y2="68" stroke="${c}" stroke-width="1.8" opacity="0.18" stroke-linecap="round"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 8; i++) {
        const x = 14 + i * 9 + rng() * 4;
        const y = 28 + rng() * 24;
        s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + 6 + rng() * 6).toFixed(1)}" y2="${(y + rng() * 1.2).toFixed(1)}" stroke="${c}" stroke-width="1.2" opacity="0.12" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'dusk-mist': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 20; i++) {
        const x = 12 + rng() * 68;
        const y = 18 + rng() * 60;
        const w = 5 + rng() * 10;
        s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + w).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}" stroke-width="1.1" opacity="${0.1 + rng() * 0.08}" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'dusk-streaks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 7; i++) {
        const x1 = 8 + i * 11;
        const y1 = 24 + i * 5;
        s += `<line x1="${x1}" y1="${y1}" x2="${x1 + 28}" y2="${y1 - 10}" stroke="${c}" stroke-width="1.2" opacity="0.14" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'dusk-haze': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const y of [24, 38, 52, 66]) {
        s += `<line x1="12" y1="${y}" x2="88" y2="${y}" stroke="${c}" stroke-width="6" opacity="0.06" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'dusk-glow': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 16; x <= 84; x += 8) {
        s += `<line x1="50" y1="90" x2="${x}" y2="26" stroke="${c}" stroke-width="1.1" opacity="0.12" stroke-linecap="round"/>`;
      }
      return s;
    }

    // ── Medina ──
    case 'medina-mosaic': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 16; x <= 84; x += 12) {
        s += `<line x1="${x}" y1="12" x2="${x}" y2="88" stroke="${c}" stroke-width="1" opacity="0.12"/>`;
      }
      for (let y = 16; y <= 84; y += 12) {
        s += `<line x1="12" y1="${y}" x2="88" y2="${y}" stroke="${c}" stroke-width="1" opacity="0.12"/>`;
      }
      return s;
    }
    case 'medina-lattice': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = -24; i <= 48; i += 12) {
        s += `<line x1="${12 + i}" y1="12" x2="${52 + i}" y2="88" stroke="${c}" stroke-width="1.1" opacity="0.12"/>`;
        s += `<line x1="${88 - i}" y1="12" x2="${48 - i}" y2="88" stroke="${c}" stroke-width="1.1" opacity="0.12"/>`;
      }
      return s;
    }
    case 'medina-archway': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      s += `<path d="M24,44 L24,30 Q50,10 76,30 L76,44" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.16" stroke-linecap="round"/>`;
      s += `<path d="M32,44 L32,34 Q50,20 68,34 L68,44" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.12" stroke-linecap="round"/>`;
      return s;
    }
    case 'medina-plaster': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 16; i++) {
        const x = 14 + rng() * 68;
        const y = 16 + rng() * 64;
        s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + 4 + rng() * 4).toFixed(1)}" y2="${(y + rng() * 3 - 1.5).toFixed(1)}" stroke="${c}" stroke-width="1.1" opacity="${0.1 + rng() * 0.08}" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'medina-tile': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 20; x <= 80; x += 15) {
        for (let y = 20; y <= 80; y += 15) {
          s += `<line x1="${x-3}" y1="${y}" x2="${x+3}" y2="${y}" stroke="${c}" stroke-width="1.1" opacity="0.14" stroke-linecap="round"/>`;
          s += `<line x1="${x}" y1="${y-3}" x2="${x}" y2="${y+3}" stroke="${c}" stroke-width="1.1" opacity="0.14" stroke-linecap="round"/>`;
        }
      }
      return s;
    }

    // ── Volt ──
    case 'volt-circuit': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      const traces = [
        'M12,18 L34,18 L34,34 L58,34',
        'M68,14 L68,30 L88,30',
        'M16,52 L28,52 L28,70 L48,70',
        'M56,52 L56,80 L84,80',
        'M20,88 L20,62 L40,62',
        'M74,44 L90,44 L90,62'
      ];
      for (const d of traces) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2" opacity="0.16" stroke-linecap="round" stroke-linejoin="round"/>`;
      for (const [x, y] of [[34,18],[34,34],[58,34],[68,14],[68,30],[88,30],[28,52],[28,70],[48,70],[56,52],[56,80],[84,80],[20,62],[40,62],[90,44],[90,62]]) {
        s += `<rect x="${x-1.5}" y="${y-1.5}" width="3" height="3" fill="${c}" opacity="0.2"/>`;
      }
      return s;
    }
    case 'volt-pulse': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (const y of [24, 50, 76]) {
        s += `<path d="M8,${y} L22,${y} L30,${y-8} L38,${y+10} L48,${y-14} L60,${y+8} L70,${y} L92,${y}" fill="none" stroke="${c}" stroke-width="2" opacity="0.16" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      return s;
    }
    case 'volt-grid': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (let x = 16; x <= 84; x += 17) {
        for (let y = 16; y <= 84; y += 17) {
          s += `<rect x="${x-2}" y="${y-2}" width="4" height="4" fill="${c}" opacity="0.16"/>`;
        }
      }
      return s;
    }
    case 'volt-static': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      const dashes = [[14,14],[30,22],[48,12],[68,20],[84,14],[20,40],[40,34],[58,46],[78,38],[14,62],[34,56],[52,68],[72,62],[24,84],[46,80],[68,88],[86,78]];
      for (const [x, y] of dashes) s += `<line x1="${x-3}" y1="${y-3}" x2="${x+3}" y2="${y+3}" stroke="${c}" stroke-width="1.8" opacity="0.15" stroke-linecap="round"/>`;
      return s;
    }
    case 'volt-surge': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.19}"/>`;
      for (const d of ['M8,18 L24,10 L18,26 L36,20 L30,38 L50,30','M28,58 L46,50 L38,68 L58,62 L48,82 L70,74','M52,22 L70,14 L62,34 L82,28 L74,46 L92,38']) {
        s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2" opacity="0.15" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      return s;
    }

    // ── Glacier ──
    case 'glacier-cracks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      const cracks = [
        'M18,10 L28,28 L22,46 L34,64 L28,88',
        'M54,6 L46,24 L58,44 L48,66 L60,92',
        'M84,14 L70,30 L76,48 L64,70',
        'M22,46 L10,54',
        'M58,44 L74,38',
        'M48,66 L34,76',
        'M76,48 L90,56'
      ];
      for (const d of cracks) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.15" stroke-linecap="round" stroke-linejoin="round"/>`;
      return s;
    }
    case 'glacier-layers': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      for (const y of [20, 34, 48, 64, 80]) {
        s += `<path d="M4,${y} Q22,${y-5} 40,${y} Q58,${y+5} 76,${y} Q88,${y-4} 96,${y}" fill="none" stroke="${c}" stroke-width="2" opacity="0.14" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'glacier-facets': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (const pts of ['8,18 30,8 24,34','30,8 54,14 24,34','54,14 82,10 70,36','18,44 42,32 36,58','42,32 70,36 56,60','12,74 34,60 30,88','34,60 56,60 44,90','56,60 84,66 72,90']) {
        s += `<polygon points="${pts}" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.14" stroke-linejoin="round"/>`;
      }
      return s;
    }
    case 'glacier-drift': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (const y of [18, 34, 50, 66, 82]) {
        s += `<path d="M8,${y} C24,${y-8} 42,${y-6} 60,${y} C76,${y+6} 86,${y+4} 92,${y-2}" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.13" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'glacier-shimmer': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (const [x, y] of [[18,16],[40,12],[70,18],[84,34],[24,40],[52,32],[72,54],[14,68],[38,76],[60,70],[82,82]]) {
        s += `<polygon points="${x},${y-4} ${x+4},${y} ${x},${y+4} ${x-4},${y}" fill="${c}" opacity="0.14"/>`;
      }
      return s;
    }

    // ── Hanami ──
    case 'hanami-petals': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.17}"/>`;
      for (const [x, y, sc] of [[18,18,0.8],[46,16,0.9],[76,24,0.75],[28,48,0.85],[58,42,0.8],[82,62,0.9],[22,78,0.75],[52,76,0.85]]) {
        s += `<path d="M${x},${y-5*sc} C${x+2*sc},${y-7*sc} ${x+5*sc},${y-5*sc} ${x+4*sc},${y-1*sc} C${x+7*sc},${y} ${x+6*sc},${y+3*sc} ${x+2*sc},${y+3*sc} C${x+1*sc},${y+6*sc} ${x-1*sc},${y+6*sc} ${x-2*sc},${y+3*sc} C${x-6*sc},${y+3*sc} ${x-7*sc},${y} ${x-4*sc},${y-1*sc} C${x-5*sc},${y-5*sc} ${x-2*sc},${y-7*sc} ${x},${y-5*sc} Z" fill="${c}" opacity="0.13"/>`;
      }
      return s;
    }
    case 'hanami-branches': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      s += `<path d="M10,82 Q28,64 42,56 Q62,44 90,24" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.14" stroke-linecap="round"/>`;
      s += `<path d="M30,66 Q24,56 18,48" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.12" stroke-linecap="round"/>`;
      s += `<path d="M48,52 Q42,42 36,34" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.12" stroke-linecap="round"/>`;
      s += `<path d="M66,40 Q60,30 54,22" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.12" stroke-linecap="round"/>`;
      s += `<path d="M74,34 Q82,28 88,18" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.12" stroke-linecap="round"/>`;
      return s;
    }
    case 'hanami-ripple': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>`;
      for (const inset of [12, 24, 36]) {
        const size = 100 - inset * 2;
        s += `<rect x="${inset}" y="${inset}" width="${size}" height="${size}" rx="${12 - inset / 6}" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.14"/>`;
      }
      return s;
    }
    case 'hanami-breeze': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>`;
      for (const y of [20, 36, 54, 72]) {
        s += `<path d="M8,${y} Q24,${y-6} 40,${y} T72,${y} T92,${y-4}" fill="none" stroke="${c}" stroke-width="1.7" opacity="0.13" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'hanami-canopy': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.15}"/>`;
      for (const d of ['M10,30 Q18,12 34,20 Q46,8 58,22 Q74,10 90,28 L90,40 Q74,30 58,38 Q44,26 30,40 Q18,30 10,38 Z','M14,58 Q24,42 40,50 Q52,38 66,54 Q78,44 88,58 L88,68 Q74,60 62,66 Q48,56 34,68 Q22,58 14,66 Z']) {
        s += `<path d="${d}" fill="${c}" opacity="0.12"/>`;
      }
      return s;
    }

    // ── London ──
    case 'lon-brick': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 6; r++) {
        const y = 6 + r * 15, off = (r % 2) * 15;
        for (let x = -15 + off; x < 96; x += 30) s += `<rect x="${x+2}" y="${y}" width="26" height="12" rx="1" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o*1.1}"/>`;
      }
      return s;
    }
    case 'lon-fog':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>` +
             `<path d="M4,30 Q30,22 50,30 Q72,38 96,30" fill="none" stroke="${c}" stroke-width="7" opacity="${o*0.4}"/>` +
             `<path d="M4,52 Q28,44 50,52 Q74,60 96,52" fill="none" stroke="${c}" stroke-width="8" opacity="${o*0.3}"/>` +
             `<path d="M4,74 Q30,66 50,74 Q72,82 96,74" fill="none" stroke="${c}" stroke-width="7" opacity="${o*0.35}"/>`;
    case 'lon-tubemap':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>` +
             `<path d="M10,20 L40,20 L60,40 L90,40" fill="none" stroke="${c}" stroke-width="3" opacity="${o*1.1}" stroke-linecap="round"/>` +
             `<path d="M10,80 L35,80 L55,60 L90,60" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.9}" stroke-linecap="round"/>` +
             `<path d="M20,10 L20,90" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.8}" stroke-linecap="round"/>` +
             `<path d="M75,10 L75,90" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.8}" stroke-linecap="round"/>`;
    case 'lon-rain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let x = 10; x < 96; x += 12) s += `<line x1="${x}" y1="8" x2="${x-8}" y2="92" stroke="${c}" stroke-width="1.2" opacity="${o*0.7}"/>`;
      return s;
    }
    case 'lon-unionweave':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>` +
             `<line x1="4" y1="4" x2="96" y2="96" stroke="${c}" stroke-width="6" opacity="${o*0.5}"/>` +
             `<line x1="96" y1="4" x2="4" y2="96" stroke="${c}" stroke-width="6" opacity="${o*0.5}"/>` +
             `<line x1="50" y1="4" x2="50" y2="96" stroke="${c}" stroke-width="8" opacity="${o*0.4}"/>` +
             `<line x1="4" y1="50" x2="96" y2="50" stroke="${c}" stroke-width="8" opacity="${o*0.4}"/>`;

    // ── Tokyo ──
    case 'tok-seigaiha': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let ry = 0; ry < 4; ry++) {
        for (let rx = 0; rx < 5; rx++) {
          const cx0 = 6 + rx * 22 + (ry % 2) * 11, cy0 = 12 + ry * 24;
          s += `<path d="M${cx0-11},${cy0} A11,11 0 0 1 ${cx0+11},${cy0}" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o*0.9}"/>` +
               `<path d="M${cx0-7},${cy0} A7,7 0 0 1 ${cx0+7},${cy0}" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.7}"/>`;
        }
      }
      return s;
    }
    case 'tok-ricepaper': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let gx = 0; gx < 5; gx++) s += `<line x1="${12+gx*19}" y1="4" x2="${12+gx*19}" y2="96" stroke="${c}" stroke-width="0.8" opacity="${o*0.5}"/>`;
      for (let gy = 0; gy < 5; gy++) s += `<line x1="4" y1="${12+gy*19}" x2="96" y2="${12+gy*19}" stroke="${c}" stroke-width="0.8" opacity="${o*0.5}"/>`;
      return s;
    }
    case 'tok-neon': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      const xs = [16, 34, 52, 70, 88];
      for (let n2 = 0; n2 < xs.length; n2++) {
        const h = 30 + (n2 % 3) * 18;
        s += `<rect x="${xs[n2]-3}" y="${10 + (n2%2)*14}" width="6" height="${h}" rx="2" fill="${c}" opacity="${o*(0.5+0.12*(n2%3))}"/>`;
      }
      return s;
    }
    case 'tok-asanoha': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let ax = 0; ax < 4; ax++) {
        for (let ay = 0; ay < 4; ay++) {
          const px = 16 + ax * 24, py = 16 + ay * 24;
          s += `<path d="M${px},${py-10} L${px},${py+10} M${px-9},${py-5} L${px+9},${py+5} M${px+9},${py-5} L${px-9},${py+5}" stroke="${c}" stroke-width="1" opacity="${o*0.6}"/>`;
        }
      }
      return s;
    }
    case 'tok-skyline': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      const hs = [30, 50, 40, 62, 36, 54, 44];
      for (let b = 0; b < hs.length; b++) s += `<rect x="${6 + b*13}" y="${96 - hs[b]}" width="11" height="${hs[b]}" fill="${c}" opacity="${o*0.55}"/>`;
      return s;
    }

    // ── Paris ──
    case 'par-ironlattice': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let d = -80; d < 96; d += 18) {
        s += `<line x1="${d}" y1="4" x2="${d+92}" y2="96" stroke="${c}" stroke-width="1.2" opacity="${o*0.6}"/>` +
             `<line x1="${d}" y1="96" x2="${d+92}" y2="4" stroke="${c}" stroke-width="1.2" opacity="${o*0.6}"/>`;
      }
      return s;
    }
    case 'par-awning': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (let x = 4; x < 96; x += 16) s += `<rect x="${x}" y="4" width="8" height="30" fill="${c}" opacity="${o*0.6}"/>`;
      s += `<path d="M4,34 q8,10 16,0 t16,0 t16,0 t16,0 t16,0" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.7}"/>`;
      return s;
    }
    case 'par-cobbles': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 6; r++) {
        for (let cbx = 0; cbx < 6; cbx++) {
          const px = 8 + cbx*15 + (r%2)*7;
          s += `<rect x="${px}" y="${8 + r*14}" width="11" height="9" rx="4" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.7}"/>`;
        }
      }
      return s;
    }
    case 'par-bokeh': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      const bk = [[20,24,8],[46,16,5],[70,30,10],[30,60,6],[58,54,9],[80,68,6],[24,82,7],[60,84,5]];
      for (const [x,y,r] of bk) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o*0.55}"/>`;
      return s;
    }
    case 'par-script': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 5; r++) {
        const y = 16 + r*17;
        s += `<path d="M8,${y} q6,-6 12,0 t12,0 t12,0 t12,0 t12,0 t12,0" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.6}"/>`;
      }
      return s;
    }

    // ── New York ──
    case 'ny-brick': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 6; r++) {
        const y = 6 + r*15, off = (r%2)*15;
        for (let x = -15+off; x < 96; x += 30) s += `<rect x="${x+2}" y="${y}" width="26" height="12" rx="1" fill="${c}" opacity="${o*0.5}"/>`;
      }
      return s;
    }
    case 'ny-checkercab': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 8; col++) {
          if ((row+col)%2===0) s += `<rect x="${4+col*11.5}" y="${40+row*11}" width="11.5" height="11" fill="${c}" opacity="${o*0.6}"/>`;
        }
      }
      return s;
    }
    case 'ny-subwaytiles': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (let r = 0; r < 5; r++) {
        const off = (r%2)*11;
        for (let x = -11+off; x < 96; x += 22) s += `<rect x="${x+5}" y="${8+r*17}" width="20" height="14" rx="2" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o*0.7}"/>`;
      }
      return s;
    }
    case 'ny-avenues':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>` +
             `<line x1="28" y1="4" x2="28" y2="96" stroke="${c}" stroke-width="3" opacity="${o*0.6}"/>` +
             `<line x1="50" y1="4" x2="50" y2="96" stroke="${c}" stroke-width="4" opacity="${o*0.6}"/>` +
             `<line x1="72" y1="4" x2="72" y2="96" stroke="${c}" stroke-width="3" opacity="${o*0.6}"/>` +
             `<line x1="4" y1="34" x2="96" y2="34" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>` +
             `<line x1="4" y1="66" x2="96" y2="66" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>`;
    case 'ny-halftone': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (let r = 0; r < 6; r++) {
        for (let col = 0; col < 6; col++) {
          const sz = 2 + ((r+col)%3);
          s += `<rect x="${(12+col*15 - sz/2).toFixed(1)}" y="${(12+r*15 - sz/2).toFixed(1)}" width="${sz}" height="${sz}" rx="1" fill="${c}" opacity="${o*0.7}"/>`;
        }
      }
      return s;
    }

    // ── Amsterdam ──
    case 'ams-canalripples': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 6; r++) {
        const y = 14 + r*14;
        s += `<path d="M4,${y} q11,-5 22,0 t22,0 t22,0 t22,0" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o*0.6}"/>`;
      }
      return s;
    }
    case 'ams-rowhouses': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      const hs = [40, 52, 46, 58, 44, 50];
      for (let b = 0; b < hs.length; b++) {
        const x = 6 + b*15;
        s += `<rect x="${x}" y="${96-hs[b]}" width="13" height="${hs[b]}" fill="${c}" opacity="${o*0.5}"/>` +
             `<polygon points="${x},${96-hs[b]} ${x+6.5},${96-hs[b]-8} ${x+13},${96-hs[b]}" fill="${c}" opacity="${o*0.6}"/>`;
      }
      return s;
    }
    case 'ams-gableskyline': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let b = 0; b < 4; b++) {
        const x = 8 + b*22;
        s += `<path d="M${x},96 L${x},50 L${x+4},50 L${x+4},44 L${x+9},44 L${x+9},38 L${x+13},38 L${x+13},44 L${x+18},44 L${x+18},50 L${x+18},96 Z" fill="${c}" opacity="${o*0.5}"/>`;
      }
      return s;
    }
    case 'ams-cobbles': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 6; r++) {
        for (let cbx = 0; cbx < 6; cbx++) {
          const px = 8 + cbx*15 + (r%2)*7;
          s += `<rect x="${px}" y="${8+r*14}" width="10" height="9" rx="3" fill="${c}" opacity="${o*0.4}"/>`;
        }
      }
      return s;
    }
    case 'ams-bunting': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      s += `<path d="M4,14 Q50,22 96,14" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.6}"/>`;
      for (let x = 10; x < 92; x += 14) s += `<polygon points="${x},15 ${x+10},15 ${x+5},27" fill="${c}" opacity="${o*0.55}"/>`;
      return s;
    }

    // ── Dubai ──
    case 'dxb-glassfacade': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 6; r++) {
        for (let col = 0; col < 6; col++) s += `<rect x="${8+col*14}" y="${8+r*14}" width="11" height="11" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.6}"/>`;
      }
      return s;
    }
    case 'dxb-dunes':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>` +
             `<path d="M4,60 Q30,44 55,58 Q78,70 96,54 L96,96 L4,96 Z" fill="${c}" opacity="${o*0.4}"/>` +
             `<path d="M4,74 Q28,62 52,74 Q76,84 96,70 L96,96 L4,96 Z" fill="${c}" opacity="${o*0.5}"/>`;
    case 'dxb-lattice': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let d = -80; d < 96; d += 14) {
        s += `<line x1="${d}" y1="4" x2="${d+92}" y2="96" stroke="${c}" stroke-width="1" opacity="${o*0.5}"/>` +
             `<line x1="${d}" y1="96" x2="${d+92}" y2="4" stroke="${c}" stroke-width="1" opacity="${o*0.5}"/>`;
      }
      return s;
    }
    case 'dxb-skyline': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      const hs = [46, 70, 54, 82, 50, 64];
      for (let b = 0; b < hs.length; b++) {
        const x = 8 + b*14;
        s += `<rect x="${x}" y="${96-hs[b]}" width="10" height="${hs[b]}" fill="${c}" opacity="${o*0.5}"/>`;
      }
      return s;
    }
    case 'dxb-sand': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>`;
      for (let r = 0; r < 7; r++) {
        const y = 12 + r*12;
        s += `<path d="M4,${y} q23,-4 46,0 t46,0" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.45}"/>`;
      }
      return s;
    }

    // ── Airport ──
    case 'air-runway-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 12) s += `<line x1="12" y1="${y}" x2="88" y2="${y+2}" stroke="${c}" stroke-width="0.8" opacity="${o*0.28}"/>`;
      return s;
    }
    case 'air-concourse-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 16; x <= 84; x += 17) s += `<line x1="${x}" y1="10" x2="${x}" y2="90" stroke="${c}" stroke-width="0.9" opacity="${o*0.27}"/>`;
      return s;
    }
    case 'air-gate-stripes': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 16; y <= 84; y += 17) s += `<line x1="10" y1="${y}" x2="90" y2="${y}" stroke="${c}" stroke-width="1.2" stroke-dasharray="12 8" opacity="${o*0.28}"/>`;
      return s;
    }
    case 'air-taxiway-tracks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const x of [26, 50, 74]) s += `<path d="M${x},8 C${x-6},30 ${x+6},70 ${x},92" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.27}"/>`;
      return s;
    }
    case 'air-window-rain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 12; x <= 88; x += 11) s += `<line x1="${x}" y1="12" x2="${x-9}" y2="88" stroke="${c}" stroke-width="0.8" opacity="${o*0.28}"/>`;
      return s;
    }

    // ── Museum ──
    case 'mus-gallery-wash': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const y of [22, 38, 62, 78]) s += `<path d="M10,${y} C30,${y-2} 70,${y+2} 90,${y}" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.25}"/>`;
      return s;
    }
    case 'mus-wall-seams': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 20; x <= 80; x += 20) s += `<line x1="${x}" y1="10" x2="${x}" y2="90" stroke="${c}" stroke-width="0.8" opacity="${o*0.25}"/>`;
      return s;
    }
    case 'mus-tracklight-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const y of [20, 50, 80]) s += `<line x1="12" y1="${y}" x2="88" y2="${y}" stroke="${c}" stroke-width="1" stroke-dasharray="16 7" opacity="${o*0.28}"/>`;
      return s;
    }
    case 'mus-label-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 18; y <= 82; y += 16) s += `<line x1="${y%32===18?18:30}" y1="${y}" x2="82" y2="${y}" stroke="${c}" stroke-width="1.1" opacity="${o*0.27}"/>`;
      return s;
    }
    case 'mus-concrete-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const grain = [[14,18,24,17],[38,12,52,14],[64,20,86,18],[18,42,34,44],[48,38,66,39],[72,52,88,50],[12,68,30,66],[42,76,58,74],[68,84,86,82]];
      for (const [x1,y1,x2,y2] of grain) s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="0.8" opacity="${o*0.28}"/>`;
      return s;
    }

    // ── Stadium ──
    case 'std-turf-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 12) s += `<line x1="10" y1="${y}" x2="90" y2="${y}" stroke="${c}" stroke-width="0.9" opacity="${o*0.3}"/>`;
      return s;
    }
    case 'std-seat-bands': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const y of [20, 36, 52, 68, 84]) s += `<path d="M10,${y} Q50,${y-5} 90,${y}" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.28}"/>`;
      return s;
    }
    case 'std-score-streaks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 18; y <= 82; y += 16) s += `<line x1="14" y1="${y}" x2="86" y2="${y-6}" stroke="${c}" stroke-width="1.2" stroke-dasharray="10 6" opacity="${o*0.3}"/>`;
      return s;
    }
    case 'std-concourse-grid': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 18; x <= 82; x += 16) s += `<line x1="${x}" y1="10" x2="${x}" y2="90" stroke="${c}" stroke-width="0.7" opacity="${o*0.24}"/>`;
      for (let y = 18; y <= 82; y += 16) s += `<line x1="10" y1="${y}" x2="90" y2="${y}" stroke="${c}" stroke-width="0.7" opacity="${o*0.24}"/>`;
      return s;
    }
    case 'std-field-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 12; x <= 88; x += 8) s += `<line x1="${x}" y1="12" x2="${x+4}" y2="88" stroke="${c}" stroke-width="0.6" opacity="${o*0.24}"/>`;
      return s;
    }

    // ── Stadium Stickers ──
    case 'stkstd-turf-scuffs': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 12) {
        const shift = y % 24 === 0 ? 8 : 0;
        s += `<line x1="${10+shift}" y1="${y}" x2="${34+shift}" y2="${y-1}" stroke="${c}" stroke-width="1.4" opacity="${o*0.28}" stroke-linecap="round"/>`;
        s += `<line x1="${54-shift}" y1="${y+2}" x2="${88-shift}" y2="${y}" stroke="${c}" stroke-width="1.1" opacity="${o*0.24}" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'stkstd-seat-stitches': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 14; x <= 86; x += 12) {
        s += `<line x1="${x}" y1="10" x2="${x+2}" y2="90" stroke="${c}" stroke-width="1.2" stroke-dasharray="7 8" opacity="${o*0.27}"/>`;
      }
      return s;
    }
    case 'stkstd-speed-hatch': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let d = -60; d <= 90; d += 15) {
        s += `<line x1="${d}" y1="92" x2="${d+54}" y2="8" stroke="${c}" stroke-width="1.2" opacity="${o*0.24}" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'stkstd-ticket-fibers': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      const fibers = [[12,18,26,16],[34,12,48,15],[62,18,84,16],[18,34,38,36],[54,32,72,30],[76,42,90,45],[10,58,30,56],[40,52,58,55],[66,62,88,60],[16,76,36,79],[48,72,64,70],[70,84,88,82]];
      for (const [x1,y1,x2,y2] of fibers) {
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.1" opacity="${o*0.26}" stroke-linecap="round"/>`;
      }
      return s;
    }
    case 'stkstd-scoreboard-scan': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 9) {
        s += `<line x1="12" y1="${y}" x2="88" y2="${y}" stroke="${c}" stroke-width="1" stroke-dasharray="18 6 5 6" opacity="${o*0.25}"/>`;
      }
      return s;
    }

    // ── Stadium Composition ──
    case 'cmpstd-paper-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      const grain = [[11,16,20,15],[28,12,39,14],[55,18,66,16],[74,11,88,13],[17,31,29,30],[43,27,53,29],[68,34,83,32],[10,49,22,51],[34,45,48,44],[60,53,72,51],[78,47,90,49],[15,68,26,66],[39,63,52,65],[64,72,79,70],[21,85,34,83],[48,81,59,84],[74,88,88,86]];
      for (const [x1,y1,x2,y2] of grain) s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="0.55" opacity="${o*0.16}"/>`;
      return s;
    }
    case 'cmpstd-registration-lines':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>` +
             `<path d="M10,32 H90 M10,68 H90 M34,10 V90 M66,10 V90" fill="none" stroke="${c}" stroke-width="0.45" opacity="${o*0.14}"/>` +
             `<path d="M22,29 V35 M78,65 V71 M31,20 H37 M63,80 H69" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.18}"/>`;
    case 'cmpstd-print-fibers': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.17}"/>`;
      const fibers = [[12,20,23,17],[31,16,40,19],[52,12,64,15],[71,22,87,18],[18,39,32,42],[43,35,55,32],[66,42,81,39],[10,58,26,55],[35,52,47,56],[58,61,73,57],[79,54,90,58],[17,76,31,72],[42,69,55,73],[65,81,80,77],[28,89,42,86],[75,91,89,88]];
      for (const [x1,y1,x2,y2] of fibers) s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="0.65" opacity="${o*0.18}" stroke-linecap="round"/>`;
      return s;
    }
    case 'cmpstd-soft-scan': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>`;
      for (let y = 11; y <= 89; y += 5) s += `<line x1="8" y1="${y}" x2="92" y2="${y}" stroke="${c}" stroke-width="0.45" opacity="${o*0.13}"/>`;
      return s;
    }
    case 'cmpstd-ink-wash':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.15}"/>` +
             `<path d="M10,28 C28,21 50,34 90,24" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" opacity="${o*0.07}"/>` +
             `<path d="M12,57 C36,66 61,48 88,61" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round" opacity="${o*0.06}"/>` +
             `<path d="M18,82 C39,75 64,87 84,78" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity="${o*0.07}"/>`;

    // ── Shopping Mall Composition ──
    case 'cmpmall-polished-floor-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      const grain = [[9,18,31,17],[37,13,58,15],[66,20,91,18],[14,36,42,38],[51,31,82,33],[8,55,28,53],[35,60,64,58],[72,51,92,54],[12,76,39,74],[46,80,69,82],[76,72,90,70],[23,91,53,89]];
      for (const [x1,y1,x2,y2] of grain) s += `<path d="M${x1},${y1} Q${(x1+x2)/2},${y1-2} ${x2},${y2}" fill="none" stroke="${c}" stroke-width="0.6" opacity="${o*0.16}"/>`;
      return s;
    }
    case 'cmpmall-skylight-wash':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.15}"/>` +
             `<path d="M18,4 L47,4 L76,96 L47,96 Z" fill="${c}" opacity="${o*0.055}"/>` +
             `<path d="M55,4 L72,4 L96,69 L96,94 Z" fill="${c}" opacity="${o*0.045}"/>` +
             `<path d="M4,10 L14,4 L42,96 L28,96 Z" fill="${c}" opacity="${o*0.04}"/>`;
    case 'cmpmall-glass-seams':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>` +
             `<path d="M27,8 L24,92 M68,8 L72,92 M8,43 L92,40 M8,75 L92,78" fill="none" stroke="${c}" stroke-width="0.55" opacity="${o*0.16}"/>` +
             `<path d="M25,26 L70,25 M26,61 L70,63" fill="none" stroke="${c}" stroke-width="0.35" opacity="${o*0.1}"/>`;
    case 'cmpmall-directory-scan': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>`;
      for (let y = 10; y <= 90; y += 6) {
        const inset = y % 12 === 4 ? 13 : 8;
        s += `<line x1="${inset}" y1="${y}" x2="${100-inset}" y2="${y}" stroke="${c}" stroke-width="0.45" opacity="${o*0.13}"/>`;
      }
      return s;
    }
    case 'cmpmall-ambient-terrazzo':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>` +
             `<path d="M8,23 C20,8 36,15 42,29 C48,43 28,48 14,42 C6,38 5,30 8,23 Z" fill="${c}" opacity="${o*0.045}"/>` +
             `<path d="M58,8 C76,5 93,17 91,31 C89,45 70,47 59,37 C49,28 47,13 58,8 Z" fill="${c}" opacity="${o*0.05}"/>` +
             `<path d="M20,63 C34,52 53,56 57,72 C61,87 45,96 29,91 C15,87 9,72 20,63 Z" fill="${c}" opacity="${o*0.045}"/>` +
             `<path d="M70,58 C83,53 95,63 94,78 C93,91 80,96 69,88 C58,80 58,63 70,58 Z" fill="${c}" opacity="${o*0.05}"/>`;

    // ── Marina ──
    case 'mar-water-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 16; y <= 84; y += 14) s += `<path d="M8,${y} Q28,${y-4} 48,${y} T88,${y}" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.28}"/>`;
      return s;
    }
    case 'mar-dock-planks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 18; x <= 82; x += 16) s += `<line x1="${x}" y1="8" x2="${x+2}" y2="92" stroke="${c}" stroke-width="0.9" opacity="${o*0.28}"/>`;
      return s;
    }
    case 'mar-rigging-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 14; x <= 86; x += 18) s += `<line x1="${x}" y1="10" x2="${96-x}" y2="90" stroke="${c}" stroke-width="0.8" opacity="${o*0.27}"/>`;
      return s;
    }
    case 'mar-wake-streaks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const y of [24, 38, 56, 72]) s += `<path d="M12,${y} C32,${y-8} 68,${y+8} 88,${y}" fill="none" stroke="${c}" stroke-width="1.1" opacity="${o*0.27}"/>`;
      return s;
    }
    case 'mar-harbor-rain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 12; x <= 88; x += 12) s += `<line x1="${x}" y1="12" x2="${x-7}" y2="88" stroke="${c}" stroke-width="0.8" opacity="${o*0.26}"/>`;
      return s;
    }

    // ── Train Station ──
    case 'trn-platform-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const y of [22, 50, 78]) s += `<line x1="10" y1="${y}" x2="90" y2="${y}" stroke="${c}" stroke-width="1.2" stroke-dasharray="14 7" opacity="${o*0.3}"/>`;
      return s;
    }
    case 'trn-track-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const x of [34, 66]) s += `<line x1="${x}" y1="8" x2="${x}" y2="92" stroke="${c}" stroke-width="1.3" opacity="${o*0.3}"/>`;
      for (let y = 14; y <= 86; y += 12) s += `<line x1="26" y1="${y}" x2="74" y2="${y}" stroke="${c}" stroke-width="0.8" opacity="${o*0.25}"/>`;
      return s;
    }
    case 'trn-timetable-rows': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 16; y <= 84; y += 14) s += `<line x1="14" y1="${y}" x2="86" y2="${y}" stroke="${c}" stroke-width="0.9" opacity="${o*0.27}"/>`;
      return s;
    }
    case 'trn-canopy-ribs': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 12; x <= 88; x += 12) s += `<path d="M${x},90 Q${x+6},50 ${x},10" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.27}"/>`;
      return s;
    }
    case 'trn-floor-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 9) s += `<line x1="${10+(y%18)}" y1="${y}" x2="${86-(y%18)}" y2="${y+1}" stroke="${c}" stroke-width="0.7" opacity="${o*0.25}"/>`;
      return s;
    }

    // ── Istanbul ──
    case 'ist-bosphorus-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 12) s += `<path d="M8,${y} C28,${y-4} 68,${y+4} 92,${y}" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.26}"/>`;
      return s;
    }
    case 'ist-tram-tracks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (const x of [31, 69]) s += `<line x1="${x}" y1="8" x2="${x}" y2="92" stroke="${c}" stroke-width="1" opacity="${o*0.27}"/>`;
      for (let y = 12; y <= 88; y += 10) s += `<line x1="24" y1="${y}" x2="76" y2="${y}" stroke="${c}" stroke-width="0.55" opacity="${o*0.2}"/>`;
      return s;
    }
    case 'ist-tile-hatch': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 8; x <= 80; x += 18) s += `<path d="M${x},8 L${x+36},92 M${x+18},8 L${x-18},92" fill="none" stroke="${c}" stroke-width="0.55" opacity="${o*0.2}"/>`;
      return s;
    }
    case 'ist-market-stripes': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 13; y <= 89; y += 9) s += `<line x1="${8+(y%18)}" y1="${y}" x2="${92-(y%18)}" y2="${y}" stroke="${c}" stroke-width="1" stroke-dasharray="10 6" opacity="${o*0.25}"/>`;
      return s;
    }
    case 'ist-rain-streaks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 10; x <= 94; x += 12) s += `<line x1="${x}" y1="9" x2="${x-17}" y2="91" stroke="${c}" stroke-width="0.7" opacity="${o*0.23}"/>`;
      return s;
    }

    // ── Cairo ──
    case 'cai-sand-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 12; y <= 90; y += 8) s += `<path d="M9,${y} Q31,${y-3} 52,${y+1} T91,${y-1}" fill="none" stroke="${c}" stroke-width="0.65" opacity="${o*0.22}"/>`;
      return s;
    }
    case 'cai-nile-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 16; x <= 84; x += 17) s += `<path d="M${x},8 C${x-8},30 ${x+8},65 ${x},92" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.26}"/>`;
      return s;
    }
    case 'cai-market-weave': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 12; y <= 88; y += 12) s += `<path d="M8,${y} L92,${y+6} M8,${y+6} L92,${y}" fill="none" stroke="${c}" stroke-width="0.55" opacity="${o*0.21}"/>`;
      return s;
    }
    case 'cai-stone-hatch': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 14) s += `<path d="M8,${y} H92 M${20+(y%20)},${y-7} V${y+7} M${62-(y%16)},${y-7} V${y+7}" fill="none" stroke="${c}" stroke-width="0.65" opacity="${o*0.22}"/>`;
      return s;
    }
    case 'cai-sun-streaks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 8; x <= 88; x += 10) s += `<line x1="${x}" y1="8" x2="${x+18}" y2="92" stroke="${c}" stroke-width="0.75" opacity="${o*0.22}"/>`;
      return s;
    }

    // ── Singapore Composition ──
    case 'sgp-rain-wash': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (let x = 9; x <= 93; x += 9) s += `<line x1="${x}" y1="8" x2="${x-12}" y2="92" stroke="${c}" stroke-width="0.45" opacity="${o*0.14}"/>`;
      return s;
    }
    case 'sgp-glass-seams':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.17}"/>` +
             `<path d="M24,8 L28,92 M51,8 L48,92 M78,8 L73,92 M8,29 L92,26 M8,57 L92,61 M8,82 L92,79" fill="none" stroke="${c}" stroke-width="0.5" opacity="${o*0.15}"/>`;
    case 'sgp-garden-fibers': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.17}"/>`;
      for (let y = 12; y <= 88; y += 11) s += `<path d="M9,${y} C28,${y-5} 47,${y+5} 91,${y-1}" fill="none" stroke="${c}" stroke-width="0.55" opacity="${o*0.16}"/>`;
      return s;
    }
    case 'sgp-transit-scan': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>`;
      for (let y = 10; y <= 90; y += 5) s += `<line x1="${y%10===0?8:15}" y1="${y}" x2="${y%10===0?92:85}" y2="${y}" stroke="${c}" stroke-width="0.45" opacity="${o*0.13}"/>`;
      return s;
    }
    case 'sgp-harbor-haze':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>` +
             `<path d="M8,24 C30,17 53,31 92,20 M8,51 C34,60 64,43 92,55 M8,80 C31,72 60,88 92,76" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity="${o*0.05}"/>`;

    // ── Rio de Janeiro ──
    case 'rio-boardwalk-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 12) s += `<path d="M8,${y} Q18,${y-7} 28,${y} T48,${y} T68,${y} T92,${y}" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o*0.25}"/>`;
      return s;
    }
    case 'rio-mountain-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 20; y <= 80; y += 15) s += `<path d="M8,${y+8} L27,${y-3} L42,${y+5} L61,${y-7} L92,${y+8}" fill="none" stroke="${c}" stroke-width="0.75" opacity="${o*0.23}"/>`;
      return s;
    }
    case 'rio-samba-stripes': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 8; x <= 88; x += 13) s += `<path d="M${x},8 C${x+10},30 ${x-10},68 ${x+4},92" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.25}"/>`;
      return s;
    }
    case 'rio-ocean-streaks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 16; y <= 84; y += 13) s += `<path d="M10,${y} C34,${y-6} 65,${y+6} 90,${y}" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.26}"/>`;
      return s;
    }
    case 'rio-city-rain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 13; x <= 91; x += 13) s += `<line x1="${x}" y1="9" x2="${x-15}" y2="91" stroke="${c}" stroke-width="0.7" opacity="${o*0.23}"/>`;
      return s;
    }

    // ── Cape Town ──
    case 'cpt-fynbos-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 11; x <= 89; x += 13) s += `<path d="M${x},91 C${x-7},69 ${x+7},39 ${x},9" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.22}"/>`;
      return s;
    }
    case 'cpt-coast-lines': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 15; y <= 85; y += 14) s += `<path d="M8,${y} C29,${y-5} 65,${y+6} 92,${y-2}" fill="none" stroke="${c}" stroke-width="0.85" opacity="${o*0.25}"/>`;
      return s;
    }
    case 'cpt-mountain-hatch': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 17; y <= 83; y += 13) s += `<path d="M8,${y+7} L30,${y-4} L58,${y-4} L92,${y+7}" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.23}"/>`;
      return s;
    }
    case 'cpt-harbor-stripes': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let x = 12; x <= 88; x += 12) s += `<line x1="${x}" y1="8" x2="${x+3}" y2="92" stroke="${c}" stroke-width="0.8" stroke-dasharray="12 6" opacity="${o*0.23}"/>`;
      return s;
    }
    case 'cpt-cloud-streaks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 18; y <= 82; y += 16) s += `<path d="M12,${y} C28,${y-4} 38,${y+2} 52,${y} S74,${y-3} 88,${y}" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.24}"/>`;
      return s;
    }

    // ── Mexico City Composition ──
    case 'mxc-plaza-grain': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.18}"/>`;
      for (let y = 11; y <= 89; y += 7) s += `<line x1="${8+(y%14)}" y1="${y}" x2="${92-(y%14)}" y2="${y+1}" stroke="${c}" stroke-width="0.5" opacity="${o*0.14}"/>`;
      return s;
    }
    case 'mxc-avenida-lines':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.17}"/>` +
             `<path d="M25,8 L31,92 M49,8 L47,92 M75,8 L69,92 M8,32 L92,28 M8,64 L92,69" fill="none" stroke="${c}" stroke-width="0.55" opacity="${o*0.15}"/>`;
    case 'mxc-market-fibers': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.17}"/>`;
      for (let x = 9; x <= 91; x += 10) s += `<path d="M${x},8 C${x-6},32 ${x+6},63 ${x},92" fill="none" stroke="${c}" stroke-width="0.5" opacity="${o*0.15}"/>`;
      return s;
    }
    case 'mxc-tile-wash':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>` +
             `<path d="M8,25 H92 M8,50 H92 M8,75 H92 M25,8 V92 M50,8 V92 M75,8 V92" fill="none" stroke="${c}" stroke-width="0.4" opacity="${o*0.12}"/>`;
    case 'mxc-highland-haze':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.16}"/>` +
             `<path d="M8,27 C26,18 52,35 92,22 M8,58 C35,68 64,49 92,61 M8,84 C29,76 60,90 92,80" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" opacity="${o*0.05}"/>`;

    // ── Romantic collection ──
    case 'love-paper-lines': return renderRomanticBg(0, 0, c, o);
    case 'love-handwriting-flow': return renderRomanticBg(0, 1, c, o);
    case 'love-envelope-folds': return renderRomanticBg(0, 2, c, o);
    case 'love-postmark-trails': return renderRomanticBg(0, 3, c, o);
    case 'love-ink-wash': return renderRomanticBg(0, 4, c, o);
    case 'moon-night-waves': return renderRomanticBg(1, 0, c, o);
    case 'moon-star-trails': return renderRomanticBg(1, 1, c, o);
    case 'moon-constellation-lines': return renderRomanticBg(1, 2, c, o);
    case 'moon-dusk-bands': return renderRomanticBg(1, 3, c, o);
    case 'moon-lantern-glow': return renderRomanticBg(1, 4, c, o);
    case 'rose-vine-lines': return renderRomanticBg(2, 0, c, o);
    case 'rose-trellis': return renderRomanticBg(2, 1, c, o);
    case 'rose-petal-drift': return renderRomanticBg(2, 2, c, o);
    case 'rose-leaf-veins': return renderRomanticBg(2, 3, c, o);
    case 'rose-summer-rain': return renderRomanticBg(2, 4, c, o);
    case 'home-quilt-stitches': return renderRomanticBg(3, 0, c, o);
    case 'home-window-light': return renderRomanticBg(3, 1, c, o);
    case 'home-wood-grain': return renderRomanticBg(3, 2, c, o);
    case 'home-cozy-lines': return renderRomanticBg(3, 3, c, o);
    case 'home-roof-hatch': return renderRomanticBg(3, 4, c, o);
    case 'journey-route-lines': return renderRomanticBg(4, 0, c, o);
    case 'journey-map-folds': return renderRomanticBg(4, 1, c, o);
    case 'journey-horizon-bands': return renderRomanticBg(4, 2, c, o);
    case 'journey-rail-tracks': return renderRomanticBg(4, 3, c, o);
    case 'journey-passport-marks': return renderRomanticBg(4, 4, c, o);
    case 'fatema-signature-lines': return renderRomanticBg(5, 0, c, o);
    case 'fatema-jewel-shimmer': return renderRomanticBg(5, 1, c, o);
    case 'fatema-infinity-weave': return renderRomanticBg(5, 2, c, o);
    case 'fatema-celebration-ribbons': return renderRomanticBg(5, 3, c, o);
    case 'fatema-golden-glow': return renderRomanticBg(5, 4, c, o);
    case 'rain-window-streams': return renderRomanticBg(6, 0, c, o);
    case 'rain-cloud-wash': return renderRomanticBg(6, 1, c, o);
    case 'rain-puddle-lines': return renderRomanticBg(6, 2, c, o);
    case 'rain-soft-drizzle': return renderRomanticBg(6, 3, c, o);
    case 'rain-street-reflections': return renderRomanticBg(6, 4, c, o);
    case 'book-page-lines': return renderRomanticBg(7, 0, c, o);
    case 'book-library-shadows': return renderRomanticBg(7, 1, c, o);
    case 'book-margin-notes': return renderRomanticBg(7, 2, c, o);
    case 'book-spine-bands': return renderRomanticBg(7, 3, c, o);
    case 'book-paper-grain': return renderRomanticBg(7, 4, c, o);
    case 'silk-fabric-folds': return renderRomanticBg(8, 0, c, o);
    case 'silk-perfume-mist': return renderRomanticBg(8, 1, c, o);
    case 'silk-ribbon-flow': return renderRomanticBg(8, 2, c, o);
    case 'silk-vanity-lines': return renderRomanticBg(8, 3, c, o);
    case 'silk-jasmine-drift': return renderRomanticBg(8, 4, c, o);
    case 'henna-fine-dots': return renderRomanticBg(9, 0, c, o);
    case 'henna-paisley-flow': return renderRomanticBg(9, 1, c, o);
    case 'henna-palm-lines': return renderRomanticBg(9, 2, c, o);
    case 'henna-bangle-bands': return renderRomanticBg(9, 3, c, o);
    case 'henna-leaf-trails': return renderRomanticBg(9, 4, c, o);
    case 'golden-sun-rays': return renderRomanticBg(10, 0, c, o);
    case 'golden-horizon-bands': return renderRomanticBg(10, 1, c, o);
    case 'golden-curtain-glow': return renderRomanticBg(10, 2, c, o);
    case 'golden-balcony-lines': return renderRomanticBg(10, 3, c, o);
    case 'golden-evening-haze': return renderRomanticBg(10, 4, c, o);
    case 'picnic-check-weave': return renderRomanticBg(11, 0, c, o);
    case 'picnic-grass-stitches': return renderRomanticBg(11, 1, c, o);
    case 'picnic-basket-lines': return renderRomanticBg(11, 2, c, o);
    case 'picnic-cloud-drift': return renderRomanticBg(11, 3, c, o);
    case 'picnic-blanket-folds': return renderRomanticBg(11, 4, c, o);
    case 'hf-signature-weave': return renderRomanticBg(12, 0, c, o);
    case 'hf-initial-lines': return renderRomanticBg(12, 1, c, o);
    case 'hf-heartbeat-flow': return renderRomanticBg(12, 2, c, o);
    case 'hf-keepsake-ribbons': return renderRomanticBg(12, 3, c, o);
    case 'hf-forever-glow': return renderRomanticBg(12, 4, c, o);

    // ── September 2026 love-letter collection ──
    case 'skiss-berry-rows': return renderLoveLetterBg('strawberry', 0, c, o);
    case 'skiss-seed-texture': return renderLoveLetterBg('strawberry', 1, c, o);
    case 'skiss-chocolate-drizzle': return renderLoveLetterBg('strawberry', 2, c, o);
    case 'skiss-parasol-stripes': return renderLoveLetterBg('strawberry', 3, c, o);
    case 'skiss-sundae-waves': return renderLoveLetterBg('strawberry', 4, c, o);
    case 'bwish-wing-vein-diagonals': return renderLoveLetterBg('butterfly', 0, c, o);
    case 'bwish-iridescent-sweeps': return renderLoveLetterBg('butterfly', 1, c, o);
    case 'bwish-flight-paths': return renderLoveLetterBg('butterfly', 2, c, o);
    case 'bwish-scale-bands': return renderLoveLetterBg('butterfly', 3, c, o);
    case 'bwish-chrysalis-threads': return renderLoveLetterBg('butterfly', 4, c, o);
    case 'teatwo-table-linen': return renderLoveLetterBg('tea', 0, c, o);
    case 'teatwo-porcelain-pinstripes': return renderLoveLetterBg('tea', 1, c, o);
    case 'teatwo-steam-verticals': return renderLoveLetterBg('tea', 2, c, o);
    case 'teatwo-tray-lattice': return renderLoveLetterBg('tea', 3, c, o);
    case 'teatwo-clock-ticks': return renderLoveLetterBg('tea', 4, c, o);
    case 'lovebird-airy-wind-lines': return renderLoveLetterBg('lovebird', 0, c, o);
    case 'lovebird-perch-bars': return renderLoveLetterBg('lovebird', 1, c, o);
    case 'lovebird-feather-chevrons': return renderLoveLetterBg('lovebird', 2, c, o);
    case 'lovebird-song-staff': return renderLoveLetterBg('lovebird', 3, c, o);
    case 'lovebird-sunrise-arcs': return renderLoveLetterBg('lovebird', 4, c, o);
    case 'ribbons-energetic-crossings': return renderLoveLetterBg('ribbons', 0, c, o);
    case 'ribbons-spiral-tracks': return renderLoveLetterBg('ribbons', 1, c, o);
    case 'ribbons-dance-beats': return renderLoveLetterBg('ribbons', 2, c, o);
    case 'ribbons-woven-sash': return renderLoveLetterBg('ribbons', 3, c, o);
    case 'ribbons-looping-paths': return renderLoveLetterBg('ribbons', 4, c, o);
    case 'fcrown-fern-fronds': return renderLoveLetterBg('flower-crown', 0, c, o);
    case 'fcrown-garland-chains': return renderLoveLetterBg('flower-crown', 1, c, o);
    case 'fcrown-pressed-stems': return renderLoveLetterBg('flower-crown', 2, c, o);
    case 'fcrown-crown-points': return renderLoveLetterBg('flower-crown', 3, c, o);
    case 'fcrown-botanical-hatching': return renderLoveLetterBg('flower-crown', 4, c, o);

    // ── Romantic love-letter additions ──

    case 'coffee-steam-wisps': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_BgInner('coffee', 0, c, o)}</g>`;
    case 'coffee-bean-scatter': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_BgInner('coffee', 1, c, o)}</g>`;
    case 'coffee-table-grain': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_BgInner('coffee', 2, c, o)}</g>`;
    case 'coffee-sunrise-bands': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_BgInner('coffee', 3, c, o)}</g>`;
    case 'coffee-shared-table-edge': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_BgInner('coffee', 4, c, o)}</g>`;
    case 'moonlit-lantern-glow': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_BgInner('moonlit', 0, c, o)}</g>`;
    case 'moonlit-garden-arch': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_BgInner('moonlit', 1, c, o)}</g>`;
    case 'moonlit-vine-trails': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_BgInner('moonlit', 2, c, o)}</g>`;
    case 'moonlit-starlit-path': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_BgInner('moonlit', 3, c, o)}</g>`;
    case 'moonlit-moonflower-lattice': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_BgInner('moonlit', 4, c, o)}</g>`;
    case 'flowers-letter-lines': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_BgInner('flowers', 0, c, o)}</g>`;
    case 'flowers-pressed-stems': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_BgInner('flowers', 1, c, o)}</g>`;
    case 'flowers-ribbon-diagonals': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_BgInner('flowers', 2, c, o)}</g>`;
    case 'flowers-seal-imprints': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_BgInner('flowers', 3, c, o)}</g>`;
    case 'flowers-paper-grain': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_BgInner('flowers', 4, c, o)}</g>`;
    case 'velvet-plush-folds': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_BgInner('velvet', 0, c, o)}</g>`;
    case 'velvet-pearl-scatter': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_BgInner('velvet', 1, c, o)}</g>`;
    case 'velvet-ribbon-drape': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_BgInner('velvet', 2, c, o)}</g>`;
    case 'velvet-whisper-lines': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_BgInner('velvet', 3, c, o)}</g>`;
    case 'velvet-knot-lattice': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_BgInner('velvet', 4, c, o)}</g>`;
    case 'constellation-starfield': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_BgInner('constellation', 0, c, o)}</g>`;
    case 'constellation-comet-arcs': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_BgInner('constellation', 1, c, o)}</g>`;
    case 'constellation-cluster-links': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_BgInner('constellation', 2, c, o)}</g>`;
    case 'constellation-night-bands': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_BgInner('constellation', 3, c, o)}</g>`;
    case 'constellation-golden-dust': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_BgInner('constellation', 4, c, o)}</g>`;
    case 'roses-trailing-stems': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_BgInner('roses', 0, c, o)}</g>`;
    case 'roses-petal-rain': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_BgInner('roses', 1, c, o)}</g>`;
    case 'roses-silk-stripes': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_BgInner('roses', 2, c, o)}</g>`;
    case 'roses-garden-trellis': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_BgInner('roses', 3, c, o)}</g>`;
    case 'roses-perfume-mist': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_BgInner('roses', 4, c, o)}</g>`;
    case 'handwritten-paper-lines': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_BgInner('handwritten', 0, c, o)}</g>`;
    case 'handwritten-ink-flourishes': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_BgInner('handwritten', 1, c, o)}</g>`;
    case 'handwritten-margin-curls': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_BgInner('handwritten', 2, c, o)}</g>`;
    case 'handwritten-heart-words': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_BgInner('handwritten', 3, c, o)}</g>`;
    case 'handwritten-folded-page': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_BgInner('handwritten', 4, c, o)}</g>`;

    // ── September Sparkle (birthday countdown) ──
    case 'septspark-confetti-shower': {
      const rng = mulberry32(c.charCodeAt(1) * 7 + 1);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let i = 0; i < 14; i++) {
        const x = 8 + rng() * 84, y = 8 + rng() * 84, rot = rng() * 360;
        s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="4" height="2" rx="0.6" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c}" opacity="${o*0.6}"/>`;
      }
      return s;
    }
    case 'septspark-glitter-drift': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 12; y <= 88; y += 11) {
        s += `<path d="M8,${y} Q30,${y-6} 50,${y} T92,${y}" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.3}"/>`;
      }
      return s;
    }
    case 'septspark-firework-trails': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      const origins = [[30,30],[70,26],[50,72]];
      for (const [ox,oy] of origins) {
        for (let a = 0; a < 6; a++) {
          const ang = (a/6) * Math.PI * 2;
          const x2 = ox + Math.cos(ang)*11, y2 = oy + Math.sin(ang)*11;
          s += `<line x1="${ox}" y1="${oy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="0.8" opacity="${o*0.32}"/>`;
        }
      }
      return s;
    }
    case 'septspark-ribbon-swirls': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let x = 12; x <= 88; x += 15) {
        s += `<path d="M${x},8 C${x+10},30 ${x-10},66 ${x+4},92" fill="none" stroke="${c}" stroke-width="0.75" opacity="${o*0.28}"/>`;
      }
      return s;
    }
    case 'septspark-star-scatter': {
      const rng = mulberry32(c.charCodeAt(1) * 3 + 5);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      for (let i = 0; i < 10; i++) {
        const x = 14 + rng()*72, y = 14 + rng()*72;
        s += `<path d="M${x.toFixed(1)},${(y-3).toFixed(1)} V${(y+3).toFixed(1)} M${(x-3).toFixed(1)},${y.toFixed(1)} H${(x+3).toFixed(1)}" stroke="${c}" stroke-width="0.8" opacity="${o*0.4}"/>`;
      }
      return s;
    }

    // ── Wrapped With Love (birthday countdown) ──
    case 'wraplove-gift-tags': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 12) {
        s += `<line x1="8" y1="${y}" x2="92" y2="${y}" stroke="${c}" stroke-width="0.6" stroke-dasharray="3 4" opacity="${o*0.28}"/>`;
      }
      return s;
    }
    case 'wraplove-ribbon-weave': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let i = -2; i <= 10; i++) {
        s += `<line x1="${i*10}" y1="4" x2="${i*10+30}" y2="96" stroke="${c}" stroke-width="0.55" opacity="${o*0.22}"/>`;
        s += `<line x1="${i*10+30}" y1="4" x2="${i*10}" y2="96" stroke="${c}" stroke-width="0.55" opacity="${o*0.22}"/>`;
      }
      return s;
    }
    case 'wraplove-paper-folds': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 16; y <= 84; y += 13) {
        s += `<path d="M8,${y} Q50,${y+5} 92,${y}" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.26}"/>`;
      }
      return s;
    }
    case 'wraplove-bow-trails': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let y = 14; y <= 86; y += 13) {
        s += `<path d="M8,${y} C24,${y-8} 40,${y+8} 50,${y} C60,${y-8} 76,${y+8} 92,${y}" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.28}"/>`;
      }
      return s;
    }
    case 'wraplove-heart-wrap': {
      const rng = mulberry32(c.charCodeAt(1) * 9 + 2);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      for (let i = 0; i < 9; i++) {
        const x = 14 + rng()*70, y = 14 + rng()*70;
        s += `<path d="M${x.toFixed(1)},${(y+2).toFixed(1)} C${(x-4).toFixed(1)},${(y-2).toFixed(1)} ${(x-2).toFixed(1)},${(y-5).toFixed(1)} ${x.toFixed(1)},${(y-2.5).toFixed(1)} C${(x+2).toFixed(1)},${(y-5).toFixed(1)} ${(x+4).toFixed(1)},${(y-2).toFixed(1)} ${x.toFixed(1)},${(y+2).toFixed(1)}Z" fill="${c}" opacity="${o*0.35}"/>`;
      }
      return s;
    }

    // ── Balloons & Kisses (birthday countdown) ──
    case 'balloonkiss-confetti-pop': {
      const rng = mulberry32(c.charCodeAt(1) * 11 + 3);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.26}"/>`;
      for (let i = 0; i < 13; i++) {
        const x = 10 + rng()*80, y = 10 + rng()*80, rot = rng()*360;
        s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="4.5" height="2.2" rx="0.6" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c}" opacity="${o*0.6}"/>`;
      }
      return s;
    }
    case 'balloonkiss-balloon-strings': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let x = 12; x <= 88; x += 12) {
        s += `<path d="M${x},10 Q${x+4},50 ${x-3},90" fill="none" stroke="${c}" stroke-width="0.6" opacity="${o*0.3}"/>`;
      }
      return s;
    }
    case 'balloonkiss-lipstick-marks': {
      const rng = mulberry32(c.charCodeAt(1) * 13 + 4);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      for (let i = 0; i < 6; i++) {
        const x = 16 + rng()*68, y = 16 + rng()*68, rot = rng()*40-20;
        s += `<path d="M${(x-5).toFixed(1)},${y.toFixed(1)} Q${(x-2).toFixed(1)},${(y-4).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)} Q${(x+2).toFixed(1)},${(y-4).toFixed(1)} ${(x+5).toFixed(1)},${y.toFixed(1)} Q${(x+2).toFixed(1)},${(y+3).toFixed(1)} ${x.toFixed(1)},${(y+1).toFixed(1)} Q${(x-2).toFixed(1)},${(y+3).toFixed(1)} ${(x-5).toFixed(1)},${y.toFixed(1)}Z" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c}" opacity="${o*0.32}"/>`;
      }
      return s;
    }
    case 'balloonkiss-streamer-waves': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let y = 14; y <= 86; y += 12) {
        s += `<path d="M8,${y} Q22,${y+7} 36,${y} T64,${y} T92,${y}" fill="none" stroke="${c}" stroke-width="0.75" opacity="${o*0.3}"/>`;
      }
      return s;
    }
    case 'balloonkiss-polka-scatter': {
      const rng = mulberry32(c.charCodeAt(1) * 17 + 6);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      for (let i = 0; i < 16; i++) {
        const x = 10 + rng()*80, y = 10 + rng()*80;
        s += `<path d="M${x.toFixed(1)},${(y-2).toFixed(1)} L${(x+2).toFixed(1)},${y.toFixed(1)} L${x.toFixed(1)},${(y+2).toFixed(1)} L${(x-2).toFixed(1)},${y.toFixed(1)}Z" fill="${c}" opacity="${o*0.4}"/>`;
      }
      return s;
    }

    // ── Birthday Eve Wishes (birthday countdown) ──
    case 'candleeve-candle-glow': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.28}"/>`;
      for (let x = 14; x <= 86; x += 12) {
        s += `<path d="M${x},92 C${x-2},70 ${x+2},50 ${x},30" fill="none" stroke="${c}" stroke-width="0.6" opacity="${o*0.26}"/>`;
      }
      return s;
    }
    case 'candleeve-starlit-sky': {
      const rng = mulberry32(c.charCodeAt(1) * 19 + 8);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.3}"/>`;
      for (let i = 0; i < 11; i++) {
        const x = 12 + rng()*76, y = 10 + rng()*50;
        s += `<path d="M${x.toFixed(1)},${(y-2.5).toFixed(1)} V${(y+2.5).toFixed(1)} M${(x-2.5).toFixed(1)},${y.toFixed(1)} H${(x+2.5).toFixed(1)}" stroke="${c}" stroke-width="0.7" opacity="${o*0.42}"/>`;
      }
      return s;
    }
    case 'candleeve-wish-ribbons': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let y = 16; y <= 84; y += 14) {
        s += `<path d="M8,${y} C30,${y-10} 67,${y+10} 92,${y}" fill="none" stroke="${c}" stroke-width="0.7" opacity="${o*0.26}"/>`;
      }
      return s;
    }
    case 'candleeve-melting-wax': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let x = 16; x <= 84; x += 13) {
        s += `<path d="M${x},10 Q${x+3},40 ${x},70 Q${x-3},80 ${x+1},90" fill="none" stroke="${c}" stroke-width="0.65" opacity="${o*0.28}"/>`;
      }
      return s;
    }
    case 'candleeve-nightfall-bands': {
      let s = '';
      const bands = 6;
      for (let i = 0; i < bands; i++) {
        const y = 4 + i * (92/bands);
        s += `<rect x="4" y="${y.toFixed(1)}" width="92" height="${(92/bands).toFixed(1)}" fill="${c}" opacity="${(o*(0.14+i*0.02)).toFixed(3)}"/>`;
      }
      return s;
    }

    // ── Fatema's Birthday (birthday countdown) ──
    case 'fbday-cake-confetti': {
      const rng = mulberry32(c.charCodeAt(1) * 23 + 9);
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.26}"/>`;
      for (let i = 0; i < 15; i++) {
        const x = 10 + rng()*80, y = 10 + rng()*80, rot = rng()*360;
        s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="4.5" height="2.4" rx="0.7" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c}" opacity="${o*0.62}"/>`;
      }
      return s;
    }
    case 'fbday-candle-flicker': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.26}"/>`;
      for (let x = 12; x <= 88; x += 11) {
        s += `<path d="M${x},92 C${x+3},72 ${x-3},58 ${x},44 C${x+2},34 ${x-2},26 ${x},14" fill="none" stroke="${c}" stroke-width="0.6" opacity="${o*0.28}"/>`;
      }
      return s;
    }
    case 'fbday-balloon-parade': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>`;
      for (let i = 0; i < 6; i++) {
        const x = 12 + i*13;
        const yTop = 10 + (i%2)*8;
        s += `<path d="M${x},${yTop} Q${x+4},${yTop+40} ${x-2},92" fill="none" stroke="${c}" stroke-width="0.6" opacity="${o*0.3}"/>`;
      }
      return s;
    }
    case 'fbday-cake-frosting-swirls': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      for (let y = 14; y <= 86; y += 11) {
        s += `<path d="M8,${y} Q18,${y-6} 28,${y} Q38,${y+6} 48,${y} Q58,${y-6} 68,${y} Q78,${y+6} 92,${y}" fill="none" stroke="${c}" stroke-width="0.65" opacity="${o*0.28}"/>`;
      }
      return s;
    }
    case 'fbday-celebration-burst': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>`;
      const origins = [[30,30],[70,26],[50,72]];
      for (const [ox,oy] of origins) {
        for (let a = 0; a < 7; a++) {
          const ang = (a/7) * Math.PI * 2;
          const x2 = ox + Math.cos(ang)*10, y2 = oy + Math.sin(ang)*10;
          s += `<line x1="${ox}" y1="${oy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="0.75" opacity="${o*0.3}"/>`;
        }
      }
      return s;
    }

    // ── Italian Dolce Vita ──
    case 'italian-grape-vine':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:6}, (_,i) => 
               `<path d="M${8+i*15},8 Q${15+i*15},35 ${12+i*15},65 Q${10+i*15},85 ${8+i*15},92" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.5}"/>` +
               `<circle cx="${15+i*15}" cy="${20+i*5}" r="3" fill="${c}" opacity="${o}"/>`
             ).join('');
    case 'italian-pasta-frame':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             `<path d="M12,40 H88 M12,60 H88" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o*0.45}"/>` +
             Array.from({length:4}, (_,i) => 
               `<circle cx="${20+i*20}" cy="40" r="2.5" fill="${c}" opacity="${o}"/>` +
               `<circle cx="${20+i*20}" cy="60" r="2.5" fill="${c}" opacity="${o}"/>`
             ).join('');
    case 'italian-tomato-vine':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:5}, (_,i) => 
               `<path d="M${15+i*16},10 L${18+i*16},50 L${12+i*16},85" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.4}"/>` +
               `<circle cx="${18+i*16}" cy="${30+i*3}" r="4" fill="${c}" opacity="${o*0.7}"/>`
             ).join('');
    case 'italian-oil-drip':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>` +
             Array.from({length:8}, (_,i) => 
               `<path d="M${10+i*11},8 L${14+i*11},70 Q${12+i*11},80 ${10+i*11},92" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o*0.5}"/>`
             ).join('');
    case 'italian-basil-scatter':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:12}, (_,i) => 
               `<ellipse cx="${8+Math.random()*84}" cy="${8+Math.random()*84}" rx="3" ry="5" transform="rotate(${i*15} ${12+Math.random()*76} ${12+Math.random()*76})" fill="${c}" opacity="${o*0.5}"/>`
             ).join('');

    // ── Indian Masala Magic ──
    case 'indian-chai-steam':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:5}, (_,i) =>
               `<path d="M${15+i*15},85 Q${12+i*15},65 ${15+i*15},40 Q${18+i*15},20 ${15+i*15},8" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.4}"/>`
             ).join('');
    case 'indian-spice-dust':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             Array.from({length:30}, (_,i) =>
               `<circle cx="${8+Math.random()*84}" cy="${8+Math.random()*84}" r="${1+Math.random()*1.5}" fill="${c}" opacity="${o*0.6}"/>`
             ).join('');
    case 'indian-mandala-circles':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>` +
             `<circle cx="50" cy="50" r="35" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.4}"/>` +
             `<circle cx="50" cy="50" r="25" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.3}"/>` +
             `<circle cx="50" cy="50" r="15" fill="none" stroke="${c}" stroke-width="1" opacity="${o*0.35}"/>`;
    case 'indian-naan-texture':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:4}, (_,i) =>
               `<path d="M8,${16+i*20} Q30,${14+i*20} 50,${16+i*20} Q70,${14+i*20} 92,${16+i*20}" fill="none" stroke="${c}" stroke-width="1.8" opacity="${o*0.45}"/>`
             ).join('');
    case 'indian-saffron-strands':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:8}, (_,i) =>
               `<path d="M${12+i*10},4 L${14+i*10},96" fill="none" stroke="${c}" stroke-width="1.8" opacity="${o*0.5}"/>`
             ).join('');

    // ── Mediterranean Grace ──
    case 'med-olive-oil-pour':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.2}"/>` +
             Array.from({length:6}, (_,i) =>
               `<path d="M${15+i*13},8 Q${20+i*13},45 ${12+i*13},92" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o*0.45}"/>`
             ).join('');
    case 'med-lemon-grove':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:8}, (_,i) =>
               `<circle cx="${12+i*11}" cy="${15+Math.sin(i)*8}" r="3" fill="${c}" opacity="${o}"/>` +
               `<circle cx="${12+i*11}" cy="${70+Math.sin(i+2)*8}" r="2.5" fill="${c}" opacity="${o*0.7}"/>`
             ).join('');
    case 'med-sea-waves':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             Array.from({length:5}, (_,i) =>
               `<path d="M4,${18+i*14} Q25,${16+i*14} 50,${18+i*14} Q75,${20+i*14} 96,${18+i*14}" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.45}"/>`
             ).join('');
    case 'med-feta-crumble':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:18}, (_,i) =>
               `<rect x="${8+Math.random()*84}" y="${8+Math.random()*84}" width="${3+Math.random()*3}" height="${2+Math.random()*2}" fill="${c}" opacity="${o*0.6}"/>`
             ).join('');
    case 'med-branch-scatter':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             Array.from({length:6}, (_,i) =>
               `<path d="M${10+i*14},15 L${12+i*14},75 M${8+i*14},35 L${16+i*14},45 M${6+i*14},60 L${18+i*14},65" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o*0.5}"/>`
             ).join('');

    // ── Mexican Fiesta ──
    case 'mexican-chili-scatter':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:10}, (_,i) =>
               `<path d="M${12+i*8},12 L${14+i*8},40 L${10+i*8},50" fill="${c}" opacity="${o*0.7}"/>`
             ).join('');
    case 'mexican-lime-burst':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             `<circle cx="50" cy="50" r="28" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.45}"/>` +
             Array.from({length:12}, (_,i) =>
               `<line x1="50" y1="50" x2="${50+Math.cos((i/12)*Math.PI*2)*28}" y2="${50+Math.sin((i/12)*Math.PI*2)*28}" stroke="${c}" stroke-width="1" opacity="${o*0.4}"/>`
             ).join('');
    case 'mexican-cilantro-weave':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:5}, (_,i) =>
               `<path d="M8,${16+i*16} Q30,${12+i*16} 50,${16+i*16} Q70,${20+i*16} 92,${16+i*16}" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.45}"/>`
             ).join('');
    case 'mexican-avocado-halves':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>` +
             Array.from({length:6}, (_,i) =>
               `<ellipse cx="${16+i*14}" cy="${20+i*2}" rx="6" ry="8" fill="${c}" opacity="${o*0.6}"/>` +
               `<circle cx="${16+i*14}" cy="${20+i*2}" r="2.5" fill="${c}" opacity="${o}"/>`
             ).join('');
    case 'mexican-folk-zigzag':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             Array.from({length:4}, (_,i) =>
               `<path d="M4,${18+i*19} L20,${24+i*19} L36,${18+i*19} L52,${24+i*19} L68,${18+i*19} L84,${24+i*19} L96,${18+i*19}" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.45}"/>`
             ).join('');

    // ── Middle Eastern Spice Route ──
    case 'me-pomegranate-scatter':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:12}, (_,i) =>
               `<circle cx="${12+Math.random()*76}" cy="${12+Math.random()*76}" r="${2+Math.random()*1.5}" fill="${c}" opacity="${o*0.7}"/>`
             ).join('');
    case 'me-pistachio-pair':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.24}"/>` +
             Array.from({length:8}, (_,i) =>
               `<ellipse cx="${14+i*11}" cy="25" rx="2.5" ry="4" fill="${c}" opacity="${o*0.6}"/>` +
               `<ellipse cx="${16+i*11}" cy="25" rx="2.5" ry="4" fill="${c}" opacity="${o*0.6}"/>` +
               `<ellipse cx="${14+i*11}" cy="70" rx="2.5" ry="4" fill="${c}" opacity="${o*0.6}"/>` +
               `<ellipse cx="${16+i*11}" cy="70" rx="2.5" ry="4" fill="${c}" opacity="${o*0.6}"/>`
             ).join('');
    case 'me-zaatar-dust':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             Array.from({length:25}, (_,i) =>
               `<circle cx="${8+Math.random()*84}" cy="${8+Math.random()*84}" r="${0.8+Math.random()*1}" fill="${c}" opacity="${o*0.65}"/>`
             ).join('');
    case 'me-date-palm':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>` +
             Array.from({length:5}, (_,i) =>
               `<path d="M${18+i*15},85 L${20+i*15},40 L${16+i*15},50" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.5}"/>`
             ).join('');
    case 'me-arabic-pattern':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.22}"/>` +
             Array.from({length:6}, (_,i) =>
               `<circle cx="${14+i*13}" cy="25" r="2" fill="${c}" opacity="${o*0.5}"/>` +
               `<circle cx="${14+i*13}" cy="50" r="2" fill="${c}" opacity="${o*0.5}"/>` +
               `<circle cx="${14+i*13}" cy="75" r="2" fill="${c}" opacity="${o*0.5}"/>`
             ).join('');

    // ── Entertainment date nights ──
    case 'hfhouse-scan-lines':
      return renderShowTexture('M8 30H92 M8 40H92 M8 50H92 M8 60H92 M8 70H92', c, o);
    case 'hfhouse-stage-rays':
      return renderShowTexture('M30 8L8 65 M43 8L25 92 M57 8L75 92 M70 8L92 65', c, o);
    case 'hfhouse-audio-tracks':
      return renderShowTexture('M8 42H25L29 30L34 63L39 40H60L66 58L71 35L76 42H92 M8 74H92', c, o);
    case 'hfhouse-wall-panels':
      return renderShowTexture('M8 32H92 M8 64H92 M32 8V32 M65 32V64 M42 64V92', c, o);
    case 'hfhouse-signal-hatch':
      return renderShowTexture('M8 45L45 8 M8 65L65 8 M8 85L85 8 M25 92L92 25 M45 92L92 45', c, o);
    case 'watchdate-screen-scan':
      return renderShowTexture('M8 34H92 M8 37H92 M8 49H92 M8 52H92 M8 64H92 M8 67H92', c, o);
    case 'watchdate-blanket-weave':
      return renderShowTexture('M8 33Q30 23 50 33T92 33 M8 55Q30 45 50 55T92 55 M8 77Q30 67 50 77T92 77 M33 8V92 M66 8V92', c, o);
    case 'watchdate-rewind-trails':
      return renderShowTexture('M40 25L20 40L40 55 M65 25L45 40L65 55 M90 25L70 40L90 55 M24 76H78', c, o);
    case 'watchdate-credit-lines':
      return renderShowTexture('M28 24H72 M20 35H80 M32 46H68 M23 57H77 M35 68H65 M28 79H72', c, o);
    case 'watchdate-cushion-seams':
      return renderShowTexture('M25 8Q40 50 25 92 M75 8Q60 50 75 92 M8 50Q50 62 92 50', c, o);
    case 'soapduet-curtain-falls':
      return renderShowTexture('M25 8Q14 50 27 92 M35 8Q24 50 37 92 M65 8Q76 50 63 92 M75 8Q86 50 73 92', c, o);
    case 'soapduet-courtyard-tiles':
      return renderShowTexture('M8 35H92 M8 60H92 M8 85H92 M35 8L20 92 M65 8L80 92', c, o);
    case 'soapduet-dupatta-weave':
      return renderShowTexture('M8 28Q50 8 92 28 M8 46Q50 26 92 46 M8 64Q50 44 92 64 M8 82Q50 62 92 82', c, o);
    case 'soapduet-rain-streaks':
      return renderShowTexture('M30 10L23 32 M50 18L42 45 M73 10L65 37 M32 53L24 81 M57 55L49 86 M80 47L72 74', c, o);
    case 'soapduet-script-lines':
      return renderShowTexture('M24 27H76 M30 37H68 M24 53H76 M30 63H71 M24 79H76', c, o);
    case 'koffeeduet-upholstery':
      return renderShowTexture('M8 38Q29 48 50 38T92 38 M8 62Q29 72 50 62T92 62 M30 8Q40 50 30 92 M70 8Q60 50 70 92', c, o);
    case 'koffeeduet-spotlight-fans':
      return renderShowTexture('M8 22L92 45 M8 33L92 54 M8 44L92 63 M92 22L8 45 M92 33L8 54', c, o);
    case 'koffeeduet-cue-lines':
      return renderShowTexture('M28 24L76 38 M24 38L72 52 M20 52L68 66 M16 66L64 80', c, o);
    case 'koffeeduet-studio-slats':
      return renderShowTexture('M27 8V92 M32 8V92 M48 8V92 M53 8V92 M69 8V92 M74 8V92', c, o);
    case 'koffeeduet-speed-streaks':
      return renderShowTexture('M8 30H50 M27 38H84 M14 50H68 M35 58H92 M8 70H52', c, o);

    // Shared watchlist: quiet, subject-specific textures, without sticker treatments.
    case 'kmkt-road-sweeps':
      return renderShowTexture('M8 38C30 13 65 67 92 42 M8 60C35 35 65 89 92 64', c, o);
    case 'kmkt-book-lines':
      return renderShowTexture('M25 29Q37 25 46 30 M54 30Q65 25 77 29 M25 43Q37 39 46 44 M54 44Q65 39 77 43 M25 57Q37 53 46 58 M54 58Q65 53 77 57 M25 71Q37 67 46 72 M54 72Q65 67 77 71', c, o);
    case 'kmkt-game-traces':
      return renderShowTexture('M8 32H35V42H68V29H92 M8 61H27V73H61V55H92', c, o);
    case 'kmkt-denim-seams':
      return renderShowTexture('M28 8L43 92 M33 8L48 92 M64 8L79 92 M69 8L84 92', c, o);
    case 'kmkt-keyboard-rows':
      return renderShowTexture('M25 30H75 M25 35H75 M30 48H70 M30 53H70 M35 66H65 M35 71H65', c, o);
    case 'mzht-pulse-lines':
      return renderShowTexture('M8 39H34L39 35L44 46L49 30L54 39H92 M8 65H51L56 61L61 71L66 56L71 65H92', c, o);
    case 'mzht-coat-weave':
      return renderShowTexture('M8 30L92 42 M8 50L92 62 M8 70L92 82 M33 8L21 92 M57 8L45 92 M81 8L69 92', c, o);
    case 'mzht-chart-rules':
      return renderShowTexture('M30 25H75 M30 39H69 M30 53H75 M30 67H65 M30 81H72 M24 25V81', c, o);
    case 'mzht-window-reflections':
      return renderShowTexture('M28 23L52 47 M39 23L63 47 M47 56L72 81 M58 56L83 81', c, o);
    case 'mzht-key-trails':
      return renderShowTexture('M8 35H39Q47 35 47 43V49 M92 67H63Q55 67 55 59V53 M8 74H33 M69 26H92', c, o);
    case 'terebin-shawl-weave':
      return renderShowTexture('M8 29L92 47 M8 47L92 65 M8 65L92 83 M28 8L46 92 M53 8L71 92', c, o);
    case 'terebin-pool-caustics':
      return renderShowTexture('M8 33Q26 23 43 33T77 33T92 33 M8 50Q26 60 43 50T77 50T92 50 M8 70Q26 60 43 70T77 70T92 70', c, o);
    case 'terebin-contract-lines':
      return renderShowTexture('M27 27H73 M27 37H63 M27 47H73 M27 57H67 M27 67H58 M50 79Q57 69 63 77T78 74', c, o);
    case 'terebin-stone-joints':
      return renderShowTexture('M8 28H92 M8 51H92 M8 74H92 M34 8V28 M65 28V51 M37 51V74 M67 74V92', c, o);
    case 'terebin-fringe-trails':
      return renderShowTexture('M8 31Q50 44 92 31 M25 35L23 47 M42 38L41 50 M59 38L60 50 M76 35L78 47 M8 65Q50 78 92 65 M25 69L23 81 M42 72L41 84 M59 72L60 84 M76 69L78 81', c, o);
    case 'den-linen-strands':
      return renderShowTexture('M28 8Q34 50 28 92 M40 8Q46 50 40 92 M60 8Q54 50 60 92 M72 8Q66 50 72 92', c, o);
    case 'den-folded-cloth':
      return renderShowTexture('M8 27Q50 48 92 27 M8 49Q50 70 92 49 M8 71Q50 92 92 71', c, o);
    case 'den-message-lines':
      return renderShowTexture('M25 28H64 M25 37H54 M39 53H77 M49 62H77 M25 78H63', c, o);
    case 'den-window-light':
      return renderShowTexture('M31 8L55 92 M39 8L63 92 M61 8L85 92 M69 8L93 92', c, o);
    case 'den-woven-selvedge':
      return renderShowTexture('M26 8V92 M31 8V92 M26 30L36 35L26 40 M26 56L36 61L26 66 M69 8V92 M74 8V92 M74 30L64 35L74 40 M74 56L64 61L74 66', c, o);
    case 'gamedates-word-trails':
      return renderShowTexture('M12 30Q28 10 43 29T75 30Q91 47 74 61T43 65Q25 84 10 67 M24 26H29 M41 31H46 M72 30H77 M71 62H76 M40 66H45', c, o);
    case 'gamedates-guess-rows':
      return renderShowTexture('M12 27H24V39H12Z M28 27H40V39H28Z M44 27H56V39H44Z M60 27H72V39H60Z M76 27H88V39H76Z M12 61H24V73H12Z M28 61H40V73H28Z M44 61H56V73H44Z M60 61H72V73H60Z M76 61H88V73H76Z', c, o);
    case 'gamedates-four-groups':
      return renderShowTexture('M17 24H83 M17 40H83 M17 60H83 M17 76H83 M31 21V27 M49 21V27 M67 21V27 M31 37V43 M49 37V43 M67 37V43 M31 57V63 M49 57V63 M67 57V63 M31 73V79 M49 73V79 M67 73V79', c, o);
    case 'gamedates-domino-trails':
      return renderShowTexture('M18 16L38 23L28 53L8 46Z M13 31L33 38 M66 44L88 36L99 68L77 76Z M72 60L94 52 M44 62L59 67L51 91L36 86Z M40 74L55 79', c, o);
    case 'gamedates-photo-grid':
      return renderShowTexture('M10 31V12H29 M39 12H58V31 M10 41V60H29 M39 60H58V41 M65 53V34H84 M65 63V82H84 M23 23L44 49 M72 45L87 70', c, o);

    // Date nights: quiet textures stay behind the three matchable layers.
    case 'cinemadate-projector-rays':
      return renderShowTexture('M12 47L88 26 M12 50L88 44 M12 53L88 62 M12 56L88 80', c, o);
    case 'cinemadate-screen-folds':
      return renderShowTexture('M25 10Q19 50 25 90 M35 10Q29 50 35 90 M65 10Q71 50 65 90 M75 10Q81 50 75 90', c, o);
    case 'cinemadate-credit-lines':
      return renderShowTexture('M30 22H70 M36 32H64 M24 45H76 M34 55H66 M28 68H72 M38 78H62', c, o);
    case 'cinemadate-film-trails':
      return renderShowTexture('M10 31C35 9 61 63 90 40 M10 38C35 16 61 70 90 47 M10 64C39 42 60 96 90 73 M10 71C39 49 60 103 90 80', c, o);
    case 'cinemadate-velvet-nap':
      return renderShowTexture('M26 23L33 32 M39 23L46 32 M52 23L59 32 M65 23L72 32 M30 48L37 57 M43 48L50 57 M56 48L63 57 M69 48L76 57 M26 73L33 82 M39 73L46 82 M52 73L59 82 M65 73L72 82', c, o);
    case 'bistrodate-table-linen':
      return renderShowTexture('M10 34H90 M10 39H90 M10 64H90 M10 69H90 M34 10V90 M39 10V90 M64 10V90 M69 10V90', c, o);
    case 'bistrodate-awning-stripes':
      return renderShowTexture('M22 10L32 90 M38 10L48 90 M54 10L64 90 M70 10L80 90', c, o);
    case 'bistrodate-menu-rules':
      return renderShowTexture('M27 27H55 M67 27H74 M27 39H61 M67 39H74 M27 51H52 M67 51H74 M27 63H58 M67 63H74 M27 75H49 M67 75H74', c, o);
    case 'bistrodate-pasta-curls':
      return renderShowTexture('M22 30C22 14 42 16 38 29S25 39 36 44 M62 25C62 9 82 11 78 24S65 34 76 39 M28 68C28 52 48 54 44 67S31 77 42 82 M62 64C62 48 82 50 78 63S65 73 76 78', c, o);
    case 'bistrodate-candle-drift':
      return renderShowTexture('M32 88C55 68 19 51 39 30 M49 84C71 64 37 47 57 26 M67 80C89 60 55 43 75 22', c, o);
    case 'parkdate-winding-path':
      return renderShowTexture('M21 10C80 28 17 56 74 90 M30 10C89 28 26 56 83 90', c, o);
    case 'parkdate-grass-hatching':
      return renderShowTexture('M24 37L21 28 M24 37L29 25 M43 29L40 20 M43 29L48 17 M64 40L61 31 M64 40L69 28 M32 72L29 63 M32 72L37 60 M55 77L52 68 M55 77L60 65 M76 67L73 58 M76 67L81 55', c, o);
    case 'parkdate-breeze-trails':
      return renderShowTexture('M10 30Q36 17 62 30T90 30 M18 48Q40 35 64 48 M10 71Q36 58 62 71T90 71', c, o);
    case 'parkdate-sandy-rake':
      return renderShowTexture('M13 25Q50 42 87 25 M13 32Q50 49 87 32 M13 39Q50 56 87 39 M13 64Q50 81 87 64 M13 71Q50 88 87 71', c, o);
    case 'parkdate-kite-streams':
      return renderShowTexture('M31 12C15 35 51 48 32 69Q25 78 30 88 M62 12C46 35 82 48 63 69Q56 78 61 88 M36 30L42 34 M32 53L38 57 M67 30L73 34 M63 53L69 57', c, o);
    case 'fairdate-canopy-fans':
      return renderShowTexture('M50 10L12 87 M50 10L31 87 M50 10V87 M50 10L69 87 M50 10L88 87', c, o);
    case 'fairdate-ride-tracks':
      return renderShowTexture('M10 61C25 13 40 14 55 59S78 85 90 40 M10 68C25 20 40 21 55 66S78 92 90 47 M23 35L27 40 M43 30L47 36 M61 77L63 84 M80 66L84 71', c, o);
    case 'fairdate-streamer-falls':
      return renderShowTexture('M25 10C50 30 10 50 35 70Q44 79 35 90 M50 10C75 30 35 50 60 70Q69 79 60 90 M75 10C100 30 60 50 85 70', c, o);
    case 'fairdate-carousel-flutes':
      return renderShowTexture('M25 10V90 M31 10V90 M47 10V90 M53 10V90 M69 10V90 M75 10V90 M24 35L32 27 M46 61L54 53 M68 82L76 74', c, o);
    case 'fairdate-queue-zigzags':
      return renderShowTexture('M15 25H83L17 44H83L17 63H83L17 82H85', c, o);
    case 'paintdate-brush-sweeps':
      return renderShowTexture('M11 33Q45 13 87 26 M13 38Q47 18 89 31 M11 68Q45 48 87 61 M13 73Q47 53 89 66', c, o);
    case 'paintdate-canvas-weft':
      return renderShowTexture('M10 27H90 M10 50H90 M10 73H90 M26 10V90 M50 10V90 M74 10V90 M23 24L29 30 M47 47L53 53 M71 70L77 76', c, o);
    case 'paintdate-palette-scrapes':
      return renderShowTexture('M20 31L75 20 M20 36L64 27 M26 55L81 44 M26 60L70 51 M18 79L73 68 M18 84L62 75', c, o);
    case 'paintdate-wet-drags':
      return renderShowTexture('M28 12V61Q28 68 32 61V36 M48 12V80Q48 88 52 80V52 M68 12V48Q68 56 72 48V25', c, o);
    case 'paintdate-pencil-hatching':
      return renderShowTexture('M22 38L42 18 M29 38L49 18 M36 38L56 18 M43 38L63 18 M32 80L64 48 M39 80L71 48 M46 80L78 48 M53 80L85 48', c, o);

    // Places: original textures, with a different visual grammar for each location.
    case 'auckland-harbour-currents':
      return renderShowTexture('M12 28Q32 39 52 28T88 28 M18 46Q38 57 58 46T88 46 M12 68Q32 79 52 68T88 68', c, o);
    case 'auckland-notebook-rules':
      return renderShowTexture('M25 12V88 M12 31H88 M12 45H88 M12 59H88 M12 73H88', c, o);
    case 'auckland-volcanic-contours':
      return renderShowTexture('M12 69Q50 9 88 69 M19 73Q50 24 81 73 M26 77Q50 39 74 77', c, o);
    case 'auckland-fern-veins':
      return renderShowTexture('M30 82L64 18 M37 68L23 54 M37 68L57 64 M46 51L32 37 M46 51L66 47 M55 34L43 22 M55 34L74 30', c, o);
    case 'auckland-sail-stitches':
      return renderShowTexture('M28 15L70 82 M23 24L28 32 M34 42L39 50 M45 60L50 68 M60 15L28 82 M61 33L57 41 M50 56L46 64', c, o);
    case 'seattle-slanting-rain':
      return renderShowTexture('M25 19L20 33 M49 13L44 27 M74 24L69 38 M37 44L32 58 M62 48L57 62 M24 71L19 85 M79 67L74 81', c, o);
    case 'seattle-ferry-wakes':
      return renderShowTexture('M50 18L18 82 M50 18L82 82 M50 36L33 80 M50 36L67 80 M50 56V82', c, o);
    case 'seattle-flight-trails':
      return renderShowTexture('M13 67C34 68 20 22 54 27S78 45 88 15 M16 76C43 80 31 42 68 50', c, o);
    case 'seattle-pier-planks':
      return renderShowTexture('M12 24H88 M12 42H88 M12 60H88 M12 78H88 M36 24V42 M65 42V60 M30 60V78', c, o);
    case 'seattle-cloud-bands':
      return renderShowTexture('M14 30Q22 22 37 28T66 28Q78 20 88 28 M22 52Q35 42 49 50T81 50 M12 73Q25 63 43 71T74 71', c, o);
    case 'mumbai-seafront-breeze':
      return renderShowTexture('M12 32C34 15 65 49 88 30 M12 39C34 22 65 56 88 37 M12 67C34 50 65 84 88 65', c, o);
    case 'mumbai-rail-routes':
      return renderShowTexture('M30 12V88 M35 12V88 M64 12V46L82 64V88 M69 12V44L87 62V88 M25 30H40 M25 62H40 M59 27H74', c, o);
    case 'mumbai-paving-joints':
      return renderShowTexture('M12 30H88 M12 55H88 M12 80H88 M28 12V30 M62 12V30 M45 30V55 M28 55V80 M62 55V80', c, o);
    case 'mumbai-snack-paper':
      return renderShowTexture('M15 30L66 15L85 70L34 85Z M15 30L50 48L66 15 M34 85L50 48L85 70 M26 35L39 31 M31 42L43 38 M59 59L73 55', c, o);
    case 'mumbai-monsoon-streaks':
      return renderShowTexture('M23 15L35 43 M45 13L57 41 M67 18L79 46 M19 52L31 80 M43 56L55 84 M67 53L79 81', c, o);
    case 'london-thames-flow':
      return renderShowTexture('M12 26C32 57 68 3 88 34 M12 41C32 72 68 18 88 49 M12 63C32 94 68 40 88 71', c, o);
    case 'london-bus-route':
      return renderShowTexture('M22 14V36H72V63H37V86 M28 14V30H78V69H43V86', c, o);
    case 'london-stone-courses':
      return renderShowTexture('M12 26H88 M12 44H88 M12 62H88 M12 80H88 M35 12V26 M65 26V44 M35 44V62 M65 62V80', c, o);
    case 'london-clock-ticks':
      return renderShowTexture('M29 23L34 29 M48 19V27 M67 23L62 29 M26 46H34 M66 46H74 M29 70L35 64 M48 74V66 M67 70L61 64', c, o);
    case 'london-shop-awning':
      return renderShowTexture('M20 12V88 M26 12V88 M44 12V88 M50 12V88 M68 12V88 M74 12V88 M20 40H26 M44 62H50 M68 30H74', c, o);
    case 'egypt-nile-currents':
      return renderShowTexture('M12 33Q30 19 50 33T88 33 M12 39Q30 25 50 39T88 39 M12 65Q30 51 50 65T88 65 M12 71Q30 57 50 71T88 71', c, o);
    case 'egypt-sand-ridges':
      return renderShowTexture('M12 39Q46 11 88 38 M12 47Q46 19 88 46 M12 55Q46 27 88 54 M12 72Q61 49 88 71', c, o);
    case 'egypt-limestone-joints':
      return renderShowTexture('M12 32H88 M12 65H88 M41 12V32 M68 32V65 M29 65V88', c, o);
    case 'egypt-courtyard-paving':
      return renderShowTexture('M12 27H88 M12 50H88 M12 73H88 M27 12L38 88 M50 12V88 M73 12L62 88', c, o);
    case 'egypt-museum-linen':
      return renderShowTexture('M20 12L24 88 M40 12L44 88 M60 12L64 88 M80 12L84 88 M12 28L88 24 M12 53L88 49 M12 78L88 74', c, o);

    // Little Moments: textures follow the photographed materials, not shared numeric templates.
    case 'windowseat-runway-dashes':
      return renderShowTexture('M36 10V90 M64 10V90 M50 13V25 M50 38V50 M50 63V75 M41 31H45 M55 56H59 M41 81H45', c, o);
    case 'windowseat-cabin-seams':
      return renderShowTexture('M11 30Q50 16 89 30 M11 67Q50 53 89 67 M31 24V61 M69 24V61 M30 70V88 M70 70V88', c, o);
    case 'windowseat-wing-rivets':
      return renderShowTexture('M12 72L87 25 M12 80L87 33 M28 57L31 61 M43 48L46 52 M58 39L61 43 M73 30L76 34', c, o);
    case 'windowseat-baggage-belt':
      return renderShowTexture('M12 35H70L88 53L53 88 M12 44H66L76 54L47 83 M24 35V44 M41 35V44 M58 35V44 M68 66L74 72 M56 78L62 84', c, o);
    case 'windowseat-altitude-trails':
      return renderShowTexture('M12 78C37 78 46 20 88 20 M12 84C42 84 51 26 88 26 M22 61H31 M39 39H48 M64 17H73', c, o);
    case 'sweetstops-waffle-weave':
      return renderShowTexture('M12 35L65 88 M12 58L42 88 M23 12L88 77 M46 12L88 54 M69 12L88 31 M12 65L65 12 M12 42L42 12 M23 88L88 23 M46 88L88 46 M69 88L88 69', c, o);
    case 'sweetstops-chocolate-drizzle':
      return renderShowTexture('M13 29C28 12 39 48 53 30S77 12 87 28 M13 52C28 35 39 71 53 53S77 35 87 51 M13 75C28 58 39 94 53 76S77 58 87 74', c, o);
    case 'sweetstops-cake-layers':
      return renderShowTexture('M12 26H88 M12 31H88 M12 47H88 M12 52H88 M12 68H88 M12 73H88 M27 31V36 M59 52V57 M42 73V78', c, o);
    case 'sweetstops-cream-ridges':
      return renderShowTexture('M18 77Q35 55 31 22 M25 80Q43 54 38 18 M45 81Q62 55 58 22 M52 83Q70 54 65 18 M72 81Q87 55 83 22', c, o);
    case 'sweetstops-counter-flutes':
      return renderShowTexture('M20 12V88 M25 12V88 M43 12V88 M48 12V88 M66 12V88 M71 12V88 M12 36H88 M12 42H88', c, o);
    case 'slowholiday-water-refractions':
      return renderShowTexture('M12 37L29 29L46 36L64 25L88 33 M12 61L34 50L54 61L73 49L88 56 M24 32L19 53 M46 36L54 61 M73 49L79 77 M19 80L39 72L58 81L79 77', c, o);
    case 'slowholiday-reed-shade':
      return renderShowTexture('M19 11L24 89 M28 11L31 89 M39 11L42 89 M49 11L53 89 M61 11L65 89 M73 11L76 89 M83 11L87 89 M15 38L88 32 M18 70L89 64', c, o);
    case 'slowholiday-deck-joints':
      return renderShowTexture('M12 24L88 42 M12 47L88 65 M12 70L88 88 M38 30L33 52 M67 60L62 82 M22 20L20 25 M78 63L76 68', c, o);
    case 'slowholiday-path-perspective':
      return renderShowTexture('M42 12L20 88 M58 12L80 88 M35 35H65 M28 59H72 M22 82H78 M50 13V35 M39 35L34 59 M58 59L62 82', c, o);
    case 'slowholiday-lounger-webbing':
      return renderShowTexture('M22 18L37 83 M36 15L51 80 M50 12L65 77 M64 12L79 74 M23 29L70 18 M28 48L75 37 M33 67L80 56 M38 86L85 75', c, o);
    case 'fivemore-quilt-stitches':
      return renderShowTexture('M13 33Q31 20 49 33T87 33 M13 65Q31 52 49 65T87 65 M30 14Q18 32 30 50T30 86 M63 14Q51 32 63 50T63 86 M34 35L38 39 M67 67L71 71', c, o);
    case 'fivemore-pillow-creases':
      return renderShowTexture('M16 26L37 39 M16 31L31 40 M84 26L63 39 M84 31L69 40 M16 76L36 62 M84 76L64 62 M40 23Q50 28 60 23 M40 79Q50 74 60 79', c, o);
    case 'fivemore-upholstery-tucks':
      return renderShowTexture('M24 13Q34 32 24 51T24 88 M50 13Q60 32 50 51T50 88 M76 13Q86 32 76 51T76 88 M21 33L27 37 M47 59L53 63 M73 33L79 37', c, o);
    case 'fivemore-blanket-folds':
      return renderShowTexture('M13 70Q35 35 88 34 M13 76Q35 41 88 40 M22 88Q46 57 88 56 M29 88Q49 64 88 63 M42 46L49 53 M65 38L69 44', c, o);
    case 'fivemore-curtain-pleats':
      return renderShowTexture('M20 12C35 39 9 63 24 88 M27 12C42 39 16 63 31 88 M48 12C63 39 37 63 52 88 M55 12C70 39 44 63 59 88 M76 12C91 39 65 63 80 88', c, o);
    case 'littledetour-cobble-fans':
      return renderShowTexture('M13 40Q35 9 57 40 M13 46Q35 21 57 46 M43 76Q65 45 87 76 M43 82Q65 57 87 82 M35 20V28 M22 27L26 33 M48 27L44 33 M65 56V64 M52 63L56 69 M78 63L74 69', c, o);
    case 'littledetour-roof-ribs':
      return renderShowTexture('M13 82L50 15L87 82 M25 82L50 32L75 82 M37 82L50 50L63 82 M26 59H74 M36 41H64 M17 75H83', c, o);
    case 'littledetour-lock-timber':
      return renderShowTexture('M18 13V88 M27 13V88 M43 13V88 M52 13V88 M68 13V88 M77 13V88 M18 27L77 48 M18 56L77 77 M33 14L37 88 M58 14L62 88', c, o);
    case 'littledetour-paving-herringbone':
      return renderShowTexture('M13 30L29 14L45 30L29 46L45 62L29 78 M45 30L61 14L77 30L61 46L77 62L61 78L77 94 M13 62L29 46 M45 62L61 46 M29 78L45 94', c, o);
    case 'littledetour-shop-shutters':
      return renderShowTexture('M20 12V88 M80 12V88 M26 23H74 M26 29H74 M26 41H74 M26 47H74 M26 59H74 M26 65H74 M26 77H74 M26 83H74', c, o);

    // More Little Moments: shared tables, city views, clothes, evening light and albums.
    case 'sharedtable-mat-strands':
      return renderShowTexture('M15 25L85 33 M15 31L85 39 M15 57L85 65 M15 63L85 71 M28 17L22 82 M54 20L48 85 M80 23L74 88', c, o);
    case 'sharedtable-grain-joins':
      return renderShowTexture('M12 28Q35 22 57 29T88 28 M12 35Q36 29 57 36T88 35 M12 64Q43 72 88 64 M12 71Q43 79 88 71 M39 30V65 M70 36V69', c, o);
    case 'sharedtable-runner-darts':
      return renderShowTexture('M32 12L27 88 M68 12L73 88 M38 24L45 31L38 38 M62 43L55 50L62 57 M38 62L45 69L38 76', c, o);
    case 'sharedtable-woven-checks':
      return renderShowTexture('M19 18H39V28H19 M55 18H75V28H55 M31 44H51V54H31 M67 44H87V54H67 M15 70H35V80H15 M51 70H71V80H51 M25 15V31 M61 15V31 M37 41V57 M57 67V83', c, o);
    case 'sharedtable-serving-ribs':
      return renderShowTexture('M16 24Q45 48 84 24 M16 31Q45 55 84 31 M16 60Q55 84 84 60 M16 67Q55 91 84 67 M31 39L28 46 M65 41L68 48', c, o);
    case 'betterview-facade-folds':
      return renderShowTexture('M18 88V24L36 12V76 M36 12L54 25V88 M54 25L72 13V77 M72 13L86 24V88 M18 46L36 34L54 47L72 35L86 46', c, o);
    case 'betterview-horizon-levels':
      return renderShowTexture('M12 72H32V58H45V65H61V43H73V60H88 M12 81H88 M20 32H41 M50 24H82 M29 41H54', c, o);
    case 'betterview-pane-parallax':
      return renderShowTexture('M18 12L31 88 M43 12L49 88 M68 12L67 88 M88 12L82 88 M14 29L86 36 M19 62L83 67 M33 20L38 28 M58 50L63 58', c, o);
    case 'betterview-lift-tracks':
      return renderShowTexture('M26 12V88 M32 12V88 M68 12V88 M74 12V88 M32 29H42 M58 53H68 M32 77H42 M44 16H56 M44 84H56', c, o);
    case 'betterview-street-offsets':
      return renderShowTexture('M12 24H43V38H88 M12 58H29V76H88 M43 12V24 M64 38V58H88 M29 38V58 M53 76V88 M15 44H20 M76 19V27', c, o);
    case 'wearit-scallop-seams':
      return renderShowTexture('M15 25Q23 36 31 25T47 25T63 25T79 25 M15 57Q23 68 31 57T47 57T63 57T79 57 M23 36V42 M55 36V42 M39 68V74 M71 68V74', c, o);
    case 'wearit-diagonal-stitches':
      return renderShowTexture('M19 23L25 29 M28 32L34 38 M37 41L43 47 M46 50L52 56 M55 59L61 65 M64 68L70 74 M73 77L79 83 M46 17L52 23 M55 26L61 32 M64 35L70 41 M73 44L79 50', c, o);
    case 'wearit-running-hems':
      return renderShowTexture('M12 27H88 M12 34H88 M16 30H23 M33 30H40 M50 30H57 M67 30H74 M12 64H88 M12 71H88 M24 67H31 M41 67H48 M58 67H65 M75 67H82', c, o);
    case 'wearit-cap-gores':
      return renderShowTexture('M18 83Q21 39 50 18Q79 39 82 83 M33 84Q32 47 50 18Q68 47 67 84 M50 18V84 M23 66Q50 56 77 66', c, o);
    case 'wearit-pleat-darts':
      return renderShowTexture('M23 13L31 46L22 88 M30 13L36 46L29 88 M49 13L57 46L48 88 M56 13L62 46L55 88 M75 13L83 46L74 88', c, o);
    case 'aftersunset-broken-reflections':
      return renderShowTexture('M27 18V26 M27 34V51 M23 59V69 M29 76V86 M51 13V33 M47 42V53 M53 61V79 M75 25V45 M79 53V63 M73 71V88', c, o);
    case 'aftersunset-wire-sags':
      return renderShowTexture('M12 18Q44 43 88 18 M12 55Q54 80 88 55 M28 28L27 34 M51 31V38 M74 26L76 32 M31 65L30 71 M57 67V74 M78 61L80 67', c, o);
    case 'aftersunset-lit-ledges':
      return renderShowTexture('M15 26H61V31H84 M27 48H85 M15 54H47 M20 76H72V81H88 M24 22V26 M48 22V26 M61 44V48 M38 72V76', c, o);
    case 'aftersunset-glass-streaks':
      return renderShowTexture('M16 58L43 14 M23 60L46 23 M41 83L76 22 M49 84L80 31 M68 87L88 52 M18 76L22 69', c, o);
    case 'aftersunset-dusk-hatching':
      return renderShowTexture('M18 27L34 23 M47 20L63 16 M26 46L42 42 M57 39L78 34 M13 67L32 62 M45 60L63 55 M29 83L49 78 M64 75L85 70', c, o);
    case 'morealbum-paper-hinges':
      return renderShowTexture('M24 13V87 M29 13V87 M65 13V87 M70 13V87 M29 30L39 26 M55 61L65 57 M29 78L39 74', c, o);
    case 'morealbum-proof-marks':
      return renderShowTexture('M27 21V35 M20 28H34 M67 51V65 M60 58H74 M37 71V83 M31 77H43 M59 19H78 M18 55H36', c, o);
    case 'morealbum-page-curls':
      return renderShowTexture('M15 30Q44 15 83 27L77 38Q48 27 19 42 M17 64Q49 51 86 65L79 77Q48 64 21 78 M74 30L77 38 M76 68L79 77', c, o);
    case 'morealbum-trim-guides':
      return renderShowTexture('M22 18V31H35 M65 18H78V31 M22 69V82H35 M65 82H78V69 M42 24H48 M53 76H59 M28 45V51 M72 45V51', c, o);
    case 'morealbum-negative-gutters':
      return renderShowTexture('M12 34H88 M12 40H88 M12 67H88 M12 73H88 M31 14V27 M37 47V60 M61 14V27 M67 47V60 M25 80V88 M72 80V88', c, o);
    case 'foreverbegan-wall-lattice':
      return renderShowTexture('M12 31L31 12 M12 69L69 12 M31 88L88 31 M69 88L88 69 M31 12L88 69 M12 31L69 88 M12 69L31 88 M69 12L88 31', c, o);
    case 'foreverbegan-velvet-pile':
      return renderShowTexture('M20 18V24 M34 26V32 M48 18V24 M62 26V32 M76 18V24 M27 44V50 M41 52V58 M55 44V50 M69 52V58 M20 70V76 M34 78V84 M48 70V76 M62 78V84 M76 70V76', c, o);
    case 'foreverbegan-carpet-chevrons':
      return renderShowTexture('M14 28L20 22L26 28 M32 28L38 22L44 28 M50 28L56 22L62 28 M68 28L74 22L80 28 M23 53L29 47L35 53 M41 53L47 47L53 53 M59 53L65 47L71 53 M14 78L20 72L26 78 M32 78L38 72L44 78 M50 78L56 72L62 78 M68 78L74 72L80 78', c, o);
    case 'foreverbegan-sequin-zigzag':
      return renderShowTexture('M12 30L22 22L32 30L42 22L52 30L62 22L72 30L82 22L88 26 M12 60L22 52L32 60L42 52L52 60L62 52L72 60L82 52L88 56 M12 84L22 78L32 84L42 78L52 84L62 78L72 84L82 78L88 81', c, o);
    case 'foreverbegan-filigree-vines':
      return renderShowTexture('M14 80Q30 50 50 56Q70 62 86 22 M24 63Q20 55 27 52 M40 56Q38 48 45 47 M63 58Q66 50 73 52 M76 40Q82 36 80 30 M14 30Q28 18 44 24', c, o);

    default: return '';
  }
}

function renderRing(attr) {
  const c = attr.color;
  switch (attr.style) {
    // ── Azulejo ──
    case 'solid':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="5"/>`;
    case 'dashed':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="8 5"/>`;
    case 'double':
      return `<rect x="3" y="3" width="94" height="94" rx="7" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<rect x="9" y="9" width="82" height="82" rx="4" fill="none" stroke="${c}" stroke-width="2.5"/>`;
    // ── Celestial ──
    case 'glow':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="8" opacity="0.6"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.6"/>`;
    case 'dotted':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="3 5"/>`;
    case 'eclipse':
      return `<path d="M50,4 A46,46 0 1,1 50,96" fill="none" stroke="${c}" stroke-width="4"/>` +
             `<path d="M50,96 A46,46 0 0,1 50,4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    // ── Garden ──
    case 'vine':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<circle cx="20" cy="4" r="4" fill="${c}" opacity="0.6"/>` +
             `<circle cx="50" cy="4" r="3" fill="${c}" opacity="0.6"/>` +
             `<circle cx="80" cy="4" r="4" fill="${c}" opacity="0.6"/>` +
             `<circle cx="20" cy="96" r="3" fill="${c}" opacity="0.6"/>` +
             `<circle cx="50" cy="96" r="4" fill="${c}" opacity="0.6"/>` +
             `<circle cx="80" cy="96" r="3" fill="${c}" opacity="0.6"/>`;
    case 'thorn':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<polygon points="25,2 28,8 22,8" fill="${c}"/>` +
             `<polygon points="50,2 53,8 47,8" fill="${c}"/>` +
             `<polygon points="75,2 78,8 72,8" fill="${c}"/>` +
             `<polygon points="25,98 28,92 22,92" fill="${c}"/>` +
             `<polygon points="50,98 53,92 47,92" fill="${c}"/>` +
             `<polygon points="75,98 78,92 72,92" fill="${c}"/>`;
    case 'ribbon':
      return `<rect x="2" y="2" width="96" height="96" rx="6" fill="none" stroke="${c}" stroke-width="5" opacity="0.6"/>` +
             `<rect x="7" y="7" width="86" height="86" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.8"/>`;
    // ── Deco ──
    case 'thick-thin':
      return `<rect x="3" y="3" width="94" height="94" rx="7" fill="none" stroke="${c}" stroke-width="5"/>` +
             `<rect x="11" y="11" width="78" height="78" rx="3" fill="none" stroke="${c}" stroke-width="2.5"/>`;
    case 'dotted-line':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="2 4 8 4"/>`;
    case 'fillet':
      return `<rect x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="${c}" stroke-width="4"/>`;
    // ── Mosaic ──
    case 'rope':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="1 3"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'notched':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="14 6" opacity="0.6"/>`;
    case 'inset':
      return `<rect x="6" y="6" width="88" height="88" rx="5" fill="none" stroke="${c}" stroke-width="2.5"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="3" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<rect x="18" y="18" width="64" height="64" rx="2" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    // ── Candy ──
    case 'frosting':
      return `<path d="M4,8 Q15,2 25,8 Q35,14 45,8 Q55,2 65,8 Q75,14 85,8 Q92,4 96,8 L96,4 L4,4 Z" fill="${c}" opacity="0.6"/>` +
             `<path d="M4,92 Q15,98 25,92 Q35,86 45,92 Q55,98 65,92 Q75,86 85,92 Q92,96 96,92 L96,96 L4,96 Z" fill="${c}" opacity="0.6"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'licorice':
      return `<rect x="3" y="3" width="94" height="94" rx="7" fill="none" stroke="${c}" stroke-width="7"/>` +
             `<rect x="3" y="3" width="94" height="94" rx="7" fill="none" stroke="white" stroke-width="2.5" opacity="0.6"/>`;
    case 'candy-dots': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3"/>`;
      const pos = [20,35,50,65,80];
      for (const p of pos) {
        s += `<circle cx="${p}" cy="4" r="3" fill="${c}"/>`;
        s += `<circle cx="${p}" cy="96" r="3" fill="${c}"/>`;
        s += `<circle cx="4" cy="${p}" r="3" fill="${c}"/>`;
        s += `<circle cx="96" cy="${p}" r="3" fill="${c}"/>`;
      }
      return s;
    }
    // ── Noir ──
    case 'sharp':
      return `<rect x="3" y="3" width="94" height="94" fill="none" stroke="${c}" stroke-width="4"/>`;
    case 'etched':
      return `<rect x="4" y="4" width="92" height="92" fill="none" stroke="${c}" stroke-width="2.5"/>` +
             `<rect x="8" y="8" width="84" height="84" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<rect x="12" y="12" width="76" height="76" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'shadow':
      return `<rect x="6" y="6" width="92" height="92" rx="4" fill="${c}" opacity="0.6"/>` +
             `<rect x="3" y="3" width="92" height="92" rx="4" fill="none" stroke="${c}" stroke-width="3"/>`;
    // ── Sepia ──
    case 'ornate':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<rect x="10" y="10" width="80" height="80" rx="3" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<circle cx="10" cy="10" r="3" fill="${c}" opacity="0.6"/>` +
             `<circle cx="90" cy="10" r="3" fill="${c}" opacity="0.6"/>` +
             `<circle cx="10" cy="90" r="3" fill="${c}" opacity="0.6"/>` +
             `<circle cx="90" cy="90" r="3" fill="${c}" opacity="0.6"/>`;
    case 'worn':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="12 3 4 3"/>`;
    case 'gilded':
      return `<rect x="3" y="3" width="94" height="94" rx="8" fill="none" stroke="${c}" stroke-width="5"/>` +
             `<rect x="8" y="8" width="84" height="84" rx="5" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    // ── Neon ──
    case 'neon-glow':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="8" opacity="0.6"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.8"/>`;
    case 'pulse':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="14 8"/>`;
    case 'wireframe':
      return `<path d="M4,20 L4,4 L20,4" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<path d="M80,4 L96,4 L96,20" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<path d="M96,80 L96,96 L80,96" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<path d="M20,96 L4,96 L4,80" fill="none" stroke="${c}" stroke-width="3"/>`;
    // ── Tropical ──
    case 'lei': {
      let s = '';
      const positions = [
        [20,4],[35,4],[50,4],[65,4],[80,4],
        [96,20],[96,35],[96,50],[96,65],[96,80],
        [80,96],[65,96],[50,96],[35,96],[20,96],
        [4,80],[4,65],[4,50],[4,35],[4,20]
      ];
      for (const [x,y] of positions) s += `<circle cx="${x}" cy="${y}" r="4" fill="${c}" opacity="0.6"/>`;
      return s;
    }
    case 'rope-twist':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4"/>` +
             `<rect x="7" y="7" width="86" height="86" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'shell-border': {
      let s = '';
      for (let i = 0; i < 6; i++) {
        const x = 10 + i * 16;
        s += `<path d="M${x},4 A8,8 0 0,1 ${x+16},4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
        s += `<path d="M${x},96 A8,8 0 0,0 ${x+16},96" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      }
      for (let i = 0; i < 6; i++) {
        const y = 10 + i * 16;
        s += `<path d="M4,${y} A8,8 0 0,0 4,${y+16}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
        s += `<path d="M96,${y} A8,8 0 0,1 96,${y+16}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      }
      return s;
    }

    // ── Indian ──
    case 'zari-border':
      return `<rect x="4" y="4" width="92" height="92" rx="4" fill="none" stroke="${c}" stroke-width="5" opacity="0.7"/>` +
             `<rect x="9" y="9" width="82" height="82" rx="2" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="4,3" opacity="0.6"/>`;
    case 'kolam': {
      let s = `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      for (let i = 0; i < 10; i++) {
        const pos = 10 + i * 9;
        s += `<circle cx="${pos}" cy="6" r="1.5" fill="${c}" opacity="0.6"/>`;
        s += `<circle cx="${pos}" cy="94" r="1.5" fill="${c}" opacity="0.6"/>`;
        s += `<circle cx="6" cy="${pos}" r="1.5" fill="${c}" opacity="0.6"/>`;
        s += `<circle cx="94" cy="${pos}" r="1.5" fill="${c}" opacity="0.6"/>`;
      }
      return s;
    }
    case 'thread-wrap':
      return `<rect x="4" y="4" width="92" height="92" rx="3" fill="none" stroke="${c}" stroke-width="3" opacity="0.6"/>` +
             `<rect x="8" y="8" width="84" height="84" rx="2" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<rect x="11" y="11" width="78" height="78" rx="1" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;

    // ── Bollywood ──
    case 'marquee-lights': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      for (let i = 0; i < 8; i++) {
        const pos = 10 + i * 11.5;
        s += `<circle cx="${pos}" cy="4" r="2.5" fill="${c}" opacity="${i%2===0?0.7:0.3}"/>`;
        s += `<circle cx="${pos}" cy="96" r="2.5" fill="${c}" opacity="${i%2===0?0.3:0.7}"/>`;
        s += `<circle cx="4" cy="${pos}" r="2.5" fill="${c}" opacity="${i%2===0?0.7:0.3}"/>`;
        s += `<circle cx="96" cy="${pos}" r="2.5" fill="${c}" opacity="${i%2===0?0.3:0.7}"/>`;
      }
      return s;
    }
    case 'bollywood-arch':
      return `<path d="M10,92 L10,30 Q50,2 90,30 L90,92" fill="none" stroke="${c}" stroke-width="3" opacity="0.6"/>` +
             `<path d="M16,92 L16,34 Q50,10 84,34 L84,92" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'sequin-border': {
      let s = '';
      const rng = mulberry32(c.charCodeAt(1));
      for (let i = 0; i < 30; i++) {
        const side = Math.floor(rng() * 4);
        let x, y;
        if (side === 0) { x = 6 + rng()*86; y = 3 + rng()*8; }
        else if (side === 1) { x = 6 + rng()*86; y = 89 + rng()*8; }
        else if (side === 2) { x = 3 + rng()*8; y = 6 + rng()*86; }
        else { x = 89 + rng()*8; y = 6 + rng()*86; }
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1+rng()*2).toFixed(1)}" fill="${c}" opacity="${(0.3+rng()*0.5).toFixed(2)}"/>`;
      }
      return s;
    }

    // ── Arithmetic ──
    case 'ruler-marks': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="3" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      for (let i = 0; i < 10; i++) {
        const pos = 10 + i * 9;
        const h = i % 5 === 0 ? 8 : 4;
        s += `<line x1="${pos}" y1="4" x2="${pos}" y2="${4+h}" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
        s += `<line x1="${pos}" y1="96" x2="${pos}" y2="${96-h}" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      }
      return s;
    }
    case 'protractor':
      return `<rect x="6" y="6" width="88" height="88" rx="3" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M10,90 A56,56 0 0,1 90,90" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M20,90 A40,40 0 0,1 80,90" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'bracket-border':
      return `<path d="M20,6 L8,6 L8,94 L20,94" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M80,6 L92,6 L92,94 L80,94" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;

    // ── Sky ──
    case 'cloud-border': {
      let s = '';
      for (let i = 0; i < 8; i++) {
        const x = 10 + i * 12;
        s += `<circle cx="${x}" cy="6" r="${4 + (i%2)*2}" fill="${c}" opacity="0.6"/>`;
        s += `<circle cx="${x}" cy="94" r="${4 + ((i+1)%2)*2}" fill="${c}" opacity="0.6"/>`;
      }
      for (let i = 0; i < 7; i++) {
        const y = 14 + i * 12;
        s += `<circle cx="6" cy="${y}" r="${3.5 + (i%2)*1.5}" fill="${c}" opacity="0.6"/>`;
        s += `<circle cx="94" cy="${y}" r="${3.5 + ((i+1)%2)*1.5}" fill="${c}" opacity="0.6"/>`;
      }
      return s;
    }
    case 'rainbow-ring': {
      const rc = ['#e53935','#ff9800','#fdd835','#4caf50','#2196f3','#7b1fa2'];
      let s = '';
      for (let i = 0; i < 6; i++) {
        const inset = 4 + i * 1.5;
        const size = 92 - i * 3;
        s += `<rect x="${inset}" y="${inset}" width="${size}" height="${size}" rx="3" fill="none" stroke="${rc[i]}" stroke-width="2.5" opacity="0.6"/>`;
      }
      return s;
    }
    case 'breeze-dash':
      return `<rect x="5" y="5" width="90" height="90" rx="4" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="8,4" opacity="0.6"/>` +
             `<rect x="9" y="9" width="82" height="82" rx="3" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="4,6" opacity="0.6"/>`;

    // ── Street Food ──
    case 'pretzel-twist':
      return `<rect x="5" y="5" width="90" height="90" rx="5" fill="none" stroke="${c}" stroke-width="4.5" opacity="0.85"/>` +
             `<circle cx="15" cy="15" r="7" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.75"/>` +
             `<circle cx="85" cy="15" r="7" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.75"/>` +
             `<circle cx="15" cy="85" r="7" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.75"/>` +
             `<circle cx="85" cy="85" r="7" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.75"/>` +
             `<path d="M21,15 Q50,8 79,15" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M21,85 Q50,92 79,85" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'sauce-drizzle':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.8"/>` +
             `<path d="M10,10 Q30,6 50,12 Q70,18 90,10" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>` +
             `<path d="M10,90 Q30,94 50,88 Q70,82 90,90" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>` +
             `<path d="M10,10 Q6,30 12,50 Q18,70 10,90" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>` +
             `<path d="M90,10 Q94,30 88,50 Q82,70 90,90" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>`;
    case 'chopstick-border':
      return `<line x1="6" y1="6" x2="94" y2="6" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>` +
             `<line x1="8" y1="11" x2="92" y2="11" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>` +
             `<line x1="6" y1="94" x2="94" y2="94" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>` +
             `<line x1="8" y1="89" x2="92" y2="89" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>` +
             `<line x1="6" y1="6" x2="6" y2="94" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>` +
             `<line x1="94" y1="6" x2="94" y2="94" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>`;

    // ── Arctic ──
    case 'frost-border':
      return `<rect x="5" y="5" width="90" height="90" rx="5" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M15,5 L15,12 M30,5 L30,10 M50,5 L50,13 M70,5 L70,10 M85,5 L85,12" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M15,95 L15,88 M30,95 L30,90 M50,95 L50,87 M70,95 L70,90 M85,95 L85,88" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M5,15 L12,15 M5,50 L13,50 M5,85 L12,85" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M95,15 L88,15 M95,50 L87,50 M95,85 L88,85" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'icicle-ring':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<polygon points="15,6 18,16 12,16" fill="${c}" opacity="0.6"/>` +
             `<polygon points="35,6 38,18 32,18" fill="${c}" opacity="0.6"/>` +
             `<polygon points="55,6 58,14 52,14" fill="${c}" opacity="0.6"/>` +
             `<polygon points="75,6 78,17 72,17" fill="${c}" opacity="0.6"/>` +
             `<polygon points="15,94 18,84 12,84" fill="${c}" opacity="0.6"/>` +
             `<polygon points="50,94 53,85 47,85" fill="${c}" opacity="0.6"/>` +
             `<polygon points="80,94 83,86 77,86" fill="${c}" opacity="0.6"/>`;
    case 'snowdrift-edge':
      return `<path d="M5,10 Q20,5 35,10 Q50,15 65,8 Q80,3 95,10" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M5,90 Q20,95 35,90 Q50,85 65,92 Q80,97 95,90" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M10,5 Q5,20 10,35 Q15,50 8,65 Q3,80 10,95" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M90,5 Q95,20 90,35 Q85,50 92,65 Q97,80 90,95" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;

    // ── Apps ──
    case 'app-border':
      return `<rect x="6" y="6" width="88" height="88" rx="14" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>`;
    case 'rounded-badge':
      return `<rect x="8" y="8" width="84" height="84" rx="20" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="17" fill="none" stroke="${c}" stroke-width="1" opacity="0.3"/>`;
    case 'pill-outline':
      return `<rect x="6" y="20" width="88" height="60" rx="30" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>`;

    // ── Laundry ──
    case 'stitched':
      return `<rect x="7" y="7" width="86" height="86" rx="6" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="5,3" opacity="0.7"/>`;
    case 'hemline':
      return `<rect x="6" y="6" width="88" height="88" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.6"/>` +
             `<rect x="10" y="10" width="80" height="80" rx="4" fill="none" stroke="${c}" stroke-width="1" opacity="0.3"/>`;
    case 'fold-crease':
      return `<path d="M10,5 L90,5 L95,10 L95,90 L90,95 L10,95 L5,90 L5,10 Z" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<line x1="50" y1="5" x2="50" y2="95" stroke="${c}" stroke-width="0.8" opacity="0.25"/>`;

    // ── Jeweler ──
    case 'band-ring':
      return `<circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="4" opacity="0.7"/>` +
             `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="1" opacity="0.3"/>`;
    case 'prong-setting':
      return `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<line x1="50" y1="6" x2="50" y2="14" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<line x1="50" y1="86" x2="50" y2="94" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<line x1="6" y1="50" x2="14" y2="50" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<line x1="86" y1="50" x2="94" y2="50" stroke="${c}" stroke-width="2.5" opacity="0.7"/>`;
    case 'filigree-band':
      return `<circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.4"/>` +
             `<path d="M18,18 Q50,30 82,18" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.3"/>` +
             `<path d="M18,82 Q50,70 82,82" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.3"/>`;

    // ── Royal Court ──
    case 'crown-points':
      return `<rect x="6" y="12" width="88" height="82" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<polygon points="6,12 20,5 34,12 50,3 66,12 80,5 94,12" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>`;
    case 'royal-chain':
      return `<rect x="8" y="8" width="84" height="84" rx="6" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="8,4" opacity="0.7"/>`;
    case 'ermine-trim':
      return `<rect x="6" y="6" width="88" height="88" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.6"/>` +
             `<line x1="20" y1="6" x2="20" y2="12" stroke="${c}" stroke-width="2" opacity="0.5"/>` +
             `<line x1="40" y1="6" x2="40" y2="12" stroke="${c}" stroke-width="2" opacity="0.5"/>` +
             `<line x1="60" y1="6" x2="60" y2="12" stroke="${c}" stroke-width="2" opacity="0.5"/>` +
             `<line x1="80" y1="6" x2="80" y2="12" stroke="${c}" stroke-width="2" opacity="0.5"/>` +
             `<line x1="20" y1="88" x2="20" y2="94" stroke="${c}" stroke-width="2" opacity="0.5"/>` +
             `<line x1="40" y1="88" x2="40" y2="94" stroke="${c}" stroke-width="2" opacity="0.5"/>` +
             `<line x1="60" y1="88" x2="60" y2="94" stroke="${c}" stroke-width="2" opacity="0.5"/>` +
             `<line x1="80" y1="88" x2="80" y2="94" stroke="${c}" stroke-width="2" opacity="0.5"/>`;

    // ── Origami ──
    case 'mountain-fold':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7" stroke-dasharray="6,2"/>`;
    case 'valley-fold':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7" stroke-dasharray="2,4"/>`;
    case 'pleated':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="3" opacity="0.65"/>` +
             `<line x1="6" y1="30" x2="94" y2="30" stroke="${c}" stroke-width="1.5" opacity="0.4"/>` +
             `<line x1="6" y1="70" x2="94" y2="70" stroke="${c}" stroke-width="1.5" opacity="0.4"/>`;

    // ── Apothecary ──
    case 'herb-wrap':
      return `<rect x="6" y="6" width="88" height="88" rx="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<path d="M10,6 Q6,20 14,20 Q6,30 14,34" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.5"/>` +
             `<path d="M86,94 Q94,80 86,80 Q94,70 86,66" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.5"/>`;
    case 'wax-seal-ring':
      return `<rect x="8" y="8" width="84" height="84" rx="42" fill="none" stroke="${c}" stroke-width="3" opacity="0.65"/>` +
             `<rect x="14" y="14" width="72" height="72" rx="36" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.4"/>`;
    case 'smoke-wisp':
      return `<path d="M6,50 Q20,20 50,6 Q80,20 94,50 Q80,80 50,94 Q20,80 6,50Z" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<path d="M20,50 Q35,30 50,20 Q65,30 80,50 Q65,70 50,80 Q35,70 20,50Z" fill="none" stroke="${c}" stroke-width="1" opacity="0.3"/>`;

    // ── Circus ──
    case 'ticket-edge':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<circle cx="6" cy="30" r="3" fill="#fff" stroke="${c}" stroke-width="1.5" opacity="0.6"/>` +
             `<circle cx="6" cy="70" r="3" fill="#fff" stroke="${c}" stroke-width="1.5" opacity="0.6"/>` +
             `<circle cx="94" cy="30" r="3" fill="#fff" stroke="${c}" stroke-width="1.5" opacity="0.6"/>` +
             `<circle cx="94" cy="70" r="3" fill="#fff" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`;
    case 'bunting-border':
      return `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<path d="M10,6 L18,14 L26,6 L34,14 L42,6 L50,14 L58,6 L66,14 L74,6 L82,14 L90,6" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.5"/>` +
             `<path d="M10,94 L18,86 L26,94 L34,86 L42,94 L50,86 L58,94 L66,86 L74,94 L82,86 L90,94" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.5"/>`;
    case 'circus-rope':
      return `<rect x="6" y="6" width="88" height="88" rx="6" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.6" stroke-dasharray="4,4"/>`;

    // ── Luau ──
    case 'rope-braid':
      return `<rect x="5" y="5" width="90" height="90" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.65" stroke-dasharray="6,3"/>` +
             `<rect x="9" y="9" width="82" height="82" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.5" stroke-dasharray="3,6"/>`;
    case 'bamboo-frame':
      return `<rect x="4" y="4" width="92" height="92" rx="3" fill="none" stroke="${c}" stroke-width="4" opacity="0.65"/>` +
             `<line x1="4" y1="30" x2="96" y2="30" stroke="${c}" stroke-width="0.8" opacity="0.3"/>` +
             `<line x1="4" y1="70" x2="96" y2="70" stroke="${c}" stroke-width="0.8" opacity="0.3"/>`;
    case 'flower-lei':
      return `<rect x="5" y="5" width="90" height="90" rx="8" fill="none" stroke="${c}" stroke-width="3" opacity="0.6"/>` +
             `<circle cx="50" cy="5" r="3" fill="${c}" opacity="0.5"/>` +
             `<circle cx="50" cy="95" r="3" fill="${c}" opacity="0.5"/>` +
             `<circle cx="5" cy="50" r="3" fill="${c}" opacity="0.5"/>` +
             `<circle cx="95" cy="50" r="3" fill="${c}" opacity="0.5"/>`;

    // ── Skyline ──
    case 'skyline-steel':
      return `<rect x="6" y="6" width="88" height="88" rx="5" fill="none" stroke="${c}" stroke-width="4" opacity="0.7"/>` +
             `<line x1="18" y1="6" x2="28" y2="6" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="72" y1="6" x2="82" y2="6" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="18" y1="94" x2="28" y2="94" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="72" y1="94" x2="82" y2="94" stroke="${c}" stroke-width="2.5" opacity="0.65"/>`;
    case 'skyline-glass':
      return `<rect x="6" y="6" width="88" height="88" rx="6" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.65"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'skyline-concrete':
      return `<rect x="5" y="5" width="90" height="90" rx="4" fill="none" stroke="${c}" stroke-width="5" opacity="0.65"/>` +
             `<line x1="34" y1="5" x2="34" y2="13" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<line x1="66" y1="5" x2="66" y2="13" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<line x1="34" y1="87" x2="34" y2="95" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<line x1="66" y1="87" x2="66" y2="95" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;

    // ── Dusk ──
    case 'dusk-railing': {
      let s = `<rect x="6" y="6" width="88" height="88" rx="5" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.68"/>`;
      for (let x = 18; x <= 82; x += 16) {
        s += `<line x1="${x}" y1="6" x2="${x}" y2="14" stroke="${c}" stroke-width="2.5" opacity="0.62"/>`;
        s += `<line x1="${x}" y1="86" x2="${x}" y2="94" stroke="${c}" stroke-width="2.5" opacity="0.62"/>`;
      }
      return s;
    }
    case 'dusk-neon':
      return `<rect x="7" y="7" width="86" height="86" rx="10" fill="none" stroke="${c}" stroke-width="6" opacity="0.6"/>` +
             `<rect x="11" y="11" width="78" height="78" rx="8" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.72"/>`;
    case 'dusk-fire-escape': {
      let s = `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="3" opacity="0.66" stroke-dasharray="8,5"/>`;
      for (const y of [24, 50, 76]) {
        s += `<line x1="6" y1="${y}" x2="14" y2="${y}" stroke="${c}" stroke-width="2.5" opacity="0.62"/>`;
        s += `<line x1="86" y1="${y}" x2="94" y2="${y}" stroke="${c}" stroke-width="2.5" opacity="0.62"/>`;
      }
      return s;
    }

    // ── Medina ──
    case 'medina-horseshoe':
      return `<rect x="6" y="12" width="88" height="82" rx="5" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.66"/>` +
             `<path d="M36,12 Q36,26 50,26 Q64,26 64,12" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.62" stroke-linecap="round"/>`;
    case 'medina-carved':
      return `<rect x="6" y="6" width="88" height="88" rx="5" fill="none" stroke="${c}" stroke-width="4" opacity="0.68"/>` +
             `<path d="M28,6 L32,12 L36,6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.62"/>` +
             `<path d="M64,6 L68,12 L72,6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.62"/>` +
             `<path d="M28,94 L32,88 L36,94" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.62"/>` +
             `<path d="M64,94 L68,88 L72,94" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.62"/>`;
    case 'medina-zellige':
      return `<rect x="6" y="6" width="88" height="88" rx="5" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.66"/>` +
             `<circle cx="50" cy="6" r="2.5" fill="${c}" opacity="0.62"/>` +
             `<circle cx="50" cy="94" r="2.5" fill="${c}" opacity="0.62"/>` +
             `<circle cx="6" cy="50" r="2.5" fill="${c}" opacity="0.62"/>` +
             `<circle cx="94" cy="50" r="2.5" fill="${c}" opacity="0.62"/>`;

    // ── Volt ──
    case 'volt-trace':
      return `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="10 6" opacity="0.7"/>` +
             `<rect x="47" y="6" width="6" height="6" fill="${c}" opacity="0.72"/>` +
             `<rect x="88" y="47" width="6" height="6" fill="${c}" opacity="0.72"/>` +
             `<rect x="47" y="88" width="6" height="6" fill="${c}" opacity="0.72"/>` +
             `<rect x="6" y="47" width="6" height="6" fill="${c}" opacity="0.72"/>`;
    case 'volt-arc':
      return `<path d="M50,10 A40,40 0 0,1 82,26" fill="none" stroke="${c}" stroke-width="4" opacity="0.72" stroke-linecap="round"/>` +
             `<path d="M90,50 A40,40 0 0,1 74,82" fill="none" stroke="${c}" stroke-width="4" opacity="0.72" stroke-linecap="round"/>` +
             `<path d="M50,90 A40,40 0 0,1 18,74" fill="none" stroke="${c}" stroke-width="4" opacity="0.72" stroke-linecap="round"/>` +
             `<path d="M10,50 A40,40 0 0,1 26,18" fill="none" stroke="${c}" stroke-width="4" opacity="0.72" stroke-linecap="round"/>`;
    case 'volt-coil':
      return `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.68"/>` +
             `<circle cx="53" cy="47" r="32" fill="none" stroke="${c}" stroke-width="2.4" opacity="0.58"/>`;

    // ── Glacier ──
    case 'glacier-frost':
      return `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="3" opacity="0.68"/>` +
             `<polygon points="50,4 54,14 46,14" fill="${c}" opacity="0.68"/>` +
             `<polygon points="96,50 86,54 86,46" fill="${c}" opacity="0.68"/>` +
             `<polygon points="50,96 54,86 46,86" fill="${c}" opacity="0.68"/>` +
             `<polygon points="4,50 14,54 14,46" fill="${c}" opacity="0.68"/>` +
             `<polygon points="22,14 28,18 18,24" fill="${c}" opacity="0.6"/>` +
             `<polygon points="86,22 82,28 76,18" fill="${c}" opacity="0.6"/>` +
             `<polygon points="78,86 72,82 82,76" fill="${c}" opacity="0.6"/>` +
             `<polygon points="14,78 18,72 24,82" fill="${c}" opacity="0.6"/>`;
    case 'glacier-crystal':
      return `<polygon points="50,8 84,28 84,72 50,92 16,72 16,28" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.7" stroke-linejoin="round"/>` +
             `<polygon points="50,16 76,31 76,69 50,84 24,69 24,31" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.45" stroke-linejoin="round"/>`;
    case 'glacier-rime':
      return `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="3" opacity="0.66"/>` +
             `<path d="M22,22 L14,14 M22,22 L20,12 M22,22 L12,20" fill="none" stroke="${c}" stroke-width="2" opacity="0.6" stroke-linecap="round"/>` +
             `<path d="M78,22 L86,14 M78,22 L80,12 M78,22 L88,20" fill="none" stroke="${c}" stroke-width="2" opacity="0.6" stroke-linecap="round"/>` +
             `<path d="M22,78 L14,86 M22,78 L12,80 M22,78 L20,88" fill="none" stroke="${c}" stroke-width="2" opacity="0.6" stroke-linecap="round"/>` +
             `<path d="M78,78 L86,86 M78,78 L88,80 M78,78 L80,88" fill="none" stroke="${c}" stroke-width="2" opacity="0.6" stroke-linecap="round"/>`;

    // ── Hanami ──
    case 'hanami-bamboo':
      return `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="14 7" opacity="0.68"/>` +
             `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="1.2" stroke-dasharray="2 19" opacity="0.48"/>`;
    case 'hanami-silk':
      return `<circle cx="50" cy="50" r="39" fill="none" stroke="${c}" stroke-width="3" opacity="0.66"/>` +
             `<path d="M50,12 C56,6 62,6 68,12 C62,16 56,18 50,12 Z" fill="none" stroke="${c}" stroke-width="2" opacity="0.58"/>` +
             `<path d="M88,50 C94,44 94,38 88,32 C84,38 82,44 88,50 Z" fill="none" stroke="${c}" stroke-width="2" opacity="0.58"/>` +
             `<path d="M50,88 C44,94 38,94 32,88 C38,84 44,82 50,88 Z" fill="none" stroke="${c}" stroke-width="2" opacity="0.58"/>` +
             `<path d="M12,50 C6,56 6,62 12,68 C16,62 18,56 12,50 Z" fill="none" stroke="${c}" stroke-width="2" opacity="0.58"/>`;
    case 'hanami-wave':
      return `<path d="M50,10 C62,12 72,18 80,28 C88,36 92,48 90,60 C88,72 82,82 72,88 C60,92 48,92 36,88 C24,84 14,74 10,62 C8,50 10,38 18,28 C26,18 36,12 50,10 Z" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.68" stroke-linejoin="round"/>` +
             `<path d="M50,18 C60,20 68,25 74,33 C80,40 83,50 82,60 C80,69 74,77 66,82 C56,85 46,85 36,82 C27,79 20,72 18,63 C17,52 18,42 24,34 C30,26 39,20 50,18 Z" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.42" stroke-linejoin="round"/>`;

    // ── London ──
    case 'lon-brickarch':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.7"/>` +
             `<line x1="26" y1="4" x2="26" y2="16" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="50" y1="4" x2="50" y2="16" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="74" y1="4" x2="74" y2="16" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="26" y1="84" x2="26" y2="96" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="50" y1="84" x2="50" y2="96" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<line x1="74" y1="84" x2="74" y2="96" stroke="${c}" stroke-width="2.5" opacity="0.65"/>`;
    case 'lon-railing': {
      let s = `<rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>`;
      for (let x = 16; x <= 84; x += 12) s += `<line x1="${x}" y1="6" x2="${x}" y2="16" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      return s;
    }
    case 'lon-roundelband':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<circle cx="50" cy="4" r="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<circle cx="50" cy="96" r="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<circle cx="4" cy="50" r="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>` +
             `<circle cx="96" cy="50" r="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>`;

    // ── Tokyo ──
    case 'tok-lanternband': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>`;
      for (const x of [26, 50, 74]) s += `<rect x="${x-4}" y="2" width="8" height="12" rx="3" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.65"/>`;
      return s;
    }
    case 'tok-waveborder':
      return `<path d="M4,14 q11,-8 22,0 t22,0 t22,0 t22,0" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<path d="M4,86 q11,-8 22,0 t22,0 t22,0 t22,0" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
    case 'tok-seigaiarc': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.65"/>`;
      for (const x of [20, 50, 80]) s += `<path d="M${x-12},8 A12,12 0 0 1 ${x+12},8" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.65"/>`;
      return s;
    }

    // ── Paris ──
    case 'par-ironscroll':
      return `<rect x="5" y="5" width="90" height="90" rx="5" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<path d="M50,5 q-8,6 0,12 q8,-6 0,-12" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.65"/>` +
             `<path d="M50,95 q-8,-6 0,-12 q8,6 0,12" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.65"/>`;
    case 'par-ribbonband':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.7" stroke-dasharray="10 4"/>`;
    case 'par-archframe':
      return `<path d="M8,92 L8,30 Q50,4 92,30 L92,92" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.7"/>` +
             `<line x1="8" y1="92" x2="92" y2="92" stroke="${c}" stroke-width="3" opacity="0.65"/>`;

    // ── New York ──
    case 'ny-checkerband': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.65"/>`;
      for (let i2 = 0; i2 < 8; i2++) {
        if (i2%2===0) s += `<rect x="${4+i2*11.5}" y="4" width="11.5" height="7" fill="${c}" opacity="0.6"/>` +
                            `<rect x="${4+i2*11.5}" y="89" width="11.5" height="7" fill="${c}" opacity="0.6"/>`;
      }
      return s;
    }
    case 'ny-fireescape': {
      let s = `<rect x="6" y="6" width="88" height="88" rx="3" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>`;
      for (let y = 24; y <= 72; y += 24) s += `<line x1="6" y1="${y}" x2="94" y2="${y}" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      return s;
    }
    case 'ny-subwayframe':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<rect x="10" y="10" width="80" height="80" rx="4" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.6"/>`;

    // ── Amsterdam ──
    case 'ams-gableframe':
      return `<path d="M4,96 L4,20 L18,8 L32,20 L32,96" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.68"/>` +
             `<path d="M68,96 L68,20 L82,8 L96,20 L96,96" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.68"/>` +
             `<line x1="4" y1="92" x2="96" y2="92" stroke="${c}" stroke-width="3" opacity="0.65"/>`;
    case 'ams-mooring': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>`;
      for (const x of [24, 50, 76]) s += `<circle cx="${x}" cy="96" r="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.65"/>`;
      return s;
    }
    case 'ams-bridgearch':
      return `<path d="M4,60 Q50,20 96,60" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.7"/>` +
             `<line x1="4" y1="60" x2="4" y2="92" stroke="${c}" stroke-width="3" opacity="0.65"/>` +
             `<line x1="96" y1="60" x2="96" y2="92" stroke="${c}" stroke-width="3" opacity="0.65"/>`;

    // ── Dubai ──
    case 'dxb-mashrabiya': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="2.8" opacity="0.65"/>`;
      for (const x of [22, 50, 78]) {
        s += `<polygon points="${x},6 ${x+7},13 ${x},20 ${x-7},13" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>` +
             `<polygon points="${x},80 ${x+7},87 ${x},94 ${x-7},87" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6"/>`;
      }
      return s;
    }
    case 'dxb-goldband':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4" opacity="0.7"/>` +
             `<rect x="11" y="11" width="78" height="78" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.6" stroke-dasharray="6 4"/>`;
    case 'dxb-archframe':
      return `<path d="M10,92 L10,34 Q50,6 90,34 L90,92" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.7"/>` +
             `<path d="M22,92 L22,40 Q50,20 78,40 L78,92" fill="none" stroke="${c}" stroke-width="2.6" opacity="0.6"/>`;

    // ── Airport ──
    case 'air-runway-border':
      return `<rect x="5" y="4" width="88" height="88" rx="7" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-dasharray="15 7" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="7" fill="none" stroke="#fff4d6" stroke-width="8" stroke-dasharray="15 7" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="7" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="15 7" opacity="0.96"/>`;
    case 'air-gate-frame':
      return `<rect x="5" y="4" width="88" height="88" rx="10" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="10" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="10" fill="none" stroke="${c}" stroke-width="4" opacity="0.96"/>` +
             `<rect x="13" y="13" width="74" height="74" rx="5" fill="none" stroke="#fff4d6" stroke-width="5" opacity="0.94"/>` +
             `<rect x="13" y="13" width="74" height="74" rx="5" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.96"/>`;
    case 'air-boarding-band':
      return `<path d="M8,20 L8,8 L89,8 L89,20 M8,77 L8,89 L89,89 L89,77" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` +
             `<path d="M8,20 L8,8 L92,8 L92,20 M8,80 L8,92 L92,92 L92,80" fill="none" stroke="#fff4d6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.96"/>` +
             `<path d="M8,20 L8,8 L92,8 L92,20 M8,80 L8,92 L92,92 L92,80" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0.96"/>`;

    // ── Museum ──
    case 'mus-gallery-frame':
      return `<rect x="6" y="6" width="88" height="88" rx="3" fill="none" stroke="${c}" stroke-width="4" opacity="0.7"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="2" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.62"/>`;
    case 'mus-display-edge':
      return `<rect x="5" y="5" width="90" height="90" rx="10" fill="none" stroke="${c}" stroke-width="3" opacity="0.68"/>` +
             `<line x1="18" y1="5" x2="34" y2="5" stroke="${c}" stroke-width="2.5" opacity="0.64"/>` +
             `<line x1="66" y1="95" x2="82" y2="95" stroke="${c}" stroke-width="2.5" opacity="0.64"/>`;
    case 'mus-guide-rail':
      return `<rect x="7" y="7" width="86" height="86" rx="5" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.7" stroke-dasharray="18 6 4 6"/>`;

    // ── Stadium ──
    case 'std-scoreboard-frame':
      return `<rect x="5" y="5" width="90" height="90" rx="4" fill="none" stroke="${c}" stroke-width="4" opacity="0.74"/>` +
             `<line x1="28" y1="5" x2="28" y2="14" stroke="${c}" stroke-width="2.5" opacity="0.68"/>` +
             `<line x1="72" y1="86" x2="72" y2="95" stroke="${c}" stroke-width="2.5" opacity="0.68"/>`;
    case 'std-track-lanes':
      return `<rect x="5" y="5" width="90" height="90" rx="16" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.72"/>` +
             `<rect x="11" y="11" width="78" height="78" rx="12" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.64"/>`;
    case 'std-ticket-border':
      return `<rect x="6" y="6" width="88" height="88" rx="5" fill="none" stroke="${c}" stroke-width="3" opacity="0.7" stroke-dasharray="10 5"/>` +
             `<line x1="20" y1="6" x2="20" y2="14" stroke="${c}" stroke-width="2.5" opacity="0.64"/>` +
             `<line x1="80" y1="86" x2="80" y2="94" stroke="${c}" stroke-width="2.5" opacity="0.64"/>`;

    // ── Stadium Stickers ──
    case 'stkstd-patch-frame':
      return `<rect x="8" y="8" width="88" height="88" rx="11" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="11" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="11" fill="none" stroke="${c}" stroke-width="4.5" opacity="0.96"/>`;
    case 'stkstd-varsity-double':
      return `<rect x="8" y="8" width="88" height="88" rx="9" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="9" fill="none" stroke="#fff4d6" stroke-width="7" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="9" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.96"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="5" fill="none" stroke="#fff4d6" stroke-width="5" opacity="0.94"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="5" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.96"/>`;
    case 'stkstd-ticket-patch':
      return `<rect x="8" y="8" width="88" height="88" rx="8" fill="none" stroke="#172033" stroke-width="7" stroke-dasharray="13 7" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="8" fill="none" stroke="#fff4d6" stroke-width="8" stroke-dasharray="13 7" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="8" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="13 7" opacity="0.96"/>`;

    // ── Stadium Composition: full-tile layouts ──
    case 'cmpstd-diagonal-split':
      return `<polygon points="4,4 82,4 24,96 4,96" fill="${c}" opacity="0.38"/>` +
             `<polygon points="82,4 96,4 96,96 24,96" fill="${c}" opacity="0.18"/>` +
             `<path d="M24,96 L82,4" fill="none" stroke="${c}" stroke-width="3" opacity="0.52"/>`;
    case 'cmpstd-stacked-bands':
      return `<rect x="6" y="8" width="88" height="23" rx="2" fill="${c}" opacity="0.34"/>` +
             `<rect x="14" y="38" width="80" height="24" rx="2" fill="${c}" opacity="0.24"/>` +
             `<rect x="6" y="69" width="74" height="23" rx="2" fill="${c}" opacity="0.38"/>`;
    case 'cmpstd-offset-blocks':
      return `<rect x="6" y="8" width="56" height="28" rx="2" fill="${c}" opacity="0.36"/>` +
             `<rect x="43" y="38" width="51" height="25" rx="2" fill="${c}" opacity="0.27"/>` +
             `<rect x="13" y="66" width="64" height="27" rx="2" fill="${c}" opacity="0.34"/>`;

    // ── Shopping Mall Composition ──
    case 'cmpmall-atrium-axis':
      return `<rect x="38" y="4" width="24" height="92" rx="3" fill="${c}" opacity="0.28"/>` +
             `<rect x="4" y="35" width="92" height="26" rx="3" fill="${c}" opacity="0.2"/>` +
             `<path d="M50,4 V96 M4,48 H96" fill="none" stroke="${c}" stroke-width="3" opacity="0.46"/>` +
             `<rect x="7" y="67" width="24" height="25" rx="3" fill="${c}" opacity="0.34"/>` +
             `<rect x="69" y="8" width="24" height="21" rx="3" fill="${c}" opacity="0.3"/>`;
    case 'cmpmall-storefront-bands':
      return `<path d="M4,10 H73 V29 H4 Z" fill="${c}" opacity="0.34"/>` +
             `<path d="M25,36 H96 V55 H25 Z" fill="${c}" opacity="0.23"/>` +
             `<path d="M4,63 H65 V82 H4 Z" fill="${c}" opacity="0.38"/>` +
             `<path d="M72,63 H96 V92 H72 Z" fill="${c}" opacity="0.25"/>` +
             `<path d="M18,10 V29 M45,10 V29 M48,36 V55 M77,36 V55 M26,63 V82 M51,63 V82" fill="none" stroke="${c}" stroke-width="2" opacity="0.5"/>`;
    case 'cmpmall-escalator-level-blocks':
      return `<rect x="5" y="7" width="39" height="23" rx="3" fill="${c}" opacity="0.34"/>` +
             `<rect x="56" y="7" width="39" height="23" rx="3" fill="${c}" opacity="0.2"/>` +
             `<rect x="5" y="70" width="39" height="23" rx="3" fill="${c}" opacity="0.2"/>` +
             `<rect x="56" y="70" width="39" height="23" rx="3" fill="${c}" opacity="0.36"/>` +
             `<path d="M20,70 L58,30 H80 L42,70 Z" fill="${c}" opacity="0.3"/>` +
             `<path d="M25,72 L63,32 M37,68 L75,28" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.5"/>`;

    // ── Marina ──
    case 'mar-pier-frame':
      return `<rect x="5" y="4" width="88" height="88" rx="6" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="4.5" opacity="0.96"/>` +
             `<path d="M4,27 H16 M84,73 H96" fill="none" stroke="#fff4d6" stroke-width="6" opacity="0.96"/>` +
             `<path d="M4,27 H16 M84,73 H96" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.96"/>`;
    case 'mar-nautical-dash':
      return `<rect x="5" y="4" width="88" height="88" rx="12" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-dasharray="12 6" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="#fff4d6" stroke-width="8" stroke-dasharray="12 6" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="12 6" opacity="0.96"/>`;
    case 'mar-slip-outline':
      return `<path d="M8,28 L8,8 L89,8 L89,28 M8,69 L8,89 L89,89 L89,69" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` +
             `<path d="M8,28 L8,8 L92,8 L92,28 M8,72 L8,92 L92,92 L92,72" fill="none" stroke="#fff4d6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.96"/>` +
             `<path d="M8,28 L8,8 L92,8 L92,28 M8,72 L8,92 L92,92 L92,72" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0.96"/>` +
             `<path d="M50,8 V19 M50,81 V92" fill="none" stroke="#fff4d6" stroke-width="6" opacity="0.96"/>` +
             `<path d="M50,8 V19 M50,81 V92" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.96"/>`;

    // ── Train Station ──
    case 'trn-platform-edge':
      return `<rect x="5" y="5" width="90" height="90" rx="4" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.7"/>` +
             `<line x1="12" y1="12" x2="88" y2="12" stroke="${c}" stroke-width="2.5" opacity="0.64" stroke-dasharray="8 5"/>`;
    case 'trn-window-frame':
      return `<rect x="6" y="6" width="88" height="88" rx="8" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<line x1="50" y1="6" x2="50" y2="18" stroke="${c}" stroke-width="2.5" opacity="0.64"/>` +
             `<line x1="50" y1="82" x2="50" y2="94" stroke="${c}" stroke-width="2.5" opacity="0.64"/>`;
    case 'trn-route-border':
      return `<rect x="5" y="5" width="90" height="90" rx="6" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.72" stroke-dasharray="16 5 4 5"/>`;

    // ── Istanbul ──
    case 'ist-arch-frame':
      return `<path d="M7,94 V35 Q7,7 35,7 H65 Q93,7 93,35 V94" fill="none" stroke="${c}" stroke-width="4" opacity="0.76"/>` +
             `<path d="M14,94 V38 Q14,14 38,14 H62 Q86,14 86,38 V94" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.64"/>`;
    case 'ist-bridge-rail':
      return `<rect x="5" y="5" width="90" height="90" rx="7" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.72"/>` +
             `<path d="M13,18 H87 M13,82 H87 M24,5 V18 M50,5 V18 M76,5 V18 M24,82 V95 M50,82 V95 M76,82 V95" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.66"/>`;
    case 'ist-tulip-border':
      return `<rect x="6" y="6" width="88" height="88" rx="13" fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="16 5 3 5" opacity="0.74"/>`;

    // ── Cairo Stickers ──
    case 'cai-temple-patch':
      return `<path d="M9,91 V21 L18,8 H82 L91,21 V91 Z" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-linejoin="round" opacity="0.9"/>` +
             `<path d="M6,88 V18 L15,5 H85 L94,18 V94 H6 Z" fill="none" stroke="#fff4d6" stroke-width="8" stroke-linejoin="round" opacity="0.96"/>` +
             `<path d="M6,88 V18 L15,5 H85 L94,18 V94 H6 Z" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" opacity="0.96"/>`;
    case 'cai-nile-patch':
      return `<rect x="8" y="8" width="88" height="88" rx="13" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-dasharray="17 6" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="13" fill="none" stroke="#fff4d6" stroke-width="8" stroke-dasharray="17 6" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="13" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="17 6" opacity="0.96"/>`;
    case 'cai-desert-ticket':
      return `<path d="M8,22 V8 H89 V22 M8,75 V89 H89 V75" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" opacity="0.9"/>` +
             `<path d="M8,22 V8 H92 V22 M8,78 V92 H92 V78" fill="none" stroke="#fff4d6" stroke-width="8" stroke-linecap="round" opacity="0.96"/>` +
             `<path d="M8,22 V8 H92 V22 M8,78 V92 H92 V78" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="0.96"/>`;

    // ── Singapore Composition ──
    case 'sgp-skyline-bands':
      return `<rect x="5" y="61" width="17" height="34" fill="${c}" opacity="0.34"/>` +
             `<rect x="27" y="39" width="20" height="56" fill="${c}" opacity="0.22"/>` +
             `<rect x="52" y="21" width="17" height="74" fill="${c}" opacity="0.38"/>` +
             `<rect x="74" y="47" width="21" height="48" fill="${c}" opacity="0.26"/>` +
             `<path d="M5,61 H22 M27,39 H47 M52,21 H69 M74,47 H95" stroke="${c}" stroke-width="3" opacity="0.5"/>`;
    case 'sgp-garden-arcs':
      return `<path d="M4,84 Q22,25 50,8 Q78,25 96,84" fill="${c}" opacity="0.18"/>` +
             `<path d="M8,89 Q26,38 50,21 Q74,38 92,89 M18,93 Q33,52 50,38 Q67,52 82,93" fill="none" stroke="${c}" stroke-width="4" opacity="0.48"/>`;
    case 'sgp-harbor-blocks':
      return `<path d="M4,10 H64 V34 H4 Z M37,39 H96 V63 H37 Z M4,68 H73 V92 H4 Z" fill="${c}" opacity="0.28"/>` +
             `<path d="M18,10 V34 M46,10 V34 M55,39 V63 M81,39 V63 M23,68 V92 M51,68 V92" stroke="${c}" stroke-width="2.5" opacity="0.5"/>`;

    // ── Singapore Stickers ──
    case 'sgp-skyline-patch':
      return `<path d="M8,91 V34 H22 V18 H36 V42 H49 V12 H65 V29 H78 V21 H92 V91" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-linejoin="round" opacity="0.9"/>` +
             `<path d="M5,88 V31 H19 V15 H33 V39 H46 V9 H62 V26 H75 V18 H95 V95 H5 Z" fill="none" stroke="#fff4d6" stroke-width="8" stroke-linejoin="round" opacity="0.96"/>` +
             `<path d="M5,88 V31 H19 V15 H33 V39 H46 V9 H62 V26 H75 V18 H95 V95 H5 Z" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" opacity="0.96"/>`;
    case 'sgp-garden-badge':
      return `<path d="M50,5 Q85,13 94,48 Q86,84 50,95 Q14,84 6,48 Q15,13 50,5 Z" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
             `<path d="M50,5 Q85,13 94,48 Q86,84 50,95 Q14,84 6,48 Q15,13 50,5 Z" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
             `<path d="M50,5 Q85,13 94,48 Q86,84 50,95 Q14,84 6,48 Q15,13 50,5 Z" fill="none" stroke="${c}" stroke-width="4" opacity="0.96"/>`;
    case 'sgp-harbor-ticket':
      return `<rect x="8" y="8" width="88" height="88" rx="10" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-dasharray="14 6" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="10" fill="none" stroke="#fff4d6" stroke-width="8" stroke-dasharray="14 6" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="10" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="14 6" opacity="0.96"/>`;

    // ── Rio Stickers ──
    case 'rio-promenade-patch':
      return `<rect x="8" y="8" width="88" height="88" rx="15" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="15" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="15" fill="none" stroke="${c}" stroke-width="4.5" opacity="0.96"/>`;
    case 'rio-cable-frame':
      return `<path d="M8,26 V8 H89 V26 M8,71 V89 H89 V71" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-linejoin="round" opacity="0.9"/>` +
             `<path d="M8,26 V8 H92 V26 M8,74 V92 H92 V74" fill="none" stroke="#fff4d6" stroke-width="8" stroke-linejoin="round" opacity="0.96"/>` +
             `<path d="M8,26 V8 H92 V26 M8,74 V92 H92 V74" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" opacity="0.96"/>`;
    case 'rio-samba-ticket':
      return `<rect x="8" y="8" width="88" height="88" rx="9" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="7" stroke-dasharray="10 6" opacity="0.9"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="9" fill="none" stroke="#fff4d6" stroke-width="8" stroke-dasharray="10 6" opacity="0.96"/>` +
             `<rect x="4" y="4" width="92" height="92" rx="9" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="10 6" opacity="0.96"/>`;

    // ── Cape Town ──
    case 'cpt-mountain-edge':
      return `<path d="M5,94 V24 L24,10 H66 L95,31 V94" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" opacity="0.74"/>` +
             `<path d="M12,94 V30 L29,17 H62 L88,36 V94" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" opacity="0.64"/>`;
    case 'cpt-coast-route':
      return `<rect x="5" y="5" width="90" height="90" rx="18" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.72"/>` +
             `<rect x="12" y="12" width="76" height="76" rx="14" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="14 6" opacity="0.64"/>`;
    case 'cpt-cable-frame':
      return `<rect x="6" y="6" width="88" height="88" rx="7" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.72"/>` +
             `<path d="M6,23 H22 M78,23 H94 M6,77 H22 M78,77 H94" stroke="${c}" stroke-width="2.5" opacity="0.66"/>`;

    // ── Mexico City Composition ──
    case 'mxc-plaza-axis':
      return `<rect x="38" y="4" width="24" height="92" fill="${c}" opacity="0.24"/>` +
             `<rect x="4" y="38" width="92" height="24" fill="${c}" opacity="0.18"/>` +
             `<rect x="7" y="7" width="25" height="25" fill="${c}" opacity="0.35"/>` +
             `<rect x="68" y="68" width="25" height="25" fill="${c}" opacity="0.35"/>` +
             `<path d="M50,4 V96 M4,50 H96" stroke="${c}" stroke-width="3" opacity="0.5"/>`;
    case 'mxc-avenida-lanes':
      return `<path d="M4,13 H78 V33 H4 Z M23,40 H96 V60 H23 Z M4,67 H72 V87 H4 Z" fill="${c}" opacity="0.3"/>` +
             `<path d="M15,13 V33 M42,13 V33 M69,13 V33 M35,40 V60 M64,40 V60 M15,67 V87 M44,67 V87" stroke="${c}" stroke-width="2.3" opacity="0.5"/>`;
    case 'mxc-market-blocks':
      return `<rect x="5" y="8" width="42" height="27" rx="2" fill="${c}" opacity="0.34"/>` +
             `<rect x="53" y="8" width="42" height="18" rx="2" fill="${c}" opacity="0.2"/>` +
             `<rect x="18" y="40" width="64" height="21" rx="2" fill="${c}" opacity="0.28"/>` +
             `<rect x="5" y="67" width="35" height="26" rx="2" fill="${c}" opacity="0.2"/>` +
             `<rect x="46" y="67" width="49" height="26" rx="2" fill="${c}" opacity="0.36"/>`;

    // ── Mexico City ──
    case 'mxc-plaza-frame':
      return `<rect x="5" y="5" width="90" height="90" rx="4" fill="none" stroke="${c}" stroke-width="4" opacity="0.76"/>` +
             `<path d="M24,5 V16 M50,5 V16 M76,5 V16 M24,84 V95 M50,84 V95 M76,84 V95" stroke="${c}" stroke-width="2.5" opacity="0.66"/>`;
    case 'mxc-avenida-border':
      return `<rect x="6" y="6" width="88" height="88" rx="12" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.74"/>` +
             `<rect x="13" y="13" width="74" height="74" rx="8" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="13 6" opacity="0.64"/>`;
    case 'mxc-papel-border':
      return `<path d="M6,18 L14,7 L22,18 L30,7 L38,18 L46,7 L54,18 L62,7 L70,18 L78,7 L86,18 L94,7 V93 L86,82 L78,93 L70,82 L62,93 L54,82 L46,93 L38,82 L30,93 L22,82 L14,93 L6,82 Z" fill="none" stroke="${c}" stroke-width="3.5" stroke-linejoin="round" opacity="0.72"/>`;

    // ── Romantic collection ──
    case 'love-envelope-frame': return renderRomanticRing(0, 0, c);
    case 'love-stamp-edge': return renderRomanticRing(0, 1, c);
    case 'love-ribbon-border': return renderRomanticRing(0, 2, c);
    case 'moon-crescent-frame': return renderRomanticRing(1, 0, c);
    case 'moon-star-chain': return renderRomanticRing(1, 1, c);
    case 'moon-orbit-border': return renderRomanticRing(1, 2, c);
    case 'rose-thorn-vine': return renderRomanticRing(2, 0, c);
    case 'rose-garland': return renderRomanticRing(2, 1, c);
    case 'rose-garden-arch': return renderRomanticRing(2, 2, c);
    case 'home-picture-frame': return renderRomanticStickerRing(3, 0, c);
    case 'home-doorway-border': return renderRomanticStickerRing(3, 1, c);
    case 'home-stitched-edge': return renderRomanticStickerRing(3, 2, c);
    case 'journey-ticket-frame': return renderRomanticStickerRing(4, 0, c);
    case 'journey-compass-border': return renderRomanticStickerRing(4, 1, c);
    case 'journey-luggage-strap': return renderRomanticStickerRing(4, 2, c);
    case 'fatema-monogram-frame': return renderRomanticRing(5, 0, c);
    case 'fatema-promise-bands': return renderRomanticRing(5, 1, c);
    case 'fatema-forever-loop': return renderRomanticRing(5, 2, c);
    case 'rain-window-frame': return renderRomanticRing(6, 0, c);
    case 'rain-umbrella-arch': return renderRomanticRing(6, 1, c);
    case 'rain-puddle-border': return renderRomanticRing(6, 2, c);
    case 'book-hardcover-frame': return renderRomanticRing(7, 0, c);
    case 'book-page-edge': return renderRomanticRing(7, 1, c);
    case 'book-ribbon-border': return renderRomanticRing(7, 2, c);
    case 'silk-mirror-frame': return renderRomanticRing(8, 0, c);
    case 'silk-ribbon-border': return renderRomanticRing(8, 1, c);
    case 'silk-vanity-arch': return renderRomanticRing(8, 2, c);
    case 'henna-paisley-patch': return renderRomanticRing(9, 0, c);
    case 'henna-bangle-frame': return renderRomanticRing(9, 1, c);
    case 'henna-mehndi-border': return renderRomanticRing(9, 2, c);
    case 'golden-sunset-frame': return renderRomanticRing(10, 0, c);
    case 'golden-balcony-rail': return renderRomanticRing(10, 1, c);
    case 'golden-ray-border': return renderRomanticRing(10, 2, c);
    case 'picnic-blanket-patch': return renderRomanticRing(11, 0, c);
    case 'picnic-basket-frame': return renderRomanticRing(11, 1, c);
    case 'picnic-scallop-border': return renderRomanticRing(11, 2, c);
    case 'hf-monogram-patch': return renderRomanticRing(12, 0, c);
    case 'hf-together-frame': return renderRomanticRing(12, 1, c);
    case 'hf-heart-border': return renderRomanticRing(12, 2, c);

    // ── September 2026 love-letter collection ──
    case 'skiss-berry-basket-rail': return renderLoveLetterRing('strawberry', 0, c);
    case 'skiss-chocolate-drip-border': return renderLoveLetterRing('strawberry', 1, c);
    case 'skiss-parasol-canopy-frame': return renderLoveLetterRing('strawberry', 2, c);
    case 'bwish-mirrored-wing-frame': return renderLoveLetterRing('butterfly', 0, c);
    case 'bwish-scale-fan-border': return renderLoveLetterRing('butterfly', 1, c);
    case 'bwish-chrysalis-lattice': return renderLoveLetterRing('butterfly', 2, c);
    case 'teatwo-saucer-stack-frame': return renderLoveLetterRing('tea', 0, c);
    case 'teatwo-caddy-clasp-border': return renderLoveLetterRing('tea', 1, c);
    case 'teatwo-tea-tray-oval': return renderLoveLetterRing('tea', 2, c);
    case 'lovebird-swing-perch-frame': return renderLoveLetterRing('lovebird', 0, c);
    case 'lovebird-tail-fan-border': return renderLoveLetterRing('lovebird', 1, c);
    case 'lovebird-song-staff-arch': return renderLoveLetterRing('lovebird', 2, c);
    case 'ribbons-crossed-sash-frame': return renderLoveLetterRing('ribbons', 0, c);
    case 'ribbons-spiral-track-border': return renderLoveLetterRing('ribbons', 1, c);
    case 'ribbons-maypole-loop-edge': return renderLoveLetterRing('ribbons', 2, c);
    case 'fcrown-fern-wreath-frame': return renderLoveLetterRing('flower-crown', 0, c);
    case 'fcrown-crown-point-border': return renderLoveLetterRing('flower-crown', 1, c);
    case 'fcrown-pressed-stem-arch': return renderLoveLetterRing('flower-crown', 2, c);

    // ── Romantic love-letter additions ──

    case 'coffee-cup-rim-frame': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_RingInner('coffee', 0, c)}</g>`;
    case 'coffee-bead-border': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_RingInner('coffee', 1, c)}</g>`;
    case 'coffee-table-corner-arch': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_RingInner('coffee', 2, c)}</g>`;
    case 'moonlit-arch-frame': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_RingInner('moonlit', 0, c)}</g>`;
    case 'moonlit-lantern-border': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_RingInner('moonlit', 1, c)}</g>`;
    case 'moonlit-vine-oval': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_RingInner('moonlit', 2, c)}</g>`;
    case 'flowers-envelope-frame': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_RingInner('flowers', 0, c)}</g>`;
    case 'flowers-ribbon-wrap-border': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_RingInner('flowers', 1, c)}</g>`;
    case 'flowers-seal-medallion-arch': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_RingInner('flowers', 2, c)}</g>`;
    case 'velvet-locket-frame': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_RingInner('velvet', 0, c)}</g>`;
    case 'velvet-bow-border': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_RingInner('velvet', 1, c)}</g>`;
    case 'velvet-pearl-oval': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_RingInner('velvet', 2, c)}</g>`;
    case 'constellation-star-link-frame': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_RingInner('constellation', 0, c)}</g>`;
    case 'constellation-comet-border': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_RingInner('constellation', 1, c)}</g>`;
    case 'constellation-orbit-oval': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_RingInner('constellation', 2, c)}</g>`;
    case 'roses-vine-frame': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_RingInner('roses', 0, c)}</g>`;
    case 'roses-bow-corner-border': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_RingInner('roses', 1, c)}</g>`;
    case 'roses-arching-bloom': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_RingInner('roses', 2, c)}</g>`;
    case 'handwritten-script-frame': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_RingInner('handwritten', 0, c)}</g>`;
    case 'handwritten-flourish-border': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_RingInner('handwritten', 1, c)}</g>`;
    case 'handwritten-pen-arch': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_RingInner('handwritten', 2, c)}</g>`;

    // ── September Sparkle (birthday countdown) ──
    case 'septspark-sequin-frame':
      return `<rect x="4" y="4" width="92" height="92" rx="10" fill="none" stroke="${c}" stroke-width="3.4" opacity="0.78"/>` +
        `<circle cx="4" cy="4" r="2.6" fill="${c}" opacity="0.7"/><circle cx="96" cy="4" r="2.6" fill="${c}" opacity="0.7"/>` +
        `<circle cx="4" cy="96" r="2.6" fill="${c}" opacity="0.7"/><circle cx="96" cy="96" r="2.6" fill="${c}" opacity="0.7"/>`;
    case 'septspark-sparkle-dash':
      return `<rect x="4" y="4" width="92" height="92" rx="8" fill="none" stroke="${c}" stroke-width="3.4" stroke-dasharray="6 4" opacity="0.78"/>`;
    case 'septspark-starlight-arch':
      return `<path d="M10,24 Q50,6 90,24 V78 Q50,94 10,78 Z" fill="none" stroke="${c}" stroke-width="3.4" opacity="0.78"/>` +
        `<path d="M18,20 Q50,10 82,20" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.55"/>`;

    // ── Wrapped With Love (birthday countdown) ──
    case 'wraplove-ribbon-frame':
      return `<rect x="4" y="4" width="92" height="92" rx="8" fill="none" stroke="${c}" stroke-width="3.4" opacity="0.78"/>` +
        `<path d="M44,4 L50,12 L56,4" fill="none" stroke="${c}" stroke-width="2.6" opacity="0.7"/>` +
        `<path d="M44,96 L50,88 L56,96" fill="none" stroke="${c}" stroke-width="2.6" opacity="0.7"/>`;
    case 'wraplove-bow-corners':
      return `<rect x="4" y="4" width="92" height="92" rx="8" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="9 3" opacity="0.76"/>` +
        `<path d="M50,10 C45,4 40,8 45,12 C40,16 45,20 50,14 C55,20 60,16 55,12 C60,8 55,4 50,10Z" fill="${c}" opacity="0.72"/>`;
    case 'wraplove-tag-string-border':
      return `<rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="2 5" opacity="0.78"/>` +
        `<path d="M50,4 Q56,10 50,16 Q44,10 50,4Z" fill="none" stroke="${c}" stroke-width="2" opacity="0.6"/>`;

    // ── Balloons & Kisses (birthday countdown, bold sticker) ──
    case 'balloonkiss-patch-frame':
      return `<rect x="8" y="8" width="88" height="88" rx="12" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="${c}" stroke-width="4.5" opacity="0.96"/>`;
    case 'balloonkiss-varsity-double':
      return `<rect x="9" y="9" width="86" height="86" rx="8" fill="none" stroke="#172033" stroke-width="6.5" opacity="0.9"/>` +
        `<rect x="5" y="5" width="90" height="90" rx="8" fill="none" stroke="#fff4d6" stroke-width="7.5" opacity="0.96"/>` +
        `<rect x="5" y="5" width="90" height="90" rx="8" fill="none" stroke="${c}" stroke-width="4" opacity="0.96"/>` +
        `<rect x="13" y="13" width="74" height="74" rx="5" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.7"/>`;
    case 'balloonkiss-ticket-patch':
      return `<rect x="8" y="8" width="88" height="88" rx="10" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="10" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="10" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="6 4" opacity="0.96"/>`;

    // ── Birthday Eve Wishes (birthday countdown) ──
    case 'candleeve-flame-frame':
      return `<rect x="4" y="4" width="92" height="92" rx="9" fill="none" stroke="${c}" stroke-width="3.4" opacity="0.78"/>` +
        `<path d="M50,1 C53,5 53,9 50,11 C47,9 47,5 50,1Z" fill="${c}" opacity="0.72"/>`;
    case 'candleeve-wish-dash':
      return `<rect x="4" y="4" width="92" height="92" rx="7" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="10 5" opacity="0.76"/>`;
    case 'candleeve-glow-arch':
      return `<path d="M10,26 Q50,8 90,26 V76 Q50,92 10,76 Z" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.76"/>` +
        `<path d="M18,22 Q50,12 82,22 M18,78 Q50,88 82,78" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.5"/>`;

    // ── Fatema's Birthday (birthday countdown, bold sticker) ──
    case 'fbday-patch-frame':
      return `<rect x="8" y="8" width="88" height="88" rx="14" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="14" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="14" fill="none" stroke="${c}" stroke-width="4.5" opacity="0.96"/>`;
    case 'fbday-varsity-double':
      return `<rect x="9" y="9" width="86" height="86" rx="6" fill="none" stroke="#172033" stroke-width="6.5" opacity="0.9"/>` +
        `<rect x="5" y="5" width="90" height="90" rx="6" fill="none" stroke="#fff4d6" stroke-width="7.5" opacity="0.96"/>` +
        `<rect x="5" y="5" width="90" height="90" rx="6" fill="none" stroke="${c}" stroke-width="4" opacity="0.96"/>` +
        `<rect x="15" y="15" width="70" height="70" rx="3" fill="none" stroke="${c}" stroke-width="2.2" opacity="0.7"/>`;
    case 'fbday-ticket-patch':
      return `<rect x="8" y="8" width="88" height="88" rx="9" fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="9" fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
        `<rect x="4" y="4" width="92" height="92" rx="9" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="9 5" opacity="0.96"/>`;

    // ── Italian Dolce Vita ──
    case 'italian-olive-rim':
      return `<rect x="8" y="8" width="84" height="84" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;
    case 'italian-vine-spiral':
      return `<path d="M12,50 Q30,20 50,12 Q70,20 88,50 Q70,80 50,88 Q30,80 12,50" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<path d="M16,50 Q32,28 50,22 Q68,28 84,50 Q68,72 50,78 Q32,72 16,50" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;
    case 'italian-pasta-loop':
      return `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.76"/>` +
             `<path d="M50,10 A40,40 0 0,1 50,90 A40,40 0 0,1 50,10" fill="none" stroke="${c}" stroke-width="1.2" stroke-dasharray="5 8" opacity="0.45"/>`;

    // ── Indian Masala Magic ──
    case 'indian-chai-rim':
      return `<path d="M18,50 Q18,20 50,12 Q82,20 82,50 Q82,80 50,88 Q18,80 18,50" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.76"/>` +
             `<circle cx="50" cy="50" r="35" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;
    case 'indian-spice-border':
      return `<rect x="10" y="10" width="80" height="80" rx="8" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             Array.from({length:16}, (_,i) =>
               `<circle cx="${14+i*5}" cy="50" r="1.5" fill="${c}" opacity="${0.6}"/>`
             ).join('');
    case 'indian-mandala-frame':
      return `<circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.45"/>` +
             Array.from({length:12}, (_,i) =>
               `<circle cx="${50+Math.cos((i/12)*Math.PI*2)*40}" cy="${50+Math.sin((i/12)*Math.PI*2)*40}" r="1.5" fill="${c}" opacity="0.6"/>`
             ).join('');

    // ── Mediterranean Grace ──
    case 'med-olive-rim':
      return `<ellipse cx="50" cy="50" rx="42" ry="40" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<circle cx="50" cy="50" r="35" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;
    case 'med-lemon-border':
      return `<rect x="8" y="8" width="84" height="84" rx="12" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.76"/>` +
             `<path d="M50,8 Q60,15 65,25 Q70,40 68,50 Q70,60 65,75 Q60,85 50,92" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;
    case 'med-wave-spiral':
      return `<path d="M12,30 Q30,15 50,10 Q70,15 88,30 Q80,50 88,70 Q70,85 50,90 Q30,85 12,70 Q20,50 12,30" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<path d="M50,20 Q65,22 75,35 Q78,50 75,65 Q65,78 50,80 Q35,78 25,65 Q22,50 25,35 Q35,22 50,20" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;

    // ── Mexican Fiesta ──
    case 'mexican-chili-rim':
      return `<rect x="10" y="10" width="80" height="80" rx="10" fill="none" stroke="${c}" stroke-width="3.2" opacity="0.76"/>` +
             `<rect x="16" y="16" width="68" height="68" rx="6" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.45"/>`;
    case 'mexican-lime-border':
      return `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             Array.from({length:8}, (_,i) =>
               `<line x1="${50+Math.cos((i/8)*Math.PI*2)*40}" y1="${50+Math.sin((i/8)*Math.PI*2)*40}" x2="${50+Math.cos((i/8)*Math.PI*2)*38}" y2="${50+Math.sin((i/8)*Math.PI*2)*38}" stroke="${c}" stroke-width="2" opacity="0.6"/>`
             ).join('');
    case 'mexican-tile-spiral':
      return `<path d="M12,50 L50,12 L88,50 L50,88 Z" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<path d="M35,50 L50,35 L65,50 L50,65 Z" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;

    // ── Middle Eastern Spice Route ──
    case 'me-pomegranate-rim':
      return `<circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<path d="M50,8 L58,32 L82,32 L62,48 L70,72 L50,56 L30,72 L38,48 L18,32 L42,32 Z" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;
    case 'me-pistachio-border':
      return `<rect x="12" y="12" width="76" height="76" rx="8" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             Array.from({length:6}, (_,i) =>
               `<ellipse cx="${18+i*13}" cy="50" rx="2.5" ry="4" fill="${c}" opacity="0.45"/>`
             ).join('');
    case 'me-arabesque-spiral':
      return `<path d="M15,50 Q30,25 50,20 Q70,25 85,50 Q70,75 50,80 Q30,75 15,50" fill="none" stroke="${c}" stroke-width="3" opacity="0.76"/>` +
             `<circle cx="50" cy="50" r="22" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.45"/>`;

    // ── Entertainment date nights ──
    case 'hfhouse-doorway':
      return renderShowFrame('M5 80V26L30 5H70L95 26V80 M5 94H95', c);
    case 'hfhouse-viewfinder':
      return renderShowFrame('M5 35V5H35 M65 5H95V35 M95 65V95H65 M35 95H5V65', c);
    case 'hfhouse-stage-marquee':
      return renderShowFrame('M5 70V30Q5 5 30 5H70Q95 5 95 30V70Q95 95 70 95H30Q5 95 5 70Z M36 5V10 M50 5V10 M64 5V10 M36 95V90 M50 95V90 M64 95V90', c);
    case 'watchdate-tv-bezel':
      return renderShowFrame('M5 25Q5 5 25 5H75Q95 5 95 25V72Q95 85 80 85H20Q5 85 5 72Z M33 94H67 M50 85V94', c);
    case 'watchdate-progress-surround':
      return renderShowFrame('M5 70V5H95V70 M5 91H95 M5 85V95 M95 85V95 M34 86V95', c);
    case 'watchdate-blanket-wrap':
      return renderShowFrame('M5 6L32 11L50 5L69 11L95 6V86L73 95L50 88L27 95L5 86Z M5 52L11 60V76 M95 29L89 37V54', c);
    case 'soapduet-haveli-arch':
      return `<path d="M5 94V34Q5 18 27 18Q30 8 50 5Q70 8 73 18Q95 18 95 34V94 M5 94H95 M10 35V82 M90 35V82" fill="none" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/>`;
    case 'soapduet-parted-curtains':
      return `<path d="M5 5H95 M5 5Q38 22 8 56L5 95 M95 5Q62 22 92 56L95 95 M8 56L17 90 M92 56L83 90 M32 5Q50 21 68 5" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    case 'soapduet-split-screen':
      return `<path d="M5 33V5H42 M58 5H95V33 M95 67V95H58 M42 95H5V67 M50 5V22 M50 78V95" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    case 'koffeeduet-studio-arch':
      return renderShowFrame('M5 95V48A45 43 0 0 1 95 48V95 M5 95H29 M71 95H95', c);
    case 'koffeeduet-spotlight-wings':
      return renderShowFrame('M5 38V5H34L20 32 M95 38V5H66L80 32 M5 60L13 95H34 M95 60L87 95H66 M35 95H65', c);
    case 'koffeeduet-couch-outline':
      return renderShowFrame('M5 58V42Q5 34 13 34H21V20Q21 5 36 5H64Q79 5 79 20V34H87Q95 34 95 42V83H5Z M13 83V95 M87 83V95 M24 91H76', c);

    case 'kmkt-game-bezel':
      return renderDramaFrame('M7 25Q7 7 25 7H75Q93 7 93 25V73Q93 85 80 85H20Q7 85 7 73Z M36 94H64 M50 85V94', c);
    case 'kmkt-open-book':
      return renderDramaFrame('M7 12Q28 3 50 12Q72 3 93 12V89Q71 82 50 92Q29 82 7 89Z M50 12V20 M50 82V92 M12 24V78 M88 24V78', c);
    case 'kmkt-road-bends':
      return renderDramaFrame('M29 6Q6 10 8 36V68Q7 91 30 94 M71 6Q94 10 92 36V68Q93 91 70 94 M40 7H60 M40 93H60', c);
    case 'mzht-stethoscope-loop':
      return renderDramaFrame('M9 33V14Q9 7 17 7H29 M91 33V14Q91 7 83 7H71 M9 33V55Q9 89 43 89H59Q86 89 86 65 M24 7H31 M69 7H76', c) +
        `<circle cx="86" cy="61" r="5" fill="${c}"/>`;
    case 'mzht-car-window':
      return renderDramaFrame('M7 79L14 30Q16 22 28 19L72 8Q85 5 88 20L93 79Q93 89 83 89H17Q7 89 7 79Z M15 79H85', c);
    case 'mzht-chart-clip':
      return renderDramaFrame('M32 9H16Q8 9 8 17V85Q8 93 16 93H84Q92 93 92 85V17Q92 9 84 9H68 M32 7H68V17H32Z M34 87H66', c);
    case 'terebin-draped-shawl':
      return renderDramaFrame('M8 7Q50 27 92 7L87 87Q50 72 13 87Z M15 88L14 94 M28 85V92 M41 83V90 M59 83V90 M72 85V92 M85 88L86 94', c);
    case 'terebin-pool-edge':
      return renderDramaFrame('M7 30V12Q7 7 12 7H33 M67 7H88Q93 7 93 12V30 M7 39V71 M93 39V71 M7 80V90 M93 80V90 M7 88Q18 81 29 88T51 88T73 88T93 88 M34 7V19 M45 7V19 M34 13H45', c);
    case 'terebin-carved-arch':
      return renderDramaFrame('M8 94V38Q8 23 25 20Q33 6 50 6Q67 6 75 20Q92 23 92 38V94 M8 94H92 M14 40V78 M86 40V78 M38 12Q50 24 62 12', c);
    case 'den-chadar-drape':
      return renderDramaFrame('M8 8Q23 19 29 8Q50 22 71 8Q77 19 92 8L89 91Q72 80 64 92Q50 82 36 92Q28 80 11 91Z', c);
    case 'den-phone-surround':
      return renderDramaFrame('M28 7H72Q84 7 84 19V81Q84 93 72 93H28Q16 93 16 81V19Q16 7 28 7Z M39 13H61 M42 87H58', c);
    case 'den-woven-cloth-edge':
      return renderDramaFrame('M7 29Q7 7 29 7 M71 7Q93 7 93 29 M7 71Q7 93 29 93 M71 93Q93 93 93 71 M36 8Q43 17 50 8Q57 17 64 8 M36 92Q43 83 50 92Q57 83 64 92 M8 38V62 M92 38V62', c);
    case 'gamedates-photo-corners':
      return renderDramaFrame('M7 29V7H29L7 29 M71 7H93V29L71 7 M7 71V93H29L7 71 M71 93H93V71L71 93 M35 8H65 M35 92H65 M8 35V65 M92 35V65', c);
    case 'gamedates-halfway-letters':
      return renderDramaFrame('M23 7H77V17H23Z M34 7V17 M45 7V17 M56 7V17 M67 7V17 M23 83H77V93H23Z M34 83V93 M45 83V93 M56 83V93 M67 83V93 M15 8H8V36 M8 64V92H15 M85 8H92V36 M92 64V92H85', c);
    case 'gamedates-distance-link':
      return renderDramaFrame('M34 7H19Q8 7 8 18V82Q8 93 19 93H34 M66 7H81Q92 7 92 18V82Q92 93 81 93H66 M43 9C39 2 47 1 50 6C53 1 61 2 57 9L50 16Z M43 92H47 M53 92H57', c);

    case 'cinemadate-ticket-edge':
      return renderDramaFrame('M9 8H91V37Q77 50 91 63V92H9V63Q23 50 9 37Z M30 8V17 M50 8V17 M70 8V17 M30 83V92 M50 83V92 M70 83V92', c);
    case 'cinemadate-filmstrip':
      return renderDramaFrame('M6 6H21V94H6Z M79 6H94V94H79Z M6 25H21 M6 43H21 M6 61H21 M6 79H21 M79 25H94 M79 43H94 M79 61H94 M79 79H94 M31 7H69 M31 93H69', c);
    case 'cinemadate-screen-curtains':
      return renderDramaFrame('M6 8H94V92H78Q89 55 78 13 M22 13Q11 55 22 92H6Z M7 12Q26 26 49 12Q73 26 93 12 M32 93H68 M10 54L19 57 M90 54L81 57', c);
    case 'bistrodate-scalloped-plate':
      return renderDramaFrame('M25 8Q34 2 42 8Q50 2 58 8Q66 2 75 8Q91 10 92 25Q98 34 92 42Q98 50 92 58Q98 66 92 75Q90 91 75 92Q66 98 58 92Q50 98 42 92Q34 98 25 92Q9 90 8 75Q2 66 8 58Q2 50 8 42Q2 34 8 25Q10 9 25 8Z', c);
    case 'bistrodate-awning':
      return renderDramaFrame('M7 25L16 7H84L93 25Q85 35 78 25Q71 35 64 25Q57 35 50 25Q43 35 36 25Q29 35 22 25Q15 35 7 25Z M32 7L28 25 M50 7V25 M68 7L72 25 M7 40V92H30 M93 40V92H70 M40 93H60', c);
    case 'bistrodate-place-setting':
      return renderDramaFrame('M7 7V29Q7 36 15 36Q23 36 23 29V7 M15 7V92 M93 7Q78 20 81 47H90V92 M33 8Q50 3 67 8 M33 92Q50 97 67 92', c);
    case 'parkdate-swing-set':
      return renderDramaFrame('M5 93L22 7H78L95 93 M16 32H84 M7 93H19 M81 93H93 M37 8V18 M63 8V18 M33 92Q50 96 67 92', c);
    case 'parkdate-winding-rails':
      return renderDramaFrame('M22 6C-6 28 29 63 7 94 M78 6C106 28 71 63 93 94 M10 37L22 35 M78 35L90 37 M12 64L24 62 M76 62L88 64 M36 7H64 M36 93H64', c);
    case 'parkdate-picket-gate':
      return renderDramaFrame('M8 92V26L14 17L20 26V92 M80 92V26L86 17L92 26V92 M8 43H20 M8 73H20 M80 43H92 M80 73H92 M20 92H80 M29 10Q50 2 71 10', c);
    case 'fairdate-striped-canopy':
      return renderDramaFrame('M6 27L50 5L94 27 M6 27Q17 41 28 27Q39 41 50 27Q61 41 72 27Q83 41 94 27 M50 5L28 27 M50 5V27 M50 5L72 27 M7 44V93H28 M93 44V93H72 M37 93H63', c);
    case 'fairdate-coaster-track':
      return renderDramaFrame('M7 94V46C7 6 36 3 50 12C75 28 93 9 93 42V94 M13 94V46C13 13 36 10 48 18C74 34 87 15 87 42V94 M7 49H13 M7 72H13 M87 49H93 M87 72H93 M23 14L27 20 M69 18L69 25 M32 94H68', c);
    case 'fairdate-ferris-supports':
      return renderDramaFrame('M5 93L42 8H58L95 93 M5 93H26 M74 93H95 M17 68H27 M73 68H83 M28 43H38 M62 43H72 M39 18H61 M38 94H62', c);
    case 'paintdate-brushstroke':
      return renderDramaFrame('M8 32L6 12L29 8 M39 7L67 9L88 6L93 30 M94 40L91 66L94 88L72 94 M61 92L33 94L9 89L6 68 M8 58L9 42', c) +
        `<path d="M25 7L48 6 M93 51L95 72 M47 93L23 95" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    case 'paintdate-canvas-stretchers':
      return renderDramaFrame('M8 17L83 6L94 83L17 94Z M8 17L17 24L24 91 M83 6L77 17L91 82 M17 24L77 17 M22 84L88 75', c);
    case 'paintdate-taped-paper':
      return renderDramaFrame('M28 9H72 M91 28V72 M72 91H28 M9 72V28 M4 17L18 3L29 14L15 28Z M71 14L82 3L96 17L85 28Z M4 83L15 72L29 86L18 97Z M71 86L85 72L96 83L82 97Z', c);

    case 'auckland-fern-fronds':
      return renderDramaFrame('M7 91Q25 52 13 9 M12 27L5 20 M12 27L22 19 M14 44L5 36 M14 44L24 36 M12 63L4 55 M12 63L23 55 M93 91Q75 52 87 9 M88 27L78 19 M88 27L95 20 M86 44L76 36 M86 44L95 36 M88 63L77 55 M88 63L96 55 M34 8H66 M34 93H66', c);
    case 'auckland-study-pages':
      return renderDramaFrame('M7 12Q28 2 49 12Q71 2 93 12V91Q70 81 51 91Q29 81 7 91Z M50 7V20 M50 83V94 M12 29V74 M88 29V74', c);
    case 'auckland-harbour-sails':
      return renderDramaFrame('M7 85L23 8V85Z M93 85L77 8V85Z M7 92Q50 98 93 92 M35 8H65 M12 64H22 M78 64H88', c);
    case 'seattle-needle-supports':
      return renderDramaFrame('M5 94L25 27 M95 94L75 27 M6 20Q50 2 94 20L80 27H20Z M25 10H75 M50 4V9 M8 94H28 M72 94H92', c);
    case 'seattle-pier-railings':
      return renderDramaFrame('M8 7V93 M19 30V78 M8 39H19 M8 65H19 M92 7V93 M81 30V78 M81 39H92 M81 65H92 M8 93H92 M30 86V93 M50 86V93 M70 86V93 M35 7H65', c);
    case 'seattle-umbrella-canopy':
      return renderDramaFrame('M6 27Q50-9 94 27Q84 17 72 27Q61 17 50 27Q39 17 28 27Q16 17 6 27 M50 7Q33 11 28 27 M50 7Q67 11 72 27 M7 43V85Q7 94 17 94H28 M93 43V85Q93 94 83 94H72', c);
    case 'mumbai-gateway-arch':
      return renderDramaFrame('M8 92V29H20V17H80V29H92V92 M20 83V36Q50-7 80 36V83 M7 92H25 M75 92H93 M27 9H73 M12 42H18 M82 42H88', c);
    case 'mumbai-train-handles':
      return renderDramaFrame('M6 8H94 M27 8V17L20 27H34Z M73 8V17L66 27H80Z M8 38V92H30 M92 38V92H70 M39 93H61', c);
    case 'mumbai-seafront-parapet':
      return renderDramaFrame('M7 92V36L15 28L23 36V92 M77 92V36L85 28L93 36V92 M7 52H23 M77 52H93 M23 84H77 M31 84V93 M50 84V93 M69 84V93 M32 8Q50 15 68 8', c);
    case 'london-eye-arc':
      return renderDramaFrame('M9 80C-9 39 11 6 50 6S109 39 91 80 M11 50H20 M80 50H89 M25 16L30 24 M75 16L70 24 M50 6V16 M16 72L24 68 M84 72L76 68 M36 94L44 83 M64 94L56 83', c);
    case 'london-bridge-spans':
      return renderDramaFrame('M7 9H93V20H7Z M7 20V92 M93 20V92 M7 28Q19 28 23 42 M93 28Q81 28 77 42 M35 9V20 M65 9V20 M7 92H29 M71 92H93', c);
    case 'london-shopfront':
      return renderDramaFrame('M8 92V22H92V92 M6 22L15 7H85L94 22 M15 7L21 22 M35 7L38 22 M55 7L55 22 M75 7L72 22 M8 37H20V78H8 M80 37H92V78H80 M31 92H69', c);
    case 'egypt-zarih-lattice':
      return renderDramaFrame('M8 92V24H20V92 M80 92V24H92V92 M8 24V12H20V18H30V12H40V18H50V12H60V18H70V12H80V18H92V24 M8 36L20 48L8 60L20 72L8 84 M20 36L8 48L20 60L8 72L20 84 M80 36L92 48L80 60L92 72L80 84 M92 36L80 48L92 60L80 72L92 84 M8 92H92', c);
    case 'egypt-anwar-arcade':
      return renderDramaFrame('M7 92V29Q13 15 23 29V83 M77 83V29Q87 15 93 29V92 M28 19V14Q39 2 50 14Q61 2 72 14V19 M7 92H29 M71 92H93 M11 8H19 M81 8H89', c);
    case 'egypt-museum-colonnade':
      return renderDramaFrame('M7 24L50 5L93 24Z M8 30H23 M77 30H92 M12 30V83 M19 30V83 M81 30V83 M88 30V83 M8 85H23 M77 85H92 M7 94H93', c);

    case 'windowseat-fuselage-window':
      return renderDramaFrame('M28 6H72Q92 6 92 29V71Q92 94 72 94H28Q8 94 8 71V29Q8 6 28 6Z M30 12H70 M13 36V64 M87 36V64 M37 88H63', c);
    case 'windowseat-overhead-bins':
      return renderDramaFrame('M6 9H94L89 25H11Z M50 9V25 M25 19H31 M69 19H75 M8 37V84Q8 93 23 93H32 M92 37V84Q92 93 77 93H68 M8 51H16 M84 51H92', c);
    case 'windowseat-terminal-mullions':
      return renderDramaFrame('M8 8H92V92H8Z M8 26H92 M25 8V26 M75 8V26 M8 26L24 37 M92 26L76 37 M8 80H24 M76 80H92 M38 92V84 M62 92V84', c);
    case 'sweetstops-waffle-rim':
      return renderDramaFrame('M8 32V9H32 M68 9H92V32 M92 68V91H68 M32 91H8V68 M12 12L27 27 M12 24L24 12 M76 12L88 24 M73 27L88 12 M12 76L27 91 M12 88L24 76 M76 88L88 76 M73 73L88 88 M40 7H60 M7 41V59 M93 41V59 M40 93H60', c);
    case 'sweetstops-display-case':
      return renderDramaFrame('M8 92V21Q8 8 21 8H79Q92 8 92 21V92 M8 23H92 M21 8V23 M79 8V23 M8 79H92 M8 87H92 M17 31V44 M83 31V44 M8 92H28 M72 92H92', c);
    case 'sweetstops-piped-edge':
      return renderDramaFrame('M8 28Q2 19 10 16Q8 5 19 8Q24 1 32 8 M68 8Q76 1 81 8Q92 5 90 16Q98 19 92 28 M92 72Q98 81 90 84Q92 95 81 92Q76 99 68 92 M32 92Q24 99 19 92Q8 95 10 84Q2 81 8 72 M42 8Q50 15 58 8 M8 42Q15 50 8 58 M92 42Q85 50 92 58 M42 92Q50 85 58 92', c);
    case 'slowholiday-woven-parasol':
      return renderDramaFrame('M5 24L50 5L95 24 M14 23L50 11L86 23 M27 23L50 11L73 23 M50 5V24 M8 27V33 M20 27V31 M80 27V31 M92 27V33 M7 45L12 93H29 M93 45L88 93H71 M39 93H61', c);
    case 'slowholiday-pool-coping':
      return renderDramaFrame('M30 7H77Q94 7 94 28V67Q94 93 70 93H26Q6 93 6 75Q6 63 13 54Q21 43 12 30Q3 7 30 7Z M30 13H72 M87 36V64 M29 87H65 M10 73L16 73 M13 23L19 23 M78 8L78 14 M93 78L87 76', c);
    case 'slowholiday-lounger-arms':
      return renderDramaFrame('M7 92L13 34Q14 26 21 29L24 35L18 76H31 M93 92L87 34Q86 26 79 29L76 35L82 76H69 M9 86H28 M72 86H91 M30 8Q50 15 70 8 M37 92H63 M14 41L20 42 M80 42L86 41', c);
    case 'fivemore-pillow-piping':
      return renderDramaFrame('M9 10Q50 17 91 10Q84 50 91 90Q50 83 9 90Q16 50 9 10Z M16 17L25 25 M84 17L75 25 M16 83L25 75 M84 83L75 75 M33 12L33 17 M66 12L66 17 M12 38L17 38 M88 62L83 62', c);
    case 'fivemore-turned-duvet':
      return renderDramaFrame('M8 91V15Q50 3 92 15V91 M8 22Q29 36 50 23Q71 10 92 22 M8 15Q29 29 50 16Q71 3 92 15 M8 91Q29 83 50 91Q71 99 92 91 M13 40V67 M87 40V67 M28 91L28 85 M72 91L72 85', c);
    case 'fivemore-recliner-wings':
      return renderDramaFrame('M7 92V34Q0 21 9 14L23 7V28L17 35V77H29 M93 92V34Q100 21 91 14L77 7V28L83 35V77H71 M7 86H27 M73 86H93 M32 8Q50 4 68 8 M36 93H64 M12 39V61 M88 39V61', c);
    case 'littledetour-glass-arcade':
      return renderDramaFrame('M7 93V32Q50-17 93 32V93 M13 80V34Q50-6 87 34V80 M50 7V21 M24 14L30 26 M76 14L70 26 M8 33L19 38 M92 33L81 38 M7 93H28 M72 93H93', c);
    case 'littledetour-lock-beams':
      return renderDramaFrame('M8 92V31H20V92 M80 92V31H92V92 M8 47H20 M8 73H20 M80 47H92 M80 73H92 M10 10L47 20 M53 20L90 10 M12 17L46 26 M54 26L88 17 M31 92L50 86L69 92', c);
    case 'littledetour-shop-sign-bracket':
      return renderDramaFrame('M7 92V8H38Q48 8 48 17H31 M7 22Q23 22 23 8 M93 92V8H62Q52 8 52 17H69 M93 22Q77 22 77 8 M10 36H19V76H10 M81 36H90V76H81 M28 92H72 M36 92V86 M64 92V86', c);

    case 'sharedtable-chair-backs':
      return renderDramaFrame('M6 91V31Q6 17 20 17V78 M80 78V17Q94 17 94 31V91 M12 32H20 M12 44H20 M80 32H88 M80 44H88 M9 83H27 M73 83H91 M30 8H70 M35 93H65', c);
    case 'sharedtable-mat-fringe':
      return renderDramaFrame('M13 8L88 13L83 92L8 87Z M16 15L80 20 M15 79L76 84 M21 9L22 3 M38 10L39 4 M55 11L56 5 M72 12L73 6 M20 88L19 95 M38 89L37 96 M56 90L55 97 M74 91L73 98', c);
    case 'sharedtable-serving-handles':
      return renderDramaFrame('M26 10Q50 3 74 10L87 29V71L74 90Q50 97 26 90L13 71V29Z M13 35H5V65H13 M87 35H95V65H87 M30 16H70 M30 84H70', c);
    case 'betterview-canted-glazing':
      return renderDramaFrame('M5 89L16 11L84 6L95 89Z M16 11L26 27 M84 6L74 27 M5 89L25 77 M95 89L75 77 M16 11L11 72 M84 6L90 72 M35 9V20 M64 8V19', c);
    case 'betterview-stepped-parapet':
      return renderDramaFrame('M7 91V30H15V16H30V7H44 M56 7H70V16H85V30H93V91 M7 91H28V85H72V91H93 M8 46H17 M83 46H92 M8 65H17 M83 65H92', c);
    case 'betterview-facade-fins':
      return renderDramaFrame('M6 9L19 17V85L6 93Z M94 9L81 17V85L94 93Z M6 30L19 36 M6 53L19 58 M6 76L19 80 M94 30L81 36 M94 53L81 58 M94 76L81 80 M29 7L50 12L71 7 M29 93H71', c);
    case 'wearit-scalloped-trim':
      return renderDramaFrame('M9 29Q0 21 9 15Q5 4 17 8Q24 0 31 9 M69 9Q76 0 83 8Q95 4 91 15Q100 21 91 29 M9 39V70Q3 80 14 84L23 94H40 M91 39V70Q97 80 86 84L77 94H60 M14 85Q50 76 86 85', c);
    case 'wearit-visor-sweep':
      return renderDramaFrame('M7 75V30Q7 7 30 7H70Q93 7 93 30V75 M14 59V32 M86 59V32 M8 78Q50 62 92 78L84 92Q50 82 16 92Z M35 8L31 20 M65 8L69 20', c);
    case 'wearit-embroidered-bands':
      return renderDramaFrame('M6 11H20V89H6Z M80 11H94V89H80Z M9 23L17 31L9 39L17 47L9 55L17 63L9 71L17 79 M83 23L91 31L83 39L91 47L83 55L91 63L83 71L91 79 M31 8L39 16L47 8 M53 8L61 16L69 8 M31 92H69', c);
    case 'aftersunset-festoon-wire':
      return renderDramaFrame('M5 8Q50 31 95 8 M18 15V24Q13 31 18 34Q23 31 18 24 M50 20V29Q45 36 50 39Q55 36 50 29 M82 15V24Q77 31 82 34Q87 31 82 24 M8 48V91H27 M92 48V91H73 M40 94H60', c);
    case 'aftersunset-lit-balcony':
      return renderDramaFrame('M6 11H94 M11 11V28 M89 11V28 M7 72H93V91H7Z M21 72V91 M35 72V91 M50 72V91 M65 72V91 M79 72V91 M8 39V58 M92 39V58', c);
    case 'aftersunset-shutter-wings':
      return renderDramaFrame('M6 17L21 8V89L6 81Z M79 8L94 17V81L79 89Z M9 30L18 25 M9 44L18 39 M9 58L18 53 M9 72L18 67 M82 25L91 30 M82 39L91 44 M82 53L91 58 M82 67L91 72 M32 8H68 M28 94H72', c);
    case 'morealbum-sleeve-flaps':
      return renderDramaFrame('M8 21L21 8H79L92 21V81L79 94H21L8 81Z M8 21H27L21 8 M73 21H92 M79 8L73 21 M8 81H27L21 94 M73 81H92 M73 81L79 94 M8 39V63 M92 39V63', c);
    case 'morealbum-concertina-edges':
      return renderDramaFrame('M8 12L20 7L32 12L44 7 M56 7L68 12L80 7L92 12 M8 12V88L20 93L32 88L44 93 M56 93L68 88L80 93L92 88V12 M12 29L19 26V72L12 75 M88 29L81 26V72L88 75', c);
    case 'morealbum-binder-spine':
      return renderDramaFrame('M18 8H91V92H18Z M27 8V92 M19 25H9Q3 30 9 35H19 M19 46H9Q3 51 9 56H19 M19 67H9Q3 72 9 77H19 M42 9V17 M75 9V17 M42 83V91 M75 83V91', c);
    case 'foreverbegan-throne-arch':
      return renderDramaFrame('M9 92V40Q9 8 50 8Q91 8 91 40V92H9 M17 40Q17 16 50 16Q83 16 83 40 M36 10L33 4 M50 8V3 M64 10L67 4 M9 66H17 M83 66H91', c);
    case 'foreverbegan-collar-band':
      return renderDramaFrame('M7 8H33L50 27L67 8H93V92H7Z M40 8L50 19L60 8 M13 34V40 M13 47V53 M13 60V66 M87 34V40 M87 47V53 M87 60V66', c);
    case 'foreverbegan-scallop-hem':
      return renderDramaFrame('M7 80V7H93V80 M7 80Q14 92 21 80Q28 92 36 80Q43 92 50 80Q57 92 64 80Q71 92 79 80Q86 92 93 80 M30 14L35 19L40 14L45 19L50 14L55 19L60 14L65 19L70 14', c);

    default: return '';
  }
}

// ── Shape Zone (center, ~28-72 extent) ──

function renderShape(attr) {
  const c = attr.color;
  const o = 0.85;
  switch (attr.shape) {
    // ── Azulejo ──
    case 'cross':
      return `<rect x="28" y="42" width="44" height="16" rx="2" fill="${c}" opacity="${o}"/>` +
             `<rect x="42" y="28" width="16" height="44" rx="2" fill="${c}" opacity="${o}"/>`;
    case 'flower':
      return `<ellipse cx="50" cy="36" rx="8" ry="14" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="50" cy="64" rx="8" ry="14" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="36" cy="50" rx="14" ry="8" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="64" cy="50" rx="14" ry="8" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="50" r="6" fill="${c}" opacity="${o}"/>`;
    case 'star': {
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * 45 - 90) * Math.PI / 180;
        const r = i % 2 === 0 ? 24 : 10;
        pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${c}" opacity="${o}"/>`;
    }
    case 'diamond':
      return `<polygon points="50,28 72,50 50,72 28,50" fill="${c}" opacity="${o}"/>`;
    case 'clover':
      return `<circle cx="38" cy="38" r="12" fill="${c}" opacity="${o}"/>` +
             `<circle cx="62" cy="38" r="12" fill="${c}" opacity="${o}"/>` +
             `<circle cx="38" cy="62" r="12" fill="${c}" opacity="${o}"/>` +
             `<circle cx="62" cy="62" r="12" fill="${c}" opacity="${o}"/>`;
    // ── Celestial ──
    case 'crescent':
      return `<path d="M60,30 A22,22 0 1,1 60,70 A16,16 0 1,0 60,30" fill="${c}" opacity="${o}"/>`;
    case 'starburst': {
      const pts = [];
      for (let i = 0; i < 12; i++) {
        const a = (i * 30 - 90) * Math.PI / 180;
        const r = i % 2 === 0 ? 24 : 8;
        pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${c}" opacity="${o}"/>`;
    }
    case 'hexagon':
      return `<polygon points="50,28 72,39 72,61 50,72 28,61 28,39" fill="${c}" opacity="${o}"/>`;
    case 'saturn':
      return `<circle cx="50" cy="50" r="14" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="50" cy="50" rx="24" ry="6" fill="none" stroke="${c}" stroke-width="3" opacity="${o*0.7}" transform="rotate(-20,50,50)"/>`;
    case 'eye':
      return `<path d="M28,50 Q50,30 72,50 Q50,70 28,50 Z" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="50" r="7" fill="white" opacity="0.5"/>`;
    // ── Garden ──
    case 'heart':
      return `<path d="M50,65 L32,47 A12,12 0 0,1 50,38 A12,12 0 0,1 68,47 Z" fill="${c}" opacity="${o}"/>`;
    case 'tulip':
      return `<path d="M50,32 Q60,38 58,52 L50,48 L42,52 Q40,38 50,32 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="48" x2="50" y2="70" stroke="${c}" stroke-width="3" opacity="${o*0.7}"/>` +
             `<path d="M50,62 Q42,56 38,60" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.5}"/>`;
    case 'leaf':
      return `<path d="M35,65 Q35,35 50,30 Q65,35 65,65 Q50,55 35,65 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="30" x2="50" y2="62" stroke="white" stroke-width="1.5" opacity="0.3"/>`;
    case 'raindrop':
      return `<path d="M50,30 Q62,48 62,58 A12,12 0 0,1 38,58 Q38,48 50,30 Z" fill="${c}" opacity="${o}"/>`;
    case 'sun': {
      let rays = '';
      for (let i = 0; i < 8; i++) {
        const a = i * 45 * Math.PI / 180;
        const x1 = (50 + 16 * Math.cos(a)).toFixed(1);
        const y1 = (50 + 16 * Math.sin(a)).toFixed(1);
        const x2 = (50 + 24 * Math.cos(a)).toFixed(1);
        const y2 = (50 + 24 * Math.sin(a)).toFixed(1);
        rays += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="3" opacity="${o*0.8}"/>`;
      }
      return `<circle cx="50" cy="50" r="12" fill="${c}" opacity="${o}"/>` + rays;
    }
    // ── Deco ──
    case 'arch':
      return `<path d="M32,70 L32,48 A18,18 0 0,1 68,48 L68,70" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/>`;
    case 'bowtie':
      return `<polygon points="30,35 50,50 30,65" fill="${c}" opacity="${o}"/>` +
             `<polygon points="70,35 50,50 70,65" fill="${c}" opacity="${o}"/>`;
    case 'pentagon': {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 - 90) * Math.PI / 180;
        pts.push(`${(50 + 22 * Math.cos(a)).toFixed(1)},${(50 + 22 * Math.sin(a)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${c}" opacity="${o}"/>`;
    }
    case 'keystone':
      return `<polygon points="36,32 64,32 70,68 30,68" fill="${c}" opacity="${o}"/>`;
    case 'fan-shape':
      return `<path d="M50,70 L30,35 A24,24 0 0,1 70,35 Z" fill="${c}" opacity="${o}"/>`;
    // ── Mosaic ──
    case 'octagon': {
      const s = 10;
      return `<polygon points="${50-s},28 ${50+s},28 72,${50-s} 72,${50+s} ${50+s},72 ${50-s},72 28,${50+s} 28,${50-s}" fill="${c}" opacity="${o}"/>`;
    }
    case 'arrow-shape':
      return `<polygon points="50,28 70,50 58,50 58,72 42,72 42,50 30,50" fill="${c}" opacity="${o}"/>`;
    case 'hourglass':
      return `<polygon points="32,30 68,30 50,50 68,70 32,70 50,50" fill="${c}" opacity="${o}"/>`;
    case 'shield':
      return `<path d="M50,30 L68,38 L68,55 Q68,70 50,72 Q32,70 32,55 L32,38 Z" fill="${c}" opacity="${o}"/>`;
    case 'spiral':
      return `<path d="M50,50 A5,5 0 0,1 55,45 A10,10 0 0,1 60,55 A15,15 0 0,1 45,65 A20,20 0 0,1 30,45 A25,25 0 0,1 55,25" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>`;
    // ── Candy ──
    case 'lollipop':
      return `<circle cx="50" cy="42" r="16" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="58" x2="50" y2="74" stroke="${c}" stroke-width="4" opacity="${o*0.7}"/>`;
    case 'gumdrop':
      return `<path d="M34,65 L34,50 Q34,32 50,32 Q66,32 66,50 L66,65 Z" fill="${c}" opacity="${o}"/>`;
    case 'pretzel':
      return `<circle cx="40" cy="42" r="10" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<circle cx="60" cy="42" r="10" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M40,52 L50,65 L60,52" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>`;
    case 'donut':
      return `<circle cx="50" cy="50" r="18" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="50" r="7" fill="white" opacity="0.7"/>`;
    case 'bonbon':
      return `<ellipse cx="50" cy="50" rx="20" ry="14" fill="${c}" opacity="${o}"/>` +
             `<polygon points="30,50 22,42 22,58" fill="${c}" opacity="${o*0.6}"/>` +
             `<polygon points="70,50 78,42 78,58" fill="${c}" opacity="${o*0.6}"/>`;
    // ── Noir ──
    case 'spade':
      return `<path d="M50,30 Q62,45 65,55 A12,12 0 0,1 50,65 A12,12 0 0,1 35,55 Q38,45 50,30 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="47" y="62" width="6" height="10" rx="1" fill="${c}" opacity="${o*0.7}"/>`;
    case 'crown':
      return `<polygon points="30,60 30,40 38,50 50,35 62,50 70,40 70,60" fill="${c}" opacity="${o}"/>` +
             `<rect x="30" y="58" width="40" height="6" rx="1" fill="${c}" opacity="${o}"/>`;
    case 'bolt-shape':
      return `<polygon points="52,28 40,48 48,48 38,72 62,46 52,46 62,28" fill="${c}" opacity="${o}"/>`;
    case 'mask':
      return `<path d="M30,42 Q30,35 50,32 Q70,35 70,42 L70,55 Q70,65 50,68 Q30,65 30,55 Z" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="40" cy="46" rx="6" ry="5" fill="white" opacity="0.6"/>` +
             `<ellipse cx="60" cy="46" rx="6" ry="5" fill="white" opacity="0.6"/>`;
    case 'key':
      return `<circle cx="50" cy="38" r="10" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<rect x="48" y="48" width="4" height="20" rx="1" fill="${c}" opacity="${o}"/>` +
             `<rect x="52" y="58" width="6" height="3" rx="1" fill="${c}" opacity="${o}"/>` +
             `<rect x="52" y="64" width="4" height="3" rx="1" fill="${c}" opacity="${o}"/>`;
    // ── Sepia ──
    case 'quill':
      return `<path d="M58,30 Q52,42 48,55 L46,70" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<path d="M58,30 Q68,28 62,38 Q56,44 52,42" fill="${c}" opacity="${o*0.7}"/>` +
             `<path d="M58,30 Q54,24 60,22" fill="${c}" opacity="${o*0.5}"/>`;
    case 'compass': {
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const a1 = (i * 90 - 90) * Math.PI / 180;
        const a2 = ((i * 90 + 45) - 90) * Math.PI / 180;
        pts.push(`${(50 + 22 * Math.cos(a1)).toFixed(1)},${(50 + 22 * Math.sin(a1)).toFixed(1)}`);
        pts.push(`${(50 + 8 * Math.cos(a2)).toFixed(1)},${(50 + 8 * Math.sin(a2)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="50" r="4" fill="white" opacity="0.4"/>`;
    }
    case 'anchor':
      return `<circle cx="50" cy="36" r="6" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="50" y1="42" x2="50" y2="68" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<path d="M36,62 Q36,70 50,68 Q64,70 64,62" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="42" y1="50" x2="58" y2="50" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
    case 'fleur':
      return `<path d="M50,30 Q56,40 50,50 Q44,40 50,30" fill="${c}" opacity="${o}"/>` +
             `<path d="M50,50 Q40,44 30,50 Q40,56 50,50" fill="${c}" opacity="${o}"/>` +
             `<path d="M50,50 Q60,44 70,50 Q60,56 50,50" fill="${c}" opacity="${o}"/>` +
             `<path d="M50,50 Q56,60 50,70 Q44,60 50,50" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="50" r="5" fill="${c}" opacity="${o}"/>`;
    case 'lantern':
      return `<rect x="44" y="30" width="12" height="4" rx="1" fill="${c}" opacity="${o}"/>` +
             `<path d="M40,34 Q40,55 44,60 L56,60 Q60,55 60,34 Z" fill="${c}" opacity="${o*0.7}"/>` +
             `<rect x="42" y="60" width="16" height="4" rx="1" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="26" x2="50" y2="30" stroke="${c}" stroke-width="2" opacity="${o}"/>`;
    // ── Neon ──
    case 'lightning':
      return `<polygon points="52,28 42,48 50,48 38,72 58,44 50,44 60,28" fill="${c}" opacity="${o}"/>`;
    case 'pixel-heart':
      return `<rect x="38" y="38" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="56" y="38" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="32" y="44" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="38" y="44" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="44" y="44" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="50" y="44" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="56" y="44" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="62" y="44" width="6" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="32" y="50" width="36" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="38" y="56" width="24" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="44" y="62" width="12" height="6" fill="${c}" opacity="${o}"/>`;
    case 'pac-ghost':
      return `<path d="M35,55 L35,42 A15,15 0 0,1 65,42 L65,55 L60,50 L55,55 L50,50 L45,55 L40,50 L35,55 Z" fill="${c}" opacity="${o}"/>` +
             `<circle cx="43" cy="42" r="3" fill="white" opacity="0.7"/>` +
             `<circle cx="57" cy="42" r="3" fill="white" opacity="0.7"/>`;
    case 'controller':
      return `<rect x="32" y="44" width="36" height="18" rx="8" fill="${c}" opacity="${o}"/>` +
             `<circle cx="40" cy="40" r="6" fill="${c}" opacity="${o}"/>` +
             `<circle cx="60" cy="40" r="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="46" y="44" width="8" height="4" rx="1" fill="white" opacity="0.3"/>`;
    case 'gem':
      return `<polygon points="50,30 68,48 50,70 32,48" fill="${c}" opacity="${o}"/>` +
             `<line x1="32" y1="48" x2="68" y2="48" stroke="white" stroke-width="1.5" opacity="0.3"/>` +
             `<line x1="50" y1="30" x2="50" y2="70" stroke="white" stroke-width="1" opacity="0.2"/>`;
    // ── Tropical ──
    case 'flamingo':
      return `<path d="M55,32 Q58,38 56,48 Q54,55 50,58" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<circle cx="55" cy="30" r="4" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="48" cy="56" rx="8" ry="6" fill="${c}" opacity="${o}"/>` +
             `<line x1="48" y1="62" x2="48" y2="72" stroke="${c}" stroke-width="2" opacity="${o*0.7}"/>`;
    case 'pineapple':
      return `<ellipse cx="50" cy="54" rx="12" ry="16" fill="${c}" opacity="${o}"/>` +
             `<line x1="40" y1="46" x2="60" y2="62" stroke="white" stroke-width="1" opacity="0.25"/>` +
             `<line x1="60" y1="46" x2="40" y2="62" stroke="white" stroke-width="1" opacity="0.25"/>` +
             `<polygon points="50,36 44,30 48,36 42,28 50,34 58,28 52,36 56,30 50,36" fill="${c}" opacity="${o*0.8}"/>`;
    case 'hibiscus': {
      let s = '';
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 - 90) * Math.PI / 180;
        const px = (50 + 14 * Math.cos(a)).toFixed(1);
        const py = (50 + 14 * Math.sin(a)).toFixed(1);
        s += `<ellipse cx="${px}" cy="${py}" rx="8" ry="5" fill="${c}" opacity="${o}" transform="rotate(${i*72},${px},${py})"/>`;
      }
      return s + `<circle cx="50" cy="50" r="5" fill="white" opacity="0.5"/>`;
    }
    case 'surfboard':
      return `<rect x="46" y="30" width="8" height="40" rx="4" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="34" x2="50" y2="66" stroke="white" stroke-width="1.5" opacity="0.3"/>`;
    case 'starfish': {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 72 - 90) * Math.PI / 180;
        const a2 = ((i * 72 + 36) - 90) * Math.PI / 180;
        pts.push(`${(50 + 22 * Math.cos(a1)).toFixed(1)},${(50 + 22 * Math.sin(a1)).toFixed(1)}`);
        pts.push(`${(50 + 9 * Math.cos(a2)).toFixed(1)},${(50 + 9 * Math.sin(a2)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${c}" opacity="${o}"/>`;
    }

    // ── Indian ──
    case 'diya':
      return `<ellipse cx="50" cy="60" rx="14" ry="8" fill="${c}" opacity="${o}"/>` +
             `<path d="M42,56 Q50,30 58,56" fill="${c}" opacity="${o*0.8}"/>` +
             `<path d="M48,34 Q50,24 52,34" fill="${c}" opacity="${o*0.9}"/>` +
             `<ellipse cx="50" cy="28" rx="3" ry="5" fill="${c}" opacity="${o*0.6}"/>`;
    case 'lotus': {
      const o2 = o;
      let s = '';
      for (let i = 0; i < 7; i++) {
        const ang = -90 + (i - 3) * 22;
        const a = ang * Math.PI / 180;
        const px = (50 + 18 * Math.cos(a)).toFixed(1);
        const py = (50 + 18 * Math.sin(a)).toFixed(1);
        s += `<ellipse cx="${px}" cy="${py}" rx="7" ry="14" fill="${c}" opacity="${o2*0.7}" transform="rotate(${ang},${px},${py})"/>`;
      }
      return s + `<circle cx="50" cy="50" r="5" fill="white" opacity="0.4"/>`;
    }
    case 'elephant':
      return `<ellipse cx="50" cy="52" rx="16" ry="13" fill="${c}" opacity="${o}"/>` +
             `<circle cx="38" cy="42" r="10" fill="${c}" opacity="${o}"/>` +
             `<path d="M30,46 Q26,60 30,70" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o*0.9}"/>` +
             `<rect x="40" y="63" width="6" height="12" rx="2" fill="${c}" opacity="${o*0.8}"/>` +
             `<rect x="54" y="63" width="6" height="12" rx="2" fill="${c}" opacity="${o*0.8}"/>` +
             `<circle cx="35" cy="40" r="2" fill="white" opacity="0.5"/>`;
    case 'peacock': {
      let s = '';
      for (let i = 0; i < 5; i++) {
        const ang = -90 + (i - 2) * 30;
        const a = ang * Math.PI / 180;
        const px = (50 + 20 * Math.cos(a)).toFixed(1);
        const py = (50 + 20 * Math.sin(a)).toFixed(1);
        s += `<ellipse cx="${px}" cy="${py}" rx="6" ry="14" fill="${c}" opacity="${o*0.6}" transform="rotate(${ang},${px},${py})"/>`;
        s += `<circle cx="${(50 + 16*Math.cos(a)).toFixed(1)}" cy="${(50 + 16*Math.sin(a)).toFixed(1)}" r="2.5" fill="white" opacity="0.3"/>`;
      }
      s += `<ellipse cx="50" cy="60" rx="8" ry="11" fill="${c}" opacity="${o}"/>`;
      s += `<circle cx="50" cy="52" r="5" fill="${c}" opacity="${o}"/>`;
      return s;
    }
    case 'mango-paisley':
      return `<path d="M50,30 C65,30 70,45 65,60 C60,72 50,75 45,68 C38,58 38,35 50,30Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M50,38 C58,38 62,48 58,56" fill="none" stroke="white" stroke-width="1.5" opacity="0.3"/>`;

    // ── Bollywood ──
    case 'filmi-star': {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 72 - 90) * Math.PI / 180;
        const a2 = ((i * 72 + 36) - 90) * Math.PI / 180;
        pts.push(`${(50 + 22 * Math.cos(a1)).toFixed(1)},${(50 + 22 * Math.sin(a1)).toFixed(1)}`);
        pts.push(`${(50 + 10 * Math.cos(a2)).toFixed(1)},${(50 + 10 * Math.sin(a2)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${c}" opacity="${o}"/>`;
    }
    case 'filmi-heart':
      return `<path d="M50,68 C35,55 28,42 35,35 C42,28 50,35 50,40 C50,35 58,28 65,35 C72,42 65,55 50,68Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M46,38 L54,38 L50,32Z" fill="white" opacity="0.3"/>`;
    case 'microphone':
      return `<circle cx="50" cy="38" r="10" fill="${c}" opacity="${o}"/>` +
             `<rect x="47" y="48" width="6" height="18" rx="2" fill="${c}" opacity="${o*0.9}"/>` +
             `<line x1="40" y1="70" x2="60" y2="70" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o*0.7}"/>` +
             `<line x1="50" y1="66" x2="50" y2="70" stroke="${c}" stroke-width="2" opacity="${o*0.7}"/>`;
    case 'clapperboard':
      return `<rect x="34" y="42" width="32" height="24" rx="2" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="36" width="32" height="8" fill="${c}" opacity="${o*0.8}"/>` +
             `<line x1="40" y1="36" x2="44" y2="44" stroke="white" stroke-width="1.5" opacity="0.4"/>` +
             `<line x1="48" y1="36" x2="52" y2="44" stroke="white" stroke-width="1.5" opacity="0.4"/>` +
             `<line x1="56" y1="36" x2="60" y2="44" stroke="white" stroke-width="1.5" opacity="0.4"/>`;
    case 'dancing-figure':
      return `<circle cx="50" cy="34" r="5" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="39" x2="50" y2="56" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o}"/>` +
             `<line x1="50" y1="44" x2="38" y2="38" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o*0.9}"/>` +
             `<line x1="50" y1="44" x2="64" y2="50" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o*0.9}"/>` +
             `<line x1="50" y1="56" x2="40" y2="70" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o*0.9}"/>` +
             `<line x1="50" y1="56" x2="62" y2="68" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o*0.9}"/>`;

    // ── Arithmetic ──
    case 'plus-sign':
      return `<rect x="46" y="32" width="8" height="36" rx="2" fill="${c}" opacity="${o}"/>` +
             `<rect x="32" y="46" width="36" height="8" rx="2" fill="${c}" opacity="${o}"/>`;
    case 'divide-symbol':
      return `<rect x="32" y="47" width="36" height="6" rx="2" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="36" r="5" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="64" r="5" fill="${c}" opacity="${o}"/>`;
    case 'pi-symbol':
      return `<line x1="32" y1="38" x2="68" y2="38" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/>` +
             `<line x1="42" y1="38" x2="40" y2="68" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="${o*0.9}"/>` +
             `<path d="M56,38 Q58,58 62,68" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="${o*0.9}"/>`;
    case 'infinity':
      return `<path d="M50,50 C40,36 24,36 24,50 C24,64 40,64 50,50 C60,36 76,36 76,50 C76,64 60,64 50,50Z" fill="none" stroke="${c}" stroke-width="3.5" opacity="${o}"/>`;
    case 'abacus': {
      let s = '';
      s += `<rect x="32" y="30" width="2" height="40" fill="${c}" opacity="${o*0.5}"/>`;
      s += `<rect x="66" y="30" width="2" height="40" fill="${c}" opacity="${o*0.5}"/>`;
      const rows = [36, 46, 56];
      const beadCounts = [2, 3, 1];
      for (let r = 0; r < 3; r++) {
        s += `<line x1="32" y1="${rows[r]}" x2="68" y2="${rows[r]}" stroke="${c}" stroke-width="1.5" opacity="${o*0.3}"/>`;
        for (let b = 0; b < beadCounts[r]; b++) {
          s += `<circle cx="${38 + b * 10}" cy="${rows[r]}" r="4" fill="${c}" opacity="${o}"/>`;
        }
      }
      return s;
    }

    // ── Sky ──
    case 'airplane':
      return `<polygon points="50,28 56,50 74,58 56,54 58,72 50,64 42,72 44,54 26,58 44,50" fill="${c}" opacity="${o}"/>`;
    case 'songbird': {
      const o2 = o * 0.9;
      return `<circle cx="55" cy="46" r="7" fill="${c}" opacity="${o}"/>` +
             `<circle cx="63" cy="41" r="4.5" fill="${c}" opacity="${o}"/>` +
             `<path d="M67,40 L73,38 L67,42" fill="${c}" opacity="${o}"/>` +
             `<path d="M48,46 Q38,34 28,38" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o2}"/>` +
             `<path d="M48,50 Q40,56 32,54" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o2*0.8}"/>` +
             `<circle cx="65" cy="40" r="1.2" fill="#333" opacity="0.5"/>`;
    }
    case 'bright-sun': {
      let s = `<circle cx="50" cy="50" r="12" fill="${c}" opacity="${o}"/>`;
      for (let i = 0; i < 8; i++) {
        const a = i * 45 * Math.PI / 180;
        const x1 = 50 + 16 * Math.cos(a), y1 = 50 + 16 * Math.sin(a);
        const x2 = 50 + 24 * Math.cos(a), y2 = 50 + 24 * Math.sin(a);
        s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o*0.8}"/>`;
      }
      return s;
    }
    case 'kite':
      return `<polygon points="50,30 62,50 50,66 38,50" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="30" x2="50" y2="66" stroke="#fff" stroke-width="1" opacity="0.3"/>` +
             `<line x1="38" y1="50" x2="62" y2="50" stroke="#fff" stroke-width="1" opacity="0.3"/>` +
             `<path d="M50,66 Q46,74 52,78 Q48,82 50,86" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.7}"/>`;
    case 'hot-air-balloon':
      return `<ellipse cx="50" cy="42" rx="14" ry="18" fill="${c}" opacity="${o}"/>` +
             `<path d="M42,30 Q50,24 58,30" fill="none" stroke="#fff" stroke-width="1" opacity="0.3"/>` +
             `<path d="M38,42 Q50,48 62,42" fill="none" stroke="#fff" stroke-width="1" opacity="0.25"/>` +
             `<line x1="38" y1="55" x2="44" y2="66" stroke="${c}" stroke-width="1.5" opacity="${o*0.6}"/>` +
             `<line x1="62" y1="55" x2="56" y2="66" stroke="${c}" stroke-width="1.5" opacity="${o*0.6}"/>` +
             `<rect x="43" y="65" width="14" height="8" rx="2" fill="${c}" opacity="${o*0.7}"/>`;

    // ── Street Food ──
    case 'pizza-slice':
      return `<polygon points="50,30 34,70 66,70" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,30 34,70 66,70" fill="none" stroke="#fff" stroke-width="1" opacity="0.3"/>` +
             `<circle cx="45" cy="52" r="3.5" fill="#e53935" opacity="${o*0.7}"/>` +
             `<circle cx="55" cy="56" r="3" fill="#e53935" opacity="${o*0.65}"/>` +
             `<circle cx="50" cy="64" r="2.5" fill="#e53935" opacity="${o*0.6}"/>` +
             `<path d="M36,68 Q50,72 64,68" fill="none" stroke="#fdd835" stroke-width="2" opacity="0.5"/>`;
    case 'taco':
      return `<path d="M30,58 Q50,30 70,58" fill="${c}" opacity="${o}"/>` +
             `<path d="M30,58 L70,58" stroke="${c}" stroke-width="2" opacity="${o}"/>` +
             `<path d="M30,58 Q50,30 70,58" fill="none" stroke="#fff" stroke-width="1" opacity="0.3"/>` +
             `<circle cx="42" cy="50" r="2.5" fill="#4caf50" opacity="0.6"/>` +
             `<circle cx="52" cy="46" r="2" fill="#ff7043" opacity="0.6"/>` +
             `<circle cx="58" cy="52" r="2.5" fill="#ffeb3b" opacity="0.5"/>` +
             `<rect x="35" y="56" width="30" height="4" rx="2" fill="${c}" opacity="${o*0.8}"/>`;
    case 'boba-cup':
      return `<path d="M38,32 L34,68 Q50,72 66,68 L62,32 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="36" y="28" width="28" height="6" rx="2" fill="${c}" opacity="${o*0.9}"/>` +
             `<line x1="50" y1="28" x2="50" y2="20" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o*0.7}"/>` +
             `<circle cx="42" cy="58" r="3" fill="#fff" opacity="0.35"/>` +
             `<circle cx="50" cy="62" r="2.5" fill="#fff" opacity="0.3"/>` +
             `<circle cx="56" cy="56" r="3" fill="#fff" opacity="0.35"/>` +
             `<circle cx="46" cy="52" r="2" fill="#fff" opacity="0.25"/>`;
    case 'soft-pretzel':
      return `<path d="M40,65 Q30,50 40,40 Q50,30 60,40 Q70,50 60,65" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/>` +
             `<path d="M40,65 Q50,58 60,65" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/>` +
             `<circle cx="38" cy="48" r="1.5" fill="#fff" opacity="0.4"/>` +
             `<circle cx="62" cy="48" r="1.5" fill="#fff" opacity="0.4"/>` +
             `<circle cx="50" cy="35" r="1.5" fill="#fff" opacity="0.4"/>`;
    case 'dumpling':
      return `<ellipse cx="50" cy="52" rx="18" ry="13" fill="${c}" opacity="${o}"/>` +
             `<path d="M32,52 Q38,42 44,46 Q50,50 56,44 Q62,40 68,52" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.35"/>` +
             `<ellipse cx="50" cy="52" rx="18" ry="13" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.2"/>`;

    // ── Arctic ──
    case 'snowflake': {
      let s = '';
      for (let a = 0; a < 6; a++) {
        const ang = a * 60 * Math.PI / 180;
        const x2 = 50 + 18 * Math.cos(ang), y2 = 50 + 18 * Math.sin(ang);
        s += `<line x1="50" y1="50" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o}"/>`;
        const bx = 50 + 12 * Math.cos(ang), by = 50 + 12 * Math.sin(ang);
        const la = ang + 0.6, ra = ang - 0.6;
        s += `<line x1="${bx}" y1="${by}" x2="${bx + 5 * Math.cos(la)}" y2="${by + 5 * Math.sin(la)}" stroke="${c}" stroke-width="1.2" opacity="${o*0.7}"/>`;
        s += `<line x1="${bx}" y1="${by}" x2="${bx + 5 * Math.cos(ra)}" y2="${by + 5 * Math.sin(ra)}" stroke="${c}" stroke-width="1.2" opacity="${o*0.7}"/>`;
      }
      s += `<circle cx="50" cy="50" r="3" fill="${c}" opacity="${o}"/>`;
      return s;
    }
    case 'penguin':
      return `<ellipse cx="50" cy="50" rx="14" ry="18" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="50" cy="52" rx="9" ry="13" fill="#fff" opacity="0.6"/>` +
             `<circle cx="45" cy="43" r="2" fill="#fff" opacity="0.8"/>` +
             `<circle cx="55" cy="43" r="2" fill="#fff" opacity="0.8"/>` +
             `<circle cx="45" cy="43" r="1" fill="#111" opacity="0.9"/>` +
             `<circle cx="55" cy="43" r="1" fill="#111" opacity="0.9"/>` +
             `<polygon points="50,46 47,50 53,50" fill="#ff9800" opacity="0.8"/>` +
             `<path d="M36,50 L32,58 L38,56" fill="${c}" opacity="${o*0.8}"/>` +
             `<path d="M64,50 L68,58 L62,56" fill="${c}" opacity="${o*0.8}"/>` +
             `<ellipse cx="46" cy="67" rx="4" ry="2" fill="#ff9800" opacity="0.7"/>` +
             `<ellipse cx="54" cy="67" rx="4" ry="2" fill="#ff9800" opacity="0.7"/>`;
    case 'igloo':
      return `<path d="M28,62 Q50,26 72,62 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="28" y="60" width="44" height="8" rx="1" fill="${c}" opacity="${o*0.9}"/>` +
             `<path d="M30,45 Q50,43 70,45" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.25"/>` +
             `<path d="M29,52 Q50,50 71,52" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.25"/>` +
             `<path d="M28,59 Q50,57 72,59" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.25"/>` +
             `<path d="M44,62 Q44,55 50,55 Q56,55 56,62" fill="#0d47a1" opacity="0.5"/>`;
    case 'polar-bear':
      return `<ellipse cx="50" cy="52" rx="16" ry="14" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="38" r="10" fill="${c}" opacity="${o}"/>` +
             `<circle cx="42" cy="33" r="4" fill="${c}" opacity="${o}"/>` +
             `<circle cx="58" cy="33" r="4" fill="${c}" opacity="${o}"/>` +
             `<circle cx="42" cy="33" r="2.5" fill="#fff" opacity="0.3"/>` +
             `<circle cx="58" cy="33" r="2.5" fill="#fff" opacity="0.3"/>` +
             `<circle cx="46" cy="37" r="1.5" fill="#111" opacity="0.8"/>` +
             `<circle cx="54" cy="37" r="1.5" fill="#111" opacity="0.8"/>` +
             `<ellipse cx="50" cy="41" rx="3" ry="2" fill="#111" opacity="0.7"/>`;
    case 'aurora':
      return `<path d="M30,60 Q38,35 50,45 Q62,55 70,32" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/>` +
             `<path d="M28,65 Q40,40 52,50 Q64,60 72,38" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o*0.6}"/>` +
             `<path d="M32,55 Q42,32 54,42 Q66,52 74,28" fill="none" stroke="#4caf50" stroke-width="2" stroke-linecap="round" opacity="0.4"/>` +
             `<path d="M26,68 Q36,48 48,55 Q60,62 68,42" fill="none" stroke="#7b1fa2" stroke-width="1.5" stroke-linecap="round" opacity="0.3"/>`;

    // ── Apps ──
    case 'chat-bubble':
      return `<rect x="30" y="32" width="40" height="28" rx="8" fill="${c}" opacity="${o}"/>` +
             `<polygon points="38,60 44,60 36,70" fill="${c}" opacity="${o}"/>` +
             `<line x1="38" y1="42" x2="62" y2="42" stroke="#fff" stroke-width="2" opacity="0.3"/>` +
             `<line x1="38" y1="48" x2="56" y2="48" stroke="#fff" stroke-width="2" opacity="0.25"/>`;
    case 'wifi-icon':
      return `<path d="M26,52 Q50,28 74,52" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}"/>` +
             `<path d="M34,56 Q50,40 66,56" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="${o * 0.8}"/>` +
             `<path d="M42,60 Q50,50 58,60" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o * 0.7}"/>` +
             `<circle cx="50" cy="66" r="3" fill="${c}" opacity="${o}"/>`;
    case 'battery-shape':
      return `<rect x="30" y="35" width="36" height="24" rx="3" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<rect x="66" y="42" width="5" height="10" rx="1" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="39" width="20" height="16" rx="1" fill="${c}" opacity="${o * 0.6}"/>`;
    case 'bell-icon':
      return `<path d="M38,55 Q38,35 50,32 Q62,35 62,55 L65,60 L35,60 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="28" x2="50" y2="32" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<circle cx="50" cy="27" r="2" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="50" cy="64" rx="5" ry="3" fill="${c}" opacity="${o * 0.7}"/>`;

    // ── Laundry ──
    case 'sock-shape':
      return `<path d="M42,30 L42,58 Q42,70 50,70 Q58,70 58,62 L58,55 L48,55 L48,30 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="42" y1="38" x2="48" y2="38" stroke="#fff" stroke-width="1.5" opacity="0.25"/>` +
             `<line x1="42" y1="42" x2="48" y2="42" stroke="#fff" stroke-width="1.5" opacity="0.25"/>`;
    case 'hanger':
      return `<path d="M50,30 L50,36 L28,56 L72,56 Z" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" opacity="${o}"/>` +
             `<circle cx="50" cy="28" r="3" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="28" y1="56" x2="72" y2="56" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
    case 'clothespin':
      return `<rect x="46" y="30" width="8" height="35" rx="2" fill="${c}" opacity="${o}"/>` +
             `<path d="M44,65 L46,50 L50,50 L48,68 Z" fill="${c}" opacity="${o * 0.8}"/>` +
             `<path d="M56,65 L54,50 L50,50 L52,68 Z" fill="${c}" opacity="${o * 0.8}"/>` +
             `<rect x="44" y="34" width="12" height="4" rx="1" fill="${c}" opacity="${o}"/>`;
    case 'iron-shape':
      return `<path d="M30,55 L30,42 L70,42 L70,55 L60,65 L30,65 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="44" y="35" width="6" height="10" rx="1" fill="${c}" opacity="${o * 0.7}"/>` +
             `<line x1="34" y1="55" x2="66" y2="55" stroke="#fff" stroke-width="1.5" opacity="0.2"/>`;

    // ── Jeweler ──
    case 'diamond-gem':
      return `<polygon points="50,28 70,48 50,72 30,48" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="28" x2="30" y2="48" stroke="#fff" stroke-width="1" opacity="0.25"/>` +
             `<line x1="50" y1="28" x2="70" y2="48" stroke="#fff" stroke-width="1" opacity="0.25"/>` +
             `<line x1="30" y1="48" x2="70" y2="48" stroke="#fff" stroke-width="1" opacity="0.2"/>` +
             `<line x1="50" y1="28" x2="50" y2="72" stroke="#fff" stroke-width="0.8" opacity="0.15"/>`;
    case 'pearl-drop':
      return `<circle cx="50" cy="48" r="14" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="45" cy="43" rx="4" ry="3" fill="#fff" opacity="0.2"/>` +
             `<path d="M50,32 L50,28 L48,24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o * 0.7}"/>`;
    case 'watch-face':
      return `<circle cx="50" cy="50" r="18" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<circle cx="50" cy="50" r="15" fill="${c}" opacity="${o * 0.3}"/>` +
             `<line x1="50" y1="50" x2="50" y2="38" stroke="${c}" stroke-width="2" opacity="${o}"/>` +
             `<line x1="50" y1="50" x2="60" y2="54" stroke="${c}" stroke-width="1.5" opacity="${o * 0.8}"/>` +
             `<circle cx="50" cy="50" r="2" fill="${c}" opacity="${o}"/>` +
             `<rect x="68" y="46" width="4" height="8" rx="1" fill="${c}" opacity="${o * 0.7}"/>`;
    case 'tiara':
      return `<path d="M28,60 Q35,40 42,52 Q50,30 58,52 Q65,40 72,60" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o}"/>` +
             `<line x1="26" y1="60" x2="74" y2="60" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<circle cx="50" cy="33" r="3" fill="${c}" opacity="${o * 0.8}"/>`;

    // ── Royal Court ──
    case 'royal-crown':
      return `<polygon points="30,62 30,42 38,52 50,35 62,52 70,42 70,62" fill="${c}" opacity="${o}"/>` +
             `<rect x="28" y="62" width="44" height="6" rx="1" fill="${c}" opacity="${o}"/>` +
             `<circle cx="38" cy="42" r="2.5" fill="${c}" opacity="${o * 0.8}"/>` +
             `<circle cx="50" cy="35" r="2.5" fill="${c}" opacity="${o * 0.8}"/>` +
             `<circle cx="62" cy="42" r="2.5" fill="${c}" opacity="${o * 0.8}"/>`;
    case 'scepter':
      return `<line x1="50" y1="30" x2="50" y2="72" stroke="${c}" stroke-width="3.5" stroke-linecap="round" opacity="${o}"/>` +
             `<polygon points="44,30 50,20 56,30" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="22" r="4" fill="${c}" opacity="${o * 0.8}"/>` +
             `<rect x="46" y="68" width="8" height="4" rx="1" fill="${c}" opacity="${o * 0.7}"/>`;
    case 'throne-shape':
      return `<rect x="36" y="45" width="28" height="24" rx="2" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="34" width="32" height="14" rx="3" fill="${c}" opacity="${o * 0.9}"/>` +
             `<path d="M34,34 Q50,24 66,34" fill="${c}" opacity="${o * 0.7}"/>` +
             `<rect x="34" y="69" width="4" height="5" fill="${c}" opacity="${o * 0.6}"/>` +
             `<rect x="62" y="69" width="4" height="5" fill="${c}" opacity="${o * 0.6}"/>`;
    case 'royal-shield':
      return `<path d="M30,35 L30,52 Q30,70 50,75 Q70,70 70,52 L70,35 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="35" x2="50" y2="72" stroke="#fff" stroke-width="1.5" opacity="0.2"/>` +
             `<line x1="30" y1="50" x2="70" y2="50" stroke="#fff" stroke-width="1.5" opacity="0.2"/>`;

    // ── Origami ──
    case 'crane': {
      const o = 0.85;
      return `<polygon points="50,30 35,55 50,48 65,55" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="30" x2="42" y2="38" stroke="${c}" stroke-width="1.5" opacity="${o*0.7}"/>` +
             `<polygon points="50,48 38,65 50,60 62,65" fill="${c}" opacity="${o*0.8}"/>`;
    }
    case 'boat': {
      const o = 0.85;
      return `<polygon points="30,55 50,38 70,55" fill="${c}" opacity="${o}"/>` +
             `<path d="M25,58 Q50,70 75,58" fill="${c}" opacity="${o*0.9}"/>` +
             `<line x1="50" y1="38" x2="50" y2="55" stroke="#fff" stroke-width="1" opacity="0.2"/>`;
    }
    case 'fox-face': {
      const o = 0.85;
      return `<polygon points="35,35 50,60 65,35" fill="${c}" opacity="${o}"/>` +
             `<polygon points="35,35 28,42 38,45" fill="${c}" opacity="${o*0.9}"/>` +
             `<polygon points="65,35 72,42 62,45" fill="${c}" opacity="${o*0.9}"/>` +
             `<circle cx="43" cy="45" r="2" fill="#fff" opacity="0.25"/>` +
             `<circle cx="57" cy="45" r="2" fill="#fff" opacity="0.25"/>`;
    }
    case 'fortune-teller': {
      const o = 0.85;
      return `<polygon points="50,32 68,50 50,68 32,50" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="32" x2="50" y2="68" stroke="#fff" stroke-width="1" opacity="0.15"/>` +
             `<line x1="32" y1="50" x2="68" y2="50" stroke="#fff" stroke-width="1" opacity="0.15"/>`;
    }

    // ── Apothecary ──
    case 'potion-bottle': {
      const o = 0.85;
      return `<rect x="44" y="32" width="12" height="6" rx="1" fill="${c}" opacity="${o*0.9}"/>` +
             `<path d="M40,38 Q38,55 38,65 Q38,72 50,72 Q62,72 62,65 Q62,55 60,38 Z" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="50" cy="60" rx="8" ry="4" fill="#fff" opacity="0.12"/>`;
    }
    case 'mortar-pestle': {
      const o = 0.85;
      return `<path d="M34,50 Q34,68 50,68 Q66,68 66,50 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="34" y1="50" x2="66" y2="50" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="58" y1="35" x2="48" y2="50" stroke="${c}" stroke-width="3" opacity="${o*0.8}" stroke-linecap="round"/>`;
    }
    case 'flask-shape': {
      const o = 0.85;
      return `<rect x="45" y="30" width="10" height="10" rx="1" fill="${c}" opacity="${o*0.8}"/>` +
             `<polygon points="38,42 62,42 68,68 32,68" fill="${c}" opacity="${o}"/>` +
             `<line x1="38" y1="42" x2="62" y2="42" stroke="#fff" stroke-width="1" opacity="0.15"/>`;
    }
    case 'cauldron': {
      const o = 0.85;
      return `<ellipse cx="50" cy="48" rx="18" ry="4" fill="${c}" opacity="${o*0.7}"/>` +
             `<path d="M32,48 Q32,72 50,72 Q68,72 68,48 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M36,44 Q34,38 30,38" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.6}" stroke-linecap="round"/>` +
             `<path d="M64,44 Q66,38 70,38" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.6}" stroke-linecap="round"/>`;
    }

    // ── Circus ──
    case 'circus-tent': {
      const o = 0.85;
      return `<polygon points="50,30 30,68 70,68" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="30" x2="50" y2="25" stroke="${c}" stroke-width="2" opacity="${o}" stroke-linecap="round"/>` +
             `<line x1="50" y1="30" x2="50" y2="68" stroke="#fff" stroke-width="1" opacity="0.15"/>` +
             `<path d="M30,68 Q50,60 70,68" fill="#fff" opacity="0.1"/>`;
    }
    case 'juggling-pins': {
      const o = 0.85;
      return `<ellipse cx="42" cy="42" rx="4" ry="8" fill="${c}" opacity="${o}" transform="rotate(-15,42,42)"/>` +
             `<line x1="42" y1="50" x2="42" y2="62" stroke="${c}" stroke-width="2" opacity="${o*0.8}"/>` +
             `<ellipse cx="58" cy="40" rx="4" ry="8" fill="${c}" opacity="${o}" transform="rotate(15,58,40)"/>` +
             `<line x1="58" y1="48" x2="58" y2="60" stroke="${c}" stroke-width="2" opacity="${o*0.8}"/>`;
    }
    case 'cannon': {
      const o = 0.85;
      return `<ellipse cx="45" cy="58" rx="12" ry="10" fill="${c}" opacity="${o}"/>` +
             `<rect x="48" y="40" width="8" height="22" rx="2" fill="${c}" opacity="${o}" transform="rotate(-25,52,51)"/>` +
             `<circle cx="62" cy="36" r="3" fill="${c}" opacity="${o*0.7}"/>`;
    }
    case 'trapeze': {
      const o = 0.85;
      return `<line x1="35" y1="30" x2="50" y2="60" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="65" y1="30" x2="50" y2="60" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="35" y1="30" x2="65" y2="30" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<circle cx="50" cy="62" r="4" fill="${c}" opacity="${o*0.8}"/>`;
    }

    // ── Luau ──
    case 'luau-hibiscus': {
      const o = 0.85;
      let s = '';
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 - 90) * Math.PI / 180;
        const px = 50 + Math.cos(a) * 12;
        const py = 50 + Math.sin(a) * 12;
        s += `<ellipse cx="${px}" cy="${py}" rx="7" ry="10" fill="${c}" opacity="${o}" transform="rotate(${i*72},${px},${py})"/>`;
      }
      s += `<circle cx="50" cy="50" r="4" fill="${c}" opacity="${o*0.6}"/>`;
      return s;
    }
    case 'tiki-mask': {
      const o = 0.85;
      return `<rect x="38" y="32" width="24" height="30" rx="5" fill="${c}" opacity="${o}"/>` +
             `<rect x="41" y="38" width="7" height="5" rx="2" fill="#fff" opacity="0.3"/>` +
             `<rect x="52" y="38" width="7" height="5" rx="2" fill="#fff" opacity="0.3"/>` +
             `<rect x="43" y="50" width="14" height="6" rx="2" fill="#fff" opacity="0.2"/>` +
             `<line x1="38" y1="35" x2="62" y2="35" stroke="${c}" stroke-width="2" opacity="${o*0.7}"/>`;
    }
    case 'luau-pineapple': {
      const o = 0.85;
      return`<ellipse cx="50" cy="55" rx="10" ry="14" fill="${c}" opacity="${o}"/>` +
             `<path d="M45,42 L50,30 L55,42" fill="${c}" opacity="${o*0.7}"/>` +
             `<path d="M42,44 L38,34 L48,42" fill="${c}" opacity="${o*0.6}"/>` +
             `<path d="M58,44 L62,34 L52,42" fill="${c}" opacity="${o*0.6}"/>` +
             `<line x1="43" y1="50" x2="57" y2="50" stroke="#fff" stroke-width="0.5" opacity="0.2"/>` +
             `<line x1="43" y1="55" x2="57" y2="55" stroke="#fff" stroke-width="0.5" opacity="0.2"/>` +
             `<line x1="43" y1="60" x2="57" y2="60" stroke="#fff" stroke-width="0.5" opacity="0.2"/>`;
    }
    case 'luau-surfboard': {
      const o = 0.85;
      return`<ellipse cx="50" cy="50" rx="7" ry="20" fill="${c}" opacity="${o}" transform="rotate(-15,50,50)"/>` +
             `<line x1="50" y1="33" x2="50" y2="67" stroke="#fff" stroke-width="0.8" opacity="0.2" transform="rotate(-15,50,50)"/>`;
    }

    // ── Skyline ──
    case 'skyline-tower': {
      return `<rect x="43" y="30" width="14" height="36" rx="1" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="26" x2="50" y2="30" stroke="${c}" stroke-width="2" opacity="${o}" stroke-linecap="round"/>` +
             `<line x1="46" y1="42" x2="54" y2="42" stroke="${c}" stroke-width="1.5" opacity="${o*0.45}"/>`;
    }
    case 'skyline-apartment': {
      let s = `<rect x="34" y="34" width="32" height="30" rx="1" fill="${c}" opacity="${o}"/>`;
      for (const x of [42, 50, 58]) {
        s += `<line x1="${x}" y1="38" x2="${x}" y2="60" stroke="${c}" stroke-width="1" opacity="${o*0.22}"/>`;
      }
      for (const y of [42, 50, 58]) {
        s += `<line x1="38" y1="${y}" x2="62" y2="${y}" stroke="${c}" stroke-width="1" opacity="${o*0.22}"/>`;
      }
      return s;
    }
    case 'skyline-dome':
      return `<rect x="36" y="50" width="28" height="14" rx="1" fill="${c}" opacity="${o}"/>` +
             `<path d="M36,50 Q50,28 64,50 Z" fill="${c}" opacity="${o}"/>`;
    case 'skyline-spire':
      return `<polygon points="50,28 39,66 61,66" fill="${c}" opacity="${o}"/>` +
             `<rect x="46" y="66" width="8" height="6" fill="${c}" opacity="${o*0.9}"/>`;

    // ── Dusk ──
    case 'dusk-watertower':
      return `<ellipse cx="50" cy="38" rx="12" ry="8" fill="${c}" opacity="${o}"/>` +
             `<rect x="39" y="38" width="22" height="8" rx="2" fill="${c}" opacity="${o}"/>` +
             `<line x1="42" y1="46" x2="38" y2="68" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="50" y1="46" x2="50" y2="68" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="58" y1="46" x2="62" y2="68" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;
    case 'dusk-brownstone':
      return `<polygon points="50,28 32,40 68,40" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="40" width="32" height="22" rx="1" fill="${c}" opacity="${o}"/>` +
             `<path d="M40,62 L44,58 L56,58 L60,62" fill="${c}" opacity="${o*0.85}"/>` +
             `<rect x="46" y="50" width="8" height="12" fill="${c}" opacity="${o*0.22}"/>`;
    case 'dusk-bridge': {
      let s = `<path d="M30,60 Q50,34 70,60" fill="none" stroke="${c}" stroke-width="5" opacity="${o}" stroke-linecap="round"/>` +
              `<line x1="30" y1="60" x2="70" y2="60" stroke="${c}" stroke-width="2.5" opacity="${o*0.8}"/>`;
      for (const x of [38, 46, 54, 62]) {
        const yTop = 60 - (26 - Math.abs(50 - x) * 1.3);
        s += `<line x1="${x}" y1="${yTop.toFixed(1)}" x2="${x}" y2="60" stroke="${c}" stroke-width="2" opacity="${o*0.9}"/>`;
      }
      return s;
    }
    case 'dusk-clocktower':
      return `<rect x="42" y="28" width="16" height="38" rx="1" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="42" r="5" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.3}"/>` +
             `<line x1="50" y1="42" x2="50" y2="38" stroke="${c}" stroke-width="1" opacity="${o*0.3}"/>` +
             `<line x1="50" y1="42" x2="53" y2="42" stroke="${c}" stroke-width="1" opacity="${o*0.3}"/>`;

    // ── Medina ──
    case 'medina-minaret':
      return `<rect x="44" y="30" width="12" height="32" fill="${c}" opacity="${o}"/>` +
             `<rect x="42" y="26" width="16" height="8" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,26 46,30 54,30" fill="${c}" opacity="${o}"/>`;
    case 'medina-arch':
      return `<path d="M36,66 L36,48 Q36,32 50,32 Q64,32 64,48 L64,66 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M42,66 L42,50 Q42,40 50,40 Q58,40 58,50 L58,66 Z" fill="${c}" opacity="${o*0.18}"/>`;
    case 'medina-riad':
      return `<rect x="34" y="34" width="32" height="32" fill="${c}" opacity="${o}"/>` +
             `<rect x="42" y="42" width="16" height="16" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.26}"/>` +
             `<circle cx="50" cy="50" r="3" fill="${c}" opacity="${o*0.26}"/>`;
    case 'medina-dome':
      return `<rect x="38" y="54" width="24" height="12" fill="${c}" opacity="${o}"/>` +
             `<path d="M38,54 Q40,38 50,30 Q60,38 62,54 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="26" x2="50" y2="30" stroke="${c}" stroke-width="2" opacity="${o}" stroke-linecap="round"/>`;

    // ── Volt ──
    case 'volt-bolt':
      return `<polygon points="54,26 42,48 50,48 40,72 62,44 54,44 64,26" fill="${c}" opacity="${o}"/>`;
    case 'volt-chip': {
      let s = `<rect x="36" y="36" width="28" height="28" rx="4" fill="${c}" opacity="${o}"/>`;
      for (const y of [40, 48, 56, 64]) {
        s += `<rect x="31" y="${y-1}" width="5" height="2" fill="${c}" opacity="${o*0.9}"/>`;
        s += `<rect x="64" y="${y-1}" width="5" height="2" fill="${c}" opacity="${o*0.9}"/>`;
      }
      return s;
    }
    case 'volt-cell':
      return `<rect x="38" y="34" width="24" height="34" rx="3" fill="${c}" opacity="${o}"/>` +
             `<rect x="45" y="28" width="10" height="6" rx="1.5" fill="${c}" opacity="${o*0.92}"/>` +
             `<rect x="42" y="40" width="16" height="3" rx="1.5" fill="${c}" opacity="${o*0.35}"/>`;
    case 'volt-plug':
      return `<rect x="40" y="40" width="20" height="18" rx="4" fill="${c}" opacity="${o}"/>` +
             `<rect x="44" y="28" width="4" height="12" rx="1" fill="${c}" opacity="${o*0.95}"/>` +
             `<rect x="52" y="28" width="4" height="12" rx="1" fill="${c}" opacity="${o*0.95}"/>` +
             `<path d="M50,58 Q50,66 58,70" fill="none" stroke="${c}" stroke-width="4" opacity="${o*0.85}" stroke-linecap="round"/>`;

    // ── Glacier ──
    case 'glacier-peak':
      return `<polygon points="50,26 34,44 40,48 44,44 50,50 56,44 60,48 66,44" fill="${c}" opacity="${o}"/>` +
             `<polygon points="34,44 50,26 66,44 62,70 38,70" fill="${c}" opacity="${o*0.92}"/>`;
    case 'glacier-shard':
      return `<polygon points="50,24 60,42 56,72 44,72 40,42" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="24" x2="50" y2="72" stroke="${c}" stroke-width="2" opacity="${o*0.32}"/>`;
    case 'glacier-berg':
      return `<path d="M34,64 L30,52 L38,40 L48,44 L58,36 L68,42 L70,54 L66,64 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M38,64 L40,54 L48,50 L54,56 L62,52 L62,64 Z" fill="${c}" opacity="${o*0.82}"/>`;
    case 'glacier-igloo':
      return `<path d="M34,66 Q34,40 50,32 Q66,40 66,66 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M44,66 Q44,54 50,54 Q56,54 56,66 Z" fill="${c}" opacity="${o*0.28}"/>` +
             `<line x1="40" y1="46" x2="60" y2="46" stroke="${c}" stroke-width="1.5" opacity="${o*0.28}"/>`;

    // ── Hanami ──
    case 'hanami-blossom': {
      let s = '';
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 - 90) * Math.PI / 180;
        const px = (50 + 12 * Math.cos(a)).toFixed(1);
        const py = (50 + 12 * Math.sin(a)).toFixed(1);
        s += `<ellipse cx="${px}" cy="${py}" rx="8" ry="6" fill="${c}" opacity="${o}" transform="rotate(${i * 72},${px},${py})"/>`;
      }
      return s + `<circle cx="50" cy="50" r="4" fill="${c}" opacity="${o*0.88}"/>`;
    }
    case 'hanami-torii':
      return `<rect x="34" y="34" width="32" height="5" rx="1" fill="${c}" opacity="${o}"/>` +
             `<rect x="30" y="40" width="40" height="4" rx="1" fill="${c}" opacity="${o*0.95}"/>` +
             `<rect x="36" y="44" width="5" height="24" rx="1" fill="${c}" opacity="${o}"/>` +
             `<rect x="59" y="44" width="5" height="24" rx="1" fill="${c}" opacity="${o}"/>`;
    case 'hanami-lantern':
      return `<rect x="42" y="32" width="16" height="4" rx="1" fill="${c}" opacity="${o}"/>` +
             `<path d="M40,36 Q36,50 40,64 L60,64 Q64,50 60,36 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="42" y="64" width="16" height="4" rx="1" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="30" x2="50" y2="32" stroke="${c}" stroke-width="2" opacity="${o}" stroke-linecap="round"/>`;
    case 'hanami-koi':
      return `<ellipse cx="48" cy="50" rx="16" ry="10" fill="${c}" opacity="${o}"/>` +
             `<polygon points="64,50 74,42 74,58" fill="${c}" opacity="${o*0.92}"/>` +
             `<path d="M40,50 Q48,44 56,50 Q48,56 40,50 Z" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.28}"/>`;

    // ── London ──
    case 'lon-bigben':
      return `<rect x="44" y="26" width="12" height="44" fill="${c}" opacity="${o}"/>` +
             `<polygon points="44,26 50,14 56,26" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="40" r="4" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o}"/>` +
             `<rect x="42" y="70" width="16" height="6" fill="${c}" opacity="${o}"/>`;
    case 'lon-bus':
      return `<rect x="26" y="38" width="48" height="26" rx="3" fill="${c}" opacity="${o}"/>` +
             `<rect x="30" y="42" width="8" height="7" fill="white" opacity="0.5"/>` +
             `<rect x="42" y="42" width="8" height="7" fill="white" opacity="0.5"/>` +
             `<rect x="54" y="42" width="8" height="7" fill="white" opacity="0.5"/>` +
             `<circle cx="36" cy="66" r="5" fill="${c}" opacity="${o}"/>` +
             `<circle cx="64" cy="66" r="5" fill="${c}" opacity="${o}"/>`;
    case 'lon-phonebox':
      return `<rect x="38" y="28" width="24" height="46" rx="2" fill="${c}" opacity="${o}"/>` +
             `<rect x="42" y="34" width="16" height="20" rx="1" fill="white" opacity="0.5"/>` +
             `<rect x="38" y="24" width="24" height="6" rx="1" fill="${c}" opacity="${o}"/>`;
    case 'lon-umbrella':
      return `<path d="M28,50 Q50,24 72,50 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="50" x2="50" y2="72" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<path d="M50,72 q-6,0 -6,-6" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;

    // ── Tokyo ──
    case 'tok-torii':
      return `<rect x="26" y="30" width="48" height="6" fill="${c}" opacity="${o}"/>` +
             `<rect x="30" y="38" width="40" height="4" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="30" width="5" height="42" fill="${c}" opacity="${o}"/>` +
             `<rect x="61" y="30" width="5" height="42" fill="${c}" opacity="${o}"/>` +
             `<polygon points="24,30 76,30 72,24 28,24" fill="${c}" opacity="${o}"/>`;
    case 'tok-shinkansen':
      return `<path d="M26,54 Q30,42 46,42 L72,42 Q76,42 76,52 L76,58 L26,58 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="48" y="46" width="24" height="6" fill="white" opacity="0.5"/>` +
             `<circle cx="38" cy="60" r="3.5" fill="${c}" opacity="${o}"/>` +
             `<circle cx="66" cy="60" r="3.5" fill="${c}" opacity="${o}"/>`;
    case 'tok-lantern':
      return `<rect x="38" y="30" width="24" height="40" rx="12" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="28" width="32" height="5" rx="2" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="67" width="32" height="5" rx="2" fill="${c}" opacity="${o}"/>` +
             `<line x1="38" y1="50" x2="62" y2="50" stroke="white" stroke-width="1.5" opacity="0.5"/>`;
    case 'tok-fuji':
      return `<polygon points="50,28 74,70 26,70" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,28 58,42 52,40 50,46 46,40 42,42" fill="white" opacity="0.6"/>`;

    // ── Paris ──
    case 'par-eiffel':
      return `<polygon points="50,22 58,72 42,72" fill="${c}" opacity="${o}"/>` +
             `<rect x="40" y="44" width="20" height="4" fill="${c}" opacity="${o}"/>` +
             `<path d="M44,72 Q50,60 56,72" fill="none" stroke="${c}" stroke-width="2" opacity="${o}"/>` +
             `<line x1="50" y1="22" x2="50" y2="16" stroke="${c}" stroke-width="2" opacity="${o}"/>`;
    case 'par-macaron':
      return `<ellipse cx="50" cy="40" rx="20" ry="12" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="50" cy="60" rx="20" ry="12" fill="${c}" opacity="${o}"/>` +
             `<rect x="30" y="46" width="40" height="8" fill="white" opacity="0.45"/>`;
    case 'par-beret':
      return `<path d="M28,56 Q28,36 50,36 Q72,36 72,56 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="28" y="56" width="44" height="6" rx="3" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="34" r="3" fill="${c}" opacity="${o}"/>`;
    case 'par-cafechair':
      return `<rect x="36" y="30" width="28" height="20" rx="6" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="40" y1="50" x2="40" y2="72" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="60" y1="50" x2="60" y2="72" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="36" y1="50" x2="64" y2="50" stroke="${c}" stroke-width="3" opacity="${o}"/>`;

    // ── New York ──
    case 'ny-liberty':
      return `<rect x="45" y="40" width="10" height="34" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="34" r="7" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,20 46,30 54,30" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="20" x2="50" y2="14" stroke="${c}" stroke-width="2" opacity="${o}"/>` +
             `<rect x="40" y="74" width="20" height="5" fill="${c}" opacity="${o}"/>`;
    case 'ny-cab':
      return `<path d="M26,56 L32,44 L68,44 L74,56 L74,62 L26,62 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="44" y="38" width="12" height="6" fill="${c}" opacity="${o}"/>` +
             `<circle cx="37" cy="62" r="4" fill="${c}" opacity="${o}"/>` +
             `<circle cx="63" cy="62" r="4" fill="${c}" opacity="${o}"/>`;
    case 'ny-skyscraper':
      return `<rect x="40" y="26" width="20" height="48" fill="${c}" opacity="${o}"/>` +
             `<rect x="46" y="18" width="8" height="10" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="18" x2="50" y2="12" stroke="${c}" stroke-width="2" opacity="${o}"/>` +
             `<rect x="44" y="32" width="4" height="6" fill="white" opacity="0.5"/>` +
             `<rect x="52" y="32" width="4" height="6" fill="white" opacity="0.5"/>` +
             `<rect x="44" y="44" width="4" height="6" fill="white" opacity="0.5"/>` +
             `<rect x="52" y="44" width="4" height="6" fill="white" opacity="0.5"/>`;
    case 'ny-pretzel':
      return `<path d="M34,64 Q26,40 50,40 Q74,40 66,64" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/>` +
             `<path d="M40,42 L60,62 M60,42 L40,62" stroke="${c}" stroke-width="4" opacity="${o}" fill="none"/>`;

    // ── Amsterdam ──
    case 'ams-canalhouse':
      return `<rect x="38" y="36" width="24" height="38" fill="${c}" opacity="${o}"/>` +
             `<path d="M38,36 L38,28 L44,28 L44,22 L56,22 L56,28 L62,28 L62,36 Z" fill="${c}" opacity="${o}"/>` +
             `<rect x="43" y="42" width="6" height="8" fill="white" opacity="0.5"/>` +
             `<rect x="51" y="42" width="6" height="8" fill="white" opacity="0.5"/>` +
             `<rect x="46" y="58" width="8" height="16" fill="white" opacity="0.4"/>`;
    case 'ams-bicycle':
      return `<circle cx="34" cy="58" r="12" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<circle cx="66" cy="58" r="12" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<path d="M34,58 L48,40 L60,40 M48,40 L58,58 M34,58 L66,58" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;
    case 'ams-windmill':
      return `<polygon points="42,72 58,72 54,40 46,40" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="40" r="4" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,40 30,30 34,26 50,40" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,40 70,30 66,26 50,40" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,40 60,20 64,24 50,40" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,40 40,20 36,24 50,40" fill="${c}" opacity="${o}"/>`;
    case 'ams-tulip':
      return `<path d="M40,40 Q40,30 50,30 Q60,30 60,40 Q60,52 50,58 Q40,52 40,40 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M44,36 L44,44 M50,34 L50,46 M56,36 L56,44" stroke="white" stroke-width="1.2" opacity="0.45"/>` +
             `<line x1="50" y1="58" x2="50" y2="74" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;

    // ── Dubai ──
    case 'dxb-burj':
      return `<polygon points="50,16 44,74 56,74" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,16 47,44 53,44" fill="${c}" opacity="${o}"/>` +
             `<rect x="44" y="72" width="12" height="4" fill="${c}" opacity="${o}"/>`;
    case 'dxb-dhow':
      return `<path d="M28,62 L72,62 L66,70 L34,70 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M50,26 L50,60 L30,60 Z" fill="${c}" opacity="${o}"/>` +
             `<line x1="50" y1="26" x2="50" y2="62" stroke="${c}" stroke-width="2" opacity="${o}"/>`;
    case 'dxb-falcon':
      return `<path d="M50,40 Q40,30 26,32 Q40,40 46,46 Q40,42 30,46 Q42,50 50,48 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M50,40 Q60,30 74,32 Q60,40 54,46 Q60,42 70,46 Q58,50 50,48 Z" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="44" r="6" fill="${c}" opacity="${o}"/>` +
             `<polygon points="50,50 47,62 53,62" fill="${c}" opacity="${o}"/>`;
    case 'dxb-palmisland':
      return `<line x1="50" y1="30" x2="50" y2="72" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M50,36 Q34,30 26,36 M50,44 Q32,40 24,48 M50,52 Q34,50 26,58" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<path d="M50,36 Q66,30 74,36 M50,44 Q68,40 76,48 M50,52 Q66,50 74,58" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;

    // ── Airport ──
    case 'air-jet':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<polygon points="50,25 56,44 71,52 56,51 58,68 50,60 42,68 44,51 29,52 44,44" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<polygon points="50,25 56,44 71,52 56,51 58,68 50,60 42,68 44,51 29,52 44,44" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M50,31 V57 M42,49 H58" fill="none" stroke="#172033" stroke-width="3" opacity="0.86"/>` +
             `</g>`;
    case 'air-control-tower':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M37,32 H63 L59,44 H56 V67 H62 V73 H38 V67 H44 V44 H41 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M37,32 H63 L59,44 H56 V67 H62 V73 H38 V67 H44 V44 H41 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M42,37 H58 M48,47 V65 M52,47 V65" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'air-suitcase':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<g transform="translate(3 4)" fill="#172033" stroke="#172033">` +
             `<rect x="34" y="37" width="32" height="32" rx="6" stroke-width="6"/>` +
             `<path d="M42,37 V33 Q42,29 46,29 H54 Q58,29 58,33 V37" fill="none" stroke-width="8"/>` +
             `</g>` +
             `<rect x="34" y="37" width="32" height="32" rx="6" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M42,37 V33 Q42,29 46,29 H54 Q58,29 58,33 V37" fill="none" stroke="#fff4d6" stroke-width="8"/>` +
             `<path d="M42,37 V33 Q42,29 46,29 H54 Q58,29 58,33 V37" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<path d="M44,44 V62 M56,44 V62 M41,68 V72 M59,68 V72" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'air-gate-sign':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<g transform="translate(3 4)" fill="#172033" stroke="#172033">` +
             `<rect x="29" y="32" width="42" height="28" rx="5" stroke-width="6"/>` +
             `<path d="M50,60 V70 M39,70 H61" fill="none" stroke-width="7"/>` +
             `</g>` +
             `<rect x="29" y="32" width="42" height="28" rx="5" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M50,60 V70 M39,70 H61" fill="none" stroke="#fff4d6" stroke-width="7"/>` +
             `<path d="M50,60 V70 M39,70 H61" fill="none" stroke="${c}" stroke-width="3"/>` +
             `<path d="M37,41 H45 V51 H37 Z M52,41 H64 M52,51 H61" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;

    // ── Museum ──
    case 'mus-frame-art':
      return `<rect x="30" y="30" width="40" height="40" rx="2" fill="none" stroke="${c}" stroke-width="5" opacity="${o}"/>` +
             `<path d="M37,61 L46,48 L53,56 L60,43 L65,61 Z" fill="${c}" opacity="${o}"/>`;
    case 'mus-sculpture':
      return `<path d="M42,32 C58,28 64,40 55,48 C70,54 62,70 48,64 C36,72 28,56 40,48 C30,42 32,34 42,32 Z" fill="${c}" opacity="${o}"/>`;
    case 'mus-pedestal':
      return `<polygon points="42,30 58,30 64,42 36,42" fill="${c}" opacity="${o}"/>` +
             `<rect x="40" y="42" width="20" height="24" rx="1" fill="${c}" opacity="${o}"/>` +
             `<rect x="34" y="66" width="32" height="6" rx="1" fill="${c}" opacity="${o}"/>`;
    case 'mus-audio-guide':
      return `<rect x="38" y="30" width="24" height="38" rx="5" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M38,43 Q30,43 30,52 Q30,61 38,61" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="45" y1="39" x2="55" y2="39" stroke="${c}" stroke-width="3" opacity="${o}"/>`;

    // ── Stadium ──
    case 'std-trophy':
      return `<path d="M38,30 L62,30 L58,50 Q56,60 50,60 Q44,60 42,50 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M38,35 Q28,34 30,46 Q32,54 42,52" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<path d="M62,35 Q72,34 70,46 Q68,54 58,52" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<rect x="46" y="60" width="8" height="8" fill="${c}" opacity="${o}"/>` +
             `<rect x="38" y="68" width="24" height="5" rx="1" fill="${c}" opacity="${o}"/>`;
    case 'std-jersey':
      return `<path d="M38,32 L46,28 Q50,34 54,28 L62,32 L72,42 L64,50 L60,44 L60,70 L40,70 L40,44 L36,50 L28,42 Z" fill="${c}" opacity="${o}"/>`;
    case 'std-scoreboard':
      return `<rect x="28" y="34" width="44" height="28" rx="3" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<line x1="50" y1="34" x2="50" y2="62" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="38" y1="62" x2="38" y2="70" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="62" y1="62" x2="62" y2="70" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
    case 'std-stadium-light':
      return `<line x1="50" y1="42" x2="50" y2="72" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<rect x="34" y="28" width="32" height="18" rx="2" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<line x1="42" y1="28" x2="42" y2="46" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="50" y1="28" x2="50" y2="46" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="58" y1="28" x2="58" y2="46" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;

    // ── Stadium Stickers ──
    case 'stkstd-champion-cup':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<g transform="translate(3 4)" fill="#172033" stroke="#172033">` +
             `<path d="M38,30 L62,30 L59,49 Q57,60 50,60 Q43,60 41,49 Z" stroke-width="5"/>` +
             `<path d="M39,36 Q29,34 30,45 Q31,54 42,53 M61,36 Q71,34 70,45 Q69,54 58,53" fill="none" stroke-width="7"/>` +
             `<rect x="46" y="59" width="8" height="9" rx="2"/><rect x="37" y="67" width="26" height="7" rx="2"/>` +
             `</g>` +
             `<path d="M38,30 L62,30 L59,49 Q57,60 50,60 Q43,60 41,49 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M39,36 Q29,34 30,45 Q31,54 42,53 M61,36 Q71,34 70,45 Q69,54 58,53" fill="none" stroke="#fff4d6" stroke-width="8"/>` +
             `<path d="M39,36 Q29,34 30,45 Q31,54 42,53 M61,36 Q71,34 70,45 Q69,54 58,53" fill="none" stroke="${c}" stroke-width="3.5"/>` +
             `<rect x="46" y="59" width="8" height="9" rx="2" fill="${c}" stroke="#fff4d6" stroke-width="5" paint-order="stroke"/>` +
             `<rect x="37" y="67" width="26" height="7" rx="2" fill="${c}" stroke="#fff4d6" stroke-width="5" paint-order="stroke"/>` +
             `</g>`;
    case 'stkstd-varsity-jersey':
      return `<g opacity="${o}" stroke-linejoin="round">` +
             `<path d="M38,31 L46,27 Q50,34 54,27 L62,31 L73,42 L64,51 L60,45 L60,71 L40,71 L40,45 L36,51 L27,42 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M38,31 L46,27 Q50,34 54,27 L62,31 L73,42 L64,51 L60,45 L60,71 L40,71 L40,45 L36,51 L27,42 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M45,42 L50,38 L55,42 L55,59 L45,59 Z" fill="none" stroke="#172033" stroke-width="3.5" stroke-linejoin="round"/>` +
             `</g>`;
    case 'stkstd-scoreboard':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<rect x="28" y="34" width="44" height="29" rx="5" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<rect x="28" y="34" width="44" height="29" rx="5" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<line x1="50" y1="36" x2="50" y2="61" stroke="#172033" stroke-width="3.5"/>` +
             `<line x1="36" y1="48" x2="44" y2="48" stroke="#172033" stroke-width="4"/>` +
             `<line x1="56" y1="48" x2="64" y2="48" stroke="#172033" stroke-width="4"/>` +
             `<path d="M38,63 L38,70 M62,63 L62,70" stroke="#fff4d6" stroke-width="7"/>` +
             `<path d="M38,63 L38,70 M62,63 L62,70" stroke="${c}" stroke-width="3.5"/>` +
             `</g>`;
    case 'stkstd-foam-finger':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M39,70 L37,49 Q37,44 41,44 Q44,44 45,48 L45,30 Q45,25 50,25 Q55,25 55,30 L55,45 L59,38 Q61,34 65,36 Q69,38 67,43 L61,57 Q58,70 50,73 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M39,70 L37,49 Q37,44 41,44 Q44,44 45,48 L45,30 Q45,25 50,25 Q55,25 55,30 L55,45 L59,38 Q61,34 65,36 Q69,38 67,43 L61,57 Q58,70 50,73 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M50,31 L50,55 M46,55 L55,55" fill="none" stroke="#172033" stroke-width="3.5"/>` +
             `</g>`;

    // ── Stadium Composition: full-tile textures ──
    case 'cmpstd-dot-field': {
      let s = '';
      for (let y = 12; y <= 88; y += 19) {
        for (let x = 12; x <= 88; x += 19) {
          const shift = ((y - 12) / 19) % 2 ? 6 : 0;
          s += `<circle cx="${Math.min(x + shift, 90)}" cy="${y}" r="2.2" fill="${c}" opacity="${o*0.78}"/>`;
        }
      }
      return s;
    }
    case 'cmpstd-stripe-field':
      return `<path d="M8,31 L31,8 M8,55 L55,8 M8,79 L79,8 M21,92 L92,21 M45,92 L92,45 M69,92 L92,69" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity="${o*0.76}"/>`;
    case 'cmpstd-checker-mesh': {
      let s = '';
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
          if ((row + col) % 2 === 0) {
            s += `<rect x="${10 + col*14}" y="${10 + row*14}" width="7" height="7" rx="1" fill="${c}" opacity="${o*0.72}"/>`;
          }
        }
      }
      return s;
    }
    case 'cmpstd-crosshatch':
      return `<path d="M8,28 L72,92 M8,52 L48,92 M8,76 L24,92 M28,8 L92,72 M52,8 L92,48 M76,8 L92,24 M72,8 L8,72 M48,8 L8,48 M92,28 L28,92 M92,52 L52,92 M92,76 L76,92 M24,8 L8,24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" opacity="${o*0.74}"/>`;

    // ── Shopping Mall Composition ──
    case 'cmpmall-terrazzo-speckles': {
      let s = '';
      const chips = [[10,13,3,2],[25,10,2,3],[43,16,4,2],[61,11,2,2],[78,17,3,3],[90,12,2,3],[16,31,4,2],[34,27,2,3],[53,33,3,2],[70,29,4,2],[87,35,2,3],[9,49,3,2],[27,45,2,2],[44,53,4,3],[63,47,2,3],[81,52,3,2],[18,65,2,3],[36,70,3,2],[55,66,2,2],[73,72,4,3],[90,67,2,2],[11,86,4,2],[29,82,2,3],[48,89,3,2],[67,84,2,3],[85,88,4,2]];
      for (const [x,y,w,h] of chips) s += `<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="0.7" transform="rotate(${(x+y)%28-14} ${x} ${y})" fill="${c}" opacity="${o*0.76}"/>`;
      return s;
    }
    case 'cmpmall-floor-tile-grid': {
      let s = '';
      for (let x = 13; x <= 87; x += 15) s += `<line x1="${x}" y1="7" x2="${x}" y2="93" stroke="${c}" stroke-width="1.5" opacity="${o*0.68}"/>`;
      for (let y = 12; y <= 88; y += 19) s += `<line x1="7" y1="${y}" x2="93" y2="${y}" stroke="${c}" stroke-width="1.5" opacity="${o*0.68}"/>`;
      return s;
    }
    case 'cmpmall-glass-stripe-rhythm':
      return `<path d="M10,8 V92 M17,8 V92 M31,8 V92 M42,8 V92 M49,8 V92 M64,8 V92 M76,8 V92 M84,8 V92" fill="none" stroke="${c}" stroke-width="2.1" opacity="${o*0.7}"/>` +
             `<path d="M13,8 V92 M38,8 V92 M69,8 V92 M89,8 V92" fill="none" stroke="${c}" stroke-width="0.9" opacity="${o*0.52}"/>`;
    case 'cmpmall-wayfinding-ticks':
      return `<path d="M8,15 H20 M27,15 H35 M43,15 H59 M68,15 H77 M84,15 H92 M8,34 H16 M23,34 H39 M48,34 H57 M65,34 H80 M87,34 H92 M8,53 H22 M30,53 H38 M46,53 H62 M71,53 H79 M86,53 H92 M8,72 H17 M25,72 H41 M49,72 H58 M66,72 H82 M89,72 H92 M8,89 H21 M29,89 H45 M54,89 H63 M71,89 H84 M90,89 H92" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="square" opacity="${o*0.78}"/>`;

    // ── Marina ──
    case 'mar-sailboat':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<g transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6">` +
             `<polygon points="49,27 49,57 30,57"/><polygon points="54,33 70,57 54,57"/>` +
             `<path d="M28,60 H72 L65,70 H35 Z"/>` +
             `</g>` +
             `<polygon points="49,27 49,57 30,57" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<polygon points="54,33 70,57 54,57" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M28,60 H72 L65,70 H35 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M52,28 V58 M36,64 H65" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'mar-yacht':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<g transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6">` +
             `<path d="M27,55 H73 L66,69 H36 Z"/>` +
             `<path d="M39,41 H61 L68,55 H35 Z"/>` +
             `</g>` +
             `<path d="M27,55 H73 L66,69 H36 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M39,41 H61 L68,55 H35 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M47,34 V41 M43,47 H49 M54,47 H61 M36,61 H66" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'mar-anchor':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<g transform="translate(3 4)" fill="none" stroke="#172033">` +
             `<circle cx="50" cy="33" r="6" stroke-width="10"/>` +
             `<path d="M50,39 V68 M39,48 H61 M34,57 Q34,71 50,68 Q66,71 66,57 M34,57 L30,62 M66,57 L70,62" stroke-width="10"/>` +
             `</g>` +
             `<circle cx="50" cy="33" r="6" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M50,39 V68 M39,48 H61 M34,57 Q34,71 50,68 Q66,71 66,57 M34,57 L30,62 M66,57 L70,62" fill="none" stroke="#fff4d6" stroke-width="10"/>` +
             `<path d="M50,39 V68 M39,48 H61 M34,57 Q34,71 50,68 Q66,71 66,57 M34,57 L30,62 M66,57 L70,62" fill="none" stroke="${c}" stroke-width="4"/>` +
             `<circle cx="50" cy="33" r="2.5" fill="#172033"/>` +
             `</g>`;
    case 'mar-lighthouse':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M42,35 H58 L63,71 H37 Z M38,27 H62 V36 H38 Z M34,27 H66 L60,22 H40 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M42,35 H58 L63,71 H37 Z M38,27 H62 V36 H38 Z M34,27 H66 L60,22 H40 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M43,31 H48 M52,31 H57 M41,48 H59 M40,59 H60 M47,65 V71 H53 V65" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;

    // ── Train Station ──
    case 'trn-commuter-train':
      return `<rect x="30" y="30" width="40" height="36" rx="8" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<line x1="36" y1="48" x2="64" y2="48" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<circle cx="40" cy="62" r="4" fill="${c}" opacity="${o}"/>` +
             `<circle cx="60" cy="62" r="4" fill="${c}" opacity="${o}"/>`;
    case 'trn-station-clock':
      return `<circle cx="50" cy="48" r="18" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<line x1="50" y1="48" x2="50" y2="36" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="50" y1="48" x2="60" y2="54" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="50" y1="66" x2="50" y2="72" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
    case 'trn-ticket-machine':
      return `<rect x="36" y="28" width="28" height="44" rx="4" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<rect x="42" y="36" width="16" height="12" rx="2" fill="none" stroke="${c}" stroke-width="2.5" opacity="${o}"/>` +
             `<line x1="42" y1="58" x2="58" y2="58" stroke="${c}" stroke-width="3" opacity="${o}"/>`;
    case 'trn-departure-board':
      return `<rect x="28" y="32" width="44" height="30" rx="3" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<line x1="34" y1="42" x2="66" y2="42" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="34" y1="51" x2="60" y2="51" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="42" y1="62" x2="42" y2="70" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<line x1="58" y1="62" x2="58" y2="70" stroke="${c}" stroke-width="3" opacity="${o}"/>`;

    // ── Istanbul ──
    case 'ist-mosque':
      return `<path d="M31,69 H69 M36,69 V47 Q50,30 64,47 V69 M29,47 H71 M34,47 L50,31 L66,47 M25,69 V38 M75,69 V38" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>` +
             `<path d="M22,38 H28 L25,30 Z M72,38 H78 L75,30 Z" fill="${c}" opacity="${o}"/>`;
    case 'ist-ferry':
      return `<path d="M27,55 H73 L66,69 H34 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M36,41 H64 L70,55 H30 Z" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M42,47 H48 M53,47 H59 M39,61 H65" stroke="white" stroke-width="2.5" opacity="0.68"/>`;
    case 'ist-tram':
      return `<rect x="31" y="29" width="38" height="42" rx="8" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M37,42 H63 M50,29 V20 M42,20 H58 M37,55 H63" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<circle cx="40" cy="66" r="4" fill="${c}" opacity="${o}"/><circle cx="60" cy="66" r="4" fill="${c}" opacity="${o}"/>`;
    case 'ist-tea-glass':
      return `<path d="M38,29 Q50,36 62,29 L58,64 Q50,72 42,64 Z" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M41,45 H59 M43,59 H57" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
             `<path d="M62,39 Q73,39 69,51 Q67,57 59,55" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>`;

    // ── Cairo Stickers ──
    case 'cai-pyramid':
      return `<g opacity="${o}" stroke-linejoin="round">` +
             `<polygon points="50,25 76,70 24,70" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<polygon points="50,25 76,70 24,70" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M50,25 L50,70 M37,48 H63" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'cai-sphinx':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M28,66 Q31,49 43,46 L44,34 Q50,26 56,34 L57,46 Q69,49 72,66 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M28,66 Q31,49 43,46 L44,34 Q50,26 56,34 L57,46 Q69,49 72,66 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M46,38 H54 M47,43 Q50,46 53,43 M37,56 H63" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'cai-felucca':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M27,62 H73 L65,71 H35 Z M49,27 V61 L31,55 Z M53,35 V61 L69,57 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M27,62 H73 L65,71 H35 Z M49,27 V61 L31,55 Z M53,35 V61 L69,57 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M51,28 V63 M37,66 H65" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'cai-obelisk':
      return `<g opacity="${o}" stroke-linejoin="round">` +
             `<path d="M44,71 L47,33 L50,24 L53,33 L56,71 Z M37,71 H63 V77 H37 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M44,71 L47,33 L50,24 L53,33 L56,71 Z M37,71 H63 V77 H37 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M50,35 V66 M46,52 H54" stroke="#172033" stroke-width="2.8"/>` +
             `</g>`;

    // ── Singapore Composition textures ──
    case 'sgp-window-matrix': {
      let s = '';
      for (let y = 10; y <= 82; y += 12) {
        for (let x = 10; x <= 82; x += 12) {
          s += `<rect x="${x}" y="${y}" width="6" height="7" rx="1" fill="${c}" opacity="${o*0.72}"/>`;
        }
      }
      return s;
    }
    case 'sgp-canopy-weave':
      return `<path d="M8,22 C28,8 72,8 92,22 M8,42 C28,28 72,28 92,42 M8,62 C28,48 72,48 92,62 M8,82 C28,68 72,68 92,82 M20,8 C8,28 8,72 20,92 M42,8 C30,28 30,72 42,92 M64,8 C52,28 52,72 64,92 M86,8 C74,28 74,72 86,92" fill="none" stroke="${c}" stroke-width="2" opacity="${o*0.72}"/>`;
    case 'sgp-rain-rhythm':
      return `<path d="M14,8 L7,36 M30,8 L17,58 M47,8 L30,75 M64,8 L43,92 M81,8 L60,92 M94,20 L76,92" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o*0.76}"/>`;
    case 'sgp-transit-ticks':
      return `<path d="M8,16 H21 M29,16 H45 M53,16 H62 M71,16 H92 M8,35 H17 M26,35 H42 M50,35 H66 M75,35 H92 M8,54 H24 M33,54 H43 M51,54 H70 M79,54 H92 M8,73 H19 M28,73 H47 M56,73 H68 M77,73 H92 M8,90 H25 M34,90 H52 M61,90 H74 M83,90 H92" fill="none" stroke="${c}" stroke-width="2.8" opacity="${o*0.78}"/>`;

    // ── Singapore Stickers ──
    case 'sgp-merlion':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M34,70 Q30,54 39,45 Q34,34 43,28 Q54,22 62,32 L58,41 Q68,45 70,56 Q70,68 61,73 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M34,70 Q30,54 39,45 Q34,34 43,28 Q54,22 62,32 L58,41 Q68,45 70,56 Q70,68 61,73 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M45,34 H55 M42,50 Q51,44 61,50 M43,60 Q52,54 62,60" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'sgp-supertree':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M45,73 L48,45 Q32,38 31,28 Q43,35 50,23 Q57,35 69,28 Q68,38 52,45 L55,73 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M45,73 L48,45 Q32,38 31,28 Q43,35 50,23 Q57,35 69,28 Q68,38 52,45 L55,73 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M50,31 V68 M39,36 L49,46 M61,36 L51,46" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'sgp-marina-hotel':
      return `<g opacity="${o}" stroke-linejoin="round">` +
             `<path d="M29,34 H39 V66 H29 Z M45,29 H55 V66 H45 Z M61,34 H71 V66 H61 Z M24,25 Q50,18 76,25 L70,32 H30 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M29,34 H39 V66 H29 Z M45,29 H55 V66 H45 Z M61,34 H71 V66 H61 Z M24,25 Q50,18 76,25 L70,32 H30 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M34,40 V59 M50,35 V59 M66,40 V59" stroke="#172033" stroke-width="2.5"/>` +
             `</g>`;
    case 'sgp-orchid':
      return `<g opacity="${o}" stroke-linejoin="round">` +
             `<g transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6">` +
             `<ellipse cx="50" cy="34" rx="8" ry="15"/><ellipse cx="35" cy="48" rx="15" ry="8"/><ellipse cx="65" cy="48" rx="15" ry="8"/><ellipse cx="41" cy="64" rx="9" ry="14" transform="rotate(35 41 64)"/><ellipse cx="59" cy="64" rx="9" ry="14" transform="rotate(-35 59 64)"/>` +
             `</g><g fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke">` +
             `<ellipse cx="50" cy="34" rx="8" ry="15"/><ellipse cx="35" cy="48" rx="15" ry="8"/><ellipse cx="65" cy="48" rx="15" ry="8"/><ellipse cx="41" cy="64" rx="9" ry="14" transform="rotate(35 41 64)"/><ellipse cx="59" cy="64" rx="9" ry="14" transform="rotate(-35 59 64)"/>` +
             `</g><circle cx="50" cy="51" r="7" fill="#172033"/></g>`;

    // ── Rio Stickers ──
    case 'rio-sugarloaf':
      return `<g opacity="${o}" stroke-linejoin="round">` +
             `<path d="M25,70 Q31,36 47,32 Q63,35 72,70 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M25,70 Q31,36 47,32 Q63,35 72,70 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M30,62 Q46,50 68,61" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'rio-cable-car':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M26,29 H74 M50,29 V38 M34,38 H66 L63,65 H37 Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M26,29 H74 M50,29 V38 M34,38 H66 L63,65 H37 Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M41,46 H48 M52,46 H59 M40,57 H60" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'rio-tram':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M31,31 H69 V67 H31 Z M39,67 V73 M61,67 V73 M42,31 L50,23 L58,31" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
             `<path d="M31,31 H69 V67 H31 Z M39,67 V73 M61,67 V73 M42,31 L50,23 L58,31" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
             `<path d="M38,40 H47 V51 H38 Z M53,40 H62 V51 H53 Z M36,58 H64" fill="none" stroke="#172033" stroke-width="3"/>` +
             `</g>`;
    case 'rio-boardwalk':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
             `<path d="M25,31 C34,22 43,40 52,31 S70,22 78,31 M22,48 C31,39 40,57 49,48 S67,39 76,48 M25,65 C34,56 43,74 52,65 S70,56 78,65" transform="translate(3 4)" fill="none" stroke="#172033" stroke-width="10"/>` +
             `<path d="M25,31 C34,22 43,40 52,31 S70,22 78,31 M22,48 C31,39 40,57 49,48 S67,39 76,48 M25,65 C34,56 43,74 52,65 S70,56 78,65" fill="none" stroke="#fff4d6" stroke-width="10"/>` +
             `<path d="M25,31 C34,22 43,40 52,31 S70,22 78,31 M22,48 C31,39 40,57 49,48 S67,39 76,48 M25,65 C34,56 43,74 52,65 S70,56 78,65" fill="none" stroke="${c}" stroke-width="4"/>` +
             `</g>`;

    // ── Cape Town ──
    case 'cpt-table-mountain':
      return `<path d="M22,70 L31,43 L40,34 H64 L72,43 L80,70 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M40,34 H64 M28,62 H75" fill="none" stroke="white" stroke-width="3" opacity="0.58"/>`;
    case 'cpt-cable-car':
      return `<path d="M25,28 H75 M50,28 V38" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M34,38 H66 L62,66 H38 Z" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M42,47 H48 M52,47 H58 M40,58 H60" stroke="${c}" stroke-width="2.5" opacity="${o}"/>`;
    case 'cpt-protea':
      return `<g fill="${c}" opacity="${o}">` +
             `<ellipse cx="50" cy="34" rx="7" ry="16"/><ellipse cx="50" cy="66" rx="7" ry="16"/>` +
             `<ellipse cx="34" cy="50" rx="16" ry="7"/><ellipse cx="66" cy="50" rx="16" ry="7"/>` +
             `<ellipse cx="39" cy="39" rx="7" ry="15" transform="rotate(-45 39 39)"/><ellipse cx="61" cy="61" rx="7" ry="15" transform="rotate(-45 61 61)"/>` +
             `<ellipse cx="61" cy="39" rx="7" ry="15" transform="rotate(45 61 39)"/><ellipse cx="39" cy="61" rx="7" ry="15" transform="rotate(45 39 61)"/>` +
             `<circle cx="50" cy="50" r="11" fill="white" opacity="0.55"/>` +
             `</g>`;
    case 'cpt-penguin':
      return `<ellipse cx="50" cy="51" rx="19" ry="27" fill="${c}" opacity="${o}"/>` +
             `<ellipse cx="50" cy="55" rx="12" ry="20" fill="white" opacity="0.62"/>` +
             `<circle cx="43" cy="42" r="2.5" fill="white"/><circle cx="57" cy="42" r="2.5" fill="white"/>` +
             `<polygon points="50,47 44,51 56,51" fill="${c}" opacity="${o}"/>`;

    // ── Mexico City Composition textures ──
    case 'mxc-papel-cutouts': {
      let s = '';
      for (let y = 12; y <= 82; y += 18) {
        for (let x = 10; x <= 82; x += 18) {
          s += `<path d="M${x},${y} H${x+12} V${y+10} L${x+9},${y+7} L${x+6},${y+10} L${x+3},${y+7} L${x},${y+10} Z" fill="${c}" opacity="${o*0.72}"/>`;
        }
      }
      return s;
    }
    case 'mxc-tile-grid': {
      let s = '';
      for (let x = 10; x <= 90; x += 16) s += `<line x1="${x}" y1="8" x2="${x}" y2="92" stroke="${c}" stroke-width="1.8" opacity="${o*0.66}"/>`;
      for (let y = 10; y <= 90; y += 16) s += `<line x1="8" y1="${y}" x2="92" y2="${y}" stroke="${c}" stroke-width="1.8" opacity="${o*0.66}"/>`;
      return s;
    }
    case 'mxc-woven-stripes':
      return `<path d="M8,18 H92 M8,34 H92 M8,50 H92 M8,66 H92 M8,82 H92 M18,8 V92 M38,8 V92 M58,8 V92 M78,8 V92" fill="none" stroke="${c}" stroke-width="2.3" stroke-dasharray="9 5" opacity="${o*0.72}"/>`;
    case 'mxc-confetti-field': {
      let s = '';
      const marks = [[12,14,8,1],[31,10,2,8],[49,17,7,-1],[70,12,1,8],[87,19,7,2],[18,35,2,8],[39,31,8,2],[58,38,7,-2],[82,33,2,8],[10,55,8,-1],[30,61,2,8],[51,53,8,2],[72,59,2,8],[90,50,7,-2],[18,78,2,8],[40,73,8,-1],[61,82,2,8],[82,76,8,2]];
      for (const [x,y,dx,dy] of marks) s += `<line x1="${x}" y1="${y}" x2="${x+dx}" y2="${y+dy}" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o*0.78}"/>`;
      return s;
    }

    // ── Mexico City ──
    case 'mxc-angel':
      return `<path d="M47,70 H53 V44 L65,32 L60,28 L50,38 L40,28 L35,32 L47,44 Z" fill="${c}" opacity="${o}"/>` +
             `<circle cx="50" cy="24" r="7" fill="${c}" opacity="${o}"/>` +
             `<path d="M39,72 H61 M34,78 H66" stroke="${c}" stroke-width="4" opacity="${o}"/>`;
    case 'mxc-trajinera':
      return `<path d="M26,55 H74 L67,70 H33 Z" fill="${c}" opacity="${o}"/>` +
             `<path d="M32,55 V34 Q50,22 68,34 V55 M37,39 H63 M39,46 H61" fill="none" stroke="${c}" stroke-width="4" opacity="${o}"/>` +
             `<path d="M37,62 H63" stroke="white" stroke-width="3" opacity="0.62"/>`;
    case 'mxc-cactus':
      return `<path d="M44,74 V34 Q44,26 50,26 Q56,26 56,34 V47 H64 V39 Q64,33 69,33 Q74,33 74,39 V54 Q74,59 69,59 H56 V74 Z M44,56 H35 Q28,56 28,49 V40 Q28,34 33,34 Q38,34 38,40 V47 H44 Z" fill="${c}" opacity="${o}"/>`;
    case 'mxc-pyramid':
      return `<polygon points="50,25 76,71 24,71" fill="${c}" opacity="${o}"/>` +
             `<path d="M31,59 H69 M37,48 H63 M43,37 H57 M50,25 V71" fill="none" stroke="white" stroke-width="2.5" opacity="0.58"/>`;

    // ── Romantic collection ──
    case 'love-envelope': return renderRomanticShape(0, c, o);
    case 'love-fountain-pen': return renderRomanticShape(1, c, o);
    case 'love-wax-seal': return renderRomanticShape(2, c, o);
    case 'love-folded-note': return renderRomanticShape(3, c, o);
    case 'moon-crescent': return renderRomanticShape(4, c, o);
    case 'moon-lantern': return renderRomanticShape(5, c, o);
    case 'moon-telescope': return renderRomanticShape(6, c, o);
    case 'moon-promise-rings': return renderRomanticShape(7, c, o);
    case 'rose-bloom': return renderRomanticShape(8, c, o);
    case 'rose-bouquet': return renderRomanticShape(9, c, o);
    case 'rose-watering-can': return renderRomanticShape(10, c, o);
    case 'rose-garden-bench': return renderRomanticShape(11, c, o);
    case 'home-house': return renderRomanticStickerShape(12, c, o);
    case 'home-teacups': return renderRomanticStickerShape(13, c, o);
    case 'home-lamp': return renderRomanticStickerShape(14, c, o);
    case 'home-key': return renderRomanticStickerShape(15, c, o);
    case 'journey-compass': return renderRomanticStickerShape(16, c, o);
    case 'journey-suitcase': return renderRomanticStickerShape(17, c, o);
    case 'journey-airplane': return renderRomanticStickerShape(18, c, o);
    case 'journey-camera': return renderRomanticStickerShape(19, c, o);
    case 'fatema-letter-f': return renderRomanticShape(20, c, o);
    case 'fatema-infinity-heart': return renderRomanticShape(21, c, o);
    case 'fatema-two-rings': return renderRomanticShape(22, c, o);
    case 'fatema-crown': return renderRomanticShape(23, c, o);
    case 'rain-shared-umbrella': return renderRomanticShape(24, c, o);
    case 'rain-window': return renderRomanticShape(25, c, o);
    case 'rain-warm-mug': return renderRomanticShape(26, c, o);
    case 'rain-paired-boots': return renderRomanticShape(27, c, o);
    case 'book-open-story': return renderRomanticShape(28, c, o);
    case 'book-reading-lamp': return renderRomanticShape(29, c, o);
    case 'book-spectacles': return renderRomanticShape(30, c, o);
    case 'book-ribbon-mark': return renderRomanticShape(31, c, o);
    case 'silk-perfume-bottle': return renderRomanticShape(32, c, o);
    case 'silk-vanity-mirror': return renderRomanticShape(33, c, o);
    case 'silk-ribbon': return renderRomanticShape(34, c, o);
    case 'silk-jasmine': return renderRomanticShape(35, c, o);
    case 'henna-hand': return renderRomanticShape(36, c, o);
    case 'henna-bangles': return renderRomanticShape(37, c, o);
    case 'henna-paisley': return renderRomanticShape(38, c, o);
    case 'henna-cone': return renderRomanticShape(39, c, o);
    case 'golden-setting-sun': return renderRomanticShape(40, c, o);
    case 'golden-balcony-chairs': return renderRomanticShape(41, c, o);
    case 'golden-two-shadows': return renderRomanticShape(42, c, o);
    case 'golden-hourglass': return renderRomanticShape(43, c, o);
    case 'picnic-basket': return renderRomanticShape(44, c, o);
    case 'picnic-blanket': return renderRomanticShape(45, c, o);
    case 'picnic-strawberries': return renderRomanticShape(46, c, o);
    case 'picnic-thermos': return renderRomanticShape(47, c, o);
    case 'picnic-lemonade': return renderRomanticShape(47, c, o);
    case 'hf-letter-h': return renderRomanticShape(48, c, o);
    case 'hf-letter-f': return renderRomanticShape(49, c, o);
    case 'hf-monogram': return renderRomanticShape(50, c, o);
    case 'hf-shared-heart': return renderRomanticShape(51, c, o);

    // ── September 2026 love-letter collection ──
    case 'skiss-chocolate-dipped-pair': return renderLoveLetterShape('strawberry', 0, c, o);
    case 'skiss-berry-milk-bottle': return renderLoveLetterShape('strawberry', 1, c, o);
    case 'skiss-strawberry-parasol': return renderLoveLetterShape('strawberry', 2, c, o);
    case 'skiss-berry-sundae-for-two': return renderLoveLetterShape('strawberry', 3, c, o);
    case 'bwish-hf-wing-medallion': return renderLoveLetterShape('butterfly', 0, c, o);
    case 'bwish-butterfly-kite': return renderLoveLetterShape('butterfly', 1, c, o);
    case 'bwish-winged-wish-bottle': return renderLoveLetterShape('butterfly', 2, c, o);
    case 'bwish-butterfly-sundial': return renderLoveLetterShape('butterfly', 3, c, o);
    case 'teatwo-hf-tea-caddy': return renderLoveLetterShape('tea', 0, c, o);
    case 'teatwo-tiered-macaron-stand': return renderLoveLetterShape('tea', 1, c, o);
    case 'teatwo-heart-steam-kettle': return renderLoveLetterShape('tea', 2, c, o);
    case 'teatwo-tea-timer': return renderLoveLetterShape('tea', 3, c, o);
    case 'lovebird-duet-on-swing': return renderLoveLetterShape('lovebird', 0, c, o);
    case 'lovebird-paired-feather-quills': return renderLoveLetterShape('lovebird', 1, c, o);
    case 'lovebird-post-perch': return renderLoveLetterShape('lovebird', 2, c, o);
    case 'lovebird-sunrise-birdbath': return renderLoveLetterShape('lovebird', 3, c, o);
    case 'ribbons-dancer-silhouette': return renderLoveLetterShape('ribbons', 0, c, o);
    case 'ribbons-hf-intertwined-spools': return renderLoveLetterShape('ribbons', 1, c, o);
    case 'ribbons-paired-ballet-slippers': return renderLoveLetterShape('ribbons', 2, c, o);
    case 'ribbons-maypole-for-two': return renderLoveLetterShape('ribbons', 3, c, o);
    case 'fcrown-fatema-floral-tiara': return renderLoveLetterShape('flower-crown', 0, c, o);
    case 'fcrown-pressed-flower-portrait-frame': return renderLoveLetterShape('flower-crown', 1, c, o);
    case 'fcrown-daisy-bracelet': return renderLoveLetterShape('flower-crown', 2, c, o);
    case 'fcrown-botanical-letter-f': return renderLoveLetterShape('flower-crown', 3, c, o);

    // ── Romantic love-letter additions ──

    case 'coffee-paired-mugs': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_ShapeInner('coffee', 0, c, o)}</g>`;
    case 'coffee-heart-steam': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_ShapeInner('coffee', 1, c, o)}</g>`;
    case 'coffee-bean-heart': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_ShapeInner('coffee', 2, c, o)}</g>`;
    case 'coffee-breakfast-for-two': return `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_ShapeInner('coffee', 3, c, o)}</g>`;
    case 'moonlit-crescent-path': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_ShapeInner('moonlit', 0, c, o)}</g>`;
    case 'moonlit-garden-lantern': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_ShapeInner('moonlit', 1, c, o)}</g>`;
    case 'moonlit-moonflower-stem': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_ShapeInner('moonlit', 2, c, o)}</g>`;
    case 'moonlit-intertwined-vines': return `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_ShapeInner('moonlit', 3, c, o)}</g>`;
    case 'flowers-open-letter': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_ShapeInner('flowers', 0, c, o)}</g>`;
    case 'flowers-pressed-bouquet': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_ShapeInner('flowers', 1, c, o)}</g>`;
    case 'flowers-wax-seal-heart': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_ShapeInner('flowers', 2, c, o)}</g>`;
    case 'flowers-ribbon-keepsake': return `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_ShapeInner('flowers', 3, c, o)}</g>`;
    case 'velvet-heart-locket': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_ShapeInner('velvet', 0, c, o)}</g>`;
    case 'velvet-ribbon-bow': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_ShapeInner('velvet', 1, c, o)}</g>`;
    case 'velvet-pearl-knot': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_ShapeInner('velvet', 2, c, o)}</g>`;
    case 'velvet-whisper-heart': return `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_ShapeInner('velvet', 3, c, o)}</g>`;
    case 'constellation-heart-map': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_ShapeInner('constellation', 0, c, o)}</g>`;
    case 'constellation-shooting-star': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_ShapeInner('constellation', 1, c, o)}</g>`;
    case 'constellation-cluster-heart': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_ShapeInner('constellation', 2, c, o)}</g>`;
    case 'constellation-moon-medallion': return `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_ShapeInner('constellation', 3, c, o)}</g>`;
    case 'roses-paired-blooms': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_ShapeInner('roses', 0, c, o)}</g>`;
    case 'roses-bouquet-bow': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_ShapeInner('roses', 1, c, o)}</g>`;
    case 'roses-heart-petals': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_ShapeInner('roses', 2, c, o)}</g>`;
    case 'roses-stem-love-knot': return `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_ShapeInner('roses', 3, c, o)}</g>`;
    case 'handwritten-ily-heart': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_ShapeInner('handwritten', 0, c, o)}</g>`;
    case 'handwritten-pen-nib': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_ShapeInner('handwritten', 1, c, o)}</g>`;
    case 'handwritten-love-note': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_ShapeInner('handwritten', 2, c, o)}</g>`;
    case 'handwritten-heart-script': return `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_ShapeInner('handwritten', 3, c, o)}</g>`;

    // ── September Sparkle (birthday countdown) ──
    case 'septspark-cupcake':
      return `<path d="M34,58 H66 L61,74 H39 Z" fill="${c}" opacity="${o}"/>` +
        `<path d="M32,58 Q50,30 68,58 Q50,50 32,58Z" fill="${c}" opacity="${o}"/>` +
        `<path d="M39,63 H61 M41,68 H59" stroke="white" stroke-width="1.6" opacity="0.4"/>` +
        `<path d="M50,28 L52,32 L50,36 L48,32Z" fill="white" opacity="0.55"/>`;
    case 'septspark-sparkler':
      return `<line x1="50" y1="40" x2="50" y2="74" stroke="${c}" stroke-width="3.5" opacity="${o}"/>` +
        `<path d="M50,40 L50,24 M50,40 L38,30 M50,40 L62,30 M50,40 L42,42 M50,40 L58,42" stroke="${c}" stroke-width="2.2" stroke-linecap="round" opacity="${o}"/>`;
    case 'septspark-gift-star':
      return `<rect x="33" y="46" width="34" height="26" rx="2" fill="${c}" opacity="${o}"/>` +
        `<path d="M33,46 H67 M50,46 V72" stroke="white" stroke-width="2" opacity="0.5"/>` +
        `<polygon points="50,24 53,32 61,32 54,37 57,45 50,40 43,45 46,37 39,32 47,32" fill="${c}" opacity="${o}"/>`;
    case 'septspark-party-hat':
      return `<path d="M50,26 L68,72 H32 Z" fill="${c}" opacity="${o}"/>` +
        `<path d="M38,54 H62 M41,62 H59" stroke="white" stroke-width="2" opacity="0.45"/>` +
        `<circle cx="50" cy="24" r="4.5" fill="${c}" opacity="${o}"/>`;

    // ── Wrapped With Love (birthday countdown) ──
    case 'wraplove-gift-box':
      return `<rect x="30" y="42" width="40" height="30" rx="2" fill="${c}" opacity="${o}"/>` +
        `<rect x="46" y="42" width="8" height="30" fill="white" opacity="0.42"/>` +
        `<rect x="30" y="53" width="40" height="7" fill="white" opacity="0.42"/>` +
        `<path d="M50,42 C42,30 34,34 42,42 C34,34 42,26 50,42 C58,26 66,34 58,42 C66,34 58,30 50,42Z" fill="${c}" opacity="${o}"/>`;
    case 'wraplove-bow':
      return `<path d="M50,50 C40,36 24,40 32,52 C24,64 40,68 50,54 C60,68 76,64 68,52 C76,40 60,36 50,50Z" fill="${c}" opacity="${o}"/>` +
        `<circle cx="50" cy="51" r="5" fill="white" opacity="0.45"/>`;
    case 'wraplove-heart-tag':
      return `<path d="M50,72 C28,55 32,32 50,40 C68,32 72,55 50,72Z" fill="${c}" opacity="${o}"/>` +
        `<circle cx="50" cy="38" r="3.2" fill="none" stroke="white" stroke-width="1.8" opacity="0.6"/>`;
    case 'wraplove-wrapped-heart':
      return `<path d="M50,72 C28,55 32,32 50,40 C68,32 72,55 50,72Z" fill="${c}" opacity="${o}"/>` +
        `<path d="M50,38 V72 M32,52 H68" stroke="white" stroke-width="2.2" opacity="0.45"/>`;

    // ── Balloons & Kisses (birthday countdown, bold sticker) ──
    case 'balloonkiss-balloon-bunch':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<g transform="translate(3 4)" fill="#172033"><ellipse cx="40" cy="42" rx="9" ry="12"/><ellipse cx="60" cy="42" rx="9" ry="12"/><ellipse cx="50" cy="34" rx="10" ry="13"/></g>` +
        `<g fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke"><ellipse cx="40" cy="38" rx="9" ry="12"/><ellipse cx="60" cy="38" rx="9" ry="12"/><ellipse cx="50" cy="30" rx="10" ry="13"/></g>` +
        `<path d="M40,50 L37,70 M60,50 L63,70 M50,43 L50,70" fill="none" stroke="#172033" stroke-width="2.2"/>` +
        `</g>`;
    case 'balloonkiss-kiss-lips':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="M26,52 C30,42 40,40 50,46 C60,40 70,42 74,52 C70,58 62,62 50,58 C38,62 30,58 26,52Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
        `<path d="M26,52 C30,42 40,40 50,46 C60,40 70,42 74,52 C70,58 62,62 50,58 C38,62 30,58 26,52Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
        `<path d="M50,46 V58 M38,50 Q50,54 62,50" fill="none" stroke="#172033" stroke-width="2.6"/>` +
        `</g>`;
    case 'balloonkiss-party-popper':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="M30,60 L46,44 L60,50 L48,64Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
        `<path d="M30,60 L46,44 L60,50 L48,64Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
        `<path d="M60,50 L68,42 M64,54 L74,50 M58,58 L64,68" fill="none" stroke="#172033" stroke-width="2.6"/>` +
        `</g>`;
    case 'balloonkiss-cupcake-sticker':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="M34,58 H66 L61,74 H39 Z M32,58 Q50,32 68,58Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
        `<path d="M34,58 H66 L61,74 H39 Z M32,58 Q50,32 68,58Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
        `<path d="M39,64 H61 M41,69 H59" fill="none" stroke="#172033" stroke-width="2.4"/>` +
        `</g>`;

    // ── Birthday Eve Wishes (birthday countdown) ──
    case 'candleeve-lit-candle':
      return `<rect x="45" y="42" width="10" height="30" rx="2" fill="${c}" opacity="${o}"/>` +
        `<path d="M45,48 H55 M45,56 H55 M45,64 H55" stroke="white" stroke-width="1.4" opacity="0.4"/>` +
        `<path d="M50,26 C46,32 46,38 50,42 C54,38 54,32 50,26Z" fill="${c}" opacity="${o}"/>`;
    case 'candleeve-wish-star':
      return `<polygon points="58,34 61,42 69,42 62,47 65,55 58,50 51,55 54,47 47,42 55,42" fill="${c}" opacity="${o}"/>` +
        `<path d="M50,58 L34,68" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity="${o*0.8}"/>` +
        `<circle cx="32" cy="70" r="1.8" fill="${c}" opacity="${o*0.7}"/>`;
    case 'candleeve-crescent-moon':
      return `<path d="M60,26 A24,24 0 1,0 66,72 A19,19 0 1,1 60,26Z" fill="${c}" opacity="${o}"/>`;
    case 'candleeve-cake-silhouette':
      return `<path d="M32,72 H68 V58 H32 Z M38,58 H62 V46 H38 Z" fill="${c}" opacity="${o}"/>` +
        `<line x1="50" y1="46" x2="50" y2="36" stroke="${c}" stroke-width="2.6" opacity="${o}"/>` +
        `<path d="M50,30 C47,34 47,38 50,40 C53,38 53,34 50,30Z" fill="${c}" opacity="${o}"/>`;

    // ── Fatema's Birthday (birthday countdown, bold sticker) ──
    case 'fbday-birthday-cake':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="M30,72 H70 V58 H30Z M36,58 H64 V46 H36Z M45,46 V37 C42,41 42,45 45,47 C48,45 48,41 45,37Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
        `<path d="M30,72 H70 V58 H30Z M36,58 H64 V46 H36Z M45,46 V37 C42,41 42,45 45,47 C48,45 48,41 45,37Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
        `<path d="M35,65 H65 M40,52 H60" fill="none" stroke="#172033" stroke-width="2.4"/>` +
        `</g>`;
    case 'fbday-crown-sticker':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="M28,64 L34,40 L44,54 L50,36 L56,54 L66,40 L72,64Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
        `<path d="M28,64 L34,40 L44,54 L50,36 L56,54 L66,40 L72,64Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
        `<path d="M30,64 H70 M50,36 L50,42" fill="none" stroke="#172033" stroke-width="2.4"/>` +
        `</g>`;
    case 'fbday-gift-sticker':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="M28,46 H72 V72 H28Z M50,46 C44,36 34,40 42,46 C34,40 44,32 50,46 C56,32 66,40 58,46 C66,40 56,36 50,46Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
        `<path d="M28,46 H72 V72 H28Z M50,46 C44,36 34,40 42,46 C34,40 44,32 50,46 C56,32 66,40 58,46 C66,40 56,36 50,46Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
        `<path d="M28,54 H72 M50,46 V72" fill="none" stroke="#172033" stroke-width="2.4"/>` +
        `</g>`;
    case 'fbday-number-candle':
      return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="M43,72 H57 V38 H43Z M50,38 V28 C46,32 46,36 50,38 C54,36 54,32 50,28Z" transform="translate(3 4)" fill="#172033" stroke="#172033" stroke-width="6"/>` +
        `<path d="M43,72 H57 V38 H43Z M50,38 V28 C46,32 46,36 50,38 C54,36 54,32 50,28Z" fill="${c}" stroke="#fff4d6" stroke-width="6" paint-order="stroke"/>` +
        `<path d="M43,50 H57 M43,62 H57" fill="none" stroke="#172033" stroke-width="2.4"/>` +
        `</g>`;

    // ── Italian Dolce Vita ──
    case 'italian-wine-glass':
      return `<path d="M38,30 L42,55 L50,65 L58,55 L62,30 Z M40,30 H60 M45,35 H55" fill="${c}" opacity="${o}" stroke="white" stroke-width="1.5" stroke-linejoin="round"/>`;
    case 'italian-pasta-fork':
      return `<path d="M48,28 V70 M45,55 L48,60 L51,55 M42,50 L48,62 L54,50 M38,45 L48,65 L58,45" fill="${c}" opacity="${o}" stroke="white" stroke-width="1.2" stroke-linecap="round"/>`;
    case 'italian-tomato-slice':
      return `<circle cx="50" cy="50" r="20" fill="${c}" opacity="${o}"/>` +
            `<circle cx="50" cy="50" r="18" fill="none" stroke="white" stroke-width="1.5" opacity="0.55"/>` +
            Array.from({length:6}, (_,i) => `<line x1="50" y1="50" x2="${50+Math.cos((i/6)*Math.PI*2)*16}" y2="${50+Math.sin((i/6)*Math.PI*2)*16}" stroke="white" stroke-width="1" opacity="0.45"/>`).join('');
    case 'italian-olive-spray':
      return `<circle cx="50" cy="50" r="8" fill="${c}" opacity="${o}"/>` +
            Array.from({length:8}, (_,i) => `<circle cx="${50+Math.cos((i/8)*Math.PI*2)*16}" cy="${50+Math.sin((i/8)*Math.PI*2)*16}" r="4" fill="${c}" opacity="${o*0.8}"/>`).join('') +
            `<path d="M50,42 Q45,38 42,35" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*0.7}"/>`;

    // ── Indian Masala Magic ──
    case 'indian-chai-cup':
      return `<path d="M35,35 L38,65 Q38,70 43,72 H57 Q62,70 62,65 L65,35 Z" fill="${c}" opacity="${o}"/>` +
            `<path d="M45,45 L60,45" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" opacity="0.55"/>` +
            `<path d="M58,55 Q70,52 72,60" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o*0.8}"/>`;
    case 'indian-naan-tear':
      return `<path d="M35,30 Q50,25 65,30 Q68,50 60,70 Q50,78 40,70 Q32,50 35,30 Z" fill="${c}" opacity="${o}"/>` +
            `<path d="M45,40 Q50,36 55,40 Q58,50 52,65" fill="none" stroke="white" stroke-width="1.5" opacity="0.55"/>`;
    case 'indian-spice-burst':
      return `<circle cx="50" cy="50" r="12" fill="${c}" opacity="${o}"/>` +
            Array.from({length:12}, (_,i) => `<line x1="50" y1="50" x2="${50+Math.cos((i/12)*Math.PI*2)*22}" y2="${50+Math.sin((i/12)*Math.PI*2)*22}" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o*0.7}"/>`).join('');
    case 'indian-cardamom-cluster':
      return `<circle cx="50" cy="50" r="6" fill="${c}" opacity="${o}"/>` +
            Array.from({length:6}, (_,i) => `<ellipse cx="${50+Math.cos((i/6)*Math.PI*2)*14}" cy="${50+Math.sin((i/6)*Math.PI*2)*14}" rx="3" ry="5" fill="${c}" opacity="${o*0.8}" transform="rotate(${(i/6)*60} ${50+Math.cos((i/6)*Math.PI*2)*14} ${50+Math.sin((i/6)*Math.PI*2)*14})"/>`).join('');

    // ── Mediterranean Grace ──
    case 'med-olive-oil-bottle':
      return `<path d="M48,30 V50 L40,65 Q40,72 50,75 Q60,72 60,65 L52,50 V30 Q50,28 48,30 Z" fill="${c}" opacity="${o}"/>` +
            `<rect x="46" y="25" width="8" height="7" rx="1" fill="${c}" opacity="${o}"/>` +
            `<line x1="48" y1="50" x2="52" y2="50" stroke="white" stroke-width="1.5" opacity="0.45"/>`;
    case 'med-lemon-slice':
      return `<circle cx="50" cy="50" r="18" fill="${c}" opacity="${o}"/>` +
            `<circle cx="50" cy="50" r="14" fill="white" opacity="0.35"/>` +
            Array.from({length:8}, (_,i) => `<line x1="50" y1="32" x2="50" y2="68" stroke="white" stroke-width="1.2" opacity="0.45" transform="rotate(${(i/8)*45} 50 50)"/>`).join('');
    case 'med-feta-cube':
      return `<path d="M38,40 L42,38 L58,38 L62,40 L62,56 L58,58 L42,58 L38,56 Z" fill="${c}" opacity="${o}"/>` +
            `<path d="M42,38 L42,58 M58,38 L58,58 M38,48 L62,48" stroke="white" stroke-width="1" opacity="0.45"/>`;
    case 'med-octopus-tentacle':
      return `<path d="M50,28 Q45,40 48,55 Q45,65 50,72" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/>` +
            Array.from({length:3}, (_,i) => `<circle cx="${48+i*3}" cy="${55+i*4}" r="2" fill="${c}" opacity="${o*0.8}"/>`).join('') +
            `<path d="M50,28 Q50,35 55,45" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${o*0.7}"/>`;

    // ── Mexican Fiesta ──
    case 'mexican-chili-pepper':
      return `<path d="M50,28 L56,50 Q58,60 55,68 Q50,72 45,68 Q42,60 44,50 Z" fill="${c}" opacity="${o}"/>` +
            `<path d="M50,28 Q50,20 52,15" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o*0.8}"/>` +
            `<path d="M50,68 Q48,75 50,80" fill="none" stroke="white" stroke-width="1" opacity="0.45"/>`;
    case 'mexican-lime-splash':
      return `<circle cx="50" cy="50" r="16" fill="${c}" opacity="${o}"/>` +
            Array.from({length:8}, (_,i) => `<path d="M${50+Math.cos((i/8)*Math.PI*2)*16} ${50+Math.sin((i/8)*Math.PI*2)*16} L${50+Math.cos((i/8)*Math.PI*2)*24} ${50+Math.sin((i/8)*Math.PI*2)*24}" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o*0.7}"/>`).join('');
    case 'mexican-cilantro-bunch':
      return `<circle cx="50" cy="55" r="8" fill="${c}" opacity="${o}"/>` +
            Array.from({length:7}, (_,i) => `<path d="M50,55 Q${50+Math.cos((i/7)*Math.PI*2)*12} ${55+Math.sin((i/7)*Math.PI*2)*12} ${50+Math.cos((i/7)*Math.PI*2)*18} ${55+Math.sin((i/7)*Math.PI*2)*18}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="${o*0.8}"/>`).join('');
    case 'mexican-avocado-half':
      return `<ellipse cx="50" cy="50" rx="18" ry="20" fill="${c}" opacity="${o}"/>` +
            `<circle cx="50" cy="50" r="8" fill="white" opacity="0.35"/>` +
            `<path d="M50,30 Q48,45 50,70" fill="none" stroke="white" stroke-width="1.5" opacity="0.45"/>`;

    // ── Middle Eastern Spice Route ──
    case 'me-pomegranate-arils':
      return `<circle cx="50" cy="50" r="18" fill="${c}" opacity="${o*0.3}"/>` +
            Array.from({length:12}, (_,i) => `<circle cx="${50+Math.cos((i/12)*Math.PI*2)*12}" cy="${50+Math.sin((i/12)*Math.PI*2)*12}" r="3.5" fill="${c}" opacity="${o}"/>`).join('');
    case 'me-pistachio-pair':
      return `<ellipse cx="42" cy="50" rx="4" ry="7" fill="${c}" opacity="${o}"/>` +
            `<ellipse cx="58" cy="50" rx="4" ry="7" fill="${c}" opacity="${o}"/>` +
            `<line x1="42" y1="57" x2="42" y2="65" stroke="white" stroke-width="1.5" opacity="0.45"/>` +
            `<line x1="58" y1="57" x2="58" y2="65" stroke="white" stroke-width="1.5" opacity="0.45"/>`;
    case 'me-zaatar-burst':
      return `<circle cx="50" cy="50" r="8" fill="${c}" opacity="${o}"/>` +
            Array.from({length:10}, (_,i) => `<circle cx="${50+Math.cos((i/10)*Math.PI*2)*14}" cy="${50+Math.sin((i/10)*Math.PI*2)*14}" r="2" fill="${c}" opacity="${o*0.7}"/>`).join('');
    case 'me-date-pit':
      return `<ellipse cx="50" cy="50" rx="6" ry="12" fill="${c}" opacity="${o}"/>` +
            `<path d="M48,38 L52,62" fill="none" stroke="white" stroke-width="1" opacity="0.45"/>` +
            `<path d="M50,38 L45,48 M50,38 L55,48" fill="none" stroke="white" stroke-width="1" opacity="0.35"/>`;

    // ── Entertainment date nights ──
    case 'hfhouse-confession-chair':
      return renderShowSticker('M34 55V33Q34 26 42 26H58Q66 26 66 33V55H71V68H29V55Z M34 68H40V74H34Z M60 68H66V74H60Z',
        'M39 38H61 M39 47H61 M34 56H66 M44 33V49 M56 33V49', c, o);
    case 'hfhouse-camera':
      return renderShowSticker('M29 36H59V61H29Z M59 42L72 35V64L59 56Z M41 61H48V71H41Z M34 71H57V74H34Z',
        'M35 43H51 M35 50H45', c, o);
    case 'hfhouse-buzzer':
      return renderShowSticker('M32 53V49Q32 32 50 32Q68 32 68 49V53H72V65H28V53Z M36 65H64V71H36Z',
        'M32 53H68 M42 43Q50 37 58 43 M37 27L33 22 M63 27L67 22', c, o);
    case 'hfhouse-trophy':
      return renderShowSticker('M36 28H64V41Q64 54 54 57V66H63V73H37V66H46V57Q36 54 36 41Z M36 33H28V41Q28 51 40 51V45Q34 45 34 39H36Z M64 33H72V41Q72 51 60 51V45Q66 45 66 39H64Z',
        'M44 34V46 M44 40H55 M55 34V46 M45 68H55', c, o);
    case 'watchdate-two-profiles':
      return renderShowSticker('M27 30H73V64H27Z M45 64H55V69H64V73H36V69H45Z',
        'M33 38V54 M33 46H43 M43 38V54 M56 54V38H66 M56 45H64 M32 59H68', c, o);
    case 'watchdate-popcorn':
      return renderShowSticker('M32 42Q25 34 33 29Q37 21 44 28Q50 20 56 28Q65 22 68 31Q77 36 68 43L64 72H36Z',
        'M33 43H67 M41 47L44 66 M50 47V66 M59 47L56 66 M39 34L43 37 M55 33L60 36', c, o);
    case 'watchdate-remote':
      return renderShowSticker('M40 26H59Q65 26 65 33L61 69Q61 74 55 74H36Q31 74 32 68L35 32Q35 26 40 26Z',
        'M43 33H55 M42 42H47 M53 42H57 M41 49H46 M52 49H56 M44 56L53 61L43 66Z', c, o);
    case 'watchdate-shared-blanket':
      return renderShowSticker('M31 44V37Q31 28 40 28Q49 28 49 37V43H52V37Q52 28 61 28Q70 28 70 37V44L74 70H26Z',
        'M37 38H42 M58 38H63 M32 47Q50 55 68 47 M37 56L41 65 M50 56V66 M63 56L59 65', c, o);
    case 'soapduet-tearful-heroine':
      return `<g opacity="${o}"><path d="M27 72L30 44Q27 25 49 25Q69 25 70 44L74 72L59 65H40Z" fill="${c}"/><path d="M39 37Q50 29 61 37V46Q61 60 50 61Q39 59 39 46Z" fill="#fff4d6"/><path d="M43 43H46 M54 43H57 M47 54Q50 51 54 54" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M58 46Q65 56 58 56Q52 56 58 46Z M34 64Q50 73 66 64" fill="${c}" stroke="#fff4d6" stroke-width="2"/></g>`;
    case 'soapduet-shocked-hero':
      return `<g opacity="${o}"><path d="M28 74V67Q28 56 42 55V48H58V55Q72 56 72 67V74Z M35 35Q32 24 48 25Q65 23 66 36L62 51H39Z" fill="${c}"/><path d="M40 36L49 39L60 35V46Q60 56 50 57Q40 54 40 46Z" fill="#fff4d6"/><path d="M43 42H46 M54 42H57 M47 47H53V53H47Z M46 64L50 69L54 64" fill="none" stroke="${c}" stroke-width="2.5"/></g>`;
    case 'soapduet-mansion-door':
      return `<g opacity="${o}"><path d="M29 74V43Q29 31 40 31Q43 25 50 24Q57 25 60 31Q71 31 71 43V74Z" fill="${c}"/><path d="M36 69V43Q36 35 50 32Q64 35 64 43V69Z" fill="none" stroke="#fff4d6" stroke-width="3"/><path d="M50 34V70 M42 48V57 M58 48V57" stroke="#fff4d6" stroke-width="3"/></g>`;
    case 'soapduet-abandoned-phone':
      return `<g opacity="${o}"><path d="M37 27H63Q68 27 68 32V66Q68 72 62 72H37Q32 72 32 67V32Q32 27 37 27Z" fill="${c}"/><path d="M38 35H62V60H38Z" fill="#fff4d6"/><path d="M44 41Q43 51 55 53L58 48L53 46L50 48L48 45L49 42Z" fill="${c}"/><path d="M46 66H54 M26 35L23 42 M74 35L77 42" stroke="${c}" stroke-width="3" stroke-linecap="round"/></g>`;
    case 'koffeeduet-couch-for-two':
      return renderShowSticker('M33 46V37Q33 30 40 30H60Q67 30 67 37V46H73V66H27V46Z M33 66H39V73H33Z M61 66H67V73H61Z',
        'M34 47H66 M50 35V60 M34 60H66 M38 37V43 M43 37V43 M38 40H43 M57 43V37H63 M57 40H62', c, o);
    case 'koffeeduet-rapid-buzzer':
      return renderShowSticker('M29 60H71V72H29Z M35 59V52Q35 39 50 39Q65 39 65 52V59Z M49 25H59L52 33H59L44 43L47 34H40Z',
        'M35 60H65 M39 66H61', c, o);
    case 'koffeeduet-prize-hamper':
      return renderShowSticker('M28 47H72L67 72H33Z M32 47V37H43V47Z M46 47V29H58V47Z M61 47V35H69V47Z M35 35Q50 20 65 35L62 39Q50 27 38 39Z',
        'M31 53H69 M40 57L42 67 M50 57V67 M60 57L58 67 M50 33H54', c, o);
    case 'koffeeduet-cue-card-fan':
      return renderShowSticker('M28 39L48 29L67 65L47 75Z M40 30L63 27L70 68L47 71Z M48 32H72V71H48Z',
        'M54 41H66 M54 49H65 M54 57H62 M34 43L39 41 M39 51L43 49', c, o);

    case 'kmkt-motorcycle':
      return renderDramaIllustration('M38 61A10 10 0 1 1 18 61A10 10 0 1 1 38 61Z M82 61A10 10 0 1 1 62 61A10 10 0 1 1 82 61Z M31 51L39 41H54L62 50H48L41 62H30Z M53 30H65L74 58L68 60L59 36H53Z M33 36H51Q54 36 54 41H33Z',
        'M33 61A5 5 0 1 1 23 61A5 5 0 1 1 33 61 M77 61A5 5 0 1 1 67 61A5 5 0 1 1 77 61 M39 47H50 M60 33H65', c, o);
    case 'kmkt-controller':
      return renderDramaIllustration('M36 35H64Q73 35 76 48L80 62Q82 74 73 73L60 63H40L27 73Q18 74 20 62L24 48Q27 35 36 35Z',
        'M35 43V57 M28 50H42 M60 45H62 M68 52H70 M44 59H55', c, o);
    case 'kmkt-sharjeena-books':
      return renderDramaIllustration('M29 27Q40 23 50 30Q60 23 71 27V55Q60 52 50 59Q40 52 29 55Z M25 62H75V68H25Z M30 72H71V78H30Z',
        'M50 31V53 M34 34Q40 31 45 35 M55 35Q61 31 66 34 M34 42H44 M56 42H66 M32 65H70 M36 75H65', c, o);
    case 'kmkt-gaming-desk':
      return renderDramaIllustration('M28 26H72Q75 26 75 29V53H25V29Q25 26 28 26Z M47 53H53V59H60V63H40V59H47Z M23 67H77V72H72V80H67V72H33V80H28V72H23Z',
        'M31 32H69V47H31Z M42 55H58 M39 69H61 M37 39H44 M53 39H61', c, o);
    case 'mzht-stethoscope':
      return `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"><path d="M32 29V42Q32 57 45 57Q58 57 58 42V29 M45 57V64Q45 76 58 76Q71 76 71 62V55"/><path d="M30 29H35 M55 29H60"/><circle cx="71" cy="49" r="7" fill="${c}"/></g>`;
    case 'mzht-car-keys':
      return renderDramaIllustration('M47 36A13 13 0 1 1 21 36A13 13 0 1 1 47 36Z M34 29A7 7 0 1 0 34 43A7 7 0 1 0 34 29Z M38 46L44 40L68 64L61 71L56 66L61 61L56 56L51 61Z M57 30H70Q75 30 75 35V48Q75 53 70 53H57Q52 53 52 48V35Q52 30 57 30Z',
        'M59 38H68 M59 45H66 M42 45L47 40', c, o);
    case 'mzht-kamyar-car':
      return renderDramaIllustration('M24 49L30 35Q32 31 38 31H62Q68 31 70 35L76 49V67H24Z M29 67H37V73H29Z M63 67H71V73H63Z',
        'M32 47L37 37H63L68 47Z M30 55H37 M63 55H70 M41 62H59', c, o);
    case 'mzht-ayra-coat':
      return renderDramaIllustration('M38 26L50 32L62 26L74 39L66 47L63 41L67 76H33L37 41L34 47L26 39Z',
        'M38 29L44 44L50 36L56 44L62 29 M50 37V72 M37 53H44V60H37Z M56 53H63V60H56Z M53 49H54 M53 59H54', c, o);
    case 'terebin-murtasim-shawl':
      return renderDramaIllustration('M31 26Q50 38 69 26L75 37Q68 47 60 49L66 72L53 77L44 50L33 70L23 64L34 43L26 36Z M24 64L28 66L25 73L21 71Z M30 67L34 69L31 76L27 74Z M53 76L57 75L59 81L55 82Z M61 73L65 72L67 78L63 79Z',
        'M33 33Q50 45 68 33 M35 42Q47 53 60 43 M38 48L29 64 M50 52L57 71 M26 62L33 66 M54 71L63 68', c, o);
    case 'terebin-meerab-contract':
      return renderDramaIllustration('M32 30Q44 26 60 32L68 65Q54 60 39 68Q30 72 28 62L23 42Q21 34 32 30Z M69 25L77 29L60 72L51 78L51 68Z',
        'M28 37Q33 30 39 34 M33 41Q44 37 55 41 M35 49Q47 45 58 49 M38 58Q43 51 47 58T59 56 M55 67L61 70 M71 29L73 30', c, o);
    case 'terebin-swimming-pool':
      return `<g fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="M32 58V34Q32 26 39 26Q46 26 46 34 M56 58V34Q56 26 63 26Q70 26 70 34 M32 40H56 M32 49H56"/><path d="M24 64Q31 57 39 64T55 64T71 64 M30 75Q37 68 45 75T61 75T77 75" stroke-width="3.5"/></g>`;
    case 'terebin-haveli-door':
      return renderDramaIllustration('M28 76V45Q28 32 39 32Q42 23 50 22Q58 23 61 32Q72 32 72 45V76Z',
        'M35 71V45Q35 38 43 38Q46 31 50 30Q54 31 57 38Q65 38 65 45V71Z M50 32V71 M43 51V59 M57 51V59 M33 76H67', c, o);
    case 'den-everyday-phone':
      return `<g transform="rotate(-12 44 51)">${renderDramaIllustration('M32 25H55Q61 25 61 31V72Q61 78 55 78H32Q26 78 26 72V31Q26 25 32 25Z',
        'M38 31H49 M32 39H55V63H32Z M38 71H49', c, o)}</g>` +
        renderDramaIllustration('M60 32H74Q79 32 79 37V47Q79 52 74 52H69L61 58V52H60Q55 52 55 47V37Q55 32 60 32Z',
          'M61 39H73 M61 45H69', c, o);
    case 'den-flowing-chadar':
      return renderDramaIllustration('M24 38Q39 42 46 26Q48 21 54 25L69 38Q62 48 67 60L77 72Q64 82 51 69L38 55Q29 61 23 55Q33 49 24 38Z',
        'M31 43Q46 47 51 31 M39 52Q49 47 55 37 M46 53Q51 65 64 70 M57 43Q55 54 70 68 M55 72L58 77 M63 75L65 80 M71 75L74 79', c, o);
    case 'den-reading-lamp':
      return renderDramaIllustration('M36 27Q50 22 64 27L73 50Q50 58 27 50Z M47 54H53V71H63Q68 71 68 77H32Q32 71 37 71H47Z',
        'M35 46Q50 51 65 46 M43 29L39 45 M50 56V68 M39 75H61', c, o);
    case 'den-kind-hands':
      return renderDramaIllustration('M22 48Q24 43 28 47L37 58L44 59L36 51Q33 47 37 45Q39 44 42 47L51 57Q55 63 49 69Q44 75 37 72L27 66Z M78 48Q76 43 72 47L63 58L56 59L64 51Q67 47 63 45Q61 44 58 47L49 57Q45 63 51 69Q56 75 63 72L73 66Z M50 43C31 33 39 22 47 29L50 32L53 29C61 22 69 33 50 43Z',
        'M26 51L33 62Q39 67 45 65 M74 51L67 62Q61 67 55 65 M36 51L44 60 M64 51L56 60', c, o);
    case 'gamedates-five-letter-guess':
      return `<g opacity="${o}" transform="rotate(-6 50 50)">` +
        `<path d="M19 36H30V50H19Z M32 36H43V50H32Z M45 36H56V50H45Z M58 36H69V50H58Z M71 36H82V50H71Z M19 54H30V70H19Z M32 54H43V70H32Z M45 54H56V70H45Z M58 54H69V70H58Z M71 54H82V70H71Z" fill="${c}"/>` +
        `<path d="M23 43H26 M36 43H39 M49 43H52 M62 43H65 M75 43H78" stroke="#fffaf4" stroke-width="2"/>` +
        `<text x="24.5 37.5 50.5 63.5 76.5" y="65" text-anchor="middle" fill="#fffaf4" font-family="Arial, sans-serif" font-size="9" font-weight="700">HEART</text></g>`;
    case 'gamedates-winding-word':
      return `<g opacity="${o}"><path d="M28 30Q39 16 51 31T70 48Q72 67 50 67T28 68" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>` +
        `<g fill="${c}"><circle cx="28" cy="30" r="8"/><circle cx="51" cy="31" r="8"/><circle cx="70" cy="48" r="8"/><circle cx="50" cy="67" r="8"/><circle cx="28" cy="68" r="8"/></g>` +
        `<g fill="#fffaf4" font-family="Arial, sans-serif" font-size="9" font-weight="700" text-anchor="middle"><text x="28" y="33">H</text><text x="51" y="34">E</text><text x="70" y="51">A</text><text x="50" y="70">R</text><text x="28" y="71">T</text></g></g>`;
    case 'gamedates-connected-groups':
      return `<g transform="rotate(8 50 50)">${renderDramaIllustration('M25 25H43Q47 25 47 29V43Q47 47 43 47H25Q21 47 21 43V29Q21 25 25 25Z M57 25H75Q79 25 79 29V43Q79 47 75 47H57Q53 47 53 43V29Q53 25 57 25Z M25 53H43Q47 53 47 57V71Q47 75 43 75H25Q21 75 21 71V57Q21 53 25 53Z M57 53H75Q79 53 79 57V71Q79 75 75 75H57Q53 75 53 71V57Q53 53 57 53Z',
        'M29 32H32 M38 32H41 M29 40H32 M38 40H41 M61 32H64 M70 32H73 M61 40H64 M70 40H73 M29 60H32 M38 60H41 M29 68H32 M38 68H41 M61 60H64 M70 60H73 M61 68H64 M70 68H73', c, o)}</g>`;
    case 'gamedates-domino-pair':
      return `<g opacity="${o}" fill="${c}" stroke="#fffaf4" stroke-width="2">` +
        `<g transform="rotate(-18 36 45)"><rect x="25" y="23" width="22" height="44" rx="4" stroke="none"/><path d="M28 45H44"/><g fill="#fffaf4" stroke="none"><circle cx="36" cy="34" r="2"/><circle cx="31" cy="51" r="2"/><circle cx="36" cy="56" r="2"/><circle cx="41" cy="61" r="2"/></g></g>` +
        `<g transform="rotate(14 65 59)"><rect x="54" y="37" width="22" height="44" rx="4" stroke="none"/><path d="M57 59H73"/><g fill="#fffaf4" stroke="none"><circle cx="61" cy="44" r="2"/><circle cx="69" cy="52" r="2"/><circle cx="61" cy="65" r="2"/><circle cx="69" cy="65" r="2"/><circle cx="61" cy="75" r="2"/><circle cx="69" cy="75" r="2"/></g></g></g>`;

    case 'cinemadate-popcorn':
      return renderDramaIllustration('M28 43Q19 34 28 29Q27 18 38 23Q44 14 51 23Q62 14 66 26Q79 24 76 35Q84 44 73 47L68 78H32Z',
        'M29 45H72 M37 51L40 72 M50 51V73 M63 51L60 72 M34 31Q39 27 42 32 M55 29Q60 25 64 31', c, o);
    case 'cinemadate-clapperboard':
      return `<g transform="rotate(-9 50 50)">${renderDramaIllustration('M24 43H76V73Q76 77 72 77H28Q24 77 24 73Z M24 37L21 25L72 15L75 27Z',
        'M30 24L38 33 M44 21L52 30 M58 18L66 27 M25 48H75 M33 58H67 M33 68H53', c, o)}</g>`;
    case 'cinemadate-seat-pair':
      return renderDramaIllustration('M24 30Q24 24 30 24H40Q46 24 46 30V53H49V70H21V53H24Z M54 30Q54 24 60 24H70Q76 24 76 30V53H79V70H51V53H54Z M26 70H32V78H26Z M38 70H44V78H38Z M56 70H62V78H56Z M68 70H74V78H68Z',
        'M28 54H42 M58 54H72 M27 61H43 M57 61H73 M31 33V43 M39 33V43 M31 38H39 M62 43V33H69 M62 38H67', c, o);
    case 'cinemadate-film-reel':
      return `<g opacity="${o}" fill="${c}"><path fill-rule="evenodd" d="M73 46A25 25 0 1 1 23 46A25 25 0 1 1 73 46Z M44 32A6 6 0 1 0 32 32A6 6 0 1 0 44 32Z M64 37A6 6 0 1 0 52 37A6 6 0 1 0 64 37Z M43 58A6 6 0 1 0 31 58A6 6 0 1 0 43 58Z M64 59A6 6 0 1 0 52 59A6 6 0 1 0 64 59Z"/><path d="M55 69Q71 84 80 67" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="48" cy="46" r="3" fill="#fffaf4"/></g>`;
    case 'bistrodate-spaghetti-fork':
      return `<g transform="rotate(18 50 50)" opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M50 23V50 M39 23V35Q39 47 50 47Q61 47 61 35V23" fill="none" stroke="${c}" stroke-width="4"/><path d="M46 47H54V78Q50 82 46 78Z" fill="${c}"/><path d="M31 43C24 29 45 27 43 38S62 50 67 40C77 24 52 26 55 38 M31 47C24 57 38 64 41 53 M65 46Q76 56 68 66" fill="none" stroke="${c}" stroke-width="4"/><path d="M48 54V73" stroke="#fffaf4" stroke-width="2.4"/></g>`;
    case 'bistrodate-cloche':
      return renderDramaIllustration('M24 61Q25 37 46 34V29H54V34Q75 37 76 61Z M20 66H80L74 74H26Z',
        'M32 55Q35 43 45 41 M26 61H74 M28 70H72 M42 47V56 M48 47V56 M42 51H48 M55 56V47H62 M55 51H60', c, o);
    case 'bistrodate-bottle-candle':
      return renderDramaIllustration('M44 52H56V59Q67 62 67 70V79H33V70Q33 62 44 59Z M43 35H57V53H43Z M50 31Q37 24 51 16Q60 25 50 31Z',
        'M46 39V46 M44 66H56V74H44Z M39 66V74 M50 55V59', c, o);
    case 'bistrodate-sundae':
      return renderDramaIllustration('M26 48H74Q73 64 55 68V75H66V80H34V75H45V68Q27 64 26 48Z M28 44Q21 31 35 29Q36 16 49 24Q61 14 67 29Q80 30 73 44Z',
        'M30 51H70 M36 58Q50 67 64 58 M36 34Q42 29 47 34 M55 31Q63 27 66 35 M48 24Q45 17 52 13', c, o);
    case 'parkdate-swing':
      return `<g opacity="${o}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"><path d="M29 23L34 64 M71 23L66 64" fill="none" stroke-width="3.5"/><path d="M25 63Q50 70 75 63L71 74Q50 81 29 74Z" fill="${c}" stroke-width="1.5"/><path d="M33 69Q50 74 67 69" fill="none" stroke="#fffaf4" stroke-width="2.4"/><path d="M27 23H32 M68 23H73" stroke-width="4"/></g>`;
    case 'parkdate-slide':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M29 76V28H46 M30 42H42 M30 56H42 M30 69H42 M42 28V77" fill="none" stroke="${c}" stroke-width="4"/><path d="M39 25H51Q55 25 55 31V41Q55 55 76 66L80 77H68Q45 65 45 46V33H39Z" fill="${c}"/><path d="M51 34V44Q51 57 72 70" fill="none" stroke="#fffaf4" stroke-width="2.4"/></g>`;
    case 'parkdate-seesaw':
      return `<g transform="rotate(-12 50 50)" opacity="${o}" stroke-linecap="round"><path d="M21 45H79V53H21Z M50 53L64 76H36Z" fill="${c}"/><path d="M29 45V33H35 M71 45V33H65" fill="none" stroke="${c}" stroke-width="4"/><path d="M28 49H72" stroke="#fffaf4" stroke-width="2.4"/><text x="50" y="72" text-anchor="middle" fill="#fffaf4" font-family="Arial, sans-serif" font-size="9" font-weight="700">H/F</text></g>`;
    case 'parkdate-duck':
      return renderDramaIllustration('M26 47L37 51Q37 63 52 62Q64 62 64 52V42Q56 41 56 32Q56 22 66 22Q77 22 77 33L84 38L75 43V55Q75 78 48 78Q25 78 23 61Z',
        'M33 58Q37 71 52 70Q62 70 65 64 M64 31H65 M74 37L77 38 M42 63Q49 59 56 63', c, o);
    case 'fairdate-ferris-wheel':
      return `<g opacity="${o}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="43" r="24" fill="none" stroke-width="3.5"/><path d="M50 19V67 M26 43H74 M33 26L67 60 M33 60L67 26 M50 43L33 80 M50 43L67 80 M28 80H72" fill="none" stroke-width="3"/><g fill="${c}" stroke="none"><rect x="44" y="16" width="12" height="9" rx="3"/><rect x="20" y="39" width="12" height="9" rx="3"/><rect x="68" y="39" width="12" height="9" rx="3"/><rect x="44" y="63" width="12" height="9" rx="3"/></g><circle cx="50" cy="43" r="5" fill="#fffaf4" stroke-width="2.5"/></g>`;
    case 'fairdate-carousel-horse':
      return `<path d="M53 19V81" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>` +
        renderDramaIllustration('M31 47L27 37L34 31L45 40L53 38L58 29L57 22L65 26L75 36L70 43L63 40L61 53L70 66L64 74L56 60H45L37 73L28 71L36 54Z M30 42Q18 40 21 56L29 52Z',
          'M40 43Q48 51 57 43 M61 30L65 34 M39 56H54 M32 65L36 60', c, o);
    case 'fairdate-bumper-car':
      return renderDramaIllustration('M24 50H30L35 35H58L66 50H74Q80 50 80 58V70H20V58Q20 50 24 50Z M23 73H77V79H23Z',
        'M34 49L39 40H54L60 49 M65 48V21 M61 21H69 M30 74H70', c, o) +
        `<text x="50" y="64" text-anchor="middle" fill="#fffaf4" opacity="${o}" font-family="Arial, sans-serif" font-size="12" font-weight="700">H+F</text>`;
    case 'fairdate-cotton-candy':
      return renderDramaIllustration('M32 57Q19 54 23 42Q17 31 30 27Q30 15 43 19Q53 9 62 22Q77 18 77 32Q90 42 78 52Q79 64 65 64H38Z M39 68H64L52 85Z',
        'M31 36Q34 26 43 29 M49 23Q58 20 62 29 M66 36Q76 35 74 44 M32 48Q36 57 46 53 M45 71L52 78', c, o);
    case 'paintdate-palette':
      return `<g opacity="${o}" fill="${c}"><path fill-rule="evenodd" d="M76 40C67 15 31 18 23 42C12 72 43 85 58 73C64 68 53 62 60 56C65 52 83 56 76 40Z M65 38A5 5 0 1 0 55 38A5 5 0 1 0 65 38Z"/><g fill="#fffaf4"><circle cx="36" cy="37" r="4"/><circle cx="29" cy="51" r="4"/><circle cx="35" cy="66" r="4"/><circle cx="48" cy="69" r="4"/></g></g>`;
    case 'paintdate-easel':
      return `<g opacity="${o}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"><path d="M50 18V24 M36 60L27 81 M64 60L73 81 M50 65V79" fill="none" stroke-width="4"/><path d="M28 25H72V61H28Z M23 63H77V69H23Z" fill="${c}" stroke="none"/><path d="M34 31H66V55H34Z M39 38V49 M45 38V49 M39 43H45 M55 49V38H62 M55 43H60" fill="none" stroke="#fffaf4" stroke-width="2"/><path d="M50 48C42 43 47 39 50 43C53 39 58 43 50 48Z" fill="#fffaf4" stroke="none"/></g>`;
    case 'paintdate-swoosh-brush':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M25 65Q37 80 58 70T79 54" fill="none" stroke="${c}" stroke-width="7"/><path d="M29 49L62 22Q67 18 70 22Q73 25 69 29L41 58Z M27 49L41 59Q35 70 21 65Q28 59 23 56Z" fill="${c}"/><path d="M30 48L42 58 M29 55L34 60 M51 36L64 25" fill="none" stroke="#fffaf4" stroke-width="2.4"/></g>`;
    case 'paintdate-paint-tube':
      return `<g transform="rotate(24 50 50)">${renderDramaIllustration('M37 24H63L61 36L64 57Q64 63 56 67V74H44V67Q36 63 36 57L39 36Z M43 76H57V83H43Z',
        'M41 29H59 M41 35H59 M43 43H57V55H43Z M45 61H55 M47 78V81 M53 78V81', c, o)}</g>`;

    case 'auckland-kiwi':
      return renderDramaIllustration('M26 51Q23 30 45 29Q61 27 64 42Q74 36 77 46L88 54L76 53Q70 64 59 67Q42 75 27 63Z M38 66H43V77H33V73H38Z M56 66H61V77H51V73H56Z',
        'M34 43Q49 34 55 48Q51 57 39 58 M72 45H73 M78 50L85 53', c, o);
    case 'auckland-sky-tower':
      return renderDramaIllustration('M47 18H53V32L68 37V44H55L58 78H42L45 44H32V37L47 32Z',
        'M36 39H64 M47 50H53 M46 63H54 M48 23V29 M44 74H56', c, o);
    case 'auckland-study-books':
      return renderDramaIllustration('M25 32Q38 25 50 32Q62 25 75 32V58Q62 51 50 59Q38 51 25 58Z M28 64H73V71H28Z M24 74H69V81H24Z',
        'M50 33V54 M31 38Q38 35 44 38 M56 38Q62 35 69 38 M31 45Q38 42 44 45 M56 45Q62 42 69 45 M34 67H65 M30 77H61', c, o);
    case 'auckland-sailboat':
      return renderDramaIllustration('M48 22H52V61H48Z M44 26V57H25Z M56 30L77 57H56Z M22 63H79L68 76H33Z',
        'M35 51H42 M59 51H67 M32 68H68 M43 72H47 M53 72H59', c, o);
    case 'seattle-space-needle':
      return renderDramaIllustration('M48 17H52V29Q67 30 76 37L71 45H57L66 80H59L50 51L41 80H34L43 45H29L24 37Q33 30 48 29Z',
        'M31 37H69 M34 42H66 M47 24H53 M42 71H58', c, o);
    case 'seattle-ferry':
      return renderDramaIllustration('M24 48H32V37H58V28H67V48H77V62H83L72 77H28L17 62H24Z',
        'M28 55H73 M30 43H54 M62 33V41 M25 65H76 M36 70H44 M53 70H61', c, o);
    case 'seattle-umbrella':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M21 48Q50 10 79 48Q69 40 60 48Q50 40 40 48Q30 40 21 48Z" fill="${c}"/><path d="M50 48V70Q50 82 39 78Q34 76 36 70" fill="none" stroke="${c}" stroke-width="4"/><path d="M50 25Q40 32 40 46 M50 25Q60 32 60 46" fill="none" stroke="#fffaf4" stroke-width="2.4"/></g>`;
    case 'seattle-seaplane':
      return `<g transform="rotate(-12 50 50)">${renderDramaIllustration('M24 43H53L61 29H68L66 43H77Q84 47 77 51H54L43 63H33L39 51H24L18 35H25Z M28 68H75V74H28Z',
        'M36 45H43 M49 45H56 M61 45H68 M38 55V68 M66 54V68 M33 71H68', c, o)}</g>`;
    case 'mumbai-gateway':
      return renderDramaIllustration('M24 76V39H30V30H36V25H64V30H70V39H76V76H59V52Q50 39 41 52V76Z M21 78H79V83H21Z',
        'M30 44H38 M62 44H70 M29 53V70 M71 53V70 M39 33H61 M36 39H64', c, o);
    case 'mumbai-local-train':
      return renderDramaIllustration('M30 24Q50 16 70 24V65L64 74H36L30 65Z M38 74H43L37 82H31Z M57 74H62L69 82H63Z',
        'M37 29H63V45H37Z M50 30V44 M35 52H65 M38 60H43 M57 60H62 M40 68H60', c, o);
    case 'mumbai-rickshaw':
      return renderDramaIllustration('M25 38L33 25H64L73 40V64H80V73H21V59H25Z M30 76A6 6 0 1 0 42 76A6 6 0 1 0 30 76Z M62 76A6 6 0 1 0 74 76A6 6 0 1 0 62 76Z',
        'M34 31H60L66 42H32Z M29 48H45V60H29Z M53 45V66 M59 49H67 M25 69H74', c, o);
    case 'mumbai-vada-pav':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M25 45V38Q25 25 46 25Q67 25 67 38V45Z M24 49Q30 44 36 48Q46 41 56 48Q63 44 69 49L67 57Q61 61 55 57Q45 64 35 57Q28 61 24 56Z M25 62H67V68Q67 77 46 77Q25 77 25 68Z" fill="${c}"/><path d="M32 37Q44 30 58 36 M32 68Q46 73 60 68" fill="none" stroke="#fffaf4" stroke-width="2.4"/><path d="M75 45Q87 55 75 72Q78 58 72 52 M75 45L77 40" fill="none" stroke="${c}" stroke-width="3"/></g>`;
    case 'london-tour-bus':
      return renderDramaIllustration('M25 27H68Q77 27 77 38V70H23V36Q23 27 25 27Z M28 72A6 6 0 1 0 40 72A6 6 0 1 0 28 72Z M60 72A6 6 0 1 0 72 72A6 6 0 1 0 60 72Z',
        'M29 34H69V44H29Z M43 34V44 M57 34V44 M29 51H52V61H29Z M60 51H70V66H60Z M25 48H74', c, o);
    case 'london-big-ben':
      return renderDramaIllustration('M50 16L61 30V37H66V78H34V37H39V30Z M30 78H70V83H30Z',
        'M42 32H58 M39 40H61V57H39Z M50 43V49L56 52 M41 63V73 M50 63V73 M59 63V73', c, o);
    case 'london-harrods':
      return renderDramaIllustration('M23 38H30V30H42V24H58V30H70V38H77V78H23Z',
        'M28 44H72 M29 50H35V59H29Z M43 50H49V59H43Z M57 50H63V59H57Z M29 66H37V75H29Z M45 66H55V78 M63 66H71V75H63Z M45 31H55', c, o);
    case 'london-london-bridge':
      return renderDramaIllustration('M21 39H79V49H73V66H65V49H54V69H46V49H35V66H27V49H21Z',
        'M24 44H76 M28 34V38 M40 34V38 M52 34V38 M64 34V38 M76 34V38 M24 75Q36 70 48 75T76 75', c, o);
    case 'egypt-pyramids':
      return renderDramaIllustration('M20 73L45 28L69 73Z M56 73L71 44L86 73Z M14 73L27 49L40 73Z',
        'M45 30L48 69 M30 58H43 M61 66H74 M25 68H38', c, o);
    case 'egypt-museum':
      return renderDramaIllustration('M23 37L50 21L77 37V42H23Z M26 46H34V73H26Z M40 46H48V73H40Z M54 46H62V73H54Z M68 46H76V73H68Z M22 76H79V82H22Z',
        'M35 35H65 M29 50V68 M43 50V68 M57 50V68 M71 50V68 M28 79H73', c, o);
    case 'egypt-river-boat':
      return renderDramaIllustration('M21 60H80L70 76H31Z M29 48H73V57H29Z M34 29H38V48H34Z M64 29H68V48H64Z M27 26H75V31H27Z',
        'M32 52H68 M36 63H66 M39 69H45 M54 69H60 M47 34V44 M56 34V44', c, o);
    case 'egypt-al-jami-anwar':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M23 56V32H77V56 M26 55V43Q31 32 36 43V55 M40 44V40Q45 29 50 40 M64 55V43Q69 32 74 43V55 M23 28L26 25L29 28L32 25L35 28 M65 28L68 25L71 28L74 25L77 28 M24 67L35 63 M66 63L78 67" fill="none" stroke="${c}" stroke-width="2.2"/>${renderDramaIllustration('M35 71V49Q35 40 41 37Q44 28 50 25Q56 28 59 37Q65 40 65 49V71Z M30 73H70V79H30Z',
        'M38 45Q50 40 62 45 M39 66V56Q43 45 47 56V66 M53 66V56Q57 45 61 56V66 M43 38L47 32 M54 34L58 39 M48 48H52 M36 76H64', c, 1)}</g>`;

    case 'windowseat-window-view':
      return `<g opacity="${o}" stroke="${c}" stroke-linejoin="round"><path d="M39 22H61Q76 22 76 39V64Q76 79 61 79H39Q24 79 24 64V39Q24 22 39 22Z M40 29H60Q69 29 69 40V63Q69 72 60 72H40Q31 72 31 63V40Q31 29 40 29Z" fill="${c}" fill-rule="evenodd" stroke="none"/><path d="M33 53L65 42L55 55L65 60L44 58L33 62 M34 66Q50 60 66 66" fill="none" stroke-width="3"/><path d="M42 76H58" stroke="#fffaf4" stroke-width="2"/></g>`;
    case 'windowseat-seat-pair':
      return renderDramaIllustration('M27 27Q35 22 43 27L47 57H23Z M57 27Q65 22 73 27L77 57H53Z M23 61H47V70H23Z M53 61H77V70H53Z M27 70H32V79H27Z M68 70H73V79H68Z M19 49H23V69H19Z M77 49H81V69H77Z',
        'M28 33H42 M58 33H72 M30 39V49 M39 39V49 M30 44H39 M61 49V39H69 M61 44H67 M27 65H43 M57 65H73', c, o);
    case 'windowseat-travel-pillow':
      return renderDramaIllustration('M35 23Q50 16 65 23Q78 33 78 51Q78 67 65 76Q57 81 53 71L57 59Q63 50 59 40Q50 31 41 40Q37 50 43 59L47 71Q43 81 35 76Q22 67 22 51Q22 33 35 23Z',
        'M33 31Q25 47 31 61 M67 31Q75 47 69 61 M36 68L40 72 M60 72L64 68', c, o);
    case 'windowseat-rolling-case':
      return `<g transform="rotate(-12 50 50)">${renderDramaIllustration('M40 26V18H60V26H56V22H44V26Z M29 30Q29 26 35 26H65Q71 26 71 32V71Q71 77 65 77H35Q29 77 29 71Z M34 78H41V83H34Z M59 78H66V83H59Z',
        'M36 35V68 M44 35V68 M56 35V68 M64 35V68 M39 48H61V58H39Z M44 52H48 M53 52H57', c, o)}</g>`;
    case 'sweetstops-cup-and-cone':
      return renderDramaIllustration('M23 49Q17 35 29 32Q32 20 42 29Q54 28 53 42L48 49Z M21 52H53L49 75H26Z M60 48Q50 39 59 31Q59 21 69 23Q80 23 79 34Q88 41 78 48Z M59 51H79L69 79Z',
        'M27 59H47 M29 65H45 M27 40Q31 35 36 37 M62 36Q68 29 74 35 M63 56L73 65 M73 56L66 67', c, o);
    case 'sweetstops-chocolate-cake':
      return renderDramaIllustration('M24 42L59 26L78 42L46 55Z M24 47L45 60L78 47V68L45 81L24 66Z M38 35L41 25L45 27L43 34Z M57 29L60 19L65 22L63 32Z',
        'M29 56L45 66L72 56 M29 63L45 73L72 63 M36 41L47 46L64 39 M49 53V58', c, o);
    case 'sweetstops-plated-dessert':
      return `<g opacity="${o}" stroke-linecap="round"><path d="M19 66Q50 51 81 66Q81 81 50 83Q19 81 19 66Z M33 40Q50 33 67 40V59Q67 70 50 70Q33 70 33 59Z" fill="${c}"/><path d="M34 38Q30 29 40 30Q42 21 50 27Q59 20 61 31Q72 31 66 39Z" fill="${c}"/><path d="M25 69Q50 80 75 69 M40 45V58 M50 43V62 M60 45V58 M40 34L45 31 M52 32L58 35" fill="none" stroke="#fffaf4" stroke-width="2.4"/></g>`;
    case 'sweetstops-dessert-counter':
      return renderDramaIllustration('M24 39L64 24L78 38V61H24Z M30 43L62 32L71 42V55H30Z M20 64H81V70H76V81H25V70H20Z M34 48L43 42L51 48V53H34Z M56 48Q62 39 68 48V53H56Z',
        'M29 59H73 M28 68H73 M34 73V78 M45 73V78 M56 73V78 M67 73V78 M36 50H48 M59 50H65 M30 39L63 28', c, o);
    case 'slowholiday-lounger-pair':
      return renderDramaIllustration('M24 27L38 24L44 53L39 68L20 71L17 64L28 57Z M55 27L69 24L75 53L70 68L51 71L48 64L59 57Z M22 71H27L24 79H19Z M35 69H40L43 77H38Z M53 71H58L55 79H50Z M66 69H71L74 77H69Z',
        'M27 33L36 31 M29 43L38 41 M24 63L37 61 M58 33L67 31 M60 43L69 41 M55 63L68 61', c, o);
    case 'slowholiday-straw-parasol':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M19 43L50 20L81 43L75 48L68 44L61 49L54 45L47 49L40 45L33 49L26 45Z M47 49H52V75H66V80H34V75H47Z" fill="${c}"/><path d="M50 24L33 43 M50 24L47 44 M50 24L62 43 M50 24L73 42 M27 41L72 41" fill="none" stroke="#fffaf4" stroke-width="2.4"/></g>`;
    case 'slowholiday-curved-pool':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M29 29Q44 20 54 31Q64 41 74 40Q86 45 77 64Q68 81 42 78Q15 76 21 57Q31 46 25 39Q21 33 29 29Z M31 35Q41 29 50 39Q64 51 73 46Q79 55 69 66Q55 77 34 68Q22 64 31 54Q39 44 31 35Z" fill="${c}" fill-rule="evenodd"/><path d="M37 54Q45 49 53 54T69 54 M38 62Q46 57 54 62" fill="none" stroke="${c}" stroke-width="2.7"/></g>`;
    case 'slowholiday-palm-walk':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M29 72L34 35H39L36 72Z M64 72L61 35H66L71 72Z M24 79L46 48H54L78 79H68L50 56L34 79Z M36 35Q22 37 20 28Q31 25 36 31Q29 17 38 18Q44 20 40 31Q52 23 54 32Q48 39 39 36Z M64 35Q50 37 48 28Q59 25 64 31Q57 17 66 18Q72 20 68 31Q80 23 82 32Q76 39 67 36Z" fill="${c}"/><path d="M31 57L35 57 M65 57L69 57 M38 74H63 M44 65H57" fill="none" stroke="#fffaf4" stroke-width="2.2"/></g>`;
    case 'fivemore-shoulder-rest':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M20 78Q18 60 33 58H45Q60 60 60 78Z M48 78Q47 64 61 61L72 64Q81 68 81 78Z" fill="${c}"/><path d="M30 32Q44 22 51 36L49 49Q43 63 32 54Q24 46 30 32Z M54 44Q56 31 69 34Q82 38 76 51L66 61Q54 61 51 52Z" fill="${c}"/><path d="M32 44Q36 47 40 43 M59 45Q64 49 68 46 M35 52Q40 55 43 51 M58 54Q62 57 65 54 M28 70Q40 64 51 71 M57 69L72 73" fill="none" stroke="#fffaf4" stroke-width="2.2"/></g>`;
    case 'fivemore-floral-duvet':
      return renderDramaIllustration('M23 27Q50 21 77 27L80 74Q50 84 20 74Z M28 31Q38 27 47 32Q41 44 28 40Z M53 32Q63 27 72 31L72 40Q60 44 53 32Z',
        'M25 46Q50 54 75 46 M24 70Q50 77 76 70 M32 56Q26 51 28 58Q23 63 31 62Q36 69 36 61Q42 56 34 56Z M57 60Q51 53 52 61Q46 66 54 65Q59 72 60 64Q67 60 59 60Z M66 50L68 54 M43 67L44 71', c, o);
    case 'fivemore-cushion-stack':
      return `<g transform="rotate(-8 50 50)">${renderDramaIllustration('M24 62Q49 54 76 62L74 77Q49 84 26 77Z M29 42Q52 35 74 42L72 58Q49 65 27 58Z M25 25Q48 18 70 25L72 39Q49 46 27 39Z',
        'M31 30Q46 26 64 29 M34 49Q51 45 66 48 M31 68Q51 64 69 68 M29 73L34 73 M68 52L68 55', c, o)}</g>`;
    case 'fivemore-reclining-seat':
      return renderDramaIllustration('M28 24Q35 17 42 24L57 53H72Q82 53 81 62L76 68H45L29 43Q23 31 28 24Z M24 51H32L45 70H74V77H39L24 60Z M38 77H44L40 84H32Z M68 77H74L80 84H72Z',
        'M33 29L43 47 M47 59H73 M28 56L41 74 M60 72H68', c, o);
    case 'littledetour-lock-gates':
      return renderDramaIllustration('M24 31L48 42V77L24 66Z M52 42L76 31V66L52 77Z M20 24H26V71H20Z M74 24H80V71H74Z M18 22L45 33L43 38L16 27Z M55 33L82 22L84 27L57 38Z',
        'M30 37V63 M38 40V68 M62 40V68 M70 37V63 M26 49L45 58 M55 58L74 49 M29 77Q39 72 49 77T73 77', c, o);
    case 'littledetour-market-roof':
      return renderDramaIllustration('M22 76V39Q50 7 78 39V76H71V42Q50 18 29 42V76Z M31 73V45Q50 24 69 45V73H64V47Q50 32 36 47V73Z M20 78H80V83H20Z',
        'M26 39L74 39 M50 24V38 M36 28L40 38 M64 28L60 38 M25 48V66 M75 48V66 M43 45L57 45 M50 40V50', c, o);
    case 'littledetour-flower-display':
      return `<g opacity="${o}" stroke-linejoin="round"><path d="M24 55H76V62H24Z M29 65H71V76H77V81H23V76H29Z M27 45H40L38 54H29Z M44 42H57L55 54H46Z M61 46H74L72 54H63Z" fill="${c}"/><path d="M33 44V34 M50 41V28 M67 45V35" fill="none" stroke="${c}" stroke-width="3"/><path d="M29 34Q22 27 29 25Q31 19 36 25Q44 25 39 32Q36 39 29 34Z M46 28Q39 21 46 19Q50 14 54 20Q62 21 56 28Q51 34 46 28Z M63 35Q57 28 63 26Q66 20 70 26Q78 26 73 33Q70 40 63 35Z" fill="${c}"/><path d="M30 58H70 M35 69H65 M31 29H34 M48 23H52 M65 30H69" fill="none" stroke="#fffaf4" stroke-width="2.2"/></g>`;
    case 'littledetour-hanging-sign':
      return `<g opacity="${o}" stroke-linecap="round" stroke-linejoin="round"><path d="M25 79V23H67Q77 23 77 33H39V28H31V79Z M42 43H77V69L69 76H42L35 69V50Z" fill="${c}"/><path d="M45 34V44 M69 34V44" fill="none" stroke="${c}" stroke-width="3"/><path d="M44 56V65 M51 56V65 M44 60H51 M61 65V56H68 M61 60H66" fill="none" stroke="#fffaf4" stroke-width="2.3"/></g>`;

    case 'sharedtable-serving-platter':
      return `<g opacity="${o}"><ellipse cx="50" cy="55" rx="31" ry="20" fill="${c}"/><path d="M23 54Q50 78 77 54 M26 44Q50 28 74 44" fill="none" stroke="#fffaf4" stroke-width="2.4"/><circle cx="37" cy="49" r="6" fill="#fffaf4"/><circle cx="57" cy="45" r="7" fill="#fffaf4"/><path d="M51 58L62 53L69 60L58 65Z" fill="#fffaf4"/></g>`;
    case 'sharedtable-floor-spread':
      return renderDramaIllustration('M20 39L57 22L83 59L43 81Z M23 38L17 34L14 38L20 43Z M79 60L86 62L85 68L78 65Z',
        'M27 43L55 30L74 57L44 73Z M33 46Q39 39 45 45Q45 53 37 53Z M52 42Q59 35 65 43Q63 51 56 49Z M44 60Q51 52 57 60Q55 67 48 66Z', c, o);
    case 'sharedtable-bowl-stack':
      return renderDramaIllustration('M22 54H78Q74 76 50 79Q26 76 22 54Z M27 39H73Q70 55 50 57Q30 55 27 39Z M32 25H68Q65 40 50 42Q35 40 32 25Z',
        'M28 61Q50 76 72 61 M34 46Q50 55 66 46 M38 31Q50 38 62 31', c, o);
    case 'sharedtable-long-table':
      return renderDramaIllustration('M30 28H70L82 60H18Z M23 63H29L26 79H20Z M71 63H77L80 79H74Z M12 37H21V53H12Z M79 37H88V53H79Z M29 19H42V25H29Z M58 19H71V25H58Z',
        'M27 52H73 M38 36H46 M54 36H62 M34 44H43 M57 44H66 M35 29L28 52 M65 29L72 52', c, o);
    case 'betterview-panorama':
      return renderDramaIllustration('M18 27L50 21L82 27V73L50 80L18 73Z M24 33V67L47 72V29Z M53 29V72L76 67V33Z',
        'M27 57H33V47H39V60H44 M56 58H61V43H68V54H73 M50 28V73', c, o);
    case 'betterview-stepped-skyline':
      return renderDramaIllustration('M20 77V49H32V34H44V47H51V22H65V42H78V77Z',
        'M26 56V61 M26 67V71 M37 42V47 M37 54V59 M57 31V37 M57 45V51 M57 60V66 M70 50V56 M70 63V69 M24 76H74', c, o);
    case 'betterview-reflective-building':
      return renderDramaIllustration('M31 80V31L59 19L75 33V80Z M38 35L55 27V73H38Z M62 29V73H69V36Z',
        'M34 47L57 37 M34 59L57 49 M34 71L57 61 M59 23V78 M64 42L70 46 M64 55L70 59 M64 68L70 72', c, o);
    case 'betterview-viewing-terrace':
      return renderDramaIllustration('M18 63L49 48L82 63V70L50 85L18 70Z M22 46L26 44V60L22 62Z M47 34H52V50H47Z M74 45L78 47V62L74 60Z',
        'M23 67L50 79L76 67 M25 48L50 37L75 49 M28 55L50 45L72 55 M38 44V55 M62 44V55', c, o);
    case 'wearit-rida':
      return renderDramaIllustration('M35 23Q50 12 65 23L76 49Q50 61 24 49Z M30 57Q50 64 70 57L80 79Q50 90 20 79Z M41 27Q50 20 59 27L63 40Q50 49 37 40Z',
        'M29 47Q50 56 71 47 M28 75Q50 83 72 75 M39 62L35 76 M60 62L65 76 M43 51L50 46L57 51', c, o);
    case 'wearit-embroidered-topi':
      return renderDramaIllustration('M24 35Q50 17 76 35V67Q50 83 24 67Z M30 39Q50 28 70 39V45Q50 35 30 45Z',
        'M25 58Q50 73 75 58 M29 49L36 44L43 51L50 46L57 51L64 44L71 49 M31 64L37 60L43 67 M57 67L63 60L69 64', c, o);
    case 'wearit-everyday-cap':
      return renderDramaIllustration('M23 56Q23 25 48 23Q73 24 73 56Z M27 59Q53 51 77 58L84 65Q66 79 30 72L18 67Z',
        'M48 27V49 M30 51Q31 34 41 29 M56 29Q65 36 66 50 M28 64Q53 57 74 63 M44 23H51', c, o);
    case 'wearit-clear-glasses':
      return `<g opacity="${o}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 39H43V58Q32 71 21 58Z M57 39H79V58Q68 71 57 58Z M43 44Q50 38 57 44 M21 41L15 31 M79 41L85 31"/><path d="M27 47L34 43 M63 47L70 43" stroke-width="2.5"/></g>`;
    case 'aftersunset-bulb-string':
      return `<g opacity="${o}" stroke="${c}" stroke-width="3" stroke-linecap="round" fill="none"><path d="M17 25Q49 49 83 25 M28 33V44 M50 37V55 M73 32V43"/></g>` +
        renderDramaIllustration('M23 44H33V50Q41 65 28 70Q15 65 23 50Z M45 55H55V61Q63 76 50 81Q37 76 45 61Z M68 43H78V49Q86 64 73 69Q60 64 68 49Z',
          'M25 55L28 60L31 55 M47 66L50 71L53 66 M70 54L73 59L76 54', c, o);
    case 'aftersunset-night-window':
      return renderDramaIllustration('M25 21H75V79H25Z M32 28V70H47V28Z M53 28V70H68V28Z M20 80H80V85H20Z',
        'M35 59V54H40V62H44 M56 58V48H61V61H65 M34 34L42 30 M56 35L63 31 M30 75H70', c, o);
    case 'aftersunset-light-cluster':
      return renderDramaIllustration('M28 23H73V28H28Z M31 46H43L47 58H27Z M55 59H69L75 73H49Z M48 33H60L64 45H44Z',
        'M34 27V46 M38 27V46 M52 27V33 M56 27V33 M60 27V59 M64 27V59 M32 53H41 M49 40H59 M54 67H69', c, o);
    case 'aftersunset-water-glow':
      return renderDramaIllustration('M31 24H38V36H31Z M46 18H54V35H46Z M65 28H72V39H65Z M29 43H43V48H29Z M45 42H58V48H45Z M61 45H77V50H61Z M25 55H40V60H25Z M44 55H62V61H44Z M59 66H79V71H59Z M35 67H50V72H35Z M20 77H73V82H20Z',
        'M32 45H39 M48 45H55 M29 58H36 M47 58H58 M39 70H46 M26 80H64', c, o);
    case 'morealbum-foldout-album':
      return renderDramaIllustration('M19 29L39 23L60 31L81 25V74L60 81L39 73L19 80Z M25 36L34 33V64L25 67Z M45 36L54 40V69L45 65Z M66 39L75 36V66L66 69Z',
        'M39 28V68 M60 36V76 M25 73L33 71 M46 72L53 75 M66 75L75 72', c, o);
    case 'morealbum-contact-sheet':
      return renderDramaIllustration('M21 23H79V79H21Z M27 30H46V47H27Z M53 30H72V47H53Z M27 54H46V71H27Z M53 54H72V71H53Z',
        'M29 44L35 37L43 44 M56 43L61 36L69 43 M30 67L35 60L43 67 M56 67L62 61L69 67 M25 26H30 M70 75H75', c, o);
    case 'morealbum-overlapping-prints':
      return renderDramaIllustration('M19 28L59 21L66 62L26 69Z M39 35L77 41L70 82L32 76Z M27 34L54 30L58 52L31 57Z M45 44L69 48L65 69L40 65Z',
        'M30 51L38 40L46 45L50 40L55 49 M43 61L51 52L58 59L63 55L67 63 M42 73L62 76', c, o);
    case 'morealbum-selfie-phone':
      return `<g opacity="${o}"><path d="M34 18H66Q73 18 73 25V77Q73 84 66 84H34Q27 84 27 77V25Q27 18 34 18Z M33 29H67V72H33Z" fill="${c}" fill-rule="evenodd"/><circle cx="43" cy="47" r="4.5" fill="${c}"/><circle cx="58" cy="47" r="4.5" fill="${c}"/><path d="M36 64Q36 54 43 54Q50 54 50 64Z M51 64Q51 54 58 54Q65 54 65 64Z" fill="${c}"/><path d="M45 23H55 M46 78H54" stroke="#fffaf4" stroke-width="2.4" stroke-linecap="round"/></g>`;
    case 'foreverbegan-twin-thrones':
      return renderDramaIllustration('M18 82V46Q18 24 33 24Q48 24 48 46V82Z M24 60V47Q24 32 33 32Q42 32 42 47V60Z M52 82V46Q52 24 67 24Q82 24 82 46V82Z M58 60V47Q58 32 67 32Q76 32 76 47V60Z',
        'M18 68H48 M52 68H82 M25 75V82 M41 75V82 M59 75V82 M75 75V82 M33 26V30 M67 26V30', c, o);
    case 'foreverbegan-maang-tikka':
      return renderDramaIllustration('M47 16H53V34H47Z M50 34Q60 34 60 44Q60 53 50 54Q40 53 40 44Q40 34 50 34Z M50 56L62 68Q62 82 50 84Q38 82 38 68Z',
        'M50 38V50 M44 44H56 M44 69Q50 75 56 69 M50 62V66 M50 74V79', c, o);
    case 'foreverbegan-mehndi-hand':
      return `<g transform="translate(6 0)">` + renderDramaIllustration('M33 50H67V64Q67 84 50 84Q33 84 33 64Z M33 50V31Q33 26 37 26Q41.5 26 41.5 31V50Z M42 50V24Q42 19 46 19Q50 19 50 24V50Z M50.5 50V26Q50.5 21 54.5 21Q58.5 21 58.5 26V50Z M59 50V34Q59 29 63 29Q67 29 67 34V50Z M33 57L24 48Q20 44 24 41Q27 39 30 42L33 46Z',
        'M44 66Q50 56 56 66Q50 76 44 66 M50 61V71 M36 38H39 M45 32H48 M53 34H56 M61 41H65 M41 79Q50 82 59 79', c, o) + `</g>`;
    case 'foreverbegan-number-four':
      return renderDramaIllustration('M52 18H66V54H75V65H66V82H53V65H25V54Z M53 54V36L39 54Z',
        'M59.5 24V48 M59.5 70V77 M31 59.5H48 M69 59.5H71', c, o);

    default: return '';
  }
}

const CORNERS = [[16, 16], [84, 16], [16, 84], [84, 84]];

function renderAccent(attr, motifScale = 1) {
  const c = attr.color;

  // Graphic-composition motifs occupy the full tile instead of the legacy corners.
  switch (attr.accentShape) {
    case 'cmpstd-repeated-circles':
      return `<circle cx="18" cy="24" r="8" fill="${c}" opacity="0.86"/>` +
             `<circle cx="43" cy="17" r="5" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.9"/>` +
             `<circle cx="74" cy="28" r="10" fill="${c}" opacity="0.78"/>` +
             `<circle cx="27" cy="57" r="6" fill="none" stroke="${c}" stroke-width="4" opacity="0.88"/>` +
             `<circle cx="58" cy="53" r="5" fill="${c}" opacity="0.9"/>` +
             `<circle cx="83" cy="68" r="8" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.86"/>` +
             `<circle cx="45" cy="82" r="9" fill="${c}" opacity="0.82"/>`;
    case 'cmpstd-parallel-arrows':
      return `<path d="M10,24 H73" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="0.88"/>` +
             `<polygon points="73,15 91,24 73,33" fill="${c}" opacity="0.9"/>` +
             `<path d="M9,50 H64" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="0.82"/>` +
             `<polygon points="64,41 82,50 64,59" fill="${c}" opacity="0.86"/>` +
             `<path d="M18,76 H72" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>` +
             `<polygon points="72,67 90,76 72,85" fill="${c}" opacity="0.92"/>`;
    case 'cmpstd-scattered-capsules':
      return `<rect x="10" y="15" width="28" height="10" rx="5" transform="rotate(-12 24 20)" fill="${c}" opacity="0.88"/>` +
             `<rect x="57" y="12" width="30" height="11" rx="5.5" transform="rotate(17 72 17.5)" fill="${c}" opacity="0.8"/>` +
             `<rect x="30" y="39" width="35" height="11" rx="5.5" transform="rotate(-8 47.5 44.5)" fill="${c}" opacity="0.92"/>` +
             `<rect x="8" y="65" width="31" height="10" rx="5" transform="rotate(14 23.5 70)" fill="${c}" opacity="0.82"/>` +
             `<rect x="58" y="70" width="32" height="11" rx="5.5" transform="rotate(-15 74 75.5)" fill="${c}" opacity="0.9"/>` +
             `<rect x="38" y="84" width="24" height="8" rx="4" fill="${c}" opacity="0.76"/>`;
    case 'cmpstd-mirrored-marks':
      return `<g fill="${c}" opacity="0.88">` +
             `<polygon points="12,18 31,12 39,22 20,29"/>` +
             `<polygon points="88,18 69,12 61,22 80,29"/>` +
             `<polygon points="10,46 29,38 38,50 29,62 10,54"/>` +
             `<polygon points="90,46 71,38 62,50 71,62 90,54"/>` +
             `<polygon points="18,77 37,69 43,82 27,91"/>` +
             `<polygon points="82,77 63,69 57,82 73,91"/>` +
             `</g>` +
             `<path d="M43,16 V34 M57,16 V34 M42,68 V88 M58,68 V88" fill="none" stroke="${c}" stroke-width="3.5" opacity="0.82"/>`;

    // ── Shopping Mall Composition ──
    case 'cmpmall-shopping-bag-clusters': {
      let s = '';
      const bags = [[10,13,17,19],[37,9,15,17],[70,16,19,21],[18,47,18,20],[53,43,16,18],[76,67,17,20],[35,72,19,19]];
      for (const [x,y,w,h] of bags) {
        s += `<path d="M${x},${y+6} H${x+w} L${x+w-1},${y+h} H${x+1} Z" fill="${c}" opacity="0.86"/>` +
             `<path d="M${x+w*0.3},${y+7} C${x+w*0.3},${y} ${x+w*0.7},${y} ${x+w*0.7},${y+7}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" opacity="0.92"/>`;
      }
      return s;
    }
    case 'cmpmall-directional-arrows':
      return `<path d="M8,18 H35 L35,11 L49,23 L35,35 L35,28 H8 Z" fill="${c}" opacity="0.9"/>` +
             `<path d="M61,9 H91 V20 H61 L61,27 L48,14 L61,2 Z" fill="${c}" opacity="0.82"/>` +
             `<path d="M13,45 H42 V38 L56,50 L42,62 V55 H13 Z" fill="${c}" opacity="0.86"/>` +
             `<path d="M67,36 H92 V46 H67 V53 L54,41 L67,29 Z" fill="${c}" opacity="0.92"/>` +
             `<path d="M7,74 H31 V67 L45,79 L31,91 V84 H7 Z" fill="${c}" opacity="0.82"/>` +
             `<path d="M62,66 H91 V77 H62 V84 L49,72 L62,59 Z" fill="${c}" opacity="0.88"/>`;
    case 'cmpmall-storefront-tabs':
      return `<rect x="7" y="10" width="31" height="12" rx="3" fill="${c}" opacity="0.88"/>` +
             `<rect x="51" y="8" width="41" height="14" rx="3" fill="${c}" opacity="0.8"/>` +
             `<rect x="18" y="34" width="36" height="13" rx="3" fill="${c}" opacity="0.92"/>` +
             `<rect x="64" y="38" width="29" height="12" rx="3" fill="${c}" opacity="0.84"/>` +
             `<rect x="6" y="60" width="39" height="14" rx="3" fill="${c}" opacity="0.82"/>` +
             `<rect x="53" y="61" width="34" height="13" rx="3" fill="${c}" opacity="0.9"/>` +
             `<rect x="27" y="82" width="46" height="11" rx="3" fill="${c}" opacity="0.86"/>` +
             `<path d="M14,22 V27 M59,22 V28 M27,47 V53 M71,50 V56 M15,74 V80 M61,74 V80 M36,82 V76" fill="none" stroke="${c}" stroke-width="3" opacity="0.78"/>`;
    case 'cmpmall-food-court-arrangements': {
      let s = '';
      const trays = [[8,10,24,16],[40,8,22,17],[69,16,23,16],[15,43,25,18],[54,40,25,17],[8,72,23,17],[39,69,24,19],[70,70,22,17]];
      for (const [x,y,w,h] of trays) {
        s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="${c}" stroke-width="3" opacity="0.88"/>` +
             `<circle cx="${x+w*0.34}" cy="${y+h*0.5}" r="${Math.min(w,h)*0.2}" fill="${c}" opacity="0.9"/>` +
             `<circle cx="${x+w*0.7}" cy="${y+h*0.5}" r="${Math.min(w,h)*0.13}" fill="${c}" opacity="0.82"/>`;
      }
      return s;
    }

    // ── Singapore Composition motifs ──
    case 'sgp-supertree-clusters':
      return `<g fill="${c}" stroke="${c}" opacity="0.88">` +
             `<path d="M16,29 V14 M9,18 Q16,8 23,18 M11,22 Q16,14 21,22" stroke-width="3" fill="none"/>` +
             `<path d="M48,43 V22 M39,28 Q48,14 57,28 M42,34 Q48,22 54,34" stroke-width="3.5" fill="none"/>` +
             `<path d="M80,25 V10 M73,14 Q80,5 87,14 M75,19 Q80,11 85,19" stroke-width="3" fill="none"/>` +
             `<path d="M24,79 V58 M15,65 Q24,50 33,65 M18,71 Q24,59 30,71" stroke-width="3.5" fill="none"/>` +
             `<path d="M68,84 V61 M58,68 Q68,51 78,68 M61,75 Q68,62 75,75" stroke-width="3.5" fill="none"/>` +
             `</g>`;
    case 'sgp-merlion-jets':
      return `<path d="M9,21 C24,8 37,8 48,20 M9,29 C26,16 40,16 52,28 M47,51 C62,38 77,39 91,51 M43,59 C61,46 77,47 92,60 M8,78 C24,65 37,65 50,77 M51,85 C66,72 80,73 92,84" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="0.86"/>`;
    case 'sgp-orchid-trails':
      return `<g fill="${c}" opacity="0.86">` +
             `<ellipse cx="17" cy="18" rx="7" ry="3" transform="rotate(-25 17 18)"/><ellipse cx="25" cy="25" rx="7" ry="3" transform="rotate(45 25 25)"/>` +
             `<ellipse cx="54" cy="14" rx="7" ry="3" transform="rotate(20 54 14)"/><ellipse cx="62" cy="22" rx="7" ry="3" transform="rotate(-45 62 22)"/>` +
             `<ellipse cx="79" cy="46" rx="8" ry="3" transform="rotate(-20 79 46)"/><ellipse cx="70" cy="53" rx="7" ry="3" transform="rotate(45 70 53)"/>` +
             `<ellipse cx="24" cy="60" rx="8" ry="3" transform="rotate(25 24 60)"/><ellipse cx="32" cy="68" rx="7" ry="3" transform="rotate(-45 32 68)"/>` +
             `<ellipse cx="55" cy="82" rx="8" ry="3" transform="rotate(-15 55 82)"/><ellipse cx="66" cy="77" rx="7" ry="3" transform="rotate(40 66 77)"/>` +
             `</g>`;
    case 'sgp-ship-lanes':
      return `<g fill="${c}" stroke="${c}" opacity="0.88">` +
             `<path d="M8,17 H35 L30,26 H13 Z M18,12 V17" stroke-width="2"/>` +
             `<path d="M56,12 H90 L84,22 H62 Z M72,7 V12" stroke-width="2"/>` +
             `<path d="M27,40 H61 L55,50 H33 Z M43,34 V40" stroke-width="2"/>` +
             `<path d="M64,58 H93 L88,68 H69 Z M79,52 V58" stroke-width="2"/>` +
             `<path d="M8,72 H40 L34,83 H14 Z M24,66 V72" stroke-width="2"/>` +
             `<path d="M44,82 H73 L68,92 H50 Z M59,76 V82" stroke-width="2"/>` +
             `</g>`;

    // ── Mexico City Composition motifs ──
    case 'mxc-metro-diamonds':
      return `<g fill="none" stroke="${c}" stroke-width="4" opacity="0.9">` +
             `<path d="M17,9 L27,19 L17,29 L7,19 Z"/><path d="M51,7 L62,18 L51,29 L40,18 Z"/>` +
             `<path d="M83,16 L93,26 L83,36 L73,26 Z"/><path d="M29,39 L40,50 L29,61 L18,50 Z"/>` +
             `<path d="M68,43 L80,55 L68,67 L56,55 Z"/><path d="M14,69 L25,80 L14,91 L3,80 Z"/>` +
             `<path d="M47,70 L58,81 L47,92 L36,81 Z"/><path d="M82,68 L93,79 L82,90 L71,79 Z"/>` +
             `</g>`;
    case 'mxc-trajinera-flags':
      return `<g fill="${c}" stroke="${c}" opacity="0.88">` +
             `<path d="M10,9 V32 M10,10 L29,16 L10,22 Z" stroke-width="2.5"/>` +
             `<path d="M43,6 V31 M43,8 L62,14 L43,21 Z" stroke-width="2.5"/>` +
             `<path d="M74,15 V40 M74,16 L93,22 L74,29 Z" stroke-width="2.5"/>` +
             `<path d="M22,43 V69 M22,45 L41,51 L22,58 Z" stroke-width="2.5"/>` +
             `<path d="M59,43 V69 M59,45 L78,51 L59,58 Z" stroke-width="2.5"/>` +
             `<path d="M9,70 V94 M9,72 L28,78 L9,85 Z" stroke-width="2.5"/>` +
             `<path d="M45,68 V93 M45,70 L64,76 L45,83 Z" stroke-width="2.5"/>` +
             `<path d="M77,68 V93 M77,70 L96,76 L77,83 Z" stroke-width="2.5"/>` +
             `</g>`;
    case 'mxc-cactus-clusters':
      return `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="0.88">` +
             `<path d="M15,31 V12 M15,22 H9 V16 M15,26 H22 V19"/>` +
             `<path d="M48,40 V15 M48,25 H40 V18 M48,31 H57 V22"/>` +
             `<path d="M82,31 V10 M82,19 H75 V14 M82,25 H90 V17"/>` +
             `<path d="M27,84 V57 M27,68 H18 V61 M27,75 H36 V65"/>` +
             `<path d="M66,90 V60 M66,73 H57 V65 M66,80 H76 V70"/>` +
             `</g>`;
    case 'mxc-sunbursts':
      return `<g fill="${c}" stroke="${c}" stroke-width="2.5" opacity="0.88">` +
             `<path d="M15,16 H31 M23,8 V24 M17,10 L29,22 M29,10 L17,22"/><circle cx="23" cy="16" r="4"/>` +
             `<path d="M57,20 H75 M66,11 V29 M60,14 L72,26 M72,14 L60,26"/><circle cx="66" cy="20" r="4"/>` +
             `<path d="M26,48 H44 M35,39 V57 M29,42 L41,54 M41,42 L29,54"/><circle cx="35" cy="48" r="4"/>` +
             `<path d="M70,54 H90 M80,44 V64 M73,47 L87,61 M87,47 L73,61"/><circle cx="80" cy="54" r="4"/>` +
             `<path d="M9,78 H27 M18,69 V87 M12,72 L24,84 M24,72 L12,84"/><circle cx="18" cy="78" r="4"/>` +
             `<path d="M47,81 H67 M57,71 V91 M50,74 L64,88 M64,74 L50,88"/><circle cx="57" cy="81" r="4"/>` +
             `</g>`;

    default:
      break;
  }

  let out = '';
  for (const [cx, cy] of CORNERS) {
    if (motifScale !== 1) {
      out += `<g transform="translate(${cx} ${cy}) scale(${motifScale}) translate(${-cx} ${-cy})">`;
    }
    switch (attr.accentShape) {
      // ── Azulejo ──
      case 'circles':
        out += `<circle cx="${cx}" cy="${cy}" r="7" fill="${c}"/>`; break;
      case 'diamonds':
        out += `<polygon points="${cx},${cy-6} ${cx+6},${cy} ${cx},${cy+6} ${cx-6},${cy}" fill="${c}"/>`; break;
      case 'squares':
        out += `<rect x="${cx-6}" y="${cy-6}" width="12" height="12" rx="2" fill="${c}"/>`; break;
      case 'triangles': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<polygon points="${cx},${cy} ${cx+dx*10},${cy} ${cx},${cy+dy*10}" fill="${c}"/>`; break;
      }
      case 'dots':
        out += `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}"/>`; break;
      // ── Celestial ──
      case 'tiny-stars': {
        const pts = [];
        for (let i = 0; i < 5; i++) {
          const a1 = (i * 72 - 90) * Math.PI / 180;
          const a2 = ((i * 72 + 36) - 90) * Math.PI / 180;
          pts.push(`${(cx + 5 * Math.cos(a1)).toFixed(1)},${(cy + 5 * Math.sin(a1)).toFixed(1)}`);
          pts.push(`${(cx + 2 * Math.cos(a2)).toFixed(1)},${(cy + 2 * Math.sin(a2)).toFixed(1)}`);
        }
        out += `<polygon points="${pts.join(' ')}" fill="${c}"/>`; break;
      }
      case 'sparks':
        out += `<line x1="${cx}" y1="${cy-6}" x2="${cx}" y2="${cy+6}" stroke="${c}" stroke-width="2"/>` +
               `<line x1="${cx-6}" y1="${cy}" x2="${cx+6}" y2="${cy}" stroke="${c}" stroke-width="2"/>` +
               `<line x1="${cx-4}" y1="${cy-4}" x2="${cx+4}" y2="${cy+4}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx+4}" y1="${cy-4}" x2="${cx-4}" y2="${cy+4}" stroke="${c}" stroke-width="1.5"/>`; break;
      case 'orbs':
        out += `<circle cx="${cx}" cy="${cy}" r="5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}" opacity="0.7"/>`; break;
      case 'carets': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx-4*dx},${cy-4} L${cx+4*dx},${cy} L${cx-4*dx},${cy+4}" fill="none" stroke="${c}" stroke-width="2"/>`; break;
      }
      case 'moons':
        out += `<path d="M${cx+4},${cy-5} A5,5 0 1,1 ${cx+4},${cy+5} A3.5,3.5 0 1,0 ${cx+4},${cy-5}" fill="${c}"/>`; break;
      // ── Garden ──
      case 'seeds':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="3" ry="5" fill="${c}" transform="rotate(${cx<50?-30:30},${cx},${cy})"/>`; break;
      case 'dewdrops':
        out += `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx-1}" cy="${cy-1}" r="2.5" fill="white" opacity="0.6"/>`; break;
      case 'buds':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="4" ry="6" fill="${c}" opacity="0.7"/>` +
               `<ellipse cx="${cx}" cy="${cy}" rx="6" ry="3" fill="${c}" opacity="0.6"/>`; break;
      case 'rosettes': {
        let petals = '';
        for (let i = 0; i < 4; i++) {
          petals += `<ellipse cx="${cx}" cy="${cy-4}" rx="2" ry="4" fill="${c}" opacity="0.6" transform="rotate(${i*90},${cx},${cy})"/>`;
        }
        out += petals + `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}"/>`; break;
      }
      case 'thorns': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<polygon points="${cx},${cy} ${cx+dx*8},${cy} ${cx},${cy+dy*8}" fill="${c}"/>`; break;
      }
      // ── Deco ──
      case 'rays':
        out += `<line x1="${cx}" y1="${cy-7}" x2="${cx}" y2="${cy+7}" stroke="${c}" stroke-width="2"/>` +
               `<line x1="${cx-7}" y1="${cy}" x2="${cx+7}" y2="${cy}" stroke="${c}" stroke-width="2"/>`; break;
      case 'studs':
        out += `<rect x="${cx-4}" y="${cy-4}" width="8" height="8" rx="1" fill="${c}"/>` +
               `<rect x="${cx-2}" y="${cy-2}" width="4" height="4" rx="0.5" fill="white" opacity="0.6"/>`; break;
      case 'arrows': {
        const dx = cx < 50 ? 1 : -1;
        out += `<polygon points="${cx-5*dx},${cy-4} ${cx+5*dx},${cy} ${cx-5*dx},${cy+4}" fill="${c}"/>`; break;
      }
      case 'wings': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx},${cy} Q${cx+dx*8},${cy-6} ${cx+dx*4},${cy-2}" fill="${c}" opacity="0.7"/>` +
               `<path d="M${cx},${cy} Q${cx+dx*8},${cy+6} ${cx+dx*4},${cy+2}" fill="${c}" opacity="0.7"/>`; break;
      }
      case 'bolts':
        out += `<polygon points="${cx-2},${cy-7} ${cx+3},${cy-1} ${cx},${cy-1} ${cx+2},${cy+7} ${cx-3},${cy+1} ${cx},${cy+1}" fill="${c}"/>`; break;
      // ── Mosaic ──
      case 'plus-signs':
        out += `<rect x="${cx-2}" y="${cy-6}" width="4" height="12" rx="1" fill="${c}"/>` +
               `<rect x="${cx-6}" y="${cy-2}" width="12" height="4" rx="1" fill="${c}"/>`; break;
      case 'arrowheads': {
        const dy = cy < 50 ? 1 : -1;
        out += `<polygon points="${cx},${cy-5*dy} ${cx+5},${cy+3*dy} ${cx-5},${cy+3*dy}" fill="${c}"/>`; break;
      }
      case 'wedges': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<polygon points="${cx},${cy} ${cx+dx*10},${cy} ${cx},${cy+dy*10}" fill="${c}" opacity="0.7"/>`; break;
      }
      case 'pips':
        out += `<circle cx="${cx}" cy="${cy}" r="5" fill="${c}"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.5" fill="white" opacity="0.6"/>`; break;
      case 'nails':
        out += `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}"/>` +
               `<rect x="${cx-1}" y="${cy}" width="2" height="8" fill="${c}" opacity="0.6"/>`; break;
      // ── Candy ──
      case 'mini-sprinkles':
        out += `<rect x="${cx-3}" y="${cy-1}" width="6" height="2" rx="1" fill="${c}" transform="rotate(${cx+cy},${cx},${cy})"/>`; break;
      case 'cherries':
        out += `<circle cx="${cx-2}" cy="${cy+2}" r="3" fill="${c}"/>` +
               `<circle cx="${cx+3}" cy="${cy+1}" r="3" fill="${c}"/>` +
               `<path d="M${cx-2},${cy-1} Q${cx},${cy-6} ${cx+3},${cy-2}" fill="none" stroke="${c}" stroke-width="1.5"/>`; break;
      case 'drops':
        out += `<path d="M${cx},${cy-5} Q${cx+4},${cy} ${cx},${cy+5} Q${cx-4},${cy} ${cx},${cy-5}" fill="${c}"/>`; break;
      case 'gumballs':
        out += `<circle cx="${cx}" cy="${cy}" r="6" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx-2}" cy="${cy-2}" r="2.5" fill="white" opacity="0.6"/>`; break;
      case 'mini-hearts':
        out += `<path d="M${cx},${cy+4} L${cx-5},${cy-1} A3.5,3.5 0 0,1 ${cx},${cy-3} A3.5,3.5 0 0,1 ${cx+5},${cy-1} Z" fill="${c}"/>`; break;
      // ── Noir ──
      case 'crosshairs':
        out += `<line x1="${cx}" y1="${cy-7}" x2="${cx}" y2="${cy+7}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx-7}" y1="${cy}" x2="${cx+7}" y2="${cy}" stroke="${c}" stroke-width="1.5"/>` +
               `<circle cx="${cx}" cy="${cy}" r="4" fill="none" stroke="${c}" stroke-width="1.5"/>`; break;
      case 'slashes': {
        const dx = cx < 50 ? 1 : -1;
        out += `<line x1="${cx-4}" y1="${cy+5}" x2="${cx+4}" y2="${cy-5}" stroke="${c}" stroke-width="2"/>` +
               `<line x1="${cx-4+3*dx}" y1="${cy+5}" x2="${cx+4+3*dx}" y2="${cy-5}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      }
      case 'corners': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<path d="M${cx-6*dx},${cy} L${cx},${cy} L${cx},${cy+6*dy}" fill="none" stroke="${c}" stroke-width="2.5"/>`; break;
      }
      case 'pins':
        out += `<circle cx="${cx}" cy="${cy-2}" r="3" fill="${c}"/>` +
               `<line x1="${cx}" y1="${cy+1}" x2="${cx}" y2="${cy+7}" stroke="${c}" stroke-width="1.5"/>`; break;
      case 'xs':
        out += `<line x1="${cx-4}" y1="${cy-4}" x2="${cx+4}" y2="${cy+4}" stroke="${c}" stroke-width="2"/>` +
               `<line x1="${cx+4}" y1="${cy-4}" x2="${cx-4}" y2="${cy+4}" stroke="${c}" stroke-width="2"/>`; break;
      // ── Sepia ──
      case 'filigree': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx},${cy-5} Q${cx+6*dx},${cy} ${cx},${cy+5}" fill="none" stroke="${c}" stroke-width="1.5"/>` +
               `<path d="M${cx},${cy-3} Q${cx+4*dx},${cy} ${cx},${cy+3}" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      }
      case 'rivets':
        out += `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.5" fill="white" opacity="0.6"/>`; break;
      case 'scrolls': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx-4*dx},${cy} Q${cx},${cy-6} ${cx+4*dx},${cy} Q${cx},${cy+4} ${cx-4*dx},${cy}" fill="none" stroke="${c}" stroke-width="1.5"/>`; break;
      }
      case 'stamps':
        out += `<rect x="${cx-5}" y="${cy-5}" width="10" height="10" rx="1" fill="none" stroke="${c}" stroke-width="1.5"/>` +
               `<rect x="${cx-3}" y="${cy-3}" width="6" height="6" rx="0.5" fill="${c}" opacity="0.6"/>`; break;
      case 'ink-dots':
        out += `<circle cx="${cx-2}" cy="${cy-2}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+2}" cy="${cy+2}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+3}" cy="${cy-1}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      // ── Neon ──
      case 'glitch-dots':
        out += `<rect x="${cx-4}" y="${cy-3}" width="4" height="2" fill="${c}" opacity="0.8"/>` +
               `<rect x="${cx}" y="${cy}" width="4" height="2" fill="${c}" opacity="0.6"/>` +
               `<rect x="${cx-2}" y="${cy+3}" width="4" height="2" fill="${c}" opacity="0.6"/>`; break;
      case 'brackets': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx+4*dx},${cy-6} L${cx-4*dx},${cy-6} L${cx-4*dx},${cy-2}" fill="none" stroke="${c}" stroke-width="2"/>` +
               `<path d="M${cx+4*dx},${cy+6} L${cx-4*dx},${cy+6} L${cx-4*dx},${cy+2}" fill="none" stroke="${c}" stroke-width="2"/>`; break;
      }
      case 'pixels':
        out += `<rect x="${cx-4}" y="${cy-4}" width="3" height="3" fill="${c}"/>` +
               `<rect x="${cx+1}" y="${cy-4}" width="3" height="3" fill="${c}" opacity="0.7"/>` +
               `<rect x="${cx-4}" y="${cy+1}" width="3" height="3" fill="${c}" opacity="0.7"/>` +
               `<rect x="${cx+1}" y="${cy+1}" width="3" height="3" fill="${c}" opacity="0.6"/>`; break;
      case 'signal-bars':
        out += `<rect x="${cx-4}" y="${cy+2}" width="2" height="4" fill="${c}" opacity="0.6"/>` +
               `<rect x="${cx-1}" y="${cy-1}" width="2" height="7" fill="${c}" opacity="0.7"/>` +
               `<rect x="${cx+2}" y="${cy-4}" width="2" height="10" fill="${c}"/>`; break;
      case 'power-icons':
        out += `<circle cx="${cx}" cy="${cy+1}" r="5" fill="none" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx}" y1="${cy-5}" x2="${cx}" y2="${cy+1}" stroke="${c}" stroke-width="2"/>`; break;
      // ── Tropical ──
      case 'coconuts':
        out += `<circle cx="${cx-3}" cy="${cy}" r="3" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+3}" cy="${cy}" r="3" fill="${c}" opacity="0.7"/>`; break;
      case 'fish':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="5" ry="3" fill="${c}"/>` +
               `<polygon points="${cx+5},${cy} ${cx+8},${cy-3} ${cx+8},${cy+3}" fill="${c}" opacity="0.7"/>`; break;
      case 'waves-mini':
        out += `<path d="M${cx-6},${cy-2} Q${cx-3},${cy-5} ${cx},${cy-2} Q${cx+3},${cy+1} ${cx+6},${cy-2}" fill="none" stroke="${c}" stroke-width="1.5"/>` +
               `<path d="M${cx-6},${cy+3} Q${cx-3},${cy} ${cx},${cy+3} Q${cx+3},${cy+6} ${cx+6},${cy+3}" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      case 'shells':
        out += `<path d="M${cx+4},${cy} A4,4 0 1,1 ${cx},${cy-4}" fill="none" stroke="${c}" stroke-width="1.5"/>` +
               `<path d="M${cx+2},${cy} A2,2 0 1,1 ${cx},${cy-2}" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      case 'sun-rays':
        out += `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}"/>` +
               `<line x1="${cx}" y1="${cy-6}" x2="${cx}" y2="${cy-4}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx+6}" y1="${cy}" x2="${cx+4}" y2="${cy}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx}" y1="${cy+6}" x2="${cx}" y2="${cy+4}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx-6}" y1="${cy}" x2="${cx-4}" y2="${cy}" stroke="${c}" stroke-width="1.5"/>`; break;

      // ── Indian ──
      case 'bindis':
        out += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${c}"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.5" fill="white" opacity="0.6"/>`; break;
      case 'bells':
        out += `<path d="M${cx-3},${cy-4} Q${cx},${cy-7} ${cx+3},${cy-4} L${cx+4},${cy+2} Q${cx},${cy+5} ${cx-4},${cy+2}Z" fill="${c}" opacity="0.8"/>` +
               `<circle cx="${cx}" cy="${cy+4}" r="2.5" fill="${c}"/>`; break;
      case 'bangles':
        out += `<circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="${c}" stroke-width="2" opacity="0.7"/>` +
               `<circle cx="${cx}" cy="${cy}" r="3" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      case 'om-dots': {
        const dd = 3;
        out += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}"/>` +
               `<circle cx="${cx-dd}" cy="${cy-dd}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+dd}" cy="${cy-dd}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx-dd}" cy="${cy+dd}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+dd}" cy="${cy+dd}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      }
      case 'marigolds': {
        let p = '';
        for (let i = 0; i < 6; i++) {
          const a = i * 60 * Math.PI / 180;
          p += `<circle cx="${(cx + 4*Math.cos(a)).toFixed(1)}" cy="${(cy + 4*Math.sin(a)).toFixed(1)}" r="2.5" fill="${c}" opacity="0.6"/>`;
        }
        out += p + `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}"/>`; break;
      }

      // ── Bollywood ──
      case 'music-notes':
        out += `<circle cx="${cx-2}" cy="${cy+2}" r="2.5" fill="${c}"/>` +
               `<line x1="${cx}" y1="${cy+2}" x2="${cx}" y2="${cy-6}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx}" y1="${cy-6}" x2="${cx+4}" y2="${cy-5}" stroke="${c}" stroke-width="1.5"/>`; break;
      case 'sparkles':
        out += `<polygon points="${cx},${cy-6} ${cx+1.5},${cy-1.5} ${cx+6},${cy} ${cx+1.5},${cy+1.5} ${cx},${cy+6} ${cx-1.5},${cy+1.5} ${cx-6},${cy} ${cx-1.5},${cy-1.5}" fill="${c}" opacity="0.8"/>`; break;
      case 'cameras':
        out += `<rect x="${cx-5}" y="${cy-3}" width="10" height="7" rx="1" fill="${c}" opacity="0.8"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.5" fill="white" opacity="0.6"/>` +
               `<rect x="${cx-2}" y="${cy-5}" width="4" height="2" rx="0.5" fill="${c}" opacity="0.6"/>`; break;
      case 'roses':
        out += `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx-2}" cy="${cy-1}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+2}" cy="${cy+1}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      case 'masala-stars': {
        const sp = [];
        for (let i = 0; i < 5; i++) {
          const a1 = (i * 72 - 90) * Math.PI / 180;
          const a2 = ((i * 72 + 36) - 90) * Math.PI / 180;
          sp.push(`${(cx + 6*Math.cos(a1)).toFixed(1)},${(cy + 6*Math.sin(a1)).toFixed(1)}`);
          sp.push(`${(cx + 3*Math.cos(a2)).toFixed(1)},${(cy + 3*Math.sin(a2)).toFixed(1)}`);
        }
        out += `<polygon points="${sp.join(' ')}" fill="${c}" opacity="0.8"/>`; break;
      }

      // ── Arithmetic ──
      case 'equal-signs':
        out += `<line x1="${cx-4}" y1="${cy-2}" x2="${cx+4}" y2="${cy-2}" stroke="${c}" stroke-width="2"/>` +
               `<line x1="${cx-4}" y1="${cy+2}" x2="${cx+4}" y2="${cy+2}" stroke="${c}" stroke-width="2"/>`; break;
      case 'percent':
        out += `<circle cx="${cx-3}" cy="${cy-3}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+3}" cy="${cy+3}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx+4}" y1="${cy-4}" x2="${cx-4}" y2="${cy+4}" stroke="${c}" stroke-width="1.5"/>`; break;
      case 'tally-marks':
        out += `<line x1="${cx-5}" y1="${cy-5}" x2="${cx-5}" y2="${cy+5}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx-2}" y1="${cy-5}" x2="${cx-2}" y2="${cy+5}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx+1}" y1="${cy-5}" x2="${cx+1}" y2="${cy+5}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx+4}" y1="${cy-5}" x2="${cx+4}" y2="${cy+5}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx-6}" y1="${cy+3}" x2="${cx+5}" y2="${cy-5}" stroke="${c}" stroke-width="1.5" opacity="0.8"/>`; break;
      case 'decimal-dots':
        out += `<circle cx="${cx-3}" cy="${cy}" r="2.5" fill="${c}"/>` +
               `<circle cx="${cx+3}" cy="${cy}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      case 'hash-marks':
        out += `<line x1="${cx-2}" y1="${cy-5}" x2="${cx-2}" y2="${cy+5}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx+2}" y1="${cy-5}" x2="${cx+2}" y2="${cy+5}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx-5}" y1="${cy-2}" x2="${cx+5}" y2="${cy-2}" stroke="${c}" stroke-width="1.5"/>` +
               `<line x1="${cx-5}" y1="${cy+2}" x2="${cx+5}" y2="${cy+2}" stroke="${c}" stroke-width="1.5"/>`; break;

      // ── Sky ──
      case 'tiny-birds': {
        const d = cy < 50 ? 1 : -1;
        out += `<path d="M${cx-4},${cy} Q${cx-2},${cy-3*d} ${cx},${cy}" fill="none" stroke="${c}" stroke-width="1.5"/>` +
               `<path d="M${cx},${cy} Q${cx+2},${cy-3*d} ${cx+4},${cy}" fill="none" stroke="${c}" stroke-width="1.5"/>`; break;
      }
      case 'butterflies': {
        const angle = (cx < 50 ? 0 : 1) + (cy < 50 ? 0 : 2);
        out += `<ellipse cx="${cx-3}" cy="${cy-2}" rx="3" ry="4" fill="${c}" opacity="0.6" transform="rotate(${angle*90+15},${cx},${cy})"/>` +
               `<ellipse cx="${cx+3}" cy="${cy-2}" rx="3" ry="4" fill="${c}" opacity="0.6" transform="rotate(${angle*90-15},${cx},${cy})"/>` +
               `<line x1="${cx}" y1="${cy-2}" x2="${cx}" y2="${cy+3}" stroke="${c}" stroke-width="1.5"/>`; break;
      }
      case 'raindrops':
        out += `<path d="M${cx},${cy-4} Q${cx+2.5},${cy} ${cx},${cy+4} Q${cx-2.5},${cy} ${cx},${cy-4}" fill="${c}" opacity="0.6"/>`; break;
      case 'drifting-leaves':
        out += `<path d="M${cx-4},${cy} Q${cx},${cy-5} ${cx+4},${cy} Q${cx},${cy+2} ${cx-4},${cy}" fill="${c}" opacity="0.6"/>` +
               `<line x1="${cx-3}" y1="${cy}" x2="${cx+3}" y2="${cy}" stroke="#fff" stroke-width="1.5" opacity="0.6"/>`; break;
      case 'contrails':
        out += `<line x1="${cx-5}" y1="${cy-2}" x2="${cx+5}" y2="${cy+2}" stroke="${c}" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>` +
               `<line x1="${cx-4}" y1="${cy+1}" x2="${cx+4}" y2="${cy+3}" stroke="${c}" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>`; break;
      // ── Street Food ──
      case 'sesame-seeds':
        out += `<ellipse cx="${cx-3}" cy="${cy-3}" rx="3" ry="1.5" transform="rotate(30,${cx-3},${cy-3})" fill="${c}" opacity="0.8"/>` +
               `<ellipse cx="${cx+4}" cy="${cy+3}" rx="3" ry="1.5" transform="rotate(-20,${cx+4},${cy+3})" fill="${c}" opacity="0.75"/>` +
               `<ellipse cx="${cx}" cy="${cy+5}" rx="2.5" ry="1.2" transform="rotate(50,${cx},${cy+5})" fill="${c}" opacity="0.7"/>`; break;
      case 'chili-flakes':
        out += `<path d="M${cx-4},${cy} Q${cx},${cy-4} ${cx+4},${cy}" fill="none" stroke="${c}" stroke-width="2" opacity="0.8"/>` +
               `<circle cx="${cx+2}" cy="${cy+3}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx-3}" cy="${cy+2}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      case 'crumbs':
        out += `<circle cx="${cx-2}" cy="${cy-1}" r="2.5" fill="${c}" opacity="0.8"/>` +
               `<circle cx="${cx+3}" cy="${cy+2}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+1}" cy="${cy-3}" r="2.5" fill="${c}" opacity="0.65"/>` +
               `<circle cx="${cx-3}" cy="${cy+3}" r="2.5" fill="${c}" opacity="0.7"/>`; break;
      case 'steam-wisps':
        out += `<path d="M${cx},${cy+3} Q${cx-3},${cy} ${cx},${cy-3} Q${cx+3},${cy-6} ${cx},${cy-8}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>` +
               `<path d="M${cx+3},${cy+2} Q${cx+5},${cy-1} ${cx+3},${cy-4}" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>`; break;
      case 'sauce-dots':
        out += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx-3}" cy="${cy+3}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+3}" cy="${cy-2}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      // ── Arctic ──
      case 'ice-shards':
        out += `<polygon points="${cx},${cy-5} ${cx+2},${cy} ${cx-1},${cy+4} ${cx-3},${cy-1}" fill="${c}" opacity="0.6"/>` +
               `<polygon points="${cx+2},${cy-2} ${cx+5},${cy+1} ${cx+1},${cy+3}" fill="${c}" opacity="0.6"/>`; break;
      case 'snowflakes-tiny': {
        for (let a = 0; a < 6; a++) {
          const ang = a * 60 * Math.PI / 180;
          out += `<line x1="${cx}" y1="${cy}" x2="${cx + 4 * Math.cos(ang)}" y2="${cy + 4 * Math.sin(ang)}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`;
        }
        break;
      }
      case 'frost-dots':
        out += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx-3}" cy="${cy-2}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+3}" cy="${cy+2}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+1}" cy="${cy-4}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      case 'icicle-drops':
        out += `<polygon points="${cx},${cy+5} ${cx-2},${cy-2} ${cx+2},${cy-2}" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx}" cy="${cy-3}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      case 'wind-swirls':
        out += `<path d="M${cx-4},${cy} Q${cx},${cy-4} ${cx+4},${cy} Q${cx},${cy+3} ${cx-2},${cy+1}" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>` +
               `<path d="M${cx+1},${cy-2} Q${cx+4},${cy-5} ${cx+5},${cy-1}" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>`; break;

      // ── Apps ──
      case 'app-dot':
        out += `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.5" fill="#fff" opacity="0.2"/>`; break;
      case 'signal-bars-corner':
        out += `<rect x="${cx-4}" y="${cy+1}" width="2" height="3" fill="${c}" opacity="0.6"/>` +
               `<rect x="${cx-1}" y="${cy-1}" width="2" height="5" fill="${c}" opacity="0.7"/>` +
               `<rect x="${cx+2}" y="${cy-3}" width="2" height="7" fill="${c}" opacity="0.7"/>`; break;
      case 'toggle-switch':
        out += `<rect x="${cx-5}" y="${cy-2.5}" width="10" height="5" rx="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+2}" cy="${cy}" r="2.5" fill="#fff" opacity="0.3"/>`; break;
      case 'pin-badge':
        out += `<circle cx="${cx}" cy="${cy-1}" r="3.5" fill="${c}" opacity="0.7"/>` +
               `<polygon points="${cx},${cy+2.5} ${cx-1.5},${cy+5.5} ${cx+1.5},${cy+5.5}" fill="${c}" opacity="0.6"/>`; break;

      // ── Laundry ──
      case 'buttons':
        out += `<circle cx="${cx}" cy="${cy}" r="4" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.7"/>` +
               `<circle cx="${cx-1}" cy="${cy-1}" r="0.8" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+1}" cy="${cy-1}" r="0.8" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx-1}" cy="${cy+1}" r="0.8" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+1}" cy="${cy+1}" r="0.8" fill="${c}" opacity="0.7"/>`; break;
      case 'safety-pins':
        out += `<path d="M${cx-4},${cy-2} L${cx+3},${cy-2} Q${cx+5},${cy} ${cx+3},${cy+2} L${cx-2},${cy+2}" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.7"/>` +
               `<circle cx="${cx-4}" cy="${cy-2}" r="1.5" fill="${c}" opacity="0.6"/>`; break;
      case 'lint-balls':
        out += `<circle cx="${cx-2}" cy="${cy-1}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+2}" cy="${cy+1}" r="2.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx+1}" cy="${cy-3}" r="2.5" fill="${c}" opacity="0.6"/>`; break;
      case 'thread-spools':
        out += `<rect x="${cx-3}" y="${cy-4}" width="6" height="8" rx="1" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx-4}" y1="${cy-4}" x2="${cx+4}" y2="${cy-4}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>` +
               `<line x1="${cx-4}" y1="${cy+4}" x2="${cx+4}" y2="${cy+4}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;

      // ── Jeweler ──
      case 'gem-studs':
        out += `<polygon points="${cx},${cy-4} ${cx+3.5},${cy} ${cx},${cy+4} ${cx-3.5},${cy}" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx}" y1="${cy-4}" x2="${cx}" y2="${cy+4}" stroke="#fff" stroke-width="0.5" opacity="0.2"/>`; break;
      case 'clasp-hooks':
        out += `<path d="M${cx-3},${cy-3} Q${cx+3},${cy-3} ${cx+3},${cy+1} Q${cx+3},${cy+4} ${cx},${cy+4}" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.7"/>` +
               `<circle cx="${cx-3}" cy="${cy-3}" r="1.5" fill="${c}" opacity="0.6"/>`; break;
      case 'sparkle-dots':
        out += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx}" y1="${cy-5}" x2="${cx}" y2="${cy+5}" stroke="${c}" stroke-width="1" opacity="0.4"/>` +
               `<line x1="${cx-5}" y1="${cy}" x2="${cx+5}" y2="${cy}" stroke="${c}" stroke-width="1" opacity="0.4"/>`; break;
      case 'tiny-gems':
        out += `<polygon points="${cx},${cy-3} ${cx+3},${cy} ${cx},${cy+3} ${cx-3},${cy}" fill="${c}" opacity="0.7"/>` +
               `<polygon points="${cx},${cy-3} ${cx+3},${cy} ${cx-3},${cy}" fill="#fff" opacity="0.15"/>`; break;

      // ── Royal Court ──
      case 'fleur-marks':
        out += `<path d="M${cx},${cy-5} Q${cx+3},${cy-2} ${cx},${cy+1} Q${cx-3},${cy-2} ${cx},${cy-5}Z" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx}" y1="${cy+1}" x2="${cx}" y2="${cy+5}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      case 'royal-orbs':
        out += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx-4}" y1="${cy}" x2="${cx+4}" y2="${cy}" stroke="${c}" stroke-width="1.5" opacity="0.5"/>` +
               `<path d="M${cx},${cy-3.5} Q${cx+2},${cy} ${cx},${cy+3.5}" fill="none" stroke="#fff" stroke-width="0.7" opacity="0.25"/>`; break;
      case 'crown-jewels':
        out += `<polygon points="${cx},${cy-4} ${cx+3},${cy+1} ${cx+1},${cy+4} ${cx-1},${cy+4} ${cx-3},${cy+1}" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx}" cy="${cy}" r="1.5" fill="#fff" opacity="0.2"/>`; break;
      case 'crest-corners': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<path d="M${cx},${cy} L${cx + dx * 6},${cy} L${cx + dx * 6},${cy + dy * 2} L${cx + dx * 2},${cy + dy * 2} L${cx + dx * 2},${cy + dy * 6} L${cx},${cy + dy * 6} Z" fill="${c}" opacity="0.7"/>`; break;
      }

      // ── Origami ──
      case 'crease-marks': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<line x1="${cx}" y1="${cy}" x2="${cx + dx*5}" y2="${cy + dy*5}" stroke="${c}" stroke-width="1.5" opacity="0.7"/>` +
               `<line x1="${cx + dx*2}" y1="${cy}" x2="${cx}" y2="${cy + dy*2}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      }
      case 'paper-corners': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<polygon points="${cx},${cy} ${cx + dx*6},${cy} ${cx},${cy + dy*6}" fill="${c}" opacity="0.7"/>`; break;
      }
      case 'fold-tabs': {
        const dx = cx < 50 ? 1 : -1;
        const dy = cy < 50 ? 1 : -1;
        out += `<rect x="${cx - 3}" y="${cy - 3}" width="6" height="6" fill="${c}" opacity="0.65" transform="rotate(45,${cx},${cy})"/>`; break;
      }
      case 'origami-stars':
        out += `<polygon points="${cx},${cy-4} ${cx+1.5},${cy-1.5} ${cx+4},${cy-1} ${cx+2},${cy+1.5} ${cx+2.5},${cy+4} ${cx},${cy+2.5} ${cx-2.5},${cy+4} ${cx-2},${cy+1.5} ${cx-4},${cy-1} ${cx-1.5},${cy-1.5}" fill="${c}" opacity="0.7"/>`; break;

      // ── Apothecary ──
      case 'herb-sprigs': {
        const dy = cy < 50 ? 1 : -1;
        out += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy + dy*6}" stroke="${c}" stroke-width="1.5" opacity="0.7"/>` +
               `<circle cx="${cx - 2}" cy="${cy + dy*2}" r="1.5" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx + 2}" cy="${cy + dy*4}" r="1.5" fill="${c}" opacity="0.6"/>`; break;
      }
      case 'droplets':
        out += `<path d="M${cx},${cy-4} Q${cx+3},${cy} ${cx},${cy+4} Q${cx-3},${cy} ${cx},${cy-4}Z" fill="${c}" opacity="0.7"/>`; break;
      case 'crystal-shards': {
        const dx = cx < 50 ? 1 : -1;
        out += `<polygon points="${cx},${cy-5} ${cx + dx*3},${cy} ${cx},${cy+3}" fill="${c}" opacity="0.7"/>` +
               `<polygon points="${cx + dx*1},${cy-2} ${cx + dx*5},${cy+1} ${cx + dx*2},${cy+4}" fill="${c}" opacity="0.55"/>`; break;
      }
      case 'rune-marks':
        out += `<line x1="${cx-3}" y1="${cy-3}" x2="${cx+3}" y2="${cy+3}" stroke="${c}" stroke-width="2" opacity="0.7"/>` +
               `<line x1="${cx+3}" y1="${cy-3}" x2="${cx-3}" y2="${cy+3}" stroke="${c}" stroke-width="2" opacity="0.7"/>` +
               `<circle cx="${cx}" cy="${cy}" r="1.5" fill="${c}" opacity="0.6"/>`; break;

      // ── Circus ──
      case 'popcorn-kernels':
        out += `<circle cx="${cx-1}" cy="${cy-1}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+2}" cy="${cy+1}" r="2" fill="${c}" opacity="0.6"/>` +
               `<circle cx="${cx-2}" cy="${cy+2}" r="1.5" fill="${c}" opacity="0.5"/>`; break;
      case 'confetti-bits': {
        const rng = mulberry32(cx * 100 + cy);
        for (let i = 0; i < 3; i++) {
          const dx = (rng() - 0.5) * 8, dy = (rng() - 0.5) * 8;
          out += `<rect x="${cx + dx - 1}" y="${cy + dy - 1}" width="2.5" height="2.5" fill="${c}" opacity="0.7" transform="rotate(${rng()*60},${cx+dx},${cy+dy})"/>`;
        }
        break;
      }
      case 'star-badges':
        out += `<polygon points="${cx},${cy-4} ${cx+1.5},${cy-1.5} ${cx+4},${cy} ${cx+1.5},${cy+1.5} ${cx},${cy+4} ${cx-1.5},${cy+1.5} ${cx-4},${cy} ${cx-1.5},${cy-1.5}" fill="${c}" opacity="0.7"/>`; break;
      case 'balloon-dots':
        out += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx}" y1="${cy+3.5}" x2="${cx}" y2="${cy+6}" stroke="${c}" stroke-width="1" opacity="0.5"/>`; break;

      // ── Luau ──
      case 'plumeria-petals': {
        const a = Math.atan2(cy - 50, cx - 50);
        out += `<ellipse cx="${cx}" cy="${cy}" rx="5" ry="3" fill="${c}" opacity="0.7" transform="rotate(${a * 180 / Math.PI},${cx},${cy})"/>`; break;
      }
      case 'sea-shells': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx},${cy} Q${cx+dx*5},${cy-4} ${cx+dx*3},${cy+4} Q${cx+dx*1},${cy+2} ${cx},${cy}" fill="${c}" opacity="0.7"/>`; break;
      }
      case 'coconut-halves':
        out += `<path d="M${cx-4},${cy} A4,4 0 0,1 ${cx+4},${cy}" fill="${c}" opacity="0.7"/>` +
               `<line x1="${cx-4}" y1="${cy}" x2="${cx+4}" y2="${cy}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      case 'fish-hooks': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx},${cy-5} L${cx},${cy+2} Q${cx},${cy+5} ${cx+dx*3},${cy+5} Q${cx+dx*5},${cy+5} ${cx+dx*5},${cy+2}" fill="none" stroke="${c}" stroke-width="2" opacity="0.7" stroke-linecap="round"/>`; break;
      }

      // ── Skyline ──
      case 'skyline-windows':
        out += `<rect x="${cx-2}" y="${cy-2}" width="4" height="4" fill="${c}" opacity="0.72"/>`; break;
      case 'skyline-antenna':
        out += `<line x1="${cx}" y1="${cy+3}" x2="${cx}" y2="${cy-3}" stroke="${c}" stroke-width="1.5" opacity="0.7" stroke-linecap="round"/>` +
               `<circle cx="${cx}" cy="${cy-4.5}" r="2.5" fill="${c}" opacity="0.68"/>`; break;
      case 'skyline-lights':
        out += `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}" opacity="0.72"/>`; break;
      case 'skyline-vents':
        out += `<line x1="${cx-4}" y1="${cy-3}" x2="${cx+4}" y2="${cy-3}" stroke="${c}" stroke-width="1.5" opacity="0.66" stroke-linecap="round"/>` +
               `<line x1="${cx-4}" y1="${cy}" x2="${cx+4}" y2="${cy}" stroke="${c}" stroke-width="1.5" opacity="0.7" stroke-linecap="round"/>` +
               `<line x1="${cx-4}" y1="${cy+3}" x2="${cx+4}" y2="${cy+3}" stroke="${c}" stroke-width="1.5" opacity="0.66" stroke-linecap="round"/>`; break;

      // ── Dusk ──
      case 'dusk-litwindow':
        out += `<rect x="${cx-3}" y="${cy-3}" width="6" height="6" fill="${c}" opacity="0.72"/>` +
               `<rect x="${cx-1.5}" y="${cy-1.5}" width="3" height="3" fill="${c}" opacity="0.95"/>`; break;
      case 'dusk-lamppost':
        out += `<line x1="${cx}" y1="${cy+4}" x2="${cx}" y2="${cy-1}" stroke="${c}" stroke-width="1.5" opacity="0.7"/>` +
               `<circle cx="${cx}" cy="${cy-4}" r="2.5" fill="${c}" opacity="0.68"/>`; break;
      case 'dusk-stars':
        out += `<line x1="${cx}" y1="${cy-4}" x2="${cx}" y2="${cy+4}" stroke="${c}" stroke-width="1.5" opacity="0.7"/>` +
               `<line x1="${cx-4}" y1="${cy}" x2="${cx+4}" y2="${cy}" stroke="${c}" stroke-width="1.5" opacity="0.7"/>`; break;
      case 'dusk-sparks':
        out += `<line x1="${cx-3.5}" y1="${cy-3.5}" x2="${cx+3.5}" y2="${cy+3.5}" stroke="${c}" stroke-width="1.5" opacity="0.68"/>` +
               `<line x1="${cx+3.5}" y1="${cy-3.5}" x2="${cx-3.5}" y2="${cy+3.5}" stroke="${c}" stroke-width="1.5" opacity="0.68"/>`; break;

      // ── Medina ──
      case 'medina-lantern':
        out += `<polygon points="${cx},${cy-3.5} ${cx+3},${cy} ${cx},${cy+3.5} ${cx-3},${cy}" fill="${c}" opacity="0.72"/>` +
               `<line x1="${cx}" y1="${cy+3.5}" x2="${cx}" y2="${cy+6}" stroke="${c}" stroke-width="1.5" opacity="0.66"/>`; break;
      case 'medina-star':
        out += `<polygon points="${cx},${cy-4} ${cx+3.5},${cy+2} ${cx-3.5},${cy+2}" fill="${c}" opacity="0.68"/>` +
               `<polygon points="${cx},${cy+4} ${cx+3.5},${cy-2} ${cx-3.5},${cy-2}" fill="${c}" opacity="0.68"/>`; break;
      case 'medina-crescent':
        out += `<path d="M${cx+3},${cy-4} A5,5 0 1,1 ${cx+3},${cy+4} A3,3 0 1,0 ${cx+3},${cy-4}" fill="${c}" opacity="0.68"/>`; break;
      case 'medina-rosette':
        out += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.72"/>` +
               `<circle cx="${cx}" cy="${cy-5}" r="2.5" fill="${c}" opacity="0.64"/>` +
               `<circle cx="${cx+5}" cy="${cy}" r="2.5" fill="${c}" opacity="0.64"/>` +
               `<circle cx="${cx}" cy="${cy+5}" r="2.5" fill="${c}" opacity="0.64"/>` +
               `<circle cx="${cx-5}" cy="${cy}" r="2.5" fill="${c}" opacity="0.64"/>`; break;

      // ── Volt ──
      case 'volt-sparks':
        out += `<line x1="${cx}" y1="${cy-4}" x2="${cx}" y2="${cy+4}" stroke="${c}" stroke-width="1.5" opacity="0.72" stroke-linecap="round"/>` +
               `<line x1="${cx-4}" y1="${cy}" x2="${cx+4}" y2="${cy}" stroke="${c}" stroke-width="1.5" opacity="0.72" stroke-linecap="round"/>` +
               `<line x1="${cx-3}" y1="${cy-3}" x2="${cx+3}" y2="${cy+3}" stroke="${c}" stroke-width="1.2" opacity="0.66" stroke-linecap="round"/>` +
               `<line x1="${cx+3}" y1="${cy-3}" x2="${cx-3}" y2="${cy+3}" stroke="${c}" stroke-width="1.2" opacity="0.66" stroke-linecap="round"/>`; break;
      case 'volt-pixels':
        out += `<rect x="${cx-3}" y="${cy-3}" width="6" height="6" fill="${c}" opacity="0.72"/>`; break;
      case 'volt-pulses':
        out += `<path d="M${cx-5},${cy} L${cx-2},${cy} L${cx},${cy-3} L${cx+2},${cy+3} L${cx+5},${cy+3}" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.72" stroke-linecap="round" stroke-linejoin="round"/>`; break;
      case 'volt-nodes':
        out += `<polygon points="${cx},${cy-4} ${cx+4},${cy} ${cx},${cy+4} ${cx-4},${cy}" fill="${c}" opacity="0.72"/>`; break;

      // ── Glacier ──
      case 'glacier-flakes':
        out += `<line x1="${cx}" y1="${cy-4}" x2="${cx}" y2="${cy+4}" stroke="${c}" stroke-width="1.2" opacity="0.72" stroke-linecap="round"/>` +
               `<line x1="${cx-3.5}" y1="${cy-2}" x2="${cx+3.5}" y2="${cy+2}" stroke="${c}" stroke-width="1.2" opacity="0.72" stroke-linecap="round"/>` +
               `<line x1="${cx-3.5}" y1="${cy+2}" x2="${cx+3.5}" y2="${cy-2}" stroke="${c}" stroke-width="1.2" opacity="0.72" stroke-linecap="round"/>`; break;
      case 'glacier-chips':
        out += `<polygon points="${cx-4},${cy+3} ${cx+1},${cy-4} ${cx+4},${cy+2}" fill="${c}" opacity="0.72"/>`; break;
      case 'glacier-aurora':
        out += `<path d="M${cx-1},${cy+4} Q${cx+2},${cy+1} ${cx},${cy-2} Q${cx-2},${cy-4} ${cx+1},${cy-6}" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.68" stroke-linecap="round"/>`; break;
      case 'glacier-dots':
        out += `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}" opacity="0.72"/>`; break;

      // ── Hanami ──
      case 'hanami-falling': {
        let petals = '';
        for (let j = 0; j < 5; j++) {
          const a = (j * 72 - 90) * Math.PI / 180;
          const px = (cx + 3 * Math.cos(a)).toFixed(1);
          const py = (cy + 3 * Math.sin(a)).toFixed(1);
          petals += `<ellipse cx="${px}" cy="${py}" rx="2.4" ry="1.8" fill="${c}" opacity="0.72" transform="rotate(${j * 72},${px},${py})"/>`;
        }
        out += petals + `<circle cx="${cx}" cy="${cy}" r="1.3" fill="${c}" opacity="0.78"/>`;
        break;
      }
      case 'hanami-dewdrops':
        out += `<path d="M${cx},${cy-4} Q${cx+3},${cy} ${cx},${cy+4} Q${cx-3},${cy} ${cx},${cy-4} Z" fill="${c}" opacity="0.7"/>`; break;
      case 'hanami-buds':
        out += `<path d="M${cx},${cy-4} Q${cx+2},${cy-1} ${cx+1},${cy+3} Q${cx},${cy+1} ${cx-1},${cy+3} Q${cx-2},${cy-1} ${cx},${cy-4} Z" fill="${c}" opacity="0.72"/>`; break;
      case 'hanami-fireflies':
        out += `<circle cx="${cx}" cy="${cy}" r="5" fill="${c}" opacity="0.18"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.76"/>`; break;

      // ── London ──
      case 'lon-pips':
        out += `<polygon points="${cx},${cy-5} ${cx+1.5},${cy-1.5} ${cx+5},${cy-1.5} ${cx+2},${cy+1.5} ${cx+3},${cy+5} ${cx},${cy+2.5} ${cx-3},${cy+5} ${cx-2},${cy+1.5} ${cx-5},${cy-1.5} ${cx-1.5},${cy-1.5}" fill="${c}" opacity="0.72"/>`; break;
      case 'lon-raindrops':
        out += `<path d="M${cx},${cy-5} Q${cx+3.5},${cy} ${cx},${cy+5} Q${cx-3.5},${cy} ${cx},${cy-5} Z" fill="${c}" opacity="0.7"/>`; break;
      case 'lon-roundels':
        out += `<circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="${c}" stroke-width="2" opacity="0.75"/>` +
               `<rect x="${cx-6}" y="${cy-1.6}" width="12" height="3.2" fill="${c}" opacity="0.7"/>`; break;
      case 'lon-crowns':
        out += `<path d="M${cx-5},${cy+4} L${cx-5},${cy-2} L${cx-2.5},${cy+1} L${cx},${cy-4} L${cx+2.5},${cy+1} L${cx+5},${cy-2} L${cx+5},${cy+4} Z" fill="${c}" opacity="0.72"/>`; break;

      // ── Tokyo ──
      case 'tok-blossoms':
        out += `<path d="M${cx},${cy-4} Q${cx+2.5},${cy-1} ${cx},${cy+1.5} Q${cx-2.5},${cy-1} ${cx},${cy-4} Z" fill="${c}" opacity="0.72" transform="rotate(0,${cx},${cy})"/>` +
               `<path d="M${cx},${cy-4} Q${cx+2.5},${cy-1} ${cx},${cy+1.5} Q${cx-2.5},${cy-1} ${cx},${cy-4} Z" fill="${c}" opacity="0.72" transform="rotate(120,${cx},${cy})"/>` +
               `<path d="M${cx},${cy-4} Q${cx+2.5},${cy-1} ${cx},${cy+1.5} Q${cx-2.5},${cy-1} ${cx},${cy-4} Z" fill="${c}" opacity="0.72" transform="rotate(240,${cx},${cy})"/>`; break;
      case 'tok-lanterndots':
        out += `<rect x="${cx-3}" y="${cy-5}" width="6" height="10" rx="3" fill="${c}" opacity="0.72"/>` +
               `<line x1="${cx-3}" y1="${cy}" x2="${cx+3}" y2="${cy}" stroke="white" stroke-width="1" opacity="0.5"/>`; break;
      case 'tok-wavecrests':
        out += `<path d="M${cx-6},${cy} q3,-5 6,0 t6,0" fill="none" stroke="${c}" stroke-width="2" opacity="0.72"/>`; break;
      case 'tok-koi':
        out += `<ellipse cx="${cx-1}" cy="${cy}" rx="5" ry="3" fill="${c}" opacity="0.72"/>` +
               `<polygon points="${cx+4},${cy} ${cx+7},${cy-2.5} ${cx+7},${cy+2.5}" fill="${c}" opacity="0.7"/>`; break;

      // ── Paris ──
      case 'par-fleur':
        out += `<path d="M${cx},${cy-5} Q${cx+4},${cy} ${cx},${cy+4} Q${cx-4},${cy} ${cx},${cy-5} Z" fill="${c}" opacity="0.72"/>` +
               `<rect x="${cx-5}" y="${cy+2}" width="10" height="2.5" fill="${c}" opacity="0.7"/>`; break;
      case 'par-croissantdots':
        out += `<path d="M${cx-5},${cy+3} Q${cx},${cy-6} ${cx+5},${cy+3} Q${cx},${cy} ${cx-5},${cy+3} Z" fill="${c}" opacity="0.72"/>`; break;
      case 'par-hearts':
        out += `<path d="M${cx},${cy+4} C${cx-6},${cy-2} ${cx-2},${cy-6} ${cx},${cy-2} C${cx+2},${cy-6} ${cx+6},${cy-2} ${cx},${cy+4} Z" fill="${c}" opacity="0.72"/>`; break;
      case 'par-petals':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="2.6" ry="5" fill="${c}" opacity="0.7" transform="rotate(${cx<50?-30:30},${cx},${cy})"/>`; break;

      // ── New York ──
      case 'ny-tokens':
        out += `<circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="${c}" stroke-width="2" opacity="0.75"/>` +
               `<circle cx="${cx}" cy="${cy}" r="1.6" fill="${c}" opacity="0.7"/>`; break;
      case 'ny-checkerdots':
        out += `<rect x="${cx-5}" y="${cy-5}" width="5" height="5" fill="${c}" opacity="0.72"/>` +
               `<rect x="${cx}" y="${cy}" width="5" height="5" fill="${c}" opacity="0.72"/>`; break;
      case 'ny-steam':
        out += `<path d="M${cx},${cy+5} q-4,-4 0,-6 q4,-2 0,-5" fill="none" stroke="${c}" stroke-width="2" opacity="0.7"/>`; break;
      case 'ny-stars':
        out += `<polygon points="${cx},${cy-5} ${cx+1.5},${cy-1.5} ${cx+5},${cy-1.5} ${cx+2},${cy+1.5} ${cx+3},${cy+5} ${cx},${cy+2.5} ${cx-3},${cy+5} ${cx-2},${cy+1.5} ${cx-5},${cy-1.5} ${cx-1.5},${cy-1.5}" fill="${c}" opacity="0.72"/>`; break;

      // ── Amsterdam ──
      case 'ams-cheese':
        out += `<polygon points="${cx-5},${cy+4} ${cx+5},${cy+4} ${cx+3},${cy-4} Z" fill="${c}" opacity="0.72"/>` +
               `<circle cx="${cx-1}" cy="${cy+1}" r="1" fill="white" opacity="0.5"/>`; break;
      case 'ams-belldots':
        out += `<path d="M${cx-4},${cy+3} Q${cx-4},${cy-4} ${cx},${cy-4} Q${cx+4},${cy-4} ${cx+4},${cy+3} Z" fill="${c}" opacity="0.72"/>` +
               `<rect x="${cx-4}" y="${cy+3}" width="8" height="2" fill="${c}" opacity="0.7"/>`; break;
      case 'ams-ripples':
        out += `<path d="M${cx-6},${cy} q3,-4 6,0 t6,0" fill="none" stroke="${c}" stroke-width="2" opacity="0.7"/>`; break;
      case 'ams-clogs':
        out += `<path d="M${cx-5},${cy+2} L${cx+2},${cy+2} Q${cx+6},${cy+2} ${cx+6},${cy-2} L${cx+4},${cy-2} Q${cx-5},${cy-3} ${cx-5},${cy+2} Z" fill="${c}" opacity="0.72"/>`; break;

      // ── Dubai ──
      case 'dxb-goldflecks':
        out += `<polygon points="${cx},${cy-5} ${cx+2},${cy} ${cx},${cy+5} ${cx-2},${cy} Z" fill="${c}" opacity="0.75"/>`; break;
      case 'dxb-dunecurves':
        out += `<path d="M${cx-6},${cy+2} Q${cx},${cy-5} ${cx+6},${cy+2}" fill="none" stroke="${c}" stroke-width="2" opacity="0.72"/>`; break;
      case 'dxb-lanterndots':
        out += `<path d="M${cx},${cy-5} L${cx+4},${cy} L${cx},${cy+5} L${cx-4},${cy} Z" fill="${c}" opacity="0.72"/>` +
               `<line x1="${cx}" y1="${cy-5}" x2="${cx}" y2="${cy-7}" stroke="${c}" stroke-width="1.5" opacity="0.7"/>`; break;
      case 'dxb-gems':
        out += `<polygon points="${cx},${cy-5} ${cx+4},${cy-1} ${cx},${cy+5} ${cx-4},${cy-1} Z" fill="${c}" opacity="0.72"/>` +
               `<line x1="${cx-4}" y1="${cy-1}" x2="${cx+4}" y2="${cy-1}" stroke="white" stroke-width="0.8" opacity="0.4"/>`; break;

      // ── Airport ──
      case 'air-beacons':
        out += `<circle cx="${cx+2.5}" cy="${cy+3}" r="7" fill="#172033" opacity="0.9"/>` +
               `<circle cx="${cx}" cy="${cy}" r="7" fill="#fff4d6" opacity="0.96"/>` +
               `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${c}" opacity="0.94"/>` +
               `<circle cx="${cx}" cy="${cy}" r="1.5" fill="#172033" opacity="0.84"/>`; break;
      case 'air-chevrons': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx-5*dx+2.5},${cy-5+3} L${cx+5*dx+2.5},${cy+3} L${cx-5*dx+2.5},${cy+5+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` +
               `<path d="M${cx-5*dx},${cy-5} L${cx+5*dx},${cy} L${cx-5*dx},${cy+5}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.96"/>` +
               `<path d="M${cx-5*dx},${cy-5} L${cx+5*dx},${cy} L${cx-5*dx},${cy+5}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.94"/>`; break;
      }
      case 'air-tags':
        out += `<rect x="${cx-6+2.5}" y="${cy-4+3}" width="12" height="8" rx="2.5" fill="#172033" opacity="0.9"/>` +
               `<rect x="${cx-6}" y="${cy-4}" width="12" height="8" rx="2.5" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<circle cx="${cx-3.5}" cy="${cy}" r="1.3" fill="#172033" opacity="0.84"/>`; break;
      case 'air-flightmarks':
        out += `<path d="M${cx+2.5},${cy-6+3} V${cy+6+3} M${cx-5+2.5},${cy+2+3} L${cx+5+2.5},${cy-2+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" opacity="0.9"/>` +
               `<path d="M${cx},${cy-6} V${cy+6} M${cx-5},${cy+2} L${cx+5},${cy-2}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" opacity="0.96"/>` +
               `<path d="M${cx},${cy-6} V${cy+6} M${cx-5},${cy+2} L${cx+5},${cy-2}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.94"/>`; break;

      // ── Museum ──
      case 'mus-labels':
        out += `<rect x="${cx-5}" y="${cy-3}" width="10" height="6" rx="1" fill="${c}" opacity="0.7"/>`; break;
      case 'mus-wayfinding': {
        const dx = cx < 50 ? 1 : -1;
        out += `<polygon points="${cx-5*dx},${cy-4} ${cx+5*dx},${cy} ${cx-5*dx},${cy+4}" fill="${c}" opacity="0.72"/>`; break;
      }
      case 'mus-ticket-tabs':
        out += `<rect x="${cx-4}" y="${cy-5}" width="8" height="10" rx="2" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.7"/>`; break;
      case 'mus-trackmarks':
        out += `<line x1="${cx-5}" y1="${cy-3}" x2="${cx+5}" y2="${cy-3}" stroke="${c}" stroke-width="1.8" opacity="0.68"/>` +
               `<line x1="${cx-5}" y1="${cy+3}" x2="${cx+5}" y2="${cy+3}" stroke="${c}" stroke-width="1.8" opacity="0.68"/>`; break;

      // ── Stadium ──
      case 'std-seat-dots':
        out += `<circle cx="${cx-3}" cy="${cy}" r="2.5" fill="${c}" opacity="0.7"/>` +
               `<circle cx="${cx+3}" cy="${cy}" r="2.5" fill="${c}" opacity="0.7"/>`; break;
      case 'std-flags': {
        const dx = cx < 50 ? 1 : -1;
        out += `<line x1="${cx-4*dx}" y1="${cy-5}" x2="${cx-4*dx}" y2="${cy+5}" stroke="${c}" stroke-width="1.8" opacity="0.7"/>` +
               `<polygon points="${cx-4*dx},${cy-5} ${cx+5*dx},${cy-2} ${cx-4*dx},${cy+1}" fill="${c}" opacity="0.72"/>`; break;
      }
      case 'std-score-pips':
        out += `<rect x="${cx-5}" y="${cy-4}" width="4" height="8" rx="1" fill="${c}" opacity="0.7"/>` +
               `<rect x="${cx+1}" y="${cy-4}" width="4" height="8" rx="1" fill="${c}" opacity="0.7"/>`; break;
      case 'std-play-arrows': {
        const dx = cx < 50 ? 1 : -1;
        out += `<polygon points="${cx-4*dx},${cy-5} ${cx+5*dx},${cy} ${cx-4*dx},${cy+5}" fill="${c}" opacity="0.72"/>`; break;
      }

      // ── Stadium Stickers ──
      case 'stkstd-seat-badges':
        out += `<circle cx="${cx+2.5}" cy="${cy+3}" r="7" fill="#172033" opacity="0.9"/>` +
               `<circle cx="${cx}" cy="${cy}" r="7" fill="#fff4d6" opacity="0.96"/>` +
               `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${c}" opacity="0.92"/>`; break;
      case 'stkstd-pennants': {
        const dx = cx < 50 ? 1 : -1;
        out += `<polygon points="${cx-3*dx+2.5},${cy-6+3} ${cx+6*dx+2.5},${cy-2+3} ${cx-3*dx+2.5},${cy+2+3}" fill="#172033" opacity="0.9"/>` +
               `<line x1="${cx-3*dx+2.5}" y1="${cy-6+3}" x2="${cx-3*dx+2.5}" y2="${cy+6+3}" stroke="#172033" stroke-width="3" opacity="0.9"/>` +
               `<polygon points="${cx-3*dx},${cy-6} ${cx+6*dx},${cy-2} ${cx-3*dx},${cy+2}" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<line x1="${cx-3*dx}" y1="${cy-6}" x2="${cx-3*dx}" y2="${cy+6}" stroke="#fff4d6" stroke-width="5" opacity="0.96"/>` +
               `<line x1="${cx-3*dx}" y1="${cy-6}" x2="${cx-3*dx}" y2="${cy+6}" stroke="${c}" stroke-width="2" opacity="0.94"/>`; break;
      }
      case 'stkstd-score-tabs':
        out += `<rect x="${cx-6+2.5}" y="${cy-4+3}" width="12" height="8" rx="2" fill="#172033" opacity="0.9"/>` +
               `<rect x="${cx-6}" y="${cy-4}" width="12" height="8" rx="2" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<line x1="${cx}" y1="${cy-3}" x2="${cx}" y2="${cy+3}" stroke="#172033" stroke-width="1.5" opacity="0.82"/>`; break;
      case 'stkstd-play-chevrons': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx-5*dx+2.5},${cy-5+3} L${cx+5*dx+2.5},${cy+3} L${cx-5*dx+2.5},${cy+5+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` +
               `<path d="M${cx-5*dx},${cy-5} L${cx+5*dx},${cy} L${cx-5*dx},${cy+5}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.96"/>` +
               `<path d="M${cx-5*dx},${cy-5} L${cx+5*dx},${cy} L${cx-5*dx},${cy+5}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.94"/>`; break;
      }

      // ── Marina ──
      case 'mar-cleats':
        out += `<path d="M${cx-6+2.5},${cy+3} H${cx+6+2.5} M${cx-3+2.5},${cy-4+3} V${cy+4+3} M${cx+3+2.5},${cy-4+3} V${cy+4+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" opacity="0.9"/>` +
               `<path d="M${cx-6},${cy} H${cx+6} M${cx-3},${cy-4} V${cy+4} M${cx+3},${cy-4} V${cy+4}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" opacity="0.96"/>` +
               `<path d="M${cx-6},${cy} H${cx+6} M${cx-3},${cy-4} V${cy+4} M${cx+3},${cy-4} V${cy+4}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.94"/>`; break;
      case 'mar-buoys':
        out += `<circle cx="${cx+2.5}" cy="${cy+3}" r="7" fill="#172033" opacity="0.9"/>` +
               `<line x1="${cx+2.5}" y1="${cy-7+3}" x2="${cx+2.5}" y2="${cy-4+3}" stroke="#172033" stroke-width="5" opacity="0.9"/>` +
               `<circle cx="${cx}" cy="${cy}" r="7" fill="#fff4d6" opacity="0.96"/>` +
               `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${c}" opacity="0.94"/>` +
               `<line x1="${cx}" y1="${cy-7}" x2="${cx}" y2="${cy-4}" stroke="#fff4d6" stroke-width="5" opacity="0.96"/>` +
               `<line x1="${cx}" y1="${cy-7}" x2="${cx}" y2="${cy-4}" stroke="${c}" stroke-width="2" opacity="0.94"/>` +
               `<path d="M${cx-3.5},${cy} H${cx+3.5}" stroke="#172033" stroke-width="1.5" opacity="0.84"/>`; break;
      case 'mar-knots':
        out += `<path d="M${cx-5+2.5},${cy+3} C${cx-5+2.5},${cy-5+3} ${cx+1+2.5},${cy-5+3} ${cx+1+2.5},${cy+3} C${cx+1+2.5},${cy+5+3} ${cx+5+2.5},${cy+5+3} ${cx+5+2.5},${cy+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" opacity="0.9"/>` +
               `<path d="M${cx-5},${cy} C${cx-5},${cy-5} ${cx+1},${cy-5} ${cx+1},${cy} C${cx+1},${cy+5} ${cx+5},${cy+5} ${cx+5},${cy}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" opacity="0.96"/>` +
               `<path d="M${cx-5},${cy} C${cx-5},${cy-5} ${cx+1},${cy-5} ${cx+1},${cy} C${cx+1},${cy+5} ${cx+5},${cy+5} ${cx+5},${cy}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.94"/>`; break;
      case 'mar-fenders':
        out += `<rect x="${cx-4+2.5}" y="${cy-6+3}" width="8" height="12" rx="4" fill="#172033" opacity="0.9"/>` +
               `<rect x="${cx-4}" y="${cy-6}" width="8" height="12" rx="4" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<line x1="${cx}" y1="${cy-5}" x2="${cx}" y2="${cy+4}" stroke="#172033" stroke-width="1.5" opacity="0.84"/>`; break;

      // ── Train Station ──
      case 'trn-signal-lights':
        out += `<circle cx="${cx}" cy="${cy-3}" r="2.5" fill="${c}" opacity="0.72"/>` +
               `<circle cx="${cx}" cy="${cy+3}" r="2.5" fill="${c}" opacity="0.68"/>`; break;
      case 'trn-tickets':
        out += `<rect x="${cx-5}" y="${cy-3.5}" width="10" height="7" rx="1.5" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.7"/>`; break;
      case 'trn-arrows': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx-5*dx},${cy} L${cx+5*dx},${cy} M${cx+1*dx},${cy-4} L${cx+5*dx},${cy} L${cx+1*dx},${cy+4}" fill="none" stroke="${c}" stroke-width="2" opacity="0.72"/>`; break;
      }
      case 'trn-track-bolts':
        out += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.72"/>` +
               `<line x1="${cx-3}" y1="${cy}" x2="${cx+3}" y2="${cy}" stroke="${c}" stroke-width="1.5" opacity="0.68"/>`; break;

      // ── Istanbul ──
      case 'ist-tulips':
        out += `<path d="M${cx-5},${cy-4} Q${cx},${cy-8} ${cx+5},${cy-4} Q${cx+3},${cy+4} ${cx},${cy+6} Q${cx-3},${cy+4} ${cx-5},${cy-4} Z" fill="${c}" opacity="0.76"/>`; break;
      case 'ist-seagulls':
        out += `<path d="M${cx-7},${cy+2} Q${cx-3},${cy-4} ${cx},${cy+1} Q${cx+3},${cy-4} ${cx+7},${cy+2}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.74"/>`; break;
      case 'ist-lanterns':
        out += `<path d="M${cx},${cy-6} L${cx+5},${cy} L${cx},${cy+6} L${cx-5},${cy} Z" fill="none" stroke="${c}" stroke-width="2.3" opacity="0.74"/>` +
               `<circle cx="${cx}" cy="${cy}" r="2.8" fill="${c}" opacity="0.72"/>`; break;
      case 'ist-tiles':
        out += `<polygon points="${cx},${cy-6} ${cx+6},${cy} ${cx},${cy+6} ${cx-6},${cy}" fill="none" stroke="${c}" stroke-width="2" opacity="0.74"/>` +
               `<polygon points="${cx},${cy-3} ${cx+3},${cy} ${cx},${cy+3} ${cx-3},${cy}" fill="${c}" opacity="0.7"/>`; break;

      // ── Cairo Stickers ──
      case 'cai-sun-discs':
        out += `<circle cx="${cx+2.5}" cy="${cy+3}" r="7" fill="#172033" opacity="0.9"/>` +
               `<circle cx="${cx}" cy="${cy}" r="7" fill="#fff4d6" opacity="0.96"/>` +
               `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${c}" opacity="0.94"/>`; break;
      case 'cai-papyrus':
        out += `<path d="M${cx+2.5},${cy+6+3} V${cy-2+3} M${cx+2.5},${cy-2+3} L${cx-5+2.5},${cy-6+3} M${cx+2.5},${cy-2+3} L${cx+5+2.5},${cy-6+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" opacity="0.9"/>` +
               `<path d="M${cx},${cy+6} V${cy-2} M${cx},${cy-2} L${cx-5},${cy-6} M${cx},${cy-2} L${cx+5},${cy-6}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" opacity="0.96"/>` +
               `<path d="M${cx},${cy+6} V${cy-2} M${cx},${cy-2} L${cx-5},${cy-6} M${cx},${cy-2} L${cx+5},${cy-6}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.94"/>`; break;
      case 'cai-cartouches':
        out += `<rect x="${cx-6+2.5}" y="${cy-4+3}" width="12" height="8" rx="4" fill="#172033" opacity="0.9"/>` +
               `<rect x="${cx-6}" y="${cy-4}" width="12" height="8" rx="4" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<line x1="${cx-3}" y1="${cy}" x2="${cx+3}" y2="${cy}" stroke="#172033" stroke-width="1.5" opacity="0.82"/>`; break;
      case 'cai-scarabs':
        out += `<ellipse cx="${cx+2.5}" cy="${cy+3}" rx="6" ry="7" fill="#172033" opacity="0.9"/>` +
               `<ellipse cx="${cx}" cy="${cy}" rx="6" ry="7" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<path d="M${cx},${cy-5} V${cy+5} M${cx-6},${cy} H${cx+6}" stroke="#172033" stroke-width="1.5" opacity="0.84"/>`; break;

      // ── Singapore Stickers ──
      case 'sgp-rain-badges':
        out += `<path d="M${cx+2.5},${cy-7+3} Q${cx+8+2.5},${cy+3} ${cx+2.5},${cy+7+3} Q${cx-8+2.5},${cy+3} ${cx+2.5},${cy-7+3} Z" fill="#172033" opacity="0.9"/>` +
               `<path d="M${cx},${cy-7} Q${cx+8},${cy} ${cx},${cy+7} Q${cx-8},${cy} ${cx},${cy-7} Z" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>`; break;
      case 'sgp-orchid-badges':
        out += `<g transform="translate(2.5 3)" fill="#172033">` +
               `<ellipse cx="${cx}" cy="${cy-4}" rx="3.5" ry="6"/><ellipse cx="${cx-4}" cy="${cy+1}" rx="6" ry="3.5"/><ellipse cx="${cx+4}" cy="${cy+1}" rx="6" ry="3.5"/>` +
               `</g><g fill="${c}" stroke="#fff4d6" stroke-width="2.5" paint-order="stroke">` +
               `<ellipse cx="${cx}" cy="${cy-4}" rx="3.5" ry="6"/><ellipse cx="${cx-4}" cy="${cy+1}" rx="6" ry="3.5"/><ellipse cx="${cx+4}" cy="${cy+1}" rx="6" ry="3.5"/>` +
               `</g>`; break;
      case 'sgp-ship-badges':
        out += `<path d="M${cx-7+2.5},${cy+1+3} H${cx+7+2.5} L${cx+4+2.5},${cy+6+3} H${cx-4+2.5} Z M${cx+2.5},${cy-6+3} V${cy+1+3}" fill="#172033" stroke="#172033" stroke-width="3" opacity="0.9"/>` +
               `<path d="M${cx-7},${cy+1} H${cx+7} L${cx+4},${cy+6} H${cx-4} Z M${cx},${cy-6} V${cy+1}" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>`; break;
      case 'sgp-transit-chevrons': {
        const dx = cx < 50 ? 1 : -1;
        out += `<path d="M${cx-5*dx+2.5},${cy-5+3} L${cx+5*dx+2.5},${cy+3} L${cx-5*dx+2.5},${cy+5+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` +
               `<path d="M${cx-5*dx},${cy-5} L${cx+5*dx},${cy} L${cx-5*dx},${cy+5}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.96"/>` +
               `<path d="M${cx-5*dx},${cy-5} L${cx+5*dx},${cy} L${cx-5*dx},${cy+5}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.94"/>`; break;
      }

      // ── Rio Stickers ──
      case 'rio-drums':
        out += `<ellipse cx="${cx+2.5}" cy="${cy-4+3}" rx="6" ry="3" fill="#172033" opacity="0.9"/>` +
               `<path d="M${cx-6+2.5},${cy-4+3} L${cx-4+2.5},${cy+6+3} H${cx+4+2.5} L${cx+6+2.5},${cy-4+3} Z" fill="#172033" opacity="0.9"/>` +
               `<ellipse cx="${cx}" cy="${cy-4}" rx="6" ry="3" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<path d="M${cx-6},${cy-4} L${cx-4},${cy+6} H${cx+4} L${cx+6},${cy-4} Z" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>`; break;
      case 'rio-waves':
        out += `<path d="M${cx-6+2.5},${cy+3} Q${cx-3+2.5},${cy-5+3} ${cx+2.5},${cy+3} T${cx+6+2.5},${cy+3}" fill="none" stroke="#172033" stroke-width="7" stroke-linecap="round" opacity="0.9"/>` +
               `<path d="M${cx-6},${cy} Q${cx-3},${cy-5} ${cx},${cy} T${cx+6},${cy}" fill="none" stroke="#fff4d6" stroke-width="6" stroke-linecap="round" opacity="0.96"/>` +
               `<path d="M${cx-6},${cy} Q${cx-3},${cy-5} ${cx},${cy} T${cx+6},${cy}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.94"/>`; break;
      case 'rio-kites':
        out += `<polygon points="${cx+2.5},${cy-7+3} ${cx+7+2.5},${cy+3} ${cx+2.5},${cy+7+3} ${cx-7+2.5},${cy+3}" fill="#172033" opacity="0.9"/>` +
               `<polygon points="${cx},${cy-7} ${cx+7},${cy} ${cx},${cy+7} ${cx-7},${cy}" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<path d="M${cx},${cy+7} Q${cx+5},${cy+9} ${cx+4},${cy+12}" fill="none" stroke="#172033" stroke-width="1.8"/>`; break;
      case 'rio-leaves':
        out += `<path d="M${cx-6+2.5},${cy+4+3} Q${cx-3+2.5},${cy-7+3} ${cx+6+2.5},${cy-5+3} Q${cx+6+2.5},${cy+4+3} ${cx-6+2.5},${cy+4+3} Z" fill="#172033" opacity="0.9"/>` +
               `<path d="M${cx-6},${cy+4} Q${cx-3},${cy-7} ${cx+6},${cy-5} Q${cx+6},${cy+4} ${cx-6},${cy+4} Z" fill="${c}" stroke="#fff4d6" stroke-width="3" paint-order="stroke" opacity="0.94"/>` +
               `<path d="M${cx-4},${cy+2} L${cx+4},${cy-3}" stroke="#172033" stroke-width="1.5"/>`; break;

      // ── Cape Town ──
      case 'cpt-waves':
        out += `<path d="M${cx-7},${cy+2} Q${cx-3.5},${cy-4} ${cx},${cy+2} T${cx+7},${cy+2}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.74"/>`; break;
      case 'cpt-flowers':
        out += `<g fill="${c}" opacity="0.74">` +
               `<circle cx="${cx}" cy="${cy-4}" r="3"/><circle cx="${cx+4}" cy="${cy}" r="3"/><circle cx="${cx}" cy="${cy+4}" r="3"/><circle cx="${cx-4}" cy="${cy}" r="3"/>` +
               `</g><circle cx="${cx}" cy="${cy}" r="2.5" fill="white" opacity="0.65"/>`; break;
      case 'cpt-seals':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="6" ry="4" fill="${c}" opacity="0.74"/>` +
               `<circle cx="${cx+5}" cy="${cy-2}" r="3" fill="${c}" opacity="0.74"/>` +
               `<path d="M${cx-5},${cy+1} L${cx-8},${cy-4} L${cx-2},${cy-2} Z" fill="${c}" opacity="0.72"/>`; break;
      case 'cpt-stars':
        out += `<polygon points="${cx},${cy-6} ${cx+2},${cy-2} ${cx+6},${cy-2} ${cx+3},${cy+1} ${cx+4},${cy+6} ${cx},${cy+3} ${cx-4},${cy+6} ${cx-3},${cy+1} ${cx-6},${cy-2} ${cx-2},${cy-2}" fill="${c}" opacity="0.74"/>`; break;

      // ── Mexico City ──
      case 'mxc-marigolds':
        out += `<g fill="${c}" opacity="0.76">` +
               `<circle cx="${cx}" cy="${cy-4}" r="3.5"/><circle cx="${cx+4}" cy="${cy}" r="3.5"/><circle cx="${cx}" cy="${cy+4}" r="3.5"/><circle cx="${cx-4}" cy="${cy}" r="3.5"/>` +
               `</g><circle cx="${cx}" cy="${cy}" r="2.5" fill="white" opacity="0.62"/>`; break;
      case 'mxc-metro-gems':
        out += `<polygon points="${cx},${cy-7} ${cx+7},${cy} ${cx},${cy+7} ${cx-7},${cy}" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.76"/>` +
               `<polygon points="${cx},${cy-3} ${cx+3},${cy} ${cx},${cy+3} ${cx-3},${cy}" fill="${c}" opacity="0.72"/>`; break;
      case 'mxc-market-flags': {
        const dx = cx < 50 ? 1 : -1;
        out += `<line x1="${cx-5*dx}" y1="${cy-6}" x2="${cx-5*dx}" y2="${cy+6}" stroke="${c}" stroke-width="2" opacity="0.74"/>` +
               `<polygon points="${cx-5*dx},${cy-6} ${cx+6*dx},${cy-2} ${cx-5*dx},${cy+2}" fill="${c}" opacity="0.76"/>`; break;
      }
      case 'mxc-sun-dots':
        out += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${c}" opacity="0.76"/>` +
               `<path d="M${cx},${cy-7} V${cy-5} M${cx},${cy+5} V${cy+7} M${cx-7},${cy} H${cx-5} M${cx+5},${cy} H${cx+7}" stroke="${c}" stroke-width="2" opacity="0.72"/>`; break;

      // ── Romantic collection ──
      case 'love-hearts': out += renderRomanticAccent(0, 0, c, cx, cy); break;
      case 'love-stamps': out += renderRomanticAccent(0, 1, c, cx, cy); break;
      case 'love-ink-drops': out += renderRomanticAccent(0, 2, c, cx, cy); break;
      case 'love-kisses': out += renderRomanticAccent(0, 3, c, cx, cy); break;
      case 'moon-stars': out += renderRomanticAccent(1, 0, c, cx, cy); break;
      case 'moon-crescents': out += renderRomanticAccent(1, 1, c, cx, cy); break;
      case 'moon-fireflies': out += renderRomanticAccent(1, 2, c, cx, cy); break;
      case 'moon-sparkles': out += renderRomanticAccent(1, 3, c, cx, cy); break;
      case 'rose-petals': out += renderRomanticAccent(2, 0, c, cx, cy); break;
      case 'rose-leaves': out += renderRomanticAccent(2, 1, c, cx, cy); break;
      case 'rose-buds': out += renderRomanticAccent(2, 2, c, cx, cy); break;
      case 'rose-butterflies': out += renderRomanticAccent(2, 3, c, cx, cy); break;
      case 'home-windows': out += renderRomanticStickerAccent(3, 0, c, cx, cy); break;
      case 'home-cushions': out += renderRomanticStickerAccent(3, 1, c, cx, cy); break;
      case 'home-hearts': out += renderRomanticStickerAccent(3, 2, c, cx, cy); break;
      case 'home-stars': out += renderRomanticStickerAccent(3, 3, c, cx, cy); break;
      case 'journey-map-pins': out += renderRomanticStickerAccent(4, 0, c, cx, cy); break;
      case 'journey-tickets': out += renderRomanticStickerAccent(4, 1, c, cx, cy); break;
      case 'journey-footprints': out += renderRomanticStickerAccent(4, 2, c, cx, cy); break;
      case 'journey-arrows': out += renderRomanticStickerAccent(4, 3, c, cx, cy); break;
      case 'fatema-initials': out += renderRomanticAccent(5, 0, c, cx, cy); break;
      case 'fatema-hearts': out += renderRomanticAccent(5, 1, c, cx, cy); break;
      case 'fatema-diamonds': out += renderRomanticAccent(5, 2, c, cx, cy); break;
      case 'fatema-stars': out += renderRomanticAccent(5, 3, c, cx, cy); break;
      case 'rain-drops': out += renderRomanticAccent(6, 0, c, cx, cy); break;
      case 'rain-window-lights': out += renderRomanticAccent(6, 1, c, cx, cy); break;
      case 'rain-umbrella-tips': out += renderRomanticAccent(6, 2, c, cx, cy); break;
      case 'rain-ripples': out += renderRomanticAccent(6, 3, c, cx, cy); break;
      case 'book-page-tabs': out += renderRomanticAccent(7, 0, c, cx, cy); break;
      case 'book-ink-dots': out += renderRomanticAccent(7, 1, c, cx, cy); break;
      case 'book-glasses': out += renderRomanticAccent(7, 2, c, cx, cy); break;
      case 'book-bookmarks': out += renderRomanticAccent(7, 3, c, cx, cy); break;
      case 'silk-scent-drops': out += renderRomanticAccent(8, 0, c, cx, cy); break;
      case 'silk-bows': out += renderRomanticAccent(8, 1, c, cx, cy); break;
      case 'silk-petals': out += renderRomanticAccent(8, 2, c, cx, cy); break;
      case 'silk-glints': out += renderRomanticAccent(8, 3, c, cx, cy); break;
      case 'henna-dots': out += renderRomanticAccent(9, 0, c, cx, cy); break;
      case 'henna-leaves': out += renderRomanticAccent(9, 1, c, cx, cy); break;
      case 'henna-petals': out += renderRomanticAccent(9, 2, c, cx, cy); break;
      case 'henna-diamonds': out += renderRomanticAccent(9, 3, c, cx, cy); break;
      case 'golden-rays': out += renderRomanticAccent(10, 0, c, cx, cy); break;
      case 'golden-birds': out += renderRomanticAccent(10, 1, c, cx, cy); break;
      case 'golden-glints': out += renderRomanticAccent(10, 2, c, cx, cy); break;
      case 'golden-horizon-marks': out += renderRomanticAccent(10, 3, c, cx, cy); break;
      case 'picnic-berries': out += renderRomanticAccent(11, 0, c, cx, cy); break;
      case 'picnic-daisies': out += renderRomanticAccent(11, 1, c, cx, cy); break;
      case 'picnic-leaves': out += renderRomanticAccent(11, 2, c, cx, cy); break;
      case 'picnic-checks': out += renderRomanticAccent(11, 3, c, cx, cy); break;
      case 'hf-initials': out += renderRomanticAccent(12, 0, c, cx, cy); break;
      case 'hf-hearts': out += renderRomanticAccent(12, 1, c, cx, cy); break;
      case 'hf-links': out += renderRomanticAccent(12, 2, c, cx, cy); break;
      case 'hf-sparkles': out += renderRomanticAccent(12, 3, c, cx, cy); break;

      // ── September 2026 love-letter collection ──
      case 'skiss-berry-slices': out += renderLoveLetterAccent('strawberry', 0, c, cx, cy); break;
      case 'skiss-chocolate-drips': out += renderLoveLetterAccent('strawberry', 1, c, cx, cy); break;
      case 'skiss-seed-trios': out += renderLoveLetterAccent('strawberry', 2, c, cx, cy); break;
      case 'skiss-cream-swirls': out += renderLoveLetterAccent('strawberry', 3, c, cx, cy); break;
      case 'bwish-antenna-curls': out += renderLoveLetterAccent('butterfly', 0, c, cx, cy); break;
      case 'bwish-wing-scales': out += renderLoveLetterAccent('butterfly', 1, c, cx, cy); break;
      case 'bwish-flight-loops': out += renderLoveLetterAccent('butterfly', 2, c, cx, cy); break;
      case 'bwish-chrysalis-stitches': out += renderLoveLetterAccent('butterfly', 3, c, cx, cy); break;
      case 'teatwo-tea-tags': out += renderLoveLetterAccent('tea', 0, c, cx, cy); break;
      case 'teatwo-lemon-wedges': out += renderLoveLetterAccent('tea', 1, c, cx, cy); break;
      case 'teatwo-sugar-tongs': out += renderLoveLetterAccent('tea', 2, c, cx, cy); break;
      case 'teatwo-saucer-beads': out += renderLoveLetterAccent('tea', 3, c, cx, cy); break;
      case 'lovebird-tail-fans': out += renderLoveLetterAccent('lovebird', 0, c, cx, cy); break;
      case 'lovebird-tiny-beaks': out += renderLoveLetterAccent('lovebird', 1, c, cx, cy); break;
      case 'lovebird-song-bubbles': out += renderLoveLetterAccent('lovebird', 2, c, cx, cy); break;
      case 'lovebird-eggshell-mosaics': out += renderLoveLetterAccent('lovebird', 3, c, cx, cy); break;
      case 'ribbons-dance-step-marks': out += renderLoveLetterAccent('ribbons', 0, c, cx, cy); break;
      case 'ribbons-spool-ends': out += renderLoveLetterAccent('ribbons', 1, c, cx, cy); break;
      case 'ribbons-knot-loops': out += renderLoveLetterAccent('ribbons', 2, c, cx, cy); break;
      case 'ribbons-rhythm-ticks': out += renderLoveLetterAccent('ribbons', 3, c, cx, cy); break;
      case 'fcrown-fern-curls': out += renderLoveLetterAccent('flower-crown', 0, c, cx, cy); break;
      case 'fcrown-pollen-clusters': out += renderLoveLetterAccent('flower-crown', 1, c, cx, cy); break;
      case 'fcrown-petal-chains': out += renderLoveLetterAccent('flower-crown', 2, c, cx, cy); break;
      case 'fcrown-crown-gems': out += renderLoveLetterAccent('flower-crown', 3, c, cx, cy); break;

      // ── Romantic love-letter additions ──

      case 'coffee-mini-beans': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_AccentInner('coffee', 0, c, cx, cy)}</g>`; break;
      case 'coffee-steam-curls': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_AccentInner('coffee', 1, c, cx, cy)}</g>`; break;
      case 'coffee-spoon-kisses': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_AccentInner('coffee', 2, c, cx, cy)}</g>`; break;
      case 'coffee-saucer-dots': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderCoffee_AccentInner('coffee', 3, c, cx, cy)}</g>`; break;
      case 'moonlit-mini-lanterns': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_AccentInner('moonlit', 0, c, cx, cy)}</g>`; break;
      case 'moonlit-small-stars': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_AccentInner('moonlit', 1, c, cx, cy)}</g>`; break;
      case 'moonlit-flower-bursts': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_AccentInner('moonlit', 2, c, cx, cy)}</g>`; break;
      case 'moonlit-vine-curls': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderMoonlit_AccentInner('moonlit', 3, c, cx, cy)}</g>`; break;
      case 'flowers-petal-sprigs': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_AccentInner('flowers', 0, c, cx, cy)}</g>`; break;
      case 'flowers-ribbon-ties': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_AccentInner('flowers', 1, c, cx, cy)}</g>`; break;
      case 'flowers-seal-dots': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_AccentInner('flowers', 2, c, cx, cy)}</g>`; break;
      case 'flowers-leaf-pairs': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderFlowers_AccentInner('flowers', 3, c, cx, cy)}</g>`; break;
      case 'velvet-pearls': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_AccentInner('velvet', 0, c, cx, cy)}</g>`; break;
      case 'velvet-mini-bows': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_AccentInner('velvet', 1, c, cx, cy)}</g>`; break;
      case 'velvet-soft-knots': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_AccentInner('velvet', 2, c, cx, cy)}</g>`; break;
      case 'velvet-locket-sparks': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderVelvet_AccentInner('velvet', 3, c, cx, cy)}</g>`; break;
      case 'constellation-mini-stars': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_AccentInner('constellation', 0, c, cx, cy)}</g>`; break;
      case 'constellation-comet-tails': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_AccentInner('constellation', 1, c, cx, cy)}</g>`; break;
      case 'constellation-spark-crosses': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_AccentInner('constellation', 2, c, cx, cy)}</g>`; break;
      case 'constellation-link-dots': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderConstellation_AccentInner('constellation', 3, c, cx, cy)}</g>`; break;
      case 'roses-mini-petals': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_AccentInner('roses', 0, c, cx, cy)}</g>`; break;
      case 'roses-rosebuds': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_AccentInner('roses', 1, c, cx, cy)}</g>`; break;
      case 'roses-silk-bows': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_AccentInner('roses', 2, c, cx, cy)}</g>`; break;
      case 'roses-leaf-pairs': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderRoses_AccentInner('roses', 3, c, cx, cy)}</g>`; break;
      case 'handwritten-ink-dots': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_AccentInner('handwritten', 0, c, cx, cy)}</g>`; break;
      case 'handwritten-mini-hearts': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_AccentInner('handwritten', 1, c, cx, cy)}</g>`; break;
      case 'handwritten-pen-flicks': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_AccentInner('handwritten', 2, c, cx, cy)}</g>`; break;
      case 'handwritten-comma-curls': out += `<g stroke-linecap="round" stroke-linejoin="round">${renderHandwritten_AccentInner('handwritten', 3, c, cx, cy)}</g>`; break;

      // ── September Sparkle (birthday countdown) ──
      case 'septspark-stars':
        out += `<polygon points="${cx},${cy-6} ${cx+2},${cy-2} ${cx+6},${cy-2} ${cx+3},${cy+1} ${cx+4},${cy+6} ${cx},${cy+3} ${cx-4},${cy+6} ${cx-3},${cy+1} ${cx-6},${cy-2} ${cx-2},${cy-2}" fill="${c}" opacity="0.78"/>`; break;
      case 'septspark-confetti':
        out += `<rect x="${cx-4}" y="${cy-2}" width="8" height="4" rx="1" transform="rotate(25 ${cx} ${cy})" fill="${c}" opacity="0.76"/>`; break;
      case 'septspark-sparkle-bursts':
        out += `<path d="M${cx},${cy-7} V${cy+7} M${cx-7},${cy} H${cx+7} M${cx-5},${cy-5} L${cx+5},${cy+5} M${cx-5},${cy+5} L${cx+5},${cy-5}" stroke="${c}" stroke-width="1.6" opacity="0.72"/>`; break;
      case 'septspark-ribbons':
        out += `<path d="M${cx-6},${cy+5} Q${cx-1},${cy-6} ${cx+6},${cy-3} Q${cx+5},${cy+6} ${cx-6},${cy+5}Z" fill="${c}" opacity="0.75"/>`; break;

      // ── Wrapped With Love (birthday countdown) ──
      case 'wraplove-bows':
        out += `<path d="M${cx-6},${cy} C${cx-2},${cy-6} ${cx+2},${cy-6} ${cx+6},${cy} C${cx+2},${cy+6} ${cx-2},${cy+6} ${cx-6},${cy}Z" fill="${c}" opacity="0.76"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.8"/>`; break;
      case 'wraplove-tags':
        out += `<path d="M${cx-6},${cy-4} H${cx+3} L${cx+7},${cy} L${cx+3},${cy+4} H${cx-6}Z" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.74"/><circle cx="${cx-3}" cy="${cy}" r="2.6" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.7"/>`; break;
      case 'wraplove-hearts':
        out += `<path d="M${cx},${cy+6} C${cx-9},${cy-2} ${cx-4},${cy-9} ${cx},${cy-4} C${cx+4},${cy-9} ${cx+9},${cy-2} ${cx},${cy+6}Z" fill="${c}" opacity="0.78"/>`; break;
      case 'wraplove-ribbon-curls':
        out += `<path d="M${cx-6},${cy-4} Q${cx},${cy-10} ${cx+6},${cy-4} Q${cx},${cy+2} ${cx-6},${cy-4}Z M${cx-6},${cy+4} Q${cx},${cy+10} ${cx+6},${cy+4} Q${cx},${cy-2} ${cx-6},${cy+4}Z" fill="${c}" opacity="0.72"/>`; break;

      // ── Balloons & Kisses (birthday countdown, bold sticker) ──
      case 'balloonkiss-kiss-marks':
        out += `<path d="M${cx-5+2.5},${cy+3} Q${cx-2+2.5},${cy-4+3} ${cx+2.5},${cy+3} Q${cx+2+2.5},${cy-4+3} ${cx+5+2.5},${cy+3} Q${cx+2+2.5},${cy+2+3} ${cx+2.5},${cy+1+3} Q${cx-2+2.5},${cy+2+3} ${cx-5+2.5},${cy+3}Z" fill="#172033" opacity="0.9"/>` +
               `<path d="M${cx-5},${cy} Q${cx-2},${cy-4} ${cx},${cy} Q${cx+2},${cy-4} ${cx+5},${cy} Q${cx+2},${cy+2} ${cx},${cy+1} Q${cx-2},${cy+2} ${cx-5},${cy}Z" fill="${c}" stroke="#fff4d6" stroke-width="2.4" paint-order="stroke" opacity="0.92"/>`; break;
      case 'balloonkiss-balloon-dots':
        out += `<ellipse cx="${cx+2.5}" cy="${cy+3}" rx="5" ry="6.5" fill="#172033" opacity="0.9"/>` +
               `<ellipse cx="${cx}" cy="${cy}" rx="5" ry="6.5" fill="${c}" stroke="#fff4d6" stroke-width="2" paint-order="stroke" opacity="0.92"/>` +
               `<path d="M${cx},${cy+6.5} L${cx},${cy+11}" stroke="#172033" stroke-width="1.6"/>`; break;
      case 'balloonkiss-confetti-badges':
        out += `<rect x="${cx-4+2.5}" y="${cy-2+3}" width="8" height="4" rx="1" transform="rotate(20 ${cx+2.5} ${cy+3})" fill="#172033" opacity="0.9"/>` +
               `<rect x="${cx-4}" y="${cy-2}" width="8" height="4" rx="1" transform="rotate(20 ${cx} ${cy})" fill="${c}" stroke="#fff4d6" stroke-width="1.6" paint-order="stroke" opacity="0.92"/>`; break;
      case 'balloonkiss-star-badges':
        out += `<polygon points="${cx+2.5},${cy-6+3} ${cx+2+2.5},${cy-2+3} ${cx+6+2.5},${cy-2+3} ${cx+3+2.5},${cy+1+3} ${cx+4+2.5},${cy+6+3} ${cx+2.5},${cy+3+3} ${cx-4+2.5},${cy+6+3} ${cx-3+2.5},${cy+1+3} ${cx-6+2.5},${cy-2+3} ${cx-2+2.5},${cy-2+3}" fill="#172033" opacity="0.9"/>` +
               `<polygon points="${cx},${cy-6} ${cx+2},${cy-2} ${cx+6},${cy-2} ${cx+3},${cy+1} ${cx+4},${cy+6} ${cx},${cy+3} ${cx-4},${cy+6} ${cx-3},${cy+1} ${cx-6},${cy-2} ${cx-2},${cy-2}" fill="${c}" stroke="#fff4d6" stroke-width="2" paint-order="stroke" opacity="0.92"/>`; break;

      // ── Birthday Eve Wishes (birthday countdown) ──
      case 'candleeve-flames':
        out += `<path d="M${cx},${cy-6} C${cx-3},${cy-2} ${cx-3},${cy+2} ${cx},${cy+6} C${cx+3},${cy+2} ${cx+3},${cy-2} ${cx},${cy-6}Z" fill="${c}" opacity="0.78"/>`; break;
      case 'candleeve-stars':
        out += `<polygon points="${cx},${cy-6} ${cx+2},${cy-2} ${cx+6},${cy-2} ${cx+3},${cy+1} ${cx+4},${cy+6} ${cx},${cy+3} ${cx-4},${cy+6} ${cx-3},${cy+1} ${cx-6},${cy-2} ${cx-2},${cy-2}" fill="${c}" opacity="0.76"/>`; break;
      case 'candleeve-wish-sparkles':
        out += `<path d="M${cx},${cy-7} V${cy+7} M${cx-7},${cy} H${cx+7}" stroke="${c}" stroke-width="1.8" opacity="0.72"/><circle cx="${cx}" cy="${cy}" r="2.6" fill="${c}" opacity="0.7"/>`; break;
      case 'candleeve-moons':
        out += `<path d="M${cx+3},${cy-7} A7,7 0 1,0 ${cx+5},${cy+6} A5.5,5.5 0 1,1 ${cx+3},${cy-7}Z" fill="${c}" opacity="0.78"/>`; break;

      // ── Fatema's Birthday (birthday countdown, bold sticker) ──
      case 'fbday-confetti-badges':
        out += `<rect x="${cx-4+2.5}" y="${cy-2+3}" width="8" height="4.4" rx="1" transform="rotate(-18 ${cx+2.5} ${cy+3})" fill="#172033" opacity="0.9"/>` +
               `<rect x="${cx-4}" y="${cy-2}" width="8" height="4.4" rx="1" transform="rotate(-18 ${cx} ${cy})" fill="${c}" stroke="#fff4d6" stroke-width="1.6" paint-order="stroke" opacity="0.92"/>`; break;
      case 'fbday-star-badges':
        out += `<polygon points="${cx+2.5},${cy-6+3} ${cx+2+2.5},${cy-2+3} ${cx+6+2.5},${cy-2+3} ${cx+3+2.5},${cy+1+3} ${cx+4+2.5},${cy+6+3} ${cx+2.5},${cy+3+3} ${cx-4+2.5},${cy+6+3} ${cx-3+2.5},${cy+1+3} ${cx-6+2.5},${cy-2+3} ${cx-2+2.5},${cy-2+3}" fill="#172033" opacity="0.9"/>` +
               `<polygon points="${cx},${cy-6} ${cx+2},${cy-2} ${cx+6},${cy-2} ${cx+3},${cy+1} ${cx+4},${cy+6} ${cx},${cy+3} ${cx-4},${cy+6} ${cx-3},${cy+1} ${cx-6},${cy-2} ${cx-2},${cy-2}" fill="${c}" stroke="#fff4d6" stroke-width="2" paint-order="stroke" opacity="0.92"/>`; break;
      case 'fbday-heart-badges':
        out += `<path d="M${cx+2.5},${cy+6+3} C${cx-6+2.5},${cy+3} ${cx-4+2.5},${cy-4+3} ${cx+2.5},${cy+3} C${cx+4+2.5},${cy-4+3} ${cx+6+2.5},${cy+3} ${cx+2.5},${cy+6+3}Z" fill="#172033" opacity="0.9"/>` +
               `<path d="M${cx},${cy+6} C${cx-6},${cy} ${cx-4},${cy-4} ${cx},${cy} C${cx+4},${cy-4} ${cx+6},${cy} ${cx},${cy+6}Z" fill="${c}" stroke="#fff4d6" stroke-width="2" paint-order="stroke" opacity="0.92"/>`; break;
      case 'fbday-candle-badges':
        out += `<rect x="${cx-2+2.5}" y="${cy-5+3}" width="4" height="10" rx="1" fill="#172033" opacity="0.9"/><path d="M${cx+2.5},${cy-5+3} C${cx-1+2.5},${cy-8+3} ${cx-1+2.5},${cy-11+3} ${cx+2.5},${cy-13+3} C${cx+1+2.5},${cy-11+3} ${cx+1+2.5},${cy-8+3} ${cx+2.5},${cy-5+3}Z" fill="#172033" opacity="0.9"/>` +
               `<rect x="${cx-2}" y="${cy-5}" width="4" height="10" rx="1" fill="${c}" stroke="#fff4d6" stroke-width="1.6" paint-order="stroke" opacity="0.92"/><path d="M${cx},${cy-5} C${cx-1},${cy-8} ${cx-1},${cy-11} ${cx},${cy-13} C${cx+1},${cy-11} ${cx+1},${cy-8} ${cx},${cy-5}Z" fill="${c}" stroke="#fff4d6" stroke-width="1.4" paint-order="stroke" opacity="0.9"/>`; break;

      // ── Italian Dolce Vita ──
      case 'italian-basil-leaf':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="3" ry="5" fill="${c}" opacity="0.8"/><path d="M${cx-1},${cy-2} L${cx+1},${cy+2}" stroke="white" stroke-width="1" opacity="0.5"/>`; break;
      case 'italian-wine-drop':
        out += `<path d="M${cx},${cy-4} L${cx-2},${cy+2} Q${cx},${cy+4} ${cx+2},${cy+2} Z" fill="${c}" opacity="0.8"/>`; break;
      case 'italian-olive-cluster':
        out += `<circle cx="${cx-2.5}" cy="${cy-2}" r="2.5" fill="${c}" opacity="0.8"/><circle cx="${cx+2.5}" cy="${cy-2}" r="2.5" fill="${c}" opacity="0.8"/><circle cx="${cx}" cy="${cy+3}" r="2.5" fill="${c}" opacity="0.8"/>`; break;
      case 'italian-pasta-dot':
        out += `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}" opacity="0.7"/><circle cx="${cx}" cy="${cy}" r="1.5" fill="white" opacity="0.4"/>`; break;

      // ── Indian Masala Magic ──
      case 'indian-cardamom-seed':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="2.5" ry="4" fill="${c}" opacity="0.8"/><path d="M${cx},${cy-2} L${cx},${cy+3}" stroke="white" stroke-width="0.8" opacity="0.4"/>`; break;
      case 'indian-chai-drop':
        out += `<path d="M${cx},${cy-3.5} L${cx-2},${cy+1.5} Q${cx},${cy+3.5} ${cx+2},${cy+1.5} Z" fill="${c}" opacity="0.8"/>`; break;
      case 'indian-saffron-strand':
        out += `<path d="M${cx-4},${cy} L${cx+4},${cy}" stroke="${c}" stroke-width="2.5" opacity="0.8"/><line x1="${cx-4}" y1="${cy-2}" x2="${cx+4}" y2="${cy-2}" stroke="${c}" stroke-width="1" opacity="0.4"/>`; break;
      case 'indian-spice-dot':
        out += `<circle cx="${cx}" cy="${cy}" r="2" fill="${c}" opacity="0.8"/>`; break;

      // ── Mediterranean Grace ──
      case 'med-olive-berry':
        out += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${c}" opacity="0.8"/><circle cx="${cx}" cy="${cy}" r="2" fill="white" opacity="0.3"/>`; break;
      case 'med-lemon-drop':
        out += `<circle cx="${cx}" cy="${cy-2}" r="3" fill="${c}" opacity="0.8"/><path d="M${cx},${cy+1} L${cx},${cy+5}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`; break;
      case 'med-feta-speck':
        out += `<rect x="${cx-2}" y="${cy-1.5}" width="4" height="3" fill="${c}" opacity="0.7"/><rect x="${cx-1}" y="${cy+1.5}" width="2" height="2" fill="${c}" opacity="0.7"/>`; break;
      case 'med-branch-leaf':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="2.5" ry="4" fill="${c}" opacity="0.7" transform="rotate(35 ${cx} ${cy})"/><path d="M${cx-1},${cy-3} L${cx+1},${cy+3}" stroke="white" stroke-width="0.8" opacity="0.4"/>`; break;

      // ── Mexican Fiesta ──
      case 'mexican-chili-seed':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="1.5" ry="2.5" fill="${c}" opacity="0.7"/><circle cx="${cx}" cy="${cy}" r="1" fill="white" opacity="0.3"/>`; break;
      case 'mexican-lime-drop':
        out += `<circle cx="${cx}" cy="${cy-2}" r="2.5" fill="${c}" opacity="0.8"/><path d="M${cx},${cy+1} L${cx},${cy+4}" stroke="white" stroke-width="1" opacity="0.45"/>`; break;
      case 'mexican-cilantro-sprig':
        out += `<path d="M${cx},${cy+2} L${cx-2},${cy-2} M${cx},${cy+2} L${cx+2},${cy-2} M${cx},${cy+2} L${cx},${cy-3}" stroke="${c}" stroke-width="1.5" opacity="0.7" stroke-linecap="round"/>`; break;
      case 'mexican-avocado-pit':
        out += `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}" opacity="0.8"/><circle cx="${cx}" cy="${cy}" r="1.5" fill="white" opacity="0.35"/>`; break;

      // ── Middle Eastern Spice Route ──
      case 'me-pomegranate-seed':
        out += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${c}" opacity="0.8"/><path d="M${cx-1.5},${cy} H${cx+1.5}" stroke="white" stroke-width="0.8" opacity="0.4"/>`; break;
      case 'me-pistachio-shell':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="2.5" ry="4" fill="${c}" opacity="0.8"/><path d="M${cx-1.5},${cy} L${cx+1.5},${cy}" stroke="white" stroke-width="1" opacity="0.4"/>`; break;
      case 'me-zaatar-speck':
        out += `<circle cx="${cx}" cy="${cy}" r="1.5" fill="${c}" opacity="0.7"/>`; break;
      case 'me-date-drop':
        out += `<ellipse cx="${cx}" cy="${cy}" rx="2" ry="3.5" fill="${c}" opacity="0.8"/><path d="M${cx},${cy-2} L${cx},${cy+2}" stroke="white" stroke-width="0.8" opacity="0.4"/>`; break;

      // ── Entertainment date nights ──
      case 'hfhouse-microphone':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-2-4Q0-5 2-4V0Q0 2-2 0Z M-1 1H1V4H-1Z', 'M-2-2H2', c, 1, 1.6)}</g>`; break;
      case 'hfhouse-vote-slip':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-3-4H3V4H-3Z', 'M-1-1L0 1L2-2', c, 1, 1.6)}</g>`; break;
      case 'hfhouse-key':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-3-4H1V0H-1V4H-3Z M-1 2H2V4H-1Z', 'M-1-2H0', c, 1, 1.6)}</g>`; break;
      case 'hfhouse-warning-bolt':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M0-4H3L1-1H3L-2 4L-1 1H-3Z', '', c, 1, 1.6)}</g>`; break;
      case 'watchdate-play':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-3-4L4 0L-3 4Z', '', c, 1, 1.6)}</g>`; break;
      case 'watchdate-pause':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-3-4H-1V4H-3Z M1-4H3V4H1Z', '', c, 1, 1.6)}</g>`; break;
      case 'watchdate-kernel':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-3 1Q-5-2-2-3Q0-6 2-3Q5-3 4 0L2 4H-2Z', 'M-1 1L1 2', c, 1, 1.6)}</g>`; break;
      case 'watchdate-episode-ticket':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-4-3H4V-1Q1 0 4 1V3H-4V1Q-1 0-4-1Z', 'M0-1V1', c, 1, 1.6)}</g>`; break;
      case 'soapduet-teardrop':
        out += `<path d="M${cx} ${cy-4}Q${cx+6} ${cy+4} ${cx} ${cy+4}Q${cx-6} ${cy+4} ${cx} ${cy-4}Z" fill="${c}"/>`; break;
      case 'soapduet-broken-dialogue':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-4-3H4V2H1L-2 4V2H-4Z" fill="${c}"/><path d="M0-3L-1-1L1 0L0 2" fill="none" stroke="#fff4d6" stroke-width="1.5"/></g>`; break;
      case 'soapduet-phone-ring':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-2-4H2V4H-2Z" fill="${c}"/><path d="M-5-2L-6 0L-5 2 M5-2L6 0L5 2" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/></g>`; break;
      case 'soapduet-exclamation':
        out += `<g transform="translate(${cx} ${cy})" fill="${c}"><path d="M-1.5-5H1.5L1-1H-1Z"/><circle cy="3" r="2.5"/></g>`; break;
      case 'koffeeduet-quotation':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-4-3H-1V1L-4 4V2L-3 1H-4Z M1-3H4V1L1 4V2L2 1H1Z', '', c, 1, 1.6)}</g>`; break;
      case 'koffeeduet-rating-paddle':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-3-4H3V1H1V4H-1V1H-3Z', 'M-1-2L1-2', c, 1, 1.6)}</g>`; break;
      case 'koffeeduet-mic-head':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M-3-3Q0-6 3-3V1H1V4H-1V1H-3Z', 'M-2-2L2 0 M-2 0L1-3', c, 1, 1.6)}</g>`; break;
      case 'koffeeduet-gossip-burst':
        out += `<g transform="translate(${cx} ${cy})">${renderShowSticker('M0-4L1-2L4-3L3 0L4 3L1 2L0 4L-1 2L-4 3L-3 0L-4-3L-1-2Z', '', c, 1, 1.6)}</g>`; break;

      case 'kmkt-bike-key':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"><circle cx="-2" cy="-2" r="2.7"/><path d="M0 0L4 4 M2 2L4 0"/></g>`; break;
      case 'kmkt-wheel':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.6"><circle r="4.3"/><path d="M-3-3L3 3 M3-3L-3 3 M0-4V4 M-4 0H4"/></g>`; break;
      case 'kmkt-game-buttons':
        out += `<g transform="translate(${cx} ${cy})" fill="${c}"><rect x="-1.7" y="-5" width="3.4" height="10" rx="1"/><rect x="-5" y="-1.7" width="10" height="3.4" rx="1"/></g>`; break;
      case 'kmkt-bookmark':
        out += `<path d="M${cx-3} ${cy-5}H${cx+3}V${cy+5}L${cx} ${cy+2}L${cx-3} ${cy+5}Z" fill="${c}"/>`; break;
      case 'mzht-key-fob':
        out += `<g transform="translate(${cx} ${cy})"><rect x="-3" y="-4" width="6" height="8" rx="2" fill="${c}"/><path d="M-1-1H1 M0 4V6" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'mzht-pulse':
        out += `<path d="M${cx-5} ${cy}H${cx-2}L${cx-1} ${cy-4}L${cx+1} ${cy+4}L${cx+2} ${cy}H${cx+5}" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`; break;
      case 'mzht-coat-button':
        out += `<g transform="translate(${cx} ${cy})"><circle r="4" fill="${c}"/><path d="M-1.5-1.5L1.5 1.5 M1.5-1.5L-1.5 1.5" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'mzht-medical-cross':
        out += `<path d="M${cx-2} ${cy-5}H${cx+2}V${cy-2}H${cx+5}V${cy+2}H${cx+2}V${cy+5}H${cx-2}V${cy+2}H${cx-5}V${cy-2}H${cx-2}Z" fill="${c}"/>`; break;
      case 'terebin-tassel':
        out += `<g transform="translate(${cx} ${cy})" stroke="${c}" stroke-width="1.7" stroke-linecap="round"><path d="M0-5V-2 M-2 0L-3 5 M0 0V5 M2 0L3 5"/><path d="M-3-2H3V1H-3Z" fill="${c}"/></g>`; break;
      case 'terebin-pen-nib':
        out += `<g transform="translate(${cx} ${cy})"><path d="M0-5L4 1L0 5L-4 1Z" fill="${c}"/><path d="M0-3V2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'terebin-pool-ripple':
        out += `<path d="M${cx-5} ${cy-2}Q${cx-2} ${cy-5} ${cx+1} ${cy-2}T${cx+5} ${cy-2} M${cx-5} ${cy+3}Q${cx-2} ${cy} ${cx+1} ${cy+3}T${cx+5} ${cy+3}" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`; break;
      case 'terebin-carving':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.7"><path d="M-4 4V-1Q-4-4 0-5Q4-4 4-1V4Z M0-3V3"/></g>`; break;
      case 'den-message-bubble':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5-4H5V2H0L-3 5V2H-5Z" fill="${c}"/><path d="M-2-1H2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'den-cloth-fringe':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"><path d="M-4-3Q0-1 4-3 M-3-2L-4 4 M0-1V5 M3-2L4 4"/></g>`; break;
      case 'den-lamp-glow':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"><path d="M-3 2Q-4-3 0-4Q4-3 3 2Z M-1 5H1 M-6-2L-5-1 M6-2L5-1"/></g>`; break;
      case 'den-cuff':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5-4H5L3 4H-3Z" fill="${c}"/><path d="M-3 0H3 M0 2H1" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'gamedates-photo-pair':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5-5H2V2H-5Z M-1-1H6V6H-1Z" fill="${c}"/><path d="M-3-3H0V0 M1 1H4V4" fill="none" stroke="#fffaf4" stroke-width="1.3"/></g>`; break;
      case 'gamedates-halfway-heart':
        out += `<g transform="translate(${cx} ${cy})"><path d="M0 5C-10-1-5-8 0-3C5-8 10-1 0 5Z" fill="${c}"/><path d="M0-3V4" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'gamedates-ludo-pawn':
        out += `<g transform="translate(${cx} ${cy})" fill="${c}"><circle cy="-3" r="2.7"/><path d="M-2-1H2L3 3Q5 3 5 5H-5Q-5 3-3 3Z"/></g>`; break;
      case 'gamedates-cipher-letters':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6 4L-3-4L0 4 M-5 1H-1 M2-4V4 M6-4V4 M2 0H6" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`; break;

      case 'cinemadate-glasses':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"><path d="M-6-2H-1V3H-6Z M1-2H6V3H1Z M-1 0H1 M-6-2L-7-4 M6-2L7-4"/></g>`; break;
      case 'cinemadate-kernel':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-4 4Q-7 0-3-2Q-4-7 0-4Q5-7 5-2Q8 2 4 4Z" fill="${c}"/><path d="M-2 2L0-1L2 2" fill="none" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'cinemadate-ticket-stub':
        out += `<g transform="translate(${cx} ${cy}) rotate(-18)"><path d="M-6-4H6V-1Q2 0 6 1V4H-6V1Q-2 0-6-1Z" fill="${c}"/><path d="M1-2V2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'cinemadate-projector':
        out += `<g transform="translate(${cx} ${cy})" fill="${c}"><circle cx="-3" cy="-3" r="2.5"/><circle cx="3" cy="-3" r="2.5"/><path d="M-5-1H4V5H-5Z M4 0L7-2V5L4 3Z"/></g>`; break;
      case 'bistrodate-fork':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"><path d="M-3-5V-1Q-3 2 0 2Q3 2 3-1V-5 M0-5V6"/></g>`; break;
      case 'bistrodate-napkin':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6 4L0-6L6 4Z" fill="${c}"/><path d="M0-2L-1 2H3" fill="none" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'bistrodate-menu':
        out += `<g transform="translate(${cx} ${cy}) rotate(10)"><rect x="-4" y="-6" width="8" height="12" rx="1" fill="${c}"/><path d="M-2-2H2 M-2 1H2 M-2 4H0" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'bistrodate-spoon':
        out += `<g transform="translate(${cx} ${cy}) rotate(25)" fill="${c}"><ellipse cy="-3" rx="3" ry="4"/><rect x="-1" y="0" width="2" height="7" rx="1"/></g>`; break;
      case 'parkdate-footprints':
        out += `<g transform="translate(${cx} ${cy}) rotate(-15)" fill="${c}"><ellipse cx="-3" cy="-2" rx="2.5" ry="4"/><ellipse cx="3" cy="2" rx="2.5" ry="4"/></g>`; break;
      case 'parkdate-acorn':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-4-1H4Q4 4 0 6Q-4 4-4-1Z M-5-1Q-5-5 0-5Q5-5 5-1Z" fill="${c}"/><path d="M0-5L2-7 M-3-1H3" stroke="${c}" stroke-width="1.7"/><path d="M-3-1H3" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'parkdate-kite-tail':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"><path d="M0-6Q-4-2 0 1T0 6 M-4-4L2-2 M-2 2L4 4"/></g>`; break;
      case 'parkdate-leaf':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5 5Q-7-5 5-6Q8 4-5 5Z" fill="${c}"/><path d="M-3 3L3-3" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'fairdate-wristband':
        out += `<g transform="translate(${cx} ${cy}) rotate(-25)"><path d="M-7-3H2V-4H6V4H2V3H-7Z" fill="${c}"/><path d="M2-2V2 M-4 0H-1" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'fairdate-pennant':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-4-5L6-2L-4 2Z" fill="${c}"/><path d="M-4-6V6" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/></g>`; break;
      case 'fairdate-admit-ticket':
        out += `<g transform="translate(${cx} ${cy}) rotate(18)"><path d="M-5-5H5L4-2L5 0L4 2L5 5H-5L-4 2L-5 0L-4-2Z" fill="${c}"/><path d="M-2-2H2 M-2 2H2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'fairdate-carousel-pole':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-2-6H2V6H-2Z" fill="${c}"/><path d="M-2-3L2-5 M-2 2L2 0 M-2 6L2 4" stroke="#fffaf4" stroke-width="1.5"/><path d="M-4 6H4" stroke="${c}" stroke-width="1.8"/></g>`; break;
      case 'paintdate-paint-blob':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5-1Q-7-6-2-4Q1-8 3-3Q8-4 5 1Q8 5 2 4Q0 8-2 4Q-7 6-5-1Z" fill="${c}"/></g>`; break;
      case 'paintdate-tape-tab':
        out += `<g transform="translate(${cx} ${cy}) rotate(-25)"><path d="M-6-4L-4-3L-2-4L0-3L2-4L4-3L6-4V4L4 3L2 4L0 3L-2 4L-4 3L-6 4Z" fill="${c}"/><path d="M-3 0H3" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'paintdate-pencil':
        out += `<g transform="translate(${cx} ${cy}) rotate(35)"><path d="M-2-6H2V3L0 7L-2 3Z" fill="${c}"/><path d="M-2-3H2 M0-1V3" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'paintdate-bristle-fan':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-5L-3 2H3L6-5Z M-2 2H2V6H-2Z" fill="${c}"/><path d="M-2-3L-1 0 M2-3L1 0" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;

      case 'auckland-pencil':
        out += `<g transform="translate(${cx} ${cy}) rotate(-35)"><path d="M-2-6H2V3L0 7L-2 3Z" fill="${c}"/><path d="M-2-3H2 M0 0V3" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'auckland-shell':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6 1Q-8-6 0-6Q8-6 6 1L2 6H-2Z" fill="${c}"/><path d="M0-3V3 M-4-2L-1 3 M4-2L1 3" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'auckland-bookmark':
        out += `<g transform="translate(${cx} ${cy}) rotate(12)"><path d="M-4-6H4V6L0 3L-4 6Z" fill="${c}"/><path d="M-2-2H2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'auckland-fern-tip':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"><path d="M-3 6L3-6 M-1 2L-5-1 M-1 2L4 0 M1-2L-3-5 M1-2L5-4"/></g>`; break;
      case 'seattle-raindrop':
        out += `<g transform="translate(${cx} ${cy})"><path d="M0-7Q9 3 3 6Q-7 10-5 1Z" fill="${c}"/><path d="M-2 1Q-4 4-1 4" fill="none" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'seattle-boarding-pass':
        out += `<g transform="translate(${cx} ${cy}) rotate(-15)"><path d="M-7-4H7V4H-7Z" fill="${c}"/><path d="M2-3V3 M-5-1H-1 M-5 2H-2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'seattle-pine':
        out += `<g transform="translate(${cx} ${cy})"><path d="M0-7L5-1H3L7 4H1V7H-1V4H-7L-3-1H-5Z" fill="${c}"/></g>`; break;
      case 'seattle-mooring-cleat':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-3H7L4 0H2V4H6V6H-6V4H-2V0H-4Z" fill="${c}"/></g>`; break;
      case 'mumbai-train-ticket':
        out += `<g transform="translate(${cx} ${cy}) rotate(15)"><path d="M-5-6H5V6H-5Z" fill="${c}"/><path d="M-2-3H2 M-2 0H2 M-2 3H0" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'mumbai-snack-plate':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-4-1V-3Q0-8 4-3V-1Z M-4 1H4V3H-4Z M-7 5Q0 2 7 5Q0 9-7 5Z" fill="${c}"/><path d="M-2-3H2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'mumbai-direction-arrow':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-3H1V-6L7 0L1 6V3H-7Z" fill="${c}"/></g>`; break;
      case 'mumbai-seagull':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M-7 2Q-4-4 0 1Q4-4 7 2"/></g>`; break;
      case 'london-tour-ticket':
        out += `<g transform="translate(${cx} ${cy}) rotate(-20)"><path d="M-7-4H7V-1L5 0L7 1V4H-7V1L-5 0L-7-1Z" fill="${c}"/><path d="M-2-2V2 M2-2V2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'london-shopping-bag':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5-2H5L6 6H-6Z" fill="${c}"/><path d="M-3-2V-4Q0-8 3-4V-2" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M-2 2H2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'london-eye-capsule':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-1Q-6-5 0-5Q6-5 6-1V3Q0 7-6 3Z" fill="${c}"/><path d="M-3-2V2 M1-2V2 M-3-1H3" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'london-clock-hands':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M0-6V0L5 3 M-6 0H-4 M0 5V7 M5-4L4-3"/></g>`; break;
      case 'egypt-papyrus':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-5L0-1L6-5L3 1H1V7H-1V1H-3Z" fill="${c}"/><path d="M0-5V0" stroke="${c}" stroke-width="1.8"/></g>`; break;
      case 'egypt-museum-label':
        out += `<g transform="translate(${cx} ${cy}) rotate(-8)"><rect x="-6" y="-4" width="12" height="8" rx="1" fill="${c}"/><path d="M-3-1H3 M-3 2H1" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'egypt-boat-pennant':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-3-5L7-2L-3 2Z" fill="${c}"/><path d="M-3-6V6L2 6" fill="none" stroke="${c}" stroke-width="1.8"/></g>`; break;
      case 'egypt-arch-niche':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5 6V-1Q0-10 5-1V6Z M-2 4V0Q0-4 2 0V4Z" fill="${c}" fill-rule="evenodd"/></g>`; break;

      case 'windowseat-seatbelt':
        out += `<g transform="translate(${cx} ${cy}) rotate(-25)"><path d="M-7-2H-3V-4H3V-2H7V2H3V4H-3V2H-7Z M-1-2H1V2H-1Z" fill="${c}" fill-rule="evenodd"/></g>`; break;
      case 'windowseat-wingtip':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7 4L5-2L7-7L2-4L-1-2L-7 0Z" fill="${c}"/></g>`; break;
      case 'windowseat-bag-tag':
        out += `<g transform="translate(${cx} ${cy}) rotate(25)"><path d="M-4-3L0-7L4-3V6H-4Z" fill="${c}"/><path d="M0-4V-2 M-2 1H2 M-2 4H2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'windowseat-cabin-vent':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-4Q0-7 6-4V4Q0 7-6 4Z" fill="${c}"/><path d="M-3-2H3 M-3 1H3 M-2 4H2" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'sweetstops-spoon-pair':
        out += `<g transform="translate(${cx} ${cy}) rotate(25)" fill="${c}"><ellipse cx="-3" cy="-3" rx="2.4" ry="3.3"/><ellipse cx="3" cy="-3" rx="2.4" ry="3.3"/><path d="M-4-1H-2V7H-4Z M2-1H4V7H2Z"/></g>`; break;
      case 'sweetstops-chocolate-shard':
        out += `<g transform="translate(${cx} ${cy}) rotate(-15)"><path d="M-5-5H5L3 6H-5Z" fill="${c}"/><path d="M0-4V4 M-4-1H4 M-4 2H3" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'sweetstops-waffle-fan':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-4Q0-9 7-4L0 7Z" fill="${c}"/><path d="M-3-4L2 2 M2-5L-3 1 M-3 2H3" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'sweetstops-cream-dollop':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6 5Q-8 1-3-1Q-5-4 0-5L2-8Q8-3 4 0Q9 3 6 5Z" fill="${c}"/><path d="M-3 2Q0 0 3 1" fill="none" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'slowholiday-sunglasses':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-3H-1V2Q-4 7-7 2Z M1-3H7V2Q4 7 1 2Z" fill="${c}"/><path d="M-1-1H1 M-7-2L-9-4 M7-2L9-4" stroke="${c}" stroke-width="1.6"/></g>`; break;
      case 'slowholiday-rolled-towel':
        out += `<g transform="translate(${cx} ${cy}) rotate(-20)"><path d="M-6-4H3Q8-4 8 1Q8 5 3 5H-6Z" fill="${c}"/><path d="M2-2Q6-2 6 1Q6 3 3 3Q1 3 2 1 M-3-3V4" fill="none" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'slowholiday-pool-ladder':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"><path d="M-4 6V-4Q-4-8-7-5 M4 6V-4Q4-8 1-5 M-4-1H4 M-4 3H4"/></g>`; break;
      case 'slowholiday-parasol-fringe':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"><path d="M-6-4L6-2 M-5-3L-6 4 M-2-3L-2 5 M1-2L1 4 M4-2L5 3"/></g>`; break;
      case 'fivemore-closed-lashes':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"><path d="M-7-1Q-4 3-1-1 M1-1Q4 3 7-1 M-4 1V4 M4 1V4"/></g>`; break;
      case 'fivemore-fabric-flower':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-2-2Q-7-8-8-2Q-8 2-3 2Q-8 7-2 8Q2 8 2 3Q7 8 8 2Q8-2 3-2Q8-7 2-8Q-2-8-2-2Z" fill="${c}"/><path d="M-1 0H1" stroke="#fffaf4" stroke-width="2"/></g>`; break;
      case 'fivemore-seam-tab':
        out += `<g transform="translate(${cx} ${cy}) rotate(-12)"><path d="M-6-4H6V4H-6Z" fill="${c}"/><path d="M-3-2V2 M0-2V2 M3-2V2" stroke="#fffaf4" stroke-width="1.3"/></g>`; break;
      case 'fivemore-recline-lever':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5 4H-1L3-5Q5-7 7-4L3 6H-5Z" fill="${c}"/><path d="M-4 0V-3 M-6-1L-4-3L-2-1" fill="none" stroke="${c}" stroke-width="1.6"/></g>`; break;
      case 'littledetour-lock-handle':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5 6V2H-1V-5H6V-1H2V6Z" fill="${c}"/><path d="M-5 3H-2" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'littledetour-price-tag':
        out += `<g transform="translate(${cx} ${cy}) rotate(-30)"><path d="M-6-4H2L7 0L2 4H-6Z" fill="${c}"/><path d="M3-1V1 M-3-1H0 M-3 2H-1" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'littledetour-roof-pane':
        out += `<g transform="translate(${cx} ${cy})"><path d="M0-7L6-2V6H-6V-2Z M0-3L-3 0V3H3V0Z" fill="${c}" fill-rule="evenodd"/></g>`; break;
      case 'littledetour-flower-wrap':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-1L0 7L6-1L0 2Z M-5-3Q-7-7-3-6Q-1-9 1-5Q6-8 6-3L1 0Z" fill="${c}"/><path d="M-2 2L2 2" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;

      case 'sharedtable-ladle':
        out += `<g transform="translate(${cx} ${cy}) rotate(25)"><path d="M-1-8H2V1Q9 0 7 5Q2 10-3 5Q-5 1-1 1Z" fill="${c}"/></g>`; break;
      case 'sharedtable-serving-tongs':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M-6 6L-2-5Q0-8 2-5L6 6 M-7 3L-4 5 M4 5L7 3"/></g>`; break;
      case 'sharedtable-bowl-lid':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7 4Q-5-4-1-4V-7H2V-4Q6-3 7 4Z M-8 5H8V7H-8Z" fill="${c}"/></g>`; break;
      case 'sharedtable-chair-stool':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5-7H5V0H7V3H4V8H2V3H-2V8H-4V3H-7V0H-5Z" fill="${c}"/><path d="M-2-4H2" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'betterview-window-latch':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-3-7H2V-1H7V3H2V7H-3Z" fill="${c}"/><path d="M-1-4V-2" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'betterview-lift-buttons':
        out += `<g transform="translate(${cx} ${cy})"><rect x="-5" y="-8" width="10" height="16" rx="2" fill="${c}"/><path d="M-2-2L0-5L2-2 M-2 2L0 5L2 2" fill="none" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'betterview-facade-bracket':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-6H6V-3H-2V6H-6Z M-2 2L4-3L6-1L0 5Z" fill="${c}"/></g>`; break;
      case 'betterview-direction-marker':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-4H2V-7L8 0L2 7V4H-7Z" fill="${c}"/><path d="M-3-1H1" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'wearit-stitch-fan':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M0 6L-7-3 M0 6L-3-7 M0 6L3-7 M0 6L7-3 M-5 1H5"/></g>`; break;
      case 'wearit-cap-peak':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-1Q0-8 7-1L8 4Q0 9-8 4Z" fill="${c}"/><path d="M-4 3Q0 0 4 3" fill="none" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'wearit-eyelet-pair':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2"><ellipse cx="-4" cy="0" rx="2.5" ry="4"/><ellipse cx="4" cy="0" rx="2.5" ry="4"/><path d="M-1-5L1 5 M-1 5L1-5"/></g>`; break;
      case 'wearit-thread-cross':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M-6-6L6 6 M-6 6L6-6 M-5-7L-7-5 M5 7L7 5 M-7 5L-5 7 M5-7L7-5"/></g>`; break;
      case 'aftersunset-filament-bulb':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-3-7H3V-3Q9 2 4 6H-4Q-9 2-3-3Z" fill="${c}"/><path d="M-2 1L0 4L2 1 M-2-5H2" fill="none" stroke="#fffaf4" stroke-width="1.4"/></g>`; break;
      case 'aftersunset-pull-switch':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-5-7H5V-3H1V3H4V8H-4V3H-1V-3H-5Z" fill="${c}"/></g>`; break;
      case 'aftersunset-light-socket':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-6H6V0L3 3H-3L-6 0Z M-3 4H3V7H-3Z" fill="${c}"/><path d="M-4-3H4 M-3 0H3" stroke="#fffaf4" stroke-width="1.3"/></g>`; break;
      case 'aftersunset-reflection-dashes':
        out += `<g transform="translate(${cx} ${cy})" fill="${c}"><path d="M-2-8H2V-3H-2Z M-5-1H4V2H-5Z M-2 4H7V7H-2Z M-8 4H-5V7H-8Z"/></g>`; break;
      case 'morealbum-mounting-tab':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-6H7L-7 8Z M-3-2V1L0-2Z" fill="${c}" fill-rule="evenodd"/></g>`; break;
      case 'morealbum-binder-clip':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-1H6L4 7H-4Z" fill="${c}"/><path d="M-3-1L-5-6Q0-10 5-6L3-1" fill="none" stroke="${c}" stroke-width="1.8"/></g>`; break;
      case 'morealbum-page-number':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-6-7H2L6-3V7H-6Z" fill="${c}"/><path d="M1-7V-2H6 M-2 1L0-1V4 M-3 4H3" fill="none" stroke="#fffaf4" stroke-width="1.5"/></g>`; break;
      case 'morealbum-self-timer':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2"><circle cx="0" cy="1" r="6"/><path d="M0-5V1L3 3 M-2-8H2 M5-5L7-7"/></g>`; break;
      case 'foreverbegan-wall-star':
        out += `<g transform="translate(${cx} ${cy})"><path d="M0-8L2.5-5.5H5.5V-2.5L8 0L5.5 2.5V5.5H2.5L0 8L-2.5 5.5H-5.5V2.5L-8 0L-5.5-2.5V-5.5H-2.5Z" fill="${c}"/><circle cx="0" cy="0" r="2.5" fill="#fffaf4"/></g>`; break;
      case 'foreverbegan-sequin-chevron':
        out += `<g transform="translate(${cx} ${cy})"><path d="M-7-3L0 2L7-3V2L0 7L-7 2Z M-6-8L0-3.5L6-8V-4.5L0 0L-6-4.5Z" fill="${c}"/></g>`; break;
      case 'foreverbegan-filigree-scroll':
        out += `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M-7 5Q-7-6 0-6Q5-6 4-1Q3 2 0 1 M7-5Q7 6 0 6Q-5 6-4 1Q-3-2 0-1"/></g>`; break;
      case 'foreverbegan-henna-dots':
        out += `<g transform="translate(${cx} ${cy})" fill="${c}"><circle cx="0" cy="-4.5" r="2.8"/><circle cx="-4.8" cy="3.5" r="2.8"/><circle cx="4.8" cy="3.5" r="2.8"/></g>`; break;

    }
    if (motifScale !== 1) out += '</g>';
  }
  return out;
}

// ── Attribute dispatcher ──

function renderAttributeInner(attr, theme) {
  switch (attr.type) {
    case 'bg':     return renderBg(attr);
    case 'ring':   return renderRing(attr);
    case 'shape':  return renderShape(attr);
    case 'accent': return renderAccent(attr, theme && theme.highContrast === true ? (theme.softIllustration ? 1.25 : 1.6) : 1);
    default:       return '';
  }
}

// Layer order: bg → ring → accent → shape (back-to-front)
const LAYER_ORDER = { bg: 0, ring: 1, accent: 2, shape: 3 };

function sortAttributes(attributes) {
  return [...attributes].sort((a, b) => (LAYER_ORDER[a.type] || 0) - (LAYER_ORDER[b.type] || 0));
}

// ── Public API (signatures match what app.js expects) ──

function createTileSVG(tile, theme) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'tile-svg');
  svg.setAttribute('data-tile-index', tile.index);

  // Board-level background layer (not matchable, not removable)
  // White base + per-tile color tint = opaque backing; photo only shows when tile cleared
  let html = '';
  const highContrast = theme && theme.highContrast === true;
  const tintColor = tile.bgColor || (theme && theme.boardBg ? theme.boardBg.color : '#cccccc');
  html += `<rect x="0" y="0" width="100" height="100" rx="8" fill="white"/>`;
  html += `<rect x="0" y="0" width="100" height="100" rx="8" fill="${tintColor}" opacity="${highContrast ? 1 : 0.22}"/>`;
  if (theme && theme.boardBg && theme.boardBg.pattern !== 'solid') {
    html += `<g class="board-bg-layer" opacity="${highContrast ? 0.08 : 1}">${renderBg(theme.boardBg)}</g>`;
  }

  // Matchable attribute layers (ring, shape, accent only — no bg)
  const attrs = theme && theme.style === 'graphic-composition'
    ? [...tile.attributes.values()].sort((a, b) => ({ ring: 0, shape: 1, accent: 2 }[a.type] - { ring: 0, shape: 1, accent: 2 }[b.type]))
    : sortAttributes([...tile.attributes.values()]);
  for (const attr of attrs) {
    let rendered = renderAttributeInner(attr, theme);
    if (highContrast) {
      // Scale around the tile center, rather than pushing artwork down and right.
      const scale = theme.softIllustration ? 1 : attr.type === 'ring' ? 0.92 : attr.type === 'accent' ? 1 : 1.15;
      rendered = `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${rendered}</g>`;
    } else if (theme && theme.style === 'cute-light') {
      if (attr.type === 'shape') {
        rendered = `<g transform="translate(11 11) scale(1.1)">${rendered}</g>` +
          `<text x="85" y="24" text-anchor="middle" font-size="7" font-weight="800" fill="${attr.color}" opacity="0.42">H/F</text>` +
          `<circle cx="15" cy="82" r="4" fill="none" stroke="${attr.color}" stroke-width="1.5" opacity="0.38"/><circle cx="20" cy="82" r="4" fill="none" stroke="${attr.color}" stroke-width="1.5" opacity="0.38"/>`;
      } else if (attr.type === 'ring') {
        rendered = `<g transform="translate(4 4) scale(0.92)" opacity="0.68">${rendered}</g>`;
      } else if (attr.type === 'accent') {
        rendered = `<g transform="translate(7 7) scale(1.0)" opacity="0.95">${rendered}</g>`;
      }
    }
    html += `<g class="attr-layer" data-attr-id="${attr.id}">${rendered}</g>`;
  }

  svg.innerHTML = html;
  return svg;
}

function createCenterHeartSVG(theme) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'tile-svg center-heart-svg');

  // Board bg layer with solid backing (white base + light tint)
  let html = '';
  if (theme && theme.boardBg) {
    html += `<rect x="0" y="0" width="100" height="100" rx="8" fill="white"/>`;
    const highContrast = theme.highContrast === true;
    const centerBg = highContrast ? theme.palette.bg[0] : theme.boardBg.color;
    html += `<rect x="0" y="0" width="100" height="100" rx="8" fill="${centerBg}" opacity="${highContrast ? 1 : 0.12}"/>`;
    if (theme.boardBg.pattern !== 'solid') {
      html += `<g class="board-bg-layer" opacity="${highContrast ? 0.08 : 1}">${renderBg(theme.boardBg)}</g>`;
    }
  }

  // h ❤ f — themed monogram
  const c1 = theme.palette.ring[0] || '#e91e63';
  const heartColor = theme.palette.accent[0] || '#e91e63';
  const c2 = theme.palette.ring[1] || '#6a1b9a';
  const heartPath = 'M0,-40 C-25,-80 -80,-40 -80,0 C-80,40 -40,60 0,90 C40,60 80,40 80,0 C80,-40 25,-80 0,-40Z';
  const font = `font-family="Georgia, 'Times New Roman', serif" font-style="italic"`;
  html += `<text x="20" y="62" ${font} font-size="36" font-weight="bold" fill="${c1}" opacity="0.9" text-anchor="middle">h</text>`;
  html += `<g class="center-heart" transform="translate(52,46) scale(0.22)"><path d="${heartPath}" fill="${heartColor}" opacity="0.85" stroke="white" stroke-width="3"/></g>`;
  html += `<text x="80" y="62" ${font} font-size="36" font-weight="bold" fill="${c2}" opacity="0.9" text-anchor="middle">f</text>`;

  if (theme.showThemeName) {
    const escapeText = text => text.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
    if (!theme.name.includes(':')) {
      const words = theme.name.trim().split(/\s+/);
      const titleLines = [''];
      for (const word of words) {
        const last = titleLines.length - 1;
        if (titleLines[last] && `${titleLines[last]} ${word}`.length > 18) titleLines.push(word);
        else titleLines[last] += `${titleLines[last] ? ' ' : ''}${word}`;
      }
      let bestBalance = Infinity;
      for (let split = 1; split < words.length; split++) {
        const upper = words.slice(0, split).join(' ');
        const lower = words.slice(split).join(' ');
        const balance = Math.abs(upper.length - lower.length);
        if (upper.length <= 18 && lower.length <= 18 && balance < bestBalance) {
          titleLines.splice(0, titleLines.length, upper, lower);
          bestBalance = balance;
        }
      }
      const middle = Math.ceil(titleLines.length / 2);
      html += `<g font-family="Georgia, 'Times New Roman', serif" font-size="10" font-weight="bold" text-anchor="middle">`;
      titleLines.forEach((line, index) => {
        const y = index < middle ? 21 - (middle - index - 1) * 10 : 81 + (index - middle) * 10;
        html += `<text x="50" y="${y}" fill="${index < middle ? c1 : c2}">${escapeText(line)}</text>`;
      });
      html += '</g>';
      svg.setAttribute('aria-label', `${theme.name}, h heart f`);
      svg.innerHTML = html;
      return svg;
    }
    const [place, ...subtitleParts] = theme.name.split(':');
    const lines = [''];
    for (const word of subtitleParts.join(':').trim().split(/\s+/).filter(Boolean)) {
      const last = lines.length - 1;
      if (lines[last] && `${lines[last]} ${word}`.length > 20) lines.push(word);
      else lines[last] += `${lines[last] ? ' ' : ''}${word}`;
    }
    html += `<g font-family="Georgia, 'Times New Roman', serif" font-weight="bold" text-anchor="middle"><text x="50" y="21" font-size="14" fill="${c1}">${escapeText(place)}</text>`;
    lines.forEach((line, index) => {
      html += `<text x="50" y="${lines.length > 1 ? 81 + index * 10 : 86}" font-size="8" fill="${c2}">${escapeText(line)}</text>`;
    });
    html += '</g>';
    svg.setAttribute('aria-label', `${theme.name}, h heart f`);
  } else if (theme.showCoupleNames) {
    html += `<g font-family="Georgia, 'Times New Roman', serif" font-size="12" font-weight="bold" text-anchor="middle"><text x="50" y="21" fill="${c1}">Husein</text><text x="50" y="86" fill="${c2}">Fatema</text></g>`;
    svg.setAttribute('aria-label', 'Husein and Fatema');
  }

  svg.innerHTML = html;
  return svg;
}

function updateTileSVG(tileEl, tile, removedIds) {
  for (const id of removedIds) {
    const layer = tileEl.querySelector(`[data-attr-id="${id}"]`);
    if (layer) {
      layer.classList.add('attr-removing');
      setTimeout(() => layer.remove(), 400);
    }
  }
}

function renderBoard(board, container) {
  container.innerHTML = '';
  container.style.setProperty('--cols', board.cols);
  container.style.setProperty('--rows', board.rows);

  for (const tile of board.tiles) {
    const tileEl = document.createElement('div');
    tileEl.dataset.tileIndex = tile.index;
    tileEl.dataset.row = tile.row;
    tileEl.dataset.col = tile.col;
    tileEl.style.setProperty('--tile-i', tile.index);

    if (tile.isCenter) {
      tileEl.className = 'tile center-tile';
      const svg = createCenterHeartSVG(board.theme);
      tileEl.appendChild(svg);
    } else {
      tileEl.className = 'tile';
      const svg = createTileSVG(tile, board.theme);
      tileEl.appendChild(svg);
    }

    container.appendChild(tileEl);
  }
}

export { renderBoard, updateTileSVG, createTileSVG, createCenterHeartSVG };
