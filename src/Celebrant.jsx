import SilkRise from './SilkRise.jsx';
import React from 'react';
import './celebrant.css';

function Portrait({name,photo,height}) {
  // Extend only the straight sides. Both arches and the photograph keep their proportions.
  const arch = `M144 12H636Q685 12 692 54Q770 49 770 125V${height-123}q0 78-94 72q-14 39-56 39H160q-42 0-56-39q-94 6-94-72V125Q10 49 88 54Q95 12 144 12Z`;
  return <svg className="meet-photo" viewBox={`0 0 780 ${height}`} role="img" aria-label={name}>
    <defs>
      <clipPath id="meet-window"><path d={arch}/></clipPath>
      <linearGradient id="meet-gold" x2="1" y2=".45">
        {['#a96223','#ffe5a0','#bd7221','#ffe6ac','#aa5b16'].map((color,i)=>
          <stop key={color} offset={i/4} stopColor={color}/>)}
      </linearGradient>
    </defs>
    <path d={arch} fill="#fff3db" stroke="url(#meet-gold)" strokeWidth="22"/>
    <path d={arch} fill="none" stroke="#fff1d6" strokeWidth="18"/>
    <path d={arch} fill="none" stroke="#f7d6a3" strokeWidth="11"/>
    {/* Keep the original portrait's aspect ratio and frame the face above centre. */}
    <image href={photo} x="-211" y={height > 597 ? -535 : -599} width="1244" height="1870" clipPath="url(#meet-window)"/>
    <path d={arch} fill="none" stroke="url(#meet-gold)" strokeWidth="2"/>
  </svg>;
}

function Rule({lotus}) {
  return <div className={'meet-rule'+(lotus?' lotus-rule':'')} aria-hidden="true">
    {lotus ? <svg viewBox="0 0 100 40" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="5" cy="22" r="4" fill="currentColor"/><circle cx="95" cy="22" r="4" fill="currentColor"/>
      <path d="M50 35Q35 24 50 3Q65 24 50 35ZM50 35Q33 35 30 12Q39 12 44 20M50 35Q67 35 70 12Q61 12 56 20M33 22L25 23Q34 40 50 35Q66 40 75 23L67 22"/>
    </svg> : <svg viewBox="-17 -15 34 30" fill="currentColor">
      {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+')'} d="M0-2Q-8-6 0-14Q8-6 0-2M4-4L8-8L7-4Z"/>)}
    </svg>}
  </div>;
}

function Nameplate({name}) {
  return <div className="meet-name">
    <span>{name}</span>
  </div>;
}

export default function Celebrant({copy,photo,frameHeight}) {
  const {occasion,heading,message}=copy.celebrant;
  return <section id="celebrant" className="meet" aria-labelledby="meet-heading">
    {['left','right'].map(side=><div aria-hidden="true" className={'meet-side '+side} key={side}>
      <div className="meet-toran"><span/></div>
    </div>)}
    <div className="meet-card">
      <SilkRise as="header">
        <p data-silk="subtitle" className="meet-occasion">{occasion}</p>
        <Rule/>
        <h2 data-silk="heading" id="meet-heading">{heading}</h2>
      </SilkRise>
      <Rule lotus/>
      <div className="meet-frame">
        <Portrait name={copy.name} photo={photo} height={frameHeight}/>
        <i className="meet-spray" aria-hidden="true"/><i className="meet-spray right" aria-hidden="true"/>
      </div>
      <Nameplate name={copy.name}/>
      <Rule/>
      <SilkRise as="p" variant="paragraph" className="meet-message">{message}</SilkRise>
    </div>
  </section>;
}
