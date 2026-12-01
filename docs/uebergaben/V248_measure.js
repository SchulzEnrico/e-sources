window.esMeasure = function () {
  var cv = document.createElement('canvas').getContext('2d');
  var pages = [].slice.call(document.querySelectorAll('.pagedjs_page'));
  var res = [];
  pages.forEach(function (p, i) {
    var c = p.querySelector('.pagedjs_page_content'); if (!c) return;
    var top = c.getBoundingClientRect().top, H = c.clientHeight, bottom = 0;
    c.querySelectorAll('p,td,th,li,img,h2,h3,figcaption,a.sheetqr').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.height && r.bottom > bottom) bottom = r.bottom; });
    var fill = Math.round(100 * (bottom - top) / H);
    var ov = c.scrollHeight > c.clientHeight + 2;
    var heads = [].slice.call(c.querySelectorAll('h2,h3,p.tcont')).map(function (h) { return h.innerText.replace(/\s+/g, ' ').slice(0, 45); });
    var headOnly = [].slice.call(c.querySelectorAll('table')).filter(function (t) { return t.tHead && !(t.tBodies[0] && t.tBodies[0].rows.length); }).length;
    // letzte Überschrift ohne Inhalt danach auf der Seite?
    var lastH = null; var all = [].slice.call(c.querySelectorAll('h2,h3,p,table,figure,img,div.charterbox'));
    if (all.length && /^H[23]$/.test(all[all.length - 1].tagName)) lastH = all[all.length - 1].innerText.slice(0, 40);
    var noHead = [].slice.call(c.querySelectorAll('table')).filter(function (t) { return t.hasAttribute('data-split-from') && t.querySelector('th[scope=col]') === null && !t.querySelector(':scope>thead'); }).length;
    var narrow = [];
    c.querySelectorAll('th,td').forEach(function (td) {
      if (td.querySelector('table,svg,img')) return;
      var st = getComputedStyle(td); cv.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
      var inner = td.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
      (td.innerText || '').split(/\s+|\//).forEach(function (w) { if (w && cv.measureText(w).width > inner * (w.length <= 8 ? 1.02 : 2.05) && narrow.length < 4) narrow.push(td.tagName + ':' + w.slice(0, 16) + '(' + Math.round(inner) + ')'); });
    });
    var fit = [].slice.call(c.querySelectorAll('table[data-fit]')).map(function (t) { return t.dataset.fit + '/' + getComputedStyle(t).fontSize; });
    res.push({ s: i + 1, fill: fill, ov: ov, headOnly: headOnly, noHead: noHead, lastH: lastH, narrow: narrow, fit: fit, h: heads.join(' | ') });
  });
  return res;
};
