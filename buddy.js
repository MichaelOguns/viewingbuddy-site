/*
 * <vb-buddy face="side|happy|squint|wide|think" size="120"></vb-buddy>
 *
 * The Viewing Buddy mascot as a live vector: one rig (lids, pupils, mouth) so every
 * face change animates instead of swapping pictures. Set the face from JS with
 * el.setAttribute('face', 'wide') or el.face = 'wide'. Blinks on its own unless the
 * visitor prefers reduced motion. Colours come from the --vb-* custom properties
 * (defaults below), so it sits on light and dark pages alike.
 */
(function () {
  if (customElements.get('vb-buddy')) return;

  const FACES = {
    //        top lid, bottom lid (0..1 of eye height), pupil x/y, pupil scale
    side:   { t: 0.30, b: 0.00, x: 9,  y: 2,  s: 1.00, mouth: 'smile' },
    happy:  { t: 0.00, b: 0.00, x: 0,  y: 0,  s: 1.00, mouth: 'grin', arc: 1 },
    squint: { t: 0.42, b: 0.26, x: 4,  y: 2,  s: 0.95, mouth: 'flat' },
    wide:   { t: -0.25, b: 0.00, x: 0,  y: 0,  s: 0.72, mouth: 'oh' },
    think:  { t: 0.16, b: 0.00, x: -8, y: -8, s: 1.00, mouth: 'wave' },
  };

  // Eye geometry in the 240x280 artboard: centre and radii.
  const EYES = [
    { cx: 86,  cy: 102, rx: 31, ry: 30 },
    { cx: 167, cy: 106, rx: 27, ry: 27 },
  ];

  let uid = 0;

  function eye(e, i, id) {
    const h = e.ry * 2;
    const clip = `vb${id}e${i}`;
    return `
      <clipPath id="${clip}"><ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}"/></clipPath>
      <path class="arc" d="M${e.cx - e.rx * 0.78} ${e.cy + 6} Q${e.cx} ${e.cy - e.ry * 0.95} ${e.cx + e.rx * 0.78} ${e.cy + 6}"
        fill="none" stroke="var(--vb-ink)" stroke-width="7" stroke-linecap="round"/>
      <g class="open" clip-path="url(#${clip})">
        <ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="var(--vb-white)"/>
        <g transform="translate(${e.cx} ${e.cy})"><g class="pupil">
          <circle r="${Math.round(e.rx * 0.56)}" fill="var(--vb-ink)"/>
          <circle cx="${e.rx * 0.19}" cy="${-e.rx * 0.19}" r="${e.rx * 0.15}" fill="var(--vb-white)"/>
        </g></g>
        <g transform="translate(${e.cx} ${e.cy - e.ry})"><g class="lid-t" style="--h:${h}px"><g class="blink" style="--h:${h}px">
          <path d="M-40 -90 H40 V0 Q0 9 -40 0 Z" fill="var(--vb-body)"/>
          <path d="M-40 0 Q0 9 40 0" fill="none" stroke="var(--vb-ink)" stroke-width="6"/>
        </g></g></g>
        <g transform="translate(${e.cx} ${e.cy + e.ry + 8})"><g class="lid-b" style="--h:${h}px">
          <path d="M-40 0 Q0 -11 40 0 V90 H-40 Z" fill="var(--vb-body)"/>
          <path d="M-40 0 Q0 -11 40 0" fill="none" stroke="var(--vb-ink)" stroke-width="5"/>
        </g></g>
      </g>`;
  }

  function svg(id) {
    return `
<svg viewBox="0 0 240 280" role="img" aria-label="Viewing Buddy" xmlns="http://www.w3.org/2000/svg">
  <g class="bob">
    <path class="body" fill="var(--vb-body)" transform="rotate(-7 120 140)"
      d="M117 9 C171 5 207 58 213 128 C219 199 192 263 131 266 C70 269 25 229 23 160 C21 90 61 13 117 9 Z"/>
    ${EYES.map((e, i) => eye(e, i, id)).join('')}
    <g class="mouth" fill="none" stroke="var(--vb-ink)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      <path data-m="smile" d="M110 150 Q129 163 150 147"/>
      <path data-m="grin" d="M106 145 Q129 176 156 142 Q130 154 106 145 Z" fill="var(--vb-ink)"/>
      <path data-m="flat" d="M114 155 L148 150"/>
      <ellipse data-m="oh" cx="130" cy="156" rx="8" ry="10" fill="var(--vb-ink)"/>
      <path data-m="wave" d="M112 154 Q121 146 130 153 T148 151"/>
    </g>
  </g>
</svg>`;
  }

  const CSS = `
    :host { display: inline-block; width: var(--vb-size, 120px); aspect-ratio: 240 / 280; line-height: 0;
      --vb-body: #C6F432; --vb-ink: #0A0D12; --vb-white: #FFFFFF; }
    svg { width: 100%; height: 100%; overflow: visible; }
    .pupil { transform: translate(var(--px, 0px), var(--py, 0px)) scale(var(--ps, 1));
      transition: transform .35s cubic-bezier(.3,1.4,.5,1); }
    .lid-t { transform: translateY(calc(var(--lt, 0) * var(--h))); transition: transform .3s ease; }
    .lid-b { transform: translateY(calc((var(--lb, 0) * var(--h) + 8px * min(1, var(--lb, 0) * 100)) * -1)); transition: transform .3s ease; }
    .open { transform-box: fill-box; transform-origin: center; transition: transform .2s ease, opacity .2s ease; }
    .arc { opacity: 0; transition: opacity .2s ease; }
    :host([face="happy"]) .open { opacity: 0; transform: scaleY(.2); }
    :host([face="happy"]) .arc { opacity: 1; }
    .blink { animation: vb-blink 5.5s infinite; animation-delay: var(--blink-delay, 1.2s); }
    @keyframes vb-blink { 0%, 95%, 100% { transform: none; } 97% { transform: translateY(calc(var(--h) * 1.05)); } }
    .mouth > * { opacity: 0; transition: opacity .18s ease; }
    .bob { transform-origin: 120px 270px; transition: transform .3s cubic-bezier(.3,1.6,.5,1); }
    :host([face="wide"]) .bob { transform: scale(1.04, 0.97) translateY(-4px); }
    :host([face="happy"]) .bob { transform: rotate(-3deg); }
    :host([face="squint"]) .bob { transform: rotate(2deg) scale(1.01, .99); }
    :host([still]) .blink { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .blink { animation: none; }
      .pupil, .lid-t, .lid-b, .bob, .mouth > * { transition: none; }
    }`;

  class VbBuddy extends HTMLElement {
    static get observedAttributes() { return ['face', 'size']; }
    constructor() {
      super();
      const id = ++uid;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${CSS}</style>${svg(id)}`;
      this._svg = root.querySelector('svg');
      this._mouths = root.querySelectorAll('[data-m]');
      // Stagger blinks so several buddies on one page don't blink in unison.
      this._svg.style.setProperty('--blink-delay', (1 + Math.random() * 4).toFixed(2) + 's');
    }
    connectedCallback() { this._apply(); }
    attributeChangedCallback() { this._apply(); }
    get face() { return this.getAttribute('face') || 'side'; }
    set face(v) { this.setAttribute('face', v); }
    _apply() {
      if (!this._svg) return;
      const size = this.getAttribute('size');
      if (size) this.style.setProperty('--vb-size', /^\d+$/.test(size) ? size + 'px' : size);
      const f = FACES[this.face] || FACES.side;
      const s = this._svg.style;
      s.setProperty('--lt', f.t);
      s.setProperty('--lb', f.b);
      s.setProperty('--px', f.x + 'px');
      s.setProperty('--py', f.y + 'px');
      s.setProperty('--ps', f.s);
      this._mouths.forEach((m) => { m.style.opacity = m.dataset.m === f.mouth ? '1' : '0'; });
      const labels = { side: 'looking sceptical', happy: 'happy', squint: 'squinting', wide: 'shocked', think: 'thinking' };
      this._svg.setAttribute('aria-label', 'Viewing Buddy, ' + (labels[this.face] || 'looking sceptical'));
    }
  }
  customElements.define('vb-buddy', VbBuddy);
  window.VB_FACES = Object.keys(FACES);
})();
