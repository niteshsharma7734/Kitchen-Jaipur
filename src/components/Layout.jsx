import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ActionIcon, DownloadIcon, WhatsAppIcon } from './Icons.jsx';
import { SocialLinks } from './ReelsSection.jsx';
import { OrderDialog } from './OrderDialog.jsx';
import { useStorefront } from './StorefrontContext.jsx';
import { isDummyPhone } from '../lib/defaultData.js';

const NAV_ITEMS = [
  ['/', 'Home', 'M3 10L12 3L21 10V19Q21 21 19 21H15V14H9V21H5Q3 21 3 19Z'],
  ['/menu', 'Menu', 'M2 18H22M4 15A8 8 0 0 1 20 15H4ZM12 7V4M10 4H14M6 21H18'],
  ['/reels', 'Reels', 'M7 3H17Q21 3 21 7V17Q21 21 17 21H7Q3 21 3 17V7Q3 3 7 3ZM3 9H21M7 3L11 9M14 3L18 9M10 12L15 15L10 18Z'],
  ['/recipes', 'Recipes', 'M12 6Q8 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q16 3 12 6V20'],
  ['/visit', 'Find us', 'M20 10C20 15 12 22 12 22S4 15 4 10A8 8 0 0 1 20 10ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10'],
];

export function BrandMark({ onClick }) {
  const { settings } = useStorefront();
  return (
    <Link className="brand" to="/" onClick={onClick} aria-label={`${settings.brandName} home`}>
      {settings.shortName}
      <span>{settings.subName}</span>
    </Link>
  );
}

export function Layout({ children }) {
  const { bagCount, bagEstimate, openOrder, settings, food } = useStorefront();
  const location = useLocation();
  const drawerRef = useRef(null);
  const installRef = useRef(null);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installMsg, setInstallMsg] = useState('');

  useEffect(() => {
    drawerRef.current?.close();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  useEffect(() => {
    const mq = matchMedia('(min-width:961px)');
    const onResize = () => {
      if (mq.matches) drawerRef.current?.close();
    };
    mq.addEventListener('change', onResize);
    return () => mq.removeEventListener('change', onResize);
  }, []);

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const triggerInstall = async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        setDeferredPrompt(null);
      } else {
        setInstallMsg(
          'On iPhone/Safari tap Share → Add to Home Screen. On Android/Chrome open the browser menu → Install app.'
        );
        installRef.current?.showModal();
      }
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('ak-install', triggerInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('ak-install', triggerInstall);
    };
  }, [deferredPrompt]);

  const navLinks = (
    <nav className="sections" aria-label="Main navigation">
      {NAV_ITEMS.map(([to, label, d]) => (
        <Link
          key={to}
          to={to}
          onClick={() => drawerRef.current?.close()}
          aria-current={location.pathname === to ? 'page' : undefined}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
            <path d={d} />
          </svg>
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );

  const stackImages = [0, 5, 3]
    .map((id) => food.find((d) => d.id === id && d.image))
    .filter(Boolean);
  const finalStack = stackImages.length >= 3 ? stackImages : food.filter((d) => d.image).slice(0, 3);

  const bannerText =
    settings.statusBanner ||
    (settings.storeStatus === 'closed'
      ? 'Today the cart is closed. Browse the menu & check WhatsApp for reopening.'
      : settings.storeStatus === 'busy'
      ? 'High rush right now — confirm wait time on WhatsApp before leaving.'
      : '');

  return (
    <>
      <button
        className="installDock"
        type="button"
        data-phase="idle"
        onClick={() => window.dispatchEvent(new Event('ak-install'))}
      >
        <img src="/ak-logo.jpg" alt="" width="38" height="38" />
        <span aria-live="polite">Install app</span>
        <b aria-hidden="true">
          <DownloadIcon />
        </b>
      </button>

      <dialog ref={installRef} className="installGuide" aria-label={`Install ${settings.brandName}`}>
        <img src="/ak-logo.jpg" width="68" height="68" alt="" />
        <h2>Install {settings.brandName}</h2>
        <p>{installMsg}</p>
        <button type="button" onClick={() => installRef.current?.close()}>
          Got it
        </button>
      </dialog>

      <a href="#main" className="skip">
        Skip to content
      </a>

      {bannerText && (
        <div
          className="akStatusBanner"
          data-status={settings.storeStatus || 'open'}
          role="status"
        >
          <span>{bannerText}</span>
        </div>
      )}

      <header>
        <div className="frame">
          <button
            type="button"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            className="hamburger"
            onClick={() => drawerRef.current?.showModal()}
          >
            <ActionIcon type="menu" />
          </button>
          <BrandMark />
          {navLinks}
          <div className="orderTools">
            <button
              type="button"
              className="cta cart receipt"
              data-long={bagCount >= 100 || bagEstimate.length > 10}
              onClick={() => openOrder(null)}
            >
              <span>Your order</span>
              <strong>
                <b>{bagCount}</b>
                {bagCount ? ` · ${bagEstimate}` : ' items'}
              </strong>
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={drawerRef}
        className="drawer"
        aria-label="Site navigation"
        onClick={(e) => e.currentTarget === e.target && drawerRef.current?.close()}
      >
        <div className="drawerBody">
          <div className="drawerTop">
            <BrandMark onClick={() => drawerRef.current?.close()} />
            <button type="button" onClick={() => drawerRef.current?.close()} aria-label="Close navigation">
              <ActionIcon type="close" />
            </button>
          </div>
          {navLinks}
          <button
            type="button"
            className="akInstall ak-drawerApp"
            onClick={() => {
              drawerRef.current?.close();
              window.dispatchEvent(new Event('ak-install'));
            }}
          >
            Install app <DownloadIcon />
          </button>
          {isDummyPhone(settings.whatsappNumber) ? (
            <button
              type="button"
              className="chatLink"
              aria-label="WhatsApp demo mode"
              onClick={() => {
                drawerRef.current?.close();
                openOrder(null);
              }}
            >
              <WhatsAppIcon />
              WhatsApp (Demo)
            </button>
          ) : (
            <a
              className="chatLink"
              href={`https://wa.me/${settings.whatsappNumber}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Chat on WhatsApp"
            >
              <WhatsAppIcon />
              WhatsApp
            </a>
          )}
          <Link className="directions" to="/visit" onClick={() => drawerRef.current?.close()}>
            <ActionIcon type="pin" /> {settings.shortLocation}
          </Link>
        </div>
      </dialog>

      {children}

      <footer className="signoff">
        <div className="frame footerBanner">
          <Link to="/menu">
            <span>
              {location.pathname === '/menu' ? 'Back to' : 'Explore the'} <em>menu</em>
            </span>
            <div className="dishStack" aria-hidden="true">
              {finalStack.map((d) => (
                <img key={d.id} loading="lazy" src={d.image} alt="" />
              ))}
            </div>
            <ActionIcon type="arrow" />
          </Link>
        </div>

        <div className="frame end">
          <div className="footBrand">
            <BrandMark />
            <p>
              {settings.addressLine1}
              <br />
              {settings.addressLine2}
            </p>
          </div>
          <div className="footGroup">
            <b>Explore</b>
            <button
              type="button"
              className="akInstall"
              onClick={() => window.dispatchEvent(new Event('ak-install'))}
            >
              Install app ↗
            </button>
            <Link to="/menu">Food menu</Link>
            <Link to="/reels">Reels</Link>
            <Link to="/recipes">Recipes</Link>
            <Link to="/visit">Directions</Link>
            <Link to="/admin">Admin panel ↗</Link>
          </div>
          <div className="footGroup">
            <b>Follow</b>
            <SocialLinks />
          </div>
          <div className="footGroup contact">
            <b>Visit the stall</b>
            <span>
              {settings.daysOpen} · {settings.hoursOpen}
            </span>
            <span>{settings.closedDay} closed</span>
            {isDummyPhone(settings.whatsappNumber) ? (
              <span>{settings.phoneDisplay} (Demo)</span>
            ) : (
              <a href={`tel:${settings.phoneHref}`}>{settings.phoneDisplay}</a>
            )}
            {isDummyPhone(settings.whatsappNumber) ? (
              <button
                type="button"
                className="chatLink"
                aria-label="WhatsApp demo mode"
                onClick={() => openOrder(null)}
              >
                <WhatsAppIcon />
                WhatsApp (Demo)
              </button>
            ) : (
              <a
                className="chatLink"
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Chat on WhatsApp"
              >
                <WhatsAppIcon />
                WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="frame legal">
          <span>
            <Link to="/">{settings.brandName}</Link> · Confirm prices and availability on WhatsApp.
          </span>
          <a href="#main">Back to top ↑</a>
        </div>
      </footer>

      <OrderDialog />
    </>
  );
}
