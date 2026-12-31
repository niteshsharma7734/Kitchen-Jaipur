import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStorefront } from '../components/StorefrontContext.jsx';
import { ActionIcon, CategoryIcon, DownloadIcon, Price } from '../components/Icons.jsx';
import { DishCard, UndoToast, launchFlight } from '../components/DishCard.jsx';
import { ReelsSection } from '../components/ReelsSection.jsx';
import { VisitSection } from '../components/VisitSection.jsx';
import { RecipesSection } from '../components/RecipesSection.jsx';
import { OpeningSplash } from '../components/OpeningSplash.jsx';
import { formatPkr } from '../lib/defaultData.js';

function pickOrdered(items, preferredIds) {
  const mapped = (preferredIds || []).map((id) => items.find((d) => d.id === id)).filter(Boolean);
  const rest = items.filter((d) => !mapped.includes(d));
  return [...mapped, ...rest].slice(0, Math.max(4, preferredIds?.length || 4));
}

export function StorefrontPage({ page = 'home' }) {
  const isHome = page === 'home';
  const isMenu = page === 'menu';
  const {
    food,
    categories,
    bag,
    saved,
    toggleSave,
    changeQty,
    openOrder,
    settings,
  } = useStorefront();

  const [slideIdx, setSlideIdx] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [backward, setBackward] = useState(false);
  const [filterCat, setFilterCat] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [undoDishId, setUndoDishId] = useState(null);
  const heroArtRef = useRef(null);

  const heroItems = useMemo(() => {
    const withImg = food.filter((d) => Boolean(d.image));
    const ordered = pickOrdered(withImg, settings.heroIds || [3, 5, 0, 4]);
    return ordered.length ? ordered : withImg.slice(0, 4);
  }, [food, settings.heroIds]);

  const activeSlide = slideIdx % Math.max(1, heroItems.length);
  const currentHero = heroItems[activeSlide];

  const stepSlide = (delta) => {
    setBackward(delta < 0);
    setSlideIdx((prev) => (prev + heroItems.length + delta) % Math.max(1, heroItems.length));
  };

  useEffect(() => {
    if (!isHome || heroItems.length < 2 || hoverPaused) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return;
      stepSlide(1);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isHome, heroItems.length, hoverPaused, activeSlide]);

  const handleUpdate = (dish, delta, cardEl) => {
    if (dish.unavailable) return;
    changeQty(dish.id, delta);
    if (delta < 0) setUndoDishId(dish.id);
    else setUndoDishId(null);
    if (cardEl) launchFlight(cardEl, delta < 0);
  };

  const undoDish = undoDishId !== null ? food.find((d) => d.id === undoDishId && !d.unavailable) : null;

  const safeCat = categories.includes(filterCat) ? filterCat : 'All';
  const normSearch = search.trim().replace(/\s+/g, ' ').toLowerCase();

  const filteredFood = useMemo(() => {
    return [...food]
      .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)))
      .filter((d) => {
        if (savedOnly && !saved.includes(d.id)) return false;
        if (safeCat !== 'All' && d.group !== safeCat) return false;
        if (!normSearch) return true;
        return `${d.name} ${d.desc} ${d.group}`.toLowerCase().includes(normSearch);
      });
  }, [food, savedOnly, saved, safeCat, normSearch]);

  const shelves = useMemo(() => {
    if (isHome) {
      const picks = food.filter((d) => d.featured);
      const list = picks.length >= 4 ? picks.slice(0, 4) : pickOrdered(food, settings.stallPickIds || [0, 5, 3, 4]);
      return [{ name: 'Stall picks', dishes: list }];
    }
    return categories
      .slice(1)
      .map((cat) => ({ name: cat, dishes: filteredFood.filter((d) => d.group === cat) }))
      .filter((s) => s.dishes.length > 0);
  }, [isHome, food, settings.stallPickIds, categories, filteredFood]);

  const scrollToFilters = () => {
    const el = document.querySelector('.filters');
    const hdr = document.querySelector('header');
    const top = el?.parentElement?.getBoundingClientRect().top;
    if (top != null && top < 0 && el && hdr) {
      const shelfTop = document.querySelector('.shelf')?.getBoundingClientRect().top ?? el.getBoundingClientRect().bottom;
      window.scrollTo({ top: shelfTop + scrollY - hdr.offsetHeight - el.offsetHeight - 8, behavior: 'instant' });
    }
  };

  return (
    <>
      {isHome && <OpeningSplash />}
      <main id="main" data-page={page}>
        {isHome && (
          <>
            <section className="top">
              <div className="frame intro">
                <div className="pitch">
                  <h1 id="hero-dishes">
                    <a className="place" id="stall-name" href="#visit">
                      <ActionIcon type="pin" />
                      {settings.brandName}
                    </a>{' '}
                    {settings.heroTop} <i>&amp;</i>
                    <br />
                    <span>
                      {settings.heroHighlight}
                      <svg aria-hidden="true" viewBox="0 0 300 24">
                        <path d="M2 21Q120 -9 297 8Q299 11 287 12Q134 6 2 24Z" />
                      </svg>
                    </span>
                  </h1>
                  <p>{settings.heroDescription}</p>
                  <div className="heroActions">
                    <Link className="cta" to="/menu">
                      Explore menu <ActionIcon type="arrow" />
                    </Link>
                    <a href="#reels" className="watch">
                      <span>▶</span>Watch reels
                    </a>
                  </div>
                </div>

                <div
                  className={backward ? 'art backward' : 'art'}
                  ref={heroArtRef}
                  role="group"
                  aria-label="Featured dishes"
                >
                  <svg className="flourish" viewBox="0 0 500 500" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="5" aria-hidden="true">
                    <path d="M53 96l-31 -14M69 77L46 44M87 63L79 32M427 425q36 -4 51 -28m-32 38q22 -5 34 -18" />
                    <path d="M447 50q0 24 -18 24q18 0 18 24q0 -24 18 -24q-18 0 -18 -24ZM37 345q0 18 -13 18q13 0 13 18q0 -18 13 -18q-13 0 -13 -18Z" />
                  </svg>
                  {currentHero ? (
                    <>
                      <button
                        type="button"
                        className="heroFood"
                        onMouseEnter={() => setHoverPaused(true)}
                        onMouseLeave={() => setHoverPaused(false)}
                        aria-label={`View ${currentHero.name}`}
                        onClick={() => openOrder(currentHero.id)}
                      >
                        {heroItems.map((d, idx) => (
                          <img
                            key={d.id}
                            src={d.image}
                            alt=""
                            aria-hidden="true"
                            className={activeSlide === idx ? 'onStage' : ''}
                            fetchPriority={idx === 0 ? 'high' : 'low'}
                            decoding="async"
                          />
                        ))}
                      </button>
                      <div className="slideMarks" aria-hidden="true">
                        {heroItems.map((d, idx) => (
                          <i key={d.id} className={activeSlide === idx ? 'lit' : ''} />
                        ))}
                      </div>
                      <div className="dishSelector">
                        <button type="button" disabled={heroItems.length < 2} aria-label="Previous dish" onClick={() => stepSlide(-1)}>
                          <ActionIcon type="arrow" />
                        </button>
                        <button
                          type="button"
                          className="specialName"
                          aria-live="polite"
                          onClick={() => openOrder(currentHero.id)}
                        >
                          {currentHero.name}{' '}
                          {currentHero.unavailable ? 'Sold out' : <Price value={currentHero.price} />}
                        </button>
                        <button type="button" disabled={heroItems.length < 2} aria-label="Next dish" onClick={() => stepSlide(1)}>
                          <ActionIcon type="arrow" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <img src="/ak-logo.jpg" alt={settings.brandName} style={{ width: '65%', borderRadius: '50%' }} />
                  )}
                </div>
              </div>
            </section>

            <div className="check" />

            <button
              type="button"
              className="akInstall ak-homeApp"
              onClick={() => window.dispatchEvent(new Event('ak-install'))}
            >
              <img alt="" src="/ak-logo.jpg" width="42" height="42" />
              <span>
                {settings.brandName}
                <small>Add to your home screen</small>
              </span>
              <b>
                <DownloadIcon />
                Install
              </b>
            </button>
          </>
        )}

        {(isHome || isMenu) && (
          <section className="frame menu" id="menu">
            <div className="title">
              {isMenu ? (
                <h1>
                  The <em>Menu</em>
                </h1>
              ) : (
                <h2>
                  Stall <em>picks</em>
                </h2>
              )}
              {isHome ? (
                <Link className="moreDishes" to="/menu">
                  Full menu <ActionIcon type="arrow" />
                </Link>
              ) : (
                <div className="foodSearch">
                  <ActionIcon type="search" />
                  <input
                    type="search"
                    placeholder="Search the menu"
                    aria-label="Search the menu"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setFilterCat('All');
                      setSavedOnly(false);
                    }}
                  />
                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={(e) => {
                        setSearch('');
                        e.currentTarget.parentElement?.querySelector('input')?.focus();
                      }}
                    >
                      <ActionIcon type="close" />
                    </button>
                  )}
                  <span role="status">{search ? `${filteredFood.length} results` : ''}</span>
                </div>
              )}
            </div>

            <p className="notice">
              Prices in PKR. Confirm on WhatsApp.{' '}
              <Link className="source" to="/reels#photos">
                Original photos ↗
              </Link>{' '}
              <button
                type="button"
                className="akInstall"
                onClick={() => window.dispatchEvent(new Event('ak-install'))}
              >
                <DownloadIcon />
                Install app
              </button>
            </p>

            {isMenu && (
              <details className="evidence">
                <summary>Compare the original menus</summary>
                <div className="boards">
                  <div>
                    <img loading="lazy" width="240" height="280" src={settings.boardPhoto || '/real/board.webp'} alt="Sample menu board" />
                    <span>Stall board</span>
                  </div>
                  <div>
                    <img loading="lazy" width="240" height="280" src={settings.printedMenuPhoto || '/real/board.webp'} alt="Sample printed menu" />
                    <span>Printed menu</span>
                  </div>
                  <div>
                    <h3>Board and post prices</h3>
                    <p>Estimates use the promo price when it differs from the board.</p>
                    {food
                      .filter((d) => d.boardPrice)
                      .map((d) => (
                        <p key={d.id}>
                          <b>{d.name}</b>
                          <br />
                          Board {formatPkr(d.boardPrice)} · Post {formatPkr(d.price)}
                        </p>
                      ))}
                    <p>“Ask stall” items are quoted separately on WhatsApp.</p>
                  </div>
                </div>
              </details>
            )}

            {isMenu && (
              <div
                className="filters"
                data-expanded={categories.length > 7 || categories.some((c) => c.length > 10)}
                role="group"
                aria-label="Filter dishes"
              >
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={!savedOnly && safeCat === cat}
                    onClick={() => {
                      setSearch('');
                      setFilterCat(cat);
                      setSavedOnly(false);
                      scrollToFilters();
                    }}
                  >
                    <CategoryIcon name={cat} />
                    <span>{cat}</span>
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={savedOnly}
                  onClick={() => {
                    setFilterCat('All');
                    setSavedOnly((v) => !v);
                    setSearch('');
                    scrollToFilters();
                  }}
                >
                  <CategoryIcon name="Saved" />
                  <span>Saved ({saved.length})</span>
                </button>
              </div>
            )}

            {!food.length ? (
              <p className="empty">The menu is being updated. Please check back soon.</p>
            ) : !filteredFood.length && isMenu ? (
              <div className="empty" role="status">
                {savedOnly && !saved.length ? 'Tap a heart to save a dish.' : 'No matches here.'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setFilterCat('All');
                    setSearch('');
                    setSavedOnly(false);
                  }}
                >
                  Reset menu
                </button>
              </div>
            ) : null}

            <div className="catalog" id={isMenu ? 'food' : undefined} data-filtered={safeCat !== 'All' || savedOnly || Boolean(search)}>
              {shelves.map(({ name, dishes }) => (
                <section
                  key={name}
                  className="shelf"
                  id={isMenu ? name.toLowerCase().replace(/\s+/g, '-') : undefined}
                  aria-label={name}
                >
                  {isMenu && (
                    <div className="shelfHead">
                      <h2>{name}</h2>
                      <span>
                        {dishes.length} {dishes.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                  )}
                  <div className="grid dishes">
                    {dishes.map((d, idx) => (
                      <DishCard
                        key={d.id}
                        dish={d}
                        qty={bag[d.id] || 0}
                        saved={saved.includes(d.id)}
                        eager={isMenu && name === shelves[0]?.name && idx < 4}
                        onToggleSave={() => toggleSave(d.id)}
                        onOpen={() => openOrder(d.id)}
                        onUpdate={handleUpdate}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {undoDish && (
              <UndoToast
                key={`${undoDish.id}:${bag[undoDish.id] || 0}`}
                dish={undoDish}
                left={bag[undoDish.id] || 0}
                onClose={() => setUndoDishId(null)}
                onRestore={() =>
                  handleUpdate(
                    undoDish,
                    1,
                    document.querySelector(`#menu article[data-item="${undoDish.id}"]`)
                  )
                }
              />
            )}
          </section>
        )}

        {isHome && (
          <section className="frame orderNotes stallGuide" aria-labelledby="first-visit">
            <div>
              <div className="tag">{settings.cityLabel}</div>
              <h2 id="first-visit">
                First <em>visit?</em>
              </h2>
              <Link to="/visit">Opening hours &amp; directions ↗</Link>
            </div>
            <div>
              <p>
                At {settings.brandName}, the <Link to="/menu#macaroni">macaroni menu</Link> ranges from spiced chicken tikka
                to creamy malai botti. For something crisp, the <Link to="/menu#momos">fried chicken momos</Link> come
                with dip and chilli oil.
              </p>
              <p>
                Planning to share? Check the portion sizes before choosing your dishes. Check{' '}
                <Link to="/menu">menu prices</Link> and confirm today’s total on WhatsApp before pickup.
              </p>
            </div>
          </section>
        )}

        {isMenu && (
          <section className="frame orderNotes" aria-labelledby="order-notes">
            <div>
              <div className="tag">{settings.brandName}</div>
              <h2 id="order-notes">
                Before you <em>order</em>
              </h2>
              <Link to="/visit">Directions to the yellow cart ↗</Link>
            </div>
            <div>
              <details>
                <summary>Where do I collect my order?</summary>
                <p>
                  Look for the yellow cart at {settings.addressLine1}, {settings.addressLine2}. The stall is closed on{' '}
                  {settings.closedDay}s. Check the <Link to="/visit">opening hours and map</Link> and confirm your
                  pickup time on WhatsApp before leaving.
                </p>
              </details>
              <details>
                <summary>How do I check today’s prices?</summary>
                <p>
                  Prices include sample kitchen updates and estimates. Add the dishes you want,
                  review the message and tap Send in WhatsApp to confirm the total, including any items
                  marked “Ask stall”.
                </p>
              </details>
              <details>
                <summary>Can I get delivery in my area?</summary>
                <p>
                  Choose Delivery enquiry and enter your neighbourhood. The stall can confirm whether it delivers to
                  your area, the fee and the wait time. Share your full address only in the WhatsApp chat.
                </p>
              </details>
            </div>
          </section>
        )}

        {(isHome || page === 'reels') && <ReelsSection page={page === 'reels'} />}
        {page === 'recipes' && <RecipesSection />}
        {(isHome || page === 'visit') && <VisitSection page={page === 'visit'} />}
      </main>
    </>
  );
}
