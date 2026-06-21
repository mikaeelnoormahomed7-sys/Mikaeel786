/* ============================================================
   ISLAMIC HISTORY AUDIOBOOK — app.js
   ============================================================ */

// ── State ────────────────────────────────────────────────────
let selectedVoice    = null;
let currentUtterance = 0;
let isPlaying        = false;
let isPaused         = false;
let paragraphs       = [];
let activeEras       = new Set();
let searchQuery      = '';
let dropdownIndex    = -1;
let dropdownItems    = [];

// ── DOM refs ─────────────────────────────────────────────────
const searchInput  = document.getElementById('searchInput');
const clearBtn     = document.getElementById('clearBtn');
const searchHint   = document.getElementById('searchHint');
const searchResults= document.getElementById('searchResults');
const eraFilters   = document.getElementById('eraFilters');
const bookContent  = document.getElementById('bookContent');
const noResults    = document.getElementById('noResults');
const timeline     = document.getElementById('timeline');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose   = document.getElementById('modalClose');
const modalTitle   = document.getElementById('modalTitle');
const modalEraLbl  = document.getElementById('modalEraLabel');
const modalAccent  = document.getElementById('modalAccent');
const modalBody    = document.getElementById('modalBody');
const playBtn      = document.getElementById('playBtn');
const stopBtn      = document.getElementById('stopBtn');
const speedRange   = document.getElementById('speedRange');
const pitchRange   = document.getElementById('pitchRange');
const speedVal     = document.getElementById('speedVal');
const pitchVal     = document.getElementById('pitchVal');
const progressBar  = document.getElementById('progressBar');
const voiceName    = document.getElementById('voiceName');
const dropdown     = document.getElementById('searchDropdown');

// ── Flat story index ─────────────────────────────────────────
const ALL_STORIES = [];
ERAS.forEach(era => {
  era.stories.forEach(s => {
    ALL_STORIES.push({ ...s, eraId: era.id, eraCls: era.cls, eraTitle: era.title,
                       eraColor: era.color, eraGradient: era.gradient, eraIcon: era.icon,
                       eraPeriod: era.period, eraBadge: era.badge });
  });
});

// ── Voice selection ───────────────────────────────────────────
const VOICE_PREFS = [
  'google uk english male','microsoft george','microsoft david','daniel',
  'alex','fred','thomas','ralph','microsoft james','google us english'
];

function pickVoice(voices) {
  const en = voices.filter(v => v.lang.startsWith('en'));
  for (const p of VOICE_PREFS) {
    const m = en.find(v => v.name.toLowerCase().includes(p));
    if (m) return m;
  }
  const male = en.find(v => /male|man|david|george|james|mark|paul|tom|john|daniel|alex|fred/i.test(v.name));
  return male || en[0] || voices[0] || null;
}

function loadVoices() {
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return;
  selectedVoice = pickVoice(voices);
  if (voiceName && selectedVoice) voiceName.textContent = selectedVoice.name;
}
loadVoices();
if (typeof speechSynthesis !== 'undefined' && speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = loadVoices;
}

// ── Levenshtein for "did you mean" ───────────────────────────
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    }
  }
  return dp[m][n];
}

function didYouMean(query) {
  const q = query.toLowerCase();
  let best = null, bestScore = Infinity;
  ALL_STORIES.forEach(s => {
    s.title.toLowerCase().split(/\s+/).forEach(w => {
      const score = levenshtein(q, w);
      if (score < bestScore && score <= 3 && w.length > 2) { bestScore = score; best = s.title; }
    });
  });
  return best;
}

// ── Era filter buttons ────────────────────────────────────────
function buildEraFilters() {
  if (!eraFilters) return;
  eraFilters.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.className = 'era-filter-btn active';
  allBtn.textContent = 'All Eras';
  allBtn.dataset.era = 'all';
  allBtn.addEventListener('click', () => {
    activeEras.clear();
    document.querySelectorAll('.era-filter-btn').forEach(b => b.classList.remove('active'));
    allBtn.classList.add('active');
    renderCards();
  });
  eraFilters.appendChild(allBtn);

  ERAS.forEach(era => {
    const btn = document.createElement('button');
    btn.className = 'era-filter-btn';
    btn.textContent = era.icon + ' ' + era.title.split(':')[0].replace(/Era \d+[–-]?\s*/i, '').trim();
    btn.dataset.era = era.id;
    btn.addEventListener('click', () => {
      if (activeEras.has(era.id)) {
        activeEras.delete(era.id);
        btn.classList.remove('active');
      } else {
        activeEras.add(era.id);
        btn.classList.add('active');
        document.querySelector('[data-era="all"]').classList.remove('active');
      }
      if (activeEras.size === 0) document.querySelector('[data-era="all"]').classList.add('active');
      renderCards();
    });
    eraFilters.appendChild(btn);
  });
}

// ── Card rendering ────────────────────────────────────────────
function getFiltered() {
  return ALL_STORIES.filter(s => {
    const eraMatch = activeEras.size === 0 || activeEras.has(s.eraId);
    const q = searchQuery.toLowerCase().trim();
    const textMatch = !q || s.title.toLowerCase().includes(q) || s.tag.toLowerCase().includes(q)
                         || (s.eraTitle || '').toLowerCase().includes(q);
    return eraMatch && textMatch;
  });
}

function renderCards() {
  if (!bookContent) return;
  bookContent.innerHTML = '';
  const filtered = getFiltered();

  if (filtered.length === 0) {
    if (noResults) noResults.style.display = 'block';
    if (searchResults) searchResults.textContent = '0 stories found';
    if (searchHint && searchQuery) {
      const sug = didYouMean(searchQuery);
      if (sug) {
        searchHint.innerHTML = `Did you mean <span class="hint-link">${sug}</span>?`;
        searchHint.querySelector('.hint-link').addEventListener('click', () => {
          searchInput.value = sug;
          searchQuery = sug;
          clearBtn.style.display = 'block';
          searchHint.textContent = '';
          renderCards();
        });
      } else {
        searchHint.textContent = 'No matching stories';
      }
    }
    return;
  }

  if (noResults) noResults.style.display = 'none';
  if (searchResults) searchResults.textContent = `${filtered.length} stor${filtered.length === 1 ? 'y' : 'ies'}`;
  if (searchHint && !searchQuery) searchHint.textContent = 'Press / to search';

  // Group by era preserving order
  const byEra = new Map();
  ERAS.forEach(era => byEra.set(era.id, { era, stories: [] }));
  filtered.forEach(s => byEra.get(s.eraId).stories.push(s));

  byEra.forEach(({ era, stories }) => {
    if (!stories.length) return;
    const section = document.createElement('div');
    section.className = `era-section ${era.cls}`;

    const hdr = document.createElement('div');
    hdr.className = `era-header ${era.cls}`;
    hdr.innerHTML = `
      <span class="era-icon">${era.icon}</span>
      <div>
        <div class="era-title">${era.title}</div>
        <div class="era-period">${era.period}</div>
      </div>
      <span class="era-badge">${era.badge}</span>`;
    section.appendChild(hdr);

    const grid = document.createElement('div');
    grid.className = 'story-grid';

    stories.forEach(story => {
      const card = document.createElement('div');
      card.className = 'story-card';
      card.style.setProperty('--card-accent', era.color);
      card.innerHTML = `
        <div class="card-tag">${story.tag}</div>
        <div class="card-title">${story.title}</div>
        <div class="card-era">${era.icon} ${era.title.split(':')[0]}</div>
        <button class="card-listen-btn">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          Listen
        </button>`;
      card.addEventListener('click', () => openModal(story, era));
      grid.appendChild(card);
    });

    section.appendChild(grid);
    bookContent.appendChild(section);
  });
}

// ── Timeline ──────────────────────────────────────────────────
function buildTimeline() {
  if (!timeline) return;
  timeline.innerHTML = '';
  ERAS.forEach(era => {
    const dot = document.createElement('div');
    dot.className = 'tl-dot';
    dot.title = era.title;
    dot.style.background = era.color;
    dot.style.borderColor = era.color;
    dot.addEventListener('click', () => {
      activeEras.clear();
      activeEras.add(era.id);
      document.querySelectorAll('.era-filter-btn').forEach(b => b.classList.remove('active'));
      const btn = document.querySelector(`[data-era="${era.id}"]`);
      if (btn) btn.classList.add('active');
      renderCards();
      bookContent.scrollIntoView({ behavior: 'smooth' });
    });
    timeline.appendChild(dot);
  });
}

// ── Search dropdown ───────────────────────────────────────────
function buildDropdown(query) {
  if (!dropdown) return;
  dropdown.innerHTML = '';
  dropdownIndex = -1;
  if (!query || query.length < 3) { dropdown.style.display = 'none'; return; }

  const q = query.toLowerCase();
  dropdownItems = ALL_STORIES.filter(s =>
    s.title.toLowerCase().includes(q) || s.tag.toLowerCase().includes(q)
  ).slice(0, 8);

  if (!dropdownItems.length) { dropdown.style.display = 'none'; return; }

  dropdownItems.forEach(s => {
    const item = document.createElement('div');
    item.className = 'dropdown-item';
    const hi = s.title.replace(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>');
    item.innerHTML = `<span class="di-icon">${ERAS.find(e => e.id === s.eraId).icon}</span><span>${hi}</span>`;
    item.addEventListener('mousedown', e => {
      e.preventDefault();
      searchInput.value = s.title;
      searchQuery = s.title;
      clearBtn.style.display = 'block';
      dropdown.style.display = 'none';
      renderCards();
    });
    dropdown.appendChild(item);
  });

  dropdown.style.display = 'block';
}

if (searchInput) {
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    clearBtn.style.display = searchQuery ? 'block' : 'none';
    buildDropdown(searchQuery);
    renderCards();
  });

  searchInput.addEventListener('keydown', e => {
    const items = dropdown ? dropdown.querySelectorAll('.dropdown-item') : [];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      dropdownIndex = Math.min(dropdownIndex + 1, items.length - 1);
      items.forEach((el, i) => el.classList.toggle('active', i === dropdownIndex));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      dropdownIndex = Math.max(dropdownIndex - 1, -1);
      items.forEach((el, i) => el.classList.toggle('active', i === dropdownIndex));
    } else if (e.key === 'Enter' && dropdownIndex >= 0 && dropdownItems[dropdownIndex]) {
      searchInput.value = dropdownItems[dropdownIndex].title;
      searchQuery = searchInput.value;
      clearBtn.style.display = 'block';
      if (dropdown) dropdown.style.display = 'none';
      renderCards();
    } else if (e.key === 'Escape') {
      if (dropdown) dropdown.style.display = 'none';
    }
  });

  searchInput.addEventListener('blur', () => {
    setTimeout(() => { if (dropdown) dropdown.style.display = 'none'; }, 180);
  });

  searchInput.addEventListener('focus', () => {
    if (searchQuery.length >= 3) buildDropdown(searchQuery);
  });
}

document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput && searchInput.focus();
  }
});

if (clearBtn) {
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearBtn.style.display = 'none';
    if (dropdown) dropdown.style.display = 'none';
    if (searchHint) searchHint.textContent = 'Press / to search';
    renderCards();
    searchInput.focus();
  });
}

// ── Modal ─────────────────────────────────────────────────────
function openModal(story, era) {
  stopSpeech();
  if (modalTitle)   modalTitle.textContent   = story.title;
  if (modalEraLbl)  modalEraLbl.textContent  = `${era.icon} ${era.title}`;
  if (modalAccent)  modalAccent.style.background = era.gradient || era.color || '#C9A84C';

  paragraphs = story.text.split(/\n+/).map(p => p.trim()).filter(Boolean);
  if (modalBody) {
    modalBody.innerHTML = '';
    paragraphs.forEach((p, i) => {
      const el = document.createElement('p');
      el.textContent = p;
      el.dataset.idx = i;
      modalBody.appendChild(el);
    });
  }

  if (progressBar) progressBar.style.width = '0%';
  if (playBtn) { playBtn.innerHTML = '▶ &nbsp;Listen'; playBtn.classList.remove('playing'); }

  if (modalOverlay) modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  stopSpeech();
  if (modalOverlay) modalOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

if (modalClose) modalClose.addEventListener('click', closeModal);
if (modalOverlay) {
  modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('active')) closeModal();
});

// ── TTS Engine ────────────────────────────────────────────────
function getRate()  { return speedRange ? parseFloat(speedRange.value) : 0.75; }
function getPitch() { return pitchRange ? parseFloat(pitchRange.value) : 0.82; }

function highlightParagraph(idx) {
  if (!modalBody) return;
  modalBody.querySelectorAll('p').forEach(p => p.classList.remove('speaking'));
  const el = modalBody.querySelector(`p[data-idx="${idx}"]`);
  if (el) {
    el.classList.add('speaking');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function updateProgress(idx) {
  if (!progressBar || !paragraphs.length) return;
  progressBar.style.width = `${((idx + 1) / paragraphs.length) * 100}%`;
}

function finishPlayback() {
  isPlaying = false;
  isPaused  = false;
  if (playBtn) { playBtn.innerHTML = '▶ &nbsp;Listen'; playBtn.classList.remove('playing'); }
  if (progressBar) progressBar.style.width = '100%';
  if (modalBody) modalBody.querySelectorAll('p').forEach(p => p.classList.remove('speaking'));
}

function stopSpeech() {
  isPlaying = false;
  isPaused  = false;
  speechSynthesis.cancel();
  if (playBtn) { playBtn.innerHTML = '▶ &nbsp;Listen'; playBtn.classList.remove('playing'); }
  if (progressBar) progressBar.style.width = '0%';
  if (modalBody) modalBody.querySelectorAll('p').forEach(p => p.classList.remove('speaking'));
}

function speakFrom(startIdx) {
  speechSynthesis.cancel();
  currentUtterance = startIdx;
  isPlaying = true;
  isPaused  = false;
  if (playBtn) { playBtn.innerHTML = '⏸ &nbsp;Pause'; playBtn.classList.add('playing'); }

  function next(idx) {
    if (idx >= paragraphs.length || !isPlaying) { finishPlayback(); return; }
    currentUtterance = idx;
    highlightParagraph(idx);
    updateProgress(idx);

    const utt = new SpeechSynthesisUtterance(paragraphs[idx]);
    utt.rate   = getRate();
    utt.pitch  = getPitch();
    utt.volume = 1;
    if (selectedVoice) utt.voice = selectedVoice;
    utt.onend  = () => { if (isPlaying && !isPaused) next(idx + 1); };
    utt.onerror = ev => { if (ev.error !== 'interrupted' && ev.error !== 'canceled') next(idx + 1); };
    speechSynthesis.speak(utt);
  }
  next(startIdx);
}

if (playBtn) {
  playBtn.addEventListener('click', () => {
    if (!paragraphs.length) return;
    if (isPlaying && !isPaused) {
      speechSynthesis.pause();
      isPaused  = true;
      isPlaying = false;
      playBtn.innerHTML = '▶ &nbsp;Resume';
      playBtn.classList.remove('playing');
    } else if (isPaused) {
      speechSynthesis.resume();
      isPaused  = false;
      isPlaying = true;
      playBtn.innerHTML = '⏸ &nbsp;Pause';
      playBtn.classList.add('playing');
    } else {
      speakFrom(0);
    }
  });
}

if (stopBtn) stopBtn.addEventListener('click', stopSpeech);

if (speedRange) {
  speedRange.addEventListener('input', () => {
    if (speedVal) speedVal.textContent = parseFloat(speedRange.value).toFixed(2) + '×';
    if (isPlaying) { const i = currentUtterance; stopSpeech(); speakFrom(i); }
  });
}
if (pitchRange) {
  pitchRange.addEventListener('input', () => {
    if (pitchVal) pitchVal.textContent = parseFloat(pitchRange.value).toFixed(2);
    if (isPlaying) { const i = currentUtterance; stopSpeech(); speakFrom(i); }
  });
}

// ── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  buildEraFilters();
  buildTimeline();
  renderCards();
  if (searchResults) searchResults.textContent = `${ALL_STORIES.length} stories`;
});
