/* 机场综合：渐进增强脚本。页面内容全部在 HTML 中，本脚本只提供排序、筛选与站内搜索；
   没有 JavaScript 时页面照常可读。 */
(function () {
  'use strict';

  // ---- 表格排序：<table data-sortable>，数值列 th[data-sort=num]，单元格 data-v 为排序值 ----
  function cellValue(td, numeric) {
    if (!td) return numeric ? NaN : '';
    var v = td.getAttribute('data-v');
    if (v === null) v = td.textContent.trim();
    if (numeric) {
      var n = parseFloat(String(v).replace(/[^\d.\-]/g, ''));
      return isNaN(n) ? NaN : n;
    }
    return String(v);
  }
  document.querySelectorAll('table[data-sortable]').forEach(function (table) {
    var ths = table.querySelectorAll('thead th');
    ths.forEach(function (th, idx) {
      var mode = th.getAttribute('data-sort');
      if (!mode) return;
      var label = th.textContent.trim();
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sort-btn';
      btn.textContent = label;
      btn.setAttribute('aria-label', '按' + label + '排序');
      th.textContent = '';
      th.appendChild(btn);
      th.setAttribute('aria-sort', 'none');
      btn.addEventListener('click', function () {
        var dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
        ths.forEach(function (o) { if (o.hasAttribute('aria-sort')) o.setAttribute('aria-sort', 'none'); });
        th.setAttribute('aria-sort', dir);
        var tbody = table.tBodies[0];
        var rows = Array.prototype.slice.call(tbody.rows);
        var numeric = mode === 'num';
        rows.sort(function (a, b) {
          var x = cellValue(a.cells[idx], numeric);
          var y = cellValue(b.cells[idx], numeric);
          if (numeric) {
            var xn = isNaN(x), yn = isNaN(y);
            if (xn && yn) return 0;
            if (xn) return 1; // 缺失值总在最后
            if (yn) return -1;
            return dir === 'ascending' ? x - y : y - x;
          }
          if (!x && y) return 1;
          if (x && !y) return -1;
          return dir === 'ascending' ? x.localeCompare(y, 'zh') : y.localeCompare(x, 'zh');
        });
        rows.forEach(function (r) { tbody.appendChild(r); });
      });
    });
  });

  // ---- 表格筛选：.table-tools[data-filter=tableId] ----
  document.querySelectorAll('.table-tools[data-filter]').forEach(function (tools) {
    var table = document.getElementById(tools.getAttribute('data-filter'));
    if (!table) return;
    var rows = Array.prototype.slice.call(table.tBodies[0].rows);
    var text = tools.querySelector('[data-filter-text]');
    var selects = tools.querySelectorAll('[data-filter-attr]');
    var count = tools.querySelector('[data-filter-count]');
    var unit = count ? count.textContent.replace(/[\d\s共]/g, '') : '';
    function apply() {
      var q = text ? text.value.trim().toLowerCase() : '';
      var shown = 0;
      rows.forEach(function (r) {
        var ok = !q || (r.getAttribute('data-text') || r.textContent.toLowerCase()).indexOf(q) !== -1;
        selects.forEach(function (s) {
          if (!ok || !s.value) return;
          var attr = r.getAttribute('data-' + s.getAttribute('data-filter-attr')) || '';
          var contains = s.getAttribute('data-filter-mode') === 'contains' || attr.indexOf(' ') !== -1;
          ok = contains ? (' ' + attr + ' ').indexOf(' ' + s.value + ' ') !== -1 : attr === s.value;
        });
        r.hidden = !ok;
        if (ok) shown++;
      });
      if (count) count.textContent = '显示 ' + shown + ' / ' + rows.length + ' ' + unit;
    }
    if (text) text.addEventListener('input', apply);
    selects.forEach(function (s) { s.addEventListener('change', apply); });
  });

  // ---- 站内搜索（/search/）----
  var results = document.getElementById('search-results');
  if (results) {
    var status = document.getElementById('search-status');
    var input = document.getElementById('search-q');
    var params = new URLSearchParams(location.search);
    var q0 = (params.get('q') || '').trim();
    input.value = q0;
    status.textContent = '正在载入索引…';
    fetch('/search-index.json')
      .then(function (r) { return r.json(); })
      .then(function (items) {
        function run(q) {
          results.innerHTML = '';
          if (!q) { status.textContent = '请输入关键词。'; return; }
          var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
          var hits = items.filter(function (it) {
            var hay = (it.t + ' ' + it.k + ' ' + it.c).toLowerCase();
            return terms.every(function (t) { return hay.indexOf(t) !== -1; });
          }).slice(0, 50);
          status.textContent = hits.length ? '找到 ' + hits.length + ' 个结果' : '没有找到相关内容。';
          hits.forEach(function (h) {
            var li = document.createElement('li');
            var a = document.createElement('a');
            a.href = h.u;
            a.textContent = h.t;
            var meta = document.createElement('span');
            meta.className = 'na';
            meta.textContent = ' · ' + h.c;
            li.appendChild(a);
            li.appendChild(meta);
            results.appendChild(li);
          });
        }
        run(q0);
        document.getElementById('search-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var q = input.value.trim();
          history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname);
          run(q);
        });
      })
      .catch(function () { status.textContent = '索引载入失败，请稍后再试。'; });
  }
})();
