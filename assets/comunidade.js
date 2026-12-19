// comunidade.js — o que o "Leia e Poste!" e as "Votações e Questionário" do site têm em comum (18/12/2026).
//
// Pedido dele: "fórum e votações... faz igual ao app" e, na pergunta de até onde ir: "Igual ao app, completo".
// Tudo aqui é a CÓPIA, em JavaScript, do que o app faz (projeto do app, lib/nucleo/):
//   • o banco: firebase_rtdb.dart  — GET/PUT/PATCH em <banco>/<caminho>.json, o carimbo e o "+1" do servidor;
//   • a chave legível: chave_legivel.dart — 2026-12-18_15h22m05_<rótulo>_k3z9;
//   • o aparelho: envio_firebase.dart — "aparelho_" + 12 sorteadas (o MESMO formato do app), guardado neste navegador;
//   • a moderação: moderacao.dart — as listas de assets/comunidades/moderacao (copiadas para /assets/moderacao/
//     por tool/site_comunidade.dart) e as MESMAS expressões (o RegExp do Dart segue a regra do JavaScript).
// Funciona no navegador (window.GaComunidade) e no Node (module.exports), para os testes.
(function (raiz) {
  'use strict';

  // ── O banco (firebase_rtdb.dart) ────────────────────────────────────────────
  var carimboDoServidor = { '.sv': 'timestamp' };
  function incremento(n) { return { '.sv': { increment: n } }; }

  function limparCaminho(c) { return String(c).replace(/^\/+|\/+$/g, ''); }
  function endereco(base, caminho) { return String(base).replace(/\/+$/, '') + '/' + limparCaminho(caminho) + '.json'; }

  function pedir(metodo, base, caminho, corpo) {
    var op = { method: metodo, headers: { 'Content-Type': 'application/json' } };
    if (corpo !== undefined) op.body = JSON.stringify(corpo);
    return fetch(endereco(base, caminho), op).then(function (r) {
      return r.text().then(function (t) {
        if (!r.ok) { var e = new Error('servidor ' + r.status + ': ' + t.slice(0, 200)); e.status = r.status; throw e; }
        return t ? JSON.parse(t) : null;
      });
    });
  }
  function baixar(base, caminho) { return pedir('GET', base, caminho); }
  // PATCH de vários caminhos de uma vez: o Firebase grava todos ou nenhum (atualizarVarios).
  function atualizarVarios(base, caminho, caminhos) { return pedir('PATCH', base, caminho, caminhos); }
  // Registro novo com a chave legível e o carimbo do servidor (gravarNovo). Devolve o id.
  function gravarNovo(base, tabela, campos, rotulo) {
    var id = chaveLegivel(rotulo || '');
    var corpo = {};
    for (var k in campos) corpo[k] = campos[k];
    corpo.criado_em = carimboDoServidor;
    return pedir('PUT', base, tabela + '/' + id, corpo).then(function () { return id; });
  }

  // ── A chave legível (chave_legivel.dart) ────────────────────────────────────
  var semAcento = {
    'à': 'a', 'á': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a', 'å': 'a', 'ā': 'a', 'ă': 'a', 'ą': 'a',
    'ç': 'c', 'ć': 'c', 'č': 'c', 'ď': 'd', 'đ': 'd',
    'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e', 'ē': 'e', 'ė': 'e', 'ę': 'e', 'ě': 'e',
    'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i', 'ī': 'i', 'į': 'i',
    'ñ': 'n', 'ń': 'n', 'ň': 'n',
    'ò': 'o', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o', 'ø': 'o', 'ō': 'o', 'ő': 'o',
    'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u', 'ū': 'u', 'ů': 'u', 'ű': 'u',
    'ý': 'y', 'ÿ': 'y', 'ž': 'z', 'ź': 'z', 'ż': 'z', 'š': 's', 'ś': 's', 'ř': 'r', 'ł': 'l',
    'ß': 'ss', 'æ': 'ae', 'œ': 'oe'
  };
  var tamanhoRotulo = 30, rotuloPadrao = 'registro', alfabeto = 'abcdefghijklmnopqrstuvwxyz0123456789';
  function semTracoNasPontas(s) { return s.replace(/^-+/, '').replace(/-+$/, ''); }
  function rotulo(termo) {
    var b = '';
    for (var c of String(termo).toLowerCase()) {
      var cp = c.codePointAt(0);
      if (semAcento[c] !== undefined) b += semAcento[c];
      else if ((cp >= 0x61 && cp <= 0x7a) || (cp >= 0x30 && cp <= 0x39)) b += c;
      else b += '-';
    }
    var s = semTracoNasPontas(b.replace(/-+/g, '-'));
    if (s.length > tamanhoRotulo) s = semTracoNasPontas(s.substring(0, tamanhoRotulo));
    return s.length ? s : rotuloPadrao;
  }
  function p2(v, n) { v = String(v); while (v.length < (n || 2)) v = '0' + v; return v; }
  function carimbo(d) {
    return p2(d.getFullYear(), 4) + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '_' +
      p2(d.getHours()) + 'h' + p2(d.getMinutes()) + 'm' + p2(d.getSeconds());
  }
  function sorteado(n) {
    var b = new Uint8Array(n);
    (raiz.crypto || require('crypto').webcrypto).getRandomValues(b);
    return b;
  }
  function sorteio() {
    var b = sorteado(4), s = '';
    for (var i = 0; i < 4; i++) s += alfabeto[b[i] % alfabeto.length];
    return s;
  }
  function chaveLegivel(termo, agora) { return carimbo(agora || new Date()) + '_' + rotulo(termo) + '_' + sorteio(); }

  // ── O aparelho (envio_firebase.dart) ────────────────────────────────────────
  var alfabetoId = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
  function novoAparelho() {
    var b = sorteado(12), s = '';
    for (var i = 0; i < 12; i++) s += alfabetoId[b[i] % 64];
    return 'aparelho_' + s;
  }
  function aparelho() {
    var id = null;
    try { id = raiz.localStorage.getItem('gaAparelho'); } catch (e) {}
    if (!id) {
      id = novoAparelho();
      try { raiz.localStorage.setItem('gaAparelho', id); } catch (e) {}
    }
    return id;
  }
  // "#1a2b3c4d" — como o app mostra quem postou (_idCurtoDoAparelho)
  function idCurto(ap) {
    var limpo = String(ap || '').replace('aparelho_', '').replace(/[^A-Za-z0-9]/g, '');
    limpo = limpo.length >= 8 ? limpo.substring(0, 8) : (limpo + '00000000').substring(0, 8);
    return '#' + limpo.toLowerCase();
  }

  // ── A moderação (moderacao.dart) ────────────────────────────────────────────
  var listas = { banidas: [], emojis: [], minusculo: [], canonicoPadrao: [], canonicoForma: [], abrev: [], nomes: [] };
  var re = null;
  function lerLista(txt) {
    return String(txt).split(/\r?\n/).map(function (l) { return l.trim(); })
      .filter(function (l) { return l && l.charAt(0) !== '#'; });
  }
  function carregarListas(t) { // t = { 'banidas.txt': '...', ... }
    listas.banidas = lerLista(t['banidas.txt'] || '');
    listas.emojis = lerLista(t['emojis_banidos.txt'] || '');
    listas.minusculo = lerLista(t['sempre_minusculo.txt'] || '');
    listas.abrev = lerLista(t['biblia_abreviacoes.txt'] || '');
    listas.nomes = lerLista(t['biblia_nomes.txt'] || '');
    listas.canonicoPadrao = []; listas.canonicoForma = [];
    lerLista(t['canonico.txt'] || '').forEach(function (l) {
      var i = l.indexOf('=>');
      if (i < 0) return;
      var p = l.substring(0, i).trim(), f = l.substring(i + 2).trim();
      if (!p || !f) return;
      listas.canonicoPadrao.push(p); listas.canonicoForma.push(f);
    });
    re = null;
  }
  function escapar(s) { return s.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&'); }
  function normalizar(s) {
    return s.toLowerCase().replace(/[áàãâä]/g, 'a').replace(/[éèêë]/g, 'e').replace(/[íìîï]/g, 'i')
      .replace(/[óòõôö]/g, 'o').replace(/[úùûü]/g, 'u').replace(/ç/g, 'c').replace(/ñ/g, 'n')
      .replace(/\s+/g, ' ').trim();
  }
  function flexivel(termo, global) {
    var sb = '\\b';
    for (var ch of termo.toLowerCase()) {
      switch (ch) {
        case 'a': case 'á': case 'à': case 'ã': case 'â': case 'ä': sb += '[aáàãâäAÁÀÃÂÄ]'; break;
        case 'e': case 'é': case 'è': case 'ê': case 'ë': sb += '[eéèêëEÉÈÊË]'; break;
        case 'i': case 'í': case 'ì': case 'î': case 'ï': sb += '[iíìîïIÍÌÎÏ]'; break;
        case 'o': case 'ó': case 'ò': case 'õ': case 'ô': case 'ö': sb += '[oóòõôöOÓÒÕÔÖ]'; break;
        case 'u': case 'ú': case 'ù': case 'û': case 'ü': sb += '[uúùûüUÚÙÛÜ]'; break;
        case 'c': case 'ç': sb += '[cçCÇ]'; break;
        case 'n': case 'ñ': sb += '[nñNÑ]'; break;
        case ' ': sb += '\\s+'; break;
        default: sb += escapar(ch);
      }
    }
    return new RegExp(sb + '\\b', global ? 'gi' : 'i');
  }
  function iniciar() {
    if (re) return re;
    re = { simples: [], compostas: [], originais: [], minusculo: [], canonico: [], nomes: [], ref: null };
    listas.banidas.forEach(function (termo) {
      re.originais.push(flexivel(termo, true));
      var t = normalizar(termo);
      if (t.indexOf(' ') >= 0) re.compostas.push(new RegExp('\\b' + t.split(/\s+/).map(escapar).join('\\s+') + '\\b', 'i'));
      else re.simples.push(new RegExp('\\b' + escapar(t) + '\\b', 'i'));
    });
    listas.minusculo.forEach(function (t) { re.minusculo.push(flexivel(t, true)); });
    listas.canonicoPadrao.forEach(function (t) { re.canonico.push(flexivel(t, true)); });
    listas.nomes.forEach(function (t) { re.nomes.push(flexivel(t, true)); });
    if (listas.abrev.length) {
      re.ref = new RegExp('(?<![\\w])(?:' + listas.abrev.map(escapar).join('|') + ')\\.?\\s*\\d+(?:\\s*[:.,]\\s*\\d+)?(?![\\w])', 'gi');
    }
    return re;
  }
  function antiBypass(s) {
    var r = s.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/@/g, 'a')
      .replace(/\$/g, 's').replace(/5/g, 's');
    for (var i = 0; i < 5; i++) {
      var antes = r;
      r = r.replace(/([a-z])[\.\-\_]([a-z])/g, '$1$2');
      if (r === antes) break;
    }
    return r.replace(/(?<![a-z])([a-z](?: [a-z])+)(?![a-z])/g, function (m) { return m.replace(/ /g, ''); });
  }
  function contemNorm(norm) {
    return re.compostas.some(function (r) { return r.test(norm); }) || re.simples.some(function (r) { return r.test(norm); });
  }
  var modsEmoji = /[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu;
  function semModif(s) { return s.replace(modsEmoji, ''); }
  function testa(r, t) { r.lastIndex = 0; var ok = r.test(t); r.lastIndex = 0; return ok; }
  function contemTermoBanido(texto) {
    iniciar();
    var t = semModif(texto);
    if (listas.emojis.some(function (e) { return t.indexOf(semModif(e)) >= 0; })) return true;
    if (re.ref && testa(re.ref, texto)) return true;
    if (re.nomes.some(function (r) { return testa(r, texto); })) return true;
    var norm = normalizar(texto);
    if (contemNorm(norm)) return true;
    var bypass = antiBypass(norm);
    if (bypass !== norm) return contemNorm(bypass);
    return false;
  }
  function aplicarAjustesDeTexto(texto) {
    iniciar();
    var r = texto;
    listas.minusculo.forEach(function (forma, i) { r = r.replace(re.minusculo[i], function () { return forma; }); });
    listas.canonicoForma.forEach(function (forma, i) { r = r.replace(re.canonico[i], function () { return forma; }); });
    return r;
  }
  var avisoDeModeracao = '⚠️ Reveja o texto digitado, evitando termos desrespeitosos.';

  // Carrega as listas do site (só no navegador).
  function carregarModeracao() {
    var nomes = ['banidas.txt', 'emojis_banidos.txt', 'sempre_minusculo.txt', 'canonico.txt', 'biblia_abreviacoes.txt', 'biblia_nomes.txt'];
    return Promise.all(nomes.map(function (n) {
      return fetch('/assets/moderacao/' + n).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; });
    })).then(function (txts) {
      var t = {};
      nomes.forEach(function (n, i) { t[n] = txts[i]; });
      carregarListas(t);
    });
  }

  // ── Para mostrar ────────────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function dataBr(ms) {
    if (!ms) return '';
    var d = new Date(ms);
    return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  }

  var api = {
    carimboDoServidor: carimboDoServidor, incremento: incremento, endereco: endereco,
    baixar: baixar, atualizarVarios: atualizarVarios, gravarNovo: gravarNovo,
    rotulo: rotulo, carimbo: carimbo, chaveLegivel: chaveLegivel,
    novoAparelho: novoAparelho, aparelho: aparelho, idCurto: idCurto,
    carregarListas: carregarListas, carregarModeracao: carregarModeracao,
    contemTermoBanido: contemTermoBanido, aplicarAjustesDeTexto: aplicarAjustesDeTexto, avisoDeModeracao: avisoDeModeracao,
    esc: esc, dataBr: dataBr
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.GaComunidade = api;
})(typeof window !== 'undefined' ? window : globalThis);
