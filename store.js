/**
 * Nexus Studio — Shared Storefront & Admin Data Engine (store.js)
 * Syncs with MongoDB via Express API (/api/*) when served by server.js.
 * Contains zero client-side passwords or secrets.
 */
(function (global) {
  'use strict';

  const TOKEN_KEY = 'nexus_studio_admin_token';
  const FALLBACK_STORAGE_KEY = 'nexus_studio_offline_cache_v1';

  const EMPTY_STATE = {
    settings: {
      storeName: 'Nexus Studio',
      tagline: 'AI Videos, Web Development & Digital Content',
      currency: 'USD',
      currencySymbol: '$',
      supportEmail: 'hello@nexus-studio.com',
      whatsappNumber: '+15550199283',
      checkoutMode: 'hybrid',
      stripeLink: '',
      paypalLink: '',
      taxRate: 0
    },
    products: [],
    orders: [],
    inquiries: [],
    promos: []
  };

  let state = JSON.parse(JSON.stringify(EMPTY_STATE));
  let apiAvailable = false;
  let dbConnected = false;

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(token) {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  }

  async function apiRequest(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(path, Object.assign({}, options, { headers }));
    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      data = {};
    }
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function saveOfflineCache() {
    try {
      localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function loadOfflineCache() {
    try {
      const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = Object.assign({}, EMPTY_STATE, parsed);
      }
    } catch (_) {}
  }

  const NexusStore = {
    isApiAvailable: function () {
      return apiAvailable;
    },

    isDbConnected: function () {
      return dbConnected;
    },

    initStore: async function () {
      if (!location.protocol.startsWith('http')) {
        loadOfflineCache();
        return state;
      }
      try {
        const [health, storeData] = await Promise.all([
          apiRequest('/api/health'),
          apiRequest('/api/store')
        ]);
        apiAvailable = true;
        dbConnected = !!health.dbConnected;
        state.products = Array.isArray(storeData.products) ? storeData.products : [];
        state.settings = Object.assign({}, EMPTY_STATE.settings, storeData.settings || {});
        saveOfflineCache();
      } catch (err) {
        console.warn('MongoDB API unavailable, using cached state:', err.message);
        apiAvailable = false;
        dbConnected = false;
        loadOfflineCache();
      }
      return state;
    },

    initAdmin: async function () {
      if (!location.protocol.startsWith('http')) {
        apiAvailable = false;
        dbConnected = false;
        return false;
      }
      try {
        const health = await apiRequest('/api/health');
        apiAvailable = true;
        dbConnected = !!health.dbConnected;
      } catch (_) {
        apiAvailable = false;
        dbConnected = false;
        return false;
      }

      if (!getToken()) return false;
      try {
        await apiRequest('/api/admin/verify');
        await this.refreshAdminDB();
        return true;
      } catch (_) {
        setToken('');
        return false;
      }
    },

    refreshAdminDB: async function () {
      const db = await apiRequest('/api/admin/db');
      state = {
        settings: Object.assign({}, EMPTY_STATE.settings, db.settings || {}),
        products: Array.isArray(db.products) ? db.products : [],
        orders: Array.isArray(db.orders) ? db.orders : [],
        inquiries: Array.isArray(db.inquiries) ? db.inquiries : [],
        promos: Array.isArray(db.promos) ? db.promos : []
      };
      saveOfflineCache();
      return state;
    },

    // --- Auth ---
    isAdminAuthenticated: function () {
      return !!getToken();
    },

    loginAdmin: async function (passcode) {
      const res = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ passcode })
      });
      if (res.ok && res.token) {
        apiAvailable = true;
        dbConnected = true;
        setToken(res.token);
        await this.refreshAdminDB();
        return true;
      }
      return false;
    },

    logoutAdmin: function () {
      setToken('');
    },

    changePasscode: async function (newPasscode) {
      await apiRequest('/api/admin/change-passcode', {
        method: 'POST',
        body: JSON.stringify({ newPasscode })
      });
    },

    // --- Synchronous Cache Getters ---
    getDB: function () {
      return state;
    },

    getSettings: function () {
      return state.settings;
    },

    formatPrice: function (amount) {
      const s = state.settings || EMPTY_STATE.settings;
      const num = Number(amount) || 0;
      const formatted = num % 1 === 0 ? num.toFixed(0) : num.toFixed(2);
      return `${s.currencySymbol || '$'}${formatted}`;
    },

    getProducts: function (onlyActive) {
      return onlyActive ? state.products.filter(p => p.active) : state.products;
    },

    getProductById: function (id) {
      return state.products.find(p => p.id === id) || null;
    },

    getOrders: function () {
      return state.orders;
    },

    getInquiries: function () {
      return state.inquiries;
    },

    getPromos: function () {
      return state.promos;
    },

    // --- Async MongoDB Mutations ---
    upsertProduct: async function (productData) {
      if (productData.id) {
        const res = await apiRequest(`/api/admin/products/${encodeURIComponent(productData.id)}`, {
          method: 'PUT',
          body: JSON.stringify(productData)
        });
        await this.refreshAdminDB();
        return res.product;
      }
      const res = await apiRequest('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(productData)
      });
      await this.refreshAdminDB();
      return res.product;
    },

    deleteProduct: async function (id) {
      await apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await this.refreshAdminDB();
    },

    validatePromo: async function (code, subtotal) {
      return apiRequest('/api/promos/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal })
      });
    },

    upsertPromo: async function (promoData) {
      if (promoData.id) {
        const res = await apiRequest(`/api/admin/promos/${encodeURIComponent(promoData.id)}`, {
          method: 'PUT',
          body: JSON.stringify(promoData)
        });
        await this.refreshAdminDB();
        return res.promo;
      }
      const res = await apiRequest('/api/admin/promos', {
        method: 'POST',
        body: JSON.stringify(promoData)
      });
      await this.refreshAdminDB();
      return res.promo;
    },

    deletePromo: async function (id) {
      await apiRequest(`/api/admin/promos/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await this.refreshAdminDB();
    },

    createOrder: async function (orderInput, isAdminManual) {
      if (isAdminManual) {
        const res = await apiRequest('/api/admin/orders', {
          method: 'POST',
          body: JSON.stringify(orderInput)
        });
        await this.refreshAdminDB();
        return res;
      }
      return apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify(orderInput)
      });
    },

    updateOrder: async function (id, patch) {
      const res = await apiRequest(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      await this.refreshAdminDB();
      return res.order;
    },

    deleteOrder: async function (id) {
      await apiRequest(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await this.refreshAdminDB();
    },

    createInquiry: async function (inqInput) {
      return apiRequest('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify(inqInput)
      });
    },

    updateInquiry: async function (id, patch) {
      const res = await apiRequest(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      await this.refreshAdminDB();
      return res.inquiry;
    },

    deleteInquiry: async function (id) {
      await apiRequest(`/api/admin/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await this.refreshAdminDB();
    },

    updateSettings: async function (patch) {
      const res = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(patch)
      });
      await this.refreshAdminDB();
      return res.settings;
    },

    exportJSON: function () {
      return JSON.stringify(state, null, 2);
    },

    importJSON: async function (jsonString) {
      const parsed = JSON.parse(jsonString);
      await apiRequest('/api/admin/import', {
        method: 'POST',
        body: JSON.stringify(parsed)
      });
      await this.refreshAdminDB();
    },

    resetDemoData: async function () {
      await apiRequest('/api/admin/reset', { method: 'POST' });
      await this.refreshAdminDB();
    }
  };

  global.NexusStore = NexusStore;
})(window);
