// classificados.js — os Classificados do site, iguais aos do app (19/12/2026).
// A cópia de lib/modulos/comunidades/classificados_page.dart, classificados_mapa.dart e lib/nucleo/
// classificados_service.dart + colecao_sincronizada.dart (projeto do app): o mesmo galho
// (comunidades/classificados/anuncios/<id>), o mesmo registro (tipo, titulo, descricao, categoria, contato, cidade,
// ativo, lat/lon só quando marcado, aparelho, criado_em e o atualizado_em carimbado pelo servidor), a mesma chave (a
// chave legível com o título, nascida aqui), as mesmas 15 categorias fixas, os mesmos limites, a mesma moderação,
// a mesma busca sem acento, as três vistas (cards, mapa de ruas — a de abertura — e satélite) e a lista dos 5.570
// municípios para escolher a cidade. Todo mundo vê os anúncios de todo mundo; só o aparelho que criou (aqui: este
// navegador) edita, pausa ou apaga.
(function (raiz) {
  'use strict';
  var noNode = typeof module !== 'undefined' && module.exports;
  var C = noNode ? require('./comunidade.js') : raiz.GaComunidade;
  var M = noNode ? require('./mapa_ga.js') : raiz.GaMapa;

  var TABELA = 'comunidades/classificados/anuncios';

  // ── A leitura (Anuncio.doServidor) ──────────────────────────────────────────
  function coordenada(v, limite) {
    if (typeof v !== 'number' || !isFinite(v) || Math.abs(v) > limite) return null;
    return v;
  }
  function lerAnuncios(j) {
    var out = [];
    if (!j || typeof j !== 'object') return out;
    var brutos = j;
    if (Array.isArray(j)) { brutos = {}; j.forEach(function (x, i) { if (x != null) brutos[String(i)] = x; }); }
    Object.keys(brutos).forEach(function (id) {
      var c = brutos[id];
      if (!id || !c || typeof c !== 'object') return;
      if (String(c.titulo == null ? '' : c.titulo).trim() === '') return;
      out.push({
        id: id,
        tipo: c.tipo === 'preciso' ? 'preciso' : 'ofereco',
        titulo: String(c.titulo),
        descricao: String(c.descricao == null ? '' : c.descricao),
        categoria: String(c.categoria == null ? 'Outros' : c.categoria),
        contato: String(c.contato == null ? '' : c.contato),
        cidade: String(c.cidade == null ? '' : c.cidade),
        criadoEm: typeof c.criado_em === 'number' ? Math.trunc(c.criado_em) : 0,
        ativo: c.ativo !== false,
        lat: coordenada(c.lat, 90), lon: coordenada(c.lon, 180),
        aparelho: String(c.aparelho == null ? '' : c.aparelho)
      });
    });
    // mais recente primeiro: é o que se espera de classificado
    return out.sort(function (a, b) { return b.criadoEm - a.criadoEm; });
  }

  // ── A gravação (Anuncio.paraServidor + ColecaoSincronizada.paraEnvio) ───────
  function corpoDoAnuncio(a) {
    var c = { tipo: a.tipo, titulo: a.titulo, descricao: a.descricao, categoria: a.categoria, contato: a.contato,
      cidade: a.cidade, ativo: a.ativo };
    if (a.lat != null) c.lat = a.lat;
    if (a.lon != null) c.lon = a.lon;
    if (a.aparelho) c.aparelho = a.aparelho;
    c.criado_em = a.criadoEm;
    c.atualizado_em = C.carimboDoServidor;
    return c;
  }
  function pedidoDeGravar(banco, a) { return { metodo: 'PUT', url: C.endereco(banco, TABELA + '/' + a.id), corpo: corpoDoAnuncio(a) }; }
  function pedidoDeApagar(banco, id) { return { metodo: 'DELETE', url: C.endereco(banco, TABELA + '/' + id) }; }
  function mandar(pd) {
    var op = { method: pd.metodo, headers: { 'Content-Type': 'application/json' } };
    if (pd.corpo !== undefined) op.body = JSON.stringify(pd.corpo);
    return fetch(pd.url, op).then(function (r) { if (!r.ok) throw new Error('servidor ' + r.status); });
  }

  // ── A busca (ClassificadosService.normalizar e o filtro da tela) ────────────
  var DE = 'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ', PARA = 'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC';
  function normalizar(s) {
    var b = '';
    for (var i = 0; i < s.length; i++) { var k = DE.indexOf(s[i]); b += k >= 0 ? PARA[k] : s[i]; }
    return b.toLowerCase();
  }
  function filtrar(todos, f) {
    var b = normalizar(String(f.busca || '').trim());
    return todos.filter(function (a) {
      if (!f.pausados && !a.ativo) return false;
      if (f.tipo && a.tipo !== f.tipo) return false;
      if (f.categoria && a.categoria !== f.categoria) return false;
      if (!b) return true;
      return normalizar(a.titulo + ' ' + a.descricao + ' ' + a.categoria + ' ' + a.cidade).indexOf(b) >= 0;
    });
  }
  // no mapa só o que está ativo e tem lugar (ClassificadosMapa.comLugar)
  function comLugar(todos) { return todos.filter(function (a) { return a.lat != null && a.lon != null && a.ativo; }); }

  // ── As cidades (mapa_ibge.dart: somenteNomes, semAcento, procurar) ───────────
  var COM = 'àáâãäçèéêëìíîïñòóôõöùúûüýÀÁÂÃÄÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝ', SEM = 'aaaaaceeeeiiiinooooouuuuyAAAAACEEEEIIIINOOOOOUUUUY';
  function semAcento(s) {
    var b = '';
    for (var i = 0; i < s.length; i++) { var k = COM.indexOf(s[i]); b += k >= 0 ? SEM[k] : s[i]; }
    return b.toLowerCase();
  }
  function lerMunicipios(txt) {
    var l = [];
    String(txt).split(/\r?\n/).forEach(function (linha) {
      var p = linha.split('\t');
      if (p.length >= 3 && p[2].trim()) l.push({ codigo: parseInt(p[0], 10), uf: p[1].trim(), nome: p[2].trim() });
    });
    // ordena SEM acento: com acento, "Água Boa" cairia depois de "Zabelê"
    return l.sort(function (a, b) {
      var x = semAcento(a.nome), y = semAcento(b.nome);
      return x < y ? -1 : x > y ? 1 : (a.uf < b.uf ? -1 : a.uf > b.uf ? 1 : 0);
    });
  }
  // "anapolis go" ou "anapolis/go": o último pedaço pode ser a UF; o que COMEÇA com a busca vem primeiro
  function procurarCidade(todos, busca, teto) {
    teto = teto || 60;
    var q = semAcento(String(busca).trim());
    if (!q) return todos.slice(0, teto);
    var pedacos = q.split(/[\s/,]+/).filter(function (p) { return p; });
    var uf = null, nome = q;
    if (pedacos.length > 1 && pedacos[pedacos.length - 1].length === 2) { uf = pedacos[pedacos.length - 1]; nome = pedacos.slice(0, -1).join(' '); }
    var comeca = [], contem = [];
    for (var i = 0; i < todos.length; i++) {
      var m = todos[i];
      if (uf !== null && m.uf.toLowerCase() !== uf) continue;
      var n = semAcento(m.nome);
      if (n.indexOf(nome) === 0) comeca.push(m); else if (n.indexOf(nome) >= 0) contem.push(m);
      if (comeca.length >= teto) break;
    }
    return comeca.concat(contem).slice(0, teto);
  }
  function rotuloCidade(m) { return m.nome + '/' + m.uf; }

  // ── O que o formulário confere (na ordem do app) ─────────────────────────────
  function erroDoAnuncio(r) {
    var t = String(r.titulo || '').trim();
    if (C.contemTermoBanido(t + '\n' + (r.descricao || '') + '\n' + (r.contato || '') + '\n' + (r.cidade || ''))) {
      return 'O anúncio tem palavra ou referência que o app não publica. Reescreva e tente de novo.';
    }
    if (t.length < 3) return 'O título precisa dizer o que é — pelo menos 3 letras.';
    if (!String(r.contato || '').trim()) return 'Sem contato, ninguém consegue responder ao anúncio.';
    return '';
  }
  // O anúncio que o formulário devolve (o _salvar do app)
  function anuncioDoRascunho(r, existente, ap) {
    var t = String(r.titulo).trim();
    return {
      id: existente ? existente.id : C.chaveLegivel(t), tipo: r.tipo, titulo: t, descricao: String(r.descricao || '').trim(),
      categoria: r.categoria, contato: String(r.contato || '').trim(), cidade: String(r.cidade || '').trim(),
      criadoEm: existente ? existente.criadoEm : Date.now(), ativo: existente ? existente.ativo : true,
      lat: r.lat == null ? null : r.lat, lon: r.lon == null ? null : r.lon,
      aparelho: existente && existente.aparelho ? existente.aparelho : ap
    };
  }

  var logica = { lerAnuncios: lerAnuncios, corpoDoAnuncio: corpoDoAnuncio, pedidoDeGravar: pedidoDeGravar, pedidoDeApagar: pedidoDeApagar,
    normalizar: normalizar, filtrar: filtrar, comLugar: comLugar, semAcento: semAcento, lerMunicipios: lerMunicipios,
    procurarCidade: procurarCidade, rotuloCidade: rotuloCidade, erroDoAnuncio: erroDoAnuncio, anuncioDoRascunho: anuncioDoRascunho, TABELA: TABELA };
  if (noNode) { module.exports = logica; return; }

  // ── A tela ──────────────────────────────────────────────────────────────────
  var caixa = document.getElementById('classificados-app');
  var cfgEl = document.getElementById('classificados-config');
  if (!caixa || !cfgEl || !raiz.L) { if (caixa) caixa.innerHTML = '<p class="text-texto-sec">Não consegui abrir os Classificados.</p>'; return; }
  var CFG = JSON.parse(cfgEl.textContent);
  var BANCO = caixa.getAttribute('data-banco');
  var ap = C.aparelho(), e = C.esc;
  var TIPO = {}; CFG.tipos.forEach(function (t) { TIPO[t.id] = t; });
  var VISTAS = [['cards', 'Cards'], ['ruas', 'Mapa de ruas'], ['satelite', 'Satélite']];
  var estado = { todos: [], carregou: false, busca: '', tipo: null, categoria: null, pausados: false, vista: 'ruas',
    eu: null, tetoFoto: null };
  var municipios = null;

  function botao(txt, attrs, classe, extra) {
    var c = classe || 'rounded-full px-3 py-1 border border-borda text-sm';
    var estilo = c.indexOf('bg-acento') >= 0 ? 'cursor:pointer;background:#1A3A5C;color:#fff;border:none;' : 'cursor:pointer;background:transparent;color:inherit;';
    return '<button type="button" ' + (attrs || '') + ' class="' + c + '" style="' + estilo + (extra || '') + '">' + txt + '</button>';
  }
  var marcado = 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-sm';
  function meu(a) { return !!ap && a.aparelho === ap; }

  caixa.innerHTML =
    '<div id="cl-barra" class="flex flex-wrap items-center gap-2 mb-3"></div>' +
    '<div id="cl-chips" class="flex gap-2 mb-3" style="overflow-x:auto;white-space:nowrap;padding-bottom:4px"></div>' +
    '<p id="cl-aviso" class="border border-borda rounded-lg p-3 mb-3 text-sm" hidden></p>' +
    '<div id="cl-vista-mapa" hidden><div id="cl-mapa" class="ga-mapa border border-borda rounded-lg" style="height:65vh;min-height:360px;"></div>' +
    '<p id="cl-de-fora" class="text-xs text-texto-sec mt-2" hidden></p></div>' +
    '<div id="cl-lista"></div>' +
    '<div id="cl-folha" style="position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;">' +
    '<div id="cl-folha-miolo" class="bg-fundo text-texto" role="dialog" aria-modal="true" style="width:100%;max-width:38rem;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0;padding:18px 18px 22px;"></div></div>';
  var folha = document.getElementById('cl-folha'), miolo = document.getElementById('cl-folha-miolo');
  var mapaDoLugar = null, subVista = false;
  function abrirFolha(html) { miolo.innerHTML = html; folha.style.display = 'flex'; }
  function fecharFolha() {
    if (mapaDoLugar) { mapaDoLugar.mapa.remove(); mapaDoLugar = null; }
    folha.style.display = 'none'; miolo.innerHTML = ''; rascunho = null; subVista = false;
  }
  // na escolha da cidade e na do lugar, fechar VOLTA ao formulário (lá eram folhas por cima dele): o rascunho não se perde
  function fecharOuVoltar() { if (subVista && rascunho) voltarAoFormulario(); else fecharFolha(); }
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && folha.style.display !== 'none') fecharOuVoltar(); });

  function aviso(msg) {
    var a = document.getElementById('cl-aviso');
    a.textContent = msg; a.hidden = !msg;
    if (msg) setTimeout(function () { if (a.textContent === msg) a.hidden = true; }, 5000);
  }

  // ── a barra e os filtros ─────────────────────────────────────────────────────
  function desenharBarra() {
    var h = '<input id="cl-busca" type="search" placeholder="Buscar por serviço, cidade…" value="' + e(estado.busca) + '" ' +
      'class="border border-borda rounded p-2 bg-fundo text-texto text-sm" style="flex:1;min-width:12rem"/>' +
      '<label class="text-sm" style="display:flex;align-items:center;gap:6px;">Ver <select id="cl-vista" class="border border-borda rounded p-1 bg-fundo text-texto text-sm" title="Como ver">' +
      VISTAS.map(function (v) { return '<option value="' + v[0] + '"' + (estado.vista === v[0] ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('') + '</select></label>';
    if (estado.vista !== 'cards') h += botao('◎', 'data-acao="centralizar" title="Centralizar onde eu estou"');
    h += botao(estado.pausados ? '🙈 Ocultar pausados' : '👁 Mostrar pausados', 'data-acao="pausados"');
    h += botao('+ Anunciar', 'data-acao="anunciar"', 'rounded-full px-4 py-1 bg-acento text-sm font-semibold');
    document.getElementById('cl-barra').innerHTML = h;
  }
  function desenharChips() {
    var chip = function (txt, ativo, attrs) { return botao(e(txt), attrs, ativo ? marcado : null, 'flex:none;'); };
    var h = chip('Tudo', !estado.tipo && !estado.categoria, 'data-tudo="1"');
    CFG.tipos.forEach(function (t) { h += chip(t.rotulo, estado.tipo === t.id, 'data-tipo="' + e(t.id) + '"'); });
    CFG.categorias.forEach(function (c) { h += chip(c, estado.categoria === c, 'data-categoria="' + e(c) + '"'); });
    document.getElementById('cl-chips').innerHTML = h;
  }
  function visiveis() { return filtrar(estado.todos, estado); }

  // ── os cards ────────────────────────────────────────────────────────────────
  function cartao(a) {
    var ofereco = a.tipo === 'ofereco', cor = ofereco ? '#009688' : '#FF5722'; // Colors.teal × Colors.deepOrange do app
    var h = '<article class="border border-borda rounded-lg p-4 mb-3" style="opacity:' + (a.ativo ? '1' : '.55') + '">' +
      '<div class="flex items-center gap-2 mb-2"><span class="text-xs font-bold" style="color:' + cor + ';background:' + cor + '1F;border-radius:6px;padding:3px 8px;">' +
      e(TIPO[a.tipo].rotulo) + '</span><span class="text-xs text-texto-sec" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + e(a.categoria) + '</span>' +
      (a.ativo ? '' : '<span class="text-xs text-texto-sec" style="font-style:italic">pausado</span>') + '</div>' +
      '<h2 class="font-serif text-lg font-bold text-texto">' + e(a.titulo) + '</h2>' +
      (a.descricao ? '<p class="text-sm text-texto mt-1" style="white-space:pre-wrap">' + e(a.descricao) + '</p>' : '') +
      '<div class="flex flex-wrap items-center gap-3 mt-3 text-xs text-texto-sec">' +
      (a.cidade ? '<span>📍 ' + e(a.cidade) + '</span>' : '') +
      (a.contato ? '<span style="user-select:all">💬 ' + e(a.contato) + '</span>' : '') +
      '<span style="flex:1"></span>';
    if (meu(a)) {
      h += botao(a.ativo ? '⏸ Pausar' : '▶ Reativar', 'data-pausar="' + e(a.id) + '"', 'text-xs px-1') +
        botao('✏️ Editar', 'data-editar="' + e(a.id) + '"', 'text-xs px-1') +
        botao('🗑️ Apagar', 'data-apagar="' + e(a.id) + '"', 'text-xs px-1');
    }
    return h + '</div></article>';
  }
  function desenharLista() {
    var lista = visiveis();
    var el = document.getElementById('cl-lista');
    if (estado.vista !== 'cards') { el.innerHTML = ''; return; }
    if (!estado.carregou) { el.innerHTML = '<p class="text-texto-sec">Carregando…</p>'; return; }
    el.innerHTML = lista.length ? lista.map(cartao).join('') : '<p class="text-texto-sec" style="text-align:center;padding:32px 0">' +
      (estado.todos.length ? 'Nenhum anúncio com esse filtro.' : 'Nenhum anúncio ainda.<br>Toque em "Anunciar" para criar o primeiro.') + '</p>';
  }

  // ── o mapa da lista ─────────────────────────────────────────────────────────
  var mapa = null, vistaDoMapa = '';
  function provedorDa(vista, teto) {
    var f = vista === 'satelite' ? CFG.satelite : CFG.ruas;
    return { nome: f.nome, url: f.url, max: 19, maxNativo: vista === 'satelite' ? teto : 19, cred: f.cred };
  }
  function tetoDoSatelite(lat, lon) {
    if (estado.tetoFoto) return Promise.resolve(estado.tetoFoto);
    return M.zoomMaximoDaFoto(CFG.satelite.url, lat, lon).then(function (z) { estado.tetoFoto = z; return z; });
  }
  function servidoresDo(m, vista, posicao) {
    if (!CFG[vista === 'satelite' ? 'satelite' : 'ruas'].url) { m.usarProvedores([]); return Promise.resolve(); }
    if (vista !== 'satelite') { m.usarProvedores([provedorDa(vista, 19)]); m.usarSobreposicoes([]); return Promise.resolve(); }
    return tetoDoSatelite(posicao[0], posicao[1]).then(function (z) {
      m.usarProvedores([provedorDa(vista, z)]);
      m.usarSobreposicoes(CFG.rotulos.map(function (u) { return { url: u, max: z }; }));
    });
  }
  function desenharMapa() {
    var caixaMapa = document.getElementById('cl-vista-mapa');
    if (estado.vista === 'cards') { caixaMapa.hidden = true; return; }
    caixaMapa.hidden = false;
    if (!mapa) mapa = M.criar(document.getElementById('cl-mapa'), {});
    mapa.mapa.invalidateSize();
    var pronto = Promise.resolve();
    if (vistaDoMapa !== estado.vista) {
      vistaDoMapa = estado.vista;
      pronto = servidoresDo(mapa, estado.vista, estado.eu ? [estado.eu.lat, estado.eu.lon] : [-15.78, -47.93]);
    }
    pronto.then(function () {
      var lista = visiveis(), noMapa = comLugar(lista), deFora = lista.length - noMapa.length;
      mapa.limparPessoas();
      noMapa.forEach(function (a) { mapa.porPessoa(a.lat, a.lon, a.titulo, CFG.raio, a.tipo === 'ofereco' ? CFG.corOfereco : CFG.corPreciso); });
      if (noMapa.length && !estado.eu) mapa.enquadrarPessoas();
      var p = document.getElementById('cl-de-fora');
      p.hidden = deFora <= 0;
      p.textContent = deFora === 1
        ? '1 anúncio não aparece aqui: ninguém marcou o lugar dele. Abra o anúncio e toque em "Marcar no mapa".'
        : deFora + ' anúncios não aparecem aqui: não têm lugar marcado. Abra cada um e toque em "Marcar no mapa".';
    });
  }
  function desenhar() { desenharBarra(); desenharChips(); desenharLista(); desenharMapa(); }
  function desenharResultados() { desenharChips(); desenharLista(); desenharMapa(); }

  function carregar() {
    return C.baixar(BANCO, TABELA).then(function (j) {
      estado.todos = lerAnuncios(j); estado.carregou = true; desenharResultados();
    }).catch(function () {
      estado.carregou = true; desenharResultados();
      aviso('Não consegui falar com o servidor. Os anúncios aparecem quando a conexão voltar — tente de novo daqui a pouco.');
    });
  }
  function porId(id) { return estado.todos.filter(function (a) { return a.id === id; })[0]; }

  // ── onde você está (só quando a pessoa pede) ───────────────────────────────
  function centralizar() {
    if (!navigator.geolocation) { aviso('Este navegador não informa a posição.'); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      estado.eu = { lat: pos.coords.latitude, lon: pos.coords.longitude, prec: pos.coords.accuracy };
      if (mapa) mapa.irPara(estado.eu.lat, estado.eu.lon, estado.eu.prec, CFG.zoomDeAbertura);
    }, function () {
      aviso('Não consegui a sua posição: o navegador não deu a permissão, ou o aparelho não tem como saber agora.');
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }

  // ── pausar e apagar ─────────────────────────────────────────────────────────
  function gravar(a, msgErro) {
    var i = estado.todos.map(function (x) { return x.id; }).indexOf(a.id);
    if (i >= 0) estado.todos[i] = a; else estado.todos.unshift(a);
    desenharResultados();
    return mandar(pedidoDeGravar(BANCO, a)).then(carregar, function () { aviso(msgErro || 'Não consegui gravar agora. Tente de novo daqui a pouco.'); carregar(); });
  }
  function alternarAtivo(a) {
    if (!meu(a)) return;
    var b = {}; for (var k in a) b[k] = a[k];
    b.ativo = !a.ativo;
    gravar(b);
  }
  function apagar(a) {
    if (!meu(a)) return;
    if (raiz.confirm && !raiz.confirm('Apagar este anúncio?')) return;
    estado.todos = estado.todos.filter(function (x) { return x.id !== a.id; });
    desenharResultados();
    mandar(pedidoDeApagar(BANCO, a.id)).then(carregar, function () { aviso('Não consegui apagar agora. Tente de novo daqui a pouco.'); carregar(); });
  }

  // ── o formulário ────────────────────────────────────────────────────────────
  var rascunho = null;
  function abrirFormulario(existente) {
    rascunho = existente
      ? { existente: existente, tipo: existente.tipo, titulo: existente.titulo, categoria: existente.categoria, descricao: existente.descricao,
        contato: existente.contato, cidade: existente.cidade, lat: existente.lat, lon: existente.lon, erro: '' }
      : { existente: null, tipo: 'ofereco', titulo: '', categoria: CFG.categorias[0], descricao: '', contato: '', cidade: '', lat: null, lon: null, erro: '' };
    desenharFormulario();
  }
  function desenharFormulario() {
    subVista = false;
    var r = rascunho, tem = r.lat != null && r.lon != null;
    var h = '<p class="font-serif text-xl font-bold mb-4">' + (r.existente ? 'Editar anúncio' : 'Novo anúncio') + '</p>' +
      '<p class="text-sm font-semibold mb-2">O que é?</p><div class="flex gap-2 mb-4">';
    CFG.tipos.forEach(function (t) {
      var sel = r.tipo === t.id;
      h += '<button type="button" data-tipo-form="' + e(t.id) + '" class="rounded-lg text-left" style="flex:1;cursor:pointer;background:transparent;color:inherit;padding:10px 12px;' +
        'border:' + (sel ? '1.6px solid #1A3A5C' : '1px solid rgba(128,128,128,.4)') + '"><span class="font-bold text-sm' + (sel ? ' text-acento' : '') + '" style="display:block">' +
        e(t.rotulo) + '</span><span class="text-xs text-texto-sec">' + e(t.descricao) + '</span></button>';
    });
    h += '</div>' +
      '<label class="block text-sm mb-1" for="cf-titulo">Título</label><input id="cf-titulo" data-campo="titulo" maxlength="' + CFG.maxTitulo + '" placeholder="Ex.: Instalação de chuveiro e tomada" value="' + e(r.titulo) + '" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto"/>' +
      '<label class="block text-sm mb-1" for="cf-categoria">Categoria</label><select id="cf-categoria" data-campo="categoria" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto">' +
      CFG.categorias.map(function (c) { return '<option' + (c === r.categoria ? ' selected' : '') + '>' + e(c) + '</option>'; }).join('') + '</select>' +
      '<label class="block text-sm mb-1" for="cf-descricao">Detalhes (opcional)</label><textarea id="cf-descricao" data-campo="descricao" maxlength="' + CFG.maxDescricao + '" rows="4" placeholder="Horários, região que atende, valor…" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto">' + e(r.descricao) + '</textarea>' +
      '<label class="block text-sm mb-1" for="cf-contato">Contato</label><input id="cf-contato" data-campo="contato" maxlength="' + CFG.maxContato + '" placeholder="WhatsApp, telefone ou e-mail" value="' + e(r.contato) + '" class="w-full border border-borda rounded p-2 mb-3 bg-fundo text-texto"/>' +
      '<p class="text-sm mb-1">Cidade (opcional)</p><div class="flex items-center gap-2 mb-3">' +
      '<button type="button" data-acao="cidade" class="w-full border border-borda rounded p-2 text-left" style="flex:1;cursor:pointer;background:transparent;color:inherit">' +
      (r.cidade ? e(r.cidade) : '<span class="text-texto-sec">toque para escolher na lista</span>') + '</button>' +
      (r.cidade ? botao('✕', 'data-acao="tirar-cidade" title="Tirar a cidade"', 'text-sm px-2') : '') + '</div>' +
      '<div class="border border-borda rounded-lg p-3 mb-3"><p class="text-sm font-semibold">' + (tem ? '📍 Lugar marcado no mapa' : 'Sem lugar no mapa (opcional)') + '</p>' +
      '<p class="text-xs text-texto-sec mt-1">' + (tem ? r.lat.toFixed(5) + ', ' + r.lon.toFixed(5)
        : 'Só para quem tem um ponto fixo — uma loja, um consultório. Quem atende em domicílio pode deixar em branco.') + '</p>' +
      '<div class="flex gap-2 mt-2">' + botao(tem ? '🗺 Mudar no mapa' : '🗺 Marcar no mapa', 'data-acao="lugar"', 'rounded-full px-3 py-1 border border-borda text-xs') +
      (tem ? botao('Tirar', 'data-acao="tirar-lugar"', 'text-xs px-2') : '') + '</div></div>' +
      (r.erro ? '<p class="text-sm mb-3" style="color:#C62828">' + e(r.erro) + '</p>' : '') +
      '<div class="flex flex-wrap gap-2 justify-end">' + botao('Cancelar', 'data-acao="fechar"') +
      botao('Salvar anúncio', 'data-acao="salvar"', 'rounded-full px-4 py-1 bg-acento text-sm font-semibold') + '</div>' +
      '<p class="text-xs text-texto-sec mt-3">O anúncio fica visível para todo mundo que usa o app e o site — inclusive o contato. ' +
      'Só este navegador pode editar, pausar ou apagar.</p>';
    abrirFolha(h);
  }
  function salvarFormulario() {
    var r = rascunho;
    r.erro = erroDoAnuncio(r);
    if (r.erro) { desenharFormulario(); return; }
    var a = anuncioDoRascunho(r, r.existente, ap);
    fecharFolha();
    gravar(a, 'Não consegui publicar o anúncio agora. Tente de novo daqui a pouco.');
  }

  // a cidade: a lista dos 5.570 municípios, procurada sem acento
  function escolherCidade() {
    var mostrar = function (busca) {
      var achados = procurarCidade(municipios, busca || '');
      var el = document.getElementById('cf-cidades');
      if (!el) return;
      el.innerHTML = achados.length ? achados.map(function (m) {
        return '<button type="button" data-cidade="' + e(rotuloCidade(m)) + '" class="border-b border-borda text-left text-sm" ' +
          'style="display:block;width:100%;cursor:pointer;background:transparent;color:inherit;padding:9px 4px;border-left:none;border-right:none;border-top:none">' +
          e(m.nome) + ' <span class="text-texto-sec">/' + e(m.uf) + '</span></button>';
      }).join('') : '<p class="text-xs text-texto-sec" style="text-align:center;padding:24px">Nenhuma cidade com esse nome entre os ' + municipios.length +
        ' municípios do país. Confira a escrita — a busca não precisa de acento, mas precisa das letras certas.</p>';
    };
    var abrir = function () {
      subVista = true;
      abrirFolha('<p class="font-bold mb-3" style="font-size:16px">Escolher a cidade</p>' +
        '<input id="cf-busca-cidade" type="search" placeholder="Digite o nome da cidade…" class="w-full border border-borda rounded p-2 bg-fundo text-texto"/>' +
        '<p class="text-xs text-texto-sec mt-1 mb-2">Dá para escrever sem acento, e "cidade UF" também funciona</p>' +
        '<div id="cf-cidades" style="max-height:52vh;overflow:auto"></div>' +
        '<div class="flex justify-end mt-3">' + botao('Voltar', 'data-acao="voltar-formulario"') + '</div>');
      mostrar('');
      var b = document.getElementById('cf-busca-cidade');
      b.addEventListener('input', function () { mostrar(b.value); });
      b.focus();
    };
    if (municipios) { abrir(); return; }
    fetch('/assets/mun_nomes.txt').then(function (r) { return r.text(); }).then(function (t) { municipios = lerMunicipios(t); abrir(); })
      .catch(function () { aviso('Não consegui abrir a lista das cidades agora.'); });
  }

  // o lugar no mapa (opcional): toque no mapa onde fica o estabelecimento
  function marcarLugar() {
    var escolhido = rascunho.lat != null ? [rascunho.lat, rascunho.lon] : null, vista = 'ruas';
    subVista = true;
    var desenharTexto = function () {
      document.getElementById('cf-lugar-dica').textContent = escolhido ? 'Toque em outro ponto para mudar, ou confirme embaixo.'
        : 'Toque no mapa onde fica o estabelecimento. Marcar o ponto é opcional — dá para informar só a cidade.';
      document.getElementById('cf-lugar-coord').textContent = escolhido ? escolhido[0].toFixed(5) + ', ' + escolhido[1].toFixed(5) : 'nenhum ponto escolhido';
      var u = document.getElementById('cf-lugar-usar'); u.disabled = !escolhido; u.style.opacity = escolhido ? '1' : '.45';
      document.getElementById('cf-lugar-vista').textContent = vista === 'ruas' ? '🛰 Ver a foto de satélite' : '🗺 Ver o mapa de ruas';
    };
    abrirFolha('<p class="font-bold mb-2" style="font-size:16px">Marcar o lugar</p>' +
      '<p id="cf-lugar-dica" class="text-xs text-texto-sec mb-2"></p>' +
      '<div id="cf-lugar-mapa" class="ga-mapa border border-borda rounded-lg" style="height:55vh;min-height:300px"></div>' +
      '<div class="flex flex-wrap items-center gap-2 mt-3"><span id="cf-lugar-coord" class="text-xs text-texto-sec" style="flex:1"></span>' +
      botao('', 'data-acao="lugar-vista" id="cf-lugar-vista"', 'rounded-full px-3 py-1 border border-borda text-xs') +
      botao('Voltar', 'data-acao="voltar-formulario"') +
      botao('Usar', 'data-acao="lugar-usar" id="cf-lugar-usar"', 'rounded-full px-4 py-1 bg-acento text-sm font-semibold') + '</div>');
    mapaDoLugar = M.criar(document.getElementById('cf-lugar-mapa'), {
      aoToque: function (lat, lon) { escolhido = [lat, lon]; desenharTexto(); }
    });
    mapaDoLugar.escolhido = function () { return escolhido; };
    mapaDoLugar.trocarVista = function () {
      vista = vista === 'ruas' ? 'satelite' : 'ruas';
      servidoresDo(mapaDoLugar, vista, escolhido || (estado.eu ? [estado.eu.lat, estado.eu.lon] : [-15.78, -47.93])).then(function () {
        if (mapaDoLugar) mapaDoLugar.modoMarcar(true);
      });
      desenharTexto();
    };
    servidoresDo(mapaDoLugar, vista, [-15.78, -47.93]).then(function () {
      if (!mapaDoLugar) return;
      mapaDoLugar.modoMarcar(true);
      if (escolhido) { mapaDoLugar.porAlvo(escolhido[0], escolhido[1]); mapaDoLugar.centralizarEm(escolhido[0], escolhido[1], 16); }
      else if (estado.eu) mapaDoLugar.irPara(estado.eu.lat, estado.eu.lon, estado.eu.prec, CFG.zoomDeAbertura);
      setTimeout(function () { if (mapaDoLugar) mapaDoLugar.mapa.invalidateSize(); }, 50);
    });
    desenharTexto();
  }
  function voltarAoFormulario() {
    if (mapaDoLugar) { mapaDoLugar.mapa.remove(); mapaDoLugar = null; }
    desenharFormulario();
  }

  // ── os toques ───────────────────────────────────────────────────────────────
  caixa.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.id === 'cl-busca') { estado.busca = t.value; desenharLista(); desenharMapa(); return; }
    var campo = t.getAttribute && t.getAttribute('data-campo');
    if (campo && rascunho) rascunho[campo] = t.value;
  });
  caixa.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.id === 'cl-vista') { estado.vista = t.value; desenhar(); return; }
    var campo = t.getAttribute && t.getAttribute('data-campo');
    if (campo && rascunho) rascunho[campo] = t.value;
  });
  folha.addEventListener('click', function (ev) { if (ev.target === folha) fecharOuVoltar(); });
  caixa.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    var acao = b.getAttribute('data-acao');
    if (acao === 'fechar') { fecharFolha(); return; }
    if (acao === 'anunciar') { abrirFormulario(null); return; }
    if (acao === 'pausados') { estado.pausados = !estado.pausados; desenhar(); return; }
    if (acao === 'centralizar') { centralizar(); return; }
    if (acao === 'salvar') { salvarFormulario(); return; }
    if (acao === 'cidade') { escolherCidade(); return; }
    if (acao === 'tirar-cidade') { rascunho.cidade = ''; desenharFormulario(); return; }
    if (acao === 'lugar') { marcarLugar(); return; }
    if (acao === 'tirar-lugar') { rascunho.lat = null; rascunho.lon = null; desenharFormulario(); return; }
    if (acao === 'voltar-formulario') { voltarAoFormulario(); return; }
    if (acao === 'lugar-vista') { if (mapaDoLugar) mapaDoLugar.trocarVista(); return; }
    if (acao === 'lugar-usar') {
      var p = mapaDoLugar && mapaDoLugar.escolhido();
      if (p) { rascunho.lat = p[0]; rascunho.lon = p[1]; }
      voltarAoFormulario();
      return;
    }
    if (b.hasAttribute('data-cidade')) { rascunho.cidade = b.getAttribute('data-cidade'); desenharFormulario(); return; }
    if (b.hasAttribute('data-tipo-form')) { rascunho.tipo = b.getAttribute('data-tipo-form'); desenharFormulario(); return; }
    if (b.hasAttribute('data-tudo')) { estado.tipo = null; estado.categoria = null; desenharResultados(); return; }
    if (b.hasAttribute('data-tipo')) { var t = b.getAttribute('data-tipo'); estado.tipo = estado.tipo === t ? null : t; desenharResultados(); return; }
    if (b.hasAttribute('data-categoria')) { var c = b.getAttribute('data-categoria'); estado.categoria = estado.categoria === c ? null : c; desenharResultados(); return; }
    var a;
    if (b.hasAttribute('data-pausar') && (a = porId(b.getAttribute('data-pausar')))) { alternarAtivo(a); return; }
    if (b.hasAttribute('data-editar') && (a = porId(b.getAttribute('data-editar')))) { if (meu(a)) abrirFormulario(a); return; }
    if (b.hasAttribute('data-apagar') && (a = porId(b.getAttribute('data-apagar')))) { apagar(a); return; }
  });
  caixa.addEventListener('submit', function (ev) { ev.preventDefault(); });

  desenhar();
  C.carregarModeracao().then(carregar);
})(typeof window !== 'undefined' ? window : globalThis);
