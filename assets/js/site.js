/* 前台交互：搜索、主题、灯箱、代码高亮（无外部依赖） */
(function () {
  var base = window.__BASE__ || '';

  /* ---------- 主题 ---------- */
  var root = document.documentElement;
  try {
    var saved = localStorage.getItem('craic-theme');
    if (saved) root.setAttribute('data-theme', saved);
  } catch (e) {}
  var themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = root.getAttribute('data-theme');
      if (!cur) {
        cur = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      var next = cur === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('craic-theme', next); } catch (e) {}
    });
  }

  /* ---------- 代码高亮（轻量） ---------- */
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var KW = /\b(function|return|if|else|for|while|class|new|var|let|const|import|from|export|def|elif|try|catch|except|finally|public|private|static|void|int|string|bool|echo|foreach|as|in|not|and|or|null|true|false|None|True|False|SELECT|FROM|WHERE|JOIN|GROUP|ORDER|INSERT|UPDATE|DELETE|CREATE|TABLE|AND|OR|NOT|NULL)\b/g;
  document.querySelectorAll('.prose pre code').forEach(function (el) {
    var src = el.textContent;
    var html = esc(src);
    html = html.replace(/(#[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, '<span class="hl-com">$1</span>');
    html = html.replace(/(&quot;|&#39;|"|')((?:\\.|[^"'\\])*)\1/g, function (m) { return '<span class="hl-str">' + m + '</span>'; });
    html = html.replace(/\b\d+(\.\d+)?\b/g, '<span class="hl-num">$&</span>');
    html = html.replace(KW, '<span class="hl-kw">$&</span>');
    el.innerHTML = html;
  });

  /* ---------- 图片灯箱 ---------- */
  document.querySelectorAll('.prose img').forEach(function (img) {
    img.addEventListener('click', function () {
      var box = document.createElement('div');
      box.className = 'lightbox';
      var big = document.createElement('img');
      big.src = img.src;
      big.alt = img.alt || '';
      box.appendChild(big);
      box.addEventListener('click', function () { box.remove(); });
      document.body.appendChild(box);
    });
  });

  /* ---------- 搜索 ---------- */
  var modal = document.getElementById('searchModal');
  var input = document.getElementById('searchInput');
  var results = document.getElementById('searchResults');
  var index = null;
  var loading = false;

  function openSearch() {
    if (!modal) return;
    modal.hidden = false;
    input.value = '';
    results.innerHTML = '<div class="search-tip">输入关键字开始搜索</div>';
    input.focus();
    if (!index && !loading) {
      loading = true;
      fetch(base + '/search-index.json')
        .then(function (r) { return r.json(); })
        .then(function (j) { index = j; })
        .catch(function () { index = []; })
        .finally(function () { loading = false; });
    }
  }
  function closeSearch() { if (modal) modal.hidden = true; }

  var btn = document.getElementById('searchBtn');
  if (btn) btn.addEventListener('click', openSearch);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeSearch();
    if ((ev.ctrlKey || ev.metaKey) && ev.key === 'k') { ev.preventDefault(); openSearch(); }
  });
  if (modal) modal.addEventListener('click', function (ev) { if (ev.target === modal) closeSearch(); });

  function hl(text, kw) {
    var i = text.toLowerCase().indexOf(kw.toLowerCase());
    if (i < 0) return null;
    var s = Math.max(0, i - 40);
    var piece = text.substr(s, 150);
    return esc(s > 0 ? '…' + piece : piece).replace(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), function (m) { return '<b>' + m + '</b>'; });
  }

  if (input) {
    input.addEventListener('input', function () {
      var kw = input.value.trim();
      if (!kw) { results.innerHTML = '<div class="search-tip">输入关键字开始搜索</div>'; return; }
      if (!index) { results.innerHTML = '<div class="search-tip">索引加载中…</div>'; return; }
      var hits = [];
      for (var i = 0; i < index.length; i++) {
        var it = index[i];
        var titleHit = it.t.toLowerCase().indexOf(kw.toLowerCase()) >= 0;
        var bodyHit = (it.c || '').toLowerCase().indexOf(kw.toLowerCase()) >= 0;
        if (titleHit || bodyHit) hits.push({ it: it, titleHit: titleHit, snip: hl(it.c || '', kw) || hl(it.s || '', kw) });
        if (hits.length >= 20) break;
      }
      if (!hits.length) { results.innerHTML = '<div class="search-tip">没有匹配结果</div>'; return; }
      results.innerHTML = hits.map(function (h) {
        return '<a class="sr-item" href="' + h.it.u + '"><div><b>' + esc(h.it.t) + '</b> <span class="sr-date">' + esc(h.it.d) + '</span></div>'
             + (h.snip && !h.titleHit ? '<div class="search-tip" style="margin:2px 0 0">' + h.snip + '</div>' : '') + '</a>';
      }).join('');
    });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        var first = results.querySelector('.sr-item');
        if (first) location.href = first.getAttribute('href');
      }
    });
  }
})();
