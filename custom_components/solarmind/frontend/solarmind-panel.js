/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const dt = globalThis, At = dt.ShadowRoot && (dt.ShadyCSS === void 0 || dt.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, jt = Symbol(), Ct = /* @__PURE__ */ new WeakMap();
let ta = class {
  constructor(a, t, i) {
    if (this._$cssResult$ = !0, i !== jt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = a, this.t = t;
  }
  get styleSheet() {
    let a = this.o;
    const t = this.t;
    if (At && a === void 0) {
      const i = t !== void 0 && t.length === 1;
      i && (a = Ct.get(t)), a === void 0 && ((this.o = a = new CSSStyleSheet()).replaceSync(this.cssText), i && Ct.set(t, a));
    }
    return a;
  }
  toString() {
    return this.cssText;
  }
};
const _a = (e) => new ta(typeof e == "string" ? e : e + "", void 0, jt), E = (e, ...a) => {
  const t = e.length === 1 ? e[0] : a.reduce((i, s, r) => i + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + e[r + 1], e[0]);
  return new ta(t, e, jt);
}, ga = (e, a) => {
  if (At) e.adoptedStyleSheets = a.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of a) {
    const i = document.createElement("style"), s = dt.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = t.cssText, e.appendChild(i);
  }
}, Ot = At ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((a) => {
  let t = "";
  for (const i of a.cssRules) t += i.cssText;
  return _a(t);
})(e) : e;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: va, defineProperty: fa, getOwnPropertyDescriptor: ya, getOwnPropertyNames: ba, getOwnPropertySymbols: wa, getPrototypeOf: $a } = Object, he = globalThis, Dt = he.trustedTypes, ka = Dt ? Dt.emptyScript : "", mt = he.reactiveElementPolyfillSupport, Ge = (e, a) => e, ct = { toAttribute(e, a) {
  switch (a) {
    case Boolean:
      e = e ? ka : null;
      break;
    case Object:
    case Array:
      e = e == null ? e : JSON.stringify(e);
  }
  return e;
}, fromAttribute(e, a) {
  let t = e;
  switch (a) {
    case Boolean:
      t = e !== null;
      break;
    case Number:
      t = e === null ? null : Number(e);
      break;
    case Object:
    case Array:
      try {
        t = JSON.parse(e);
      } catch {
        t = null;
      }
  }
  return t;
} }, Mt = (e, a) => !va(e, a), Wt = { attribute: !0, type: String, converter: ct, reflect: !1, useDefault: !1, hasChanged: Mt };
Symbol.metadata ?? (Symbol.metadata = Symbol("metadata")), he.litPropertyMetadata ?? (he.litPropertyMetadata = /* @__PURE__ */ new WeakMap());
let Ce = class extends HTMLElement {
  static addInitializer(a) {
    this._$Ei(), (this.l ?? (this.l = [])).push(a);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(a, t = Wt) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(a) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(a, t), !t.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(a, i, t);
      s !== void 0 && fa(this.prototype, a, s);
    }
  }
  static getPropertyDescriptor(a, t, i) {
    const { get: s, set: r } = ya(this.prototype, a) ?? { get() {
      return this[t];
    }, set(n) {
      this[t] = n;
    } };
    return { get: s, set(n) {
      const p = s == null ? void 0 : s.call(this);
      r == null || r.call(this, n), this.requestUpdate(a, p, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(a) {
    return this.elementProperties.get(a) ?? Wt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(Ge("elementProperties"))) return;
    const a = $a(this);
    a.finalize(), a.l !== void 0 && (this.l = [...a.l]), this.elementProperties = new Map(a.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(Ge("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(Ge("properties"))) {
      const t = this.properties, i = [...ba(t), ...wa(t)];
      for (const s of i) this.createProperty(s, t[s]);
    }
    const a = this[Symbol.metadata];
    if (a !== null) {
      const t = litPropertyMetadata.get(a);
      if (t !== void 0) for (const [i, s] of t) this.elementProperties.set(i, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, i] of this.elementProperties) {
      const s = this._$Eu(t, i);
      s !== void 0 && this._$Eh.set(s, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(a) {
    const t = [];
    if (Array.isArray(a)) {
      const i = new Set(a.flat(1 / 0).reverse());
      for (const s of i) t.unshift(Ot(s));
    } else a !== void 0 && t.push(Ot(a));
    return t;
  }
  static _$Eu(a, t) {
    const i = t.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof a == "string" ? a.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    var a;
    this._$ES = new Promise((t) => this.enableUpdating = t), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), (a = this.constructor.l) == null || a.forEach((t) => t(this));
  }
  addController(a) {
    var t;
    (this._$EO ?? (this._$EO = /* @__PURE__ */ new Set())).add(a), this.renderRoot !== void 0 && this.isConnected && ((t = a.hostConnected) == null || t.call(a));
  }
  removeController(a) {
    var t;
    (t = this._$EO) == null || t.delete(a);
  }
  _$E_() {
    const a = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
    for (const i of t.keys()) this.hasOwnProperty(i) && (a.set(i, this[i]), delete this[i]);
    a.size > 0 && (this._$Ep = a);
  }
  createRenderRoot() {
    const a = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return ga(a, this.constructor.elementStyles), a;
  }
  connectedCallback() {
    var a;
    this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this.enableUpdating(!0), (a = this._$EO) == null || a.forEach((t) => {
      var i;
      return (i = t.hostConnected) == null ? void 0 : i.call(t);
    });
  }
  enableUpdating(a) {
  }
  disconnectedCallback() {
    var a;
    (a = this._$EO) == null || a.forEach((t) => {
      var i;
      return (i = t.hostDisconnected) == null ? void 0 : i.call(t);
    });
  }
  attributeChangedCallback(a, t, i) {
    this._$AK(a, i);
  }
  _$ET(a, t) {
    var r;
    const i = this.constructor.elementProperties.get(a), s = this.constructor._$Eu(a, i);
    if (s !== void 0 && i.reflect === !0) {
      const n = (((r = i.converter) == null ? void 0 : r.toAttribute) !== void 0 ? i.converter : ct).toAttribute(t, i.type);
      this._$Em = a, n == null ? this.removeAttribute(s) : this.setAttribute(s, n), this._$Em = null;
    }
  }
  _$AK(a, t) {
    var r, n;
    const i = this.constructor, s = i._$Eh.get(a);
    if (s !== void 0 && this._$Em !== s) {
      const p = i.getPropertyOptions(s), d = typeof p.converter == "function" ? { fromAttribute: p.converter } : ((r = p.converter) == null ? void 0 : r.fromAttribute) !== void 0 ? p.converter : ct;
      this._$Em = s;
      const c = d.fromAttribute(t, p.type);
      this[s] = c ?? ((n = this._$Ej) == null ? void 0 : n.get(s)) ?? c, this._$Em = null;
    }
  }
  requestUpdate(a, t, i, s = !1, r) {
    var n;
    if (a !== void 0) {
      const p = this.constructor;
      if (s === !1 && (r = this[a]), i ?? (i = p.getPropertyOptions(a)), !((i.hasChanged ?? Mt)(r, t) || i.useDefault && i.reflect && r === ((n = this._$Ej) == null ? void 0 : n.get(a)) && !this.hasAttribute(p._$Eu(a, i)))) return;
      this.C(a, t, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(a, t, { useDefault: i, reflect: s, wrapped: r }, n) {
    i && !(this._$Ej ?? (this._$Ej = /* @__PURE__ */ new Map())).has(a) && (this._$Ej.set(a, n ?? t ?? this[a]), r !== !0 || n !== void 0) || (this._$AL.has(a) || (this.hasUpdated || i || (t = void 0), this._$AL.set(a, t)), s === !0 && this._$Em !== a && (this._$Eq ?? (this._$Eq = /* @__PURE__ */ new Set())).add(a));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (t) {
      Promise.reject(t);
    }
    const a = this.scheduleUpdate();
    return a != null && await a, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    var i;
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this._$Ep) {
        for (const [r, n] of this._$Ep) this[r] = n;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [r, n] of s) {
        const { wrapped: p } = n, d = this[r];
        p !== !0 || this._$AL.has(r) || d === void 0 || this.C(r, void 0, n, d);
      }
    }
    let a = !1;
    const t = this._$AL;
    try {
      a = this.shouldUpdate(t), a ? (this.willUpdate(t), (i = this._$EO) == null || i.forEach((s) => {
        var r;
        return (r = s.hostUpdate) == null ? void 0 : r.call(s);
      }), this.update(t)) : this._$EM();
    } catch (s) {
      throw a = !1, this._$EM(), s;
    }
    a && this._$AE(t);
  }
  willUpdate(a) {
  }
  _$AE(a) {
    var t;
    (t = this._$EO) == null || t.forEach((i) => {
      var s;
      return (s = i.hostUpdated) == null ? void 0 : s.call(i);
    }), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(a)), this.updated(a);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(a) {
    return !0;
  }
  update(a) {
    this._$Eq && (this._$Eq = this._$Eq.forEach((t) => this._$ET(t, this[t]))), this._$EM();
  }
  updated(a) {
  }
  firstUpdated(a) {
  }
};
Ce.elementStyles = [], Ce.shadowRootOptions = { mode: "open" }, Ce[Ge("elementProperties")] = /* @__PURE__ */ new Map(), Ce[Ge("finalized")] = /* @__PURE__ */ new Map(), mt == null || mt({ ReactiveElement: Ce }), (he.reactiveElementVersions ?? (he.reactiveElementVersions = [])).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const qe = globalThis, Nt = (e) => e, ht = qe.trustedTypes, Lt = ht ? ht.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, aa = "$lit$", ce = `lit$${Math.random().toFixed(9).slice(2)}$`, sa = "?" + ce, xa = `<${sa}>`, ye = document, Ye = () => ye.createComment(""), Je = (e) => e === null || typeof e != "object" && typeof e != "function", zt = Array.isArray, Sa = (e) => zt(e) || typeof (e == null ? void 0 : e[Symbol.iterator]) == "function", _t = `[ 	
\f\r]`, Re = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Tt = /-->/g, It = />/g, _e = RegExp(`>|${_t}(?:([^\\s"'>=/]+)(${_t}*=${_t}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Rt = /'/g, Vt = /"/g, ia = /^(?:script|style|textarea|title)$/i, oa = (e) => (a, ...t) => ({ _$litType$: e, strings: a, values: t }), l = oa(1), C = oa(2), Ne = Symbol.for("lit-noChange"), h = Symbol.for("lit-nothing"), Bt = /* @__PURE__ */ new WeakMap(), ve = ye.createTreeWalker(ye, 129);
function ra(e, a) {
  if (!zt(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Lt !== void 0 ? Lt.createHTML(a) : a;
}
const Aa = (e, a) => {
  const t = e.length - 1, i = [];
  let s, r = a === 2 ? "<svg>" : a === 3 ? "<math>" : "", n = Re;
  for (let p = 0; p < t; p++) {
    const d = e[p];
    let c, m, u = -1, v = 0;
    for (; v < d.length && (n.lastIndex = v, m = n.exec(d), m !== null); ) v = n.lastIndex, n === Re ? m[1] === "!--" ? n = Tt : m[1] !== void 0 ? n = It : m[2] !== void 0 ? (ia.test(m[2]) && (s = RegExp("</" + m[2], "g")), n = _e) : m[3] !== void 0 && (n = _e) : n === _e ? m[0] === ">" ? (n = s ?? Re, u = -1) : m[1] === void 0 ? u = -2 : (u = n.lastIndex - m[2].length, c = m[1], n = m[3] === void 0 ? _e : m[3] === '"' ? Vt : Rt) : n === Vt || n === Rt ? n = _e : n === Tt || n === It ? n = Re : (n = _e, s = void 0);
    const g = n === _e && e[p + 1].startsWith("/>") ? " " : "";
    r += n === Re ? d + xa : u >= 0 ? (i.push(c), d.slice(0, u) + aa + d.slice(u) + ce + g) : d + ce + (u === -2 ? p : g);
  }
  return [ra(e, r + (e[t] || "<?>") + (a === 2 ? "</svg>" : a === 3 ? "</math>" : "")), i];
};
class Xe {
  constructor({ strings: a, _$litType$: t }, i) {
    let s;
    this.parts = [];
    let r = 0, n = 0;
    const p = a.length - 1, d = this.parts, [c, m] = Aa(a, t);
    if (this.el = Xe.createElement(c, i), ve.currentNode = this.el.content, t === 2 || t === 3) {
      const u = this.el.content.firstChild;
      u.replaceWith(...u.childNodes);
    }
    for (; (s = ve.nextNode()) !== null && d.length < p; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const u of s.getAttributeNames()) if (u.endsWith(aa)) {
          const v = m[n++], g = s.getAttribute(u).split(ce), f = /([.?@])?(.*)/.exec(v);
          d.push({ type: 1, index: r, name: f[2], strings: g, ctor: f[1] === "." ? Ma : f[1] === "?" ? za : f[1] === "@" ? Pa : ut }), s.removeAttribute(u);
        } else u.startsWith(ce) && (d.push({ type: 6, index: r }), s.removeAttribute(u));
        if (ia.test(s.tagName)) {
          const u = s.textContent.split(ce), v = u.length - 1;
          if (v > 0) {
            s.textContent = ht ? ht.emptyScript : "";
            for (let g = 0; g < v; g++) s.append(u[g], Ye()), ve.nextNode(), d.push({ type: 2, index: ++r });
            s.append(u[v], Ye());
          }
        }
      } else if (s.nodeType === 8) if (s.data === sa) d.push({ type: 2, index: r });
      else {
        let u = -1;
        for (; (u = s.data.indexOf(ce, u + 1)) !== -1; ) d.push({ type: 7, index: r }), u += ce.length - 1;
      }
      r++;
    }
  }
  static createElement(a, t) {
    const i = ye.createElement("template");
    return i.innerHTML = a, i;
  }
}
function Le(e, a, t = e, i) {
  var n, p;
  if (a === Ne) return a;
  let s = i !== void 0 ? (n = t._$Co) == null ? void 0 : n[i] : t._$Cl;
  const r = Je(a) ? void 0 : a._$litDirective$;
  return (s == null ? void 0 : s.constructor) !== r && ((p = s == null ? void 0 : s._$AO) == null || p.call(s, !1), r === void 0 ? s = void 0 : (s = new r(e), s._$AT(e, t, i)), i !== void 0 ? (t._$Co ?? (t._$Co = []))[i] = s : t._$Cl = s), s !== void 0 && (a = Le(e, s._$AS(e, a.values), s, i)), a;
}
class ja {
  constructor(a, t) {
    this._$AV = [], this._$AN = void 0, this._$AD = a, this._$AM = t;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(a) {
    const { el: { content: t }, parts: i } = this._$AD, s = ((a == null ? void 0 : a.creationScope) ?? ye).importNode(t, !0);
    ve.currentNode = s;
    let r = ve.nextNode(), n = 0, p = 0, d = i[0];
    for (; d !== void 0; ) {
      if (n === d.index) {
        let c;
        d.type === 2 ? c = new et(r, r.nextSibling, this, a) : d.type === 1 ? c = new d.ctor(r, d.name, d.strings, this, a) : d.type === 6 && (c = new Ea(r, this, a)), this._$AV.push(c), d = i[++p];
      }
      n !== (d == null ? void 0 : d.index) && (r = ve.nextNode(), n++);
    }
    return ve.currentNode = ye, s;
  }
  p(a) {
    let t = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(a, i, t), t += i.strings.length - 2) : i._$AI(a[t])), t++;
  }
}
class et {
  get _$AU() {
    var a;
    return ((a = this._$AM) == null ? void 0 : a._$AU) ?? this._$Cv;
  }
  constructor(a, t, i, s) {
    this.type = 2, this._$AH = h, this._$AN = void 0, this._$AA = a, this._$AB = t, this._$AM = i, this.options = s, this._$Cv = (s == null ? void 0 : s.isConnected) ?? !0;
  }
  get parentNode() {
    let a = this._$AA.parentNode;
    const t = this._$AM;
    return t !== void 0 && (a == null ? void 0 : a.nodeType) === 11 && (a = t.parentNode), a;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(a, t = this) {
    a = Le(this, a, t), Je(a) ? a === h || a == null || a === "" ? (this._$AH !== h && this._$AR(), this._$AH = h) : a !== this._$AH && a !== Ne && this._(a) : a._$litType$ !== void 0 ? this.$(a) : a.nodeType !== void 0 ? this.T(a) : Sa(a) ? this.k(a) : this._(a);
  }
  O(a) {
    return this._$AA.parentNode.insertBefore(a, this._$AB);
  }
  T(a) {
    this._$AH !== a && (this._$AR(), this._$AH = this.O(a));
  }
  _(a) {
    this._$AH !== h && Je(this._$AH) ? this._$AA.nextSibling.data = a : this.T(ye.createTextNode(a)), this._$AH = a;
  }
  $(a) {
    var r;
    const { values: t, _$litType$: i } = a, s = typeof i == "number" ? this._$AC(a) : (i.el === void 0 && (i.el = Xe.createElement(ra(i.h, i.h[0]), this.options)), i);
    if (((r = this._$AH) == null ? void 0 : r._$AD) === s) this._$AH.p(t);
    else {
      const n = new ja(s, this), p = n.u(this.options);
      n.p(t), this.T(p), this._$AH = n;
    }
  }
  _$AC(a) {
    let t = Bt.get(a.strings);
    return t === void 0 && Bt.set(a.strings, t = new Xe(a)), t;
  }
  k(a) {
    zt(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let i, s = 0;
    for (const r of a) s === t.length ? t.push(i = new et(this.O(Ye()), this.O(Ye()), this, this.options)) : i = t[s], i._$AI(r), s++;
    s < t.length && (this._$AR(i && i._$AB.nextSibling, s), t.length = s);
  }
  _$AR(a = this._$AA.nextSibling, t) {
    var i;
    for ((i = this._$AP) == null ? void 0 : i.call(this, !1, !0, t); a !== this._$AB; ) {
      const s = Nt(a).nextSibling;
      Nt(a).remove(), a = s;
    }
  }
  setConnected(a) {
    var t;
    this._$AM === void 0 && (this._$Cv = a, (t = this._$AP) == null || t.call(this, a));
  }
}
class ut {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(a, t, i, s, r) {
    this.type = 1, this._$AH = h, this._$AN = void 0, this.element = a, this.name = t, this._$AM = s, this.options = r, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = h;
  }
  _$AI(a, t = this, i, s) {
    const r = this.strings;
    let n = !1;
    if (r === void 0) a = Le(this, a, t, 0), n = !Je(a) || a !== this._$AH && a !== Ne, n && (this._$AH = a);
    else {
      const p = a;
      let d, c;
      for (a = r[0], d = 0; d < r.length - 1; d++) c = Le(this, p[i + d], t, d), c === Ne && (c = this._$AH[d]), n || (n = !Je(c) || c !== this._$AH[d]), c === h ? a = h : a !== h && (a += (c ?? "") + r[d + 1]), this._$AH[d] = c;
    }
    n && !s && this.j(a);
  }
  j(a) {
    a === h ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, a ?? "");
  }
}
class Ma extends ut {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(a) {
    this.element[this.name] = a === h ? void 0 : a;
  }
}
class za extends ut {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(a) {
    this.element.toggleAttribute(this.name, !!a && a !== h);
  }
}
class Pa extends ut {
  constructor(a, t, i, s, r) {
    super(a, t, i, s, r), this.type = 5;
  }
  _$AI(a, t = this) {
    if ((a = Le(this, a, t, 0) ?? h) === Ne) return;
    const i = this._$AH, s = a === h && i !== h || a.capture !== i.capture || a.once !== i.once || a.passive !== i.passive, r = a !== h && (i === h || s);
    s && this.element.removeEventListener(this.name, this, i), r && this.element.addEventListener(this.name, this, a), this._$AH = a;
  }
  handleEvent(a) {
    var t;
    typeof this._$AH == "function" ? this._$AH.call(((t = this.options) == null ? void 0 : t.host) ?? this.element, a) : this._$AH.handleEvent(a);
  }
}
class Ea {
  constructor(a, t, i) {
    this.element = a, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(a) {
    Le(this, a);
  }
}
const gt = qe.litHtmlPolyfillSupport;
gt == null || gt(Xe, et), (qe.litHtmlVersions ?? (qe.litHtmlVersions = [])).push("3.3.3");
const Ca = (e, a, t) => {
  const i = (t == null ? void 0 : t.renderBefore) ?? a;
  let s = i._$litPart$;
  if (s === void 0) {
    const r = (t == null ? void 0 : t.renderBefore) ?? null;
    i._$litPart$ = s = new et(a.insertBefore(Ye(), r), r, void 0, t ?? {});
  }
  return s._$AI(e), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const fe = globalThis;
class z extends Ce {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    var t;
    const a = super.createRenderRoot();
    return (t = this.renderOptions).renderBefore ?? (t.renderBefore = a.firstChild), a;
  }
  update(a) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(a), this._$Do = Ca(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    var a;
    super.connectedCallback(), (a = this._$Do) == null || a.setConnected(!0);
  }
  disconnectedCallback() {
    var a;
    super.disconnectedCallback(), (a = this._$Do) == null || a.setConnected(!1);
  }
  render() {
    return Ne;
  }
}
var ea;
z._$litElement$ = !0, z.finalized = !0, (ea = fe.litElementHydrateSupport) == null || ea.call(fe, { LitElement: z });
const vt = fe.litElementPolyfillSupport;
vt == null || vt({ LitElement: z });
(fe.litElementVersions ?? (fe.litElementVersions = [])).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const D = (e) => (a, t) => {
  t !== void 0 ? t.addInitializer(() => {
    customElements.define(e, a);
  }) : customElements.define(e, a);
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Oa = { attribute: !0, type: String, converter: ct, reflect: !1, hasChanged: Mt }, Da = (e = Oa, a, t) => {
  const { kind: i, metadata: s } = t;
  let r = globalThis.litPropertyMetadata.get(s);
  if (r === void 0 && globalThis.litPropertyMetadata.set(s, r = /* @__PURE__ */ new Map()), i === "setter" && ((e = Object.create(e)).wrapped = !0), r.set(t.name, e), i === "accessor") {
    const { name: n } = t;
    return { set(p) {
      const d = a.get.call(this);
      a.set.call(this, p), this.requestUpdate(n, d, e, !0, p);
    }, init(p) {
      return p !== void 0 && this.C(n, void 0, e, p), p;
    } };
  }
  if (i === "setter") {
    const { name: n } = t;
    return function(p) {
      const d = this[n];
      a.call(this, p), this.requestUpdate(n, d, e, !0, p);
    };
  }
  throw Error("Unsupported decorator location: " + i);
};
function _(e) {
  return (a, t) => typeof t == "object" ? Da(e, a, t) : ((i, s, r) => {
    const n = s.hasOwnProperty(r);
    return s.constructor.createProperty(r, i), n ? Object.getOwnPropertyDescriptor(s, r) : void 0;
  })(e, a, t);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function b(e) {
  return _({ ...e, state: !0, attribute: !1 });
}
const Wa = (e) => e.connection.sendMessagePromise({ type: "solarmind/config" }), Na = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/settings/save", settings: a }), na = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/loads/save", load: a }), La = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/loads/delete", load_id: a }), la = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/loads/reorder", order: a }), Ta = (e, a, t) => e.connection.sendMessagePromise({ type: "solarmind/loads/set_mode", load_id: a, mode: t }), Ia = (e, a, t) => e.connection.sendMessagePromise({ type: "solarmind/loads/set_ev_on_current", load_id: a, current: t }), Ra = (e, a, t) => e.connection.sendMessagePromise({ type: "solarmind/loads/set_ev_min_power", load_id: a, power_w: t }), Va = (e) => e.connection.sendMessagePromise({ type: "solarmind/notify/test" }), da = (e, a, t, i) => e.connection.sendMessagePromise({ type: "solarmind/analytics", start: a, end: t, load_id: i }), Ba = (e) => e.connection.sendMessagePromise({ type: "solarmind/plan" }), Ha = (e) => e.connection.sendMessagePromise({ type: "solarmind/prices" }), Ua = (e, a = !1) => e.connection.sendMessagePromise({ type: "solarmind/prices/refresh", force: a }), Fa = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/prices/reprice", month: a }), pa = (e, a, t) => e.connection.sendMessagePromise({ type: "solarmind/history/export" }), Ga = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/history/recompute_day", day: a }), qa = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/history/clear_day", day: a }), Za = (e, a, t, i, s) => e.connection.sendMessagePromise({
  type: "solarmind/simulate",
  start: a,
  end: t,
  ...i != null ? { fixed_import: i } : {},
  ...s != null ? { fixed_export: s } : {}
}), ca = (e, a, t = "text/csv") => {
  const i = URL.createObjectURL(new Blob([a], { type: `${t};charset=utf-8` })), s = document.createElement("a");
  s.href = i, s.download = e, document.body.appendChild(s), s.click(), s.remove(), setTimeout(() => URL.revokeObjectURL(i), 1e3);
}, Ht = (e, a) => e.connection.subscribeMessage(a, { type: "solarmind/subscribe" }), Ka = (e) => e.connection.sendMessagePromise({ type: "solarmind/logs" }), Ya = (e) => e.connection.sendMessagePromise({ type: "solarmind/logs/clear" }), Ja = (e, a) => e.connection.sendMessagePromise({ type: "solarmind/logs/verbose", enabled: a }), Ut = {
  "tab.overview": "Overzicht",
  "tab.analytics": "Analytics",
  "tab.settings": "Instellingen",
  "site.pv": "Zonnepanelen",
  "site.grid": "Net",
  "site.import": "Afname",
  "site.export": "Injectie",
  "site.house": "Huis (zonder verbruikers)",
  "site.managed": "Gestuurde verbruikers",
  "site.surplus": "Overschot",
  "site.peak": "Kwartierpiek",
  "site.peak_now": "Dit kwartier",
  "site.peak_projected": "Verwacht",
  "site.peak_limit": "Grens",
  "site.month_peak": "Maandpiek",
  "site.night": "Nachtvenster actief",
  "site.disabled": "Sturing staat uit: SolarMind meet wel, maar schakelt niets.",
  "site.no_grid": "Stel eerst je energiemeter in bij Instellingen.",
  "site.today": "Vandaag",
  "site.self_consumption": "Zelfconsumptie",
  "loads.title": "Verbruikers in volgorde van prioriteit",
  "loads.hint": "Sleep om de volgorde te wijzigen. De bovenste krijgt het overschot eerst.",
  "loads.add": "Verbruiker toevoegen",
  "loads.empty": "Nog geen verbruikers. Voeg je boilers en je laadpaal toe.",
  "load.edit": "Bewerken",
  "load.analytics": "Analytics",
  "load.delete": "Verwijderen",
  "load.delete_confirm": "Klik nogmaals om te verwijderen",
  "load.save": "Opslaan",
  "load.cancel": "Annuleren",
  "load.new": "Nieuwe verbruiker",
  "load.today": "vandaag",
  "load.from_solar": "van zon",
  "mode.solar": "Zon",
  "mode.solar_night": "Zon + nacht",
  "mode.on": "Aan",
  "mode.off": "Uit",
  "mode.solar.desc": "Draait alleen op overschot van je zonnepanelen.",
  "mode.solar_night.desc": "Draait op zon, en vult 's nachts aan van het net als de opbrengst te laag was.",
  "mode.on.desc": "Altijd aan (de piekbewaking kan nog ingrijpen).",
  "mode.off.desc": "SolarMind houdt deze verbruiker uit.",
  "type.switch": "Aan/uit (boiler, stekker)",
  "type.ev": "Laadpaal / auto (regelbaar)",
  "f.section.general": "Algemeen",
  "f.section.device": "Toestel",
  "f.section.timing": "Hysterese en timing",
  "f.section.night": "Nachtaanvulling",
  "f.section.legionella": "Legionella",
  "f.section.ev": "Laden",
  "f.name": "Naam",
  "f.type": "Type",
  "f.mode": "Modus",
  "f.icon": "Icoon (mdi:...)",
  "f.enabled": "Gestuurd door SolarMind",
  "f.nominal_power_w": "Nominaal vermogen",
  "f.power_entity": "Vermogenssensor (optioneel, aanbevolen)",
  "f.switch_entity": "Schakelaar (slimme stekker)",
  "f.temperature_entity": "Temperatuursensor (optioneel)",
  "f.max_temperature": "Stop bij temperatuur (optioneel)",
  "f.start_delay_s": "Startvertraging",
  "f.stop_delay_s": "Stopvertraging",
  "f.min_on_s": "Minimale aan-tijd",
  "f.min_off_s": "Minimale uit-tijd",
  "f.allowed_import_w": "Toegelaten afname tijdens zon",
  "f.start_margin_w": "Extra overschot nodig om te starten",
  "f.peak_shed": "Mag afgeschakeld worden door de piekbewaking",
  "f.night_min_solar_kwh": "Aanvullen als hij overdag minder zon kreeg dan",
  "f.night_target_kwh": "Hoeveel 's nachts aanvullen (0 = tot vol)",
  "f.night_min_temperature": "Of: aanvullen als het water kouder is dan",
  "f.night_skip_forecast_kwh": "Niet aanvullen als de voorspelling voor morgen hoger is dan",
  "f.legionella_enabled": "Legionellacyclus inschakelen",
  "f.legionella_temperature": "Minimumtemperatuur",
  "f.legionella_interval_days": "Minstens elke",
  "f.legionella.hint": "Werkt met een temperatuursensor. Als die temperatuur niet bereikt werd, verwarmt SolarMind 's nachts bij.",
  "f.full_threshold_w": "Als 'vol' beschouwen onder",
  "f.ev_driver": "Aansturing",
  "f.ev_driver.entities": "Via Home Assistant entities",
  "f.ev_driver.tesla_ble_proxy": "Rechtstreeks via Tesla BLE HTTP proxy",
  "f.ev_charge_switch_entity": "Laadschakelaar (switch)",
  "f.ev_current_entity": "Laadstroom (number, A)",
  "f.ev_soc_entity": "Batterijniveau (sensor, %)",
  "f.ev_plugged_entity": "Kabel ingeplugd (binary_sensor, optioneel)",
  "f.ev_proxy_url": "Proxy URL",
  "f.ev_vin": "VIN",
  "f.ev_phases": "Fasen",
  "f.ev_min_current": "Minimum stroom",
  "f.ev_max_current": "Maximum stroom",
  "f.ev_min_soc": "Altijd laden onder",
  "f.ev_min_power_w": "Minimaal laden",
  "f.ev_battery_kwh": "Batterijcapaciteit",
  "f.ev_charge_limit_entity": "Laadlimiet van de auto (%)",
  "eta.full": "100% over {d}",
  "eta.limit": "{soc}% (limiet) om {t}",
  "eta.at_min": "bij minimum",
  "hint.driver_error": "Auto weigert",
  "hint.no_power": "Laadpaal geeft geen stroom",
  "eta.need_capacity": "Laadtijd: vul de batterijcapaciteit in",
  "detail.battery_car": "Voorlopig geschat uit de auto: {kwh}",
  "detail.battery_learned": "Geleerd uit je laadsessies: {kwh}",
  "detail.battery_learning": "Leeg laten: SolarMind leert het uit je laadsessies",
  "detail.learned": "geleerd",
  "card.min_power_off": "Uit",
  "card.min_power_help": "Laadt minstens dit vermogen, aangevuld van het net",
  "f.ev_target_soc": "Nachtladen tot",
  "f.ev_current_step_interval_s": "Stroom max. verhogen elke",
  "s.section.meter": "Energiemeter",
  "s.section.pv": "Zonnepanelen en voorspelling",
  "s.section.peak": "Capaciteitstarief (piekbewaking)",
  "s.section.night": "Nachtvenster",
  "s.section.prices": "Prijzen (voor besparingen)",
  "s.enabled": "Sturing actief",
  "s.grid_mode": "Meting",
  "s.grid_mode.single": "Eén sensor voor netto vermogen",
  "s.grid_mode.split": "Aparte sensoren voor afname en injectie",
  "s.grid_power_entity": "Netvermogen (sensor)",
  "s.grid_sign": "Teken",
  "s.grid_sign.import_positive": "Positief = afname",
  "s.grid_sign.export_positive": "Positief = injectie",
  "s.grid_import_entity": "Afname (sensor)",
  "s.grid_export_entity": "Injectie (sensor)",
  "s.pv_power_entity": "PV-productie (sensor)",
  "s.peak_guard_enabled": "Piekbewaking actief",
  "s.peak_limit_w": "Grens kwartiergemiddelde",
  "s.peak_follow_month_max": "Tot de reeds bereikte maandpiek mag",
  "s.peak_margin_w": "Veiligheidsmarge",
  "s.night_start": "Start",
  "s.night_end": "Einde",
  "s.price_import": "Afnameprijs",
  "s.price_export": "Injectievergoeding",
  "s.voltage": "Netspanning",
  "s.saved": "Opgeslagen",
  "reason.idle": "Inactief",
  "reason.solar": "Draait op zon",
  "reason.no_surplus": "Wacht op overschot",
  "reason.night": "Nachtaanvulling",
  "reason.always_on": "Altijd aan",
  "reason.mode_off": "Uit",
  "reason.peak_guard": "Beperkt door piekbewaking",
  "reason.legionella": "Legionellacyclus",
  "reason.min_soc": "Onder minimum lading",
  "reason.min_power": "Laden op minimumvermogen",
  "reason.target_reached": "Doel bereikt / vol",
  "reason.min_on_time": "Minimale aan-tijd",
  "reason.min_off_time": "Minimale uit-tijd",
  "reason.start_delay": "Start zo dadelijk",
  "reason.stop_delay": "Stopt zo dadelijk",
  "reason.unavailable": "Niet beschikbaar",
  "reason.disabled": "Niet gestuurd",
  "reason.not_connected": "Niet ingeplugd",
  "a.range.today": "Vandaag",
  "a.range.yesterday": "Gisteren",
  "a.range.7d": "7 dagen",
  "a.range.30d": "30 dagen",
  "a.range.month": "Deze maand",
  "a.all": "Hele huis",
  "a.timeline": "Tijdlijn",
  "a.summary": "Samenvatting",
  "a.rhythm": "Dagritme",
  "detail.power_sensor": "Vermogenssensor",
  "detail.temp_sensor": "Temperatuursensor",
  "detail.night_amount": "Hoeveel aanvullen",
  "a.daily": "Per dag",
  "a.sessions": "Laadsessies",
  "a.quarters": "Kwartierpieken",
  "a.energy": "Energie",
  "a.solar": "Zon",
  "a.grid": "Net",
  "a.solar_share": "Aandeel zon",
  "a.runtime": "Looptijd",
  "a.starts": "Starts",
  "a.saving": "Besparing",
  "a.cost": "Kost",
  "a.why": "Waarom aan/uit",
  "a.pv": "PV",
  "a.self_consumption": "Zelfconsumptie",
  "a.self_sufficiency": "Zelfvoorziening",
  "a.import": "Afname",
  "a.export": "Injectie",
  "a.peak": "Hoogste kwartier",
  "a.no_data": "Nog geen gegevens in deze periode.",
  "a.distribution": "Verdeling naar verbruikers",
  "a.start": "Start",
  "a.end": "Einde",
  "a.soc": "Batterij",
  "a.temperature": "Temperatuur",
  "a.ongoing": "bezig",
  "tab.loads": "Verbruikers",
  "nav.back": "Terug",
  "nav.done": "Klaar",
  "nav.reorder": "Volgorde wijzigen",
  "save.saving": "Opslaan…",
  "save.saved": "Opgeslagen",
  "save.error": "Opslaan mislukt",
  "load.add_save": "Toevoegen",
  "hint.peak": "Piekbewaking houdt dit tegen",
  "hint.full": "Boiler is warm (thermostaat)",
  "hint.full_ev": "Auto is vol",
  "hint.night_needed": "Vult vannacht aan",
  "hint.night_not_needed": "Geen nachtaanvulling nodig",
  "hint.charging_at": "Laadt aan",
  "detail.not_set": "Niet ingesteld",
  "detail.device": "Toestel",
  "detail.behaviour": "Gedrag",
  "detail.nominal_help": "Vermogen van het toestel als het aan staat",
  "detail.from_proxy": "Uit de Tesla BLE proxy",
  "detail.current": "Laadstroom",
  "detail.phase": "fase(n)",
  "detail.step": "verhogen elke",
  "detail.min_soc_help": "Daaronder laadt de auto meteen, ook van het net",
  "detail.off": "Uit",
  "detail.on": "Aan",
  "detail.off_short": "uit",
  "detail.start_stop": "Starten en stoppen",
  "detail.start_stop_sub": "Start na {start} overschot, stopt na {stop} tekort",
  "detail.min_times": "Minimale looptijden",
  "detail.allowed_import_help": "Zoveel mag even van het net komen voor hij stopt",
  "detail.peak_shed_help": "Uitschakelen of terugschroeven als de kwartierpiek te hoog dreigt te worden",
  "detail.night_inactive": "Actief in modus Zon + nacht",
  "detail.night_when": "Wanneer aanvullen",
  "detail.night_when_soc": "Als de batterij 's avonds onder {soc}% zit",
  "detail.night_when_temp": "Als het water 's avonds kouder is dan {t} °C",
  "detail.night_when_kwh": "Als hij overdag minder dan {kwh} kWh zon kreeg",
  "detail.until_full": "Tot vol",
  "detail.forecast_skip": "Overslaan bij goede voorspelling",
  "detail.forecast_skip_help": "Niet aanvullen als morgen veel zon voorspeld wordt",
  "detail.legionella_rule": "Temperatuur en interval",
  "detail.days": "dagen",
  "detail.name_icon": "Naam en icoon",
  "detail.last_6h": "laatste 6 u",
  "detail.enabled_help": "Uit: SolarMind laat dit toestel volledig met rust",
  "detail.priority": "Prioriteit",
  "detail.priority_sub": "#{n} van {c}: lager nummer krijgt het overschot eerst",
  "detail.analytics_sub": "Verbruik, aandeel zon en waarom hij aan of uit ging",
  "f.ev_proxy_url.help": "Bijvoorbeeld http://192.168.1.50:8080",
  "f.power_entity.help": "Aanbevolen: dan rekent SolarMind met het echte vermogen",
  "f.icon.help": "Een mdi-icoon, bijvoorbeeld mdi:water-boiler",
  "s.cat.meter": "Energiemeter",
  "s.cat.pv": "Zonnepanelen",
  "s.cat.peak": "Capaciteitstarief",
  "s.cat.night": "Nachtvenster",
  "s.cat.prices": "Prijzen",
  "s.cat.notify": "Meldingen",
  "s.cat.debug": "Debug",
  "s.cat.debug.summary": "Logboek van SolarMind",
  "s.cat.debug.desc": "De laatste 500 logregels van SolarMind zelf. Ze staan in het geheugen, dus na een herstart van Home Assistant begint de lijst leeg.",
  "logs.verbose": "Uitgebreide logging",
  "logs.verbose.help": "Toont ook debugregels (ook in het HA-log). Gaat vanzelf uit bij een herstart.",
  "logs.level.all": "Alles",
  "logs.level.INFO": "Info",
  "logs.level.WARNING": "Waarschuwingen",
  "logs.level.ERROR": "Fouten",
  "logs.search": "Zoeken",
  "logs.refresh": "Vernieuwen",
  "logs.copy": "Kopiëren",
  "logs.copied": "Gekopieerd.",
  "logs.copy_failed": "Kopiëren lukte niet.",
  "logs.clear": "Wissen",
  "logs.auto": "Automatisch vernieuwen",
  "logs.count": "{n} van {t} regels",
  "logs.empty": "Nog geen logregels.",
  "logs.loading": "Laden...",
  "panel.stale": "SolarMind {server} is geïnstalleerd, maar je browser toont nog paneel {panel}.",
  "panel.reload": "Herladen",
  "s.version": "Versie {v}",
  "s.cat.notify.desc": "Pushmeldingen naar je gsm (Home Assistant-app) of een andere notify-dienst.",
  "s.notify_services": "Sturen naar",
  "s.notify_services.help": "Je gsm verschijnt hier zodra de Home Assistant-app erop geïnstalleerd en aangemeld is.",
  "s.notify_peak": "Piekbewaking",
  "s.notify_peak.help": "Als de kwartierpiek dreigt overschreden te worden en toestellen afgeschakeld worden, en als ze weer mogen.",
  "s.notify_ev": "Auto",
  "s.notify_ev.help": "Als de auto een laadopdracht weigert, en als hij klaar is met laden.",
  "s.notify_faults": "Storingen",
  "s.notify_faults.help": "Als een verbruiker of de netmeter langer dan 5 minuten niet bereikbaar is, en als hij terug is.",
  "s.notify.summary": "Naar {n} toestel(len)",
  "s.notify.test": "Testmelding sturen",
  "s.notify.test_sent": "Verstuurd, kijk op je gsm.",
  "form.no_options": "Geen notify-diensten gevonden.",
  "s.cat.general.desc": "Zet de sturing uit om SolarMind enkel te laten meten zonder iets te schakelen.",
  "s.cat.meter.desc": "Het netvermogen is de basis van alles: hieruit berekent SolarMind het overschot. Kies je digitale meter (P1, HomeWizard, ...).",
  "s.cat.pv.desc": "De PV-productie dient voor de grafieken en om te weten hoeveel zon er vandaag al was. De voorspelling stel je in onder Zonnevoorspelling.",
  "s.cat.peak.desc": "Het capaciteitstarief rekent je hoogste kwartiergemiddelde van de maand aan. SolarMind schakelt verbruikers af of verlaagt de laadstroom voor die piek stijgt.",
  "s.cat.night.desc": "In dit venster mogen verbruikers in modus Zon + nacht aanvullen van het net.",
  "s.cat.prices.desc": "Wat een kWh kost en opbrengt. SolarMind boekt elke kWh tegen de prijs van dat moment: kosten, injectie-opbrengst en besparingen in Analytics en als sensoren.",
  "s.enabled.help": "Uit: alleen meten, niets schakelen",
  "s.forecast.help": "Sensor met verwachte kWh",
  "s.peak.help": "Bewaak het kwartiergemiddelde van je afname",
  "s.peak_follow.help": "Een eerder bereikte hogere maandpiek mag opnieuw benut worden",
  "a.from_solar": "Van zon",
  "a.from_grid": "Van net",
  "a.power": "Vermogen",
  "a.rhythm_meta": "gem. per uur, 14 dagen",
  "type.battery": "Thuisbatterij (laadt en levert)",
  "mode.self": "Zelfverbruik",
  "mode.self.desc": "Laadt met overschot en dekt 's avonds en 's nachts je huisverbruik.",
  "mode.bat.solar": "Enkel zon",
  "mode.bat.solar.desc": "Laadt alleen met overschot. Ontlaadt enkel om de kwartierpiek op te vangen.",
  "mode.bat.solar_night": "Zon + nacht",
  "mode.bat.solar_night.desc": "Zoals Zelfverbruik, en laadt 's nachts bij van het net als morgen weinig zon voorspeld wordt.",
  "mode.bat.on": "Laden",
  "mode.bat.on.desc": "Laadt meteen op vol vermogen tot het doel-%, ook van het net (binnen de piekgrens).",
  "mode.bat.off": "Uit",
  "mode.bat.off.desc": "SolarMind stuurt niets: de omvormer regelt de batterij zelf.",
  "reason.self_consumption": "Dekt het huis",
  "reason.reserve": "Reserve bereikt",
  "reason.battery_full": "Batterij vol",
  "f.section.battery": "Batterij",
  "f.bat_soc_entity": "Laadtoestand (SoC)",
  "f.bat_power_entity": "Batterijvermogen",
  "f.bat_power_entity.help": "Gemeten vermogen van de batterij. Nodig om het overschot juist te berekenen.",
  "f.bat_power_sign": "Teken van het vermogen",
  "f.bat_setpoint_entity": "Vermogen-setpoint",
  "f.bat_setpoint_entity.help": "Een number-entity voor het laad/ontlaadvermogen (W of kW). Leeg laten als je aparte laad- en ontlaad-entities hebt.",
  "f.bat_setpoint_sign": "Teken van het setpoint",
  "f.bat_charge_entity": "Laadvermogen",
  "f.bat_discharge_entity": "Ontlaadvermogen",
  "f.bat_mode_entity": "Modus van de omvormer",
  "f.bat_mode_entity.help": "Optioneel: een select die de omvormer in externe sturing zet, en terug naar automatisch als SolarMind loslaat.",
  "f.bat_mode_remote_option": "Optie voor externe sturing",
  "f.bat_mode_auto_option": "Optie voor automatisch",
  "f.bat_capacity_kwh": "Bruikbare capaciteit",
  "f.bat_max_charge_w": "Max. laadvermogen",
  "f.bat_max_discharge_w": "Max. ontlaadvermogen",
  "f.bat_deadband_w": "Dode zone",
  "f.bat_deadband_w.help": "Kleinere wijzigingen worden niet doorgestuurd",
  "f.bat_min_soc": "Reserve (min. %)",
  "f.bat_min_soc.help": "Zelfverbruik stopt hier, bv. als reserve bij stroompanne",
  "f.bat_max_soc": "Max. % met zon",
  "f.bat_target_soc": "Doel-% van het net",
  "f.bat_target_soc.help": "Tot hier laadt hij van het net (modus Laden en nachtladen)",
  "f.bat_discharge_for": "Ontladen voor",
  "f.bat_peak_support": "Piek opvangen",
  "f.bat_peak_min_soc": "Piekreserve tot",
  "f.bat_sign.charge_positive": "Positief = laden",
  "f.bat_sign.discharge_positive": "Positief = ontladen",
  "f.bat_for.house": "Enkel het huis",
  "f.bat_for.house_switch": "Huis + boilers",
  "f.bat_for.all": "Alles (ook de auto)",
  "detail.bat_control": "Sturing",
  "detail.bat_power": "Vermogen",
  "detail.bat_power_sub": "Maximaal laden en ontladen",
  "detail.bat_limits": "Grenzen",
  "detail.bat_limits_sub": "Reserve {min}, met zon tot {max}",
  "detail.bat_for_help": "Gestuurde verbruikers die van het net draaien. Een verbruiker in modus Zon krijgt nooit batterijstroom.",
  "detail.bat_peak_help": "Ontlaadt als de kwartierpiek te hoog dreigt te worden, nog voor verbruikers afgeschakeld worden",
  "detail.bat_peak_min_help": "Voor de piek mag de batterij tot hier leeg, ook onder de reserve",
  "detail.night_when_bat": "Als de batterij 's avonds onder {soc}% zit",
  "hint.bat_night": "Laadt vannacht bij",
  "hint.bat_peak": "Vangt de kwartierpiek op",
  "hint.bat_stored": "opgeslagen",
  "eta.bat_full": "vol om {t}",
  "eta.bat_empty": "reserve om {t}",
  "load.charged_today": "geladen vandaag",
  "load.discharged": "ontladen",
  "a.charged": "Geladen",
  "a.discharged": "Ontladen",
  "a.efficiency": "Rendement",
  "a.cycles": "Volle cycli",
  "s.group.measure": "Meten",
  "s.group.control": "Slim sturen",
  "s.group.info": "Kosten en meldingen",
  "s.group.system": "Systeem",
  "s.cat.forecast": "Zonnevoorspelling",
  "s.cat.forecast.desc": "Met de zon die vandaag nog verwacht wordt (Solcast, Forecast.Solar) kan SolarMind slimmer kiezen wie het overschot krijgt. Met de voorspelling voor morgen slaan verbruikers in Zon + nacht de nachtaanvulling over als morgen zonnig wordt.",
  "s.forecast.summary": "Nog {kwh} vandaag",
  "s.pv_power_entity.help": "Voor de grafieken, en om te weten hoeveel zon er vandaag al was",
  "s.pv_forecast_remaining_entity": "Voorspelling rest van vandaag",
  "s.pv_forecast_remaining_entity.help": "Solcast: Forecast Remaining Today. Forecast.Solar: Estimated energy production - remaining today. Leeg: voorspelling vandaag min wat al opgewekt is.",
  "s.pv_forecast_today_entity": "Voorspelling vandaag",
  "s.pv_forecast_today_entity.help": "Sensor met de verwachte kWh voor vandaag",
  "s.pv_forecast_tomorrow_entity": "Voorspelling morgen",
  "s.pv_forecast_tomorrow_entity.help": "Gebruikt door Zon + nacht om de nachtaanvulling over te slaan",
  "s.forecast_ev_priority": "Auto voor boilers op een zonnige dag",
  "s.forecast_ev_priority.help": "Komt er vandaag nog genoeg zon om de boilers later te vullen, dan krijgt de auto het overschot eerst. Daarna geldt weer je gewone volgorde.",
  "s.forecast_ev_floor_pause": "Minimaal laadvermogen wacht op de zon",
  "s.forecast_ev_floor_pause.help": "In modus Zon vult de auto zijn minimale laadvermogen niet aan van het net zolang er vandaag nog genoeg zon verwacht wordt.",
  "s.forecast_ev_floor_kwh": "Genoeg zon is minstens",
  "s.forecast_ev_floor_kwh.help": "Bruikbare zon die vandaag nog moet komen",
  "s.forecast_factor_pct": "Reken op dit deel van de voorspelling",
  "s.forecast_factor_pct.help": "Voorspellingen zijn vaak wat te optimistisch. 80% is een veilige start.",
  "s.forecast_house_kwh": "Eigen verbruik van het huis",
  "s.forecast_house_kwh.help": "Zon die het huis vandaag zelf nog opgebruikt, die gaat eraf",
  "s.plan.none": "Nog geen voorspelling: kies een sensor hierboven.",
  "s.plan.remaining": "Nog verwacht vandaag:",
  "s.plan.usable": "bruikbaar",
  "s.plan.boilers": "Boilers hebben vandaag nog nodig:",
  "s.plan.ev_first": "Auto krijgt nu voorrang:",
  "s.plan.floor_paused": "Minimaal laadvermogen wacht op de zon:",
  "s.plan.yes": "ja",
  "s.plan.no": "nee",
  "s.cat.general": "Sturing",
  "reason.forecast_wait": "Wacht op voorspelde zon",
  "reason.planned": "Gepland van het net",
  "reason.plan_wait": "Wacht op gepland moment",
  "s.cat.planning": "Voorspellend plannen",
  "s.cat.planning.desc": "Zoals RoomMind voor verwarming: SolarMind voorspelt per kwartier je zon en je huisverbruik, plant de komende uren voor elke verbruiker en plant elke minuut opnieuw. Wat de zon niet zal geven, komt van het net op de momenten met de laagste afname, onder je piekgrens. Elk onderdeel zet je hieronder apart aan of uit. In Analytics zie je de planning.",
  "s.planning.summary": "Aan · {n} met netenergie gepland",
  "s.planning.on": "Aan",
  "s.plan_enabled": "Voorspellend plannen",
  "s.plan_enabled.help": "Hoofdschakelaar. Uit: proefmodus. De planning wordt gemaakt en getoond in Analytics, maar SolarMind stuurt zoals vroeger met de vaste drempels. Zo kan je eerst controleren of de planning klopt.",
  "s.planning.trial": "Proefmodus (stuurt niets)",
  "plan.trial": "Proefmodus: zo zou SolarMind plannen. Er wordt nog niets gestuurd. Zet Voorspellend plannen aan in de instellingen om de planning te laten uitvoeren.",
  "detail.plan_trial": "Proefmodus",
  "detail.plan_would": "Zou nu plannen",
  "s.plan_boiler_night": "Boilers: 's nachts alleen het tekort bijvullen",
  "s.plan_boiler_night.help": "Voor boilers in Zon + nacht. SolarMind kent hun dagelijkse behoefte (geleerd, ingesteld of uit de temperatuur) en vult 's nachts enkel aan wat de zon vandaag niet gaf. Dit vervangt de drempel en de hoeveelheid van de nachtaanvulling.",
  "s.plan_ev": "Auto: nachtladen plannen en vertrektijd halen",
  "s.plan_ev.help": "Een auto in Zon + nacht laadt 's nachts alleen tot het doel-% wat de zon niet geeft, gespreid over de nacht. Met een vertrektijd (in te stellen bij de auto) haalt hij het gekozen % tegen dat uur, ook in modus Zon.",
  "s.plan_battery_night": "Thuisbatterij: 's nachts alleen bijladen wat morgen ontbreekt",
  "s.plan_battery_night.help": "Voor een batterij in Zon + nacht: laadt 's nachts van het net enkel het deel dat de zon van morgen niet zal leveren.",
  "s.plan_peak_spread": "Netenergie spreiden onder de piekgrens",
  "s.plan_peak_spread.help": "Boilers, auto en batterij komen 's nachts niet tegelijk op, en elk kwartier blijft onder je piekgrens. Uit: netenergie start meteen aan vol vermogen.",
  "s.plan_learn_base": "Huisverbruik leren",
  "s.plan_learn_base.help": "Gemiddeld verbruik van je huis per uur, uit de laatste 14 dagen. Uit: een vaste waarde.",
  "s.plan_base_w": "Vast huisverbruik",
  "s.plan_pv_estimate": "Solcast-schatting",
  "s.plan_pv_estimate.pv_estimate": "Gewoon (P50)",
  "s.plan_pv_estimate.pv_estimate10": "Voorzichtig (P10)",
  "s.plan_pv_estimate.help": "Alleen voor Solcast. Zonder detail per halfuur spreidt SolarMind het dagtotaal over de dag.",
  "s.plan_horizon_h": "Vooruit plannen",
  "s.plan_horizon_h.help": "Tussen 6 en 48 uur",
  "f.section.plan": "Planning",
  "f.boiler_volume_l": "Inhoud boiler",
  "f.boiler_volume_l.help": "Met de temperatuur berekent SolarMind hoeveel energie de boiler nog nodig heeft",
  "f.boiler_target_temperature": "Opwarmen tot",
  "f.boiler_target_temperature.help": "Leeg: de stoptemperatuur, anders 60 °C",
  "f.plan_need_kwh": "Dagelijkse behoefte",
  "f.plan_need_kwh.help": "Leeg: SolarMind leert het uit de dagen dat de boiler vol raakte",
  "f.ev_departure_enabled": "Vertrektijd",
  "f.ev_departure_time": "Vertrek om",
  "f.ev_departure_soc": "Geladen tot minstens",
  "f.ev_departure_days": "Op deze dagen",
  "detail.plan_inactive": "Voorspellend plannen staat uit",
  "detail.plan_need": "Dagelijkse behoefte",
  "detail.plan_need_temp": "Berekend uit de temperatuur en de inhoud",
  "detail.plan_need_set": "Zelf ingesteld",
  "detail.plan_need_learned": "Geleerd: {kwh} per dag",
  "detail.plan_need_learning": "Wordt nog geleerd (tot dan de nachtdrempel)",
  "detail.departure_help": "Tegen dat uur minstens het gekozen % geladen: eerst zon, de rest van het net",
  "detail.departure": "Vertrek",
  "detail.every_day": "Elke dag",
  "detail.plan_now": "Nu gepland",
  "detail.plan_now_sub": "Nodig {need}, zon verwacht {sun}",
  "day.0": "ma",
  "day.1": "di",
  "day.2": "wo",
  "day.3": "do",
  "day.4": "vr",
  "day.5": "za",
  "day.6": "zo",
  "plan.title": "Planning",
  "plan.none": "Nog geen planning. Die verschijnt binnen een minuut.",
  "plan.updated": "Gepland om {t}",
  "plan.pv_source.detailed": "zon: voorspelling per halfuur",
  "plan.pv_source.detailed+day": "zon: per halfuur, aangevuld met dagtotaal",
  "plan.pv_source.day": "zon: dagtotaal gespreid over de dag",
  "plan.pv_source.none": "geen zonnevoorspelling ingesteld",
  "plan.row.pv": "Zon",
  "plan.row.house": "Huis",
  "plan.row.import": "Afname",
  "plan.hint": "Wijs een vakje aan (of tik erop) om de kwartieren van dat uur te zien.",
  "plan.from_sun": "van zon",
  "plan.from_grid": "van het net",
  "plan.idle": "uit",
  "plan.need": "Nodig",
  "plan.src.temperature": "(temperatuur)",
  "plan.src.learned": "(geleerd)",
  "plan.src.set": "(ingesteld)",
  "plan.src.night": "(nachtdrempel)",
  "plan.src.default": "(standaard)",
  "plan.src.soc": "",
  "plan.goal.by": "tegen {t}",
  "plan.goal.departure": "tegen vertrek {t}",
  "plan.sun_expected": "zon verwacht",
  "plan.grid_at": "{kwh} van het net, {from}–{to}",
  "plan.no_grid": "geen net nodig",
  "plan.sun_only": "enkel zon",
  "plan.short": "{kwh} haalt de planning niet voor de deadline",
  "plan.over_limit": "Past niet volledig onder de piekgrens",
  "plan.chart": "Vandaag en de komende uren",
  "plan.pv_measured": "Zon gemeten",
  "plan.pv_predicted": "Zon verwacht",
  "plan.house_measured": "Huis gemeten",
  "plan.house_predicted": "Huis verwacht",
  "plan.import_planned": "Afname gepland",
  "plan.legend.sun": "Zon",
  "plan.legend.grid": "Net",
  "plan.legend.night": "Nachtvenster",
  "plan.legend.over": "Boven piekgrens",
  "site.ev_first": "Auto eerst (zonnige dag)",
  "s.cat.counters": "Energietellers",
  "s.cat.counters.desc": "Optioneel: de kWh-tellers van je netmeter en omvormer. Daarmee vult SolarMind na een herstart aan wat er gebeurde terwijl het niet draaide, en kan het een dag herberekenen uit de recorder.",
  "s.grid_import_energy_entity": "Teller afname (kWh)",
  "s.grid_export_energy_entity": "Teller injectie (kWh)",
  "s.pv_energy_entity": "Teller productie (kWh)",
  "s.backfill_enabled": "Gaten na een herstart opvullen",
  "s.backfill_enabled.help": "Vergelijkt de tellers met hun stand bij de laatste meting en boekt het verschil, gespreid over de tijd en tegen de prijs van dat moment.",
  "s.counters.summary": "{n} teller(s)",
  "s.forecast_factor_auto": "Factor leren uit de productie",
  "s.forecast_factor_auto.help": "SolarMind vergelijkt de ochtendvoorspelling met wat de panelen echt produceerden (laatste 14 dagen, vanaf 5 dagen) en gebruikt die verhouding.",
  "s.forecast_factor.learned": "Geleerd: de panelen haalden {pct}% van de voorspelling (over {days} dagen).",
  "s.plan_use_prices": "Goedkoopste kwartieren gebruiken",
  "s.plan_use_prices.help": "Als de prijs per kwartier verschilt (dynamisch contract, dag- en nachttarief) komt netenergie in de goedkoopste kwartieren vóór de deadline, ook buiten het nachtvenster.",
  "s.cat.cheap": "Goedkope stroom",
  "s.cat.cheap.desc": "Bij een dynamisch contract kan de afnameprijs laag of negatief worden. Dan draaien verbruikers in een zonmodus van het net (boilers, auto tot zijn laadlimiet, thuisbatterij tot zijn maximum). De piekbewaking blijft gelden.",
  "s.negative_price_on": "Draaien bij goedkope stroom",
  "s.negative_price_on.help": 'Ook te schakelen met de schakelaar "Draaien bij goedkope prijs".',
  "s.negative_price_threshold": "Als de afnameprijs hieronder zakt",
  "s.negative_price_threshold.help": "0 = alleen bij een negatieve prijs. Het gaat om wat jij betaalt, met alle heffingen.",
  "s.cat.vacation": "Vakantie",
  "s.cat.vacation.desc": "Terwijl je weg bent krijgen boilers alleen zon: geen nachtaanvulling van het net. Legionellabescherming blijft. De nacht voor je terugkomt warmen ze weer gewoon op.",
  "s.vacation_enabled": "Vakantiemodus",
  "s.vacation_enabled.help": 'Ook te schakelen met de schakelaar "Vakantiemodus".',
  "s.vacation_until": "Terug op",
  "s.vacation_until.help": "Leeg = tot je het uitzet. Op die dag schakelt de vakantiemodus zichzelf uit.",
  "s.vacation.active": "Actief",
  "s.vacation.planned": "Aan",
  "s.price_mode": "Prijs",
  "s.price_mode.help": "Vast: één prijs (eventueel dag/nacht). Sensor: uit een andere integratie of helper. Spotprijs: dagmarkt (Nord Pool, ENTSO-e, ...) met de formule van je contract.",
  "s.price_mode.fixed": "Vast",
  "s.price_mode.entity": "Sensor",
  "s.price_mode.spot": "Spotprijs",
  "s.price_import.help": "Alles inbegrepen. Bij Sensor of Spotprijs enkel gebruikt als die niet leesbaar zijn.",
  "s.price_dual": "Dag- en nachttarief",
  "s.price_dual.help": "Een lagere prijs in een venster (en eventueel het hele weekend).",
  "s.price_import_low": "Afnameprijs laag tarief",
  "s.price_export_low": "Injectie laag tarief",
  "s.price_low_start": "Laag tarief vanaf",
  "s.price_low_end": "Laag tarief tot",
  "s.price_low_weekend": "Weekend volledig laag tarief",
  "s.price_import_entity": "Sensor afnameprijs",
  "s.price_import_entity.help": "Per kWh (per MWh of in cent wordt omgerekend). Heeft de sensor ook prijslijsten in zijn attributen, dan plant SolarMind ermee.",
  "s.price_export_entity": "Sensor injectieprijs",
  "s.spot_source": "Bron",
  "s.spot_source.nordpool": "Nord Pool-integratie",
  "s.spot_source.entity": "Prijssensor met attributen",
  "s.spot_nordpool_entry": "Nord Pool",
  "s.spot_nordpool_entry.auto": "De eerste",
  "s.spot_nordpool_entry.none": "Geen Nord Pool-integratie gevonden. Voeg ze toe via Instellingen > Apparaten & diensten.",
  "s.spot_nordpool_area": "Zone",
  "s.spot_nordpool_area.help": "Bijvoorbeeld BE, NL, DE-LU, SE3. Leeg = de eerste zone van de integratie.",
  "s.spot_entity": "Prijssensor",
  "s.spot_entity.help": "Een sensor met prijzen per uur of kwartier in zijn attributen, bijvoorbeeld ENTSO-e of Nordpool (HACS).",
  "s.spot_unit": "Eenheid",
  "s.spot_unit.auto": "Automatisch",
  "s.spot_unit.mwh": "Per MWh",
  "s.spot_unit.kwh": "Per kWh",
  "s.spot_unit.ct_kwh": "Cent per kWh",
  "s.spot_period": "Contract",
  "s.spot_period.help": "Maandgemiddelde: de gemiddelde spotprijs van de maand (variabel contract), voorlopig tijdens de maand en definitief daarna. Per kwartier: dynamisch contract.",
  "s.spot_period.month": "Maandgemiddelde",
  "s.spot_period.quarter": "Per kwartier (dynamisch)",
  "s.spot_import_factor": "Afname: spotprijs ×",
  "s.spot_import_adder": "Afname: + toeslag leverancier",
  "s.spot_vat_pct": "Btw op energie",
  "s.spot_import_fixed": "Afname: + nettarieven en heffingen",
  "s.spot_import_fixed.help": "Per kWh, btw inbegrepen: distributie, transport, accijns, bijdragen.",
  "s.spot_import_weighting": "Afname: gemiddelde",
  "s.spot_import_weighting.flat": "Rekenkundig",
  "s.spot_import_weighting.consumption": "Gewogen naar je verbruik",
  "s.spot_export_factor": "Injectie: spotprijs ×",
  "s.spot_export_adder": "Injectie: − afhouding",
  "s.spot_export_weighting": "Injectie: gemiddelde",
  "s.spot_export_weighting.solar": "Gewogen naar je zonneproductie",
  "s.spot_export_weighting.flat": "Rekenkundig",
  "s.spot_export_floor_zero": "Injectieprijs nooit negatief",
  "s.price.now": "Nu:",
  "s.price.source.fixed": "vaste prijs",
  "s.price.source.entity": "sensor",
  "s.price.source.spot_quarter": "spotprijs van dit kwartier",
  "s.price.source.spot_month": "maandgemiddelde",
  "s.price.source.fallback": "terugval op de vaste prijs",
  "s.price.provisional": "voorlopig",
  "s.price.month_avg": "Deze maand gemiddeld",
  "s.price.spot": "spot",
  "s.price.quarters": "kwartieren",
  "s.price.no_spot": "Nog geen spotprijzen voor deze maand.",
  "s.price.error": "Probleem",
  "s.price.refresh": "Prijzen nu ophalen",
  "s.price.refreshed": "Opgehaald.",
  "s.price.month": "Maand",
  "s.price.reprice": "Herberekenen",
  "s.price.repriced": "{m} herberekend.",
  "s.cat.capacity_cost": "Kost capaciteitstarief",
  "s.cat.capacity_cost.desc": "Om de kost van je maandpiek te tonen, en wat de piekbewaking je bespaarde (een schatting: de piek mét wat ze tegenhield).",
  "s.capacity_price_kw_year": "Prijs per kW per jaar",
  "s.capacity_price_kw_year.help": "Btw inbegrepen. 0 = geen capaciteitstarief.",
  "s.capacity_min_kw": "Minimum aangerekend",
  "s.capacity.this_month": "deze maand",
  "s.cat.savings": "Besparing",
  "s.cat.savings.desc": "Wat de zonnepanelen je opleveren: zelf verbruikt × afnameprijs + injectie × injectieprijs.",
  "s.saving_offset": "Al bespaard vóór SolarMind",
  "s.saving_offset.help": "Bijvoorbeeld sinds de installatie. Telt mee in het totaal en de terugverdientijd.",
  "s.install_cost": "Kostprijs installatie",
  "s.install_cost.help": "Na premies. 0 = geen terugverdientijd tonen.",
  "s.install_date": "Datum installatie",
  "s.savings.total": "totaal",
  "s.notify_pv": "Zonnepanelen",
  "s.notify_pv.help": "Als de productiesensor 30 minuten zwijgt terwijl de zon op is, en als een dag veel minder opbrengt dan voorspeld.",
  "s.cat.data": "Gegevens",
  "s.cat.data.desc": "Je geschiedenis exporteren, of een dag herstellen.",
  "s.cat.data.summary": "Export, dag herberekenen",
  "s.data.export": "Exporteren",
  "s.data.export.desc": "Dagtotalen als CSV: energie, kosten, opbrengst, besparing en per verbruiker.",
  "s.data.export.button": "CSV downloaden",
  "s.data.exported": "Gedownload.",
  "s.data.day": "Een dag",
  "s.data.day.desc": "Herberekenen: de huistotalen van die dag opnieuw uit de statistieken van de recorder (tellers als ze ingesteld zijn, anders het gemiddelde vermogen). Wissen: alle gegevens van die dag weg.",
  "s.data.recompute": "Herberekenen",
  "s.data.recomputed": "Herberekend: {pv} kWh productie, {imp} kWh afname, {exp} kWh injectie.",
  "s.data.clear": "Wissen",
  "s.data.clear_confirm": "Klik nogmaals om deze dag te wissen.",
  "s.data.clear_sure": "Zeker wissen",
  "s.data.cleared": "Gewist.",
  "s.data.nothing": "Er was niets voor die dag.",
  "s.data.backfill": "Laatste herstart",
  "s.data.backfill.filled": "het gat is opgevuld uit de energietellers",
  "s.data.backfill.nothing": "er was geen gat",
  "s.data.backfill.no_counters": "de energietellers waren niet leesbaar",
  "a.money.estimated": "Een deel is geschat tegen de vaste prijs (dagen van voor versie 0.3).",
  "a.money.provisional": "Voorlopig: het maandgemiddelde van de spotprijs ligt pas vast na de maand.",
  "a.solar_saving": "Zonbesparing",
  "a.import_cost": "Afnamekost",
  "a.export_income": "Injectie",
  "a.net_cost": "Netto",
  "a.savings": "Besparing door de zon",
  "a.savings.month": "Deze maand",
  "a.savings.year": "Dit jaar",
  "a.savings.total": "Totaal",
  "a.savings.peak": "Piekbewaking (schatting)",
  "a.savings.offset": "Inclusief {eur} van vóór SolarMind.",
  "a.payback.done": "Terugverdiend.",
  "a.payback.progress": "{pct}% van {cost} terugverdiend.",
  "a.payback.rate": "Aan {eur} per jaar (laatste 12 maanden).",
  "a.payback.eta": "Terugverdiend rond {date}.",
  "a.periods": "Per periode",
  "a.periods.months": "Maanden",
  "a.periods.years": "Jaren",
  "a.csv": "CSV",
  "a.year": "Jaar",
  "a.month": "Maand",
  "a.capacity": "Capaciteit",
  "a.money.provisional_short": "voorlopig",
  "a.money.estimated_short": "geschat",
  "a.sim": "Tarief vergelijken",
  "a.sim.desc": "Wat had je verbruik van deze periode (hoogstens de laatste 14 dagen) gekost met een ander tarief? Dezelfde energie, enkel een andere prijs; hoe SolarMind anders gestuurd zou hebben zit er niet in.",
  "a.sim.fixed_import": "Vaste afnameprijs",
  "a.sim.fixed_export": "Vaste injectieprijs",
  "a.sim.run": "Vergelijken",
  "a.sim.tariff": "Tarief",
  "a.sim.current": "Je huidige instellingen",
  "a.sim.fixed": "Vast",
  "a.sim.dynamic": "Dynamisch (per kwartier)",
  "a.sim.monthly": "Maandgemiddelde",
  "a.sim.energy": "{imp} kWh afname en {exp} kWh injectie van {from} tot {to}.",
  "a.sim.missing": "Voor sommige minuten ontbrak een spotprijs: die tellen niet mee.",
  "reason.cheap_price": "Goedkope stroom",
  "reason.vacation": "Vakantie",
  "site.price": "Prijs nu",
  "site.saved_today": "Vandaag bespaard",
  "site.cheap": "Goedkope stroom: verbruikers draaien",
  "site.vacation": "Vakantiemodus",
  "a.sim.no_spot": "Dynamisch en maandgemiddelde vergelijken kan zodra er spotprijzen zijn (Nord Pool-integratie of een prijssensor).",
  "a.sim.no_formula": "Vul de spotformule van een contract in bij Instellingen → Prijzen (nettarieven, btw, ...) om dynamisch en maandgemiddelde te vergelijken.",
  "f.ev_on_current": "Laadstroom bij Aan",
  "f.ev_on_current.help": "In modus Aan laadt de auto met deze stroom (de piekbewaking kan hem nog verlagen). Leeg = maximum.",
  "card.on_current_help": "In modus Aan laadt de auto met deze stroom, binnen de piekgrens"
}, Xa = {
  "s.cat.notify": "Notifications",
  "s.cat.debug": "Debug",
  "s.cat.debug.summary": "SolarMind log",
  "s.cat.debug.desc": "The last 500 log lines from SolarMind itself. They are kept in memory, so the list starts empty after a Home Assistant restart.",
  "logs.verbose": "Verbose logging",
  "logs.verbose.help": "Also shows debug lines (in the HA log too). Turns off by itself on restart.",
  "logs.level.all": "All",
  "logs.level.INFO": "Info",
  "logs.level.WARNING": "Warnings",
  "logs.level.ERROR": "Errors",
  "logs.search": "Search",
  "logs.refresh": "Refresh",
  "logs.copy": "Copy",
  "logs.copied": "Copied.",
  "logs.copy_failed": "Copy failed.",
  "logs.clear": "Clear",
  "logs.auto": "Auto refresh",
  "logs.count": "{n} of {t} lines",
  "logs.empty": "No log lines yet.",
  "logs.loading": "Loading...",
  "panel.stale": "SolarMind {server} is installed, but your browser still shows panel {panel}.",
  "panel.reload": "Reload",
  "s.version": "Version {v}",
  "s.cat.notify.desc": "Push notifications to your phone (Home Assistant app) or another notify service.",
  "s.notify_services": "Send to",
  "s.notify_services.help": "Your phone shows up here once the Home Assistant app is installed and signed in.",
  "s.notify_peak": "Peak guard",
  "s.notify_peak.help": "When the quarter-hour peak is about to be exceeded and devices are switched off, and when they may run again.",
  "s.notify_ev": "Car",
  "s.notify_ev.help": "When the car refuses a charging command, and when it has finished charging.",
  "s.notify_faults": "Problems",
  "s.notify_faults.help": "When a load or the grid meter is unreachable for more than 5 minutes, and when it is back.",
  "s.notify.summary": "To {n} device(s)",
  "s.notify.test": "Send test notification",
  "s.notify.test_sent": "Sent, check your phone.",
  "form.no_options": "No notify services found.",
  "f.ev_battery_kwh": "Battery capacity",
  "f.ev_charge_limit_entity": "Car charge limit (%)",
  "eta.full": "100% in {d}",
  "eta.limit": "{soc}% (limit) at {t}",
  "eta.at_min": "at minimum",
  "hint.driver_error": "Car refused",
  "hint.no_power": "Charger delivers no power",
  "eta.need_capacity": "Charge time: set the battery capacity",
  "detail.battery_car": "Estimated from the car for now: {kwh}",
  "detail.battery_learned": "Learned from your charging sessions: {kwh}",
  "detail.battery_learning": "Leave empty: SolarMind learns it from your sessions",
  "detail.learned": "learned",
  "f.ev_min_power_w": "Minimum charge",
  "card.min_power_off": "Off",
  "card.min_power_help": "Always charges at least this, topped up from the grid",
  "reason.min_power": "Charging at minimum power",
  "tab.overview": "Overview",
  "tab.analytics": "Analytics",
  "tab.settings": "Settings",
  "site.pv": "Solar",
  "site.grid": "Grid",
  "site.import": "Import",
  "site.export": "Export",
  "site.house": "House (without loads)",
  "site.managed": "Managed loads",
  "site.surplus": "Surplus",
  "site.peak": "Quarter-hour peak",
  "site.peak_now": "This quarter",
  "site.peak_projected": "Projected",
  "site.peak_limit": "Limit",
  "site.month_peak": "Month peak",
  "site.night": "Night window active",
  "site.disabled": "Control is off: SolarMind measures but switches nothing.",
  "site.no_grid": "Set up your energy meter in Settings first.",
  "site.today": "Today",
  "site.self_consumption": "Self-consumption",
  "loads.title": "Loads in priority order",
  "loads.hint": "Drag to reorder. The top one gets the surplus first.",
  "loads.add": "Add load",
  "loads.empty": "No loads yet. Add your boilers and EV charger.",
  "load.edit": "Edit",
  "load.analytics": "Analytics",
  "load.delete": "Delete",
  "load.delete_confirm": "Click again to delete",
  "load.save": "Save",
  "load.cancel": "Cancel",
  "load.new": "New load",
  "load.today": "today",
  "load.from_solar": "from solar",
  "mode.solar_night": "Solar + night",
  "mode.off": "Off",
  "mode.solar.desc": "Runs only on solar surplus.",
  "mode.solar_night.desc": "Runs on solar and tops up from the grid at night when the yield was low.",
  "mode.on.desc": "Always on (the peak guard may still step in).",
  "mode.off.desc": "SolarMind keeps this load off.",
  "type.switch": "On/off (boiler, plug)",
  "type.ev": "EV charger (adjustable)",
  "s.saved": "Saved",
  "a.no_data": "No data in this period yet.",
  "tab.loads": "Loads",
  "nav.back": "Back",
  "nav.done": "Done",
  "nav.reorder": "Reorder",
  "save.saving": "Saving…",
  "save.saved": "Saved",
  "save.error": "Saving failed",
  "load.add_save": "Add",
  "mode.solar": "Solar",
  "mode.on": "On",
  "type.battery": "Home battery (charges and delivers)",
  "mode.self": "Self consumption",
  "mode.self.desc": "Charges on surplus and covers the house in the evening and at night.",
  "mode.bat.solar": "Solar only",
  "mode.bat.solar.desc": "Charges only on surplus. Discharges only to catch the quarter peak.",
  "mode.bat.solar_night": "Solar + night",
  "mode.bat.solar_night.desc": "Like self consumption, and tops up from the grid at night when little sun is forecast.",
  "mode.bat.on": "Charge",
  "mode.bat.on.desc": "Charges at full power up to the target %, also from the grid (within the peak limit).",
  "mode.bat.off": "Off",
  "mode.bat.off.desc": "SolarMind sends nothing: the inverter controls the battery itself.",
  "reason.self_consumption": "Covering the house",
  "reason.reserve": "At reserve",
  "reason.battery_full": "Battery full",
  "f.section.battery": "Battery",
  "f.bat_soc_entity": "State of charge (SoC)",
  "f.bat_power_entity": "Battery power",
  "f.bat_power_entity.help": "Measured battery power. Needed to compute the surplus correctly.",
  "f.bat_power_sign": "Power sign",
  "f.bat_setpoint_entity": "Power setpoint",
  "f.bat_setpoint_entity.help": "A number entity for the charge/discharge power (W or kW). Leave empty if you have separate charge and discharge entities.",
  "f.bat_setpoint_sign": "Setpoint sign",
  "f.bat_charge_entity": "Charge power",
  "f.bat_discharge_entity": "Discharge power",
  "f.bat_mode_entity": "Inverter mode",
  "f.bat_mode_entity.help": "Optional: a select that puts the inverter in remote control, and back to automatic when SolarMind lets go.",
  "f.bat_mode_remote_option": "Option for remote control",
  "f.bat_mode_auto_option": "Option for automatic",
  "f.bat_capacity_kwh": "Usable capacity",
  "f.bat_max_charge_w": "Max. charge power",
  "f.bat_max_discharge_w": "Max. discharge power",
  "f.bat_deadband_w": "Dead band",
  "f.bat_deadband_w.help": "Smaller changes are not sent",
  "f.bat_min_soc": "Reserve (min. %)",
  "f.bat_min_soc.help": "Self consumption stops here, e.g. as a reserve for power cuts",
  "f.bat_max_soc": "Max. % on solar",
  "f.bat_target_soc": "Target % from the grid",
  "f.bat_target_soc.help": "Grid charging stops here (Charge mode and night top-up)",
  "f.bat_discharge_for": "Discharge for",
  "f.bat_peak_support": "Catch peaks",
  "f.bat_peak_min_soc": "Peak reserve down to",
  "f.bat_sign.charge_positive": "Positive = charging",
  "f.bat_sign.discharge_positive": "Positive = discharging",
  "f.bat_for.house": "Only the house",
  "f.bat_for.house_switch": "House + boilers",
  "f.bat_for.all": "Everything (also the car)",
  "detail.bat_control": "Control",
  "detail.bat_power": "Power",
  "detail.bat_power_sub": "Maximum charge and discharge",
  "detail.bat_limits": "Limits",
  "detail.bat_limits_sub": "Reserve {min}, solar up to {max}",
  "detail.bat_for_help": "Managed loads running from the grid. A load in Solar mode never gets battery power.",
  "detail.bat_peak_help": "Discharges when the quarter peak threatens to rise, before loads are switched off",
  "detail.bat_peak_min_help": "For peaks the battery may go down to here, also below the reserve",
  "detail.night_when_bat": "When the battery is below {soc}% in the evening",
  "hint.bat_night": "Tops up tonight",
  "hint.bat_peak": "Catching the quarter peak",
  "hint.bat_stored": "stored",
  "eta.bat_full": "full at {t}",
  "eta.bat_empty": "reserve at {t}",
  "load.charged_today": "charged today",
  "load.discharged": "discharged",
  "a.charged": "Charged",
  "a.discharged": "Discharged",
  "a.efficiency": "Efficiency",
  "a.cycles": "Full cycles",
  "s.group.measure": "Measuring",
  "s.group.control": "Smart control",
  "s.group.info": "Costs and notifications",
  "s.group.system": "System",
  "s.cat.forecast": "Solar forecast",
  "s.cat.forecast.desc": "With the sun still expected today (Solcast, Forecast.Solar) SolarMind can choose better who gets the surplus. With tomorrow's forecast, loads in Solar + night skip the night top-up when tomorrow will be sunny.",
  "s.forecast.summary": "{kwh} still to come today",
  "s.pv_power_entity.help": "For the charts, and to know how much sun there was today",
  "s.pv_forecast_remaining_entity": "Forecast remaining today",
  "s.pv_forecast_remaining_entity.help": "Solcast: Forecast Remaining Today. Forecast.Solar: Estimated energy production - remaining today. Empty: forecast today minus what was produced.",
  "s.pv_forecast_today_entity": "Forecast today",
  "s.pv_forecast_today_entity.help": "Sensor with the expected kWh for today",
  "s.pv_forecast_tomorrow_entity": "Forecast tomorrow",
  "s.pv_forecast_tomorrow_entity.help": "Used by Solar + night to skip the night top-up",
  "s.forecast_ev_priority": "Car before boilers on a sunny day",
  "s.forecast_ev_priority.help": "When enough sun is still coming today to fill the boilers later, the car gets the surplus first. After that your normal order applies again.",
  "s.forecast_ev_floor_pause": "Minimum charging power waits for the sun",
  "s.forecast_ev_floor_pause.help": "In Solar mode the car does not top up its minimum power from the grid while enough sun is still expected today.",
  "s.forecast_ev_floor_kwh": "Enough sun is at least",
  "s.forecast_ev_floor_kwh.help": "Usable sun still to come today",
  "s.forecast_factor_pct": "Count on this share of the forecast",
  "s.forecast_factor_pct.help": "Forecasts tend to be a bit optimistic. 80% is a safe start.",
  "s.forecast_house_kwh": "The house's own use",
  "s.forecast_house_kwh.help": "Sun the house itself still uses today, subtracted first",
  "s.plan.none": "No forecast yet: choose a sensor above.",
  "s.plan.remaining": "Still expected today:",
  "s.plan.usable": "usable",
  "s.plan.boilers": "Boilers still need today:",
  "s.plan.ev_first": "Car has priority now:",
  "s.plan.floor_paused": "Minimum charging power waits for the sun:",
  "s.plan.yes": "yes",
  "s.plan.no": "no",
  "s.cat.general": "Control",
  "reason.forecast_wait": "Waiting for forecast sun",
  "reason.planned": "Planned from the grid",
  "reason.plan_wait": "Waiting for its planned time",
  "s.cat.planning": "Predictive planning",
  "s.cat.planning.desc": "Like RoomMind does for heating: SolarMind predicts your sun and house load per quarter hour, plans the coming hours for every load and plans again every minute. What the sun will not give comes from the grid when the import is lowest, under your peak limit. Each part can be switched on or off below. Analytics shows the plan.",
  "s.planning.summary": "On · grid energy planned for {n}",
  "s.planning.on": "On",
  "s.plan_enabled": "Predictive planning",
  "s.plan_enabled.help": "Main switch. Off: trial mode. The plan is made and shown in Analytics, but SolarMind steers as before with the fixed thresholds. That way you can check the plan first.",
  "s.planning.trial": "Trial mode (steers nothing)",
  "plan.trial": "Trial mode: this is how SolarMind would plan. Nothing is steered yet. Switch on Predictive planning in the settings to carry out the plan.",
  "detail.plan_trial": "Trial mode",
  "detail.plan_would": "Would plan now",
  "s.plan_boiler_night": "Boilers: at night only top up the shortfall",
  "s.plan_boiler_night.help": "For boilers in Solar + night. SolarMind knows their daily need (learned, set or from the temperature) and at night only adds what the sun did not give today. This replaces the threshold and amount of the night top-up.",
  "s.plan_ev": "Car: plan night charging and meet the departure time",
  "s.plan_ev.help": "A car in Solar + night only charges at night what the sun will not give, up to the target %, spread over the night. With a departure time (set on the car) it reaches the chosen % by then, also in Solar mode.",
  "s.plan_battery_night": "Home battery: at night only charge what tomorrow lacks",
  "s.plan_battery_night.help": "For a battery in Solar + night: charges from the grid at night only the part tomorrow's sun will not deliver.",
  "s.plan_peak_spread": "Spread grid energy under the peak limit",
  "s.plan_peak_spread.help": "Boilers, car and battery do not start together at night, and every quarter stays under your peak limit. Off: grid energy starts right away at full power.",
  "s.plan_learn_base": "Learn the house load",
  "s.plan_learn_base.help": "Average load of your house per hour, from the last 14 days. Off: a fixed value.",
  "s.plan_base_w": "Fixed house load",
  "s.plan_pv_estimate": "Solcast estimate",
  "s.plan_pv_estimate.pv_estimate": "Normal (P50)",
  "s.plan_pv_estimate.pv_estimate10": "Cautious (P10)",
  "s.plan_pv_estimate.help": "Solcast only. Without detail per half hour SolarMind spreads the day total over the day.",
  "s.plan_horizon_h": "Plan ahead",
  "s.plan_horizon_h.help": "Between 6 and 48 hours",
  "f.section.plan": "Planning",
  "f.boiler_volume_l": "Boiler volume",
  "f.boiler_volume_l.help": "With the temperature SolarMind works out how much energy the boiler still needs",
  "f.boiler_target_temperature": "Heat up to",
  "f.boiler_target_temperature.help": "Empty: the stop temperature, else 60 °C",
  "f.plan_need_kwh": "Daily need",
  "f.plan_need_kwh.help": "Empty: SolarMind learns it from the days the boiler got full",
  "f.ev_departure_enabled": "Departure time",
  "f.ev_departure_time": "Leave at",
  "f.ev_departure_soc": "Charged to at least",
  "f.ev_departure_days": "On these days",
  "detail.plan_inactive": "Predictive planning is off",
  "detail.plan_need": "Daily need",
  "detail.plan_need_temp": "From the temperature and the volume",
  "detail.plan_need_set": "Set by you",
  "detail.plan_need_learned": "Learned: {kwh} per day",
  "detail.plan_need_learning": "Still learning (night threshold until then)",
  "detail.departure_help": "At least the chosen % by then: sun first, the rest from the grid",
  "detail.departure": "Departure",
  "detail.every_day": "Every day",
  "detail.plan_now": "Planned now",
  "detail.plan_now_sub": "Needs {need}, sun expected {sun}",
  "day.0": "Mon",
  "day.1": "Tue",
  "day.2": "Wed",
  "day.3": "Thu",
  "day.4": "Fri",
  "day.5": "Sat",
  "day.6": "Sun",
  "plan.title": "Plan",
  "plan.none": "No plan yet. It appears within a minute.",
  "plan.updated": "Planned at {t}",
  "plan.pv_source.detailed": "sun: forecast per half hour",
  "plan.pv_source.detailed+day": "sun: per half hour, completed with the day total",
  "plan.pv_source.day": "sun: day total spread over the day",
  "plan.pv_source.none": "no solar forecast set",
  "plan.row.pv": "Sun",
  "plan.row.house": "House",
  "plan.row.import": "Import",
  "plan.hint": "Point at (or tap) a cell to see the quarters of that hour.",
  "plan.from_sun": "from sun",
  "plan.from_grid": "from the grid",
  "plan.idle": "off",
  "plan.need": "Needs",
  "plan.src.temperature": "(temperature)",
  "plan.src.learned": "(learned)",
  "plan.src.set": "(set)",
  "plan.src.night": "(night threshold)",
  "plan.src.default": "(default)",
  "plan.src.soc": "",
  "plan.goal.by": "by {t}",
  "plan.goal.departure": "by departure {t}",
  "plan.sun_expected": "sun expected",
  "plan.grid_at": "{kwh} from the grid, {from}–{to}",
  "plan.no_grid": "no grid needed",
  "plan.sun_only": "sun only",
  "plan.short": "{kwh} does not fit before the deadline",
  "plan.over_limit": "Does not fully fit under the peak limit",
  "plan.chart": "Today and the coming hours",
  "plan.pv_measured": "Sun measured",
  "plan.pv_predicted": "Sun expected",
  "plan.house_measured": "House measured",
  "plan.house_predicted": "House expected",
  "plan.import_planned": "Import planned",
  "plan.legend.sun": "Sun",
  "plan.legend.grid": "Grid",
  "plan.legend.night": "Night window",
  "plan.legend.over": "Over peak limit",
  "site.ev_first": "Car first (sunny day)",
  "s.cat.counters": "Energy counters",
  "s.cat.counters.desc": "Optional: the kWh counters of your grid meter and inverter. With them SolarMind fills in what happened while it was not running after a restart, and can recompute a day from the recorder.",
  "s.grid_import_energy_entity": "Import counter (kWh)",
  "s.grid_export_energy_entity": "Export counter (kWh)",
  "s.pv_energy_entity": "Production counter (kWh)",
  "s.backfill_enabled": "Fill gaps after a restart",
  "s.backfill_enabled.help": "Compares the counters with their reading at the last measurement and books the difference, spread over the time and at the price of that moment.",
  "s.counters.summary": "{n} counter(s)",
  "s.forecast_factor_auto": "Learn the factor from production",
  "s.forecast_factor_auto.help": "SolarMind compares the morning forecast with what the panels really produced (last 14 days, from 5 days on) and uses that ratio.",
  "s.forecast_factor.learned": "Learned: the panels made {pct}% of the forecast (over {days} days).",
  "s.plan_use_prices": "Use the cheapest quarters",
  "s.plan_use_prices.help": "When the price differs per quarter (dynamic contract, day and night tariff) grid energy goes into the cheapest quarters before the deadline, also outside the night window.",
  "s.cat.cheap": "Cheap power",
  "s.cat.cheap.desc": "With a dynamic contract the import price can get low or negative. Then loads in a sun mode run on the grid (boilers, the car up to its charge limit, the home battery up to its maximum). The peak guard still applies.",
  "s.negative_price_on": "Run on cheap power",
  "s.negative_price_on.help": 'Also with the "Run on cheap prices" switch.',
  "s.negative_price_threshold": "When the import price drops below",
  "s.negative_price_threshold.help": "0 = only at a negative price. It is what you pay, all levies included.",
  "s.cat.vacation": "Vacation",
  "s.cat.vacation.desc": "While you are away boilers only get sun: no night top-up from the grid. Legionella protection stays. The night before you return they heat up as usual.",
  "s.vacation_enabled": "Vacation mode",
  "s.vacation_enabled.help": 'Also with the "Vacation mode" switch.',
  "s.vacation_until": "Back on",
  "s.vacation_until.help": "Empty = until you switch it off. On that day vacation mode switches itself off.",
  "s.vacation.active": "Active",
  "s.vacation.planned": "On",
  "s.cat.prices.desc": "What a kWh costs and earns. SolarMind books every kWh at the price of that moment: costs, export income and savings in Analytics and as sensors.",
  "s.price_mode": "Price",
  "s.price_mode.help": "Fixed: one price (day/night if you like). Sensor: from another integration or helper. Spot price: day-ahead market (Nord Pool, ENTSO-e, ...) with your contract's formula.",
  "s.price_mode.fixed": "Fixed",
  "s.price_mode.entity": "Sensor",
  "s.price_mode.spot": "Spot price",
  "s.price_import": "Import price",
  "s.price_import.help": "Everything included. With Sensor or Spot price only used when those cannot be read.",
  "s.price_export": "Export price",
  "s.price_dual": "Day and night tariff",
  "s.price_dual.help": "A lower price in a window (and all weekend if you like).",
  "s.price_import_low": "Import price, low tariff",
  "s.price_export_low": "Export price, low tariff",
  "s.price_low_start": "Low tariff from",
  "s.price_low_end": "Low tariff until",
  "s.price_low_weekend": "Low tariff all weekend",
  "s.price_import_entity": "Import price sensor",
  "s.price_import_entity.help": "Per kWh (per MWh or in cents is converted). If the sensor also lists prices in its attributes, SolarMind plans with them.",
  "s.price_export_entity": "Export price sensor",
  "s.spot_source": "Source",
  "s.spot_source.nordpool": "Nord Pool integration",
  "s.spot_source.entity": "Price sensor with attributes",
  "s.spot_nordpool_entry": "Nord Pool",
  "s.spot_nordpool_entry.auto": "The first one",
  "s.spot_nordpool_entry.none": "No Nord Pool integration found. Add it under Settings > Devices & services.",
  "s.spot_nordpool_area": "Area",
  "s.spot_nordpool_area.help": "For example BE, NL, DE-LU, SE3. Empty = the integration's first area.",
  "s.spot_entity": "Price sensor",
  "s.spot_entity.help": "A sensor with hourly or quarter prices in its attributes, for example ENTSO-e or Nordpool (HACS).",
  "s.spot_unit": "Unit",
  "s.spot_unit.auto": "Automatic",
  "s.spot_unit.mwh": "Per MWh",
  "s.spot_unit.kwh": "Per kWh",
  "s.spot_unit.ct_kwh": "Cents per kWh",
  "s.spot_period": "Contract",
  "s.spot_period.help": "Monthly average: the month's average spot price (variable contract), provisional during the month and final afterwards. Per quarter: dynamic contract.",
  "s.spot_period.month": "Monthly average",
  "s.spot_period.quarter": "Per quarter (dynamic)",
  "s.spot_import_factor": "Import: spot price ×",
  "s.spot_import_adder": "Import: + supplier mark-up",
  "s.spot_vat_pct": "VAT on energy",
  "s.spot_import_fixed": "Import: + grid fees and levies",
  "s.spot_import_fixed.help": "Per kWh, VAT included: distribution, transmission, excise, contributions.",
  "s.spot_import_weighting": "Import: average",
  "s.spot_import_weighting.flat": "Arithmetic",
  "s.spot_import_weighting.consumption": "Weighted by your consumption",
  "s.spot_export_factor": "Export: spot price ×",
  "s.spot_export_adder": "Export: − deduction",
  "s.spot_export_weighting": "Export: average",
  "s.spot_export_weighting.solar": "Weighted by your solar production",
  "s.spot_export_weighting.flat": "Arithmetic",
  "s.spot_export_floor_zero": "Export price never negative",
  "s.price.now": "Now:",
  "s.price.source.fixed": "fixed price",
  "s.price.source.entity": "sensor",
  "s.price.source.spot_quarter": "spot price of this quarter",
  "s.price.source.spot_month": "monthly average",
  "s.price.source.fallback": "falling back to the fixed price",
  "s.price.provisional": "provisional",
  "s.price.month_avg": "This month on average",
  "s.price.spot": "spot",
  "s.price.quarters": "quarters",
  "s.price.no_spot": "No spot prices for this month yet.",
  "s.price.error": "Problem",
  "s.price.refresh": "Fetch prices now",
  "s.price.refreshed": "Fetched.",
  "s.price.month": "Month",
  "s.price.reprice": "Recompute",
  "s.price.repriced": "{m} recomputed.",
  "s.cat.capacity_cost": "Capacity tariff cost",
  "s.cat.capacity_cost.desc": "To show the cost of your monthly peak, and what the peak guard saved you (an estimate: the peak including what it held back).",
  "s.capacity_price_kw_year": "Price per kW per year",
  "s.capacity_price_kw_year.help": "VAT included. 0 = no capacity tariff.",
  "s.capacity_min_kw": "Minimum billed",
  "s.capacity.this_month": "this month",
  "s.cat.savings": "Savings",
  "s.cat.savings.desc": "What the solar panels bring you: self-consumed × import price + export × export price.",
  "s.saving_offset": "Saved before SolarMind",
  "s.saving_offset.help": "For example since the installation. Counts in the total and the payback.",
  "s.install_cost": "Installation cost",
  "s.install_cost.help": "After subsidies. 0 = no payback shown.",
  "s.install_date": "Installation date",
  "s.savings.total": "total",
  "s.notify_pv": "Solar panels",
  "s.notify_pv.help": "When the production sensor is silent for 30 minutes while the sun is up, and when a day yields far less than forecast.",
  "s.cat.data": "Data",
  "s.cat.data.desc": "Export your history, or repair a day.",
  "s.cat.data.summary": "Export, recompute a day",
  "s.data.export": "Export",
  "s.data.export.desc": "Daily totals as CSV: energy, cost, income, savings and per load.",
  "s.data.export.button": "Download CSV",
  "s.data.exported": "Downloaded.",
  "s.data.day": "One day",
  "s.data.day.desc": "Recompute: the house totals of that day again from the recorder's statistics (counters when set, else the mean power). Clear: all data of that day gone.",
  "s.data.recompute": "Recompute",
  "s.data.recomputed": "Recomputed: {pv} kWh production, {imp} kWh import, {exp} kWh export.",
  "s.data.clear": "Clear",
  "s.data.clear_confirm": "Click again to clear this day.",
  "s.data.clear_sure": "Clear for sure",
  "s.data.cleared": "Cleared.",
  "s.data.nothing": "There was nothing for that day.",
  "s.data.backfill": "Last restart",
  "s.data.backfill.filled": "the gap was filled from the energy counters",
  "s.data.backfill.nothing": "there was no gap",
  "s.data.backfill.no_counters": "the energy counters could not be read",
  "a.money.estimated": "Part of it is estimated at the fixed price (days from before version 0.3).",
  "a.money.provisional": "Provisional: the spot price's monthly average is only final after the month.",
  "a.solar_saving": "Solar saving",
  "a.import_cost": "Import cost",
  "a.export_income": "Export",
  "a.net_cost": "Net",
  "a.savings": "Savings from the sun",
  "a.savings.month": "This month",
  "a.savings.year": "This year",
  "a.savings.total": "Total",
  "a.savings.peak": "Peak guard (estimate)",
  "a.savings.offset": "Including {eur} from before SolarMind.",
  "a.payback.done": "Paid back.",
  "a.payback.progress": "{pct}% of {cost} paid back.",
  "a.payback.rate": "At {eur} per year (last 12 months).",
  "a.payback.eta": "Paid back around {date}.",
  "a.periods": "Per period",
  "a.periods.months": "Months",
  "a.periods.years": "Years",
  "a.csv": "CSV",
  "a.year": "Year",
  "a.month": "Month",
  "a.capacity": "Capacity",
  "a.money.provisional_short": "provisional",
  "a.money.estimated_short": "estimated",
  "a.sim": "Compare tariffs",
  "a.sim.desc": "What would this period's energy (the last 14 days at most) have cost with another tariff? The same energy, only another price; how SolarMind would have steered differently is not included.",
  "a.sim.fixed_import": "Fixed import price",
  "a.sim.fixed_export": "Fixed export price",
  "a.sim.run": "Compare",
  "a.sim.tariff": "Tariff",
  "a.sim.current": "Your present settings",
  "a.sim.fixed": "Fixed",
  "a.sim.dynamic": "Dynamic (per quarter)",
  "a.sim.monthly": "Monthly average",
  "a.sim.energy": "{imp} kWh import and {exp} kWh export from {from} to {to}.",
  "a.sim.missing": "A spot price was missing for some minutes: they are left out.",
  "reason.cheap_price": "Cheap power",
  "reason.vacation": "Vacation",
  "site.price": "Price now",
  "site.saved_today": "Saved today",
  "site.cheap": "Cheap power: loads are running",
  "site.vacation": "Vacation mode",
  "a.sim.no_spot": "Comparing dynamic and monthly average needs spot prices (Nord Pool integration or a price sensor).",
  "a.sim.no_formula": "Fill in a contract's spot formula under Settings → Prices (grid fees, VAT, ...) to compare dynamic and monthly average.",
  "f.ev_on_current": "Current in On mode",
  "f.ev_on_current.help": "In mode On the car charges at this current (the peak guard can still lower it). Empty = maximum.",
  "card.on_current_help": "In mode On the car charges at this current, within the peak limit"
};
let ha = "nl";
const Qa = (e) => {
  ha = e && e.toLowerCase().startsWith("en") ? "en" : "nl";
}, o = (e) => (ha === "en" ? Xa[e] ?? Ut[e] : Ut[e]) ?? e, W = E`
  :host {
    --sm-radius: var(--ha-card-border-radius, 12px);
    --sm-radius-sm: 8px;
    --sm-fill: color-mix(in srgb, var(--secondary-text-color) 8%, transparent);
    --sm-fill-strong: color-mix(in srgb, var(--secondary-text-color) 14%, transparent);
    --sm-fill-primary: color-mix(in srgb, var(--primary-color) 10%, transparent);
    --sm-solar: var(--energy-solar-color, #ff9800);
    --sm-grid: var(--energy-grid-consumption-color, #488fc2);
    --sm-export: var(--energy-grid-return-color, #8353d1);
    --sm-ok: var(--success-color, #43a047);
    --sm-warn: var(--warning-color, #ffa600);
    --sm-err: var(--error-color, #db4437);
    --sm-solar-text: color-mix(in srgb, var(--sm-solar) 50%, var(--primary-text-color));
    --sm-grid-text: color-mix(in srgb, var(--sm-grid) 50%, var(--primary-text-color));
    --sm-ok-text: color-mix(in srgb, var(--sm-ok) 50%, var(--primary-text-color));
    --sm-warn-text: color-mix(in srgb, var(--sm-warn) 50%, var(--primary-text-color));
    --sm-err-text: color-mix(in srgb, var(--sm-err) 50%, var(--primary-text-color));
    --sm-border: var(--divider-color);
    --sm-border-strong: color-mix(in srgb, var(--primary-text-color) 22%, transparent);
    --sm-surface: var(--card-background-color, var(--ha-card-background, #fff));
    --sm-shadow-pop: 0 1px 3px rgb(0 0 0 / 12%), 0 8px 24px rgb(0 0 0 / 22%);
    --sm-touch: 44px;
  }
`, oe = E`
  .card {
    background: var(--sm-surface);
    border-radius: var(--sm-radius);
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--sm-border));
    box-shadow: var(--ha-card-box-shadow, none);
    box-sizing: border-box;
    min-width: 0;
  }
  .card-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 16px 16px 8px;
  }
  .card-head h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 500;
    flex: 1;
  }
  .card-head .meta {
    font-size: 13px;
    color: var(--secondary-text-color);
  }
  .card-body {
    padding: 0 16px 16px;
  }
  .muted {
    color: var(--secondary-text-color);
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    border-radius: 15px;
    border: 1px solid var(--sm-border);
    background: var(--sm-fill);
    font-size: 13px;
    white-space: nowrap;
    --mdc-icon-size: 16px;
  }
  .pill b {
    font-weight: 600;
  }
  .hint {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 14px;
    border: 1px solid var(--sm-border);
    background: var(--sm-surface);
    font-size: 12px;
    --mdc-icon-size: 14px;
  }
  button.text {
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    color: var(--primary-color);
    background: none;
    border: none;
    padding: 8px 12px;
    border-radius: var(--sm-radius-sm);
    cursor: pointer;
  }
  button.text:hover {
    background: var(--sm-fill-primary);
  }
  button.filled {
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    color: var(--text-primary-color, #fff);
    background: var(--primary-color);
    border: none;
    padding: 8px 16px;
    border-radius: var(--sm-radius-sm);
    cursor: pointer;
  }
  button.filled:disabled {
    opacity: 0.5;
    cursor: default;
  }
  button.icon {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: none;
    background: none;
    color: inherit;
    cursor: pointer;
    display: inline-grid;
    place-items: center;
    flex: none;
    --mdc-icon-size: 24px;
  }
  button.icon:hover {
    background: var(--sm-fill);
  }
  button.icon:disabled {
    opacity: 0.35;
    cursor: default;
  }
`, j = (e) => e == null || Number.isNaN(e) ? "–" : Math.abs(e) >= 1e3 ? `${(e / 1e3).toFixed(2)} kW` : `${Math.round(e)} W`, ua = (e) => e == null || Number.isNaN(e) ? ["–", ""] : Math.abs(e) >= 1e3 ? [(e / 1e3).toFixed(2), "kW"] : [String(Math.round(e)), "W"], w = (e, a = 2) => e == null ? "–" : `${e.toFixed(a)} kWh`, ge = (e) => e == null ? "–" : `${Math.round(e * 100)}%`, ft = (e) => {
  if (!e) return "0 min";
  const a = Math.floor(e / 3600), t = Math.round(e % 3600 / 60);
  return a ? `${a} u ${t} min` : `${t} min`;
}, es = (e) => {
  const a = Math.max(1, Math.round(e / 60)), t = Math.floor(a / 60), i = a % 60;
  return t ? i ? `${t} u ${String(i).padStart(2, "0")}` : `${t} u` : `${i} min`;
}, ot = (e) => {
  const a = new Date(Date.now() + e * 1e3), t = a.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return a.toDateString() === (/* @__PURE__ */ new Date()).toDateString() ? t : `${a.toLocaleDateString([], { weekday: "short" })} ${t}`;
};
let Oe = "EUR", tt = "nl-BE";
const ts = (e, a) => {
  e && (Oe = e), a && (tt = a.toLowerCase().startsWith("en") ? "en-GB" : "nl-BE");
}, De = () => {
  var e;
  try {
    return ((e = new Intl.NumberFormat(tt, { style: "currency", currency: Oe }).formatToParts(0).find((a) => a.type === "currency")) == null ? void 0 : e.value) ?? Oe;
  } catch {
    return Oe;
  }
}, k = (e, a = 2) => {
  if (e == null || Number.isNaN(e)) return "–";
  try {
    return new Intl.NumberFormat(tt, { style: "currency", currency: Oe, minimumFractionDigits: a, maximumFractionDigits: a }).format(e);
  } catch {
    return `${Oe} ${e.toFixed(a)}`;
  }
}, yt = () => tt, We = (e, a = 1) => e.toLocaleString(tt, { minimumFractionDigits: a, maximumFractionDigits: a }), F = (e) => e == null ? "–" : `${k(e, 4)}/kWh`, as = (e) => e == null ? "–" : e >= 3600 ? `${Math.round(e / 3600 * 10) / 10} u` : e >= 60 ? `${Math.round(e / 60 * 10) / 10} min` : `${e} s`, ss = {
  self: "mdi:home-battery-outline",
  solar: "mdi:solar-power-variant",
  solar_night: "mdi:weather-night",
  on: "mdi:power-plug",
  off: "mdi:power-off"
}, Ze = (e) => (e == null ? void 0 : e.type) === "battery", kt = (e) => e === "battery" ? ["self", "solar", "solar_night", "on", "off"] : ["solar", "solar_night", "on", "off"], Pt = (e, a) => a === "battery" && e !== "self" ? `mode.bat.${e}` : `mode.${e}`, ma = (e) => kt(e).map((a) => ({ value: a, label: o(Pt(a, e)), icon: ss[a] })), be = (e) => e === "ev" ? "mdi:ev-station" : e === "battery" ? "mdi:home-battery" : "mdi:water-boiler", Ke = (e) => e === "solar" ? "solar" : e === "self_consumption" ? "ok" : ["night", "always_on", "legionella", "min_soc", "min_power", "planned", "cheap_price"].includes(e) ? "grid" : e === "peak_guard" || e === "unavailable" ? "warn" : e === "target_reached" || e === "battery_full" ? "ok" : e === "reserve" ? "warn" : "", is = (e) => ({
  solar: "mdi:white-balance-sunny",
  night: "mdi:weather-night",
  always_on: "mdi:power-plug",
  legionella: "mdi:bacteria-outline",
  min_soc: "mdi:battery-alert-variant-outline",
  min_power: "mdi:speedometer-slow",
  peak_guard: "mdi:transmission-tower",
  unavailable: "mdi:alert-circle-outline",
  target_reached: "mdi:check-circle-outline",
  self_consumption: "mdi:home-lightning-bolt-outline",
  reserve: "mdi:battery-10",
  battery_full: "mdi:battery",
  planned: "mdi:calendar-clock",
  plan_wait: "mdi:timer-sand",
  cheap_price: "mdi:cash-minus",
  vacation: "mdi:palm-tree"
})[e] ?? "mdi:circle-small", Pe = ["#ff9800", "#e91e63", "#7e57c2", "#26a69a", "#8bc34a", "#ff7043"];
var os = Object.defineProperty, rs = Object.getOwnPropertyDescriptor, at = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? rs(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && os(a, t, s), s;
};
let we = class extends z {
  constructor() {
    super(...arguments), this.options = [], this.value = null, this.size = "md", this.wrap = !1;
  }
  render() {
    return l`<div class="seg" role="radiogroup">
      ${this.options.map(
      (e) => l`<button role="radio" aria-checked=${e.value === this.value ? "true" : "false"} title=${e.label}
          @click=${(a) => {
        a.stopPropagation(), this._pick(e);
      }}>
          ${e.icon ? l`<ha-icon .icon=${e.icon}></ha-icon>` : h}<span>${e.label}</span>
        </button>`
    )}
    </div>`;
  }
  _pick(e) {
    e.value !== this.value && this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: e.value }, bubbles: !0, composed: !0 }));
  }
};
we.styles = [
  W,
  E`
      :host { display: block; min-width: 0; }
      .seg { display: flex; gap: 3px; padding: 3px; border-radius: 10px; background: var(--sm-fill); }
      :host([wrap]) .seg { flex-wrap: wrap; }
      :host([wrap]) button { flex: 1 0 auto; }
      button {
        flex: 1 1 auto; min-width: 0; height: 34px; padding: 0 6px; border: 1px solid transparent; border-radius: 8px;
        background: none; color: var(--secondary-text-color); font: inherit; font-size: 13px; font-weight: 500;
        display: flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer; white-space: nowrap;
        --mdc-icon-size: 16px; transition: background-color 0.15s ease, color 0.15s ease;
      }
      :host([size="sm"]) button { height: 28px; padding: 0 10px; font-size: 12px; }
      button span { overflow: hidden; text-overflow: ellipsis; }
      button:hover:not([aria-checked="true"]) { color: var(--primary-text-color); background: var(--sm-fill); }
      button[aria-checked="true"] {
        background: color-mix(in srgb, var(--primary-color) 16%, var(--sm-surface));
        border-color: color-mix(in srgb, var(--primary-color) 45%, transparent);
        color: var(--primary-text-color);
      }
      button[aria-checked="true"] ha-icon { color: var(--primary-color); }
    `
];
at([
  _({ attribute: !1 })
], we.prototype, "options", 2);
at([
  _({ attribute: !1 })
], we.prototype, "value", 2);
at([
  _({ reflect: !0 })
], we.prototype, "size", 2);
at([
  _({ type: Boolean, reflect: !0 })
], we.prototype, "wrap", 2);
we = at([
  D("sm-segmented")
], we);
var ns = Object.defineProperty, ls = Object.getOwnPropertyDescriptor, st = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? ls(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && ns(a, t, s), s;
};
let $e = class extends z {
  constructor() {
    super(...arguments), this.points = [], this.max = 0, this.height = 72, this.label = "";
  }
  render() {
    const e = this.points, a = 400, t = this.height;
    if (e.length < 2) return l`<svg viewBox="0 0 ${a} ${t}" preserveAspectRatio="none" style="height:${t}px"></svg>`;
    const i = e[0][0], s = e[e.length - 1][0], r = Math.max(this.max, ...e.map((u) => u[1]), 1) * 1.1, n = (u) => (u - i) / Math.max(1, s - i) * a, p = (u) => t - u / r * (t - 4), d = (u) => e.map((v, g) => `${g ? "L" : "M"}${n(v[0]).toFixed(1)},${p(u(v)).toFixed(1)}`).join(""), c = (u, v) => {
      let g = d(u);
      for (let f = e.length - 1; f >= 0; f--) g += `L${n(e[f][0]).toFixed(1)},${p(v(e[f])).toFixed(1)}`;
      return g + "Z";
    }, m = `g${Math.random().toString(36).slice(2, 8)}`;
    return l`<svg viewBox="0 0 ${a} ${t}" preserveAspectRatio="none" style="height:${t}px">
        <defs>
          <linearGradient id="${m}s" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--sm-solar)" stop-opacity="0.45"></stop>
            <stop offset="1" stop-color="var(--sm-solar)" stop-opacity="0.05"></stop>
          </linearGradient>
          <linearGradient id="${m}g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--sm-grid)" stop-opacity="0.5"></stop>
            <stop offset="1" stop-color="var(--sm-grid)" stop-opacity="0.1"></stop>
          </linearGradient>
        </defs>
        ${C`<path d="${c((u) => u[2], () => 0)}" fill="url(#${m}s)"></path>
        <path d="${c((u) => u[1], (u) => u[2])}" fill="url(#${m}g)"></path>
        <path d="${d((u) => u[1])}" fill="none" stroke="var(--secondary-text-color)" stroke-opacity="0.6" stroke-width="1.2" vector-effect="non-scaling-stroke"></path>
        <path d="${d((u) => u[2])}" fill="none" stroke="var(--sm-solar)" stroke-width="1.6" vector-effect="non-scaling-stroke"></path>`}
      </svg>
      ${this.label ? l`<span class="label">${this.label}</span>` : ""}`;
  }
};
$e.styles = [
  W,
  E`
      :host { display: block; position: relative; }
      svg { display: block; width: 100%; }
      .label { position: absolute; top: 2px; right: 8px; font-size: 11px; color: var(--secondary-text-color); }
    `
];
st([
  _({ attribute: !1 })
], $e.prototype, "points", 2);
st([
  _({ type: Number })
], $e.prototype, "max", 2);
st([
  _({ type: Number })
], $e.prototype, "height", 2);
st([
  _()
], $e.prototype, "label", 2);
$e = st([
  D("sm-sparkline")
], $e);
var ds = Object.defineProperty, ps = Object.getOwnPropertyDescriptor, Se = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? ps(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && ds(a, t, s), s;
};
let ee = class extends z {
  constructor() {
    super(...arguments), this.spark = [], this.priority = 1, this._minAmps = null, this._onAmps = null;
  }
  _open() {
    this.dispatchEvent(new CustomEvent("open-load", { detail: { id: this.load.id }, bubbles: !0, composed: !0 }));
  }
  _hint() {
    const e = this.live, a = this.load;
    return e ? e.driver_error ? `${o("hint.driver_error")}: ${e.driver_error}` : Ze(a) ? a.mode === "solar_night" && e.night_needed === !0 ? o("hint.bat_night") : e.reason === "peak_guard" && (e.power_w ?? 0) < 0 ? o("hint.bat_peak") : e.stored_kwh != null ? `${w(e.stored_kwh, 1)} ${o("hint.bat_stored")}` : null : a.type === "ev" && e.car_state === "NoPower" ? o("hint.no_power") : e.reason === "peak_guard" ? o("hint.peak") : e.is_full ? o(a.type === "ev" ? "hint.full_ev" : "hint.full") : a.mode === "solar_night" && e.night_needed === !0 ? o("hint.night_needed") : a.mode === "solar_night" && e.night_needed === !1 ? o("hint.night_not_needed") : a.type === "ev" && e.plugged === !1 ? o("reason.not_connected") : a.type === "ev" && e.is_on && e.current_a != null ? `${o("hint.charging_at")} ${Math.round(e.current_a)} A` : null : null;
  }
  _batEta() {
    const e = this.live;
    return e ? e.eta_full_s ? l`<span class="eta"><ha-icon icon="mdi:battery-arrow-up"></ha-icon>${o("eta.bat_full").replace("{t}", ot(e.eta_full_s))}</span>` : e.eta_empty_s ? l`<span class="eta"><ha-icon icon="mdi:battery-arrow-down"></ha-icon>${o("eta.bat_empty").replace("{t}", ot(e.eta_empty_s))}</span>` : h : h;
  }
  _eta() {
    const e = this.live;
    if (Ze(this.load)) return this._batEta();
    if (this.load.type !== "ev" || !e || e.plugged === !1) return h;
    if (e.soc != null && e.soc < 100 && !e.battery_kwh && e.eta_full_s == null && e.eta_limit_s == null)
      return l`<span class="eta est"><ha-icon icon="mdi:timer-sand"></ha-icon>${o("eta.need_capacity")}</span>`;
    if (e.eta_full_s == null || !e.eta_full_s) return h;
    const a = !!e.eta_estimated, t = `${a ? "~" : ""}${es(e.eta_full_s)}`, i = a ? ` ${o("eta.at_min")}` : ` (± ${ot(e.eta_full_s)})`;
    return l`<span class="eta ${a ? "est" : ""}"><ha-icon icon="mdi:timer-sand"></ha-icon>${o("eta.full").replace("{d}", t)}${i}</span>`;
  }
  _limitLine() {
    const e = this.live;
    if (this.load.type !== "ev" || !e || e.eta_limit_s == null || e.charge_limit == null || e.plugged === !1) return h;
    const a = `${e.eta_estimated ? "~" : ""}${ot(e.eta_limit_s)}`;
    return l`<div class="limit">${o("eta.limit").replace("{soc}", String(Math.round(e.charge_limit))).replace("{t}", a)}</div>`;
  }
  _wpa() {
    return 230 * (this.load.ev_phases ?? 1);
  }
  /** Current minimum in amps (0 = off), from the pending click or the saved watts. */
  _curAmps() {
    if (this._minAmps !== null) return this._minAmps;
    const e = this.load.ev_min_power_w;
    if (!e) return 0;
    const a = this.load.ev_min_current ?? 6, t = this.load.ev_max_current ?? 16;
    return Math.max(a, Math.min(t, Math.ceil(e / this._wpa() - 1e-9)));
  }
  _step(e, a) {
    e.stopPropagation();
    const t = this.load.ev_min_current ?? 6, i = this.load.ev_max_current ?? 16, s = this._curAmps();
    let r = s + a;
    a > 0 && s === 0 && (r = t), a < 0 && s <= t && (r = 0), r = Math.min(i, Math.max(0, r)), r !== s && (this._minAmps = r, window.clearTimeout(this._minTimer), this._minTimer = window.setTimeout(() => {
      const n = this._minAmps ?? 0;
      this.dispatchEvent(new CustomEvent("set-min-power", {
        detail: { id: this.load.id, power_w: n ? n * this._wpa() : null },
        bubbles: !0,
        composed: !0
      }));
    }, 700));
  }
  /** Charging current in mode On: the pending click, the chosen current or the maximum. */
  _onCurAmps() {
    if (this._onAmps !== null) return this._onAmps;
    const e = this.load.ev_min_current ?? 6, a = this.load.ev_max_current ?? 16, t = this.load.ev_on_current;
    return t == null ? a : Math.max(e, Math.min(a, t));
  }
  _stepOn(e, a) {
    e.stopPropagation();
    const t = this.load.ev_min_current ?? 6, i = this.load.ev_max_current ?? 16, s = this._onCurAmps(), r = Math.min(i, Math.max(t, s + a));
    r !== s && (this._onAmps = r, window.clearTimeout(this._onTimer), this._onTimer = window.setTimeout(() => {
      const n = this._onAmps ?? i;
      this.dispatchEvent(new CustomEvent("set-on-current", {
        detail: { id: this.load.id, current: n >= i ? null : n },
        bubbles: !0,
        composed: !0
      }));
    }, 700));
  }
  updated(e) {
    if (e.has("load") && this._minAmps !== null) {
      const a = this.load.ev_min_power_w;
      (a ? Math.round(a / this._wpa()) : 0) === this._minAmps && (this._minAmps = null);
    }
    if (e.has("load") && this._onAmps !== null) {
      const a = this.load.ev_max_current ?? 16;
      (this.load.ev_on_current ?? a) === this._onAmps && (this._onAmps = null);
    }
  }
  _onCurrentRow() {
    const e = this._onCurAmps(), a = this.load.ev_min_current ?? 6, t = this.load.ev_max_current ?? 16, i = e * this._wpa() / 1e3;
    return l`<div class="minp" @click=${(s) => s.stopPropagation()} title=${o("card.on_current_help")}>
      <span class="lbl"><ha-icon icon="mdi:current-ac"></ha-icon><span>${o("f.ev_on_current")}</span></span>
      <span class="stepper">
        <button ?disabled=${e <= a} @click=${(s) => this._stepOn(s, -1)} aria-label="-">−</button>
        <span class="val">${i.toLocaleString(void 0, { maximumFractionDigits: 1 })} kW · ${e} A</span>
        <button ?disabled=${e >= t} @click=${(s) => this._stepOn(s, 1)} aria-label="+">+</button>
      </span>
    </div>`;
  }
  _minPowerRow() {
    const e = this._curAmps(), a = this.load.ev_max_current ?? 16, t = e * this._wpa() / 1e3;
    return l`<div class="minp" @click=${(i) => i.stopPropagation()} title=${o("card.min_power_help")}>
      <span class="lbl"><ha-icon icon="mdi:speedometer-slow"></ha-icon><span>${o("f.ev_min_power_w")}</span></span>
      <span class="stepper">
        <button ?disabled=${e === 0} @click=${(i) => this._step(i, -1)} aria-label="-">−</button>
        <span class="val ${e ? "" : "off"}">${e ? `${t.toLocaleString(void 0, { maximumFractionDigits: 1 })} kW · ${e} A` : o("card.min_power_off")}</span>
        <button ?disabled=${e >= a} @click=${(i) => this._step(i, 1)} aria-label="+">+</button>
      </span>
    </div>`;
  }
  render() {
    const e = this.load, a = this.live, t = Ze(e), [i, s] = ua(t ? Math.abs((a == null ? void 0 : a.power_w) ?? 0) : (a == null ? void 0 : a.power_w) ?? 0), r = t && a ? a.power_w > 1 ? "mdi:arrow-up-bold" : a.power_w < -1 ? "mdi:arrow-down-bold" : "" : "", n = (a == null ? void 0 : a.reason) ?? "idle", p = Ke(n), d = !!(a != null && a.is_on) && Math.abs((a == null ? void 0 : a.power_w) ?? 0) > 1, c = e.icon || be(e.type), m = e.type === "ev" ? (e.ev_max_current ?? 16) * 230 * (e.ev_phases ?? 1) : t ? Math.max(e.bat_max_charge_w ?? 0, e.bat_max_discharge_w ?? 0) : e.nominal_power_w, u = a != null && a.kwh_today ? (a.solar_kwh_today ?? 0) / a.kwh_today : null, v = this._hint();
    return l`<div class="card" @click=${this._open}>
      <div class="head">
        <ha-icon class=${d ? "active" : ""} .icon=${c}></ha-icon>
        <span class="name">${e.name}</span>
        <span class="status ${p}">
          ${p ? l`<ha-icon .icon=${is(n)}></ha-icon>` : l`<span class="dot"></span>`}
          ${o(`reason.${n}`)}
        </span>
      </div>
      <div class="main">
        <div>
          <div class="big">${r ? l`<ha-icon class="dir" .icon=${r}></ha-icon>` : h}<span class="v">${i}</span><span class="u">${s}</span></div>
          <div class="extra">
            <span class="prio">#${this.priority}</span>
            ${(a == null ? void 0 : a.temperature) != null ? l`<span><ha-icon icon="mdi:thermometer"></ha-icon>${a.temperature.toFixed(1)} °C</span>` : h}
            ${(a == null ? void 0 : a.soc) != null ? l`<span><ha-icon .icon=${t ? "mdi:home-battery-outline" : "mdi:battery-charging"}></ha-icon>${Math.round(a.soc)}%</span>` : h}
            ${this._eta()}
            ${e.enabled ? h : l`<span>${o("reason.disabled")}</span>`}
          </div>
          ${this._limitLine()}
        </div>
        <div class="side">
          <div class="l">${o(t ? "load.charged_today" : "load.today")}</div>
          <div class="v">${w((a == null ? void 0 : a.kwh_today) ?? 0, 1)}</div>
          <div class="s">${t ? `${w((a == null ? void 0 : a.discharge_kwh_today) ?? 0, 1)} ${o("load.discharged")}` : u === null ? "" : `${Math.round(u * 100)}% ${o("load.from_solar")}`}</div>
        </div>
      </div>
      <div class="chart">
        <sm-sparkline .points=${this.spark} .max=${m} .height=${76}></sm-sparkline>
        ${v ? l`<span class="hint">${v}</span>` : h}
      </div>
      <div class="foot"><div class="seg-wrap">
        <sm-segmented .options=${ma(e.type)} .value=${e.mode}
          @value-changed=${(g) => this.dispatchEvent(new CustomEvent("set-mode", { detail: { id: e.id, mode: g.detail.value }, bubbles: !0, composed: !0 }))}></sm-segmented>
      </div>
      ${e.type === "ev" && e.mode === "solar" ? this._minPowerRow() : h}
      ${e.type === "ev" && e.mode === "on" ? this._onCurrentRow() : h}
      </div>
    </div>`;
  }
};
ee.styles = [
  W,
  oe,
  E`
      :host { display: block; }
      .card { display: flex; flex-direction: column; overflow: hidden; cursor: pointer; height: 100%; }
      .card:hover { border-color: var(--sm-border-strong); }
      .head { display: flex; align-items: center; gap: 10px; padding: 14px 16px 0; }
      .head > ha-icon { --mdc-icon-size: 22px; color: var(--secondary-text-color); }
      .head > ha-icon.active { color: var(--sm-solar); }
      .name { font-size: 16px; font-weight: 500; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .prio { font-size: 12px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
      .status { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: var(--secondary-text-color); white-space: nowrap; --mdc-icon-size: 16px; }
      .status.solar { color: var(--sm-solar-text); }
      .status.solar ha-icon { color: var(--sm-solar); }
      .status.grid { color: var(--sm-grid-text); }
      .status.grid ha-icon { color: var(--sm-grid); }
      .status.warn { color: var(--sm-warn-text); }
      .status.warn ha-icon { color: var(--sm-warn); }
      .status.ok { color: var(--sm-ok-text); }
      .status.ok ha-icon { color: var(--sm-ok); }
      .dot { width: 4px; height: 4px; border-radius: 50%; background: currentColor; margin: 0 4px; }
      .main { display: flex; align-items: flex-start; padding: 6px 16px 0; gap: 12px; }
      .big { display: flex; align-items: flex-start; gap: 4px; }
      .big .v { font-size: 48px; font-weight: 300; line-height: 1.05; font-variant-numeric: tabular-nums; letter-spacing: -1px; }
      .big .dir { --mdc-icon-size: 26px; margin-top: 12px; color: var(--secondary-text-color); }
      .big .u { font-size: 18px; color: var(--secondary-text-color); margin-top: 6px; }
      .eta { color: var(--primary-text-color); }
      .eta.est { color: var(--secondary-text-color); }
      .limit { font-size: 12px; color: var(--secondary-text-color); margin-top: 4px; }
      .extra { flex-wrap: wrap; row-gap: 2px; }
      .extra { display: flex; gap: 10px; margin-top: 12px; font-size: 13px; color: var(--secondary-text-color); --mdc-icon-size: 14px; }
      .extra span { display: inline-flex; align-items: center; gap: 3px; }
      .side { margin-left: auto; text-align: end; }
      .side .l { font-size: 13px; color: var(--secondary-text-color); }
      .side .v { font-size: 18px; font-weight: 500; font-variant-numeric: tabular-nums; }
      .side .s { font-size: 12px; color: var(--secondary-text-color); }
      .chart { position: relative; margin-top: 6px; }
      .chart .hint { position: absolute; left: 12px; bottom: 8px; }
      .foot { padding: 0 16px 16px; margin-top: auto; }
      .foot .seg-wrap { padding-top: 8px; }
      .minp { display: flex; align-items: center; gap: 8px; padding-top: 10px; font-size: 13px; color: var(--secondary-text-color); --mdc-icon-size: 18px; cursor: default; }
      .minp .lbl { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; }
      .minp .lbl span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .stepper { display: inline-flex; align-items: center; border: 1px solid var(--sm-border, var(--divider-color)); border-radius: 18px; overflow: hidden; }
      .stepper button { all: unset; cursor: pointer; width: 32px; height: 30px; display: grid; place-items: center; color: var(--primary-text-color); font-size: 18px; }
      .stepper button:hover:not([disabled]) { background: var(--secondary-background-color); }
      .stepper button[disabled] { opacity: 0.35; cursor: default; }
      .stepper .val { min-width: 92px; text-align: center; color: var(--primary-text-color); font-variant-numeric: tabular-nums; font-weight: 500; }
      .stepper .val.off { color: var(--secondary-text-color); font-weight: 400; }
    `
];
Se([
  _({ attribute: !1 })
], ee.prototype, "load", 2);
Se([
  _({ attribute: !1 })
], ee.prototype, "live", 2);
Se([
  _({ attribute: !1 })
], ee.prototype, "spark", 2);
Se([
  _({ type: Number })
], ee.prototype, "priority", 2);
Se([
  b()
], ee.prototype, "_minAmps", 2);
Se([
  b()
], ee.prototype, "_onAmps", 2);
ee = Se([
  D("sm-load-card")
], ee);
var cs = Object.defineProperty, hs = Object.getOwnPropertyDescriptor, Ae = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? hs(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && cs(a, t, s), s;
};
let te = class extends z {
  constructor() {
    super(...arguments), this.icon = "", this.heading = "", this.secondary = "", this.value = "", this.clickable = !1, this.variant = "";
  }
  render() {
    return l`<div class="row ${this.clickable ? "click" : ""}" @click=${this._click}>
      ${this.icon ? l`<div class="ic"><ha-icon .icon=${this.icon}></ha-icon></div>` : h}
      <div class="text">
        <div class="h">${this.heading}</div>
        ${this.secondary ? l`<div class="s">${this.secondary}</div>` : h}
      </div>
      ${this.value ? l`<div class="v">${this.value}</div>` : h}
      <slot></slot>
      ${this.clickable ? l`<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>` : h}
    </div>`;
  }
  _click() {
    this.clickable && this.dispatchEvent(new CustomEvent("row-click", { bubbles: !0, composed: !0 }));
  }
};
te.styles = [
  W,
  E`
      :host { display: block; --row-icon: var(--secondary-text-color); }
      :host([variant="primary"]) { --row-icon: var(--primary-color); }
      :host([variant="danger"]) { --row-icon: var(--sm-err); }
      :host([variant="warn"]) { --row-icon: var(--sm-warn); }
      :host([variant="solar"]) { --row-icon: var(--sm-solar); }
      .row { display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 16px; box-sizing: border-box; }
      .row.click { cursor: pointer; }
      .row.click:hover { background: var(--sm-fill); }
      .ic {
        width: 40px; height: 40px; border-radius: 50%; flex: none; display: grid; place-items: center;
        background: var(--sm-fill); color: var(--row-icon); --mdc-icon-size: 22px;
      }
      :host([variant="primary"]) .ic { background: var(--sm-fill-primary); }
      .text { flex: 1; min-width: 0; padding: 8px 0; }
      .h { font-size: 15px; line-height: 1.3; }
      :host([variant="primary"]) .h { color: var(--primary-color); font-weight: 500; }
      :host([variant="danger"]) .h { color: var(--sm-err-text); }
      .s { font-size: 13px; color: var(--secondary-text-color); line-height: 1.35; margin-top: 1px; }
      .v { font-size: 14px; color: var(--secondary-text-color); text-align: end; white-space: nowrap; font-variant-numeric: tabular-nums; }
      .chev { color: var(--secondary-text-color); --mdc-icon-size: 20px; flex: none; }
    `
];
Ae([
  _()
], te.prototype, "icon", 2);
Ae([
  _()
], te.prototype, "heading", 2);
Ae([
  _()
], te.prototype, "secondary", 2);
Ae([
  _()
], te.prototype, "value", 2);
Ae([
  _({ type: Boolean })
], te.prototype, "clickable", 2);
Ae([
  _({ reflect: !0 })
], te.prototype, "variant", 2);
te = Ae([
  D("sm-list-row")
], te);
var us = Object.defineProperty, ms = Object.getOwnPropertyDescriptor, je = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? ms(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && us(a, t, s), s;
};
let ae = class extends z {
  constructor() {
    super(...arguments), this.loads = [], this.spark = {}, this.editing = !1, this._dragId = null;
  }
  _emit(e, a = {}) {
    this.dispatchEvent(new CustomEvent(e, { detail: a, bubbles: !0, composed: !0 }));
  }
  async _saveOrder(e) {
    this._emit("loads-reordered", { order: e }), await la(this.hass, e);
  }
  _move(e, a) {
    const t = this.loads.map((r) => r.id), i = t.indexOf(e), s = i + a;
    s < 0 || s >= t.length || ([t[i], t[s]] = [t[s], t[i]], this._saveOrder(t));
  }
  _drop(e) {
    if (!this._dragId || this._dragId === e) return;
    const a = this.loads.map((t) => t.id).filter((t) => t !== this._dragId);
    a.splice(a.indexOf(e), 0, this._dragId), this._dragId = null, this._saveOrder(a);
  }
  _pills() {
    var s, r, n;
    const e = ((s = this.live) == null ? void 0 : s.site) ?? {}, a = e.grid_w, t = a != null && a < 0, i = (e.quarter_projected_w ?? 0) > (e.peak_limit_w ?? 1 / 0) ? "warn" : "grid";
    return l`<div class="pills">
      <span class="pill"><ha-icon class="solar" icon="mdi:solar-power-variant"></ha-icon>${o("site.pv")} <b>${j(e.pv_w)}</b></span>
      <span class="pill"><ha-icon class=${t ? "export" : "grid"} icon=${t ? "mdi:transmission-tower-export" : "mdi:transmission-tower-import"}></ha-icon>
        ${o(t ? "site.export" : "site.import")} <b>${j(a == null ? null : Math.abs(a))}</b></span>
      <span class="pill"><ha-icon class="solar" icon="mdi:white-balance-sunny"></ha-icon>${o("site.surplus")} <b>${j(e.surplus_w)}</b></span>
      <span class="pill"><ha-icon icon="mdi:lightning-bolt"></ha-icon>${o("site.managed")} <b>${j(e.managed_w)}</b></span>
      <span class="pill"><ha-icon class=${i} icon="mdi:chart-bell-curve-cumulative"></ha-icon>${o("site.peak_now")}
        <b>${j(e.quarter_average_w)}</b>&nbsp;/ ${j(e.peak_limit_w)}</span>
      <span class="pill"><ha-icon icon="mdi:calendar-month"></ha-icon>${o("site.month_peak")} <b>${j(e.month_peak_w)}</b></span>
      ${(r = e.forecast) != null && r.ev_first ? l`<span class="pill"><ha-icon class="solar" icon="mdi:car-electric"></ha-icon>${o("site.ev_first")}</span>` : h}
      ${e.in_night ? l`<span class="pill"><ha-icon icon="mdi:weather-night"></ha-icon>${o("site.night")}</span>` : h}
      ${e.price ? l`<span class="pill"><ha-icon icon="mdi:cash"></ha-icon>${o("site.price")} <b>${F(e.price.import)}</b></span>` : h}
      ${((n = e.money_today) == null ? void 0 : n.solar_eur) != null ? l`<span class="pill"><ha-icon class="solar" icon="mdi:piggy-bank-outline"></ha-icon>${o("site.saved_today")} <b>${k(e.money_today.solar_eur)}</b></span>` : h}
      ${e.cheap ? l`<span class="pill"><ha-icon class="solar" icon="mdi:cash-minus"></ha-icon>${o("site.cheap")}</span>` : h}
      ${e.vacation ? l`<span class="pill"><ha-icon icon="mdi:palm-tree"></ha-icon>${o("site.vacation")}</span>` : h}
    </div>`;
  }
  _editList() {
    return l`<div class="card edit-list">
      <div class="card-head"><h2>${o("loads.title")}</h2></div>
      <div class="card-body muted" style="padding-bottom:8px">${o("loads.hint")}</div>
      ${this.loads.map(
      (e, a) => l`<div class="edit-row ${this._dragId === e.id ? "dragging" : ""}" draggable="true"
          @dragstart=${() => this._dragId = e.id} @dragend=${() => this._dragId = null}
          @dragover=${(t) => t.preventDefault()} @drop=${() => this._drop(e.id)}>
          <ha-icon class="handle" icon="mdi:drag"></ha-icon>
          <sm-list-row .icon=${e.icon || be(e.type)} .heading=${`${a + 1}. ${e.name}`}
            .secondary=${o(`mode.${e.mode}`)}>
            <button class="icon" ?disabled=${a === 0} @click=${() => this._move(e.id, -1)}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
            <button class="icon" ?disabled=${a === this.loads.length - 1} @click=${() => this._move(e.id, 1)}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
          </sm-list-row>
        </div>`
    )}
    </div>
    <button class="add" @click=${() => this._emit("add-load")}><ha-icon icon="mdi:plus-circle-outline"></ha-icon>${o("loads.add")}</button>`;
  }
  render() {
    var a;
    const e = ((a = this.live) == null ? void 0 : a.site) ?? {};
    return l`
      ${e.available === !1 ? l`<div class="banner"><ha-icon icon="mdi:alert-outline"></ha-icon>${o("site.no_grid")}</div>` : h}
      ${e.enabled === !1 ? l`<div class="banner"><ha-icon icon="mdi:pause-circle-outline"></ha-icon>${o("site.disabled")}</div>` : h}
      ${this._pills()}
      ${this.editing ? this._editList() : this.loads.length ? l`<div class="grid">
              ${this.loads.map((t, i) => {
      var s, r;
      return l`<sm-load-card .load=${t} .live=${(r = (s = this.live) == null ? void 0 : s.loads) == null ? void 0 : r[t.id]} .spark=${this.spark[t.id] ?? []} .priority=${i + 1}></sm-load-card>`;
    })}
            </div>` : l`<div class="placeholder"><ha-icon icon="mdi:solar-power-variant-outline"></ha-icon><p>${o("loads.empty")}</p>
              <button class="filled" @click=${() => this._emit("add-load")}>${o("loads.add")}</button></div>`}
    `;
  }
};
ae.styles = [
  W,
  oe,
  E`
      :host { display: block; }
      .pills { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 12px; }
      .pills ha-icon.solar { color: var(--sm-solar); }
      .pills ha-icon.grid { color: var(--sm-grid); }
      .pills ha-icon.export { color: var(--sm-export); }
      .pills ha-icon.warn { color: var(--sm-warn); }
      @media (max-width: 600px) {
        .pills { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
      }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr)); gap: 12px; }
      .add {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 200px;
        border: 2px dashed var(--sm-border); border-radius: var(--sm-radius); color: var(--secondary-text-color);
        cursor: pointer; background: none; font: inherit; font-size: 15px; --mdc-icon-size: 32px;
      }
      .edit-list + .add { width: 100%; min-height: 96px; margin-top: 12px; }
      .add:hover { border-color: var(--primary-color); color: var(--primary-color); }
      .banner {
        display: flex; align-items: center; gap: 10px; padding: 12px 16px; margin-bottom: 12px; border-radius: var(--sm-radius);
        background: color-mix(in srgb, var(--sm-warn) 12%, transparent); color: var(--sm-warn-text); font-size: 14px;
        --mdc-icon-size: 20px;
      }
      .edit-list { max-width: 720px; }
      .edit-row { display: flex; align-items: center; border-top: 1px solid var(--sm-border); }
      .edit-row:first-of-type { border-top: none; }
      .edit-row.dragging { opacity: 0.4; }
      .edit-row sm-list-row { flex: 1; min-width: 0; }
      .handle { cursor: grab; color: var(--secondary-text-color); padding: 0 4px 0 12px; --mdc-icon-size: 22px; }
      .placeholder { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 64px 16px; text-align: center; color: var(--secondary-text-color); }
      .placeholder ha-icon { --mdc-icon-size: 56px; opacity: 0.4; }
    `
];
je([
  _({ attribute: !1 })
], ae.prototype, "hass", 2);
je([
  _({ attribute: !1 })
], ae.prototype, "loads", 2);
je([
  _({ attribute: !1 })
], ae.prototype, "live", 2);
je([
  _({ attribute: !1 })
], ae.prototype, "spark", 2);
je([
  _({ type: Boolean })
], ae.prototype, "editing", 2);
je([
  b()
], ae.prototype, "_dragId", 2);
ae = je([
  D("sm-dashboard")
], ae);
var _s = Object.defineProperty, gs = Object.getOwnPropertyDescriptor, Ie = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? gs(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && _s(a, t, s), s;
};
let ue = class extends z {
  constructor() {
    super(...arguments), this.heading = "", this.saveLabel = "", this.busy = !1, this.canSave = !0, this.error = "";
  }
  render() {
    return l`<div class="scrim" @click=${(e) => e.target === e.currentTarget && this._close()}>
      <div class="dlg" role="dialog" aria-modal="true" aria-label=${this.heading}>
        <h2>${this.heading}</h2>
        <div class="body"><slot></slot>${this.error ? l`<div class="err" role="alert">${this.error}</div>` : h}</div>
        <div class="actions">
          <button class="text" @click=${this._close}>${o("load.cancel")}</button>
          <button class="filled" ?disabled=${this.busy || !this.canSave}
            @click=${() => this.dispatchEvent(new CustomEvent("save"))}>${this.saveLabel || o("load.save")}</button>
        </div>
      </div>
    </div>`;
  }
  _close() {
    this.dispatchEvent(new CustomEvent("closed"));
  }
};
ue.styles = [
  W,
  oe,
  E`
      .scrim {
        position: fixed; inset: 0; background: rgb(0 0 0 / 45%); z-index: 10;
        display: grid; place-items: center; padding: 16px;
      }
      .dlg {
        background: var(--sm-surface); border-radius: 24px; box-shadow: var(--sm-shadow-pop);
        width: min(560px, 100%); max-height: calc(100vh - 32px); display: flex; flex-direction: column;
      }
      h2 { margin: 0; padding: 24px 24px 8px; font-size: 22px; font-weight: 400; }
      .body { padding: 8px 24px; overflow: auto; }
      .actions { display: flex; justify-content: flex-end; gap: 8px; padding: 16px 24px 20px; }
      .err {
        margin: 8px 0 0; padding: 8px 12px; border-radius: var(--sm-radius-sm);
        background: color-mix(in srgb, var(--sm-err) 12%, transparent); color: var(--sm-err-text); font-size: 14px;
      }
    `
];
Ie([
  _()
], ue.prototype, "heading", 2);
Ie([
  _()
], ue.prototype, "saveLabel", 2);
Ie([
  _({ type: Boolean })
], ue.prototype, "busy", 2);
Ie([
  _({ type: Boolean })
], ue.prototype, "canSave", 2);
Ie([
  _()
], ue.prototype, "error", 2);
ue = Ie([
  D("sm-dialog")
], ue);
var vs = Object.defineProperty, fs = Object.getOwnPropertyDescriptor, Et = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? fs(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && vs(a, t, s), s;
};
let Qe = class extends z {
  constructor() {
    super(...arguments), this.checked = !1, this.disabled = !1;
  }
  render() {
    return l`<button role="switch" aria-checked=${this.checked ? "true" : "false"} ?disabled=${this.disabled}
      @click=${(e) => {
      e.stopPropagation(), this.checked = !this.checked, this.dispatchEvent(new CustomEvent("change", { detail: { checked: this.checked }, bubbles: !0, composed: !0 }));
    }}></button>`;
  }
};
Qe.styles = [
  W,
  E`
      :host { display: inline-flex; flex: none; }
      button {
        position: relative; width: 48px; height: 28px; border-radius: 14px; padding: 0; cursor: pointer;
        border: 2px solid var(--sm-border-strong); background: var(--sm-fill-strong); transition: all 0.15s ease;
      }
      button::after {
        content: ""; position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; border-radius: 50%;
        background: var(--secondary-text-color); transition: all 0.15s ease;
      }
      :host([checked]) button { background: color-mix(in srgb, var(--primary-color) 35%, transparent); border-color: var(--primary-color); }
      :host([checked]) button::after { left: 22px; top: 2px; width: 20px; height: 20px; background: var(--primary-color); }
      :host([disabled]) button { opacity: 0.4; cursor: default; }
    `
];
Et([
  _({ type: Boolean, reflect: !0 })
], Qe.prototype, "checked", 2);
Et([
  _({ type: Boolean, reflect: !0 })
], Qe.prototype, "disabled", 2);
Qe = Et([
  D("sm-toggle")
], Qe);
var ys = Object.defineProperty, bs = Object.getOwnPropertyDescriptor, it = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? bs(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && ys(a, t, s), s;
};
let ws = 0, ke = class extends z {
  constructor() {
    super(...arguments), this.fields = [], this.data = {}, this.prefix = "f";
  }
  _emit(e, a) {
    this.dispatchEvent(new CustomEvent("value-changed", { detail: { key: e, value: a }, bubbles: !0, composed: !0 }));
  }
  _label(e) {
    return e.label ?? o(`${this.prefix}.${e.key}`);
  }
  _entity(e, a) {
    var n, p, d;
    const t = this._label(e);
    if (customElements.get("ha-entity-picker"))
      return l`<ha-entity-picker .hass=${this.hass} .label=${t} .value=${a ?? ""} allow-custom-entity
        .includeDomains=${e.domains} @value-changed=${(c) => this._emit(e.key, c.detail.value || null)}></ha-entity-picker>
        ${e.helper ? l`<span class="help">${e.helper}</span>` : h}`;
    const i = `sm-ents-${++ws}`, s = a ? (p = (n = this.hass) == null ? void 0 : n.states) == null ? void 0 : p[a] : void 0, r = Object.values(((d = this.hass) == null ? void 0 : d.states) ?? {}).filter((c) => {
      var m;
      return !((m = e.domains) != null && m.length) || e.domains.includes(c.entity_id.split(".")[0]);
    }).sort((c, m) => c.entity_id.localeCompare(m.entity_id));
    return l`<label class="field">${t}
      <input list=${i} .value=${a ?? ""} placeholder="entity_id"
        @change=${(c) => this._emit(e.key, c.target.value.trim() || null)} />
      <datalist id=${i}>${r.map((c) => l`<option value=${c.entity_id}>${c.attributes.friendly_name ?? ""}</option>`)}</datalist>
      ${s ? l`<span class="ent-state">${s.attributes.friendly_name ?? ""}: ${s.state} ${s.attributes.unit_of_measurement ?? ""}</span>` : h}
      ${e.helper ? l`<span class="help">${e.helper}</span>` : h}
    </label>`;
  }
  _field(e) {
    const a = this.data;
    if (e.show && !e.show(a)) return h;
    const t = a[e.key], i = this._label(e);
    switch (e.kind) {
      case "entity":
        return l`<div>${this._entity(e, t)}</div>`;
      case "bool":
        return l`<div class="bool"><span class="txt">${i}${e.helper ? l`<span class="help">${e.helper}</span>` : h}</span>
          <sm-toggle .checked=${!!t} @change=${(s) => this._emit(e.key, s.detail.checked)}></sm-toggle></div>`;
      case "select":
        return l`<label class="field">${i}
          <select @change=${(s) => {
          const r = s.target.value;
          this._emit(e.key, typeof t == "number" ? Number(r) : r);
        }}>${(e.options ?? []).map((s) => l`<option value=${s.value} ?selected=${String(t) === s.value}>${s.label}</option>`)}</select>
          ${e.helper ? l`<span class="help">${e.helper}</span>` : h}</label>`;
      case "number":
        return l`<label class="field">${i}
          <span class="wrap"><input type="number" step=${e.step ?? 1} .value=${t == null ? "" : String(t)}
            @change=${(s) => {
          const r = s.target.value;
          this._emit(e.key, r === "" ? e.nullable ? null : 0 : Number(r));
        }} />${e.unit ? l`<span class="unit">${e.unit}</span>` : h}</span>
          ${e.helper ? l`<span class="help">${e.helper}</span>` : h}</label>`;
      case "multi": {
        const s = Array.isArray(t) ? t.map(String) : [], r = e.options ?? [];
        return l`<div class="field multi"><span>${i}</span>
          ${r.length ? r.map((n) => l`<div class="bool"><span class="txt">${n.label}</span>
                <sm-toggle .checked=${s.includes(n.value)} @change=${(p) => this._emit(e.key, p.detail.checked ? [...s, n.value] : s.filter((d) => d !== n.value))}></sm-toggle></div>`) : l`<span class="help">${o("form.no_options")}</span>`}
          ${e.helper ? l`<span class="help">${e.helper}</span>` : h}</div>`;
      }
      case "time":
        return l`<label class="field">${i}
          <input type="time" .value=${t ?? ""} @change=${(s) => this._emit(e.key, s.target.value)} /></label>`;
      case "date":
        return l`<label class="field">${i}
          <input type="date" .value=${t ?? ""} @change=${(s) => this._emit(e.key, s.target.value || null)} />
          ${e.helper ? l`<span class="help">${e.helper}</span>` : h}</label>`;
      default:
        return l`<label class="field">${i}
          <input type="text" .value=${t ?? ""} @change=${(s) => this._emit(e.key, s.target.value)} />
          ${e.helper ? l`<span class="help">${e.helper}</span>` : h}</label>`;
    }
  }
  render() {
    return l`${this.fields.map((e) => this._field(e))}`;
  }
};
ke.styles = [
  W,
  E`
      :host { display: flex; flex-direction: column; gap: 14px; }
      .field.multi { display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: var(--secondary-text-color); }
      label.field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: var(--secondary-text-color); }
      .wrap { position: relative; display: flex; align-items: center; }
      input, select {
        font: inherit; font-size: 15px; color: var(--primary-text-color); width: 100%; box-sizing: border-box;
        height: 48px; padding: 0 14px; border-radius: var(--sm-radius-sm); border: 1px solid var(--sm-border-strong);
        background: var(--sm-surface); outline: none;
      }
      input:focus, select:focus { border-color: var(--primary-color); box-shadow: inset 0 0 0 1px var(--primary-color); }
      .wrap input { padding-right: 56px; }
      .unit { position: absolute; right: 36px; color: var(--secondary-text-color); font-size: 14px; pointer-events: none; }
      .help { font-size: 12px; color: var(--secondary-text-color); line-height: 1.4; }
      .ent-state { font-size: 12px; color: var(--secondary-text-color); }
      .bool { display: flex; align-items: center; gap: 16px; min-height: 48px; }
      .bool .txt { flex: 1; font-size: 15px; color: var(--primary-text-color); }
      .bool .txt .help { display: block; margin-top: 2px; }
      ha-entity-picker { display: block; }
    `
];
it([
  _({ attribute: !1 })
], ke.prototype, "hass", 2);
it([
  _({ attribute: !1 })
], ke.prototype, "fields", 2);
it([
  _({ attribute: !1 })
], ke.prototype, "data", 2);
it([
  _()
], ke.prototype, "prefix", 2);
ke = it([
  D("sm-form")
], ke);
var $s = Object.defineProperty, ks = Object.getOwnPropertyDescriptor, G = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? ks(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && $s(a, t, s), s;
};
const U = (e) => e.type === "ev", Z = (e) => U(e) && e.ev_driver === "tesla_ble_proxy", H = (e) => Ze(e), bt = (e) => !Ze(e), le = (e) => !U(e) && !H(e), Ft = () => ["charge_positive", "discharge_positive"].map((e) => ({ value: e, label: o(`f.bat_sign.${e}`) })), Ve = (e) => e == null ? "–" : `${e}%`, rt = (e) => as(e ?? 0), K = (e, a) => {
  if (!a) return o("detail.not_set");
  const t = e.states[a];
  return t ? `${t.attributes.friendly_name ?? a}` : a;
}, xs = (e, a) => {
  const t = a ? e.states[a] : void 0;
  return t ? t.state === "on" ? o("detail.on") : t.state === "off" ? o("detail.off") : t.state : "";
}, nt = (e, a) => {
  if (!a) return "";
  const t = e.states[a];
  return t ? `${t.state}${t.attributes.unit_of_measurement ? " " + t.attributes.unit_of_measurement : ""}` : "?";
};
let R = class extends z {
  constructor() {
    super(...arguments), this.spark = [], this.priority = 1, this.count = 1, this._dialog = null, this._draft = {}, this._busy = !1, this._error = "", this._confirmDelete = !1;
  }
  get _sections() {
    var a;
    const e = this.hass;
    return [
      {
        title: o("detail.device"),
        rows: [
          {
            icon: "mdi:home-battery-outline",
            title: o("f.bat_soc_entity"),
            show: H,
            secondary: (t) => K(e, t.bat_soc_entity),
            value: (t, i) => (i == null ? void 0 : i.soc) != null ? `${Math.round(i.soc)}%` : "",
            fields: [
              { key: "bat_soc_entity", kind: "entity", domains: ["sensor"] },
              { key: "bat_capacity_kwh", kind: "number", unit: "kWh", step: 0.1 }
            ]
          },
          {
            icon: "mdi:meter-electric-outline",
            title: o("f.bat_power_entity"),
            show: H,
            secondary: (t) => `${K(e, t.bat_power_entity)} · ${o(`f.bat_sign.${t.bat_power_sign}`)}`,
            value: (t) => nt(e, t.bat_power_entity),
            fields: [
              { key: "bat_power_entity", kind: "entity", domains: ["sensor"], helper: o("f.bat_power_entity.help") },
              { key: "bat_power_sign", kind: "select", options: Ft() }
            ]
          },
          {
            icon: "mdi:tune-variant",
            title: o("detail.bat_control"),
            show: H,
            secondary: (t) => t.bat_setpoint_entity ? K(e, t.bat_setpoint_entity) : t.bat_charge_entity || t.bat_discharge_entity ? `${K(e, t.bat_charge_entity)} / ${K(e, t.bat_discharge_entity)}` : o("detail.not_set"),
            value: (t, i) => (i == null ? void 0 : i.setpoint_w) != null ? j(i.setpoint_w) : "",
            fields: [
              { key: "bat_setpoint_entity", kind: "entity", domains: ["number", "input_number"], helper: o("f.bat_setpoint_entity.help") },
              { key: "bat_setpoint_sign", kind: "select", options: Ft(), show: (t) => !!t.bat_setpoint_entity },
              { key: "bat_charge_entity", kind: "entity", domains: ["number", "input_number"], show: (t) => !t.bat_setpoint_entity },
              { key: "bat_discharge_entity", kind: "entity", domains: ["number", "input_number"], show: (t) => !t.bat_setpoint_entity },
              { key: "bat_mode_entity", kind: "entity", domains: ["select", "input_select"], helper: o("f.bat_mode_entity.help") },
              { key: "bat_mode_remote_option", kind: "text", show: (t) => !!t.bat_mode_entity },
              { key: "bat_mode_auto_option", kind: "text", show: (t) => !!t.bat_mode_entity }
            ]
          },
          {
            icon: "mdi:power-socket-eu",
            title: o("f.switch_entity"),
            show: le,
            secondary: (t) => K(e, t.switch_entity),
            value: (t) => xs(e, t.switch_entity),
            fields: [{ key: "switch_entity", kind: "entity", domains: ["switch", "input_boolean", "light"] }]
          },
          {
            icon: "mdi:flash",
            title: o("f.nominal_power_w"),
            show: le,
            secondary: () => o("detail.nominal_help"),
            value: (t) => j(t.nominal_power_w),
            fields: [{ key: "nominal_power_w", kind: "number", unit: "W", step: 50 }, { key: "full_threshold_w", kind: "number", unit: "W" }]
          },
          {
            icon: "mdi:ev-plug-type2",
            title: o("f.ev_driver"),
            show: U,
            secondary: (t) => Z(t) ? `${t.ev_proxy_url} · ${t.ev_vin || "VIN?"}` : K(e, t.ev_charge_switch_entity),
            value: (t) => o(`f.ev_driver.${t.ev_driver}`),
            fields: [
              { key: "ev_driver", kind: "select", options: ["entities", "tesla_ble_proxy"].map((t) => ({ value: t, label: o(`f.ev_driver.${t}`) })) },
              { key: "ev_proxy_url", kind: "text", show: Z, helper: o("f.ev_proxy_url.help") },
              { key: "ev_vin", kind: "text", show: Z },
              { key: "ev_charge_switch_entity", kind: "entity", domains: ["switch", "input_boolean"], show: (t) => !Z(t) },
              { key: "ev_current_entity", kind: "entity", domains: ["number", "input_number"], show: (t) => !Z(t) },
              { key: "ev_plugged_entity", kind: "entity", domains: ["binary_sensor", "sensor"], show: (t) => !Z(t) }
            ]
          },
          {
            icon: "mdi:meter-electric-outline",
            title: o("detail.power_sensor"),
            show: bt,
            secondary: (t) => K(e, t.power_entity),
            value: (t) => nt(e, t.power_entity),
            fields: [{ key: "power_entity", kind: "entity", domains: ["sensor"], helper: o("f.power_entity.help") }]
          },
          {
            icon: "mdi:thermometer",
            title: o("detail.temp_sensor"),
            show: le,
            secondary: (t) => K(e, t.temperature_entity),
            value: (t) => t.max_temperature != null ? `${nt(e, t.temperature_entity)} · max ${t.max_temperature} °C` : nt(e, t.temperature_entity),
            fields: [
              { key: "temperature_entity", kind: "entity", domains: ["sensor"] },
              { key: "max_temperature", kind: "number", nullable: !0, unit: "°C" },
              { key: "boiler_volume_l", kind: "number", unit: "l", step: 10, helper: o("f.boiler_volume_l.help"), show: (t) => !!t.temperature_entity },
              { key: "boiler_target_temperature", kind: "number", nullable: !0, unit: "°C", helper: o("f.boiler_target_temperature.help"), show: (t) => !!t.temperature_entity }
            ]
          },
          {
            icon: "mdi:battery-charging",
            title: o("f.ev_soc_entity"),
            show: U,
            secondary: (t) => t.ev_soc_entity ? K(e, t.ev_soc_entity) : Z(t) ? o("detail.from_proxy") : o("detail.not_set"),
            value: (t, i) => (i == null ? void 0 : i.soc) != null ? `${Math.round(i.soc)}%` : "",
            fields: [
              { key: "ev_soc_entity", kind: "entity", domains: ["sensor"] },
              { key: "ev_charge_limit_entity", kind: "entity", domains: ["sensor", "number", "input_number"], show: (t) => !Z(t) }
            ]
          }
        ]
      },
      {
        title: o("f.section.battery"),
        show: H,
        rows: [
          {
            icon: "mdi:battery-charging-high",
            title: o("detail.bat_power"),
            secondary: () => o("detail.bat_power_sub"),
            value: (t) => `↑ ${j(t.bat_max_charge_w)} · ↓ ${j(t.bat_max_discharge_w)}`,
            fields: [
              { key: "bat_max_charge_w", kind: "number", unit: "W", step: 100 },
              { key: "bat_max_discharge_w", kind: "number", unit: "W", step: 100 },
              { key: "bat_deadband_w", kind: "number", unit: "W", step: 10, helper: o("f.bat_deadband_w.help") }
            ]
          },
          {
            icon: "mdi:battery-10",
            title: o("detail.bat_limits"),
            secondary: (t) => o("detail.bat_limits_sub").replace("{min}", Ve(t.bat_min_soc)).replace("{max}", Ve(t.bat_max_soc)),
            value: (t) => `${Ve(t.bat_min_soc)} – ${Ve(t.bat_max_soc)}`,
            fields: [
              { key: "bat_min_soc", kind: "number", unit: "%", helper: o("f.bat_min_soc.help") },
              { key: "bat_max_soc", kind: "number", unit: "%" },
              { key: "bat_target_soc", kind: "number", unit: "%", helper: o("f.bat_target_soc.help") }
            ]
          },
          {
            icon: "mdi:home-lightning-bolt-outline",
            title: o("f.bat_discharge_for"),
            secondary: () => o("detail.bat_for_help"),
            value: (t) => o(`f.bat_for.${t.bat_discharge_for}`),
            fields: [{
              key: "bat_discharge_for",
              kind: "select",
              options: ["house", "house_switch", "all"].map((t) => ({ value: t, label: o(`f.bat_for.${t}`) }))
            }]
          },
          { icon: "mdi:transmission-tower", title: o("f.bat_peak_support"), secondary: () => o("detail.bat_peak_help"), toggle: "bat_peak_support" },
          {
            icon: "mdi:battery-lock-outline",
            title: o("f.bat_peak_min_soc"),
            show: (t) => !!t.bat_peak_support,
            secondary: () => o("detail.bat_peak_min_help"),
            value: (t) => Ve(t.bat_peak_min_soc),
            fields: [{ key: "bat_peak_min_soc", kind: "number", unit: "%" }]
          }
        ]
      },
      {
        title: o("f.section.ev"),
        show: U,
        rows: [
          {
            icon: "mdi:current-ac",
            title: o("detail.current"),
            secondary: (t) => `${t.ev_phases} ${o("detail.phase")} · ${o("detail.step")} ${t.ev_current_step_interval_s} s`,
            value: (t) => `${t.ev_min_current}–${t.ev_max_current} A`,
            fields: [
              { key: "ev_phases", kind: "select", options: [{ value: "1", label: "1" }, { value: "3", label: "3" }] },
              { key: "ev_min_current", kind: "number", unit: "A" },
              { key: "ev_max_current", kind: "number", unit: "A" },
              { key: "ev_on_current", kind: "number", unit: "A", nullable: !0, helper: o("f.ev_on_current.help") },
              { key: "ev_current_step_interval_s", kind: "number", unit: "s" }
            ]
          },
          {
            icon: "mdi:car-battery",
            title: o("f.ev_battery_kwh"),
            secondary: (t, i) => i != null && i.battery_kwh_learned ? o("detail.battery_learned").replace("{kwh}", `${i.battery_kwh_learned} kWh`) : (i == null ? void 0 : i.battery_kwh_source) === "car" && i.battery_kwh ? o("detail.battery_car").replace("{kwh}", `${i.battery_kwh} kWh`) : o("detail.battery_learning"),
            value: (t, i) => t.ev_battery_kwh ? `${t.ev_battery_kwh} kWh` : i != null && i.battery_kwh_learned ? `${i.battery_kwh_learned} kWh (${o("detail.learned")})` : "–",
            fields: [{ key: "ev_battery_kwh", kind: "number", nullable: !0, unit: "kWh" }]
          },
          {
            icon: "mdi:battery-alert-variant-outline",
            title: o("f.ev_min_soc"),
            secondary: () => o("detail.min_soc_help"),
            value: (t) => t.ev_min_soc != null ? `${t.ev_min_soc}%` : o("detail.off"),
            fields: [{ key: "ev_min_soc", kind: "number", nullable: !0, unit: "%" }]
          }
        ]
      },
      {
        title: o("detail.behaviour"),
        show: bt,
        rows: [
          {
            icon: "mdi:timer-play-outline",
            title: o("detail.start_stop"),
            secondary: (t) => o("detail.start_stop_sub").replace("{start}", rt(t.start_delay_s)).replace("{stop}", rt(t.stop_delay_s)),
            value: (t) => `+${t.start_margin_w} W`,
            fields: [
              { key: "start_delay_s", kind: "number", unit: "s" },
              { key: "stop_delay_s", kind: "number", unit: "s" },
              { key: "start_margin_w", kind: "number", unit: "W" }
            ]
          },
          {
            icon: "mdi:timer-lock-outline",
            title: o("detail.min_times"),
            secondary: (t) => `${o("detail.on")} ${rt(t.min_on_s)} · ${o("detail.off_short")} ${rt(t.min_off_s)}`,
            fields: [
              { key: "min_on_s", kind: "number", unit: "s" },
              { key: "min_off_s", kind: "number", unit: "s" }
            ]
          },
          {
            icon: "mdi:transmission-tower-import",
            title: o("f.allowed_import_w"),
            secondary: () => o("detail.allowed_import_help"),
            value: (t) => j(t.allowed_import_w),
            fields: [{ key: "allowed_import_w", kind: "number", unit: "W", step: 50 }]
          },
          { icon: "mdi:chart-bell-curve-cumulative", title: o("f.peak_shed"), secondary: () => o("detail.peak_shed_help"), toggle: "peak_shed" }
        ]
      },
      {
        title: o("f.section.night"),
        meta: (t) => t.mode === "solar_night" ? "" : o("detail.night_inactive"),
        rows: [
          {
            icon: "mdi:weather-night",
            title: o("detail.night_when"),
            secondary: (t) => H(t) ? o("detail.night_when_bat").replace("{soc}", String(t.bat_target_soc)) : U(t) && (t.ev_soc_entity || Z(t)) ? o("detail.night_when_soc").replace("{soc}", String(t.ev_target_soc)) : t.night_min_temperature != null ? o("detail.night_when_temp").replace("{t}", String(t.night_min_temperature)) : o("detail.night_when_kwh").replace("{kwh}", String(t.night_min_solar_kwh)),
            fields: [
              { key: "night_min_solar_kwh", kind: "number", unit: "kWh", step: 0.1, show: (t) => le(t) || U(t) && !(t.ev_soc_entity || Z(t)) },
              { key: "night_min_temperature", kind: "number", unit: "°C", nullable: !0, show: le },
              { key: "bat_target_soc", kind: "number", unit: "%", show: H },
              { key: "ev_target_soc", kind: "number", unit: "%", show: U }
            ]
          },
          {
            icon: "mdi:battery-arrow-up-outline",
            title: o("detail.night_amount"),
            show: le,
            value: (t) => t.night_target_kwh ? w(t.night_target_kwh, 1) : o("detail.until_full"),
            fields: [{ key: "night_target_kwh", kind: "number", unit: "kWh", step: 0.1 }]
          },
          {
            icon: "mdi:weather-sunny-alert",
            title: o("detail.forecast_skip"),
            secondary: () => o("detail.forecast_skip_help"),
            value: (t) => t.night_skip_forecast_kwh ? `> ${t.night_skip_forecast_kwh} kWh` : o("detail.off"),
            fields: [{ key: "night_skip_forecast_kwh", kind: "number", unit: "kWh", nullable: !0, step: 0.5 }]
          }
        ]
      },
      {
        title: o("f.section.plan"),
        show: bt,
        meta: () => {
          var t;
          return (t = this.live) != null && t.plan_active ? "" : o("detail.plan_trial");
        },
        rows: [
          {
            icon: "mdi:water-thermometer-outline",
            title: o("detail.plan_need"),
            show: le,
            secondary: (t, i) => t.temperature_entity ? o("detail.plan_need_temp") : t.plan_need_kwh ? o("detail.plan_need_set") : i != null && i.need_learned_kwh ? o("detail.plan_need_learned").replace("{kwh}", w(i.need_learned_kwh, 1)) : o("detail.plan_need_learning"),
            value: (t, i) => t.plan_need_kwh ? w(t.plan_need_kwh, 1) : i != null && i.need_learned_kwh ? w(i.need_learned_kwh, 1) : "",
            fields: [{ key: "plan_need_kwh", kind: "number", nullable: !0, unit: "kWh", step: 0.1, helper: o("f.plan_need_kwh.help") }]
          },
          { icon: "mdi:car-clock", title: o("f.ev_departure_enabled"), secondary: () => o("detail.departure_help"), toggle: "ev_departure_enabled", show: U },
          {
            icon: "mdi:clock-outline",
            title: o("detail.departure"),
            show: (t) => U(t) && !!t.ev_departure_enabled,
            value: (t) => `${t.ev_departure_time} · ${t.ev_departure_soc}%`,
            secondary: (t) => {
              const i = (t.ev_departure_days ?? []).map(Number);
              return i.length === 7 ? o("detail.every_day") : i.sort().map((s) => o(`day.${s}`)).join(", ");
            },
            fields: [
              { key: "ev_departure_time", kind: "time" },
              { key: "ev_departure_soc", kind: "number", unit: "%", step: 5 },
              { key: "ev_departure_days", kind: "multi", options: [0, 1, 2, 3, 4, 5, 6].map((t) => ({ value: String(t), label: o(`day.${t}`) })) }
            ]
          },
          {
            icon: "mdi:calendar-check-outline",
            title: (a = this.live) != null && a.plan_active ? o("detail.plan_now") : o("detail.plan_would"),
            show: () => {
              var t;
              return !!((t = this.live) != null && t.plan);
            },
            secondary: () => {
              var r;
              const t = (r = this.live) == null ? void 0 : r.plan;
              if (!t) return "";
              const i = (n) => new Date(n * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), s = o("detail.plan_now_sub").replace("{need}", w(t.need_kwh, 1)).replace("{sun}", w(t.solar_kwh, 1));
              return t.grid_kwh > 0.01 ? `${s} · ${o("plan.grid_at").replace("{kwh}", w(t.grid_kwh, 1)).replace("{from}", i(t.grid_from)).replace("{to}", i(t.grid_to))}` : s;
            }
          }
        ]
      },
      {
        title: o("f.section.legionella"),
        show: le,
        rows: [
          { icon: "mdi:bacteria-outline", title: o("f.legionella_enabled"), secondary: () => o("f.legionella.hint"), toggle: "legionella_enabled" },
          {
            icon: "mdi:thermometer-high",
            title: o("detail.legionella_rule"),
            show: (t) => !!t.legionella_enabled,
            value: (t) => `${t.legionella_temperature} °C / ${t.legionella_interval_days} d`,
            fields: [
              { key: "legionella_temperature", kind: "number", unit: "°C" },
              { key: "legionella_interval_days", kind: "number", unit: o("detail.days") }
            ]
          }
        ]
      }
    ];
  }
  _openDialog(e, a) {
    this._draft = { ...this.load }, this._error = "", this._dialog = { title: e, fields: a };
  }
  async _save(e) {
    this._busy = !0, this._error = "";
    try {
      const a = await na(this.hass, { ...this.load, ...e });
      this.dispatchEvent(new CustomEvent("load-saved", { detail: { load: a.load, renamed: a.load.name !== this.load.name }, bubbles: !0, composed: !0 })), this._dialog = null;
    } catch (a) {
      this._error = (a == null ? void 0 : a.message) ?? String(a);
    } finally {
      this._busy = !1;
    }
  }
  async _delete() {
    if (!this._confirmDelete) {
      this._confirmDelete = !0;
      return;
    }
    await La(this.hass, this.load.id), this.dispatchEvent(new CustomEvent("load-deleted", { detail: { id: this.load.id }, bubbles: !0, composed: !0 }));
  }
  _move(e) {
    this.dispatchEvent(new CustomEvent("move-load", { detail: { id: this.load.id, delta: e }, bubbles: !0, composed: !0 }));
  }
  _hero() {
    const e = this.load, a = this.live, [t, i] = ua(H(e) ? Math.abs((a == null ? void 0 : a.power_w) ?? 0) : (a == null ? void 0 : a.power_w) ?? 0), s = H(e) && a ? a.power_w > 1 ? "mdi:arrow-up-bold" : a.power_w < -1 ? "mdi:arrow-down-bold" : "" : "", r = (a == null ? void 0 : a.reason) ?? "idle", n = Ke(r), p = e.icon || be(e.type), d = U(e) ? e.ev_max_current * 230 * e.ev_phases : H(e) ? Math.max(e.bat_max_charge_w, e.bat_max_discharge_w) : e.nominal_power_w, c = a != null && a.kwh_today ? (a.solar_kwh_today ?? 0) / a.kwh_today : null;
    return l`<div class="card hero">
      <div class="hero-head">
        <div class="hero-ic ${a != null && a.is_on && ((a == null ? void 0 : a.power_w) ?? 0) > 1 ? "active" : ""}"><ha-icon .icon=${p}></ha-icon></div>
        <div>
          <div class="hero-name">${e.name}
            <button class="icon" title=${o("load.edit")} @click=${() => this._openDialog(o("detail.name_icon"), [
      { key: "name", kind: "text" },
      { key: "icon", kind: "text", helper: o("f.icon.help") }
    ])}><ha-icon icon="mdi:pencil"></ha-icon></button>
          </div>
          <div class="hero-sub"><span class="status ${n}">${o(`reason.${r}`)}</span> · ${o(`type.${e.type}`)}</div>
        </div>
      </div>
      <div class="big">${s ? l`<ha-icon class="dir" .icon=${s}></ha-icon>` : h}<span class="v">${t}</span><span class="u">${i}</span></div>
      <sm-sparkline .points=${this.spark} .max=${d} .height=${90} .label=${o("detail.last_6h")}></sm-sparkline>
      <div class="info">
        ${(a == null ? void 0 : a.temperature) != null ? l`<span><ha-icon icon="mdi:thermometer"></ha-icon>${a.temperature.toFixed(1)} °C</span>` : h}
        ${(a == null ? void 0 : a.soc) != null ? l`<span><ha-icon icon="mdi:battery-charging"></ha-icon>${Math.round(a.soc)}%</span>` : h}
        ${(a == null ? void 0 : a.current_a) != null && U(e) ? l`<span><ha-icon icon="mdi:current-ac"></ha-icon>${Math.round(a.current_a)} A</span>` : h}
        <span><ha-icon icon="mdi:lightning-bolt"></ha-icon>${w((a == null ? void 0 : a.kwh_today) ?? 0, 1)} ${H(e) ? o("load.charged_today") : o("load.today")}</span>
        ${H(e) ? l`<span><ha-icon icon="mdi:home-export-outline"></ha-icon>${w((a == null ? void 0 : a.discharge_kwh_today) ?? 0, 1)} ${o("load.discharged")}</span>` : h}
        ${c !== null ? l`<span><ha-icon icon="mdi:white-balance-sunny"></ha-icon>${Math.round(c * 100)}% ${o("load.from_solar")}</span>` : h}
      </div>
      <hr />
      <div class="mode">
        <div class="l">${o("f.mode")}</div>
        <sm-segmented .options=${ma(e.type)} .value=${e.mode}
          @value-changed=${(m) => this.dispatchEvent(new CustomEvent("set-mode", { detail: { id: e.id, mode: m.detail.value }, bubbles: !0, composed: !0 }))}></sm-segmented>
        <div class="d">${o(`${Pt(e.mode, e.type)}.desc`)}</div>
      </div>
    </div>`;
  }
  _controlCard() {
    const e = this.load;
    return l`<div class="card list">
      <sm-list-row icon="mdi:power" variant="primary" .heading=${o("f.enabled")} .secondary=${o("detail.enabled_help")}>
        <sm-toggle .checked=${e.enabled} @change=${(a) => this._save({ enabled: a.detail.checked })}></sm-toggle>
      </sm-list-row>
      <sm-list-row icon="mdi:sort-numeric-ascending" .heading=${o("detail.priority")}
        .secondary=${o("detail.priority_sub").replace("{n}", String(this.priority)).replace("{c}", String(this.count))}>
        <button class="icon" ?disabled=${this.priority <= 1} @click=${() => this._move(-1)}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
        <button class="icon" ?disabled=${this.priority >= this.count} @click=${() => this._move(1)}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
      </sm-list-row>
      <sm-list-row icon="mdi:chart-line" .heading=${o("load.analytics")} .secondary=${o("detail.analytics_sub")} clickable
        @row-click=${() => this.dispatchEvent(new CustomEvent("open-analytics", { detail: { id: e.id }, bubbles: !0, composed: !0 }))}></sm-list-row>
      <sm-list-row icon="mdi:delete-outline" variant="danger" .heading=${this._confirmDelete ? o("load.delete_confirm") : o("load.delete")}
        clickable @row-click=${this._delete}></sm-list-row>
    </div>`;
  }
  _section(e) {
    const a = this.load;
    if (e.show && !e.show(a)) return h;
    const t = e.rows.filter((i) => !i.show || i.show(a));
    return l`<div class="card list">
      <div class="card-head"><h2>${e.title}</h2>${e.meta && e.meta(a) ? l`<span class="meta">${e.meta(a)}</span>` : h}</div>
      ${t.map(
      (i) => {
        var s, r, n;
        return i.toggle ? l`<sm-list-row .icon=${i.icon} .heading=${i.title} .secondary=${((s = i.secondary) == null ? void 0 : s.call(i, a, this.live)) ?? ""}>
              <sm-toggle .checked=${!!a[i.toggle]} @change=${(p) => this._save({ [i.toggle]: p.detail.checked })}></sm-toggle>
            </sm-list-row>` : l`<sm-list-row .icon=${i.icon} .heading=${i.title} .secondary=${((r = i.secondary) == null ? void 0 : r.call(i, a, this.live)) ?? ""} .value=${((n = i.value) == null ? void 0 : n.call(i, a, this.live)) ?? ""}
              clickable @row-click=${() => this._openDialog(i.title, i.fields ?? [])}></sm-list-row>`;
      }
    )}
    </div>`;
  }
  render() {
    const e = this._sections;
    return l`
      <div class="layout">
        <div class="col">${this._hero()}${this._controlCard()}</div>
        <div class="col">${e.map((a) => this._section(a))}</div>
      </div>
      ${this._dialog ? l`<sm-dialog .heading=${this._dialog.title} .busy=${this._busy} .error=${this._error}
            @closed=${() => this._dialog = null} @save=${() => this._save(this._draft)}>
            <sm-form .hass=${this.hass} .fields=${this._dialog.fields} .data=${this._draft}
              @value-changed=${(a) => this._draft = { ...this._draft, [a.detail.key]: a.detail.value }}></sm-form>
          </sm-dialog>` : h}
    `;
  }
};
R.styles = [
  W,
  oe,
  E`
      :host { display: block; }
      .layout { display: grid; grid-template-columns: minmax(0, 420px) minmax(0, 1fr); gap: 16px; align-items: start; }
      @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
      .col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      .hero { overflow: hidden; }
      .hero-head { display: flex; align-items: center; gap: 12px; padding: 20px 20px 0; }
      .hero-ic { width: 40px; height: 40px; border-radius: 50%; background: var(--sm-fill); display: grid; place-items: center; --mdc-icon-size: 22px; color: var(--secondary-text-color); }
      .hero-ic.active { color: var(--sm-solar); }
      .hero-name { font-size: 17px; font-weight: 500; display: flex; align-items: center; gap: 4px; }
      .hero-name button.icon { width: 32px; height: 32px; --mdc-icon-size: 18px; color: var(--secondary-text-color); }
      .hero-sub { font-size: 13px; color: var(--secondary-text-color); }
      .big { display: flex; align-items: flex-start; gap: 6px; padding: 8px 20px 0; }
      .big .v { font-size: 64px; font-weight: 300; line-height: 1.05; letter-spacing: -1.5px; font-variant-numeric: tabular-nums; }
      .big .dir { --mdc-icon-size: 30px; margin-top: 18px; color: var(--secondary-text-color); }
      .big .u { font-size: 22px; color: var(--secondary-text-color); margin-top: 8px; }
      .info { display: flex; flex-wrap: wrap; gap: 6px 14px; padding: 8px 20px 0; font-size: 13px; color: var(--secondary-text-color); --mdc-icon-size: 15px; }
      .info span { display: inline-flex; align-items: center; gap: 4px; }
      .status { --mdc-icon-size: 15px; }
      .status.solar { color: var(--sm-solar-text); }
      .status.grid { color: var(--sm-grid-text); }
      .status.warn { color: var(--sm-warn-text); }
      .status.ok { color: var(--sm-ok-text); }
      hr { border: none; border-top: 1px solid var(--sm-border); margin: 16px 20px; }
      .mode { padding: 0 20px 20px; }
      .mode .l { font-size: 13px; color: var(--secondary-text-color); margin-bottom: 8px; }
      .mode .d { font-size: 13px; color: var(--secondary-text-color); margin-top: 8px; }
      .list { padding-bottom: 8px; }
      .list .card-head { padding-bottom: 4px; }
    `
];
G([
  _({ attribute: !1 })
], R.prototype, "hass", 2);
G([
  _({ attribute: !1 })
], R.prototype, "load", 2);
G([
  _({ attribute: !1 })
], R.prototype, "live", 2);
G([
  _({ attribute: !1 })
], R.prototype, "spark", 2);
G([
  _({ type: Number })
], R.prototype, "priority", 2);
G([
  _({ type: Number })
], R.prototype, "count", 2);
G([
  b()
], R.prototype, "_dialog", 2);
G([
  b()
], R.prototype, "_draft", 2);
G([
  b()
], R.prototype, "_busy", 2);
G([
  b()
], R.prototype, "_error", 2);
G([
  b()
], R.prototype, "_confirmDelete", 2);
R = G([
  D("sm-load-detail")
], R);
var Ss = Object.defineProperty, As = Object.getOwnPropertyDescriptor, Me = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? As(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && Ss(a, t, s), s;
};
const Gt = { DEBUG: 10, INFO: 20, WARNING: 30, ERROR: 40, CRITICAL: 50 }, qt = (e) => {
  const a = new Date(e * 1e3), t = (i, s = 2) => String(i).padStart(s, "0");
  return `${t(a.getDate())}/${t(a.getMonth() + 1)} ${t(a.getHours())}:${t(a.getMinutes())}:${t(a.getSeconds())}`;
};
let se = class extends z {
  constructor() {
    super(...arguments), this._data = null, this._level = "all", this._query = "", this._msg = "", this._auto = !0, this._load = () => this._run(() => Ka(this.hass));
  }
  connectedCallback() {
    super.connectedCallback(), this._load(), this._timer = window.setInterval(() => this._auto && this._load(), 5e3);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), window.clearInterval(this._timer);
  }
  async _run(e) {
    try {
      this._data = await e();
    } catch (a) {
      this._msg = (a == null ? void 0 : a.message) ?? String(a);
    }
  }
  _filtered() {
    var t;
    const e = this._level === "all" ? 0 : Gt[this._level] ?? 0, a = this._query.trim().toLowerCase();
    return (((t = this._data) == null ? void 0 : t.entries) ?? []).filter((i) => (Gt[i.level] ?? 0) >= e).filter((i) => !a || i.message.toLowerCase().includes(a) || i.source.toLowerCase().includes(a)).reverse();
  }
  async _copy() {
    const e = this._filtered().slice().reverse().map((a) => `${qt(a.ts)} ${a.level} [${a.source}] ${a.message}`).join(`
`);
    try {
      await navigator.clipboard.writeText(e), this._msg = o("logs.copied");
    } catch {
      this._msg = o("logs.copy_failed");
    }
    window.setTimeout(() => this._msg = "", 3e3);
  }
  render() {
    var t, i;
    const e = this._filtered(), a = ((t = this._data) == null ? void 0 : t.entries.length) ?? 0;
    return l`
      <div class="row">
        <div class="grow">
          <div class="lbl">${o("logs.verbose")}</div>
          <div class="help">${o("logs.verbose.help")}</div>
        </div>
        <sm-toggle ?checked=${((i = this._data) == null ? void 0 : i.verbose) ?? !1}
          @change=${(s) => this._run(() => Ja(this.hass, s.detail.checked))}></sm-toggle>
      </div>
      <div class="row">
        <sm-segmented size="sm" .value=${this._level}
          .options=${["all", "INFO", "WARNING", "ERROR"].map((s) => ({ value: s, label: o(`logs.level.${s}`) }))}
          @value-changed=${(s) => {
      s.stopPropagation(), this._level = s.detail.value;
    }}></sm-segmented>
        <input class="search" type="search" placeholder=${o("logs.search")} .value=${this._query}
          @input=${(s) => this._query = s.target.value} />
      </div>
      <div class="row actions">
        <button class="text" @click=${this._load}>${o("logs.refresh")}</button>
        <button class="text" ?disabled=${!e.length} @click=${this._copy}>${o("logs.copy")}</button>
        <button class="text" ?disabled=${!a} @click=${() => this._run(() => Ya(this.hass))}>${o("logs.clear")}</button>
        <label class="help"><input type="checkbox" .checked=${this._auto}
          @change=${(s) => this._auto = s.target.checked} /> ${o("logs.auto")}</label>
        <span class="muted">${this._msg || o("logs.count").replace("{n}", String(e.length)).replace("{t}", String(a))}</span>
      </div>
      <div class="log">
        ${e.length ? e.map(
      (s) => l`<div class="e"><span class="ts">${qt(s.ts)}</span><span class="lv ${s.level}">${s.level}</span>
                <span class="m"><span class="src">[${s.source}]</span> ${s.message}</span></div>`
    ) : l`<div class="empty">${this._data ? o("logs.empty") : o("logs.loading")}</div>`}
      </div>
    `;
  }
};
se.styles = [
  W,
  oe,
  E`
      :host { display: block; }
      .row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
      .row .grow { flex: 1; min-width: 0; }
      .lbl { font-size: 14px; }
      .help { font-size: 12px; color: var(--secondary-text-color); }
      input.search {
        font: inherit; font-size: 14px; flex: 1; min-width: 140px; padding: 8px 12px; box-sizing: border-box;
        border: 1px solid var(--sm-border-strong); border-radius: var(--sm-radius-sm);
        background: var(--sm-surface); color: var(--primary-text-color);
      }
      .actions { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; }
      .actions .muted { font-size: 12px; margin-left: auto; }
      .log {
        font-family: var(--code-font-family, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
        font-size: 12px; line-height: 1.45; max-height: 60vh; overflow: auto;
        border: 1px solid var(--sm-border); border-radius: var(--sm-radius-sm); background: var(--sm-fill);
      }
      .e { display: grid; grid-template-columns: auto auto 1fr; gap: 8px; padding: 4px 8px; border-bottom: 1px solid var(--sm-border); }
      .e:last-child { border-bottom: none; }
      .ts { color: var(--secondary-text-color); white-space: nowrap; }
      .lv { font-weight: 600; white-space: nowrap; }
      .lv.DEBUG { color: var(--secondary-text-color); }
      .lv.WARNING { color: var(--sm-warn-text); }
      .lv.ERROR, .lv.CRITICAL { color: var(--sm-err-text); }
      .m { white-space: pre-wrap; word-break: break-word; min-width: 0; }
      .src { color: var(--secondary-text-color); }
      .empty { padding: 16px; text-align: center; color: var(--secondary-text-color); font-family: inherit; }
    `
];
Me([
  _({ attribute: !1 })
], se.prototype, "hass", 2);
Me([
  b()
], se.prototype, "_data", 2);
Me([
  b()
], se.prototype, "_level", 2);
Me([
  b()
], se.prototype, "_query", 2);
Me([
  b()
], se.prototype, "_msg", 2);
Me([
  b()
], se.prototype, "_auto", 2);
se = Me([
  D("sm-logs")
], se);
var js = Object.defineProperty, Ms = Object.getOwnPropertyDescriptor, V = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? Ms(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && js(a, t, s), s;
};
const N = (e) => e.price_mode === "spot", xt = (e) => N(e) && e.spot_period !== "quarter", de = () => `${De()}/kWh`, zs = ["measure", "control", "info", "system"], pt = (e) => e == null ? "–" : `${e.toFixed(1)} kWh`, Zt = (e) => !!(e.forecast_ev_priority || e.forecast_ev_floor_pause), X = (e, a) => a.map((t) => ({ value: t, label: o(`s.${e}.${t}`) })), wt = (e, a) => {
  var t;
  return a ? ((t = e.states[a]) == null ? void 0 : t.attributes.friendly_name) ?? a : o("detail.not_set");
}, Ps = (e) => {
  var a;
  return Object.keys(((a = e.services) == null ? void 0 : a.notify) ?? {}).filter((t) => !["send_message", "persistent_notification"].includes(t)).sort((t, i) => Number(i.startsWith("mobile_app_")) - Number(t.startsWith("mobile_app_")) || t.localeCompare(i)).map((t) => ({
    value: `notify.${t}`,
    label: t.startsWith("mobile_app_") ? `📱 ${t.slice(11).replace(/_/g, " ")}` : t.replace(/_/g, " ")
  }));
}, Es = (e, a) => [
  // Meten
  {
    id: "meter",
    group: "measure",
    icon: "mdi:meter-electric-outline",
    fields: [
      { key: "grid_mode", kind: "select", options: X("grid_mode", ["single", "split"]) },
      { key: "grid_power_entity", kind: "entity", domains: ["sensor"], show: (t) => t.grid_mode !== "split" },
      { key: "grid_sign", kind: "select", options: X("grid_sign", ["import_positive", "export_positive"]), show: (t) => t.grid_mode !== "split" },
      { key: "grid_import_entity", kind: "entity", domains: ["sensor"], show: (t) => t.grid_mode === "split" },
      { key: "grid_export_entity", kind: "entity", domains: ["sensor"], show: (t) => t.grid_mode === "split" },
      { key: "voltage", kind: "number", unit: "V" }
    ],
    summary: (t, i) => wt(i, t.grid_mode === "split" ? t.grid_import_entity : t.grid_power_entity)
  },
  {
    id: "pv",
    group: "measure",
    icon: "mdi:solar-power-variant",
    fields: [{ key: "pv_power_entity", kind: "entity", domains: ["sensor"], helper: o("s.pv_power_entity.help") }],
    summary: (t, i) => wt(i, t.pv_power_entity)
  },
  {
    id: "counters",
    group: "measure",
    icon: "mdi:counter",
    fields: [
      { key: "grid_import_energy_entity", kind: "entity", domains: ["sensor"] },
      { key: "grid_export_energy_entity", kind: "entity", domains: ["sensor"] },
      { key: "pv_energy_entity", kind: "entity", domains: ["sensor"] },
      { key: "backfill_enabled", kind: "bool", helper: o("s.backfill_enabled.help") }
    ],
    summary: (t) => {
      const i = ["grid_import_energy_entity", "grid_export_energy_entity", "pv_energy_entity"].filter((s) => t[s]).length;
      return i ? o("s.counters.summary").replace("{n}", String(i)) : o("detail.not_set");
    }
  },
  // Slim sturen
  {
    id: "general",
    group: "control",
    icon: "mdi:power",
    fields: [{ key: "enabled", kind: "bool", helper: o("s.enabled.help") }],
    summary: (t) => t.enabled ? o("s.enabled") : o("site.disabled")
  },
  {
    id: "forecast",
    group: "control",
    icon: "mdi:weather-partly-cloudy",
    fields: [
      { key: "pv_forecast_remaining_entity", kind: "entity", domains: ["sensor"], helper: o("s.pv_forecast_remaining_entity.help") },
      { key: "pv_forecast_today_entity", kind: "entity", domains: ["sensor"], helper: o("s.pv_forecast_today_entity.help") },
      { key: "pv_forecast_tomorrow_entity", kind: "entity", domains: ["sensor"], helper: o("s.pv_forecast_tomorrow_entity.help") },
      { key: "forecast_ev_priority", kind: "bool", helper: o("s.forecast_ev_priority.help") },
      { key: "forecast_ev_floor_pause", kind: "bool", helper: o("s.forecast_ev_floor_pause.help") },
      { key: "forecast_ev_floor_kwh", kind: "number", unit: "kWh", step: 0.5, helper: o("s.forecast_ev_floor_kwh.help"), show: (t) => !!t.forecast_ev_floor_pause },
      { key: "forecast_factor_auto", kind: "bool", helper: o("s.forecast_factor_auto.help") },
      { key: "forecast_factor_pct", kind: "number", unit: "%", step: 5, helper: o("s.forecast_factor_pct.help"), show: (t) => Zt(t) && !t.forecast_factor_auto },
      { key: "forecast_house_kwh", kind: "number", unit: "kWh", step: 0.5, helper: o("s.forecast_house_kwh.help"), show: Zt }
    ],
    summary: (t, i, s) => {
      const r = s == null ? void 0 : s.forecast;
      return (r == null ? void 0 : r.remaining_kwh) != null ? o("s.forecast.summary").replace("{kwh}", pt(r.remaining_kwh)) : t.pv_forecast_remaining_entity || t.pv_forecast_today_entity ? wt(i, t.pv_forecast_remaining_entity || t.pv_forecast_today_entity) : o("detail.not_set");
    }
  },
  {
    id: "planning",
    group: "control",
    icon: "mdi:calendar-clock",
    fields: [
      { key: "plan_enabled", kind: "bool", helper: o("s.plan_enabled.help") },
      { key: "plan_boiler_night", kind: "bool", helper: o("s.plan_boiler_night.help") },
      { key: "plan_ev", kind: "bool", helper: o("s.plan_ev.help") },
      { key: "plan_battery_night", kind: "bool", helper: o("s.plan_battery_night.help") },
      { key: "plan_peak_spread", kind: "bool", helper: o("s.plan_peak_spread.help") },
      { key: "plan_use_prices", kind: "bool", helper: o("s.plan_use_prices.help") },
      { key: "plan_learn_base", kind: "bool", helper: o("s.plan_learn_base.help") },
      { key: "plan_base_w", kind: "number", unit: "W", step: 50, show: (t) => !t.plan_learn_base },
      { key: "plan_pv_estimate", kind: "select", options: X("plan_pv_estimate", ["pv_estimate", "pv_estimate10"]), helper: o("s.plan_pv_estimate.help") },
      { key: "forecast_factor_pct", kind: "number", unit: "%", step: 5, helper: o("s.forecast_factor_pct.help"), show: (t) => !t.forecast_factor_auto },
      { key: "plan_horizon_h", kind: "number", unit: "u", step: 6, helper: o("s.plan_horizon_h.help") }
    ],
    summary: (t, i, s) => {
      var n;
      if (!t.plan_enabled) return o("s.planning.trial");
      const r = Object.values(((n = s == null ? void 0 : s.plan) == null ? void 0 : n.loads) ?? {}).filter((p) => p.grid_kwh > 0.01).length;
      return r ? o("s.planning.summary").replace("{n}", String(r)) : o("s.planning.on");
    }
  },
  {
    id: "peak",
    group: "control",
    icon: "mdi:chart-bell-curve-cumulative",
    fields: [
      { key: "peak_guard_enabled", kind: "bool", helper: o("s.peak.help") },
      { key: "peak_limit_w", kind: "number", unit: "W", step: 100, show: (t) => t.peak_guard_enabled },
      { key: "peak_margin_w", kind: "number", unit: "W", step: 50, show: (t) => t.peak_guard_enabled },
      { key: "peak_follow_month_max", kind: "bool", helper: o("s.peak_follow.help"), show: (t) => t.peak_guard_enabled }
    ],
    summary: (t) => t.peak_guard_enabled ? `${(t.peak_limit_w / 1e3).toFixed(1)} kW` : o("detail.off")
  },
  {
    id: "night",
    group: "control",
    icon: "mdi:weather-night",
    fields: [
      { key: "night_start", kind: "time" },
      { key: "night_end", kind: "time" }
    ],
    summary: (t) => `${t.night_start} – ${t.night_end}`
  },
  {
    id: "cheap",
    group: "control",
    icon: "mdi:cash-minus",
    fields: [
      { key: "negative_price_on", kind: "bool", helper: o("s.negative_price_on.help") },
      { key: "negative_price_threshold", kind: "number", unit: de(), step: 0.01, helper: o("s.negative_price_threshold.help"), show: (t) => !!t.negative_price_on }
    ],
    summary: (t) => t.negative_price_on ? `≤ ${F(t.negative_price_threshold ?? 0)}` : o("detail.off")
  },
  {
    id: "vacation",
    group: "control",
    icon: "mdi:palm-tree",
    fields: [
      { key: "vacation_enabled", kind: "bool", helper: o("s.vacation_enabled.help") },
      { key: "vacation_until", kind: "date", helper: o("s.vacation_until.help"), show: (t) => !!t.vacation_enabled }
    ],
    summary: (t, i, s) => t.vacation_enabled ? (s != null && s.vacation ? o("s.vacation.active") : o("s.vacation.planned")) + (t.vacation_until ? ` · ${t.vacation_until}` : "") : o("detail.off")
  },
  // Kosten en meldingen
  {
    id: "prices",
    group: "info",
    icon: "mdi:cash-multiple",
    fields: [
      { key: "price_mode", kind: "select", options: X("price_mode", ["fixed", "entity", "spot"]), helper: o("s.price_mode.help") },
      // fixed (also the fallback of the other modes)
      { key: "price_import", kind: "number", unit: de(), step: 0.01, helper: o("s.price_import.help") },
      { key: "price_export", kind: "number", unit: de(), step: 0.01 },
      { key: "price_dual", kind: "bool", helper: o("s.price_dual.help"), show: (t) => (t.price_mode ?? "fixed") === "fixed" },
      { key: "price_import_low", kind: "number", unit: de(), step: 0.01, show: (t) => (t.price_mode ?? "fixed") === "fixed" && !!t.price_dual },
      { key: "price_export_low", kind: "number", unit: de(), step: 0.01, show: (t) => (t.price_mode ?? "fixed") === "fixed" && !!t.price_dual },
      { key: "price_low_start", kind: "time", show: (t) => (t.price_mode ?? "fixed") === "fixed" && !!t.price_dual },
      { key: "price_low_end", kind: "time", show: (t) => (t.price_mode ?? "fixed") === "fixed" && !!t.price_dual },
      { key: "price_low_weekend", kind: "bool", show: (t) => (t.price_mode ?? "fixed") === "fixed" && !!t.price_dual },
      // a price sensor
      { key: "price_import_entity", kind: "entity", domains: ["sensor", "input_number"], helper: o("s.price_import_entity.help"), show: (t) => t.price_mode === "entity" },
      { key: "price_export_entity", kind: "entity", domains: ["sensor", "input_number"], show: (t) => t.price_mode === "entity" },
      // spot prices
      { key: "spot_source", kind: "select", options: X("spot_source", ["nordpool", "entity"]), show: N },
      {
        key: "spot_nordpool_entry",
        kind: "select",
        show: (t) => N(t) && t.spot_source !== "entity",
        options: [{ value: "", label: o("s.spot_nordpool_entry.auto") }].concat(
          ((a == null ? void 0 : a.nordpool) ?? []).map((t) => ({ value: t.entry_id, label: `${t.title} (${(t.areas ?? []).join(", ")})` }))
        ),
        helper: ((a == null ? void 0 : a.nordpool) ?? []).length ? void 0 : o("s.spot_nordpool_entry.none")
      },
      { key: "spot_nordpool_area", kind: "text", helper: o("s.spot_nordpool_area.help"), show: (t) => N(t) && t.spot_source !== "entity" },
      { key: "spot_entity", kind: "entity", domains: ["sensor"], helper: o("s.spot_entity.help"), show: (t) => N(t) && t.spot_source === "entity" },
      { key: "spot_unit", kind: "select", options: X("spot_unit", ["auto", "mwh", "kwh", "ct_kwh"]), show: N },
      { key: "spot_period", kind: "select", options: X("spot_period", ["month", "quarter"]), helper: o("s.spot_period.help"), show: N },
      { key: "spot_import_factor", kind: "number", step: 1e-3, show: N },
      { key: "spot_import_adder", kind: "number", unit: de(), step: 1e-3, show: N },
      { key: "spot_vat_pct", kind: "number", unit: "%", step: 1, show: N },
      { key: "spot_import_fixed", kind: "number", unit: de(), step: 1e-3, helper: o("s.spot_import_fixed.help"), show: N },
      { key: "spot_import_weighting", kind: "select", options: X("spot_import_weighting", ["flat", "consumption"]), show: xt },
      { key: "spot_export_factor", kind: "number", step: 1e-3, show: N },
      { key: "spot_export_adder", kind: "number", unit: de(), step: 1e-3, show: N },
      { key: "spot_export_weighting", kind: "select", options: X("spot_export_weighting", ["solar", "flat"]), show: xt },
      { key: "spot_export_floor_zero", kind: "bool", show: N }
    ],
    summary: (t, i, s) => {
      const r = s == null ? void 0 : s.price, n = o(`s.price_mode.${t.price_mode ?? "fixed"}`);
      return r ? `${F(r.import)} / ${F(r.export)} · ${n}` : n;
    }
  },
  {
    id: "capacity_cost",
    group: "info",
    icon: "mdi:chart-bell-curve",
    fields: [
      { key: "capacity_price_kw_year", kind: "number", unit: `${De()}/kW/j`, step: 0.01, helper: o("s.capacity_price_kw_year.help") },
      { key: "capacity_min_kw", kind: "number", unit: "kW", step: 0.1 }
    ],
    summary: (t, i, s) => t.capacity_price_kw_year ? `${k(s == null ? void 0 : s.capacity_month_eur)} ${o("s.capacity.this_month")}` : o("detail.off")
  },
  {
    id: "savings",
    group: "info",
    icon: "mdi:piggy-bank-outline",
    fields: [
      { key: "saving_offset", kind: "number", unit: De(), step: 1, helper: o("s.saving_offset.help") },
      { key: "install_cost", kind: "number", unit: De(), step: 1, helper: o("s.install_cost.help") },
      { key: "install_date", kind: "date" }
    ],
    summary: (t, i, s) => {
      var r;
      return ((r = s == null ? void 0 : s.savings) == null ? void 0 : r.total_eur) != null ? `${k(s.savings.total_eur, 0)} ${o("s.savings.total")}` : o("detail.not_set");
    }
  },
  {
    id: "notify",
    group: "info",
    icon: "mdi:bell-outline",
    fields: [
      { key: "notify_services", kind: "multi", options: Ps(e), helper: o("s.notify_services.help") },
      { key: "notify_peak", kind: "bool", helper: o("s.notify_peak.help") },
      { key: "notify_ev", kind: "bool", helper: o("s.notify_ev.help") },
      { key: "notify_faults", kind: "bool", helper: o("s.notify_faults.help") },
      { key: "notify_pv", kind: "bool", helper: o("s.notify_pv.help") }
    ],
    summary: (t) => {
      const i = (t.notify_services ?? []).length;
      return i ? o("s.notify.summary").replace("{n}", String(i)) : o("detail.off");
    }
  },
  // Systeem
  {
    id: "data",
    group: "system",
    icon: "mdi:database-outline",
    fields: [],
    summary: () => o("s.cat.data.summary")
  },
  {
    id: "debug",
    group: "system",
    icon: "mdi:bug-outline",
    fields: [],
    summary: () => `${o("s.cat.debug.summary")} · ${o("s.version").replace("{v}", "0.3.1")}`
  }
];
let L = class extends z {
  constructor() {
    super(...arguments), this.site = {}, this.narrow = !1, this._cat = null, this._draft = {}, this._testMsg = "", this._prices = null, this._busy = "", this._msg = "", this._day = new Date(Date.now() - 864e5).toISOString().slice(0, 10), this._confirmClear = !1;
  }
  willUpdate(e) {
    e.has("settings") && (this._draft = { ...this.settings }), this._cat === null && !this.narrow && (this._cat = "meter");
  }
  updated(e) {
    e.has("_cat") && this._cat === "prices" && this._loadPrices();
  }
  async _loadPrices() {
    try {
      this._prices = await Ha(this.hass);
    } catch {
      this._prices = null;
    }
  }
  async _run(e, a) {
    this._busy = e, this._msg = "";
    try {
      this._msg = await a();
    } catch (t) {
      this._msg = (t == null ? void 0 : t.message) ?? String(t);
    } finally {
      this._busy = "";
    }
  }
  /** Price now, the month's average and the fetched months (prices category). */
  _pricePanel() {
    var s, r;
    const e = this._prices, a = (s = this.site) == null ? void 0 : s.price, t = Object.entries((e == null ? void 0 : e.months) ?? {}).reverse(), i = xt(this._draft);
    return l`<div class="price">
      ${a ? l`${o("s.price.now")} <b>${F(a.import)}</b> / <b>${F(a.export)}</b>
        <span class="muted">· ${o(`s.price.source.${a.source}`)}${a.final ? "" : ` · ${o("s.price.provisional")}`}</span><br />` : ""}
      ${N(this._draft) && e ? l`${((r = e.month) == null ? void 0 : r.import) != null ? l`${o("s.price.month_avg")} <b>${F(e.month.spot_avg)}</b> ${o("s.price.spot")} → <b>${F(e.month.import)}</b> / <b>${F(e.month.export)}</b>
                  <span class="muted">(${e.month.quarters} ${o("s.price.quarters")}${e.month.complete ? "" : `, ${o("s.price.provisional")}`})</span><br />` : l`${o("s.price.no_spot")}<br />`}
            ${e.error ? l`<span class="muted">${o("s.price.error")}: ${e.error}</span><br />` : ""}
            <div class="row">
              <button class="text" ?disabled=${!!this._busy} @click=${() => this._run("refresh", async () => (this._prices = { ...this._prices, ...await Ua(this.hass, !0) }, o("s.price.refreshed")))}>${o("s.price.refresh")}</button>
              <span class="msg">${this._busy === "refresh" ? "…" : this._msg}</span>
            </div>
            ${i && t.length ? l`<table>
                  <tr><th>${o("s.price.month")}</th><th>${o("s.price.spot")}</th><th>${o("s.price_import")}</th><th>${o("s.price_export")}</th><th></th></tr>
                  ${t.map(([n, p]) => l`<tr><td>${n}${p.final ? "" : " *"}</td><td>${F(p.spot_avg)}</td><td>${F(p.import)}</td>
                    <td>${F(p.export)}</td><td><button class="text" ?disabled=${!!this._busy}
                      @click=${() => this._run("reprice", async () => (await Fa(this.hass, n), await this._loadPrices(), o("s.price.repriced").replace("{m}", n)))}>${o("s.price.reprice")}</button></td></tr>`)}
                </table><span class="muted">* ${o("s.price.provisional")}</span>` : ""}` : ""}
    </div>`;
  }
  /** Data tools: CSV, recompute or clear a day, the last restart gap. */
  _dataPanel() {
    var a;
    const e = (a = this.site) == null ? void 0 : a.backfill;
    return l`
      <h3>${o("s.data.export")}</h3>
      <p class="desc">${o("s.data.export.desc")}</p>
      <div class="row"><button class="text" ?disabled=${!!this._busy} @click=${() => this._run("csv", async () => {
      const t = await pa(this.hass);
      return ca(t.filename, t.csv), o("s.data.exported");
    })}>${o("s.data.export.button")}</button></div>
      <h3>${o("s.data.day")}</h3>
      <p class="desc">${o("s.data.day.desc")}</p>
      <div class="row">
        <input type="date" .value=${this._day} @change=${(t) => {
      this._day = t.target.value, this._confirmClear = !1;
    }} />
        <button class="text" ?disabled=${!!this._busy || !this._day} @click=${() => this._run("recompute", async () => {
      const t = await Ga(this.hass, this._day);
      return o("s.data.recomputed").replace("{pv}", We(t.pv_kwh)).replace("{imp}", We(t.import_kwh)).replace("{exp}", We(t.export_kwh));
    })}>${o("s.data.recompute")}</button>
        <button class="text" ?disabled=${!!this._busy || !this._day} @click=${() => {
      if (!this._confirmClear) {
        this._confirmClear = !0, this._msg = o("s.data.clear_confirm");
        return;
      }
      this._confirmClear = !1, this._run("clear", async () => (await qa(this.hass, this._day)).cleared ? o("s.data.cleared") : o("s.data.nothing"));
    }}>${this._confirmClear ? o("s.data.clear_sure") : o("s.data.clear")}</button>
      </div>
      <div class="msg">${this._busy ? "…" : this._msg}</div>
      ${e ? l`<p class="desc">${o("s.data.backfill")}: ${o(`s.data.backfill.${e.result}`)}</p>` : ""}`;
  }
  async _change(e, a) {
    this._draft = { ...this._draft, [e]: a }, this.dispatchEvent(new CustomEvent("saving", { bubbles: !0, composed: !0 }));
    try {
      await Na(this.hass, { [e]: a }), this.dispatchEvent(new CustomEvent("settings-saved", { detail: { settings: this._draft }, bubbles: !0, composed: !0 }));
    } catch (t) {
      this.dispatchEvent(new CustomEvent("save-error", { detail: { error: (t == null ? void 0 : t.message) ?? String(t) }, bubbles: !0, composed: !0 }));
    }
  }
  async _test() {
    this._testMsg = "";
    try {
      await Va(this.hass), this._testMsg = o("s.notify.test_sent");
    } catch (e) {
      this._testMsg = (e == null ? void 0 : e.message) ?? String(e);
    }
  }
  /** What the forecast planning decides right now. */
  _plan() {
    var t;
    const e = (t = this.site) == null ? void 0 : t.forecast;
    if (!e || e.remaining_kwh == null) return l`<div class="plan">${o("s.plan.none")}</div>`;
    const a = (i) => l`<b class=${i ? "on" : ""}>${o(i ? "s.plan.yes" : "s.plan.no")}</b>`;
    return l`<div class="plan">
      ${o("s.plan.remaining")} <b>${pt(e.remaining_kwh)}</b>, ${o("s.plan.usable")} <b>${pt(e.usable_kwh)}</b><br />
      ${o("s.plan.boilers")} <b>${pt(e.boiler_need_kwh)}</b><br />
      ${this._draft.forecast_ev_priority ? l`${o("s.plan.ev_first")} ${a(e.ev_first)}<br />` : ""}
      ${this._draft.forecast_ev_floor_pause ? l`${o("s.plan.floor_paused")} ${a(e.ev_floor_paused)}` : ""}
    </div>`;
  }
  render() {
    var s, r;
    const e = Es(this.hass, this._prices), a = e.find((n) => n.id === this._cat), t = !this.narrow || !a, i = !!a;
    return l`<div class="md ${this.narrow ? "single" : ""}">
      ${t ? l`<div class="card nav">
            ${zs.map(
      (n, p) => l`${p ? l`<hr />` : ""}<div class="group">${o(`s.group.${n}`)}</div>
                ${e.filter((d) => d.group === n).map(
        (d) => l`<sm-list-row class=${d.id === this._cat && !this.narrow ? "sel" : ""} .icon=${d.icon} .heading=${o(`s.cat.${d.id}`)}
                    .secondary=${d.summary(this._draft, this.hass, this.site ?? {})} clickable @row-click=${() => this._cat = d.id}></sm-list-row>`
      )}`
    )}
          </div>` : ""}
      ${i ? l`<div class="card detail">
            <div class="card-head">
              ${this.narrow ? l`<button class="icon" @click=${() => this._cat = null}><ha-icon icon="mdi:arrow-left"></ha-icon></button>` : ""}
              <h2>${o(`s.cat.${a.id}`)}</h2>
            </div>
            <div class="card-body">
              <p class="desc">${o(`s.cat.${a.id}.desc`)}</p>
              ${a.id === "forecast" ? this._plan() : ""}
              ${a.id === "prices" ? this._pricePanel() : ""}
              ${a.id === "forecast" && ((r = (s = this.site) == null ? void 0 : s.forecast_factor) == null ? void 0 : r.factor) != null ? l`<div class="plan">${o("s.forecast_factor.learned").replace("{pct}", String(Math.round(this.site.forecast_factor.factor * 100))).replace("{days}", String(this.site.forecast_factor.days))}</div>` : ""}
              ${a.id === "debug" ? l`<sm-logs .hass=${this.hass}></sm-logs>` : a.id === "data" ? this._dataPanel() : l`<sm-form .hass=${this.hass} prefix="s" .fields=${a.fields} .data=${this._draft}
                    @value-changed=${(n) => this._change(n.detail.key, n.detail.value)}></sm-form>`}
              ${a.id === "notify" ? l`<div class="test"><button class="text" ?disabled=${!(this._draft.notify_services ?? []).length}
                    @click=${this._test}>${o("s.notify.test")}</button><span>${this._testMsg}</span></div>` : ""}
            </div>
          </div>` : ""}
    </div>`;
  }
};
L.styles = [
  W,
  oe,
  E`
      :host { display: block; }
      .md { display: grid; grid-template-columns: minmax(0, 360px) minmax(0, 1fr); gap: 16px; align-items: start; }
      .md.single { grid-template-columns: 1fr; max-width: 720px; }
      .nav { padding: 4px 0 8px; }
      .group { padding: 16px 16px 4px; font-size: 12px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; color: var(--secondary-text-color); }
      .group + sm-list-row { margin-top: 0; }
      .nav hr { border: none; border-top: 1px solid var(--sm-border); margin: 8px 0 0; }
      .plan { margin: 0 0 16px; padding: 12px 14px; border-radius: var(--sm-radius); background: var(--sm-fill); font-size: 14px; line-height: 1.55; }
      .plan b { font-weight: 500; }
      .plan .on { color: var(--sm-solar); }
      sm-list-row.sel { background: var(--sm-fill-primary); }
      .detail .card-body { padding-top: 4px; }
      .back { display: flex; align-items: center; gap: 4px; }
      .test { display: flex; align-items: center; gap: 12px; margin-top: 16px; font-size: 13px; color: var(--secondary-text-color); }
      .desc { font-size: 14px; color: var(--secondary-text-color); margin: 0 0 16px; line-height: 1.5; }
      .price { margin: 0 0 16px; padding: 12px 14px; border-radius: var(--sm-radius); background: var(--sm-fill); font-size: 14px; line-height: 1.6; }
      .price b { font-weight: 500; font-variant-numeric: tabular-nums; }
      .price table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
      .price td, .price th { padding: 4px 6px; text-align: right; font-variant-numeric: tabular-nums; }
      .price td:first-child, .price th:first-child { text-align: left; }
      .price th { font-weight: 500; color: var(--secondary-text-color); }
      .row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 12px 0; }
      .row input[type="date"] { font: inherit; height: 40px; padding: 0 10px; border-radius: var(--sm-radius-sm); border: 1px solid var(--sm-border-strong); background: var(--sm-surface); color: var(--primary-text-color); }
      .msg { font-size: 13px; color: var(--secondary-text-color); }
      .muted { color: var(--secondary-text-color); }
      h3 { font-size: 14px; font-weight: 500; margin: 20px 0 4px; }
    `
];
V([
  _({ attribute: !1 })
], L.prototype, "hass", 2);
V([
  _({ attribute: !1 })
], L.prototype, "settings", 2);
V([
  _({ attribute: !1 })
], L.prototype, "site", 2);
V([
  _({ type: Boolean })
], L.prototype, "narrow", 2);
V([
  b()
], L.prototype, "_cat", 2);
V([
  b()
], L.prototype, "_draft", 2);
V([
  b()
], L.prototype, "_testMsg", 2);
V([
  b()
], L.prototype, "_prices", 2);
V([
  b()
], L.prototype, "_busy", 2);
V([
  b()
], L.prototype, "_msg", 2);
V([
  b()
], L.prototype, "_day", 2);
V([
  b()
], L.prototype, "_confirmClear", 2);
L = V([
  D("sm-settings")
], L);
var Cs = Object.defineProperty, Os = Object.getOwnPropertyDescriptor, re = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? Os(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && Cs(a, t, s), s;
};
const pe = 1e3, P = 64, Q = 16, Kt = 18, $t = 14, Yt = 12, Ds = (e) => {
  const a = Math.pow(10, Math.floor(Math.log10(e))), t = e / a;
  return (t <= 1 ? 1 : t <= 2 ? 2 : t <= 2.5 ? 2.5 : t <= 5 ? 5 : 10) * a;
}, St = (e, a) => a === "W" ? Math.abs(e) >= 1e3 ? `${(e / 1e3).toFixed(1)} kW` : `${Math.round(e)} W` : `${Math.round(e * 10) / 10}${a ? " " + a : ""}`;
let Te = class extends z {
  constructor() {
    super(...arguments), this.x = [], this.panels = [], this._hover = null;
  }
  render() {
    var A, M;
    const e = this.x.length;
    if (e < 2) return l`<slot></slot>`;
    const a = this.x[0], t = this.x[e - 1], i = (y) => P + (y - a) / Math.max(1, t - a) * (pe - P - Q);
    let s = 0;
    const r = [], n = [];
    for (const y of this.panels) {
      const $ = s + Kt, Y = y.height;
      n.push([$, Y]), r.push(C`<text class="ptitle" x="${P}" y="${s + 12}">${y.title}</text>`), r.push(C`<rect class="plot" x="${P}" y="${$}" width="${pe - P - Q}" height="${Y}" rx="2"></rect>`), (A = y.series) != null && A.length && r.push(this._series(y, $, Y, i)), (M = y.bands) != null && M.length && y.bands.forEach((q, me) => {
        const ne = $ + 4 + me * (Yt + 4);
        r.push(C`<text class="axis" x="${P - 8}" y="${ne + 10}" text-anchor="end">${q.label}</text>`), q.segments.forEach(
          (J) => r.push(C`<rect x="${i(J.from)}" y="${ne}" width="${Math.max(1, i(J.to) - i(J.from))}" height="${Yt}" fill="${J.color}" rx="2"><title>${J.title}</title></rect>`)
        );
      }), s = $ + Y + $t;
    }
    const p = t - a, d = p <= 1.5 * 86400 ? 3 * 3600 : p <= 8 * 86400 ? 86400 : 7 * 86400, c = [], m = (/* @__PURE__ */ new Date()).getTimezoneOffset() * 60;
    for (let y = Math.ceil((a - m) / d) * d + m; y <= t; y += d) c.push(y);
    const u = (y) => {
      const $ = new Date(y * 1e3);
      return d < 86400 ? $.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : $.toLocaleDateString([], { weekday: "short", day: "numeric" });
    }, v = s - $t + 16, g = v + 6;
    c.forEach((y) => {
      r.push(C`<line class="gridline" x1="${i(y)}" x2="${i(y)}" y1="${Kt}" y2="${s - $t}" stroke-dasharray="2 4"></line>`), r.push(C`<text class="axis" x="${i(y)}" y="${v}" text-anchor="middle">${u(y)}</text>`);
    });
    const f = this._hover;
    f !== null && n.forEach(
      ([y, $]) => r.push(C`<line x1="${i(this.x[f])}" x2="${i(this.x[f])}" y1="${y}" y2="${y + $}" stroke="var(--primary-text-color)" stroke-opacity="0.35"></line>`)
    );
    const S = (y) => {
      const $ = y.currentTarget.getBoundingClientRect(), Y = (y.clientX - $.left) / $.width * pe, q = a + (Y - P) / (pe - P - Q) * (t - a);
      let me = 0, ne = e - 1;
      for (; ne - me > 1; ) {
        const J = me + ne >> 1;
        this.x[J] < q ? me = J : ne = J;
      }
      this._hover = Math.abs(this.x[me] - q) < Math.abs(this.x[ne] - q) ? me : ne;
    }, x = this.panels.flatMap((y) => (y.series ?? []).map(($) => ({ ...$, unit: $.unit ?? y.unit })));
    return l`
      <svg viewBox="0 0 ${pe} ${g}" @mousemove=${S} @mouseleave=${() => this._hover = null}>${r}</svg>
      ${f !== null ? l`<div class="tip" style="${i(this.x[f]) > pe / 2 ? "left:72px" : "right:24px"}">
            <div><b>${new Date(this.x[f] * 1e3).toLocaleString([], { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</b></div>
            ${x.map((y) => {
      const $ = y.values[f];
      return $ == null ? h : l`<div><span class="dot" style="background:${y.color}"></span>${y.label}: ${St($, y.unit)}</div>`;
    })}
          </div>` : h}
      <div class="legend">
        ${x.filter((y) => y.legend !== !1).map((y) => l`<span><span class="dot" style="background:${y.color}"></span>${y.label}</span>`)}
        <slot name="legend"></slot>
      </div>
    `;
  }
  _series(e, a, t, i) {
    const s = this.x.length, r = {}, n = [], p = [];
    for (const g of e.series)
      if (g.kind === "area" && g.stack) {
        const f = r[g.stack] ?? new Array(s).fill(0), S = f.map((x, A) => x + Math.max(0, g.values[A] ?? 0));
        p.push(f), n.push(S), r[g.stack] = S;
      } else
        p.push(new Array(s).fill(0)), n.push(g.values.map((f) => f ?? 0));
    let d = -1 / 0, c = 1 / 0;
    e.series.forEach((g, f) => {
      for (let S = 0; S < s; S++) {
        const x = g.values[S];
        x != null && (d = Math.max(d, g.kind === "area" ? n[f][S] : x), c = Math.min(c, g.kind === "area" ? 0 : x));
      }
    }), d === -1 / 0 && (d = 1, c = 0), e.zero !== !1 && (c = Math.min(c, 0), d = Math.max(d, 0));
    const m = Ds((d - c) / 3 || 1);
    d = Math.ceil((d + (d - c) * 0.04) / m) * m, c = Math.floor(c / m) * m;
    const u = (g) => a + t - (g - c) / (d - c) * t, v = [];
    for (let g = c; g <= d + m / 2; g += m)
      v.push(C`<line class="gridline" x1="${P}" x2="${pe - Q}" y1="${u(g)}" y2="${u(g)}"></line>
        <text class="axis" x="${P - 8}" y="${u(g) + 4}" text-anchor="end">${St(g, e.unit)}</text>`);
    return c < 0 && v.push(C`<line x1="${P}" x2="${pe - Q}" y1="${u(0)}" y2="${u(0)}" stroke="var(--secondary-text-color)" stroke-opacity="0.5"></line>`), e.series.forEach((g, f) => {
      if (g.kind === "area") {
        let A = "";
        for (let M = 0; M < s; M++) A += `${M ? "L" : "M"}${i(this.x[M]).toFixed(1)},${u(n[f][M]).toFixed(1)}`;
        for (let M = s - 1; M >= 0; M--) A += `L${i(this.x[M]).toFixed(1)},${u(p[f][M]).toFixed(1)}`;
        v.push(C`<path d="${A}Z" fill="${g.color}" fill-opacity="0.45" stroke="${g.color}" stroke-width="1"></path>`);
        return;
      }
      let S = "", x = !1;
      for (let A = 0; A < s; A++) {
        const M = g.values[A];
        if (M == null) {
          x = !1;
          continue;
        }
        const y = i(this.x[A]).toFixed(1), $ = u(M).toFixed(1);
        g.kind === "step" && x ? S += `H${y}V${$}` : S += `${x ? "L" : "M"}${y},${$}`, x = !0;
      }
      v.push(C`<path d="${S}" fill="none" stroke="${g.color}" stroke-width="1.8" stroke-dasharray="${g.dashed ? "5 4" : ""}"></path>`);
    }), v;
  }
};
Te.styles = [
  W,
  E`
      :host { display: block; position: relative; }
      svg { width: 100%; height: auto; display: block; }
      .axis { font-size: 12px; fill: var(--secondary-text-color); }
      .ptitle { font-size: 12px; fill: var(--secondary-text-color); }
      .plot { fill: var(--sm-fill); }
      .gridline { stroke: var(--sm-border); stroke-width: 1; }
      .tip {
        position: absolute; top: 8px; pointer-events: none; background: var(--sm-surface); border: 1px solid var(--sm-border);
        border-radius: 8px; padding: 8px 10px; font-size: 12px; box-shadow: var(--sm-shadow-pop); white-space: nowrap; z-index: 2;
      }
      .tip div { line-height: 1.6; }
      .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
      .legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; font-size: 13px; margin-top: 10px; }
    `
];
re([
  _({ attribute: !1 })
], Te.prototype, "x", 2);
re([
  _({ attribute: !1 })
], Te.prototype, "panels", 2);
re([
  b()
], Te.prototype, "_hover", 2);
Te = re([
  D("sm-chart")
], Te);
let xe = class extends z {
  constructor() {
    super(...arguments), this.bars = [], this.height = 180, this.unit = "kWh", this.limit = null;
  }
  render() {
    if (!this.bars.length) return l`<slot></slot>`;
    const e = this.height, a = e - 26, t = (d) => d.parts.reduce((c, m) => c + m.value, 0), i = Math.max(this.limit ?? 0, ...this.bars.map(t), 1e-3) * 1.1, s = 640, r = (s - P - Q) / this.bars.length, n = (d) => a - d / i * a, p = Math.ceil(this.bars.length / 10);
    return l`<svg viewBox="0 0 ${s} ${e}">
      <rect class="plot" x="${P}" y="0" width="${s - P - Q}" height="${a}" rx="2"></rect>
      ${[0, 1, 2, 3].map((d) => {
      const c = i / 1.1 * (d / 3);
      return C`<line class="gridline" x1="${P}" x2="${s - Q}" y1="${n(c)}" y2="${n(c)}"></line>
          <text class="axis" x="${P - 8}" y="${n(c) + 4}" text-anchor="end">${St(c, this.unit)}</text>`;
    })}
      ${this.bars.map((d, c) => {
      let m = 0;
      const u = P + c * r + r * 0.18;
      return C`${d.parts.map((v) => {
        const g = n(m);
        m += v.value;
        const f = n(m);
        return C`<rect x="${u}" width="${r * 0.64}" y="${f}" height="${Math.max(0, g - f)}" fill="${v.color}" rx="2"><title>${d.label}: ${v.title}</title></rect>`;
      })}${c % p === 0 ? C`<text class="axis" x="${u + r * 0.32}" y="${e - 6}" text-anchor="middle">${d.label}</text>` : h}`;
    })}
      ${this.limit ? C`<line x1="${P}" x2="${s - Q}" y1="${n(this.limit)}" y2="${n(this.limit)}" stroke="var(--sm-err)" stroke-dasharray="6 4"></line>` : h}
    </svg>`;
  }
};
xe.styles = [
  W,
  E`
      svg { width: 100%; height: auto; display: block; }
      .axis { font-size: 12px; fill: var(--secondary-text-color); }
      .plot { fill: var(--sm-fill); }
      .gridline { stroke: var(--sm-border); }
    `
];
re([
  _({ attribute: !1 })
], xe.prototype, "bars", 2);
re([
  _({ type: Number })
], xe.prototype, "height", 2);
re([
  _()
], xe.prototype, "unit", 2);
re([
  _({ type: Number })
], xe.prototype, "limit", 2);
xe = re([
  D("sm-bars")
], xe);
var Ws = Object.defineProperty, Ns = Object.getOwnPropertyDescriptor, ze = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? Ns(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && Ws(a, t, s), s;
};
const Be = 900, He = "var(--sm-solar)", lt = "var(--sm-grid)", Ue = (e) => new Date(e * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), Jt = (e) => new Date(e * 1e3).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });
let ie = class extends z {
  constructor() {
    super(...arguments), this.loads = [], this.loadId = null, this._data = null, this._hours = 24, this._sel = null;
  }
  connectedCallback() {
    super.connectedCallback(), this._fetch(), this._timer = window.setInterval(() => this._fetch(), 6e4);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), window.clearInterval(this._timer);
  }
  async _fetch() {
    if (this.hass)
      try {
        this._data = await Ba(this.hass);
      } catch {
        this._data = null;
      }
  }
  _rows(e, a, t) {
    const i = Math.round((a - e.slots[0]) / Be), s = (d, c) => Array.from({ length: 4 }, (m, u) => (d == null ? void 0 : d[i + c * 4 + u]) ?? 0), r = [], n = (d, c, m, u, v, g, f, S = 1) => ({
      id: d,
      label: c,
      icon: m,
      kind: u,
      max: S,
      cells: Array.from({ length: t }, (x, A) => {
        const M = s(v, A), y = s(g, A), $ = s(f ?? v, A);
        return M.map((Y, q) => ({ solar: M[q], grid: y[q], value: $[q] }));
      })
    }), p = (d) => Math.max(1, ...d);
    this.loadId || (r.push(n("pv", o("plan.row.pv"), "mdi:white-balance-sunny", "pv", e.pv_w, void 0, e.pv_w, p(e.pv_w))), r.push(n("house", o("plan.row.house"), "mdi:home-outline", "house", void 0, void 0, e.base_w, p(e.base_w))));
    for (const d of this.loads) {
      if (this.loadId && d.id !== this.loadId || !e.solar_w[d.id]) continue;
      const c = d.type === "ev" ? d.ev_max_current * 230 * d.ev_phases : d.type === "battery" ? d.bat_max_charge_w : d.nominal_power_w, m = e.solar_w[d.id].map((u, v) => {
        var g;
        return u + (((g = e.grid_w[d.id]) == null ? void 0 : g[v]) ?? 0);
      });
      r.push(n(d.id, d.name, d.icon || be(d.type), "load", e.solar_w[d.id], e.grid_w[d.id], m, Math.max(1, c || 0)));
    }
    return this.loadId || r.push(n("import", o("plan.row.import"), "mdi:transmission-tower-import", "import", void 0, e.import_w, e.import_w, Math.max(e.limit_w ?? 0, p(e.import_w)))), r;
  }
  _color(e, a) {
    const t = (p) => a.reduce((d, c) => d + p(c), 0) / a.length, i = t((p) => p.value);
    if (i <= 1) return "";
    const s = Math.min(1, i / e.max), r = Math.round(30 + 70 * Math.sqrt(s));
    let n = "var(--secondary-text-color)";
    return e.kind === "pv" ? n = He : e.kind === "import" ? n = lt : e.kind === "load" && (n = t((p) => p.grid) > t((p) => p.solar) ? lt : He), `color-mix(in srgb, ${n} ${r}%, var(--idle))`;
  }
  _detail(e, a) {
    const t = this._sel;
    if (!t) return l`<div class="detail">${o("plan.hint")}</div>`;
    const i = e[t.row], s = i == null ? void 0 : i.cells[t.col];
    if (!s) return h;
    const r = a + t.col * 3600, n = s.map((p, d) => {
      const c = Ue(r + d * Be);
      return i.kind === "load" ? p.grid > 1 && p.solar > 1 ? l`<div>${c} · ${j(p.solar)} ${o("plan.from_sun")} + ${j(p.grid)} ${o("plan.from_grid")}</div>` : p.grid > 1 ? l`<div>${c} · <b>${j(p.grid)}</b> ${o("plan.from_grid")}</div>` : p.solar > 1 ? l`<div>${c} · <b>${j(p.solar)}</b> ${o("plan.from_sun")}</div>` : l`<div>${c} · ${o("plan.idle")}</div>` : l`<div>${c} · <b>${j(p.value)}</b></div>`;
    });
    return l`<div class="detail"><b>${i.label}</b> · ${Jt(r)}${n}</div>`;
  }
  _summary(e) {
    const a = this.loads.filter((t) => e.loads[t.id] && (!this.loadId || t.id === this.loadId));
    return a.length ? l`<div class="sum">${a.map((t) => {
      const i = e.loads[t.id], s = i.goal === "departure" && i.deadline ? o("plan.goal.departure").replace("{t}", Jt(i.deadline)) : i.deadline ? o("plan.goal.by").replace("{t}", Ue(i.deadline)) : "", r = i.grid_kwh > 0.01 ? o("plan.grid_at").replace("{kwh}", w(i.grid_kwh, 1)).replace("{from}", Ue(i.grid_from)).replace("{to}", Ue(i.grid_to)) : i.grid_planned ? o("plan.no_grid") : o("plan.sun_only");
      return l`<div class="r"><ha-icon .icon=${t.icon || be(t.type)}></ha-icon><div>
        <div class="n">${t.name}</div>
        <div class="s">${o("plan.need")} <b>${w(i.need_kwh, 1)}</b> ${o(`plan.src.${i.need_source}`)} ${s}
          · ${o("plan.sun_expected")} ${w(i.solar_kwh, 1)} · ${r}</div>
        ${i.short_kwh > 0.05 ? l`<div class="s warn">${o("plan.short").replace("{kwh}", w(i.short_kwh, 1))}</div>` : h}
        ${i.over_limit ? l`<div class="s warn">${o("plan.over_limit")}</div>` : h}
      </div></div>`;
    })}</div>` : h;
  }
  _chart() {
    var c;
    const e = this._data, a = e.plan;
    if (this.loadId || !((c = a == null ? void 0 : a.slots) != null && c.length)) return h;
    const t = new Date((/* @__PURE__ */ new Date()).setHours(0, 0, 0, 0)).getTime() / 1e3, i = a.slots[0] + this._hours * 3600, s = [];
    for (let m = t; m < i; m += Be) s.push(m);
    const r = new Map((e.measured ?? []).map((m) => [m[0], m])), n = new Map((e.predicted ?? []).map((m) => [m[0], m])), p = (m, u) => {
      const v = Math.round((u - a.slots[0]) / Be);
      return v >= 0 && v < m.length ? m[v] : null;
    }, d = [{
      title: `${o("plan.chart")} (W)`,
      unit: "W",
      height: 160,
      series: [
        { label: o("plan.pv_measured"), color: He, kind: "area", values: s.map((m) => {
          var u;
          return ((u = r.get(m)) == null ? void 0 : u[1]) ?? null;
        }) },
        { label: o("plan.pv_predicted"), color: He, kind: "line", dashed: !0, values: s.map((m) => {
          var u;
          return ((u = n.get(m)) == null ? void 0 : u[1]) ?? p(a.pv_w, m);
        }) },
        { label: o("plan.house_measured"), color: "var(--secondary-text-color)", kind: "line", values: s.map((m) => {
          var u;
          return ((u = r.get(m)) == null ? void 0 : u[2]) ?? null;
        }) },
        { label: o("plan.house_predicted"), color: "var(--secondary-text-color)", kind: "line", dashed: !0, values: s.map((m) => {
          var u;
          return ((u = n.get(m)) == null ? void 0 : u[2]) ?? p(a.base_w, m);
        }) },
        { label: o("plan.import_planned"), color: lt, kind: "step", values: s.map((m) => p(a.import_w, m)) }
      ]
    }];
    return l`<div class="chart"><sm-chart .x=${s} .panels=${d}></sm-chart></div>`;
  }
  render() {
    var u, v, g;
    const e = this._data, a = l`<div class="card-head"><h2>${o("plan.title")}</h2></div>`;
    if (!e) return h;
    const t = e.plan;
    if (!((u = t == null ? void 0 : t.slots) != null && u.length)) return l`<div class="card">${a}<div class="empty">${o("plan.none")}</div></div>`;
    const i = t.slots[0], s = i - i % 3600, r = Math.min(this._hours, Math.floor((t.slots[t.slots.length - 1] + Be - s) / 3600)), n = this._rows(t, s, r), p = ((v = e.info) == null ? void 0 : v.nights) ?? [], d = (f) => p.some(([S, x]) => f >= S && f < x), c = t.limit_w, m = ((g = e.info) == null ? void 0 : g.pv_source) ?? "none";
    return l`<div class="card">
      ${a}
      ${e.enabled ? h : l`<div class="trial">${o("plan.trial")}</div>`}
      <div class="bar">
        <span class="meta">${o("plan.updated").replace("{t}", Ue(t.created))} · ${o(`plan.pv_source.${m}`)}</span>
        <sm-segmented size="sm" .options=${[{ value: "24", label: "24 u" }, { value: "36", label: "36 u" }]} .value=${String(this._hours)}
          @value-changed=${(f) => {
      this._hours = Number(f.detail.value), this._sel = null;
    }}></sm-segmented>
      </div>
      ${this._chart()}
      <div class="grid" style="grid-template-columns: minmax(70px, max-content) repeat(${r}, minmax(0, 1fr))"
        @mouseleave=${() => {
    }}>
        ${n.map((f, S) => l`<div class="lbl" title=${f.label}><ha-icon .icon=${f.icon}></ha-icon>${f.label}</div>
          ${f.cells.map((x, A) => {
      const M = s + A * 3600, y = f.kind === "import" && c && x.some((Y) => Y.value > c + 1), $ = this._sel && this._sel.row === S && this._sel.col === A;
      return l`<div class="cell ${A === 0 ? "now" : ""} ${y ? "over" : ""} ${d(M) ? "night" : ""} ${$ ? "sel" : ""}"
              style=${this._color(f, x) ? `background:${this._color(f, x)}` : ""}
              @mouseenter=${() => this._sel = { row: S, col: A }} @click=${() => this._sel = { row: S, col: A }}></div>`;
    })}`)}
        <div></div>
        ${Array.from({ length: r }, (f, S) => {
      const x = new Date((s + S * 3600) * 1e3).getHours();
      return l`<div class="hours">${x % 3 === 0 ? `${x}u` : ""}</div>`;
    })}
      </div>
      ${this._detail(n, s)}
      <div class="legend">
        <span><span class="sw" style="background:${He}"></span>${o("plan.legend.sun")}</span>
        <span><span class="sw" style="background:${lt}"></span>${o("plan.legend.grid")}</span>
        <span><span class="sw" style="outline:1px dashed var(--secondary-text-color)"></span>${o("plan.legend.night")}</span>
        ${c ? l`<span><span class="sw" style="box-shadow:inset 0 -3px var(--sm-err)"></span>${o("plan.legend.over")} ${j(c)}</span>` : h}
      </div>
      ${this._summary(t)}
    </div>`;
  }
};
ie.styles = [
  W,
  oe,
  E`
      :host { display: block; }
      .bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 16px 8px; flex-wrap: wrap; }
      .bar .meta { font-size: 13px; color: var(--secondary-text-color); }
      .grid { display: grid; gap: 2px; padding: 0 16px; align-items: center; --idle: color-mix(in srgb, var(--primary-text-color) 7%, var(--sm-surface)); }
      .lbl { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 8px; display: flex; align-items: center; gap: 4px; --mdc-icon-size: 14px; }
      .cell { height: 22px; border-radius: 3px; background: var(--idle); cursor: pointer; position: relative; }
      .cell.sel { box-shadow: 0 0 0 1.5px var(--primary-text-color); }
      .cell.now::before { content: ""; position: absolute; left: -2px; top: -3px; bottom: -3px; width: 2px; background: var(--primary-text-color); border-radius: 1px; }
      .cell.over { box-shadow: inset 0 -3px var(--sm-err); }
      .cell.night { outline: 1px dashed color-mix(in srgb, var(--secondary-text-color) 35%, transparent); outline-offset: -1px; }
      .hours { font-size: 11px; color: var(--secondary-text-color); }
      .detail { margin: 10px 16px 0; padding: 10px 12px; border-radius: var(--sm-radius-sm); background: var(--sm-fill); font-size: 13px; line-height: 1.6; min-height: 20px; }
      .detail b { font-weight: 500; }
      .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 10px 16px 0; font-size: 12px; color: var(--secondary-text-color); }
      .sw { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; vertical-align: -1px; }
      .sum { padding: 8px 0 4px; }
      .sum .r { display: flex; gap: 12px; padding: 8px 16px; align-items: flex-start; border-top: 1px solid var(--sm-border); --mdc-icon-size: 20px; }
      .sum .r ha-icon { color: var(--secondary-text-color); margin-top: 2px; }
      .sum .n { font-size: 14px; }
      .sum .s { font-size: 13px; color: var(--secondary-text-color); line-height: 1.5; }
      .sum .warn { color: var(--sm-warn-text); }
      .empty { padding: 24px 16px; color: var(--secondary-text-color); font-size: 14px; line-height: 1.5; }
      .chart { padding: 8px 16px 0; }
      .trial { margin: 0 16px 12px; padding: 10px 12px; border-radius: var(--sm-radius-sm); font-size: 13px; line-height: 1.5;
        background: color-mix(in srgb, var(--sm-warn) 14%, transparent); color: var(--sm-warn-text); }
    `
];
ze([
  _({ attribute: !1 })
], ie.prototype, "hass", 2);
ze([
  _({ attribute: !1 })
], ie.prototype, "loads", 2);
ze([
  _()
], ie.prototype, "loadId", 2);
ze([
  b()
], ie.prototype, "_data", 2);
ze([
  b()
], ie.prototype, "_hours", 2);
ze([
  b()
], ie.prototype, "_sel", 2);
ie = ze([
  D("sm-plan")
], ie);
var Ls = Object.defineProperty, Ts = Object.getOwnPropertyDescriptor, B = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? Ts(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && Ls(a, t, s), s;
};
const Fe = "var(--sm-solar)", Ee = "var(--sm-grid)", Xt = {
  solar: "var(--sm-solar)",
  grid: "var(--sm-grid)",
  warn: "var(--sm-err)",
  ok: "var(--sm-ok)"
}, Qt = (e) => {
  const a = /* @__PURE__ */ new Date(), t = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime() / 1e3, i = a.getTime() / 1e3;
  switch (e) {
    case "yesterday":
      return [t - 86400, t];
    case "7d":
      return [t - 6 * 86400, i];
    case "30d":
      return [t - 29 * 86400, i];
    case "month":
      return [new Date(a.getFullYear(), a.getMonth(), 1).getTime() / 1e3, i];
    default:
      return [t, i];
  }
};
let T = class extends z {
  constructor() {
    super(...arguments), this.loads = [], this.loadId = null, this.peakLimit = null, this._range = "today", this._data = null, this._loading = !1, this._sim = null, this._simBusy = !1, this._simImport = null, this._simExport = null, this._showYears = !1, this._loadedFor = "", this._runSim = async () => {
      this._simBusy = !0;
      try {
        const [e, a] = Qt(this._range);
        this._sim = await Za(this.hass, e, a, this._simImport ?? void 0, this._simExport ?? void 0);
      } finally {
        this._simBusy = !1;
      }
    };
  }
  updated(e) {
    const a = `${this.loadId}|${this._range}`;
    (e.has("loadId") || e.has("hass")) && this.hass && a !== this._loadedFor && this._fetch();
  }
  async _fetch() {
    this._loadedFor = `${this.loadId}|${this._range}`, this._loading = !0;
    const [e, a] = Qt(this._range);
    try {
      this._data = await da(this.hass, e, a, this.loadId);
    } finally {
      this._loading = !1;
    }
  }
  _downsample(e) {
    if (e.length <= 1200) return e;
    const t = Math.ceil(e.length / 1200), i = [];
    for (let s = 0; s < e.length; s += t) {
      const r = e.slice(s, s + t), n = (c) => {
        const m = r.map(c).filter((u) => u != null);
        return m.length ? m.reduce((u, v) => u + v, 0) / m.length : null;
      }, p = r[r.length - 1], d = {};
      for (const c of Object.keys(p[3]))
        d[c] = [n((m) => {
          var u;
          return (u = m[3][c]) == null ? void 0 : u[0];
        }), n((m) => {
          var u;
          return (u = m[3][c]) == null ? void 0 : u[1];
        }), p[3][c][2], r.some((m) => {
          var u;
          return (u = m[3][c]) == null ? void 0 : u[3];
        }) ? 1 : 0, n((m) => {
          var u;
          return (u = m[3][c]) == null ? void 0 : u[4];
        })];
      i.push([r[0][0], n((c) => c[1]), n((c) => c[2]), d]);
    }
    return i;
  }
  _band(e, a, t) {
    var r;
    const i = [];
    let s = null;
    for (let n = 0; n < e.length; n++) {
      const p = e[n][3][a], d = p ? p[2] : null, c = d ? Ke(d) : "", u = d && (p[3] || d === "peak_guard") && c ? Xt[c] : null, v = d ? o(`reason.${d}`) : "", g = ((r = e[n + 1]) == null ? void 0 : r[0]) ?? e[n][0] + 60;
      u && s && s.color === u && s.title === v ? s.to = g : (s && i.push(s), s = u ? { from: e[n][0], to: g, color: u, title: v } : null);
    }
    return s && i.push(s), { label: t, segments: i };
  }
  _history() {
    var i, s;
    const e = this._downsample(((s = (i = this._data) == null ? void 0 : i.timeline) == null ? void 0 : s.rows) ?? []);
    if (e.length < 2) return l`<div class="empty">${o("a.no_data")}</div>`;
    const a = e.map((r) => r[0]), t = [];
    if (this.loadId) {
      const r = this.loadId, n = this.loads.find((d) => d.id === r), p = [
        { label: o("a.from_solar"), color: Fe, kind: "area", stack: "l", values: e.map((d) => {
          var c;
          return ((c = d[3][r]) == null ? void 0 : c[1]) ?? 0;
        }) },
        { label: o("a.from_grid"), color: Ee, kind: "area", stack: "l", values: e.map((d) => {
          var c, m;
          return Math.max(0, (((c = d[3][r]) == null ? void 0 : c[0]) ?? 0) - (((m = d[3][r]) == null ? void 0 : m[1]) ?? 0));
        }) },
        ...(n == null ? void 0 : n.type) === "battery" ? [{ label: o("a.discharged"), color: "var(--sm-ok)", kind: "area", stack: "d", values: e.map((d) => {
          var c;
          return Math.max(0, -(((c = d[3][r]) == null ? void 0 : c[0]) ?? 0));
        }) }] : [],
        { label: o("a.pv"), color: "var(--secondary-text-color)", kind: "line", dashed: !0, values: e.map((d) => d[1]) }
      ];
      if (t.push({ title: `${o("a.power")} (W)`, unit: "W", height: 220, series: p }), e.some((d) => {
        var c;
        return ((c = d[3][r]) == null ? void 0 : c[4]) != null;
      })) {
        const d = (n == null ? void 0 : n.type) === "ev" || (n == null ? void 0 : n.type) === "battery";
        t.push({
          title: d ? `${o("a.soc")} (%)` : `${o("a.temperature")} (°C)`,
          unit: d ? "%" : "°C",
          height: 90,
          zero: !1,
          series: [{ label: o(d ? "a.soc" : "a.temperature"), color: "var(--sm-err)", kind: "line", values: e.map((c) => {
            var m;
            return ((m = c[3][r]) == null ? void 0 : m[4]) ?? null;
          }) }]
        });
      }
      t.push({ title: o("a.why"), unit: "", height: 22, bands: [this._band(e, r, "")] });
    } else {
      const r = this.loads.map((n, p) => ({
        label: n.name,
        color: Pe[p % Pe.length],
        kind: "area",
        stack: "loads",
        values: e.map((d) => {
          var c;
          return Math.max(0, ((c = d[3][n.id]) == null ? void 0 : c[0]) ?? 0);
        })
      }));
      r.push({ label: o("a.pv"), color: Fe, kind: "line", values: e.map((n) => n[1]) }), t.push({ title: `${o("a.power")} (W)`, unit: "W", height: 220, series: r }), t.push({
        title: `${o("site.grid")} (W) · + ${o("a.import").toLowerCase()} / − ${o("a.export").toLowerCase()}`,
        unit: "W",
        height: 90,
        series: [{ label: o("site.grid"), color: Ee, kind: "line", values: e.map((n) => n[2]) }]
      }), t.push({
        title: o("a.why"),
        unit: "",
        height: this.loads.length * 16 + 6,
        bands: this.loads.map((n) => this._band(e, n.id, n.name.length > 9 ? n.name.slice(0, 8) + "…" : n.name))
      });
    }
    return l`<sm-chart .x=${a} .panels=${t}></sm-chart>`;
  }
  _tile(e, a, t) {
    return l`<div class="tile"><div class="v">${e}</div><div class="l">${a}</div>
      ${t ? l`<div class="bar"><div style="width:${t[0] * 100}%;background:${Fe}"></div><div style="width:${t[1] * 100}%;background:${Ee}"></div></div>` : h}</div>`;
  }
  _summary() {
    var i;
    const e = (i = this._data) == null ? void 0 : i.summary;
    if (!e) return h;
    if (this.loadId) {
      const s = e.loads[this.loadId];
      if (!s) return l`<div class="empty">${o("a.no_data")}</div>`;
      const r = s.solar_share ?? 0, n = this.loads.find((d) => d.id === this.loadId);
      if ((n == null ? void 0 : n.type) === "battery") {
        const d = n.bat_capacity_kwh || 0;
        return l`<div class="tiles">
          ${this._tile(w(s.kwh), o("a.charged"), s.kwh > 0 ? [r, 1 - r] : void 0)}
          ${this._tile(ge(s.solar_share), o("a.solar_share"))}
          ${this._tile(w(s.discharge_kwh ?? 0), o("a.discharged"))}
          ${this._tile(ge(s.efficiency ?? null), o("a.efficiency"))}
          ${this._tile(d ? ((s.discharge_kwh ?? 0) / d).toFixed(1) : "–", o("a.cycles"))}
          ${this._tile(k(s.saving), o("a.saving"))}
        </div>`;
      }
      const p = Object.entries(s.reasons ?? {}).filter(([d]) => Ke(d)).sort((d, c) => c[1] - d[1]);
      return l`<div class="tiles">
          ${this._tile(w(s.kwh), o("a.energy"), s.kwh > 0 ? [r, 1 - r] : void 0)}
          ${this._tile(ge(s.solar_share), o("a.solar_share"))}
          ${this._tile(w(s.grid_kwh), o("a.grid"))}
          ${this._tile(ft(s.runtime_s), o("a.runtime"))}
          ${this._tile(String(s.starts), o("a.starts"))}
          ${this._tile(k(s.saving), o("a.saving"))}
        </div>
        ${p.length ? l`<div class="why">${p.map(([d, c]) => l`<span class="pill"><span class="swatch" style="background:${Xt[Ke(d)]}"></span>${o(`reason.${d}`)} <b>${ft(c)}</b></span>`)}</div>` : h}`;
    }
    const a = e.house, t = a.estimated ? o("a.money.estimated") : a.provisional ? o("a.money.provisional") : "";
    return l`<div class="tiles">
        ${this._tile(k(a.solar_eur), o("a.solar_saving"))}
        ${this._tile(k(a.import_eur), o("a.import_cost"))}
        ${this._tile(k(a.export_eur), o("a.export_income"))}
        ${this._tile(k(a.net_cost_eur), o("a.net_cost"))}
      </div>
      ${t ? l`<div class="note">${t}</div>` : h}
      <div class="tiles">
        ${this._tile(w(a.pv_kwh, 1), o("a.pv"))}
        ${this._tile(ge(a.self_consumption), o("a.self_consumption"))}
        ${this._tile(ge(a.self_sufficiency), o("a.self_sufficiency"))}
        ${this._tile(w(a.import_kwh, 1), o("a.import"))}
        ${this._tile(w(a.export_kwh, 1), o("a.export"))}
        ${this._tile(j(a.peak_w), o("a.peak"))}
      </div>
      <table>
        <tr><th>${o("a.distribution")}</th><th class="num">${o("a.energy")}</th><th class="num">${o("a.solar_share")}</th><th class="num">${o("a.runtime")}</th><th class="num">${o("a.saving")}</th></tr>
        ${this.loads.map((s, r) => {
      const n = e.loads[s.id];
      return n ? l`<tr><td><span class="swatch" style="background:${Pe[r % Pe.length]}"></span>${s.name}</td>
            <td class="num">${w(n.kwh)}</td><td class="num">${ge(n.solar_share)}</td><td class="num">${ft(n.runtime_s)}</td><td class="num">${k(n.saving)}</td></tr>` : h;
    })}
      </table>`;
  }
  _daily() {
    var i;
    const e = ((i = this._data) == null ? void 0 : i.days) ?? {}, a = Object.keys(e).sort();
    if (a.length < 2) return h;
    const t = a.map((s) => {
      const r = `${Number(s.slice(8))}/${Number(s.slice(5, 7))}`;
      if (this.loadId) {
        const n = e[s].loads[this.loadId] ?? { kwh: 0, solar_kwh: 0 };
        return { label: r, parts: [
          { value: n.solar_kwh, color: Fe, title: `${o("a.solar")} ${w(n.solar_kwh)}` },
          { value: Math.max(0, n.kwh - n.solar_kwh), color: Ee, title: `${o("a.grid")} ${w(n.kwh - n.solar_kwh)}` }
        ] };
      }
      return { label: r, parts: this.loads.map((n, p) => {
        var c;
        const d = ((c = e[s].loads[n.id]) == null ? void 0 : c.kwh) ?? 0;
        return { value: d, color: Pe[p % Pe.length], title: `${n.name} ${w(d)}` };
      }) };
    });
    return l`<div class="card"><div class="card-head"><h2>${o("a.daily")}</h2></div><div class="card-body"><sm-bars .bars=${t}></sm-bars></div></div>`;
  }
  _rhythm() {
    var t, i;
    if (!this.loadId) return h;
    const e = ((i = (t = this._data) == null ? void 0 : t.rhythm) == null ? void 0 : i[this.loadId]) ?? [];
    if (!e.some((s) => s > 0)) return h;
    const a = e.map((s, r) => ({ label: `${r}u`, parts: [{ value: s, color: Fe, title: j(s) }] }));
    return l`<div class="card"><div class="card-head"><h2>${o("a.rhythm")}</h2><span class="meta">${o("a.rhythm_meta")}</span></div>
      <div class="card-body"><sm-bars .bars=${a} unit="W" .height=${150}></sm-bars></div></div>`;
  }
  _quarters() {
    var s;
    if (this.loadId) return h;
    const e = ((s = this._data) == null ? void 0 : s.quarters) ?? {}, a = Object.keys(e).sort();
    if (!a.length) return h;
    const t = this.peakLimit, i = a.length === 1 ? e[a[0]].map(([r, n]) => ({
      label: new Date(r * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      parts: [{ value: n, color: t && n > t ? "var(--sm-err)" : Ee, title: j(n) }]
    })) : a.map((r) => {
      const n = Math.max(...e[r].map((p) => p[1]));
      return { label: `${Number(r.slice(8))}/${Number(r.slice(5, 7))}`, parts: [{ value: n, color: t && n > t ? "var(--sm-err)" : Ee, title: j(n) }] };
    });
    return l`<div class="card"><div class="card-head"><h2>${o("a.quarters")}</h2><span class="meta">${o("site.peak_limit")} ${j(t)}</span></div>
      <div class="card-body"><sm-bars .bars=${i} unit="W" .limit=${t}></sm-bars></div></div>`;
  }
  /** Savings for good: month, year, total and the payback of the installation. */
  _savings() {
    var i;
    if (this.loadId) return h;
    const e = (i = this._data) == null ? void 0 : i.savings;
    if (!e || e.total_eur == null) return h;
    const a = e.payback, t = (a == null ? void 0 : a.eta_days) != null ? new Date(Date.now() + a.eta_days * 864e5) : null;
    return l`<div class="card"><div class="card-head"><h2>${o("a.savings")}</h2></div>
      <div class="tiles">
        ${this._tile(k(e.month_eur), o("a.savings.month"))}
        ${this._tile(k(e.year_eur), o("a.savings.year"))}
        ${this._tile(k(e.total_eur, 0), o("a.savings.total"))}
        ${e.peak_saving_eur ? this._tile(k(e.peak_saving_eur), o("a.savings.peak")) : h}
      </div>
      ${e.offset_eur ? l`<div class="note">${o("a.savings.offset").replace("{eur}", k(e.offset_eur, 0))}</div>` : h}
      ${a ? l`<div class="progress"><div style="width:${Math.min(100, a.progress * 100)}%"></div></div>
          <div class="pb">${a.paid_back ? o("a.payback.done") : l`${o("a.payback.progress").replace("{pct}", We(a.progress * 100)).replace("{cost}", k(a.cost_eur, 0))}
              ${a.per_year_eur != null ? l`<br />${o("a.payback.rate").replace("{eur}", k(a.per_year_eur, 0))}` : h}
              ${t ? l`<br />${o("a.payback.eta").replace("{date}", t.toLocaleDateString(yt(), { month: "long", year: "numeric" }))}` : h}`}</div>` : h}
    </div>`;
  }
  /** Energy and money per month (or year), with the capacity tariff; CSV export. */
  _periods() {
    var s, r;
    if (this.loadId) return h;
    const e = (s = this._data) == null ? void 0 : s.periods;
    if (!e || !((r = e.months) != null && r.length)) return h;
    const a = this._showYears ? [...e.years].reverse() : [...e.months].reverse(), t = a.some((n) => n.capacity_eur), i = [{ value: "m", label: o("a.periods.months") }, { value: "y", label: o("a.periods.years") }];
    return l`<div class="card"><div class="card-head"><h2>${o("a.periods")}</h2>
        <sm-segmented size="sm" .options=${i} .value=${this._showYears ? "y" : "m"}
          @value-changed=${(n) => this._showYears = n.detail.value === "y"}></sm-segmented>
        <button class="text" @click=${async () => {
      const n = await pa(this.hass);
      ca(n.filename, n.csv);
    }}>${o("a.csv")}</button></div>
      <div class="scroll"><table>
        <tr><th>${this._showYears ? o("a.year") : o("a.month")}</th><th class="num">${o("a.pv")}</th><th class="num">${o("a.import")}</th>
          <th class="num">${o("a.export")}</th><th class="num">${o("a.import_cost")}</th><th class="num">${o("a.export_income")}</th>
          ${t ? l`<th class="num">${o("a.capacity")}</th>` : h}<th class="num">${o("a.solar_saving")}</th></tr>
        ${a.map((n) => l`<tr>
          <td class=${n.final === !1 ? "prov" : ""}>${n.month ?? n.year}${n.final === !1 ? " *" : ""}${n.estimated ? " ~" : ""}</td>
          <td class="num">${w(n.pv_kwh, 0)}</td><td class="num">${w(n.import_kwh, 0)}</td><td class="num">${w(n.export_kwh, 0)}</td>
          <td class="num">${k(n.import_eur)}</td><td class="num">${k(n.export_eur)}</td>
          ${t ? l`<td class="num">${k(n.capacity_eur)}</td>` : h}<td class="num">${k(n.solar_eur)}</td></tr>`)}
      </table></div>
      <div class="note">* ${o("a.money.provisional_short")} · ~ ${o("a.money.estimated_short")}</div>
    </div>`;
  }
  /** The recorded energy of this range (last 14 days at most) under other tariffs. */
  _simulation() {
    var s;
    if (this.loadId) return h;
    const e = this._sim, a = ["current", "fixed", "dynamic", "monthly"], t = (e == null ? void 0 : e.scenarios) ?? {}, i = (s = Object.entries(t).sort((r, n) => r[1].net_eur - n[1].net_eur)[0]) == null ? void 0 : s[0];
    return l`<div class="card"><div class="card-head"><h2>${o("a.sim")}</h2></div>
      <div class="note">${o("a.sim.desc")}</div>
      <div class="simform">
        <label>${o("a.sim.fixed_import")} (${De()}/kWh)<input type="number" step="0.01" .value=${this._simImport ?? ""}
          @change=${(r) => this._simImport = r.target.value === "" ? null : Number(r.target.value)} /></label>
        <label>${o("a.sim.fixed_export")} (${De()}/kWh)<input type="number" step="0.01" .value=${this._simExport ?? ""}
          @change=${(r) => this._simExport = r.target.value === "" ? null : Number(r.target.value)} /></label>
        <button class="text" ?disabled=${this._simBusy} @click=${this._runSim}>${this._simBusy ? "…" : o("a.sim.run")}</button>
      </div>
      ${e ? l`<table>
            <tr><th>${o("a.sim.tariff")}</th><th class="num">${o("a.import_cost")}</th><th class="num">${o("a.export_income")}</th><th class="num">${o("a.net_cost")}</th></tr>
            ${a.filter((r) => t[r]).map((r) => l`<tr class=${r === i ? "best" : ""}><td>${o(`a.sim.${r}`)}</td>
              <td class="num">${k(t[r].import_eur)}</td><td class="num">${k(t[r].export_eur)}</td><td class="num">${k(t[r].net_eur)}</td></tr>`)}
          </table>
          <div class="note">${o("a.sim.energy").replace("{imp}", We(e.energy.import_kwh)).replace("{exp}", We(e.energy.export_kwh)).replace("{from}", new Date(e.start * 1e3).toLocaleDateString(yt())).replace("{to}", new Date(e.end * 1e3).toLocaleDateString(yt()))}
            ${Object.values(t).some((r) => r.missing_minutes) ? l`<br />${o("a.sim.missing")}` : h}
            ${e.spot_available ? e.spot_formula ? h : l`<br />${o("a.sim.no_formula")}` : l`<br />${o("a.sim.no_spot")}`}</div>` : h}
    </div>`;
  }
  _sessions() {
    var i;
    const e = this.loadId ? this.loads.find((s) => s.id === this.loadId) : null;
    if (!e || e.type !== "ev") return h;
    const a = [...((i = this._data) == null ? void 0 : i.sessions) ?? []].reverse();
    if (!a.length) return h;
    const t = (s) => s ? new Date(s * 1e3).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : o("a.ongoing");
    return l`<div class="card"><div class="card-head"><h2>${o("a.sessions")}</h2><span class="meta">${a.length}</span></div>
      <table>
        <tr><th>${o("a.start")}</th><th>${o("a.end")}</th><th class="num">${o("a.energy")}</th><th class="num">${o("a.solar_share")}</th><th class="num">${o("a.soc")}</th></tr>
        ${a.map((s) => l`<tr><td>${t(s.start)}</td><td>${t(s.end)}</td><td class="num">${w(s.kwh)}</td>
          <td class="num">${ge(s.kwh > 0 ? s.solar_kwh / s.kwh : null)}</td><td class="num">${s.soc_start ?? "–"}% → ${s.soc_end ?? "–"}%</td></tr>`)}
      </table></div>`;
  }
  render() {
    const e = [{ value: "", label: o("a.all"), icon: "mdi:home-lightning-bolt-outline" }].concat(
      this.loads.map((t) => ({ value: t.id, label: t.name, icon: t.icon || be(t.type) }))
    ), a = ["today", "yesterday", "7d", "30d", "month"];
    return l`
      <div class="toolbar">
        <sm-segmented class="loads" wrap .options=${e} .value=${this.loadId ?? ""}
          @value-changed=${(t) => {
      this.loadId = t.detail.value || null, this.dispatchEvent(new CustomEvent("analytics-load", { detail: { id: this.loadId }, bubbles: !0, composed: !0 }));
    }}></sm-segmented>
        <sm-segmented class="range" size="sm" .options=${a.map((t) => ({ value: t, label: o(`a.range.${t}`) }))} .value=${this._range}
          @value-changed=${(t) => {
      this._range = t.detail.value, this._fetch();
    }}></sm-segmented>
      </div>
      <sm-plan .hass=${this.hass} .loads=${this.loads} .loadId=${this.loadId}></sm-plan>
      <div class="card"><div class="card-head"><h2>${o("a.summary")}</h2>${this._loading ? l`<span class="meta">…</span>` : h}</div>${this._summary()}</div>
      ${this._savings()}
      <div class="card"><div class="card-head"><h2>${o("a.timeline")}</h2></div><div class="card-body">${this._history()}</div></div>
      ${this._sessions()}
      <div class="two">${this._daily()}${this._rhythm()}${this._quarters()}</div>
      ${this._periods()}
      ${this._simulation()}
    `;
  }
};
T.styles = [
  W,
  oe,
  E`
      :host { display: flex; flex-direction: column; gap: 16px; }
      .toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
      .toolbar sm-segmented.loads { flex: 1 1 420px; max-width: 760px; }
      .toolbar sm-segmented.range { flex: 0 1 420px; }
      .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; padding: 0 16px 16px; }
      .tile { background: var(--sm-fill); border-radius: var(--sm-radius-sm); padding: 12px; }
      .tile .v { font-size: 22px; font-weight: 400; font-variant-numeric: tabular-nums; }
      .tile .l { font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; }
      .tile .bar { height: 6px; border-radius: 3px; overflow: hidden; display: flex; background: var(--sm-fill-strong); margin-top: 8px; }
      .why { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 16px 16px; }
      table { border-collapse: collapse; width: 100%; font-size: 14px; }
      th, td { text-align: left; padding: 10px 16px; border-top: 1px solid var(--sm-border); }
      th { font-weight: 500; font-size: 12px; color: var(--secondary-text-color); border-top: none; }
      td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
      .swatch { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 8px; }
      .empty { padding: 32px 16px; text-align: center; color: var(--secondary-text-color); }
      .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 16px; }
      .note { font-size: 12px; color: var(--secondary-text-color); padding: 0 16px 12px; }
      .scroll { overflow-x: auto; }
      .progress { height: 10px; border-radius: 5px; background: var(--sm-fill-strong); overflow: hidden; margin: 4px 16px 8px; }
      .progress > div { height: 100%; background: var(--sm-solar); }
      .pb { padding: 0 16px 16px; font-size: 14px; line-height: 1.6; }
      .simform { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; padding: 0 16px 12px; }
      .simform label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
      .simform input { font: inherit; width: 120px; height: 40px; padding: 0 10px; border-radius: var(--sm-radius-sm); border: 1px solid var(--sm-border-strong); background: var(--sm-surface); color: var(--primary-text-color); }
      tr.best td { font-weight: 500; }
      td.prov { color: var(--secondary-text-color); }
    `
];
B([
  _({ attribute: !1 })
], T.prototype, "hass", 2);
B([
  _({ attribute: !1 })
], T.prototype, "loads", 2);
B([
  _()
], T.prototype, "loadId", 2);
B([
  _({ type: Number })
], T.prototype, "peakLimit", 2);
B([
  b()
], T.prototype, "_range", 2);
B([
  b()
], T.prototype, "_data", 2);
B([
  b()
], T.prototype, "_loading", 2);
B([
  b()
], T.prototype, "_sim", 2);
B([
  b()
], T.prototype, "_simBusy", 2);
B([
  b()
], T.prototype, "_simImport", 2);
B([
  b()
], T.prototype, "_simExport", 2);
B([
  b()
], T.prototype, "_showYears", 2);
T = B([
  D("sm-analytics")
], T);
var Is = Object.defineProperty, Rs = Object.getOwnPropertyDescriptor, I = (e, a, t, i) => {
  for (var s = i > 1 ? void 0 : i ? Rs(a, t) : a, r = e.length - 1, n; r >= 0; r--)
    (n = e[r]) && (s = (i ? n(a, t, s) : n(s)) || s);
  return i && s && Is(a, t, s), s;
};
const Vs = 6 * 3600;
let O = class extends z {
  constructor() {
    super(...arguments), this.narrow = !1, this._tab = "loads", this._detail = null, this._editing = !1, this._analyticsLoad = null, this._spark = {}, this._adding = null, this._addBusy = !1, this._addError = "", this._save = "", this._error = "", this._started = !1;
  }
  updated(e) {
    e.has("hass") && this.hass && !this._started && this._init();
  }
  connectedCallback() {
    super.connectedCallback(), this.hass && !this._started && this._init();
  }
  disconnectedCallback() {
    var e;
    super.disconnectedCallback(), (e = this._unsub) == null || e.call(this), this._unsub = void 0, window.clearInterval(this._sparkTimer), this._started = !1;
  }
  async _init() {
    this._started = !0, Qa(this.hass.language);
    try {
      await this._reload(), this._unsub = await Ht(this.hass, (e) => this._live = e), this._loadSpark(), this._sparkTimer = window.setInterval(() => this._loadSpark(), 6e4);
    } catch (e) {
      this._error = (e == null ? void 0 : e.message) ?? String(e), this._started = !1;
    }
  }
  async _reload() {
    this._config = await Wa(this.hass), ts(this._config.currency, this.hass.language), this._live = this._config.live;
  }
  async _loadSpark() {
    const e = Date.now() / 1e3;
    try {
      const a = await da(this.hass, e - Vs, e, null), t = {};
      for (const i of a.timeline.rows)
        for (const [s, r] of Object.entries(i[3]))
          (t[s] ?? (t[s] = [])).push([i[0], Math.abs(r[0] ?? 0), r[1] ?? 0]);
      this._spark = t;
    } catch {
    }
  }
  async _resubscribe() {
    var e;
    (e = this._unsub) == null || e.call(this), this._unsub = void 0;
    for (let a = 0; a < 20; a++) {
      await new Promise((t) => setTimeout(t, 500));
      try {
        await this._reload(), this._unsub = await Ht(this.hass, (t) => this._live = t);
        return;
      } catch {
      }
    }
  }
  _flashSave(e) {
    this._save = e, window.clearTimeout(this._saveTimer), e === "saved" && (this._saveTimer = window.setTimeout(() => this._save = "", 2500));
  }
  _setOrder(e) {
    const a = this._config, t = new Map(a.loads.map((i) => [i.id, i]));
    this._config = { ...a, loads: e.map((i) => t.get(i)).filter(Boolean) };
  }
  async _setMode(e, a) {
    const t = this._config;
    this._config = { ...t, loads: t.loads.map((i) => i.id === e ? { ...i, mode: a } : i) }, this._flashSave("saving"), await Ta(this.hass, e, a), this._flashSave("saved");
  }
  async _setMinPower(e, a) {
    const t = this._config;
    this._config = { ...t, loads: t.loads.map((i) => i.id === e ? { ...i, ev_min_power_w: a } : i) }, this._flashSave("saving"), await Ra(this.hass, e, a), this._flashSave("saved");
  }
  async _setOnCurrent(e, a) {
    const t = this._config;
    this._config = { ...t, loads: t.loads.map((i) => i.id === e ? { ...i, ev_on_current: a } : i) }, this._flashSave("saving"), await Ia(this.hass, e, a), this._flashSave("saved");
  }
  async _moveLoad(e, a) {
    const t = this._config.loads.map((r) => r.id), i = t.indexOf(e), s = i + a;
    s < 0 || s >= t.length || ([t[i], t[s]] = [t[s], t[i]], this._setOrder(t), await la(this.hass, t));
  }
  _addFields() {
    var s;
    const e = (r) => r.type === "ev", a = (r) => r.type === "battery", t = (r) => !e(r) && !a(r), i = (r) => e(r) && r.ev_driver === "tesla_ble_proxy";
    return [
      { key: "name", kind: "text" },
      { key: "type", kind: "select", options: ["switch", "ev", "battery"].map((r) => ({ value: r, label: o(`type.${r}`) })) },
      { key: "switch_entity", kind: "entity", domains: ["switch", "input_boolean", "light"], show: t },
      { key: "nominal_power_w", kind: "number", unit: "W", step: 50, show: t },
      { key: "bat_soc_entity", kind: "entity", domains: ["sensor"], show: a },
      { key: "bat_power_entity", kind: "entity", domains: ["sensor"], show: a, helper: o("f.bat_power_entity.help") },
      { key: "bat_power_sign", kind: "select", show: a, options: ["charge_positive", "discharge_positive"].map((r) => ({ value: r, label: o(`f.bat_sign.${r}`) })) },
      { key: "bat_setpoint_entity", kind: "entity", domains: ["number", "input_number"], show: a, helper: o("f.bat_setpoint_entity.help") },
      { key: "bat_capacity_kwh", kind: "number", unit: "kWh", step: 0.1, show: a },
      { key: "ev_driver", kind: "select", options: ["tesla_ble_proxy", "entities"].map((r) => ({ value: r, label: o(`f.ev_driver.${r}`) })), show: e },
      { key: "ev_proxy_url", kind: "text", show: i, helper: o("f.ev_proxy_url.help") },
      { key: "ev_vin", kind: "text", show: i },
      { key: "ev_charge_switch_entity", kind: "entity", domains: ["switch", "input_boolean"], show: (r) => e(r) && !i(r) },
      { key: "ev_current_entity", kind: "entity", domains: ["number", "input_number"], show: (r) => e(r) && !i(r) },
      { key: "power_entity", kind: "entity", domains: ["sensor"], helper: o("f.power_entity.help"), show: (r) => !a(r) },
      { key: "mode", kind: "select", options: kt((s = this._adding) == null ? void 0 : s.type).map((r) => {
        var n;
        return { value: r, label: o(Pt(r, (n = this._adding) == null ? void 0 : n.type)) };
      }) }
    ];
  }
  _startAdd() {
    this._addError = "", this._adding = { ...this._config.defaults.load, id: "", name: "", ev_driver: "tesla_ble_proxy" };
  }
  async _saveAdd() {
    const e = { ...this._adding };
    e.type !== "switch" && (!e.icon || e.icon === "mdi:water-boiler") && (e.icon = be(e.type)), kt(e.type).includes(e.mode) || (e.mode = e.type === "battery" ? "self" : "solar"), this._addBusy = !0;
    try {
      const a = await na(this.hass, e);
      this._adding = null, await this._resubscribe(), this._detail = a.load.id;
    } catch (a) {
      this._addError = (a == null ? void 0 : a.message) ?? String(a);
    } finally {
      this._addBusy = !1;
    }
  }
  _menuButton() {
    return this.narrow && customElements.get("ha-menu-button") ? l`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : h;
  }
  _saveIndicator() {
    if (!this._save) return h;
    const e = this._save === "saving" ? "mdi:cloud-upload-outline" : this._save === "saved" ? "mdi:check-circle-outline" : "mdi:alert-circle-outline";
    return l`<span class="save ${this._save}"><ha-icon .icon=${e}></ha-icon>${o(`save.${this._save}`)}</span>`;
  }
  _toolbar() {
    const e = this._config, a = this._detail ? e == null ? void 0 : e.loads.find((t) => t.id === this._detail) : void 0;
    return a ? l`<div class="toolbar">
        <button class="icon" @click=${() => this._detail = null} title=${o("nav.back")}><ha-icon icon="mdi:arrow-left"></ha-icon></button>
        <span class="title pad">${a.name}</span>
        ${this._saveIndicator()}
        <button class="icon" title=${o("load.analytics")} @click=${() => {
      this._analyticsLoad = a.id, this._detail = null, this._tab = "analytics";
    }}>
          <ha-icon icon="mdi:chart-line"></ha-icon></button>
      </div>` : l`<div class="toolbar">
        ${this._menuButton()}
        <span class="title ${this.narrow ? "" : "pad"}">SolarMind</span>
        ${this._saveIndicator()}
        ${this._tab === "loads" && (e != null && e.loads.length) ? l`<button class="icon" title=${this._editing ? o("nav.done") : o("nav.reorder")} @click=${() => this._editing = !this._editing}>
              <ha-icon .icon=${this._editing ? "mdi:check" : "mdi:pencil"}></ha-icon></button>` : h}
      </div>
      <nav class="tabs">
        ${["loads", "analytics", "settings"].map(
      (t) => l`<button class="tab ${this._tab === t ? "on" : ""}" @click=${() => {
        this._tab = t, this._editing = !1;
      }}>${o(`tab.${t}`)}</button>`
    )}
      </nav>`;
  }
  _content(e) {
    var t, i, s, r, n;
    const a = this._detail ? e.loads.findIndex((p) => p.id === this._detail) : -1;
    if (a >= 0) {
      const p = { ...e.defaults.load, ...e.loads[a] };
      return l`<sm-load-detail .hass=${this.hass} .load=${p} .live=${(i = (t = this._live) == null ? void 0 : t.loads) == null ? void 0 : i[p.id]} .spark=${this._spark[p.id] ?? []}
        .priority=${a + 1} .count=${e.loads.length}
        @set-mode=${(d) => this._setMode(d.detail.id, d.detail.mode)}
        @set-min-power=${(d) => this._setMinPower(d.detail.id, d.detail.power_w)}
        @set-on-current=${(d) => this._setOnCurrent(d.detail.id, d.detail.current)}
        @move-load=${(d) => this._moveLoad(d.detail.id, d.detail.delta)}
        @open-analytics=${(d) => {
        this._analyticsLoad = d.detail.id, this._detail = null, this._tab = "analytics";
      }}
        @load-saved=${async (d) => {
        this._flashSave("saved"), d.detail.renamed ? await this._resubscribe() : await this._reload();
      }}
        @load-deleted=${async () => {
        this._detail = null, await this._resubscribe();
      }}></sm-load-detail>`;
    }
    switch (this._tab) {
      case "analytics":
        return l`<sm-analytics .hass=${this.hass} .loads=${e.loads} .loadId=${this._analyticsLoad} .peakLimit=${((r = (s = this._live) == null ? void 0 : s.site) == null ? void 0 : r.peak_limit_w) ?? null}
          @analytics-load=${(p) => this._analyticsLoad = p.detail.id}></sm-analytics>`;
      case "settings":
        return l`<sm-settings .hass=${this.hass} .settings=${e.settings} .site=${(n = this._live) == null ? void 0 : n.site} .narrow=${this.narrow}
          @saving=${() => this._flashSave("saving")}
          @settings-saved=${(p) => {
          this._config = { ...e, settings: { ...e.settings, ...p.detail.settings } }, this._flashSave("saved");
        }}
          @save-error=${() => this._flashSave("error")}></sm-settings>`;
      default:
        return l`<sm-dashboard .hass=${this.hass} .loads=${e.loads} .live=${this._live} .spark=${this._spark} .editing=${this._editing}
          @open-load=${(p) => this._detail = p.detail.id}
          @set-mode=${(p) => this._setMode(p.detail.id, p.detail.mode)}
        @set-min-power=${(p) => this._setMinPower(p.detail.id, p.detail.power_w)}
          @set-on-current=${(p) => this._setOnCurrent(p.detail.id, p.detail.current)}
          @loads-reordered=${(p) => this._setOrder(p.detail.order)}
          @add-load=${this._startAdd}></sm-dashboard>`;
    }
  }
  render() {
    if (this._error) return l`<div class="err">${this._error}</div>`;
    const e = this._config;
    return l`
      ${this._toolbar()}
      ${e && e.version && e.version !== "0.3.1" ? l`<div class="stale"><ha-icon icon="mdi:update"></ha-icon>
            <span>${o("panel.stale").replace("{server}", e.version).replace("{panel}", "0.3.1")}</span>
            <button class="text" @click=${() => location.reload()}>${o("panel.reload")}</button></div>` : h}
      <main>${e ? this._content(e) : h}</main>
      ${this._adding ? l`<sm-dialog .heading=${o("loads.add")} .saveLabel=${o("load.add_save")} .busy=${this._addBusy} .error=${this._addError}
            .canSave=${!!this._adding.name} @closed=${() => this._adding = null} @save=${this._saveAdd}>
            <sm-form .hass=${this.hass} .fields=${this._addFields()} .data=${this._adding}
              @value-changed=${(a) => this._adding = { ...this._adding, [a.detail.key]: a.detail.value }}></sm-form>
          </sm-dialog>` : h}
    `;
  }
};
O.styles = [
  W,
  oe,
  E`
      .stale {
        display: flex; align-items: center; gap: 10px; margin: 12px 16px 0; padding: 10px 14px; border-radius: 12px;
        background: color-mix(in srgb, var(--sm-warn) 12%, transparent); color: var(--sm-warn-text); font-size: 14px;
      }
      .stale span { flex: 1; }
      :host {
        display: block; min-height: 100vh; background: var(--primary-background-color); color: var(--primary-text-color);
        font-family: var(--primary-font-family, Roboto, sans-serif); -webkit-font-smoothing: antialiased;
      }
      .toolbar {
        display: flex; align-items: center; height: 56px; padding: 0 12px; font-size: 20px; box-sizing: border-box;
        background-color: var(--app-header-background-color, var(--primary-background-color));
        color: var(--app-header-text-color, var(--primary-text-color));
        border-bottom: 1px solid var(--divider-color); position: sticky; top: 0; z-index: 4;
      }
      .toolbar .title { margin-left: 4px; font-weight: 400; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .toolbar .title.pad { margin-left: 12px; }
      .save { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; margin-right: 8px; --mdc-icon-size: 18px; }
      .save.saving { color: var(--primary-color); }
      .save.saved { color: var(--sm-ok-text); }
      .save.error { color: var(--sm-err-text); }
      .tabs {
        display: flex; border-bottom: 1px solid var(--divider-color); padding: 0 16px; background: var(--primary-background-color);
        position: sticky; top: 56px; z-index: 3; overflow-x: auto; scrollbar-width: none;
      }
      .tab {
        padding: 12px 24px; cursor: pointer; border: none; background: none; color: var(--secondary-text-color); font: inherit;
        font-size: 14px; font-weight: 500; border-bottom: 2px solid transparent; white-space: nowrap;
      }
      .tab:hover { color: var(--primary-text-color); }
      .tab.on { color: var(--primary-color); border-bottom-color: var(--primary-color); }
      main { padding: 24px; max-width: 1400px; margin: 0 auto; box-sizing: border-box; }
      @media (max-width: 600px) { main { padding: 12px; } .tab { padding: 12px 16px; } }
      .err { padding: 24px; color: var(--sm-err-text); }
    `
];
I([
  _({ attribute: !1 })
], O.prototype, "hass", 2);
I([
  _({ type: Boolean })
], O.prototype, "narrow", 2);
I([
  b()
], O.prototype, "_config", 2);
I([
  b()
], O.prototype, "_live", 2);
I([
  b()
], O.prototype, "_tab", 2);
I([
  b()
], O.prototype, "_detail", 2);
I([
  b()
], O.prototype, "_editing", 2);
I([
  b()
], O.prototype, "_analyticsLoad", 2);
I([
  b()
], O.prototype, "_spark", 2);
I([
  b()
], O.prototype, "_adding", 2);
I([
  b()
], O.prototype, "_addBusy", 2);
I([
  b()
], O.prototype, "_addError", 2);
I([
  b()
], O.prototype, "_save", 2);
I([
  b()
], O.prototype, "_error", 2);
O = I([
  D("solarmind-panel")
], O);
export {
  O as SolarMindPanel
};
