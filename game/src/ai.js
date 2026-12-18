// ai.js — three rival chart-keepers, each with a deck bias and a temperament.
// The campaign ladder: beat Mira to unlock Bram, beat Bram to unlock the
// Ninth Keeper. Difficulty also scales how sharply the AI trades.
export const OPPONENTS = [
  { name: 'Mira of the Shallows', suit: 'Tide', life: 26, skill: 0.55,
    title: 'Chart-keeper of the first tide', taunt: 'The shallows have drowned prouder sailors.' },
  { name: 'Bram the Kiln-King', suit: 'Ember', life: 30, skill: 0.8,
    title: 'Chart-keeper of the kiln coast', taunt: 'Bring water. You will need it for the burns.' },
  { name: 'The Ninth Keeper', suit: 'Star', life: 34, skill: 1.0,
    title: 'Keeper of the last chart', taunt: 'Nine tides I have counted. You are not the tenth.' },
];
export function scorePlay(card, state, skill) {
  // Value a card the AI might play: body per energy, ability weight, and a
  // preference for suit advantage against the player's board.
  let s = (card.atk + card.hp) / (card.cost + 0.6);
  if (card.ability === 'draw' || card.ability === 'surge') s += 0.7;
  if (card.ability === 'heal' && state.aiLife < 14) s += 1.2;
  if (card.ability === 'shield') s += 0.4;
  const adv = state.playerBoard.some((m) =>
    (card.suit === 'Star') || ({ Tide: 'Ember', Ember: 'Root', Root: 'Tide' })[card.suit] === m.suit);
  if (adv) s += 0.6 * skill;
  return s + (1 - skill) * Math.random() * 1.6;
}
export function chooseAttackTarget(attacker, state, skill) {
  // Returns index into playerBoard, or -1 for the hero. Skilled AI removes
  // the biggest threat it can kill; weaker AI sometimes just goes face.
  const board = state.playerBoard;
  let best = -1, bestVal = 0;
  board.forEach((m, i) => {
    const dmg = attacker.atk + (attacker.suit === 'Star' ? 1 :
      ({ Tide: 'Ember', Ember: 'Root', Root: 'Tide' })[attacker.suit] === m.suit ? 2 : 0);
    const kills = dmg >= m.hpNow && !(m.shieldUp && attacker.ability !== 'pierce');
    const val = kills ? m.atk * 2 + m.cost : m.atk * 0.4;
    if (val > bestVal) { bestVal = val; best = i; }
  });
  if (best >= 0 && (skill > 0.6 || Math.random() < skill)) return best;
  if (board.length && Math.random() > skill + 0.25) return Math.floor(Math.random() * board.length);
  return -1;
}
