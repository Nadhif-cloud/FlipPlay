// Logika utama FlipPlay Cinema Hub: JWT, RBAC ketat (user: folder & rating, creator: studio + FormData upload), dan Kitsu Vibe Grid.
import { API_BASE_URL } from './config.js';

const TOKEN_KEY = 'flipplay_jwt_token';
const KITSU_ANIME_URL = 'https://kitsu.io/api/edge/anime';

const state = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: null,
  activeView: 'catalog',
  catalog: [],
  featured: [],
  heroIndex: 0,
  collection: [],
  folders: [],
  activeFolderId: 'all',
  studioMedia: [],
  activeDetailId: null,
  selectedStar: 0,
};

const vibeState = {
  items: [],
  nextUrl: null,
  search: '',
  genre: 'all',
  activeItem: null,
};

// Sanitasi teks dari API agar aman dari XSS saat dirender ke DOM.
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEl(id) {
  return document.getElementById(id);
}

let toastTimer = null;
function showToast(message, type = 'info') {
  const toast = getEl('globalToast');
  const badge = getEl('toastBadge');
  badge.textContent = type === 'error' ? 'Error' : type === 'success' ? 'Berhasil' : 'Info';
  badge.style.borderColor =
    type === 'error' ? 'rgba(247, 184, 190, 0.7)' : type === 'success' ? 'rgba(126, 200, 204, 0.7)' : 'rgba(176, 206, 224, 0.35)';
  getEl('toastMessage').textContent = message;
  toast.classList.remove('hidden');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 4500);
}

function hideToast() {
  getEl('globalToast').classList.add('hidden');
}

// Pembungkus fetch terpusat yang melampirkan Bearer Token otomatis ke protected route.
async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');

  if (state.token) {
    headers.set('Authorization', `Bearer ${state.token}`);
  }

  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const rawText = await response.text();
  let payload = {};
  try {
    payload = rawText ? JSON.parse(rawText) : {};
  } catch {
    // Ekstrak JSON tetap aman meski server lokal mengirim teks peringatan sebelum payload JSON.
    const jsonStart = rawText.indexOf('{');
    if (jsonStart !== -1) {
      try {
        payload = JSON.parse(rawText.slice(jsonStart));
      } catch {
        payload = {};
      }
    }
  }

  if (response.status === 401 && state.token && path !== '/login') {
    clearSession();
    syncAuthUi();
  }

  return { ok: response.ok, status: response.status, payload };
}

// Simpan token JWT ke localStorage agar sesi tetap aktif saat halaman dimuat ulang.
function saveToken(token) {
  state.token = token;
  localStorage.setItem(TOKEN_KEY, token);
}

// Hapus token JWT dan bersihkan data pengguna dari memori saat sesi berakhir.
function clearSession() {
  state.token = '';
  state.user = null;
  state.collection = [];
  state.folders = [];
  state.studioMedia = [];
  state.activeFolderId = 'all';
  localStorage.removeItem(TOKEN_KEY);
}

// Route guard frontend untuk membatasi perpindahan halaman berdasarkan role aktif.
function switchView(viewName) {
  // Pembatasan RBAC di sisi tampilan: Creator Studio khusus creator, Koleksi & Folder khusus user.
  if (viewName === 'studio' && state.user?.role !== 'creator') {
    showToast('Creator Studio hanya dapat diakses oleh akun role creator.', 'error');
    viewName = 'catalog';
  }
  if (viewName === 'collection') {
    if (!state.user) {
      openAuthModal('login');
      return;
    }
    if (state.user.role !== 'user') {
      showToast('Folder Koleksi pribadi hanya tersedia untuk akun role user.', 'info');
      viewName = 'studio';
    }
  }

  state.activeView = viewName;

  getEl('viewCatalog').classList.toggle('hidden', viewName !== 'catalog');
  getEl('viewVibe').classList.toggle('hidden', viewName !== 'vibe');
  getEl('viewCollection').classList.toggle('hidden', viewName !== 'collection');
  getEl('viewStudio').classList.toggle('hidden', viewName !== 'studio');

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === viewName);
  });

  getEl('mobileDrawer').classList.add('hidden');
  getEl('mobileMenuBtn').setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (viewName === 'vibe' && vibeState.items.length === 0) {
    loadVibeGrid({ reset: true });
  } else if (viewName === 'collection') {
    loadUserCollectionAndFolders();
  } else if (viewName === 'studio') {
    loadStudioMedia();
  }
}

// Sesuaikan visibilitas tombol menu navbar berdasarkan status login dan role.
function syncAuthUi() {
  const isLoggedIn = Boolean(state.user);
  const isUser = state.user?.role === 'user';
  const isCreator = state.user?.role === 'creator';

  getEl('guestActions').classList.toggle('hidden', isLoggedIn);
  getEl('userActions').classList.toggle('hidden', !isLoggedIn);
  getEl('userActions').classList.toggle('flex', isLoggedIn);

  getEl('mobileGuestActions').classList.toggle('hidden', isLoggedIn);
  getEl('mobileUserActions').classList.toggle('hidden', !isLoggedIn);

  // Pisahkan menu navigasi dengan tegas: User melihat Koleksi & Folder, Creator melihat Creator Studio.
  getEl('navCollectionBtn').classList.toggle('hidden', !isUser);
  getEl('mobileCollectionBtn').classList.toggle('hidden', !isUser);
  getEl('navStudioBtn').classList.toggle('hidden', !isCreator);
  getEl('mobileStudioBtn').classList.toggle('hidden', !isCreator);

  if (isLoggedIn) {
    const roleTag = isCreator ? 'ROLE: CREATOR' : 'ROLE: USER';
    getEl('userNameLabel').textContent = state.user.name;
    getEl('userRoleLabel').textContent = roleTag;
    getEl('mobileUserName').textContent = state.user.name;
    getEl('mobileUserRole').textContent = roleTag;
  } else if (state.activeView === 'collection' || state.activeView === 'studio') {
    switchView('catalog');
  }

  renderHeroSlide();
}

// Verifikasi token JWT tersimpan ke endpoint /api/me untuk memulihkan sesi pengguna.
async function fetchCurrentUser() {
  if (!state.token) {
    state.user = null;
    syncAuthUi();
    return;
  }

  try {
    const { ok, payload } = await apiFetch('/me');
    if (ok && payload.user) {
      state.user = payload.user;
      if (state.user.role === 'user') {
        await loadFoldersQuietly();
      }
    } else {
      clearSession();
    }
  } catch {
    clearSession();
  }

  syncAuthUi();
}

async function loadFoldersQuietly() {
  try {
    const { ok, payload } = await apiFetch('/folders');
    if (ok && Array.isArray(payload.data)) {
      state.folders = payload.data;
    }
  } catch {
    state.folders = [];
  }
}

/* Format judul spotlight dengan campuran font Syne + Instrument Serif */
function renderMixedTitle(title) {
  const parts = String(title || '').split(':');
  if (parts.length > 1) {
    return `${escapeHtml(parts[0])}: <span class="font-editorial font-normal text-[#7EC8CC]">${escapeHtml(parts.slice(1).join(':').trim())}</span>`;
  }
  const words = String(title || '').trim().split(/\s+/);
  if (words.length >= 2) {
    const last = words.pop();
    return `${escapeHtml(words.join(' '))} <span class="font-editorial font-normal text-[#7EC8CC]">${escapeHtml(last)}</span>`;
  }
  return escapeHtml(title);
}

function renderHeroSlide() {
  if (state.featured.length === 0) return;
  const item = state.featured[state.heroIndex % state.featured.length];
  const img = getEl('heroBackdropImg');

  if (item.cover_url) {
    img.src = item.cover_url;
    img.alt = `Banner ${item.title}`;
    img.classList.remove('hidden');
  } else {
    img.classList.add('hidden');
  }

  getEl('heroTypeTag').textContent = item.type;
  getEl('heroRatingTag').innerHTML = `&#9733; ${item.average_rating ?? 'Baru'}`;
  getEl('heroMetaTag').textContent = `${item.format_detail || ''} | ${item.release_year || '-'} | ${item.genre}`;
  getEl('heroTitle').innerHTML = renderMixedTitle(item.title);
  getEl('heroSynopsis').textContent = item.synopsis || 'Belum ada sinopsis.';

  const quickBtn = getEl('heroQuickActionBtn');
  if (state.user?.role === 'creator') {
    quickBtn.textContent = 'Buka Creator Studio';
  } else if (state.user?.role === 'user') {
    quickBtn.textContent = '+ Simpan ke Koleksi';
  } else {
    quickBtn.textContent = 'Masuk untuk Simpan';
  }

  const strip = getEl('heroThumbStrip');
  strip.innerHTML = state.featured
    .map(
      (f, idx) => `
      <button
        type="button"
        data-hero-idx="${idx}"
        aria-label="Pilih spotlight ${escapeHtml(f.title)}"
        class="w-14 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
          idx === state.heroIndex ? 'border-[#E0B463] scale-105' : 'border-white/20 opacity-70 hover:opacity-100'
        }"
      >
        ${
          f.cover_url
            ? `<img src="${escapeHtml(f.cover_url)}" alt="${escapeHtml(f.title)}" class="w-full h-full object-cover">`
            : `<span class="text-[10px] text-[#9BB0C0] p-1 block">${escapeHtml(f.title.slice(0, 8))}</span>`
        }
      </button>
    `
    )
    .join('');

  strip.querySelectorAll('[data-hero-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.heroIndex = Number(btn.dataset.heroIdx);
      renderHeroSlide();
    });
  });
}

function buildPosterCardMarkup(item, { rank = null, extraActionHtml = '' } = {}) {
  const ratingText = item.average_rating !== null && item.average_rating !== undefined ? item.average_rating : 'Baru';
  const fallbackHtml = `<div class="poster-fallback">
         <span class="line-badge">${escapeHtml(item.type)}</span>
         <span class="text-xs text-[#9BB0C0]">Poster belum tersedia</span>
       </div>`;
  const coverHtml = item.cover_url
    ? `${fallbackHtml}<img src="${escapeHtml(item.cover_url)}" alt="Poster ${escapeHtml(item.title)}" loading="lazy" onerror="this.remove()">`
    : fallbackHtml;

  return `
    <article class="poster-card">
      <div class="poster-frame">
        ${coverHtml}
        ${rank !== null ? `<span class="rank-tag font-meta">${String(rank).padStart(2, '0')}</span>` : ''}
        <div class="poster-bottom-scrim">
          <span class="font-meta text-[11px] font-semibold text-[#EAF0F4] truncate">${escapeHtml(item.format_detail || item.type)}</span>
          <span class="rating-chip font-meta">&#9733; ${escapeHtml(ratingText)}</span>
        </div>
      </div>
      <div class="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div class="space-y-1">
          <h3 class="poster-title text-sm font-bold text-[#EAF0F4] leading-snug clamp-2">${escapeHtml(item.title)}</h3>
          <p class="text-xs text-[#9BB0C0] truncate">${escapeHtml(item.genre)}</p>
        </div>
        <div class="flex items-center gap-2 pt-1">
          <button type="button" data-detail-id="${item.id}" class="btn-secondary min-h-[44px] flex-1 text-xs px-2.5">
            Detail
          </button>
          ${extraActionHtml}
        </div>
      </div>
    </article>
  `;
}

function renderTopRatedRail() {
  const rail = getEl('topRatedRail');
  const sorted = [...state.catalog]
    .sort((a, b) => (b.average_rating ?? 0) - (a.average_rating ?? 0))
    .slice(0, 8);

  rail.innerHTML = sorted
    .map((item, idx) => `<div class="rail-item">${buildPosterCardMarkup(item, { rank: idx + 1 })}</div>`)
    .join('');

  rail.querySelectorAll('[data-detail-id]').forEach((btn) => {
    btn.addEventListener('click', () => openDetailModal(Number(btn.dataset.detailId)));
  });
}

function renderCatalogGrid() {
  const grid = getEl('catalogGrid');
  const empty = getEl('catalogEmpty');

  if (state.catalog.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  grid.innerHTML = state.catalog.map((item) => buildPosterCardMarkup(item)).join('');

  grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
    btn.addEventListener('click', () => openDetailModal(Number(btn.dataset.detailId)));
  });
}

// Ambil katalog publik dari /api/media lengkap dengan loading state, empty state, dan penanganan error.
async function loadCatalog() {
  const loading = getEl('catalogLoading');
  const errorBox = getEl('catalogError');
  const empty = getEl('catalogEmpty');
  const grid = getEl('catalogGrid');

  loading.classList.remove('hidden');
  errorBox.classList.add('hidden');
  empty.classList.add('hidden');
  grid.innerHTML = '';

  const title = getEl('searchTitleInput').value.trim();
  const type = getEl('filterTypeSelect').value;
  const sort = getEl('sortCatalogSelect').value;
  const params = new URLSearchParams();
  if (title) params.set('title', title);
  if (type) params.set('type', type);
  if (sort) params.set('sort', sort);
  const query = params.toString() ? `?${params.toString()}` : '';

  try {
    const { ok, payload } = await apiFetch(`/media${query}`);
    if (!ok) {
      throw new Error(payload.message || 'Gagal memuat katalog media.');
    }

    state.catalog = Array.isArray(payload.data) ? payload.data : [];
    const total = payload.meta?.total ?? state.catalog.length;
    getEl('catalogCountText').textContent = String(total);

    if (!title && !type && state.catalog.length > 0) {
      state.featured = state.catalog.filter((m) => m.cover_url).slice(0, 5);
      if (state.featured.length === 0) state.featured = state.catalog.slice(0, 5);
      renderHeroSlide();
      renderTopRatedRail();
    }

    renderCatalogGrid();
  } catch (err) {
    getEl('catalogErrorText').textContent = err.message || 'Gagal menghubungi server API.';
    errorBox.classList.remove('hidden');
    getEl('catalogCountText').textContent = '0';
  } finally {
    loading.classList.add('hidden');
  }
}

// Buka dan atur mode modal autentikasi (masuk atau daftar).
function openAuthModal(mode = 'login') {
  getEl('authModal').classList.remove('hidden');
  setAuthMode(mode);
}

function closeAuthModal() {
  getEl('authModal').classList.add('hidden');
  getEl('loginErrorBox').classList.add('hidden');
  getEl('registerErrorBox').classList.add('hidden');
}

function setAuthMode(mode) {
  const isLogin = mode === 'login';
  getEl('authModalTitle').textContent = isLogin ? 'Masuk ke FlipPlay' : 'Daftar Akun FlipPlay';
  getEl('loginForm').classList.toggle('hidden', !isLogin);
  getEl('registerForm').classList.toggle('hidden', isLogin);
  getEl('tabLoginBtn').classList.toggle('is-active', isLogin);
  getEl('tabRegisterBtn').classList.toggle('is-active', !isLogin);
  getEl('loginErrorBox').classList.add('hidden');
  getEl('registerErrorBox').classList.add('hidden');
}

function resetPasswordVisibility() {
  document.querySelectorAll('[data-toggle-pass]').forEach((btn) => {
    const input = getEl(btn.dataset.togglePass);
    if (input) input.type = 'password';
    btn.textContent = 'Lihat';
    btn.setAttribute('aria-pressed', 'false');
  });
}

function fillDemoCredentials(email, password) {
  setAuthMode('login');
  getEl('loginEmail').value = email;
  getEl('loginPassword').value = password;
  getEl('loginErrorBox').classList.add('hidden');
  getEl('loginSubmitBtn').focus();
}

function clearFieldErrors(prefix, fields) {
  fields.forEach((field) => {
    const el = getEl(`${prefix}${field}`);
    if (el) el.textContent = '';
  });
}

// Petakan pesan error validasi 422 dari API ke masing-masing kolom formulir.
function renderValidationErrors(errors, prefix) {
  if (!errors || typeof errors !== 'object') return;
  Object.entries(errors).forEach(([field, messages]) => {
    const el = getEl(`${prefix}${field}`);
    if (el && Array.isArray(messages) && messages.length > 0) {
      el.textContent = messages[0];
    }
  });
}

// Kirim kredensial ke /api/login, simpan token JWT, dan tampilkan status loading atau error.
async function handleLoginSubmit(event) {
  event.preventDefault();
  const errorBox = getEl('loginErrorBox');
  const btn = getEl('loginSubmitBtn');
  const spinner = getEl('loginSpinner');
  const text = getEl('loginSubmitText');

  // Cegah pengiriman ganda saat request login sedang berlangsung.
  if (btn.disabled) return;

  errorBox.classList.add('hidden');
  btn.disabled = true;
  spinner.classList.remove('hidden');
  text.textContent = 'Memproses...';

  const email = String(getEl('loginEmail').value || '').trim().toLowerCase();
  const password = String(getEl('loginPassword').value || '');

  try {
    const { ok, status, payload } = await apiFetch('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (!ok) {
      const firstValidation =
        status === 422 && payload.errors ? Object.values(payload.errors).flat()[0] : null;
      errorBox.textContent = firstValidation || payload.message || 'Email atau password salah.';
      errorBox.classList.remove('hidden');
      return;
    }

    saveToken(payload.token);
    state.user = payload.user;
    if (state.user.role === 'user') {
      await loadFoldersQuietly();
    }
    syncAuthUi();
    event.target.reset();
    resetPasswordVisibility();
    closeAuthModal();
    showToast(`Selamat datang, ${state.user.name} (${state.user.role}).`, 'success');
  } catch {
    errorBox.textContent = 'Tidak dapat terhubung ke server API.';
    errorBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
    text.textContent = 'Masuk Sekarang';
  }
}

// Daftarkan akun baru ke /api/register dan tampilkan error validasi per kolom jika gagal.
async function handleRegisterSubmit(event) {
  event.preventDefault();
  const errorBox = getEl('registerErrorBox');
  const btn = getEl('registerSubmitBtn');
  const spinner = getEl('registerSpinner');
  const text = getEl('registerSubmitText');
  const fields = ['name', 'username', 'email', 'password', 'role'];

  if (btn.disabled) return;

  errorBox.classList.add('hidden');
  clearFieldErrors('reg-error-', fields);

  btn.disabled = true;
  spinner.classList.remove('hidden');
  text.textContent = 'Mendaftarkan...';

  const email = String(getEl('regEmail').value || '').trim().toLowerCase();

  try {
    const { ok, status, payload } = await apiFetch('/register', {
      method: 'POST',
      body: JSON.stringify({
        name: String(getEl('regName').value || '').trim(),
        username: String(getEl('regUsername').value || '').trim(),
        email,
        password: String(getEl('regPassword').value || ''),
        role: getEl('regRole').value,
      }),
    });

    if (status === 422) {
      renderValidationErrors(payload.errors, 'reg-error-');
      errorBox.textContent = payload.message || 'Periksa kembali kolom yang tidak valid.';
      errorBox.classList.remove('hidden');
      return;
    }

    if (!ok) {
      errorBox.textContent = payload.message || 'Registrasi gagal.';
      errorBox.classList.remove('hidden');
      return;
    }

    event.target.reset();
    resetPasswordVisibility();
    setAuthMode('login');
    // Kosongkan field password login agar tidak tertimpa sisa input atau autofill akun sebelumnya.
    getEl('loginEmail').value = email;
    getEl('loginPassword').value = '';
    getEl('loginPassword').focus();
    showToast('Registrasi berhasil. Masukkan password akun baru Anda untuk masuk.', 'success');
  } catch {
    errorBox.textContent = 'Tidak dapat terhubung ke server API.';
    errorBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
    text.textContent = 'Buat Akun';
  }
}

// Nonaktifkan token JWT di server lewat POST /api/logout lalu hapus sesi lokal di browser.
async function handleLogout() {
  try {
    if (state.token) {
      await apiFetch('/logout', { method: 'POST' });
    }
  } catch {
    // Tetap bersihkan sesi lokal walau server offline.
  } finally {
    clearSession();
    syncAuthUi();
    switchView('catalog');
    showToast('Logout berhasil. Token JWT telah dihapus dan dinonaktifkan.', 'info');
  }
}

// Perbarui pilihan rating bintang 1 sampai 5 di modal detail media.
function updateStarPickerUi(score) {
  state.selectedStar = score;
  getEl('selectedScoreText').textContent = score ? `${score} / 5 bintang dipilih` : 'Pilih 1 - 5 bintang';
  document.querySelectorAll('#ratingStarPicker [data-star]').forEach((btn) => {
    btn.classList.toggle('is-selected', Number(btn.dataset.star) <= score);
  });
}

function populateDetailFolderSelect() {
  const select = getEl('detailFolderSelect');
  const options = ['<option value="">Pilih folder koleksi Anda...</option>'];
  state.folders.forEach((f) => {
    options.push(`<option value="${f.id}">${escapeHtml(f.name)} (${f.media_count ?? 0})</option>`);
  });
  select.innerHTML = options.join('');
}

async function openDetailModal(mediaId) {
  state.activeDetailId = mediaId;
  getEl('detailModal').classList.remove('hidden');
  getEl('detailLoading').classList.remove('hidden');
  getEl('detailBody').classList.add('hidden');
  getEl('detailActionError').classList.add('hidden');
  getEl('ratingFormError').classList.add('hidden');

  if (state.user?.role === 'user') {
    await loadFoldersQuietly();
  }

  try {
    const { ok, payload } = await apiFetch(`/media/${mediaId}`);
    if (!ok || !payload.data) {
      throw new Error(payload.message || 'Detail media tidak ditemukan.');
    }

    const item = payload.data;
    getEl('detailTypeBadge').textContent = item.type;
    getEl('detailAvgRatingBadge').innerHTML = `&#9733; ${item.average_rating ?? 'Belum ada'}`;
    getEl('detailTitle').textContent = item.title;
    getEl('detailMeta').textContent = `${item.creator} | ${item.genre} | ${item.release_year || '-'}`;
    getEl('detailSynopsis').textContent = item.synopsis || 'Belum ada sinopsis.';
    getEl('detailFormat').textContent = item.format_detail || '-';
    getEl('detailStatus').textContent = item.status;
    getEl('detailCollectors').textContent = `${item.collectors_count ?? 0} user`;

    const coverWrap = getEl('detailCoverWrap');
    const links = [getEl('detailOpenCoverLink'), getEl('detailCreatorCoverLink'), getEl('detailGuestCoverLink')];
    if (item.cover_url) {
      getEl('detailCoverImg').src = item.cover_url;
      coverWrap.classList.remove('hidden');
      links.forEach((a) => {
        a.href = item.cover_url;
        a.classList.remove('hidden');
      });
    } else {
      coverWrap.classList.add('hidden');
      links.forEach((a) => a.classList.add('hidden'));
    }

    const isUser = state.user?.role === 'user';
    const isCreator = state.user?.role === 'creator';

    getEl('detailUserControls').classList.toggle('hidden', !isUser);
    getEl('ratingForm').classList.toggle('hidden', !isUser);
    getEl('detailCreatorNotice').classList.toggle('hidden', !isCreator);
    getEl('detailGuestNotice').classList.toggle('hidden', Boolean(state.user));

    if (isUser) {
      populateDetailFolderSelect();
    }

    // Render daftar ulasan bintang dari penonton.
    const ratings = Array.isArray(item.ratings) ? item.ratings : [];
    getEl('detailRatingsCount').textContent = String(item.ratings_count ?? ratings.length);
    const listEl = getEl('detailRatingsList');

    if (ratings.length === 0) {
      listEl.innerHTML = '<p class="text-xs text-[#9BB0C0]">Belum ada ulasan untuk judul ini.</p>';
    } else {
      listEl.innerHTML = ratings
        .map(
          (r) => `
          <div class="p-3 rounded-xl bg-[#101923] border border-white/15 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-[#EAF0F4]">${escapeHtml(r.user?.name || 'Pengguna')}</span>
              <span class="rating-chip font-meta">&#9733; ${escapeHtml(r.score)} / 5</span>
            </div>
            ${r.review ? `<p class="text-xs text-[#C4D0DA]">${escapeHtml(r.review)}</p>` : ''}
          </div>
        `
        )
        .join('');
    }

    // Isi form rating jika user saat ini sudah pernah menilai media ini.
    const myRating = isUser ? ratings.find((r) => Number(r.user_id) === Number(state.user.id)) : null;
    updateStarPickerUi(myRating ? Number(myRating.score) : 0);
    getEl('ratingReviewInput').value = myRating?.review || '';
    getEl('ratingSubmitText').textContent = myRating ? 'Perbarui Rating' : 'Kirim Rating';
    getEl('ratingDeleteBtn').classList.toggle('hidden', !myRating);

    getEl('detailBody').classList.remove('hidden');
  } catch (err) {
    getEl('detailTitle').textContent = 'Gagal Memuat Detail';
    getEl('detailActionError').textContent = err.message;
    getEl('detailActionError').classList.remove('hidden');
    getEl('detailBody').classList.remove('hidden');
  } finally {
    getEl('detailLoading').classList.add('hidden');
  }
}

function closeDetailModal() {
  getEl('detailModal').classList.add('hidden');
  state.activeDetailId = null;
}

async function handleSaveToGeneralCollection(mediaId = state.activeDetailId) {
  if (!state.user) {
    openAuthModal('login');
    return;
  }
  if (state.user.role !== 'user') {
    switchView('studio');
    return;
  }

  const btn = getEl('detailCollectBtn');
  const spinner = getEl('detailCollectSpinner');
  const errorBox = getEl('detailActionError');
  errorBox.classList.add('hidden');

  btn.disabled = true;
  spinner.classList.remove('hidden');

  try {
    const { ok, status, payload } = await apiFetch('/my-collection', {
      method: 'POST',
      body: JSON.stringify({ media_id: mediaId }),
    });

    if (!ok) {
      const msg = status === 409 ? 'Media ini sudah ada di koleksi pribadi Anda.' : payload.message || 'Gagal menyimpan.';
      errorBox.textContent = msg;
      errorBox.classList.remove('hidden');
      showToast(msg, 'error');
      return;
    }

    showToast('Berhasil disimpan ke Koleksi Saya.', 'success');
    if (state.activeDetailId === mediaId) {
      await openDetailModal(mediaId);
    }
  } catch {
    showToast('Gagal menghubungi server.', 'error');
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
  }
}

async function handleAddDetailToFolder() {
  const folderId = getEl('detailFolderSelect').value;
  const errorBox = getEl('detailActionError');
  errorBox.classList.add('hidden');

  if (!folderId) {
    errorBox.textContent = 'Pilih folder koleksi terlebih dahulu atau buat folder baru di tab Koleksi & Folder.';
    errorBox.classList.remove('hidden');
    return;
  }

  try {
    const { ok, status, payload } = await apiFetch(`/folders/${folderId}/media`, {
      method: 'POST',
      body: JSON.stringify({ media_id: state.activeDetailId }),
    });

    if (!ok) {
      errorBox.textContent = status === 409 ? 'Media sudah ada di dalam folder tersebut.' : payload.message || 'Gagal memasukkan ke folder.';
      errorBox.classList.remove('hidden');
      return;
    }

    showToast('Media berhasil dimasukkan ke folder koleksi Anda.', 'success');
    await openDetailModal(state.activeDetailId);
  } catch {
    errorBox.textContent = 'Koneksi gagal saat menyimpan ke folder.';
    errorBox.classList.remove('hidden');
  }
}

async function handleRatingSubmit(event) {
  event.preventDefault();
  const errorEl = getEl('ratingFormError');
  errorEl.classList.add('hidden');

  if (!state.selectedStar) {
    errorEl.textContent = 'Silakan pilih 1 sampai 5 bintang terlebih dahulu.';
    errorEl.classList.remove('hidden');
    return;
  }

  const btn = getEl('ratingSubmitBtn');
  const spinner = getEl('ratingSpinner');
  btn.disabled = true;
  spinner.classList.remove('hidden');

  try {
    const { ok, payload } = await apiFetch(`/media/${state.activeDetailId}/ratings`, {
      method: 'POST',
      body: JSON.stringify({
        score: state.selectedStar,
        review: getEl('ratingReviewInput').value.trim() || null,
      }),
    });

    if (!ok) {
      errorEl.textContent = payload.message || 'Gagal menyimpan rating.';
      errorEl.classList.remove('hidden');
      return;
    }

    showToast('Rating dan ulasan Anda berhasil disimpan.', 'success');
    await Promise.all([openDetailModal(state.activeDetailId), loadCatalog()]);
  } catch {
    errorEl.textContent = 'Koneksi ke server gagal.';
    errorEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
  }
}

async function handleRatingDelete() {
  try {
    const { ok, payload } = await apiFetch(`/media/${state.activeDetailId}/ratings`, {
      method: 'DELETE',
    });
    if (!ok) {
      showToast(payload.message || 'Gagal menghapus rating.', 'error');
      return;
    }
    showToast('Rating Anda telah dihapus.', 'info');
    await Promise.all([openDetailModal(state.activeDetailId), loadCatalog()]);
  } catch {
    showToast('Koneksi gagal saat menghapus rating.', 'error');
  }
}

// Buka modal pembuatan folder koleksi khusus akun role user.
function openFolderModal() {
  getEl('folderForm').reset();
  getEl('folderFormError').classList.add('hidden');
  clearFieldErrors('folder-error-', ['name', 'description']);
  getEl('folderModal').classList.remove('hidden');
}

function closeFolderModal() {
  getEl('folderModal').classList.add('hidden');
}

async function handleCreateFolderSubmit(event) {
  event.preventDefault();
  const errorBox = getEl('folderFormError');
  const btn = getEl('folderSubmitBtn');
  const spinner = getEl('folderSpinner');
  errorBox.classList.add('hidden');
  clearFieldErrors('folder-error-', ['name', 'description']);

  btn.disabled = true;
  spinner.classList.remove('hidden');

  const formData = new FormData(event.target);

  try {
    const { ok, status, payload } = await apiFetch('/folders', {
      method: 'POST',
      body: JSON.stringify({
        name: formData.get('name'),
        description: formData.get('description') || null,
      }),
    });

    if (status === 422) {
      renderValidationErrors(payload.errors, 'folder-error-');
      errorBox.textContent = payload.message || 'Validasi folder gagal.';
      errorBox.classList.remove('hidden');
      return;
    }

    if (!ok) {
      errorBox.textContent = payload.message || 'Gagal membuat folder.';
      errorBox.classList.remove('hidden');
      return;
    }

    closeFolderModal();
    state.activeFolderId = payload.data?.id ?? 'all';
    showToast('Folder koleksi baru berhasil dibuat.', 'success');
    await loadUserCollectionAndFolders();
  } catch {
    errorBox.textContent = 'Tidak dapat terhubung ke server API.';
    errorBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
  }
}

function renderFolderTabs() {
  const bar = getEl('folderTabsBar');
  const pills = [
    `<button type="button" data-folder-tab="all" class="folder-pill ${state.activeFolderId === 'all' ? 'is-active' : ''}">
      <span>Semua Koleksi</span>
      <span class="font-meta text-xs text-[#9BB0C0]">${state.collection.length}</span>
    </button>`,
  ];

  state.folders.forEach((f) => {
    const isActive = Number(state.activeFolderId) === Number(f.id);
    pills.push(`
      <button type="button" data-folder-tab="${f.id}" class="folder-pill ${isActive ? 'is-active' : ''}">
        <span>${escapeHtml(f.name)}</span>
        <span class="font-meta text-xs text-[#9BB0C0]">${f.media_count ?? (f.media?.length || 0)}</span>
      </button>
    `);
  });

  bar.innerHTML = pills.join('');
  bar.querySelectorAll('[data-folder-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeFolderId = btn.dataset.folderTab === 'all' ? 'all' : Number(btn.dataset.folderTab);
      renderFolderTabs();
      renderActiveFolderContent();
    });
  });
}

function renderActiveFolderContent() {
  const grid = getEl('collectionGrid');
  const empty = getEl('collectionEmpty');
  const header = getEl('activeFolderHeader');

  let items = [];
  if (state.activeFolderId === 'all') {
    header.classList.add('hidden');
    items = state.collection;
  } else {
    const folder = state.folders.find((f) => Number(f.id) === Number(state.activeFolderId));
    if (!folder) {
      state.activeFolderId = 'all';
      renderFolderTabs();
      renderActiveFolderContent();
      return;
    }
    header.classList.remove('hidden');
    getEl('activeFolderTitle').textContent = folder.name;
    getEl('activeFolderDesc').textContent = folder.description || 'Folder koleksi pribadi Anda.';
    items = Array.isArray(folder.media) ? folder.media : [];
  }

  if (items.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  grid.innerHTML = items
    .map((item) =>
      buildPosterCardMarkup(item, {
        extraActionHtml: `<button type="button" data-col-remove="${item.id}" class="btn-danger min-h-[44px] px-3 text-xs">Hapus</button>`,
      })
    )
    .join('');

  grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
    btn.addEventListener('click', () => openDetailModal(Number(btn.dataset.detailId)));
  });

  grid.querySelectorAll('[data-col-remove]').forEach((btn) => {
    btn.addEventListener('click', () => removeMediaFromActiveCollection(Number(btn.dataset.colRemove)));
  });
}

// Muat daftar koleksi pribadi dan folder milik user dari API beserta loading dan error state.
async function loadUserCollectionAndFolders() {
  const loading = getEl('collectionLoading');
  const errorBox = getEl('collectionError');
  const empty = getEl('collectionEmpty');

  loading.classList.remove('hidden');
  errorBox.classList.add('hidden');
  empty.classList.add('hidden');
  getEl('collectionGrid').innerHTML = '';

  try {
    const [colRes, folderRes] = await Promise.all([apiFetch('/my-collection'), apiFetch('/folders')]);
    if (!colRes.ok || !folderRes.ok) {
      throw new Error(colRes.payload.message || folderRes.payload.message || 'Gagal memuat koleksi.');
    }

    state.collection = Array.isArray(colRes.payload.data) ? colRes.payload.data : [];
    state.folders = Array.isArray(folderRes.payload.data) ? folderRes.payload.data : [];

    renderFolderTabs();
    renderActiveFolderContent();
  } catch (err) {
    getEl('collectionErrorText').textContent = err.message;
    errorBox.classList.remove('hidden');
  } finally {
    loading.classList.add('hidden');
  }
}

async function removeMediaFromActiveCollection(mediaId) {
  const endpoint =
    state.activeFolderId === 'all' ? `/my-collection/${mediaId}` : `/folders/${state.activeFolderId}/media/${mediaId}`;

  try {
    const { ok, payload } = await apiFetch(endpoint, { method: 'DELETE' });
    if (!ok) {
      showToast(payload.message || 'Gagal menghapus media.', 'error');
      return;
    }
    showToast(state.activeFolderId === 'all' ? 'Dihapus dari Koleksi Saya.' : 'Dikeluarkan dari folder.', 'info');
    await loadUserCollectionAndFolders();
  } catch {
    showToast('Gagal menghubungi server.', 'error');
  }
}

async function handleDeleteActiveFolder() {
  if (state.activeFolderId === 'all') return;
  try {
    const { ok, payload } = await apiFetch(`/folders/${state.activeFolderId}`, { method: 'DELETE' });
    if (!ok) {
      showToast(payload.message || 'Gagal menghapus folder.', 'error');
      return;
    }
    state.activeFolderId = 'all';
    showToast('Folder koleksi berhasil dihapus.', 'info');
    await loadUserCollectionAndFolders();
  } catch {
    showToast('Koneksi gagal saat menghapus folder.', 'error');
  }
}

// Bersihkan formulir Creator Studio kembali ke mode tambah konten baru.
function resetStudioForm() {
  getEl('studioForm').reset();
  getEl('studioMediaId').value = '';
  getEl('studioFormHeading').textContent = 'Tambah Konten Baru';
  getEl('studioSubmitText').textContent = 'Simpan Konten';
  getEl('studioEditBadge').classList.add('hidden');
  getEl('studioCancelEditBtn').classList.add('hidden');
  getEl('studioFormError').classList.add('hidden');
  getEl('coverPreviewWrap').classList.add('hidden');
  clearFieldErrors('error-', ['title', 'type', 'status', 'genre', 'creator', 'total_units', 'release_year', 'synopsis', 'cover']);
}

function fillStudioFormForEdit(item) {
  resetStudioForm();
  getEl('studioMediaId').value = String(item.id);
  getEl('studioTitle').value = item.title;
  getEl('studioType').value = item.type;
  getEl('studioStatus').value = item.status;
  getEl('studioGenre').value = item.genre;
  getEl('studioCreator').value = item.creator;
  getEl('studioUnits').value = String(item.total_units);
  getEl('studioYear').value = item.release_year ? String(item.release_year) : '';
  getEl('studioSynopsis').value = item.synopsis || '';

  if (item.cover_url) {
    getEl('coverPreviewImg').src = item.cover_url;
    getEl('coverPreviewWrap').classList.remove('hidden');
  }

  getEl('studioFormHeading').textContent = `Edit: ${item.title}`;
  getEl('studioSubmitText').textContent = 'Simpan Perubahan';
  getEl('studioEditBadge').classList.remove('hidden');
  getEl('studioCancelEditBtn').classList.remove('hidden');
  getEl('studioForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Muat daftar karya milik creator aktif dari /api/creator/media beserta loading dan error state.
async function loadStudioMedia() {
  const loading = getEl('studioLoading');
  const errorBox = getEl('studioError');
  const empty = getEl('studioEmpty');
  const list = getEl('studioList');

  loading.classList.remove('hidden');
  errorBox.classList.add('hidden');
  empty.classList.add('hidden');
  list.innerHTML = '';

  try {
    const { ok, payload } = await apiFetch('/creator/media');
    if (!ok) {
      throw new Error(payload.message || 'Gagal memuat karya Creator Studio.');
    }

    state.studioMedia = Array.isArray(payload.data) ? payload.data : [];
    getEl('studioStatCount').textContent = String(state.studioMedia.length);

    const rated = state.studioMedia.filter((m) => m.average_rating !== null && m.average_rating !== undefined);
    const avgAll =
      rated.length > 0 ? (rated.reduce((sum, m) => sum + Number(m.average_rating), 0) / rated.length).toFixed(1) : '-';
    getEl('studioStatRating').textContent = avgAll === '-' ? '-' : `★ ${avgAll}`;

    if (state.studioMedia.length === 0) {
      empty.classList.remove('hidden');
      return;
    }

    list.innerHTML = state.studioMedia
      .map(
        (item) => `
        <article class="surface-panel p-4 flex flex-col sm:flex-row gap-4">
          <div class="w-full sm:w-28 aspect-[2/3] rounded-xl overflow-hidden bg-[#101923] border border-white/15 shrink-0">
            ${
              item.cover_url
                ? `<img src="${escapeHtml(item.cover_url)}" alt="Cover ${escapeHtml(item.title)}" class="w-full h-full object-cover">`
                : `<div class="w-full h-full flex items-center justify-center text-xs text-[#9BB0C0]">Tanpa Cover</div>`
            }
          </div>
          <div class="flex-1 flex flex-col justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="line-badge">${escapeHtml(item.type)}</span>
                <span class="rating-chip font-meta">&#9733; ${escapeHtml(item.average_rating ?? 'Baru')} (${escapeHtml(item.ratings_count ?? 0)})</span>
                <span class="font-meta text-xs text-[#9BB0C0]">${escapeHtml(item.format_detail || '')}</span>
              </div>
              <h4 class="font-display text-lg font-bold text-[#EAF0F4]">${escapeHtml(item.title)}</h4>
              <p class="text-xs text-[#9BB0C0]">${escapeHtml(item.creator)} | ${escapeHtml(item.genre)} | ${escapeHtml(item.collectors_count ?? 0)} kolektor</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" data-studio-edit="${item.id}" class="btn-secondary">Edit</button>
              <button type="button" data-studio-delete="${item.id}" class="btn-danger">Hapus</button>
              ${
                item.cover_url
                  ? `<a href="${escapeHtml(item.cover_url)}" target="_blank" rel="noopener noreferrer" class="btn-secondary">Lihat Poster</a>`
                  : ''
              }
            </div>
          </div>
        </article>
      `
      )
      .join('');

    list.querySelectorAll('[data-studio-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = state.studioMedia.find((m) => m.id === Number(btn.dataset.studioEdit));
        if (target) fillStudioFormForEdit(target);
      });
    });

    list.querySelectorAll('[data-studio-delete]').forEach((btn) => {
      btn.addEventListener('click', () => deleteStudioMedia(Number(btn.dataset.studioDelete)));
    });
  } catch (err) {
    getEl('studioErrorText').textContent = err.message;
    errorBox.classList.remove('hidden');
  } finally {
    loading.classList.add('hidden');
  }
}

// Kirim tambah atau edit konten beserta file gambar cover ke Creator Studio memakai FormData.
async function handleStudioSubmit(event) {
  event.preventDefault();
  const mediaId = getEl('studioMediaId').value;
  const isEdit = Boolean(mediaId);
  const fields = ['title', 'type', 'status', 'genre', 'creator', 'total_units', 'release_year', 'synopsis', 'cover'];

  clearFieldErrors('error-', fields);
  const errorBox = getEl('studioFormError');
  errorBox.classList.add('hidden');

  const btn = getEl('studioSubmitBtn');
  const spinner = getEl('studioSubmitSpinner');
  const text = getEl('studioSubmitText');
  btn.disabled = true;
  spinner.classList.remove('hidden');
  text.textContent = isEdit ? 'Menyimpan...' : 'Mengunggah...';

  const formData = new FormData(event.target);
  const coverInput = getEl('studioCover');
  if (!coverInput.files || coverInput.files.length === 0) {
    formData.delete('cover');
  }
  if (!String(formData.get('release_year') || '').trim()) {
    formData.delete('release_year');
  }
  if (isEdit) {
    // Method spoofing Laravel agar PHP dapat memproses FormData pada request PATCH.
    formData.append('_method', 'PATCH');
  }

  try {
    const endpoint = isEdit ? `/creator/media/${mediaId}` : '/creator/media';
    const { ok, status, payload } = await apiFetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (status === 422) {
      renderValidationErrors(payload.errors, 'error-');
      errorBox.textContent = payload.message || 'Validasi gagal. Periksa kolom yang ditandai.';
      errorBox.classList.remove('hidden');
      return;
    }

    if (!ok) {
      errorBox.textContent = payload.message || 'Gagal menyimpan konten.';
      errorBox.classList.remove('hidden');
      return;
    }

    resetStudioForm();
    showToast(isEdit ? 'Konten berhasil diperbarui.' : 'Konten baru dan poster berhasil diterbitkan.', 'success');
    await Promise.all([loadStudioMedia(), loadCatalog()]);
  } catch {
    errorBox.textContent = 'Gagal terhubung ke server saat mengunggah konten.';
    errorBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
    text.textContent = isEdit ? 'Simpan Perubahan' : 'Simpan Konten';
  }
}

// Hapus konten beserta file cover-nya dari /api/creator/media lalu segarkan katalog.
async function deleteStudioMedia(mediaId) {
  try {
    const { ok, payload } = await apiFetch(`/creator/media/${mediaId}`, { method: 'DELETE' });
    if (!ok) {
      showToast(payload.message || 'Gagal menghapus konten.', 'error');
      return;
    }
    showToast('Konten dihapus dari Creator Studio dan katalog.', 'info');
    await Promise.all([loadStudioMedia(), loadCatalog()]);
  } catch {
    showToast('Gagal menghubungi server.', 'error');
  }
}

// Normalisasi data anime dari Kitsu Public API untuk tampilan The Vibe Grid.
function normalizeKitsuItem(item, included = []) {
  const attrs = item.attributes || {};
  const genreIds = item.relationships?.genres?.data?.map((g) => g.id) || [];
  const genres = included
    .filter((r) => r.type === 'genres' && genreIds.includes(r.id))
    .map((r) => r.attributes?.name)
    .filter(Boolean);
  const titles = attrs.titles || {};
  const score = attrs.averageRating ? (Number(attrs.averageRating) / 10).toFixed(1) : null;
  const rawStatus = String(attrs.status || '').toLowerCase();

  return {
    id: String(item.id),
    title: titles.en || titles.en_jp || titles.ja_jp || 'Tanpa Judul',
    episodes: attrs.episodeCount ? `${attrs.episodeCount} Eps` : 'Ongoing',
    episodeCount: attrs.episodeCount ? Number(attrs.episodeCount) : 12,
    status: rawStatus === 'finished' ? 'Completed' : 'Ongoing',
    releaseYear: attrs.startDate ? String(attrs.startDate).slice(0, 4) : '',
    subtype: attrs.subtype ? String(attrs.subtype).toUpperCase() : 'ANIME',
    score,
    genres,
    synopsis: attrs.synopsis || 'Belum ada sinopsis dari Kitsu API.',
    poster: attrs.posterImage?.large || attrs.posterImage?.original || attrs.posterImage?.medium || '',
    kitsuUrl: attrs.slug ? `https://kitsu.app/anime/${attrs.slug}` : 'https://kitsu.app',
    trailerUrl: attrs.youtubeVideoId ? `https://www.youtube.com/watch?v=${attrs.youtubeVideoId}` : '',
  };
}

function openVibeDetailModal(vibeId) {
  const item = vibeState.items.find((x) => x.id === String(vibeId));
  if (!item) return;

  vibeState.activeItem = item;
  getEl('vibeDetailType').textContent = item.subtype;
  getEl('vibeDetailScore').innerHTML = `&#9733; ${item.score ?? '-'}`;
  getEl('vibeDetailTitle').textContent = item.title;
  getEl('vibeDetailGenres').textContent = item.genres.join(', ') || 'Anime';
  getEl('vibeDetailEpisodes').textContent = item.episodes;
  getEl('vibeDetailStatus').textContent = item.status;
  getEl('vibeDetailYear').textContent = item.releaseYear || '-';
  getEl('vibeDetailSynopsis').textContent = item.synopsis;

  const coverWrap = getEl('vibeDetailCoverWrap');
  if (item.poster) {
    getEl('vibeDetailCoverImg').src = item.poster;
    coverWrap.classList.remove('hidden');
  } else {
    coverWrap.classList.add('hidden');
  }

  const trailerLink = getEl('vibeTrailerLink');
  if (item.trailerUrl) {
    trailerLink.href = item.trailerUrl;
    trailerLink.classList.remove('hidden');
  } else {
    trailerLink.classList.add('hidden');
  }

  getEl('vibeKitsuLink').href = item.kitsuUrl;
  // Tombol salin ke form Creator Studio hanya muncul untuk role creator sesuai RBAC.
  getEl('vibeImportCreatorBtn').classList.toggle('hidden', state.user?.role !== 'creator');
  getEl('vibeDetailModal').classList.remove('hidden');
}

function closeVibeDetailModal() {
  getEl('vibeDetailModal').classList.add('hidden');
  vibeState.activeItem = null;
}

function searchVibeTitleInLocalCatalog() {
  const item = vibeState.activeItem;
  if (!item) return;
  closeVibeDetailModal();
  getEl('searchTitleInput').value = item.title;
  getEl('filterTypeSelect').value = '';
  switchView('catalog');
  loadCatalog();
  showToast(`Mencari "${item.title}" di katalog lokal FlipPlay.`, 'info');
}

function copyVibeItemToCreatorStudio() {
  const item = vibeState.activeItem;
  if (!item || state.user?.role !== 'creator') return;

  closeVibeDetailModal();
  switchView('studio');
  resetStudioForm();
  getEl('studioTitle').value = item.title;
  getEl('studioType').value = item.subtype === 'MOVIE' ? 'Movie' : 'Anime';
  getEl('studioStatus').value = item.status;
  getEl('studioGenre').value = item.genres.slice(0, 3).join(', ') || 'Anime';
  getEl('studioUnits').value = String(item.episodeCount || 12);
  getEl('studioYear').value = item.releaseYear || '';
  getEl('studioSynopsis').value = item.synopsis;
  getEl('studioCreator').focus();
  showToast('Data anime Kitsu disalin ke formulir Creator Studio. Lengkapi nama kreator/studio lalu simpan.', 'success');
}

function renderVibeGrid() {
  const grid = getEl('vibeGrid');
  const empty = getEl('vibeEmpty');
  const filtered =
    vibeState.genre === 'all'
      ? vibeState.items
      : vibeState.items.filter((item) =>
          item.genres.some((g) => g.toLowerCase().includes(vibeState.genre.toLowerCase()))
        );

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  grid.innerHTML = filtered
    .map(
      (item) => `
      <article class="poster-card">
        <div class="poster-frame">
          <div class="poster-fallback">
            <span class="line-badge">Anime</span>
            <span class="text-xs text-[#9BB0C0]">Poster belum tersedia</span>
          </div>
          ${
            item.poster
              ? `<img src="${escapeHtml(item.poster)}" alt="Poster ${escapeHtml(item.title)}" loading="lazy" onerror="this.remove()">`
              : ''
          }
          <div class="poster-bottom-scrim">
            <span class="font-meta text-[11px] font-semibold text-[#EAF0F4]">${escapeHtml(item.episodes)}</span>
            ${item.score ? `<span class="rating-chip font-meta">&#9733; ${escapeHtml(item.score)}</span>` : ''}
          </div>
        </div>
        <div class="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
          <div class="space-y-1">
            <h3 class="poster-title text-sm font-bold text-[#EAF0F4] leading-snug clamp-2">${escapeHtml(item.title)}</h3>
            <p class="text-xs text-[#9BB0C0] truncate">${escapeHtml(item.genres.slice(0, 3).join(', ') || 'Anime')}</p>
          </div>
          <button type="button" data-vibe-detail="${escapeHtml(item.id)}" class="btn-secondary min-h-[44px] w-full text-xs">
            Lihat Detail
          </button>
        </div>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('[data-vibe-detail]').forEach((btn) => {
    btn.addEventListener('click', () => openVibeDetailModal(btn.dataset.vibeDetail));
  });
}

async function loadVibeGrid({ reset = true } = {}) {
  const loading = getEl('vibeLoading');
  const errorBox = getEl('vibeError');
  const empty = getEl('vibeEmpty');
  const loadMoreBtn = getEl('vibeLoadMoreBtn');

  if (reset) {
    vibeState.items = [];
    vibeState.nextUrl = null;
    getEl('vibeGrid').innerHTML = '';
    loading.classList.remove('hidden');
    loadMoreBtn.classList.add('hidden');
  } else {
    if (!vibeState.nextUrl) return;
    loadMoreBtn.disabled = true;
    loadMoreBtn.textContent = 'Memuat...';
  }

  errorBox.classList.add('hidden');
  empty.classList.add('hidden');

  try {
    let url = vibeState.nextUrl;
    if (reset) {
      const u = new URL(KITSU_ANIME_URL);
      u.searchParams.set('page[limit]', '15');
      u.searchParams.set('sort', '-userCount');
      u.searchParams.set('include', 'genres');
      if (vibeState.search) u.searchParams.set('filter[text]', vibeState.search);
      url = u.toString();
    }

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Kitsu API merespons ${res.status}.`);
    const json = await res.json();
    const mapped = (json.data || []).map((item) => normalizeKitsuItem(item, json.included || []));
    vibeState.items = reset ? mapped : [...vibeState.items, ...mapped];
    vibeState.nextUrl = json.links?.next || null;

    renderVibeGrid();
    loadMoreBtn.classList.toggle('hidden', !vibeState.nextUrl);
  } catch (err) {
    getEl('vibeErrorText').textContent = err.message || 'Gagal memuat anime dari Kitsu API.';
    errorBox.classList.remove('hidden');
  } finally {
    loading.classList.add('hidden');
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = 'Muat Lebih Banyak';
  }
}

function bindEvents() {
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  getEl('brandLink').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('catalog');
  });

  getEl('mobileMenuBtn').addEventListener('click', () => {
    const drawer = getEl('mobileDrawer');
    const isHidden = drawer.classList.toggle('hidden');
    getEl('mobileMenuBtn').setAttribute('aria-expanded', String(!isHidden));
  });

  getEl('heroPrevBtn').addEventListener('click', () => {
    if (!state.featured.length) return;
    state.heroIndex = (state.heroIndex - 1 + state.featured.length) % state.featured.length;
    renderHeroSlide();
  });
  getEl('heroNextBtn').addEventListener('click', () => {
    if (!state.featured.length) return;
    state.heroIndex = (state.heroIndex + 1) % state.featured.length;
    renderHeroSlide();
  });
  getEl('heroDetailBtn').addEventListener('click', () => {
    const item = state.featured[state.heroIndex % state.featured.length];
    if (item) openDetailModal(item.id);
  });
  getEl('heroQuickActionBtn').addEventListener('click', () => {
    const item = state.featured[state.heroIndex % state.featured.length];
    if (!item) return;
    if (!state.user) {
      openAuthModal('login');
    } else if (state.user.role === 'creator') {
      switchView('studio');
    } else {
      handleSaveToGeneralCollection(item.id);
    }
  });

  getEl('railPrevBtn').addEventListener('click', () => {
    getEl('topRatedRail').scrollBy({ left: -420, behavior: 'smooth' });
  });
  getEl('railNextBtn').addEventListener('click', () => {
    getEl('topRatedRail').scrollBy({ left: 420, behavior: 'smooth' });
  });

  getEl('openLoginBtn').addEventListener('click', () => openAuthModal('login'));
  getEl('openRegisterBtn').addEventListener('click', () => openAuthModal('register'));
  getEl('mobileLoginBtn').addEventListener('click', () => openAuthModal('login'));
  getEl('mobileRegisterBtn').addEventListener('click', () => openAuthModal('register'));
  getEl('closeAuthModalBtn').addEventListener('click', closeAuthModal);
  getEl('tabLoginBtn').addEventListener('click', () => setAuthMode('login'));
  getEl('tabRegisterBtn').addEventListener('click', () => setAuthMode('register'));
  getEl('fillDemoUserBtn').addEventListener('click', () => fillDemoCredentials('user@flipplay.test', 'password123'));
  getEl('fillDemoCreatorBtn').addEventListener('click', () => fillDemoCredentials('creator@flipplay.test', 'password123'));

  document.querySelectorAll('[data-toggle-pass]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = getEl(btn.dataset.togglePass);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Tutup' : 'Lihat';
      btn.setAttribute('aria-pressed', String(isHidden));
    });
  });

  getEl('loginForm').addEventListener('submit', handleLoginSubmit);
  getEl('registerForm').addEventListener('submit', handleRegisterSubmit);
  getEl('logoutBtn').addEventListener('click', handleLogout);
  getEl('mobileLogoutBtn').addEventListener('click', handleLogout);

  getEl('filterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadCatalog();
  });
  getEl('sortCatalogSelect').addEventListener('change', loadCatalog);
  getEl('resetFilterBtn').addEventListener('click', () => {
    getEl('searchTitleInput').value = '';
    getEl('filterTypeSelect').value = '';
    getEl('sortCatalogSelect').value = '';
    loadCatalog();
  });
  getEl('retryCatalogBtn').addEventListener('click', loadCatalog);

  getEl('closeDetailModalBtn').addEventListener('click', closeDetailModal);
  getEl('detailCollectBtn').addEventListener('click', () => handleSaveToGeneralCollection(state.activeDetailId));
  getEl('detailAddToFolderBtn').addEventListener('click', handleAddDetailToFolder);
  getEl('detailLoginPromptBtn').addEventListener('click', () => {
    closeDetailModal();
    openAuthModal('login');
  });

  document.querySelectorAll('#ratingStarPicker [data-star]').forEach((btn) => {
    btn.addEventListener('click', () => updateStarPickerUi(Number(btn.dataset.star)));
  });
  getEl('ratingForm').addEventListener('submit', handleRatingSubmit);
  getEl('ratingDeleteBtn').addEventListener('click', handleRatingDelete);

  getEl('openNewFolderBtn').addEventListener('click', openFolderModal);
  getEl('closeFolderModalBtn').addEventListener('click', closeFolderModal);
  getEl('folderForm').addEventListener('submit', handleCreateFolderSubmit);
  getEl('deleteActiveFolderBtn').addEventListener('click', handleDeleteActiveFolder);
  getEl('goToCatalogFromCollection').addEventListener('click', () => switchView('catalog'));

  getEl('studioForm').addEventListener('submit', handleStudioSubmit);
  getEl('resetStudioFormBtn').addEventListener('click', resetStudioForm);
  getEl('studioCancelEditBtn').addEventListener('click', resetStudioForm);
  getEl('retryStudioBtn').addEventListener('click', loadStudioMedia);
  getEl('closeToastBtn').addEventListener('click', hideToast);

  getEl('studioCover').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      getEl('coverPreviewWrap').classList.add('hidden');
      return;
    }
    getEl('coverPreviewImg').src = URL.createObjectURL(file);
    getEl('coverPreviewWrap').classList.remove('hidden');
  });

  getEl('vibeSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    vibeState.search = getEl('vibeSearchInput').value.trim();
    loadVibeGrid({ reset: true });
  });

  document.querySelectorAll('[data-vibe-genre]').forEach((btn) => {
    btn.addEventListener('click', () => {
      vibeState.genre = btn.dataset.vibeGenre;
      document.querySelectorAll('[data-vibe-genre]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.vibeGenre === vibeState.genre);
      });
      renderVibeGrid();
    });
  });

  getEl('vibeLoadMoreBtn').addEventListener('click', () => loadVibeGrid({ reset: false }));
  getEl('retryVibeBtn').addEventListener('click', () => loadVibeGrid({ reset: true }));
  getEl('closeVibeDetailBtn').addEventListener('click', closeVibeDetailModal);
  getEl('vibeSearchLocalBtn').addEventListener('click', searchVibeTitleInLocalCatalog);
  getEl('vibeImportCreatorBtn').addEventListener('click', copyVibeItemToCreatorStudio);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
      closeDetailModal();
      closeFolderModal();
      closeVibeDetailModal();
    }
  });
}

async function init() {
  bindEvents();
  await Promise.all([fetchCurrentUser(), loadCatalog()]);
}

init();
