// postagens.js — as Postagens do site, iguais às do app (19/12/2026).
// NÃO EDITAR NO SITE: a fonte é tool/site_js/postagens.js do projeto do app, copiada por tool/site_postagens.dart.
//
// A cópia de lib/modulos/postagens/postagens_home.dart: as categorias são as abas da planilha, os assuntos
// viram os botõezinhos de filtro na ordem da planilha, o cartão é desenhado com a mesma conta de
// _CardVirtualWidget (degradê, dois círculos, texto e referência embaixo, tudo escalado pela raiz quadrada da
// largura) e os formatos de exportação são os da tela (1:1, 4:5, 9:16 e 16:9, no tamanho em pixels de cada
// rede). Depois dos cartões vêm as FOTOS, como no app (_CardAssetWidget): a foto inteira na grade com a
// etiqueta do assunto, e na folha a prévia recortada no formato escolhido. Os dados vêm de
// /assets/postagens_dados.json e as fotos (reduzidas) de /assets/postagens_fotos/, gerados pelo mesmo gerador.
(function (raiz) {
  'use strict';

  // ── A lógica (a mesma da tela; testável fora do navegador) ─────────────────
  // os cartões desenhados primeiro e as fotos depois (_virtuais + _assets, nessa ordem)
  function itensDe(dados) {
    var r = [];
    (dados.cards || []).forEach(function (c) { r.push(Object.assign({ tipo: 'cartao' }, c)); });
    (dados.fotos || []).forEach(function (f) { r.push(Object.assign({ tipo: 'foto' }, f)); });
    return r;
  }
  function filtrar(itens, cat, tag) {
    return itens.filter(function (c) {
      if (cat && c.categoria !== cat) return false;
      if (tag && c.assunto !== tag) return false;
      return true;
    });
  }
  function assuntosDe(dados, cat) {
    if (!cat) return [];
    for (var i = 0; i < dados.categorias.length; i++) if (dados.categorias[i].nome === cat) return dados.categorias[i].assuntos;
    return [];
  }
  function contador(n) { return n + (n === 1 ? ' postagem' : ' postagens'); }
  // o mesmo nome de arquivo do app: grandeateu_<assunto>_<formato>.png (as fotos: grandeateu_<foto>_<formato>.jpg)
  function nomeDoArquivo(item, fmt) {
    var f = fmt.rotulo.replace(/:/g, 'x');
    if (item.tipo === 'foto') return 'grandeateu_' + item.nome + '_' + f + '.jpg';
    return 'grandeateu_' + item.assunto.replace(/ /g, '_') + '_' + f + '.png';
  }
  // a foto cobrindo o quadro inteiro, centrada (BoxFit.cover)
  function cobrir(iw, ih, w, h) {
    var k = Math.max(w / iw, h / ih), dw = iw * k, dh = ih * k;
    return { dx: (w - dw) / 2, dy: (h - dh) / 2, dw: dw, dh: dh };
  }
  // _CardVirtualWidget: escala suave pela raiz quadrada, entre 0,8 e 5
  function geometria(w) {
    var s = Math.min(5, Math.max(0.8, Math.sqrt(Math.max(80, w) / 170)));
    return { s: s, pad: 14 * s, fTexto: 13 * s, fRef: 10.5 * s, fTag: 9.5 * s, circG: 120 * s, circP: 70 * s };
  }
  // quebra o texto nas linhas que cabem na largura (as quebras da planilha são respeitadas)
  function quebrar(medir, texto, largura) {
    var linhas = [];
    String(texto).split('\n').forEach(function (par) {
      var palavras = par.split(/\s+/).filter(function (p) { return p.length; });
      if (!palavras.length) { linhas.push(''); return; }
      var atual = '';
      palavras.forEach(function (p) {
        var tenta = atual ? atual + ' ' + p : p;
        if (!atual || medir(tenta) <= largura) {
          if (!atual && medir(p) > largura) {
            // palavra maior que a linha: parte por letras
            var pedaco = '';
            for (var i = 0; i < p.length; i++) {
              if (pedaco && medir(pedaco + p[i]) > largura) { linhas.push(pedaco); pedaco = ''; }
              pedaco += p[i];
            }
            atual = pedaco;
          } else atual = tenta;
        } else { linhas.push(atual); atual = p; }
      });
      linhas.push(atual);
    });
    return linhas;
  }

  // Desenha o cartão no contexto (em unidades lógicas: quem chama já aplicou a escala de pixels).
  // [grade] = o cartão da lista (com a etiqueta do assunto); sem ela = a imagem exportada, limpa.
  function desenharCartao(ctx, card, w, h, fonte, grade) {
    var g = geometria(w);
    var fundo = ctx.createLinearGradient(0, 0, w, h);
    fundo.addColorStop(0, card.cor1);
    fundo.addColorStop(1, card.cor2);
    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, w, h);
    // círculos decorativos (o grande embaixo à direita, o pequeno em cima à esquerda)
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.arc(w + 20 * g.s - g.circG / 2, h + 20 * g.s - g.circG / 2, g.circG / 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.arc(-10 * g.s + g.circP / 2, -10 * g.s + g.circP / 2, g.circP / 2, 0, Math.PI * 2); ctx.fill();

    var largura = w - 2 * g.pad;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    // de baixo para cima: o espaço final, a referência, o respiro e o texto
    var base = h - g.pad - 4 * g.s - (grade ? 13 : 0);
    var ch = g.fTag * 1.3 + 6 * g.s; // a altura da etiqueta do assunto (só na grade)
    // Texto comprido demais para o cartão (os de Eventos, no quadradinho da grade): a letra diminui até
    // caber abaixo da etiqueta, em vez de passar por cima dela. Nos formatos de exportação tudo cabe no
    // tamanho do app (conferido no teste), então lá nada muda.
    var topoLivre = grade ? g.pad + ch + 6 * g.s : g.pad;
    function montar(k) {
      ctx.font = 'italic 400 ' + g.fRef * k + 'px ' + fonte;
      var ref = card.referencia ? quebrar(function (t) { return ctx.measureText(t).width; }, card.referencia, largura) : [];
      ctx.font = '500 ' + g.fTexto * k + 'px ' + fonte;
      var txt = quebrar(function (t) { return ctx.measureText(t).width; }, card.texto, largura);
      return { k: k, ref: ref, txt: txt, altura: ref.length * 1.25 * g.fRef * k + 6 * g.s * k + txt.length * 1.45 * g.fTexto * k };
    }
    var m = montar(1);
    for (var t = 0; t < 12 && base - m.altura < topoLivre && m.k > 0.55; t++) m = montar(m.k * 0.92);
    var fRef = g.fRef * m.k, fTexto = g.fTexto * m.k;
    ctx.font = 'italic 400 ' + fRef + 'px ' + fonte;
    var alturaRef = 1.25 * fRef;
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    var y = base - m.ref.length * alturaRef;
    m.ref.forEach(function (l, i) { ctx.fillText(l, g.pad, y + (i + 0.5) * alturaRef); });
    y -= 6 * g.s * m.k;
    ctx.font = '500 ' + fTexto + 'px ' + fonte;
    var alturaTexto = 1.45 * fTexto;
    y -= m.txt.length * alturaTexto;
    ctx.fillStyle = '#FFFFFF';
    m.txt.forEach(function (l, i) { ctx.fillText(l, g.pad, y + (i + 0.5) * alturaTexto); });

    if (grade) {
      // a etiqueta do assunto, no canto de cima à direita
      ctx.font = 'bold ' + g.fTag + 'px ' + fonte;
      var tw = ctx.measureText(card.assunto).width;
      var cw = tw + 18 * g.s;
      var cx = w - g.pad - cw, cy = g.pad;
      var r = ch / 2;
      ctx.beginPath();
      ctx.moveTo(cx + r, cy); ctx.lineTo(cx + cw - r, cy); ctx.arc(cx + cw - r, cy + r, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(cx + r, cy + ch); ctx.arc(cx + r, cy + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
      ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(card.assunto, cx + 9 * g.s, cy + ch / 2);
    }
  }
  // A foto no quadro do formato (sem texto, como a imagem pronta do app).
  function desenharFoto(ctx, img, w, h) {
    var c = cobrir(img.naturalWidth || img.width, img.naturalHeight || img.height, w, h);
    ctx.drawImage(img, c.dx, c.dy, c.dw, c.dh);
  }

  var logica = { itensDe: itensDe, filtrar: filtrar, assuntosDe: assuntosDe, contador: contador, nomeDoArquivo: nomeDoArquivo,
    cobrir: cobrir, geometria: geometria, quebrar: quebrar, desenharCartao: desenharCartao, desenharFoto: desenharFoto };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logica; return; }

  // ── A tela ──────────────────────────────────────────────────────────────────
  var caixa = document.getElementById('postagens-app');
  if (!caixa) return;
  var dados = null, itens = [], estado = { cat: '', tag: '' };
  var ACENTO = '#1A3A5C';

  function e(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fonte() {
    try { return getComputedStyle(document.body).fontFamily || "'PT Serif', Georgia, serif"; } catch (x) { return "'PT Serif', Georgia, serif"; }
  }
  // as fotos inteiras só são baixadas quando a pessoa abre uma (a grade usa as miniaturas)
  var fotos = {};
  function carregarFoto(url) {
    if (!fotos[url]) {
      fotos[url] = new Promise(function (ok, falhou) {
        var img = new Image();
        img.onload = function () { ok(img); };
        img.onerror = function () { delete fotos[url]; falhou(new Error('foto')); };
        img.src = url;
      });
    }
    return fotos[url];
  }
  // um canvas do tamanho lógico w×h, nítido na tela (ou no tamanho exato da rede, com [px])
  function canvasDo(item, w, h, px, grade, img) {
    var c = document.createElement('canvas');
    c.width = Math.round(w * px); c.height = Math.round(h * px);
    var ctx = c.getContext('2d');
    ctx.scale(px, px);
    if (item.tipo === 'foto') desenharFoto(ctx, img, w, h);
    else desenharCartao(ctx, item, w, h, fonte(), grade);
    return c;
  }
  var nitidez = Math.min(2, Math.max(1, raiz.devicePixelRatio || 1));

  function chip(txt, ativo, attrs) {
    var estilo = ativo ? 'background:' + ACENTO + ';color:#fff;border:1px solid ' + ACENTO + ';' : 'background:transparent;color:inherit;';
    return '<button type="button" ' + attrs + ' class="pg-chip rounded-full px-3 py-1 border border-borda text-sm' + (ativo ? ' font-semibold' : ' text-texto-sec') + '" style="' + estilo + '">' + e(txt) + '</button>';
  }

  function desenhar() {
    if (!dados) return;
    var lista = filtrar(itens, estado.cat, estado.tag);
    var tags = assuntosDe(dados, estado.cat);
    var h = '<div class="flex flex-wrap items-center gap-3 mb-3">' +
      '<label class="font-semibold text-sm" for="postagens-categoria">Categoria</label>' +
      '<select id="postagens-categoria" class="border border-borda rounded-lg px-3 py-2 text-sm bg-white text-texto" style="max-width:100%;">' +
      '<option value=""' + (estado.cat ? '' : ' selected') + '>Todos</option>' +
      dados.categorias.map(function (c) { return '<option value="' + e(c.nome) + '"' + (estado.cat === c.nome ? ' selected' : '') + '>' + e(c.nome) + '</option>'; }).join('') +
      '</select></div>';
    if (tags.length) {
      h += '<div class="pg-chips mb-3">' + chip('Todos', !estado.tag, 'data-tag=""') +
        tags.map(function (t) { return chip(t, estado.tag === t, 'data-tag="' + e(t) + '"'); }).join('') + '</div>';
    }
    h += '<div class="flex items-center justify-between mb-2"><span class="font-bold text-sm">' + contador(lista.length) + '</span>' +
      '<span class="text-xs text-texto-sec">toque para exportar</span></div>';
    if (!lista.length) h += '<p class="text-texto-sec text-center py-12">Nenhuma postagem nesta categoria.</p>';
    else {
      h += '<div class="pg-grade">' + lista.map(function (c) {
        var i = itens.indexOf(c);
        if (c.tipo === 'foto') {
          return '<button type="button" class="pg-card" data-item="' + i + '" aria-label="' + e('Foto: ' + c.assunto) + '">' +
            '<img src="' + e(c.mini) + '" alt="" loading="lazy" decoding="async"/>' +
            '<span class="pg-etiqueta">' + e(c.assunto) + '</span></button>';
        }
        return '<button type="button" class="pg-card" data-item="' + i + '" aria-label="' + e(c.assunto + ': ' + c.texto.replace(/\n/g, ' ') + (c.referencia ? ' — ' + c.referencia : '')) + '"></button>';
      }).join('') + '</div>';
    }
    caixa.innerHTML = h;
    // os cartões são desenhados como no app (170 px lógicos = escala 1); as fotos já vêm no <img>
    var botoes = caixa.querySelectorAll('[data-item]');
    for (var k = 0; k < botoes.length; k++) {
      var item = itens[+botoes[k].getAttribute('data-item')];
      if (item.tipo !== 'foto') botoes[k].appendChild(canvasDo(item, 170, 170, nitidez, true));
    }
  }

  // ── A folha com a prévia ao vivo (o _FormatoSheet do app) ───────────────────
  var podeCompartilhar = (function () {
    try { return !!(navigator.canShare && typeof File === 'function' && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] })); } catch (x) { return false; }
  })();

  function abrirFolha(item, img) {
    fecharFolha();
    var sel = 0;
    var foto = item.tipo === 'foto';
    var fundo = document.createElement('div');
    fundo.id = 'postagens-folha';
    fundo.setAttribute('role', 'dialog');
    fundo.setAttribute('aria-modal', 'true');
    fundo.setAttribute('aria-label', 'Exportar postagem');
    fundo.innerHTML = '<div class="pg-folha bg-white text-texto"></div>';
    document.body.appendChild(fundo);
    var folha = fundo.firstChild;
    function icone(f, ativo) {
      var a = f.w / f.h, mw = 28, mh = 38, w, h;
      if (a >= 1) { w = mw; h = Math.min(mh, Math.max(8, mw / a)); } else { h = mh; w = Math.min(mw, Math.max(8, mh * a)); }
      var cor = ativo ? '#fff' : ACENTO;
      return '<span style="width:' + mw + 'px;height:' + mh + 'px;display:flex;align-items:center;justify-content:center;">' +
        '<span style="width:' + w + 'px;height:' + h + 'px;border:1.8px solid ' + cor + ';border-radius:3px;background:' + (ativo ? 'rgba(255,255,255,.2)' : 'rgba(26,58,92,.10)') + ';"></span></span>';
    }
    function pintar() {
      var f = dados.formatos[sel];
      folha.innerHTML =
        '<div class="flex items-center justify-between mb-2"><span class="font-bold">' + e(foto ? 'Foto · ' + item.assunto : item.assunto) + '</span>' +
        '<button type="button" data-folha="fechar" aria-label="Fechar" class="text-2xl leading-none px-2" style="cursor:pointer;background:transparent;border:none;color:inherit;">×</button></div>' +
        '<div class="pg-previa"></div>' +
        '<div class="pg-formatos">' + dados.formatos.map(function (x, i) {
          var ativo = i === sel;
          return '<button type="button" data-formato="' + i + '" class="pg-formato border border-borda" style="' +
            (ativo ? 'background:' + ACENTO + ';color:#fff;border-color:' + ACENTO + ';' : 'background:transparent;color:inherit;') + '">' +
            icone(x, ativo) + '<span class="text-xs font-bold">' + e(x.rotulo) + '</span>' +
            '<span style="font-size:.6rem;opacity:.7;white-space:nowrap;">' + e(x.tamanho) + '</span></button>';
        }).join('') + '</div>' +
        '<p class="text-center text-xs text-texto-sec mt-2">' + e(f.rede) + '</p>' +
        '<div class="pg-acoes">' +
        (podeCompartilhar ? '<button type="button" data-folha="compartilhar" class="font-semibold" style="background:transparent;color:inherit;border:1px solid ' + ACENTO + ';">Compartilhar</button>' : '') +
        (foto ? '' : '<button type="button" data-folha="copiar" class="font-semibold" style="background:transparent;color:inherit;border:1px solid ' + ACENTO + ';">Copiar o texto</button>') +
        '<button type="button" data-folha="baixar" class="font-semibold" style="background:' + ACENTO + ';color:#fff;border:none;">Baixar a imagem</button>' +
        '</div>' +
        '<p id="postagens-folha-aviso" class="text-center text-sm font-semibold mt-2" role="status" style="min-height:1.25rem;"></p>';
      // a prévia do formato escolhido, sem a etiqueta (como sai a imagem)
      folha.querySelector('.pg-previa').appendChild(canvasDo(item, f.w, f.h, nitidez, false, img));
    }
    function avisoFolha(msg) { var a = document.getElementById('postagens-folha-aviso'); if (a) a.textContent = msg; }
    function imagem(cb) {
      var f = dados.formatos[sel];
      // a foto sai em JPEG (em PNG uma foto de 1080×1920 passaria de 3 MB); o cartão, em PNG como no app
      canvasDo(item, f.w, f.h, f.dpr, false, img).toBlob(function (b) { cb(b, nomeDoArquivo(item, f)); }, foto ? 'image/jpeg' : 'image/png', 0.92);
    }
    fundo.addEventListener('click', function (ev) {
      if (ev.target === fundo) return fecharFolha();
      var b = ev.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-formato')) { sel = +b.getAttribute('data-formato'); return pintar(); }
      var acao = b.getAttribute('data-folha');
      var texto = foto ? '' : item.texto + '\n' + item.referencia;
      if (acao === 'fechar') return fecharFolha();
      if (acao === 'baixar') {
        imagem(function (blob, nome) {
          if (!blob) return avisoFolha('Não consegui gerar a imagem.');
          var url = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
          avisoFolha('Imagem baixada: ' + nome);
        });
      } else if (acao === 'copiar') {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(texto).then(function () { avisoFolha('Texto copiado.'); }, function () { avisoFolha(texto); });
        } else avisoFolha(texto);
      } else if (acao === 'compartilhar') {
        imagem(function (blob, nome) {
          if (!blob) return avisoFolha('Não consegui gerar a imagem.');
          var arq = new File([blob], nome, { type: blob.type || 'image/png' });
          var pedido = { files: [arq] };
          if (texto) pedido.text = texto;
          navigator.share(pedido).catch(function () {});
        });
      }
    });
    fecharFolha.tecla = function (ev) { if (ev.key === 'Escape') fecharFolha(); };
    document.addEventListener('keydown', fecharFolha.tecla);
    pintar();
    var fechar = folha.querySelector('[data-folha="fechar"]');
    if (fechar) fechar.focus();
  }
  function fecharFolha() {
    var f = document.getElementById('postagens-folha');
    if (f) f.remove();
    if (fecharFolha.tecla) { document.removeEventListener('keydown', fecharFolha.tecla); fecharFolha.tecla = null; }
  }

  caixa.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-tag')) { estado.tag = b.getAttribute('data-tag'); return desenhar(); }
    if (!b.hasAttribute('data-item')) return;
    var item = itens[+b.getAttribute('data-item')];
    if (item.tipo !== 'foto') return abrirFolha(item);
    b.style.opacity = '0.6';
    carregarFoto(item.arquivo).then(function (img) { b.style.opacity = ''; abrirFolha(item, img); },
      function () { b.style.opacity = ''; });
  });
  caixa.addEventListener('change', function (ev) {
    if (ev.target && ev.target.id === 'postagens-categoria') { estado.cat = ev.target.value; estado.tag = ''; desenhar(); }
  });

  var pronto = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  // a letra do site precisa estar carregada antes de desenhar no canvas
  var carregaLetra = (document.fonts && document.fonts.load) ? document.fonts.load('16px "PT Serif"').catch(function () {}) : Promise.resolve();
  fetch(caixa.getAttribute('data-dados'))
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (j) { dados = j; itens = itensDe(j); return Promise.all([pronto, carregaLetra]); })
    .then(desenhar)
    .catch(function () { caixa.innerHTML = '<p class="text-texto-sec">Não foi possível carregar as postagens. Tente recarregar a página.</p>'; });
})(typeof window !== 'undefined' ? window : globalThis);
