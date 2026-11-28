'use strict';

/* ========== VOCABULARY DATA — edit here to add or remove words ========== */
const CATEGORIES = [
  { key: 'animals',    label: 'ANIMALS',    icon: '🦁', color: '#ffd1e3' },
  { key: 'colors',     label: 'COLORS',     icon: '🎨', color: '#fff1a8' },
  { key: 'fruits',     label: 'FRUITS',     icon: '🍓', color: '#c8f2d4' },
  { key: 'vegetables', label: 'VEGETABLES', icon: '🥕', color: '#c4e6ff' }
];

// [name, emoji (shown if the photo is missing), optional extras]
const RAW = {
  animals: [['Zebra','🦓'],['Giraffe','🦒'],['Leopard','🐆'],['Snake','🐍'],['Cat','🐱'],['Frog','🐸'],
    ['Duck','🦆'],['Mouse','🐭'],['Fish','🐟'],['Starfish','⭐',{ file: 'starfish.svg' }],['Clown Fish','🐠'],['Butterfly','🦋']],
  colors: [['Red','',{hex:'#ef4444'}],['Blue','',{hex:'#3b82f6'}],['Yellow','',{hex:'#facc15'}],['Green','',{hex:'#22c55e'}],
    ['Orange','',{hex:'#fb923c'}],['Purple','',{hex:'#a855f7'}],['Pink','',{hex:'#f9a8d4'}],['Black','',{hex:'#1f2937'}],
    ['White','',{hex:'#ffffff'}],['Brown','',{hex:'#92400e'}],['Grey','',{hex:'#9ca3af'}],
    ['Gold','',{hex:'linear-gradient(135deg,#fff3a0,#e6b800 55%,#b8860b)'}],
    ['Silver','',{hex:'linear-gradient(135deg,#fafafa,#bfc5cc 55%,#8b949e)'}]],
  fruits: [['Apple','🍎'],['Banana','🍌'],['Orange','🍊'],['Strawberry','🍓'],['Grapes','🍇'],['Watermelon','🍉'],
    ['Pineapple','🍍'],['Mango','🥭'],['Pear','🍐'],['Peach','🍑'],['Cherry','🍒'],['Lemon','🍋'],['Kiwi','🥝'],['Coconut','🥥']],
  vegetables: [['Carrot','🥕'],['Potato','🥔'],['Tomato','🍅'],['Onion','🧅'],['Cucumber','🥒'],['Lettuce','🥬'],
    ['Broccoli','🥦'],['Cauliflower','🥦',{ filter: 'grayscale(1) brightness(1.7)' }],
    ['Cabbage','🥬',{ filter: 'hue-rotate(-25deg) saturate(.7)' }],['Eggplant','🍆'],
    ['Pumpkin','🎃'],['Corn','🌽'],['Garlic','🧄'],]
};

// Build the final list: { id, name, category, image, emoji, hex?, filter? }
const WORDS = Object.entries(RAW).flatMap(([category, list]) => {
  const seen = new Set();
  return list.filter(([n]) => !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).map(([name, emoji, x = {}]) => {
    const slug = name.toLowerCase().replace(/\s+/g, '-');
    return { id: `${category}-${slug}`, name: name.toUpperCase(), category, emoji,
      image: x.hex ? null : `assets/images/${x.file || slug + '.png'}`, hex: x.hex || null, filter: x.filter || '' };
  });
});

/* ========== STATE & ELEMENTS ========== */
const $ = id => document.getElementById(id);
const els = { nav: $('nav'), content: $('content'), empty: $('empty'), search: $('search'), welcome: $('welcome'),
  modal: $('modal'), box: document.querySelector('.modal-box'), pic: $('modalPic'), word: $('modalWord'), listen: $('listenBtn') };
let activeCat = 'all', query = '', current = null, lastFocus = null;
const catOf = key => CATEGORIES.find(c => c.key === key);

/* ========== PICTURES ========== */
function makePic(item) {
  const pic = document.createElement('div');
  pic.className = 'pic';
  pic.style.setProperty('--c', catOf(item.category).color);
  const showEmoji = () => {
    pic.textContent = '';
    const e = document.createElement('span');
    e.className = 'emoji'; e.textContent = item.emoji; e.style.filter = item.filter;
    e.setAttribute('role', 'img'); e.setAttribute('aria-label', item.name);
    pic.appendChild(e);
  };
  if (item.hex) {
    const d = document.createElement('div');
    d.className = 'dot'; d.style.background = item.hex; pic.appendChild(d);
  } else {
    const img = new Image();
    img.alt = item.name; img.loading = 'lazy'; img.decoding = 'async';
    if (item.filter) img.style.filter = item.filter;
    img.onerror = showEmoji;          // fallback when the photo file is missing
    img.src = item.image;
    pic.appendChild(img);
  }
  return pic;
}

/* ========== RENDERING ========== */
function renderNav() {
  els.nav.textContent = '';
  [{ key: 'all', label: 'ALL', icon: '🌈', color: '#d9c8ff' }, ...CATEGORIES].forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.style.setProperty('--c', c.color);
    b.className = c.key === activeCat ? 'active' : '';
    const n = c.key === 'all' ? WORDS.length : WORDS.filter(w => w.category === c.key).length;
    b.innerHTML = `${c.icon} ${c.label}<span class="n">${n}</span>`;
    b.addEventListener('click', () => { activeCat = c.key; renderNav(); renderCards(); });
    els.nav.appendChild(b);
  });
}

function renderCards() {
  els.content.textContent = '';
  let total = 0;
  CATEGORIES.filter(c => activeCat === 'all' || c.key === activeCat).forEach(cat => {
    const items = WORDS.filter(w => w.category === cat.key && w.name.toLowerCase().includes(query));
    if (!items.length) return;
    total += items.length;
    const sec = document.createElement('section');
    sec.className = 'section'; sec.id = cat.key; sec.style.setProperty('--c', cat.color);
    sec.innerHTML = `<h2>${cat.icon} ${cat.label}</h2>`;
    const grid = document.createElement('div'); grid.className = 'grid';
    items.forEach(item => {
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'card'; card.dataset.id = item.id;
      card.style.setProperty('--c', cat.color);
      card.setAttribute('aria-label', item.name);
      card.appendChild(makePic(item));
      const name = document.createElement('span'); name.className = 'name'; name.textContent = item.name;
      card.appendChild(name);
      grid.appendChild(card);
    });
    sec.appendChild(grid); els.content.appendChild(sec);
  });
  els.empty.hidden = total > 0;
}

/* ========== SPEECH ========== */
let voice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const v = speechSynthesis.getVoices().filter(x => /^en[-_]/i.test(x.lang));
  voice = v.find(x => /en[-_]US/i.test(x.lang) && /google|samantha|zira|aria|female/i.test(x.name))
       || v.find(x => /en[-_]US/i.test(x.lang)) || v.find(x => /en[-_]GB/i.test(x.lang)) || v[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.addEventListener('voiceschanged', pickVoice); }

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  u.lang = voice ? voice.lang : 'en-US';
  if (voice) u.voice = voice;
  u.rate = 0.7; u.pitch = 1.1; u.volume = 1;      // slow and clear for young learners
  const on = () => els.listen.classList.add('speaking');
  const off = () => els.listen.classList.remove('speaking');
  u.onstart = on; u.onend = off; u.onerror = off;
  speechSynthesis.speak(u);
}

/* ========== MODAL ========== */
function openModal(item) {
  current = item; lastFocus = document.activeElement;
  els.pic.textContent = ''; els.pic.appendChild(makePic(item));
  els.word.textContent = item.name;
  els.box.style.setProperty('--c', catOf(item.category).color);
  els.modal.classList.add('open'); els.modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  els.listen.focus({ preventScroll: true });
  speak(item.name);                                // auto-play when opened
}
function closeModal() {
  if (!els.modal.classList.contains('open')) return;
  els.modal.classList.remove('open'); els.modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  els.listen.classList.remove('speaking');
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
function openModal2(item) {
  current = item;
  els.pic.textContent = ''; els.pic.appendChild(makePic(item));
  els.box.style.setProperty('--c', catOf(item.category).color);
  els.modal.classList.add('open'); els.modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';                     
}

/* ========== EVENTS ========== */
els.content.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (card) openModal(WORDS.find(w => w.id === card.dataset.id));
});
els.listen.addEventListener('click', () => current && speak(current.name));
$('closeBtn').addEventListener('click', closeModal);
els.modal.addEventListener('click', e => { if (e.target === els.modal) closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Tab' && els.modal.classList.contains('open')) {   // keep focus inside popup
    const f = [$('closeBtn'), els.listen], i = f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
  }
});
els.search.addEventListener('input', () => { query = els.search.value.trim().toLowerCase(); renderCards(); });
$('randomBtn').addEventListener('click', () => openModal(WORDS[Math.floor(Math.random() * WORDS.length)]));
$('randomBtnPic').addEventListener('click', () => openModal2(WORDS[Math.floor(Math.random() * WORDS.length)]));

const HELLOS = ['Hello, friend! 👋 Tap a picture to hear the word!', 'Hi there! 🌟 Ready to learn new words?',
  'Welcome! 🎉 Let’s play with words!', 'Yay! 🦄 You are a super learner!'];
els.welcome.addEventListener('click', () => { els.welcome.textContent = HELLOS[Math.floor(Math.random() * HELLOS.length)]; });
els.welcome.style.cursor = 'pointer';

renderNav();
renderCards();
