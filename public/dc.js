/* Tiny runtime for the portfolio's components: {{holes}}, sc-for, sc-if, dc-import, events, refs. */
(function () {
  var defs = {}, uid = 0, handlers = {};
  var EVENTS = { click: 'click', pointerdown: 'pointerdown', pointermove: 'pointermove', pointerup: 'pointerup', pointercancel: 'pointercancel', pointerleave: 'pointerleave', change: 'input', input: 'input', mouseenter: 'mouseover' };

  window.DCLogic = function DCLogic(props) { this.props = props || {}; this.state = {}; };
  DCLogic.prototype.setState = function (patch) {
    if (typeof patch === 'function') patch = patch(this.state, this.props);
    this.state = Object.assign({}, this.state, patch);
    this.__schedule();
  };
  DCLogic.prototype.forceUpdate = function () { this.__schedule(); };
  DCLogic.prototype.__schedule = function () {
    var self = this;
    if (self.__pending) return;
    self.__pending = true;
    Promise.resolve().then(function () { self.__pending = false; self.__render(); });
  };

  function lookup(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  var WHOLE = /^\s*\{\{\s*([\w$.\s-]+?)\s*\}\}\s*$/, ANY = /\{\{\s*([\w$.-]+?)\s*\}\}/g;
  function interp(str, scope) { return str.replace(ANY, function (_, p) { var v = lookup(scope, p); return v == null ? '' : String(v); }); }

  function build(node, scope, parent, ctx) {
    if (node.nodeType === 3) { parent.appendChild(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'sc-for') {
      var list = lookup(scope, (node.getAttribute('list').match(WHOLE) || [0, ''])[1]) || [];
      var as = node.getAttribute('as') || 'item';
      for (var i = 0; i < list.length; i++) {
        var sc = Object.create(scope); sc[as] = list[i]; sc.$index = i;
        node.childNodes.forEach(function (c) { build(c, sc, parent, ctx); });
      }
      return;
    }
    if (tag === 'sc-if') {
      var m = (node.getAttribute('value') || '').match(WHOLE);
      if (m && lookup(scope, m[1])) node.childNodes.forEach(function (c) { build(c, scope, parent, ctx); });
      return;
    }
    if (tag === 'dc-import') {
      var holder = document.createElement('div');
      holder.setAttribute('data-child', node.getAttribute('name'));
      parent.appendChild(holder);
      return;
    }
    var el = node.namespaceURI === 'http://www.w3.org/2000/svg' ? document.createElementNS(node.namespaceURI, tag) : document.createElement(tag);
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a], name = at.name, val = at.value;
      if (name.indexOf('hint-') === 0) continue;
      var whole = val.match(WHOLE);
      if (name === 'ref') { var fn = whole && lookup(scope, whole[1]); if (typeof fn === 'function') ctx.refs.push([fn, el]); continue; }
      if (name.indexOf('on') === 0 && whole) {
        var h = lookup(scope, whole[1]), ev = EVENTS[name.slice(2)];
        if (typeof h === 'function' && ev) { var id = ctx.cid + ':' + (ctx.n++); ctx.handlers[id] = h; el.setAttribute('data-ev-' + ev, id); }
        continue;
      }
      var out = whole ? lookup(scope, whole[1]) : interp(val, scope);
      if (out === undefined || out === null) continue;
      if (tag === 'textarea' && name === 'value') { el.textContent = String(out); el.value = String(out); continue; }
      el.setAttribute(name, String(out));
    }
    node.childNodes.forEach(function (c) { build(c, scope, el, ctx); });
    parent.appendChild(el);
  }

  function Instance(name, host, props) {
    var def = defs[name];
    var tplEl = document.getElementById('tpl-' + name);
    var tpl = document.createElement('template');
    tpl.innerHTML = tplEl.textContent;
    this.cid = 'c' + (uid++);
    this.tpl = tpl.content;
    this.host = host;
    this.children = {};
    var logic = new def(props || {});
    if (!logic.state) logic.state = {};
    this.logic = logic;
    var self = this;
    logic.__render = function () { self.render(); };
    this.render();
    if (logic.componentDidMount) logic.componentDidMount();
  }
  Instance.prototype.render = function () {
    var vals = this.logic.renderVals ? this.logic.renderVals() : {};
    var ctx = { cid: this.cid, n: 0, handlers: {}, refs: [] };
    var frag = document.createElement('div');
    this.tpl.childNodes.forEach(function (c) { build(c, vals, frag, ctx); });
    Object.keys(handlers).forEach(function (k) { if (k.indexOf(this.cid + ':') === 0) delete handlers[k]; }, this);
    Object.assign(handlers, ctx.handlers);
    if (!this.mounted) {
      while (frag.firstChild) this.host.appendChild(frag.firstChild);
      this.mounted = true;
    } else {
      var wrap = document.createElement('div'); while (frag.firstChild) wrap.appendChild(frag.firstChild);
      morphdom(this.host, wrap, {
        childrenOnly: true,
        onBeforeElUpdated: function (from, to) {
          if (from.hasAttribute && from.hasAttribute('data-child')) return false;
          if (from.tagName === 'VIDEO' && to.tagName === 'VIDEO' && from.getAttribute('src') === to.getAttribute('src')) return false;
          return true;
        }
      });
    }
    var kids = this.host.querySelectorAll('[data-child]'), self = this;
    kids.forEach(function (holder) {
      if (holder.__dc) return;
      holder.__dc = new Instance(holder.getAttribute('data-child'), holder, {});
    });
    // iOS Safari only fires taps on elements that have their own click handler (SVG shapes especially),
    // so give every clickable element a direct handler instead of relying on the document listener alone.
    this.host.querySelectorAll('[data-ev-click]').forEach(function (el) {
      if (el.__dcClick) return;
      el.__dcClick = true;
      el.addEventListener('click', function (e) {
        var h = handlers[el.getAttribute('data-ev-click')];
        if (h) { e.__dcDone = true; h(shim(e, el)); }
      });
    });
    ctx.refs.forEach(function (r) {
      var sel = r[1];
      var live = self.host.contains(sel) ? sel : null;
      r[0](live || findTwin(self.host, sel));
    });
  };
  function findTwin(root, el) {
    var cls = el.getAttribute && el.getAttribute('class');
    var q = el.tagName.toLowerCase() + (cls ? '.' + cls.trim().split(/\s+/).join('.') : '');
    try { return root.querySelector(q); } catch (e) { return null; }
  }

  function shim(e, el) {
    return { currentTarget: el, target: e.target, clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, key: e.key,
      preventDefault: function () { e.preventDefault(); }, stopPropagation: function () { e.stopPropagation(); }, nativeEvent: e };
  }
  Object.keys(EVENTS).map(function (k) { return EVENTS[k]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).forEach(function (type) {
    document.addEventListener(type, function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (e.__dcDone) return;
      var el = t.closest('[data-ev-' + type + ']');
      if (!el) return;
      if (type === 'click' && el.__dcClick) return;
      var h = handlers[el.getAttribute('data-ev-' + type)];
      if (h) h(shim(e, el));
    }, type.indexOf('pointer') === 0 ? { passive: true } : false);
  });

  window.DC = {
    define: function (name, cls) { defs[name] = cls; },
    mount: function (name, host) { return new Instance(name, host, {}); }
  };
})();
