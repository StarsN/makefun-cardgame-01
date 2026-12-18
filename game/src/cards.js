// cards.js — the 36-card set of Ninth Tide: Star-Chart Duel.
// Four suits (Tide, Ember, Star, Root) form an advantage ring:
// Tide douses Ember, Ember burns Root, Root drinks Tide, Star outshines all
// for +1 but is outshone by none — Star cards cost more to balance it.
// Every card has a cost (energy), attack, health, rarity and one ability:
// shield (absorbs first hit), draw, heal, pierce (ignores shield), surge
// (attacks the turn it lands) or ward (hero takes 1 less from it... hero
// gains 2 shield). The codex screen renders this exact table.
export const SUITS = {
  Tide:  { icon: '≋', color: '#2fa8c9', beats: 'Ember', blurb: 'douses Ember' },
  Ember: { icon: '♨', color: '#e0643a', beats: 'Root',  blurb: 'burns Root' },
  Root:  { icon: '❦', color: '#5da653', beats: 'Tide',  blurb: 'drinks Tide' },
  Star:  { icon: '✦', color: '#c9a83a', beats: null,    blurb: 'outshines all (+1 atk)' },
};
export const ABILITIES = {
  shield: 'Shield: absorbs the first hit',
  draw:   'Draw a card when played',
  heal:   'Heal your hero 3 when played',
  pierce: 'Pierce: ignores Shield',
  surge:  'Surge: may attack at once',
  ward:   'Ward: your hero gains 2 shield',
  none:   '—',
};
// [name, suit, cost, atk, hp, rarity, ability, flavour]
const TABLE = [
  ['Foam Sprite','Tide',1,2,1,'common','surge','It arrives before the wave does.'],
  ['Reef Keeper','Tide',2,2,4,'common','shield','The reef remembers every hull.'],
  ['Undertow','Tide',2,3,2,'common','pierce','The calm part is the trap.'],
  ['Lantern Fisher','Tide',3,3,4,'rare','draw','He fishes for light, mostly.'],
  ['Salt Widow','Tide',3,4,3,'rare','heal','Her soup cures and warns.'],
  ['Ninth Wave','Tide',5,6,5,'epic','surge','Count eight. Run on nine.'],
  ['Abyss Cartographer','Tide',4,4,6,'rare','draw','Maps what the dark keeps.'],
  ['Pearl Diver','Tide',2,1,3,'common','draw','One breath, one fortune.'],
  ['Storm Bell','Tide',6,7,7,'legendary','shield','It rings under water.'],
  ['Cinder Imp','Ember',1,3,1,'common','surge','Small fire, big opinions.'],
  ['Kiln Guard','Ember',2,2,5,'common','shield','Baked in his own armour.'],
  ['Ash Runner','Ember',3,4,2,'common','pierce','Faster than the fireline.'],
  ['Glassblower','Ember',3,3,4,'rare','draw','Breathes bottles into being.'],
  ['Coal Saint','Ember',4,5,4,'rare','heal','Warmth is a kind of mercy.'],
  ['Wildfire Mare','Ember',5,7,4,'epic','surge','No fence has held her.'],
  ['Forge Matron','Ember',4,4,7,'rare','ward','Every blade calls her mother.'],
  ['Spark Thief','Ember',2,2,2,'common','draw','Steals light, sells dawn.'],
  ['Last Ember','Ember',7,8,8,'legendary','pierce','It refuses to go out.'],
  ['Comet Herald','Star',2,3,2,'common','surge','News travels at comet speed.'],
  ['Chart Reader','Star',2,1,4,'common','draw','The sky is a timetable.'],
  ['Moon Moth','Star',3,3,3,'rare','heal','Dust from a kinder moon.'],
  ['Eclipse Warden','Star',4,4,6,'rare','shield','Stands where light stops.'],
  ['Falling Star','Star',4,6,2,'epic','pierce','Make a wish. Duck.'],
  ['Astrolabe Sage','Star',5,5,6,'rare','draw','Measures fate in brass.'],
  ['Aurora Dancer','Star',5,6,5,'epic','ward','The north sky, rehearsing.'],
  ['Void Astronomer','Star',6,7,6,'epic','draw','Catalogues the empty places.'],
  ['First Star','Star',8,9,9,'legendary','shield','Older than every map.'],
  ['Acorn Squire','Root',1,1,3,'common','ward','Small shield, big oath.'],
  ['Moss Archer','Root',2,3,2,'common','pierce','Arrows with soft landings.'],
  ['Briar Knight','Root',3,3,5,'common','shield','His armour grows back.'],
  ['Herb Witch','Root',3,2,4,'rare','heal','Every leaf is a sentence.'],
  ['Stag of Thorns','Root',4,5,5,'rare','surge','The forest, charging.'],
  ['Old Orchard','Root',5,4,9,'epic','heal','It feeds armies and bees.'],
  ['Root Speaker','Root',4,4,5,'rare','draw','Listens under the hill.'],
  ['Grave Gardener','Root',5,6,6,'epic','ward','Plants what must return.'],
  ['World Tree Sapling','Root',7,7,10,'legendary','shield','One day, the sky.'],
];
export const CARDS = TABLE.map(([name, suit, cost, atk, hp, rarity, ability, flavour], i) => ({
  id: i, name, suit, cost, atk, hp, rarity, ability, flavour,
}));
export const RARITY_COLOR = { common: '#9db4c0', rare: '#4aa3df', epic: '#b06fd6', legendary: '#e8b93e' };
export function suitBonus(attacker, defender) {
  if (attacker.suit === 'Star') return 1;
  return SUITS[attacker.suit].beats === defender.suit ? 2 : 0;
}
export function buildDeck(seedCards) {
  // A 24-card deck: the chosen suit's 9 plus a splash of the others.
  return seedCards.slice();
}
