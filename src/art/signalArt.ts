/**
 * Original code-native vector art engine for Voidcaster.
 * Pure deterministic local SVG data URLs: zero remote assets, zero gameplay RNG,
 * rich layered lighting, bespoke operator/boss/NPC/event scenes, and mechanic-matched
 * card illustrations.
 */
import { CARD_DATABASE } from '../data/cards';
import { enemyIllustration } from './enemyIllustrations';

const memo = new Map<string, string>();

interface Palette {
  accent: string;
  secondary: string;
  bgTop: string;
  bgBottom: string;
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
}

function pickPalette(category: string, id: string, hash: number): Palette {
  const key = id.toLowerCase();
  const card = category === 'cards' ? CARD_DATABASE[id.toUpperCase()] : undefined;

  if (card?.type === 'MALWARE' || /malware|corrupt|overheat|virus/.test(key)) {
    return { accent: '#fb7185', secondary: '#c084fc', bgTop: '#1c0a14', bgBottom: '#08040a' };
  }
  if (card?.energyType === 'VOID' || /void|singularity|entropy|echo|rift|archive|wraith|stalker/.test(key)) {
    return { accent: '#c084fc', secondary: '#818cf8', bgTop: '#130b24', bgBottom: '#060711' };
  }
  if (card?.energyType === 'PLASMA' || /plasma|burn|fire|exo|solar|nova|malakor|inciner|thermal|capacitor/.test(key)) {
    return { accent: '#f59e0b', secondary: '#fb7185', bgTop: '#1c1209', bgBottom: '#08090e' };
  }
  if (card?.energyType === 'KINETIC' || /kinetic|rail|ballistic|flak|sniper|pierc|strike|shot|raider|guard/.test(key)) {
    return { accent: '#f87171', secondary: '#38bdf8', bgTop: '#190d12', bgBottom: '#070a10' };
  }
  if (card?.energyType === 'CYBER' || /cyber|emp|shock|hack|drone|nano|med|heal|stim|shield|nexus|choir/.test(key)) {
    return { accent: '#38bdf8', secondary: '#34d399', bgTop: '#091822', bgBottom: '#060a10' };
  }
  const presets: Palette[] = [
    { accent: '#88c7ba', secondary: '#38bdf8', bgTop: '#0b1820', bgBottom: '#060a0f' },
    { accent: '#e5ad66', secondary: '#f87171', bgTop: '#19130c', bgBottom: '#07090e' },
    { accent: '#b09bda', secondary: '#60a5fa', bgTop: '#130f20', bgBottom: '#06080f' },
    { accent: '#67e8f9', secondary: '#34d399', bgTop: '#091a21', bgBottom: '#060a0f' }
  ];
  return presets[hash % presets.length];
}

function classPortrait(id: string): string {
  const key = id.toLowerCase();
  if (/exo|dreadnought/.test(key)) {
    return [
      // Heavy sloped juggernaut helm + molten visor + twin thermal exhausts
      '<path d="M88 64L112 52V94L88 106Z M232 64L208 52V94L232 106Z" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.6"/>',
      '<path d="M96 42L104 54M224 42L216 54" stroke="ACCENT" stroke-width="3" opacity=".7"/>',
      '<path d="M68 158L108 104H212L252 158L240 218H80Z" fill="url(#hull)" stroke="#9ca3af" stroke-width="2"/>',
      '<path d="M112 56H208L222 98L198 132H122L98 98Z" fill="url(#hull)" stroke="#cbd5e1" stroke-width="2"/>',
      '<path d="M116 86H204L194 102H126Z" fill="#090c12" stroke="ACCENT" stroke-width="1.6"/>',
      '<path d="M126 94H194" stroke="ACCENT" stroke-width="5"/>',
      '<polygon points="160,144 188,162 178,194 142,194 132,162" fill="#0a1016" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="160" cy="170" r="14" fill="url(#coreGlow)"/>',
      '<rect x="148" y="166" width="24" height="8" rx="2" fill="ACCENT"/>'
    ].join('');
  }
  if (/nano|mancer/.test(key)) {
    return [
      // Orbiting hex micro-drones + hooded bio-tech visor
      '<ellipse cx="160" cy="116" rx="92" ry="34" fill="none" stroke="ACCENT" stroke-width="1.3" stroke-dasharray="5 5" opacity=".55" transform="rotate(-14 160 116)"/>',
      '<polygon points="68,86 80,79 92,86 92,100 80,107 68,100" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.8"/>',
      '<circle cx="80" cy="93" r="4" fill="ACCENT"/>',
      '<polygon points="228,128 240,121 252,128 252,142 240,149 228,142" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.8"/>',
      '<circle cx="240" cy="135" r="4" fill="ACCENT"/>',
      '<path d="M98 124L126 42H194L222 124L236 218H84Z" fill="url(#hullDark)" stroke="#6ea59c" stroke-width="2"/>',
      '<path d="M126 66H194L184 128H136Z" fill="#071318" stroke="ACCENT" stroke-width="1.6"/>',
      '<circle cx="144" cy="92" r="7" fill="ACCENT"/><circle cx="176" cy="92" r="7" fill="ACCENT"/>',
      '<path d="M144 114H176M148 122H172" stroke="SECONDARY" stroke-width="2.5"/>',
      '<path d="M126 154L160 174L194 154" fill="none" stroke="ACCENT" stroke-width="2.5"/>'
    ].join('');
  }
  if (/void|stalker/.test(key)) {
    return [
      // Floating obsidian shards + event-horizon split faceplate
      '<circle cx="160" cy="96" r="64" fill="url(#coreGlow)" opacity=".55"/>',
      '<polygon points="74,64 88,50 96,76 80,86" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.5"/>',
      '<polygon points="246,64 232,50 224,76 240,86" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.5"/>',
      '<path d="M84 218L108 134L130 112L122 64L160 36L198 64L190 112L212 134L236 218Z" fill="url(#hullDark)" stroke="#9d8ec7" stroke-width="2"/>',
      '<path d="M132 68L155 56V116L138 106Z M188 68L165 56V116L182 106Z" fill="#090714" stroke="ACCENT" stroke-width="1.5"/>',
      '<path d="M160 48Q168 88 160 128Q152 88 160 48Z" fill="ACCENT"/>',
      '<path d="M160 64Q163 88 160 112Q157 88 160 64Z" fill="#ffffff"/>',
      '<path d="M126 154L160 136L194 154L160 184Z" fill="none" stroke="ACCENT" stroke-width="2"/>'
    ].join('');
  }
  // Cyber-Operative: sleek recon visor helmet + targeting monocle + collar rig
  return [
    '<path d="M90 218L104 138L134 120H186L216 138L230 218Z" fill="url(#hull)" stroke="#7fa6b3" stroke-width="2"/>',
    '<path d="M124 54L142 40H178L196 54L202 98L182 122H138L118 98Z" fill="url(#hull)" stroke="#9ec4cf" stroke-width="2"/>',
    '<path d="M124 76H196L186 96H134Z" fill="#071219" stroke="ACCENT" stroke-width="1.8"/>',
    '<path d="M132 86H188" stroke="ACCENT" stroke-width="4"/>',
    // Tactical monocle optic + antenna fin
    '<circle cx="176" cy="86" r="11" fill="none" stroke="SECONDARY" stroke-width="2"/>',
    '<line x1="198" y1="68" x2="218" y2="34" stroke="ACCENT" stroke-width="2.5"/>',
    '<circle cx="218" cy="34" r="3.5" fill="ACCENT"/>',
    '<rect x="138" y="142" width="44" height="32" rx="4" fill="#09151e" stroke="ACCENT" stroke-width="1.6"/>',
    '<path d="M146 158H174M160 148V168" stroke="ACCENT" stroke-width="2.5"/>'
  ].join('');
}

function npcPortrait(id: string): string {
  const key = id.toLowerCase();
  if (/ai_core/.test(key)) {
    return [
      '<circle cx="160" cy="118" r="56" fill="url(#coreGlow)" opacity=".5"/>',
      '<polygon points="160,42 222,78 222,158 160,194 98,158 98,78" fill="url(#hullDark)" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="160" cy="118" r="30" fill="#06121a" stroke="ACCENT" stroke-width="2.5"/>',
      '<path d="M136 118L148 100L160 132L172 106L184 118" fill="none" stroke="ACCENT" stroke-width="3"/>'
    ].join('');
  }
  if (/smuggler|broker/.test(key)) {
    return [
      '<path d="M92 214L114 134L130 62L160 44L190 62L206 134L228 214Z" fill="url(#hullDark)" stroke="#a38456" stroke-width="2"/>',
      '<path d="M132 82H188L180 116H140Z" fill="#090c12"/>',
      '<circle cx="148" cy="96" r="6" fill="ACCENT"/><circle cx="170" cy="94" r="9" fill="none" stroke="ACCENT" stroke-width="2.5"/><circle cx="170" cy="94" r="3" fill="ACCENT"/>'
    ].join('');
  }
  if (/ripperdoc/.test(key)) {
    return [
      '<path d="M98 214L116 132H204L222 214Z" fill="url(#hull)" stroke="#b37a84" stroke-width="2"/>',
      '<path d="M132 54H188L192 108L160 124L128 108Z" fill="url(#hullDark)" stroke="#c78a94" stroke-width="1.8"/>',
      '<path d="M136 80H184" stroke="ACCENT" stroke-width="4"/>',
      '<path d="M196 146L242 114L248 122L204 156Z" fill="ACCENT"/>',
      '<path d="M153 150H167V162H179V176H167V188H153V176H141V162H153Z" fill="ACCENT" opacity=".85"/>'
    ].join('');
  }
  if (/med_android/.test(key)) {
    return [
      '<circle cx="160" cy="86" r="34" fill="url(#hull)" stroke="ACCENT" stroke-width="2"/>',
      '<rect x="136" y="76" width="48" height="16" rx="8" fill="#071518" stroke="ACCENT" stroke-width="1.5"/>',
      '<path d="M144 84H176" stroke="ACCENT" stroke-width="3"/>',
      '<path d="M106 132H214L226 214H94Z" fill="url(#hullDark)" stroke="#68a898" stroke-width="2"/>',
      '<path d="M151 148H169V162H183V180H169V194H151V180H137V162H151Z" fill="ACCENT"/>'
    ].join('');
  }
  // void_entity
  return [
    '<circle cx="160" cy="118" r="62" fill="url(#coreGlow)" opacity=".6"/>',
    '<ellipse cx="160" cy="118" rx="88" ry="22" fill="none" stroke="ACCENT" stroke-width="2" transform="rotate(-18 160 118)"/>',
    '<circle cx="160" cy="118" r="36" fill="#05030a" stroke="ACCENT" stroke-width="2.5"/>',
    '<path d="M160 88Q174 118 160 148Q146 118 160 88Z" fill="ACCENT"/>'
  ].join('');
}

function cardIllustration(id: string, hash: number): string {
  const card = CARD_DATABASE[id.toUpperCase()];
  const key = id.toLowerCase();
  const tags = new Set<string>(card?.keywords ?? []);
  const statuses = new Set<string>((card?.statusesApplied ?? []).map(s => s.type));

  // 1. Malware / corruption glitch
  if (card?.type === 'MALWARE' || /malware|overheat|corrupt/.test(key)) {
    return [
      '<polygon points="160,44 224,80 224,154 160,190 96,154 96,80" fill="#180812" stroke="ACCENT" stroke-width="2.5" stroke-dasharray="14 6"/>',
      '<path d="M160 72L198 144H122Z" fill="none" stroke="ACCENT" stroke-width="3"/>',
      '<rect x="156" y="96" width="8" height="26" fill="ACCENT"/><rect x="156" y="130" width="8" height="8" fill="ACCENT"/>',
      '<path d="M74 96H104M216 138H252M82 152H112" stroke="SECONDARY" stroke-width="2.5" opacity=".75"/>'
    ].join('');
  }

  // 2. Deployable drone / turret
  if (card?.deployable || card?.type === 'DEPLOYABLE' || /drone|turret|beacon|satellite/.test(key)) {
    return [
      '<ellipse cx="160" cy="122" rx="86" ry="26" fill="none" stroke="ACCENT" stroke-width="1.4" stroke-dasharray="5 5" opacity=".6"/>',
      '<path d="M118 96L74 84L68 106L108 122Z M202 96L246 84L252 106L212 122Z" fill="url(#hullDark)" stroke="#7fa6b2" stroke-width="1.8"/>',
      '<polygon points="160,64 202,90 202,138 160,164 118,138 118,90" fill="url(#hull)" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="160" cy="114" r="18" fill="#07131a" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="160" cy="114" r="7" fill="ACCENT"/>',
      '<path d="M148 164L138 186M172 164L182 186" stroke="ACCENT" stroke-width="2.5"/>'
    ].join('');
  }

  // 3. Pierce / railgun / sniper
  if (tags.has('PIERCE') || /pierc|rail|sniper|penetr/.test(key)) {
    return [
      // Shattered hexagonal barrier being punched straight through
      '<polygon points="204,54 238,76 238,158 204,180 176,158 176,76" fill="none" stroke="SECONDARY" stroke-width="2.5" stroke-dasharray="10 6" opacity=".8"/>',
      '<path d="M192 92L218 76M196 142L224 162M216 118L244 106" stroke="SECONDARY" stroke-width="2"/>',
      // Luminous high-velocity rail slug & plasma wake
      '<line x1="34" y1="118" x2="286" y2="118" stroke="ACCENT" stroke-width="8" opacity=".25"/>',
      '<line x1="42" y1="118" x2="278" y2="118" stroke="ACCENT" stroke-width="3.5"/>',
      '<polygon points="134,104 266,118 134,132 152,118" fill="#ffffff" stroke="ACCENT" stroke-width="1.5"/>',
      '<circle cx="204" cy="118" r="20" fill="url(#coreGlow)" opacity=".75"/>'
    ].join('');
  }

  // 4. Multi-hit / flak / burst / barrage
  if ((card?.hits ?? 1) > 1 || /flak|burst|barrage|salvo|rafaga|metralla/.test(key)) {
    return [
      '<circle cx="234" cy="118" r="34" fill="url(#coreGlow)" opacity=".55"/>',
      '<path d="M46 76L230 112M40 118L238 118M46 160L230 124" stroke="ACCENT" stroke-width="4" stroke-linecap="round"/>',
      '<path d="M68 80L148 96M62 118L162 118M68 156L148 140" stroke="#ffffff" stroke-width="2" opacity=".85"/>',
      '<polygon points="222,94 258,118 222,142 234,118" fill="ACCENT"/>',
      '<path d="M236 74L252 94M236 162L252 142M264 118H286" stroke="SECONDARY" stroke-width="2.5"/>'
    ].join('');
  }

  // 5. Area / orbital blast / supernova
  if (card?.target === 'ALL_ENEMIES' && (card?.damage ?? 0) > 0) {
    return [
      '<circle cx="160" cy="138" r="68" fill="url(#coreGlow)" opacity=".5"/>',
      '<ellipse cx="160" cy="164" rx="108" ry="26" fill="none" stroke="ACCENT" stroke-width="2.5"/>',
      '<ellipse cx="160" cy="164" rx="68" ry="15" fill="none" stroke="#ffffff" stroke-width="1.5" opacity=".7"/>',
      '<rect x="142" y="20" width="36" height="146" fill="url(#beamGrad)" opacity=".9"/>',
      '<rect x="155" y="20" width="10" height="146" fill="#ffffff" opacity=".85"/>',
      '<path d="M104 164L78 134M216 164L242 134M126 176L108 196M194 176L212 196" stroke="ACCENT" stroke-width="2.5"/>'
    ].join('');
  }

  // 6. Cloak / stealth / evasion
  if (statuses.has('CLOAK') || /evas|cloak|phase|ghost|stealth|shadow/.test(key)) {
    return [
      '<path d="M126 58L150 48L164 108L142 184H112L122 114Z" fill="ACCENT" opacity=".2"/>',
      '<path d="M150 54L176 44L190 108L168 186H136L146 114Z" fill="ACCENT" opacity=".45"/>',
      '<path d="M174 58L200 48L214 110L192 186H162L172 116Z" fill="url(#hull)" stroke="ACCENT" stroke-width="2"/>',
      '<path d="M84 86H236M72 118H248M94 150H226" stroke="ACCENT" stroke-width="1.4" stroke-dasharray="8 8" opacity=".6"/>'
    ].join('');
  }

  // 7. Heal / stim / cryo-injector
  if ((card?.heal ?? 0) > 0 || /stim|heal|med|repair|regen|nanite_infusion/.test(key)) {
    return [
      '<circle cx="160" cy="118" r="54" fill="url(#coreGlow)" opacity=".45"/>',
      '<g transform="rotate(-32 160 118)">',
      '<rect x="102" y="96" width="104" height="44" rx="10" fill="url(#hullDark)" stroke="ACCENT" stroke-width="2"/>',
      '<rect x="116" y="104" width="68" height="28" rx="5" fill="ACCENT" opacity=".75"/>',
      '<path d="M206 112H246L256 118L246 124H206Z" fill="#cbd5e1"/>',
      '<rect x="78" y="108" width="24" height="20" fill="url(#hull)" stroke="#94a3b8" stroke-width="1.5"/>',
      '</g>',
      '<path d="M154 96H166V112H182V124H166V140H154V124H138V112H154Z" fill="#ffffff" opacity=".9"/>'
    ].join('');
  }

  // 8. Shield / armor / barrier
  if ((card?.shield ?? 0) > 0 && !(card?.damage ?? 0)) {
    return [
      '<circle cx="160" cy="118" r="64" fill="url(#coreGlow)" opacity=".4"/>',
      '<path d="M160 40L228 70L216 154L160 198L104 154L92 70Z" fill="url(#hull)" stroke="ACCENT" stroke-width="2.5"/>',
      '<path d="M160 60L208 82L198 144L160 176L122 144L112 82Z" fill="#091a24" stroke="SECONDARY" stroke-width="1.8"/>',
      '<polygon points="160,78 190,94 190,130 160,148 130,130 130,94" fill="ACCENT" opacity=".28"/>',
      '<path d="M160 82V146M134 114H186" stroke="ACCENT" stroke-width="4"/>'
    ].join('');
  }

  // 9. EMP / Shock / Hack / Cyber disruption
  if (statuses.has('SHOCK') || /emp|shock|hack|ice|overload|disrupt/.test(key)) {
    return [
      '<circle cx="160" cy="118" r="58" fill="url(#coreGlow)" opacity=".45"/>',
      '<circle cx="160" cy="118" r="56" fill="none" stroke="ACCENT" stroke-width="1.6" stroke-dasharray="10 6"/>',
      '<circle cx="160" cy="118" r="38" fill="none" stroke="SECONDARY" stroke-width="1.4" opacity=".7"/>',
      '<path d="M174 44L126 116H164L144 192L200 112H160Z" fill="ACCENT" stroke="#ffffff" stroke-width="1.5"/>'
    ].join('');
  }

  // 10. Burn / Plasma flare
  if (statuses.has('BURN') || card?.energyType === 'PLASMA') {
    return [
      '<circle cx="160" cy="124" r="62" fill="url(#coreGlow)" opacity=".6"/>',
      '<path d="M160 40C196 76 218 104 206 146C198 176 178 192 160 192C142 192 122 176 114 146C102 104 124 76 160 40Z" fill="ACCENT" opacity=".85"/>',
      '<path d="M160 76C180 102 190 120 184 148C178 166 170 176 160 176C150 176 142 166 136 148C130 120 140 102 160 76Z" fill="#fff7ed" opacity=".9"/>',
      '<ellipse cx="160" cy="176" rx="64" ry="14" fill="none" stroke="SECONDARY" stroke-width="2" opacity=".65"/>'
    ].join('');
  }

  // 11. Corrosion / Bio-acid swarm
  if (statuses.has('CORROSION') || /acid|corros|rot|melt|toxin/.test(key)) {
    return [
      '<polygon points="160,52 218,84 218,152 160,184 102,152 102,84" fill="url(#hullDark)" stroke="#64748b" stroke-width="2"/>',
      '<circle cx="144" cy="112" r="22" fill="#060c10" stroke="ACCENT" stroke-width="2.5"/>',
      '<circle cx="182" cy="134" r="14" fill="#060c10" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="176" cy="90" r="9" fill="ACCENT" opacity=".85"/>',
      '<path d="M144 134V176M182 148V184M126 128V160" stroke="ACCENT" stroke-width="3.5" stroke-linecap="round"/>'
    ].join('');
  }

  // 12. Void / Siphon / Sacrifice / Purge
  if (tags.has('SIPHON') || (card?.heal ?? 0) < 0 || tags.has('PURGE') || card?.energyType === 'VOID') {
    return [
      '<circle cx="160" cy="118" r="64" fill="url(#coreGlow)" opacity=".55"/>',
      '<ellipse cx="160" cy="118" rx="94" ry="26" fill="none" stroke="ACCENT" stroke-width="2" transform="rotate(-24 160 118)"/>',
      '<ellipse cx="160" cy="118" rx="76" ry="24" fill="none" stroke="SECONDARY" stroke-width="1.5" transform="rotate(28 160 118)"/>',
      '<circle cx="160" cy="118" r="32" fill="#06040d" stroke="ACCENT" stroke-width="2.5"/>',
      '<path d="M160 92Q172 118 160 144Q148 118 160 92Z" fill="ACCENT"/>',
      '<path d="M74 72L126 102M246 164L194 134M246 72L194 102M74 164L126 134" stroke="ACCENT" stroke-width="1.8" opacity=".7"/>'
    ].join('');
  }

  // 13. Energy / Overclock / Tactical Protocol
  if ((card?.energyGain ?? 0) > 0 || (card?.drawCards ?? 0) > 0 || statuses.has('OVERCLOCK') || card?.type === 'PROTOCOL') {
    return [
      '<circle cx="160" cy="118" r="56" fill="url(#coreGlow)" opacity=".45"/>',
      '<rect x="114" y="64" width="92" height="108" rx="10" fill="url(#hullDark)" stroke="ACCENT" stroke-width="2"/>',
      '<rect x="128" y="80" width="64" height="14" rx="3" fill="ACCENT" opacity=".9"/>',
      '<rect x="128" y="104" width="64" height="14" rx="3" fill="ACCENT" opacity=".65"/>',
      '<rect x="128" y="128" width="64" height="14" rx="3" fill="SECONDARY" opacity=".55"/>',
      '<path d="M90 92H114M90 144H114M206 92H230M206 144H230" stroke="ACCENT" stroke-width="3"/>'
    ].join('');
  }

  // 14. Default kinetic firearm / ballistic strike with per-id angle variation
  const tilt = (hash % 3 - 1) * 5;
  return [
    `<g transform="rotate(${tilt} 160 118)">`,
    '<path d="M58 102H192L214 88H244V120L214 138H152L126 168H92L110 134H58Z" fill="url(#hull)" stroke="#8baab5" stroke-width="2"/>',
    '<path d="M64 114H194" stroke="ACCENT" stroke-width="4"/>',
    '<path d="M126 106V128M140 106V128M154 106V128" stroke="#081219" stroke-width="3"/>',
    '<polygon points="244,96 296,104 244,112" fill="ACCENT" opacity=".9"/>',
    '<circle cx="248" cy="104" r="14" fill="url(#coreGlow)" opacity=".7"/>',
    '</g>'
  ].join('');
}

function sceneIllustration(category: string, id: string, palette: Palette): string {
  const key = id.toLowerCase();

  // Bridge centerpiece: cosmic singularity looming behind the derelict Tartarus freighter
  if (category === 'bridge') {
    return [
      // Deep nebula & gravitational halo
      '<circle cx="198" cy="96" r="96" fill="url(#coreGlow)" opacity=".6"/>',
      // Distant accretion back-arc
      '<ellipse cx="198" cy="96" rx="124" ry="26" fill="none" stroke="ACCENT" stroke-width="2.5" opacity=".75" transform="rotate(-19 198 96)"/>',
      '<ellipse cx="198" cy="96" rx="108" ry="18" fill="none" stroke="SECONDARY" stroke-width="1.4" opacity=".55" transform="rotate(-19 198 96)"/>',
      // Black hole event horizon
      '<circle cx="198" cy="96" r="46" fill="#03050a" stroke="ACCENT" stroke-width="2.5"/>',
      '<circle cx="198" cy="96" r="54" fill="none" stroke="#e9d5ff" stroke-width="1" opacity=".35"/>',
      // Front bright accretion ribbon
      '<path d="M84 136Q198 120 310 56" fill="none" stroke="#f5d0fe" stroke-width="2" opacity=".75"/>',
      // Derelict Tartarus station silhouette in lower foreground
      '<path d="M0 184H42V150H82V178H116V162H154V206H208V188H254V168H286V194H320V240H0Z" fill="#0a141c" stroke="#314e57" stroke-width="1.6"/>',
      // Broken antenna masts & distress beacon glow
      '<path d="M62 150V116M62 126L78 134M268 168V134M268 144L254 152" stroke="#4c737f" stroke-width="2"/>',
      '<circle cx="62" cy="116" r="4" fill="#f59e0b"/><circle cx="62" cy="116" r="11" fill="#f59e0b" opacity=".25"/>',
      '<path d="M48 160H74M124 172H144M260 178H278" stroke="ACCENT" stroke-width="2.5" opacity=".8"/>',
      // Telemetry orbital scan arcs
      '<path d="M0 226L92 194L164 226L258 192L320 218" fill="none" stroke="#3d5f68" stroke-width="1.2"/>'
    ].join('');
  }

  // Boss wide intro scenes
  if (/overseer_nexus|warlord_malakor|singularity_core/.test(key)) {
    const boss = enemyIllustration(key) ?? '';
    return [
      '<rect width="320" height="240" fill="url(#bgGrad)"/>',
      '<path d="M0 198H320M0 42H320" stroke="ACCENT" stroke-width="1" opacity=".35"/>',
      `<g transform="translate(0,-4)">${boss}</g>`
    ].join('');
  }

  // Pact reactive event scenes
  if (/pact_heartbeat/.test(key)) {
    return [
      '<rect width="320" height="240" fill="url(#bgGrad)"/>',
      '<circle cx="160" cy="118" r="68" fill="url(#coreGlow)" opacity=".5"/>',
      // Dual unsynchronized ECG waveforms (human + void capacitor)
      '<path d="M18 106H88L104 68L122 146L138 98L154 106H302" fill="none" stroke="#34d399" stroke-width="2.5"/>',
      '<path d="M18 142H132L148 92L168 176L186 124L202 142H302" fill="none" stroke="ACCENT" stroke-width="3"/>',
      '<circle cx="160" cy="118" r="42" fill="none" stroke="ACCENT" stroke-width="1.2" stroke-dasharray="4 6"/>'
    ].join('');
  }
  if (/pact_choir/.test(key)) {
    return [
      '<rect width="320" height="240" fill="url(#bgGrad)"/>',
      '<circle cx="160" cy="120" r="72" fill="url(#coreGlow)" opacity=".45"/>',
      // Three drones aligned in eerie synchronous breathing wave
      '<polygon points="80,100 100,112 100,134 80,146 60,134 60,112" fill="url(#hull)" stroke="ACCENT" stroke-width="1.8"/>',
      '<polygon points="160,82 186,98 186,128 160,144 134,128 134,98" fill="url(#hull)" stroke="ACCENT" stroke-width="2.2"/>',
      '<polygon points="240,100 260,112 260,134 240,146 220,134 220,112" fill="url(#hull)" stroke="ACCENT" stroke-width="1.8"/>',
      '<circle cx="80" cy="123" r="5" fill="ACCENT"/><circle cx="160" cy="113" r="7" fill="ACCENT"/><circle cx="240" cy="123" r="5" fill="ACCENT"/>',
      '<path d="M40 176Q100 152 160 176T280 176" fill="none" stroke="ACCENT" stroke-width="2" opacity=".8"/>'
    ].join('');
  }
  if (/pact_archive/.test(key)) {
    return [
      '<rect width="320" height="240" fill="url(#bgGrad)"/>',
      '<rect x="76" y="42" width="168" height="156" rx="4" fill="#090d16" stroke="ACCENT" stroke-width="2"/>',
      '<path d="M96 72H224M96 92H186M96 112H210" stroke="#475569" stroke-width="3"/>',
      // Redacted impossible weight readout
      '<rect x="96" y="132" width="128" height="24" fill="ACCENT" opacity=".2" stroke="ACCENT" stroke-width="1.5"/>',
      '<text x="160" y="148" text-anchor="middle" fill="ACCENT" font-family="monospace" font-size="11">0.00 KB // 6.00 T</text>',
      '<path d="M56 118H76M244 118H264" stroke="ACCENT" stroke-width="2"/>'
    ].join('');
  }

  // Distinct story event banners
  if (/ai_core/.test(key)) {
    return [
      '<rect width="320" height="240" fill="url(#bgGrad)"/>',
      '<rect x="52" y="34" width="44" height="172" fill="url(#hullDark)" stroke="#385b68" stroke-width="1.5"/>',
      '<rect x="224" y="34" width="44" height="172" fill="url(#hullDark)" stroke="#385b68" stroke-width="1.5"/>',
      '<circle cx="160" cy="118" r="52" fill="url(#coreGlow)" opacity=".6"/>',
      '<polygon points="160,54 208,82 208,154 160,182 112,154 112,82" fill="#091520" stroke="ACCENT" stroke-width="2"/>',
      '<path d="M132 118L146 96L160 138L174 102L188 118" fill="none" stroke="ACCENT" stroke-width="3"/>'
    ].join('');
  }
  if (/med_bay|ripperdoc/.test(key)) {
    return [
      '<rect width="320" height="240" fill="url(#bgGrad)"/>',
      '<rect x="116" y="36" width="88" height="168" rx="44" fill="#09181d" stroke="ACCENT" stroke-width="2"/>',
      '<rect x="132" y="54" width="56" height="132" rx="28" fill="url(#coreGlow)" opacity=".45"/>',
      '<path d="M152 94H168V110H184V126H168V142H152V126H136V110H152Z" fill="ACCENT"/>',
      '<path d="M36 164H106M214 164H284" stroke="ACCENT" stroke-width="1.5" stroke-dasharray="6 4" opacity=".6"/>'
    ].join('');
  }
  if (/black_market/.test(key)) {
    return [
      '<rect width="320" height="240" fill="url(#bgGrad)"/>',
      '<path d="M24 210V86L94 64V210Z M226 210V64L296 86V210Z" fill="url(#hullDark)" stroke="#5b4c39" stroke-width="1.6"/>',
      '<rect x="116" y="138" width="88" height="46" rx="4" fill="#131a22" stroke="ACCENT" stroke-width="2"/>',
      '<path d="M126 154H194" stroke="ACCENT" stroke-width="3"/>',
      '<circle cx="160" cy="112" r="46" fill="url(#coreGlow)" opacity=".45"/>'
    ].join('');
  }

  // Default anomaly / sector vista
  return [
    '<circle cx="196" cy="102" r="68" fill="url(#coreGlow)" opacity=".55"/>',
    `<circle cx="196" cy="102" r="46" fill="#05080f" stroke="${palette.accent}" stroke-width="2.5"/>`,
    `<ellipse cx="196" cy="102" rx="108" ry="22" fill="none" stroke="${palette.accent}" stroke-width="2" opacity=".6" transform="rotate(-22 196 102)"/>`,
    '<path d="M0 182H42V150H82V182H118V166H156V212H214V192H264V176H320V240H0Z" fill="#0c1720" stroke="#2d4752"/>'
  ].join('');
}

export function signalArt(category: string, id: string): string {
  const key = `${category}:${id}`;
  if (memo.has(key)) return memo.get(key)!;

  const hash = hashString(key);
  const palette = pickPalette(category, id, hash);
  const isScene = category === 'sectors' || category === 'events' || category === 'bridge';

  const stars = Array.from({ length: 28 }, (_, i) => {
    const sx = (hash + i * 79 + (i * i * 13)) % 320;
    const sy = (hash + i * 47 + (i * 19)) % 240;
    const r = i % 7 === 0 ? 1.5 : 0.9;
    const op = (0.18 + (i % 4) * 0.14).toFixed(2);
    return `<circle cx="${sx}" cy="${sy}" r="${r}" fill="#c8dce2" opacity="${op}"/>`;
  }).join('');

  let body: string;
  if (isScene) {
    body = sceneIllustration(category, id, palette);
  } else if (category === 'enemies') {
    body = `<ellipse cx="160" cy="202" rx="78" ry="11" fill="#04080d" opacity=".85"/><g stroke-linejoin="round">${enemyIllustration(id) ?? ''}</g>`;
  } else if (category === 'classes') {
    body = `<ellipse cx="160" cy="216" rx="76" ry="12" fill="#04080d" opacity=".85"/><g stroke-linejoin="round">${classPortrait(id)}</g>`;
  } else if (category === 'npcs') {
    body = `<g stroke-linejoin="round">${npcPortrait(id)}</g>`;
  } else {
    body = `<ellipse cx="160" cy="198" rx="74" ry="10" fill="#04080d" opacity=".75"/><g stroke-linejoin="round">${cardIllustration(id, hash)}</g>`;
  }

  const hydratedBody = body
    .split('ACCENT').join(palette.accent)
    .split('SECONDARY').join(palette.secondary);

  const defs = [
    '<defs>',
    `<linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${palette.bgTop}"/><stop offset="100%" stop-color="${palette.bgBottom}"/></linearGradient>`,
    '<linearGradient id="hull" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#354b58"/><stop offset="55%" stop-color="#1d2c36"/><stop offset="100%" stop-color="#101a22"/></linearGradient>',
    '<linearGradient id="hullDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#22323d"/><stop offset="100%" stop-color="#0d151c"/></linearGradient>',
    `<radialGradient id="coreGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${palette.accent}" stop-opacity=".85"/><stop offset="55%" stop-color="${palette.accent}" stop-opacity=".22"/><stop offset="100%" stop-color="${palette.accent}" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="beamGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${palette.accent}" stop-opacity=".2"/><stop offset="100%" stop-color="${palette.accent}" stop-opacity=".95"/></linearGradient>`,
    '</defs>'
  ].join('');

  const frameHud = isScene
    ? `<path d="M14 22H48M14 22V42M306 218H272M306 218V198" stroke="#476670" stroke-width="1.2" fill="none" opacity=".7"/>`
    : `<path d="M14 20H44M14 20V38M306 220H276M306 220V202" stroke="#3c5a65" stroke-width="1.2" fill="none" opacity=".75"/><circle cx="160" cy="118" r="88" fill="none" stroke="${palette.accent}" stroke-width=".8" stroke-dasharray="2 10" opacity=".28"/><text x="304" y="23" text-anchor="end" fill="#6f8d96" font-family="monospace" font-size="8">${(hash % 9999).toString().padStart(4, '0')}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">${defs}<rect width="320" height="240" fill="url(#bgGrad)"/>${stars}${frameHud}${hydratedBody}</svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  if (memo.size > 512) memo.clear();
  memo.set(key, url);
  return url;
}
