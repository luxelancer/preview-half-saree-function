import React from 'react';

// The maker's mark at the foot of the invitation. Its words and links come from public/data.json (credit); it shows
// only when credit.text and credit.name are set, links the name when credit.url is set, and adds the Instagram
// button when credit.instagram is set.
export default function Credit({credit}) {
  if (!credit?.text || !credit.name) return null;
  const {text, name, url, instagram} = credit;
  return <aside className="credit" lang="en" aria-label={`${text} ${name}`}>
    <p>
      {text}{' '}
      {url
        ? <a className="credit-name" href={url} target="_blank" rel="noopener">{name}</a>
        : <span className="credit-name">{name}</span>}
    </p>
    {instagram && <a className="credit-instagram" href={instagram} target="_blank" rel="noopener"
      aria-label={`${name} on Instagram`}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" fill="none" stroke="currentColor" strokeWidth="1.9"/>
        <circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.9"/>
        <circle cx="17.4" cy="6.6" r="1.25" fill="currentColor"/>
      </svg>
    </a>}
  </aside>;
}
