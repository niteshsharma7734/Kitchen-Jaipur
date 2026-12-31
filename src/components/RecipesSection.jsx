import React from 'react';
import { Link } from 'react-router-dom';
import { useStorefront } from './StorefrontContext.jsx';

export function RecipesSection() {
  const { recipes, settings } = useStorefront();
  if (!recipes.length) return null;
  const lead = recipes.find((r) => r.featured) || recipes[0];
  const rest = recipes.filter((r) => r !== lead);

  const getThumb = (r) => r.thumb || (r.id ? `https://i.ytimg.com/vi/${r.id}/hqdefault.jpg` : '/real/0.webp');

  return (
    <section id="recipes">
      <div className="frame">
        <div className="journal">
          <div className="journalName">
            <div className="tag">{settings.brandName} · Recipes</div>
            <h1>Kitchen journal</h1>
          </div>
          {lead.id ? (
            <a
              className="leadPhoto"
              href={`https://www.youtube.com/watch?v=${lead.id}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Watch ${lead.title}`}
            >
              <img src={getThumb(lead)} alt={lead.title} />
            </a>
          ) : (
            <Link className="leadPhoto" to="/menu" aria-label={`Explore ${lead.title}`}>
              <img src={getThumb(lead)} alt={lead.title} />
            </Link>
          )}
          <div className="leadText">
            <h2>{lead.title}</h2>
            {lead.id ? (
              <a
                className="cta"
                href={`https://www.youtube.com/watch?v=${lead.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                ▶ &nbsp; Watch · {lead.duration}
              </a>
            ) : (
              <Link className="cta" to="/menu">
                ▶ &nbsp; Preview · {lead.duration}
              </Link>
            )}
          </div>
        </div>
        <p>Sample home-style recipes. Add your own YouTube video IDs anytime from Admin → Recipes.</p>
        <div className="films">
          {rest.map((r, i) => {
            const inner = (
              <>
                <img loading="lazy" src={getThumb(r)} alt={r.title} />
                <div>
                  <small>
                    EP. {String(i + 2).padStart(2, '0')} · {r.duration}
                  </small>
                  <h3>{r.title}</h3>
                </div>
                <span aria-hidden="true">▶</span>
              </>
            );
            return r.id ? (
              <a key={r.id + i} href={`https://www.youtube.com/watch?v=${r.id}`} target="_blank" rel="noopener noreferrer">
                {inner}
              </a>
            ) : (
              <Link key={r.title + i} to="/menu">
                {inner}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
