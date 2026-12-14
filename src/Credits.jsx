import React from 'react';

// The credits at the foot of the invitation (the maker, the photographer), side by side on wide screens and one under
// the other on phones, each with its Instagram glyph on the line below. Everything comes from public/data.json
// (credits), and all of it is optional: without credits, or with every entry hidden, nothing shows. An entry shows
// when it has text and name and "show" is not false; url links the name, with linkTitle as the link's tooltip;
// underline gives the name its gold underline (a linked name always has it); instagram adds the glyph.
function Instagram() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" fill="none" stroke="currentColor" strokeWidth="1.9"/>
    <circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.9"/>
    <circle cx="17.4" cy="6.6" r="1.25" fill="currentColor"/>
  </svg>;
}

export default function Credits({credits}) {
  const list = (credits || []).filter(credit => credit.show !== false && credit.text && credit.name);
  if (!list.length) return null;
  return <aside className="credits" lang="en" aria-label="Credits">
    {list.map(({text, name, url, linkTitle, underline, instagram}) => {
      const nameClass = 'credit-name' + (url || underline ? ' underlined' : '');
      return <div className="credit" key={name}>
        <p>
          {text}{' '}
          {url
            ? <a className={nameClass} href={url} title={linkTitle} target="_blank" rel="noopener">{name}</a>
            : <span className={nameClass}>{name}</span>}
        </p>
        {instagram && <a className="credit-instagram" href={instagram} target="_blank" rel="noopener"
          aria-label={`${name} on Instagram`}><Instagram/></a>}
      </div>;
    })}
  </aside>;
}
