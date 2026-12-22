import {
  ShopProduct,
  ProductVariant,
  ProductReview,
  CartItem,
  ShopOrder,
  ShopDeliveryAddress,
  ShopPaymentMethod,
  ShopOrderItem,
  ShopOrderStatus,
  StoreCoupon,
  ShopStoreConfig
} from '../types';
import { INITIAL_PRODUCTS, STORE_COUPONS } from '../data/groceryProducts';
import { soundEffects } from './audioEffects';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';

const CART_STORAGE_KEY_PREFIX = 'ss_shop_cart_';
const WISHLIST_STORAGE_KEY_PREFIX = 'ss_shop_wishlist_';
const ORDERS_STORAGE_KEY = 'ss_shop_orders_list';
const PRODUCTS_STORAGE_KEY = 'ss_shop_products_catalog';
const COUPONS_STORAGE_KEY = 'ss_shop_coupons_list';
const STORE_CONFIG_KEY = 'ss_shop_store_config';
const PRODUCTS_COLLECTION = 'shop_products';

export const DEFAULT_STORE_CONFIG: ShopStoreConfig = {
  storeName: 'SS Super Market',
  tagline: 'Fresh Groceries & Daily Super Savings',
  whatsappHelpline: '7299399199',
  freeDeliveryThreshold: 499,
  standardDeliveryFee: 30,
  isStoreOpen: true,
  twoHourExpressEnabled: true,
  announcementText: '🎉 SS Super Market சிறப்பு மெகா தள்ளுபடி & இலவச 2 மணி நேர எக்ஸ்பிரஸ் டெலிவரி!'
};

// ==========================================
// PRODUCTS CATALOG MANAGEMENT (SELLER ACCOUNT)
// ==========================================

let inMemoryProductsCache: ShopProduct[] | null = null;

export function isValidProduct(p: any): p is ShopProduct {
  if (!p || typeof p !== 'object' || !p.id || typeof p.id !== 'string') return false;
  if (p.id.startsWith('test-')) return false;
  if (p.description && typeof p.description === 'string' && p.description.length > 3000) return false;
  return true;
}

export function getStoredProducts(): ShopProduct[] {
  if (inMemoryProductsCache && inMemoryProductsCache.length > 0) {
    return inMemoryProductsCache;
  }
  if (typeof window === 'undefined') return INITIAL_PRODUCTS;

  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) {
      inMemoryProductsCache = INITIAL_PRODUCTS;
      try {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
      } catch {}
      return INITIAL_PRODUCTS;
    }
    const parsed: ShopProduct[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      inMemoryProductsCache = INITIAL_PRODUCTS;
      return INITIAL_PRODUCTS;
    }

    const validItems = parsed.filter(isValidProduct);
    if (validItems.length === 0) {
      inMemoryProductsCache = INITIAL_PRODUCTS;
      try {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
      } catch {}
      return INITIAL_PRODUCTS;
    }

    // Ensure every single product has a real photo image URL and valid variants array
    const initialMap = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
    const migrated = validItems.map((p) => {
      let item = { ...p };
      const match = initialMap.get(item.id);

      if (!item.imageUrl && match?.imageUrl) {
        item.imageUrl = match.imageUrl;
      } else if (!item.imageUrl) {
        item.imageUrl = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
      }

      // Ensure valid variants array exists
      if (!Array.isArray(item.variants) || item.variants.length === 0) {
        if (match && Array.isArray(match.variants) && match.variants.length > 0) {
          item.variants = match.variants;
        } else {
          item.variants = [
            {
              id: `${item.id}-default`,
              label: item.unit || '1 unit',
              price: (item as any).price || 0,
              mrp: (item as any).mrp || (item as any).price || 0,
              inStock: true
            }
          ];
        }
      }

      return item;
    });

    inMemoryProductsCache = migrated;
    return migrated;
  } catch (e) {
    inMemoryProductsCache = INITIAL_PRODUCTS;
    return INITIAL_PRODUCTS;
  }
}

export function saveStoredProducts(products: ShopProduct[]): void {
  const clean = products.filter(isValidProduct);
  inMemoryProductsCache = clean;

  if (typeof window === 'undefined') return;

  try {
    window.dispatchEvent(new CustomEvent('ss_shop_products_changed', { detail: clean }));
  } catch {}

  // 1. Try saving full list
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(clean));
    return;
  } catch {
    // 2. Quota exceeded recovery: strip base64 images & truncate descriptions to fit within quota
    try {
      const fallbackUrl = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
      const compact = clean.map((p) => {
        const copy = { ...p };
        if (copy.imageUrl && (copy.imageUrl.startsWith('data:') || copy.imageUrl.length > 500)) {
          copy.imageUrl = fallbackUrl;
        }
        if (copy.description && copy.description.length > 250) {
          copy.description = copy.description.slice(0, 250);
        }
        if (copy.tamilDescription && copy.tamilDescription.length > 250) {
          copy.tamilDescription = copy.tamilDescription.slice(0, 250);
        }
        return copy;
      });

      // Clear any obsolete test keys if present
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('test_') || k.startsWith('temp_') || k.includes('cache_heavy'))) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      } catch {}

      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(compact));
      inMemoryProductsCache = compact;
      return;
    } catch {
      // 3. Fallback to sessionStorage so tab retains state smoothly without unhandled exceptions
      try {
        sessionStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(clean));
      } catch {}
    }
  }
}

// Background sync function: pulls products from server & Firestore, merges with local
export async function syncShopProductsWithCloud(): Promise<ShopProduct[]> {
  if (typeof window === 'undefined') return getStoredProducts();

  const localProducts = getStoredProducts();
  const productMap = new Map<string, ShopProduct>(localProducts.map((p) => [p.id, p]));
  let hasChanges = false;

  // 1. Fetch from server lifelong persistent file store (/api/products)
  try {
    const res = await fetch('/api/products');
    if (res.ok) {
      const data = await res.json();
      const serverProducts: ShopProduct[] = (Array.isArray(data.products) ? data.products : []).filter(isValidProduct);
      if (serverProducts.length > 0) {
        for (const sp of serverProducts) {
          if (sp && sp.id) {
            const existing = productMap.get(sp.id);
            if (!existing) {
              productMap.set(sp.id, sp);
              hasChanges = true;
            } else if (JSON.stringify(existing) !== JSON.stringify(sp)) {
              productMap.set(sp.id, { ...existing, ...sp });
              hasChanges = true;
            }
          }
        }
      }
    }
  } catch (err) {
    // Non-fatal, offline fallback
  }

  // 2. Fetch from Firebase Firestore ('shop_products')
  try {
    const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
    if (!querySnapshot.empty) {
      querySnapshot.forEach((docSnap) => {
        const firestoreProduct = docSnap.data() as ShopProduct;
        if (isValidProduct(firestoreProduct)) {
          if (!productMap.has(firestoreProduct.id)) {
            productMap.set(firestoreProduct.id, firestoreProduct);
            hasChanges = true;
          }
        }
      });
    }
  } catch (err) {
    // Non-fatal, offline fallback
  }

  const merged = Array.from(productMap.values()).filter(isValidProduct);
  if (hasChanges) {
    saveStoredProducts(merged);
  }
  return merged;
}

// Automatic bootstrap synchronization & cleanup of legacy bloated storage
if (typeof window !== 'undefined') {
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (raw && (raw.includes('"id":"test-') || raw.includes('"id": "test-') || raw.length > 250000)) {
      localStorage.removeItem(PRODUCTS_STORAGE_KEY);
      inMemoryProductsCache = null;
    }
  } catch {}

  setTimeout(() => {
    syncShopProductsWithCloud();
  }, 200);

  window.addEventListener('focus', () => {
    syncShopProductsWithCloud();
  });
  window.addEventListener('online', () => {
    syncShopProductsWithCloud();
  });
}

export function addProduct(
  prodData: Omit<ShopProduct, 'id'> & { id?: string }
): ShopProduct {
  const current = getStoredProducts();
  const id = prodData.id || `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const defaultPhoto = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
  const newProduct: ShopProduct = {
    ...prodData,
    id,
    imageUrl: prodData.imageUrl && prodData.imageUrl.trim() ? prodData.imageUrl.trim() : defaultPhoto,
    rating: prodData.rating || 4.8,
    reviewCount: prodData.reviewCount || 1,
    tags: prodData.tags || [],
    variants: prodData.variants && prodData.variants.length > 0 ? prodData.variants : [
      {
        id: `var-${Date.now()}`,
        label: prodData.unit || 'Standard Pack',
        price: prodData.price || 99,
        mrp: prodData.mrp || 120,
        inStock: true
      }
    ]
  };

  // 1. Instant local persistence & UI broadcast
  const updated = [newProduct, ...current];
  saveStoredProducts(updated);

  // 2. Lifelong multi-device persistence: Server store file (/api/products/add)
  if (typeof window !== 'undefined') {
    fetch('/api/products/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProduct)
    }).catch((err) => console.warn('Failed to add product to server:', err));

    // 3. Lifelong multi-device persistence: Firebase Firestore
    try {
      setDoc(doc(db, PRODUCTS_COLLECTION, newProduct.id), newProduct).catch((err) =>
        console.warn('Failed to add product to Firestore:', err)
      );
    } catch (err) {
      console.warn('Firestore write error:', err);
    }
  }

  return newProduct;
}

export function updateProduct(id: string, updates: Partial<ShopProduct>): boolean {
  const current = getStoredProducts();
  const idx = current.findIndex((p) => p.id === id);
  if (idx === -1) return false;
  current[idx] = { ...current[idx], ...updates };
  saveStoredProducts([...current]);

  if (typeof window !== 'undefined') {
    fetch('/api/products/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, updates })
    }).catch(() => {});

    try {
      updateDoc(doc(db, PRODUCTS_COLLECTION, id), updates).catch(() => {});
    } catch {}
  }

  return true;
}

export function deleteProduct(id: string): boolean {
  const current = getStoredProducts();
  const filtered = current.filter((p) => p.id !== id);
  if (filtered.length === current.length) return false;
  saveStoredProducts(filtered);

  if (typeof window !== 'undefined') {
    fetch('/api/products/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    }).catch(() => {});

    try {
      deleteDoc(doc(db, PRODUCTS_COLLECTION, id)).catch(() => {});
    } catch {}
  }

  return true;
}

export function toggleProductStock(productId: string, variantId?: string): boolean {
  const current = getStoredProducts();
  const prod = current.find((p) => p.id === productId);
  if (!prod) return false;

  if (variantId) {
    prod.variants = prod.variants.map((v) =>
      v.id === variantId ? { ...v, inStock: !v.inStock } : v
    );
  } else {
    // Toggle all variants or main state
    const anyInStock = prod.variants.some((v) => v.inStock);
    prod.variants = prod.variants.map((v) => ({ ...v, inStock: !anyInStock }));
  }

  saveStoredProducts([...current]);
  return true;
}

export function resetProductsToDefault(): void {
  saveStoredProducts(INITIAL_PRODUCTS);
}

// ==========================================
// COUPONS MANAGEMENT (SELLER ACCOUNT)
// ==========================================

export function getStoredCoupons(): StoreCoupon[] {
  if (typeof window === 'undefined') return STORE_COUPONS;
  try {
    const raw = localStorage.getItem(COUPONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(STORE_COUPONS));
      return STORE_COUPONS;
    }
    const parsed: StoreCoupon[] = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : STORE_COUPONS;
  } catch {
    return STORE_COUPONS;
  }
}

export function saveStoredCoupons(coupons: StoreCoupon[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
}

export function addCoupon(coupon: StoreCoupon): boolean {
  const current = getStoredCoupons();
  const cleanCode = coupon.code.trim().toUpperCase();
  const exists = current.some((c) => c.code.toUpperCase() === cleanCode);
  if (exists) return false;
  const updated = [{ ...coupon, code: cleanCode, isActive: coupon.isActive !== false }, ...current];
  saveStoredCoupons(updated);
  return true;
}

export function updateCoupon(code: string, updates: Partial<StoreCoupon>): boolean {
  const current = getStoredCoupons();
  const cleanCode = code.trim().toUpperCase();
  const idx = current.findIndex((c) => c.code.toUpperCase() === cleanCode);
  if (idx === -1) return false;
  current[idx] = { ...current[idx], ...updates };
  saveStoredCoupons([...current]);
  return true;
}

export function deleteCoupon(code: string): boolean {
  const current = getStoredCoupons();
  const cleanCode = code.trim().toUpperCase();
  const filtered = current.filter((c) => c.code.toUpperCase() !== cleanCode);
  if (filtered.length === current.length) return false;
  saveStoredCoupons(filtered);
  return true;
}

// ==========================================
// STORE SETTINGS CONFIGURATION
// ==========================================

export function getStoreConfig(): ShopStoreConfig {
  if (typeof window === 'undefined') return DEFAULT_STORE_CONFIG;
  try {
    const raw = localStorage.getItem(STORE_CONFIG_KEY);
    if (!raw) return DEFAULT_STORE_CONFIG;
    return { ...DEFAULT_STORE_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STORE_CONFIG;
  }
}

export function saveStoreConfig(updates: Partial<ShopStoreConfig>): ShopStoreConfig {
  const current = getStoreConfig();
  const updated = { ...current, ...updates };
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORE_CONFIG_KEY, JSON.stringify(updated));
  }
  return updated;
}

// ==========================================
// CART & WISHLIST
// ==========================================

// Get Cart for a specific phone number or guest
export function getStoredCart(phone?: string): CartItem[] {
  if (typeof window === 'undefined') return [];
  const key = `${CART_STORAGE_KEY_PREFIX}${phone ? phone.replace(/[^0-9]/g, '') : 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (it: any) =>
        it &&
        typeof it === 'object' &&
        it.productId &&
        it.variant &&
        typeof it.quantity === 'number' &&
        it.quantity > 0
    );
  } catch {
    return [];
  }
}

export function saveStoredCart(items: CartItem[], phone?: string): void {
  if (typeof window === 'undefined') return;
  const key = `${CART_STORAGE_KEY_PREFIX}${phone ? phone.replace(/[^0-9]/g, '') : 'guest'}`;
  localStorage.setItem(key, JSON.stringify(items));
}

export function clearStoredCart(phone?: string): void {
  if (typeof window === 'undefined') return;
  const key = `${CART_STORAGE_KEY_PREFIX}${phone ? phone.replace(/[^0-9]/g, '') : 'guest'}`;
  localStorage.removeItem(key);
}

// Wishlist
export function getStoredWishlist(phone?: string): string[] {
  if (typeof window === 'undefined') return [];
  const key = `${WISHLIST_STORAGE_KEY_PREFIX}${phone ? phone.replace(/[^0-9]/g, '') : 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleStoredWishlist(productId: string, phone?: string): string[] {
  const current = getStoredWishlist(phone);
  let updated: string[];
  if (current.includes(productId)) {
    updated = current.filter((id) => id !== productId);
  } else {
    updated = [...current, productId];
  }
  if (typeof window !== 'undefined') {
    const key = `${WISHLIST_STORAGE_KEY_PREFIX}${phone ? phone.replace(/[^0-9]/g, '') : 'guest'}`;
    localStorage.setItem(key, JSON.stringify(updated));
  }
  return updated;
}

// Coupons Validation
export function validateCoupon(
  code: string,
  subtotal: number
): { valid: boolean; discount: number; message: string } {
  const cleanCode = code.trim().toUpperCase();
  const coupons = getStoredCoupons();
  const coupon = coupons.find((c) => c.code.toUpperCase() === cleanCode);
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Invalid coupon code. Check active seller offers.' };
  }
  if (coupon.isActive === false) {
    return { valid: false, discount: 0, message: `Coupon ${cleanCode} is currently paused by store manager.` };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ₹${coupon.minOrder} required for ${cleanCode} (Current: ₹${subtotal})`
    };
  }

  let discount = 0;
  if ('discount' in coupon && coupon.discount) {
    discount = coupon.discount;
  } else if ('percent' in coupon && coupon.percent) {
    discount = Math.min(Math.round((subtotal * coupon.percent) / 100), coupon.maxDiscount || 150);
  }

  return {
    valid: true,
    discount,
    message: `Coupon ${cleanCode} applied! Saved ₹${discount}`
  };
}

// ==========================================
// ORDERS MANAGEMENT & FULFILLMENT
// ==========================================

export function getStoredOrders(phone?: string): ShopOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    let all: ShopOrder[] = raw ? JSON.parse(raw) : [];

    // Filter out any synthetic/demo/sample orders so customer accounts start 100% clean
    all = all.filter((o) => {
      if (!o || !o.id) return false;
      const isLegacyDemo =
        o.id === 'SS-ORD-98241' ||
        o.id === 'SS-ORD-87150' ||
        o.id === 'SS-ORD-76210' ||
        o.id.startsWith('SS-ORD-DEMO') ||
        o.id.includes('DEMO') ||
        (o.customerPhone === '9876543210' && o.customerName === 'SS Customer') ||
        (Array.isArray(o.items) && o.items.some((it: any) => it?.productId && String(it.productId).startsWith('prod-demo-')));
      return !isLegacyDemo;
    });

    if (!phone) {
      return all;
    }

    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const customerOrders = all.filter((o) => o.customerPhone && o.customerPhone.replace(/[^0-9]/g, '') === cleanPhone);

    // Rule: "Customer new ah account open panunathum sample orders edhuvum vara kudathuu"
    // Return ONLY genuine orders placed by this customer (empty array if brand new)
    return customerOrders;
  } catch {
    return [];
  }
}

export function createInitialDemoOrders(customerPhone: string, customerName = 'Customer'): ShopOrder[] {
  // STRICT RULE: "Customer new ah account open panunathum sample orders edhuvum vara kudathuu"
  // Never create sample or demo orders for any customer account
  return [];
}

export function updateOrderStatus(
  orderId: string,
  status: ShopOrderStatus,
  notes?: string
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return false;
    const orders: ShopOrder[] = JSON.parse(raw);
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return false;

    orders[idx] = {
      ...orders[idx],
      orderStatus: status,
      ...(notes ? { notes } : {}),
      ...(status === 'delivered' ? { paymentStatus: 'completed' } : {})
    };
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    return true;
  } catch (e) {
    console.error('Failed to update order status:', e);
    return false;
  }
}

export function deleteOrder(orderId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return false;
    const orders: ShopOrder[] = JSON.parse(raw);
    const filtered = orders.filter((o) => o.id !== orderId);
    if (filtered.length === orders.length) return false;
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch {
    return false;
  }
}

export function saveNewOrder(orderData: {
  customerPhone: string;
  customerName: string;
  items: CartItem[];
  subtotal: number;
  mrpTotal: number;
  savingsTotal: number;
  couponCode?: string;
  couponDiscount: number;
  pointsRedeemed?: number;
  pointsDiscount: number;
  deliveryFee: number;
  totalAmount: number;
  address: ShopDeliveryAddress;
  deliverySlot: string;
  paymentMethod: ShopPaymentMethod;
  notes?: string;
}): ShopOrder {
  const randomSuffix = Math.floor(10000 + Math.random() * 90000);
  const orderId = `SS-ORD-${randomSuffix}`;
  const scratchBillNo = `ORD${randomSuffix}`;

  const orderItems: ShopOrderItem[] = orderData.items.map((it) => {
    const isBulk = Boolean(
      it.variant.bulkPrice && it.quantity >= (it.variant.bulkMinQty || 3)
    );
    const unitPrice = isBulk ? it.variant.bulkPrice! : it.variant.price;

    return {
      productId: it.productId,
      productName: it.product.name,
      tamilName: it.product.tamilName,
      variantLabel: isBulk ? `${it.variant.label} (Bulk Rate)` : it.variant.label,
      price: unitPrice,
      mrp: it.variant.mrp,
      quantity: it.quantity,
      total: unitPrice * it.quantity,
      iconEmoji: it.product.imageEmoji || '🛒'
    };
  });

  const now = new Date();
  const deliveryEta = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours later

  const newOrder: ShopOrder = {
    id: orderId,
    customerPhone: orderData.customerPhone,
    customerName: orderData.customerName || 'Customer',
    items: orderItems,
    itemCount: orderItems.reduce((acc, i) => acc + i.quantity, 0),
    subtotal: orderData.subtotal,
    mrpTotal: orderData.mrpTotal,
    savingsTotal: orderData.savingsTotal,
    couponCode: orderData.couponCode,
    couponDiscount: orderData.couponDiscount,
    pointsRedeemed: orderData.pointsRedeemed || 0,
    pointsDiscount: orderData.pointsDiscount || 0,
    deliveryFee: orderData.deliveryFee,
    totalAmount: orderData.totalAmount,
    address: orderData.address,
    deliverySlot: orderData.deliverySlot,
    paymentMethod: orderData.paymentMethod,
    paymentStatus: orderData.paymentMethod === 'cod' ? 'cash_on_delivery' : 'completed',
    orderStatus: 'confirmed',
    createdAt: now.toISOString(),
    estimatedDeliveryTime: deliveryEta.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    notes: orderData.notes,
    scratchEligibleBillNo: scratchBillNo
  };

  if (typeof window !== 'undefined') {
    try {
      const existingRaw = localStorage.getItem(ORDERS_STORAGE_KEY);
      const ordersList: ShopOrder[] = existingRaw ? JSON.parse(existingRaw) : [];
      ordersList.unshift(newOrder);
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(ordersList));
      clearStoredCart(orderData.customerPhone);

      // Auto-award wallet points from ordered items
      const earnedWalletPoints = orderData.items.reduce((acc, it) => {
        return acc + (it.product.walletPoints || 0) * it.quantity;
      }, 0);

      if (earnedWalletPoints > 0 && orderData.customerPhone) {
        const cleanPhone = orderData.customerPhone.replace(/[^0-9]/g, '');
        const pointsKey = `ss_wallet_points_${cleanPhone}`;
        const prevPoints = Number(localStorage.getItem(pointsKey) || 0);
        localStorage.setItem(pointsKey, String(prevPoints + earnedWalletPoints));
        window.dispatchEvent(
          new CustomEvent('ss_wallet_points_awarded', {
            detail: { phone: cleanPhone, awarded: earnedWalletPoints, total: prevPoints + earnedWalletPoints }
          })
        );
      }
    } catch (e) {
      console.error('Failed to store order:', e);
    }
  }

  // Play celebration / success chime
  try {
    soundEffects.playConfettiFanfare();
  } catch {}

  return newOrder;
}

// Generate WhatsApp Order Message from customer to store
export function createWhatsAppOrderMessage(order: ShopOrder): string {
  let text = `🛍️ *SS SUPER MARKET - புதிய ஆன்லைன் ஆர்டர் (sssmart.in)* 🛍️\n\n`;
  text += `📦 *ஆர்டர் எண் (Order ID):* ${order.id}\n`;
  text += `👤 *வாடிக்கையாளர்:* ${order.customerName}\n`;
  text += `📱 *மொபைல்:* +91 ${order.customerPhone}\n`;
  text += `📍 *டெலிவரி முகவரி:* ${order.address.doorAndStreet}, ${order.address.areaLandmark}, ${order.address.city} - ${order.address.pincode}\n`;
  text += `⏰ *டெலிவரி நேரம்:* ${order.deliverySlot}\n\n`;
  text += `🛒 *பொருட்கள் விபரம் (Items):*\n`;

  order.items.forEach((it, idx) => {
    text += `${idx + 1}. ${it.productName} (${it.variantLabel}) x ${it.quantity} = ₹${it.total}\n`;
  });

  text += `\n💰 *பில் விபரம் (Bill Summary):*\n`;
  text += `• பொருட்கள் மொத்தம் (MRP): ₹${order.mrpTotal}\n`;
  text += `• ஸ்டோர் சேமிப்பு தள்ளுபடி: -₹${order.savingsTotal}\n`;
  if (order.couponDiscount > 0) {
    text += `• கூப்பன் தள்ளுபடி (${order.couponCode}): -₹${order.couponDiscount}\n`;
  }
  if (order.pointsDiscount > 0) {
    text += `• பாயிண்ட்ஸ் தள்ளுபடி (${order.pointsRedeemed} Pts): -₹${order.pointsDiscount}\n`;
  }
  text += `• டெலிவரி கட்டணம்: ${order.deliveryFee === 0 ? 'இலவசம் (FREE)' : `₹${order.deliveryFee}`}\n`;
  text += `⭐ *செலுத்த வேண்டிய மொத்த தொகை:* ₹${order.totalAmount}\n`;
  text += `💳 *பணம் செலுத்தும் முறை:* ${
    order.paymentMethod === 'cod'
      ? 'Cash on Delivery (டெலிவரியின் போது ரொக்கம்)'
      : order.paymentMethod === 'upi_qr'
      ? 'UPI / GPay / PhonePe'
      : 'Store Wallet Points'
  }\n\n`;
  text += `🎁 *ஸ்கிராட்ச் கார்டு தகுதி பில் எண்:* ${order.scratchEligibleBillNo || order.id}\n`;
  text += `அன்புடன் விரைவாக டெலிவரி செய்யுமாறு கேட்டுக்கொள்கிறேன். நன்றி!\n`;
  text += `Store: sssmart.in | Support: 72993 99199`;

  return text;
}

export function openWhatsAppForOrder(order: ShopOrder): void {
  const config = getStoreConfig();
  const phone = config.whatsappHelpline || '7299399199';
  const message = createWhatsAppOrderMessage(order);
  const url = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
}

// Generate Admin WhatsApp Dispatch / Update Message to Customer
export function createWhatsAppDispatchMessage(order: ShopOrder, newStatus?: ShopOrderStatus): string {
  const statusLabels: Record<ShopOrderStatus, string> = {
    pending: 'ஆர்டர் பெறப்பட்டது (Pending / Received)',
    confirmed: 'ஆர்டர் உறுதி செய்யப்பட்டது (Confirmed)',
    processing: 'பொருட்கள் தயார் செய்யப்படுகிறது (Processing)',
    packed: 'பொருட்கள் பேக் செய்யப்பட்டுவிட்டது (Packed & Ready)',
    out_for_delivery: 'டெலிவரிக்கு புறப்பட்டுவிட்டது (Out for Delivery 🚚)',
    delivered: 'வெற்றிகரமாக டெலிவரி செய்யப்பட்டது (Delivered ✅)',
    cancelled: 'ரத்து செய்யப்பட்டுள்ளது (Cancelled ❌)'
  };

  const status = newStatus || order.orderStatus;

  let text = `🛍️ *SS SUPER MARKET - ஆர்டர் நிலை அறிக்கை* 🛍️\n\n`;
  text += `வணக்கம் *${order.customerName}* அவர்களே,\n`;
  text += `தங்களின் ஆன்லைன் ஆர்டர் விவரம்:\n\n`;
  text += `📦 *ஆர்டர் எண் (Order ID):* ${order.id}\n`;
  text += `⚡ *தற்போதைய நிலை:* ${statusLabels[status]}\n`;
  text += `📍 *முகவரி:* ${order.address.doorAndStreet}, ${order.address.areaLandmark}\n`;
  text += `⏰ *டெலிவரி நேரம்:* ${order.deliverySlot}\n`;
  text += `💰 *பில் தொகை:* ₹${order.totalAmount} (${order.paymentMethod === 'cod' ? 'COD - ரொக்கம்' : 'Paid / Online'})\n\n`;

  if (status === 'out_for_delivery') {
    text += `🚚 எங்களின் டெலிவரி பார்ட்னர் உங்கள் இல்லத்திற்கு விரைந்து கொண்டிருக்கிறார்.\n`;
  } else if (status === 'delivered') {
    text += `🎉 பொருட்கள் உங்கள் வசம் ஒப்படைக்கப்பட்டது. எங்களை தேர்ந்தெடுத்தமைக்கு நன்றி!\n`;
  }

  if (order.scratchEligibleBillNo) {
    text += `🎁 தங்களின் அதிர்ஷ்ட ஸ்கிராட்ச் கார்டு எண்: *${order.scratchEligibleBillNo}*\n`;
    text += `ஆப்பில் சென்று உடனே ஸ்கிராட்ச் செய்து சிறப்பு பரிசுகளை வெல்லுங்கள்!\n\n`;
  }

  text += `📞 உதவிக்கு: +91 72993 99199 | sssmart.in`;
  return text;
}

export function openWhatsAppToCustomer(order: ShopOrder, status?: ShopOrderStatus): void {
  const cleanPhone = order.customerPhone.replace(/[^0-9]/g, '');
  const msg = createWhatsAppDispatchMessage(order, status);
  window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
}

// Export Orders to CSV
export function exportOrdersToCSV(orders: ShopOrder[]): void {
  if (!orders || orders.length === 0) {
    alert('No orders available to export.');
    return;
  }

  const headers = [
    'Order ID',
    'Date',
    'Customer Name',
    'Customer Phone',
    'Delivery Address',
    'Pincode',
    'Status',
    'Payment Mode',
    'Items Count',
    'Items Summary',
    'Subtotal (INR)',
    'Discount (INR)',
    'Delivery Fee (INR)',
    'Total Amount (INR)',
    'Scratch Card Bill No'
  ];

  const rows = orders.map((o) => {
    const itemsSummary = o.items.map((i) => `${i.productName} (${i.variantLabel}) x${i.quantity}`).join('; ');
    const fullAddress = `${o.address.doorAndStreet}, ${o.address.areaLandmark}, ${o.address.city}`.replace(/"/g, '""');
    const discount = (o.couponDiscount || 0) + (o.pointsDiscount || 0);

    return [
      o.id,
      new Date(o.createdAt).toLocaleString(),
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      `"${fullAddress}"`,
      o.address.pincode,
      o.orderStatus,
      o.paymentMethod,
      o.itemCount,
      `"${itemsSummary.replace(/"/g, '""')}"`,
      o.subtotal,
      discount,
      o.deliveryFee,
      o.totalAmount,
      o.scratchEligibleBillNo || ''
    ];
  });

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `SS_SuperMarket_Orders_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ==========================================
// BULK / WHOLESALE PRICING CALCULATION
// ==========================================

export function getEffectiveUnitPrice(
  variant: ProductVariant,
  quantity: number
): {
  unitPrice: number;
  isBulkApplied: boolean;
  unitSavings: number;
  totalSavings: number;
  minQtyNeeded: number;
} {
  const minQtyNeeded = variant.bulkMinQty || 3;
  const hasBulkPrice = Boolean(variant.bulkPrice && variant.bulkPrice < variant.price);

  if (hasBulkPrice && quantity >= minQtyNeeded) {
    const unitPrice = variant.bulkPrice!;
    const unitSavings = variant.price - unitPrice;
    return {
      unitPrice,
      isBulkApplied: true,
      unitSavings,
      totalSavings: unitSavings * quantity,
      minQtyNeeded,
    };
  }

  return {
    unitPrice: variant.price,
    isBulkApplied: false,
    unitSavings: 0,
    totalSavings: 0,
    minQtyNeeded,
  };
}

// ==========================================
// PRODUCT REVIEWS MANAGEMENT
// ==========================================

const REVIEWS_KEY_PREFIX = 'ss_product_reviews_';

export function getProductReviews(
  productId: string,
  initialReviews?: ProductReview[]
): ProductReview[] {
  if (typeof window === 'undefined') return initialReviews || [];
  try {
    const raw = localStorage.getItem(`${REVIEWS_KEY_PREFIX}${productId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // Fallback to sample verified reviews if none stored
    if (initialReviews && initialReviews.length > 0) {
      return initialReviews;
    }

    const defaultReviews: ProductReview[] = [
      {
        id: `rev-${productId}-1`,
        productId,
        authorName: 'Muruganandam S. (Salem)',
        rating: 5,
        comment: 'மிகவும் தரமான பொருள். பேக்கிங் அருமை மற்றும் 2 மணி நேரத்தில் டெலிவரி கிடைத்தது!',
        date: '2 days ago',
        verifiedPurchase: true,
      },
      {
        id: `rev-${productId}-2`,
        productId,
        authorName: 'Priya Venkatesh',
        rating: 5,
        comment: 'Fresh quality product at the best wholesale price compared to other shops.',
        date: '1 week ago',
        verifiedPurchase: true,
      },
    ];
    return defaultReviews;
  } catch {
    return initialReviews || [];
  }
}

export function addProductReview(
  productId: string,
  reviewData: Omit<ProductReview, 'id' | 'date'>
): ProductReview[] {
  const current = getProductReviews(productId);
  const newReview: ProductReview = {
    ...reviewData,
    id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    date: 'Just now',
    verifiedPurchase: true,
  };

  const updated = [newReview, ...current];
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`${REVIEWS_KEY_PREFIX}${productId}`, JSON.stringify(updated));

      // Recalculate and update product rating in products list
      const avg = updated.reduce((acc, r) => acc + r.rating, 0) / updated.length;
      updateProduct(productId, {
        rating: Number(avg.toFixed(1)),
        reviewCount: updated.length,
      });
    } catch (e) {
      console.error('Failed to save review:', e);
    }
  }
  return updated;
}

export { SHOP_CATEGORIES } from '../data/groceryProducts';

