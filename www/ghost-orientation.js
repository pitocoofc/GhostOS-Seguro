/* ==========================================================================
   GHOSTORIENTATION — DETECÇÃO DE ORIENTAÇÃO (RETRATO / PAISAGEM)
   - Marca o <html> com as classes "ghost-portrait" ou "ghost-landscape".
   - Dispara o evento "ghost:orientation" sempre que o celular vira.
   - API: GhostOrientation.get(), .isLandscape(), .isPortrait(),
          .onChange(funcao), .refresh().
   ========================================================================== */
(function (global) {
    'use strict';

    var raiz = document.documentElement;
    var modoAtual = '';
    var ouvintes = [];
    var agendado = false;
    var TIMER_RAF = global.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };

    // O tamanho da janela manda quando a tela e o viewport discordam
    // (teclado aberto, barras do sistema, rotação em andamento).
    function medir() {
        var w = global.innerWidth || raiz.clientWidth || 0;
        var h = global.innerHeight || raiz.clientHeight || 0;
        var modo = (w > h) ? 'landscape' : 'portrait';
        return { mode: modo, landscape: modo === 'landscape', portrait: modo === 'portrait', width: w, height: h };
    }

    function aplicar(forcar) {
        agendado = false;
        var info = medir();
        if (!forcar && info.mode === modoAtual) return;
        modoAtual = info.mode;

        raiz.classList.toggle('ghost-landscape', info.landscape);
        raiz.classList.toggle('ghost-portrait', info.portrait);
        raiz.setAttribute('data-ghost-orient', info.mode);

        try {
            global.dispatchEvent(new CustomEvent('ghost:orientation', { detail: info }));
        } catch (e) {}

        ouvintes.slice().forEach(function (fn) {
            try { fn(info); } catch (e) {}
        });
    }

    function agendar() {
        if (agendado) return;
        agendado = true;
        TIMER_RAF(function () { aplicar(false); });
    }

    // Na troca de orientação o WebView às vezes demora para atualizar o tamanho.
    // Por isso conferimos de novo depois de 120 ms e 350 ms.
    function aoGirar() {
        agendar();
        setTimeout(function () { aplicar(true); }, 120);
        setTimeout(function () { aplicar(true); }, 350);
    }

    global.addEventListener('resize', agendar, { passive: true });
    global.addEventListener('orientationchange', aoGirar, { passive: true });

    try {
        if (global.matchMedia) {
            var mq = global.matchMedia('(orientation: landscape)');
            if (mq.addEventListener) mq.addEventListener('change', agendar);
            else if (mq.addListener) mq.addListener(agendar);
        }
    } catch (e) {}

    try {
        if (global.screen && screen.orientation && screen.orientation.addEventListener) {
            screen.orientation.addEventListener('change', aoGirar);
        }
    } catch (e) {}

    try {
        if (global.visualViewport) global.visualViewport.addEventListener('resize', agendar, { passive: true });
    } catch (e) {}

    aplicar(true);

    global.GhostOrientation = {
        get: function () { return modoAtual || 'portrait'; },
        isLandscape: function () { return modoAtual === 'landscape'; },
        isPortrait: function () { return modoAtual !== 'landscape'; },
        refresh: function () { aplicar(true); },
        onChange: function (fn) { if (typeof fn === 'function') ouvintes.push(fn); }
    };
})(window);
