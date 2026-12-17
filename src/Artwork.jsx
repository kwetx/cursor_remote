import React from 'react'

export function Orb({ active = false }) {
  return <div className={`orb ${active ? 'active' : ''}`} aria-hidden="true">
    <img src="/orb.webp" alt="" draggable="false" />
    <div className="bars">
      {[20, 43, 67, 37, 56, 32, 15].map((h, i) =>
        <i key={h} style={{ height: `${h}%`, animationDelay: `${-.31 * i}s` }} />)}
    </div>
  </div>
}

export function TopicArt({ index }) {
  return <svg className="topic-art" viewBox="0 0 72 72" aria-hidden="true">
    <defs>
      <linearGradient id={`cloud${index}`} x2=".3" y2="1">
        <stop stopColor="white"/><stop offset="1" stopColor={index === 0 ? '#ffc199' : '#b5b2ff'}/>
      </linearGradient>
      <linearGradient id={`ink${index}`} x1=".3" y1="0" x2=".6" y2="1">
        <stop stopColor={['#ffe55b','#87e2ff','#bd9aff'][index]}/>
        <stop offset="1" stopColor={['#ff862c','#3966fe','#6452ed'][index]}/>
      </linearGradient>
    </defs>
    {index === 0 && <>
      <g stroke="#ffb333" strokeWidth="3.5" strokeLinecap="round">
        {[0,45,90,135,180,225,270,315].map(a => <path key={a} d="M34 6v5" transform={`rotate(${a} 34 33)`} />)}
      </g>
      <circle cx="34" cy="33" r="18.5" fill="url(#ink0)"/>
      <path d="M21 30Q23 22 31 20" stroke="#fff8ad" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
      <path d="M28 57a8 8 0 0 1 0-16 13 13 0 0 1 24 1 8 8 0 0 1 3 16z" fill="url(#cloud0)" stroke="white"/>
    </>}
    {index === 1 && <>
      <path d="M6 33Q3 31 9 29L60 9q7-2 5 5L52 60q-1 5-6 2L32 50l-10 8 1-17z" fill="url(#ink1)"/>
      <path d="M23 40 60 14 30 45l-8 13z" fill="#e7faff"/>
      <path d="M30 45l-8 13 14-9z" fill="#3054e2"/>
      <path d="M9 30 60 10 24 38z" fill="#fff" opacity=".24"/>
      <path d="m10 46-5 3m11 1-7 8" stroke="#80bcff" strokeWidth="3" strokeLinecap="round"/>
    </>}
    {index === 2 && <>
      <path d="M35 8C4 9 1 56 34 60q22 2 28-23C41 49 25 26 35 8" fill="url(#ink2)"/>
      <path d="M49 6q1 10 9 11-8 1-9 10-2-9-10-10 9-2 10-11M61 24q1 5 5 6-5 1-5 6-1-5-6-6 5-1 6-6" fill="#ffbf53"/>
      <path d="M16 62a7 7 0 0 1 1-14 11 11 0 0 1 21 2 6 6 0 0 1 1 12z" fill="url(#cloud2)" stroke="white"/>
    </>}
  </svg>
}
