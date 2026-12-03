/*
 * Viewing Buddy landing: "Try it" demo. Builds into <section id="try"> ... <div class="try-stage" data-try>.
 * Scripted sample cars only: no network, no storage. Needs buddy.js for the <vb-buddy> narrator
 * (works without it, the buddy just stays blank). Fires window 'vb:engaged' when a verdict shows.
 */
(function () {
  'use strict';

  const gbp = (n) => '£' + n.toLocaleString('en-GB');
  const num = (n) => n.toLocaleString('en-GB');

  const PATHS = {
    tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    warn: '<path d="M12 6.5v7M12 17.5v.01"/>',
    bad: '<path d="M7 7l10 10M17 7L7 17"/>',
    shot: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 15.5l-4.5-4.5-8.5 9"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    photo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    reg: '<rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M6.5 12h3M12.5 12h5"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.5H15"/>',
  };
  const ic = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + PATHS[k] + '</svg>';

  // Real side-view pictures (licensed vehicle images), trimmed to the car, facing left.
  // alt is empty everywhere: the car's name is always printed beside it, or the scene is aria-hidden.
  // --cw scales each car to the same height (a box 2.9x wider than tall), so the cards line up.
  const carPic = (c) => `<span class="try-pic" style="--cw:${Math.min(100, (c.w / c.h / 2.9) * 100).toFixed(1)}%"><img src="img/cars/${c.img}.webp" width="${c.w}" height="${c.h}" alt="" decoding="async" loading="lazy"></span>`;

  const CARS = {
    golf: {
      name: '2018 VW Golf', spec: '1.5 TSI Match', price: 4200, miles: 52000, plate: 'AB18 GLF', slug: '48213',
      img: 'golf-2018-white', w: 820, h: 291, hello: 'Ooh, a cheap Golf.',
      level: 'bad', verdict: 'Walk away.', face: 'wide',
      line: 'This is how deposit scams look. Never pay to ‘hold’ a car you haven’t seen.',
      bar: { min: 3000, max: 13500, bands: [['similar', 10500, 12500, 'Similar cars, about £11,500']] },
      note: 'About £7,300 under similar cars. That’s not a bargain, it’s bait.',
      flags: [
        ['bad', 'Priced far too low', 'About £7,300 under similar cars'],
        ['bad', 'Deposit by bank transfer', '£300 to ‘hold’ it before you’ve seen it'],
        ['bad', 'Seller can’t meet', '“Working away, can courier it”'],
        ['bad', 'Colour doesn’t match the record', 'DVLA says grey. The advert photos show white.'],
      ],
    },
    juke: {
      name: '2015 Nissan Juke', spec: '1.6 Tekna', price: 2500, miles: 74000, plate: 'AB15 JKE', slug: '52740',
      img: 'juke-2015-red', w: 754, h: 294, hello: 'A Juke, okay.',
      level: 'warn', verdict: 'Only if you know what you’re buying.', face: 'squint',
      line: 'Not a scam, but it’s been written off. Ask why it’s not in the advert. If you still want it: offer £2,150, get it inspected.',
      bar: { min: 1800, max: 5200, bands: [['cat', 2500, 3000, 'Cat S cars'], ['similar', 3900, 4700, 'Clean cars, about £4,300']] },
      note: 'Cat S cars usually sell for 30–40% less than clean ones, so £2,500 is about right for a Cat S.',
      history: [
        ['bad', 'Cat S write-off', 'Structural damage, recorded 2021'],
        ['warn', 'Not in the advert', 'The seller hasn’t mentioned the write-off'],
        ['warn', 'Front suspension advisories', 'Repeated on its MOT history'],
      ],
      offer: [['Offer', 2150], ['Before you pay', 'Get it inspected']],
      tip: 'Use the write-off as your reason for the lower price.',
    },
    viva: {
      name: '2016 Vauxhall Viva', spec: 'SE', price: 3995, miles: 58400, plate: 'AB16 CDE', slug: '61905',
      img: 'viva-2016-white', w: 746, h: 300, hello: 'A Viva, sensible.',
      level: 'ok', verdict: 'Worth viewing.', face: 'happy', later: 'side',
      line: 'Good one. Ask the seller to show the recall was done.',
      bar: { min: 3000, max: 5000, bands: [['similar', 3700, 4500, 'Similar cars, valued about £4,124']] },
      note: 'Valued at about £4,124, so £3,995 is a fair asking price.',
      checks: [8, 9],
      history: [
        ['ok', 'No write-off recorded', ''],
        ['ok', 'No outstanding finance', ''],
        ['ok', 'Mileage adds up', '58,400 fits its MOT history'],
        ['warn', 'Safety recall not shown as fixed', 'Ask for proof it was done'],
      ],
      offer: [['Open at', 3650], ['Walk away above', 3995]],
      tip: 'Starting low leaves room to meet in the middle.',
    },
  };

  const METHODS = {
    shot: { label: 'Screenshot', hint: 'of the advert', from: 'Read from your screenshot', say: 'A screenshot? Perfect, I’ll read it.', first: 'Reading the advert' },
    link: { label: 'Link', hint: 'to the advert', from: 'Read from the advert link', say: 'A link works. Opening the advert…', first: 'Reading the advert' },
    photo: { label: 'Photo of the plate', hint: 'taken at the car', from: 'Read from your plate photo', say: 'Hold it steady… got the plate.', first: 'Reading the plate' },
    reg: { label: 'Type the reg', hint: 'if you know it', from: 'From the reg you typed', say: 'Just the reg? That’s plenty.', first: 'Finding the car' },
  };
  const LEVEL_WORD = { ok: 'Clear', warn: 'Check', bad: 'Red flag' };

  function boot() {
    const root = document.getElementById('try');
    if (!root || root.dataset.tryReady) return;
    root.dataset.tryReady = '1';
    let stage = root.querySelector('[data-try]');
    if (!stage) { stage = document.createElement('div'); root.appendChild(stage); }
    stage.classList.add('try-stage');
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    stage.innerHTML =
      '<p class="try-label">Demo · sample cars, not a live check</p>' +
      '<div class="try-side"><vb-buddy class="try-buddy" face="side"></vb-buddy>' +
      '<div class="try-bubble"><p class="try-say" aria-live="polite"></p></div></div>' +
      '<div class="try-main"><ol class="try-steps" aria-label="Demo steps"><li><span>1</span>Car</li><li><span>2</span>How</li><li><span>3</span>Verdict</li></ol>' +
      '<div class="try-screen"></div></div>';

    const buddy = stage.querySelector('vb-buddy');
    const bubble = stage.querySelector('.try-bubble');
    const sayEl = stage.querySelector('.try-say');
    const screen = stage.querySelector('.try-screen');
    const steps = stage.querySelectorAll('.try-steps li');
    const st = { car: null, method: null, timers: [], busy: false };

    const later = (fn, ms) => st.timers.push(setTimeout(fn, ms));
    const clear = () => { st.timers.forEach(clearTimeout); st.timers = []; st.busy = false; };
    const face = (f) => buddy.setAttribute('face', f);

    function say(text, f) {
      if (f) face(f);
      sayEl.textContent = text;
      if (reduce) return;
      bubble.classList.remove('is-pop'); void bubble.offsetWidth; bubble.classList.add('is-pop');
    }
    function setStep(n) {
      steps.forEach((li, k) => {
        li.classList.toggle('is-done', k < n - 1);
        if (k === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
    }
    function show(html, moveFocus) {
      // The button that was pressed is about to vanish: note whether focus lived in the demo.
      const a = document.activeElement;
      const hadFocus = moveFocus && (stage.contains(a) || a === document.body || !a);
      screen.innerHTML = html;
      if (!reduce) { screen.classList.remove('is-in'); void screen.offsetWidth; screen.classList.add('is-in'); }
      if (!moveFocus) return;
      const h = screen.querySelector('.try-h');
      if (h && hadFocus) h.focus({ preventScroll: true });
      const r = stage.getBoundingClientRect();
      if (r.top < 0) stage.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }

    // Step 1
    function pick(again) {
      clear(); st.car = null; setStep(1);
      say(again ? 'Go on then, pick another.' : 'Found a car? Show me it however you like.', 'side');
      show('<h3 class="try-h" tabindex="-1">Pick a sample car</h3><div class="try-cars">' +
        Object.keys(CARS).map((k) => {
          const c = CARS[k];
          return `<button type="button" class="try-car" data-car="${k}"><span class="try-car-pic try-tile">${carPic(c)}</span>` +
            `<span><b>${c.name}</b><small>${c.spec} · ${num(c.miles)} miles</small><span class="try-gbp">${gbp(c.price)}</span></span></button>`;
        }).join('') + '</div>', again !== undefined);
    }

    // Step 2
    function how() {
      const c = CARS[st.car];
      setStep(2); st.busy = false;
      say(c.hello + ' How are you showing me?', 'happy');
      show(`<p class="try-picked"><span class="try-tile try-thumb">${carPic(c)}</span><span>${c.name} · ${gbp(c.price)}</span></p>` +
        '<h3 class="try-h" tabindex="-1">How are you showing me?</h3>' +
        '<p class="try-hint">Use whatever you’ve got. The app takes all four.</p><div class="try-chips">' +
        Object.keys(METHODS).map((k) => {
          const m = METHODS[k], last = k === st.method;
          return `<button type="button" class="try-chip${last ? ' is-last' : ''}" data-method="${k}">` +
            (last ? '<em class="try-last">Last time</em>' : '') +
            `<span class="try-chip-ic">${ic(k)}</span><span><b>${m.label}</b><small>${m.hint}</small></span></button>`;
        }).join('') + `</div><button type="button" class="try-back" data-act="back">${ic('back')}Different car</button>`, true);
    }

    function scene(m, c) {
      if (m === 'shot') {
        return `<div class="try-scene" aria-hidden="true"><div class="try-shot"><div class="try-shot-img try-tile">${carPic(c)}</div>` +
          `<b>${gbp(c.price)}</b><span>${c.name} ${c.spec}</span><i></i><i></i><span class="try-scan"></span></div>` +
          `<p class="try-cap">${ic('tick')}Screenshot added</p></div>`;
      }
      if (m === 'link') {
        return `<div class="try-scene" aria-hidden="true"><div class="try-url">${ic('link')}<span class="try-type" data-type="marketplace.example/item/${c.slug}"></span><span class="try-caret"></span></div>` +
          `<div class="try-linkcard"><span class="try-tile try-thumb">${carPic(c)}</span><span><b>${c.name} ${c.spec}</b><small>${gbp(c.price)} · advert link</small></span></div></div>`;
      }
      if (m === 'photo') {
        // Side views only, so: the car rolls into a dark camera view, the camera pushes in on its
        // rear and the (yellow, rear) plate comes into focus inside the viewfinder brackets.
        return `<div class="try-scene try-scene-cam" aria-hidden="true"><div class="try-cam"><div class="try-cam-roll"><div class="try-cam-push">${carPic(c)}</div></div>` +
          `<div class="try-cam-plate"><span class="try-plate try-plate-rear">${c.plate}</span><span class="try-frame"><span class="try-scan"></span></span></div></div>` +
          `<p class="try-cap"><span>${ic('tick')} Plate read: ${c.plate}</span></p></div>`;
      }
      return `<div class="try-scene" aria-hidden="true"><div class="try-plate try-plate-lg"><span class="try-uk">UK</span><span class="try-type" data-type="${c.plate}"></span><span class="try-caret"></span></div>` +
        '<p class="try-cap">Looking it up…</p></div>';
    }
    function typeIn(el, dur) {
      const t = el.dataset.type;
      for (let i = 1; i <= t.length; i++) later(() => { el.textContent = t.slice(0, i); }, 120 + (dur / t.length) * i);
    }

    // Step 3
    function work() {
      const c = CARS[st.car], m = METHODS[st.method];
      setStep(3);
      say(m.say, 'side');
      const lines = [m.first, 'MOT history (DVSA)', 'Write-off, finance & stolen records', 'Pricing against similar cars'];
      show(scene(st.method, c) + '<h3 class="try-h try-h-sm" tabindex="-1">Checking it</h3><ul class="try-prog">' +
        lines.map((l) => `<li><span class="try-st">${ic('tick')}</span>${l}</li>`).join('') + '</ul>', true);
      const typer = screen.querySelector('.try-type');
      if (typer) typeIn(typer, 850);
      const items = screen.querySelectorAll('.try-prog li');
      const t0 = 1250, gap = 640;
      later(() => say('Checking the records. Two secs.', 'think'), t0);
      items.forEach((li, i) => {
        later(() => li.classList.add('is-on'), t0 + i * gap);
        later(() => { li.classList.remove('is-on'); li.classList.add('is-done'); }, t0 + i * gap + 560);
      });
      later(result, t0 + items.length * gap + 200);
    }

    function list(rows, i0) {
      return '<ul class="try-list">' + rows.map((r, k) =>
        `<li class="try-li try-rv" data-k="${r[0]}" style="--i:${i0 + k}"><span class="try-pill">${ic(r[0])}${LEVEL_WORD[r[0]]}</span>` +
        `<span><b>${r[1]}</b>${r[2] ? `<small>${r[2]}</small>` : ''}</span></li>`).join('') + '</ul>';
    }

    function priceBlock(c, i) {
      const b = c.bar, d = i * 140 + 160;
      const pct = (v) => Math.max(0, Math.min(100, ((v - b.min) / (b.max - b.min)) * 100));
      const pin = (v, cls, delay) => {
        const x = pct(v);
        return `<span class="try-pin ${cls}${x < 14 ? ' is-l' : x > 86 ? ' is-r' : ''}" style="left:${x.toFixed(1)}%;animation-delay:${delay}ms"><b>${gbp(v)}</b></span>`;
      };
      const offer = c.offer && typeof c.offer[0][1] === 'number' ? c.offer[0][1] : 0;
      const bands = b.bands.map((x) => `<span class="try-band try-band-${x[0]}" style="left:${pct(x[1]).toFixed(1)}%;width:${(pct(x[2]) - pct(x[1])).toFixed(1)}%;animation-delay:${d}ms"></span>`).join('');
      const aria = `Asking ${gbp(c.price)}. ` + b.bands.map((x) => `${x[3]}: ${gbp(x[1])} to ${gbp(x[2])}.`).join(' ') + (offer ? ` Suggested offer ${gbp(offer)}.` : '');
      return `<div class="try-b try-wide try-rv" style="--i:${i}"><h4>Price</h4>` +
        `<div class="try-track${offer ? ' has-offer' : ''}" role="img" aria-label="${aria}">${bands}${offer ? pin(offer, 'try-pin-offer', d + 250) : ''}${pin(c.price, 'try-pin-ask', d + 100)}</div>` +
        '<ul class="try-legend">' + b.bands.map((x) => `<li><span class="try-sw try-sw-${x[0]}"></span>${x[3]}</li>`).join('') +
        '<li><span class="try-sw try-sw-ask"></span>Asking price</li>' + (offer ? '<li><span class="try-sw try-sw-offer"></span>Your offer</li>' : '') +
        `</ul><p class="try-note">${c.note}</p></div>`;
    }

    // Step 4
    function result() {
      const c = CARS[st.car], m = METHODS[st.method];
      clear(); setStep(3);
      say(c.line, c.face);
      let i = 2, h = '';
      h += `<p class="try-from try-rv" style="--i:0">${ic('tick')}<span>${m.from}</span><span class="try-plate try-plate-sm">${c.plate}</span></p>`;
      h += `<div class="try-verdict try-v-${c.level}"><span class="try-v-ic">${ic(c.level)}</span><div><small>Verdict</small>` +
        `<h3 class="try-h" tabindex="-1">${c.verdict}</h3><span class="try-v-car">${c.name} ${c.spec} · ${gbp(c.price)} · ${num(c.miles)} miles</span></div></div>`;
      h += '<div class="try-blocks">' + priceBlock(c, i++);
      if (c.flags) {
        h += `<div class="try-b try-wide try-rv" style="--i:${i++}"><h4>Seller red flags<span class="try-count">${c.flags.length} found</span></h4>${list(c.flags, i)}</div>`;
        i += c.flags.length;
      }
      let warnAt = -1;
      if (c.history) {
        const meter = c.checks ? `<span class="try-count"><span class="try-meter" aria-hidden="true">${'<i></i>'.repeat(c.checks[0])}${'<i class="w"></i>'.repeat(c.checks[1] - c.checks[0])}</span>${c.checks[0]} of ${c.checks[1]} checks clear</span>` : '';
        h += `<div class="try-b${c.offer ? '' : ' try-wide'} try-rv" style="--i:${i++}"><h4>History${meter}</h4>${list(c.history, i)}</div>`;
        c.history.forEach((r, k) => { if (r[0] === 'warn' && warnAt < 0) warnAt = i + k; });
        i += c.history.length;
      }
      if (c.offer) {
        h += `<div class="try-b try-rv" style="--i:${i++}"><h4>What to offer</h4><div class="try-offer">` +
          c.offer.map((o) => `<div><small>${o[0]}</small><b${typeof o[1] === 'number' ? '' : ' class="txt"'}>${typeof o[1] === 'number' ? gbp(o[1]) : o[1]}</b></div>`).join('') + '</div>' +
          (c.tip ? `<p class="try-tip">${c.tip}</p>` : '') + '</div>';
      }
      h += `</div><div class="try-actions try-rv" style="--i:${i}"><button type="button" class="try-again" data-act="again">${ic('again')}Try another car</button>` +
        '<a class="try-cta" href="#join">Get it for real cars: join the waitlist</a></div>';
      show(h, true);
      if (c.later && warnAt >= 0) later(() => face(c.later), reduce ? 1500 : warnAt * 140 + 350);
      try {
        window.dispatchEvent(new CustomEvent('vb:engaged', { detail: { what: 'demo', car: st.car, method: st.method } }));
      } catch (e) { /* old browser: nothing to tell */ }
    }

    stage.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !stage.contains(b) || st.busy) return;
      if (b.dataset.car) {
        st.car = b.dataset.car; st.busy = true;
        if (reduce) return how();
        b.classList.add('is-going');
        later(how, 300);
      } else if (b.dataset.method) {
        st.method = b.dataset.method;
        if (reduce) return result();
        st.busy = true; work();
      } else if (b.dataset.act === 'again') {
        pick(true);
      } else if (b.dataset.act === 'back') {
        pick(false);
      }
    });

    pick();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
