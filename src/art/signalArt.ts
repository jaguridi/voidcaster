/** Original code-native vector illustrations. No remote images, fonts or random gameplay state. */
import { enemyIllustration } from './enemyIllustrations';
const memo = new Map<string, string>();
export function signalArt(category: string, id: string): string {
  const key = `${category}:${id}`;
  if (memo.has(key)) return memo.get(key)!;
  let hash = 7; for (const c of key) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  const colors = ['#88c7ba', '#e5ad66', '#b09bda', '#8bacbd'];
  const color = /void|singularity|entropy|echo|core/.test(id) ? colors[2] : /plasma|exo|burn|fire/.test(id) ? colors[1] : colors[hash % 4];
  const family = /cyber_operative|cyborg|assassin|guard/.test(id) ? 4 : /drone|nano|turret|swarm/.test(id) ? 0 : /shield|armor|barrier|aegis|exo_/.test(id) ? 1 : /void|singularity|echo|core/.test(id) ? 2 : /strike|shot|blast|cannon|rail|beam/.test(id) ? 3 : hash % 6;
  const figures = [
    '<path d="M113 110 80 90 66 112 96 139 80 163 94 173 123 144M207 110 240 90 254 112 224 139 240 163 226 173 197 144"/><path d="M122 93H198L215 129 190 152H130L105 129Z"/><path d="M142 83V61H178V83"/><rect x="146" y="111" width="28" height="19" fill="ACCENT"/>',
    '<path d="M160 48 224 78 211 155 160 192 109 155 96 78Z"/><path d="M160 68 203 87 194 144 160 170 126 144 117 87Z" fill="#102c30"/><path d="M160 82V151M135 115H185" stroke="ACCENT" stroke-width="7"/>',
    '<path d="M160 36 219 102 208 149 160 202 112 149 101 102Z"/><ellipse cx="160" cy="120" rx="40" ry="61" fill="#080d12" stroke="ACCENT"/><ellipse cx="160" cy="120" rx="13" ry="37" fill="ACCENT"/><path d="M79 79 109 98M241 79 211 98M79 161 109 142M241 161 211 142" stroke="ACCENT"/>',
    '<path d="M69 104H185L204 91H232V119L207 135H153L128 160H98L114 132H69Z"/><path d="M72 115H185M128 108V127M140 108V127M152 108V127" stroke="ACCENT" stroke-width="4"/><path d="M232 99H266M235 107H281M232 116H262" stroke="ACCENT"/>',
    '<path d="M129 59H191L199 97 188 112 219 128 224 175H187L180 145H140L133 175H96L101 128 132 112 121 97Z"/><path d="M131 81H190L183 94H138Z" fill="ACCENT"/><path d="M142 117H178V142H142Z" fill="#283a41"/><path d="M148 127H172" stroke="ACCENT" stroke-width="5"/>',
    '<path d="M119 74H200V167H119Z"/><path d="M132 59H187V181H132Z"/><path d="M102 89H216V152H102Z"/><rect x="133" y="90" width="54" height="61" fill="#0a1419"/><path d="M145 122 156 106 169 133 180 116" fill="none" stroke="ACCENT" stroke-width="4"/>'
  ];
  if (category === 'enemies') figures[family] = enemyIllustration(id) ?? figures[family];
  const stars = Array.from({ length: 24 }, (_, i) => `<rect x="${(hash + i * 73) % 320}" y="${(hash + i * 41) % 240}" width="${i % 6 === 0 ? 2 : 1}" height="1" fill="#91a9ac" opacity="${0.2 + (i % 3) * 0.15}"/>`).join('');
  const isScene = category === 'sectors' || category === 'events' || category === 'bridge';
  const scene = `<circle cx="199" cy="102" r="62" fill="#0c1119" stroke="${color}" stroke-width="2"/><ellipse cx="199" cy="102" rx="103" ry="20" fill="none" stroke="${color}" opacity=".45" transform="rotate(-23 199 102)"/><circle cx="199" cy="102" r="45" fill="#06090e"/><path d="M0 178 35 178 35 147 74 147 74 181 102 181 102 164 137 164 137 218 173 218 173 201 232 201 232 178 270 178 270 199 320 199V240H0Z" fill="#0e1c22" stroke="#2b4147"/><path d="M37 152H64M109 174H128M241 185H260" stroke="${color}" stroke-width="3"/><path d="M0 222 96 190 158 222 260 190 320 217" fill="none" stroke="#3b555d"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="#0a1219"/>${stars}<path d="M16 26H58M16 26V49M304 214H262M304 214V191" stroke="#38515a" fill="none"/><circle cx="160" cy="120" r="87" fill="none" stroke="#24333e" stroke-dasharray="2 9"/>${isScene ? scene : `<ellipse cx="160" cy="193" rx="73" ry="10" fill="#060c10"/><g fill="#22323c" stroke="#719397" stroke-width="2" stroke-linejoin="bevel">${figures[family].split('ACCENT').join(color)}</g>`}<path d="M16 217H65M16 223H41" stroke="${color}" opacity=".65"/><text x="300" y="27" text-anchor="end" fill="#6c888f" font-family="monospace" font-size="8">${(hash % 9999).toString().padStart(4, '0')}</text></svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  if (memo.size > 512) memo.clear();
  memo.set(key, url); return url;
}
