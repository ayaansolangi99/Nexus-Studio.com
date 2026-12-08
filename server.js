require('dotenv').config();

const crypto = require('crypto');
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const { Product, Order, Inquiry, Promo, Setting } = require('./models');
const SEED = require('./seedData');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexus_studio';
const INITIAL_PASSCODE = process.env.ADMIN_PASSCODE || '121472';
const AUTH_SECRET =
  process.env.AUTH_SECRET ||
  crypto.createHash('sha256').update(`${MONGODB_URI}:${INITIAL_PASSCODE}`).digest('hex');

const CATEGORY_LABELS = {
  'ai-assets': 'AI Assets',
  'video-assets': 'Video Assets',
  'web-templates': 'Web Templates',
  courses: 'Courses & Guides',
  services: 'Studio Content'
};

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// --- Security Helpers ---
function hashPasscode(passcode) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(passcode), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPasscode(passcode, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(String(passcode), salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  if (!payload || payload.exp < Date.now()) return null;
  return payload;
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    return res.status(401).json({ error: 'Unauthorized admin session' });
  }
  req.admin = payload;
  next();
}

function sanitizeSettings(doc) {
  if (!doc) return SEED.settings;
  const obj = doc.toObject ? doc.toObject() : Object.assign({}, doc);
  delete obj.adminPasscodeHash;
  delete obj._id;
  delete obj.__v;
  return obj;
}

function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// --- Seed Database on First Boot ---
async function ensureSeeded() {
  const settingExists = await Setting.findOne({ key: 'default' });
  if (!settingExists) {
    await Setting.create({
      ...SEED.settings,
      adminPasscodeHash: hashPasscode(INITIAL_PASSCODE)
    });
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany(SEED.products);
  }

  const orderCount = await Order.countDocuments();
  if (orderCount === 0) {
    await Order.insertMany(SEED.orders);
  }

  const inquiryCount = await Inquiry.countDocuments();
  if (inquiryCount === 0) {
    await Inquiry.insertMany(SEED.inquiries);
  }

  const promoCount = await Promo.countDocuments();
  if (promoCount === 0) {
    await Promo.insertMany(SEED.promos);
  }
}

// --- Serverless-Safe Cached MongoDB Connection ---
let dbCache = global.__nexusDbCache;
if (!dbCache) {
  dbCache = global.__nexusDbCache = { conn: null, promise: null, seeded: false };
}

async function connectDB() {
  if (mongoose.connection.readyState === 1 && dbCache.seeded) {
    return mongoose.connection;
  }
  if (!dbCache.promise) {
    dbCache.promise = mongoose
      .connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .then(async (m) => {
        if (!dbCache.seeded) {
          await ensureSeeded();
          dbCache.seeded = true;
        }
        return m;
      })
      .catch((err) => {
        dbCache.promise = null;
        throw err;
      });
  }
  dbCache.conn = await dbCache.promise;
  return dbCache.conn;
}

// --- Public Safe Static Routes (Never expose .env or server files) ---
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/index.html', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/admin.html', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/store.js', (req, res) => res.sendFile(path.join(__dirname, 'store.js')));

// --- Health Check (connects DB on serverless cold start too) ---
app.get('/api/health', async (req, res) => {
  try {
    await connectDB();
    res.json({ ok: true, dbConnected: mongoose.connection.readyState === 1 });
  } catch (err) {
    res.json({ ok: true, dbConnected: false, dbError: err.message });
  }
});

// Ensure MongoDB is connected before all other /api/* handlers
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({
      error: `Database unavailable: ${err.message}. Check MONGODB_URI and Atlas Network Access (0.0.0.0/0).`
    });
  }
});

// --- Public Storefront Endpoints ---
app.get('/api/store', async (req, res) => {
  try {
    const [products, settingsDoc] = await Promise.all([
      Product.find({ active: true }).sort({ createdAt: -1 }).lean(),
      Setting.findOne({ key: 'default' }).lean()
    ]);
    res.json({
      products,
      settings: sanitizeSettings(settingsDoc)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load store catalog' });
  }
});

app.post('/api/promos/validate', async (req, res) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const subtotal = Number(req.body.subtotal) || 0;
    if (!code) return res.json({ valid: false, discount: 0, message: 'Enter a promo code.' });

    const promo = await Promo.findOne({ code }).lean();
    if (!promo) return res.json({ valid: false, discount: 0, message: 'Invalid promo code.' });
    if (!promo.active) return res.json({ valid: false, discount: 0, message: 'This promo code is inactive.' });
    if (promo.expiresAt && new Date(`${promo.expiresAt}T23:59:59`) < new Date()) {
      return res.json({ valid: false, discount: 0, message: 'This promo code has expired.' });
    }
    if (promo.maxUses > 0 && promo.usedCount >= promo.maxUses) {
      return res.json({ valid: false, discount: 0, message: 'Promo usage limit reached.' });
    }

    let discount = promo.type === 'percent' ? (subtotal * promo.value) / 100 : promo.value;
    discount = Math.min(subtotal, Math.round(discount * 100) / 100);
    const settingsDoc = await Setting.findOne({ key: 'default' }).lean();
    const sym = (settingsDoc && settingsDoc.currencySymbol) || '$';

    res.json({
      valid: true,
      discount,
      promo: { code: promo.code, type: promo.type, value: promo.value },
      message: `${promo.code} applied (-${sym}${discount % 1 === 0 ? discount.toFixed(0) : discount.toFixed(2)})`
    });
  } catch (err) {
    res.status(500).json({ error: 'Promo validation error' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, customerEmail, items, promoCode, paymentMethod } = req.body || {};
    if (!customerName || !customerEmail || !Array.isArray(items) || !items.length) {
      return res.status(400).json({ error: 'Missing required order fields' });
    }

    // Re-verify product prices & download URLs from MongoDB
    const productIds = items.map(i => i.productId);
    const dbProducts = await Product.find({ id: { $in: productIds } }).lean();
    const prodMap = new Map(dbProducts.map(p => [p.id, p]));

    const verifiedItems = [];
    let subtotal = 0;
    for (const item of items) {
      const p = prodMap.get(item.productId);
      if (!p) continue;
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      subtotal += p.price * qty;
      verifiedItems.push({ productId: p.id, title: p.title, price: p.price, qty });
    }
    if (!verifiedItems.length) {
      return res.status(400).json({ error: 'No valid products in order' });
    }

    let discountAmount = 0;
    let appliedCode = '';
    if (promoCode) {
      const clean = String(promoCode).trim().toUpperCase();
      const promo = await Promo.findOne({ code: clean, active: true });
      if (promo && (!promo.maxUses || promo.usedCount < promo.maxUses)) {
        discountAmount = promo.type === 'percent' ? (subtotal * promo.value) / 100 : promo.value;
        discountAmount = Math.min(subtotal, Math.round(discountAmount * 100) / 100);
        appliedCode = promo.code;
        await Promo.updateOne({ id: promo.id }, { $inc: { usedCount: 1 } });
      }
    }

    const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
    const count = await Order.countDocuments();
    const orderId = `ORD-${2601 + count + Math.floor(Math.random() * 10)}`;

    const created = await Order.create({
      id: orderId,
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim(),
      items: verifiedItems,
      promoCode: appliedCode,
      discountAmount,
      total,
      status: 'paid',
      paymentMethod: paymentMethod || 'Instant Storefront Checkout',
      notes: ''
    });

    await Promise.all(
      verifiedItems.map(item =>
        Product.updateOne({ id: item.productId }, { $inc: { salesCount: item.qty } })
      )
    );

    const downloads = verifiedItems.map(item => {
      const p = prodMap.get(item.productId);
      return {
        productId: item.productId,
        title: item.title,
        downloadUrl: (p && p.downloadUrl) || '#'
      };
    });

    res.status(201).json({ order: created, downloads });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create order' });
  }
});

app.post('/api/inquiries', async (req, res) => {
  try {
    const { name, contact, packageName, details } = req.body || {};
    if (!name || !contact || !details) {
      return res.status(400).json({ error: 'Name, contact, and project details are required' });
    }
    const count = await Inquiry.countDocuments();
    const created = await Inquiry.create({
      id: `INQ-${101 + count + Math.floor(Math.random() * 5)}`,
      name: String(name).trim(),
      contact: String(contact).trim(),
      packageName: String(packageName || '').trim(),
      details: String(details).trim(),
      status: 'new',
      notes: ''
    });
    res.status(201).json({ inquiry: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save inquiry' });
  }
});

function safeEqualStr(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// --- Admin Authentication ---
app.post('/api/admin/login', async (req, res) => {
  try {
    const passcode = String((req.body && req.body.passcode) || '');
    const settingsDoc = await Setting.findOne({ key: 'default' });
    const matchesDb = settingsDoc ? verifyPasscode(passcode, settingsDoc.adminPasscodeHash) : false;
    const matchesEnv = process.env.ADMIN_PASSCODE
      ? safeEqualStr(passcode, process.env.ADMIN_PASSCODE)
      : safeEqualStr(passcode, INITIAL_PASSCODE);

    if (!matchesDb && !matchesEnv) {
      return res.status(401).json({ ok: false, error: 'Incorrect passcode' });
    }

    // Keep DB hash aligned if logged in via updated env passcode
    if (matchesEnv && !matchesDb && settingsDoc) {
      await Setting.updateOne(
        { key: 'default' },
        { $set: { adminPasscodeHash: hashPasscode(passcode) } }
      );
    }

    const token = signToken({
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12 // 12 hours
    });
    res.json({ ok: true, token });
  } catch (err) {
    res.status(500).json({ error: 'Authentication error: ' + err.message });
  }
});

app.get('/api/admin/verify', requireAdmin, (req, res) => {
  res.json({ ok: true });
});

app.post('/api/admin/change-passcode', requireAdmin, async (req, res) => {
  try {
    const newPasscode = String((req.body && req.body.newPasscode) || '').trim();
    if (newPasscode.length < 4) {
      return res.status(400).json({ error: 'Passcode must be at least 4 characters' });
    }
    await Setting.updateOne(
      { key: 'default' },
      { $set: { adminPasscodeHash: hashPasscode(newPasscode) } }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update passcode' });
  }
});

// --- Protected Admin Data Endpoints ---
app.get('/api/admin/db', requireAdmin, async (req, res) => {
  try {
    const [products, orders, inquiries, promos, settingsDoc] = await Promise.all([
      Product.find().sort({ createdAt: -1 }).lean(),
      Order.find().sort({ createdAt: -1 }).lean(),
      Inquiry.find().sort({ createdAt: -1 }).lean(),
      Promo.find().lean(),
      Setting.findOne({ key: 'default' }).lean()
    ]);
    res.json({
      products,
      orders,
      inquiries,
      promos,
      settings: sanitizeSettings(settingsDoc)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load admin database' });
  }
});

// Products CRUD
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const data = Object.assign({}, req.body);
    data.id = data.id || generateId('prod');
    data.categoryLabel = data.categoryLabel || CATEGORY_LABELS[data.category] || 'Digital Content';
    const created = await Product.create(data);
    res.status(201).json({ product: created });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const patch = Object.assign({}, req.body);
    if (patch.category && !patch.categoryLabel) {
      patch.categoryLabel = CATEGORY_LABELS[patch.category] || 'Digital Content';
    }
    const updated = await Product.findOneAndUpdate(
      { id: req.params.id },
      { $set: patch },
      { new: true }
    ).lean();
    if (!updated) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  await Product.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// Orders CRUD
app.post('/api/admin/orders', requireAdmin, async (req, res) => {
  try {
    const count = await Order.countDocuments();
    const order = await Order.create({
      ...req.body,
      id: req.body.id || `ORD-${2601 + count + Math.floor(Math.random() * 10)}`
    });
    if (Array.isArray(order.items)) {
      await Promise.all(
        order.items.map(item =>
          Product.updateOne({ id: item.productId }, { $inc: { salesCount: item.qty || 1 } })
        )
      );
    }
    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const updated = await Order.findOneAndUpdate(
    { id: req.params.id },
    { $set: req.body },
    { new: true }
  ).lean();
  if (!updated) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: updated });
});

app.delete('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  await Order.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// Inquiries CRUD
app.patch('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
  const updated = await Inquiry.findOneAndUpdate(
    { id: req.params.id },
    { $set: req.body },
    { new: true }
  ).lean();
  if (!updated) return res.status(404).json({ error: 'Inquiry not found' });
  res.json({ inquiry: updated });
});

app.delete('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
  await Inquiry.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// Promos CRUD
app.post('/api/admin/promos', requireAdmin, async (req, res) => {
  try {
    const created = await Promo.create({
      ...req.body,
      id: req.body.id || generateId('promo'),
      code: String(req.body.code || '').trim().toUpperCase()
    });
    res.status(201).json({ promo: created });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/admin/promos/:id', requireAdmin, async (req, res) => {
  const patch = Object.assign({}, req.body);
  if (patch.code) patch.code = String(patch.code).trim().toUpperCase();
  const updated = await Promo.findOneAndUpdate(
    { id: req.params.id },
    { $set: patch },
    { new: true }
  ).lean();
  if (!updated) return res.status(404).json({ error: 'Promo not found' });
  res.json({ promo: updated });
});

app.delete('/api/admin/promos/:id', requireAdmin, async (req, res) => {
  await Promo.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// Settings Update (never exposes or returns adminPasscodeHash)
app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  const patch = Object.assign({}, req.body);
  delete patch.adminPasscode;
  delete patch.adminPasscodeHash;
  delete patch.key;
  const updated = await Setting.findOneAndUpdate(
    { key: 'default' },
    { $set: patch },
    { new: true }
  );
  res.json({ settings: sanitizeSettings(updated) });
});

// Import / Reset Backup
app.post('/api/admin/import', requireAdmin, async (req, res) => {
  try {
    const payload = req.body || {};
    if (!Array.isArray(payload.products) || !Array.isArray(payload.orders)) {
      return res.status(400).json({ error: 'Invalid backup payload' });
    }
    await Promise.all([
      Product.deleteMany({}),
      Order.deleteMany({}),
      Inquiry.deleteMany({}),
      Promo.deleteMany({})
    ]);
    if (payload.products.length) await Product.insertMany(payload.products);
    if (payload.orders.length) await Order.insertMany(payload.orders);
    if (Array.isArray(payload.inquiries) && payload.inquiries.length) {
      await Inquiry.insertMany(payload.inquiries);
    }
    if (Array.isArray(payload.promos) && payload.promos.length) {
      await Promo.insertMany(payload.promos);
    }
    if (payload.settings) {
      const s = Object.assign({}, payload.settings);
      delete s.adminPasscode;
      delete s.adminPasscodeHash;
      delete s.key;
      await Setting.updateOne({ key: 'default' }, { $set: s });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/reset', requireAdmin, async (req, res) => {
  await Promise.all([
    Product.deleteMany({}),
    Order.deleteMany({}),
    Inquiry.deleteMany({}),
    Promo.deleteMany({})
  ]);
  await Product.insertMany(SEED.products);
  await Order.insertMany(SEED.orders);
  await Inquiry.insertMany(SEED.inquiries);
  await Promo.insertMany(SEED.promos);
  await Setting.updateOne({ key: 'default' }, { $set: SEED.settings });
  res.json({ ok: true });
});

// --- Boot Local Server (Skipped when imported by Vercel Serverless) ---
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Nexus Studio server running at http://localhost:${PORT}`);
    console.log(`Storefront: http://localhost:${PORT}/`);
    console.log(`Admin Panel: http://localhost:${PORT}/admin.html`);
  });

  connectDB()
    .then(() => {
      console.log('Connected to MongoDB:', MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
      console.log('MongoDB collections verified & ready.');
    })
    .catch((err) => {
      console.error('MongoDB connection failed:', err.message);
      console.error('Set your MONGODB_URI in .env and restart the server.');
    });
}

module.exports = app;
