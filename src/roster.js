// The room is suspended while the sheet is open. Keep edits in a draft
// so Cancel and Escape also undo additions, departures and moves.
const household = $('household');
const coatChoices = new Map([
  [0, '茶トラ'], [1, 'サバ白'], [2, '黒'], [3, '白'],
  [15, '三毛'], [13, 'キジ白'], [19, 'シャム'], [7, 'ブルー'],
]);
const faceTemplate = document.querySelector('#editCats > svg');
let draft, paintPortrait;

function previewPet() {
  paintPortrait ??= createPortrait();
  paintPortrait(draft.pets[draft.id], draft.side);
}
$('turnPet').onclick = () => {
  draft.side *= -1;
  previewPet();
};

function tryMarking(coat, marking) {
  const pet = draft.pets[draft.id];
  pet.history.push({ coat: pet.coat, marking: pet.marking });
  pet.coat = coat;
  pet.marking = marking;
  updateChoices();
  previewPet();
}
$('shuffleMark').onclick = () => {
  const { coat } = draft.pets[draft.id];
  tryMarking(coat, drawMarking(coat, crypto.getRandomValues(new Uint32Array(1))[0]));
};
$('undoMark').onclick = () => {
  const pet = draft.pets[draft.id];
  Object.assign(pet, pet.history.pop());
  updateChoices();
  previewPet();
};

function catBadge(coat, pet) {
  const { base, dark, pattern } = profiles[coat];
  const badge = faceTemplate.cloneNode(true);
  const fur = badge.querySelector('.badgeFur');
  const hex = (color) => '#' + color.toString(16).padStart(6, '0');
  fur.setAttribute('fill', hex(base));
  const chin = fur.nextElementSibling;
  const marks = badge.lastElementChild;
  if (pattern === 2 || pattern === 3) {
    const patch = chin.cloneNode();
    patch.setAttribute('fill', hex(dark));
    patch.setAttribute('d', pattern === 2 ? 'M26 16Q36 9 38 23T28 29Q23 25 26 16' : 'M13 28Q24 10 35 28Q24 42 13 28');
    chin.before(patch);
  }
  if (pattern === 0 || pattern === 3) chin.remove();
  if (pattern !== 1) badge.querySelector('.stripes').remove();
  if ((base >> 16) < 100 || pattern === 3) marks.setAttribute('stroke', '#fff6df');
  if (pet?.collar) {
    const band = fur.cloneNode();
    band.removeAttribute('class');
    band.setAttribute('d', 'M12 36Q24 41 36 36L35 41Q24 46 13 41Z');
    band.setAttribute('fill', collarColors.get(pet.collar)[1]);
    band.setAttribute('stroke-width', '1');
    badge.append(band);
    if (pet.bell) {
      const bell = band.cloneNode();
      bell.setAttribute('d', 'M21 43a3 3 0 1 0 6 0a3 3 0 1 0-6 0');
      bell.setAttribute('fill', '#ffce41');
      badge.append(bell);
    }
  }
  return badge;
}

function petButton(label, action) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = action;
  return button;
}
function updatePetLabel(row = $('petList').querySelector('[aria-pressed="true"]')) {
  const pet = draft.pets[+row.dataset.cat];
  const text = document.createElement('span');
  text.textContent = pet.name;
  const note = document.createElement('small');
  note.textContent = temperaments[pet.temper][0];
  text.append(note);
  row.replaceChildren(catBadge(pet.coat, pet), text);
}
function showPet(id) {
  draft.id = id;
  const pet = draft.pets[id];
  const index = draft.order.indexOf(id);
  for (const row of $('petList').children) row.setAttribute('aria-pressed', +row.dataset.cat === id);
  $('petList').children[index].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  document.querySelector('.petEditor').scrollTop = 0;
  $('petName').value = pet.name;
  $('petName').placeholder = profiles[id].name;
  const toy = pet.favorite;
  $('petInfo').textContent = pet.sex + '　' + ['左利き', '両利き', '右利き'][pet.pawBias + 1] +
    (toy ? '\n♥ ' + plushLabel(toy) : '');
  $('moveEarlier').disabled = index === 0;
  $('moveLater').disabled = index === draft.count - 1;
  $('sendOut').disabled = draft.count === 1;
  const choices = new Map(coatChoices);
  if (!choices.has(id)) choices.set(id, '元の柄');
  $('coats').replaceChildren();
  for (const [coat, name] of choices) {
    const button = petButton(name, () => {
      if (pet.coat === coat) return;
      // Picking a different palette and coming back must recover the same draw.
      const last = pet.history.findLast((item) => item.coat === coat);
      tryMarking(coat, last?.marking ?? null);
    });
    button.prepend(catBadge(coat));
    button.dataset.coat = coat;
    $('coats').append(button);
  }
  updateChoices();
  previewPet();
}
function updateChoices() {
  const pet = draft.pets[draft.id];
  $('undoMark').disabled = !pet.history.length;
  for (const b of $('collars').children) b.setAttribute('aria-pressed', b.dataset.collar === (pet.collar ?? ''));
  $('petBell').disabled = !pet.collar;
  $('petBell').setAttribute('aria-pressed', pet.bell);
  for (const b of $('coats').children) b.setAttribute('aria-pressed', +b.dataset.coat === pet.coat);
  for (const b of $('tempers').children) b.setAttribute('aria-pressed', b.dataset.temper === pet.temper);
  updatePetLabel();
}
for (const [id, [name, color]] of [['', ['なし']], ...collarColors]) {
  const button = petButton(color ? '' : name, () => {
    const pet = draft.pets[draft.id];
    pet.collar = id || null;
    if (!id) pet.bell = false;
    updateChoices();
    previewPet();
  });
  button.dataset.collar = id;
  button.title = name;
  button.setAttribute('aria-label', name);
  if (color) button.style.setProperty('--swatch', color);
  $('collars').append(button);
}
$('petBell').onclick = () => {
  const pet = draft.pets[draft.id];
  pet.bell = !pet.bell;
  updateChoices();
  previewPet();
};
for (const [key, [name]] of Object.entries(temperaments)) {
  const button = petButton(name, () => {
    draft.pets[draft.id].temper = key;
    updateChoices();
  });
  button.dataset.temper = key;
  $('tempers').append(button);
}

function renderRoster(id) {
  $('petCount').textContent = draft.count + '匹';
  $('petList').replaceChildren();
  $('candidate').replaceChildren();
  for (const [i, catId] of draft.order.entries()) {
    const pet = draft.pets[catId];
    if (i >= draft.count) {
      $('candidate').add(new Option(pet.name + ' ・ ' + temperaments[pet.temper][0], catId));
      continue;
    }
    const row = petButton('', () => showPet(catId));
    row.dataset.cat = catId;
    updatePetLabel(row);
    $('petList').append(row);
  }
  const full = draft.count === MAX_CATS;
  if (full) $('candidate').add(new Option('全員います'));
  $('candidate').disabled = $('welcomePet').disabled = full;
  showPet(id);
}

$('editCats').onclick = () => {
  keys.clear();
  closeExtras();
  draft = { pets: pets.map((p) => ({ ...p, history: [] })), order: homeOrder.slice(), count: requested, side: 1 };
  $('saveNote').textContent = storageWarning || 'このブラウザーに保存します。';
  household.showModal();
  renderRoster(rank[selected.id] < requested ? selected.id : homeOrder[0]);
};
$('petName').oninput = (e) => {
  draft.pets[draft.id].name = e.target.value.trim() || profiles[draft.id].name;
  updatePetLabel();
};
function movePet(step) {
  const i = draft.order.indexOf(draft.id);
  draft.order.splice(i, 1);
  draft.order.splice(i + step, 0, draft.id);
  renderRoster(draft.id);
}
$('moveEarlier').onclick = () => movePet(-1);
$('moveLater').onclick = () => movePet(1);
$('sendOut').onclick = () => {
  const i = draft.order.indexOf(draft.id);
  draft.order.splice(i, 1);
  draft.count--;
  draft.order.splice(draft.count, 0, draft.id);
  renderRoster(draft.order[min(i, draft.count - 1)]);
};
$('welcomePet').onclick = () => {
  const id = +$('candidate').value;
  draft.order.splice(draft.order.indexOf(id), 1);
  draft.order.splice(draft.count, 0, id);
  draft.count++;
  renderRoster(id);
};
$('cancelPets').onclick = () => household.close();
$('savePets').onclick = () => {
  for (const pet of draft.pets) editPet(pet);
  homeOrder.splice(0, MAX_CATS, ...draft.order);
  count(draft.count);
  const c = pool[draft.id];
  if (c && c !== selected && cats.includes(c) && isResident(c)) select(c);
  household.close();
  notify(storageWarning || 'うちの猫を保存しました');
};
