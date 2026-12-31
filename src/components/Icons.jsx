import React from 'react';

export function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path d="M3.7 17.1a10 10 0 1 1 3.5 3.4L2 22Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M8 6.5c-3 1-1 6 2.3 8.7 3 2.5 7 3 7.5-.2.2-.9-.6-1-2.8-2.1-.8-.4-1.1 1.7-2 1.3a8 8 0 0 1-3.5-3c-.4-.7 1.3-1.2 1-2L9.4 7c-.2-.5-.6-.6-1.4-.5"
      />
    </svg>
  );
}

export function ActionIcon({ type }) {
  const paths = {
    bag: 'M4 7H20L21 21H3ZM8 10V6a4 4 0 018 0v4',
    arrow: 'M3 12H21M14 5l7 7-7 7',
    pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0116 0ZM15 10a3 3 0 11-6 0a3 3 0 116 0',
    search: 'M17 10a7 7 0 11-14 0a7 7 0 1114 0ZM15 15l6 6',
    close: 'M5 5l14 14M19 5L5 19',
    menu: 'M3 5h18M3 12h12M3 19h18M20 11l1 1-1 1',
  };
  return (
    <svg aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d={paths[type] || paths.arrow} />
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4" />
    </svg>
  );
}

export function StepIcon({ icon }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icon === 'plus' ? 'M5 12h14M12 5v14' : 'M5 12h14'} />
    </svg>
  );
}

export function CategoryIcon({ name }) {
  const shapes = {
    All: 'M2 19H22|M4 16A8 8 0 0 1 20 16ZM12 8V5M10 5H14',
    Macaroni: 'M2 12H22Q19 21 12 21T2 12|M6 12V9Q6 6 9 6H22M10 12V9H21M14 12V9|M4 3H22',
    Momos: 'M2 15Q2 11 12 4Q22 11 22 15C22 22 2 22 2 15ZM12 5Q7 10 8 15M12 5Q17 10 16 15',
    Mains: 'M6 7A9 9 0 1 0 18 7M9 7A5.5 5.5 0 1 0 15 7|M8 2V5|M12 1V4|M16 2V5',
    Drinks: 'M5 7H19L17 22H7ZM4 7H20|M13 7L15 2H20|M7 13H17',
    Fries: 'M4 10Q12 15 20 10L18 22H6Z|M6 11L4 4L8 3L10 12|M11 12V2H15V12|M15 10L17 5L21 6L19 10',
    Dips: 'M2 13H22Q21 21 12 21T2 13|M5 13C4 9 14 8 13 3Q20 7 19 13M9 13Q14 12 15 9',
    Saved: 'M12 21C7 17 2 13 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 5-5 9-10 13Z',
  };
  const d = Object.hasOwn(shapes, name) ? shapes[name] : shapes.All;
  return (
    <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <g data-motion={name}>
        {d.split('|').map((path, i) => (
          <path d={path} key={i} />
        ))}
      </g>
    </svg>
  );
}

export function HeartIcon({ filled }) {
  return (
    <svg width="22" height="22" stroke="currentColor" strokeWidth="1.8" fill={filled ? 'currentColor' : 'none'} viewBox="0 0 24 24">
      <path d="M12 21C7 17 2 13 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 5-5 9-10 13Z" />
    </svg>
  );
}

export function Price({ value }) {
  return value ? (
    <strong className="money">
      <small>Rs.</small> {Number(value).toLocaleString('en-US')}
    </strong>
  ) : (
    <strong className="quotePrice">Ask stall</strong>
  );
}
