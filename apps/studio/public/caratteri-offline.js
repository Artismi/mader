/* Creative OS Studio senza rete: dato l'indirizzo di un foglio CSS di Google Fonts o di Fontshare, costruisce lo
 * stesso foglio con i file locali (public/offline/caratteri, preparati da scripts/offline.mjs).
 * Lo usano il service worker (sw.js, versione web) e l'app desktop (electron/main.js). */
;(function (radice) {
  var HOSTS = { 'fonts.googleapis.com': 'google', 'api.fontshare.com': 'fontshare' }
  function eCaratteri(url) { try { return !!HOSTS[new URL(url).host] } catch (e) { return false } }
  function famiglieDi(url, indice) {
    var u = new URL(url), fonte = HOSTS[u.host], out = []
    if (fonte === 'google') u.searchParams.getAll('family').forEach(function (f) { out.push(f.split(':')[0].replace(/\+/g, ' ').trim()) })
    if (fonte === 'fontshare') u.searchParams.getAll('f[]').forEach(function (f) {
      var slug = f.split('@')[0]
      for (var k in indice.famiglie) if (indice.famiglie[k].slug === slug) out.push(k)
    })
    return out
  }
  function css(url, indice) {
    return famiglieDi(url, indice).map(function (fam) {
      var f = indice.famiglie[fam]
      if (!f) return '/* ' + fam + ': non disponibile senza rete */'
      return f.facce.map(function (x) {
        return '@font-face{font-family:\'' + fam.replace(/'/g, '') + '\';font-style:' + x.style + ';font-weight:' + x.weight + ';' +
          (x.stretch ? 'font-stretch:' + x.stretch + ';' : '') + 'font-display:swap;src:url(' + x.src + ') format(\'woff2\');' +
          (x.unicodeRange ? 'unicode-range:' + x.unicodeRange + ';' : '') + '}'
      }).join('\n')
    }).join('\n')
  }
  /** le famiglie chieste dall'indirizzo che nei file locali non ci sono (con la rete si prendono fuori) */
  function mancanti(url, indice) { return famiglieDi(url, indice).filter(function (f) { return !indice.famiglie[f] }) }
  var api = { eCaratteri: eCaratteri, css: css, mancanti: mancanti }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else radice.CaratteriOffline = api
})(typeof self !== 'undefined' ? self : this)
