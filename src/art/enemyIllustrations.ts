/**
 * Original layered vector silhouettes for Voidcaster enemies, elites, and bosses.
 * Every role communicates its threat archetype through silhouette geometry alone
 * (even without color): bosses, heavy mechs, medics/support, stealth assassins,
 * hover drones, skittering swarm bots, anchored turrets, controllers, and raiders.
 */

export function enemyIllustration(id: string): string | null {
  const key = id.toLowerCase();

  // ---- BOSS 1: OVERSEER NEXUS-9 (Monolithic AI Cathedral Core) ----
  if (/nexus/.test(key) && !/sentry/.test(key)) {
    return [
      // Suspension cables & side cooling towers
      '<path d="M54 34V186M266 34V186M88 30L106 58M232 30L214 58" stroke="#395761" stroke-width="3" fill="none"/>',
      '<path d="M46 72H78V166H46Z M242 72H274V166H242Z" fill="url(#hullDark)" stroke="#5c8490" stroke-width="1.6"/>',
      '<path d="M54 88H70M54 104H70M54 120H70M54 136H70M250 88H266M250 104H266M250 120H266M250 136H266" stroke="ACCENT" stroke-width="2.5" opacity=".8"/>',
      // Main armored octagonal server monolith
      '<path d="M108 42H212L236 68V158L206 188H114L84 158V68Z" fill="url(#hull)" stroke="#7faab4" stroke-width="2"/>',
      '<path d="M118 54H202L222 76V150L198 176H122L98 150V76Z" fill="#09131a" stroke="#3b5e68" stroke-width="1.4"/>',
      // Upper crown antenna array
      '<path d="M132 42V24H142V42M178 42V24H188V42M155 42V18H165V42" fill="#1a2c35" stroke="ACCENT" stroke-width="1.5"/>',
      // Central neural eye aperture
      '<polygon points="160,68 206,96 206,134 160,162 114,134 114,96" fill="#11232c" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="160" cy="115" r="30" fill="url(#coreGlow)" opacity=".6"/>',
      '<circle cx="160" cy="115" r="21" fill="#060c12" stroke="ACCENT" stroke-width="3"/>',
      '<circle cx="160" cy="115" r="8" fill="ACCENT"/>',
      '<path d="M133 115H146M174 115H187M160 88V101M160 129V142" stroke="ACCENT" stroke-width="2.5"/>',
      // Lower docking struts
      '<path d="M108 184L82 212H106L124 188M212 184L238 212H214L196 188" fill="#16252e" stroke="#6c949e" stroke-width="1.8"/>'
    ].join('');
  }

  // ---- BOSS 2: WARLORD MALAKOR (Horned Cyber-Tyrant with Twin Cleavers) ----
  if (/warlord_malakor/.test(key)) {
    return [
      // Neon cloak / energy mantle behind shoulders
      '<path d="M74 96L50 182L98 172L116 202H204L222 172L270 182L246 96Z" fill="#181224" stroke="#4d3b66" stroke-width="1.4" opacity=".85"/>',
      // Twin plasma blades swept outward
      '<path d="M78 134L36 188L54 196L94 146Z M242 134L284 188L266 196L226 146Z" fill="ACCENT" opacity=".9"/>',
      '<path d="M44 186L84 136M276 186L236 136" stroke="#fff7ed" stroke-width="2" opacity=".7"/>',
      // Crowned horned cyber-helm
      '<path d="M132 54L122 28L146 44L160 24L174 44L198 28L188 54L192 88H128Z" fill="url(#hull)" stroke="#9283ab" stroke-width="1.8"/>',
      '<path d="M136 68H184L178 78H142Z" fill="ACCENT"/>',
      // Massive spiked pauldrons & armored torso
      '<path d="M126 90L72 96L56 126L82 148L114 132L122 194H148L156 154H164L172 194H198L206 132L238 148L264 126L248 96L194 90Z" fill="url(#hull)" stroke="#8898aa" stroke-width="2"/>',
      // Shoulder plating accents & chest furnace
      '<path d="M74 106L98 112L86 130M246 106L222 112L234 130" stroke="ACCENT" stroke-width="3" fill="none"/>',
      '<polygon points="160,104 182,118 176,144 144,144 138,118" fill="#0c1018" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="160" cy="126" r="10" fill="url(#coreGlow)"/>',
      '<rect x="150" y="122" width="20" height="8" rx="2" fill="ACCENT"/>'
    ].join('');
  }

  // ---- BOSS 3: SINGULARITY CORE (Eldritch Dyson Event Horizon) ----
  if (/singularity_core/.test(key)) {
    return [
      // Deep gravitational distortion halo
      '<circle cx="160" cy="118" r="82" fill="url(#coreGlow)" opacity=".45"/>',
      // Broken Dyson containment ring segments
      '<path d="M74 78A96 96 0 0 1 246 78" fill="none" stroke="#64748b" stroke-width="5" stroke-dasharray="28 14"/>',
      '<path d="M246 158A96 96 0 0 1 74 158" fill="none" stroke="#64748b" stroke-width="5" stroke-dasharray="28 14"/>',
      // Warped dual accretion ellipses
      '<ellipse cx="160" cy="118" rx="114" ry="26" fill="none" stroke="ACCENT" stroke-width="2.5" opacity=".8" transform="rotate(-22 160 118)"/>',
      '<ellipse cx="160" cy="118" rx="92" ry="38" fill="none" stroke="#e2d9f3" stroke-width="1.3" opacity=".45" transform="rotate(34 160 118)"/>',
      // Floating precursor obelisks
      '<polygon points="62,64 74,50 80,72 68,84" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.5"/>',
      '<polygon points="258,172 246,186 240,164 252,152" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.5"/>',
      '<polygon points="246,56 260,66 250,82 238,70" fill="url(#hullDark)" stroke="#94a3b8" stroke-width="1.2"/>',
      // Event horizon sphere & vertical eldritch slit
      '<circle cx="160" cy="118" r="50" fill="#03050a" stroke="ACCENT" stroke-width="3"/>',
      '<circle cx="160" cy="118" r="36" fill="none" stroke="ACCENT" stroke-width="1" stroke-dasharray="4 6" opacity=".6"/>',
      '<path d="M160 80Q176 118 160 156Q144 118 160 80Z" fill="ACCENT" opacity=".9"/>',
      '<path d="M160 92Q166 118 160 144Q154 118 160 92Z" fill="#ffffff"/>',
      // Cardinal gravity spikes
      '<path d="M160 28V56M160 180V208M66 118H96M224 118H254" stroke="ACCENT" stroke-width="3" opacity=".85"/>'
    ].join('');
  }

  // ---- ELITE: WAR CHIMERA (Bio-Cybernetic Apex Predator) ----
  if (/chimera/.test(key)) {
    return [
      // Dorsal cyber-spine vents
      '<path d="M108 66L128 46L144 64L160 40L176 64L192 46L212 66" fill="none" stroke="ACCENT" stroke-width="3"/>',
      // Hulking quadrupedal silhouette
      '<path d="M90 108L124 72H196L230 108L248 162L224 172L204 138L186 184H134L116 138L96 172L72 162Z" fill="url(#hull)" stroke="#7da39e" stroke-width="2"/>',
      // Armored predator skull & jagged mandibles
      '<path d="M132 82H188L202 114L178 142H142L118 114Z" fill="#0d1920" stroke="#90b8b0" stroke-width="1.8"/>',
      '<path d="M136 102L152 110L138 116Z M184 102L168 110L182 116Z" fill="ACCENT"/>',
      '<path d="M138 134L146 154L154 138L160 156L166 138L174 154L182 134" fill="none" stroke="ACCENT" stroke-width="2.5"/>',
      // Bio-core chest canister
      '<ellipse cx="160" cy="166" rx="18" ry="10" fill="url(#coreGlow)" stroke="ACCENT" stroke-width="1.5"/>'
    ].join('');
  }

  // ---- ELITE: STELLAR COLOSSUS (Ancient Orbital Monolith Guardian) ----
  if (/colossus/.test(key)) {
    return [
      // Floating solar halo crown
      '<ellipse cx="160" cy="56" rx="54" ry="14" fill="none" stroke="ACCENT" stroke-width="2.5"/>',
      '<circle cx="160" cy="56" r="14" fill="url(#coreGlow)" stroke="ACCENT" stroke-width="2"/>',
      // Towering terraced shoulders and armored monolith body
      '<path d="M88 86L122 68H198L232 86L244 134L212 146L204 202H172V162H148V202H116L108 146L76 134Z" fill="url(#hull)" stroke="#8fa6b5" stroke-width="2"/>',
      '<path d="M126 88H194L184 148H136Z" fill="#0a151d" stroke="#537280" stroke-width="1.5"/>',
      // Solar furnace slits
      '<path d="M142 104H178M146 118H174M150 132H170" stroke="ACCENT" stroke-width="4"/>',
      // Heavy gauntlet pillars
      '<rect x="66" y="138" width="26" height="52" rx="4" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.6"/>',
      '<rect x="228" y="138" width="26" height="52" rx="4" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.6"/>'
    ].join('');
  }

  // ---- SUPPORT / MEDICS (Cross Chassis + Repair Arm + Bio-Halo) ----
  if (/medic/.test(key)) {
    return [
      // Floating triage scanner halo
      '<ellipse cx="160" cy="50" rx="34" ry="10" fill="none" stroke="ACCENT" stroke-width="1.8" stroke-dasharray="6 4"/>',
      // Head dome with diagnostic visor
      '<path d="M138 46H182L192 78L176 96H144L128 78Z" fill="url(#hull)" stroke="#7fa7a0" stroke-width="1.8"/>',
      '<rect x="140" y="66" width="40" height="12" rx="4" fill="#0a181e" stroke="ACCENT" stroke-width="1.5"/>',
      '<circle cx="152" cy="72" r="3" fill="ACCENT"/><circle cx="168" cy="72" r="3" fill="ACCENT"/>',
      // Torso + med-pack + articulated injector arm
      '<path d="M118 102H202L214 152L190 160L186 196H166V166H154V196H134L130 160L106 152Z" fill="url(#hull)" stroke="#7fa7a0" stroke-width="2"/>',
      '<rect x="82" y="106" width="32" height="44" rx="5" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.6"/>',
      '<path d="M90 120H106M90 132H106" stroke="ACCENT" stroke-width="2"/>',
      '<path d="M210 116L242 130L226 156L240 166" fill="none" stroke="#8cb8b0" stroke-width="5" stroke-linecap="round"/>',
      '<circle cx="242" cy="168" r="5" fill="ACCENT"/>',
      // Unmistakable glowing medical cross emblem
      '<path d="M151 112H169V125H182V143H169V156H151V143H138V125H151Z" fill="ACCENT"/>'
    ].join('');
  }

  // ---- TURRETS (Anchored Tripod Gun-Nest + Twin Barrels + Targeting Laser) ----
  if (/turret/.test(key)) {
    return [
      // Targeting laser sight extending right
      '<line x1="252" y1="98" x2="306" y2="98" stroke="ACCENT" stroke-width="1.8" stroke-dasharray="6 4" opacity=".85"/>',
      // Armored cupola & sensor pod
      '<path d="M108 74L130 56H192L214 74V128H108Z" fill="url(#hull)" stroke="#889fa8" stroke-width="2"/>',
      '<rect x="134" y="42" width="44" height="16" rx="3" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.6"/>',
      '<circle cx="156" cy="50" r="4" fill="ACCENT"/>',
      // Twin heavy autocannon barrels
      '<rect x="202" y="76" width="68" height="14" rx="2" fill="url(#hullDark)" stroke="#8fa7b0" stroke-width="1.6"/>',
      '<rect x="202" y="96" width="58" height="14" rx="2" fill="url(#hullDark)" stroke="#8fa7b0" stroke-width="1.6"/>',
      '<rect x="256" y="76" width="12" height="14" fill="ACCENT" opacity=".85"/>',
      // Armored shield plate & optical slit
      '<rect x="122" y="84" width="62" height="28" rx="3" fill="#09131a" stroke="#476670" stroke-width="1.4"/>',
      '<path d="M132 98H174" stroke="ACCENT" stroke-width="5"/>',
      // Heavy braced tripod legs
      '<path d="M122 128L76 196H104L142 142H178L216 196H244L198 128Z" fill="url(#hullDark)" stroke="#6d8b94" stroke-width="2"/>',
      '<rect x="144" y="138" width="32" height="54" fill="#13222b" stroke="#53727d" stroke-width="1.5"/>'
    ].join('');
  }

  // ---- HEAVY MECHS / TANKS / WARDENS / JUGGERNAUTS ----
  if (/mech|juggernaut|warden|sentinel|bastion/.test(key)) {
    return [
      // Shoulder missile / reactor pod
      '<rect x="196" y="44" width="40" height="28" rx="4" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.6"/>',
      '<circle cx="208" cy="58" r="4" fill="ACCENT"/><circle cx="224" cy="58" r="4" fill="ACCENT"/>',
      // Heavy sloped armored chassis
      '<path d="M84 82L116 62H204L236 82V150H84Z" fill="url(#hull)" stroke="#89a8b2" stroke-width="2"/>',
      '<rect x="104" y="90" width="112" height="44" rx="4" fill="#0a1620" stroke="#4c6e7a" stroke-width="1.5"/>',
      '<path d="M118 112H202" stroke="ACCENT" stroke-width="6"/>',
      // Heavy shield gauntlet (left) & siege cannon (right)
      '<path d="M54 96H86V178L70 192L54 178Z" fill="url(#hullDark)" stroke="ACCENT" stroke-width="2"/>',
      '<rect x="234" y="98" width="44" height="22" rx="3" fill="url(#hullDark)" stroke="#89a8b2" stroke-width="1.8"/>',
      '<rect x="268" y="102" width="10" height="14" fill="ACCENT"/>',
      // Tracked/piston lower base
      '<path d="M84 152H236V192H184V174H136V192H84Z" fill="url(#hullDark)" stroke="#6c8d96" stroke-width="2"/>',
      '<path d="M98 164V184M114 164V184M206 164V184M222 164V184" stroke="ACCENT" stroke-width="3" opacity=".75"/>'
    ].join('');
  }

  // ---- STEALTH / ASSASSINS / WRAITHS / VENT CRAWLERS ----
  if (/assassin|wraith|crawler|phantom|spectre/.test(key)) {
    return [
      // Phase-shift afterimage trails
      '<path d="M138 48L102 102L112 182L134 164" fill="none" stroke="ACCENT" stroke-width="1.8" opacity=".4" stroke-dasharray="4 4"/>',
      '<path d="M182 48L218 102L208 182L186 164" fill="none" stroke="ACCENT" stroke-width="1.8" opacity=".4" stroke-dasharray="4 4"/>',
      // Twin energy monoblades crossed low
      '<path d="M114 128L56 174L72 182L126 142Z M206 128L264 174L248 182L194 142Z" fill="ACCENT" opacity=".9"/>',
      // Sleek hooded/spectral torso
      '<path d="M160 38L192 72L182 104L212 164L178 154L160 198L142 154L108 164L138 104L128 72Z" fill="url(#hullDark)" stroke="#9286b8" stroke-width="2"/>',
      // Predatory V-shaped optic visor
      '<path d="M140 74L160 84L180 74L174 88L160 94L146 88Z" fill="ACCENT"/>',
      '<polygon points="160,114 172,126 160,146 148,126" fill="url(#coreGlow)" stroke="ACCENT" stroke-width="1.4"/>'
    ].join('');
  }

  // ---- CONTROLLERS / HACKERS / GRAVITY ANCHORS / SOLAR REVENANTS ----
  if (/gravity_anchor|hacker|revenant/.test(key)) {
    return [
      // Orbiting tether relays
      '<circle cx="76" cy="108" r="18" fill="url(#hullDark)" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="76" cy="108" r="6" fill="ACCENT"/>',
      '<circle cx="244" cy="108" r="18" fill="url(#hullDark)" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="244" cy="108" r="6" fill="ACCENT"/>',
      '<path d="M94 108L128 118M226 108L192 118" stroke="ACCENT" stroke-width="2" stroke-dasharray="5 4"/>',
      // Levitating crystalline/holographic core rig
      '<ellipse cx="160" cy="118" rx="52" ry="62" fill="none" stroke="ACCENT" stroke-width="1.2" opacity=".4" stroke-dasharray="3 6"/>',
      '<polygon points="160,36 202,88 188,162 160,198 132,162 118,88" fill="url(#hull)" stroke="#8ba3bd" stroke-width="2"/>',
      '<polygon points="160,64 184,96 174,148 160,170 146,148 136,96" fill="#09131c" stroke="ACCENT" stroke-width="1.6"/>',
      '<circle cx="160" cy="112" r="16" fill="url(#coreGlow)"/>',
      '<path d="M144 112L154 102L166 122L176 112" fill="none" stroke="ACCENT" stroke-width="3"/>'
    ].join('');
  }

  // ---- SWARM / MAINTENANCE BOTS (Insectoid Multi-Legged Welder Chassis) ----
  if (/maintenance_bot|bot/.test(key)) {
    return [
      // Articulated spider legs & welding pincers
      '<path d="M116 114L72 94L56 126L82 148M204 114L248 94L264 126L238 148" fill="none" stroke="#7898a2" stroke-width="5" stroke-linejoin="round"/>',
      '<path d="M122 140L86 168L98 192M198 140L234 168L222 192" fill="none" stroke="#5d7b85" stroke-width="4.5" stroke-linejoin="round"/>',
      // Compact industrial carapace
      '<path d="M122 86H198L216 122L194 152H126L104 122Z" fill="url(#hull)" stroke="#88aab2" stroke-width="2"/>',
      '<path d="M140 86V64H180V86" fill="url(#hullDark)" stroke="#6d8f99" stroke-width="1.6"/>',
      // Triple optic sensor array
      '<rect x="134" y="106" width="52" height="22" rx="6" fill="#081219" stroke="ACCENT" stroke-width="1.6"/>',
      '<circle cx="146" cy="117" r="4" fill="ACCENT"/><circle cx="160" cy="117" r="5" fill="ACCENT"/><circle cx="174" cy="117" r="4" fill="ACCENT"/>'
    ].join('');
  }

  // ---- HOVER DRONES / SENTRIES (Hexagonal Rotor Frame + Underslung Emitter) ----
  if (/drone|sentry/.test(key)) {
    return [
      // Swept stabilizer wings & thruster glow
      '<path d="M112 96L54 78L44 102L96 126Z M208 96L266 78L276 102L224 126Z" fill="url(#hullDark)" stroke="#7b9ea8" stroke-width="1.8"/>',
      '<path d="M58 106L74 126M262 106L246 126" stroke="ACCENT" stroke-width="3" opacity=".8"/>',
      // Central armored sensor pod
      '<polygon points="160,54 210,82 210,136 160,164 110,136 110,82" fill="url(#hull)" stroke="#8db4be" stroke-width="2"/>',
      '<circle cx="160" cy="109" r="26" fill="#08131b" stroke="ACCENT" stroke-width="2"/>',
      '<circle cx="160" cy="109" r="14" fill="url(#coreGlow)"/>',
      '<circle cx="160" cy="109" r="7" fill="ACCENT"/>',
      // Underslung twin emitter & scan cone
      '<path d="M144 160H176L168 182H152Z" fill="url(#hullDark)" stroke="ACCENT" stroke-width="1.5"/>',
      '<polygon points="152,182 168,182 186,210 134,210" fill="ACCENT" opacity=".16"/>'
    ].join('');
  }

  // ---- STRIKERS / RAIDERS / CYBORGS / ENFORCERS / GUARDS ----
  return [
    // Shoulder weapon silhouette (rifle / shock-lance)
    '<path d="M196 102L264 82L272 96L204 122Z" fill="url(#hullDark)" stroke="#88a6b0" stroke-width="1.8"/>',
    '<line x1="266" y1="88" x2="294" y2="80" stroke="ACCENT" stroke-width="2.5"/>',
    // Tactical helmet & armored shoulders
    '<path d="M134 48H186L196 84L184 98H136L124 84Z" fill="url(#hull)" stroke="#89a8b2" stroke-width="2"/>',
    '<path d="M134 70H186L180 82H140Z" fill="ACCENT"/>',
    '<path d="M124 100L92 114L84 166L114 172L122 140L128 194H152L158 158H162L168 194H192L198 140L206 172L236 166L228 114L196 100Z" fill="url(#hull)" stroke="#7b9ca6" stroke-width="2"/>',
    '<rect x="142" y="114" width="36" height="28" rx="3" fill="#0b161f" stroke="ACCENT" stroke-width="1.6"/>',
    '<path d="M150 128H170" stroke="ACCENT" stroke-width="4"/>'
  ].join('');
}
