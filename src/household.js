// Only durable data crosses the storage boundary. No meshes, positions,
// timers or object references from the live room belong in a save.
const householdKey = 'nekomu.household.v1';
const temperaments = {
  ordinary: ['マイペース', ordinary],
  lively: ['活発', lively],
  sleepy: ['お昼寝好き', sleepy],
  laidBack: ['ごろごろ好き', laidBack],
  cuddly: ['あまえんぼう', ordinary],
  explorer: ['好奇心旺盛', ordinary],
};
const pets = profiles.map((p) => ({ ...p, temper: habitKey(p), favorite: null }));
const changedBonds = new Set();
let saveTimer, storageWarning = '';

function editPet({ id, name, coat, temper }) {
  const pet = pets[id];
  const habit = temperaments[temper][1];
  Object.assign(pet, { name, coat, temper, habit });
  const c = pool[id];
  if (!c) return;
  c.name = name;
  if (coat !== c.coat) setCoat(c, coat);
  if (temper !== c.temper) {
    c.temper = temper;
    c.habit = habit;
    resetNeeds(c);
  }
  if (c === selected) showIdentity(c);
}

function loadHousehold() {
  const validId = (id) => Number.isInteger(id) && id >= 0 && id < MAX_CATS;
  try {
    const json = localStorage.getItem(householdKey);
    if (!json) return;
    const { order, count, cats: saved, bonds } = JSON.parse(json);
    if (!Array.isArray(order) || order.length !== MAX_CATS || !order.every(validId) ||
        new Set(order).size !== MAX_CATS || !Number.isInteger(count) || count < 1 || count > MAX_CATS ||
        !Array.isArray(saved) || !Array.isArray(bonds)) throw Error('Invalid household');

    homeOrder.splice(0, MAX_CATS, ...order);
    requested = count;
    const items = new Set();
    for (const pet of saved) {
      if (!pet || !validId(pet.id) || !validId(pet.coat) || typeof pet.name !== 'string' ||
          !pet.name.trim() || pet.name.length > 12 ||
          typeof pet.temper !== 'string' || !Object.hasOwn(temperaments, pet.temper)) continue;
      editPet(pet);
      const toy = pet.favorite;
      if (toy && typeof toy.itemId === 'string' && toy.itemId && !items.has(toy.itemId) &&
          typeof toy.kind === 'string' && Object.hasOwn(plushNames, toy.kind) && [-1, 0, 1].includes(toy.side)) {
        pets[pet.id].favorite = toy;
        items.add(toy.itemId);
      }
    }
    for (const entry of bonds) {
      if (!Array.isArray(entry)) continue;
      const [a, b, value] = entry;
      if (!validId(a) || !validId(b) || a === b || !Number.isFinite(value)) continue;
      const key = pairId(a, b);
      changedBonds.add(key);
      affinityMap.set(key, cl(value, -1, 1));
    }
  } catch {
    storageWarning = '保存した猫を読み込めませんでした。';
  }
}

function saveHousehold() {
  clearTimeout(saveTimer);
  saveTimer = null;
  try {
    localStorage.setItem(householdKey, JSON.stringify({
      order: homeOrder,
      count: requested,
      cats: pets.map(({ id, name, coat, temper, favorite }) => ({ id, name, coat, temper, favorite })),
      bonds: Array.from(changedBonds, (key) => [...key.split(':').map(Number), affinityMap.get(key)]),
    }));
    storageWarning = '';
  } catch {
    storageWarning = '保存できないため、このページを開いている間だけ有効です。';
  }
}

// Batch changes caused by play. Flush before a reload or a mobile tab freeze.
function scheduleHouseholdSave() {
  if (!saveTimer && !storageWarning) saveTimer = setTimeout(saveHousehold, 500);
}
function flushHousehold() {
  if (saveTimer) saveHousehold();
}
addEventListener('pagehide', flushHousehold);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushHousehold();
});
loadHousehold();
