import React from 'react';
import { Link } from 'react-router-dom';
import { useStorefront } from './StorefrontContext.jsx';
import { isDummyPhone } from '../lib/defaultData.js';

export function VisitSection({ page = false }) {
  const { settings } = useStorefront();
  const dummy = isDummyPhone(settings.whatsappNumber);
  return (
    <section id="visit" className="golden">
      <div className="landmark">
        <div className="cartImage">
          <img
            loading={page ? 'eager' : 'lazy'}
            decoding="async"
            src={settings.cartPhoto || '/real/cart-clean.jpg'}
            alt="The yellow food cart"
          />
        </div>
        <div className="where">
          <div className="tag">{settings.cityLabel}</div>
          {page ? <h1>The yellow cart</h1> : <h2>The yellow cart</h2>}
          <p>
            {settings.addressLine1}
            <br />
            {settings.addressLine2}
          </p>
          <div className="hours">
            <div>
              <b>{settings.daysOpen}</b>
              <span>{settings.hoursOpen}</span>
            </div>
            <div>
              <b>{settings.closedDay}</b>
              <span>Closed</span>
            </div>
            <div>
              <b>Call</b>
              {dummy ? (
                <span>{settings.phoneDisplay} (Demo)</span>
              ) : (
                <a href={`tel:${settings.phoneHref}`}>{settings.phoneDisplay}</a>
              )}
            </div>
            <div>
              <b>WhatsApp</b>
              {dummy ? (
                <span>Demo number (update in Admin)</span>
              ) : (
                <a rel="noreferrer" target="_blank" href={`https://wa.me/${settings.whatsappNumber}`}>
                  Chat with us ↗
                </a>
              )}
            </div>
            {settings.hoursNote && <small>{settings.hoursNote}</small>}
          </div>
          {settings.mapsUrl ? (
            <a className="cta" target="_blank" rel="noreferrer" href={settings.mapsUrl}>
              Open in Maps ↗
            </a>
          ) : (
            <Link className="cta" to="/menu">
              Explore menu →
            </Link>
          )}
        </div>
      </div>

      {page && (
        <div className="frame pickup">
          <div className="location">
            <div className="tag">{settings.shortLocation}</div>
            <h2>Picking up?</h2>
            <p>
              Add your dishes to the bag and choose a pickup time. Submit your order and wait for confirmation before
              heading out.
            </p>
            <Link className="cta" to="/menu">
              Our menu →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
