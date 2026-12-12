import React from 'react';

// Marigold petals drifting down the Haldi panel. They reuse the hero's petal drift and hide under reduced motion.
const petalSpots = [[9, 18, -3, 17], [23, 58, -9, 21], [41, 10, -6, 19], [57, 44, -12, 23], [71, 22, -2, 18], [86, 62, -8, 22], [34, 80, -14, 20], [93, 30, -5, 16]];

export function MarigoldPetals() {
  return <div className="petals marigold-petals" aria-hidden="true">
    {petalSpots.map(([x, y, delay, duration]) => <i key={x}
      style={{'--x': x + '%', '--y': y + '%', '--delay': delay + 's', '--dur': duration + 's'}}/>)}
  </div>;
}
