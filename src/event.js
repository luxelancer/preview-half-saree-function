// Telugu invitations name the part of the day the way people say it: 4 PM is సాయంత్రం, not మధ్యాహ్నం.
const teluguDayParts = [[5, 'ఉదయం'], [12, 'మధ్యాహ్నం'], [16, 'సాయంత్రం'], [19, 'రాత్రి']];

function teluguDayPart(hour) {
  let part = teluguDayParts.at(-1)[1];
  for (const [from, name] of teluguDayParts) if (hour >= from) part = name;
  return part;
}

function formatSchedule(timestamp, timeZone, lang, {morning, time}) {
  const start = new Date(timestamp);
  const locale = lang + '-IN';
  const format = options => new Intl.DateTimeFormat(locale, {timeZone, ...options});
  const clockOptions = {hour: 'numeric', minute: '2-digit', hour12: true};
  let clock;

  if (lang === 'te') {
    const parts = format({...clockOptions, dayPeriod: 'long'}).formatToParts(start);
    const hour = Number(format({hour: 'numeric', hourCycle: 'h23'}).format(start));
    morning = teluguDayPart(hour);
    clock = parts.filter(part => part.type !== 'dayPeriod').map(part => part.value).join('').trim();
  } else {
    clock = format(clockOptions).format(start).toUpperCase();
  }

  return {
    day: format({weekday: 'long'}).format(start),
    date: format({day: 'numeric', month: 'long', year: 'numeric'}).format(start),
    dayNumber: format({day: 'numeric'}).format(start),
    monthYear: format({month: 'long', year: 'numeric'}).format(start),
    morning,
    time: time.replace('{time}', clock)
  };
}

function requireText(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Missing ' + field);
}

function timestamp(value, field) {
  requireText(value, field);
  const date = Date.parse(value);
  const day = value.slice(0, 10);
  if (!Number.isFinite(date) || !/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:\d{2})$/.test(value)
      || new Date(day).toISOString().slice(0, 10) !== day) {
    throw new Error('Invalid ' + field);
  }
  return date;
}

export function validateInvitation({event, copy, gallery, portrait, celebrantPhoto}) {
  const start = timestamp(event?.start, 'event.start');
  if (event.end && timestamp(event.end, 'event.end') <= start) throw new Error('End must follow start');
  if (event.haldiStart) timestamp(event.haldiStart, 'event.haldiStart');
  requireText(event.timeZone, 'event.timeZone');
  new Intl.DateTimeFormat('en', {timeZone: event.timeZone});
  requireText(event.calendarUid, 'event.calendarUid');
  if (gallery && (!Array.isArray(gallery.photos) || gallery.photos.length < 4)) {
    throw new Error('Gallery requires at least four photos');
  }
  for (const lang of ['te', 'en']) {
    const c = copy?.[lang];
    for (const key of ['name','title','time']) requireText(c?.[key], lang + '.' + key);
    if (!Array.isArray(c.invite) || !c.invite.length || !Array.isArray(c.units) || c.units.length !== 4) {
      throw new Error('Invalid invitation lines or countdown units in ' + lang);
    }
    if (lang === 'en') requireText(c.envelope?.hint, 'envelope.hint');
    for (const key of ['open','loading']) requireText(c.envelope?.[key], 'envelope.' + key);
    if (event.haldiStart) requireText(c.haldi?.time, 'haldi.time');
    if (celebrantPhoto) requireText(c.celebrant?.heading, 'celebrant.heading');
    if (gallery) {
      for (const key of ['title','close','previous','next','loading','retry']) requireText(c.gallery?.[key], 'gallery.' + key);
    }
  }
  const photos = [...(gallery?.photos || [])];
  if (portrait) photos.push(portrait);
  for (const photo of photos) {
    requireText(photo?.src, 'photo.src');
    for (const lang of ['te','en']) requireText(photo.alt?.[lang], 'photo.alt.' + lang);
    if (!(photo.width > 0 && photo.height > 0)) throw new Error('Invalid image dimensions');
  }
}

export function prepareInvitation(data) {
  validateInvitation(data);
  const {event, copy} = data;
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
  const {venue, city} = copy.en;
  event.mapsSearch = venue + ', ' + city;
  return {event, copy};
}

// The page's title before the invitation loads, and in link previews: both languages, from the copy.
export function bilingualTitle({te, en}) {
  return `${te.name} ${te.pageTitle || te.title} | ${en.name}${en.nameSuffix || ''} ${en.title}`;
}

export function countdown(start, now = Date.now()) {
  const s = Math.max(0, Math.ceil((Date.parse(start) - now) / 1000));
  return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}

const hour = 3600 * 1000;

// The ceremony's calendar entry for one language (the Haldi is shown on the page but not offered for calendars), as a
// list, which the menu and the .ics both take. Expects copy prepared by prepareInvitation.
export function calendarEvents(event, copy, lang) {
  const c = copy[lang];
  const host = c.name + (c.nameSuffix || '');
  const when = schedule => schedule.day + ', ' + schedule.date + ' · '
    + (lang === 'te' ? schedule.morning + ' ' : '') + schedule.time;
  const location = copy.en.venue + ', ' + copy.en.city; // English geocodes reliably in every calendar app
  const ceremonyTitle = c.pageTitle || c.title;
  return [{
    uid: event.calendarUid,
    title: ceremonyTitle,
    summary: (lang === 'te' ? '[నమూనా] ' : '[Demo] ') + host + ' ' + ceremonyTitle,
    start: event.start,
    end: event.end || new Date(Date.parse(event.start) + 3 * hour).toISOString(),
    location,
    description: [when(c), c.venue + ', ' + c.city, event.mapsPin && c.pin + ': ' + event.mapsPin]
      .filter(Boolean).join('\n'),
  }];
}

const utcStamp = value => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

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

export function calendarFile(events, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const item of events) {
    lines.push(
      'BEGIN:VEVENT',
      calendarText('UID', item.uid),
      'DTSTAMP:' + utcStamp(now),
      'DTSTART:' + utcStamp(item.start),
      'DTEND:' + utcStamp(item.end),
      calendarText('SUMMARY', item.summary),
      ...(item.location ? [calendarText('LOCATION', item.location)] : []),
      calendarText('DESCRIPTION', item.description),
      'BEGIN:VALARM', 'ACTION:DISPLAY', calendarText('DESCRIPTION', item.summary), 'TRIGGER:-PT2H', 'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

export function googleCalendarUrl(item, timeZone) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: item.summary,
    dates: utcStamp(item.start) + '/' + utcStamp(item.end),
    details: item.description,
  });
  if (item.location) params.set('location', item.location);
  if (timeZone) params.set('ctz', timeZone);
  return 'https://calendar.google.com/calendar/render?' + params;
}

export const calendarPath = lang => `/invitation-${lang}.ics`;
