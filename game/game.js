/*
 * "Spot the scam": a made-up car advert with 6 red flags. The visitor taps the parts
 * that look off, then the buddy shows what they caught, what they missed and why.
 * Builds itself into <section id="game">. Needs buddy.js for the host (optional).
 * Fires window 'vb:engaged' {what:'game', score} when the answers are revealed.
 */
(function () {
  'use strict';
  var root = document.getElementById('game');
  if (!root || root.getAttribute('data-scam-ready')) return;
  root.setAttribute('data-scam-ready', '1');
  root.classList.add('scam');

  var SHARE_URL = 'https://www.viewingbuddy.co.uk/?v=game&s=share#game';
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  // Every tappable part, in reading order. flag:1 = one of the six red flags.
  var ITEMS = { // reading order
    photo:    { flag: 1, name: 'The photo', why: 'See the “© DEALER PHOTO” watermark? The picture was lifted from a dealer’s advert. Ask for a fresh photo of the actual car.' },
    price:    { flag: 1, name: 'The price', why: 'Similar Fiestas sell for about £6,500. £4,000 cheaper means something’s wrong.' },
    miles:    { why: 'Not a flag on its own. Check it against the MOT history, which logs the mileage at every test.' },
    place:    { why: 'Nothing wrong with Leeds. The problem is the car isn’t there for you to see.' },
    seller:   { flag: 1, name: 'The brand-new seller', why: 'Joined this month, no photo, no other listings: nothing shows they’re real. Be extra careful with an empty profile.' },
    viewings: { flag: 1, name: 'Can’t do viewings', why: 'Selling for someone who’s away means you never see the car or meet the owner. No viewing, no deal.' },
    courier:  { flag: 1, name: 'Courier delivery', why: 'A car “at a courier depot” means paying before you’ve seen it. See it at the address on the logbook (V5C).' },
    deposit:  { flag: 1, name: 'Deposit by bank transfer', why: 'Bank transfers are hard to get back once sent. “Lots of interest” is there to rush you.' },
    keys:     { why: 'Good sign — but ask to see the stamps.' },
    mot:      { why: 'Fine. Check it on the free GOV.UK MOT history.' },
    rude:     { why: 'Rude, not a red flag on its own.' }
  };
  var FLAGS = ['photo', 'price', 'seller', 'viewings', 'courier', 'deposit'];
  var INTRO = 'Tap anything in this advert that looks off. Tap again to un-mark it. I’ll show you what you missed.';
  var TAP_LINES = ['Circled. What else?', 'Noted. Keep looking.', 'Ooh. Anything else?', 'Got it. Keep reading.', 'Marked. Read every line.'];

  function ic(p, cls) {
    return '<svg class="scam-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }
  var P = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    cross: '<path d="M7 7l10 10M17 7 7 17"/>',
    alert: '<path d="M12 3.8 2.8 20h18.4L12 3.8Z"/><path d="M12 10v4.4M12 17.4v.01"/>',
    bang: '<path d="M12 5v9M12 19v.01"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3Z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    again: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>',
    dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>'
  };

  // Forecourt "photo": drawn backdrop, a real picture of the car on the ground, and the
  // stolen-dealer watermark (the clue) laid OVER the car. All three share the 400x240 frame.
  function carPhoto() {
    var flags = '', cols = ['#E5484D', '#F5C343', '#3E8ED0', '#C6F432'];
    for (var x = 6, n = 0; x < 400; x += 28, n++) {
      var y = 14 + (x <= 200 ? x : 400 - x) / 10;
      flags += '<path d="M' + x + ' ' + y + ' l16 ' + (x < 200 ? 1.6 : -1.6) + ' l-7 16 Z" fill="' + cols[n % 4] + '"/>';
    }
    var wins = '';
    for (var w = 14; w < 400; w += 78) wins += '<rect x="' + w + '" y="88" width="66" height="58" rx="2"/>';
    var wm = '';
    [[60, 70, 18], [200, 132, 30], [330, 196, 18]].forEach(function (t) {
      wm += '<text x="' + t[0] + '" y="' + t[1] + '" font-size="' + t[2] + '">© DEALER PHOTO</text>';
    });
    var svg = '<svg class="scam-photo-layer" viewBox="0 0 400 240" aria-hidden="true" focusable="false">';
    return svg +
        '<defs><linearGradient id="scam-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94C1E0"/><stop offset="1" stop-color="#D6E7F2"/></linearGradient></defs>' +
        '<rect width="400" height="240" fill="url(#scam-sky)"/>' +
        '<rect y="70" width="400" height="90" fill="#E6E9EC"/><rect y="60" width="400" height="14" fill="#2F3B4A"/>' +
        '<g fill="#B4C7D5">' + wins + '</g>' +
        '<path d="M0 14 L200 34 L400 14" fill="none" stroke="#4A5562" stroke-width="1.5"/>' + flags +
        '<rect y="152" width="400" height="88" fill="#A3AAB2"/>' +
        '<path d="M0 232 H400" stroke="#C3C8CD" stroke-width="3" stroke-dasharray="26 18"/>' +
        // ground shadow under the car (stock photo, three-quarter view: car spans x 52-348;
        // front tyre touches about (158, 226), rear tyre about (323, 213), so the shadow tilts)
        '<ellipse cx="236" cy="221" rx="150" ry="11" transform="rotate(-4.5 236 221)" fill="#000" opacity=".22"/>' +
        '<ellipse cx="158" cy="226" rx="26" ry="4.5" fill="#000" opacity=".35"/><ellipse cx="323" cy="213" rx="22" ry="4" fill="#000" opacity=".35"/>' +
      '</svg>' +
      '<img class="scam-photo-car" src="img/cars/fiesta-red.webp" width="710" height="300" alt="" decoding="async" loading="lazy">' +
      svg +
        '<g transform="rotate(-18 200 130)" fill="#FFFFFF" fill-opacity=".55" stroke="#0A0D12" stroke-opacity=".12" stroke-width=".8" font-family="Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle" letter-spacing="2">' + wm + '</g>' +
        '<rect x="344" y="210" width="44" height="22" rx="11" fill="#0A0D12" fill-opacity=".6"/>' +
        '<text x="366" y="225.5" fill="#fff" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" text-anchor="middle">1 / 8</text>' +
      '</svg>';
  }

  function hit(id, cls, inner, label) {
    return '<button type="button" class="scam-hit ' + cls + '" data-scam-id="' + id + '" id="scam-b-' + id + '" aria-pressed="false"' +
      (label ? ' aria-label="' + label + '"' : '') + '>' + inner + '<span class="scam-pin" aria-hidden="true"></span></button>';
  }
  function note(id) { return '<div class="scam-note" id="scam-n-' + id + '" hidden></div>'; }
  function line(id, text) { return hit(id, 'scam-line', text) + note(id); }

  var avatar = '<span class="scam-avatar" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4" fill="currentColor"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5Z" fill="currentColor"/></svg></span>';

  root.innerHTML =
    '<div class="scam-grid">' +
      '<div class="scam-head">' +
        '<p class="scam-kicker">Spot the scam</p>' +
        '<h2 class="scam-title" id="scam-title" tabindex="-1">Can you spot the 6 red flags?</h2>' +
        '<p class="scam-label">' + ic(P.info) + 'Made-up advert for practice</p>' +
        '<div class="scam-host">' +
          '<vb-buddy class="scam-buddy" face="side"></vb-buddy>' +
          '<p class="scam-bubble" aria-live="polite">' + INTRO + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="scam-ad-col">' +
        '<article class="scam-ad" aria-label="Practice car advert">' +
          '<span class="scam-tape" aria-hidden="true">Practice</span>' +
          '<div class="scam-ad-bar" aria-hidden="true">' + ic(P.back) + '<span>Cars &amp; vans</span><span class="scam-ad-bar-r">' + ic(P.heart) + ic(P.dots) + '</span></div>' +
          hit('photo', 'scam-photo', '<span class="scam-photo-frame">' + carPhoto() + '</span>', 'Car photo, with a faint watermark across it reading: copyright DEALER PHOTO') + note('photo') +
          '<div class="scam-price-row">' +
            hit('price', 'scam-price', '£2,450', 'Price: £2,450') +
            '<span class="scam-compare" hidden>Similar cars: about £6,500</span>' +
          '</div>' + note('price') +
          '<h3 class="scam-ad-title">2017 Ford Fiesta 1.0 EcoBoost Zetec</h3>' +
          '<div class="scam-meta">' +
            hit('miles', 'scam-chip', ic(P.gauge) + '41,000 miles') +
            hit('place', 'scam-chip', ic(P.pin) + 'Leeds') +
            '<span class="scam-when">' + ic(P.clock) + 'Listed 2 hours ago</span>' +
          '</div>' + note('miles') + note('place') +
          '<p class="scam-sub-h">Seller</p>' +
          hit('seller', 'scam-seller', avatar + '<span class="scam-seller-t"><strong>Dan</strong><span>Joined this month · 0 other listings</span><span>No profile photo</span></span>') + note('seller') +
          '<p class="scam-sub-h">Description</p>' +
          '<div class="scam-desc">' +
            line('viewings', 'Selling for my brother, he’s working offshore so can’t do viewings.') +
            line('courier', 'Car is at a courier depot, I can arrange delivery to you.') +
            line('deposit', '£200 deposit by bank transfer to hold it, lots of interest.') +
            line('keys', 'Full service history and 2 keys.') +
            line('mot', 'Drives perfect, 12 months MOT.') +
            line('rude', 'No time wasters.') +
          '</div>' +
        '</article>' +
      '</div>' +
      '<div class="scam-panel">' +
        '<div class="scam-play">' +
          '<div class="scam-count"><span class="scam-count-t"><b>0</b> tapped</span>' +
            '<span class="scam-pips" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><em></em></span></div>' +
          '<button type="button" class="scam-btn scam-btn-primary scam-done">Just show me</button>' +
        '</div>' +
        '<div class="scam-result" hidden>' +
          '<h3 class="scam-result-h">The 6 red flags</h3>' +
          '<ul class="scam-sum"></ul>' +
          '<p class="scam-fine-line" hidden></p>' +
          '<div class="scam-lesson">' + ic(P.shield) + '<p><strong>The one rule:</strong> never pay a deposit for a car you haven’t seen in person.</p></div>' +
          '<a class="scam-btn scam-btn-primary scam-cta" href="#join">Let it spot them for you: join the waitlist' + ic(P.arrow) + '</a>' +
          '<div class="scam-row">' +
            '<button type="button" class="scam-btn scam-btn-ghost scam-share">' + ic(P.share) + 'Share</button>' +
            '<button type="button" class="scam-btn scam-btn-ghost scam-again">' + ic(P.again) + 'Play again</button>' +
          '</div>' +
          '<p class="scam-status" role="status" aria-live="polite"></p>' +
        '</div>' +
      '</div>' +
    '</div>';

  function $(s) { return root.querySelector(s); }
  var buddy = $('.scam-buddy'), bubble = $('.scam-bubble'), title = $('.scam-title');
  var countB = $('.scam-count-t b'), pips = root.querySelectorAll('.scam-pips i'), more = $('.scam-pips em');
  var done = $('.scam-done'), play = $('.scam-play'), result = $('.scam-result');
  var sum = $('.scam-sum'), fineLine = $('.scam-fine-line'), status = $('.scam-status'), compare = $('.scam-compare');
  var btns = {}, notes = {};
  Object.keys(ITEMS).forEach(function (id) { btns[id] = $('#scam-b-' + id); notes[id] = $('#scam-n-' + id); });

  var picked = [], revealed = false, score = 0, tapN = 0, faceT, statusT;

  function face(f) { if (buddy) buddy.setAttribute('face', f); }
  function say(text, srPrefix) {
    bubble.textContent = text;
    if (srPrefix) bubble.insertAdjacentHTML('afterbegin', '<span class="scam-sr">' + srPrefix + ' </span>');
    bubble.classList.remove('scam-say');
    void bubble.offsetWidth; // restart the pop
    bubble.classList.add('scam-say');
  }

  function render() {
    var n = picked.length;
    countB.textContent = n;
    for (var i = 0; i < pips.length; i++) pips[i].className = i < n ? 'on' : '';
    more.textContent = n > 6 ? '+' + (n - 6) : '';
    done.textContent = n ? 'I’m done' : 'Just show me';
    Object.keys(btns).forEach(function (id) {
      var k = picked.indexOf(id), b = btns[id];
      b.setAttribute('aria-pressed', k > -1 ? 'true' : 'false');
      if (!revealed) b.querySelector('.scam-pin').textContent = k > -1 ? k + 1 : '';
    });
  }

  function toggle(id) {
    if (revealed) return;
    var k = picked.indexOf(id);
    if (k > -1) { picked.splice(k, 1); say('Un-marked.'); }
    else {
      picked.push(id);
      say(picked.length === 6 ? 'That’s six. Happy with those? Hit “I’m done”.' : TAP_LINES[tapN++ % TAP_LINES.length]);
    }
    clearTimeout(faceT);
    face('squint');
    faceT = setTimeout(function () { face('think'); }, 450);
    render();
  }

  function goTo(id) {
    var el = btns[id];
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    clearTimeout(faceT);
    root.setAttribute('data-state', 'reveal');
    score = 0;
    var order = 0, fine = 0;
    Object.keys(ITEMS).forEach(function (id) {
      var it = ITEMS[id], b = btns[id], nt = notes[id], on = picked.indexOf(id) > -1, res = '';
      if (it.flag) {
        res = on ? 'caught' : 'missed';
        if (on) score++;
        nt.className = 'scam-note scam-note-flag';
        nt.innerHTML = '<p class="scam-note-h">' + ic(P.alert) + 'Red flag' +
          (on ? '<span class="scam-st scam-st-caught">' + ic(P.check) + 'You spotted it</span>'
              : '<span class="scam-st scam-st-missed">' + ic(P.cross) + 'Missed</span>') +
          '</p><p>' + it.why + '</p>';
      } else if (on) {
        res = 'fine'; fine++;
        nt.className = 'scam-note scam-note-fine';
        nt.innerHTML = '<p class="scam-note-h">' + ic(P.check) + 'That one’s fine</p><p>' + it.why + '</p>';
      }
      if (res) {
        b.setAttribute('data-result', res);
        b.setAttribute('aria-describedby', nt.id);
        b.querySelector('.scam-pin').innerHTML = ic(res === 'missed' ? P.bang : P.check);
        nt.style.setProperty('--i', order++);
        nt.hidden = false;
      }
      b.setAttribute('aria-disabled', 'true');
    });
    compare.hidden = false;

    sum.innerHTML = FLAGS.map(function (id) {
      var on = picked.indexOf(id) > -1;
      return '<li><button type="button" class="scam-sum-b" data-go="' + id + '">' +
        '<span class="scam-sum-ic ' + (on ? 'is-caught' : 'is-missed') + '">' + ic(on ? P.check : P.cross) + '</span>' +
        '<span class="scam-sum-n">' + ITEMS[id].name + '</span>' +
        '<span class="scam-sum-s">' + (on ? 'Spotted' : 'Missed') + '</span></button></li>';
    }).join('');
    fineLine.hidden = !(fine || score === 6);
    fineLine.textContent = fine ? 'You also tapped ' + fine + (fine === 1 ? ' part that’s fine' : ' parts that are fine') + '. Their notes say why.'
      : 'And no false alarms.';

    title.innerHTML = 'You spotted <span class="scam-score">' + score + ' of 6</span>';
    var f, msg;
    if (score === 6) { f = 'happy'; msg = 'Six for six. Sharp. Scammers would hate you.'; }
    else if (score >= 3) { f = 'side'; msg = 'Not bad. The ones you missed are the ones scammers are counting on.'; }
    else { f = 'wide'; msg = 'Oof. That’s exactly what scammers are counting on. Have a look at what you missed.'; }
    face(f);
    say(msg, 'You spotted ' + score + ' of 6.');
    play.hidden = true;
    result.hidden = false;

    var top = root.getBoundingClientRect().top;
    if (top < 0) root.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    try { title.focus({ preventScroll: true }); } catch (e) {}

    try { window.dispatchEvent(new CustomEvent('vb:engaged', { detail: { what: 'game', score: score } })); } catch (e) {}
  }

  function reset() {
    revealed = false; picked = []; tapN = 0; score = 0;
    root.setAttribute('data-state', 'play');
    Object.keys(btns).forEach(function (id) {
      var b = btns[id];
      b.removeAttribute('data-result'); b.removeAttribute('aria-describedby'); b.removeAttribute('aria-disabled');
      b.querySelector('.scam-pin').innerHTML = '';
      notes[id].hidden = true; notes[id].innerHTML = '';
    });
    compare.hidden = true;
    play.hidden = false; result.hidden = true; status.textContent = '';
    title.textContent = 'Can you spot the 6 red flags?';
    face('side');
    say(INTRO);
    render();
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    try { title.focus({ preventScroll: true }); } catch (e) {}
  }

  function setStatus(t) {
    status.textContent = t;
    clearTimeout(statusT);
    statusT = setTimeout(function () { status.textContent = ''; }, 6000);
  }
  function legacyCopy(s) {
    try {
      var t = document.createElement('textarea');
      t.value = s; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(t);
      return ok;
    } catch (e) { return false; }
  }
  function copy(text) {
    var s = text + ' ' + SHARE_URL;
    var ok = function () { setStatus('Link copied'); };
    var fallback = function () { if (legacyCopy(s)) ok(); else setStatus('Copy this link: ' + SHARE_URL); };
    try {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(s).then(ok, fallback); return; }
    } catch (e) {}
    fallback();
  }
  function share() {
    var text = 'I spotted ' + score + ' of 6 red flags in this car advert. Can you beat me?';
    if (navigator.share) {
      try {
        navigator.share({ title: 'Spot the scam: Viewing Buddy', text: text, url: SHARE_URL })
          .catch(function (e) { if (!e || e.name !== 'AbortError') copy(text); });
        return;
      } catch (e) {}
    }
    copy(text);
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button') : null;
    if (!t || !root.contains(t)) return;
    if (t.hasAttribute('data-scam-id')) toggle(t.getAttribute('data-scam-id'));
    else if (t.hasAttribute('data-go')) goTo(t.getAttribute('data-go'));
    else if (t === done) reveal();
    else if (t.classList.contains('scam-share')) share();
    else if (t.classList.contains('scam-again')) reset();
  });

  root.setAttribute('data-state', 'play');
  render();
})();
