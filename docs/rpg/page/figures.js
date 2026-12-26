// The drawings in definition.html. Everything is a simple shape and every name is invented: no game art, no cast.
{
  const ELEMENTS = {
    flame: ['Flame', '#ff7a4d', 'M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 3-7 2 1 3 2 3 4 1-3 2-6 1-10z'],
    frost: ['Frost', '#a7dcf5', 'M12 2l8.7 5v10L12 22l-8.7-5V7z'],
    radiance: ['Radiance', '#ffd75e', 'M12 1l2.6 6 6-2.6L18 10.400l6 1.600-6 1.600 2.600 6-6-2.600L12 23l-2.600-6-6 2.600 2.600-6L0 12l6-1.600-2.600-6 6 2.600z'],
    shade: ['Shade', '#a48cf0', 'M15 2a10 10 0 1 0 7 15A9 9 0 0 1 15 2z'],
    storm: ['Storm', '#7ea2ff', 'M14 1L4 14h6l-2 9 11-14h-7z'],
    tide: ['Tide', '#4cc3bd', 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z'],
    gale: ['Gale', '#9fe8c4', 'M2 8h12a3 3 0 1 0-3-3h-2.500a5.500 5.500 0 1 1 5.500 5.500H2zM2 14h16a4 4 0 1 1-4 4h2.500a1.500 1.500 0 1 0 1.500-1.500H2z'],
    thorn: ['Thorn', '#62b86f', 'M12 1c8 5 8 14 0 22C4 15 4 6 12 1z'],
    steel: ['Steel', '#c9ced8', 'M3 3h18v18H3z'],
    dream: ['Dream', '#f39ad0', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  }
  const OPPOSITE = { flame: 'frost', frost: 'flame', radiance: 'shade', shade: 'radiance', storm: 'tide', tide: 'storm', gale: 'thorn', thorn: 'gale', steel: 'dream', dream: 'steel' }
  const hue = element => ELEMENTS[element][1]
  const mark = (element, x, y, size, fill = '#17161a') => `<path fill-rule="evenodd" transform="translate(${x} ${y}) scale(${size / 24})" fill="${fill}" d="${ELEMENTS[element][2]}"/>`
  const words = (x, y, size, text, fill = '#fff', more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" fill="${fill}" ${more}>${text}</text>`
  const slant = 'font-style="italic"'
  const pane = (x, y, w, h, fill, more = '') => `<path d="M${x + 8} ${y}H${x + w}L${x + w - 8} ${y + h}H${x}z" fill="${fill}" ${more}/>`

  const TEAM = [
    { name: 'Tansy', element: 'gale', part: 'Striker', hair: '#3d6b58' }, { name: 'Bryony', element: 'storm', part: 'Trickster', hair: '#2f3d73' },
    { name: 'Sorrel', element: 'flame', part: 'Blaster', hair: '#7c2f22' }, { name: 'Linnet', element: 'radiance', part: 'Guard', hair: '#8a6420' },
    { name: 'Marlow', element: 'frost', part: 'Support', hair: '#4b6d80' },
  ]
  const FOES = [{ thing: 'umbrella', element: 'tide' }, { thing: 'suitcase', element: 'steel' }, { thing: 'clock', element: 'thorn' }]
  const FIRST_FOES = [{ thing: 'umbrella', element: 'thorn' }, { thing: 'suitcase', element: 'thorn' }]

  /** A Heroine from behind and beside: ears, hair, a short bright dress and a tail. Feet at (x, y). */
  const heroine = (x, y, scale, who, { lit = false, lean = 0, tint, plain } = {}) => {
    const dress = plain ? '#c9bfae' : hue(tint ?? who.element), dim = lit ? 1 : 0.82
    return `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${lean})" opacity="${dim}">
      <ellipse cx="0" cy="1" rx="26" ry="5" fill="#17161a" opacity=".35"/>
      <path d="M-9 -52c-20 2-26 22-20 40 3-12 8-20 22-28z" fill="${who.hair}"/>
      <path d="M-8 -34l-3 32h7l3-30zM5 -34l5 32h7l-5-32z" fill="#f2d3bd"/><path d="M-11 -14l-1 13h9l2-13zM8 -14l2 13h9l-3-13z" fill="${dress}"/>
      <path d="M-9 -74h19l3 18 12 24q-23 9-47 0l12-24z" fill="${dress}"/><path d="M1 -74h9l3 18 12 24q-10 4-20 5z" fill="#17161a" opacity=".2"/>
      <path d="M-9 -73l-13 20 5 3 12-15zM10 -73l${lean ? '26 5-1 6-25-1' : '13 19-5 3-12-14'}z" fill="#f2d3bd"/>
      <path d="M-13 -101q-1-15 14-16 15 1 14 17 2 14-3 27-6-8-12-8t-12 9q-4-14-1-29z" fill="${who.hair}"/>
      <path d="M-11 -109q-5-14-2-22 8 5 10 15zM13 -109q5-14 2-22-8 5-10 15z" fill="${who.hair}"/><path d="M-10 -114q-2-7-1-11 4 3 5 9z" fill="${dress}"/>
      <path d="M15 -97q3 9-2 17l-8 1q6-8 4-18z" fill="#f2d3bd"/><path d="M13 -94h3v5h-3z" fill="#17161a"/>
      ${lit ? `<path d="M14 -103q5 14 0 24" stroke="#fff" stroke-width="2.500" fill="none"/>` : ''}
    </g>`
  }
  /** Lost things: an umbrella, a suitcase and a station clock, each with one pane of its colour. */
  const foe = (x, y, scale, { thing, element }, { down = false, gone = false, shut = false, swing = false } = {}) => {
    if (gone) return ''
    const body = {
      umbrella: `<path d="M-3 -88h6v78q0 10-9 10-9-1-9-9h6q0 4 3 4t3-5z" fill="#3b3a40"/><path d="M-46 -58q6-42 46-44 40 2 46 44-9-8-16 0-7-8-15 0-8-9-15 0-7-9-15 0-8-8-16 0-7-8-15 0z" fill="#56545b"/><path d="M0 -102q40 2 46 44-9-8-16 0-7-8-15 0z" fill="#3b3a40"/>`,
      suitcase: `<path d="M-14 -80v-9q0-7 7-7H7q7 0 7 7v9h-6v-8H-8v8z" fill="#3b3a40"/><path d="M-44 -80h88q4 0 4 4v72q0 4-4 4h-88q-4 0-4-4v-72q0-4 4-4z" fill="#605e65"/><path d="M20 -80h24q4 0 4 4v72q0 4-4 4H20z" fill="#44434a"/><path d="M-48 -34l12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8v7l-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8z" fill="#17161a"/>`,
      clock: `<path d="M-4 -44h8v44h-8z" fill="#3b3a40"/><path d="M-20 -6h40v6h-40z" fill="#3b3a40"/><circle cy="-74" r="34" fill="#5b5960"/><path d="M0 -108a34 34 0 0 1 0 68z" fill="#434148"/><circle cy="-74" r="25" fill="#d8d6d1"/><path d="M-1.500 -92h3v18l12 8-2 3-13-9z" fill="#17161a"/>`,
    }[thing]
    const eye = { umbrella: [-14, -88], suitcase: [-14, -72], clock: [-34, -46] }[thing]
    return `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse rx="46" ry="7" fill="#17161a" opacity=".3"/>
      <g transform="${down ? 'translate(6 6) rotate(26) scale(1 .86)' : swing ? 'translate(16 -16) rotate(16)' : ''}">${body}<path d="M${eye[0]} ${eye[1]}h24l4 24h-24z" fill="${shut ? '#2c2b30' : hue(element)}" stroke="#17161a" stroke-width="2.500"/>${mark(element, eye[0] + 7, eye[1] + 5, 14, shut ? '#605e65' : '#17161a')}</g>
      ${down ? `<g class="pop"><path d="M-30 -84h72l-7 21h-72z" fill="${hue(OPPOSITE[element])}"/>${words(-26, -68, 17, 'DAZZLED', '#17161a', slant)}</g>` : ''}</g>`
  }
  /** The mirror street: a real skyline hanging upside down above its grey copy. */
  const street = (won = false) => `<rect width="844" height="390" fill="${won ? '#a8a29a' : '#8f8d91'}"/>
    <path d="M0 0h844v30h-60v28h-46V38h-60v52h-40V26h-76v36h-56V24h-70v58h-48V34h-84v40h-44V28h-72v64h-42V40h-60v26H0z" fill="${won ? '#d79a6a' : '#7d7b80'}"/>
    ${[[70, 14], [92, 60], [150, 12], [230, 48], [300, 20], [352, 60], [420, 14], [520, 40], [606, 18], [660, 66], [742, 24], [806, 10]].map(([x, y]) => `<path d="M${x} ${y}h7v10h-7zM${x + 13} ${y}h7v10h-7z" fill="#ffd98f" opacity="${won ? 1 : 0.75}"/>`).join('')}
    <path d="M0 236V150h52v-34h60v52h34V96h70v60h48v-28h64v40h70V108h54v48h60v-26h72v44h46V112h66v44h54v-22h54l40 0v102z" fill="${won ? '#8fa0a6' : '#706e74'}"/>
    <path d="M0 262V176h84v-30h72v116zM676 262V142h80v28h88v92z" fill="${won ? '#b5654f' : '#5d5b61'}"/>
    <path d="M18 196h46v44H18zM98 168h40v30H98zM700 166h34v34h-34zM772 192h52v46h-52z" fill="${won ? '#ffd98f' : '#4b494f'}"/>
    <path d="M0 246h844v144H0z" fill="${won ? '#6f6a6c' : '#55535a'}"/><path d="M0 246h844v7H0z" fill="#45434a"/>
    <path d="M300 253h244l170 137H130z" fill="#615f66" opacity=".8"/><path d="M408 262h26l8 24h-42zM394 306h56l10 34h-76z" fill="#8f8d91" opacity=".45"/>`
  const lantern = (x, y, scale, amount) => `<g transform="translate(${x} ${y}) scale(${scale})"><circle r="46" fill="#ffc870" opacity=".28"/><path d="M-12 -40h24v7h-24z" fill="#17161a"/>
    <path d="M-15 -33h30q15 14 15 33t-15 33h-30q-15-14-15-33t15-33z" fill="#ffe3ae"/><path d="M0 -33h15q15 14 15 33T15 33H0z" fill="#ffc870"/><path d="M-28 -11h56M-28 11h56M-15 -33v66M15 -33v66" stroke="#17161a" stroke-width="3"/><path d="M-12 33h24v6h-24z" fill="#17161a"/>
    ${amount === undefined ? '' : words(0, 7, 22, amount, '#17161a', 'text-anchor="middle" stroke="#ffe3ae" stroke-width="5" paint-order="stroke"')}</g>`

  const PLACES = [[196, 292], [142, 264], [236, 256], [88, 294], [180, 236]]
  const LINE = ['gale', 'steel', 'storm', 'flame', 'tide', 'radiance', 'frost', 'thorn']
  /** The battle screen at 844 × 390, the phone's own size. */
  const battle = state => {
    const { actor = 0, chain = 0, down = [], light = 71, tint, number, choice, bloom, won, menu, dream, solo, shut = [], swing, plain, say, lost, result = ['They\'re going home', 'An umbrella · a pane of Tide · 12 Light'] } = state
    const who = TEAM[actor], colour = hue(tint ?? who.element), team = solo ? [TEAM[0]] : TEAM, cast = solo ? FIRST_FOES : FOES
    const foes = solo ? [[452, 268, 0.72], [578, 304, 1.5]] : [[486, 262, 0.95], [592, 236, 0.9], [566, 316, 1]]
    const line = solo ? [['gale'], ['thorn', 1], ['thorn', 0], ['gale'], ['thorn', 1], ['thorn', 0]] : [who.element, ...LINE.slice(1)].map(element => [element, FOES.findIndex(one => one.element === element)]).map(([element, n]) => n < 0 ? [element] : [element, n])
    if (bloom === 'first') return `<rect width="844" height="390" fill="#17161a"/>${Array.from({ length: 12 }, (_, n) => { const a = n * Math.PI / 6, b = a + Math.PI / 6; return `<path d="M422 200L${422 + 700 * Math.cos(a)} ${200 + 700 * Math.sin(a)}L${422 + 700 * Math.cos(b)} ${200 + 700 * Math.sin(b)}z" fill="${['#9fe8c4', '#d8f7e6', '#6fcfa3'][n % 3]}" stroke="#17161a" stroke-width="7"/>` }).join('')}
      <g class="pop"><circle cx="422" cy="196" r="150" fill="#f6f3ec" stroke="#17161a" stroke-width="9"/>${heroine(422, 322, 1.95, TEAM[0], { lit: true })}</g><g class="pop">${pane(44, 296, 226, 62, '#17161a')}${words(70, 343, 48, 'TANSY', '#fff', slant)}</g>`
    if (bloom) return `<rect width="844" height="390" fill="#f6f3ec"/>
      ${TEAM.map((one, n) => `<path d="M${422} 200L${[-40, 150, 380, 640, 900][n]} ${[-20, -40, -40, -40, -10][n]}L${[150, 380, 640, 900, 900][n]} ${[-40, -40, -40, -10, 200][n]}z" fill="${hue(one.element)}" stroke="#17161a" stroke-width="7"/>`).join('')}
      <path d="M422 200L900 200V430H640zM422 200L640 430H250zM422 200L250 430H-40V230zM422 200L-40 230V-20z" fill="#a48cf0" stroke="#17161a" stroke-width="7"/><path d="M422 200L640 430H250z" fill="#f39ad0" stroke="#17161a" stroke-width="7"/><path d="M422 200L900 200V430H640z" fill="#4cc3bd" stroke="#17161a" stroke-width="7"/>
      <g class="pop"><circle cx="422" cy="190" r="136" fill="#f6f3ec" stroke="#17161a" stroke-width="9"/>${heroine(422, 306, 1.75, TEAM[2], { lit: true, lean: 7, tint: 'dream' })}</g>
      <g class="pop">${pane(38, 292, 330, 66, '#17161a')}${words(62, 341, 50, 'FULL BLOOM', '#fff', slant)}</g>${pane(620, 300, 176, 62, '#fff')}${words(650, 348, 54, '138', '#17161a', slant)}`
    const waiting = !choice && !won && !number && !lost
    return `<g class="${number ? 'shake' : ''}">${street(won)}
      ${tint && !won && !number ? `<path d="M-20 60L${PLACES[actor][0] + 40} ${PLACES[actor][1] - 150}V${PLACES[actor][1]}L-20 390z" fill="${colour}" opacity=".5"/>` : ''}
      ${(solo ? [0] : [4, 2, 1, 0, 3]).map(n => heroine(...(n === actor && number ? [foes[number.foe][0] - (solo && number.foe ? 104 : 88), foes[number.foe][1] + 4] : solo ? [226, 296] : PLACES[n]), solo ? 1.12 : 0.86, TEAM[n], { lit: n === actor || won, lean: n === actor && number ? 14 : 0, tint: n === actor ? tint : undefined, plain })).join('')}
      ${cast.map((one, n) => foe(...foes[n], one, { down: down.includes(n), gone: won, shut: shut.includes(n), swing: swing && n === 1 })).join('')}</g>
      ${swing ? `<g class="pop"><path d="M500 214C400 150 210 170 96 292l-14-10 4 38 36-14-14-8C216 196 396 178 494 230z" fill="#b3204f" stroke="#fff" stroke-width="3"/>${pane(244, 132, 226, 36, '#b3204f')}${words(264, 158, 22, 'Going for your lantern', '#fff', slant)}</g>` : ''}
      ${number ? `<g class="pop"><g transform="translate(${solo ? 62 : 0} ${solo && number.foe ? -58 : 0})"><path d="M${foes[number.foe][0] - 14} ${foes[number.foe][1] - 152}l24 14 28-14-6 24 22 18-28 2-10 24-14-22-26 2 16-20z" fill="#fff"/>${words(foes[number.foe][0] + 18, foes[number.foe][1] - 98, 54, number.value, colour, slant + ' stroke="#17161a" stroke-width="7" paint-order="stroke"')}</g></g>` : ''}
      ${(won || plain || lost ? [] : line).map(([element, foeAt], n) => { const mine = foeAt === undefined, out = down.includes(foeAt); return `<g opacity="${out ? 0.45 : 1}">${pane(232 + n * 47, 8, 46, n ? 34 : 42, mine ? hue(element) : '#3b3a40')}${mark(element, 245 + n * 47, n ? 15 : 19, 20, mine ? '#17161a' : hue(element))}</g>` }).join('')}
      ${words(150, 32, 17, won || plain || lost ? '' : 'Next to act', '#fff')}
      ${chain ? `<g class="pop">${pane(20, 56, 186, 42, colour)}${words(38, 85, 27, `CHAIN +${chain * 20}%`, '#17161a', slant)}</g>` : ''}
      ${lantern(52, 338, 0.86, light)}${(solo ? [] : ['dream', 'tide', 'radiance']).map((element, n) => `${pane(98 + n * 34, 350, 32, 30, hue(element), dream && !n ? 'stroke="#fff" stroke-width="4"' : '')}${mark(element, 107 + n * 34, 358, 14)}`).join('')}
      ${words(100, solo ? 346 : 341, 15, solo ? 'Your lantern' : dream ? 'Shine: Dream' : 'Your glass', '#fff')}
      ${team.map((one, n) => { const x = 226 + n * 78, y = n === actor ? 322 : 334, health = [0.82, 0.64, 1, 0.9, 0.71][n], breath = [0.6, 0.8, 0.45, 0.9, 0.7][n]; return `${pane(x, y, 76, 50, n === actor ? hue(one.element) : '#2c2b30')}<circle cx="${x + 24}" cy="${y + 21}" r="14" fill="none" stroke="#77757a" stroke-width="4"/><circle cx="${x + 24}" cy="${y + 21}" r="14" fill="none" stroke="${n === actor ? '#fff' : hue(one.element)}" stroke-width="4" pathLength="10" stroke-dasharray="${[7, 4, 9, 3, 5][n]} 10" transform="rotate(-90 ${x + 24} ${y + 21})"/>${mark(one.element, x + 16, y + 13, 16, n === actor ? '#17161a' : hue(one.element))}${words(x + 42, y + 17, 14, one.name.slice(0, 7), n === actor ? '#17161a' : '#fff', 'textLength="28" lengthAdjust="spacingAndGlyphs"')}<path d="M${x + 43} ${y + 23}h26v5h-26zM${x + 43} ${y + 32}h26v4h-26z" fill="#77757a"/><path d="M${x + 43} ${y + 23}h${26 * health}v5h-${26 * health}z" fill="${n === actor ? '#17161a' : '#fff'}"/><path d="M${x + 43} ${y + 32}h${26 * breath}v4h-${26 * breath}z" fill="${n === actor ? '#17161a' : '#ffc870'}"/>` }).join('')}
      ${waiting ? (menu ?? ['Strike', 'Crosswind', 'Long stride', 'Last word', 'Guard']).map((label, n, all) => { const y = 370 - (all.length - n) * 47, on = n === (menu ? solo && !plain ? -1 : 0 : 1), x = 668 + (n - 2) * (n - 2) * 5; return `${pane(x, y, 168 - (n - 2) * (n - 2) * 5, 44, on ? plain ? '#ffc870' : colour : '#2c2b30')}${solo && label === 'Crosswind' ? `<path d="M${x + 139} ${y + 6}h17l-6 32h-17z" fill="${colour}"/>${mark('gale', x + 137, y + 14, 16)}` : ''}${words(x + 20, y + 29, 22, label, on ? '#17161a' : '#fff', slant)}` }).join('') : ''}
      ${choice ? `<rect width="844" height="390" fill="#17161a" opacity=".45"/>${[['Full Bloom', 'Everyone strikes', '#fff'], ['Ask', 'Talk to one of them', '#ffc870'], ['Not yet', 'Carry on', '#77757a']].map(([label, note, fill], n) => `<g class="pop">${pane(220 + n * 26, 96 + n * 72, 400, 64, fill)}${words(246 + n * 26, 139 + n * 72, 40, label, '#17161a', slant)}${words(602 + n * 26, 136 + n * 72, 16, note, '#17161a', 'text-anchor="end"')}</g>`).join('')}` : ''}
      ${won ? `<g class="pop">${pane(414, 96, 410, 70, '#fff')}${words(438, 145, 41, result[0], '#17161a', slant)}</g>${pane(454, 176, 360, 38, '#17161a')}${words(474, 201, 18, result[1], '#fff')}` : ''}
      ${say ? `<g class="pop">${pane(196, 118, 24 + say.length * 9.4, 38, '#fff')}<path d="M236 155h22l-14 18z" fill="#fff"/>${words(216, 144, 20, say, '#17161a')}</g>` : ''}
      ${lost ? `<rect width="844" height="390" fill="#17161a" opacity=".74"/>${heroine(300, 330, 1.5, TEAM[0], {})}${pane(376, 120, 440, 60, '#fff')}${words(402, 160, 30, '“It winds up first. Get it then.”', '#17161a')}${pane(376, 196, 260, 60, '#ffc870')}${words(402, 239, 38, 'Try again', '#17161a', slant)}` : ''}`
  }

  const ROUND = [
    ['Tansy\'s turn', 'The clock is Thorn, and Tansy is Gale, its opposite. Her skill is already marked, so one tap picks it and another confirms.', { actor: 0 }],
    ['Dazzled', 'A weakness hits half as hard again. The clock goes down and loses its next move, and Tansy gets a Kindle: another turn, right now.', { actor: 0, down: [2], number: { foe: 2, value: 25 } }],
    ['Pass the light', 'She hands it to Bryony. The chain starts at +20%, and Bryony will still have her own turn later.', { actor: 1, chain: 1, down: [2], menu: ['Thunderhead', 'Strike', 'Sour note', 'Guard'] }],
    ['A second link', 'Storm into Tide. The umbrella goes down too. One foe is left, a Steel suitcase, and nobody here is Dream.', { actor: 1, chain: 1, down: [2, 0], number: { foe: 0, value: 27 } }],
    ['Your move', 'So you shine Dream glass on Sorrel. It costs 4 Light. Her next hit is Dream, whatever she is.', { actor: 2, chain: 2, down: [2, 0], light: 67, tint: 'dream', dream: true, menu: ['Hot step', 'Strike', 'Encore', 'Guard'] }],
    ['The last one', 'The light passed twice, so she hits 40% harder. All three are down.', { actor: 2, chain: 2, down: [2, 0, 1], light: 67, tint: 'dream', number: { foe: 1, value: 28 } }],
    ['They\'re all Dazzled', 'Strike together, talk to one of them, or carry on. All three are free.', { actor: 2, down: [2, 0, 1], light: 67, tint: 'dream', choice: true }],
    ['Full Bloom', 'Five hits on each of three foes, in one total. Sorrel Dazzled the last one, so it\'s her picture.', { bloom: true }],
    ['The street keeps some colour', 'Nobody died. Three lost things are on their way home, and somebody will thank you tomorrow.', { actor: 2, won: true, light: 67 }],
  ]

  const FIRST = [
    ['Something\'s wrong with the street', 'The radio has stopped and the colour\'s gone. A lost umbrella and a lost suitcase have found her, and there\'s one thing you can do.', { solo: true, plain: true, light: 40, menu: ['Raise it'] }],
    ['Her first Bloom', 'Eight seconds, and a tap skips it. It happens once in her life, so she gets the whole screen.', { bloom: 'first' }],
    ['Two buttons', 'The umbrella has already nipped the lantern. The suitcase is swinging back, and you can see where it\'s going. Her colour and their panes are two halves of one piece of glass.', { solo: true, light: 32, swing: true, menu: ['Crosswind', 'Strike'] }],
    ['Knocked down before it lands', 'That\'s the trick. The swing never comes. Only now does the word appear.', { solo: true, light: 32, down: [1], number: { foe: 1, value: 25 } }],
    ['Go again', 'She has another turn, straight away. Hit the suitcase harder, or stop the umbrella too?', { solo: true, light: 32, down: [1], menu: ['Crosswind', 'Strike'], say: 'Again? Oh, go on then.' }],
    ['Both down', 'And one more turn, because she stopped that one as well. Spread your hits and you keep going.', { solo: true, light: 32, down: [1, 0], number: { foe: 0, value: 25 } }],
    ['They get up warier', 'For a moment their panes are shut, so her colour hurts and doesn\'t stop them. They open again after they\'ve moved.', { solo: true, light: 32, shut: [0, 1], menu: ['Crosswind', 'Strike'] }],
    ['Won', 'Your first pane of glass comes from here: Thorn, the colour she couldn\'t be.', { solo: true, light: 32, won: true, result: ['They\'re going home', 'Your first pane of glass: Thorn'] }],
    ['If you let it swing', 'The blow takes 32 of your 40 Light, and the next nip puts it out. She says what she saw, and you\'re back at the start in two seconds.', { solo: true, light: 0, lost: true }],
  ]

  const draw = {
    battle(figure, frames = ROUND) {
      figure.innerHTML = '<div class="phone"><svg viewBox="0 0 844 390" role="img"></svg></div><div class="steps"><button class="back">Back</button><p aria-live="polite"></p><button class="next">Next</button></div>'
      let step = 0
      const show = () => {
        const [title, text, state] = frames[step], svg = figure.querySelector('svg')
        svg.innerHTML = battle(state); svg.setAttribute('aria-label', `Battle screen: ${title}. ${text}`)
        figure.querySelector('p').innerHTML = `<b>${title}</b>${text}`
        figure.querySelector('.next').textContent = step === frames.length - 1 ? 'Again' : 'Next'
        figure.querySelector('.back').disabled = !step
      }
      figure.querySelector('.next').onclick = () => { step = (step + 1) % frames.length; show() }
      figure.querySelector('.back').onclick = () => { step = Math.max(0, step - 1); show() }
      show()
    },
    first(figure) { draw.battle(figure, FIRST) },
    loop(figure) {
      figure.innerHTML = `<div class="trail">${[['The day', 'Mend a lamp. Share a meal. See who lost what.', '#ffc870'], ['The well', 'Pick five. Set your glass. Go down.', '#f39ad0'], ['Three streets', 'Look, sneak, fight. Rest at each lamp, or go home.', '#7ea2ff'], ['The heart', 'A coven woman, and her masks.', '#a48cf0'], ['Home, the same night', 'Things go back to people. The street gets its colour.', '#9fe8c4']].map(([title, text, fill]) => `<div style="background:${fill}"><b>${title}</b><span>${text}</span></div>`).join('')}</div>`
    },
    explore(figure) {
      figure.innerHTML = '<div class="phone"><svg viewBox="0 0 844 390" role="img"></svg></div><div class="row"><button id="low">Lantern lowered</button><button id="high">Lantern raised</button></div><figcaption></figcaption>'
      const show = high => {
        const radius = high ? 250 : 112, svg = figure.querySelector('svg')
        const scene = colour => `<rect width="844" height="390" fill="${colour ? '#c9b79c' : '#77757a'}"/><path d="M0 0h844v104H0z" fill="${colour ? '#a5563f' : '#4b494f'}"/><path d="M0 104h844v22H0z" fill="${colour ? '#7c3e2e' : '#3b3a40'}"/>
          ${[30, 170, 310, 590, 730].map((x, n) => `<path d="M${x} 26h84v78h-84z" fill="${colour ? ['#4cc3bd', '#ffd75e', '#f39ad0', '#62b86f', '#7ea2ff'][n] : '#605e65'}"/><path d="M${x + 40} 26h5v78h-5zM${x} 60h84v5h-84z" fill="${colour ? '#5d2d20' : '#3b3a40'}"/>`).join('')}
          <path d="M456 30h70v96h-70z" fill="${colour ? '#17161a' : '#4b494f'}"/>${colour ? `<path d="M462 36h58v90h-58z" fill="#ffd98f"/>${words(464, 22, 15, 'A way through', '#fff')}` : ''}
          <path d="M0 214h844v5H0zM0 300h844v5H0z" fill="${colour ? '#b09d80' : '#6a686e'}"/>${[90, 250, 410, 570, 730].map(x => `<path d="M${x} 126h5l-30 264h-7z" fill="${colour ? '#b09d80' : '#6a686e'}"/>`).join('')}
          ${colour ? `<g transform="translate(572 262)"><path d="M-14 -12h28v20h-28z" fill="#b3204f"/><path d="M-6 -12v-6h12v6" fill="none" stroke="#17161a" stroke-width="3"/>${words(-34, 26, 15, 'Someone\'s lunch', '#17161a')}</g>` : ''}`
        svg.innerHTML = `<defs><clipPath id="lit"><ellipse cx="420" cy="262" rx="${radius}" ry="${radius * 0.72}"/></clipPath></defs>${scene(false)}<g clip-path="url(#lit)">${scene(true)}</g>
          <ellipse cx="420" cy="262" rx="${radius}" ry="${radius * 0.72}" fill="none" stroke="#ffe3ae" stroke-width="4"/>
          ${foe(690, 252, 0.62, FOES[2])}${high ? `<g class="pop">${pane(662, 134, 58, 40, '#fff')}${words(685, 165, 32, '!', '#b3204f')}</g>` : ''}${foe(160, 204, 0.55, FOES[1])}
          ${[[330, 292, 3], [352, 262, 4], [374, 300, 2], [392, 272, 1], [424, 292, 0]].map(([x, y, n]) => heroine(x, y, 0.5, TEAM[n], { lit: true })).join('')}${lantern(452, high ? 214 : 262, 0.34)}
          <circle cx="86" cy="308" r="48" fill="#17161a" opacity=".45"/><circle cx="104" cy="300" r="22" fill="#fff" opacity=".85"/>${pane(650, 296, 172, 44, high ? '#ffc870' : '#2c2b30')}${words(672, 325, 22, high ? 'Lower' : 'Raise', high ? '#17161a' : '#fff', slant)}${pane(668, 344, 154, 38, '#2c2b30')}${words(688, 370, 20, 'Flash · 2 Light', '#fff', slant)}
          ${pane(16, 12, 196, 36, '#17161a')}${words(34, 37, 20, 'Light 71 · Street 2', '#fff')}`
        svg.setAttribute('aria-label', high ? 'A grey street with a wide circle of colour. A hidden door and a lost lunch box show, and a clock has noticed.' : 'A grey street with a small circle of colour round five Heroines. Nothing has noticed them.')
        figure.querySelector('figcaption').textContent = high ? 'Raised: there\'s a hidden door, and somebody\'s lunch. The clock has seen you too.' : 'Lowered: nobody has noticed you. You haven\'t noticed much either.'
        figure.querySelector('#low').ariaPressed = String(!high); figure.querySelector('#high').ariaPressed = String(high)
      }
      figure.querySelector('#low').onclick = () => show(false); figure.querySelector('#high').onclick = () => show(true); show(true)
    },
    elements(figure) {
      const pairs = [['flame', 'frost', 'Cracked · opened by Blade'], ['radiance', 'shade', 'Blinded · opened by Shot'], ['storm', 'tide', 'Drenched · opened by Spell'], ['gale', 'thorn', 'Snared · opened by Shot'], ['steel', 'dream', 'Dozing · opened by anything']]
      figure.innerHTML = `<div class="pairs">${pairs.map(([a, b, trouble]) => `<section><div>${[a, b].map(one => `<span style="background:${hue(one)}"><svg viewBox="0 0 24 24" aria-hidden="true">${mark(one, 0, 0, 24)}</svg>${ELEMENTS[one][0]}</span>`).join('')}</div><em style="display:block">${trouble}</em></section>`).join('')}</div><figcaption>Five pairs. Each is the other's weakness, and each pair leaves one trouble.</figcaption>`
    },
    kit(figure) {
      const FIGHTS = { Blade: ['One foe, hard', 'Cracked'], Shot: ['Any foe, twice', 'Blinded and Snared'], Spell: ['Every foe, softer', 'Drenched'] }
      const TROUBLE = { flame: 'Cracked', frost: 'Cracked', radiance: 'Blinded', shade: 'Blinded', storm: 'Drenched', tide: 'Drenched', gale: 'Snared', thorn: 'Snared', steel: 'Dozing', dream: 'Dozing' }
      const PARTS = {
        Striker: ['A heavy hit, stronger the longer the chain. Then a plain one that finds whoever\'s down.', ['Sending a foe home gives her a Kindle', 'Late in a chain, her hit lands twice', 'She hits harder for each friend who\'s guttered', 'Hitting a Dazzled foe gives back Breath'], 'follows up'],
        Guard: ['Covers a friend or the lantern, and answers the hit. Or covers everybody.', ['A hit she covers fills her friend\'s Breath', 'She can\'t gutter while the lantern is bright', 'Covering the lantern makes the next pane free', 'The first foe she answers is Bare'], 'covers'],
        Blaster: ['A hit that leaves her drop on a foe: Bare, Slow or Dim. Or a volley that leaves it on all of them.', ['Her drops stay when a mask cracks', 'Bare foes lose their own-colour resistance', 'She takes a foe\'s lift for herself', 'A foe with her drop loses health each move'], 'follows up'],
        Support: ['Heals one Heroine and gets her on her feet. Or lifts a friend: Bright, Swift or Veiled.', ['Heals more, the lower the lantern', 'What\'s over when she heals becomes a small shield', 'Once a fight, her heal brings someone back', 'Whoever she passes to is Bright'], 'covers'],
        Trickster: ['Leaves her trouble on a foe. Or makes every foe look at her.', ['Her trouble jumps when its foe falls', 'She uses an opening without spending it', 'Dozing foes she hits stay asleep', 'Foes don\'t look at her while a friend stands'], 'follows up'],
      }
      const HABITS = ['Passing the light', 'Being passed to', 'Covering someone', 'Sending foes home', 'Healing', 'Acting last', 'Hitting a weakness', 'Using an opening', 'Leaving a trouble or a drop', 'Giving a lift', 'Being hurt', 'Being the only one standing']
      const options = list => list.map(one => `<option>${one}</option>`).join('')
      figure.innerHTML = `<div class="kit"><div><label>Element<select id="element">${Object.entries(ELEMENTS).map(([id, [name]]) => `<option value="${id}">${name}</option>`).join('')}</select></label><label>How she fights<select id="fights">${options(Object.keys(FIGHTS))}</select></label><label>Her part<select id="part">${options(Object.keys(PARTS))}</select></label><label>Her habit<select id="habit">${options(HABITS)}</select></label><label>Her flourish<select id="flourish"></select></label><button id="another">Another Heroine</button></div><div class="card" aria-live="polite"></div></div>`
      const field = id => figure.querySelector('#' + id)
      const flourishes = () => { field('flourish').innerHTML = options(PARTS[field('part').value][1]) }
      const show = () => {
        const element = field('element').value, fights = field('fights').value, part = field('part').value, [reach, opens] = FIGHTS[fights], card = figure.querySelector('.card')
        card.style.background = hue(element)
        card.innerHTML = `<h4>${ELEMENTS[element][0]} ${part}</h4><p>Hurt by ${ELEMENTS[OPPOSITE[element]][0]}. Dazzles ${ELEMENTS[OPPOSITE[element]][0]}.</p><p><b>Her colour</b>${reach}, in ${ELEMENTS[element][0]}. Can leave a foe ${TROUBLE[element]}.</p><p><b>Her way in</b>Opens foes who are ${opens}, or Dozing.</p><p><b>Her part</b>${PARTS[part][0]}</p><p><b>Her flourish</b>${field('flourish').value}.</p><p><b>What fills her Colour</b>${field('habit').value}.</p><p><b>As a Friend</b>She ${PARTS[part][2] === 'covers' ? 'takes the blow for a friend about to gutter' : 'adds a hit when a friend Dazzles someone'}.</p>`
      }
      for (const id of ['element', 'fights', 'habit', 'flourish']) field(id).onchange = show
      field('part').onchange = () => { flourishes(); show() }
      const PRESETS = [[6, 0, 0, 0, 0], [4, 1, 4, 7, 1], [0, 2, 2, 8, 0], [2, 0, 1, 2, 2], [1, 2, 3, 4, 0], [3, 1, 2, 6, 3]]
      let next = 0
      const load = () => { const [a, b, c, d, e] = PRESETS[next++ % PRESETS.length]; field('element').selectedIndex = a; field('fights').selectedIndex = b; field('part').selectedIndex = c; flourishes(); field('habit').selectedIndex = d; field('flourish').selectedIndex = e; show() }
      field('another').onclick = load; load()
    },
    mirror(figure) {
      const on = { lamp: true, bridge: false, mural: true }
      figure.innerHTML = '<div class="phone"><svg viewBox="0 0 844 420" role="img" aria-label="A street by day, and the same street upside down below it, in grey"></svg></div><div class="row"><button id="lamp">Mend the lamp</button><button id="bridge">Reopen the footbridge</button><button id="mural">Free the mural\'s lost colour</button></div>'
      const half = night => { const c = (day, dark) => night ? dark : day; return `<rect width="844" height="210" fill="${c('#f0cfa8', '#77757a')}"/><path d="M60 170V66h150v104zM620 170V44h170v126z" fill="${c('#b5654f', '#56545b')}"/><path d="M84 88h34v30H84zM150 88h34v30h-34zM650 66h36v32h-36zM722 66h36v32h-36z" fill="${c('#ffe9b8', '#45434a')}"/><path d="M0 170h330v40H0zM500 170h344v40H500z" fill="${c('#8a7f74', '#45434a')}"/><path d="M330 188h170v22H330z" fill="${c('#4cc3bd', '#605e65')}"/>
          ${on.bridge ? `<path d="M322 172q93-46 186 0v10q-93-44-186 0z" fill="${c('#7c3e2e', '#ffc870')}"/>` : ''}
          <path d="M258 60h7v112h-7zM240 60h42l-7-22h-28z" fill="#17161a"/><path d="M247 62h28l-5 16h-18z" fill="${on.lamp ? '#ffc870' : c('#8a7f74', '#45434a')}"/>${on.lamp && night ? '<circle cx="261" cy="90" r="76" fill="#ffc870" opacity=".32"/>' : ''}
          <path d="M636 112h138v46H636z" fill="${on.mural ? '#a48cf0' : c('#c9b79c', '#605e65')}"/>${on.mural ? '<circle cx="672" cy="136" r="15" fill="#ffd75e"/><path d="M692 158l26-38 24 38zM728 158l18-26 20 26z" fill="#62b86f"/>' : ''}` }
      const show = () => { figure.querySelector('svg').innerHTML = `<g>${half(false)}</g><g transform="translate(0 420) scale(1 -1)">${half(true)}</g><path d="M0 207h844v6H0z" fill="#17161a"/>${pane(16, 12, 106, 34, '#fff')}${words(36, 36, 23, 'By day', '#17161a', slant)}${pane(16, 374, 122, 34, '#17161a')}${words(36, 398, 23, 'By night', '#fff', slant)}`; for (const id of Object.keys(on)) figure.querySelector('#' + id).ariaPressed = String(on[id]) }
      for (const id of Object.keys(on)) figure.querySelector('#' + id).onclick = () => { on[id] = !on[id]; show() }
      show()
    },
    masks(figure) {
      const face = (fill, dark, extra) => `<svg viewBox="0 0 300 220" aria-hidden="true"><rect width="300" height="220" fill="#77757a"/><path d="M58 34q92-26 184 0 6 104-92 168Q52 138 58 34z" fill="${fill}" stroke="#17161a" stroke-width="6"/><path d="M150 24q48 0 92 10 6 104-92 168z" fill="${dark}"/><path d="M86 92q22-22 48 4-24 18-48-4zM166 96q26-26 48-4-24 22-48 4z" fill="#17161a"/>${extra}</svg>`
      figure.innerHTML = `<div class="masks">${[
        ['The public one', 'Charming. She\'d love to buy you breakfast.', face('#f6f3ec', '#dcd8ce', '<path d="M118 144q32 20 64 0-32 8-64 0z" fill="#b3204f"/>')],
        ['The pact one', 'Her coven\'s rule at full strength, in a new colour.', face('#7ea2ff', '#5878d0', '<path d="M118 150q32-18 64 0" stroke="#17161a" stroke-width="6" fill="none"/><path d="M164 24l-18 44 26 12-22 48" stroke="#17161a" stroke-width="6" fill="none"/>')],
        ['Her own face', 'She\'s losing, she\'s frightened, and she means every hit.', face('#f2c6a6', '#dba684', '<path d="M128 148h44" stroke="#17161a" stroke-width="6"/><path d="M58 34q40-12 84-14l-20 40 18 22-60 32q-20-34-22-80z" fill="#7ea2ff" stroke="#17161a" stroke-width="6"/><path d="M206 106q10 16 0 24-10-8 0-24z" fill="#a7dcf5"/>')],
      ].map(([title, text, svg]) => `<div>${svg}<b>${title}</b><p>${text}</p></div>`).join('')}</div>`
    },
    round(figure) { figure.innerHTML = '<p><a href="#top">The frame at the top of this page</a> plays one whole round, tap by tap.</p>' },
  }
  document.querySelector('header').id = 'top'
  for (const figure of document.querySelectorAll('[data-figure]')) draw[figure.dataset.figure](figure)
}
