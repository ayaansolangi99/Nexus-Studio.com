/**
 * Nexus Studio — Shared Storefront & Admin Data Engine (store.js)
 * Persists catalog products, orders, inquiries, promo codes, and settings in localStorage
 * so changes in admin.html reflect live in index.html.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'nexus_studio_db_v1';
  const SESSION_KEY = 'nexus_studio_admin_session';

  const DEFAULT_DATA = {
    settings: {
      storeName: 'Nexus Studio',
      tagline: 'AI Videos, Web Development & Digital Content',
      currency: 'USD',
      currencySymbol: '$',
      supportEmail: 'hello@nexus-studio.com',
      whatsappNumber: '+15550199283',
      checkoutMode: 'hybrid', // 'instant_demo' | 'payment_link' | 'hybrid'
      stripeLink: '',
      paypalLink: '',
      adminPasscode: '121472',
      taxRate: 0
    },
    products: [
      {
        id: 'prod_ai_pack_10',
        title: '4K AI Commercials & Avatar Prompt Vault',
        category: 'ai-assets',
        categoryLabel: 'AI Assets',
        price: 39,
        compareAtPrice: 69,
        badge: 'Best Seller',
        accent: 'sky',
        icon: 'bot',
        format: 'ZIP • Prompts + 4K B-Roll',
        fileSize: '1.8 GB',
        license: 'Commercial License',
        downloadUrl: 'https://nexus-studio.com/downloads/ai-commercial-vault-v2.zip',
        paymentUrl: '',
        description: '120+ battle-tested generative video prompts, custom AI spokesperson workflows, and 25 loopable 4K background plates for instant ad creation.',
        features: [
          '120+ Midjourney, Runway & Kling Prompt Templates',
          '25 Loopable 4K 60fps Generative B-Roll Clips',
          'Lip-Sync & Neural Voiceover Workflow Guide',
          'Full Commercial Client Usage Rights'
        ],
        salesCount: 48,
        active: true,
        createdAt: '2026-11-10T10:00:00.000Z'
      },
      {
        id: 'prod_lut_bundle',
        title: 'Nexus ACES Cinema LUTs & Kinetic Captions',
        category: 'video-assets',
        categoryLabel: 'Video Assets',
        price: 29,
        compareAtPrice: 49,
        badge: 'New',
        accent: 'purple',
        icon: 'film',
        format: 'PRPROJ / MOGRT / .CUBE',
        fileSize: '640 MB',
        license: 'Commercial License',
        downloadUrl: 'https://nexus-studio.com/downloads/nexus-cinema-luts-captions.zip',
        paymentUrl: '',
        description: 'Our exact in-house Premiere Pro & DaVinci Resolve color grading LUTs, retention sound effects, and 30+ kinetic word-by-word subtitle presets.',
        features: [
          '18 ACES / Rec.709 Cinematic .CUBE LUTs',
          '32 Drag-and-Drop Kinetic Caption .MOGRT Files',
          '85 Whoosh, Riser & Foley SFX WAVs (24-bit)',
          'Works in Premiere Pro, After Effects & DaVinci'
        ],
        salesCount: 64,
        active: true,
        createdAt: '2026-11-12T14:30:00.000Z'
      },
      {
        id: 'prod_web_kit',
        title: 'Obsidian Glassmorphism SaaS Landing Kit',
        category: 'web-templates',
        categoryLabel: 'Web Templates',
        price: 49,
        compareAtPrice: 89,
        badge: 'Popular',
        accent: 'indigo',
        icon: 'code-2',
        format: 'HTML / Tailwind / Next.js',
        fileSize: '42 MB',
        license: 'Agency License',
        downloadUrl: 'https://nexus-studio.com/downloads/obsidian-saas-kit.zip',
        paymentUrl: '',
        description: 'Production-ready dark glassmorphic landing page & storefront kit engineered for 100/100 Lighthouse performance and sub-second LCP.',
        features: [
          '12 Responsive Sections + Interactive Modals',
          'Built-in Slide-Over Cart & Lead Capture',
          'Tailwind CSS + Zero-Bloat Vanilla JS & Next.js',
          'Unlimited Client Projects (Agency License)'
        ],
        salesCount: 31,
        active: true,
        createdAt: '2026-11-15T09:15:00.000Z'
      },
      {
        id: 'prod_doc_pack',
        title: '3D Map & Documentary Motion Graphics Pack',
        category: 'video-assets',
        categoryLabel: 'Video Assets',
        price: 55,
        compareAtPrice: 79,
        badge: 'Pro',
        accent: 'purple',
        icon: 'clapperboard',
        format: 'AEP / MOGRT • 4K',
        fileSize: '2.4 GB',
        license: 'Commercial License',
        downloadUrl: 'https://nexus-studio.com/downloads/doc-motion-pack.zip',
        paymentUrl: '',
        description: 'High-retention YouTube documentary toolkit featuring animated 3D map pins, newspaper callouts, timeline sliders, and dark UI overlays.',
        features: [
          '20 Customizable 3D Map & Route Animations',
          '15 Newspaper & Article Highlight Callouts',
          '4K ProRes 4444 Alpha Channel Overlays',
          'Step-by-Step Video Tutorial Included'
        ],
        salesCount: 22,
        active: true,
        createdAt: '2026-11-18T16:45:00.000Z'
      },
      {
        id: 'prod_ai_service_7',
        title: '7 Custom AI Commercial Videos (Done-For-You)',
        category: 'services',
        categoryLabel: 'Studio Package',
        price: 50,
        compareAtPrice: 75,
        badge: 'Starter',
        accent: 'sky',
        icon: 'sparkles',
        format: '4K MP4 • 48h Delivery',
        fileSize: 'Custom Delivery',
        license: 'Full IP Rights',
        downloadUrl: 'https://nexus-studio.com/portal/onboarding',
        paymentUrl: '',
        description: 'Done-for-you bundle of 7 commercial-grade 4K AI videos with custom avatars, neural voiceovers, and cinematic b-roll.',
        features: [
          '7 Finished 4K 60fps AI Commercials',
          'Custom Brand Avatar & Multi-Language Option',
          'Full Commercial Usage & IP Ownership',
          '24-48 Hour Turnaround'
        ],
        salesCount: 19,
        active: true,
        createdAt: '2026-11-20T11:00:00.000Z'
      },
      {
        id: 'prod_web_service_99',
        title: 'Complete Professional Website Build',
        category: 'services',
        categoryLabel: 'Studio Package',
        price: 99,
        compareAtPrice: 199,
        badge: 'Best Value',
        accent: 'indigo',
        icon: 'layout',
        format: 'Custom Source Code',
        fileSize: '3-5 Day Delivery',
        license: '100% Ownership',
        downloadUrl: 'https://nexus-studio.com/portal/web-kickoff',
        paymentUrl: '',
        description: 'End-to-end bespoke website design & development with mobile-first glassmorphic UI, SEO setup, and contact/store integration.',
        features: [
          'Custom UI/UX & Mobile-First Responsive Build',
          '100/100 Lighthouse Speed Optimization',
          'Integrated Contact & Checkout Flows',
          'Full Source Code & Deployment Support'
        ],
        salesCount: 14,
        active: true,
        createdAt: '2026-11-22T08:00:00.000Z'
      }
    ],
    orders: [
      {
        id: 'ORD-2601',
        customerName: 'Elena Vance',
        customerEmail: 'elena@lumina.co',
        items: [
          { productId: 'prod_ai_pack_10', title: '4K AI Commercials & Avatar Prompt Vault', price: 39, qty: 1 },
          { productId: 'prod_lut_bundle', title: 'Nexus ACES Cinema LUTs & Kinetic Captions', price: 29, qty: 1 }
        ],
        promoCode: 'NEXUS10',
        discountAmount: 6.80,
        total: 61.20,
        status: 'delivered',
        paymentMethod: 'Card (Instant)',
        notes: 'Auto-delivered download links.',
        createdAt: '2026-11-24T13:20:00.000Z'
      },
      {
        id: 'ORD-2602',
        customerName: 'Marcus Chen',
        customerEmail: 'marcus@apexfintech.io',
        items: [
          { productId: 'prod_web_kit', title: 'Obsidian Glassmorphism SaaS Landing Kit', price: 49, qty: 1 }
        ],
        promoCode: '',
        discountAmount: 0,
        total: 49.00,
        status: 'paid',
        paymentMethod: 'Stripe Link',
        notes: 'Awaiting agency invoice PDF.',
        createdAt: '2026-11-26T09:45:00.000Z'
      },
      {
        id: 'ORD-2603',
        customerName: 'Sofia Rodriguez',
        customerEmail: 'sofia@velvetmedia.tv',
        items: [
          { productId: 'prod_doc_pack', title: '3D Map & Documentary Motion Graphics Pack', price: 55, qty: 1 }
        ],
        promoCode: '',
        discountAmount: 0,
        total: 55.00,
        status: 'delivered',
        paymentMethod: 'Card (Instant)',
        notes: 'Customer downloaded 2.4GB bundle.',
        createdAt: '2026-11-27T17:10:00.000Z'
      },
      {
        id: 'ORD-2604',
        customerName: 'Liam OConnor',
        customerEmail: 'liam@northstar.studio',
        items: [
          { productId: 'prod_web_service_99', title: 'Complete Professional Website Build', price: 99, qty: 1 },
          { productId: 'prod_ai_service_7', title: '7 Custom AI Commercial Videos (Done-For-You)', price: 50, qty: 1 }
        ],
        promoCode: 'VIP20',
        discountAmount: 29.80,
        total: 119.20,
        status: 'pending',
        paymentMethod: 'PayPal',
        notes: 'Kickoff call scheduled for Monday.',
        createdAt: '2026-11-28T20:05:00.000Z'
      }
    ],
    inquiries: [
      {
        id: 'INQ-101',
        name: 'Devon Brooks',
        contact: 'devon@kinetix.ai',
        packageName: '10 AI Videos in $69 (Best Value)',
        details: 'Looking for 10 localized product commercials for our Q1 European launch.',
        status: 'new',
        notes: '',
        createdAt: '2026-11-28T11:30:00.000Z'
      },
      {
        id: 'INQ-102',
        name: 'Aria Patel',
        contact: '+1 (415) 890-2214',
        packageName: 'Video Editing: 11-25 Minutes ($90)',
        details: 'Weekly YouTube documentary channel, need consistent editor for 4 videos/month.',
        status: 'contacted',
        notes: 'Sent sample reel on WhatsApp.',
        createdAt: '2026-11-27T15:00:00.000Z'
      }
    ],
    promos: [
      {
        id: 'promo_1',
        code: 'NEXUS10',
        type: 'percent', // 'percent' | 'fixed'
        value: 10,
        maxUses: 100,
        usedCount: 12,
        active: true,
        expiresAt: '2026-12-31'
      },
      {
        id: 'promo_2',
        code: 'VIP20',
        type: 'percent',
        value: 20,
        maxUses: 25,
        usedCount: 4,
        active: true,
        expiresAt: '2026-12-31'
      },
      {
        id: 'promo_3',
        code: 'WELCOME5',
        type: 'fixed',
        value: 5,
        maxUses: 500,
        usedCount: 31,
        active: true,
        expiresAt: '2027-03-01'
      }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = clone(DEFAULT_DATA);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      // Ensure top-level keys exist
      return {
        settings: Object.assign({}, DEFAULT_DATA.settings, parsed.settings || {}),
        products: Array.isArray(parsed.products) ? parsed.products : clone(DEFAULT_DATA.products),
        orders: Array.isArray(parsed.orders) ? parsed.orders : clone(DEFAULT_DATA.orders),
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : clone(DEFAULT_DATA.inquiries),
        promos: Array.isArray(parsed.promos) ? parsed.promos : clone(DEFAULT_DATA.promos)
      };
    } catch (err) {
      console.error('NexusStore load error:', err);
      return clone(DEFAULT_DATA);
    }
  }

  function saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    window.dispatchEvent(new CustomEvent('nexus:db-updated', { detail: db }));
    return db;
  }

  function generateId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  const NexusStore = {
    getDB: loadDB,
    saveDB: saveDB,

    resetDemoData: function () {
      const seeded = clone(DEFAULT_DATA);
      return saveDB(seeded);
    },

    exportJSON: function () {
      return JSON.stringify(loadDB(), null, 2);
    },

    importJSON: function (jsonString) {
      const parsed = JSON.parse(jsonString);
      if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
        throw new Error('Invalid Nexus Studio backup file.');
      }
      return saveDB({
        settings: Object.assign({}, DEFAULT_DATA.settings, parsed.settings || {}),
        products: parsed.products,
        orders: parsed.orders,
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
        promos: Array.isArray(parsed.promos) ? parsed.promos : []
      });
    },

    // --- Settings ---
    getSettings: function () {
      return loadDB().settings;
    },

    updateSettings: function (patch) {
      const db = loadDB();
      db.settings = Object.assign({}, db.settings, patch);
      saveDB(db);
      return db.settings;
    },

    formatPrice: function (amount) {
      const s = loadDB().settings;
      const num = Number(amount) || 0;
      const formatted = num % 1 === 0 ? num.toFixed(0) : num.toFixed(2);
      return `${s.currencySymbol}${formatted}`;
    },

    // --- Products ---
    getProducts: function (onlyActive) {
      const products = loadDB().products;
      return onlyActive ? products.filter(p => p.active) : products;
    },

    getProductById: function (id) {
      return loadDB().products.find(p => p.id === id) || null;
    },

    upsertProduct: function (productData) {
      const db = loadDB();
      const categoryLabels = {
        'ai-assets': 'AI Assets',
        'video-assets': 'Video Assets',
        'web-templates': 'Web Templates',
        'courses': 'Courses & Guides',
        'services': 'Studio Package'
      };
      if (productData.id) {
        const idx = db.products.findIndex(p => p.id === productData.id);
        if (idx !== -1) {
          db.products[idx] = Object.assign({}, db.products[idx], productData, {
            categoryLabel: productData.categoryLabel || categoryLabels[productData.category] || 'Digital Content'
          });
          saveDB(db);
          return db.products[idx];
        }
      }
      const newProd = Object.assign({
        id: generateId('prod'),
        salesCount: 0,
        active: true,
        accent: 'indigo',
        icon: 'package',
        createdAt: new Date().toISOString()
      }, productData, {
        categoryLabel: productData.categoryLabel || categoryLabels[productData.category] || 'Digital Content'
      });
      db.products.unshift(newProd);
      saveDB(db);
      return newProd;
    },

    deleteProduct: function (id) {
      const db = loadDB();
      db.products = db.products.filter(p => p.id !== id);
      saveDB(db);
    },

    // --- Promo Codes ---
    getPromos: function () {
      return loadDB().promos;
    },

    validatePromo: function (code, subtotal) {
      if (!code) return { valid: false, discount: 0, message: 'Enter a promo code.' };
      const clean = code.trim().toUpperCase();
      const promo = loadDB().promos.find(p => p.code.toUpperCase() === clean);
      if (!promo) return { valid: false, discount: 0, message: 'Invalid promo code.' };
      if (!promo.active) return { valid: false, discount: 0, message: 'This promo code is inactive.' };
      if (promo.expiresAt && new Date(promo.expiresAt + 'T23:59:59') < new Date()) {
        return { valid: false, discount: 0, message: 'This promo code has expired.' };
      }
      if (promo.maxUses > 0 && promo.usedCount >= promo.maxUses) {
        return { valid: false, discount: 0, message: 'Promo usage limit reached.' };
      }
      let discount = promo.type === 'percent' ? (subtotal * promo.value) / 100 : promo.value;
      discount = Math.min(subtotal, Math.round(discount * 100) / 100);
      return { valid: true, discount: discount, promo: promo, message: `${promo.code} applied (-${this.formatPrice(discount)})` };
    },

    upsertPromo: function (promoData) {
      const db = loadDB();
      const cleanCode = (promoData.code || '').trim().toUpperCase();
      if (promoData.id) {
        const idx = db.promos.findIndex(p => p.id === promoData.id);
        if (idx !== -1) {
          db.promos[idx] = Object.assign({}, db.promos[idx], promoData, { code: cleanCode });
          saveDB(db);
          return db.promos[idx];
        }
      }
      const created = Object.assign({
        id: generateId('promo'),
        usedCount: 0,
        active: true
      }, promoData, { code: cleanCode });
      db.promos.unshift(created);
      saveDB(db);
      return created;
    },

    deletePromo: function (id) {
      const db = loadDB();
      db.promos = db.promos.filter(p => p.id !== id);
      saveDB(db);
    },

    // --- Orders ---
    getOrders: function () {
      return loadDB().orders;
    },

    createOrder: function (orderInput) {
      const db = loadDB();
      const orderNum = 2601 + db.orders.length + Math.floor(Math.random() * 5);
      const newOrder = {
        id: 'ORD-' + orderNum,
        customerName: orderInput.customerName || 'Guest Customer',
        customerEmail: orderInput.customerEmail || '',
        items: orderInput.items || [],
        promoCode: orderInput.promoCode || '',
        discountAmount: Number(orderInput.discountAmount) || 0,
        total: Number(orderInput.total) || 0,
        status: orderInput.status || 'paid',
        paymentMethod: orderInput.paymentMethod || 'Card (Instant)',
        notes: orderInput.notes || '',
        createdAt: new Date().toISOString()
      };

      // Increment product sales counts
      newOrder.items.forEach(item => {
        const prod = db.products.find(p => p.id === item.productId);
        if (prod) prod.salesCount = (prod.salesCount || 0) + (item.qty || 1);
      });

      // Increment promo usage
      if (newOrder.promoCode) {
        const promo = db.promos.find(p => p.code.toUpperCase() === newOrder.promoCode.toUpperCase());
        if (promo) promo.usedCount = (promo.usedCount || 0) + 1;
      }

      db.orders.unshift(newOrder);
      saveDB(db);
      return newOrder;
    },

    updateOrder: function (id, patch) {
      const db = loadDB();
      const idx = db.orders.findIndex(o => o.id === id);
      if (idx !== -1) {
        db.orders[idx] = Object.assign({}, db.orders[idx], patch);
        saveDB(db);
        return db.orders[idx];
      }
      return null;
    },

    deleteOrder: function (id) {
      const db = loadDB();
      db.orders = db.orders.filter(o => o.id !== id);
      saveDB(db);
    },

    // --- Inquiries ---
    getInquiries: function () {
      return loadDB().inquiries;
    },

    createInquiry: function (inqInput) {
      const db = loadDB();
      const newInq = {
        id: 'INQ-' + (101 + db.inquiries.length),
        name: inqInput.name,
        contact: inqInput.contact,
        packageName: inqInput.packageName,
        details: inqInput.details,
        status: 'new',
        notes: '',
        createdAt: new Date().toISOString()
      };
      db.inquiries.unshift(newInq);
      saveDB(db);
      return newInq;
    },

    updateInquiry: function (id, patch) {
      const db = loadDB();
      const idx = db.inquiries.findIndex(i => i.id === id);
      if (idx !== -1) {
        db.inquiries[idx] = Object.assign({}, db.inquiries[idx], patch);
        saveDB(db);
        return db.inquiries[idx];
      }
      return null;
    },

    deleteInquiry: function (id) {
      const db = loadDB();
      db.inquiries = db.inquiries.filter(i => i.id !== id);
      saveDB(db);
    },

    // --- Auth ---
    isAdminAuthenticated: function () {
      return sessionStorage.getItem(SESSION_KEY) === 'authenticated';
    },

    loginAdmin: function (passcode) {
      const db = loadDB();
      if (db.settings.adminPasscode === 'nexus2026') {
        db.settings.adminPasscode = '121472';
        saveDB(db);
      }
      const expected = db.settings.adminPasscode || '121472';
      if (passcode === expected) {
        sessionStorage.setItem(SESSION_KEY, 'authenticated');
        return true;
      }
      return false;
    },

    logoutAdmin: function () {
      sessionStorage.removeItem(SESSION_KEY);
    }
  };

  global.NexusStore = NexusStore;
})(window);
