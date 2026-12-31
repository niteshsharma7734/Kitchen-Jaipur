import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Tags,
  Film,
  BookOpen,
  Settings,
  LogOut,
  ExternalLink,
  Plus,
  Search,
  Pencil,
  Trash2,
  Star,
  Upload,
  Download,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Menu,
  X,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { adminApi, fileToDataUrl, setAdminToken } from '../lib/api.js';
import { formatPkr, isDummyPhone } from '../lib/defaultData.js';

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function downloadCsv(orders) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [
    ['Ref', 'Date', 'Customer', 'Phone', 'Mode', 'Area', 'Time', 'Status', 'Total PKR', 'Items', 'Notes'],
    ...orders.map((o) => [
      o.ref,
      o.createdAt,
      o.customerName,
      o.phone || '',
      o.mode,
      o.neighbourhood || '',
      o.preferredTime || '',
      o.status,
      o.estimatedTotal || 0,
      (o.items || []).map((i) => `${i.qty}x ${i.name}`).join('; '),
      o.notes || '',
    ]),
  ];
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `kitchen-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ==================== LOGIN VIEW ==================== */
function LoginView({ onSuccess }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const res = await adminApi.login(username, password);
      if (res.token) setAdminToken(res.token);
      onSuccess();
    } catch (error) {
      setErr(error.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="akAdmin">
      <div className="akLoginWrap">
        <div className="akLoginCard">
          <div className="akLoginBrand">
            <img src="/ak-logo.jpg" alt="AK’s Kitchen" />
            <div>
              <h1>Admin Console</h1>
              <p>AK’s Kitchen · Stall Manager</p>
            </div>
          </div>

          {err && <div className="akErrorBox" role="alert">{err}</div>}

          <form onSubmit={submit}>
            <label>
              Username
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button type="submit" className="akBtn akBtnPrimary" style={{ width: '100%', padding: '12px' }} disabled={busy}>
              <Lock size={16} />
              {busy ? 'Signing in…' : 'Sign in to Admin Panel'}
            </button>
          </form>

          <div className="akLoginHint">
            <b>Demo credentials:</b> Username <code>admin</code> · Password <code>admin123</code>
            <br />
            Change your password anytime inside <b>Settings → Security</b>.
          </div>

          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <Link to="/" style={{ fontSize: 13, fontWeight: 700, textDecoration: 'underline' }}>
              ← Back to storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== DISH MODAL ==================== */
function DishModal({ dish, categories, assets, onClose, onSave, toast }) {
  const isNew = !dish || dish.id === undefined;
  const [form, setForm] = useState({
    name: dish?.name || '',
    price: dish?.price ?? 0,
    boardPrice: dish?.boardPrice ?? '',
    group: dish?.group || categories[0] || 'Macaroni',
    desc: dish?.desc || '',
    note: dish?.note || '',
    source: dish?.source || '',
    image: dish?.image || '',
    featured: Boolean(dish?.featured),
    unavailable: Boolean(dish?.unavailable),
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await adminApi.uploadImage(file.name, dataUrl);
      setForm((f) => ({ ...f, image: res.url }));
      toast('Image uploaded successfully!');
    } catch (err) {
      toast(err.message || 'Image upload failed', true);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price) || 0,
        boardPrice: form.boardPrice === '' ? 0 : Number(form.boardPrice) || 0,
      };
      if (isNew) {
        await adminApi.createDish(payload);
        toast(`Added "${form.name}" to the menu!`);
      } else {
        await adminApi.updateDish(dish.id, payload);
        toast(`Updated "${form.name}"!`);
      }
      onSave();
    } catch (err) {
      toast(err.message || 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  const allImages = [...(assets?.uploads || []), ...(assets?.real || [])];

  return (
    <div className="akModalBackdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="akModal" role="dialog" aria-label={isNew ? 'Add dish' : 'Edit dish'}>
        <div className="akModalHead">
          <h3>{isNew ? 'Add new dish' : `Edit: ${dish.name}`}</h3>
          <button type="button" className="akBtn akBtnSm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="akFormGrid">
            <label className="akField full">
              Dish name *
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Cheese Burst Macaroni"
              />
            </label>

            <label className="akField">
              Category *
              <select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <label className="akField">
              Price (PKR)
              <input
                type="number"
                min="0"
                step="1"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
              <small>Set 0 to show “Ask stall”</small>
            </label>

            <label className="akField">
              Stall board price (optional)
              <input
                type="number"
                min="0"
                step="1"
                value={form.boardPrice}
                placeholder="Leave blank if same"
                onChange={(e) => setForm({ ...form, boardPrice: e.target.value })}
              />
            </label>

            <label className="akField">
              Source post URL (optional)
              <input
                type="url"
                value={form.source}
                placeholder="https://..."
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              />
            </label>

            <label className="akField full">
              Description
              <textarea
                rows={2}
                value={form.desc}
                onChange={(e) => setForm({ ...form, desc: e.target.value })}
                placeholder="Short appetizing description shown on menu card"
              />
            </label>

            <label className="akField full">
              Menu note (optional)
              <input
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="e.g. Price shown on stall board."
              />
            </label>

            <div className="akField full">
              Dish photo
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  style={{ flex: 1, minWidth: 180 }}
                  value={form.image}
                  placeholder="/real/0.webp or upload below"
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                />
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
                <button
                  type="button"
                  className="akBtn"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={15} />
                  {uploading ? 'Uploading…' : 'Upload photo'}
                </button>
                {form.image && (
                  <button type="button" className="akBtn akBtnSm" onClick={() => setForm({ ...form, image: '' })}>
                    Clear
                  </button>
                )}
              </div>
              {allImages.length > 0 && (
                <div className="akAssetGrid" aria-label="Pick existing photo">
                  {allImages.slice(0, 18).map((src) => (
                    <button
                      type="button"
                      key={src}
                      className="akAssetBtn"
                      data-selected={form.image === src}
                      onClick={() => setForm({ ...form, image: src })}
                      title={src}
                    >
                      <img src={src} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="akField full">
              Visibility &amp; Status
              <div className="akToggleRow">
                <label>
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  Featured in Home “Stall picks”
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={form.unavailable}
                    onChange={(e) => setForm({ ...form, unavailable: e.target.checked })}
                  />
                  Mark as Sold out
                </label>
              </div>
            </div>
          </div>

          <div className="akModalFoot">
            <button type="button" className="akBtn" onClick={onClose}>Cancel</button>
            <button type="submit" className="akBtn akBtnPrimary" disabled={saving}>
              {saving ? 'Saving…' : isNew ? 'Add dish' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ==================== NEW ORDER MODAL ==================== */
function NewOrderModal({ menu, onClose, onSave, toast }) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [mode, setMode] = useState('pickup');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [preferredTime, setPreferredTime] = useState('Next available');
  const [status, setStatus] = useState('confirmed');
  const [notes, setNotes] = useState('');
  const [selected, setSelected] = useState({});
  const [saving, setSaving] = useState(false);

  const items = menu
    .filter((d) => selected[d.id] > 0)
    .map((d) => ({ id: d.id, name: d.name, price: d.price, qty: selected[d.id] }));
  const total = items.reduce((s, it) => s + it.price * it.qty, 0);

  const adjust = (id, delta) => {
    setSelected((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (!next) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!items.length) return toast('Pick at least one dish for the order', true);
    setSaving(true);
    try {
      await adminApi.createOrder({
        customerName,
        phone,
        mode,
        neighbourhood,
        preferredTime,
        status,
        notes,
        items,
      });
      toast('Manual order added!');
      onSave();
    } catch (err) {
      toast(err.message || 'Could not create order', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="akModalBackdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="akModal" role="dialog" aria-label="Create manual order">
        <div className="akModalHead">
          <h3>Create manual order</h3>
          <button type="button" className="akBtn akBtnSm" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="akFormGrid">
            <label className="akField">
              Customer name *
              <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Walk-in / WhatsApp name" />
            </label>
            <label className="akField">
              Phone
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0000 0000000" />
            </label>
            <label className="akField">
              Order type
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="pickup">Pickup</option>
                <option value="delivery">Delivery</option>
              </select>
            </label>
            <label className="akField">
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </label>
            {mode === 'delivery' && (
              <label className="akField full">
                Area / Neighbourhood
                <input value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} placeholder="e.g. Zone A" />
              </label>
            )}
            <label className="akField">
              Preferred time
              <select value={preferredTime} onChange={(e) => setPreferredTime(e.target.value)}>
                {['Next available', '6–7 pm', '7–8 pm', '8–9 pm', '9–10 pm', '10–11 pm'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="akField">
              Notes
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
            </label>
            <div className="akField full">
              Select dishes ({items.reduce((s, i) => s + i.qty, 0)} selected · {formatPkr(total)})
              <div style={{ maxHeight: 220, overflowY: 'auto', border: '1.5px solid #e4dac2', borderRadius: 10, padding: 8, background: '#fff' }}>
                {menu.map((d) => (
                  <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 4px', borderBottom: '1px solid #f2ead8' }}>
                    <div>
                      <b style={{ fontSize: 13 }}>{d.name}</b>{' '}
                      <small style={{ color: '#6b6252' }}>{formatPkr(d.price)}</small>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button type="button" className="akBtn akBtnSm" onClick={() => adjust(d.id, -1)}>-</button>
                      <span style={{ minWidth: 18, textAlign: 'center', fontWeight: 700 }}>{selected[d.id] || 0}</span>
                      <button type="button" className="akBtn akBtnSm" onClick={() => adjust(d.id, 1)}>+</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="akModalFoot">
            <button type="button" className="akBtn" onClick={onClose}>Cancel</button>
            <button type="submit" className="akBtn akBtnPrimary" disabled={saving}>
              {saving ? 'Creating…' : `Create order (${formatPkr(total)})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ==================== MAIN ADMIN PAGE ==================== */
export function AdminPage() {
  const [auth, setAuth] = useState('checking'); // checking | logged_out | logged_in
  const [tab, setTab] = useState('overview');
  const [sideOpen, setSideOpen] = useState(false);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Filters & modals
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('all');
  const [viewOrder, setViewOrder] = useState(null);
  const [newOrderOpen, setNewOrderOpen] = useState(false);

  const [menuSearch, setMenuSearch] = useState('');
  const [menuCat, setMenuCat] = useState('All');
  const [menuStatusFilter, setMenuStatusFilter] = useState('all');
  const [editingDish, setEditingDish] = useState(null);

  // Editable local states for Categories / Reels / Recipes / Settings
  const [catDraft, setCatDraft] = useState([]);
  const [newCatName, setNewCatName] = useState('');
  const [reelsDraft, setReelsDraft] = useState([]);
  const [postersDraft, setPostersDraft] = useState([]);
  const [shortsDraft, setShortsDraft] = useState([]);
  const [recipesDraft, setRecipesDraft] = useState([]);
  const [settingsDraft, setSettingsDraft] = useState({});
  const [pwForm, setPwForm] = useState({ currentPassword: '', newUsername: 'admin', newPassword: '' });
  const importRef = useRef(null);

  const toast = useCallback((msg, isError = false) => {
    setToastMsg({ msg, isError });
    window.setTimeout(() => {
      setToastMsg((cur) => (cur?.msg === msg ? null : cur));
    }, 3200);
  }, []);

  const loadStore = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getStore();
      setStore(data);
      setCatDraft(data.categories || []);
      setReelsDraft(data.reels || []);
      setPostersDraft(data.posters || []);
      setShortsDraft(data.shorts || []);
      setRecipesDraft(data.recipes || []);
      setSettingsDraft(data.settings || {});
      setPwForm((p) => ({ ...p, newUsername: data.username || 'admin' }));
      setAuth('logged_in');
    } catch (err) {
      if (err.status === 401) {
        setAuth('logged_out');
      } else {
        toast(err.message || 'Failed to load admin data', true);
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  const handleLogout = async () => {
    try {
      await adminApi.logout();
    } catch {
      // ignore
    }
    setAdminToken('');
    setStore(null);
    setAuth('logged_out');
  };

  const handleOrderStatus = async (orderId, nextStatus) => {
    try {
      const res = await adminApi.updateOrder(orderId, { status: nextStatus });
      setStore((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? res.order : o)),
        stats: res.stats,
      }));
      if (viewOrder?.id === orderId) setViewOrder(res.order);
      toast(`Order moved to ${STATUS_LABELS[nextStatus]}`);
    } catch (err) {
      toast(err.message, true);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Delete this order permanently?')) return;
    try {
      const res = await adminApi.deleteOrder(orderId);
      setStore((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== orderId),
        stats: res.stats,
      }));
      setViewOrder(null);
      toast('Order deleted');
    } catch (err) {
      toast(err.message, true);
    }
  };

  const handleToggleDish = async (dish, field) => {
    try {
      await adminApi.updateDish(dish.id, { [field]: !dish[field] });
      toast(`Updated "${dish.name}"`);
      await loadStore();
    } catch (err) {
      toast(err.message, true);
    }
  };

  const handleDeleteDish = async (dish) => {
    if (!window.confirm(`Delete "${dish.name}" from the menu?`)) return;
    try {
      await adminApi.deleteDish(dish.id);
      toast(`Deleted "${dish.name}"`);
      await loadStore();
    } catch (err) {
      toast(err.message, true);
    }
  };

  const handleStoreStatusQuick = async (nextStatus) => {
    try {
      const res = await adminApi.saveSettings({ storeStatus: nextStatus });
      setStore((prev) => ({ ...prev, settings: res.settings }));
      setSettingsDraft(res.settings);
      toast(`Store marked as ${nextStatus.toUpperCase()}`);
    } catch (err) {
      toast(err.message, true);
    }
  };

  const filteredOrders = useMemo(() => {
    const list = store?.orders || [];
    const q = menuTrim(orderSearch);
    return list.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (!q) return true;
      const itemsText = (o.items || []).map((i) => i.name).join(' ');
      return `${o.ref} ${o.customerName} ${o.phone} ${o.neighbourhood} ${itemsText}`.toLowerCase().includes(q);
    });
  }, [store?.orders, orderSearch, orderFilter]);

  const filteredMenu = useMemo(() => {
    const list = store?.items || [];
    const q = menuTrim(menuSearch);
    return list.filter((d) => {
      if (menuCat !== 'All' && d.group !== menuCat) return false;
      if (menuStatusFilter === 'available' && d.unavailable) return false;
      if (menuStatusFilter === 'soldout' && !d.unavailable) return false;
      if (menuStatusFilter === 'featured' && !d.featured) return false;
      if (!q) return true;
      return `${d.name} ${d.desc} ${d.group}`.toLowerCase().includes(q);
    });
  }, [store?.items, menuSearch, menuCat, menuStatusFilter]);

  if (auth === 'checking') {
    return (
      <div className="akAdmin">
        <div className="akLoginWrap">
          <div className="akLoginCard" style={{ textAlign: 'center' }}>
            <img src="/ak-logo.jpg" alt="" width={60} height={60} style={{ borderRadius: '50%', marginBottom: 12 }} />
            <h2 style={{ fontFamily: 'Anton, sans-serif', fontSize: 26 }}>Loading Admin…</h2>
          </div>
        </div>
      </div>
    );
  }

  if (auth === 'logged_out' || !store) {
    return <LoginView onSuccess={loadStore} />;
  }

  const stats = store.stats || {};
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: stats.pendingOrders || 0 },
    { id: 'menu', label: 'Menu Items', icon: UtensilsCrossed, badge: stats.totalDishes || 0 },
    { id: 'categories', label: 'Categories', icon: Tags, badge: store.categories.length },
    { id: 'reels', label: 'Reels & Media', icon: Film, badge: store.reels.length },
    { id: 'recipes', label: 'Recipes', icon: BookOpen, badge: store.recipes.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeNav = navItems.find((n) => n.id === tab);

  return (
    <div className="akAdmin">
      <div className="akShell">
        <div
          className={`akSideOverlay ${sideOpen ? 'open' : ''}`}
          onClick={() => setSideOpen(false)}
        />
        <aside className={`akSidebar ${sideOpen ? 'open' : ''}`}>
          <div className="akSideBrand">
            <img src="/ak-logo.jpg" alt="AK’s Kitchen" />
            <div>
              <b>AK’s</b>
              <small>Kitchen Admin</small>
            </div>
          </div>

          <nav className="akNav" aria-label="Admin navigation">
            {navItems.map(({ id, label, icon: Icon, badge }) => (
              <button
                key={id}
                type="button"
                data-active={tab === id}
                onClick={() => {
                  setTab(id);
                  setSideOpen(false);
                }}
              >
                <span>
                  <Icon size={17} />
                  {label}
                </span>
                {badge !== undefined && <span className="akBadge">{badge}</span>}
              </button>
            ))}
          </nav>

          <div className="akSideFoot">
            <Link to="/" target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              View Live Storefront
            </Link>
            <button type="button" onClick={handleLogout}>
              <LogOut size={15} />
              Sign out ({store.username})
            </button>
          </div>
        </aside>

        <div className="akMain">
          <header className="akTopbar">
            <div className="akTopLeft">
              <button type="button" className="akMenuBtn" aria-label="Open menu" onClick={() => setSideOpen(true)}>
                <Menu size={20} />
              </button>
              <div>
                <h1>{activeNav?.label}</h1>
                <p>Last synced: {fmtTime(store.updatedAt)}</p>
              </div>
            </div>
            <div className="akTopActions">
              <span className="akStatusPill" data-status={store.settings?.storeStatus || 'open'}>
                ● {store.settings?.storeStatus || 'open'}
              </span>
              <button type="button" className="akBtn akBtnSm" onClick={loadStore} disabled={loading}>
                <RefreshCw size={14} />
                Refresh
              </button>
              <Link to="/menu" target="_blank" rel="noreferrer" className="akBtn akBtnSm akBtnPrimary">
                Live Menu ↗
              </Link>
            </div>
          </header>

          <div className="akContent">
            {/* =============== OVERVIEW =============== */}
            {tab === 'overview' && (
              <>
                <div className="akKpiGrid">
                  <div className="akKpi accent">
                    <div className="akKpiHead">
                      <span>Est. Revenue</span>
                      <ShoppingBag size={16} />
                    </div>
                    <div className="akKpiValue">{formatPkr(stats.totalRevenue || 0)}</div>
                    <div className="akKpiSub">Avg order {formatPkr(stats.avgOrderValue || 0)}</div>
                  </div>
                  <div className="akKpi">
                    <div className="akKpiHead">
                      <span>Total Orders</span>
                      <CheckCircle2 size={16} />
                    </div>
                    <div className="akKpiValue">{stats.totalOrders || 0}</div>
                    <div className="akKpiSub">{stats.activeOrders || 0} active · {stats.pendingOrders || 0} pending</div>
                  </div>
                  <div className="akKpi">
                    <div className="akKpiHead">
                      <span>Menu Dishes</span>
                      <UtensilsCrossed size={16} />
                    </div>
                    <div className="akKpiValue">{stats.totalDishes || 0}</div>
                    <div className="akKpiSub">{stats.pricedDishes || 0} priced · {stats.featuredDishes || 0} featured</div>
                  </div>
                  <div className="akKpi">
                    <div className="akKpiHead">
                      <span>Sold Out</span>
                      <AlertCircle size={16} />
                    </div>
                    <div className="akKpiValue">{stats.soldOutDishes || 0}</div>
                    <div className="akKpiSub">{store.categories.length} categories live</div>
                  </div>
                </div>

                <div className="akCard">
                  <div className="akCardHead">
                    <h3>Live Cart Status</h3>
                    <div className="akStoreSwitch">
                      {[
                        ['open', 'Open now'],
                        ['busy', 'Busy / Rush'],
                        ['closed', 'Closed today'],
                      ].map(([s, label]) => (
                        <button
                          key={s}
                          type="button"
                          data-s={s}
                          aria-pressed={(store.settings?.storeStatus || 'open') === s}
                          onClick={() => handleStoreStatusQuick(s)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p style={{ fontSize: 13, color: '#5d5547' }}>
                    Switching status immediately displays a banner on the customer storefront so visitors know before ordering on WhatsApp.
                  </p>
                </div>

                <div className="akTwoCol">
                  <div className="akCard" style={{ marginBottom: 0 }}>
                    <div className="akCardHead">
                      <h3>Top Selling Dishes</h3>
                      <button type="button" className="akBtn akBtnSm" onClick={() => setTab('menu')}>Manage Menu →</button>
                    </div>
                    {(stats.topDishes || []).length ? (
                      stats.topDishes.map((d) => {
                        const maxQty = stats.topDishes[0]?.qty || 1;
                        return (
                          <div className="akBarRow" key={d.name}>
                            <div className="akBarLabel">
                              <span>{d.name}</span>
                              <span>{d.qty} sold · {formatPkr(d.revenue)}</span>
                            </div>
                            <div className="akBarTrack">
                              <div className="akBarFill yellow" style={{ width: `${Math.round((d.qty / maxQty) * 100)}%` }} />
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p style={{ color: '#5d5547', fontSize: 14 }}>No orders yet.</p>
                    )}
                  </div>

                  <div className="akCard" style={{ marginBottom: 0 }}>
                    <div className="akCardHead">
                      <h3>Orders by Status</h3>
                      <button type="button" className="akBtn akBtnSm" onClick={() => setTab('orders')}>All Orders →</button>
                    </div>
                    {ORDER_STATUSES.map((s) => {
                      const count = stats.byStatus?.[s] || 0;
                      const total = Math.max(1, stats.totalOrders || 1);
                      const cls = s === 'completed' || s === 'ready' ? 'green' : s === 'cancelled' ? 'red' : s === 'confirmed' ? 'blue' : s === 'preparing' ? 'yellow' : '';
                      return (
                        <div className="akBarRow" key={s}>
                          <div className="akBarLabel">
                            <span>{STATUS_LABELS[s]}</span>
                            <span>{count}</span>
                          </div>
                          <div className="akBarTrack">
                            <div className={`akBarFill ${cls}`} style={{ width: `${Math.round((count / total) * 100)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="akCard" style={{ marginTop: 18 }}>
                  <div className="akCardHead">
                    <h3>Recent Orders</h3>
                    <button type="button" className="akBtn akBtnPrimary akBtnSm" onClick={() => setNewOrderOpen(true)}>
                      <Plus size={14} /> New Order
                    </button>
                  </div>
                  <div className="akTableWrap">
                    <table className="akTable">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          <th>Customer</th>
                          <th>Type</th>
                          <th>Total</th>
                          <th>Status</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(store.orders || []).slice(0, 6).map((o) => (
                          <tr key={o.id}>
                            <td>
                              <button type="button" style={{ fontWeight: 800, textDecoration: 'underline' }} onClick={() => setViewOrder(o)}>
                                {o.ref}
                              </button>
                            </td>
                            <td>{o.customerName}</td>
                            <td style={{ textTransform: 'capitalize' }}>{o.mode}</td>
                            <td><b>{formatPkr(o.estimatedTotal)}</b>{o.hasUnpriced ? '+' : ''}</td>
                            <td>
                              <select
                                className="akSelectSm"
                                value={o.status}
                                onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                                ))}
                              </select>
                            </td>
                            <td style={{ fontSize: 12, color: '#5d5547' }}>{fmtTime(o.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* =============== ORDERS =============== */}
            {tab === 'orders' && (
              <div className="akCard">
                <div className="akToolbar">
                  <div className="akSearch">
                    <Search size={16} />
                    <input
                      placeholder="Search ref, customer, dish..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="akBtn akBtnSm" onClick={() => downloadCsv(filteredOrders)}>
                      <Download size={14} /> Export CSV
                    </button>
                    <button type="button" className="akBtn akBtnPrimary akBtnSm" onClick={() => setNewOrderOpen(true)}>
                      <Plus size={14} /> New Order
                    </button>
                  </div>
                </div>

                <div className="akChipRow" style={{ marginBottom: 14 }}>
                  <button type="button" className="akChip" data-active={orderFilter === 'all'} onClick={() => setOrderFilter('all')}>
                    All ({store.orders.length})
                  </button>
                  {ORDER_STATUSES.map((s) => (
                    <button key={s} type="button" className="akChip" data-active={orderFilter === s} onClick={() => setOrderFilter(s)}>
                      {STATUS_LABELS[s]} ({stats.byStatus?.[s] || 0})
                    </button>
                  ))}
                </div>

                <div className="akTableWrap">
                  <table className="akTable">
                    <thead>
                      <tr>
                        <th>Ref</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Mode</th>
                        <th>Est. Total</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.length ? (
                        filteredOrders.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <b>{o.ref}</b>
                              <div style={{ fontSize: 11, color: '#5d5547' }}>{fmtTime(o.createdAt)}</div>
                            </td>
                            <td>
                              <b>{o.customerName}</b>
                              <div style={{ fontSize: 12, color: '#5d5547' }}>{o.phone || '—'}</div>
                            </td>
                            <td style={{ maxWidth: 260, fontSize: 13 }}>
                              {(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                            </td>
                            <td style={{ textTransform: 'capitalize' }}>
                              {o.mode}
                              {o.neighbourhood && <div style={{ fontSize: 11, color: '#5d5547' }}>{o.neighbourhood}</div>}
                            </td>
                            <td><b>{formatPkr(o.estimatedTotal)}</b>{o.hasUnpriced ? '+' : ''}</td>
                            <td>
                              <select
                                className="akSelectSm"
                                value={o.status}
                                onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button type="button" className="akBtn akBtnSm" onClick={() => setViewOrder(o)}>View</button>
                                <button type="button" className="akBtn akBtnSm akBtnDanger" onClick={() => handleDeleteOrder(o.id)} aria-label="Delete order">
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: '#5d5547' }}>
                            No orders match this filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* =============== MENU =============== */}
            {tab === 'menu' && (
              <div className="akCard">
                <div className="akToolbar">
                  <div className="akSearch">
                    <Search size={16} />
                    <input
                      placeholder="Search dish name or category..."
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <select className="akSelectSm" value={menuCat} onChange={(e) => setMenuCat(e.target.value)}>
                      <option value="All">All categories</option>
                      {store.categories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select className="akSelectSm" value={menuStatusFilter} onChange={(e) => setMenuStatusFilter(e.target.value)}>
                      <option value="all">All status</option>
                      <option value="available">Available</option>
                      <option value="soldout">Sold out</option>
                      <option value="featured">Featured picks</option>
                    </select>
                    <button type="button" className="akBtn akBtnPrimary akBtnSm" onClick={() => setEditingDish({})}>
                      <Plus size={14} /> Add Dish
                    </button>
                  </div>
                </div>

                <div className="akTableWrap">
                  <table className="akTable">
                    <thead>
                      <tr>
                        <th>Dish</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Featured</th>
                        <th>Availability</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMenu.map((d) => (
                        <tr key={d.id}>
                          <td>
                            <div className="akDishCell">
                              {d.image ? (
                                <img className="akThumb" src={d.image} alt="" />
                              ) : (
                                <div className="akThumb"><UtensilsCrossed size={18} /></div>
                              )}
                              <div>
                                <b>{d.name}</b>
                                <div style={{ fontSize: 12, color: '#5d5547', maxWidth: 280 }}>{d.desc}</div>
                              </div>
                            </div>
                          </td>
                          <td><b>{d.group}</b></td>
                          <td>
                            <b>{formatPkr(d.price)}</b>
                            {d.boardPrice > 0 && (
                              <div style={{ fontSize: 11, color: '#5d5547' }}>Board: {formatPkr(d.boardPrice)}</div>
                            )}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="akBtn akBtnSm"
                              style={d.featured ? { background: '#ffc523' } : undefined}
                              onClick={() => handleToggleDish(d, 'featured')}
                              title="Toggle Featured Stall Pick"
                            >
                              <Star size={14} fill={d.featured ? 'currentColor' : 'none'} />
                              {d.featured ? 'Pick' : 'No'}
                            </button>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`akBtn akBtnSm ${d.unavailable ? 'akBtnDanger' : ''}`}
                              onClick={() => handleToggleDish(d, 'unavailable')}
                            >
                              {d.unavailable ? 'Sold out' : 'Available'}
                            </button>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button type="button" className="akBtn akBtnSm" onClick={() => setEditingDish(d)} aria-label="Edit">
                                <Pencil size={14} />
                              </button>
                              <button type="button" className="akBtn akBtnSm akBtnDanger" onClick={() => handleDeleteDish(d)} aria-label="Delete">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* =============== CATEGORIES =============== */}
            {tab === 'categories' && (
              <div className="akCard">
                <div className="akCardHead">
                  <h3>Menu Categories</h3>
                  <button
                    type="button"
                    className="akBtn akBtnPrimary"
                    onClick={async () => {
                      try {
                        await adminApi.saveCategories(catDraft);
                        toast('Categories saved & live on /menu!');
                        await loadStore();
                      } catch (err) {
                        toast(err.message, true);
                      }
                    }}
                  >
                    Save categories
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
                  <input
                    style={{ flex: 1, minWidth: 200, padding: '10px 12px', border: '2px solid #191610', borderRadius: 10 }}
                    placeholder="New category name (e.g. Deals, Desserts)"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                  />
                  <button
                    type="button"
                    className="akBtn akBtnDark"
                    onClick={() => {
                      const val = newCatName.trim();
                      if (!val || catDraft.includes(val)) return;
                      setCatDraft([...catDraft, val]);
                      setNewCatName('');
                    }}
                  >
                    <Plus size={15} /> Add
                  </button>
                </div>

                {catDraft.map((cat, idx) => {
                  const dishCount = store.items.filter((d) => d.group === cat).length;
                  return (
                    <div className="akListRow" key={cat + idx}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <b style={{ fontSize: 15 }}>{cat}</b>
                        <span className="akStatusBadge confirmed">{dishCount} dishes</span>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="akBtn akBtnSm"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...catDraft];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            setCatDraft(next);
                          }}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="akBtn akBtnSm"
                          disabled={idx === catDraft.length - 1}
                          onClick={() => {
                            const next = [...catDraft];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            setCatDraft(next);
                          }}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          className="akBtn akBtnSm akBtnDanger"
                          onClick={() => setCatDraft(catDraft.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* =============== REELS & MEDIA =============== */}
            {tab === 'reels' && (
              <>
                <div className="akCard">
                  <div className="akCardHead">
                    <h3>Instagram Stall Reels ({reelsDraft.length})</h3>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="akBtn akBtnSm"
                        onClick={() => setReelsDraft([...reelsDraft, { id: '', title: 'New reel', thumb: '/real/stall-clean.jpg' }])}
                      >
                        <Plus size={14} /> Add Reel
                      </button>
                      <button
                        type="button"
                        className="akBtn akBtnPrimary akBtnSm"
                        onClick={async () => {
                          try {
                            await adminApi.saveReelsBundle({
                              reels: reelsDraft.filter((r) => r.id.trim()),
                              posters: postersDraft.filter((p) => p.title.trim()),
                              shorts: shortsDraft.filter((s) => s.id.trim()),
                            });
                            toast('Reels, posters & Shorts updated!');
                            await loadStore();
                          } catch (err) {
                            toast(err.message, true);
                          }
                        }}
                      >
                        Save all media
                      </button>
                    </div>
                  </div>
                  {reelsDraft.map((r, idx) => (
                    <div className="akListRow" key={idx}>
                      <img src={r.thumb || '/real/stall-clean.jpg'} alt="" className="akThumb" />
                      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                        <input
                          style={{ padding: '8px 10px', border: '1.5px solid #191610', borderRadius: 8 }}
                          placeholder="Reel Title"
                          value={r.title}
                          onChange={(e) => {
                            const next = [...reelsDraft];
                            next[idx] = { ...r, title: e.target.value };
                            setReelsDraft(next);
                          }}
                        />
                        <input
                          style={{ padding: '8px 10px', border: '1.5px solid #191610', borderRadius: 8 }}
                          placeholder="Instagram Reel ID"
                          value={r.id}
                          onChange={(e) => {
                            const next = [...reelsDraft];
                            next[idx] = { ...r, id: e.target.value };
                            setReelsDraft(next);
                          }}
                        />
                        <input
                          style={{ padding: '8px 10px', border: '1.5px solid #191610', borderRadius: 8 }}
                          placeholder="Thumbnail URL"
                          value={r.thumb}
                          onChange={(e) => {
                            const next = [...reelsDraft];
                            next[idx] = { ...r, thumb: e.target.value };
                            setReelsDraft(next);
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        className="akBtn akBtnSm akBtnDanger"
                        onClick={() => setReelsDraft(reelsDraft.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="akCard">
                  <div className="akCardHead">
                    <h3>YouTube Kitchen Shorts ({shortsDraft.length})</h3>
                    <button
                      type="button"
                      className="akBtn akBtnSm"
                      onClick={() => setShortsDraft([...shortsDraft, { id: '', title: 'New short' }])}
                    >
                      <Plus size={14} /> Add Short
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
                    {shortsDraft.map((s, idx) => (
                      <div key={idx} style={{ border: '1.5px solid #e4dac2', borderRadius: 12, padding: 10, background: '#fffaee', display: 'flex', gap: 8, alignItems: 'center' }}>
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <input
                            style={{ padding: '6px 8px', border: '1px solid #191610', borderRadius: 6, fontSize: 13 }}
                            placeholder="Short title"
                            value={s.title}
                            onChange={(e) => {
                              const next = [...shortsDraft];
                              next[idx] = { ...s, title: e.target.value };
                              setShortsDraft(next);
                            }}
                          />
                          <input
                            style={{ padding: '6px 8px', border: '1px solid #aaa', borderRadius: 6, fontSize: 12 }}
                            placeholder="YouTube ID"
                            value={s.id}
                            onChange={(e) => {
                              const next = [...shortsDraft];
                              next[idx] = { ...s, id: e.target.value };
                              setShortsDraft(next);
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          className="akBtn akBtnSm akBtnDanger"
                          onClick={() => setShortsDraft(shortsDraft.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* =============== RECIPES =============== */}
            {tab === 'recipes' && (
              <div className="akCard">
                <div className="akCardHead">
                  <h3>Kitchen Journal Recipes ({recipesDraft.length})</h3>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="akBtn akBtnSm"
                      onClick={() => setRecipesDraft([...recipesDraft, { id: '', title: 'New Recipe', duration: '10:00', featured: false }])}
                    >
                      <Plus size={14} /> Add Recipe
                    </button>
                    <button
                      type="button"
                      className="akBtn akBtnPrimary akBtnSm"
                      onClick={async () => {
                        try {
                          await adminApi.saveRecipes(recipesDraft.filter((r) => r.id.trim()));
                          toast('Recipes updated!');
                          await loadStore();
                        } catch (err) {
                          toast(err.message, true);
                        }
                      }}
                    >
                      Save recipes
                    </button>
                  </div>
                </div>

                {recipesDraft.map((r, idx) => (
                  <div className="akListRow" key={idx}>
                    {r.id ? (
                      <img src={`https://i.ytimg.com/vi/${r.id}/hqdefault.jpg`} alt="" className="akThumb" />
                    ) : r.thumb ? (
                      <img src={r.thumb} alt="" className="akThumb" />
                    ) : (
                      <div className="akThumb"><BookOpen size={18} /></div>
                    )}
                    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
                      <input
                        style={{ padding: '8px 10px', border: '1.5px solid #191610', borderRadius: 8 }}
                        placeholder="Recipe title"
                        value={r.title}
                        onChange={(e) => {
                          const next = [...recipesDraft];
                          next[idx] = { ...r, title: e.target.value };
                          setRecipesDraft(next);
                        }}
                      />
                      <input
                        style={{ padding: '8px 10px', border: '1.5px solid #191610', borderRadius: 8 }}
                        placeholder="YouTube Video ID"
                        value={r.id}
                        onChange={(e) => {
                          const next = [...recipesDraft];
                          next[idx] = { ...r, id: e.target.value };
                          setRecipesDraft(next);
                        }}
                      />
                      <input
                        style={{ padding: '8px 10px', border: '1.5px solid #191610', borderRadius: 8 }}
                        placeholder="Duration (e.g. 12:40)"
                        value={r.duration}
                        onChange={(e) => {
                          const next = [...recipesDraft];
                          next[idx] = { ...r, duration: e.target.value };
                          setRecipesDraft(next);
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="akBtn akBtnSm"
                      style={r.featured ? { background: '#ffc523' } : undefined}
                      onClick={() => setRecipesDraft(recipesDraft.map((item, i) => ({ ...item, featured: i === idx })))}
                    >
                      <Star size={14} fill={r.featured ? 'currentColor' : 'none'} /> Lead
                    </button>
                    <button
                      type="button"
                      className="akBtn akBtnSm akBtnDanger"
                      onClick={() => setRecipesDraft(recipesDraft.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* =============== SETTINGS =============== */}
            {tab === 'settings' && (
              <>
                <div className="akCard">
                  <div className="akCardHead">
                    <h3>Storefront Details &amp; Copy</h3>
                    <button
                      type="button"
                      className="akBtn akBtnPrimary"
                      onClick={async () => {
                        try {
                          await adminApi.saveSettings(settingsDraft);
                          toast('Store settings saved & live!');
                          await loadStore();
                        } catch (err) {
                          toast(err.message, true);
                        }
                      }}
                    >
                      Save settings
                    </button>
                  </div>

                  {isDummyPhone(settingsDraft.whatsappNumber) && (
                    <div className="akLoginHint" style={{ marginTop: 0, marginBottom: 16 }}>
                      <b>Demo Mode Active:</b> WhatsApp number is set to dummy (<code>{settingsDraft.whatsappNumber || 'blank'}</code>). No real WhatsApp chats will open until you enter your own number below.
                    </div>
                  )}

                  <div className="akFormGrid">
                    {[
                      ['brandName', 'Full Brand Name'],
                      ['shortName', 'Header Wordmark Top'],
                      ['subName', 'Header Wordmark Sub'],
                      ['heroTop', 'Hero Title Word'],
                      ['heroHighlight', 'Hero Underlined Word'],
                      ['phoneDisplay', 'Phone Display'],
                      ['whatsappNumber', 'WhatsApp Number (digits only)'],
                      ['socialHandle', 'Social Handle (e.g. @yourkitchen)'],
                      ['daysOpen', 'Open Days'],
                      ['hoursOpen', 'Open Hours'],
                      ['closedDay', 'Closed Day'],
                      ['addressLine1', 'Address Line 1'],
                      ['addressLine2', 'Address Line 2'],
                      ['instagram', 'Instagram URL'],
                      ['facebook', 'Facebook URL'],
                      ['tiktok', 'TikTok URL'],
                      ['youtube', 'YouTube URL'],
                    ].map(([key, label]) => (
                      <label className="akField" key={key}>
                        {label}
                        <input
                          value={settingsDraft[key] || ''}
                          onChange={(e) => setSettingsDraft({ ...settingsDraft, [key]: e.target.value })}
                        />
                      </label>
                    ))}
                    <label className="akField full">
                      Hero Description
                      <textarea
                        rows={2}
                        value={settingsDraft.heroDescription || ''}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, heroDescription: e.target.value })}
                      />
                    </label>
                    <label className="akField full">
                      Custom Announcement Banner (optional)
                      <input
                        placeholder="e.g. Fresh momos batch ready at 7:30 pm tonight!"
                        value={settingsDraft.statusBanner || ''}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, statusBanner: e.target.value })}
                      />
                      <small>Leave blank to only show banner when status is Busy or Closed.</small>
                    </label>
                  </div>
                </div>

                <div className="akTwoCol">
                  <div className="akCard" style={{ marginBottom: 0 }}>
                    <div className="akCardHead"><h3>Admin Security</h3></div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          const res = await adminApi.changePassword(pwForm);
                          if (res.token) setAdminToken(res.token);
                          setPwForm({ ...pwForm, currentPassword: '', newPassword: '' });
                          toast('Credentials updated!');
                          await loadStore();
                        } catch (err) {
                          toast(err.message, true);
                        }
                      }}
                    >
                      <label className="akField" style={{ marginBottom: 10 }}>
                        Admin username
                        <input
                          required
                          value={pwForm.newUsername}
                          onChange={(e) => setPwForm({ ...pwForm, newUsername: e.target.value })}
                        />
                      </label>
                      <label className="akField" style={{ marginBottom: 10 }}>
                        Current password
                        <input
                          type="password"
                          required
                          value={pwForm.currentPassword}
                          onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                        />
                      </label>
                      <label className="akField" style={{ marginBottom: 14 }}>
                        New password (min 6 chars)
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={pwForm.newPassword}
                          onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                        />
                      </label>
                      <button type="submit" className="akBtn akBtnDark">Update credentials</button>
                    </form>
                  </div>

                  <div className="akCard" style={{ marginBottom: 0 }}>
                    <div className="akCardHead"><h3>Backup &amp; Reset</h3></div>
                    <p style={{ fontSize: 13, color: '#5d5547', marginBottom: 14 }}>
                      Download a full JSON backup of your menu, orders, reels, recipes, and settings — or restore defaults.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <a href="/api/admin/export" className="akBtn" download>
                        <Download size={15} /> Export JSON Backup
                      </a>
                      <input
                        ref={importRef}
                        type="file"
                        accept="application/json"
                        hidden
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const txt = await f.text();
                            await adminApi.importBackup(JSON.parse(txt));
                            toast('Backup imported successfully!');
                            await loadStore();
                          } catch (err) {
                            toast(err.message || 'Invalid JSON backup', true);
                          } finally {
                            e.target.value = '';
                          }
                        }}
                      />
                      <button type="button" className="akBtn" onClick={() => importRef.current?.click()}>
                        <Upload size={15} /> Import JSON Backup
                      </button>
                      <button
                        type="button"
                        className="akBtn akBtnDanger"
                        onClick={async () => {
                          if (!window.confirm('Reset menu & content to default template? Orders will be kept.')) return;
                          try {
                            await adminApi.resetStore(true);
                            toast('Store reset to original defaults!');
                            await loadStore();
                          } catch (err) {
                            toast(err.message, true);
                          }
                        }}
                      >
                        <RefreshCw size={15} /> Reset Menu to Defaults
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ORDER DETAIL MODAL */}
      {viewOrder && (
        <div className="akModalBackdrop" onClick={(e) => e.target === e.currentTarget && setViewOrder(null)}>
          <div className="akModal" role="dialog" aria-label="Order details">
            <div className="akModalHead">
              <h3>{viewOrder.ref}</h3>
              <button type="button" className="akBtn akBtnSm" onClick={() => setViewOrder(null)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <div>
                <b style={{ fontSize: 18 }}>{viewOrder.customerName}</b>
                <div style={{ fontSize: 13, color: '#5d5547' }}>
                  {viewOrder.mode === 'delivery' ? `Delivery · ${viewOrder.neighbourhood || 'Area TBD'}` : `Pickup at ${store.settings?.shortLocation || 'cart'}`}
                  {' · '}Preferred: {viewOrder.preferredTime}
                </div>
                {viewOrder.phone && <div style={{ fontSize: 13 }}>Phone: <b>{viewOrder.phone}</b></div>}
              </div>
              <span className={`akStatusBadge ${viewOrder.status}`}>{STATUS_LABELS[viewOrder.status]}</span>
            </div>

            <div style={{ background: '#fff', border: '1.5px solid #e4dac2', borderRadius: 12, padding: 14, marginBottom: 14 }}>
              {(viewOrder.items || []).map((it, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: idx < viewOrder.items.length - 1 ? '1px solid #f0e8d7' : 0 }}>
                  <span><b>{it.qty}×</b> {it.name}</span>
                  <span>{formatPkr(it.price * it.qty)}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, marginTop: 6, borderTop: '2px solid #191610', fontWeight: 800 }}>
                <span>Estimated Total</span>
                <span>{formatPkr(viewOrder.estimatedTotal)}{viewOrder.hasUnpriced ? ' + unpriced' : ''}</span>
              </div>
            </div>

            {viewOrder.notes && (
              <p style={{ fontSize: 13, background: '#ffefc2', padding: 10, borderRadius: 10, marginBottom: 14 }}>
                <b>Customer notes:</b> {viewOrder.notes}
              </p>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              {ORDER_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`akBtn akBtnSm ${viewOrder.status === s ? 'akBtnPrimary' : ''}`}
                  onClick={() => handleOrderStatus(viewOrder.id, s)}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>

            <div className="akModalFoot">
              {viewOrder.phone && !isDummyPhone(viewOrder.phone) ? (
                <a
                  className="akBtn akBtnPrimary"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://wa.me/${viewOrder.phone.replace(/\D/g, '').replace(/^0/, '92')}?text=${encodeURIComponent(
                    `Assalam o Alaikum ${viewOrder.customerName}! Your ${store.settings?.brandName || 'order'} ${viewOrder.ref} is currently *${STATUS_LABELS[viewOrder.status]}*. Total: ${formatPkr(viewOrder.estimatedTotal)}.`
                  )}`}
                >
                  <MessageCircle size={15} /> Reply on WhatsApp
                </a>
              ) : (
                <button
                  type="button"
                  className="akBtn"
                  disabled
                  title="Demo / dummy phone number — no WhatsApp redirect"
                >
                  <MessageCircle size={15} /> WhatsApp Disabled (Demo)
                </button>
              )}
              <button type="button" className="akBtn akBtnDanger" onClick={() => handleDeleteOrder(viewOrder.id)}>
                Delete
              </button>
              <button type="button" className="akBtn" onClick={() => setViewOrder(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {editingDish !== null && (
        <DishModal
          dish={editingDish}
          categories={store.categories}
          assets={store.assets}
          onClose={() => setEditingDish(null)}
          onSave={async () => {
            setEditingDish(null);
            await loadStore();
          }}
          toast={toast}
        />
      )}

      {newOrderOpen && (
        <NewOrderModal
          menu={store.items}
          onClose={() => setNewOrderOpen(false)}
          onSave={async () => {
            setNewOrderOpen(false);
            await loadStore();
          }}
          toast={toast}
        />
      )}

      {toastMsg && (
        <div className={`akToast ${toastMsg.isError ? 'error' : ''}`} role="status">
          {toastMsg.msg}
        </div>
      )}
    </div>
  );
}

function menuTrim(s) {
  return String(s || '').trim().toLowerCase();
}
