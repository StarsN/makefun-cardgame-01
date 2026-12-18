// ui.js — renders every screen of Ninth Tide as DOM: title with the rival
// ladder and suit picker, the duel table (both heroes, both boards, both
// hands, energy, deck/discard counts, battle log), the 36-card codex, and
// the win / loss settlement screens. Card faces are pure CSS + suit glyphs:
// cost orb, name, suit, ability text, flavour, attack/health — all readable.
import { CARDS, SUITS, ABILITIES, RARITY_COLOR } from './cards.js';
import { OPPONENTS } from './ai.js';
import { isMuted } from './audio.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function cardHtml(card, opts = {}) {
  const hp = card.hpNow ?? card.hp;
  const hurt = hp < card.hp ? ' hurt' : '';
  return `<div class="card ${opts.small ? 'small' : ''} ${opts.cls || ''}" data-act="${opts.act || ''}" data-i="${opts.i ?? ''}"
      style="border-color:${RARITY_COLOR[card.rarity]}" title="${esc(card.name)} — ${esc(ABILITIES[card.ability])}">
    <div class="cost">${card.cost}</div>
    ${card.shieldUp ? '<div class="shieldtag" title="Shield up">🛡</div>' : ''}
    <div class="nm">${esc(card.name)}</div>
    <div class="suit" style="color:${SUITS[card.suit].color}">${SUITS[card.suit].icon} ${card.suit.toUpperCase()} · ${card.rarity}</div>
    <div class="art" style="color:${SUITS[card.suit].color}">${SUITS[card.suit].icon}</div>
    <div class="ab">${card.ability !== 'none' ? esc(ABILITIES[card.ability]) : ''}</div>
    ${opts.small ? '' : `<div class="fl">“${esc(card.flavour)}”</div>`}
    ${opts.key ? `<div class="key">${opts.key}</div>` : ''}
    <div class="stats"><span>⚔ ${card.atk}</span><span class="hp${hurt}">♥ ${hp}</span></div>
  </div>`;
}
export function renderTitle(app, sel) {
  app.innerHTML = `
    <h1 class="logo">✦ NINTH TIDE ✦</h1>
    <div class="sub">S T A R - C H A R T &nbsp; D U E L</div>
    <p class="tag">A 36-card duelling game of tides and star-charts. Spend energy, field your
    creatures, and exploit the suit ring — <b style="color:#2fa8c9">Tide ≋ douses Ember ♨</b>,
    <b style="color:#e0643a">Ember burns Root ❦</b>, <b style="color:#5da653">Root drinks Tide</b>,
    and <b style="color:#c9a83a">Star ✦ outshines all</b> — to burn your rival's chart before yours goes dark.</p>
    <div class="boardlabel">CHOOSE YOUR RIVAL — THE LADDER OF THREE KEEPERS</div>
    <div class="row" style="margin:8px 0 14px">
      ${OPPONENTS.map((o, i) => `<button class="opp ${sel.opp === i ? 'sel' : ''}" data-act="opp" data-i="${i}">
        <b>${i + 1}. ${esc(o.name)}</b> ${SUITS[o.suit].icon}<br>
        <span class="t">${esc(o.title)} · ♥ ${o.life}</span><br>“${esc(o.taunt)}”</button>`).join('')}
    </div>
    <div class="boardlabel">YOUR DECK'S HOME SUIT</div>
    <div class="row" style="margin:8px 0 16px">
      ${Object.keys(SUITS).map((s) => `<button class="suitbtn ${sel.suit === s ? 'sel' : ''}" data-act="suit" data-i="${s}"
        style="border-color:${SUITS[s].color}">${SUITS[s].icon} ${s} <small>(${SUITS[s].blurb})</small></button>`).join('')}
    </div>
    <div class="row">
      <button class="big" data-act="start">⚔ &nbsp;Begin the duel</button>
      <button class="big" data-act="codex">📖 &nbsp;Card codex (36 cards)</button>
      <button class="big" data-act="mute">${isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
    </div>
    <div class="keys">
      <kbd>1</kbd>–<kbd>8</kbd> play a card from hand &nbsp;·&nbsp; click a glowing creature, then click its target
      (or the enemy hero) &nbsp;·&nbsp; <kbd>Space</kbd> end turn &nbsp;·&nbsp; <kbd>C</kbd> codex &nbsp;·&nbsp; <kbd>M</kbd> mute<br>
      Energy grows +1 each turn (max 8) · boards hold 5 · Shield absorbs one hit · Pierce ignores Shield ·
      Surge attacks at once · an empty deck bites for 1 a draw.
    </div>`;
}
function heroHtml(name, life, maxLife, shield, deck, discard, mine, targetable) {
  const pct = Math.max(0, Math.min(100, (life / maxLife) * 100));
  return `<div class="hero panel" ${targetable ? 'data-act="hero" style="cursor:crosshair;outline:3px dashed #ff5d47"' : ''}>
    <div class="name">${esc(name)}${targetable ? ' 🎯' : ''}</div>
    <div class="life">♥ ${life} <small>/ ${maxLife}${shield ? ` · 🛡 ${shield}` : ''}</small></div>
    <div class="bar ${mine ? 'mine' : ''}"><i style="width:${pct}%"></i></div>
    <div class="counts">🂠 deck ${deck} · discard ${discard}</div>
  </div>`;
}
export function renderBattle(app, s, selected) {
  const opp = s.opp;
  app.innerHTML = `
    ${heroHtml(`${opp.name} — ${opp.suit} keeper`, s.aiLife, opp.life, s.aiShield, s.aiDeck.length, s.aiDiscard, false, selected !== null)}
    <div class="hand" style="padding-top:8px">${s.aiHand.map(() => '<div class="oppback">✦</div>').join('') || '<span class="empty">rival hand empty</span>'}</div>
    <div class="boardlabel">${esc(opp.name.toUpperCase())}'S CREATURES ${selected !== null ? '— CLICK A TARGET 🎯' : ''}</div>
    <div class="board">${s.aiBoard.map((m, i) => cardHtml(m, { small: true, act: 'target', i, cls: selected !== null ? 'targetable' : '' })).join('') || '<span class="empty">no creatures — strike the hero directly</span>'}</div>
    <div id="midbar">
      <div class="panel energy">⚡ ${s.energy}/${s.energyMax}<br><small style="font-size:14px;color:#9fc6dd">turn ${s.turn}</small></div>
      <div id="log" class="panel">${s.log.slice(-9).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      <button data-act="end" ${s.winner ? 'disabled' : ''} style="align-self:center;font-size:19px">End turn ⏎<br><small>(Space)</small></button>
      <button data-act="codex" style="align-self:center">📖<br><small>codex</small></button>
      <button data-act="quit" style="align-self:center">✕<br><small>concede</small></button>
    </div>
    <div class="boardlabel">YOUR CREATURES — GLOWING ONES CAN ATTACK</div>
    <div class="board">${s.playerBoard.map((m, i) => cardHtml(m, { small: true, act: 'attacker', i,
      cls: selected === i ? 'selected' : (m.canAttack && !s.winner ? 'ready' : '') })).join('') || '<span class="empty">your board is empty — play a card below</span>'}</div>
    ${heroHtml(`You — chart-keeper of the ${s.playerSuit || ''} tide`, s.playerLife, 30, s.playerShield, s.playerDeck.length, s.playerDiscard, true, false)}
    <div class="hand">${s.playerHand.map((c, i) => cardHtml(c, { act: 'hand', i, key: i + 1,
      cls: !s.winner && c.cost <= s.energy && s.playerBoard.length < 5 ? 'playable' : 'unplayable' })).join('') || '<span class="empty">hand empty</span>'}</div>
    <div class="keys">Click a green card (or press its number) to play it · click a glowing creature, then its target · <kbd>Space</kbd> end turn · <kbd>C</kbd> codex · <kbd>M</kbd> ${isMuted() ? 'unmute' : 'mute'}</div>`;
  const log = app.querySelector('#log'); if (log) log.scrollTop = log.scrollHeight;
}
export function renderCodex(app, back) {
  app.innerHTML = `
    <h1 class="logo" style="font-size:42px">📖 The Codex — all 36 cards</h1>
    <p class="tag">Four suits, nine cards each. Cost ⚡ top-left, attack ⚔ and health ♥ at the foot.
    Rarity frames: common, rare, epic, legendary. Suit ring: Tide ≋ &gt; Ember ♨ &gt; Root ❦ &gt; Tide (+2 damage), Star ✦ +1 against all.</p>
    <div class="codexgrid">${CARDS.map((c) => cardHtml(c, { small: true })).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="big" data-act="${back}">← Back</button></div>`;
}
export function renderEnd(app, s, won, nextOpp) {
  const st = s.stats;
  app.innerHTML = `
    <div class="endtitle ${won ? '' : 'lose'}">${won ? '✦ THE CHART IS YOURS ✦' : '🌊 THE TIDE TAKES THIS ONE'}</div>
    <p class="tag">${won
      ? `${esc(s.opp.name)}'s chart burns to gold ash. The ${esc(s.opp.suit)} coast is yours, keeper.`
      : `${esc(s.opp.name)} folds your chart into the dark. “${esc(s.opp.taunt)}”`}</p>
    <div class="statsgrid">
      <div class="panel statbox"><b>${s.turn}</b>turns duelled</div>
      <div class="panel statbox"><b>${st.dealt}</b>damage dealt</div>
      <div class="panel statbox"><b>${st.taken}</b>damage taken</div>
      <div class="panel statbox"><b>${st.played}</b>cards played</div>
      <div class="panel statbox"><b>${st.slain}</b>creatures slain</div>
      <div class="panel statbox"><b>♥ ${Math.max(0, s.playerLife)}</b>your life left</div>
    </div>
    <div class="row">
      ${won && nextOpp !== null ? `<button class="big" data-act="next">⚔ Face ${esc(OPPONENTS[nextOpp].name)} →</button>` : ''}
      <button class="big" data-act="rematch">↻ Rematch ${esc(s.opp.name)}</button>
      <button class="big" data-act="title">⌂ Title screen</button>
      <button class="big" data-act="codex">📖 Codex</button>
    </div>
    <div class="keys">Ninth Tide — 36 cards · 4 suits · 3 rival keepers · 6 abilities (Shield, Pierce, Surge, Draw, Heal, Ward)</div>`;
}
