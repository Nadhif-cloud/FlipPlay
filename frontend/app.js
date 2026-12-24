// Logika utama frontend FlipPlay Modul 6: autentikasi JWT, role-based UI, koleksi, dan upload FormData.
import { API_BASE_URL } from './config.js';

const TOKEN_KEY = 'flipplay_jwt_token';

const state = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: null,
  activeView: 'catalog',
  catalog: [],
  collection: [],
  studioMedia: [],
  activeDetailId: null,
};

// Escape teks dari API sebelum dirender agar aman dari celah XSS.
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

function showToast(message, type = 'info') {
  const toast = getEl('globalToast');
  const badge = getEl('toastBadge');
  const text = getEl('toastMessage');

  badge.textContent = type === 'error' ? 'Error' : type === 'success' ? 'Berhasil' : 'Info';
  badge.style.borderColor =
    type === 'error' ? 'rgba(239, 68, 68, 0.6)' : type === 'success' ? 'rgba(16, 185, 129, 0.6)' : 'rgba(255,255,255,0.22)';
  text.textContent = message;
  toast.classList.remove('hidden');
}

function hideToast() {
  getEl('globalToast').classList.add('hidden');
}

// Pembungkus fetch terpusat yang otomatis melampirkan Bearer Token jika tersedia.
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

  const payload = await response.json().catch(() => ({}));

  // Jika token ditolak 401 saat mengakses protected route, bersihkan sesi lokal.
  if (response.status === 401 && state.token && path !== '/login') {
    clearSession();
    syncAuthUi();
  }

  return { ok: response.ok, status: response.status, payload };
}

function saveToken(token) {
  state.token = token;
  localStorage.setItem(TOKEN_KEY, token);
}

function clearSession() {
  state.token = '';
  state.user = null;
  state.collection = [];
  state.studioMedia = [];
  localStorage.removeItem(TOKEN_KEY);
}

function switchView(viewName) {
  // Cegah tampilan Creator Studio dibuka oleh user non-creator atau tamu.
  if (viewName === 'studio' && state.user?.role !== 'creator') {
    showToast('Akses Creator Studio hanya tersedia untuk pengguna dengan role creator.', 'error');
    viewName = 'catalog';
  }
  if (viewName === 'collection' && !state.user) {
    openAuthModal('login');
    return;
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

  if (viewName === 'vibe' && vibeState.items.length === 0) {
    loadVibeGrid({ reset: true });
  } else if (viewName === 'collection') {
    loadCollection();
  } else if (viewName === 'studio') {
    loadStudioMedia();
  }
}

function syncAuthUi() {
  const isLoggedIn = Boolean(state.user);
  const isCreator = state.user?.role === 'creator';

  getEl('guestActions').classList.toggle('hidden', isLoggedIn);
  getEl('userActions').classList.toggle('hidden', !isLoggedIn);
  getEl('userActions').classList.toggle('flex', isLoggedIn);

  getEl('mobileGuestActions').classList.toggle('hidden', isLoggedIn);
  getEl('mobileUserActions').classList.toggle('hidden', !isLoggedIn);

  // Tampilkan menu Koleksi untuk semua user login, dan Creator Studio khusus role creator.
  getEl('navCollectionBtn').classList.toggle('hidden', !isLoggedIn);
  getEl('mobileCollectionBtn').classList.toggle('hidden', !isLoggedIn);
  getEl('navStudioBtn').classList.toggle('hidden', !isCreator);
  getEl('mobileStudioBtn').classList.toggle('hidden', !isCreator);

  if (isLoggedIn) {
    const roleLabel = isCreator ? 'Role: Creator' : 'Role: User';
    getEl('userNameLabel').textContent = state.user.name;
    getEl('userRoleLabel').textContent = roleLabel;
    getEl('mobileUserName').textContent = state.user.name;
    getEl('mobileUserRole').textContent = roleLabel;
  } else if (state.activeView !== 'catalog') {
    switchView('catalog');
  }
}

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
    } else {
      clearSession();
    }
  } catch {
    clearSession();
  }

  syncAuthUi();
}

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
}

function clearFieldErrors(prefix, fields) {
  fields.forEach((field) => {
    const el = getEl(`${prefix}${field}`);
    if (el) el.textContent = '';
  });
}

function renderValidationErrors(errors, prefix) {
  if (!errors || typeof errors !== 'object') return;
  Object.entries(errors).forEach(([field, messages]) => {
    const el = getEl(`${prefix}${field}`);
    if (el && Array.isArray(messages) && messages.length > 0) {
      el.textContent = messages[0];
    }
  });
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  const errorBox = getEl('loginErrorBox');
  const submitBtn = getEl('loginSubmitBtn');
  const spinner = getEl('loginSpinner');
  const submitText = getEl('loginSubmitText');

  errorBox.classList.add('hidden');
  submitBtn.disabled = true;
  spinner.classList.remove('hidden');
  submitText.textContent = 'Memproses...';

  const formData = new FormData(event.target);

  try {
    const { ok, payload } = await apiFetch('/login', {
      method: 'POST',
      body: JSON.stringify({
        email: formData.get('email'),
        password: formData.get('password'),
      }),
    });

    if (!ok) {
      errorBox.textContent = payload.message || 'Login gagal. Periksa kembali email dan password Anda.';
      errorBox.classList.remove('hidden');
      return;
    }

    saveToken(payload.token);
    state.user = payload.user;
    syncAuthUi();
    event.target.reset();
    closeAuthModal();
    showToast(`Selamat datang, ${state.user.name} (${state.user.role}).`, 'success');
    await loadCatalog();
  } catch {
    errorBox.textContent = 'Tidak dapat terhubung ke server API. Pastikan backend Laravel berjalan.';
    errorBox.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    spinner.classList.add('hidden');
    submitText.textContent = 'Masuk Sekarang';
  }
}

async function handleRegisterSubmit(event) {
  event.preventDefault();
  const errorBox = getEl('registerErrorBox');
  const submitBtn = getEl('registerSubmitBtn');
  const spinner = getEl('registerSpinner');
  const submitText = getEl('registerSubmitText');
  const fields = ['name', 'username', 'email', 'password', 'role'];

  errorBox.classList.add('hidden');
  clearFieldErrors('reg-error-', fields);

  submitBtn.disabled = true;
  spinner.classList.remove('hidden');
  submitText.textContent = 'Mendaftarkan...';

  const formData = new FormData(event.target);

  try {
    const { ok, status, payload } = await apiFetch('/register', {
      method: 'POST',
      body: JSON.stringify({
        name: formData.get('name'),
        username: formData.get('username'),
        email: formData.get('email'),
        password: formData.get('password'),
        role: formData.get('role'),
      }),
    });

    if (status === 422) {
      renderValidationErrors(payload.errors, 'reg-error-');
      errorBox.textContent = payload.message || 'Periksa kembali data pendaftaran Anda.';
      errorBox.classList.remove('hidden');
      return;
    }

    if (!ok) {
      errorBox.textContent = payload.message || 'Pendaftaran gagal.';
      errorBox.classList.remove('hidden');
      return;
    }

    const registeredEmail = formData.get('email');
    event.target.reset();
    setAuthMode('login');
    getEl('loginEmail').value = String(registeredEmail || '');
    showToast('Registrasi berhasil. Silakan masuk menggunakan akun yang baru dibuat.', 'success');
  } catch {
    errorBox.textContent = 'Tidak dapat terhubung ke server API.';
    errorBox.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    spinner.classList.add('hidden');
    submitText.textContent = 'Buat Akun';
  }
}

async function handleLogout() {
  try {
    if (state.token) {
      await apiFetch('/logout', { method: 'POST' });
    }
  } catch {
    // Tetap bersihkan token lokal walaupun server tidak merespons.
  } finally {
    clearSession();
    syncAuthUi();
    switchView('catalog');
    showToast('Anda telah keluar. Token JWT dihapus dan dinonaktifkan.', 'info');
  }
}

function buildCoverMarkup(item) {
  if (item.cover_url) {
    return `<img src="${escapeHtml(item.cover_url)}" alt="Cover ${escapeHtml(item.title)}" class="w-full h-48 object-cover bg-[#101318]">`;
  }

  return `
    <div class="w-full h-48 bg-[#101318] border-b border-white/10 flex flex-col items-center justify-center p-4 text-center">
      <span class="line-badge mb-2">${escapeHtml(item.type)}</span>
      <span class="text-sm font-semibold text-[#9CA3AF]">Belum ada gambar cover</span>
    </div>
  `;
}

function renderCatalogCards() {
  const grid = getEl('catalogGrid');
  const empty = getEl('catalogEmpty');

  if (state.catalog.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  grid.innerHTML = state.catalog
    .map(
      (item) => `
      <article class="media-card">
        ${buildCoverMarkup(item)}
        <div class="p-5 flex-1 flex flex-col justify-between gap-4">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="line-badge">${escapeHtml(item.type)}</span>
              <span class="text-xs text-[#9CA3AF]">${escapeHtml(item.format_detail || '')}</span>
            </div>
            <h3 class="text-lg font-bold text-[#F4F5F7] leading-snug">${escapeHtml(item.title)}</h3>
            <p class="text-xs text-[#9CA3AF]">${escapeHtml(item.creator)} &bull; ${escapeHtml(item.genre)}</p>
            <p class="text-sm text-[#D1D5DB] clamp-2">${escapeHtml(item.synopsis || 'Belum ada ringkasan.')}</p>
          </div>
          <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <span class="text-xs text-[#9CA3AF]">${escapeHtml(item.status)}</span>
            <button type="button" data-detail-id="${item.id}" class="btn-secondary min-h-[44px] px-4 text-sm">
              Lihat Detail
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
    btn.addEventListener('click', () => openDetailModal(Number(btn.dataset.detailId)));
  });
}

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
  const params = new URLSearchParams();
  if (title) params.set('title', title);
  if (type) params.set('type', type);
  const query = params.toString() ? `?${params.toString()}` : '';

  try {
    const { ok, payload } = await apiFetch(`/media${query}`);
    if (!ok) {
      throw new Error(payload.message || 'Gagal memuat katalog media.');
    }

    state.catalog = Array.isArray(payload.data) ? payload.data : [];
    const total = payload.meta?.total ?? state.catalog.length;
    getEl('catalogCountText').textContent = `${total} judul`;
    renderCatalogCards();
  } catch (err) {
    getEl('catalogErrorText').textContent = err.message || 'Gagal mengambil data katalog dari server API.';
    errorBox.classList.remove('hidden');
    getEl('catalogCountText').textContent = '0 judul';
  } finally {
    loading.classList.add('hidden');
  }
}

async function openDetailModal(mediaId) {
  state.activeDetailId = mediaId;
  getEl('detailModal').classList.remove('hidden');
  getEl('detailLoading').classList.remove('hidden');
  getEl('detailBody').classList.add('hidden');
  getEl('detailActionError').classList.add('hidden');

  try {
    const { ok, payload } = await apiFetch(`/media/${mediaId}`);
    if (!ok || !payload.data) {
      throw new Error(payload.message || 'Detail media tidak ditemukan.');
    }

    const item = payload.data;
    getEl('detailTypeBadge').textContent = item.type;
    getEl('detailTitle').textContent = item.title;
    getEl('detailMeta').textContent = `${item.creator} | ${item.genre} | ${item.release_year || '-'}`;
    getEl('detailSynopsis').textContent = item.synopsis || 'Belum ada sinopsis.';
    getEl('detailFormat').textContent = item.format_detail || '-';
    getEl('detailStatus').textContent = item.status;
    getEl('detailCollectors').textContent = `${item.collectors_count ?? 0} pengguna`;

    const coverWrap = getEl('detailCoverWrap');
    const openLink = getEl('detailOpenCoverLink');
    if (item.cover_url) {
      getEl('detailCoverImg').src = item.cover_url;
      openLink.href = item.cover_url;
      coverWrap.classList.remove('hidden');
      openLink.classList.remove('hidden');
    } else {
      coverWrap.classList.add('hidden');
      openLink.classList.add('hidden');
    }

    getEl('detailCollectText').textContent = state.user ? 'Simpan ke Koleksi' : 'Masuk untuk Simpan';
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

async function handleSaveToCollection() {
  if (!state.user) {
    closeDetailModal();
    openAuthModal('login');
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
      body: JSON.stringify({ media_id: state.activeDetailId }),
    });

    if (!ok) {
      errorBox.textContent =
        status === 409 ? 'Media ini sudah tersimpan di koleksi pribadi Anda.' : payload.message || 'Gagal menyimpan ke koleksi.';
      errorBox.classList.remove('hidden');
      return;
    }

    showToast('Media berhasil disimpan ke koleksi pribadi Anda.', 'success');
    await openDetailModal(state.activeDetailId);
  } catch {
    errorBox.textContent = 'Koneksi ke server gagal saat menyimpan koleksi.';
    errorBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
  }
}

async function loadCollection() {
  const loading = getEl('collectionLoading');
  const errorBox = getEl('collectionError');
  const empty = getEl('collectionEmpty');
  const grid = getEl('collectionGrid');

  loading.classList.remove('hidden');
  errorBox.classList.add('hidden');
  empty.classList.add('hidden');
  grid.innerHTML = '';

  try {
    const { ok, payload } = await apiFetch('/my-collection');
    if (!ok) {
      throw new Error(payload.message || 'Gagal memuat koleksi pribadi.');
    }

    state.collection = Array.isArray(payload.data) ? payload.data : [];

    if (state.collection.length === 0) {
      empty.classList.remove('hidden');
      return;
    }

    grid.innerHTML = state.collection
      .map(
        (item) => `
        <article class="media-card">
          ${buildCoverMarkup(item)}
          <div class="p-5 flex-1 flex flex-col justify-between gap-4">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="line-badge">${escapeHtml(item.type)}</span>
                <span class="text-xs text-[#9CA3AF]">${escapeHtml(item.format_detail || '')}</span>
              </div>
              <h3 class="text-lg font-bold text-[#F4F5F7]">${escapeHtml(item.title)}</h3>
              <p class="text-xs text-[#9CA3AF]">${escapeHtml(item.creator)}</p>
            </div>
            <div class="flex items-center gap-2 pt-2 border-t border-white/10">
              <button type="button" data-col-detail="${item.id}" class="btn-secondary flex-1">Detail</button>
              <button type="button" data-col-remove="${item.id}" class="btn-danger">Hapus</button>
            </div>
          </div>
        </article>
      `
      )
      .join('');

    grid.querySelectorAll('[data-col-detail]').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(Number(btn.dataset.colDetail)));
    });
    grid.querySelectorAll('[data-col-remove]').forEach((btn) => {
      btn.addEventListener('click', () => removeFromCollection(Number(btn.dataset.colRemove)));
    });
  } catch (err) {
    getEl('collectionErrorText').textContent = err.message;
    errorBox.classList.remove('hidden');
  } finally {
    loading.classList.add('hidden');
  }
}

async function removeFromCollection(mediaId) {
  try {
    const { ok, payload } = await apiFetch(`/my-collection/${mediaId}`, {
      method: 'DELETE',
    });

    if (!ok) {
      showToast(payload.message || 'Gagal menghapus media dari koleksi.', 'error');
      return;
    }

    showToast('Media dihapus dari koleksi pribadi Anda.', 'info');
    await loadCollection();
  } catch {
    showToast('Gagal menghubungi server saat menghapus koleksi.', 'error');
  }
}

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
      throw new Error(payload.message || 'Gagal memuat konten Creator Studio.');
    }

    state.studioMedia = Array.isArray(payload.data) ? payload.data : [];

    if (state.studioMedia.length === 0) {
      empty.classList.remove('hidden');
      return;
    }

    list.innerHTML = state.studioMedia
      .map(
        (item) => `
        <article class="surface-panel p-4 flex flex-col sm:flex-row gap-4">
          <div class="w-full sm:w-32 h-32 rounded-xl overflow-hidden bg-[#101318] border border-white/10 shrink-0">
            ${
              item.cover_url
                ? `<img src="${escapeHtml(item.cover_url)}" alt="Cover ${escapeHtml(item.title)}" class="w-full h-full object-cover">`
                : `<div class="w-full h-full flex items-center justify-center text-xs text-[#9CA3AF]">Tanpa Cover</div>`
            }
          </div>
          <div class="flex-1 flex flex-col justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="line-badge">${escapeHtml(item.type)}</span>
                <span class="text-xs text-[#9CA3AF]">${escapeHtml(item.format_detail || '')}</span>
                <span class="text-xs text-[#9CA3AF]">&bull; ${escapeHtml(item.status)}</span>
              </div>
              <h4 class="text-lg font-bold text-[#F4F5F7]">${escapeHtml(item.title)}</h4>
              <p class="text-xs text-[#9CA3AF]">${escapeHtml(item.creator)} &bull; ${escapeHtml(item.genre)}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" data-studio-edit="${item.id}" class="btn-secondary min-h-[44px]">Edit</button>
              <button type="button" data-studio-delete="${item.id}" class="btn-danger min-h-[44px]">Hapus</button>
              ${
                item.cover_url
                  ? `<a href="${escapeHtml(item.cover_url)}" target="_blank" rel="noopener noreferrer" class="btn-secondary min-h-[44px]">Lihat Gambar</a>`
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

  // Gunakan FormData agar file gambar cover terkirim sebagai multipart/form-data.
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
      errorBox.textContent = payload.message || 'Validasi gagal. Periksa kembali kolom yang bertanda merah.';
      errorBox.classList.remove('hidden');
      return;
    }

    if (!ok) {
      errorBox.textContent = payload.message || 'Gagal menyimpan konten ke Creator Studio.';
      errorBox.classList.remove('hidden');
      return;
    }

    resetStudioForm();
    showToast(isEdit ? 'Konten berhasil diperbarui.' : 'Konten baru dan gambar cover berhasil diunggah.', 'success');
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

async function deleteStudioMedia(mediaId) {
  try {
    const { ok, payload } = await apiFetch(`/creator/media/${mediaId}`, {
      method: 'DELETE',
    });

    if (!ok) {
      showToast(payload.message || 'Gagal menghapus konten.', 'error');
      return;
    }

    showToast('Konten media berhasil dihapus dari Creator Studio dan katalog.', 'info');
    await Promise.all([loadStudioMedia(), loadCatalog()]);
  } catch {
    showToast('Koneksi gagal saat menghapus konten.', 'error');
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

  getEl('openLoginBtn').addEventListener('click', () => openAuthModal('login'));
  getEl('openRegisterBtn').addEventListener('click', () => openAuthModal('register'));
  getEl('mobileLoginBtn').addEventListener('click', () => openAuthModal('login'));
  getEl('mobileRegisterBtn').addEventListener('click', () => openAuthModal('register'));
  getEl('closeAuthModalBtn').addEventListener('click', closeAuthModal);
  getEl('tabLoginBtn').addEventListener('click', () => setAuthMode('login'));
  getEl('tabRegisterBtn').addEventListener('click', () => setAuthMode('register'));

  getEl('loginForm').addEventListener('submit', handleLoginSubmit);
  getEl('registerForm').addEventListener('submit', handleRegisterSubmit);
  getEl('logoutBtn').addEventListener('click', handleLogout);
  getEl('mobileLogoutBtn').addEventListener('click', handleLogout);

  getEl('filterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadCatalog();
  });
  getEl('resetFilterBtn').addEventListener('click', () => {
    getEl('searchTitleInput').value = '';
    getEl('filterTypeSelect').value = '';
    loadCatalog();
  });
  getEl('retryCatalogBtn').addEventListener('click', loadCatalog);

  getEl('closeDetailModalBtn').addEventListener('click', closeDetailModal);
  getEl('detailCollectBtn').addEventListener('click', handleSaveToCollection);
  getEl('refreshCollectionBtn').addEventListener('click', loadCollection);
  getEl('goToCatalogFromCollection').addEventListener('click', () => switchView('catalog'));

  getEl('studioForm').addEventListener('submit', handleStudioSubmit);
  getEl('resetStudioFormBtn').addEventListener('click', resetStudioForm);
  getEl('studioCancelEditBtn').addEventListener('click', resetStudioForm);
  getEl('retryStudioBtn').addEventListener('click', loadStudioMedia);
  getEl('closeToastBtn').addEventListener('click', hideToast);

  // Tampilkan preview gambar sebelum dikirim ke API.
  getEl('studioCover').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      getEl('coverPreviewWrap').classList.add('hidden');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    getEl('coverPreviewImg').src = previewUrl;
    getEl('coverPreviewWrap').classList.remove('hidden');
  });

  // Tutup modal dengan tombol Escape agar ramah keyboard.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
      closeDetailModal();
    }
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
}

const KITSU_ANIME_URL = 'https://kitsu.io/api/edge/anime';
const vibeState = {
  items: [],
  nextUrl: null,
  search: '',
  genre: 'all',
};

function normalizeKitsuItem(item, included = []) {
  const attrs = item.attributes || {};
  const genreIds = item.relationships?.genres?.data?.map((g) => g.id) || [];
  const genres = included
    .filter((r) => r.type === 'genres' && genreIds.includes(r.id))
    .map((r) => r.attributes?.name)
    .filter(Boolean);
  const titles = attrs.titles || {};
  const score = attrs.averageRating ? (Number(attrs.averageRating) / 10).toFixed(1) : null;

  return {
    id: item.id,
    title: titles.en || titles.en_jp || titles.ja_jp || 'Tanpa Judul',
    episodes: attrs.episodeCount ? `${attrs.episodeCount} Episode` : 'Ongoing',
    score,
    genres,
    synopsis: attrs.synopsis || 'Belum ada sinopsis.',
    poster: attrs.posterImage?.large || attrs.posterImage?.original || attrs.posterImage?.medium || '',
  };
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
      <article class="media-card">
        ${
          item.poster
            ? `<img src="${escapeHtml(item.poster)}" alt="Poster ${escapeHtml(item.title)}" class="w-full h-56 object-cover bg-[#101318]">`
            : `<div class="w-full h-56 bg-[#101318] flex items-center justify-center text-xs text-[#9CA3AF]">Tanpa Poster</div>`
        }
        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="line-badge">${escapeHtml(item.episodes)}</span>
              ${item.score ? `<span class="text-xs font-semibold text-[#F4F5F7]">Skor ${escapeHtml(item.score)}</span>` : ''}
            </div>
            <h3 class="text-base font-bold text-[#F4F5F7] leading-snug">${escapeHtml(item.title)}</h3>
            <p class="text-xs text-[#9CA3AF]">${escapeHtml(item.genres.slice(0, 3).join(', ') || 'Anime')}</p>
            <p class="text-xs text-[#D1D5DB] clamp-2">${escapeHtml(item.synopsis)}</p>
          </div>
        </div>
      </article>
    `
    )
    .join('');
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
      u.searchParams.set('page[limit]', '12');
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
    getEl('vibeErrorText').textContent = err.message || 'Gagal memuat data dari Kitsu API.';
    errorBox.classList.remove('hidden');
  } finally {
    loading.classList.add('hidden');
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = 'Muat Lebih Banyak';
  }
}

async function init() {
  bindEvents();
  await Promise.all([fetchCurrentUser(), loadCatalog()]);
}

init();
