// forum.js — o "Leia e Poste!" do site, igual ao do app (18/12/2026).
// A cópia de lib/modulos/comunidades/leia_e_poste_page.dart e lib/nucleo/forum_firebase.dart (projeto do app):
// os mesmos galhos (comunidades/forum/posts, comentarios, curtidas_posts, curtidas_comentarios), os mesmos
// pedidos (curtida e contador num PATCH só; o "+1" é do servidor), as mesmas 5 categorias, os mesmos limites
// (título 80, texto 515, comentário 515), a mesma moderação e o mesmo "#xxxxxxxx" de quem postou.
// Cada aparelho (aqui: cada navegador) só apaga o que é dele, como no app.
(function (raiz) {
  'use strict';
  var C = (typeof module !== 'undefined' && module.exports) ? require('./comunidade.js') : raiz.GaComunidade;

  var RAIZ = 'comunidades/forum';
  var CURTIDAS = 'curtidas_posts', CURTIDAS_ANTIGO = 'curtidas';
  var TAGS = ['TESTEMUNHOS', 'HOMENAGEM', 'MICROFÓRUM', 'DESABAFOS', 'MURAL'];
  var ORDENS = [['recentes', '+ Recentes'], ['comentadas', '+ Comentadas'], ['curtidas', '+ Curtidas']];

  // ── A leitura (ForumTeste.ler) ──────────────────────────────────────────────
  function filhos(v) {
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
    if (Array.isArray(v)) { var m = {}; v.forEach(function (x, i) { if (x != null) m[String(i)] = x; }); return m; }
    return {};
  }
  function inteiro(v) { if (typeof v === 'number') return Math.trunc(v); var n = parseInt(v, 10); return isNaN(n) ? null : n; }
  function lerForum(j) {
    j = j && typeof j === 'object' ? j : {};
    var posts = [];
    var brutos = filhos(j.posts);
    Object.keys(brutos).forEach(function (id) {
      var c = brutos[id] && typeof brutos[id] === 'object' ? brutos[id] : { valor: brutos[id] };
      posts.push({
        id: id, autor: String(c.autor == null ? '' : c.autor), titulo: String(c.titulo == null ? '' : c.titulo),
        texto: String(c.texto == null ? '' : c.texto), criado_em: inteiro(c.criado_em),
        curtidas: inteiro(c.curtidas) || 0, comentarios: inteiro(c.comentarios) || 0,
        tag: String(c.tag == null ? '' : c.tag), aparelho: String(c.aparelho == null ? '' : c.aparelho)
      });
    });
    var comentarios = {};
    var porPost = filhos(j.comentarios);
    Object.keys(porPost).forEach(function (p) {
      var lista = [];
      var cs = filhos(porPost[p]);
      Object.keys(cs).forEach(function (id) {
        var c = cs[id];
        if (!c || typeof c !== 'object') return;
        lista.push({ id: id, autor: String(c.autor == null ? '' : c.autor), texto: String(c.texto == null ? '' : c.texto),
          criado_em: typeof c.criado_em === 'number' ? Math.trunc(c.criado_em) : null, aparelho: String(c.aparelho == null ? '' : c.aparelho) });
      });
      lista.sort(function (a, b) { return (a.criado_em || 0) - (b.criado_em || 0); });
      comentarios[p] = lista;
    });
    var curtidas = {};
    [CURTIDAS_ANTIGO, CURTIDAS].forEach(function (no) {
      var pp = filhos(j[no]);
      Object.keys(pp).forEach(function (p) {
        var aps = filhos(pp[p]);
        var s = curtidas[p] || (curtidas[p] = {});
        Object.keys(aps).forEach(function (a) { if (aps[a] != null && aps[a] !== false) s[a] = true; });
      });
    });
    var deComentario = {};
    var cc = filhos(j.curtidas_comentarios);
    Object.keys(cc).forEach(function (p) {
      var porC = filhos(cc[p]);
      deComentario[p] = {};
      Object.keys(porC).forEach(function (c) {
        var aps = filhos(porC[c]);
        deComentario[p][c] = Object.keys(aps).filter(function (a) { return aps[a] != null && aps[a] !== false; });
      });
    });
    return { posts: posts, comentarios: comentarios, curtidas: curtidas, curtidasDeComentario: deComentario };
  }

  // ── Os pedidos (ForumFirebase) ──────────────────────────────────────────────
  function pedidoDeCurtida(post, ap, curtir) {
    var m = {};
    m[CURTIDAS + '/' + post + '/' + ap] = curtir ? true : null;
    if (!curtir) m[CURTIDAS_ANTIGO + '/' + post + '/' + ap] = null;
    m['posts/' + post + '/curtidas'] = C.incremento(curtir ? 1 : -1);
    return m;
  }
  function pedidoDeCurtidaDeComentario(post, com, ap, curtir) {
    var m = {}; m['curtidas_comentarios/' + post + '/' + com + '/' + ap] = curtir ? true : null; return m;
  }
  function pedidoDeApagarPost(post) {
    var m = {};
    m['posts/' + post] = null; m['comentarios/' + post] = null; m[CURTIDAS + '/' + post] = null;
    m[CURTIDAS_ANTIGO + '/' + post] = null; m['curtidas_comentarios/' + post] = null;
    return m;
  }
  function pedidoDeApagarComentario(post, id, descontar) {
    var m = {};
    m['comentarios/' + post + '/' + id] = null; m['curtidas_comentarios/' + post + '/' + id] = null;
    if (descontar !== false) m['posts/' + post + '/comentarios'] = C.incremento(-1);
    return m;
  }
  function pedidoDeComentario(post, id, autor, texto, ap) {
    var c = { autor: autor, texto: texto, criado_em: C.carimboDoServidor };
    if (ap) c.aparelho = ap;
    var m = {}; m['comentarios/' + post + '/' + id] = c; m['posts/' + post + '/comentarios'] = C.incremento(1);
    return m;
  }
  // Apagar um comentário desconta o contador? (descontarAoApagarComentario, com a leitura de agora)
  function descontarAoApagar(f, post, id) {
    var p = f.posts.filter(function (x) { return x.id === post; })[0];
    var existe = (f.comentarios[post] || []).some(function (c) { return c.id === id; });
    if (!existe) return null;
    if (!p) return false;
    return p.comentarios > 0;
  }

  function ordenar(posts, ordem, f) {
    var n = function (p) { return (f.comentarios[p.id] || []).length; };
    return posts.slice().sort(function (a, b) {
      var d = 0;
      if (ordem === 'comentadas') d = n(b) - n(a);
      else if (ordem === 'curtidas') d = b.curtidas - a.curtidas;
      return d || ((b.criado_em || 0) - (a.criado_em || 0));
    });
  }

  var logica = { lerForum: lerForum, pedidoDeCurtida: pedidoDeCurtida, pedidoDeCurtidaDeComentario: pedidoDeCurtidaDeComentario,
    pedidoDeApagarPost: pedidoDeApagarPost, pedidoDeApagarComentario: pedidoDeApagarComentario, pedidoDeComentario: pedidoDeComentario,
    descontarAoApagar: descontarAoApagar, ordenar: ordenar, TAGS: TAGS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logica; return; }

  // ── A tela ──────────────────────────────────────────────────────────────────
  var caixa = document.getElementById('forum-app');
  if (!caixa) return;
  var BANCO = caixa.getAttribute('data-banco');
  var ap = C.aparelho(), eu = C.idCurto(ap), e = C.esc;
  var estado = { f: null, tag: '', ordem: 'recentes', abertos: {}, escrevendo: false };
  try { estado.ordem = localStorage.getItem('forum_ordem') || 'recentes'; } catch (x) {}

  function botao(txt, attrs, classe) {
    var c = classe || 'rounded-full px-3 py-1 border border-borda text-sm';
    // o botão principal (azul do site, letra branca); os outros, sem fundo
    var estilo = c.indexOf('bg-acento') >= 0 ? 'cursor:pointer;background:#1A3A5C;color:#fff;border:none;' : 'cursor:pointer;background:transparent;color:inherit;';
    return '<button type="button" ' + (attrs || '') + ' class="' + c + '" style="' + estilo + '">' + txt + '</button>';
  }
  function aviso(msg) {
    var a = document.getElementById('forum-aviso');
    if (!a) return;
    a.textContent = msg; a.hidden = !msg;
    if (msg) setTimeout(function () { if (a.textContent === msg) { a.hidden = true; } }, 5000);
  }
  function carregar() {
    return C.baixar(BANCO, RAIZ).then(function (j) { estado.f = lerForum(j); desenhar(); })
      .catch(function () { caixa.querySelector('#forum-lista').innerHTML = '<p class="text-texto-sec">Não consegui falar com o servidor. Tente de novo daqui a pouco.</p>'; });
  }
  function gravar(pedido) {
    return C.atualizarVarios(BANCO, RAIZ, pedido).then(carregar).catch(function () { aviso('Não consegui gravar agora. Tente de novo.'); });
  }

  function desenharTopo() {
    var h = '<div class="flex flex-wrap gap-2 mb-3">';
    h += botao('Todos', 'data-tag=""', estado.tag === '' ? 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-sm' : null);
    TAGS.forEach(function (t) { h += botao(e(t), 'data-tag="' + e(t) + '"', estado.tag === t ? 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-sm' : null); });
    h += '</div><div class="flex flex-wrap items-center gap-2 mb-6">';
    ORDENS.forEach(function (o) { h += botao(o[1], 'data-ordem="' + o[0] + '"', estado.ordem === o[0] ? 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-sm' : null); });
    h += '<span style="flex:1"></span>' + botao('✏️ Postar', 'data-acao="escrever"', 'rounded-full px-4 py-1 bg-acento text-sm font-semibold') + '</div>';
    h += '<p id="forum-aviso" class="border border-borda rounded-lg p-3 mb-4 text-sm" hidden></p>';
    if (estado.escrevendo) {
      h += '<form id="forum-novo" class="border border-borda rounded-lg p-5 mb-8">' +
        '<p class="font-serif text-lg font-bold mb-3">Nova publicação</p>' +
        '<label class="block text-sm mb-1">Categoria</label><select name="tag" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto">' +
        TAGS.map(function (t) { return '<option>' + e(t) + '</option>'; }).join('') + '</select>' +
        '<label class="block text-sm mb-1">Título</label><input name="titulo" maxlength="80" required class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto"/>' +
        '<label class="block text-sm mb-1">Texto</label><textarea name="texto" maxlength="515" rows="5" required class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto"></textarea>' +
        '<p class="text-xs text-texto-sec mb-3">Você aparece como <b>' + e(eu) + '</b> (o código deste navegador).</p>' +
        '<div class="flex gap-2">' + botao('Publicar', 'data-acao="publicar"', 'rounded-full px-4 py-1 bg-acento text-sm font-semibold') +
        botao('Cancelar', 'data-acao="cancelar"') + '</div></form>';
    }
    return h;
  }
  function desenharPost(p) {
    var f = estado.f, curtido = !!(f.curtidas[p.id] && f.curtidas[p.id][ap]);
    var coms = f.comentarios[p.id] || [], aberto = !!estado.abertos[p.id];
    var h = '<article id="post-' + e(p.id) + '" class="border border-borda rounded-lg p-5 mb-4">';
    h += '<p class="text-xs font-bold text-acento uppercase tracking-widest mb-1">' + e(TAGS.indexOf(p.tag) >= 0 ? p.tag : 'MURAL') + '</p>';
    h += '<h2 class="font-serif text-xl font-bold text-texto">' + e(p.titulo) + '</h2>';
    h += '<p class="text-xs text-texto-sec mb-3">' + e(p.autor) + ' · ' + e(C.dataBr(p.criado_em)) + '</p>';
    h += '<p class="text-base text-texto leading-relaxed" style="white-space:pre-wrap;">' + e(p.texto) + '</p>';
    h += '<div class="flex flex-wrap items-center gap-2 mt-4">';
    h += botao((curtido ? '❤️ ' : '🤍 ') + p.curtidas, 'data-acao="curtir" data-post="' + e(p.id) + '"');
    h += botao('💬 ' + coms.length, 'data-acao="abrir" data-post="' + e(p.id) + '"');
    h += botao('🔗 Compartilhar', 'data-acao="compartilhar" data-post="' + e(p.id) + '"');
    if (p.aparelho && p.aparelho === ap) h += botao('🗑️ Apagar', 'data-acao="apagar" data-post="' + e(p.id) + '"');
    h += '</div>';
    if (aberto) {
      h += '<div class="mt-4 pt-4 border-t border-borda">';
      if (!coms.length) h += '<p class="text-sm text-texto-sec mb-3">Sem comentários ainda.</p>';
      coms.forEach(function (c) {
        var quem = ((f.curtidasDeComentario[p.id] || {})[c.id] || []);
        h += '<div class="mb-3"><p class="text-xs text-texto-sec">' + e(c.autor) + ' · ' + e(C.dataBr(c.criado_em)) + '</p>' +
          '<p class="text-sm text-texto" style="white-space:pre-wrap;">' + e(c.texto) + '</p><div class="flex gap-2 mt-1">' +
          botao((quem.indexOf(ap) >= 0 ? '❤️ ' : '🤍 ') + quem.length, 'data-acao="curtir-comentario" data-post="' + e(p.id) + '" data-comentario="' + e(c.id) + '"', 'text-xs') +
          (c.aparelho && c.aparelho === ap ? botao('🗑️', 'data-acao="apagar-comentario" data-post="' + e(p.id) + '" data-comentario="' + e(c.id) + '"', 'text-xs') : '') +
          '</div></div>';
      });
      h += '<form data-comentar="' + e(p.id) + '" class="flex gap-2 mt-2"><input name="texto" maxlength="515" placeholder="Escreva um comentário..." class="flex-1 border border-borda rounded p-2 bg-fundo text-texto"/>' +
        botao('Enviar', 'data-acao="comentar" data-post="' + e(p.id) + '"', 'rounded-full px-3 py-1 bg-acento text-sm font-semibold') + '</form>';
      h += '</div>';
    }
    return h + '</article>';
  }
  function desenhar() {
    caixa.querySelector('#forum-topo').innerHTML = desenharTopo();
    var f = estado.f;
    if (!f) return;
    var posts = f.posts.filter(function (p) { return !estado.tag || (TAGS.indexOf(p.tag) >= 0 ? p.tag : 'MURAL') === estado.tag; });
    posts = ordenar(posts, estado.ordem, f);
    caixa.querySelector('#forum-lista').innerHTML = posts.length ? posts.map(desenharPost).join('') : '<p class="text-texto-sec">Nenhuma publicação aqui ainda.</p>';
  }

  function moderar(textos) {
    for (var i = 0; i < textos.length; i++) if (C.contemTermoBanido(textos[i])) { aviso(C.avisoDeModeracao); return false; }
    return true;
  }
  caixa.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    var post = b.getAttribute('data-post'), com = b.getAttribute('data-comentario'), acao = b.getAttribute('data-acao');
    if (b.hasAttribute('data-tag')) { estado.tag = b.getAttribute('data-tag'); desenhar(); return; }
    if (b.hasAttribute('data-ordem')) { estado.ordem = b.getAttribute('data-ordem'); try { localStorage.setItem('forum_ordem', estado.ordem); } catch (x) {} desenhar(); return; }
    if (acao === 'escrever') { estado.escrevendo = true; desenhar(); return; }
    if (acao === 'cancelar') { estado.escrevendo = false; desenhar(); return; }
    if (acao === 'publicar') {
      var fm = document.getElementById('forum-novo');
      var titulo = fm.titulo.value.trim(), texto = fm.texto.value.trim(), tag = fm.tag.value;
      if (!titulo || !texto) { aviso('Escreva o título e o texto.'); return; }
      if (!moderar([titulo, texto])) return;
      b.disabled = true;
      C.gravarNovo(BANCO, RAIZ + '/posts', { autor: eu, titulo: C.aplicarAjustesDeTexto(titulo), texto: C.aplicarAjustesDeTexto(texto),
        curtidas: 0, comentarios: 0, tag: tag, aparelho: ap }, titulo)
        .then(function () { estado.escrevendo = false; return carregar(); })
        .catch(function () { b.disabled = false; aviso('Não consegui publicar agora. Tente de novo.'); });
      return;
    }
    if (acao === 'curtir') {
      var ja = !!(estado.f.curtidas[post] && estado.f.curtidas[post][ap]);
      gravar(pedidoDeCurtida(post, ap, !ja)); return;
    }
    if (acao === 'curtir-comentario') {
      var quem = ((estado.f.curtidasDeComentario[post] || {})[com] || []);
      gravar(pedidoDeCurtidaDeComentario(post, com, ap, quem.indexOf(ap) < 0)); return;
    }
    if (acao === 'abrir') { estado.abertos[post] = !estado.abertos[post]; desenhar(); return; }
    if (acao === 'compartilhar') {
      var link = location.origin + location.pathname + '#post-' + post;
      if (navigator.share) { navigator.share({ title: 'Leia e Poste!', url: link }).catch(function () {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(link).then(function () { aviso('Link copiado.'); }, function () { aviso(link); }); }
      else aviso(link);
      return;
    }
    if (acao === 'apagar') { if (window.confirm && !window.confirm('Apagar esta publicação?')) return; gravar(pedidoDeApagarPost(post)); return; }
    if (acao === 'apagar-comentario') {
      if (window.confirm && !window.confirm('Apagar este comentário?')) return;
      C.baixar(BANCO, RAIZ).then(function (j) {
        var d = descontarAoApagar(lerForum(j), post, com);
        if (d === null) return carregar();
        return gravar(pedidoDeApagarComentario(post, com, d));
      }).catch(function () { aviso('Não consegui apagar agora. Tente de novo.'); });
      return;
    }
    if (acao === 'comentar') {
      var form = b.closest('form'), t = form.texto.value.trim();
      if (!t || !moderar([t])) return;
      b.disabled = true;
      gravar(pedidoDeComentario(post, C.chaveLegivel('comentario'), eu, C.aplicarAjustesDeTexto(t), ap)).then(function () { estado.abertos[post] = true; desenhar(); });
    }
  });
  caixa.addEventListener('submit', function (ev) { ev.preventDefault(); });

  caixa.innerHTML = '<div id="forum-topo"></div><div id="forum-lista"><p class="text-texto-sec">Carregando…</p></div>';
  desenhar();
  C.carregarModeracao().then(carregar);
})(typeof window !== 'undefined' ? window : globalThis);
