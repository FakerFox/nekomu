// A cat keeps its identity when it leaves the room and comes back.
// steps is the chance of taking the stairs on an unhurried descent.
// On open ground, sprawl and bellyUp are alternatives to curling up.
// Restlessness is a separate draw for each nap, including on a perch.
const ordinary = { rest: 0.18, roll: 0.38, steps: 0.46, sprawl: 0.28, bellyUp: 0.12, restless: 0.2, washAfterFall: 0.35 };
const lively = { rest: 0.07, roll: 0.55, steps: 0.21, sprawl: 0.45, bellyUp: 0.31, restless: 0.86, washAfterFall: 0.6 };
const sleepy = { rest: 0.85, roll: 0.16, steps: 0.76, sprawl: 0.7, bellyUp: 0.07, restless: 0.12, washAfterFall: 0.15, linger: true };
const laidBack = { rest: 0.76, roll: 0.81, steps: 0.66, sprawl: 0.2, bellyUp: 0.65, restless: 0.44, washAfterFall: 0.85, linger: true };

// Paw preference from the cat's perspective: right +1, left -1, either 0.
// Sex is descriptive and does not determine paw choice or temperament.
// catInterest (0..1): how much the cat cares about other cats; < 0.22 is aloof/solitary.
const profiles = [
  ['こむぎ', 'オス',  1, ordinary, 0xe39447, 0x8e411e, 1, 0.78],
  ['すず',   'メス', -1, laidBack, 0x99948d, 0x373634, 1, 0.84],
  ['くろ',   'オス',  0, lively,   0x322f30, 0x1f2021, 0, 0.65],
  ['ゆき',   'メス', -1, sleepy,   0xfff7ea, 0xf4e9ce, 0, 0.08],
  ['あずき', 'メス',  1, ordinary, 0x653c2c, 0x302321, 2, 0.62],
  ['むぎ',   'オス',  1, ordinary, 0xe9bd7d, 0xb97d42, 1, 0.88],
  ['ハチ',   'オス', -1, lively,   0x383439, 0x252526, 1, 0.58],
  ['そら',   'メス',  0, lively,   0xacbdcc, 0x59636d, 0, 0.74],
  ['もも',   'メス', -1, ordinary, 0xdba56d, 0x9e552c, 2, 0.85],
  ['まめ',   'オス',  1, ordinary, 0x9c7956, 0x3c2a20, 0, 0.52],
  ['りん',   'メス',  1, ordinary, 0xedcda5, 0x846041, 3, 0.14],
  ['しお',   'オス', -1, lively,   0xece5d5, 0xcfbd9d, 1, 0.72],
  ['ルナ',   'メス',  0, laidBack, 0x515159, 0x21212a, 0, 0.07],
  ['ラテ',   'オス', -1, ordinary, 0xba8253, 0x734026, 1, 0.56],
  ['こてつ', 'オス',  1, lively,   0x897969, 0x44352a, 1, 0.64],
  ['みけ',   'メス',  1, ordinary, 0xb46b34, 0x603a1c, 2, 0.76],
  ['おもち', 'オス', -1, sleepy,   0xfffbf3, 0xede8de, 0, 0.10],
  ['ごま',   'メス',  0, ordinary, 0x7d8383, 0x303737, 1, 0.15],
  ['きなこ', 'メス',  1, ordinary, 0xf5ae66, 0xb46834, 0, 0.82],
  ['モカ',   'オス', -1, lively,   0xe1c9b0, 0x432f24, 3, 0.60],
].map(([name, sex, pawBias, habit, base, dark, pattern, catInterest]) => ({
  name, sex, pawBias, habit, base, dark, pattern, catInterest,
}));
