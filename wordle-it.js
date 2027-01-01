this.wordle = this.wordle || {}, this.wordle.bundle = function(e) {
  "use strict";

  function a(e) {
      return (a = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e) {
          return typeof e
      } : function(e) {
          return e && "function" == typeof Symbol && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e
      })(e)
  }

  function s(e, a) {
      if (!(e instanceof a)) throw new TypeError("Cannot call a class as a function")
  }

  function t(e, a) {
      for (var s = 0; s < a.length; s++) {
          var t = a[s];
          t.enumerable = t.enumerable || !1, t.configurable = !0, "value" in t && (t.writable = !0), Object.defineProperty(e, t.key, t)
      }
  }

  function o(e, a, s) {
      return a && t(e.prototype, a), s && t(e, s), e
  }

  function r(e, a, s) {
      return a in e ? Object.defineProperty(e, a, {
          value: s,
          enumerable: !0,
          configurable: !0,
          writable: !0
      }) : e[a] = s, e
  }

  function n(e, a) {
      if ("function" != typeof a && null !== a) throw new TypeError("Super expression must either be null or a function");
      e.prototype = Object.create(a && a.prototype, {
          constructor: {
              value: e,
              writable: !0,
              configurable: !0
          }
      }), a && l(e, a)
  }

  function i(e) {
      return (i = Object.setPrototypeOf ? Object.getPrototypeOf : function(e) {
          return e.__proto__ || Object.getPrototypeOf(e)
      })(e)
  }

  function l(e, a) {
      return (l = Object.setPrototypeOf || function(e, a) {
          return e.__proto__ = a, e
      })(e, a)
  }

  function d() {
      if ("undefined" == typeof Reflect || !Reflect.construct) return !1;
      if (Reflect.construct.sham) return !1;
      if ("function" == typeof Proxy) return !0;
      try {
          return Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], (function() {}))), !0
      } catch (e) {
          return !1
      }
  }

  function u(e, a, s) {
      return (u = d() ? Reflect.construct : function(e, a, s) {
          var t = [null];
          t.push.apply(t, a);
          var o = new(Function.bind.apply(e, t));
          return s && l(o, s.prototype), o
      }).apply(null, arguments)
  }

  function c(e) {
      var a = "function" == typeof Map ? new Map : void 0;
      return (c = function(e) {
          if (null === e || (s = e, -1 === Function.toString.call(s).indexOf("[native code]"))) return e;
          var s;
          if ("function" != typeof e) throw new TypeError("Super expression must either be null or a function");
          if (void 0 !== a) {
              if (a.has(e)) return a.get(e);
              a.set(e, t)
          }

          function t() {
              return u(e, arguments, i(this).constructor)
          }
          return t.prototype = Object.create(e.prototype, {
              constructor: {
                  value: t,
                  enumerable: !1,
                  writable: !0,
                  configurable: !0
              }
          }), l(t, e)
      })(e)
  }

  function p(e) {
      if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      return e
  }

  function m(e, a) {
      return !a || "object" != typeof a && "function" != typeof a ? p(e) : a
  }

  function h(e) {
      var a = d();
      return function() {
          var s, t = i(e);
          if (a) {
              var o = i(this).constructor;
              s = Reflect.construct(t, arguments, o)
          } else s = t.apply(this, arguments);
          return m(this, s)
      }
  }

  function y(e, a) {
      return function(e) {
          if (Array.isArray(e)) return e
      }(e) || function(e, a) {
          var s = null == e ? null : "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"];
          if (null == s) return;
          var t, o, r = [],
              n = !0,
              i = !1;
          try {
              for (s = s.call(e); !(n = (t = s.next()).done) && (r.push(t.value), !a || r.length !== a); n = !0);
          } catch (e) {
              i = !0, o = e
          } finally {
              try {
                  n || null == s.return || s.return()
              } finally {
                  if (i) throw o
              }
          }
          return r
      }(e, a) || b(e, a) || function() {
          throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")
      }()
  }

  function g(e) {
      return function(e) {
          if (Array.isArray(e)) return f(e)
      }(e) || function(e) {
          if ("undefined" != typeof Symbol && null != e[Symbol.iterator] || null != e["@@iterator"]) return Array.from(e)
      }(e) || b(e) || function() {
          throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")
      }()
  }

  function b(e, a) {
      if (e) {
          if ("string" == typeof e) return f(e, a);
          var s = Object.prototype.toString.call(e).slice(8, -1);
          return "Object" === s && e.constructor && (s = e.constructor.name), "Map" === s || "Set" === s ? Array.from(e) : "Arguments" === s || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(s) ? f(e, a) : void 0
      }
  }

  function f(e, a) {
      (null == a || a > e.length) && (a = e.length);
      for (var s = 0, t = new Array(a); s < a; s++) t[s] = e[s];
      return t
  }
  var k = document.createElement("template");
  k.innerHTML = "\n<style>\n  :host {\n    display: inline-block;\n  }\n  .tile {\n    width: 100%;\n    display: inline-flex;\n    justify-content: center;\n    align-items: center;\n    font-size: 2rem;\n    line-height: 2rem;\n    font-weight: bold;\n    vertical-align: middle;\n    box-sizing: border-box;\n    color: var(--tile-text-color);\n    text-transform: uppercase;\n    user-select: none;\n  }\n  .tile::before {\n    content: '';\n    display: inline-block;\n    padding-bottom: 100%;\n  }\n\n  .tile[data-state='empty'] {\n    border: 2px solid var(--color-tone-4);\n  }\n  .tile[data-state='tbd'] {\n    background-color: var(--color-tone-7);\n    border: 2px solid var(--color-tone-3);\n    color: var(--color-tone-1);\n  }\n  .tile[data-state='correct'] {\n    background-color: var(--color-correct);\n  }\n  .tile[data-state='present'] {\n    background-color: var(--color-present);\n  }\n  .tile[data-state='absent'] {\n    background-color: var(--color-absent);\n  }\n\n  .tile[data-animation='pop'] {\n    animation-name: PopIn;\n    animation-duration: 100ms;\n  }\n\n  @keyframes PopIn {\n    from {\n      transform: scale(0.8);\n      opacity: 0;\n    }\n\n    40% {\n      transform: scale(1.1);\n      opacity: 1;\n    }\n  }\n  .tile[data-animation='flip-in'] {\n    animation-name: FlipIn;\n    animation-duration: 250ms;\n    animation-timing-function: ease-in;\n  }\n  @keyframes FlipIn {\n    0% {\n      transform: rotateX(0);\n    }\n    100% {\n      transform: rotateX(-90deg);\n    }\n  }\n  .tile[data-animation='flip-out'] {\n    animation-name: FlipOut;\n    animation-duration: 250ms;\n    animation-timing-function: ease-in;\n  }\n  @keyframes FlipOut {\n    0% {\n      transform: rotateX(-90deg);\n    }\n    100% {\n      transform: rotateX(0);\n    }\n  }\n</style>\n<div class=\"tile\" data-state=\"empty\" data-animation=\"idle\"></div>\n";
  // A hint is a visual guide only. It never becomes part of the submitted guess.
  k.content.querySelector("style").textContent += `
    :host([hint]) { position: relative; }
    .guide {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      pointer-events: none;
      font: bold 1.75rem/1 system-ui;
      color: var(--color-tone-1);
      border: 2px dashed var(--color-correct);
      background: var(--color-tone-7);
    }
    :host([letter]) .guide {
      inset: 0 0 auto auto;
      font-size: 0.65rem;
      padding: 1px 2px;
      color: var(--tile-text-color);
      background: var(--color-correct);
      border: none;
    }
  `;
  var v = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), r(p(e = a.call(this)), "_letter", ""), r(p(e), "_state", "empty"), r(p(e), "_animation", "idle"), r(p(e), "_last", !1), r(p(e), "_reveal", !1), e.attachShadow({
              mode: "open"
          }), e
      }
      return o(t, [{
          key: "last",
          set: function(e) {
              this._last = e
          }
      }, {
          key: "connectedCallback",
          value: function() {
              var e = this;
              this.shadowRoot.appendChild(k.content.cloneNode(!0)), this.$tile = this.shadowRoot.querySelector(".tile"), this.$tile.addEventListener("animationend", (function(a) {
                  "PopIn" === a.animationName && (e._animation = "idle"), "FlipIn" === a.animationName && (e.$tile.dataset.state = e._state, e._animation = "flip-out"), "FlipOut" === a.animationName && (e._animation = "idle", e._last && e.dispatchEvent(new CustomEvent("game-last-tile-revealed-in-row", {
                      bubbles: !0,
                      composed: !0
                  }))), e._render()
              })), this._render()
          }
      }, {
          key: "attributeChangedCallback",
          value: function(e, a, s) {
              switch (e) {
                  case "letter":
                      if (s === a) break;
                      var t = "null" === s ? "" : s;
                      this._letter = t, this._state = t ? "tbd" : "empty", this._animation = t ? "pop" : "idle";
                      break;
                  case "evaluation":
                      if (!s) break;
                      this._state = s;
                      break;
                  case "reveal":
                      this._animation = "flip-in", this._reveal = !0
              }
              this._render()
          }
      }, {
          key: "_render",
          value: function() {
              this.$tile && (this.$tile.textContent = this._letter, ["empty", "tbd"].includes(this._state) && (this.$tile.dataset.state = this._state), (["empty", "tbd"].includes(this._state) || this._reveal) && this.$tile.dataset.animation != this._animation && (this.$tile.dataset.animation = this._animation))
          }
      }], [{
          key: "observedAttributes",
          get: function() {
              return ["letter", "evaluation", "reveal"]
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-tile", v);
  var w = document.createElement("template");
  w.innerHTML = '\n  <style>\n    :host {\n      display: block;\n    }\n    :host([invalid]){\n      animation-name: Shake;\n      animation-duration: 600ms;\n    }\n    .row {\n      display: grid;\n      grid-template-columns: repeat(5, 1fr);\n      grid-gap: 5px;\n    }\n    .win {\n      animation-name: Bounce;\n      animation-duration: 1000ms;\n    }\n\n    @keyframes Bounce {\n      0%, 20% {\n        transform: translateY(0);\n      }\n      40% {\n        transform: translateY(-30px);\n      }\n      50% {\n        transform: translateY(5px);\n      }\n      60% {\n        transform: translateY(-15px);\n      }\n      80% {\n        transform: translateY(2px);\n      }\n      100% {\n        transform: translateY(0);\n      }\n    }\n\n    @keyframes Shake {\n      10%,\n      90% {\n        transform: translateX(-1px);\n      }\n\n      20%,\n      80% {\n        transform: translateX(2px);\n      }\n\n      30%,\n      50%,\n      70% {\n        transform: translateX(-4px);\n      }\n\n      40%,\n      60% {\n        transform: translateX(4px);\n      }\n    }\n  </style>\n  <div class="row"></div>\n';
  var x = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), (e = a.call(this)).attachShadow({
              mode: "open"
          }), e._letters = "", e._evaluation = [], e._length, e
      }
      return o(t, [{
          key: "evaluation",
          get: function() {
              return this._evaluation
          },
          set: function(e) {
              var a = this;
              this._evaluation = e, this.$tiles && this.$tiles.forEach((function(e, s) {
                  if (e.hasAttribute("hint")) {
                      e.shadowRoot.querySelector(".guide").remove();
                      e.removeAttribute("hint");
                  }
                  e.setAttribute("evaluation", a._evaluation[s]), setTimeout((function() {
                      e.setAttribute("reveal", "")
                  }), document.body.classList.contains("reduce-motion") ? 0 : 155 * s)
              }))
          }
      }, {
          key: "connectedCallback",
          value: function() {
              var e = this;
              this.shadowRoot.appendChild(w.content.cloneNode(!0)), this.$row = this.shadowRoot.querySelector(".row");
              this.$row.style.gridTemplateColumns = "repeat(" + this._length + ", 1fr)";
              for (var a = function(a) {
                      var s = document.createElement("game-tile"),
                          t = e._letters[a];
                      (t && s.setAttribute("letter", t), e._evaluation[a]) && (s.setAttribute("evaluation", e._evaluation[a]), setTimeout((function() {
                          s.setAttribute("reveal", "")
                      }), document.body.classList.contains("reduce-motion") ? 0 : 100 * a));
                      a === e._length - 1 && (s.last = !0), e.$row.appendChild(s)
                  }, s = 0; s < this._length; s++) a(s);
              this.$tiles = this.shadowRoot.querySelectorAll("game-tile"), this.addEventListener("animationend", (function(a) {
                  "Shake" === a.animationName && e.removeAttribute("invalid")
              }))
          }
      }, {
          key: "attributeChangedCallback",
          value: function(e, a, s) {
              switch (e) {
                  case "letters":
                      this._letters = s || "";
                      break;
                  case "length":
                      this._length = parseInt(s, 10);
                      break;
                  case "win":
                      if (null === s) {
                          this.$tiles.forEach((function(e) {
                              e.classList.remove("win")
                          }));
                          break
                      }
                      this.$tiles.forEach((function(e, a) {
                          e.classList.add("win"), e.style.animationDelay = "".concat(100 * a, "ms")
                      }))
              }
              this._render()
          }
      }, {
          key: "_render",
          value: function() {
              var e = this;
              this.$row && this.$tiles.forEach((function(a, s) {
                  var t = e._letters[s];
                  t ? a.setAttribute("letter", t) : a.removeAttribute("letter")
              }))
          }
      }], [{
          key: "observedAttributes",
          get: function() {
              return ["letters", "length", "invalid", "win"]
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-row", x);
  var z = document.createElement("template");
  z.innerHTML = "\n  <slot></slot>\n";
  var j = "darkTheme",
      S = "colorBlindTheme",
      _ = function(e) {
          n(t, e);
          var a = h(t);

          function t() {
              var e;
              s(this, t), r(p(e = a.call(this)), "isDarkTheme", !1), r(p(e), "isColorBlindTheme", !1), e.attachShadow({
                  mode: "open"
              });
              var n = window.matchMedia("(prefers-color-scheme: dark)"),
                  i = JSON.parse(window.localStorage.getItem(S));
              const syncTheme = () => {
                  const value = JSON.parse(localStorage.getItem(j));
                  e.setDarkTheme(typeof value === "boolean" ? value : n.matches);
              };
              n.addEventListener("change", syncTheme);
              window.addEventListener("parle-theme", syncTheme);
              return syncTheme(), !0 !== i && !1 !== i || e.setColorBlindTheme(i), e
          }
          return o(t, [{
              key: "setDarkTheme",
              value: function(e) {
                  var a = document.querySelector("body");
                  a.classList.toggle("nightmode", e), this.isDarkTheme = e
              }
          }, {
              key: "setColorBlindTheme",
              value: function(e) {
                  var a = document.querySelector("body");
                  e && !a.classList.contains("colorblind") ? a.classList.add("colorblind") : a.classList.remove("colorblind"), this.isColorBlindTheme = e, window.localStorage.setItem(S, JSON.stringify(e))
              }
          }, {
              key: "connectedCallback",
              value: function() {
                  var e = this;
                  this.shadowRoot.appendChild(z.content.cloneNode(!0)), this.shadowRoot.addEventListener("game-setting-change", (function(a) {
                      var s = a.detail,
                          t = s.name,
                          o = s.checked;
                      switch (t) {
                          case "dark-theme":
                              return void e.setDarkTheme(o);
                          case "color-blind-theme":
                              return void e.setColorBlindTheme(o)
                      }
                  }))
              }
          }]), t
      }(c(HTMLElement));

  function q(e, a) {
      return e === a || e != e && a != a
  }

  function E(e, a) {
      for (var s = e.length; s--;)
          if (q(e[s][0], a)) return s;
      return -1
  }
  customElements.define("game-theme-manager", _);
  var A = Array.prototype.splice;

  function L(e) {
      var a = -1,
          s = null == e ? 0 : e.length;
      for (this.clear(); ++a < s;) {
          var t = e[a];
          this.set(t[0], t[1])
      }
  }
  L.prototype.clear = function() {
      this.__data__ = [], this.size = 0
  }, L.prototype.delete = function(e) {
      var a = this.__data__,
          s = E(a, e);
      return !(s < 0) && (s == a.length - 1 ? a.pop() : A.call(a, s, 1), --this.size, !0)
  }, L.prototype.get = function(e) {
      var a = this.__data__,
          s = E(a, e);
      return s < 0 ? void 0 : a[s][1]
  }, L.prototype.has = function(e) {
      return E(this.__data__, e) > -1
  }, L.prototype.set = function(e, a) {
      var s = this.__data__,
          t = E(s, e);
      return t < 0 ? (++this.size, s.push([e, a])) : s[t][1] = a, this
  };
  var T = "object" == ("undefined" == typeof global ? "undefined" : a(global)) && global && global.Object === Object && global,
      I = "object" == ("undefined" == typeof self ? "undefined" : a(self)) && self && self.Object === Object && self,
      C = T || I || Function("return this")(),
      M = C.Symbol,
      O = Object.prototype,
      R = O.hasOwnProperty,
      $ = O.toString,
      P = M ? M.toStringTag : void 0;
  var N = Object.prototype.toString;
  var H = M ? M.toStringTag : void 0;

  function G(e) {
      return null == e ? void 0 === e ? "[object Undefined]" : "[object Null]" : H && H in Object(e) ? function(e) {
          var a = R.call(e, P),
              s = e[P];
          try {
              e[P] = void 0;
              var t = !0
          } catch (e) {}
          var o = $.call(e);
          return t && (a ? e[P] = s : delete e[P]), o
      }(e) : function(e) {
          return N.call(e)
      }(e)
  }

  function D(e) {
      var s = a(e);
      return null != e && ("object" == s || "function" == s)
  }

  function B(e) {
      if (!D(e)) return !1;
      var a = G(e);
      return "[object Function]" == a || "[object GeneratorFunction]" == a || "[object AsyncFunction]" == a || "[object Proxy]" == a
  }
  var F, W = C["__core-js_shared__"],
      Y = (F = /[^.]+$/.exec(W && W.keys && W.keys.IE_PROTO || "")) ? "Symbol(src)_1." + F : "";
  var J = Function.prototype.toString;
  var U = /^\[object .+?Constructor\]$/,
      X = Function.prototype,
      K = Object.prototype,
      V = X.toString,
      Q = K.hasOwnProperty,
      Z = RegExp("^" + V.call(Q).replace(/[\\^$.*+?()[\]{}|]/g, "\\$&").replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g, "$1.*?") + "$");

  function ee(e) {
      return !(!D(e) || (a = e, Y && Y in a)) && (B(e) ? Z : U).test(function(e) {
          if (null != e) {
              try {
                  return J.call(e)
              } catch (e) {}
              try {
                  return e + ""
              } catch (e) {}
          }
          return ""
      }(e));
      var a
  }

  function ae(e, a) {
      var s = function(e, a) {
          return null == e ? void 0 : e[a]
      }(e, a);
      return ee(s) ? s : void 0
  }
  var se = ae(C, "Map"),
      te = ae(Object, "create");
  var oe = Object.prototype.hasOwnProperty;
  var re = Object.prototype.hasOwnProperty;

  function ne(e) {
      var a = -1,
          s = null == e ? 0 : e.length;
      for (this.clear(); ++a < s;) {
          var t = e[a];
          this.set(t[0], t[1])
      }
  }

  function ie(e, s) {
      var t, o, r = e.__data__;
      return ("string" == (o = a(t = s)) || "number" == o || "symbol" == o || "boolean" == o ? "__proto__" !== t : null === t) ? r["string" == typeof s ? "string" : "hash"] : r.map
  }

  function le(e) {
      var a = -1,
          s = null == e ? 0 : e.length;
      for (this.clear(); ++a < s;) {
          var t = e[a];
          this.set(t[0], t[1])
      }
  }
  ne.prototype.clear = function() {
      this.__data__ = te ? te(null) : {}, this.size = 0
  }, ne.prototype.delete = function(e) {
      var a = this.has(e) && delete this.__data__[e];
      return this.size -= a ? 1 : 0, a
  }, ne.prototype.get = function(e) {
      var a = this.__data__;
      if (te) {
          var s = a[e];
          return "__lodash_hash_undefined__" === s ? void 0 : s
      }
      return oe.call(a, e) ? a[e] : void 0
  }, ne.prototype.has = function(e) {
      var a = this.__data__;
      return te ? void 0 !== a[e] : re.call(a, e)
  }, ne.prototype.set = function(e, a) {
      var s = this.__data__;
      return this.size += this.has(e) ? 0 : 1, s[e] = te && void 0 === a ? "__lodash_hash_undefined__" : a, this
  }, le.prototype.clear = function() {
      this.size = 0, this.__data__ = {
          hash: new ne,
          map: new(se || L),
          string: new ne
      }
  }, le.prototype.delete = function(e) {
      var a = ie(this, e).delete(e);
      return this.size -= a ? 1 : 0, a
  }, le.prototype.get = function(e) {
      return ie(this, e).get(e)
  }, le.prototype.has = function(e) {
      return ie(this, e).has(e)
  }, le.prototype.set = function(e, a) {
      var s = ie(this, e),
          t = s.size;
      return s.set(e, a), this.size += s.size == t ? 0 : 1, this
  };

  function de(e) {
      var a = this.__data__ = new L(e);
      this.size = a.size
  }
  de.prototype.clear = function() {
      this.__data__ = new L, this.size = 0
  }, de.prototype.delete = function(e) {
      var a = this.__data__,
          s = a.delete(e);
      return this.size = a.size, s
  }, de.prototype.get = function(e) {
      return this.__data__.get(e)
  }, de.prototype.has = function(e) {
      return this.__data__.has(e)
  }, de.prototype.set = function(e, a) {
      var s = this.__data__;
      if (s instanceof L) {
          var t = s.__data__;
          if (!se || t.length < 199) return t.push([e, a]), this.size = ++s.size, this;
          s = this.__data__ = new le(t)
      }
      return s.set(e, a), this.size = s.size, this
  };
  var ue = function() {
      try {
          var e = ae(Object, "defineProperty");
          return e({}, "", {}), e
      } catch (e) {}
  }();

  function ce(e, a, s) {
      "__proto__" == a && ue ? ue(e, a, {
          configurable: !0,
          enumerable: !0,
          value: s,
          writable: !0
      }) : e[a] = s
  }

  function pe(e, a, s) {
      (void 0 !== s && !q(e[a], s) || void 0 === s && !(a in e)) && ce(e, a, s)
  }
  var me, he = function(e, a, s) {
          for (var t = -1, o = Object(e), r = s(e), n = r.length; n--;) {
              var i = r[me ? n : ++t];
              if (!1 === a(o[i], i, o)) break
          }
          return e
      },
      ye = "object" == (void 0 === e ? "undefined" : a(e)) && e && !e.nodeType && e,
      ge = ye && "object" == ("undefined" == typeof module ? "undefined" : a(module)) && module && !module.nodeType && module,
      be = ge && ge.exports === ye ? C.Buffer : void 0,
      fe = be ? be.allocUnsafe : void 0;
  var ke = C.Uint8Array;

  function ve(e, a) {
      var s, t, o = a ? (s = e.buffer, t = new s.constructor(s.byteLength), new ke(t).set(new ke(s)), t) : e.buffer;
      return new e.constructor(o, e.byteOffset, e.length)
  }
  var we = Object.create,
      xe = function() {
          function e() {}
          return function(a) {
              if (!D(a)) return {};
              if (we) return we(a);
              e.prototype = a;
              var s = new e;
              return e.prototype = void 0, s
          }
      }();
  var ze, je, Se = (ze = Object.getPrototypeOf, je = Object, function(e) {
          return ze(je(e))
      }),
      _e = Object.prototype;

  function qe(e) {
      var a = e && e.constructor;
      return e === ("function" == typeof a && a.prototype || _e)
  }

  function Ee(e) {
      return null != e && "object" == a(e)
  }

  function Ae(e) {
      return Ee(e) && "[object Arguments]" == G(e)
  }
  var Le = Object.prototype,
      Te = Le.hasOwnProperty,
      Ie = Le.propertyIsEnumerable,
      Ce = Ae(function() {
          return arguments
      }()) ? Ae : function(e) {
          return Ee(e) && Te.call(e, "callee") && !Ie.call(e, "callee")
      },
      Me = Array.isArray;

  function Oe(e) {
      return "number" == typeof e && e > -1 && e % 1 == 0 && e <= 9007199254740991
  }

  function Re(e) {
      return null != e && Oe(e.length) && !B(e)
  }
  var $e = "object" == (void 0 === e ? "undefined" : a(e)) && e && !e.nodeType && e,
      Pe = $e && "object" == ("undefined" == typeof module ? "undefined" : a(module)) && module && !module.nodeType && module,
      Ne = Pe && Pe.exports === $e ? C.Buffer : void 0,
      He = (Ne ? Ne.isBuffer : void 0) || function() {
          return !1
      },
      Ge = Function.prototype,
      De = Object.prototype,
      Be = Ge.toString,
      Fe = De.hasOwnProperty,
      We = Be.call(Object);
  var Ye = {};
  Ye["[object Float32Array]"] = Ye["[object Float64Array]"] = Ye["[object Int8Array]"] = Ye["[object Int16Array]"] = Ye["[object Int32Array]"] = Ye["[object Uint8Array]"] = Ye["[object Uint8ClampedArray]"] = Ye["[object Uint16Array]"] = Ye["[object Uint32Array]"] = !0, Ye["[object Arguments]"] = Ye["[object Array]"] = Ye["[object ArrayBuffer]"] = Ye["[object Boolean]"] = Ye["[object DataView]"] = Ye["[object Date]"] = Ye["[object Error]"] = Ye["[object Function]"] = Ye["[object Map]"] = Ye["[object Number]"] = Ye["[object Object]"] = Ye["[object RegExp]"] = Ye["[object Set]"] = Ye["[object String]"] = Ye["[object WeakMap]"] = !1;
  var Je = "object" == (void 0 === e ? "undefined" : a(e)) && e && !e.nodeType && e,
      Ue = Je && "object" == ("undefined" == typeof module ? "undefined" : a(module)) && module && !module.nodeType && module,
      Xe = Ue && Ue.exports === Je && T.process,
      Ke = function() {
          try {
              var e = Ue && Ue.require && Ue.require("util").types;
              return e || Xe && Xe.binding && Xe.binding("util")
          } catch (e) {}
      }(),
      Ve = Ke && Ke.isTypedArray,
      Qe = Ve ? function(e) {
          return function(a) {
              return e(a)
          }
      }(Ve) : function(e) {
          return Ee(e) && Oe(e.length) && !!Ye[G(e)]
      };

  function Ze(e, a) {
      if (("constructor" !== a || "function" != typeof e[a]) && "__proto__" != a) return e[a]
  }
  var ea = Object.prototype.hasOwnProperty;

  function aa(e, a, s) {
      var t = e[a];
      ea.call(e, a) && q(t, s) && (void 0 !== s || a in e) || ce(e, a, s)
  }
  var sa = /^(?:0|[1-9]\d*)$/;

  function ta(e, s) {
      var t = a(e);
      return !!(s = null == s ? 9007199254740991 : s) && ("number" == t || "symbol" != t && sa.test(e)) && e > -1 && e % 1 == 0 && e < s
  }
  var oa = Object.prototype.hasOwnProperty;

  function ra(e, a) {
      var s = Me(e),
          t = !s && Ce(e),
          o = !s && !t && He(e),
          r = !s && !t && !o && Qe(e),
          n = s || t || o || r,
          i = n ? function(e, a) {
              for (var s = -1, t = Array(e); ++s < e;) t[s] = a(s);
              return t
          }(e.length, String) : [],
          l = i.length;
      for (var d in e) !a && !oa.call(e, d) || n && ("length" == d || o && ("offset" == d || "parent" == d) || r && ("buffer" == d || "byteLength" == d || "byteOffset" == d) || ta(d, l)) || i.push(d);
      return i
  }
  var na = Object.prototype.hasOwnProperty;

  function ia(e) {
      if (!D(e)) return function(e) {
          var a = [];
          if (null != e)
              for (var s in Object(e)) a.push(s);
          return a
      }(e);
      var a = qe(e),
          s = [];
      for (var t in e)("constructor" != t || !a && na.call(e, t)) && s.push(t);
      return s
  }

  function la(e) {
      return Re(e) ? ra(e, !0) : ia(e)
  }

  function da(e) {
      return function(e, a, s, t) {
          var o = !s;
          s || (s = {});
          for (var r = -1, n = a.length; ++r < n;) {
              var i = a[r],
                  l = t ? t(s[i], e[i], i, s, e) : void 0;
              void 0 === l && (l = e[i]), o ? ce(s, i, l) : aa(s, i, l)
          }
          return s
      }(e, la(e))
  }

  function ua(e, a, s, t, o, r, n) {
      var i = Ze(e, s),
          l = Ze(a, s),
          d = n.get(l);
      if (d) pe(e, s, d);
      else {
          var u, c = r ? r(i, l, s + "", e, a, n) : void 0,
              p = void 0 === c;
          if (p) {
              var m = Me(l),
                  h = !m && He(l),
                  y = !m && !h && Qe(l);
              c = l, m || h || y ? Me(i) ? c = i : Ee(u = i) && Re(u) ? c = function(e, a) {
                  var s = -1,
                      t = e.length;
                  for (a || (a = Array(t)); ++s < t;) a[s] = e[s];
                  return a
              }(i) : h ? (p = !1, c = function(e, a) {
                  if (a) return e.slice();
                  var s = e.length,
                      t = fe ? fe(s) : new e.constructor(s);
                  return e.copy(t), t
              }(l, !0)) : y ? (p = !1, c = ve(l, !0)) : c = [] : function(e) {
                  if (!Ee(e) || "[object Object]" != G(e)) return !1;
                  var a = Se(e);
                  if (null === a) return !0;
                  var s = Fe.call(a, "constructor") && a.constructor;
                  return "function" == typeof s && s instanceof s && Be.call(s) == We
              }(l) || Ce(l) ? (c = i, Ce(i) ? c = da(i) : D(i) && !B(i) || (c = function(e) {
                  return "function" != typeof e.constructor || qe(e) ? {} : xe(Se(e))
              }(l))) : p = !1
          }
          p && (n.set(l, c), o(c, l, t, r, n), n.delete(l)), pe(e, s, c)
      }
  }

  function ca(e, a, s, t, o) {
      e !== a && he(a, (function(r, n) {
          if (o || (o = new de), D(r)) ua(e, a, n, s, ca, t, o);
          else {
              var i = t ? t(Ze(e, n), r, n + "", e, a, o) : void 0;
              void 0 === i && (i = r), pe(e, n, i)
          }
      }), la)
  }

  function pa(e) {
      return e
  }

  function ma(e, a, s) {
      switch (s.length) {
          case 0:
              return e.call(a);
          case 1:
              return e.call(a, s[0]);
          case 2:
              return e.call(a, s[0], s[1]);
          case 3:
              return e.call(a, s[0], s[1], s[2])
      }
      return e.apply(a, s)
  }
  var ha = Math.max;
  var ya = ue ? function(e, a) {
          return ue(e, "toString", {
              configurable: !0,
              enumerable: !1,
              value: (s = a, function() {
                  return s
              }),
              writable: !0
          });
          var s
      } : pa,
      ga = Date.now;
  var ba = function(e) {
      var a = 0,
          s = 0;
      return function() {
          var t = ga(),
              o = 16 - (t - s);
          if (s = t, o > 0) {
              if (++a >= 800) return arguments[0]
          } else a = 0;
          return e.apply(void 0, arguments)
      }
  }(ya);

  function fa(e, a) {
      return ba(function(e, a, s) {
          return a = ha(void 0 === a ? e.length - 1 : a, 0),
              function() {
                  for (var t = arguments, o = -1, r = ha(t.length - a, 0), n = Array(r); ++o < r;) n[o] = t[a + o];
                  o = -1;
                  for (var i = Array(a + 1); ++o < a;) i[o] = t[o];
                  return i[a] = s(n), ma(e, this, i)
              }
      }(e, a, pa), e + "")
  }
  var ka, va = (ka = function(e, a, s) {
          ca(e, a, s)
      }, fa((function(e, s) {
          var t = -1,
              o = s.length,
              r = o > 1 ? s[o - 1] : void 0,
              n = o > 2 ? s[2] : void 0;
          for (r = ka.length > 3 && "function" == typeof r ? (o--, r) : void 0, n && function(e, s, t) {
                  if (!D(t)) return !1;
                  var o = a(s);
                  return !!("number" == o ? Re(t) && ta(s, t.length) : "string" == o && s in t) && q(t[s], e)
              }(s[0], s[1], n) && (r = o < 3 ? void 0 : r, o = 1), e = Object(e); ++t < o;) {
              var i = s[t];
              i && ka(e, i, t, r)
          }
          return e
      }))),
      wa = "gameState.v2",
      xa = {
          boardState: null,
          evaluations: null,
          rowIndex: null,
          solution: null,
          gameStatus: null,
          hints: [], lastPlayedTs: null,
          lastCompletedTs: null,
          restoringFromLocalStorage: null,
          hardMode: !1
      };

  function za() {
      var e = window.localStorage.getItem(wa) || JSON.stringify(xa);
      return JSON.parse(e)
  }

  function ja(patch, expectedPuzzleId) {
      const current = za();
      // A tab left open yesterday must not update today's board or hints.
      if (expectedPuzzleId && current.puzzleId !== expectedPuzzleId) return;
      // Arrays are complete snapshots. A deep merge keeps yesterday's entries for [].
      window.localStorage.setItem(wa, JSON.stringify({ ...current, ...patch }));
  }
  var Sa = document.createElement("template");
  Sa.innerHTML = `
  <style>
  .setting {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--color-tone-4);
    padding: 16px 0;
  }

  .title {
    font-size: 18px;
  }
  .text {
    padding-right: 8px;
  }
  .description {
    font-size: 12px;
    color: var(--color-tone-2);
  }

  #footnote {
    margin-top: 16px;
    padding: 16px;
    color: var(--color-tone-2);
    font-size: 12px;
    text-align: right;
  }

  .setting-disclosure { border-bottom: 1px solid var(--color-tone-4); }
  .setting-disclosure summary { cursor: pointer; font-size: 18px; padding: 16px 0; }
  .setting-content { padding-bottom: 16px; font-size: 14px; line-height: 1.5; }
  .setting-content p { margin: 0 0 8px; }
  .setting-content p:last-child { margin-bottom: 0; }
  .stats-profile-option { margin: 8px 0 12px; }
  .stats-profile-option p { font-size: 13px; margin: 4px 0 0; }
  .stats-backup-actions { display: flex; flex-wrap: wrap; gap: 8px 12px; }
  .stats-backup button {
    background: var(--color-tone-5);
    border: 0;
    border-radius: 4px;
    color: inherit;
    cursor: pointer;
    font: inherit;
    min-height: 44px;
    padding: 6px 12px;
  }
  #statistics-feedback:not(:empty) { margin-top: 8px; }

  @media only screen and (min-device-width : 320px) and (max-device-width : 480px) {
    .sections { --settings-gutter: 16px; }
    .setting, .setting-disclosure summary {
      padding-inline: var(--settings-gutter);
    }
    .setting-content {
      padding-inline: var(--settings-gutter);
    }
  }

  </style>
  <div class="sections">
    <section>
      <div class="setting">
        <div class="text">
          <div class="title">Il gioco si fa duro</div>
          <div class="description">Ogni lettera nota deve essere usata nei tentativi successivi</div>
        </div>
        <div class="control">
          <game-switch id="hard-mode" name="hard-mode"></game-switch>
        </div>
      </div>
      <div class="setting">
        <div class="text">
          <div class="title">Tema</div>
        </div>
        <div class="control">
          <select aria-label="Tema" id="dark-theme"><option value="system">Sistema</option><option value="false">Chiaro</option><option value="true">Scuro</option></select>
        </div>
      </div>
      <div class="setting">
        <div class="title">Rotazione caselle</div>
        <div class="control">
          <select aria-label="Rotazione caselle" id="motion"><option value="system">Sistema</option><option value="on">Attiva</option><option value="off">Disattiva</option></select>
        </div>
      </div>
      <div class="setting">
        <div class="text">
          <div class="title">Colori ad alto contrasto</div>
        </div>
        <div class="control">
          <game-switch id="color-blind-theme" name="color-blind-theme"></game-switch>
        </div>
      </div>
    </section>
    <details class="setting-disclosure stats-backup">
      <summary>Backup delle statistiche</summary>
      <div class="setting-content">
        <p>Salva una copia delle statistiche personali e della serie per trasferirle su un altro dispositivo.</p>
        <div class="stats-profile-option" hidden>
          <label><input type="checkbox" id="include-team-profile"> Includi il profilo squadra</label>
          <p>Conserva il file in un posto privato. Chi lo ha può usare il tuo profilo squadra.</p>
        </div>
        <div class="stats-backup-actions">
          <button type="button" id="export-statistics">Esporta statistiche</button>
          <button type="button" id="import-statistics">Importa statistiche</button>
          <input type="file" id="statistics-file" accept=".json,application/json" hidden>
        </div>
        <p id="statistics-feedback" role="status"></p>
      </div>
    </details>
  </div>
  <div id="footnote">
    <div id="puzzle-number"></div>
    <div id="build-info"></div>
  </div>
  `;
  Sa.content.querySelector("style").textContent += "select{font:inherit;color:inherit;background:var(--color-tone-6);padding:8px;border:0;border-radius:5px}";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function syncMotion() {
      const mode = localStorage.getItem("parle.motion") || "system";
      document.body.classList.toggle("reduce-motion",mode === "off" || (mode === "system" && reduced.matches));
  }
  reduced.addEventListener("change",syncMotion);
  syncMotion();
  var _a = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), r(p(e = a.call(this)), "gameApp", void 0), e.attachShadow({
              mode: "open"
          }), e
      }
      return o(t, [{
          key: "connectedCallback",
          value: function() {
              var a = this;
              var config = window.TEAM_CONFIG || {};
              var version = config.APP_VERSION ? "Versione " + config.APP_VERSION + " · " : "";
              this.shadowRoot.appendChild(Sa.content.cloneNode(!0)), this.shadowRoot.querySelector("#build-info").textContent = version + (config.BUILD_SHA ? "Build " + config.BUILD_SHA : "Build locale"), this.shadowRoot.querySelector("#puzzle-number").textContent = "#".concat(this.gameApp.dayOffset), this.shadowRoot.addEventListener("game-switch-change", (function(e) {
                  e.stopPropagation();
                  var s = e.detail,
                      t = s.name,
                      o = s.checked,
                      r = s.disabled;
                  a.dispatchEvent(new CustomEvent("game-setting-change", {
                      bubbles: !0,
                      composed: !0,
                      detail: {
                          name: t,
                          checked: o,
                          disabled: r
                      }
                  })), a.render()
              })), this.render();
              var stats = window.PersonalStatistics;
              var input = this.shadowRoot.getElementById("statistics-file");
              var feedback = this.shadowRoot.getElementById("statistics-feedback");
              var apiBase = config.API_BASE_URL?.replace(/\/$/, "");
              var includeProfile = this.shadowRoot.getElementById("include-team-profile");
              this.shadowRoot.querySelector(".stats-profile-option").hidden = !stats.teamProfile(localStorage, apiBase);
              this.shadowRoot.getElementById("export-statistics").onclick = function() {
                  try {
                      var profile = includeProfile.checked ? stats.teamProfile(localStorage, apiBase) : null;
                      var backup = stats.exportFile(stats.read(localStorage, za()), profile);
                      var url = URL.createObjectURL(new Blob([backup], { type: "application/json" }));
                      var link = document.createElement("a");
                      link.href = url;
                      link.download = profile ? "par-le-statistiche-e-profilo.json" : "par-le-statistiche.json";
                      document.body.appendChild(link);
                      link.click();
                      link.remove();
                      setTimeout(() => URL.revokeObjectURL(url), 30000);
                      feedback.textContent = "Download del backup avviato.";
                  } catch {
                      feedback.textContent = "Impossibile esportare le statistiche.";
                  }
              };
              this.shadowRoot.getElementById("import-statistics").onclick = function() { input.click(); };
              input.onchange = async function() {
                  var file = input.files[0];
                  input.value = "";
                  if (!file) return;
                  feedback.textContent = "";
                  var imported;
                  try {
                      if (file.size > 16384) throw new Error("Backup too large");
                      imported = stats.parseBackup(await file.text());
                  } catch {
                      feedback.textContent = "Il file non è un backup valido delle statistiche di Par-le in squadra.";
                      return;
                  }
                  if (imported.teamProfile && imported.teamProfile.apiBase !== apiBase) {
                      feedback.textContent = "Questo profilo squadra appartiene a un altro ambiente di gioco.";
                      return;
                  }
                  var confirmation = imported.teamProfile
                      ? "Importare le statistiche e usare il profilo squadra del backup su questo browser?"
                      : "Importare il backup e sostituire le statistiche personali di questo browser?";
                  var current = stats.teamProfile(localStorage, apiBase);
                  if (imported.teamProfile && current && current.deviceKey !== imported.teamProfile.deviceKey) {
                      confirmation += " Il profilo squadra attivo su questo browser verrà sostituito.";
                  }
                  if (!a.isConnected || !window.confirm(confirmation)) return;
                  try {
                      var game = za();
                      var completed = ["WIN", "FAIL"].includes(game.gameStatus) ? game.puzzleId : null;
                      if (stats.restore(localStorage, imported, apiBase, completed)) {
                          location.reload();
                          return;
                      }
                      feedback.textContent = imported.teamProfile ? "Statistiche e profilo squadra importati." : "Statistiche importate.";
                  } catch {
                      feedback.textContent = "Impossibile salvare le statistiche in questo browser.";
                  }
              };
          }
      }, {
          key: "render",
          value: function() {
              var e = document.querySelector("body");
              const theme = this.shadowRoot.getElementById("dark-theme");
              theme.value = localStorage.getItem(j) || "system";
              theme.onchange = () => {
                  if (theme.value === "system") localStorage.removeItem(j);
                  else localStorage.setItem(j, theme.value);
                  window.dispatchEvent(new Event("parle-theme"));
              };
              const motion = this.shadowRoot.getElementById("motion");
              motion.value = localStorage.getItem("parle.motion") || "system";
              motion.onchange = () => { localStorage.setItem("parle.motion",motion.value); syncMotion(); };
              e.classList.contains("colorblind") && this.shadowRoot.querySelector("#color-blind-theme").setAttribute("checked", "");
              if (!this.shadowRoot.querySelector(".word-archive")) {
                  this.shadowRoot.querySelector(".setting-disclosure").after(helpInformation.content.cloneNode(true));
                  setupWordArchive(this.shadowRoot,this.gameApp);
              }
              var a = za();
              a.hardMode && this.shadowRoot.querySelector("#hard-mode").setAttribute("checked", ""), a.hardMode || "IN_PROGRESS" !== a.gameStatus || 0 === a.rowIndex || (this.shadowRoot.querySelector("#hard-mode").removeAttribute("checked"), this.shadowRoot.querySelector("#hard-mode").setAttribute("disabled", ""))
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-settings", _a);
  var qa = document.createElement("template");
  qa.innerHTML = '\n  <style>\n    .toast {\n      position: relative;\n      margin: 16px;\n      background-color: var(--color-tone-1);\n      color: var(--color-tone-7);\n      padding: 16px;\n      border: none;\n      border-radius: 4px;\n      opacity: 1;\n      transition: opacity 300ms cubic-bezier(0.645, 0.045, 0.355, 1);\n      font-weight: 700;\n    }\n    .win {\n      background-color: var(--color-correct);\n      color: var(--tile-text-color);\n    }\n    .fade {\n      opacity: 0;\n    }\n  </style>\n  <div class="toast"></div>\n';
  var Ea = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), r(p(e = a.call(this)), "_duration", void 0), e.attachShadow({
              mode: "open"
          }), e
      }
      return o(t, [{
          key: "connectedCallback",
          value: function() {
              var e = this;
              this.shadowRoot.appendChild(qa.content.cloneNode(!0));
              var a = this.shadowRoot.querySelector(".toast");
              a.textContent = this.getAttribute("text"), this._duration = this.getAttribute("duration") || 1e3, "Infinity" !== this._duration && setTimeout((function() {
                  a.classList.add("fade")
              }), this._duration), a.addEventListener("transitionend", (function(a) {
                  e.parentNode.removeChild(e)
              }))
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-toast", Ea);
  var Ta = "present",
      Ia = "correct",
      Ca = "absent";
  var Ma = {
      unknown: 0,
      absent: 1,
      present: 2,
      correct: 3
  };

  function Oa(e, a) {
      var s = {};
      return e.forEach((function(e, t) {
          if (a[t])
              for (var o = 0; o < e.length; o++) {
                  var r = e[o],
                      n = a[t][o],
                      i = s[r] || "unknown";
                  Ma[n] > Ma[i] && (s[r] = n)
              }
      })), s
  }
  function $a(e, a) {
      return window.PuzzleCalendar.index(window.PuzzleCalendar.puzzleId(a)) - window.PuzzleCalendar.index(window.PuzzleCalendar.puzzleId(e))
  }

  var Ha, Ga = "abcdefghijklmnopqrstuvwxyz";

  function Da() {
      dataLayer.push(arguments)
  }
  window.dataLayer = window.dataLayer || [], Da("js", new Date);
  Da("config", "G-2SSGMHY3NP", {
      app_version: null === (Ha = window.wordle) || void 0 === Ha ? void 0 : Ha.hash,
      debug_mode: !1
  });
  var Ba = [].concat(g(Ga.split("").slice(13)), g(Ga.split("").slice(0, 13)));

  function Fa(e) {
      for (var a = "", s = 0; s < e.length; s++) {
          var t = Ga.indexOf(e[s]);
          a += t >= 0 ? Ba[t] : "_"
      }
      return a
  }
  var Ka = document.createElement("template");
  Ka.innerHTML = "\n  <style>\n  .toaster {\n    position: absolute;\n    top: 10%;\n    left: 50%;\n    transform: translate(-50%, 0);\n    pointer-events: none;\n    width: fit-content;\n  }\n  #game-toaster {\n    z-index: ".concat(1e3, ";\n  }\n  #system-toaster {\n    z-index: ").concat(4e3, ';\n  }\n\n  #game {\n    width: 100%;\n    max-width: var(--game-max-width);\n    margin: 0 auto;\n    height: 100%;\n    display: flex;\n    flex-direction: column;\n  }\n  header {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    height: var(--header-height);\n    color: var(--color-tone-1);\n    border-bottom: 1px solid var(--color-tone-4);\n  }\n  header .title {\n    font-weight: 700;\n    font-size: clamp(17px, 5vw, 25px);\n    line-height: 1.05;\n    margin: 0 6px;\n    text-align: center;\n  }\n\n  #board-container {\n    display: flex;\n    justify-content: center;\n    align-items: center;\n    flex-grow: 1;\n    overflow: hidden;\n  }\n  #board {\n    display: grid;\n    grid-template-rows: repeat(6, 1fr);\n    grid-gap: 5px;\n    padding:10px;\n    box-sizing: border-box;\n  }\n  button.icon {\n    background: none;\n    border: none;\n    cursor: pointer;\n  }\n  #debug-tools {\n    position: absolute;\n    bottom: 0;\n  }\n\n  </style>\n  <game-theme-manager>\n    <div id="game">\n      <header>\n        <div class="menu">\n          <button id="help" class="icon" aria-label="Come giocare">\n            <game-icon icon="help"></game-icon>\n          </button>\n        </div>\n        <div class="title">\n         Par-le in squadra\n        </div>\n        <div class="menu">\n          <button id="settings" class="icon">\n            <game-icon icon="settings"></game-icon>\n          </button>\n        </div>\n      </header>\n        <div id="board-container">\n          <div id="board"></div>\n        </div>\n        <game-keyboard></game-keyboard>\n        <game-modal></game-modal>\n        <game-page></game-page>\n        <div class="toaster" id="game-toaster"></div>\n        <div class="toaster" id="system-toaster"></div>\n    </div>\n  </game-theme-manager>\n  <div id="debug-tools"></div>\n');
  var Va = document.createElement("template");
  Va.innerHTML = '\n<button id="reveal">reveal</button>\n<button id="shake">shake</button>\n<button id="bounce">bounce</button>\n<button id="toast">toast</button>\n<button id="modal">modal</button>\n';
  // Automatic startup dialogs share one queue. Advance only after dismissal.
  async function showStartupMessages(game) {
      function seen(key) {
          try { return localStorage.getItem(key) === "1"; }
          catch { return false; }
      }
      function remember(key) {
          try { localStorage.setItem(key, "1"); }
          catch { /* Dismiss for this visit if storage is unavailable. */ }
      }
      function closed(element) {
          return new Promise(resolve => element.addEventListener("close", resolve, { once: true }));
      }

      if (!game.lastPlayedTs && !seen("parle.rules")) {
          game.showHelpModal();
          await closed(game.$game.querySelector("game-modal"));
          remember("parle.rules");
      }
      const messages = Array.from(document.querySelectorAll("dialog[data-announcement]"));
      messages.sort((a, b) => (Number(b.dataset.priority) || 0) - (Number(a.dataset.priority) || 0));
      for (const dialog of messages) {
          const key = "parle.announcement." + dialog.dataset.announcement;
          if (!dialog.dataset.announcement || !dialog.showModal || seen(key)) continue;
          const image = dialog.querySelector("img[data-src]");
          if (image) image.src = image.dataset.src;
          dialog.addEventListener("keydown", event => event.stopPropagation());
          dialog.showModal();
          await closed(dialog);
          remember(key);
      }
  }

  Ka.content.querySelector("#help").insertAdjacentHTML("afterend",
      '<button id="open-stats" class="icon" type="button" aria-label="Statistiche" title="Statistiche"><game-icon icon="statistics"></game-icon></button>');
  Ka.content.querySelector("style").textContent += `
    header .menu:first-child { display: flex; align-items: center; }
    header .menu:first-child .icon { display: grid; place-items: center; width: 36px; min-height: 44px; padding: 0; }
    .next-puzzle {
      align-self: center;
      margin: 0 8px 8px;
      padding: 8px 12px;
      min-height: 44px;
      border: 0;
      border-radius: 4px;
      background: var(--key-bg-correct);
      color: var(--key-evaluated-text-color);
      font: inherit;
      font-weight: bold;
      cursor: pointer;
    }
  `;
  Ka.content.querySelector("game-keyboard").insertAdjacentHTML("beforebegin",
      '<button class="next-puzzle" type="button" hidden>Gioca la parola di oggi</button>');
  Ka.content.querySelector("header").insertAdjacentHTML("afterend", `
    <aside id="release" aria-label="Novità">
      <button type="button" id="dismiss-release" aria-label="Chiudi novità">×</button>
      <strong>È arrivato Par-le 2.0!</strong>
      Parole da 4, 5 o 6 lettere, anche a tema. Fino a due aiuti, un punto in meno per ciascuno. Nuovo Campionato settimanale.
    </aside>`);
  Ka.content.querySelector("game-keyboard").insertAdjacentHTML("beforebegin",
      '<div id="clues" role="status"></div><button id="hint" type="button" aria-haspopup="dialog" disabled>💡 Aiuto</button>');
  Ka.content.querySelector("style").textContent += `
    #release {
      background: var(--color-tone-6);
      color: var(--color-tone-1);
      border-left: 4px solid var(--color-correct);
      border-radius: 6px;
      padding: 8px 10px;
      margin: 6px 10px 0;
      font: 14px/1.35 system-ui, sans-serif;
    }
    #release strong { display: block; margin-bottom: 2px; }
    #dismiss-release {
      float: right; cursor: pointer; margin: -6px -8px 0 0;
      width: 40px; height: 40px; font-size: 24px;
      border: 0; background: transparent; color: inherit;
    }
    #clues { text-align: center; color: var(--color-tone-1); font: 600 13px/1.5 system-ui; }
    #clues:empty { display: none; }
    #hint {
      align-self: center; padding: 7px 18px; margin: 0 0 7px;
      border-radius: 20px; border: 1px solid #d4ae4f;
      background: #ffecb3; color: #372b12; cursor: pointer;
      font: bold 14px system-ui, sans-serif;
    }
    #hint:disabled { opacity: .7; cursor: default; }
    @media (max-height: 640px) {
      #release { font-size: 12px; padding: 5px 8px; }
      #release strong { display: inline; }
    }
  `;
  // La navigazione usa i componenti originali per conservare sessione e statistiche.
  const layout = Ka.content;
  layout.querySelector("header .title").innerHTML = 'Par-le<small id="daily-date"></small>';
  const dock = document.createElement("nav");
  dock.setAttribute("aria-label", "Par-le");
  layout.querySelector("game-keyboard").after(dock);
  for (const [id,label,path] of [
    ["play","Gioca","M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z"],
    ["rankings","Classifica","M7 3h10v6a5 5 0 0 1-10 0z M7 5H3q0 6 5 6 M17 5h4q0 6-5 6 M12 14v6 M8 21h8"],
    ["squad","Squadra","M10 12a4 4 0 1 0-.01 0M3 21a7 6 0 0 1 14 0 M16 5q7 3 0 7 M18 15q4 1 4 6"],
    ["open-stats","Statistiche","M5 20V10 M12 20V4 M19 20v-7"],
    ["settings","Altro","M4 6h16M4 12h16M4 18h16"]
  ]) {
    const item = layout.getElementById(id) || document.createElement("button");
    item.id = id;
    item.className = id === "squad" ? "team-open" : "";
    item.type = "button";
    item.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'+label;
    dock.append(item);
  }
  layout.querySelector("style").textContent += `
    #game {height:100dvh; box-sizing:border-box; padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
    header {position:relative;flex:none;height:clamp(54px,12dvh,108px);justify-content:center;margin:0 6%}
    header .menu:first-child {position:absolute;right:0}
    header .title {font:600 clamp(28px,5.6dvh,52px)/1 Book,Georgia,serif;letter-spacing:-.07em;text-transform:none}
    #daily-date {display:block;margin-top:6px;letter-spacing:.12em;font:650 clamp(9px,1.35dvh,12px) DM,sans-serif; text-transform:uppercase}
    #board-container {min-height:0; flex:1}
    game-keyboard {flex:none}
    #hint {color:var(--color-tone-7);background:var(--color-tone-1);border:0;border-radius:5px;font:700 14px DM,sans-serif}
    nav {display:flex;flex:none;height:clamp(48px,8.5dvh,72px);border-top:1px solid var(--color-tone-4);align-items:center;padding:0 2%}
    nav button {flex:1;min-width:0;background:none;color:var(--color-tone-1);border:0;display:grid;place-items:center;gap:3px;height:86%;cursor:pointer;padding:0;font:650 clamp(10px,2.7vw,12px) DM,sans-serif}
    nav svg {height:21px;width:21px}
    nav button:hover,nav #play {background:var(--color-tone-6);border-radius:5px}
    @media(max-height:570px){header{height:44px}header .title{font-size:22px}#daily-date{margin-top:2px}#clues{font-size:10px}}
  `;
  k.content.querySelector("style").textContent += `
    .tile {border-radius:4px;font:800 clamp(16px,min(7vw,3.8dvh),32px)/1 Book,Georgia,serif}
    .tile[data-state=absent]{color:var(--absent-ink)}
    .tile[data-state=present]{color:var(--gold-ink)}
    .tile[data-animation]{animation-duration:var(--tile-duration,250ms)}
  `;
  var Qa = "IN_PROGRESS",
      Za = "WIN",
      es = "FAIL",
      as = ["Genio!!!", "Magnifico", "Notevole", "Ottimo", "Non male", "Daje!"],
      ss = function(e) {
          n(t, e);
          var a = h(t);

          function t() {
              var e;
              s(this, t), r(p(e = a.call(this)), "tileIndex", 0), r(p(e), "rowIndex", 0), r(p(e), "solution", void 0), r(p(e), "boardState", void 0), r(p(e), "evaluations", void 0), r(p(e), "canInput", !0), r(p(e), "gameStatus", Qa), r(p(e), "letterEvaluations", {}), r(p(e), "$board", void 0), r(p(e), "$keyboard", void 0), r(p(e), "$game", void 0), r(p(e), "today", void 0), r(p(e), "lastPlayedTs", void 0), r(p(e), "hardMode", void 0), r(p(e), "dayOffset", void 0), e.attachShadow({
                  mode: "open"
              }), e.today = new Date;
              var o = za(), calendar = window.PuzzleCalendar, todayId = window.dailyPuzzle.puzzleId;
              var savedInProgress = o.gameStatus === Qa && o.boardState?.some(Boolean);
              return e.lastPlayedTs = o.lastPlayedTs, !o.puzzleId || o.puzzleId !== todayId && !savedInProgress ? (e.boardState = new Array(6).fill(""), e.evaluations = new Array(6).fill(null), e.puzzleId = todayId, e.solution = window.dailyPuzzle.word, e.dayOffset = calendar.index(e.puzzleId), e.hardMode = o.hardMode, e.restoringFromLocalStorage = !1, ja({
                  rowIndex: e.rowIndex,
                  boardState: e.boardState,
                  evaluations: e.evaluations,
                  puzzleId: e.puzzleId,
                  solution: e.solution,
                  gameStatus: e.gameStatus,
                  hints: [], lastPlayedTs: null
              }), Da("event", "level_start", {
                  level_name: Fa(e.solution)
              })) : (e.boardState = o.boardState, e.evaluations = o.evaluations, e.rowIndex = o.rowIndex, e.puzzleId = o.puzzleId, e.solution = o.solution, e.dayOffset = calendar.index(e.puzzleId), e.letterEvaluations = Oa(e.boardState, e.evaluations), e.gameStatus = o.gameStatus, e.hardMode = o.hardMode, e.gameStatus !== Qa && (e.canInput = !1), e.restoringFromLocalStorage = !0), e
          }
          return o(t, [{
              key: "evaluateRow",
              value: function() {
                  if (this.solution.length === this.tileIndex && !(this.rowIndex >= 6)) {
                      var e, a = this.$board.querySelectorAll("game-row")[this.rowIndex],
                          s = this.boardState[this.rowIndex];
                      if (e = s, !window.dailyPuzzle.guesses.has(e)) return a.setAttribute("invalid", ""), void this.addToast("Non nella lista di parole");
                      if (this.hardMode) {
                          var t = function(e, a, s) {
                                  if (!e || !a || !s) return {
                                      validGuess: !0
                                  };
                                  for (var t = 0; t < s.length; t++)
                                      if (s[t] === Ia && e[t] !== a[t]) return {
                                          validGuess: !1,
                                          errorMessage: "".concat((o = t + 1, r = void 0, n = void 0, r = ["th", "st", "nd", "rd"], n = o % 100, o + (r[(n - 20) % 10] || r[n] || r[0])), " letter must be ").concat(a[t].toUpperCase())
                                      };
                                  for (var o, r, n, i = {}, l = 0; l < s.length; l++)[Ia, Ta].includes(s[l]) && (i[a[l]] ? i[a[l]] += 1 : i[a[l]] = 1);
                                  var d = e.split("").reduce((function(e, a) {
                                      return e[a] ? e[a] += 1 : e[a] = 1, e
                                  }), {});
                                  for (var u in i)
                                      if ((d[u] || 0) < i[u]) return {
                                          validGuess: !1,
                                          errorMessage: "Guess must contain ".concat(u.toUpperCase())
                                      };
                                  return {
                                      validGuess: !0
                                  }
                              }(s, this.boardState[this.rowIndex - 1], this.evaluations[this.rowIndex - 1]),
                              o = t.validGuess,
                              r = t.errorMessage;
                          if (!o) return a.setAttribute("invalid", ""), void this.addToast(r || "Non valido quando il gioco si fa duro")
                      }
                      var n = function(e, a) {
                          for (var s = Array(a.length).fill(Ca), t = Array(a.length).fill(!0), o = Array(a.length).fill(!0), r = 0; r < e.length; r++) e[r] === a[r] && o[r] && (s[r] = Ia, t[r] = !1, o[r] = !1);
                          for (var n = 0; n < e.length; n++) {
                              var i = e[n];
                              if (t[n])
                                  for (var l = 0; l < a.length; l++) {
                                      var d = a[l];
                                      if (o[l] && i === d) {
                                          s[n] = Ta, o[l] = !1;
                                          break
                                      }
                                  }
                          }
                          return s
                      }(s, this.solution);
                      this.evaluations[this.rowIndex] = n, this.letterEvaluations = Oa(this.boardState, this.evaluations), a.evaluation = this.evaluations[this.rowIndex], this.rowIndex += 1;
                      var i = this.rowIndex >= 6,
                          l = n.every((function(e) {
                              return "correct" === e
                          }));
                      if (i || l) {
                          window.PersonalStatistics.record(localStorage, this.puzzleId, l ? this.rowIndex : null, za());
                          this.gameStatus = l ? Za : es;
                          Da("event", "level_end", {
                              level_name: Fa(this.solution),
                              num_guesses: this.rowIndex,
                              success: l
                          });
                      }
                      this.tileIndex = 0, this.canInput = !1, ja({
                          rowIndex: this.rowIndex,
                          boardState: this.boardState,
                          evaluations: this.evaluations,
                          solution: this.solution,
                          gameStatus: this.gameStatus,
                          lastPlayedTs: Date.now()
                      }, this.puzzleId);
                      if (i || l) {
                          this.updateNextPuzzle();
                          window.dispatchEvent(new CustomEvent("puzzle-completed", { detail: { puzzleId: this.puzzleId, attempts: l ? this.rowIndex : null, hints: this.hints.length } }));
                      }
                  }
              }
          }, {
              key: "addLetter",
              value: function(e) {
                  if (this.hints.some(h => h.removed?.includes(e)) || this.gameStatus !== Qa || !this.canInput || this.tileIndex >= this.solution.length) return;
                  this.boardState[this.rowIndex] += e;
                  this.$board.querySelectorAll("game-row")[this.rowIndex].setAttribute("letters", this.boardState[this.rowIndex]);
                  this.tileIndex += 1;
                  if (this.rowIndex === 0 && this.tileIndex === 1) this.updateNextPuzzle();
              }
          }, {
              key: "removeLetter",
              value: function() {
                  if (this.gameStatus === Qa && this.canInput && !(this.tileIndex <= 0)) {
                      this.boardState[this.rowIndex] = this.boardState[this.rowIndex].slice(0, this.boardState[this.rowIndex].length - 1);
                      var e = this.$board.querySelectorAll("game-row")[this.rowIndex];
                      this.boardState[this.rowIndex] ? e.setAttribute("letters", this.boardState[this.rowIndex]) : e.removeAttribute("letters"), e.removeAttribute("invalid"), this.tileIndex -= 1;
                      if (this.rowIndex === 0 && this.tileIndex === 0) this.updateNextPuzzle();
                  }
              }
          }, {
              key: "submitGuess",
              value: function() {
                  if (this.gameStatus === Qa && this.canInput) {
                      if (this.solution.length !== this.tileIndex) return this.$board.querySelectorAll("game-row")[this.rowIndex].setAttribute("invalid", ""), void this.addToast("Non abbastanza lettere");
                      this.evaluateRow()
                  }
              }
          }, {
              key: "addToast",
              value: function(e, a) {
                  var s = arguments.length > 2 && void 0 !== arguments[2] && arguments[2],
                      t = document.createElement("game-toast");
                  t.setAttribute("text", e), a && t.setAttribute("duration", a), s ? this.shadowRoot.querySelector("#system-toaster").prepend(t) : this.shadowRoot.querySelector("#game-toaster").prepend(t)
              }
          }, {
              key: "sizeBoard",
              value: function() {
                  var e = this.shadowRoot.querySelector("#board-container"),
                      a = Math.min(e.clientWidth, Math.floor(e.clientHeight / 6) * this.solution.length, 70 * this.solution.length),
                      s = 6 * Math.floor(a / this.solution.length);
                  this.$board.style.width = "".concat(a, "px"), this.$board.style.height = "".concat(s, "px")
              }
          }, {
              key: "newPuzzleAvailable",
              value: function(now = Date.now()) {
                  var inProgress = this.gameStatus === Qa && (this.rowIndex > 0 || this.tileIndex > 0);
                  return !inProgress && window.PuzzleCalendar.puzzleId(now) > this.puzzleId;
              }
          }, {
              key: "updateNextPuzzle",
              value: function(now) {
                  var available = this.newPuzzleAvailable(now);
                  this.$game.querySelector(".next-puzzle").hidden = !available;
                  var stats = this.$game.querySelector("game-modal game-stats");
                  if (stats) stats.shadowRoot.querySelector(".next-puzzle").hidden = !available;
              }
          }, {
              key: "openNextPuzzle",
              value: function() {
                  if (this.newPuzzleAvailable()) location.reload();
              }
          }, {
              key: "showStatsModal",
              value: function() {
                  var e = this.$game.querySelector("game-modal");
                  var completed = [Za, es].includes(this.gameStatus);
                  var a = e.querySelector("game-stats");
                  if (!a || a.hasAttribute("completed") !== completed) {
                      a = document.createElement("game-stats");
                      a.toggleAttribute("completed", completed);
                      if (this.gameStatus === Za && this.rowIndex <= 6) a.setAttribute("highlight-guess", this.rowIndex);
                      a.gameApp = this;
                      e.replaceChildren(a);
                  }
                  a.removeAttribute("personal");
                  e.shadowRoot.querySelector(".content").classList.remove("closing");
                  e.setAttribute("open", "");
                  this.updateNextPuzzle();
                  window.dispatchEvent(new CustomEvent("game-results-opened", {
                      detail: { stats: a }
                  }));
                  return a;
              }
          }, {
              key: "showHelpModal",
              value: function() {
                  var e = this.$game.querySelector("game-modal");
                  e.appendChild(document.createElement("game-help")), e.setAttribute("open", "")
              }
          }, {
              key: "connectedCallback",
              value: function() {
                  var e = this;
                  this.shadowRoot.appendChild(Ka.content.cloneNode(!0)), this.$game = this.shadowRoot.querySelector("#game"), this.$board = this.shadowRoot.querySelector("#board"), this.$keyboard = this.shadowRoot.querySelector("game-keyboard"), this.sizeBoard();
                  this.shadowRoot.getElementById("daily-date").textContent =
                      new Date(this.puzzleId + "T12:00:00Z").toLocaleDateString("it-IT", { weekday:"long", day:"numeric", month:"long", timeZone:"Europe/Rome" }) + " · N° " + this.dayOffset;
                  this.shadowRoot.getElementById("play").onclick = () => {
                      if (this.gameStatus !== Qa) this.showStatsModal();
                      else this.shadowRoot.activeElement?.blur();
                  };
                  this.startupDone = showStartupMessages(this);
                  var statsButton = this.shadowRoot.getElementById("open-stats");
                  statsButton.addEventListener("click", () => {
                      const stats = this.showStatsModal();
                      stats.setAttribute("personal", "");
                      stats.shadowRoot.querySelector(".personal-statistics").open = true;
                  });
                  statsButton.addEventListener("keydown", function(event) {
                      if (event.key === "Enter") event.stopPropagation();
                  });
                  this.$game.querySelector(".next-puzzle").addEventListener("click", this.openNextPuzzle.bind(this));
                  this.checkPuzzleDay = function() {
                      clearTimeout(e.puzzleDayTimer);
                      var now = Date.now();
                      e.updateNextPuzzle(now);
                      e.puzzleDayTimer = setTimeout(e.checkPuzzleDay, window.PuzzleCalendar.nextMidnight(now) - now);
                  };
                  this.checkPuzzleDay();
                  window.addEventListener("pageshow", this.checkPuzzleDay);
                  window.addEventListener("focus", this.checkPuzzleDay);
                  document.addEventListener("visibilitychange", this.checkPuzzleDay);
                  for (var a = 0; a < 6; a++) {
                      var s = document.createElement("game-row");
                      s.setAttribute("letters", this.boardState[a]), s.setAttribute("length", this.solution.length), this.evaluations[a] && (s.evaluation = this.evaluations[a]), this.$board.appendChild(s)
                  }
                  const saved = za();
                  window.Hint.mount(this, saved.puzzleId === this.puzzleId ? saved.hints : [],
                      patch => ja(patch, this.puzzleId));
                  this.$game.addEventListener("game-key-press", (function(a) {
                      var s = a.detail.key;
                      "←" === s || "Backspace" === s ? e.removeLetter() : "↵" === s || "Enter" === s ? e.submitGuess() : Ga.includes(s.toLowerCase()) && e.addLetter(s.toLowerCase())
                  })), this.$game.addEventListener("game-last-tile-revealed-in-row", (function(a) {
                      e.canInput = e.gameStatus === Qa;
                      window.Hint.render(e);
                      var s = e.$board.querySelectorAll("game-row")[e.rowIndex - 1];
                      (a.path || a.composedPath && a.composedPath()).includes(s) && ([Za, es].includes(e.gameStatus) && (e.restoringFromLocalStorage ? e.startupDone.then(() => e.showStatsModal()) : (e.gameStatus === Za && (s.setAttribute("win", ""), e.addToast(as[e.rowIndex - 1], 2e3)), e.gameStatus === es && e.addToast(e.solution.toUpperCase(), 1 / 0), setTimeout((function() {
                          e.showStatsModal()
                      }), 2500))), e.restoringFromLocalStorage = !1)
                  })), this.shadowRoot.addEventListener("game-setting-change", (function(a) {
                      var s = a.detail,
                          t = s.name,
                          o = s.checked,
                          r = s.disabled;
                      switch (t) {
                          case "hard-mode":
                              return void(r ? e.addToast("Si può attivare 'il gioco si fa duro' solo all'inizio di una partita", 1500, !0) : (e.hardMode = o, ja({
                                  hardMode: o
                              })))
                      }
                  })), this.shadowRoot.getElementById("settings").addEventListener("click", (function(a) {
                      var s = e.$game.querySelector("game-page"),
                          t = document.createTextNode("Impostazioni");
                      s.appendChild(t);
                      var o = document.createElement("game-settings");
                      o.setAttribute("slot", "content"), o.gameApp = e, s.appendChild(o), s.setAttribute("open", "")
                  })), this.shadowRoot.getElementById("help").addEventListener("click", (function(a) {
                      var s = e.$game.querySelector("game-page"),
                          t = document.createTextNode("Come giocare");
                      s.appendChild(t);
                      var o = document.createElement("game-help");
                      o.gameApp = e;
                      o.setAttribute("page", ""), o.setAttribute("slot", "content"), s.appendChild(o), s.setAttribute("open", "")
                  })), window.addEventListener("resize", this.sizeBoard.bind(this))
              }
          }, {
              key: "disconnectedCallback",
              value: function() {
                  clearTimeout(this.puzzleDayTimer);
                  window.removeEventListener("pageshow", this.checkPuzzleDay);
                  window.removeEventListener("focus", this.checkPuzzleDay);
                  document.removeEventListener("visibilitychange", this.checkPuzzleDay);
              }
          }, {
              key: "debugTools",
              value: function() {
                  var e = this;
                  this.shadowRoot.getElementById("debug-tools").appendChild(Va.content.cloneNode(!0)), this.shadowRoot.getElementById("toast").addEventListener("click", (function(a) {
                      e.addToast("hello world")
                  })), this.shadowRoot.getElementById("modal").addEventListener("click", (function(a) {
                      var s = e.$game.querySelector("game-modal");
                      s.textContent = "hello plz", s.setAttribute("open", "")
                  })), this.shadowRoot.getElementById("reveal").addEventListener("click", (function() {
                      e.evaluateRow()
                  })), this.shadowRoot.getElementById("shake").addEventListener("click", (function() {
                      e.$board.querySelectorAll("game-row")[e.rowIndex].setAttribute("invalid", "")
                  })), this.shadowRoot.getElementById("bounce").addEventListener("click", (function() {
                      var a = e.$board.querySelectorAll("game-row")[e.rowIndex - 1];
                      "" === a.getAttribute("win") ? a.removeAttribute("win") : a.setAttribute("win", "")
                  }))
              }
          }]), t
      }(c(HTMLElement));
  customElements.define("game-app", ss);
  var ts = document.createElement("template");
  ts.innerHTML = "\n  <style>\n    .overlay {\n      display: none;\n      position: absolute;\n      width: 100%;\n      height: 100%;\n      top: 0;\n      left: 0;\n      justify-content: center;\n      align-items: center;\n      background-color: var(--opacity-50);\n      z-index: ".concat(3e3, ';\n    }\n\n    :host([open]) .overlay {\n      display: flex;\n    }\n\n    .content {\n      position: relative;\n      border-radius: 8px;\n      border: 1px solid var(--color-tone-6);\n      background-color: var(--modal-content-bg);\n      color: var(--color-tone-1);\n      box-shadow: 0 4px 23px 0 rgba(0, 0, 0, 0.2);\n      width: 90%;\n      max-height: 90%;\n      overflow-y: auto;\n      animation: SlideIn 200ms;\n      max-width: var(--game-max-width);\n      padding: 16px;\n      box-sizing: border-box;\n    }\n\n    .content.closing {\n      animation: SlideOut 200ms;\n    }\n\n    .close-icon {\n      width: 24px;\n      height: 24px;\n      position: absolute;\n      top: 16px;\n      right: 16px;\n    }\n\n    game-icon {\n      position: fixed;\n      user-select: none;\n      cursor: pointer;\n    }\n\n    @keyframes SlideIn {\n      0% {\n        transform: translateY(30px);\n        opacity: 0;\n      }\n      100% {\n        transform: translateY(0px);\n        opacity: 1;\n      }\n    }\n    @keyframes SlideOut {\n      0% {\n        transform: translateY(0px);\n        opacity: 1;\n      }\n      90% {\n        opacity: 0;\n      }\n      100% {\n        opacity: 0;\n        transform: translateY(60px);\n      }\n    }\n  </style>\n  <div class="overlay">\n    <div class="content">\n      <slot></slot>\n      <div class="close-icon">\n        <game-icon icon="close"></game-icon>\n      </div>\n    </div>\n  </div>\n');
  var os = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), (e = a.call(this)).attachShadow({
              mode: "open"
          }), e
      }
      return o(t, [{
          key: "connectedCallback",
          value: function() {
              var e = this;
              this.shadowRoot.appendChild(ts.content.cloneNode(!0));
              var overlay = this.shadowRoot.querySelector(".overlay");
              var content = this.shadowRoot.querySelector(".content");
              var close = this.shadowRoot.querySelector(".close-icon");
              overlay.addEventListener("click", function(event) {
                  if (event.target === overlay || event.composedPath().includes(close)) content.classList.add("closing");
              });
              content.addEventListener("animationend", function(event) {
                  if (event.target !== content || event.animationName !== "SlideOut") return;
                  content.classList.remove("closing");
                  e.removeAttribute("open");
                  e.replaceChildren();
                  e.dispatchEvent(new Event("close"));
              });
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-modal", os);
  var rs = document.createElement("template");
  rs.innerHTML = "\n  <style>\n  :host {\n    height: var(--keyboard-height);\n  }\n  #keyboard {\n    margin: 0 8px;\n    user-select: none;\n  }\n  \n  .row {\n    display: flex;\n    width: 100%;\n    margin: 0 auto 8px;\n    /* https://stackoverflow.com/questions/46167604/ios-html-disable-double-tap-to-zoom */\n    touch-action: manipulation;\n  }\n  \n  button {\n    font-family: inherit;\n    font-weight: bold;\n    border: 0;\n    padding: 0;\n    margin: 0 6px 0 0;\n    height: 58px;\n    border-radius: 4px;\n    cursor: pointer;\n    user-select: none;\n    background-color: var(--key-bg);\n    color: var(--key-text-color);\n    flex: 1;\n    display: flex;\n    justify-content: center;\n    align-items: center;\n    text-transform: uppercase;\n    -webkit-tap-highlight-color: rgba(0,0,0,0.3);\n  }\n\n  button:focus {\n    outline: none;\n  }\n\n  button.fade {\n    transition: background-color 0.1s ease, color 0.1s ease;\n  }\n  \n  button:last-of-type {\n    margin: 0;\n  }\n  \n  .half {\n    flex: 0.5;\n  }\n  \n  .one {\n    flex: 1;\n  }\n\n  .one-and-a-half {\n    flex: 1.5;\n    font-size: 12px;\n  }\n  \n  .two {\n    flex: 2;\n  }\n\n  button[data-state='correct'] {\n    background-color: var(--key-bg-correct);\n    color: var(--key-evaluated-text-color);\n  }\n\n  button[data-state='present'] {\n    background-color: var(--key-bg-present);\n    color: var(--key-evaluated-text-color);\n  }\n\n  button[data-state='absent'] {\n    background-color: var(--key-bg-absent);\n    color: var(--key-evaluated-text-color);\n  }\n\n  </style>\n  <div id=\"keyboard\"></div>\n";
  rs.content.querySelector("style").textContent += `
    button {height:var(--key-height);font:800 clamp(13px,3.7vw,18px) DM,sans-serif;margin-right:4px}
    button[data-state=absent]{color:var(--absent-ink)}
    button[data-state=present]{color:var(--gold-ink)}
    .row {margin-bottom:6px}
  `;
  var ns = document.createElement("template");
  ns.innerHTML = "\n  <button>key</button>\n";
  var is = document.createElement("template");
  is.innerHTML = '\n  <div class="spacer"></div>\n';
  var ls = [
          ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
          ["-", "a", "s", "d", "f", "g", "h", "j", "k", "l", "-"],
          ["↵", "z", "x", "c", "v", "b", "n", "m", "←"]
      ],
      ds = function(e) {
          n(t, e);
          var a = h(t);

          function t() {
              var e;
              return s(this, t), r(p(e = a.call(this)), "_letterEvaluations", {}), e.attachShadow({
                  mode: "open"
              }), e
          }
          return o(t, [{
              key: "letterEvaluations",
              set: function(e) {
                  this._letterEvaluations = e, this._render()
              }
          }, {
              key: "dispatchKeyPressEvent",
              value: function(e) {
                  this.dispatchEvent(new CustomEvent("game-key-press", {
                      bubbles: !0,
                      composed: !0,
                      detail: {
                          key: e
                      }
                  }))
              }
          }, {
              key: "connectedCallback",
              value: function() {
                  var e = this;
                  this.shadowRoot.appendChild(rs.content.cloneNode(!0)), this.$keyboard = this.shadowRoot.getElementById("keyboard"), this.$keyboard.addEventListener("click", (function(a) {
                      var s = a.target.closest("button");
                      s && e.$keyboard.contains(s) && e.dispatchKeyPressEvent(s.dataset.key)
                  })), window.addEventListener("keydown", (function(a) {
                      if (!a.repeat && !document.querySelector("dialog[open]") && !a.composedPath()[0]?.matches?.("#hint, #dismiss-release, nav button, #help") &&
                          !e.getRootNode().querySelector("game-modal[open], game-page[open]")) {
                          var s = a.key,
                              t = a.metaKey,
                              o = a.ctrlKey;
                          t || o || (Ga.includes(s.toLowerCase()) || "Backspace" === s || "Enter" === s) && e.dispatchKeyPressEvent(s)
                      }
                  })), this.$keyboard.addEventListener("transitionend", (function(a) {
                      var s = a.target.closest("button");
                      s && e.$keyboard.contains(s) && s.classList.remove("fade")
                  })), ls.forEach((function(a) {
                      var s = document.createElement("div");
                      s.classList.add("row"), a.forEach((function(e) {
                          var a;
                          if (e >= "a" && e <= "z" || "←" === e || "↵" === e) {
                              if ((a = ns.content.cloneNode(!0).firstElementChild).dataset.key = e, a.textContent = e, "←" === e) {
                                  var t = document.createElement("game-icon");
                                  t.setAttribute("icon", "backspace"), a.textContent = "", a.appendChild(t), a.classList.add("one-and-a-half")
                              }
                              "↵" == e && (a.textContent = "invio", a.classList.add("one-and-a-half"))
                          } else(a = is.content.cloneNode(!0).firstElementChild).classList.add(1 === e.length ? "half" : "one");
                          s.appendChild(a)
                      })), e.$keyboard.appendChild(s)
                  })), this._render()
              }
          }, {
              key: "_render",
              value: function() {
                  for (var e in this._letterEvaluations) {
                      var a = this.$keyboard.querySelector('[data-key="'.concat(e, '"]'));
                      a.dataset.state = this._letterEvaluations[e], a.classList.add("fade")
                  }
              }
          }]), t
      }(c(HTMLElement));

  function formatResult(game) {
      var darkTheme = document.body.classList.contains("nightmode");
      var highContrast = JSON.parse(localStorage.getItem(S));
      var colors = {
          [Ia]: highContrast ? "🟧" : "🟩",
          [Ta]: highContrast ? "🟦" : "🟨",
          [Ca]: darkTheme ? "⬛" : "⬜"
      };
      var attempts = game.gameStatus === Za ? game.rowIndex : "X";
      var header = "Par-le in squadra n°" + game.dayOffset + " " + attempts + "/6" + (game.hardMode ? "*" : "");
      if (game.hints.length) header += " " + "💡".repeat(game.hints.length);
      var grid = game.evaluations.slice(0, game.rowIndex).filter(Boolean).map(row =>
          row.map(tile => colors[tile] || "").join("")).join("\n");
      return header + "\n\n" + grid.trimEnd();
  }

  async function copyResultText(text) {
      if (typeof navigator.clipboard?.writeText === "function") {
          try {
              await navigator.clipboard.writeText(text);
              return true;
          } catch { /* Older browsers can still use the selection-based copy. */ }
      }
      var field = document.createElement("textarea");
      field.value = text;
      field.readOnly = true;
      field.style.cssText = "position:fixed;top:0;left:-9999px";
      document.body.appendChild(field);
      try {
          field.select();
          return typeof document.execCommand === "function" && document.execCommand("copy");
      } catch {
          return false;
      } finally {
          field.remove();
      }
  }

  customElements.define("game-keyboard", ds);
  var cs = document.createElement("template");
  cs.innerHTML = '\n  <style>\n    .container {\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      justify-content: center;\n      padding: 16px 0; \n    }\n    h1, h2 {\n      font-weight: 700;\n      font-size: 16px;\n      letter-spacing: 0.5px;\n      text-transform: uppercase;\n      text-align: center;\n      margin-bottom: 10px;\n    }\n  \n    #statistics {\n      display: flex;\n      margin-bottom: \n    }\n\n    .statistic-container {\n      flex: 1;\n    }\n\n    .statistic-container .statistic {\n      font-size: 36px;\n      font-weight: 400;\n      display: flex;\n      align-items: center;\n      justify-content: center;\n      text-align: center;\n      letter-spacing: 0.05em;\n      font-variant-numeric: proportional-nums;\n    }\n\n    .statistic.timer {\n      font-variant-numeric: initial;\n    }\n\n    .statistic-container .label {\n      font-size: 12px;\n      display: flex;\n      align-items: center;\n      justify-content: center;\n      text-align: center;\n    }\n\n    #guess-distribution {\n      width: 80%;\n    }\n\n    .graph-container {\n      width: 100%;\n      height: 20px;\n      display: flex;\n      align-items: center;\n      padding-bottom: 4px;\n      font-size: 14px;\n      line-height: 20px;\n    }\n\n    .graph-container .graph {\n      width: 100%;\n      height: 100%;\n      padding-left: 4px;\n    }\n\n    .graph-container .graph .graph-bar {\n      height: 100%;\n      /* Assume no wins */\n      width: 0%;\n      position: relative;\n      background-color: var(--color-absent);\n      display: flex;\n      justify-content: center;\n    }\n\n    .graph-container .graph .graph-bar.highlight {\n      background-color: var(--color-correct);\n    }\n\n    .graph-container .graph .graph-bar.align-right {\n      justify-content: flex-end;\n      padding-right: 8px;\n    }\n\n    .graph-container .graph .num-guesses {\n      font-weight: bold;\n      color: var(--tile-text-color);\n    }\n\n    #statistics,\n    #guess-distribution {\n      padding-bottom: 10px;\n    }\n\n    .footer {\n      display: flex;\n      width: 100%;\n    }\n\n    .countdown {\n      border-right: 1px solid var(--color-tone-1);\n      padding-right: 12px;\n      width: 50%;\n    }\n\n    .share {\n      display: flex;\n      flex-wrap: wrap;\n      justify-content: center;\n      align-items: center;\n      gap: 4px 8px;\n      padding-left: 12px;\n      width: 50%;\n      min-width: 0;\n    }\n\n    .share button {\n      background-color: var(--key-bg-correct);\n      color: var(--key-evaluated-text-color);\n      font: inherit;\n      font-weight: bold;\n      border-radius: 4px;\n      cursor: pointer;\n      border: none;\n      min-height: 44px;\n      padding: 6px 10px;\n    }\n\n    #share-button:not([hidden]) + #copy-result {\n      background: transparent;\n      color: inherit;\n      text-decoration: underline;\n    }\n\n    .share-feedback, .manual-result {\n      width: 100%;\n      box-sizing: border-box;\n    }\n\n    .share-feedback { font-size: 13px; margin: 8px 0 0; }\n    .share-feedback:empty { margin: 0; }\n    .manual-result { margin-top: 8px; padding: 8px; font: inherit; resize: vertical; }\n  </style>\n\n  <div class="container">\n    <h1 id="stats-title">Statistiche</h1>\n    <p id="team-membership" role="status">Non fai parte di una squadra.</p>\n    <details class="personal-statistics" open>\n      <summary hidden>Statistiche personali</summary>\n      <div id="statistics"></div>\n      <h2>Distribuzione dei tentativi</h2>\n      <div id="guess-distribution"></div>\n    </details>\n    <div class="footer">\n      <div class="countdown">\n        <h2>Prossima parola</h2>\n        <div id="timer">\n          <div class="statistic-container">\n            <div class="statistic timer">\n              <countdown-timer></countdown-timer>\n            </div>\n          </div>\n        </div>\n      </div>\n      <div class="share">\n        <button id="share-button" type="button" hidden>Condividi</button>\n        <button id="copy-result" type="button">Copia risultato</button>\n      </div>\n    </div>\n    <p class="share-feedback" role="status"></p>\n    <textarea class="manual-result" aria-label="Risultato da copiare" rows="4" readonly hidden></textarea>\n  </div>\n';
  cs.content.querySelector("style").textContent += `
    .next-puzzle {
      margin: 0 0 12px;
      padding: 8px 12px;
      min-height: 44px;
      border: 0;
      border-radius: 4px;
      background: var(--key-bg-correct);
      color: var(--key-evaluated-text-color);
      font: inherit;
      font-weight: bold;
      cursor: pointer;
    }
    #stats-title { max-width: calc(100% - 48px); overflow-wrap: anywhere; }
    #team-membership { text-align: center; margin: 0 0 12px; }
    .personal-statistics { width: 100%; }
    :host([personal]) .score-panel {display:none}
    :host([personal]) .personal-statistics summary {display:none}
    #stats-title {font:600 1.8rem Book,Georgia,serif}
    .personal-statistics summary { cursor: pointer; padding: 8px 0; }
    #statistics { width: 100%; }
    #guess-distribution { margin: 0 auto; }
    :host(:not([completed])) .share { display: none; }
    :host(:not([completed])) .countdown { width: auto; border: 0; }
    :host([team-summary]) .footer { margin-top: 12px; align-items: center; justify-content: space-between; gap: 12px; }
    :host([team-summary]) .countdown, :host([team-summary]) .share { width: auto; padding: 0; border: 0; }
    :host([team-summary]) .countdown h2 { font-size: 12px; text-align: left; }
    :host([team-summary]) .statistic.timer { font-size: 18px; }
    :host([team-summary]) .share { justify-content: flex-end; }
    :host([team-summary]) .share button { padding: 6px; color: inherit; background: transparent; font-size: 13px; font-weight: 400; text-decoration: underline; }
    .report-word { align-self: flex-start; margin-top: 12px; color: inherit; font-size: 13px; }
  `;
  cs.content.querySelector(".container").insertAdjacentHTML("beforeend",
      '<a class="report-word" target="_blank" rel="noopener" hidden>Segnala questa parola</a>');
  cs.content.querySelector("#team-membership").insertAdjacentHTML("afterend",
      '<button class="next-puzzle" type="button" hidden>Gioca la parola di oggi</button>');
  var ps = document.createElement("template");
  ps.innerHTML = '\n  <div class="statistic-container">\n    <div class="statistic"></div>\n    <div class="label"></div>\n  </div>\n';
  var ms = document.createElement("template");
  ms.innerHTML = '\n    <div class="graph-container">\n      <div class="guess"></div>\n      <div class="graph">\n        <div class="graph-bar">\n          <div class="num-guesses">\n        </div>\n      </div>\n      </div>\n    </div>\n';
  var hs = {
          currentStreak: "Vinte di fila",
          maxStreak: "Record di vittorie in fila",
          winPercentage: "% Vittorie",
          gamesPlayed: "Partite",
          gamesWon: "Vinte",
          averageGuesses: "Numero medio di tentativi"
      },
      ys = function(e) {
          n(t, e);
          var a = h(t);

          function t() {
              var e;
              return s(this, t), r(p(e = a.call(this)), "stats", {}), r(p(e), "gameApp", void 0), e.attachShadow({
                  mode: "open"
              }), e.stats = window.PersonalStatistics.read(localStorage, za()), e
          }
          return o(t, [{
              key: "connectedCallback",
              value: function() {
                  var e = this;
                  this.shadowRoot.appendChild(cs.content.cloneNode(!0));
                  this.shadowRoot.querySelector(".next-puzzle").addEventListener("click", function() {
                      e.gameApp.openNextPuzzle();
                  });
                  for (var a = this.shadowRoot.getElementById("statistics"), s = this.shadowRoot.getElementById("guess-distribution"), t = Math.max.apply(Math, g(Object.values(this.stats.guesses))), o = 1; o < Object.keys(this.stats.guesses).length; o++) {
                      var r = o,
                          n = this.stats.guesses[o],
                          i = ms.content.cloneNode(!0),
                          l = Math.max(7, Math.round(n / t * 100));
                      i.querySelector(".guess").textContent = r;
                      var d = i.querySelector(".graph-bar");
                      if (d.style.width = "".concat(l, "%"), "number" == typeof n) {
                          i.querySelector(".num-guesses").textContent = n, n > 0 && d.classList.add("align-right");
                          var u = parseInt(this.getAttribute("highlight-guess"), 10);
                          u && o === u && d.classList.add("highlight")
                      }
                      s.appendChild(i)
                  } ["gamesPlayed", "winPercentage", "currentStreak", "maxStreak"].forEach((function(s) {
                      var t = hs[s],
                          o = e.stats[s],
                          r = ps.content.cloneNode(!0);
                      r.querySelector(".label").textContent = t, r.querySelector(".statistic").textContent = o, a.appendChild(r)
                  }));
                  if (!this.hasAttribute("completed")) return;

                  const game = this.gameApp;
                  const cost = game.hints.length;
                  const base = game.gameStatus === Za ? 7 - game.rowIndex : 0;
                  const total = Math.max(0, base - cost);
                  const score = document.createElement("p");
                  score.id = "score-summary";
                  score.style.cssText = "text-align:center;font-weight:600;line-height:1.5";
                  score.textContent = (game.gameStatus === Za ? game.rowIndex + (game.rowIndex === 1 ? " tentativo" : " tentativi") : "Non risolta")
                      + (cost ? " · " + cost + (cost === 1 ? " aiuto" : " aiuti") : "")
                      + " · " + total + (total === 1 ? " punto" : " punti");
                  this.shadowRoot.querySelector(".next-puzzle").before(score);
                  var report = this.shadowRoot.querySelector(".report-word");
                  var issue = new URL("https://github.com/marco-svitol/wordle-team-it/issues/new");
                  issue.searchParams.set("title", "Segnalazione parola – partita n°" + this.gameApp.dayOffset);
                  issue.searchParams.set("body", "Partita n°" + this.gameApp.dayOffset + " del " + this.gameApp.puzzleId +
                      " (Europe/Rome).\n\nDescrivi qui il problema con la parola.");
                  report.href = issue.href;
                  report.hidden = false;

                  var share = this.shadowRoot.getElementById("share-button");
                  var copy = this.shadowRoot.getElementById("copy-result");
                  var feedback = this.shadowRoot.querySelector(".share-feedback");
                  var manual = this.shadowRoot.querySelector(".manual-result");
                  var text = formatResult(this.gameApp);
                  var data = { text };

                  if (typeof navigator.share === "function" &&
                      (typeof navigator.canShare !== "function" || navigator.canShare(data))) {
                      share.hidden = false;
                      share.onclick = async function() {
                          feedback.textContent = "";
                          try {
                              await navigator.share(data);
                          } catch (error) {
                              if (error.name !== "AbortError") {
                                  feedback.textContent = "Condivisione non riuscita. Usa «Copia risultato».";
                              }
                          }
                      };
                  }
                  copy.onclick = async function() {
                      if (await copyResultText(text)) {
                          manual.hidden = true;
                          copy.focus({ preventScroll: true });
                          feedback.textContent = "Risultato copiato.";
                          return;
                      }
                      manual.value = text;
                      manual.hidden = false;
                      manual.focus();
                      manual.select();
                      feedback.textContent = "Copia il testo selezionato qui sotto.";
                  };
              }
          }, {
              key: "showTeamResults",
              value: function(panel, teamName, owner) {
                  var root = this.shadowRoot;
                  var membership = root.getElementById("team-membership");
                  var teamMode = Boolean(teamName);
                  var personal = root.querySelector(".personal-statistics");
                  if (this.hasAttribute("team-summary") !== teamMode) {
                      personal.querySelector("summary").hidden = !teamMode;
                      personal.open = !teamMode || this.hasAttribute("personal");
                  }
                  membership.textContent = teamMode
                      ? "Fai parte della squadra «" + teamName + "»" + (owner ? " (amministratore)" : "") + "."
                      : "Non fai parte di una squadra.";
                  this.toggleAttribute("team-summary", teamMode);
                  if (!panel) return;
                  if (!root.querySelector("link[data-team-css]")) {
                      var stylesheet = document.createElement("link");
                      stylesheet.rel = "stylesheet";
                      stylesheet.href = "teams.css";
                      stylesheet.dataset.teamCss = "";
                      root.prepend(stylesheet);
                  }
                  if (panel.parentNode !== membership.parentNode) root.querySelector(".next-puzzle").after(panel);
              }
          }]), t
      }(c(HTMLElement));
  customElements.define("game-stats", ys);
  var gs = document.createElement("template");
  gs.innerHTML = '\n  <style>\n    :host {\n    }\n    .container {\n      display: flex;\n      justify-content: space-between;\n    }\n    .switch {\n      height: 20px;\n      width: 32px;\n      vertical-align: middle;\n      /* not quite right */\n      background: var(--color-tone-3);\n      border-radius: 999px;\n      display: block;\n      position: relative;\n    }\n    .knob {\n      display: block;\n      position: absolute;\n      left: 2px;\n      top: 2px;\n      height: calc(100% - 4px);\n      width: 50%;\n      border-radius: 8px;\n      background: var(--white);\n      transform: translateX(0);\n      transition: transform 0.3s;\n    }\n    :host([checked]) .switch {\n      background: var(--color-correct);\n    }\n    :host([checked]) .knob {\n      transform: translateX(calc(100% - 4px));\n    }\n    :host([disabled]) .switch {\n      opacity: 0.5;\n    }\n  </style>\n  <div class="container">\n    <label><slot></slot></label>\n    <div class="switch">\n      <span class="knob"></div>\n    </div>\n  </div>\n';
  var bs = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), (e = a.call(this)).attachShadow({
              mode: "open"
          }), e
      }
      return o(t, [{
          key: "connectedCallback",
          value: function() {
              var e = this;
              this.shadowRoot.appendChild(gs.content.cloneNode(!0)), this.shadowRoot.querySelector(".container").addEventListener("click", (function(a) {
                  a.stopPropagation(), e.hasAttribute("checked") ? e.removeAttribute("checked") : e.setAttribute("checked", ""), e.dispatchEvent(new CustomEvent("game-switch-change", {
                      bubbles: !0,
                      composed: !0,
                      detail: {
                          name: e.getAttribute("name"),
                          checked: e.hasAttribute("checked"),
                          disabled: e.hasAttribute("disabled")
                      }
                  }))
              }))
          }
      }], [{
          key: "observedAttributes",
          get: function() {
              return ["checked"]
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-switch", bs);
  var fs = document.createElement("template");
  fs.innerHTML = '\n  <style>\n  .instructions {\n    font-size: 14px;\n    color: var(--color-tone-1)\n  }\n\n  .examples {\n    border-bottom: 1px solid var(--color-tone-4);\n    border-top: 1px solid var(--color-tone-4);\n  }\n\n  .example {\n    margin-top: 24px;\n    margin-bottom: 24px;\n  }\n\n  game-tile {\n    width: 40px;\n    height: 40px;\n  }\n\n  :host([page]) section {\n    padding: 16px;\n    padding-top: 0px;\n  }\n\n  </style>\n  <section>\n    <div class="instructions">\n      <p>Indovina una <strong>parola italiana</strong> di 4, 5 o 6 lettere in 6 tentativi.</p><p>💡 Dopo la prima parola puoi chiedere fino a due aiuti per scoprire una posizione o eliminare lettere. Gioca una parola tra un aiuto e il successivo. Ogni aiuto costa un punto, con un minimo di zero punti. Conservi tutti e sei i tentativi. Gli aiuti sono disattivati in modalità difficile.</p>\n      <p>Con <strong>Squadra</strong> puoi confrontare i risultati con amici e familiari.</p>\n      <p>Dopo ogni tentativo, i colori delle tessere cambieranno per mostrarti quanto vicino sei andato ad indovinare la parola.</p>\n      <div class="examples">\n        <div class="example">\n          <div class="row">\n            <game-tile letter="b" evaluation="correct" reveal></game-tile>\n            <game-tile letter="u"></game-tile>\n            <game-tile letter="f"></game-tile>\n            <game-tile letter="f"></game-tile>\n            <game-tile letter="a"></game-tile>\n          </div>\n          <p>La lettera <strong>B</strong> è nella parola ed è nel posto giusto.</p>\n        </div>\n        <div class="example">\n          <div class="row">\n            <game-tile letter="p"></game-tile>\n            <game-tile letter="o"></game-tile>\n            <game-tile letter="r" evaluation="present" reveal></game-tile>\n            <game-tile letter="t"></game-tile>\n            <game-tile letter="o"></game-tile>\n          </div>\n          <p>La lettera <strong>R</strong> è nella parola ma nel posto sbagliato.</p>\n        </div>\n        <div class="example">\n          <div class="row">\n            <game-tile letter="v"></game-tile>\n            <game-tile letter="a"></game-tile>\n            <game-tile letter="g"></game-tile>\n            <game-tile letter="h" evaluation="absent" reveal></game-tile>\n            <game-tile letter="i"></game-tile>\n          </div>\n          <p>La lettera <strong>H</strong> non è nella parola.</p>\n        </div>\n      </div>\n      <p><strong>Una nuova parola ogni giorno!</strong></p>\n    </div>\n  </section>\n';
  var helpInformation = document.createElement("template");
  helpInformation.innerHTML = `
  <style>
  .help-information { padding-bottom: 16px; }
  .help-information details + details, .help-feedback { border-top: 1px solid var(--color-tone-4); }
  .help-information summary { cursor: pointer; }
  .help-information summary, .help-feedback { font-size: 16px; padding: 14px var(--settings-gutter, 0); }
  .help-information .setting-content { padding-bottom: 16px; font-size: 14px; line-height: 1.5; }
  .help-information p { margin: 0 0 8px; }
  .help-information a { color: var(--color-tone-1); }
  .help-feedback { display: block; }
  .archive-filter { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  .archive-filter select {
    min-height: 44px;
    max-width: 100%;
    padding: 6px 10px;
    font: inherit;
    color: inherit;
    background: var(--color-background);
    border: 1px solid var(--color-tone-4);
    border-radius: 4px;
  }
  .archive-grid:not([hidden]) { display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin:12px 0;text-align:center }
  .archive-grid button,.archive-toggle {font:inherit;color:inherit;cursor:pointer;background:var(--color-tone-6);border:0;border-radius:4px;padding:8px 0}
  .archive-grid button[aria-pressed=true]{background:var(--color-tone-1);color:var(--color-tone-7)}
  .archive-toggle {padding:8px}
  .archive-selection {min-height:2em;font-weight:700}
  .archive-words { padding: 0; margin: 8px 0 0; list-style: none; }
  .archive-words li { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; }
  .archive-words li + li { border-top: 1px solid var(--color-tone-5); }

  </style>
  <div class="help-information">
    <details class="word-archive">
      <summary>Archivio delle parole</summary>
      <div class="setting-content">
        <p>Consulta le soluzioni delle partite precedenti.</p>
        <div class="archive-filter">
          <label for="archive-month">Mese</label>
          <select id="archive-month"></select>
        </div>
        <button type="button" class="archive-toggle">Mostra elenco</button>
        <div class="archive-grid"></div>
        <div class="archive-selection" aria-live="polite"></div>
        <ul class="archive-words" aria-label="Parole del mese"></ul>
      </div>
    </details>
    <details class="credits">
      <summary>Crediti</summary>
      <div class="setting-content">
        <p>Adattamento italiano <a href="https://pietroppeter.github.io/wordle-it/" target="_blank" rel="noopener">Parle</a> di <a href="https://github.com/pietroppeter" target="_blank" rel="noopener">Pietro Peterlongo</a>. <a href="https://github.com/pietroppeter/wordle-it" target="_blank" rel="noopener">Repository di Parle</a>.</p>
        <p><a href="https://www.nytimes.com/games/wordle/index.html" target="_blank" rel="noopener">Wordle</a> è stato creato da Josh Wardle ed è oggi pubblicato da The New York Times.</p>
        <p>Tentativi da <a href="https://github.com/napolux/paroleitaliane" target="_blank" rel="noopener">paroleitaliane (napolux)</a> con integrazioni editoriali. <a href="LICENSE" target="_blank" rel="noopener">Licenze</a></p>
      </div>
    </details>
    <a class="help-feedback" href="https://github.com/marco-svitol/wordle-team-it/issues" target="_blank" rel="noopener">Feedback</a>
  </div>
  `;

  function setupWordArchive(root, game) {
      var archive = root.querySelector(".word-archive");
      var select = root.getElementById("archive-month");
      var list = archive.querySelector(".archive-words");
      const grid = archive.querySelector(".archive-grid");
      const selection = archive.querySelector(".archive-selection");
      const toggle = archive.querySelector(".archive-toggle");
      toggle.onclick = () => {
          grid.hidden = !grid.hidden;
          selection.hidden = grid.hidden;
          list.hidden = !grid.hidden;
          toggle.textContent = grid.hidden ? "Mostra calendario" : "Mostra elenco";
      };
      var monthFormat = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric", timeZone: "UTC" });
      var dayFormat = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });
      var solutions = window.DailySolutions;
      var lastDate;

      let request = 0;
      async function render() {
          const token = ++request;
          var today = window.PuzzleCalendar.puzzleId(Date.now());
          if (today !== lastDate) {
              var selected = select.value;
              var months = solutions.archiveMonths(today);
              select.replaceChildren(...months.map(function(month) {
                  return new Option(monthFormat.format(new Date(month + "-01T00:00:00Z")), month);
              }));
              if (months.includes(selected)) select.value = selected;
              select.disabled = !months.length;
              lastDate = today;
          }

          var unfinished = game.gameStatus === Qa ? game.puzzleId : null;
          if (!select.value) return;
          grid.replaceChildren();
          selection.textContent = "";
          list.hidden = false;
          list.textContent = "Caricamento…";
          try {
              var words = await solutions.archiveWords(select.value, today, unfinished);
          } catch {
              if (token === request) list.textContent = "Archivio non disponibile. Riprova online.";
              return;
          }
          if (token !== request) return;
          list.hidden = !grid.hidden;
          if (!words.length) selection.textContent = "Nessuna parola disponibile.";
          for (const label of "LMMGVSD") {
              const heading = document.createElement("b");
              heading.textContent = label;
              grid.append(heading);
          }
          for (const entry of [...words].sort((a,b) => a.puzzleId.localeCompare(b.puzzleId))) {
              const day = document.createElement("button");
              day.type = "button";
              day.textContent = Number(entry.puzzleId.slice(-2));
              day.style.gridColumn = (window.PuzzleCalendar.index(entry.puzzleId) % 7) + 1;
              day.setAttribute("aria-label",entry.puzzleId);
              day.onclick = () => {
                  grid.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed","false");
                  day.setAttribute("aria-pressed","true");
                  selection.textContent = dayFormat.format(new Date(entry.puzzleId+"T12:00:00Z"))+" · "+(entry.word ?? "Partita in corso");
              };
              grid.append(day);
          }
          grid.querySelector("button:last-child")?.click();
          list.replaceChildren(...words.map(function(entry) {
              var row = document.createElement("li");
              var date = document.createElement("time");
              date.dateTime = entry.puzzleId;
              date.textContent = dayFormat.format(new Date(entry.puzzleId + "T00:00:00Z"));
              var word = document.createElement(entry.word ? "strong" : "span");
              word.textContent = entry.word ?? "Partita in corso";
              row.append(date, word);
              return row;
          }));
      }

      archive.addEventListener("toggle", function() {
          if (archive.open) render();
      });
      select.addEventListener("change", render);
  }

  var ks = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), (e = a.call(this)).attachShadow({
              mode: "open"
          }), e
      }
      return o(t, [{
          key: "connectedCallback",
          value: function() {
              this.shadowRoot.appendChild(fs.content.cloneNode(!0));
              if (this.hasAttribute("page")) {
                  this.shadowRoot.querySelector(".instructions").appendChild(helpInformation.content.cloneNode(true));
                  setupWordArchive(this.shadowRoot, this.gameApp);
              }
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-help", ks);
  var vs = document.createElement("template");
  vs.innerHTML = "\n  <style>\n    .overlay {\n      display: none;\n      position: absolute;\n      width: 100%;\n      height: 100%;\n      top: 0;\n      left: 0;\n      justify-content: center;\n      background-color: var(--color-background);\n      animation: SlideIn 100ms linear;\n      z-index: ".concat(2e3, ';\n    }\n\n    :host([open]) .overlay {\n      display: flex;\n    }\n\n    .content {\n      position: relative;\n      color: var(--color-tone-1);\n      padding: 0 32px;\n      max-width: var(--game-max-width);\n      width: 100%;\n      overflow-y: auto;\n      height: 100%;\n      display: flex;\n      flex-direction: column;\n    }\n\n    .content-container {\n      height: 100%;\n    }\n\n    .overlay.closing {\n      animation: SlideOut 150ms linear;\n    }\n\n    header {\n      display: flex;\n      justify-content: center;\n      align-items: center;\n      position: relative;\n    }\n\n    h1 {\n      font-weight: 700;\n      font-size: 16px;\n      letter-spacing: 0.5px;\n      text-transform: uppercase;\n      text-align: center;\n      margin-bottom: 10px;\n    }\n\n    game-icon {\n      position: absolute;\n      right: 0;\n      user-select: none;\n      cursor: pointer;\n    }\n\n    @media only screen and (min-device-width : 320px) and (max-device-width : 480px) {\n      .content {\n        max-width: 100%;\n        padding: 0;\n      }\n      game-icon {\n        padding: 0 16px;\n      }\n    }\n\n    @keyframes SlideIn {\n      0% {\n        transform: translateY(30px);\n        opacity: 0;\n      }\n      100% {\n        transform: translateY(0px);\n        opacity: 1;\n      }\n    }\n    @keyframes SlideOut {\n      0% {\n        transform: translateY(0px);\n        opacity: 1;\n      }\n      90% {\n        opacity: 0;\n      }\n      100% {\n        opacity: 0;\n        transform: translateY(60px);\n      }\n    }\n  </style>\n  <div class="overlay">\n    <div class="content">\n      <header>\n        <h1><slot></slot></h1>\n        <game-icon icon="close"></game-icon>\n      </header>\n      <div class="content-container">\n        <slot name="content"></slot>\n      </div>\n    </div>\n  </div>\n');
  var ws = function(e) {
      n(t, e);
      var a = h(t);

      function t() {
          var e;
          return s(this, t), (e = a.call(this)).attachShadow({
              mode: "open"
          }), e
      }
      return o(t, [{
          key: "connectedCallback",
          value: function() {
              var e = this;
              this.shadowRoot.appendChild(vs.content.cloneNode(!0)), this.shadowRoot.querySelector("game-icon").addEventListener("click", (function(a) {
                  e.shadowRoot.querySelector(".overlay").classList.add("closing")
              })), this.shadowRoot.addEventListener("animationend", (function(a) {
                  "SlideOut" === a.animationName && (e.shadowRoot.querySelector(".overlay").classList.remove("closing"), Array.from(e.childNodes).forEach((function(a) {
                      e.removeChild(a)
                  })), e.removeAttribute("open"))
              }))
          }
      }]), t
  }(c(HTMLElement));
  customElements.define("game-page", ws);
  var xs = document.createElement("template");
  xs.innerHTML = '\n  <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24">\n    <path fill=var(--color-tone-3) />\n  </svg>\n';
  var zs = {
          statistics: "M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z",
          help: "M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z",
          settings: "M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z",
          backspace: "M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z",
          close: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
          share: "M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92c0-1.61-1.31-2.92-2.92-2.92zM18 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM6 13c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm12 7.02c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
      },
      js = function(e) {
          n(t, e);
          var a = h(t);

          function t() {
              var e;
              return s(this, t), (e = a.call(this)).attachShadow({
                  mode: "open"
              }), e
          }
          return o(t, [{
              key: "connectedCallback",
              value: function() {
                  this.shadowRoot.appendChild(xs.content.cloneNode(!0));
                  var e = this.getAttribute("icon");
                  this.shadowRoot.querySelector("path").setAttribute("d", zs[e]), "backspace" === e && this.shadowRoot.querySelector("path").setAttribute("fill", "var(--color-tone-1)"), "share" === e && this.shadowRoot.querySelector("path").setAttribute("fill", "var(--white)")
              }
          }]), t
      }(c(HTMLElement));
  customElements.define("game-icon", js);
  var Ss = document.createElement("template");
  Ss.innerHTML = '\n  <div id="timer"></div>\n';
  var _s = 6e4,
      qs = 36e5,
      Es = function(e) {
          n(t, e);
          var a = h(t);

          function t() {
              var e;
              s(this, t), r(p(e = a.call(this)), "targetEpochMS", void 0), r(p(e), "intervalId", void 0), r(p(e), "$timer", void 0), e.attachShadow({
                  mode: "open"
              });
              return e.targetEpochMS = window.PuzzleCalendar.nextMidnight(Date.now()), e
          }
          return o(t, [{
              key: "padDigit",
              value: function(e) {
                  return e.toString().padStart(2, "0")
              }
          }, {
              key: "updateTimer",
              value: function() {
                  var e = (new Date).getTime();
                  if (e >= this.targetEpochMS) this.targetEpochMS = window.PuzzleCalendar.nextMidnight(e);
                  var
                      a = Math.floor(this.targetEpochMS - e),
                      s = Math.floor(a / qs),
                      t = Math.floor(a % qs / _s),
                      o = Math.floor(a % _s / 1e3),
                      r = "".concat(this.padDigit(s), ":").concat(this.padDigit(t), ":").concat(this.padDigit(o));
                  this.$timer.textContent = r
              }
          }, {
              key: "connectedCallback",
              value: function() {
                  var e = this;
                  this.shadowRoot.appendChild(Ss.content.cloneNode(!0)), this.$timer = this.shadowRoot.querySelector("#timer"), this.intervalId = setInterval((function() {
                      e.updateTimer()
                  }), 200)
              }
          }]), t
      }(c(HTMLElement));
  return customElements.define("countdown-timer", Es), e.CountdownTimer = Es, e.GameApp = ss, e.GameHelp = ks, e.GameIcon = js, e.GameKeyboard = ds, e.GameModal = os, e.GamePage = ws, e.GameRow = x, e.GameSettings = _a, e.GameStats = ys, e.GameSwitch = bs, e.GameThemeManager = _, e.GameTile = v, e.GameToast = Ea, Object.defineProperty(e, "__esModule", {
      value: !0
  }), e
}({});
