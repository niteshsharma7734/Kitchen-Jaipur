import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_MENU,
  DEFAULT_POSTERS,
  DEFAULT_RECIPES,
  DEFAULT_REELS,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTS,
  formatPkr,
} from '../lib/defaultData.js';
import { publicApi } from '../lib/api.js';

const StorefrontContext = createContext(null);

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error('useStorefront must be used inside StorefrontProvider');
  return ctx;
}

export function StorefrontProvider({ children }) {
  const [data, setData] = useState({
    version: 'initial',
    categories: [],
    allCategories: DEFAULT_CATEGORIES,
    items: DEFAULT_MENU,
    reels: DEFAULT_REELS,
    posters: DEFAULT_POSTERS,
    shorts: DEFAULT_SHORTS,
    recipes: DEFAULT_RECIPES,
    settings: DEFAULT_SETTINGS,
  });
  const [offline, setOffline] = useState(false);
  const [menuNotice, setMenuNotice] = useState('');
  const [bag, setBag] = useState({});
  const [saved, setSaved] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [modalDishId, setModalDishId] = useState(null);
  const [isCheckout, setIsCheckout] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const seqRef = useRef(0);

  const food = data.items;

  const refreshMenu = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const next = await publicApi.getMenu();
      if (seq !== seqRef.current) return false;
      setOffline(false);
      setData((prev) => {
        if (next.version === prev.version) return prev;
        return next;
      });
      setSaved((prev) => prev.filter((id) => next.items.some((d) => d.id === id)));
      let changed = false;
      setBag((prev) => {
        const nextBag = {};
        for (const [idStr, qty] of Object.entries(prev)) {
          const id = Number(idStr);
          if (qty <= 0) continue;
          const found = next.items.find((d) => d.id === id);
          if (!found || found.unavailable) {
            changed = true;
            continue;
          }
          nextBag[id] = qty;
        }
        return changed ? nextBag : prev;
      });
      if (changed) {
        setIsCheckout(false);
        setMenuNotice('Menu updated. Check your total. Unavailable dishes have been removed.');
      }
      return true;
    } catch {
      if (seq === seqRef.current) setOffline(true);
      return false;
    }
  }, []);

  useEffect(() => {
    refreshMenu();
    const timer = window.setInterval(() => {
      if (!document.hidden) refreshMenu();
    }, 30000);
    const onVisible = () => {
      if (!document.hidden) refreshMenu();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshMenu]);

  useEffect(() => {
    if (hydrated) return;
    try {
      const h = JSON.parse(localStorage.getItem('ak-hearts') || '[]');
      if (Array.isArray(h)) setSaved(h.filter((id) => food.some((d) => d.id === id)));
      const b = JSON.parse(localStorage.getItem('ak-stall-v2') || '{}');
      if (b && typeof b === 'object') {
        const clean = {};
        for (const d of food) {
          if (!d.unavailable && Number.isInteger(b[d.id]) && b[d.id] > 0 && b[d.id] <= 99) {
            clean[d.id] = b[d.id];
          }
        }
        setBag(clean);
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, [food, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('ak-hearts', JSON.stringify(saved));
      localStorage.setItem('ak-stall-v2', JSON.stringify(bag));
    } catch {
      // ignore
    }
  }, [bag, saved, hydrated]);

  const changeQty = useCallback(
    (id, delta) => {
      if (!food.some((d) => d.id === id && !d.unavailable)) return;
      setBag((prev) => {
        const nextQty = Math.max(0, Math.min(99, (prev[id] || 0) + delta));
        const copy = { ...prev };
        if (nextQty === 0) delete copy[id];
        else copy[id] = nextQty;
        return copy;
      });
    },
    [food]
  );

  const clearBag = useCallback(() => setBag({}), []);

  const toggleSave = useCallback((id) => {
    setSaved((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const openOrder = useCallback(
    (dishId = null) => {
      if (dishId === null) refreshMenu();
      setIsCheckout(false);
      setModalDishId(dishId);
      setOrderOpen(true);
    },
    [refreshMenu]
  );

  const closeOrder = useCallback(() => {
    setOrderOpen(false);
    setModalDishId(null);
    setIsCheckout(false);
  }, []);

  const bagItems = useMemo(
    () => food.filter((d) => bag[d.id] > 0 && !d.unavailable),
    [food, bag]
  );

  const bagCount = useMemo(
    () => bagItems.reduce((sum, d) => sum + (bag[d.id] || 0), 0),
    [bagItems, bag]
  );

  const bagTotalNum = useMemo(
    () => bagItems.reduce((sum, d) => sum + (bag[d.id] || 0) * (Number(d.price) || 0), 0),
    [bagItems, bag]
  );

  const bagEstimate = useMemo(() => {
    if (!bagItems.length) return 'Rs. 0';
    return bagItems.every((d) => d.price > 0) ? formatPkr(bagTotalNum) : 'Ask stall';
  }, [bagItems, bagTotalNum]);

  const categories = useMemo(() => {
    const base = data.allCategories?.length ? data.allCategories.slice(1) : DEFAULT_CATEGORIES.slice(1);
    const present = Array.from(new Set([...base, ...food.map((d) => d.group)])).filter((cat) =>
      food.some((d) => d.group === cat)
    );
    return ['All', ...present];
  }, [data.allCategories, food]);

  const value = {
    ...data,
    food,
    categories,
    offline,
    menuNotice,
    setMenuNotice,
    bag,
    bagItems,
    bagCount,
    bagTotalNum,
    bagEstimate,
    saved,
    toggleSave,
    changeQty,
    clearBag,
    refreshMenu,
    modalDishId,
    setModalDishId,
    isCheckout,
    setIsCheckout,
    orderOpen,
    openOrder,
    closeOrder,
  };

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}
