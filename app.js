/* ============================================================
   Late Night Video
   A deck of rental cases, a paper sleeve, and a receipt that
   leaves the page as a link.
   ============================================================ */
(function () {
  'use strict';

  var FILMS = window.FILMS || [];
  var byId = {};
  FILMS.forEach(function (f) { byId[f.id] = f; });

  var GENRE_LABEL = {
    scifi: 'Sci-Fi', thriller: 'Thriller', horror: 'Horror', romance: 'Romance',
    comedy: 'Comedy', drama: 'Drama', animation: 'Animation'
  };
  var GENRE_COLOR = {
    scifi: 'var(--scifi)', thriller: 'var(--thriller)', horror: 'var(--horror)',
    romance: 'var(--romance)', comedy: 'var(--comedy)', drama: 'var(--drama)',
    animation: 'var(--animation)'
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };

  var STORE = 'lnv.session.v1';
  var state = {
    mode: 'solo',     // solo | pick | answer
    order: [],
    index: 0,
    kept: [],
    history: [],
    busy: false
  };

  /* ---------------- storage ---------------- */

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        order: state.order, index: state.index, kept: state.kept
      }));
    } catch (e) { /* private mode: the deck just forgets */ }
  }

  function restore() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return false;
      var d = JSON.parse(raw);
      if (!d || !Array.isArray(d.order) || !d.order.length) return false;
      var valid = d.order.filter(function (id) { return byId[id]; });
      if (valid.length < 2) return false;
      state.order = valid;
      state.index = Math.min(d.index || 0, valid.length);
      state.kept = (d.kept || []).filter(function (id) { return byId[id]; });
      return true;
    } catch (e) { return false; }
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------------- deck ---------------- */

  function deckSlice() {
    return state.order.slice(state.index, state.index + 3);
  }

  function cardEl(id, pos) {
    var f = byId[id];
    var el = document.createElement('article');
    el.className = 'case ' + (pos === 0 ? 'top' : 'back d' + pos);
    el.dataset.id = String(id);
    el.style.setProperty('--g', GENRE_COLOR[f.genre] || 'var(--amber)');
    el.innerHTML =
      '<span class="case-spine"></span>' +
      '<div class="case-art">' +
        '<img src="' + esc(f.poster) + '" alt="Poster for ' + esc(f.title) + '"' +
          (pos === 0 ? '' : ' loading="lazy"') + ' decoding="async">' +
        '<div class="case-grade"></div>' +
        '<div class="case-wear"></div>' +
        '<span class="stamp stamp-keep">Keep</span>' +
        '<span class="stamp stamp-pass">Pass</span>' +
      '</div>' +
      '<div class="case-body">' +
        '<div class="case-kicker"><span class="chip">' + (GENRE_LABEL[f.genre] || 'Film') + '</span>' +
          '<span class="case-year">' + f.year + '</span></div>' +
        '<h2 class="case-title">' + esc(f.title) + '</h2>' +
        '<p class="case-meta">' + f.minutes + ' min &middot; ' + esc(f.director) + '</p>' +
        '<p class="case-blurb">' + esc(f.blurb) + '</p>' +
      '</div>';
    return el;
  }

  function renderDeck() {
    var deck = $('#deck');
    deck.innerHTML = '';
    var slice = deckSlice();

    if (!slice.length) {
      var empty = document.createElement('div');
      empty.className = 'empty';
      empty.innerHTML = '<h2>That&rsquo;s the whole shelf</h2>' +
        '<p>Nothing left in the deck tonight. Your receipt is still on the counter.</p>';
      deck.appendChild(empty);
      updateHud();
      return;
    }

    for (var pos = slice.length - 1; pos >= 0; pos--) {
      deck.appendChild(cardEl(slice[pos], pos));
    }
    var top = deck.querySelector('.case.top');
    if (top) attachDrag(top);
    updateHud();
  }

  function stamps(card, dx) {
    var keep = card.querySelector('.stamp-keep');
    var pass = card.querySelector('.stamp-pass');
    if (keep) keep.style.opacity = Math.max(0, Math.min(1, dx / 95)).toFixed(2);
    if (pass) pass.style.opacity = Math.max(0, Math.min(1, -dx / 95)).toFixed(2);
  }

  function clearStamps(card) {
    var k = card.querySelector('.stamp-keep');
    var p = card.querySelector('.stamp-pass');
    if (k) k.style.opacity = 0;
    if (p) p.style.opacity = 0;
  }

  function attachDrag(card) {
    var sx = 0, sy = 0, dx = 0, dy = 0, down = false, lastX = 0, lastT = 0, vx = 0;

    card.addEventListener('pointerdown', function (e) {
      if (state.busy || e.button > 0) return;
      if (e.target.closest('a,button')) return;
      down = true;
      dx = 0; dy = 0;
      sx = e.clientX; sy = e.clientY;
      lastX = sx; lastT = performance.now(); vx = 0;
      try { card.setPointerCapture(e.pointerId); } catch (err) {}
      card.style.transition = 'none';
      card.classList.add('dragging');
    });

    card.addEventListener('pointermove', function (e) {
      if (!down) return;
      dx = e.clientX - sx;
      dy = e.clientY - sy;
      var now = performance.now();
      vx = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX; lastT = now;
      card.style.transform =
        'translate3d(' + dx + 'px,' + (dy * 0.32) + 'px,0) rotate(' + (dx * 0.045) + 'deg)';
      stamps(card, dx);
      document.documentElement.style.setProperty('--drag', Math.min(Math.abs(dx) / 320, 1).toFixed(2));
    });

    function end() {
      if (!down) return;
      down = false;
      card.classList.remove('dragging');
      document.documentElement.style.setProperty('--drag', '0');
      var goKeep = dx > 92 || vx > 0.6;
      var goPass = dx < -92 || vx < -0.6;
      if (goKeep) fly(card, 1);
      else if (goPass) fly(card, -1);
      else snapBack(card);
    }

    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    card.addEventListener('lostpointercapture', end);
  }

  function snapBack(card) {
    card.style.transition = 'transform .52s cubic-bezier(.2,1.4,.4,1)';
    card.style.transform = 'translate3d(0,0,0) rotate(0deg)';
    clearStamps(card);
  }

  function fly(card, dir) {
    if (state.busy) return;
    state.busy = true;
    var w = window.innerWidth;
    var stamp = card.querySelector(dir > 0 ? '.stamp-keep' : '.stamp-pass');
    if (stamp) stamp.style.opacity = 1;
    card.style.transition = 'transform .46s cubic-bezier(.3,.72,.35,1), opacity .46s ease-out';
    card.style.transform =
      'translate3d(' + (dir * w * 0.95) + 'px,' + (-40 - Math.random() * 40) + 'px,0) rotate(' + (dir * 20) + 'deg)';
    card.style.opacity = '0';
    window.setTimeout(function () {
      state.busy = false;
      commit(dir);
    }, 300);
  }

  /* ---------------- decisions ---------------- */

  function commit(dir) {
    var id = state.order[state.index];
    if (id === undefined) { state.busy = false; return; }
    state.history.push({ id: id, dir: dir });
    if (dir > 0) state.kept.push(id);
    state.index += 1;
    save();

    if (state.mode === 'pick' && dir > 0) {
      renderDeck();
      showPickAnswer(id);
      return;
    }
    renderDeck();
    updateSleeve();
    updateReceipt();
  }

  function undo() {
    if (state.busy || !state.history.length) return;
    var last = state.history.pop();
    state.index = Math.max(0, state.index - 1);
    if (last.dir > 0) {
      var i = state.kept.lastIndexOf(last.id);
      if (i > -1) state.kept.splice(i, 1);
    }
    save();
    renderDeck();
    updateSleeve();
    updateReceipt();
    toast('Put back');
  }

  function startOver() {
    state.kept = [];
    state.history = [];
    state.index = 0;
    state.order = shuffle(FILMS.map(function (f) { return f.id; }));
    save();
    renderDeck();
    updateSleeve();
    updateReceipt();
    $('#result').hidden = true;
    closeSheet();
    toast('Fresh shelf');
  }

  /* ---------------- hud ---------------- */

  function updateHud() {
    var total = state.order.length;
    var n = Math.min(state.index + 1, total);
    var prog = $('#progress');
    if (prog) prog.textContent = state.index >= total ? 'end of the shelf' : n + ' of ' + total;

    var tab = $('#tabBtn');
    if (tab) tab.hidden = !(state.kept.length > 0 && state.mode === 'solo');
    var reset = $('#resetBtn');
    if (reset) reset.hidden = !(state.kept.length > 0 || state.index > 0);
  }

  function updateSleeve() {
    var stack = $('#sleeveStack');
    var count = $('#sleeveCount');
    var sleeve = $('#sleeve');
    if (!stack || !count || !sleeve) return;
    var n = state.kept.length;
    sleeve.classList.toggle('has', n > 0);
    count.textContent = String(n);
    var lines = Math.min(n, 9);
    if (stack.childElementCount !== lines) {
      stack.innerHTML = '';
      for (var i = 0; i < lines; i++) stack.appendChild(document.createElement('i'));
    }
  }

  /* ---------------- receipt ---------------- */

  function money(n) { return String(n).padStart(2, '0'); }

  function barcodeHTML() {
    var seed = state.kept.join('') || '0';
    var out = '';
    for (var i = 0; i < 52; i++) {
      var c = seed.charCodeAt(i % seed.length) + i * 7;
      var h = 12 + (c % 5) * 4;
      var w = (c % 3 === 0) ? 3 : 2;
      out += '<i style="height:' + h + 'px;width:' + w + 'px"></i>';
    }
    return '<div class="barcode" aria-hidden="true">' + out + '</div>';
  }

  function receiptHTML() {
    var films = state.kept.map(function (id) { return byId[id]; }).filter(Boolean);
    var head =
      '<div class="paper-head">' +
        '<div class="paper-shop">Late Night Video</div>' +
        '<div class="paper-line">24 hr rental &middot; counter 2</div>' +
      '</div><div class="rule"></div>';

    if (!films.length) {
      return head + '<p class="paper-empty">Nothing kept yet.<br>Keep a few pictures and this fills up.</p>';
    }

    var total = films.reduce(function (n, f) { return n + f.minutes; }, 0);
    var h = Math.floor(total / 60), m = total % 60;
    var items = films.map(function (f, i) {
      return '<div class="item">' +
        '<span class="item-no">' + money(i + 1) + '</span>' +
        '<span class="item-name">' + esc(f.title) + '</span>' +
        '<span class="item-lead"></span>' +
        '<span class="item-year">' + f.year + '</span>' +
      '</div>';
    }).join('');

    var now = new Date();
    var dateLine = now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    var timeLine = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    return head +
      '<div class="items">' + items + '</div>' +
      '<div class="rule-solid"></div>' +
      '<div class="totals"><span>' + films.length + (films.length === 1 ? ' picture' : ' pictures') + '</span>' +
      '<span><strong>' + (h ? h + 'h ' : '') + money(m) + 'm</strong></span></div>' +
      '<div class="stamp-line">no refunds after midnight</div>' +
      barcodeHTML() +
      '<div class="rule"></div>' +
      '<div class="paper-line" style="text-align:center">' + dateLine + ' &middot; ' + timeLine + '</div>';
  }

  function shareURL(picks) {
    var base = location.origin + location.pathname;
    return base + '#p=' + picks.join('.');
  }

  function shareHTML(url, label, note) {
    return '<div class="share">' +
      '<div class="share-label">' + esc(label) + '</div>' +
      '<textarea class="share-url" readonly rows="3" aria-label="Share link">' + esc(url) + '</textarea>' +
      '<button class="share-btn" type="button" data-copy="' + esc(url) + '">Copy link</button>' +
      '<p class="share-note">' + note + '</p>' +
    '</div>';
  }

  function updateReceipt() {
    var html = receiptHTML();
    ['#paperDesktop', '#paperMobile'].forEach(function (sel) {
      var p = $(sel);
      if (!p) return;
      var hadShare = !!p.querySelector('.share');
      p.innerHTML = html + (hadShare ? shareHTML(shareURL(state.kept), 'Send it to someone', shareNote()) : '');
    });

    var sub = $('#panelSub');
    if (sub) {
      var n = state.kept.length;
      sub.textContent = n ? n + (n === 1 ? ' picture kept' : ' pictures kept') : 'Nothing kept yet';
    }
    var panelTear = $('#panelTear');
    if (panelTear) panelTear.hidden = state.kept.length === 0;
    var tearBtn = $('#tearBtn');
    if (tearBtn) tearBtn.hidden = state.kept.length === 0;
  }

  function shareNote() {
    return 'They open it, pick one, and send their answer back. No accounts and no server: the whole shortlist lives in the link.';
  }

  function tear() {
    if (!state.kept.length) return;
    var url = shareURL(state.kept);
    ['#paperDesktop', '#paperMobile'].forEach(function (sel) {
      var p = $(sel);
      if (!p) return;
      var old = p.querySelector('.share');
      if (old) old.remove();
      p.insertAdjacentHTML('beforeend', shareHTML(url, 'Send it to someone', shareNote()));
      p.classList.remove('tear-anim');
      void p.offsetWidth;
      p.classList.add('tear-anim');
      p.scrollTop = p.scrollHeight;
    });
    var panelTear = $('#panelTear');
    if (panelTear) panelTear.hidden = true;
    var tb = $('#tearBtn');
    if (tb) tb.hidden = true;
    toast('Receipt torn off');
  }

  /* ---------------- sheet, toast, copy ---------------- */

  function openSheet() {
    if (!state.kept.length) { toast('Keep something first'); return; }
    var sheet = $('#sheet');
    sheet.hidden = false;
    sheet.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () { sheet.classList.add('open'); });
    updateReceipt();
  }

  function closeSheet() {
    var sheet = $('#sheet');
    if (!sheet || sheet.hidden) return;
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    window.setTimeout(function () { sheet.hidden = true; }, 380);
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(function () { t.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      t.classList.remove('show');
      window.setTimeout(function () { t.hidden = true; }, 260);
    }, 1900);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Link copied'); },
        function () { legacyCopy(text); });
    } else {
      legacyCopy(text);
    }
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    toast(ok ? 'Link copied' : 'Select the link and copy it');
  }

  /* ---------------- other people's pictures ---------------- */

  function showPickAnswer(id) {
    var f = byId[id];
    var url = location.origin + location.pathname + '#a=' + id;
    var box = $('#resultInner');
    box.innerHTML =
      '<p class="result-kicker">Your answer</p>' +
      '<img class="result-poster" src="' + esc(f.poster) + '" alt="Poster for ' + esc(f.title) + '">' +
      '<h2 class="result-title">' + esc(f.title) + '</h2>' +
      '<p class="result-meta">' + f.year + ' &middot; ' + f.minutes + ' min &middot; ' + esc(f.director) + '</p>' +
      '<div class="zig" style="margin-top:22px"></div>' +
      '<div class="paper">' +
        '<div class="paper-line" style="text-align:center">Answer slip</div>' +
        '<div class="rule"></div>' +
        shareHTML(url, 'Send this back', 'Whoever sent you the list opens this and sees your pick.') +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="link" type="button" id="ownBtn">Start my own receipt</button>' +
      '</div>';
    $('#result').hidden = false;
    var own = $('#ownBtn');
    if (own) own.addEventListener('click', function () {
      history.replaceState(null, '', location.pathname);
      $('#result').hidden = true;
      startOver();
    });
    bindCopies();
  }

  function showAnswer(id) {
    var f = byId[id];
    if (!f) { startOver(); return; }
    var box = $('#resultInner');
    box.innerHTML =
      '<p class="result-kicker">They picked</p>' +
      '<img class="result-poster" src="' + esc(f.poster) + '" alt="Poster for ' + esc(f.title) + '">' +
      '<h2 class="result-title">' + esc(f.title) + '</h2>' +
      '<p class="result-meta">' + f.year + ' &middot; ' + f.minutes + ' min &middot; ' + esc(f.director) + '</p>' +
      '<div class="result-actions">' +
        '<button class="btn btn-keep" type="button" id="ownBtn">Make your own receipt</button>' +
      '</div>';
    $('#result').hidden = false;
    var own = $('#ownBtn');
    if (own) own.addEventListener('click', function () {
      history.replaceState(null, '', location.pathname);
      $('#result').hidden = true;
      startOver();
    });
  }

  function bindCopies() {
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      if (b.dataset.bound) return;
      b.dataset.bound = '1';
      b.addEventListener('click', function () { copyText(b.getAttribute('data-copy')); });
    });
  }

  /* ---------------- clock ---------------- */

  function startClock() {
    var el = $('#clock');
    if (!el) return;
    function tick() {
      var d = new Date();
      el.textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      el.setAttribute('datetime', d.toISOString());
    }
    tick();
    window.setInterval(tick, 20000);
  }

  /* ---------------- wiring ---------------- */

  function bindUI() {
    $('#keepBtn').addEventListener('click', function () {
      var top = $('#deck .case.top');
      if (top) fly(top, 1);
    });
    $('#passBtn').addEventListener('click', function () {
      var top = $('#deck .case.top');
      if (top) fly(top, -1);
    });
    $('#tabBtn').addEventListener('click', openSheet);
    $('#tearBtn').addEventListener('click', tear);
    $('#closeSheetBtn').addEventListener('click', closeSheet);
    $('#sheetScrim').addEventListener('click', closeSheet);
    $('#resetBtn').addEventListener('click', startOver);

    document.addEventListener('click', function (e) {
      var c = e.target.closest('[data-copy]');
      if (c) copyText(c.getAttribute('data-copy'));
    });

    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key;
      if (k === 'ArrowRight') { e.preventDefault(); var a = $('#deck .case.top'); if (a) fly(a, 1); }
      else if (k === 'ArrowLeft') { e.preventDefault(); var b = $('#deck .case.top'); if (b) fly(b, -1); }
      else if (k === 'z' || k === 'Z') { undo(); }
      else if (k === 'r' || k === 'R') { openSheet(); }
      else if (k === 'Escape') { closeSheet(); }
    });
  }

  function buildPanelTear() {
    var panel = $('#panel');
    if (!panel || $('#panelTear')) return;
    var btn = document.createElement('button');
    btn.className = 'btn btn-tear';
    btn.id = 'panelTear';
    btn.type = 'button';
    btn.textContent = 'Tear off & send';
    btn.style.marginTop = '14px';
    btn.hidden = true;
    btn.addEventListener('click', tear);
    var note = panel.querySelector('.panel-note');
    panel.insertBefore(btn, note);
  }

  /* ---------------- boot ---------------- */

  function init() {
    buildPanelTear();
    bindUI();

    var hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    var p = hash.get('p');
    var a = hash.get('a');

    if (a) {
      state.mode = 'answer';
      document.body.dataset.mode = 'answer';
      $('#eyebrow').textContent = 'An answer, from someone you sent a list';
      showAnswer(parseInt(a, 10));
      startClock();
      return;
    }

    if (p) {
      var ids = p.split('.').map(Number).filter(function (id) { return byId[id]; });
      if (ids.length) {
        state.mode = 'pick';
        document.body.dataset.mode = 'pick';
        state.order = ids;
        state.index = 0;
        state.kept = [];
        $('#eyebrow').textContent = 'Someone sent you ' + ids.length +
          (ids.length === 1 ? ' picture' : ' pictures') + ' · pick one';
        var word = $('#keepBtn .btn-word');
        if (word) word.textContent = 'This one';
        renderDeck();
        updateSleeve();
        updateReceipt();
        updateHud();
        startClock();
        return;
      }
    }

    if (!restore()) {
      state.order = shuffle(FILMS.map(function (f) { return f.id; }));
      state.index = 0;
      state.kept = [];
    }
    document.body.dataset.mode = 'solo';
    $('#eyebrow').textContent = 'Open all night · ' + FILMS.length + ' pictures on the shelf';
    renderDeck();
    updateSleeve();
    updateReceipt();
    updateHud();
    startClock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
