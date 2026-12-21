// ═══════════════════════════════════════════════════════════════════════════
//  SITE › O ANÚNCIO DA LATERAL ESQUERDA (19/12/2026)
//
//  Pedido dele: "quero que o site tenha ads... pra eu ganhar dinheiro... iria ser na parte lateral
//  esquerda" — "a lateral direita do site ficou com os botões de redes sociais e a parte esquerda
//  comportará os adsense... adsense vertical". E: "só vai aparecer adsense se a pessoa acessar via
//  computador... se o formato da tela da pessoa for de celular... não permite visualização".
//
//  • Só aparece com espaço de verdade: à ESQUERDA da coluna do cabeçalho (header .max-w-6xl), onde a
//    barra das redes fica do lado de lá. O maior que couber: 300 × 600, 160 × 600 ou 120 × 600; sem espaço, nem carrega o
//    script do anúncio (celular, tablet, notebook estreito).
//  • Fica parado abaixo do cabeçalho, sempre no mesmo lugar (pode ficar sobre a parte esquerda do
//    rodapé, que ali está vazia — pedido dele).
//  • A configuração vem de /assets/anuncios_config.json, feito por tool/site_anuncios.dart a partir da
//    planilha de links do app (modo teste | adsense | desligado). Este arquivo é a FONTE: o gerador
//    copia para o site (assets/anuncios.js).
//      – teste: o bloco de EXEMPLO do Google (Google Publisher Tag), que mostra anúncio sem conta e
//        não paga nada; pedido sem cookies (limitedAds), para não precisar de aviso de cookies;
//      – adsense: o bloco vertical da conta dele (ca-pub-… e data-ad-slot).
//  • 21/12/2026, decisão dele ("Formato menor"): janela baixa demais para o vertical PARADO (600 de altura +
//    o rótulo, abaixo do cabeçalho) — o caso da tela dele com 110% de zoom — pede um anúncio MAIS BAIXO, de
//    250: 300 × 250 se couber 300 de largura, 160 × 250 com 160, 120 × 240 com 120. Sem altura nem para ele,
//    não aparece. Junto, o site andou um pouco para a direita (assets/custom.css), para a lateral esquerda
//    aguentar um nível de zoom a mais.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (window.__gaAnuncios) return; // a troca de página do site (SPA) não recarrega os scripts
  window.__gaAnuncios = true;

  var TOPO = 130;            // o mesmo topo da barra das redes, do outro lado
  var ALTURA = 600;          // o vertical (o que mais rende)
  var ALTURA_BAIXA = 250;    // o formato menor, quando a janela é baixa para o vertical (21/12/2026)
  var ROTULO = 18;           // a linha "Publicidade" em cima
  var COLADO = 4;            // distância até a linha do conteúdo: a MESMA da barra das redes, do outro lado
  var FOLGA = 4;             // respiro mínimo até a borda da tela (21/12/2026: era 8 — com 4, a janela dele em 110% ganha o 160 de largura)
  var aside = null, larguraEscolhida = 0, alturaEscolhida = ALTURA, carregado = false, cfg = null, chegou = false;

  // Sem anúncio (bloqueador de anúncios, proteção contra rastreamento do navegador, script que não
  // carregou ou nada para mostrar): some TAMBÉM o rótulo "Publicidade" — nada de caixa vazia.
  function semAnuncio() { if (aside && !chegou) aside.style.visibility = 'hidden'; }

  // 21/12/2026 ("no firefox o termo 'publicidade' aparece e desaparece rapidamente"): o espaço nasce
  // INVISÍVEL e só aparece quando o anúncio de fato chega — com o anúncio bloqueado (a proteção contra
  // rastreamento do Firefox, por exemplo), nada pisca.
  function revelar() { chegou = true; if (aside) aside.style.visibility = 'visible'; }

  function larguraQueCabe() {
    if (window.innerWidth < 768 || !alturaQueCabe()) return 0; // sem altura nem para o menor: nem carrega
    var cnt = document.querySelector('header .max-w-6xl') || document.querySelector('header > div');
    if (!cnt) return 0;
    var livre = cnt.getBoundingClientRect().left - COLADO - FOLGA;
    if (livre >= 300) return 300;   // "half page" (300 × 600): o vertical que mais rende
    if (livre >= 160) return 160;
    if (livre >= 120) return 120;
    return 0;
  }

  function criar(largura) {
    aside = document.createElement('aside');
    aside.id = 'ga-anuncio-esq';
    aside.setAttribute('aria-label', 'Publicidade');
    aside.style.cssText = 'position:fixed;z-index:48;display:none;visibility:hidden;width:' + largura + 'px;';
    var rotulo = document.createElement('div');
    rotulo.textContent = 'Publicidade';
    rotulo.style.cssText = 'height:' + ROTULO + 'px;font-size:.62rem;letter-spacing:.08em;text-transform:uppercase;' +
      'color:#8B8B8B;text-align:center;font-family:sans-serif;';
    var vaga = document.createElement('div');
    vaga.id = 'ga-anuncio-esq-vaga';
    vaga.style.cssText = 'width:' + largura + 'px;height:' + alturaEscolhida + 'px;text-align:center;';
    aside.appendChild(rotulo);
    aside.appendChild(vaga);
    document.body.appendChild(aside);
    return vaga;
  }

  function posicionar() {
    if (!aside) return;
    var cnt = document.querySelector('header .max-w-6xl') || document.querySelector('header > div');
    var largura = larguraQueCabe();
    if (!cnt || largura < larguraEscolhida) { aside.style.display = 'none'; return; }
    var esquerda = cnt.getBoundingClientRect().left;
    // 19/12/2026, pedido dele: a borda DIREITA do anúncio alinhada à linha do conteúdo, na mesma
    // distância que as redes ficam da linha da direita (espelho da barra social)
    aside.style.left = Math.round(esquerda - COLADO - larguraEscolhida) + 'px';
    // 19/12/2026, pedido dele: NÃO sobe no fim da página — "não vejo problema do adsense mostrar em
    // cima da parte esquerda do rodapé pois lá não atrapalha em nada". Fica sempre no mesmo lugar.
    // o anúncio já carregado não muda de tamanho: se a janela ficou baixa demais para ele, some
    if (alturaQueCabe() < alturaEscolhida) { aside.style.display = 'none'; return; }
    // tela baixa (notebook): sobe até logo abaixo do cabeçalho para caber INTEIRO (anúncio cortado
    // não conta e fica feio)
    var alto = alturaEscolhida + ROTULO;
    var topo = Math.max(topoMinimo(), Math.min(TOPO, window.innerHeight - 8 - alto));
    aside.style.top = topo + 'px';
    aside.style.display = 'block';
  }

  // O primeiro ponto livre embaixo do cabeçalho (quando ele fica preso no alto da tela).
  function topoMinimo() {
    var h = document.querySelector('header');
    if (!h) return 8;
    var pos = getComputedStyle(h).position;
    return pos === 'fixed' || pos === 'sticky' ? Math.max(8, h.getBoundingClientRect().bottom + 8) : 8;
  }

  // A maior altura de anúncio que cabe INTEIRA abaixo do cabeçalho: o vertical (600) ou, numa janela
  // baixa (21/12/2026, "Formato menor"), o de 250. 0 = nem o menor cabe.
  function alturaQueCabe() {
    var livre = window.innerHeight - 8 - topoMinimo() - ROTULO;
    if (livre >= ALTURA) return ALTURA;
    if (livre >= ALTURA_BAIXA) return ALTURA_BAIXA;
    return 0;
  }

  function carregarScript(src, extra) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    s.onerror = semAnuncio;   // bloqueado ou fora do ar
    if (extra) extra(s);
    document.head.appendChild(s);
  }

  function amostraDeTeste() {
    var v = document.getElementById('ga-anuncio-esq-vaga');
    if (!v) return;
    v.innerHTML = '<div style="width:100%;height:100%;box-sizing:border-box;border:1px dashed #9aa4b0;background:#d9dde2;' +
      'color:#55606c;font:600 13px sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;">' +
      '<span>Anúncio de teste</span><span style="font-weight:400">' + larguraEscolhida + ' × ' + alturaEscolhida + '</span></div>';
    revelar();
  }

  function anuncioDeTeste(vaga) {
    carregarScript(cfg.testeScript);
    window.googletag = window.googletag || { cmd: [] };
    googletag.cmd.push(function () {
      // o bloco de exemplo do Google tem só 160 × 600 e 120 × 600: pede o maior que couber (sem sorteio).
      // Formato menor (21/12/2026): o tamanho escolhido e, de reserva, o 120 × 240 (o exemplo pode não ter).
      var tamanhos = alturaEscolhida >= ALTURA
        ? (larguraEscolhida >= 160 ? [[160, ALTURA]] : [[120, ALTURA]]) // o exemplo só tem 160 e 120 (sem 300 × 600)
        : [[larguraEscolhida, alturaEscolhida], [120, 240]];
      googletag.defineSlot(cfg.testeBloco, tamanhos, vaga.id).addService(googletag.pubads());
      // sem cookies (o script vem do endereço "limited ads" do Google — ver a planilha de links)
      googletag.pubads().setPrivacySettings({ limitedAds: true });
      googletag.pubads().addEventListener('slotRenderEnded', function (e) {
        if (e.isEmpty) {
          // 21/12/2026: o bloco de EXEMPLO do Google não tem os tamanhos do formato menor (120 × 240,
          // 160 × 250): no modo de teste, uma caixa "Anúncio de teste" do tamanho certo mostra o lugar e a
          // medida. No AdSense de verdade continua: sem anúncio, nem o rótulo.
          if (alturaEscolhida < ALTURA) { amostraDeTeste(); return; }
          semAnuncio(); return; // sem anúncio: nem o rótulo
        }
        revelar();
        ajustarAoAnuncio(e.size && e.size[0], e.size && e.size[1]);
      });
      googletag.enableServices();
      googletag.display(vaga.id);
    });
  }

  // O anúncio que veio pode ser mais estreito que o espaço (160 num espaço de 300): a coluna encolhe
  // para a largura dele e continua colada à linha do conteúdo, com o rótulo em cima dele. O mesmo com a
  // altura (um 120 × 240 numa vaga de 250).
  function ajustarAoAnuncio(largura, altura) {
    var vaga = document.getElementById('ga-anuncio-esq-vaga');
    if (altura && altura < alturaEscolhida) { alturaEscolhida = altura; vaga.style.height = altura + 'px'; }
    if (largura && largura < larguraEscolhida) {
      larguraEscolhida = largura;
      aside.style.width = largura + 'px';
      vaga.style.width = largura + 'px';
    }
    posicionar();
  }

  // O formato menor para a largura que cabe: 300 × 250 (o "retângulo médio", o que mais rende entre os
  // baixos), 160 × 250 ou 120 × 240.
  function tamanhoBaixo(largura) {
    if (largura >= 300) return [300, ALTURA_BAIXA];
    if (largura >= 160) return [160, ALTURA_BAIXA];
    return [120, 240];
  }

  function anuncioAdsense(vaga) {
    carregarScript(cfg.adsenseScript + '?client=' + encodeURIComponent(cfg.adsenseCliente), function (s) {
      s.crossOrigin = 'anonymous';
    });
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.cssText = 'display:inline-block;width:' + larguraEscolhida + 'px;height:' + alturaEscolhida + 'px;';
    ins.setAttribute('data-ad-client', cfg.adsenseCliente);
    ins.setAttribute('data-ad-slot', cfg.adsenseBloco);
    vaga.appendChild(ins);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
    // o AdSense marca data-ad-status no <ins>: "filled" = chegou (aparece), "unfilled" = não veio
    if (window.MutationObserver) {
      new MutationObserver(function (_, obs) {
        var st = ins.getAttribute('data-ad-status');
        if (st === 'filled') { revelar(); obs.disconnect(); } else if (st === 'unfilled') { semAnuncio(); obs.disconnect(); }
      }).observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    }
  }

  function talvezMostrar() {
    if (!cfg || carregado) { posicionar(); return; }
    var largura = larguraQueCabe();
    if (!largura) return; // sem espaço: nada carrega
    larguraEscolhida = largura;
    alturaEscolhida = alturaQueCabe();
    if (alturaEscolhida < ALTURA) { // janela baixa: o formato menor (21/12/2026)
      var t = tamanhoBaixo(largura);
      larguraEscolhida = t[0];
      alturaEscolhida = t[1];
    }
    carregado = true;
    var vaga = criar(larguraEscolhida);
    posicionar();
    if (cfg.modo === 'adsense') anuncioAdsense(vaga); else anuncioDeTeste(vaga);
    // se em 10 s nada chegou, o rótulo sai; no AdSense, o próprio Google marca data-ad-status="filled"
    setTimeout(function () {
      var ins = vaga.querySelector('ins.adsbygoogle');
      if (ins && ins.getAttribute('data-ad-status') === 'filled') revelar();
      semAnuncio();
    }, 10000);
  }

  function iniciar() {
    fetch('/assets/anuncios_config.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) {
        if (!c || c.modo === 'desligado') return;
        if (c.modo === 'adsense' && !(c.adsenseCliente && c.adsenseBloco)) return; // conta ainda não preenchida
        cfg = c;
        talvezMostrar();
      })
      .catch(function () { /* sem a configuração, o site segue sem anúncio */ });
    window.addEventListener('resize', talvezMostrar, { passive: true });
  }

  // 19/12/2026, pergunta dele: "a publicidade só roda por último né? pra não atrapalhar os crawlers e
  // robôs?" — sim: o anúncio só começa DEPOIS que a página terminou de carregar (texto, letras,
  // imagens) e o navegador ficou livre. Nada do anúncio disputa com o conteúdo.
  function quandoLivre() {
    if (window.requestIdleCallback) window.requestIdleCallback(iniciar, { timeout: 3000 });
    else setTimeout(iniciar, 1);
  }
  if (document.readyState === 'complete') quandoLivre();
  else window.addEventListener('load', quandoLivre, { once: true });
})();
