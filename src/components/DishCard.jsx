import React, { useEffect, useRef, useState } from 'react';
import { CategoryIcon, HeartIcon, Price, StepIcon } from './Icons.jsx';

export function QtyPicker({ count, onStep, label, min = 0 }) {
  const isRemove = count === 1 && min === 0;
  return (
    <div className="qtyPicker" role="group" aria-label={`${label} quantity`}>
      <button
        type="button"
        disabled={count <= min}
        aria-label={`${isRemove ? 'Remove ' : 'Decrease '}${label}`}
        onClick={() => onStep(-1)}
      >
        <StepIcon icon="minus" />
      </button>
      <output aria-label={`${label} quantity`}>{count}</output>
      <button
        type="button"
        disabled={count >= 99}
        aria-label={`Increase ${label}`}
        onClick={() => onStep(1)}
      >
        <StepIcon icon="plus" />
      </button>
    </div>
  );
}

export function launchFlight(cardEl, isRemove) {
  if (!cardEl || matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  const target = document.querySelector('header .receipt');
  const source = cardEl.querySelector('.crop img, .plateFallback');
  if (!source || !target) return;

  const srcRect = source.getBoundingClientRect();
  const dstRect = target.getBoundingClientRect();
  const fallbackRect = srcRect.width ? srcRect : cardEl.querySelector('.purchase')?.getBoundingClientRect();
  if (!fallbackRect || !dstRect.width || fallbackRect.bottom < 0 || fallbackRect.top > innerHeight) return;

  const size = srcRect.width ? Math.min(srcRect.width, srcRect.height, 120) : 46;
  const sx = srcRect.width ? srcRect.left + srcRect.width / 2 : fallbackRect.right - 60;
  const sy = fallbackRect.top + fallbackRect.height / 2;
  const dx = dstRect.left + dstRect.width / 2 - sx;
  const dy = dstRect.bottom - 5 - sy;
  const c1 = Math.min(75, 0.32 * Math.abs(dy));
  const c2 = Math.min(62, 0.08 * Math.abs(dx), 0.12 * Math.abs(dy));
  const curve = (t) => [dx * t + 4 * c1 * t * (1 - t), dy * t + 4 * c2 * t * (1 - t)];

  const clone = source.cloneNode(true);
  clone.className = 'flightToken';
  clone.setAttribute('aria-hidden', 'true');
  Object.assign(clone.style, {
    left: `${sx - size / 2}px`,
    top: `${sy - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
  });
  document.body.append(clone);

  const frames = Array.from({ length: 41 }, (_, i) => {
    const p = i / 40;
    const t = isRemove ? 1 - p : p;
    const [tx, ty] = curve(t);
    return {
      transform: `translate3d(${tx}px, ${ty}px, 0) scale(${0.04 + 0.96 * Math.pow(1 - t, 1.65)}) rotate(${-60 * t}deg)`,
      opacity: Math.min(1, 8 * (1 - t), isRemove ? 7 * t : 12 * p),
    };
  });

  const anim = clone.animate(frames, {
    duration: Math.min(1040, 870 + 0.2 * Math.max(0, Math.abs(dx) - 400)),
    easing: 'cubic-bezier(.38,.02,.23,1)',
  });
  anim.onfinish = anim.oncancel = () => clone.remove();
}

export function UndoToast({ dish, left, onRestore, onClose }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(6000);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (paused) return;
    const start = performance.now();
    const id = window.setTimeout(() => closeRef.current(), remainingRef.current);
    return () => {
      window.clearTimeout(id);
      remainingRef.current = Math.max(0, remainingRef.current - (performance.now() - start));
    };
  }, [paused]);

  return (
    <div
      className="plateUndo"
      data-paused={paused}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="undoThumb" aria-hidden="true">
        {dish.image ? <img src={dish.image} alt="" /> : <CategoryIcon name={dish.group} />}
      </div>
      <div className="undoCopy" role="status" aria-atomic="true">
        <b>{dish.name}</b>
        <span>{left ? `1 removed · ${left} left in order` : 'Removed from order'}</span>
      </div>
      <button type="button" className="undoRestore" onClick={onRestore}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 4 3 10l6 6M4 10h10a7 7 0 0 1 7 7v2" />
        </svg>
        Undo
      </button>
      <button type="button" className="undoClose" aria-label="Dismiss notification" onClick={onClose}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
}

export function DishCard({ dish, qty, saved, onToggleSave, onOpen, onUpdate, eager = false }) {
  const cardRef = useRef(null);

  const handleStep = (delta) => {
    onUpdate(dish, delta, cardRef.current);
  };

  return (
    <article data-item={dish.id} className={dish.image ? 'menuPlate featured' : 'menuPlate listed'} ref={cardRef}>
      <button
        type="button"
        className="heart"
        aria-label={`Save ${dish.name}`}
        aria-pressed={saved}
        onClick={onToggleSave}
      >
        <HeartIcon filled={saved} />
      </button>
      <button type="button" className="details" aria-label={dish.name} onClick={onOpen}>
        {dish.image ? (
          <div className="crop">
            <img src={dish.image} alt={dish.name} decoding="async" loading={eager ? 'eager' : 'lazy'} />
          </div>
        ) : (
          <span className="plateFallback">
            <CategoryIcon name={dish.group} />
          </span>
        )}
        <small className="plateGroup">{dish.group}</small>
        <h3>{dish.name}</h3>
      </button>
      <p>
        {!dish.custom && dish.id === 7
          ? 'House recipe. '
          : !dish.custom && dish.id === 11
          ? 'Mixed momo platter pictured. '
          : !dish.custom && dish.id === 24
          ? 'Sample drink photo. '
          : ''}
        {dish.desc}
      </p>
      <div className="purchase">
        <Price value={dish.price} />
        {dish.unavailable ? (
          <strong className="soldNotice">Sold out</strong>
        ) : qty ? (
          <QtyPicker count={qty} onStep={handleStep} label={dish.name} />
        ) : (
          <button
            className="addDish"
            aria-label={`Add ${dish.name}`}
            type="button"
            onClick={() => handleStep(1)}
          >
            Add <StepIcon icon="plus" />
          </button>
        )}
      </div>
    </article>
  );
}
