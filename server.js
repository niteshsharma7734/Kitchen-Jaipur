import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_MENU,
  DEFAULT_REELS,
  DEFAULT_POSTERS,
  DEFAULT_SHORTS,
  DEFAULT_RECIPES,
  DEFAULT_SETTINGS,
} from './src/lib/defaultData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const DIST_DIR = path.join(__dirname, 'dist');
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3001);
const SESSION_COOKIE = 'ak_admin_session';

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const key = Buffer.from(keyHex, 'hex');
  if (derived.length !== key.length) return false;
  return crypto.timingSafeEqual(derived, key);
}

function createSampleOrders() {
  const now = Date.now();
  const mins = (m) => new Date(now - m * 60000).toISOString();
  return [
    {
      id: 'ord-seed-1',
      ref: 'AK-DEMO0001',
      customerName: 'Demo Customer 1',
      phone: '0000 0000001',
      mode: 'pickup',
      neighbourhood: '',
      preferredTime: '8–9 pm',
      notes: 'Less chilli on momos please, extra garlic dip',
      whatsappUpdates: true,
      items: [
        { id: 0, name: 'Tikka Macaroni', qty: 2, price: 399 },
        { id: 5, name: 'Chicken Fried Momos', qty: 1, price: 549 },
      ],
      estimatedTotal: 1347,
      hasUnpriced: false,
      status: 'preparing',
      createdAt: mins(18),
      updatedAt: mins(8),
    },
    {
      id: 'ord-seed-2',
      ref: 'AK-DEMO0002',
      customerName: 'Demo Customer 2',
      phone: '0000 0000002',
      mode: 'delivery',
      neighbourhood: 'Zone A',
      preferredTime: '9–10 pm',
      notes: 'Call on arrival',
      whatsappUpdates: true,
      items: [
        { id: 3, name: 'Fajita Macaroni', qty: 1, price: 449 },
        { id: 4, name: 'Chicken Chow Mein', qty: 1, price: 749 },
        { id: 12, name: 'Cold Drink · 500 ml', qty: 2, price: 69 },
      ],
      estimatedTotal: 1336,
      hasUnpriced: false,
      status: 'pending',
      createdAt: mins(7),
      updatedAt: mins(7),
    },
    {
      id: 'ord-seed-3',
      ref: 'AK-DEMO0003',
      customerName: 'Demo Customer 3',
      phone: '0000 0000003',
      mode: 'pickup',
      neighbourhood: '',
      preferredTime: '7–8 pm',
      notes: 'Extra napkins',
      whatsappUpdates: false,
      items: [
        { id: 2, name: 'Malai Botti Macaroni', qty: 1, price: 549 },
        { id: 10, name: 'Chicken Lasagna', qty: 1, price: 999 },
      ],
      estimatedTotal: 1548,
      hasUnpriced: false,
      status: 'ready',
      createdAt: mins(42),
      updatedAt: mins(4),
    },
    {
      id: 'ord-seed-4',
      ref: 'AK-DEMO0004',
      customerName: 'Demo Customer 4',
      phone: '0000 0000004',
      mode: 'pickup',
      neighbourhood: '',
      preferredTime: '6–7 pm',
      notes: '',
      whatsappUpdates: true,
      items: [
        { id: 5, name: 'Chicken Fried Momos', qty: 2, price: 549 },
        { id: 1, name: 'Achari Macaroni', qty: 1, price: 349 },
      ],
      estimatedTotal: 1447,
      hasUnpriced: false,
      status: 'completed',
      createdAt: mins(135),
      updatedAt: mins(92),
    },
    {
      id: 'ord-seed-5',
      ref: 'AK-DEMO0005',
      customerName: 'Demo Customer 5',
      phone: '0000 0000005',
      mode: 'delivery',
      neighbourhood: 'Zone B',
      preferredTime: 'Next available',
      notes: 'Please confirm fries price too',
      whatsappUpdates: true,
      items: [
        { id: 7, name: 'White Sauce Macaroni', qty: 1, price: 449 },
        { id: 19, name: 'AK’s Special Fries', qty: 1, price: 0 },
      ],
      estimatedTotal: 449,
      hasUnpriced: true,
      status: 'confirmed',
      createdAt: mins(29),
      updatedAt: mins(15),
    },
  ];
}

function createInitialStore() {
  return {
    version: 'v1-' + Date.now(),
    admin: {
      username: 'admin',
      passwordHash: hashPassword('admin123'),
      sessionSecret: crypto.randomBytes(32).toString('hex'),
    },
    categories: DEFAULT_CATEGORIES.slice(1), // exclude 'All'
    items: DEFAULT_MENU.map((d) => ({ ...d })),
    reels: DEFAULT_REELS.map((r) => ({ ...r })),
    posters: DEFAULT_POSTERS.map((p) => ({ ...p })),
    shorts: DEFAULT_SHORTS.map((s) => ({ ...s })),
    recipes: DEFAULT_RECIPES.map((r) => ({ ...r })),
    settings: { ...DEFAULT_SETTINGS },
    orders: createSampleOrders(),
    updatedAt: new Date().toISOString(),
  };
}

let store;
let lastStoreMtime = 0;

function loadStore() {
  if (fs.existsSync(STORE_PATH)) {
    try {
      const stat = fs.statSync(STORE_PATH);
      store = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      lastStoreMtime = stat.mtimeMs;
      if (!store.admin || !store.admin.sessionSecret) {
        store.admin = createInitialStore().admin;
      }
      if (!Array.isArray(store.orders)) store.orders = [];
      if (!Array.isArray(store.items)) store.items = DEFAULT_MENU;
      if (!Array.isArray(store.categories)) store.categories = DEFAULT_CATEGORIES.slice(1);
      return;
    } catch (err) {
      console.error('Failed to parse store.json, recreating:', err.message);
    }
  }
  store = createInitialStore();
  saveStore(false);
}

function reloadIfChanged() {
  if (!fs.existsSync(STORE_PATH)) {
    store = createInitialStore();
    saveStore(false);
    return;
  }
  try {
    const stat = fs.statSync(STORE_PATH);
    if (stat.mtimeMs !== lastStoreMtime) {
      loadStore();
    }
  } catch {
    // ignore
  }
}

function saveStore(bumpVersion = true) {
  if (bumpVersion) {
    store.version = 'v' + Date.now();
  }
  store.updatedAt = new Date().toISOString();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  try {
    lastStoreMtime = fs.statSync(STORE_PATH).mtimeMs;
  } catch {
    // ignore
  }
}

loadStore();

function signToken(username) {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', store.admin.sessionSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto
    .createHmac('sha256', store.admin.sessionSecret)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() > data.exp) return null;
    if (data.u !== store.admin.username) return null;
    return data;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return map;
}

function getAuthSession(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    const res = verifyToken(token);
    if (res) return res;
  }
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE]) {
    return verifyToken(cookies[SESSION_COOKIE]);
  }
  return null;
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function buildPublicPayload() {
  const customCategories = store.categories.filter((c) => !DEFAULT_CATEGORIES.slice(1).includes(c));
  return {
    version: store.version,
    categories: customCategories,
    allCategories: ['All', ...store.categories],
    items: store.items,
    reels: store.reels,
    posters: store.posters,
    shorts: store.shorts,
    recipes: store.recipes,
    settings: store.settings,
    updatedAt: store.updatedAt,
  };
}

function computeStats() {
  const orders = store.orders || [];
  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.estimatedTotal) || 0), 0);
  const byStatus = {
    pending: 0,
    confirmed: 0,
    preparing: 0,
    ready: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const o of orders) {
    byStatus[o.status] = (byStatus[o.status] || 0) + 1;
  }
  const dishCounts = new Map();
  for (const o of validOrders) {
    for (const it of o.items || []) {
      const key = it.name || 'Dish #' + it.id;
      const cur = dishCounts.get(key) || { name: key, qty: 0, revenue: 0 };
      cur.qty += Number(it.qty) || 0;
      cur.revenue += (Number(it.qty) || 0) * (Number(it.price) || 0);
      dishCounts.set(key, cur);
    }
  }
  const topDishes = [...dishCounts.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

  return {
    totalOrders: orders.length,
    activeOrders: byStatus.pending + byStatus.confirmed + byStatus.preparing + byStatus.ready,
    pendingOrders: byStatus.pending,
    completedOrders: byStatus.completed,
    totalRevenue,
    avgOrderValue: validOrders.length ? Math.round(totalRevenue / validOrders.length) : 0,
    totalDishes: store.items.length,
    soldOutDishes: store.items.filter((i) => i.unavailable).length,
    pricedDishes: store.items.filter((i) => i.price > 0).length,
    featuredDishes: store.items.filter((i) => i.featured).length,
    totalReels: store.reels.length,
    totalRecipes: store.recipes.length,
    byStatus,
    topDishes,
  };
}

function listAvailableAssets() {
  const realDir = path.join(PUBLIC_DIR, 'real');
  const realFiles = fs.existsSync(realDir)
    ? fs
        .readdirSync(realDir)
        .filter((f) => /\.(webp|png|jpg|jpeg|gif)$/i.test(f))
        .map((f) => `/real/${f}`)
    : [];
  const uploadedFiles = fs.existsSync(UPLOADS_DIR)
    ? fs
        .readdirSync(UPLOADS_DIR)
        .filter((f) => /\.(webp|png|jpg|jpeg|gif)$/i.test(f))
        .map((f) => `/uploads/${f}`)
    : [];
  return { real: realFiles, uploads: uploadedFiles };
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function serveStaticFile(filePath, res) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const method = req.method || 'GET';

  // CORS for dev
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    reloadIfChanged();
    // Public API
    if (pathname === '/api/menu' && method === 'GET') {
      return sendJson(res, 200, buildPublicPayload());
    }

    if (pathname === '/api/orders' && method === 'POST') {
      const body = await readJsonBody(req);
      const customerName = String(body.customerName || '').trim().slice(0, 64);
      if (!customerName) return sendJson(res, 400, { error: 'Customer name is required' });
      const itemsInput = Array.isArray(body.items) ? body.items : [];
      if (!itemsInput.length) return sendJson(res, 400, { error: 'Order must contain at least one item' });

      const cleanItems = itemsInput
        .map((row) => {
          const found = store.items.find((d) => Number(d.id) === Number(row.id));
          if (!found) return null;
          const qty = Math.max(1, Math.min(99, Math.round(Number(row.qty) || 1)));
          return { id: found.id, name: found.name, qty, price: Number(found.price) || 0 };
        })
        .filter(Boolean);

      if (!cleanItems.length) return sendJson(res, 400, { error: 'No valid dishes in order' });

      const estimatedTotal = cleanItems.reduce((sum, it) => sum + it.price * it.qty, 0);
      const hasUnpriced = cleanItems.some((it) => !it.price);
      const ref = body.ref && /^AK-[A-Z0-9]{6,10}$/.test(String(body.ref))
        ? String(body.ref)
        : 'AK-' + crypto.randomUUID().slice(0, 8).toUpperCase();

      const order = {
        id: 'ord-' + crypto.randomUUID().slice(0, 8),
        ref,
        customerName,
        phone: String(body.phone || '').trim().slice(0, 32),
        mode: body.mode === 'delivery' ? 'delivery' : 'pickup',
        neighbourhood: String(body.neighbourhood || '').trim().slice(0, 64),
        preferredTime: String(body.preferredTime || 'Next available').trim().slice(0, 40),
        notes: String(body.notes || '').trim().slice(0, 200),
        whatsappUpdates: Boolean(body.whatsappUpdates),
        items: cleanItems,
        estimatedTotal,
        hasUnpriced,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.orders.unshift(order);
      saveStore(false);
      return sendJson(res, 201, { ok: true, order });
    }

    // Auth endpoints
    if (pathname === '/api/admin/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (username !== store.admin.username || !verifyPassword(password, store.admin.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid username or password' });
      }
      const token = signToken(username);
      return sendJson(
        res,
        200,
        { ok: true, username, token },
        {
          'Set-Cookie': `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}`,
        }
      );
    }

    if (pathname === '/api/admin/logout' && method === 'POST') {
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` }
      );
    }

    // Protected Admin API
    if (pathname.startsWith('/api/admin/')) {
      const session = getAuthSession(req);
      if (!session) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }

      if (pathname === '/api/admin/me' && method === 'GET') {
        return sendJson(res, 200, { ok: true, username: session.u });
      }

      if (pathname === '/api/admin/store' && method === 'GET') {
        return sendJson(res, 200, {
          version: store.version,
          username: store.admin.username,
          categories: store.categories,
          items: store.items,
          reels: store.reels,
          posters: store.posters,
          shorts: store.shorts,
          recipes: store.recipes,
          settings: store.settings,
          orders: store.orders,
          stats: computeStats(),
          assets: listAvailableAssets(),
          updatedAt: store.updatedAt,
        });
      }

      if (pathname === '/api/admin/assets' && method === 'GET') {
        return sendJson(res, 200, listAvailableAssets());
      }

      // Menu CRUD
      if (pathname === '/api/admin/menu' && method === 'POST') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (!name) return sendJson(res, 400, { error: 'Dish name is required' });
        const group = String(body.group || store.categories[0] || 'Macaroni').trim();
        if (group && group !== 'All' && !store.categories.includes(group)) {
          store.categories.push(group);
        }
        const nextId = store.items.reduce((m, it) => Math.max(m, Number(it.id) || 0), -1) + 1;
        const dish = {
          id: nextId,
          name,
          price: Math.max(0, Math.round(Number(body.price) || 0)),
          ...(Number(body.boardPrice) > 0 ? { boardPrice: Math.round(Number(body.boardPrice)) } : {}),
          desc: String(body.desc || '').trim(),
          group,
          source: String(body.source || '').trim(),
          note: String(body.note || 'Added via Kitchen Admin.').trim(),
          ...(body.image ? { image: String(body.image).trim() } : {}),
          featured: Boolean(body.featured),
          unavailable: Boolean(body.unavailable),
          custom: true,
        };
        store.items.push(dish);
        saveStore(true);
        return sendJson(res, 201, { ok: true, dish, version: store.version });
      }

      const menuMatch = pathname.match(/^\/api\/admin\/menu\/(\d+)$/);
      if (menuMatch && method === 'PUT') {
        const id = Number(menuMatch[1]);
        const idx = store.items.findIndex((d) => Number(d.id) === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Dish not found' });
        const body = await readJsonBody(req);
        const existing = store.items[idx];
        const nextGroup = body.group !== undefined ? String(body.group).trim() : existing.group;
        if (nextGroup && nextGroup !== 'All' && !store.categories.includes(nextGroup)) {
          store.categories.push(nextGroup);
        }
        const updated = {
          ...existing,
          name: body.name !== undefined ? String(body.name).trim() || existing.name : existing.name,
          price: body.price !== undefined ? Math.max(0, Math.round(Number(body.price) || 0)) : existing.price,
          desc: body.desc !== undefined ? String(body.desc).trim() : existing.desc,
          group: nextGroup,
          source: body.source !== undefined ? String(body.source).trim() : existing.source,
          note: body.note !== undefined ? String(body.note).trim() : existing.note,
          featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
          unavailable: body.unavailable !== undefined ? Boolean(body.unavailable) : existing.unavailable,
        };
        if (body.boardPrice !== undefined) {
          const bp = Number(body.boardPrice);
          if (bp > 0) updated.boardPrice = Math.round(bp);
          else delete updated.boardPrice;
        }
        if (body.image !== undefined) {
          const img = String(body.image || '').trim();
          if (img) updated.image = img;
          else delete updated.image;
        }
        store.items[idx] = updated;
        saveStore(true);
        return sendJson(res, 200, { ok: true, dish: updated, version: store.version });
      }

      if (menuMatch && method === 'DELETE') {
        const id = Number(menuMatch[1]);
        const prevLen = store.items.length;
        store.items = store.items.filter((d) => Number(d.id) !== id);
        if (store.items.length === prevLen) return sendJson(res, 404, { error: 'Dish not found' });
        store.settings.heroIds = (store.settings.heroIds || []).filter((x) => x !== id);
        store.settings.stallPickIds = (store.settings.stallPickIds || []).filter((x) => x !== id);
        saveStore(true);
        return sendJson(res, 200, { ok: true, version: store.version });
      }

      // Categories
      if (pathname === '/api/admin/categories' && method === 'PUT') {
        const body = await readJsonBody(req);
        const list = Array.isArray(body.categories)
          ? [...new Set(body.categories.map((c) => String(c).trim()).filter((c) => c && c !== 'All'))]
          : [];
        if (!list.length) return sendJson(res, 400, { error: 'At least one category is required' });
        store.categories = list;
        saveStore(true);
        return sendJson(res, 200, { ok: true, categories: store.categories, version: store.version });
      }

      // Orders
      if (pathname === '/api/admin/orders' && method === 'GET') {
        return sendJson(res, 200, { orders: store.orders, stats: computeStats() });
      }

      if (pathname === '/api/admin/orders' && method === 'POST') {
        const body = await readJsonBody(req);
        const customerName = String(body.customerName || 'Walk-in customer').trim();
        const items = (Array.isArray(body.items) ? body.items : []).map((it) => ({
          id: Number(it.id) || 0,
          name: String(it.name || 'Item'),
          qty: Math.max(1, Math.round(Number(it.qty) || 1)),
          price: Math.max(0, Math.round(Number(it.price) || 0)),
        }));
        if (!items.length) return sendJson(res, 400, { error: 'Select at least one dish' });
        const estimatedTotal = items.reduce((s, it) => s + it.qty * it.price, 0);
        const order = {
          id: 'ord-' + crypto.randomUUID().slice(0, 8),
          ref: 'AK-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
          customerName,
          phone: String(body.phone || '').trim(),
          mode: body.mode === 'delivery' ? 'delivery' : 'pickup',
          neighbourhood: String(body.neighbourhood || '').trim(),
          preferredTime: String(body.preferredTime || 'Next available').trim(),
          notes: String(body.notes || '').trim(),
          whatsappUpdates: Boolean(body.whatsappUpdates),
          items,
          estimatedTotal,
          hasUnpriced: items.some((it) => !it.price),
          status: ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'].includes(body.status)
            ? body.status
            : 'confirmed',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        store.orders.unshift(order);
        saveStore(false);
        return sendJson(res, 201, { ok: true, order, stats: computeStats() });
      }

      const ordMatch = pathname.match(/^\/api\/admin\/orders\/([a-zA-Z0-9_-]+)$/);
      if (ordMatch && method === 'PATCH') {
        const id = ordMatch[1];
        const order = store.orders.find((o) => o.id === id);
        if (!order) return sendJson(res, 404, { error: 'Order not found' });
        const body = await readJsonBody(req);
        const allowed = ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
        if (body.status && allowed.includes(body.status)) {
          order.status = body.status;
        }
        if (body.notes !== undefined) order.notes = String(body.notes).trim();
        if (body.preferredTime !== undefined) order.preferredTime = String(body.preferredTime).trim();
        order.updatedAt = new Date().toISOString();
        saveStore(false);
        return sendJson(res, 200, { ok: true, order, stats: computeStats() });
      }

      if (ordMatch && method === 'DELETE') {
        const id = ordMatch[1];
        const before = store.orders.length;
        store.orders = store.orders.filter((o) => o.id !== id);
        if (store.orders.length === before) return sendJson(res, 404, { error: 'Order not found' });
        saveStore(false);
        return sendJson(res, 200, { ok: true, stats: computeStats() });
      }

      // Reels / Posters / Shorts
      if (pathname === '/api/admin/reels' && method === 'PUT') {
        const body = await readJsonBody(req);
        if (Array.isArray(body.reels)) store.reels = body.reels;
        if (Array.isArray(body.posters)) store.posters = body.posters;
        if (Array.isArray(body.shorts)) store.shorts = body.shorts;
        saveStore(true);
        return sendJson(res, 200, { ok: true, reels: store.reels, posters: store.posters, shorts: store.shorts });
      }

      // Recipes
      if (pathname === '/api/admin/recipes' && method === 'PUT') {
        const body = await readJsonBody(req);
        if (Array.isArray(body.recipes)) store.recipes = body.recipes;
        saveStore(true);
        return sendJson(res, 200, { ok: true, recipes: store.recipes });
      }

      // Settings
      if (pathname === '/api/admin/settings' && method === 'PUT') {
        const body = await readJsonBody(req);
        store.settings = { ...store.settings, ...body };
        saveStore(true);
        return sendJson(res, 200, { ok: true, settings: store.settings, version: store.version });
      }

      // Password change
      if (pathname === '/api/admin/password' && method === 'POST') {
        const body = await readJsonBody(req);
        const current = String(body.currentPassword || '');
        const nextPass = String(body.newPassword || '');
        const nextUser = String(body.newUsername || store.admin.username).trim();
        if (!verifyPassword(current, store.admin.passwordHash)) {
          return sendJson(res, 400, { error: 'Current password is incorrect' });
        }
        if (nextPass.length < 6) {
          return sendJson(res, 400, { error: 'New password must be at least 6 characters' });
        }
        store.admin.username = nextUser || store.admin.username;
        store.admin.passwordHash = hashPassword(nextPass);
        saveStore(false);
        const token = signToken(store.admin.username);
        return sendJson(
          res,
          200,
          { ok: true, username: store.admin.username, token },
          {
            'Set-Cookie': `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}`,
          }
        );
      }

      // Upload image (base64 data URL)
      if (pathname === '/api/admin/upload' && method === 'POST') {
        const body = await readJsonBody(req, 8 * 1024 * 1024);
        const dataUrl = String(body.dataUrl || '');
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
        if (!match) {
          return sendJson(res, 400, { error: 'Only PNG, JPG, WEBP, or GIF images are allowed' });
        }
        const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
        const buf = Buffer.from(match[2], 'base64');
        if (buf.length > 5 * 1024 * 1024) {
          return sendJson(res, 400, { error: 'Image must be smaller than 5 MB' });
        }
        const fname = `${Date.now()}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
        fs.writeFileSync(path.join(UPLOADS_DIR, fname), buf);
        return sendJson(res, 201, { ok: true, url: `/uploads/${fname}` });
      }

      // Export / Import / Reset
      if (pathname === '/api/admin/export' && method === 'GET') {
        const { admin: _omit, ...safe } = store;
        return sendJson(res, 200, safe, {
          'Content-Disposition': 'attachment; filename="kitchen-backup.json"',
        });
      }

      if (pathname === '/api/admin/import' && method === 'POST') {
        const body = await readJsonBody(req, 10 * 1024 * 1024);
        if (!Array.isArray(body.items) || !Array.isArray(body.categories)) {
          return sendJson(res, 400, { error: 'Invalid backup file format' });
        }
        store.items = body.items;
        store.categories = body.categories;
        if (Array.isArray(body.reels)) store.reels = body.reels;
        if (Array.isArray(body.posters)) store.posters = body.posters;
        if (Array.isArray(body.shorts)) store.shorts = body.shorts;
        if (Array.isArray(body.recipes)) store.recipes = body.recipes;
        if (body.settings && typeof body.settings === 'object') store.settings = { ...DEFAULT_SETTINGS, ...body.settings };
        if (Array.isArray(body.orders)) store.orders = body.orders;
        saveStore(true);
        return sendJson(res, 200, { ok: true, version: store.version });
      }

      if (pathname === '/api/admin/reset' && method === 'POST') {
        const body = await readJsonBody(req);
        const keepOrders = body.keepOrders !== false;
        const prevOrders = store.orders;
        const prevAdmin = store.admin;
        store = createInitialStore();
        store.admin = prevAdmin;
        if (keepOrders) store.orders = prevOrders;
        saveStore(true);
        return sendJson(res, 200, { ok: true, version: store.version });
      }

      return sendJson(res, 404, { error: 'Admin endpoint not found' });
    }

    // Serve uploaded files
    if (pathname.startsWith('/uploads/')) {
      const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
      const full = path.join(PUBLIC_DIR, safeRel);
      if (full.startsWith(UPLOADS_DIR) && fs.existsSync(full) && fs.statSync(full).isFile()) {
        return serveStaticFile(full, res);
      }
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    // Serve production build from dist/
    if (fs.existsSync(DIST_DIR)) {
      const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
      const candidate = path.join(DIST_DIR, safeRel === '/' ? 'index.html' : safeRel);
      if (candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return serveStaticFile(candidate, res);
      }
      const fallback = path.join(DIST_DIR, 'index.html');
      if (fs.existsSync(fallback)) {
        return serveStaticFile(fallback, res);
      }
    }

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('AK’s Kitchen API running on port ' + PORT + '. Run `npm run build` to serve the web app.');
  } catch (err) {
    console.error('Server error:', err);
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`AK's Kitchen server listening at http://localhost:${PORT}`);
});
