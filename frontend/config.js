// Konfigurasi terpusat Base URL API FlipPlay agar mudah diubah antara local dan production.
window.__FLIPPLAY_ENV__ = window.__FLIPPLAY_ENV__ || {
  API_BASE_URL: 'http://127.0.0.1:8000/api',
};

export const API_BASE_URL = window.__FLIPPLAY_ENV__.API_BASE_URL;
