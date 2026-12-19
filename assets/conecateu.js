// conecateu.js — o ConecAteu do site, igual ao do app (19/12/2026).
// A cópia de lib/modulos/comunidades/conecateu_page.dart, pontos_conec.dart e lib/nucleo/conecateu_firebase.dart
// (projeto do app): o mesmo galho (comunidades/conecateu/pontos/<id>), o mesmo registro (lat, lon, estilo, titulo,
// descricao, data, aparelho e o criado_em carimbado pelo servidor), a mesma chave (a chave legível com o título,
// nascida aqui), os mesmos 9 pinos em 3 famílias, o mesmo cartão (título obrigatório, até 80; detalhes até 500;
// a mesma moderação), a mesma lista de marcações e o mesmo filtro de cores.
// Todo mundo vê os pinos de todo mundo; só o aparelho que marcou (aqui: este navegador) edita ou apaga.
// As "pessoas de exemplo" do app NÃO vêm: lá são só ilustração (não há cadastro de gente).
(function (raiz) {
  'use strict';
  var noNode = typeof module !== 'undefined' && module.exports;
  var C = noNode ? require('./comunidade.js') : raiz.GaComunidade;
  var M = noNode ? require('./mapa_ga.js') : raiz.GaMapa;

  var TABELA = 'comunidades/conecateu/pontos';

  // ── A leitura (PontoConec.doServidor) ─────────────────────────────────────────
  // Coordenada faltando ou fora do globo = some (o pino estragado de outra pessoa não derruba o mapa).
  function lerPontos(j) {
    var out = [];
    if (!j || typeof j !== 'object') return out;
    var brutos = j;
    if (Array.isArray(j)) { brutos = {}; j.forEach(function (x, i) { if (x != null) brutos[String(i)] = x; }); }
    Object.keys(brutos).forEach(function (id) {
      var c = brutos[id];
      if (!id || !c || typeof c !== 'object') return;
      if (typeof c.lat !== 'number' || typeof c.lon !== 'number') return;
      if (Math.abs(c.lat) > 90 || Math.abs(c.lon) > 180) return;
      out.push({
        id: id, lat: c.lat, lon: c.lon,
        estilo: String(c.estilo == null ? 'neutro1' : c.estilo),
        titulo: String(c.titulo == null ? '' : c.titulo),
        descricao: String(c.descricao == null ? '' : c.descricao),
        quando: typeof c.data === 'number' ? Math.trunc(c.data) : 0,
        autor: String(c.aparelho == null ? '' : c.aparelho)
      });
    });
    return out;
  }

  // ── A gravação (PontoConec.paraServidor + FirebaseRtdb.gravarPorCima) ──────────
  function corpoDoPino(p) {
    return { lat: p.lat, lon: p.lon, estilo: p.estilo, titulo: p.titulo, descricao: p.descricao, data: p.quando,
      aparelho: p.autor, criado_em: C.carimboDoServidor };
  }
  function pedidoDeGravar(banco, p) {
    return { metodo: 'PUT', url: C.endereco(banco, TABELA + '/' + p.id), corpo: corpoDoPino(p) };
  }
  function pedidoDeApagar(banco, id) { return { metodo: 'DELETE', url: C.endereco(banco, TABELA + '/' + id) }; }
  function mandar(pd) {
    var op = { method: pd.metodo, headers: { 'Content-Type': 'application/json' } };
    if (pd.corpo !== undefined) op.body = JSON.stringify(pd.corpo);
    return fetch(pd.url, op).then(function (r) { if (!r.ok) throw new Error('servidor ' + r.status); });
  }

  function ehPerigo(p) { return String(p.estilo).indexOf('perigo') === 0; }
  // LinksExternos.comCoordenada: {lat} e {lon} com 6 casas
  function comCoordenada(modelo, lat, lon) {
    return String(modelo).replace(/\{lat\}/g, lat.toFixed(6)).replace(/\{lon\}/g, lon.toFixed(6));
  }
  // a lista: mais recente primeiro (pela data de quando a pessoa marcou)
  function ordenarLista(pontos) { return pontos.slice().sort(function (a, b) { return b.quando - a.quando; }); }

  var logica = { lerPontos: lerPontos, corpoDoPino: corpoDoPino, pedidoDeGravar: pedidoDeGravar, pedidoDeApagar: pedidoDeApagar,
    ehPerigo: ehPerigo, comCoordenada: comCoordenada, ordenarLista: ordenarLista, TABELA: TABELA };
  if (noNode) { module.exports = logica; return; }

  // ── A tela ──────────────────────────────────────────────────────────────────
  var caixa = document.getElementById('conecateu-app');
  var cfgEl = document.getElementById('conecateu-config');
  if (!caixa || !cfgEl || !raiz.L) { if (caixa) caixa.innerHTML = '<p class="text-texto-sec">Não consegui abrir o mapa.</p>'; return; }
  var CFG = JSON.parse(cfgEl.textContent);
  var BANCO = caixa.getAttribute('data-banco');
  var ap = C.aparelho(), e = C.esc;
  var ROTULO = {}; CFG.estilos.forEach(function (x) { ROTULO[x.id] = x.rotulo; });
  var estado = {
    pontos: [], carregou: false, cores: {}, escolhido: null, eu: null, toque: null, zoom: 4, camada: '',
    filtroLista: null, tetoFoto: null
  };
  CFG.familias.forEach(function (f) { estado.cores[f.prefixo] = true; });

  function botao(txt, attrs, classe, extra) {
    var c = classe || 'rounded-full px-3 py-1 border border-borda text-sm';
    var estilo = c.indexOf('bg-acento') >= 0 ? 'cursor:pointer;background:#1A3A5C;color:#fff;border:none;' : 'cursor:pointer;background:transparent;color:inherit;';
    return '<button type="button" ' + (attrs || '') + ' class="' + c + '" style="' + estilo + (extra || '') + '">' + txt + '</button>';
  }
  var marcado = 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-sm';
  function icone(estilo, t) { return M.svgDoPino(CFG.desenhos, estilo, t || 20); }
  function meu(p) { return !!ap && p.autor === ap; }
  function meus() { return estado.pontos.filter(meu); }
  function visivel(p) { return Object.keys(estado.cores).some(function (f) { return estado.cores[f] && p.estilo.indexOf(f) === 0; }); }
  function rotuloDe(p) { return p.titulo.trim() ? p.titulo : (ROTULO[p.estilo] || 'Marcação'); }

  caixa.innerHTML =
    '<div id="conec-barra" class="flex flex-wrap items-center gap-2 mb-3"></div>' +
    '<p id="conec-aviso" class="border border-borda rounded-lg p-3 mb-3 text-sm" hidden></p>' +
    '<div id="conec-mapa" class="ga-mapa border border-borda rounded-lg" style="height:65vh;min-height:360px;"></div>' +
    '<div id="conec-painel" class="text-xs text-texto-sec mt-3" style="line-height:1.6"></div>' +
    '<div id="conec-folha" hidden style="position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;">' +
    '<div id="conec-folha-miolo" class="bg-fundo text-texto" role="dialog" aria-modal="true" style="width:100%;max-width:36rem;max-height:88vh;overflow:auto;border-radius:16px 16px 0 0;padding:18px 18px 22px;"></div></div>';
  var folha = document.getElementById('conec-folha'), miolo = document.getElementById('conec-folha-miolo');
  function abrirFolha(html) { miolo.innerHTML = html; folha.hidden = false; folha.style.display = 'flex'; }
  function fecharFolha() { folha.hidden = true; folha.style.display = 'none'; miolo.innerHTML = ''; }
  fecharFolha();
  folha.addEventListener('click', function (ev) { if (ev.target === folha) fecharFolha(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !folha.hidden) fecharFolha(); });

  function aviso(msg) {
    var a = document.getElementById('conec-aviso');
    a.textContent = msg; a.hidden = !msg;
    if (msg) setTimeout(function () { if (a.textContent === msg) a.hidden = true; }, 5000);
  }

  var mapa = M.criar(document.getElementById('conec-mapa'), {
    aoCamada: function (nome) { estado.camada = nome; ajustarACamada(nome); desenharBarra(); desenharPainel(); },
    aoToque: function (lat, lon) { estado.toque = { lat: lat, lon: lon }; desenharPainel(); if (estado.escolhido) porPino(lat, lon); },
    aoContexto: function (lat, lon) { estado.toque = { lat: lat, lon: lon }; desenharPainel(); if (estado.escolhido) porPino(lat, lon); },
    aoPino: function (id) { var p = estado.pontos.filter(function (x) { return x.id === id; })[0]; if (p) abrirCartao(p, false); },
    aoMover: function (lat, lon, z) { estado.zoom = z; desenharPainel(); }
  });

  // ── os servidores e o satélite ──────────────────────────────────────────────
  mapa.usarProvedores(CFG.servidores);
  function ajustarACamada(nome) {
    // os nomes por cima da foto, só no satélite; e o zoom até onde a foto existe aqui (só com a posição conhecida)
    if (nome !== CFG.satelite) { mapa.usarSobreposicoes([]); return; }
    mapa.usarSobreposicoes(CFG.rotulos.map(function (u) { return { url: u }; }));
    if (!estado.eu) return;
    M.zoomMaximoDaFoto(CFG.modeloSatelite, estado.eu.lat, estado.eu.lon).then(function (z) {
      estado.tetoFoto = z;
      if (estado.camada === nome) mapa.limitarZoomNativo(nome, z);
    });
  }

  // ── a barra de cima ────────────────────────────────────────────────────────
  function desenharBarra() {
    var nomes = mapa.nomes(), n = Object.keys(estado.cores).filter(function (f) { return estado.cores[f]; }).length;
    var h = '<label class="text-sm" style="display:flex;align-items:center;gap:6px;">Mapa ' +
      '<select id="conec-camada" class="border border-borda rounded p-1 bg-fundo text-texto text-sm" title="Servidor do mapa">' +
      nomes.map(function (x) { return '<option' + (x === estado.camada ? ' selected' : '') + '>' + e(x) + '</option>'; }).join('') + '</select></label>';
    h += botao('🎨 Cores' + (n === CFG.familias.length ? '' : ' (' + n + ' de ' + CFG.familias.length + ')'), 'data-acao="cores" title="' +
      (n === CFG.familias.length ? 'Escolher as cores que aparecem' : 'Filtro ligado: ' + n + ' de ' + CFG.familias.length + ' cores') + '"',
      n === CFG.familias.length ? null : marcado);
    h += estado.escolhido
      ? botao(icone(estado.escolhido, 16) + ' Parar de marcar', 'data-acao="marcar" title="Desligar o modo de marcar"', marcado)
      : botao('📍 Marcar um ponto', 'data-acao="marcar" title="Marcar um ponto de perigo, neutro ou seguro"');
    h += botao('☰ ' + (estado.pontos.length ? 'Marcações (' + estado.pontos.length + ')' : 'Nenhuma marcação ainda'), 'data-acao="lista"');
    h += botao('◎ Minha posição', 'data-acao="eu" title="Ir para a minha posição"');
    document.getElementById('conec-barra').innerHTML = h;
  }
  function desenharPainel() {
    var h = '';
    h += estado.eu ? 'Você: ' + estado.eu.lat.toFixed(5) + ', ' + estado.eu.lon.toFixed(5) +
      (estado.eu.prec != null ? '  ±' + Math.round(estado.eu.prec) + ' m' : '') : 'Sem posição ainda — toque em "Minha posição", em cima.';
    h += ' · zoom ' + estado.zoom;
    var n = mapa.nomes().length;
    h += '<br>Mapa: ' + e(estado.camada) + (n > 1 ? ' · ' + n + ' servidores' : '');
    if (estado.toque) h += '<br>Toque longo em: ' + estado.toque.lat.toFixed(5) + ', ' + estado.toque.lon.toFixed(5);
    h += '<br>O mapa precisa de internet. Se um servidor parar de responder, troque no seletor de mapa, em cima — são ' + n +
      ', nenhum exigindo chave ou cartão. Toque longo (ou o botão direito do mouse) devolve a coordenada do ponto; para marcar, ' +
      'escolha o pino em "Marcar um ponto" e toque no mapa.';
    document.getElementById('conec-painel').innerHTML = h;
  }

  // ── os pinos ───────────────────────────────────────────────────────────────
  function redesenharPinos() {
    mapa.limparPinos();
    estado.pontos.forEach(function (p) { if (visivel(p)) mapa.porPino(CFG.desenhos, p.lat, p.lon, p.estilo, p.titulo, p.id); });
  }
  function carregar() {
    return C.baixar(BANCO, TABELA).then(function (j) {
      estado.pontos = lerPontos(j); estado.carregou = true;
      redesenharPinos(); desenharBarra();
    }).catch(function () { aviso('Não consegui falar com o servidor. Os pontos aparecem quando a conexão voltar — tente de novo daqui a pouco.'); });
  }

  // ── escolher o pino (liga o modo de marcar) ────────────────────────────────
  function escolherPino() {
    if (estado.escolhido) { estado.escolhido = null; mapa.modoMarcar(false); desenharBarra(); return; }
    var h = '<p class="font-bold mb-3" style="font-size:15px">Escolha o pino e toque no mapa</p>';
    CFG.familias.forEach(function (f) {
      h += '<p class="text-xs font-bold mb-2" style="letter-spacing:.08em;color:' + f.cor + '">' + e(f.titulo) + '</p><div class="flex gap-2 mb-3">';
      CFG.estilos.filter(function (x) { return x.id.indexOf(f.prefixo) === 0; }).forEach(function (x) {
        h += '<button type="button" data-escolher="' + e(x.id) + '" class="border border-borda rounded-lg text-xs" ' +
          'style="flex:1;cursor:pointer;background:transparent;color:inherit;padding:10px 4px;display:flex;flex-direction:column;align-items:center;gap:5px;">' +
          icone(x.id, 30) + '<span style="line-height:1.2">' + e(x.rotulo) + '</span></button>';
      });
      h += '</div>';
    });
    var mm = meus().length;
    if (mm) h += botao('🗑️ Apagar os ' + mm + ' pontos que eu marquei', 'data-acao="apagar-meus"', 'text-sm px-2 py-1');
    h += '<div class="flex justify-end mt-2">' + botao('Fechar', 'data-acao="fechar"') + '</div>';
    abrirFolha(h);
  }

  function porPino(lat, lon) {
    // O cartão abre ANTES de o pino existir: o id de verdade (a chave legível, com o título) nasce ao salvar.
    abrirCartao({ id: '', lat: lat, lon: lon, estilo: estado.escolhido, titulo: '', descricao: '', quando: Date.now(), autor: '' }, true);
  }

  function botoesDoMapa(p) {
    var h = '';
    if (CFG.googlePonto) h += '<a href="' + e(comCoordenada(CFG.googlePonto, p.lat, p.lon)) + '" target="_blank" rel="noopener" ' +
      'class="rounded-full px-3 py-1 border border-borda text-xs" style="text-decoration:none;color:inherit;">📍 Abrir no Google Maps</a>';
    // O ponto vermelho não tem "Ir": seria o app guiando a pessoa para dentro do perigo (ordem dele, 25/10/2026).
    if (CFG.googleRota && !ehPerigo(p)) h += '<a href="' + e(comCoordenada(CFG.googleRota, p.lat, p.lon)) + '" target="_blank" rel="noopener" ' +
      'class="rounded-full px-3 py-1 bg-acento text-xs" style="text-decoration:none;background:#1A3A5C;color:#fff;">➤ Ir</a>';
    return h ? '<div class="flex flex-wrap gap-2 mt-2">' + h + '</div>' : '';
  }

  // ── o cartão do ponto ──────────────────────────────────────────────────────
  var editando = null;
  function abrirCartao(p, novo) {
    if (!novo && !meu(p)) return abrirCartaoDeOutro(p);
    editando = { ponto: p, novo: novo, estilo: p.estilo };
    var h = '<p class="font-bold" style="font-size:16px">' + icone(p.estilo, 22) + ' ' + (novo ? 'Novo ponto' : 'Ponto marcado') + '</p>' +
      '<p class="text-xs text-texto-sec mb-1">' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + '</p>' + (novo ? '' : botoesDoMapa(p)) +
      '<label class="block text-sm mt-4 mb-1" for="cc-titulo">O que é</label>' +
      '<input id="cc-titulo" maxlength="' + CFG.maxTitulo + '" placeholder="Esquina mal iluminada" value="' + e(p.titulo) + '" class="w-full border border-borda rounded p-2 bg-fundo text-texto"/>' +
      '<p id="cc-erro-titulo" class="text-xs mt-1" style="color:#C62828" hidden>Tem palavra que não é permitida</p>' +
      '<label class="block text-sm mt-3 mb-1" for="cc-descricao">Detalhes (opcional)</label>' +
      '<textarea id="cc-descricao" maxlength="' + CFG.maxDescricao + '" rows="3" placeholder="O que aconteceu, em que horário, o que evitar" class="w-full border border-borda rounded p-2 bg-fundo text-texto">' + e(p.descricao) + '</textarea>' +
      '<p id="cc-erro-descricao" class="text-xs mt-1" style="color:#C62828" hidden>Tem palavra que não é permitida</p>' +
      '<p class="text-xs font-bold mt-4 mb-2" style="letter-spacing:.08em">TIPO DE PINO</p><div id="cc-estilos" class="flex flex-wrap gap-2"></div>' +
      '<div class="flex flex-wrap items-center gap-2 mt-5">' +
      (novo ? '' : botao('🗑️ Apagar', 'data-acao="apagar-ponto"', 'text-sm px-2 py-1', 'color:#E57373;')) +
      '<span style="flex:1"></span>' + botao('Cancelar', 'data-acao="fechar"') +
      botao('Salvar', 'data-acao="salvar-ponto" id="cc-salvar"', 'rounded-full px-4 py-1 bg-acento text-sm font-semibold') + '</div>';
    abrirFolha(h);
    desenharEstilos();
    validar();
    var t = document.getElementById('cc-titulo');
    if (novo && t) t.focus();
  }
  function desenharEstilos() {
    document.getElementById('cc-estilos').innerHTML = CFG.estilos.map(function (x) {
      return botao(icone(x.id, 17) + ' ' + e(x.rotulo), 'data-estilo="' + e(x.id) + '"',
        editando.estilo === x.id ? 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-xs' : 'rounded-full px-3 py-1 border border-borda text-xs');
    }).join('');
  }
  function validar() {
    var t = document.getElementById('cc-titulo'), d = document.getElementById('cc-descricao'), s = document.getElementById('cc-salvar');
    if (!t || !d || !s) return false;
    var pt = C.contemTermoBanido(t.value), pd = C.contemTermoBanido(d.value);
    document.getElementById('cc-erro-titulo').hidden = !pt;
    document.getElementById('cc-erro-descricao').hidden = !pd;
    var ok = !!t.value.trim() && !pt && !pd;
    s.disabled = !ok; s.style.opacity = ok ? '1' : '.45';
    return ok;
  }
  function salvarPonto() {
    if (!editando || !validar()) return;
    var p = editando.ponto;
    var titulo = C.aplicarAjustesDeTexto(document.getElementById('cc-titulo').value.trim());
    var descricao = C.aplicarAjustesDeTexto(document.getElementById('cc-descricao').value.trim());
    // Pino novo: a chave no banco leva o título (como no app). Editar não troca o id.
    var novo = { id: editando.novo ? C.chaveLegivel(titulo) : p.id, lat: p.lat, lon: p.lon, estilo: editando.estilo,
      titulo: titulo, descricao: descricao, quando: p.quando, autor: ap };
    fecharFolha();
    // aparece na hora; o servidor confirma por trás
    var i = estado.pontos.map(function (x) { return x.id; }).indexOf(novo.id);
    if (i >= 0) estado.pontos[i] = novo; else estado.pontos.push(novo);
    redesenharPinos(); desenharBarra();
    mandar(pedidoDeGravar(BANCO, novo)).then(carregar, function () {
      aviso('Não consegui gravar o ponto agora. Tente de novo daqui a pouco.');
      carregar();
    });
  }
  function apagarPonto(p) {
    if (!meu(p)) return;
    estado.pontos = estado.pontos.filter(function (x) { return x.id !== p.id; });
    redesenharPinos(); desenharBarra();
    mandar(pedidoDeApagar(BANCO, p.id)).then(function () { aviso('Marcação apagada.'); carregar(); }, function () {
      aviso('Não consegui apagar agora. Tente de novo daqui a pouco.');
      carregar();
    });
  }
  function apagarOsMeus() {
    var lista = meus();
    if (!lista.length) return;
    if (raiz.confirm && !raiz.confirm('Apagar os seus pontos?\n\nOs ' + lista.length + ' pontos que VOCÊ marcou, com o que você escreveu em cada um, ' +
      'serão apagados — daqui e do servidor. Os das outras pessoas continuam no mapa. Não dá para voltar.')) return;
    fecharFolha();
    estado.escolhido = null; mapa.modoMarcar(false);
    estado.pontos = estado.pontos.filter(function (x) { return !meu(x); });
    redesenharPinos(); desenharBarra();
    lista.reduce(function (cadeia, p) { return cadeia.then(function () { return mandar(pedidoDeApagar(BANCO, p.id)); }); }, Promise.resolve())
      .then(carregar, function () { aviso('Não consegui apagar tudo agora. Tente de novo daqui a pouco.'); carregar(); });
  }

  // A ficha do pino de outra pessoa: lê, abre no Google Maps, e só.
  function abrirCartaoDeOutro(p) {
    var h = '<p class="font-bold" style="font-size:16px">' + icone(p.estilo, 22) + ' ' + e(rotuloDe(p)) + '</p>' +
      '<p class="text-xs text-texto-sec">' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + (ROTULO[p.estilo] ? ' · ' + e(ROTULO[p.estilo]) : '') + '</p>' +
      botoesDoMapa(p) +
      (p.descricao.trim() ? '<p class="text-sm mt-3" style="white-space:pre-wrap">' + e(p.descricao) + '</p>' : '') +
      '<p class="text-xs text-texto-sec mt-3">Marcado por outra pessoa — só quem marcou edita ou apaga.</p>' +
      '<div class="flex justify-end mt-2">' + botao('Fechar', 'data-acao="fechar"') + '</div>';
    abrirFolha(h);
  }

  // ── a lista das marcações ──────────────────────────────────────────────────
  function verMarcacoes() {
    var todos = estado.pontos;
    var filtrados = estado.filtroLista ? todos.filter(function (p) { return p.estilo === estado.filtroLista; }) : todos;
    var lista = ordenarLista(filtrados);
    var quantas = function (id) { return todos.filter(function (p) { return p.estilo === id; }).length; };
    var h = '<div class="flex items-center mb-3"><p class="font-bold" style="font-size:16px;flex:1">☰ Marcações</p>' +
      '<span class="text-xs text-texto-sec">' + lista.length + ' de ' + todos.length + '</span></div><div class="flex flex-wrap gap-2 mb-3">' +
      botao('Todas (' + todos.length + ')', 'data-filtro=""', estado.filtroLista ? 'rounded-full px-3 py-1 border border-borda text-xs' : 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-xs');
    CFG.estilos.forEach(function (x) {
      var q = quantas(x.id);
      if (q) h += botao(icone(x.id, 16) + ' ' + e(x.rotulo) + ' (' + q + ')', 'data-filtro="' + e(x.id) + '"',
        estado.filtroLista === x.id ? 'rounded-full px-3 py-1 border border-acento text-acento font-semibold text-xs' : 'rounded-full px-3 py-1 border border-borda text-xs');
    });
    h += '</div>';
    if (!lista.length) h += '<p class="text-sm text-texto-sec" style="text-align:center;padding:24px 0">' +
      (todos.length ? 'Nenhuma marcação deste tipo.' : 'Nenhuma marcação ainda.') + '</p>';
    lista.forEach(function (p) {
      h += '<div class="flex items-center gap-2 border-b border-borda" style="padding:8px 0">' +
        '<button type="button" data-ir="' + e(p.id) + '" style="flex:1;min-width:0;text-align:left;cursor:pointer;background:transparent;color:inherit;border:none;display:flex;gap:8px;align-items:center;">' +
        icone(p.estilo, 22) + '<span style="min-width:0"><span class="text-sm font-semibold" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + e(rotuloDe(p)) + '</span>' +
        '<span class="text-xs text-texto-sec" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) +
        (p.descricao.trim() ? ' · ' + e(p.descricao) : '') + '</span></span></button>';
      var modelo = ehPerigo(p) ? CFG.googlePonto : CFG.googleRota;
      if (modelo) h += '<a href="' + e(comCoordenada(modelo, p.lat, p.lon)) + '" target="_blank" rel="noopener" title="' +
        (ehPerigo(p) ? 'Ver no Google Maps' : 'Ir no Google Maps') + '" style="text-decoration:none">' + (ehPerigo(p) ? '📍' : '➤') + '</a>';
      if (meu(p)) h += botao('✏️', 'data-editar="' + e(p.id) + '" title="Editar"', 'text-sm px-1') + botao('🗑️', 'data-apagar="' + e(p.id) + '" title="Apagar"', 'text-sm px-1');
      h += '</div>';
    });
    h += '<div class="flex justify-end mt-3">' + botao('Fechar', 'data-acao="fechar"') + '</div>';
    abrirFolha(h);
  }

  // ── quais cores aparecem no mapa (esconder, nunca apagar) ───────────────────
  function escolherCores() {
    var h = '<p class="font-bold mb-3" style="font-size:16px">Mostrar no mapa</p>';
    CFG.familias.forEach(function (f) {
      var n = estado.pontos.filter(function (p) { return p.estilo.indexOf(f.prefixo) === 0; }).length;
      h += '<label style="display:flex;align-items:center;gap:10px;padding:8px 0;cursor:pointer">' +
        '<input type="checkbox" data-cor="' + e(f.prefixo) + '"' + (estado.cores[f.prefixo] ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:' + f.cor + '"/>' +
        '<span><span class="font-semibold" style="color:' + f.cor + '">' + e(f.titulo) + '</span><br><span class="text-xs text-texto-sec">' + n + ' marcação(ões)</span></span></label>';
    });
    h += '<p id="cc-cores-aviso" class="text-xs" style="color:#C62828" hidden>Deixe ao menos uma cor à mostra.</p>' +
      '<div class="flex justify-end mt-2">' + botao('Fechar', 'data-acao="fechar"') + '</div>';
    abrirFolha(h);
  }

  // ── onde você está (só quando a pessoa pede) ───────────────────────────────
  function localizar() {
    if (!navigator.geolocation) { aviso('Este navegador não informa a posição.'); return; }
    aviso('Procurando a sua posição…');
    navigator.geolocation.getCurrentPosition(function (pos) {
      estado.eu = { lat: pos.coords.latitude, lon: pos.coords.longitude, prec: pos.coords.accuracy };
      aviso('');
      mapa.irPara(estado.eu.lat, estado.eu.lon, estado.eu.prec, 15);
      desenharPainel();
      if (estado.camada === CFG.satelite) ajustarACamada(estado.camada);
    }, function () {
      aviso('Não consegui a sua posição: o navegador não deu a permissão, ou o aparelho não tem como saber agora.');
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }

  // ── os toques ─────────────────────────────────────────────────────────────
  caixa.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.id === 'conec-camada') { mapa.escolherCamada(t.value); return; }
    if (t.hasAttribute && t.hasAttribute('data-cor')) {
      var f = t.getAttribute('data-cor');
      var outras = Object.keys(estado.cores).filter(function (x) { return x !== f && estado.cores[x]; }).length;
      if (!t.checked && !outras) { t.checked = true; document.getElementById('cc-cores-aviso').hidden = false; return; }
      estado.cores[f] = t.checked;
      redesenharPinos(); desenharBarra();
    }
  });
  caixa.addEventListener('input', function (ev) { if (ev.target.id === 'cc-titulo' || ev.target.id === 'cc-descricao') validar(); });
  caixa.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    var acao = b.getAttribute('data-acao');
    if (acao === 'fechar') { fecharFolha(); return; }
    if (acao === 'cores') { escolherCores(); return; }
    if (acao === 'marcar') { escolherPino(); return; }
    if (acao === 'lista') { verMarcacoes(); return; }
    if (acao === 'eu') { localizar(); return; }
    if (acao === 'apagar-meus') { apagarOsMeus(); return; }
    if (acao === 'salvar-ponto') { salvarPonto(); return; }
    if (acao === 'apagar-ponto') { var alvo = editando && editando.ponto; fecharFolha(); if (alvo) apagarPonto(alvo); return; }
    if (b.hasAttribute('data-escolher')) {
      estado.escolhido = b.getAttribute('data-escolher');
      fecharFolha(); mapa.modoMarcar(true); desenharBarra();
      aviso('Toque no mapa para pôr o pino.');
      return;
    }
    if (b.hasAttribute('data-estilo')) { editando.estilo = b.getAttribute('data-estilo'); desenharEstilos(); return; }
    if (b.hasAttribute('data-filtro')) { estado.filtroLista = b.getAttribute('data-filtro') || null; verMarcacoes(); return; }
    var porId = function (id) { return estado.pontos.filter(function (x) { return x.id === id; })[0]; };
    if (b.hasAttribute('data-ir')) {
      var p = porId(b.getAttribute('data-ir'));
      fecharFolha();
      if (p) { mapa.centralizarEm(p.lat, p.lon, 17); abrirCartao(p, false); }
      return;
    }
    if (b.hasAttribute('data-editar')) { var pe = porId(b.getAttribute('data-editar')); fecharFolha(); if (pe) abrirCartao(pe, false); return; }
    if (b.hasAttribute('data-apagar')) { var pa = porId(b.getAttribute('data-apagar')); if (pa) { apagarPonto(pa); verMarcacoes(); } return; }
  });

  desenharBarra();
  desenharPainel();
  C.carregarModeracao().then(carregar);
})(typeof window !== 'undefined' ? window : globalThis);
