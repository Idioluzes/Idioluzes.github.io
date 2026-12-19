// mini_artigos.js — os Mini Artigos do site, iguais aos do app (19/12/2026).
// A cópia de lib/nucleo/curtidas_firebase.dart e lib/nucleo/curtidas_service.dart (projeto do app):
//   • o MESMO galho: escola_biblica/miniartigos/(artigo)/(aparelho) = true; descurtir APAGA a marca (null);
//   • a chave do artigo é o NOME DO ARQUIVO (MiniArtigo_1…), com . # $ [ ] / trocados por "_";
//   • o total de cada artigo é QUANTAS marcas ele tem, contado na leitura (sem contador à parte);
//   • o aparelho é o do site (comunidade.js: "aparelho_" + 12, guardado neste navegador) — o mesmo formato do app.
// E os filtros por assunto (TODOS + os >ASSUNTO:< dos arquivos) e o compartilhar.
(function (raiz) {
  'use strict';
  var C = (typeof module !== 'undefined' && module.exports) ? require('./comunidade.js') : raiz.GaComunidade;
  var GALHO = 'escola_biblica/miniartigos';
  var LOCAL = 'gaMiniArtigosCurtidos';

  function chave(artigo) { return String(artigo).replace(/[.#$\[\]\/]/g, '_'); }
  // O corpo do PATCH (CurtidasFirebase.pedido).
  function pedido(artigo, aparelho, curtir) { var p = {}; p[chave(artigo) + '/' + aparelho] = curtir ? true : null; return p; }
  // artigo → quantos aparelhos curtiram (CurtidasFirebase.contar).
  function contar(j) {
    var out = {};
    if (!j || typeof j !== 'object') return out;
    Object.keys(j).forEach(function (k) {
      var v = j[k];
      out[k] = (v && typeof v === 'object') ? Object.keys(v).filter(function (a) { return v[a] != null && v[a] !== false; }).length : 0;
    });
    return out;
  }
  function marcados(j, aparelho) {
    var s = {};
    if (!j || typeof j !== 'object') return s;
    Object.keys(j).forEach(function (k) { if (j[k] && typeof j[k] === 'object' && j[k][aparelho]) s[k] = true; });
    return s;
  }

  function lerLocal() { try { return JSON.parse(raiz.localStorage.getItem(LOCAL) || '{}') || {}; } catch (e) { return {}; } }
  function gravarLocal(s) { try { raiz.localStorage.setItem(LOCAL, JSON.stringify(s)); } catch (e) {} }

  function iniciar() {
    var caixa = raiz.document && raiz.document.getElementById('mini-artigos');
    if (!caixa) return;
    var BANCO = caixa.getAttribute('data-banco');
    var aparelho = C.aparelho();
    var servidor = {}, curtidos = lerLocal(), base = {};
    var aviso = raiz.document.getElementById('mini-artigos-aviso');
    function avisar(msg) { if (aviso) aviso.textContent = msg; }

    // O número que aparece (CurtidasService.quantas): nunca menor do que o visto depois de curtir.
    function quantas(k) {
      var n = servidor[k] || 0;
      if (!curtidos[k]) return n;
      var piso = (base[k] || 0) + 1;
      return n > piso ? n : piso;
    }
    function pintar() {
      caixa.querySelectorAll('[data-curtir]').forEach(function (b) {
        var k = chave(b.getAttribute('data-curtir'));
        b.setAttribute('aria-pressed', curtidos[k] ? 'true' : 'false');
        b.setAttribute('aria-label', curtidos[k] ? 'Descurtir' : 'Curtir');
        var n = quantas(k), t = b.querySelector('[data-total]');
        if (t) t.textContent = n > 0 ? String(n) : '';
      });
    }
    function carregar() {
      return C.baixar(BANCO, GALHO).then(function (j) {
        servidor = contar(j);
        // a marca DESTE aparelho no banco é a verdade; a lembrança local só cobre o que ainda não chegou lá
        var noBanco = marcados(j, aparelho);
        Object.keys(noBanco).forEach(function (k) { curtidos[k] = true; });
        gravarLocal(curtidos);
        pintar();
      }).catch(function () { pintar(); });
    }
    function curtir(artigo) {
      var k = chave(artigo), marcando = !curtidos[k];
      if (marcando) { curtidos[k] = true; base[k] = servidor[k] || 0; }
      else {
        delete curtidos[k];
        var antes = base[k] || 0; delete base[k];
        if ((servidor[k] || 0) > antes) servidor[k] = servidor[k] - 1;
      }
      gravarLocal(curtidos);
      pintar(); // o coração responde no toque; o envio vai por trás
      return C.atualizarVarios(BANCO, GALHO, pedido(artigo, aparelho, marcando))
        .catch(function () { avisar('Não consegui gravar a curtida agora. Tente de novo.'); });
    }
    function filtrar(tag) {
      caixa.querySelectorAll('[data-filtro]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filtro') === tag ? 'true' : 'false'); });
      caixa.querySelectorAll('[data-assunto]').forEach(function (el) { el.hidden = !(tag === 'TODOS' || el.getAttribute('data-assunto') === tag); });
    }
    function compartilhar(ancora, titulo) {
      var url = raiz.location.origin + raiz.location.pathname + '#' + ancora;
      var nav = raiz.navigator || {};
      if (nav.share) return nav.share({ title: titulo, text: titulo + ' — Mini Artigos', url: url }).catch(function () {});
      if (nav.clipboard && nav.clipboard.writeText) {
        return nav.clipboard.writeText(url).then(function () { avisar('Link copiado: ' + url); }, function () { avisar(url); });
      }
      avisar(url);
    }

    caixa.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      if (b.hasAttribute('data-curtir')) curtir(b.getAttribute('data-curtir'));
      else if (b.hasAttribute('data-filtro')) filtrar(b.getAttribute('data-filtro'));
      else if (b.hasAttribute('data-compartilhar')) compartilhar(b.getAttribute('data-compartilhar'), b.getAttribute('data-titulo') || '');
    });
    pintar();
    return carregar();
  }

  var api = { chave: chave, pedido: pedido, contar: contar, marcados: marcados, iniciar: iniciar, GALHO: GALHO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.GaMiniArtigos = api; iniciar(); }
})(typeof window !== 'undefined' ? window : globalThis);
