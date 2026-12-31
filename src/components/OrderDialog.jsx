import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStorefront } from './StorefrontContext.jsx';
import { ActionIcon, CategoryIcon, Price, WhatsAppIcon } from './Icons.jsx';
import { QtyPicker } from './DishCard.jsx';
import { formatPkr, isDummyPhone } from '../lib/defaultData.js';
import { publicApi } from '../lib/api.js';

function ProgressSteps({ index }) {
  return (
    <ol className="progressSteps" aria-label="Order progress">
      {['Order', 'Details', 'Review'].map((label, i) => (
        <li key={label} className={i <= index ? 'reached' : ''} aria-current={index === i ? 'step' : undefined}>
          <span>{i < index ? '✓' : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}

function CheckoutFlow({ onEdit }) {
  const { bagItems, bag, bagCount, bagEstimate, bagTotalNum, refreshMenu, settings, clearBag } = useStorefront();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');
  const [isDelivery, setIsDelivery] = useState(false);
  const [timeSlot, setTimeSlot] = useState('Next available');
  const [refCode, setRefCode] = useState('');
  const [updates, setUpdates] = useState(true);
  const [reviewing, setReviewing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedOrderRef, setSavedOrderRef] = useState('');

  const hasUnpriced = bagItems.some((d) => !d.price);
  const message = [
    `Assalam o Alaikum ${settings.brandName}!`,
    `Order ref: AK-${refCode}`,
    isDelivery ? `Can you deliver to ${area.trim()}?` : `I’d like to request pickup at ${settings.shortLocation}.`,
    `Name: ${name.trim()}`,
    phone.trim() ? `Phone: ${phone.trim()}` : '',
    `Preferred time: ${timeSlot} (Pakistan time)`,
    '',
    ...bagItems.map((d) => `${bag[d.id]} × ${d.name} — ${d.price ? formatPkr(d.price * bag[d.id]) : 'please quote'}`),
    bagTotalNum
      ? `${hasUnpriced ? 'Estimated priced items: ' : 'Estimated food total: '}${formatPkr(bagTotalNum)}`
      : '',
    notes.trim() ? `Notes: ${notes.trim()}` : '',
    updates ? 'Please send wait time and order updates to this WhatsApp chat.' : '',
    `Please confirm availability, ${isDelivery ? 'delivery fee, ' : ''}final price and timing. Thank you.`,
  ]
    .filter(Boolean)
    .join('\n');

  const scrollTop = () => {
    document.querySelector('dialog.orderPanel[open] .inside')?.scrollTo(0, 0);
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!refCode) setRefCode(crypto.randomUUID().slice(0, 8).toUpperCase());
    setReviewing(true);
    setStatusMsg('');
    scrollTop();
  };

  const handleSendWhatsApp = async (e) => {
    e.preventDefault();
    const isDemo = isDummyPhone(settings.whatsappNumber);
    const href = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(message)}`;
    setSaving(true);
    setStatusMsg('Saving order & checking the latest menu…');
    try {
      const okMenu = await refreshMenu();
      if (!savedOrderRef) {
        const res = await publicApi.createOrder({
          ref: `AK-${refCode}`,
          customerName: name.trim(),
          phone: phone.trim(),
          mode: isDelivery ? 'delivery' : 'pickup',
          neighbourhood: area.trim(),
          preferredTime: timeSlot,
          notes: notes.trim(),
          whatsappUpdates: updates,
          items: bagItems.map((d) => ({ id: d.id, qty: bag[d.id] })),
        });
        if (res?.order?.ref) setSavedOrderRef(res.order.ref);
      }
      if (isDemo) {
        setStatusMsg(`Demo mode: Order AK-${refCode} saved to Admin Panel! No real WhatsApp number is connected (set your number in Admin → Settings).`);
        clearBag();
      } else if (okMenu) {
        setStatusMsg(`Order saved (AK-${refCode})! Opening WhatsApp — if it didn’t open, copy the message and send to ${settings.phoneDisplay}.`);
        window.open(href, '_blank', 'noreferrer');
        clearBag();
      } else {
        setStatusMsg('Order saved! Please check the latest menu before sending.');
      }
    } catch {
      if (isDemo) {
        setStatusMsg('Demo mode: No real WhatsApp number is connected. Copy the message above or configure your number in Admin → Settings.');
      } else {
        setStatusMsg(`Could not reach server, opening WhatsApp directly (${settings.phoneDisplay}).`);
        window.open(href, '_blank', 'noreferrer');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="checkout">
      <ProgressSteps index={reviewing ? 2 : 1} />
      <div className="checkHead">
        <button
          type="button"
          className="back"
          onClick={() => {
            if (reviewing) {
              setReviewing(false);
              setStatusMsg('');
            } else {
              onEdit();
            }
            scrollTop();
          }}
        >
          ← {reviewing ? 'Edit details' : 'Edit order'}
        </button>
        <strong>
          {bagCount} {bagCount === 1 ? 'item' : 'items'} · {bagEstimate}
        </strong>
      </div>
      <h2 id="modalTitle">{reviewing ? 'Review order' : 'Order details'}</h2>

      {reviewing ? (
        <>
          <div className="orderCode">
            AK-{refCode} · {isDelivery ? 'Delivery enquiry' : 'Pickup'}
          </div>
          <div className="draft">
            <pre>{message}</pre>
          </div>
          <p>Press Send in WhatsApp. The stall confirms your order and wait time. Your order is also logged for the kitchen team.</p>
          <a
            className="cta wide whats"
            target="_blank"
            rel="noreferrer"
            href={
              isDummyPhone(settings.whatsappNumber)
                ? '#demo-whatsapp'
                : `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(message)}`
            }
            onClick={handleSendWhatsApp}
          >
            <WhatsAppIcon />
            {saving
              ? 'Saving…'
              : isDummyPhone(settings.whatsappNumber)
              ? 'Submit Demo Order (WhatsApp)'
              : 'Continue to WhatsApp ↗'}
          </a>
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(message);
                setStatusMsg('Message copied. Paste it in WhatsApp to send.');
              } catch {
                setStatusMsg('Select the message above and copy it manually.');
              }
            }}
          >
            Copy message
          </button>
          {statusMsg && <p role="status">{statusMsg}</p>}
        </>
      ) : (
        <form onSubmit={handleReviewSubmit}>
          <div className="mode">
            {['Pickup', 'Delivery enquiry'].map((label, idx) => (
              <button
                key={label}
                type="button"
                aria-pressed={Boolean(idx) === isDelivery}
                onClick={() => setIsDelivery(Boolean(idx))}
              >
                {label}
              </button>
            ))}
          </div>
          <p>
            {isDelivery
              ? 'Confirm the delivery fee in chat. Share your street address there.'
              : `${settings.shortLocation} · Confirm pickup time in chat.`}
          </p>
          <label>
            Your name
            <input
              required
              pattern=".*[^ ].*"
              placeholder="Enter your name"
              autoComplete="given-name"
              maxLength={48}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Phone / WhatsApp (optional)
            <input
              type="tel"
              placeholder="0000 0000000"
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          {isDelivery && (
            <label>
              Neighbourhood
              <input
                required
                pattern=".*[^ ].*"
                maxLength={64}
                placeholder="Area only"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </label>
          )}
          <label>
            Preferred time
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
              {['Next available', '6–7 pm', '7–8 pm', '8–9 pm', '9–10 pm', '10–11 pm'].map((slot) => (
                <option key={slot}>{slot}</option>
              ))}
            </select>
          </label>
          <label>
            Notes (optional)
            <textarea
              maxLength={180}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Less chilli, extra napkins"
            />
          </label>
          <label className="updates">
            <input type="checkbox" checked={updates} onChange={(e) => setUpdates(e.target.checked)} />
            <span>
              Request WhatsApp updates
              <small>Wait time, delays and {isDelivery ? 'dispatch' : 'pickup'} in this chat</small>
            </span>
          </label>
          <button className="cta wide" type="submit">
            Review WhatsApp message →
          </button>
        </form>
      )}
    </div>
  );
}

export function OrderDialog() {
  const {
    food,
    bag,
    bagItems,
    bagCount,
    bagEstimate,
    offline,
    menuNotice,
    setMenuNotice,
    modalDishId,
    setModalDishId,
    isCheckout,
    setIsCheckout,
    orderOpen,
    closeOrder,
    changeQty,
    refreshMenu,
    settings,
  } = useStorefront();
  const dialogRef = useRef(null);
  const location = useLocation();
  const [page, setPage] = useState(0);
  const [dishQty, setDishQty] = useState(1);
  const [copyStatus, setCopyStatus] = useState('');

  const dish = modalDishId === null ? null : food.find((d) => d.id === modalDishId) || null;
  const maxPage = Math.max(0, Math.ceil(bagItems.length / 3) - 1);
  const safePage = Math.min(page, maxPage);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (orderOpen) {
      setPage(0);
      setCopyStatus('');
      setDishQty(modalDishId === null ? 1 : bag[modalDishId] || 1);
      if (!dlg.open) dlg.showModal();
      dlg.querySelector('.inside')?.scrollTo(0, 0);
    } else if (dlg.open) {
      dlg.close();
    }
  }, [orderOpen, modalDishId]);

  return (
    <dialog
      ref={dialogRef}
      className={dish ? 'orderPanel dishPanel' : 'orderPanel'}
      aria-labelledby="modalTitle"
      onClose={closeOrder}
      onClick={(e) => e.target === e.currentTarget && closeOrder()}
    >
      <div className="drawerHead">
        <b>{isCheckout ? 'Checkout' : dish ? dish.group : 'Your order'}</b>
        <button type="button" className="close" aria-label="Close" onClick={closeOrder}>
          <ActionIcon type="close" />
        </button>
      </div>

      <div className={isCheckout ? 'inside ordering' : dish ? 'inside' : 'inside basket'}>
        {isCheckout ? (
          <CheckoutFlow onEdit={() => setIsCheckout(false)} />
        ) : dish ? (
          <>
            {dish.image && <img className="plate roundPlate" src={dish.image} alt={dish.name} />}
            <h2 id="modalTitle">{dish.name}</h2>
            <p>{dish.desc}</p>
            {dish.boardPrice > 0 && (
              <p className="source">
                Stall board {formatPkr(dish.boardPrice)} · Post {formatPkr(dish.price)}
              </p>
            )}
            <p className="notice">{dish.note} Confirm availability, price and allergens before ordering.</p>
            {dish.source && (
              <a className="source" href={dish.source} target="_blank" rel="noreferrer">
                See the original post ↗
              </a>
            )}
            {dish.unavailable ? (
              <p className="soldNotice">Sold out</p>
            ) : (
              <>
                <div className="dishAmount">
                  <QtyPicker
                    count={dishQty}
                    onStep={(delta) => setDishQty((q) => Math.min(99, Math.max(1, q + delta)))}
                    label={dish.name}
                    min={1}
                  />
                  <Price value={dishQty * dish.price} />
                </div>
                <button
                  type="button"
                  className="cta wide"
                  onClick={() => {
                    changeQty(dish.id, dishQty - (bag[dish.id] || 0));
                    setModalDishId(null);
                  }}
                >
                  {bag[dish.id] ? 'Update order' : 'Add to bag'}
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <h2 id="modalTitle">Your order</h2>
            {menuNotice && (
              <button type="button" className="soldNotice" onClick={() => setMenuNotice('')}>
                {menuNotice} ×
              </button>
            )}
            {offline && (
              <button type="button" className="soldNotice" onClick={() => refreshMenu()}>
                Menu unavailable · Retry
              </button>
            )}
            {bagCount > 0 ? (
              <>
                <ProgressSteps index={0} />
                <div className="itemCount">
                  {bagCount} {bagCount === 1 ? 'item' : 'items'} <span>{settings.cityLabel}</span>
                </div>
              </>
            ) : (
              <div className="emptyOrder">
                <ActionIcon type="bag" />
                <h3>Nothing here yet</h3>
                <p>Choose a dish from the menu to start your order.</p>
              </div>
            )}

            {bagItems.slice(safePage * 3, safePage * 3 + 3).map((d) => (
              <div className="line" key={d.id}>
                {d.image ? (
                  <img src={d.image} alt="" />
                ) : (
                  <span className="linePhoto">
                    <CategoryIcon name={d.group} />
                  </span>
                )}
                <div className="lineText">
                  <b>{d.name}</b>
                  <span>{formatPkr(bag[d.id] * d.price)}</span>
                </div>
                <QtyPicker count={bag[d.id]} onStep={(delta) => changeQty(d.id, delta)} label={d.name} />
              </div>
            ))}

            {maxPage > 0 && (
              <div className="bagPages">
                <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
                  ← Previous
                </button>
                <span>{safePage + 1} / {maxPage + 1}</span>
                <button type="button" disabled={safePage === maxPage} onClick={() => setPage(safePage + 1)}>
                  Next →
                </button>
              </div>
            )}

            {bagCount > 0 && (
              <div className="payBlock">
                <div className="row">
                  <b>Estimated total</b>
                  <strong>{bagEstimate}</strong>
                </div>
                <p>Prices are estimates. Confirm with the stall before paying.</p>
                <button
                  type="button"
                  className="cta wide whats"
                  onClick={() => setIsCheckout(true)}
                >
                  <WhatsAppIcon />
                  Order on WhatsApp
                </button>
                <button
                  type="button"
                  className="copy"
                  onClick={async () => {
                    const list = [
                      `${settings.brandName} • Pickup list`,
                      ...bagItems.map((d) => `${bag[d.id]} × ${d.name} — ${formatPkr(d.price * bag[d.id])}`),
                      `Estimated total ${bagEstimate}`,
                      'Confirm prices and availability at the stall.',
                    ].join('\n');
                    try {
                      await navigator.clipboard.writeText(list);
                      setCopyStatus('List copied. No order has been sent.');
                    } catch {
                      setCopyStatus('Copy unavailable. Show this list at the stall.');
                    }
                  }}
                >
                  Copy pickup list
                </button>
                {copyStatus && <p role="status">{copyStatus}</p>}
              </div>
            )}

            <Link
              className="secondary browseMenu"
              to="/menu"
              onClick={() => {
                closeOrder();
                if (location.pathname === '/menu') window.scrollTo(0, 0);
              }}
            >
              {bagCount > 0 ? 'Keep browsing' : 'Explore menu'} <ActionIcon type="arrow" />
            </Link>
          </>
        )}
      </div>
    </dialog>
  );
}
