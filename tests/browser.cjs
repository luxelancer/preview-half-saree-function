// Run after npm run build with Playwright available on NODE_PATH and Chrome installed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const data = JSON.parse(fs.readFileSync('dist/data.json'));

async function check(browser) {
  const page = await browser.newPage({viewport: {width:390, height:844}, isMobile:true, hasTouch:true});
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let release, fail = true;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://invite.test') return route.abort();
    if (url.pathname === data.gallery.photos[1].src) await gate;
    if (url.pathname === data.gallery.photos[2].src && fail) return route.abort();
    const path = 'dist' + (url.pathname === '/' ? '/index.html' : url.pathname);
    return fs.existsSync(path) ? route.fulfill({path}) : route.abort();
  });
  const visit = hash => page.goto('https://invite.test/#' + hash, {waitUntil:'domcontentloaded'});
  await visit('unknown');
  await page.locator('.stationery').tap();
  await page.waitForSelector('.cover', {state:'detached'});
  await page.waitForSelector('.schedule-sequence.is-flowing');
  for (const selector of ['.haldi', '.detail-card']) {
    const frames = await page.locator(selector).evaluate(async panel => {
      panel.scrollIntoView({behavior:'instant'});
      const values = new Set();
      const gaps = [];
      let last = performance.now();
      for (let i=0; i<36; i++) {
        scrollBy({top:8,behavior:'instant'});
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        gaps.push(now - last);
        last = now;
        values.add(panel.querySelector('.detail-flood').style.transform);
      }
      return {positions:values.size, median:gaps.sort((a,b)=>a-b)[18], max:Math.max(...gaps)};
    });
    console.log(selector, frames);
    assert.ok(frames.positions > 1);
  }
  const reduced = enabled => page.emulateMedia({reducedMotion:enabled ? 'reduce' : 'no-preference'});
  await reduced(true);
  await page.waitForSelector('.schedule-sequence.is-flowing', {state:'detached'});
  assert.equal(await page.locator('.detail-card .detail-flood').evaluate(e=>e.style.transform), '');
  await page.waitForSelector('.venue-card:not(.is-waiting):not(.is-playing)');
  await reduced(false);
  await page.locator('.venue-card').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await page.waitForSelector('.venue-card.is-playing');
  await page.waitForSelector('.schedule-sequence.is-flowing');

  const tile = page.locator('button.gallery-tile').first();
  await tile.click();
  const position = page.locator('.gallery-position');
  const client = await page.context().newCDPSession(page);
  for (const [type,x] of [['touchStart',270],['touchMove',160],['touchCancel',0]]) {
    await client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:410}]:[]});
  }
  await page.waitForTimeout(500);
  assert.match(await position.innerText(), /^1 \//);
  await page.keyboard.press('ArrowRight');
  await position.getByText(data.copy.te.gallery.loading).waitFor();
  assert.equal(await page.locator('.gallery-stage').evaluate(e => getComputedStyle(e).opacity), '1');
  assert.equal(await page.locator('.gallery-stage img').getAttribute('src'), data.gallery.photos[0].src);
  release();
  await position.getByText(/^2 \//).waitFor();
  await page.keyboard.press('ArrowRight');
  const retry = position.getByRole('button');
  await retry.waitFor();
  fail = false;
  await retry.click();
  await position.getByText(/^3 \//).waitFor();
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog[open]', {state:'detached'});
  assert.ok(await tile.evaluate(e => document.activeElement === e));

  await reduced(true);
  await visit('ceremony');
  await page.waitForSelector('#ceremony');
  assert.equal(await page.locator('.cover').count(), 0);
  assert.ok(Math.abs(await page.locator('#ceremony').evaluate(e=>e.getBoundingClientRect().top)) < 2);
  const height = () => page.locator('.hero').evaluate(e=>e.offsetHeight);
  const initial = await height();
  await page.setViewportSize({width:390,height:740});
  assert.equal(await height(), initial);
  for (const [width,height] of [[320,568],[360,640],[390,844],[430,932],[768,1024],
      [568,320],[640,360],[667,375],[740,360],[844,390],[1366,768]]) {
    await page.setViewportSize({width,height});
    for (const lang of ['te','en']) {
      await page.locator('.language button[lang='+lang+']').evaluate(e=>e.click());
      await page.waitForSelector('main.'+lang);
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(180);
      assert.ok((await page.title()).startsWith('Demo · '));
      const result = await page.evaluate(()=>{
        const rect = s => document.querySelector(s).getBoundingClientRect();
        return [rect('.scroll-link').top-rect('.inviting').bottom,rect('.vinayaka').top-rect('.hero').top,
          document.documentElement.scrollWidth-innerWidth,document.querySelector('.detail-card').dataset.patternMiss];
      });
      console.log(width,lang,result);
      assert.ok(result[0] >= 8 && result[1] >= 0 && result[2] <= 0 && result[3] === '0');
    }
  }
  assert.deepEqual(errors, []);
}

chromium.launch({channel:'chrome',args:['--mute-audio']}).then(async browser => {
  try { await check(browser); } finally { await browser.close(); }
});
