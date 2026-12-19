//#region ../../node_modules/.pnpm/@blossom-carousel+core@1.4.1/node_modules/@blossom-carousel/core/dist/blossom-carousel-core.js
function e() {
	return {
		scroller: null,
		end: 300,
		scrollerScrollWidth: 300,
		scrollerWidth: 300,
		scrollPadding: {
			start: 0,
			end: 0
		},
		slidePositions: [],
		hasSnap: !1,
		snapMandatory: !1,
		snapPositions: [],
		snapTargets: [],
		activeSnapPosition: {
			target: null,
			x: 0
		},
		dir: 1
	};
}
function t(e, t, n) {
	return (1 - n) * e + n * t;
}
function n(e, n, r, i) {
	return t(e, n, 1 - Math.exp(Math.log(1 - r) * (i / (1e3 / 60))));
}
function r(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function i(e, t = 0) {
	let n = 10 ** t;
	return Math.round(e * n) / n;
}
function a(e, t, n) {
	return e + t / (1 - n);
}
function o(e, t) {
	let n = parseFloat(t);
	if (!isNaN(n) && !t.includes("calc")) return n;
	if (t === "auto" || t === "normal" || !t) return 0;
	let r = document.createElement("div");
	r.style.position = "absolute", r.style.visibility = "hidden", r.style.width = `${e.clientWidth}px`;
	let i = document.createElement("div");
	i.style.width = t, r.appendChild(i), document.body.appendChild(r);
	let a = i.getBoundingClientRect().width;
	return r.remove(), a;
}
function s(e, t, n) {
	let r = e.getBoundingClientRect(), i = t.getBoundingClientRect();
	return (n < 0 ? r.right - i.right : i.left - r.left) + e.scrollLeft * n;
}
function c(e) {
	return Array.from(e.children).flatMap((e) => e instanceof HTMLSlotElement ? e.assignedElements({ flatten: !0 }) : e);
}
function l(e) {
	let t = e instanceof HTMLSlotElement ? e.assignedElements() : [];
	return (t.length ? t : Array.from(e.children)).flatMap((e) => [...e instanceof HTMLSlotElement ? [] : [e], ...l(e)]);
}
function u(e, t) {
	let n = Object.keys(t).map((t) => [
		t,
		e.style.getPropertyValue(t),
		e.style.getPropertyPriority(t)
	]);
	for (let n in t) e.style.setProperty(n, t[n], "important");
	return () => n.forEach((t) => e.style.setProperty(...t));
}
var d = .72, f = .12, p = (e, t, n) => {
	let r = n ? new CustomEvent(t, {
		bubbles: !0,
		cancelable: !0,
		detail: n
	}) : new Event(t, {
		bubbles: !0,
		cancelable: !0
	});
	return e?.dispatchEvent(r), r;
}, m = (e, t) => p(e, "overscroll", t), ee = (e) => p(e, "scrollend"), h = (e, t) => p(e, "scrollsnapchange", t), g = (e, t) => p(e, "scrollsnapchanging", t);
function _(e, t, n, r) {
	switch (n) {
		case "start": return e - r.scrollPadding.start;
		case "end": return t - r.scrollerWidth + r.scrollPadding.end;
		case "center": return (e + t) / 2 - r.scrollerWidth / 2;
	}
}
function v(e, t, n) {
	if (!e.scroller) return;
	let r = e.scroller.scrollLeft, i = e.snapPositions.length ? e.snapPositions : e.slidePositions, a = t === 1 ? 0 : i.length - 1;
	for (let o = a; o >= 0 && o < i.length; o += t) {
		let { x: a, width: s } = i[o], c = e.hasSnap ? a : _(a, a + (s || 0), n || "start", e);
		if (c !== void 0 && (t === 1 ? c > r + 1 : c < r - 1)) {
			e.scroller.scrollTo({
				left: c,
				behavior: "smooth"
			});
			return;
		}
	}
}
function te(e, { align: t } = {}) {
	v(e, -1, t);
}
function ne(e, { align: t } = {}) {
	v(e, 1, t);
}
function re(e, t) {
	let n = [], i = [];
	for (let t of l(e)) {
		let e = window.getComputedStyle(t);
		e.scrollSnapAlign !== "none" && n.push(t), e.position === "sticky" && i.push(u(t, { position: "static" }));
	}
	let a = [], o = Math.max(t.scrollerScrollWidth - t.scrollerWidth, 0);
	try {
		for (let i of n) {
			let n = i.clientWidth, c = s(e, i, t.dir), l = window.getComputedStyle(i), u = parseFloat(l.scrollMarginInlineStart) || 0, d = parseFloat(l.scrollMarginInlineEnd) || 0, f = _(c - u, c + n + d, l.scrollSnapAlign, t);
			f !== void 0 && (f = r(f, 0, o) * t.dir, a[a.length - 1]?.x !== f && a.push({
				target: i,
				x: f
			}));
		}
	} finally {
		i.forEach((e) => e());
	}
	t.snapPositions = a, t.snapTargets = n;
}
function ie(e, t, n, r) {
	if (!r.hasSnap || !r.snapPositions.length) return !1;
	if (r.snapMandatory) return !0;
	let i = a(e, t, n), o = Math.max(r.scrollerWidth - r.scrollPadding.start - r.scrollPadding.end, 0) / 3, s = y(r.snapPositions, i);
	return Math.abs(s.x - i) <= o;
}
function y(e, t) {
	return e.reduce((e, n) => Math.abs(n.x - t) < Math.abs(e.x - t) ? n : e);
}
function b({ target: e }) {
	return {
		snapTargetInline: e,
		snapTargetBlock: e
	};
}
function ae(e, t, n, r) {
	let i = x(e, t, n, r);
	return i.x !== r.activeSnapPosition.x && g(r.scroller, b(i)), r.activeSnapPosition = i, (i.x - e) * .28 * (1 / d);
}
function x(e, t, n, i) {
	let o = a(e, t, n);
	return i.snapPositions.length ? y(i.snapPositions, o) : {
		target: null,
		x: r(o, Math.min(i.end, 0), Math.max(i.end, 0))
	};
}
function oe(e) {
	h(e.scroller, b(e.activeSnapPosition));
}
function se(e, t, n, r) {
	let i = x(e, t, n, r);
	i.x !== r.activeSnapPosition.x && (r.activeSnapPosition = i, g(r.scroller, b(i)));
}
function ce(e) {
	let t = [], n;
	return {
		hold() {
			let { target: r } = e.activeSnapPosition, i = `${2 * e.scrollerScrollWidth}px`;
			e.snapTargets.forEach((e, a) => {
				t[a] && e === n == (e === r) || (t[a]?.(), t[a] = u(e, e === r ? {
					"scroll-margin-right": i,
					"scroll-margin-left": i
				} : { "scroll-snap-align": "none" }));
			}), n = r;
		},
		release() {
			t.forEach((e) => e()), t = [];
		}
	};
}
var S = /* @__PURE__ */ new Map(), C = null;
function le(e, t) {
	return S.size === 0 && (C = Element.prototype.scrollIntoView, Element.prototype.scrollIntoView = function(e) {
		for (let e of S.values()) e(this);
		return C.call(this, e);
	}), S.set(e, t), () => {
		S.delete(e), S.size === 0 && C && (Element.prototype.scrollIntoView = C, C = null);
	};
}
var ue = (t, a = {}) => {
	let s = e();
	s.scroller = t;
	let l, p = 0, h = 0, g = 0, _ = 0, v = !1, y = {
		y: !1,
		get x() {
			return v;
		},
		set x(e) {
			e !== v && (v = e, e ? (t.setAttribute("has-overflow", "true"), t.addEventListener("pointerdown", M), t.addEventListener("wheel", F, { passive: !0 })) : (t.removeAttribute("has-overflow"), t.removeEventListener("pointerdown", M), t.removeEventListener("wheel", F), H(!1)));
		}
	}, b, S = [];
	function C(e, t, n, r = !1) {
		e.addEventListener(t, n, r), S.push(() => e.removeEventListener(t, n, r));
	}
	let ue = 0, w = 0, T = null, E = !1;
	function de() {
		t.setAttribute("blossom-carousel", "true"), t.querySelectorAll("a[href]").forEach((e) => {
			C(e, "click", pe);
		}), C(window, "keydown", _e), C(window, "pointerdown", j, !0), C(t, "scroll", he);
		let e = new ResizeObserver(O);
		e.observe(t);
		let n = new MutationObserver(O);
		n.observe(t, {
			childList: !0,
			subtree: !0
		}), S.push(() => e.disconnect(), () => n.disconnect()), C(t, "slotchange", O), C(t, "dragstart", k), S.push(u(t, {
			"transition-property": "overflow-x",
			"transition-duration": "0.001ms",
			"transition-timing-function": "step-start",
			"transition-delay": "0s",
			"transition-behavior": "allow-discrete"
		})), C(t, "transitionrun", me);
		let r = window.matchMedia("(hover: hover) and (pointer: fine)").matches, { scrollSnapType: i } = window.getComputedStyle(t);
		if (s.hasSnap = i !== "none", s.snapMandatory = i.includes("mandatory"), t.style.setProperty("--snap-type", i), r) {
			let e = t.style.getPropertyValue("scroll-snap-type");
			t.style.setProperty("scroll-snap-type", "none"), S.push(() => t.style.setProperty("scroll-snap-type", e)), s.hasSnap && window.CSS?.supports?.("container-type", "scroll-state") && (T = ce(s), t.setAttribute("snap-proxy", "true"), C(t, "scrollsnapchanging", R, !0), C(t, "scrollsnapchange", R, !0));
		}
		t.setAttribute("has-snap", V ? "false" : "true"), t.setAttribute("has-repeat", a.repeat ? "true" : "false"), S.push(le(t, (e) => {
			t.contains(e) && H(!1);
		}));
	}
	function fe() {
		t.removeAttribute("blossom-carousel"), S.forEach((e) => e()), S.length = 0, y.x = !1, H(!1), T = null, t.removeAttribute("snap-proxy"), N(), t.scrollTo = K, t.scrollBy = q;
	}
	function pe(e) {
		_ > 10 && e.preventDefault();
	}
	function me(e) {
		e.target === t && D();
	}
	function D(e = window.getComputedStyle(t)) {
		l || (y.x = !("ontouchmove" in window) && s.scrollerScrollWidth > s.scrollerWidth && ["auto", "scroll"].includes(e.getPropertyValue("overflow-x")));
	}
	function O() {
		s.scrollerScrollWidth = t.scrollWidth, s.scrollerWidth = t.clientWidth;
		let e = window.getComputedStyle(t);
		D(e), w = o(t, e.paddingInlineEnd), ue = o(t, e.paddingInlineStart), s.scrollPadding.start = o(t, e.scrollPaddingInlineStart), s.scrollPadding.end = o(t, e.scrollPaddingInlineEnd), s.dir = e.direction === "rtl" ? -1 : 1, s.end = (s.scrollerScrollWidth - s.scrollerWidth - 4) * s.dir, s.hasSnap ? (T?.release(), re(t, s), V && T?.hold()) : s.slidePositions = Array.from(t.children).map((e) => {
			let n = e.getBoundingClientRect(), r = t.getBoundingClientRect();
			return {
				target: e,
				x: n.left - r.left + t.scrollLeft - s.scrollPadding.start,
				width: n.width
			};
		}), a.repeat && z();
	}
	function k(e) {
		e.preventDefault();
	}
	function he() {
		if (l) {
			V && b === void 0 && J(A);
			return;
		}
		if (a.repeat) return z();
		let e = t.scrollLeft, n = (s.scrollerScrollWidth - s.scrollerWidth) * s.dir, i = r(e, Math.min(n, 0), Math.max(n, 0)) - e;
		i && m(t, { left: i });
	}
	let A = 0;
	function j() {
		_ = 0, window.removeEventListener("click", Se, !0);
	}
	function M(e) {
		e.button || e.ctrlKey || (A = h = t.scrollLeft, p = e.clientX, g = _ = 0, l ??= u(t, { "overflow-x": "hidden" }), E = !1, H(!0), J(h), t.addEventListener("wheel", I), window.addEventListener("pointermove", ge), window.addEventListener("pointerup", P), window.addEventListener("pointercancel", P));
	}
	function ge(e) {
		let t = p - e.clientX;
		v && t && (e.preventDefault(), h += t, g += t, p = e.clientX, _ += Math.abs(t), _ > 10 && b === void 0 && (H(!0), W = performance.now(), b = requestAnimationFrame(ve)));
	}
	function N() {
		t.removeEventListener("wheel", I), window.removeEventListener("pointermove", ge), window.removeEventListener("pointerup", P), window.removeEventListener("pointercancel", P), l?.(), l = void 0;
	}
	function P(e) {
		N(), D();
		let t = e.type === "pointerup" && _ > 10;
		if (t && window.addEventListener("click", Se, {
			capture: !0,
			once: !0
		}), b === void 0) return H(!1);
		g = t ? g * 2 : 0;
		let n = h * s.dir < 0 || h * s.dir > s.end * s.dir;
		(ie(h, g, .72, s) || n) && (g = ae(h, g, d, s), E = !0);
	}
	function F(e) {
		!l && L(e) && H(!1);
	}
	function I(e) {
		L(e) && e.preventDefault();
	}
	function L(e) {
		return Math.abs(e.deltaX) > Math.abs(e.deltaY);
	}
	function _e(e) {
		(e.key === "ArrowLeft" || e.key === "ArrowRight") && H(!1);
	}
	function R(e) {
		e.isTrusted && e.target === t && V && e.stopImmediatePropagation();
	}
	function z(e = t.scrollLeft) {
		let n = s.scrollerScrollWidth - s.scrollerWidth, r = c(t), i = r.length / 2;
		function a(e, t, a) {
			let o = 0;
			for (let s = e; t > 0 ? s < i : s >= i; s += t) {
				let e = r[s];
				e.style.translate = `${o > a ? 0 : t * n}px 0`, o += e.clientWidth;
			}
		}
		if (a(r.length - 1, -1, ue - e), a(0, 1, e - (n - w)), l) return;
		let o = e > s.end ? 4 : e < 4 ? s.end : null;
		o && J(o);
	}
	function B(e) {
		V && e.stopPropagation();
	}
	let V = !1;
	function H(e) {
		V !== e && (t.setAttribute("has-snap", !e || T ? "true" : "false"), e ? (T && (s.activeSnapPosition = x(t.scrollLeft, 0, d, s), T.hold()), t.addEventListener("scrollend", B, !0)) : (T?.release(), b !== void 0 && cancelAnimationFrame(b), b = void 0, t.removeEventListener("scrollend", B, !0)), V = e);
	}
	let U = 0, W = 0;
	function ve(e) {
		b = requestAnimationFrame(ve), U = e - W, g *= d, l || (h += g), A = n(A, h, l ? d : f, U), a.repeat && (A > s.end && (A = h = 4), A < 4 && (A = h = s.end));
		let r = !l && Math.abs(g) < .05 && Math.abs(h - A) < .25 && G === 0;
		r && (A = h), J(A), s.hasSnap && !E && se(h, 0, d, s), V && T?.hold(), r && (H(!1), ee(t), s.hasSnap && oe(s)), a.repeat ? z(A) : ye(i(A, 2)), W = e;
	}
	let G = 0;
	function ye(e) {
		let r = s.end, a = 0;
		if (e * s.dir <= 0 ? a = l ? e * -.2 : 0 : e * s.dir > r * s.dir && (a = l ? (e - r) * -.2 : 0), G = n(G, a, l ? .8 : f, U), Math.abs(G) > .01) {
			if (m(t, { left: G }).defaultPrevented) return;
			t.style.transform = `translateX(${i(G, 3)}px)`;
			return;
		}
		t.style.transform = "", G = 0;
	}
	let K = t.scrollTo, be = K.bind(t), q = t.scrollBy;
	function J(e) {
		be({
			left: e,
			behavior: "instant"
		});
	}
	function xe(e) {
		return function(...n) {
			H(!1), Reflect.apply(e, t, n);
		};
	}
	t.scrollTo = xe(K), t.scrollBy = xe(q);
	function Se(e) {
		e.preventDefault(), e.stopPropagation();
	}
	return {
		snap: !0,
		hasOverflow: y,
		init: de,
		destroy: fe,
		prev: (e) => te(s, e),
		next: (e) => ne(s, e)
	};
};
//#endregion
//#region ../navigation/src/snap.ts
function w(e) {
	return getComputedStyle(e).direction === "rtl";
}
function T(e, t) {
	return t ? -e.scrollLeft : e.scrollLeft;
}
function E(e) {
	if (!e || e === "none") return "none";
	let t = e.trim().split(/\s+/), n = t.length === 2 ? t[1] : t[0];
	return n === "center" || n === "end" ? n : "start";
}
function de(e) {
	let t = E(e);
	return t === "none" ? "start" : t;
}
function fe(e, t, n, r, i, a, o, s = getComputedStyle(t)) {
	let c = t.getBoundingClientRect(), l = (o ? r.right - c.right : c.left - r.left) + T(e, o), u = parseFloat(s.scrollMarginInlineStart) || 0, d = parseFloat(s.scrollMarginInlineEnd) || 0, f = l - u, p = l + t.clientWidth + d, m = e.clientWidth;
	switch (n) {
		case "end": return p - m + a;
		case "center": return (f + p) / 2 - m / 2;
		default: return f - i;
	}
}
function pe(e) {
	return e.map((e) => ({
		el: e,
		align: de(getComputedStyle(e).scrollSnapAlign)
	}));
}
function me(e) {
	let t = e.getBoundingClientRect(), n = getComputedStyle(e), r = n.direction === "rtl", i = parseFloat(n.scrollPaddingInlineStart) || 0, a = parseFloat(n.scrollPaddingInlineEnd) || 0, o = Math.max(e.scrollWidth - e.clientWidth, 0), s = document.createTreeWalker(e, NodeFilter.SHOW_ELEMENT), c = [], l = s.nextNode();
	for (; l;) {
		let n = l, u = getComputedStyle(n), d = E(u.scrollSnapAlign);
		if (d !== "none") {
			let s = fe(e, n, d, t, i, a, r, u);
			c.push({
				el: n,
				align: d,
				x: Math.min(Math.max(s, 0), o)
			});
		}
		l = s.nextNode();
	}
	return c.sort((e, t) => e.x - t.x), c.reduce((e, t) => ((e.length === 0 || Math.abs(e[e.length - 1].x - t.x) > 1) && e.push(t), e), []);
}
//#endregion
//#region ../navigation/src/cache.ts
var D = /* @__PURE__ */ new WeakMap();
function O(e, t) {
	D.set(e, t);
}
function k(e) {
	return D.get(e);
}
function he(e) {
	D.delete(e);
}
//#endregion
//#region ../navigation/src/scroll.ts
var A = .85, j = 1;
function M(e, t) {
	let n = Math.max(e.scrollWidth - e.clientWidth, 0), r = Math.abs(e.scrollLeft);
	return t === "prev" ? r > j : r < n - j;
}
function ge(e, t, n) {
	if (n === "next") {
		for (let n = 0; n < e.length; n++) if (e[n].x > t + j && e[n].el.isConnected) return e[n];
	} else for (let n = e.length - 1; n >= 0; n--) if (e[n].x < t - j && e[n].el.isConnected) return e[n];
	return null;
}
function N(e, t, n = "smooth") {
	let r = k(e), i = r?.pages ?? me(e), a = r?.rtl ?? w(e);
	if (i.length) {
		let r = ge(i, T(e, a), t);
		if (!r) return;
		r.el.scrollIntoView({
			block: "nearest",
			inline: r.align,
			behavior: n
		});
		return;
	}
	let o = e.clientWidth * A * (t === "next" ? 1 : -1);
	e.scrollBy({
		left: a ? -o : o,
		behavior: n
	});
}
var P = "[data-blossom-slide]", F = 1;
function I(e) {
	return Array.from(e.querySelectorAll(P));
}
function L(e, t) {
	let n = e.clientWidth, r = e.scrollWidth - n, i = e.getBoundingClientRect(), a = getComputedStyle(e), o = a.direction === "rtl", s = parseFloat(a.scrollPaddingInlineStart) || 0, c = parseFloat(a.scrollPaddingInlineEnd) || 0, l = t.map((t) => {
		let n = getComputedStyle(t), r = E(n.scrollSnapAlign);
		return fe(e, t, r === "none" ? "start" : r, i, s, c, o, n);
	});
	if (r > 0) {
		let e = Math.min(n / 8, r / 2), t = l.filter((t) => t < e);
		if (t.length > 0) {
			let n = Math.min(...t), r = e - n;
			if (r > 0) for (let t = 0; t < l.length; t++) l[t] < e && (l[t] = (l[t] - n) / r * e);
		}
		let i = r - e, a = l.filter((e) => e > i);
		if (a.length > 0) {
			let t = Math.max(...a) - i;
			if (t > 0) for (let n = 0; n < l.length; n++) l[n] > i && (l[n] = (l[n] - i) / t * e + i);
		}
	}
	return l;
}
function _e(e, t, n, r = [...e].sort((e, t) => e - t)) {
	if (e.length === 0) return -1;
	if (e.length === 1) return 0;
	let i = n / 2, a = null;
	for (let e = 0; e < r.length; e++) {
		let n = r[e], o = e > 0 ? r[e - 1] : -Infinity;
		(n <= t + F || o < t - i && n < t + i) && (a = n);
	}
	a === null && (a = r[0]);
	for (let t = 0; t < e.length; t++) if (Math.abs(e[t] - a) <= F) return t;
	return 0;
}
function R(e, t, n) {
	if (t.length === 0) return -1;
	if (t.length === 1) return 0;
	let r = e.clientWidth;
	if (e.scrollWidth - r <= 0) return 0;
	let i = n?.rtl ?? w(e);
	return _e(n?.activePositions ?? L(e, t), T(e, i), r, n?.sortedActivePositions);
}
//#endregion
//#region ../navigation/src/commands.ts
var z = "--blossom-", B = {
	prev: `${z}prev`,
	next: `${z}next`,
	gotoPrefix: `${z}goto-`
}, V = "data-blossom-behavior";
function H(e, t, n = {}) {
	e?.dispatchEvent(new CustomEvent("command", {
		bubbles: !1,
		detail: {
			command: t,
			...n
		}
	}));
}
function U(e) {
	return {
		prev: (t) => H(e(), B.prev, t),
		next: (t) => H(e(), B.next, t),
		goTo: (t, n) => H(e(), `${B.gotoPrefix}${t}`, n)
	};
}
function W(e) {
	return e === "auto" || e === "smooth" || e === "instant" ? e : void 0;
}
function ve(e) {
	let t = e.detail;
	return W(t?.behavior) || (W((e.source ?? t?.source ?? null)?.getAttribute?.("data-blossom-behavior")) ?? "smooth");
}
var G = Symbol.for("blossom-carousel.navigation.registry");
function ye(e, t, n) {
	if (t === B.prev) N(e, "prev", n);
	else if (t === B.next) N(e, "next", n);
	else if (t.startsWith(B.gotoPrefix)) {
		let r = Number.parseInt(t.slice(B.gotoPrefix.length), 10);
		if (Number.isNaN(r) || r < 0) return;
		let i = k(e)?.markers[r], a = i?.el.isConnected ? i : void 0, o = a?.el ?? I(e)[r];
		if (!o) return;
		let s = a?.align ?? de(getComputedStyle(o).scrollSnapAlign);
		o.scrollIntoView({
			block: "nearest",
			inline: s,
			behavior: n
		});
	}
}
function K(e) {
	J();
	let t = e, n = t[G];
	if (n) return n.count++, () => be(t);
	let r = (t) => {
		let n = t.detail, r = t.command ?? n?.command;
		typeof r == "string" && r.startsWith(z) && ye(e, r, ve(t));
	};
	return e.addEventListener("command", r), t[G] = {
		count: 1,
		handler: r
	}, () => be(t);
}
function be(e) {
	let t = e[G];
	t && (t.count--, t.count <= 0 && (e.removeEventListener("command", t.handler), delete e[G]));
}
var q = !1;
function J() {
	q || typeof document > "u" || (q = !0, !(typeof HTMLButtonElement < "u" && "commandForElement" in HTMLButtonElement.prototype) && document.addEventListener("click", (e) => {
		let t = e.target?.closest?.("button[commandfor]");
		if (!t) return;
		let n = t.getAttribute("commandfor"), r = t.getAttribute("command");
		n && r && document.getElementById(n)?.dispatchEvent(new CustomEvent("command", {
			bubbles: !1,
			detail: {
				command: r,
				source: t
			}
		}));
	}));
}
//#endregion
//#region ../navigation/src/observe.ts
function xe(e) {
	let t = k(e), n = t?.targets ?? I(e);
	return {
		count: n.length,
		activeIndex: R(e, n, t),
		canPrev: M(e, "prev"),
		canNext: M(e, "next")
	};
}
function Se(e) {
	let t = I(e), n = L(e, t);
	O(e, {
		targets: t,
		markers: pe(t),
		pages: me(e),
		activePositions: n,
		sortedActivePositions: [...n].sort((e, t) => e - t),
		rtl: w(e)
	});
}
var Y = Symbol.for("blossom-carousel.navigation.observers");
function Ce(e) {
	let t = /* @__PURE__ */ new Set(), n = 0, r = !0, i = () => {
		cancelAnimationFrame(n), n = requestAnimationFrame(() => {
			r && (r = !1, Se(e));
			let n = xe(e);
			for (let e of t) e(n);
		});
	}, a = () => i(), o = () => {
		r = !0, i();
	};
	e.addEventListener("scroll", a, { passive: !0 }), e.addEventListener("scrollend", a, { passive: !0 });
	let s = new ResizeObserver(o);
	s.observe(e);
	let c = new MutationObserver(o);
	return c.observe(e, {
		childList: !0,
		subtree: !0
	}), {
		subscribers: t,
		flush: i,
		teardown: () => {
			cancelAnimationFrame(n), e.removeEventListener("scroll", a), e.removeEventListener("scrollend", a), s.disconnect(), c.disconnect(), he(e);
		}
	};
}
function we(e, t) {
	let n = e, r = n[Y] ?? Ce(e);
	return n[Y] = r, r.subscribers.add(t), r.flush(), () => {
		let e = n[Y];
		e && (e.subscribers.delete(t), e.subscribers.size === 0 && (e.teardown(), delete n[Y]));
	};
}
//#endregion
//#region src/navigation.ts
function Te(e, t) {
	if (!e) return () => {};
	let n = document.getElementById(e);
	if (!n) return () => {};
	let r = K(n), i = we(n, t);
	return () => {
		r(), i();
	};
}
function Ee(e) {
	return e.getAttribute("for") ?? "";
}
var De = /* @__PURE__ */ new WeakSet();
function Oe(e, t) {
	(!e.hasAttribute("data-blossom-behavior") || De.has(e)) && (t ? (e.setAttribute(V, t), De.add(e)) : (e.removeAttribute(V), De.delete(e)));
}
var X = "aria-label", Z = /* @__PURE__ */ new WeakMap();
function Q(e, t, n) {
	if (t.hasAttribute(X) && !Z.has(t)) return;
	let r = e.getAttribute(X);
	if (r) {
		t.setAttribute(X, r), Z.set(t, "host"), e.removeAttribute(X);
		return;
	}
	Z.get(t) !== "host" && (t.setAttribute(X, n), Z.set(t, "default"));
}
function ke(e) {
	return e.nodeType === Node.ELEMENT_NODE || e.nodeType === Node.TEXT_NODE && !!e.textContent?.trim();
}
function Ae(e, t) {
	let n = e.querySelector(":scope > button");
	if (n instanceof HTMLButtonElement) return n;
	let r = document.createElement("button");
	r.type = "button";
	let i = Array.from(e.childNodes).filter(ke);
	return i.length > 0 ? r.replaceChildren(...i) : r.textContent = t, e.replaceChildren(r), r;
}
//#endregion
//#region src/BlossomPrev.ts
var je = "Previous slide", Me = typeof HTMLElement > "u" ? class {} : HTMLElement, Ne = class extends Me {
	static get observedAttributes() {
		return ["behavior", "aria-label"];
	}
	cleanup;
	button;
	connectedCallback() {
		let e = Ee(this);
		this.button = Ae(this, "Previous"), this.button.setAttribute("command", B.prev), this.button.setAttribute("commandfor", e), this.button.setAttribute("aria-controls", e), Q(this, this.button, je), this.applyBehavior(), this.cleanup = Te(e, (e) => {
			this.button && (this.button.disabled = !e.canPrev);
		});
	}
	attributeChangedCallback(e) {
		if (e === "aria-label") {
			this.button && Q(this, this.button, je);
			return;
		}
		this.applyBehavior();
	}
	applyBehavior() {
		this.button && Oe(this.button, this.getAttribute("behavior"));
	}
	disconnectedCallback() {
		this.cleanup?.();
	}
};
typeof customElements < "u" && !customElements.get("blossom-prev") && customElements.define("blossom-prev", Ne);
//#endregion
//#region src/BlossomNext.ts
var Pe = "Next slide", Fe = typeof HTMLElement > "u" ? class {} : HTMLElement, Ie = class extends Fe {
	static get observedAttributes() {
		return ["behavior", "aria-label"];
	}
	cleanup;
	button;
	connectedCallback() {
		let e = Ee(this);
		this.button = Ae(this, "Next"), this.button.setAttribute("command", B.next), this.button.setAttribute("commandfor", e), this.button.setAttribute("aria-controls", e), Q(this, this.button, Pe), this.applyBehavior(), this.cleanup = Te(e, (e) => {
			this.button && (this.button.disabled = !e.canNext);
		});
	}
	attributeChangedCallback(e) {
		if (e === "aria-label") {
			this.button && Q(this, this.button, Pe);
			return;
		}
		this.applyBehavior();
	}
	applyBehavior() {
		this.button && Oe(this.button, this.getAttribute("behavior"));
	}
	disconnectedCallback() {
		this.cleanup?.();
	}
};
typeof customElements < "u" && !customElements.get("blossom-next") && customElements.define("blossom-next", Ie);
//#endregion
//#region src/dotTemplate.ts
function Le(e, t, n, r) {
	e.setAttribute("command", `${B.gotoPrefix}${t}`), e.setAttribute("commandfor", r), Re(e, n), e.hasAttribute("aria-label") || e.setAttribute("aria-label", `Go to slide ${t + 1}`), e.hasAttribute("aria-controls") || e.setAttribute("aria-controls", r);
}
function Re(e, t) {
	t ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
}
function ze(e) {
	return e.querySelector(":scope > blossom-dot");
}
function Be(e) {
	return e instanceof HTMLButtonElement ? e : e.querySelector("button");
}
function $(e, t, n, r) {
	let i = Be(e);
	return i ? (Le(i, t, n, r), e) : (console.warn("[BlossomDot] Must contain a <button> element."), e);
}
function Ve(e, t, n, r) {
	return $(e.cloneNode(!0), t, n, r);
}
function He(e, t, n, r) {
	return $(e(t, n, r), t, n, r);
}
function Ue(e, t, n, r) {
	$(e, t, n, r);
}
function We(e, t, n) {
	let r = document.createElement("button");
	return r.type = "button", r.setAttribute("data-blossom-dot", ""), Le(r, e, t, n), r;
}
function Ge(e, t, n) {
	let r = We(e, t, n), i = document.createElement("span");
	return i.setAttribute("data-blossom-dot-marker", ""), r.appendChild(i), r;
}
//#endregion
//#region src/BlossomDot.ts
var Ke = typeof HTMLElement > "u" ? class {} : HTMLElement, qe = class extends Ke {
	button;
	connectedCallback() {
		let e = this.querySelector(":scope > button");
		if (e instanceof HTMLButtonElement) {
			this.button = e;
			return;
		}
		for (this.button = document.createElement("button"), this.button.type = "button"; this.firstChild;) this.button.appendChild(this.firstChild);
		this.appendChild(this.button);
	}
	applyNavigation(e, t, n) {
		this.button || this.connectedCallback(), this.button && Le(this.button, e, t, n);
	}
};
typeof customElements < "u" && !customElements.get("blossom-dot") && customElements.define("blossom-dot", qe);
//#endregion
//#region src/BlossomDots.ts
var Je = typeof HTMLElement > "u" ? class {} : HTMLElement, Ye = class extends Je {
	static get observedAttributes() {
		return ["behavior"];
	}
	cleanup;
	dotPrototype;
	forId = "";
	lastState;
	_renderDot;
	get renderDot() {
		return this._renderDot;
	}
	set renderDot(e) {
		this._renderDot = e, this.lastState && this.render(this.lastState, this.forId, !0);
	}
	attributeChangedCallback() {
		this.lastState && this.render(this.lastState, this.forId, !0);
	}
	connectedCallback() {
		this.forId = Ee(this), this.dotPrototype = ze(this), this.setAttribute("data-blossom-dots", ""), this.setAttribute("role", "group"), this.setAttribute("aria-label", "Choose slide to display"), this.clearDots(), this.cleanup = Te(this.forId, (e) => {
			this.render(e, this.forId);
		});
	}
	getDotChildren() {
		return [...this.children].filter((e) => e !== this.dotPrototype);
	}
	clearDots() {
		for (let e of [...this.childNodes]) e instanceof Element && e === this.dotPrototype || e.remove();
	}
	render(e, t, n = !1) {
		let r = this.lastState;
		if (this.lastState = e, !n && r?.count === e.count && r.activeIndex === e.activeIndex) return;
		let i = this.getDotChildren();
		if (!n && r?.count === e.count && i.length === e.count) {
			this.patchActive(r.activeIndex, e, t, i);
			return;
		}
		this.clearDots();
		for (let n = 0; n < e.count; n++) {
			let r = e.activeIndex === n;
			this.appendChild(this.renderDotAt(n, r, t));
		}
	}
	patchActive(e, t, n, r) {
		let i = /* @__PURE__ */ new Set([e, t.activeIndex]);
		for (let e = 0; e < t.count; e++) {
			let a = t.activeIndex === e, o = r[e];
			if (o) {
				if (this._renderDot) {
					if (!i.has(e)) continue;
					o.replaceWith(this.renderDotAt(e, a, n));
					continue;
				}
				Ue(o, e, a, n);
			}
		}
	}
	renderDotAt(e, t, n) {
		let r = this._renderDot ? He(this._renderDot, e, t, n) : this.dotPrototype ? Ve(this.dotPrototype, e, t, n) : Ge(e, t, n);
		return this.stampBehavior(r), r;
	}
	stampBehavior(e) {
		let t = (e instanceof Element ? e.getAttribute("behavior") : null) || this.getAttribute("behavior"), n = e instanceof HTMLButtonElement ? e : e instanceof Element ? e.querySelector("button") : null;
		n && Oe(n, t);
	}
	disconnectedCallback() {
		this.cleanup?.();
	}
};
typeof customElements < "u" && !customElements.get("blossom-dots") && customElements.define("blossom-dots", Ye);
//#endregion
//#region src/index.ts
var Xe = typeof HTMLElement > "u" ? class {} : HTMLElement, Ze = class extends Xe {
	carouselInstance;
	unregisterCommands;
	commands = U(() => this);
	constructor() {
		super();
		let e = this.attachShadow({ mode: "open" }), t = document.createElement("slot");
		e.appendChild(t);
	}
	connectedCallback() {
		this.unregisterCommands = K(this), this.carouselInstance = ue(this, { repeat: this.hasAttribute("repeat") }), this.carouselInstance.init();
	}
	disconnectedCallback() {
		this.unregisterCommands?.(), this.carouselInstance.destroy();
	}
	prev(e) {
		this.commands.prev(e);
	}
	next(e) {
		this.commands.next(e);
	}
	goTo(e, t) {
		this.commands.goTo(e, t);
	}
};
typeof customElements < "u" && !customElements.get("blossom-carousel") && customElements.define("blossom-carousel", Ze);
//#endregion
export { Ze as BlossomCarousel, qe as BlossomDot, Ye as BlossomDots, Ie as BlossomNext, Ne as BlossomPrev };
