function formatSchedule(timestamp, timeZone, lang, {morning, time}) {
  const start = new Date(timestamp);
  const locale = lang + '-IN';
  const format = options => new Intl.DateTimeFormat(locale, {timeZone, ...options});
  const clockOptions = {hour: 'numeric', minute: '2-digit', hour12: true};
  let clock = format(clockOptions).format(start).toUpperCase();

  if (lang === 'te') {
    const parts = format({...clockOptions, dayPeriod: 'long'}).formatToParts(start);
    morning = parts.find(part => part.type === 'dayPeriod')?.value || morning;
    clock = parts.filter(part => part.type !== 'dayPeriod').map(part => part.value).join('').trim();
  }

  return {
    day: format({weekday: 'long'}).format(start),
    date: format({day: 'numeric', month: 'long', year: 'numeric'}).format(start),
    morning,
    time: time.replace('{time}', clock)
  };
}

export function prepareInvitation({event, copy}) {
  for (const lang of ['te', 'en']) {
    const c = copy[lang];
    c.page = c.name + ' · ' + (c.pageTitle || c.title);
    if (event.haldiStart && c.haldi) {
      Object.assign(c.haldi, formatSchedule(event.haldiStart, event.timeZone, lang, {
        morning: c.morning, time: c.haldi.time
      }));
    }
    Object.assign(c, formatSchedule(event.start, event.timeZone, lang, c));
  }
  const {name, nameSuffix, title, venue, city, day, date, time, zone} = copy.en;
  event.summary = name + nameSuffix + ' ' + title;
  event.mapsSearch = venue + ', ' + city;
  event.description = [day + ', ' + date, time + ' (' + zone + ')', event.mapsSearch].join(' · ');
  return {event, copy};
}

export function countdown(start, now = Date.now()) {
  const s = Math.max(0, Math.floor((Date.parse(start) - now) / 1000));
  return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}

// Calendar text must be escaped and folded at 75 UTF-8 bytes per line.
function calendarText(key, value) {
  const escaped = value.replace(/[\\,;]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const encoder = new TextEncoder();
  let line = key + ':';
  let bytes = line.length;
  for (const char of escaped) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      line += '\r\n ';
      bytes = 1;
    }
    line += char;
    bytes += size;
  }
  return line;
}

export function calendarFile(event, now = new Date()) {
  const utc = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitation//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', calendarText('UID', event.calendarUid), 'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(new Date(event.start)), calendarText('SUMMARY', event.summary),
    calendarText('LOCATION', event.mapsSearch), 'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
}
