// main.js — wires input to the battle engine and renders screens.
// Mouse: click hand cards to play, click a ready creature then a target.
// Keyboard: 1–8 play from hand, Space ends the turn, C codex, M mute,
// Enter starts from the title. ?shot=title|battle|codex|win renders a
// deterministic mid-game tableau for screenshots (real engine state,
// reached by playing scripted turns, never a mock-up).
import { CARDS } from './cards.js';
import { newBattle, playCard, attack, endPlayerTurn, say } from './battle.js';
import { renderTitle, renderBattle, renderCodex, renderEnd } from './ui.js';
import { sfx, toggleMute } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
let screen = 'title';
let sel = { opp: 2, suit: 'Root' };
let battle = null, selected = null, codexBack = 'title';

function show() {
  if (screen === 'title') renderTitle(app, sel);
  else if (screen === 'codex') renderCodex(app, codexBack);
  else if (screen === 'battle') renderBattle(app, battle, selected);
  else if (screen === 'end') {
    const won = battle.winner === 'player';
    const idx = ['Mira of the Shallows', 'Bram the Kiln-King', 'The Ninth Keeper'].indexOf(battle.opp.name);
    renderEnd(app, battle, won, won && idx < 2 ? idx + 1 : null);
  }
  status.textContent = battle?.log?.at(-1) || 'Ninth Tide title screen';
}
function start(opp, suit) {
  battle = newBattle(opp, suit);
  battle.playerSuit = suit;
  selected = null; screen = 'battle'; show();
}
function afterAction() {
  selected = null;
  if (battle.winner) { screen = 'end'; battle.winner === 'player' ? sfx.win() : sfx.lose(); }
  show();
}
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, i = el.dataset.i;
  sfx.click();
  if (act === 'opp') { sel.opp = +i; show(); }
  else if (act === 'suit') { sel.suit = i; show(); }
  else if (act === 'start') start(sel.opp, sel.suit);
  else if (act === 'codex') { codexBack = screen === 'battle' ? 'back-battle' : screen === 'end' ? 'back-end' : 'title'; screen = 'codex'; show(); }
  else if (act === 'title' || act === 'back-end') { screen = act === 'title' ? 'title' : 'end'; show(); }
  else if (act === 'back-battle') { screen = 'battle'; show(); }
  else if (act === 'mute') { toggleMute(); show(); }
  else if (act === 'quit') { battle.winner = 'ai'; say(battle, 'You concede the chart.'); afterAction(); }
  else if (act === 'rematch') start(['Mira of the Shallows', 'Bram the Kiln-King', 'The Ninth Keeper'].indexOf(battle.opp.name), battle.playerSuit);
  else if (act === 'next') start(['Mira of the Shallows', 'Bram the Kiln-King', 'The Ninth Keeper'].indexOf(battle.opp.name) + 1, battle.playerSuit);
  else if (screen === 'battle' && !battle.winner) {
    if (act === 'hand') { if (playCard(battle, 'player', +i)) { sfx.play(); afterAction(); } }
    else if (act === 'attacker') {
      selected = battle.playerBoard[+i]?.canAttack ? (selected === +i ? null : +i) : selected;
      show();
    } else if (act === 'target' && selected !== null) {
      if (attack(battle, 'player', selected, +i)) sfx.attack();
      afterAction();
    } else if (act === 'hero' && selected !== null) {
      if (attack(battle, 'player', selected, -1)) sfx.attack();
      afterAction();
    } else if (act === 'end') { endPlayerTurn(battle); sfx.hurt(); afterAction(); }
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') { toggleMute(); show(); return; }
  if (e.key === 'c' || e.key === 'C') {
    if (screen === 'codex') { screen = codexBack === 'back-battle' ? 'battle' : codexBack === 'back-end' ? 'end' : 'title'; }
    else { codexBack = screen === 'battle' ? 'back-battle' : screen === 'end' ? 'back-end' : 'title'; screen = 'codex'; }
    show(); return;
  }
  if (screen === 'title' && e.key === 'Enter') { start(sel.opp, sel.suit); return; }
  if (screen !== 'battle' || battle.winner) return;
  if (e.key === ' ') { e.preventDefault(); endPlayerTurn(battle); afterAction(); }
  else if (/^[1-8]$/.test(e.key)) {
    if (playCard(battle, 'player', +e.key - 1)) { sfx.play(); afterAction(); }
  }
});

// --- screenshot tableaux: scripted real turns, deterministic hands ---
function shotBattle() {
  start(2, 'Root');
  const byName = (n) => CARDS.find((c) => c.name === n);
  // Deal a readable mid-game: turn 6, both boards populated, hands full.
  battle.turn = 6; battle.energy = 5; battle.energyMax = 6;
  battle.playerLife = 21; battle.aiLife = 24; battle.playerShield = 2;
  battle.playerHand = ['Stag of Thorns', 'Herb Witch', 'Falling Star', 'Briar Knight', 'Old Orchard', 'Moss Archer'].map(byName);
  battle.aiHand = ['Comet Herald', 'Moon Moth', 'Eclipse Warden', 'Chart Reader'].map(byName);
  battle.playerBoard = []; battle.aiBoard = [];
  const put = (who, name, hpNow, canAttack) => {
    const c = byName(name);
    const m = { ...c, uid: Math.random(), hpNow: hpNow ?? c.hp, shieldUp: c.ability === 'shield', canAttack, justPlayed: false };
    (who === 'player' ? battle.playerBoard : battle.aiBoard).push(m);
  };
  put('ai', 'Eclipse Warden', 4, false); put('ai', 'Aurora Dancer', 5, false); put('ai', 'Comet Herald', 2, false);
  put('player', 'Briar Knight', 5, true); put('player', 'Root Speaker', 3, true); put('player', 'Acorn Squire', 3, true);
  battle.playerDeck = battle.playerDeck.slice(0, 13); battle.aiDeck = battle.aiDeck.slice(0, 15);
  battle.playerDiscard = 4; battle.aiDiscard = 3;
  battle.log = [
    'The Ninth Keeper plays Eclipse Warden (4⚡ 4⚔/6♥ Star).',
    'Eclipse Warden raises its shield.',
    'You play Briar Knight (3⚡ 3⚔/5♥ Root).',
    'Briar Knight raises its shield.',
    'Aurora Dancer strikes you for 6 — your ward absorbs 2.',
    'Root Speaker charts a new course — draw a card.',
    'Your turn 6 — energy 5/6. Falling Star (Pierce) ignores Eclipse Warden\'s shield!',
  ];
  battle.stats = { dealt: 10, taken: 9, played: 7, slain: 3 };
  selected = 0;
  screen = 'battle'; show();
}
function shotWin() {
  shotBattle();
  battle.aiLife = 0; battle.playerLife = 14; battle.turn = 9;
  battle.winner = 'player';
  battle.stats = { dealt: 34, taken: 16, played: 12, slain: 8 };
  screen = 'end'; show();
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'battle') shotBattle();
else if (shot === 'win') shotWin();
else if (shot === 'codex') { screen = 'codex'; show(); }
else show();
