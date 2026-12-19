// votacoes.js — as "Votações e Questionário" do site, iguais às do app (18/12/2026).
// A cópia de lib/modulos/comunidades/votacoes_page.dart, votacoes_dados.dart e lib/nucleo/votacoes_firebase.dart
// (projeto do app): as enquetes da planilha (/assets/votacoes_planilha.json, exportada por tool/site_comunidade.dart)
// e as abertas por alguém (comunidades/votacoes/enquetes), um voto por aparelho (votos/<enquete>/<aparelho> = "0,2"),
// até 2 respostas na de múltipla escolha, a porcentagem sobre a soma dos votos, o Censo do Grande Ateu
// (censo/<aparelho>/<pergunta>) e "Propor Votação / Enquete" (título 150, autor 40, de 2 a 5 opções de 50).
(function (raiz) {
  'use strict';
  var C = (typeof module !== 'undefined' && module.exports) ? require('./comunidade.js') : raiz.GaComunidade;
  var RAIZ = 'comunidades/votacoes';
  var SEPARADOR = ' | ';

  function chave(s) { return String(s).trim().replace(/[.#$\[\]\/]/g, '_'); }
  function pedidoDeVoto(enquete, ap, opcoes) {
    var m = {};
    m['votos/' + chave(enquete) + '/' + ap] = opcoes.slice().sort(function (a, b) { return a - b; }).join(',');
    return m;
  }
  function pedidoDoCenso(ap, respostas) {
    var r = {};
    Object.keys(respostas).forEach(function (k) { r[chave(k)] = respostas[k]; });
    var m = {}; m['censo/' + ap] = r; return m;
  }
  function mapa(v) {
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
    if (Array.isArray(v)) { var m = {}; v.forEach(function (x, i) { if (x != null) m[String(i)] = x; }); return m; }
    return {};
  }
  function opcoesDe(v) {
    var s = {};
    String(v == null ? '' : v).split(',').forEach(function (p) { var n = parseInt(p.trim(), 10); if (!isNaN(n) && /^\s*-?\d+\s*$/.test(p)) s[n] = true; });
    return Object.keys(s).map(Number);
  }
  // PainelVotacoes.ler
  function lerPainel(j, ap) {
    var raizM = mapa(j);
    var enquetes = [];
    var en = mapa(raizM.enquetes);
    Object.keys(en).forEach(function (id) {
      var c = mapa(en[id]);
      var opcoes = Array.isArray(c.opcoes) ? c.opcoes.map(String) : [];
      if (!String(c.titulo == null ? '' : c.titulo) || opcoes.length < 2) return;
      enquetes.push({ id: id, tag: String(c.tag == null ? '' : c.tag), titulo: String(c.titulo), opcoes: opcoes,
        multipla: c.multipla === true, autor: String(c.autor == null ? 'Anônimo' : c.autor),
        criado_em: typeof c.criado_em === 'number' ? Math.trunc(c.criado_em) : null });
    });
    enquetes.sort(function (a, b) { return (b.criado_em || 0) - (a.criado_em || 0); });
    var votos = {}, meus = {};
    var vv = mapa(raizM.votos);
    Object.keys(vv).forEach(function (e) {
      var conta = {};
      var porAp = mapa(vv[e]);
      Object.keys(porAp).forEach(function (a) {
        var ops = opcoesDe(porAp[a]);
        ops.forEach(function (o) { conta[o] = (conta[o] || 0) + 1; });
        if (a === ap) meus[e] = ops.sort(function (x, y) { return x - y; });
      });
      votos[e] = conta;
    });
    var censo = {}, respondentes = {};
    var porAparelho = mapa(raizM.censo);
    Object.keys(porAparelho).forEach(function (a) {
      var rs = mapa(porAparelho[a]);
      Object.keys(rs).forEach(function (k) {
        var porResposta = censo[k] || (censo[k] = {});
        respondentes[k] = (respondentes[k] || 0) + 1;
        String(rs[k]).split(SEPARADOR).forEach(function (parte) {
          var o = parte.trim();
          if (o) porResposta[o] = (porResposta[o] || 0) + 1;
        });
      });
    });
    return { enquetes: enquetes, votos: votos, meusVotos: meus, censo: censo, respondentes: respondentes,
      respostasDoCenso: Object.keys(porAparelho).length, meuCenso: mapa(porAparelho[ap]) };
  }

  var logica = { chave: chave, pedidoDeVoto: pedidoDeVoto, pedidoDoCenso: pedidoDoCenso, lerPainel: lerPainel };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logica; return; }

  // ── A tela ──────────────────────────────────────────────────────────────────
  var caixa = document.getElementById('votacoes-app');
  if (!caixa) return;
  var BANCO = caixa.getAttribute('data-banco');
  var ap = C.aparelho(), e = C.esc;
  var plan = { tags: [], enquetes: [], censo: [] };
  var estado = { painel: null, aba: 'votacoes', status: 'abertas', tag: '', sel: {}, propondo: false, opcoesNovas: 2, resultadoCenso: false, censo: {} };

  function botao(txt, attrs, ativo, primario) {
    var classe = ativo ? 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-sm' : 'rounded-full px-3 py-1 border border-borda text-sm';
    var estilo = primario ? 'cursor:pointer;background:#1A3A5C;color:#fff;border:none;' : 'cursor:pointer;background:transparent;color:inherit;';
    return '<button type="button" ' + (attrs || '') + ' class="' + classe + '" style="' + estilo + '">' + txt + '</button>';
  }
  function aviso(msg) {
    var a = document.getElementById('votacoes-aviso');
    if (!a) return;
    a.textContent = msg; a.hidden = !msg;
  }
  function corDaTag(t) {
    var x = plan.tags.filter(function (g) { return g.tag === t; })[0];
    return x && /^#?[0-9A-Fa-f]{6}$/.test(x.cor) ? (x.cor.charAt(0) === '#' ? x.cor : '#' + x.cor) : '#546E7A';
  }
  function rotuloDaTag(t) { var x = plan.tags.filter(function (g) { return g.tag === t; })[0]; return x ? (x.rotulo || x.tag) : t; }
  function dataDeMs(ms) { return ms ? C.dataBr(ms).split(' ')[0] : ''; }

  // As enquetes da tela: as da planilha (chave "planilha_<título>") e as abertas por alguém (a chave delas).
  function enquetes() {
    var p = estado.painel || { enquetes: [], votos: {}, meusVotos: {} };
    var lista = p.enquetes.map(function (r) {
      return { chave: r.id, tag: r.tag, titulo: r.titulo, opcoes: r.opcoes, multipla: r.multipla, autor: r.autor, data: dataDeMs(r.criado_em) };
    }).concat(plan.enquetes.map(function (x) {
      return { chave: 'planilha_' + chave(x.titulo), tag: x.tag, titulo: x.titulo, opcoes: x.opcoes, multipla: x.multipla, autor: x.autor, data: x.data };
    }));
    lista.forEach(function (q) {
      var conta = p.votos[chave(q.chave)] || {};
      q.votos = q.opcoes.map(function (_, i) { return conta[i] || 0; });
      q.minhas = p.meusVotos[chave(q.chave)] || null;
      q.total = q.votos.reduce(function (a, b) { return a + b; }, 0);
    });
    return lista;
  }

  function desenharEnquete(q) {
    var cor = corDaTag(q.tag), enc = !!q.minhas, sel = estado.sel[q.chave] || [];
    var h = '<article class="border border-borda rounded-lg p-5 mb-4" style="border-top:4px solid ' + cor + ';">';
    h += '<div class="flex flex-wrap items-center gap-2 mb-2"><span class="rounded-full px-2 py-0.5 text-xs font-bold" style="background:' + cor + ';color:#fff;">' + e(rotuloDaTag(q.tag)) + '</span>' +
      '<span class="text-xs text-texto-sec">' + (q.multipla ? 'Até 2 respostas' : '1 resposta') + '</span>' + (enc ? '<span class="text-xs font-bold text-acento">ENCERRADA</span>' : '') + '</div>';
    h += '<h2 class="font-serif text-lg font-bold text-texto mb-3">' + e(q.titulo) + '</h2>';
    q.opcoes.forEach(function (o, i) {
      if (enc) {
        var pct = q.total ? Math.round(q.votos[i] * 100 / q.total) : 0, minha = q.minhas.indexOf(i) >= 0;
        h += '<div class="mb-2"><div class="flex justify-between text-sm"><span>' + (minha ? '✔ ' : '') + e(o) + '</span><span class="text-texto-sec">' + pct + '% · ' + q.votos[i] + '</span></div>' +
          '<div style="height:8px;border-radius:4px;background:rgba(127,127,127,.2);overflow:hidden;"><div style="height:8px;width:' + pct + '%;background:' + cor + ';"></div></div></div>';
      } else {
        var marcada = sel.indexOf(i) >= 0;
        h += '<button type="button" data-acao="marcar" data-enquete="' + e(q.chave) + '" data-opcao="' + i + '" class="block w-full text-left border rounded-lg px-4 py-2 mb-2 text-sm" style="cursor:pointer;background:' + (marcada ? cor : 'transparent') + ';color:' + (marcada ? '#fff' : 'inherit') + ';border-color:' + (marcada ? cor : 'rgba(127,127,127,.35)') + ';">' + e(o) + '</button>';
      }
    });
    if (!enc) h += '<div class="mt-3">' + botao('Confirmar Voto', 'data-acao="votar" data-enquete="' + e(q.chave) + '"' + (sel.length ? '' : ' disabled'), false, true) + '</div>';
    h += '<p class="text-xs text-texto-sec mt-3">' + e(q.autor) + (q.data ? ' · ' + e(q.data) : '') + (enc ? ' · ' + q.total + ' votante' + (q.total !== 1 ? 's' : '') : '') + '</p>';
    return h + '</article>';
  }

  function desenharVotacoes() {
    var h = '<div class="flex flex-wrap gap-2 mb-3">' + botao('Abertas', 'data-status="abertas"', estado.status === 'abertas') + botao('Concluídas', 'data-status="concluidas"', estado.status === 'concluidas') +
      '<span style="flex:1"></span>' + botao('＋ Propor Votação / Enquete', 'data-acao="propor"', false, true) + '</div>';
    h += '<div class="flex flex-wrap gap-2 mb-6">' + botao('Todas', 'data-tag=""', estado.tag === '') +
      plan.tags.map(function (t) { return botao(e(t.rotulo || t.tag), 'data-tag="' + e(t.tag) + '"', estado.tag === t.tag); }).join('') + '</div>';
    if (estado.propondo) {
      h += '<form id="votacoes-nova" class="border border-borda rounded-lg p-5 mb-8"><p class="font-serif text-lg font-bold mb-3">Propor Votação / Enquete</p>' +
        '<label class="block text-sm mb-1">Tag</label><select name="tag" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto">' +
        plan.tags.map(function (t) { return '<option value="' + e(t.tag) + '">' + e(t.tag) + '</option>'; }).join('') + '</select>' +
        '<label class="block text-sm mb-1">Pergunta</label><input name="titulo" maxlength="150" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto"/>' +
        '<label class="block text-sm mb-1">Seu nome (opcional)</label><input name="autor" maxlength="40" placeholder="Anônimo" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto"/>';
      for (var i = 0; i < estado.opcoesNovas; i++) h += '<input name="opcao" maxlength="50" placeholder="Opção ' + (i + 1) + '" class="w-full border border-borda rounded p-2 mb-2 bg-fundo text-texto"/>';
      h += (estado.opcoesNovas < 5 ? botao('＋ Adicionar opção', 'data-acao="mais-opcao"') : '') +
        '<label class="flex items-center gap-2 text-sm my-3"><input type="checkbox" name="multipla"/> Até 2 respostas (múltipla escolha)</label>' +
        '<div class="flex gap-2">' + botao('Enviar Proposta', 'data-acao="enviar-proposta"', false, true) + botao('Cancelar', 'data-acao="cancelar"') + '</div></form>';
    }
    var lista = enquetes().filter(function (q) {
      return (estado.status === 'abertas' ? !q.minhas : !!q.minhas) && (!estado.tag || q.tag === estado.tag);
    });
    h += lista.length ? lista.map(desenharEnquete).join('') : '<p class="text-texto-sec">' + (estado.status === 'abertas' ? 'Você já votou em todas por aqui.' : 'Você ainda não votou em nenhuma por aqui.') + '</p>';
    return h;
  }

  function desenharCenso() {
    var p = estado.painel;
    var h = '<p class="text-xs font-bold text-acento uppercase tracking-widest mb-1">Censo do Grande Ateu</p>';
    if (estado.resultadoCenso && p) {
      h += '<p class="font-serif text-xl font-bold mb-1">Resultado do censo</p><p class="text-sm text-texto-sec mb-6">' + p.respostasDoCenso + ' ' + (p.respostasDoCenso === 1 ? 'pessoa respondeu' : 'pessoas responderam') + '</p>';
      plan.censo.forEach(function (q) {
        var k = chave(q.pergunta), conta = p.censo[k] || {}, total = p.respondentes[k] || 0;
        h += '<div class="mb-6"><p class="font-semibold text-texto mb-1">' + e(q.pergunta) + '</p>' +
          (q.maximo > 1 ? '<p class="text-xs text-texto-sec mb-2">Cada pessoa marca até ' + q.maximo + ': as porcentagens somam mais de 100%.</p>' : '');
        q.opcoes.forEach(function (o) {
          var n = conta[o] || 0, pct = total ? Math.round(n * 100 / total) : 0;
          h += '<div class="mb-1"><div class="flex justify-between text-sm"><span>' + e(o) + '</span><span class="text-texto-sec">' + pct + '% · ' + n + '</span></div>' +
            '<div style="height:6px;border-radius:3px;background:rgba(127,127,127,.2);overflow:hidden;"><div style="height:6px;width:' + pct + '%;background:#1A3A5C;"></div></div></div>';
        });
        h += '</div>';
      });
      return h + botao('← Voltar às perguntas', 'data-acao="perguntas"');
    }
    h += '<p class="font-serif text-xl font-bold mb-4">Responda e veja como pensa a comunidade</p>';
    plan.censo.forEach(function (q, qi) {
      var marcadas = estado.censo[q.pergunta] || [];
      h += '<div class="mb-5"><p class="font-semibold text-texto mb-2">' + e(q.pergunta) + '</p>' +
        (q.maximo > 1 ? '<p class="text-xs text-texto-sec mb-2">Marque até ' + q.maximo + ' · ' + marcadas.length + ' de ' + q.maximo + '</p>' : '') + '<div class="flex flex-wrap gap-2">';
      q.opcoes.forEach(function (o, oi) {
        h += botao(e(o), 'data-acao="censo" data-pergunta="' + qi + '" data-opcao="' + oi + '"', marcadas.indexOf(o) >= 0);
      });
      h += '</div></div>';
    });
    h += '<div class="flex flex-wrap gap-2">' + botao('Enviar respostas', 'data-acao="enviar-censo"', false, true) +
      (p ? botao('Ver resultado (' + p.respostasDoCenso + ' ' + (p.respostasDoCenso === 1 ? 'pessoa' : 'pessoas') + ')', 'data-acao="resultado"') : '') + '</div>';
    return h;
  }

  function desenhar() {
    var h = '<div class="flex gap-2 mb-6">' + botao('Votações', 'data-aba="votacoes"', estado.aba === 'votacoes') + botao('Censo do Grande Ateu', 'data-aba="censo"', estado.aba === 'censo') + '</div>' +
      '<p id="votacoes-aviso" class="border border-borda rounded-lg p-3 mb-4 text-sm" hidden></p>';
    h += estado.aba === 'votacoes' ? desenharVotacoes() : desenharCenso();
    caixa.innerHTML = h;
  }

  function carregar() {
    return C.baixar(BANCO, RAIZ).then(function (j) {
      estado.painel = lerPainel(j, ap);
      // as respostas que este navegador já deu ao censo voltam marcadas
      var meu = estado.painel.meuCenso || {};
      plan.censo.forEach(function (q) {
        var r = meu[chave(q.pergunta)];
        if (r != null && !estado.censo[q.pergunta]) estado.censo[q.pergunta] = String(r).split(SEPARADOR).map(function (s) { return s.trim(); }).filter(Boolean);
      });
      desenhar();
    }).catch(function () { desenhar(); aviso('Não consegui falar com o servidor. Tente de novo daqui a pouco.'); });
  }
  function gravar(pedido) {
    return C.atualizarVarios(BANCO, RAIZ, pedido).then(carregar).catch(function () { aviso('Não consegui gravar agora. Tente de novo.'); });
  }

  caixa.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b || b.disabled) return;
    var acao = b.getAttribute('data-acao');
    if (b.hasAttribute('data-aba')) { estado.aba = b.getAttribute('data-aba'); estado.resultadoCenso = false; desenhar(); return; }
    if (b.hasAttribute('data-status')) { estado.status = b.getAttribute('data-status'); desenhar(); return; }
    if (b.hasAttribute('data-tag')) { estado.tag = b.getAttribute('data-tag'); desenhar(); return; }
    if (acao === 'marcar') {
      var q = enquetes().filter(function (x) { return x.chave === b.getAttribute('data-enquete'); })[0];
      var i = Number(b.getAttribute('data-opcao')), sel = estado.sel[q.chave] || (estado.sel[q.chave] = []);
      var k = sel.indexOf(i);
      if (k >= 0) sel.splice(k, 1);
      else { if (!q.multipla) sel.length = 0; if (!q.multipla || sel.length < 2) sel.push(i); }
      desenhar(); return;
    }
    if (acao === 'votar') {
      var ch = b.getAttribute('data-enquete'), s = estado.sel[ch] || [];
      if (!s.length) return;
      delete estado.sel[ch];
      gravar(pedidoDeVoto(ch, ap, s)); return;
    }
    if (acao === 'propor') { estado.propondo = true; estado.opcoesNovas = 2; desenhar(); return; }
    if (acao === 'cancelar') { estado.propondo = false; desenhar(); return; }
    if (acao === 'mais-opcao') {
      var f0 = document.getElementById('votacoes-nova'), guardado = { tag: f0.tag.value, titulo: f0.titulo.value, autor: f0.autor.value,
        opcoes: Array.prototype.map.call(f0.querySelectorAll('[name=opcao]'), function (x) { return x.value; }), multipla: f0.multipla.checked };
      estado.opcoesNovas = Math.min(5, estado.opcoesNovas + 1); desenhar();
      var f1 = document.getElementById('votacoes-nova');
      f1.tag.value = guardado.tag; f1.titulo.value = guardado.titulo; f1.autor.value = guardado.autor; f1.multipla.checked = guardado.multipla;
      f1.querySelectorAll('[name=opcao]').forEach(function (x, n) { if (guardado.opcoes[n] != null) x.value = guardado.opcoes[n]; });
      return;
    }
    if (acao === 'enviar-proposta') {
      var f = document.getElementById('votacoes-nova');
      var titulo = f.titulo.value.trim(), autor = f.autor.value.trim();
      var ops = Array.prototype.map.call(f.querySelectorAll('[name=opcao]'), function (x) { return x.value.trim(); }).filter(Boolean);
      if (!titulo || ops.length < 2) { aviso('Escreva a pergunta e pelo menos 2 opções.'); return; }
      var textos = [titulo, autor].concat(ops);
      for (var t = 0; t < textos.length; t++) if (C.contemTermoBanido(textos[t])) { aviso(C.avisoDeModeracao); return; }
      b.disabled = true;
      C.gravarNovo(BANCO, RAIZ + '/enquetes', { tag: f.tag.value, titulo: C.aplicarAjustesDeTexto(titulo),
        opcoes: ops.map(C.aplicarAjustesDeTexto), multipla: f.multipla.checked, autor: autor ? C.aplicarAjustesDeTexto(autor) : 'Anônimo' }, titulo)
        .then(function () { estado.propondo = false; return carregar(); })
        .catch(function () { b.disabled = false; aviso('Não consegui enviar agora. Tente de novo.'); });
      return;
    }
    if (acao === 'censo') {
      var qq = plan.censo[Number(b.getAttribute('data-pergunta'))], o = qq.opcoes[Number(b.getAttribute('data-opcao'))];
      var m = estado.censo[qq.pergunta] || (estado.censo[qq.pergunta] = []);
      var j = m.indexOf(o);
      if (j >= 0) m.splice(j, 1);
      else if (qq.maximo <= 1) { m.length = 0; m.push(o); }
      else if (m.length < qq.maximo) m.push(o);
      desenhar(); return;
    }
    if (acao === 'enviar-censo') {
      var respostas = {};
      plan.censo.forEach(function (x) { var r = estado.censo[x.pergunta] || []; if (r.length) respostas[x.pergunta] = r.join(SEPARADOR); });
      if (!Object.keys(respostas).length) { aviso('Responda pelo menos uma pergunta.'); return; }
      gravar(pedidoDoCenso(ap, respostas)).then(function () { estado.resultadoCenso = true; desenhar(); });
      return;
    }
    if (acao === 'resultado') { estado.resultadoCenso = true; desenhar(); return; }
    if (acao === 'perguntas') { estado.resultadoCenso = false; desenhar(); }
  });

  caixa.innerHTML = '<p class="text-texto-sec">Carregando…</p>';
  Promise.all([
    fetch('/assets/votacoes_planilha.json').then(function (r) { return r.json(); }).then(function (x) { plan = x; }),
    C.carregarModeracao()
  ]).then(carregar).catch(function () { desenhar(); aviso('Não consegui abrir as votações.'); });
})(typeof window !== 'undefined' ? window : globalThis);
