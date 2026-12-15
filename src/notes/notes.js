const films = [...document.querySelectorAll('.film')];
const choices = [...document.querySelectorAll('.choice')];
const videos = document.getElementById('videos');
const toc = document.querySelector('.toc details');
const compact = matchMedia('(max-width: 830px)');

function selectFilm(hash) {
  const selected = films.find((film) => '#' + film.id === hash) ?? films[0];
  for (const film of films) {
    film.hidden = film !== selected;
    if (film.hidden) film.querySelector('video').pause();
  }
  for (const choice of choices) {
    if (choice.hash === '#' + selected.id) choice.setAttribute('aria-current', 'true');
    else choice.removeAttribute('aria-current');
  }
  return selected;
}

function play(film, start) {
  const video = film.querySelector('video');
  film.querySelector('.cover').hidden = true;
  video.controls = true;
  if (start !== undefined) video.currentTime = Number(start);
  // Keep native controls available if the browser requires another gesture.
  video.play().catch(() => {});
}

document.documentElement.classList.add('enhanced');
for (const film of films) {
  const video = film.querySelector('video');
  const cover = film.querySelector('.cover');
  const chapters = [...film.querySelectorAll('button[data-start]')];
  video.controls = false;
  cover.hidden = false;
  cover.addEventListener('click', () => {
    play(film);
    video.focus({ preventScroll: true });
  });
  for (const chapter of chapters) {
    chapter.addEventListener('click', () => play(film, chapter.dataset.start));
  }
  video.addEventListener('timeupdate', () => {
    const active = chapters.findLast((button) => Number(button.dataset.start) <= video.currentTime);
    for (const button of chapters) {
      if (button === active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
  });
}

for (const link of document.querySelectorAll('.choice, .shortcuts a[data-start]')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const film = selectFilm(link.hash);
    if (location.hash !== link.hash) {
      if (link.matches('.choice')) history.replaceState(null, '', link.hash);
      else history.pushState(null, '', link.hash);
    }
    const frame = film.querySelector('.screen').getBoundingClientRect();
    if (frame.top < document.querySelector('header').offsetHeight || frame.bottom > innerHeight) {
      videos.scrollIntoView();
    }
    play(film, link.dataset.start);
    if (event.detail === 0) film.querySelector('video').focus({ preventScroll: true });
  });
}

selectFilm(location.hash);
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#film-')) {
    selectFilm(location.hash);
    videos.scrollIntoView();
  } else {
    for (const video of document.querySelectorAll('video')) video.pause();
  }
});

toc.open = !compact.matches;
compact.addEventListener('change', () => {
  toc.open = !compact.matches;
});
toc.addEventListener('click', (event) => {
  if (compact.matches && event.target.closest('a')) toc.open = false;
});

const sections = [...toc.querySelectorAll('a')].map((link) => ({
  link,
  heading: document.getElementById(link.hash.slice(1)),
}));
let current;
function trackSection() {
  const next = sections.findLast((section) => section.heading.getBoundingClientRect().top < 140);
  if (next === current) return;
  current?.link.removeAttribute('aria-current');
  next?.link.setAttribute('aria-current', 'location');
  current = next;
}
window.addEventListener('scroll', trackSection, { passive: true });
trackSection();
