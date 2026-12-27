'use strict';
// The whole app on a small document, no browser and no dependency: the body of the real app.html is parsed
// into elements, its real scripts run on them, and a test presses what a coordinator presses on the class
// map. fake-dom.js next to it stays the harness of the screens behind the map: it has no matchMedia, so
// there the map does not start. Time moves only when the test says so ($.wait).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const VOID = new Set(['br', 'img', 'input', 'hr']);
const plain = (s) => s.replace(/&nbsp;/g, '\u00a0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

function matches(el, one) {
  return [...one.matchAll(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="?([^"\]]*)"?)?\]|^([\w-]+)/g)].every(([, id, cls, attr, value, tag]) =>
    (id && el.id === id) || (cls && el.classList.contains(cls)) || (tag && tag === el.tag) ||
    (attr && el.getAttribute(attr) !== null && (value === undefined || el.getAttribute(attr) === value)));
}

class El {
  constructor(tag, parent) {
    Object.assign(this, { tag, parent, attrs: {}, nodes: [], on: {}, checked: false, disabled: false, tabIndex: 0 });
    this.style = { setProperty(k, v) { this[k] = v; } };
  }
  get tagName() { return this.tag.toUpperCase(); }
  get id() { return this.attrs.id || ''; }
  set id(v) { this.attrs.id = v; }
  get className() { return this.attrs.class || ''; }
  set className(v) { this.attrs.class = v; }
  set type(v) { this.attrs.type = v; }
  get hidden() { return 'hidden' in this.attrs; }
  set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get children() { return this.nodes.filter((n) => n instanceof El); }
  get classList() {
    const now = new Set(this.className.split(' ').filter(Boolean));
    const keep = () => { this.className = [...now].join(' '); };
    return {
      contains: (c) => now.has(c),
      add: (...c) => { c.forEach((x) => now.add(x)); keep(); },
      remove: (...c) => { c.forEach((x) => now.delete(x)); keep(); },
      toggle: (c, on) => { if (on === undefined ? !now.has(c) : on) now.add(c); else now.delete(c); keep(); }
    };
  }
  get value() {
    if (this.tag === 'select' && this.typed === undefined) { const o = this.querySelector('option'); return o ? o.getAttribute('value') || '' : ''; }
    return this.typed === undefined ? this.attrs.value || '' : this.typed;
  }
  set value(v) { this.typed = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  get textContent() { return this.nodes.map((n) => (n instanceof El ? n.textContent : n)).join(''); }
  set textContent(v) { this.nodes = [String(v)]; }
  get innerHTML() { return this.html || ''; }
  set innerHTML(source) {
    this.html = String(source);
    this.nodes = [];
    if (this.tag === 'select') this.typed = undefined;
    let top = this;
    for (const [, close, open, attrs, single, text] of this.html.matchAll(/<!--[\s\S]*?-->|<\/([\w-]+)>|<([\w-]+)((?:\s+[\w:-]+(?:=(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>|([^<]+)/g)) {
      if (text) { top.nodes.push(plain(text)); continue; }
      if (close) { assert.equal(close, top.tag, 'tags close in order'); top = top.parent; continue; }
      if (!open) continue; // a comment
      const el = new El(open, top);
      for (const a of attrs.matchAll(/([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'))?/g)) el.attrs[a[1]] = plain(a[2] ?? a[3] ?? '');
      el.checked = 'checked' in el.attrs;
      el.disabled = 'disabled' in el.attrs;
      top.nodes.push(el);
      if (!single && !VOID.has(open)) top = el;
    }
    assert.equal(top, this, 'every tag is closed');
  }
  append(el) { el.remove(); el.parent = this; this.nodes.push(el); }
  appendChild(el) { this.append(el); }
  removeChild(el) { el.remove(); }
  remove() { if (this.parent) this.parent.nodes = this.parent.nodes.filter((n) => n !== this); this.parent = null; }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  path() { return this.parent ? [this, ...this.parent.path()] : [this]; }
  matches(selector) {
    return selector.split(',').some((full) => {
      const parts = full.trim().split(/\s+/);
      if (!matches(this, parts.pop())) return false;
      let up = this.path().slice(1);
      return parts.reverse().every((p) => { const i = up.findIndex((el) => matches(el, p)); up = up.slice(i + 1); return i !== -1; });
    });
  }
  closest(selector) { return this.path().find((el) => el.matches(selector)) || null; }
  querySelectorAll(selector) { return this.all().filter((el) => el.matches(selector)); }
  querySelector(selector) { return selector ? this.querySelectorAll(selector)[0] || null : null; }
  getElementById(id) { return this.all().find((el) => el.id === id) || null; }
  addEventListener(type, fn) { (this.on[type] ||= []).push(fn); }
  fire(type, more) {
    const e = { type, target: this, preventDefault() {}, ...more };
    for (const el of this.path()) for (const fn of el.on[type] || []) fn.call(el, e);
  }
  focus() { this.path().at(-1).activeElement = this; }
  select() {}
  click() { if (this.disabled) return; this.fire('click'); if (this.getAttribute('type') === 'submit') this.closest('form').fire('submit'); }
  scrollIntoView() { this.path().at(-1).inView = this; }
  get clientWidth() { return this.path().at(-1).width; }
  get clientHeight() { return 600; }
  get offsetWidth() { return this.clientWidth; }
}

// hash: the address the page opens at. store: what localStorage holds. width: the screen. calm: the person
// asked for reduced motion. saveFails: the browser refuses every write.
function openClass(opts) {
  const o = { hash: '', store: {}, width: 390, calm: false, ...opts };
  const html = fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8');
  const body = html.slice(html.indexOf('>', html.indexOf('<body')) + 1, html.indexOf('<script>'));
  const doc = new El('#document');
  doc.width = o.width;
  doc.documentElement = new El('html', doc);
  doc.body = new El('body', doc);
  doc.nodes = [doc.body];
  doc.body.innerHTML = body;
  doc.createElement = (tag) => new El(tag);
  const store = { ...o.store };
  const downloads = [];
  const fonts = [];
  const timers = [];
  let clock = 0;
  const setTimer = (fn, ms) => { timers.push({ fn, at: clock + (ms || 0) }); return timers.length; };
  const win = new El('window');
  let at = o.hash;
  const moved = () => win.fire('hashchange');
  Object.assign(win, {
    document: doc,
    matchMedia: () => ({ matches: o.calm }),
    setTimeout: setTimer,
    clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].fn = null; },
    scrollTo() {},
    atob: (s) => Buffer.from(s, 'base64').toString('latin1'),
    FontFace: class { constructor(family, bytes, more) { Object.assign(this, { family, bytes, more }); } },
    history: { replaceState: (_s, _t, url) => { at = url; } },
    location: { get hash() { return at; }, set hash(v) { const to = '#' + String(v).replace('#', ''); if (to !== at) { at = to; moved(); } } },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { if (o.saveFails) throw new Error('QuotaExceededError'); store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    }
  });
  doc.fonts = { add: (f) => fonts.push(f) };
  const ctx = {
    window: win, document: doc, localStorage: win.localStorage, console, setTimeout: setTimer,
    Blob: class { constructor(parts) { this.text = parts.join(''); } },
    URL: { createObjectURL: (b) => { downloads.push(b.text); return 'blob:test'; }, revokeObjectURL() {} }
  };
  vm.createContext(ctx);
  html.split('<script>').slice(1).forEach((part) => vm.runInContext(part.split('</script>')[0], ctx));

  const $ = (id) => { const el = doc.getElementById(id); assert.ok(el, 'no element #' + id); return el; };
  return Object.assign($, {
    doc, win, store, downloads, fonts,
    all: (selector) => doc.querySelectorAll(selector),
    one: (selector) => { const el = doc.querySelector(selector); assert.ok(el, 'nothing matches ' + selector); return el; },
    press: (selector) => { const el = doc.querySelector(selector); assert.ok(el, 'nothing to press at ' + selector); el.click(); return el; },
    go: (hash) => { win.location.hash = hash; },
    hash: () => at,
    wait: (ms) => {
      clock += ms;
      for (;;) {
        const due = timers.filter((t) => t.fn && t.at <= clock).sort((a, b) => a.at - b.at)[0];
        if (!due) return;
        const fn = due.fn;
        due.fn = null;
        fn();
      }
    },
    saved: () => JSON.parse(store.peered_app_v1)
  });
}

module.exports = { openClass };
