const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true },
  category: { type: String, required: true, default: 'ai-assets' },
  categoryLabel: { type: String, default: 'Digital Content' },
  price: { type: Number, required: true, min: 0 },
  compareAtPrice: { type: Number, default: 0 },
  badge: { type: String, default: '' },
  accent: { type: String, default: 'indigo' },
  icon: { type: String, default: 'package' },
  format: { type: String, default: '' },
  fileSize: { type: String, default: '' },
  license: { type: String, default: 'Commercial License' },
  downloadUrl: { type: String, default: '' },
  paymentUrl: { type: String, default: '' },
  description: { type: String, required: true },
  features: { type: [String], default: [] },
  salesCount: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const OrderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, default: 1, min: 1 }
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  customerName: { type: String, required: true },
  customerEmail: { type: String, required: true },
  items: { type: [OrderItemSchema], default: [] },
  promoCode: { type: String, default: '' },
  discountAmount: { type: Number, default: 0 },
  total: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['pending', 'paid', 'delivered', 'refunded'],
    default: 'paid'
  },
  paymentMethod: { type: String, default: 'Instant Storefront Checkout' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const InquirySchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  contact: { type: String, required: true },
  packageName: { type: String, default: '' },
  details: { type: String, required: true },
  status: {
    type: String,
    enum: ['new', 'contacted', 'in-progress', 'closed', 'archived'],
    default: 'new'
  },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const PromoSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], default: 'percent' },
  value: { type: Number, required: true, min: 0 },
  maxUses: { type: Number, default: 0 },
  usedCount: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  expiresAt: { type: String, default: '' }
});

const SettingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, default: 'default' },
  storeName: { type: String, default: 'Nexus Studio' },
  tagline: { type: String, default: 'AI Videos, Web Development & Digital Content' },
  currency: { type: String, default: 'USD' },
  currencySymbol: { type: String, default: '$' },
  supportEmail: { type: String, default: 'hello@nexus-studio.com' },
  whatsappNumber: { type: String, default: '+15550199283' },
  checkoutMode: { type: String, default: 'hybrid' },
  stripeLink: { type: String, default: '' },
  paypalLink: { type: String, default: '' },
  taxRate: { type: Number, default: 0 },
  adminPasscodeHash: { type: String, required: true }
});

module.exports = {
  Product: mongoose.model('Product', ProductSchema),
  Order: mongoose.model('Order', OrderSchema),
  Inquiry: mongoose.model('Inquiry', InquirySchema),
  Promo: mongoose.model('Promo', PromoSchema),
  Setting: mongoose.model('Setting', SettingSchema)
};
