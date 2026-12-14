import React from 'react';

// The straight top border is only used when the invitation omits Haldi.
export default function ScheduleWave({position, children}) {
  return <div className={`schedule-wave schedule-wave-${position}`} aria-hidden="true">
    {position === 'top' && <span className="schedule-wave-border"/>}
    {children}
  </div>;
}
