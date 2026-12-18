// battle.js — the duel engine: decks, energy, boards, combat, abilities.
// Pure state transitions (no DOM), so ui.js only renders and main.js wires
// input. Rules in one place: heroes start at 30 (rivals vary), energy grows
// by 1 each of your turns up to 8 and refills, you draw 1 a turn (opening
// hand 4), boards hold at most 5, a minion may attack once per turn and not
// the turn it lands unless it has Surge. Suit advantage adds damage:
// Tide>Ember>Root>Tide is +2, Star is +1 against everything.
import { CARDS, suitBonus } from './cards.js';
import { OPPONENTS, scorePlay, chooseAttackTarget } from './ai.js';

export const BOARD_MAX = 5, ENERGY_MAX = 8, HAND_MAX = 8;
let uid = 1;
export function shuffled(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function deckFor(suit) {
  // 24 cards: every card of the home suit (9), two copies of its cheap half,
  // and a splash of the suit it beats plus two Star cards.
  const home = CARDS.filter((c) => c.suit === suit);
  const beats = { Tide: 'Ember', Ember: 'Root', Root: 'Tide', Star: 'Tide' }[suit];
  const splash = CARDS.filter((c) => c.suit === beats && c.cost <= 4).slice(0, 4);
  const stars = CARDS.filter((c) => c.suit === 'Star' && c.cost <= 4).slice(0, 2);
  return shuffled([...home, ...home.filter((c) => c.cost <= 3), ...splash, ...stars,
    ...home.filter((c) => c.cost >= 4).slice(0, 3)]);
}
function minion(card) {
  return { ...card, uid: uid++, hpNow: card.hp, shieldUp: card.ability === 'shield',
           canAttack: card.ability === 'surge', justPlayed: true };
}
export function newBattle(opponentIndex, playerSuit = 'Root') {
  const opp = OPPONENTS[opponentIndex];
  const s = {
    opp, turn: 1, phase: 'player', winner: null,
    playerLife: 30, aiLife: opp.life, playerShield: 0, aiShield: 0,
    energy: 1, energyMax: 1, aiEnergy: 1, aiEnergyMax: 1,
    playerDeck: deckFor(playerSuit), aiDeck: deckFor(opp.suit),
    playerHand: [], aiHand: [], playerBoard: [], aiBoard: [],
    playerDiscard: 0, aiDiscard: 0, log: [], stats: { dealt: 0, taken: 0, played: 0, slain: 0 },
  };
  for (let i = 0; i < 4; i++) { drawCard(s, 'player'); drawCard(s, 'ai'); }
  say(s, `${opp.name} shuffles a ${opp.suit} deck. “${opp.taunt}”`);
  say(s, `Your turn 1 — energy 1/1. Play a card (click or 1–${s.playerHand.length}), Space ends turn.`);
  return s;
}
export function say(s, text) { s.log.push(text); if (s.log.length > 40) s.log.shift(); }
export function drawCard(s, who) {
  const deck = who === 'player' ? s.playerDeck : s.aiDeck;
  const hand = who === 'player' ? s.playerHand : s.aiHand;
  if (!deck.length) { // fatigue: empty deck bites
    if (who === 'player') { s.playerLife -= 1; say(s, 'Your deck is empty — fatigue bites for 1.'); }
    else { s.aiLife -= 1; say(s, `${s.opp.name}'s deck is empty — fatigue bites for 1.`); }
    checkEnd(s); return null;
  }
  const card = deck.pop();
  if (hand.length >= HAND_MAX) { say(s, `${who === 'player' ? 'Your' : s.opp.name + "'s"} hand is full — ${card.name} is discarded.`); return null; }
  hand.push(card); return card;
}
function onPlay(s, who, card, m) {
  if (card.ability === 'draw') { drawCard(s, who); say(s, `${card.name} charts a new course — draw a card.`); }
  if (card.ability === 'heal') {
    if (who === 'player') s.playerLife = Math.min(30, s.playerLife + 3);
    else s.aiLife = Math.min(s.opp.life, s.aiLife + 3);
    say(s, `${card.name} tends wounds — hero heals 3.`);
  }
  if (card.ability === 'ward') {
    if (who === 'player') s.playerShield += 2; else s.aiShield += 2;
    say(s, `${card.name} wards its hero — +2 shield.`);
  }
  if (m.shieldUp) say(s, `${card.name} raises its shield.`);
}
export function playCard(s, who, handIndex) {
  const hand = who === 'player' ? s.playerHand : s.aiHand;
  const board = who === 'player' ? s.playerBoard : s.aiBoard;
  const card = hand[handIndex];
  if (!card || board.length >= BOARD_MAX) return false;
  const energy = who === 'player' ? s.energy : s.aiEnergy;
  if (card.cost > energy) return false;
  if (who === 'player') { s.energy -= card.cost; s.stats.played++; } else s.aiEnergy -= card.cost;
  hand.splice(handIndex, 1);
  const m = minion(card); board.push(m);
  say(s, `${who === 'player' ? 'You play' : s.opp.name + ' plays'} ${card.name} (${card.cost}⚡ ${card.atk}⚔/${card.hp}♥ ${card.suit}).`);
  onPlay(s, who, card, m);
  checkEnd(s);
  return true;
}
function damageHero(s, who, amount) {
  if (who === 'player') {
    const absorbed = Math.min(s.playerShield, amount);
    s.playerShield -= absorbed; s.playerLife -= (amount - absorbed);
    s.stats.taken += amount - absorbed;
  } else {
    const absorbed = Math.min(s.aiShield, amount);
    s.aiShield -= absorbed; s.aiLife -= (amount - absorbed);
    s.stats.dealt += amount - absorbed;
  }
}
export function attack(s, who, boardIndex, targetIndex) {
  // targetIndex -1 = enemy hero. Returns true if the attack happened.
  const mine = who === 'player' ? s.playerBoard : s.aiBoard;
  const theirs = who === 'player' ? s.aiBoard : s.playerBoard;
  const atk = mine[boardIndex];
  if (!atk || !atk.canAttack || s.winner) return false;
  atk.canAttack = false;
  if (targetIndex < 0) {
    const dmg = atk.atk + (atk.suit === 'Star' ? 1 : 0);
    say(s, `${atk.name} strikes ${who === 'player' ? s.opp.name : 'you'} for ${dmg}.`);
    damageHero(s, who === 'player' ? 'ai' : 'player', dmg);
  } else {
    const def = theirs[targetIndex];
    if (!def) return false;
    const dmg = atk.atk + suitBonus(atk, def);
    const back = def.atk + suitBonus(def, atk);
    const bonusNote = suitBonus(atk, def) ? ` (+${suitBonus(atk, def)} suit advantage)` : '';
    if (def.shieldUp && atk.ability !== 'pierce') {
      def.shieldUp = false;
      say(s, `${atk.name} hits ${def.name}'s shield — absorbed${bonusNote}.`);
    } else {
      def.hpNow -= dmg;
      say(s, `${atk.name} hits ${def.name} for ${dmg}${bonusNote}.`);
    }
    if (atk.shieldUp && def.ability !== 'pierce') { atk.shieldUp = false; say(s, `${def.name} strikes back into ${atk.name}'s shield — absorbed.`); }
    else { atk.hpNow -= back; say(s, `${def.name} strikes back for ${back}.`); }
    for (const [board, isMine] of [[theirs, false], [mine, true]]) {
      for (let i = board.length - 1; i >= 0; i--) {
        if (board[i].hpNow <= 0) {
          say(s, `${board[i].name} is slain.`);
          if (who === 'player' && !isMine) s.stats.slain++;
          if (isMine === (who === 'player')) s.playerDiscard++; else s.aiDiscard++;
          board.splice(i, 1);
        }
      }
    }
  }
  checkEnd(s);
  return true;
}
export function checkEnd(s) {
  if (s.winner) return;
  if (s.aiLife <= 0) { s.winner = 'player'; say(s, `${s.opp.name}'s chart burns — you win the duel!`); }
  else if (s.playerLife <= 0) { s.winner = 'ai'; say(s, 'Your chart goes dark — the tide takes this one.'); }
}
export function endPlayerTurn(s) {
  if (s.winner) return;
  s.phase = 'ai';
  say(s, `— ${s.opp.name}'s turn —`);
  s.aiEnergyMax = Math.min(ENERGY_MAX, s.aiEnergyMax + (s.turn > 1 ? 1 : 0));
  s.aiEnergy = s.aiEnergyMax;
  for (const m of s.aiBoard) { m.canAttack = true; m.justPlayed = false; }
  drawCard(s, 'ai');
  // Play cards greedily by score while energy and board allow.
  let guard = 0;
  while (!s.winner && guard++ < 8) {
    let bestI = -1, bestScore = 0;
    s.aiHand.forEach((c, i) => {
      if (c.cost <= s.aiEnergy && s.aiBoard.length < BOARD_MAX) {
        const sc = scorePlay(c, s, s.opp.skill);
        if (sc > bestScore) { bestScore = sc; bestI = i; }
      }
    });
    if (bestI < 0) break;
    playCard(s, 'ai', bestI);
  }
  // Attack with everything that can.
  guard = 0;
  while (!s.winner && guard++ < 8) {
    const i = s.aiBoard.findIndex((m) => m.canAttack);
    if (i < 0) break;
    attack(s, 'ai', i, chooseAttackTarget(s.aiBoard[i], s, s.opp.skill));
  }
  if (s.winner) return;
  s.turn++;
  s.phase = 'player';
  s.energyMax = Math.min(ENERGY_MAX, s.energyMax + 1);
  s.energy = s.energyMax;
  for (const m of s.playerBoard) { m.canAttack = true; m.justPlayed = false; }
  drawCard(s, 'player');
  say(s, `Your turn ${s.turn} — energy ${s.energy}/${s.energyMax}.`);
}
