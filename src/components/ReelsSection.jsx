import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStorefront } from './StorefrontContext.jsx';

export function SocialLinks() {
  const { settings } = useStorefront();
  const links = [
    ['Instagram', settings.instagram],
    ['Facebook', settings.facebook],
    ['TikTok', settings.tiktok],
    ['YouTube', settings.youtube],
  ].filter(([, url]) => Boolean(url));
  if (!links.length) {
    return (
      <div className="social">
        <span style={{ opacity: 0.72, fontSize: 13 }}>Add social links in Admin → Settings</span>
      </div>
    );
  }
  return (
    <div className="social">
      {links.map(([label, url]) => (
        <a key={label} href={url} target="_blank" rel="noreferrer">
          {label} ↗
        </a>
      ))}
    </div>
  );
}

export function ReelsSection({ page = false }) {
  const { reels, posters, shorts, settings } = useStorefront();
  const touchStartX = useRef(0);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const stripRef = useRef(null);
  const dialogRef = useRef(null);

  if (!reels.length) return null;
  const safeIdx = active % reels.length;
  const current = reels[safeIdx];

  const selectReel = (idx) => {
    const next = (idx + reels.length) % reels.length;
    setActive(next);
    const container = stripRef.current;
    const item = container?.children[next];
    if (container && item) {
      container.scrollBy({
        left: item.getBoundingClientRect().left - container.getBoundingClientRect().left - (container.clientWidth - item.clientWidth) / 2,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    }
  };

  const openModal = (idx) => {
    setLoaded(false);
    selectReel(idx);
    setPlaying(true);
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  };

  return (
    <section className="media stories filmRoom" id="reels">
      <div className="frame">
        <div className="cinema">
          <div className="tag">Instagram · {settings.socialHandle || '@yourkitchen'}</div>
          <div className="title">
            {page ? <h1>Stall reels</h1> : <h2>Stall reels</h2>}
            <div className="filmControls">
              <button type="button" onClick={() => selectReel(safeIdx - 1)} aria-label="Previous reel">←</button>
              <button type="button" onClick={() => selectReel(safeIdx + 1)} aria-label="Next reel">→</button>
            </div>
          </div>
          <div className="screening">
            <div className="bubbles" ref={stripRef} role="group" aria-label="Choose a reel">
              {reels.map((r, idx) => (
                <button
                  key={r.title + idx}
                  type="button"
                  className="bubble"
                  aria-label={r.title}
                  aria-pressed={safeIdx === idx}
                  onClick={() => selectReel(idx)}
                >
                  <img src={r.thumb} alt="" decoding="async" loading={page ? 'eager' : 'lazy'} />
                  <small>{String(idx + 1).padStart(2, '0')}</small>
                  <span>{r.title}</span>
                  <i aria-hidden="true">{safeIdx === idx ? '▶' : '↗'}</i>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="storyStage"
              data-story={safeIdx}
              onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                const dx = e.changedTouches[0].clientX - touchStartX.current;
                if (Math.abs(dx) > 55) selectReel(safeIdx + (dx < 0 ? 1 : -1));
              }}
              onClick={() => openModal(safeIdx)}
            >
              <img src={current.thumb} loading={page ? 'eager' : 'lazy'} alt="" />
              <span aria-hidden="true">
                <svg viewBox="0 0 32 32" width="32" height="32">
                  <path d="M9 4L28 16L9 28Z" fill="currentColor" />
                </svg>
              </span>
              <strong aria-live="polite">
                <small>{String(safeIdx + 1).padStart(2, '0')} / {String(reels.length).padStart(2, '0')}</small>
                {current.title}
              </strong>
            </button>
          </div>
          {page ? (
            settings.instagram ? (
              <a className="moreFilms" href={settings.instagram} target="_blank" rel="noreferrer">
                Follow on Instagram ↗
              </a>
            ) : (
              <Link className="moreFilms" to="/menu">
                Explore the menu →
              </Link>
            )
          ) : (
            <Link className="moreFilms" to="/reels">
              See photos and Shorts →
            </Link>
          )}

          <dialog
            ref={dialogRef}
            className="player"
            aria-labelledby="videoTitle"
            onClose={() => setPlaying(false)}
            onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') openModal(safeIdx + 1);
              if (e.key === 'ArrowLeft') openModal(safeIdx - 1);
            }}
          >
            <div className="screen">
              <div className="videoTitle">
                <span>{safeIdx + 1} / {reels.length}</span>
                <b id="videoTitle" aria-live="polite">{current.title}</b>
                <button type="button" aria-label="Close reel" onClick={() => dialogRef.current?.close()}>×</button>
              </div>
              <div className="screenFrame">
                {playing && current.id ? (
                  <>
                    <iframe
                      key={current.id}
                      title={current.title}
                      src={`https://www.instagram.com/reel/${current.id}/embed/`}
                      allowFullScreen
                      onLoad={() => setLoaded(true)}
                    />
                    {!loaded && <span role="status">Loading reel…</span>}
                  </>
                ) : (
                  <img
                    src={current.thumb}
                    alt={current.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
              </div>
              <div className="videoFoot">
                {current.id ? (
                  <a href={`https://www.instagram.com/reel/${current.id}/`} target="_blank" rel="noreferrer">
                    Open Instagram ↗
                  </a>
                ) : (
                  <span>Add a reel ID in Admin → Reels &amp; Media</span>
                )}
                <div className="filmControls">
                  <button type="button" onClick={() => openModal(safeIdx - 1)} aria-label="Previous reel">←</button>
                  <button type="button" onClick={() => openModal(safeIdx + 1)} aria-label="Next reel">→</button>
                </div>
              </div>
            </div>
          </dialog>
        </div>

        {page && (
          <section className="originals" id="photos">
            <div className="tag">Gallery · Menu posters</div>
            <h2>From the stall</h2>
            <p>Sample food posters from the kitchen menu. Update links anytime in Admin.</p>
            <div className="posts">
              {posters.map((p, i) =>
                p.url ? (
                  <a key={p.title + i} href={p.url} target="_blank" rel="noreferrer">
                    <img loading="lazy" src={p.image} alt={p.title} />
                    {p.title} ↗
                  </a>
                ) : (
                  <Link key={p.title + i} to="/menu">
                    <img loading="lazy" src={p.image} alt={p.title} />
                    {p.title}
                  </Link>
                )
              )}
            </div>
            <section className="shorts">
              <div className="tag">Video Clips · Behind the scenes</div>
              <h2>Kitchen Shorts</h2>
              <div className="strip">
                {shorts.map((s, i) => {
                  const thumb = s.thumb || (s.id ? `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg` : '/real/stall-clean.jpg');
                  return s.id ? (
                    <a key={s.id + i} href={`https://www.youtube.com/shorts/${s.id}`} target="_blank" rel="noreferrer">
                      <img alt="" loading="lazy" src={thumb} />
                      <span>▶ {s.title}</span>
                    </a>
                  ) : (
                    <Link key={s.title + i} to="/menu">
                      <img alt="" loading="lazy" src={thumb} />
                      <span>▶ {s.title}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
            <SocialLinks />
          </section>
        )}
      </div>
    </section>
  );
}
