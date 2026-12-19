// mapa_ga.js — o mapa do ConecAteu e dos Classificados do site (19/12/2026).
//
// É a página do mapa do app (projeto do app, assets/leaflet/conecateu.html) trocada de "página dentro do app que
// conversa com o Dart pela Ponte" para "pedaço de página do site que conversa com o script dele por funções".
// As mesmas peças: os servidores de mapa da planilha de links (o primeiro entra ligado), o ponto azul com o círculo
// de precisão, o alvo do modo marcar, os 9 pinos desenhados em SVG (os desenhos vêm do app, pelo gerador), os
// nomes por cima da foto de satélite e o "até que zoom a foto existe aqui" (FonteMapa.zoomMaximoDaFoto do app).
// O Leaflet vem do próprio site (/assets/leaflet/), nunca de CDN — a mesma regra do app.
// Nenhum endereço escrito aqui: todos chegam da configuração da página (tool/site_conecateu_classificados.dart).
(function (raiz) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ── Os pinos (conecateu.html: DESENHOS e porPino) ───────────────────────────
  // Três famílias: vermelho para perigo, amarelo para neutro e verde para seguro.
  function corDoPino(estilo) {
    estilo = String(estilo || '');
    return estilo.indexOf('perigo') === 0 ? '#D32F2F' : estilo.indexOf('neutro') === 0 ? '#F9A825' : '#2E7D32';
  }
  function svgDoPino(desenhos, estilo, tamanho) {
    var d = desenhos[estilo];
    if (!d) return '';
    var t = tamanho || 28;
    return '<svg viewBox="0 0 24 24" width="' + t + '" height="' + t + '" fill="' + corDoPino(estilo) +
      '" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.5));vertical-align:middle" aria-hidden="true">' + d + '</svg>';
  }

  // ── Até que zoom a foto de satélite existe aqui (mapa_offline.dart) ─────────
  // A Esri responde 200 com um quadradinho cinza ("Map data not yet available") onde não há foto naquele zoom.
  // O app olha os bytes no Dart; aqui o servidor manda Access-Control-Allow-Origin: *, então o navegador também
  // pode olhar: o arquivo conhecido (2.521 bytes) ou a regra dele — 80% ou mais dos pontos em rgb(204,204,204).
  function quadradinho(lat, lon, z) {
    var n = Math.pow(2, z);
    var x = Math.min(n - 1, Math.max(0, Math.floor((lon + 180) / 360 * n)));
    var rad = lat * Math.PI / 180;
    var y = Math.min(n - 1, Math.max(0, Math.floor((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n)));
    return { x: x, y: y };
  }
  function urlDoQuadradinho(modelo, z, x, y) {
    return String(modelo).replace('{z}', z).replace('{x}', x).replace('{y}', y);
  }
  function cinzaDeVazio(blob) {
    if (!raiz.createImageBitmap || !raiz.document) return Promise.resolve(false);
    return raiz.createImageBitmap(blob).then(function (im) {
      if (im.width < 8 || im.height < 8) return false;
      var c = raiz.document.createElement('canvas');
      c.width = im.width; c.height = im.height;
      var g = c.getContext('2d');
      g.drawImage(im, 0, 0);
      var px = g.getImageData(0, 0, im.width, im.height).data, cinza = 0, olhados = 0;
      for (var y = 0; y < im.height; y += 4) {
        for (var x = 0; x < im.width; x += 4) {
          var i = (y * im.width + x) * 4;
          olhados++;
          if (Math.abs(px[i] - 204) <= 3 && Math.abs(px[i + 1] - 204) <= 3 && Math.abs(px[i + 2] - 204) <= 3) cinza++;
        }
      }
      return olhados > 0 && cinza / olhados >= 0.80;
    }).catch(function () { return false; });
  }
  function semImagem(blob) {
    if (blob.size === 2521) return Promise.resolve(true);
    if (blob.size > 20000) return Promise.resolve(false);
    return cinzaDeVazio(blob);
  }
  // Do 19 para o 17, parando no primeiro acerto. Sem rede: o piso (o lado seguro).
  function zoomMaximoDaFoto(modelo, lat, lon, teto, piso) {
    teto = teto || 19; piso = piso || 17;
    if (!modelo) return Promise.resolve(piso);
    function tenta(z) {
      if (z <= piso) return Promise.resolve(piso);
      var q = quadradinho(lat, lon, z);
      var ctl = raiz.AbortController ? new raiz.AbortController() : null;
      var t = ctl ? setTimeout(function () { ctl.abort(); }, 6000) : 0;
      return fetch(urlDoQuadradinho(modelo, z, q.x, q.y), ctl ? { signal: ctl.signal } : undefined).then(function (r) {
        clearTimeout(t);
        if (r.status !== 200) return tenta(z - 1);
        return r.blob().then(semImagem).then(function (vazio) { return vazio ? tenta(z - 1) : z; });
      }, function () { clearTimeout(t); return piso; });
    }
    return tenta(teto);
  }

  // ── O mapa ──────────────────────────────────────────────────────────────────
  // ganchos: aoCamada(nome), aoToque(lat, lon) [clique no modo marcar], aoContexto(lat, lon) [toque longo /
  // botão direito], aoPino(id), aoMover(lat, lon, zoom)
  function criar(div, ganchos) {
    ganchos = ganchos || {};
    var L = raiz.L;
    var mapa = L.map(div, { zoomControl: true, attributionControl: true }).setView([-15.78, -47.93], 4);
    var avisoEl = raiz.document.createElement('div');
    avisoEl.style.cssText = 'position:absolute;left:12px;right:12px;top:12px;z-index:1000;background:rgba(20,20,20,.88);' +
      'color:#fff;padding:10px 12px;border-radius:10px;font-size:13px;line-height:1.4;display:none;';
    div.appendChild(avisoEl);
    function aviso(txt) {
      if (!txt) { avisoEl.style.display = 'none'; return; }
      avisoEl.innerHTML = txt; avisoEl.style.display = 'block';
    }

    var camadas = {}, falhas = {}, ordem = [], atual = '';
    function contar(nome, msg) { if (++falhas[nome] > 6 && mapa.hasLayer(camadas[nome])) aviso(msg); }
    // [{nome, url, max, maxNativo, cred}] — o primeiro entra ligado.
    function usarProvedores(lista) {
      Object.keys(camadas).forEach(function (n) { mapa.removeLayer(camadas[n]); });
      camadas = {}; falhas = {}; ordem = []; atual = '';
      if (!lista || !lista.length) { aviso('Nenhum servidor de mapa na planilha de links do app.'); return; }
      lista.forEach(function (p) {
        ordem.push(p.nome);
        camadas[p.nome] = L.tileLayer(p.url, {
          maxZoom: p.max || 19, maxNativeZoom: p.maxNativo || p.max || 19,
          attribution: p.cred || '&copy; OpenStreetMap'
        });
        falhas[p.nome] = 0;
        camadas[p.nome].on('tileerror', function () {
          contar(p.nome, '<b>' + esc(p.nome) + '</b> não está respondendo. Troque de mapa no seletor — ou veja se há internet.');
        });
        camadas[p.nome].on('tileload', function () { if (falhas[p.nome] > 0) { falhas[p.nome] = 0; aviso(''); } });
      });
      camadas[lista[0].nome].addTo(mapa);
      atual = lista[0].nome;
      if (ganchos.aoCamada) ganchos.aoCamada(atual);
    }
    function escolherCamada(nome) {
      if (!camadas[nome]) return;
      Object.keys(camadas).forEach(function (n) { if (n !== nome && mapa.hasLayer(camadas[n])) mapa.removeLayer(camadas[n]); });
      if (!mapa.hasLayer(camadas[nome])) camadas[nome].addTo(mapa);
      falhas[nome] = 0; aviso('');
      atual = nome;
      if (ganchos.aoCamada) ganchos.aoCamada(nome);
    }
    function limitarZoomNativo(nome, z) {
      var c = camadas[nome];
      if (!c || !z) return;
      c.options.maxNativeZoom = z;
      if (mapa.hasLayer(c)) c.redraw();
    }

    // onde você está
    var marcador = null, circulo = null;
    var iconeEu = L.divIcon({ className: '', iconSize: [16, 16], iconAnchor: [8, 8],
      html: '<div style="width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-sizing:border-box;' +
        'box-shadow:0 0 0 1px rgba(0,0,0,.35),0 1px 4px rgba(0,0,0,.4)"></div>' });
    function porEu(lat, lon, precisaoM) {
      if (marcador) mapa.removeLayer(marcador);
      if (circulo) mapa.removeLayer(circulo);
      if (precisaoM && precisaoM > 0) {
        circulo = L.circle([lat, lon], { radius: precisaoM, color: '#1a73e8', weight: 1, fillColor: '#1a73e8', fillOpacity: 0.15 }).addTo(mapa);
      }
      marcador = L.marker([lat, lon], { icon: iconeEu, interactive: false }).addTo(mapa);
    }
    function centralizarEm(lat, lon, zoom) { mapa.setView([lat, lon], zoom || 17); }
    function irPara(lat, lon, precisaoM, zoom) { porEu(lat, lon, precisaoM); mapa.setView([lat, lon], zoom || 15); }

    // pontos com raio em metros de verdade (os anúncios dos Classificados)
    var camadaPessoas = L.layerGroup().addTo(mapa);
    function limparPessoas() { camadaPessoas.clearLayers(); }
    function porPessoa(lat, lon, nome, raioM, cor) {
      cor = cor || '#7E57C2';
      L.circle([lat, lon], { radius: raioM || 2000, color: cor, weight: 1.5, opacity: 0.75, fillColor: cor, fillOpacity: 0.12,
        interactive: false }).addTo(camadaPessoas);
      var ponto = L.marker([lat, lon], { interactive: false, icon: L.divIcon({ className: '', iconSize: [14, 14], iconAnchor: [7, 7],
        html: '<div style="width:14px;height:14px;border-radius:50%;border:2.5px solid #fff;box-sizing:border-box;background:' + cor +
          ';box-shadow:0 0 0 1px rgba(0,0,0,.3),0 1px 3px rgba(0,0,0,.35)"></div>' }) }).addTo(camadaPessoas);
      ponto.bindTooltip(esc(nome), { permanent: true, direction: 'top', offset: [0, -9], className: 'ga-rotulo' });
    }
    function enquadrarPessoas() {
      var cs = camadaPessoas.getLayers();
      if (!cs.length) return;
      var grupo = L.featureGroup(cs);
      if (marcador) grupo.addLayer(marcador);
      mapa.fitBounds(grupo.getBounds().pad(0.15), { maxZoom: 16 });
    }

    // o modo marcar (o toque comum devolve a coordenada) e o alvo
    var marcando = false, alvo = null;
    function limparAlvo() { if (alvo) { mapa.removeLayer(alvo); alvo = null; } }
    function modoMarcar(ligado) { marcando = !!ligado; if (!marcando) limparAlvo(); div.style.cursor = marcando ? 'crosshair' : ''; }
    function porAlvo(lat, lon) {
      limparAlvo();
      alvo = L.marker([lat, lon], { interactive: false, icon: L.divIcon({ className: '', iconSize: [22, 22], iconAnchor: [11, 11],
        html: '<div style="width:22px;height:22px;border-radius:50%;background:rgba(229,57,53,.25);border:3px solid #E53935;' +
          'box-sizing:border-box;box-shadow:0 0 0 1px rgba(255,255,255,.9),0 2px 6px rgba(0,0,0,.4)"></div>' }) }).addTo(mapa);
    }

    // os nomes e as divisas por cima da foto: [{url, max}]; lista vazia tira tudo
    var sobreposicoes = [];
    function usarSobreposicoes(lista) {
      sobreposicoes.forEach(function (c) { mapa.removeLayer(c); });
      sobreposicoes = [];
      (lista || []).forEach(function (s) {
        sobreposicoes.push(L.tileLayer(s.url, { maxZoom: 19, maxNativeZoom: s.max || 19, pane: 'overlayPane', opacity: 1 }).addTo(mapa));
      });
    }

    // os pinos do ConecAteu
    var camadaPinos = L.layerGroup().addTo(mapa);
    function limparPinos() { camadaPinos.clearLayers(); }
    function porPino(desenhos, lat, lon, estilo, rotulo, id) {
      var svg = svgDoPino(desenhos, estilo, 28);
      if (!svg) return;
      var p = L.marker([lat, lon], { icon: L.divIcon({ className: '', html: svg, iconSize: [28, 28], iconAnchor: [14, 14] }) })
        .addTo(camadaPinos);
      if (rotulo) p.bindTooltip(esc(rotulo), { permanent: true, direction: 'top', offset: [0, -14], className: 'ga-rotulo' });
      if (id) {
        // toque curto E longo abrem a mesma ficha — e o toque não segue para o mapa (senão punha outro pino atrás)
        var abrir = function (e) { L.DomEvent.stopPropagation(e); if (e.originalEvent && e.originalEvent.preventDefault) e.originalEvent.preventDefault(); if (ganchos.aoPino) ganchos.aoPino(id); };
        p.on('click', abrir);
        p.on('contextmenu', abrir);
      }
    }

    mapa.on('contextmenu', function (e) { if (ganchos.aoContexto) ganchos.aoContexto(e.latlng.lat, e.latlng.lng); });
    mapa.on('click', function (e) {
      if (!marcando) return;
      porAlvo(e.latlng.lat, e.latlng.lng);
      if (ganchos.aoToque) ganchos.aoToque(e.latlng.lat, e.latlng.lng);
    });
    mapa.on('moveend', function () {
      if (ganchos.aoMover) { var c = mapa.getCenter(); ganchos.aoMover(c.lat, c.lng, mapa.getZoom()); }
    });

    return {
      mapa: mapa, aviso: aviso, usarProvedores: usarProvedores, escolherCamada: escolherCamada,
      camadaAtual: function () { return atual; }, nomes: function () { return ordem.slice(); },
      limitarZoomNativo: limitarZoomNativo, porEu: porEu, centralizarEm: centralizarEm, irPara: irPara,
      limparPessoas: limparPessoas, porPessoa: porPessoa, enquadrarPessoas: enquadrarPessoas,
      modoMarcar: modoMarcar, porAlvo: porAlvo, limparAlvo: limparAlvo, usarSobreposicoes: usarSobreposicoes,
      limparPinos: limparPinos, porPino: porPino
    };
  }

  // O rótulo permanente (o "rotulo-pessoa" do app) — o CSS vai uma vez só, junto com o script.
  if (raiz.document && raiz.document.head && !raiz.document.getElementById('ga-mapa-css')) {
    var st = raiz.document.createElement('style');
    st.id = 'ga-mapa-css';
    st.textContent = '.ga-rotulo{background:rgba(20,20,20,.82);color:#fff;border:0;border-radius:6px;padding:2px 6px;font-size:11px;' +
      'font-weight:600;box-shadow:none}.ga-rotulo::before{display:none}' +
      // o mapa num "andar" só dele: sem isto as peças do Leaflet (z-index até 1000) passam por cima do cabeçalho fixo
      // e dos menus do site
      '.ga-mapa{position:relative;isolation:isolate;z-index:0;background:#e8eef4}';
    raiz.document.head.appendChild(st);
  }

  var api = { criar: criar, esc: esc, corDoPino: corDoPino, svgDoPino: svgDoPino, quadradinho: quadradinho,
    urlDoQuadradinho: urlDoQuadradinho, zoomMaximoDaFoto: zoomMaximoDaFoto };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.GaMapa = api;
})(typeof window !== 'undefined' ? window : globalThis);
