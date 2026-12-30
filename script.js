(() => {
'use strict';

// [category, Unsplash photo id, title, description]
const data = [
  ['Nature','1506905925346-21bda4d32df4','Mountain Landscape','Mountain peaks rising above a sea of cloud.'],
  ['Nature','1441974231531-c6227db76b6e','Forest Light','Sunlight falling through a green forest.'],
  ['Nature','1507525428034-b723cf961d3e','Quiet Beach','Gentle waves on a sandy shore.'],
  ['Architecture','1486325212027-8081e485255e','Glass Facade','The clean lines of a modern building.'],
  ['Architecture','1487958449943-2429e8be8625','White Geometry','Sharp angles in contemporary design.'],
  ['Architecture','1511818966892-d7d671e672a2','Urban Curves','A building shaped by sweeping forms.'],
  ['Technology','1518770660439-4636190af475','Circuit Board','A close view of electronic components.'],
  ['Technology','1498050108023-c5249f4df085','Code at Work','A laptop showing source code.'],
  ['Technology','1485827404703-89b55fcc595e','Friendly Robot','A small white robot.'],
  ['People','1500648767791-00dcc994a43e','Portrait of a Man','A relaxed, natural portrait.'],
  ['People','1494790108377-be9c29b29330','Bright Smile','A portrait of a smiling woman.'],
  ['People','1529156069898-49953e39b3ac','Friends Together','A group of friends sharing a moment.'],
  ['Animals','1474511320723-9a56873867b5','Red Fox','A fox in the wild.'],
  ['Animals','1546182990-dffeafbe841d','Lion','A lion resting with a steady gaze.'],
  ['Animals','1514888286974-6c03e2ca1dba','Curious Cat','A cat looking towards the camera.'],
  ['Travel','1502602898657-3e91760cbb34','Paris','The Eiffel Tower over the city.'],
  ['Travel','1476514525535-07fb3b4ae5f1','Lake Journey','A boat crossing a lake among mountains.'],
  ['Travel','1523906834658-6e24ef2386f9','Venice Canal','Historic buildings along the water.'],
  ['Food','1504674900247-0877df9cc836','Dinner Plate','A freshly served meal.'],
  ['Food','1565299624946-b28f40a0ae38','Pizza','A pizza with fresh toppings.'],
  ['Food','1512621776951-a57141f2eefd','Fresh Bowl','A colourful bowl of vegetables.']
];
const images = data.map(([category, photo, title, description], i) => ({
  id: i + 1, title, category, description, alt: `${title}: ${description}`,
  image: `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=1200&q=75`
}));
const categories = ['All', ...new Set(images.map(i => i.category)), 'Favourites'];
const fallback = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#2b3050"/><text x="200" y="155" fill="#fff" text-anchor="middle" font-family="sans-serif">Image unavailable</text></svg>');

const $ = id => document.getElementById(id);
const grid = $('grid'), search = $('search'), lightbox = $('lightbox'), lbImg = $('lbImg');
let category = 'All', favourites, visible = [], index = 0, opener;

// Storage can be blocked, so every access is guarded
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const loadFavourites = () => {
  try { const v = JSON.parse(read('favourites')); return new Set(Array.isArray(v) ? v : []); }
  catch { return new Set(); }
};
const saveFavourites = () => write('favourites', JSON.stringify([...favourites]));

const handleImageError = e => { if (e.target.src !== fallback) e.target.src = fallback; };
const searchImages = (list, query) => list.filter(i =>
  `${i.title} ${i.category} ${i.description}`.toLowerCase().includes(query));
const filterImages = () => images.filter(i => category === 'All' ||
  (category === 'Favourites' ? favourites.has(i.id) : i.category === category));
const getFilteredImages = () => searchImages(filterImages(), search.value.trim().toLowerCase());

const paintFavourite = (button, item) => {
  const on = favourites.has(item.id);
  button.textContent = on ? '♥' : '♡';
  button.setAttribute('aria-pressed', on);
  button.setAttribute('aria-label', `Favourite ${item.title}`);
};
const toggleFavourite = (item, button) => {
  favourites.has(item.id) ? favourites.delete(item.id) : favourites.add(item.id);
  saveFavourites();
  paintFavourite(button, item);
  if (category === 'Favourites') {
    renderGallery();
    $('filters').querySelector('[aria-pressed=true]').focus();
  }
};

const createImageCard = item => {
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `<button class="open" aria-label="View ${item.title}, ${item.category}">
    <span class="media"><img alt="${item.alt}" loading="lazy"><span class="view">View Image</span></span>
    <span class="caption">${item.title}<small>${item.category}</small></span></button>
    <button class="fav"></button>`;
  const img = card.querySelector('img'), [open, fav] = card.querySelectorAll('button');
  img.addEventListener('error', handleImageError);
  img.src = item.image;
  paintFavourite(fav, item);
  open.addEventListener('click', () => openLightbox(item.id, open));
  fav.addEventListener('click', () => toggleFavourite(item, fav));
  return card;
};

const updateImageCount = n => $('count').textContent = `Showing ${n} of ${images.length} images`;
const renderGallery = () => {
  const list = getFilteredImages();
  grid.replaceChildren(...list.map(createImageCard));
  updateImageCount(list.length);
  $('empty').hidden = list.length > 0;
  $('empty').textContent = category === 'Favourites' && !favourites.size
    ? 'No favourites yet. Select a heart on any image to save it.'
    : 'No images match. Try another word or category.';
};

const setActiveCategory = name => {
  category = name;
  [...$('filters').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
  renderGallery();
};
const handleSearch = () => renderGallery();
const clearSearch = () => { search.value = ''; renderGallery(); search.focus(); };

const updateLightboxContent = () => {
  const item = visible[index];
  lbImg.src = item.image;
  lbImg.alt = item.alt;
  // restart the fade animation
  lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
  $('lbTitle').textContent = item.title;
  $('lbDesc').textContent = item.description;
  $('lbMeta').textContent = `${item.category}, ${index + 1} / ${visible.length}`;
};
const openLightbox = (id, trigger) => {
  visible = getFilteredImages(); // navigation stays inside the current results
  index = visible.findIndex(i => i.id === id);
  opener = trigger;
  updateLightboxContent();
  lightbox.showModal(); // traps focus, blocks the page, closes on Escape
  $('closeBtn').focus();
};
const closeLightbox = () => lightbox.close();
const step = n => { index = (index + n + visible.length) % visible.length; updateLightboxContent(); };
const showNextImage = () => step(1);
const showPreviousImage = () => step(-1);
const handleKeyboardNavigation = e => {
  if (e.key === 'ArrowRight') showNextImage();
  if (e.key === 'ArrowLeft') showPreviousImage();
};

const applyTheme = theme => {
  document.documentElement.dataset.theme = theme;
  $('themeBtn').textContent = theme === 'light' ? 'Dark theme' : 'Light theme';
};
const loadTheme = () => applyTheme(read('theme') === 'light' ? 'light' : 'dark');
const saveTheme = theme => write('theme', theme);
const toggleTheme = () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(next); saveTheme(next);
};

const initializeGallery = () => {
  loadTheme();
  favourites = loadFavourites();
  categories.forEach(name => {
    const b = document.createElement('button');
    b.className = 'btn'; b.textContent = name;
    b.addEventListener('click', () => setActiveCategory(name));
    $('filters').append(b);
  });
  [0, 15, 12].forEach(i => {
    const img = new Image();
    img.alt = ''; img.addEventListener('error', handleImageError); img.src = images[i].image;
    $('heroArt').append(img);
  });
  $('year').textContent = new Date().getFullYear();
  setActiveCategory('All');

  search.addEventListener('input', handleSearch);
  $('clearBtn').addEventListener('click', clearSearch);
  $('themeBtn').addEventListener('click', toggleTheme);
  $('closeBtn').addEventListener('click', closeLightbox);
  $('nextBtn').addEventListener('click', showNextImage);
  $('prevBtn').addEventListener('click', showPreviousImage);
  lbImg.addEventListener('error', handleImageError);
  lightbox.addEventListener('keydown', handleKeyboardNavigation);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  lightbox.addEventListener('close', () => opener?.focus());
  const setMenu = open => {
    $('nav').classList.toggle('show', open);
    $('menuBtn').setAttribute('aria-expanded', open);
  };
  $('menuBtn').addEventListener('click', () => setMenu(!$('nav').classList.contains('show')));
  $('nav').addEventListener('click', () => setMenu(false));
};
initializeGallery();
})();
