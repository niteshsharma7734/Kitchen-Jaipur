import React, { useEffect, useState } from 'react';

export function OpeningSplash() {
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem('ak-splash-seen') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (hidden) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setHidden(true);
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem('ak-splash-seen', '1');
      } catch {
        // ignore
      }
      setHidden(true);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [hidden]);

  if (hidden) return null;

  return (
    <div className="opening" aria-hidden="true">
      <div className="openingField" />
      <svg className="openingTicks" viewBox="0 0 760 360" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="5">
        <path pathLength="1" d="M93 120Q67 103 30 101M111 78L77 39M88 162L46 171" />
        <path pathLength="1" d="M667 240Q693 257 730 259M649 282L683 321M672 198L714 189" />
      </svg>
      <div className="openingMark">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" className="akSeal" fill="#18140f" role="img" aria-label="AK’s Kitchen">
          <g className="akArtwork">
            <circle cx="250" cy="250" r="249" fill="#ffca39" />
            <g fill="none" stroke="#18140f" className="sealLines">
              <circle cx="250" cy="250" r="235" strokeWidth="8" pathLength="1" />
              <circle cx="250" cy="250" r="224" strokeWidth="2.6" pathLength="1" />
            </g>
            <g className="akLetter">
              <path d="M93 315v-5q18-2 25-26l61-151h27l49 145q-4 12-1 26l1 11h-68v-5q28-2 20-25l-39-116-39 115q-9 25 22 26v5Z" />
              <path d="M249 134h57v5q-13 1-13 16v68l60-61q21-22-9-23v-5h66v5q-17 0-34 15l-57 57 69 85q12 14 26 14v5h-34q-27 0-40-20l-47-63v26q-7-6-8-14v-66q0-8-5-8t-5 8v66q0 8-8 14V155q0-16-18-16Z" />
              <path d="M280 153q6 0 5 21l-1 63q0 13 8 22 9 10 7 26l-4 30h-3l-1-35q0-5-3-5t-3 5l-1 35h-3l-1-35q0-5-3-5t-3 5l-1 35h-3l-1-35q0-5-3-5t-3 5l-1 35h-3l-3-30q-2-16 8-26 11-10 11-22l-1-63q-1-21 6-21Z" stroke="#ffca39" strokeWidth="4" paintOrder="stroke" />
            </g>
            <g className="akCross">
              <path fill="#ffca39" d="M157 223Q212 192 254 153Q201 222 154 231Z" />
              <path d="M74 211Q138 239 254 153Q159 252 74 211Z" />
            </g>
            <g className="akHat">
              <g transform="rotate(-19 166 135)" fill="#ffca39" stroke="#18140f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M134 122C104 117 110 83 138 86C144 59 184 58 192 85C219 78 228 113 201 122L199 145Q169 130 136 144Z" />
                <path d="M136 134Q166 121 200 135M138 86q-3 10 2 16m52-17q4 6 2 15M147 126q1-10-4-16m16 13q-3-11 0-20m22 20q-2-10 4-17m6 20q1-7 6-12" strokeWidth="3.2" fill="none" />
              </g>
            </g>
            <g className="akScript">
              <text x="250" y="370" textAnchor="middle" fill="#18140f" fontFamily="Script, cursive" fontSize="54">AK’s Kitchen</text>
            </g>
            <g className="akMotto">
              <text x="250" y="406" textAnchor="middle" fill="#18140f" fontFamily="DM, Arial, sans-serif" fontSize="13" fontWeight="700" letterSpacing="1.6">WHERE TASTE MEETS THE LEAD</text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
