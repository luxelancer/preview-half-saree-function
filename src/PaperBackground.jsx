import React, {useId} from 'react';

export default function PaperBackground() {
  const id = useId();
  // Frame only the undecorated center. Reflect each edge so the fibers meet
  // continuously without stretching the paper to the height of the page.
  return <svg className="paper-background" aria-hidden="true">
    <defs>
      <svg id={id} viewBox="177 300 768 768" width="512" height="512" overflow="hidden">
        <image href="/art/celebrant-paper.webp" width="1122" height="1402"/>
      </svg>
      <pattern id={id+'-tile'} patternUnits="userSpaceOnUse" width="1024" height="1024">
        <use href={'#'+id}/>
        <use href={'#'+id} transform="translate(1024 0) scale(-1 1)"/>
        <use href={'#'+id} transform="translate(0 1024) scale(1 -1)"/>
        <use href={'#'+id} transform="translate(1024 1024) scale(-1 -1)"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={'url(#'+id+'-tile)'}/>
  </svg>;
}
