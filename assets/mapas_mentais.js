// mapas_mentais.js — os Mapas Mentais do site, iguais aos do app (19/12/2026).
// Gerado junto com as páginas por tool/site_mapas_mentais.dart (projeto do app); aqui só o que se mexe:
//   • o visor (o InteractiveViewer do app): arrastar, dois dedos ou a roda do mouse aproximam, dois toques
//     voltam ao começo; de 0,45× a 4,5× (a Nuvem: de 1× a 5×);
//   • o Plano Filosófico-Religioso e a Curva do Poder: os marcadores ENCOLHEM ao aproximar
//     (espectroFatorMarcador: 1 / escala^1,1, entre 0,18 e 1,5) e os termos do nível 2 aparecem a partir de 1,6×;
//   • a Órbita: as seis correntes giram (uma volta a cada 24 s), as cinco de fora no sentido contrário (0,55×)
//     e o Teísmo atravessa o arco de fora a cada 8 s — parado para quem pediu menos movimento no sistema;
//   • tocar num termo mostra a ficha embaixo (tocar de novo fecha); a Nuvem troca entre Clássica e Cruzada.
(function (raiz) {
  'use strict';
  var doc = raiz.document;
  var NIVEL2 = 1.6;

  function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fatorMarcador(e) { e = limitar(e, 0.45, 4.5); return limitar(1 / Math.pow(e, 1.1), 0.18, 1.5); }
  function mostraNivel(nivel, escala) { return nivel === 1 || escala >= NIVEL2; }

  // ── o visor ────────────────────────────────────────────────────────────────
  function Visor(caixa) {
    var svg = caixa.querySelector('svg'), palco = caixa.querySelector('.mm-palco');
    var vb = svg.viewBox.baseVal, W = vb.width, H = vb.height;
    var minimo = parseFloat(caixa.getAttribute('data-min')) || 0.45, maximo = parseFloat(caixa.getAttribute('data-max')) || 4.5;
    var s = 1, tx = 0, ty = 0, ouvintes = [];
    var dedos = {}, inicioToque = null, movido = false, ultimoToque = 0, ultimoPonto = null, pinca = null;

    function emSvg(cx, cy) {
      var m = svg.getScreenCTM();
      if (!m) return { x: 0, y: 0 };
      var p = svg.createSVGPoint(); p.x = cx; p.y = cy;
      return p.matrixTransform(m.inverse());
    }
    function escalaTela() { var m = svg.getScreenCTM(); return m ? m.a : 1; }
    function aplicar() {
      // a margem do app (boundaryMargin 160)
      var loX = Math.min(0, W - W * s) - 160, hiX = Math.max(0, W - W * s) + 160;
      var loY = Math.min(0, H - H * s) - 160, hiY = Math.max(0, H - H * s) + 160;
      tx = limitar(tx, loX, hiX); ty = limitar(ty, loY, hiY);
      palco.setAttribute('transform', 'translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + s.toFixed(4) + ')');
      caixa.classList.toggle('mm-perto', Math.abs(s - 1) > 0.001 || Math.abs(tx) > 0.5 || Math.abs(ty) > 0.5);
      ouvintes.forEach(function (f) { f(s); });
    }
    function zoom(k, p) {
      var novo = limitar(s * k, minimo, maximo);
      tx = p.x - (p.x - tx) * (novo / s); ty = p.y - (p.y - ty) * (novo / s); s = novo;
      aplicar();
    }
    function reiniciar() { s = 1; tx = 0; ty = 0; aplicar(); }

    caixa.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      zoom(Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0015)), emSvg(ev.clientX, ev.clientY));
    }, { passive: false });
    caixa.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest && ev.target.closest('[data-ajustar]')) return;
      dedos[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      try { caixa.setPointerCapture(ev.pointerId); } catch (e) {}
      var ids = Object.keys(dedos);
      if (ids.length === 1) { inicioToque = { x: ev.clientX, y: ev.clientY, alvo: ev.target }; movido = false; }
      if (ids.length === 2) {
        var a = dedos[ids[0]], b = dedos[ids[1]];
        pinca = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
        movido = true;
      }
    });
    caixa.addEventListener('pointermove', function (ev) {
      var antes = dedos[ev.pointerId];
      if (!antes) return;
      var ids = Object.keys(dedos);
      dedos[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      if (ids.length >= 2 && pinca) {
        var a = dedos[ids[0]], b = dedos[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y) || 1, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        var k = escalaTela();
        tx += (m.x - pinca.m.x) / k; ty += (m.y - pinca.m.y) / k;
        zoom(d / pinca.d, emSvg(m.x, m.y));
        pinca = { d: d, m: m };
        return;
      }
      if (inicioToque && Math.hypot(ev.clientX - inicioToque.x, ev.clientY - inicioToque.y) > 6) movido = true;
      if (!movido) return;
      caixa.classList.add('mm-arrastando');
      var k2 = escalaTela();
      tx += (ev.clientX - antes.x) / k2; ty += (ev.clientY - antes.y) / k2;
      aplicar();
    });
    function soltar(ev) {
      if (!dedos[ev.pointerId]) return;
      delete dedos[ev.pointerId];
      caixa.classList.remove('mm-arrastando');
      if (Object.keys(dedos).length < 2) pinca = null;
      if (Object.keys(dedos).length > 0 || ev.type === 'pointercancel') return;
      if (!movido && inicioToque) {
        var agora = Date.now();
        var perto = ultimoPonto && Math.hypot(ev.clientX - ultimoPonto.x, ev.clientY - ultimoPonto.y) < 24;
        if (agora - ultimoToque < 320 && perto) { reiniciar(); ultimoToque = 0; inicioToque = null; return; }
        ultimoToque = agora; ultimoPonto = { x: ev.clientX, y: ev.clientY };
        var alvo = inicioToque.alvo && inicioToque.alvo.closest ? inicioToque.alvo.closest('[data-toque]') : null;
        if (alvo && caixa.contains(alvo)) caixa.dispatchEvent(new CustomEvent('mm-toque', { detail: alvo }));
      }
      inicioToque = null;
    }
    caixa.addEventListener('pointerup', soltar);
    caixa.addEventListener('pointercancel', soltar);
    var quadro = caixa.closest ? caixa.closest('.mm-quadro') : null;
    var ajustar = (quadro || caixa).querySelector('[data-ajustar]');
    if (ajustar) ajustar.addEventListener('click', function (ev) { ev.stopPropagation(); reiniciar(); });

    this.caixa = caixa;
    this.aoMudar = function (f) { ouvintes.push(f); f(s); };
    this.reiniciar = reiniciar;
    this.escala = function () { return s; };
    aplicar();
  }

  function ficha(id) { return doc.getElementById(id); }
  function preencher(f, nome, texto, cor, icone) {
    if (!f) return;
    f.querySelector('[data-ficha-nome]').textContent = nome;
    f.querySelector('[data-ficha-texto]').textContent = texto;
    f.style.borderLeftColor = cor || '';
    f.querySelector('[data-ficha-nome]').style.color = cor || '';
    var ic = f.querySelector('.mm-ficha-icone');
    if (ic) { ic.style.color = cor || '#1A3A5C'; if (icone) { var p = ic.querySelector('path'); if (p) p.setAttribute('d', icone); } }
    f.hidden = false;
  }

  // ── o Plano e a Curva ──────────────────────────────────────────────────────
  function planoComMarcadores(visor, idFicha, padrao) {
    var caixa = visor.caixa, marcadores = Array.prototype.slice.call(caixa.querySelectorAll('.mm-marcador'));
    var dica = doc.querySelector('[data-dica-plano]');
    var selecionado = null, f = ficha(idFicha);
    visor.aoMudar(function (s) {
      var fator = fatorMarcador(s), ocultos = 0;
      marcadores.forEach(function (m) {
        var esc = m.querySelector('.mm-escala');
        esc.setAttribute('transform', 'scale(' + fator.toFixed(4) + ')');
        var nivel = parseInt(m.getAttribute('data-nivel'), 10) || 1;
        var ve = mostraNivel(nivel, s);
        if (!ve) ocultos++;
        m.style.opacity = ve ? '1' : '0';
        m.style.pointerEvents = ve ? '' : 'none';
      });
      if (dica) {
        dica.textContent = ocultos > 0
          ? 'Aproxime com dois dedos (ou a roda do mouse): há mais ' + ocultos + ' termos que só aparecem de perto. Dois toques voltam ao começo.'
          : 'Todos os termos à vista. Toque num ponto para ver onde ele fica; dois toques voltam ao começo.';
      }
    });
    caixa.addEventListener('mm-toque', function (ev) {
      var m = ev.detail;
      if (!m.classList.contains('mm-marcador')) return;
      if (selecionado) selecionado.classList.remove('mm-sel');
      if (selecionado === m) {
        selecionado = null;
        if (padrao) preencher(f, padrao.nome, padrao.texto); else if (f) f.hidden = true;
        return;
      }
      selecionado = m;
      m.classList.add('mm-sel');
      preencher(f, m.getAttribute('data-nome'), m.getAttribute('data-onde'));
    });
  }

  // ── a Órbita ───────────────────────────────────────────────────────────────
  function orbita(visor) {
    var caixa = visor.caixa, dadosEl = caixa.querySelector('.mm-dados');
    if (!dadosEl) return;
    var d = JSON.parse(dadosEl.textContent);
    var dentro = caixa.querySelectorAll('.mm-orb-d'), fora = caixa.querySelectorAll('.mm-orb-f');
    var teismoG = caixa.querySelector('.mm-orb-teismo'), teismo = caixa.querySelector('.mm-orb-t');
    var f = ficha('mm-orbita-ficha'), selecionado = null;
    var calmo = raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function quadro(v) {
      var giro = v * 2 * Math.PI, c = d.centro;
      for (var i = 0; i < dentro.length; i++) {
        var a = giro + (2 * Math.PI / dentro.length) * i;
        dentro[i].setAttribute('transform', 'translate(' + (c[0] + Math.cos(a) * d.raio).toFixed(2) + ' ' + (c[1] + Math.sin(a) * d.raio).toFixed(2) + ')');
      }
      for (var j = 0; j < fora.length; j++) {
        var b = -giro * 0.55 + (2 * Math.PI / fora.length) * j;
        fora[j].setAttribute('transform', 'translate(' + (c[0] + Math.cos(b) * d.raioExterno).toFixed(2) + ' ' + (c[1] + Math.sin(b) * d.raioExterno).toFixed(2) + ')');
      }
      var passo = (v * 3) % 1, ang = d.fundo - d.percurso + passo * 2 * d.percurso;
      teismo.setAttribute('transform', 'translate(' + (d.centroTeismo[0] + Math.cos(ang) * d.raioTeismo).toFixed(2) + ' ' + (d.centroTeismo[1] + Math.sin(ang) * d.raioTeismo).toFixed(2) + ')');
      teismoG.setAttribute('opacity', (passo < 0.15 ? passo / 0.15 : (passo > 0.85 ? (1 - passo) / 0.15 : 1)).toFixed(3));
    }
    if (calmo) { quadro(1 / 6); } // parado: o Teísmo no meio da travessia, à vista
    else {
      var t0 = null;
      var anda = function (t) { if (t0 === null) t0 = t; quadro(((t - t0) / 24000) % 1); raiz.requestAnimationFrame(anda); };
      raiz.requestAnimationFrame(anda);
    }
    caixa.addEventListener('mm-toque', function (ev) {
      var k = ev.detail.getAttribute('data-toque'), r = null;
      if (k === 't') r = d.teismo;
      else if (k.charAt(0) === 'd') r = d.dentro[parseInt(k.slice(1), 10)];
      else if (k.charAt(0) === 'f') r = d.fora[parseInt(k.slice(1), 10)];
      if (!r) return;
      if (selecionado === k) { selecionado = null; if (f) f.hidden = true; return; }
      selecionado = k;
      preencher(f, r.nome, r.resumo, r.cor, r.icone);
    });
  }

  // ── a Nuvem (Clássica × Cruzada) ───────────────────────────────────────────
  function nuvem(visores) {
    var chips = doc.querySelectorAll('[data-estilo]');
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var e = c.getAttribute('data-estilo');
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        visores.forEach(function (v) {
          var q = v.caixa.closest('.mm-quadro') || v.caixa;
          var este = q.getAttribute('data-estilo-nuvem') === e;
          q.hidden = !este;
          if (este) v.reiniciar();
        });
      });
    });
  }

  function iniciar() {
    if (!doc) return;
    var nuvens = [];
    doc.querySelectorAll('.mm-visor').forEach(function (caixa) {
      var v = new Visor(caixa), tipo = caixa.getAttribute('data-mapa');
      if (tipo === 'plano') planoComMarcadores(v, 'mm-plano-ficha', null);
      else if (tipo === 'curva') {
        var f = ficha('mm-curva-ficha');
        planoComMarcadores(v, 'mm-curva-ficha', f ? { nome: f.getAttribute('data-padrao-nome'), texto: f.getAttribute('data-padrao-texto') } : null);
      } else if (tipo === 'orbita') orbita(v);
      else if (tipo === 'nuvem') nuvens.push(v);
    });
    if (nuvens.length) nuvem(nuvens);
  }

  var api = { fatorMarcador: fatorMarcador, mostraNivel: mostraNivel, NIVEL2: NIVEL2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.GaMapasMentais = api; iniciar(); }
})(typeof window !== 'undefined' ? window : globalThis);
