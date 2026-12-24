// Konfigurasi terpusat Base URL API FlipPlay: otomatis lokal di localhost dan memakai URL Wasmer saat live di Vercel.
const LOCAL_API_BASE_URL = 'http://127.0.0.1:8000/api';
// Ubah URL di bawah ini sesuai alamat publik backend Wasmer Anda setelah deploy selesai.
const PRODUCTION_API_BASE_URL = 'https://flipplay-api.wasmer.app/api';

const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);

window.__FLIPPLAY_ENV__ = window.__FLIPPLAY_ENV__ || {
  API_BASE_URL: isLocalHost ? LOCAL_API_BASE_URL : PRODUCTION_API_BASE_URL,
};

export const API_BASE_URL = String(window.__FLIPPLAY_ENV__.API_BASE_URL).replace(/\/+$/, '');
