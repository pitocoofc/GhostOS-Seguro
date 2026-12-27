/* ==========================================================================
   GHOSTUI LOADER
   Lê a UI alternativa do localStorage (chave: ghost_os_custom_ui) e substitui
   a página atual por ela. Quem decide é a tela de senha (login.html).
   ========================================================================== */
(function (global) {
    'use strict';

    var KEY = 'ghost_os_custom_ui';

    // Pasta do próprio loader. Serve para caminhos relativos e para achar o runner.
    var SELF = (document.currentScript && document.currentScript.src) || location.href;
    var ROOT = SELF.replace(/[^/]*$/, '');

    function getHTML() {
        var raw = null;
        try { raw = localStorage.getItem(KEY); } catch (e) { return null; }
        if (!raw) return null;

        var html = String(raw).trim();
        if (!html) return null;

        // Aceita HTML puro ou base64 com o prefixo "base64:"
        if (html.indexOf('base64:') === 0) {
            try { html = decodeURIComponent(escape(atob(html.slice(7).trim()))); }
            catch (e) { return null; }
        }

        if (html.indexOf('<') === -1) return null; // conteúdo inválido
        return html;
    }

    function has() { return !!getHTML(); }

    // Pasta onde fica o os.html. Serve de base para caminhos relativos.
    function baseHref() {
        return ROOT;
    }

    // Arquivo que testa e roda a UI alternativa (tela de recuperação).
    function runnerUrl() {
        return ROOT + 'ghost-ui-run.html';
    }

    function fallbackOS() {
        return ROOT + 'os.html';
    }

    // SuperGrep: analisa o HTML da UI alternativa antes de executar.
    // Depende de SuperGrep/supergrep-web.js carregado na página (window.SuperGrep).
    function scan(html) {
        var alvo = (html === undefined || html === null) ? getHTML() : String(html);
        if (!global.SuperGrep || typeof global.SuperGrep.scan !== 'function') {
            return { available: false, reason: 'motor do SuperGrep não carregado', findings: [], issuesFound: 0 };
        }
        if (!alvo) {
            return { available: false, reason: 'HTML da UI alternativa vazio', findings: [], issuesFound: 0 };
        }
        try {
            return global.SuperGrep.scan(alvo);
        } catch (e) {
            return { available: false, reason: 'falha no SuperGrep: ' + ((e && e.message) || e), findings: [], issuesFound: 0 };
        }
    }

    // Aplica a UI alternativa. Retorna true se substituiu a página.
    // html é opcional: usa o HTML já lido pela tela de verificação.
    // force=true aplica mesmo com sinalizações (quarentena consciente).
    function apply(force, html) {
        var fonte = (typeof html === 'string' && html) ? html : getHTML();
        if (!fonte) return false;

        // SuperGrep: sem análise aprovada, não executa a UI alternativa.
        if (!force) {
            var relatorio = scan(fonte);
            if (!relatorio.available || relatorio.issuesFound > 0) return false;
        }

        var parsed = new DOMParser().parseFromString(fonte, 'text/html');

        // Autorização total: <base> na pasta do OS. Assim caminhos relativos,
        // fetch/XHR, iframes, window.open e imports funcionam sem bloqueio.
        if (!parsed.querySelector('base')) {
            var base = parsed.createElement('base');
            base.href = baseHref();
            (parsed.head || parsed.documentElement).insertBefore(
                base, (parsed.head || parsed.documentElement).firstChild
            );
        }

        var newHtml = document.importNode(parsed.documentElement, true);
        document.replaceChild(newHtml, document.documentElement);

        // Roda os scripts da UI nova (importNode não executa).
        Array.prototype.forEach.call(parsed.querySelectorAll('script'), function (old) {
            var s = document.createElement('script');
            s.async = false;
            if (old.src) { s.src = old.src; } else { s.textContent = old.textContent; }
            newHtml.appendChild(s);
        });

        try { document.dispatchEvent(new Event('ghostui:loaded')); } catch (e) {}
        return true;
    }

    // Se existir UI alternativa, manda para o runner (ele testa e roda).
    // Senão navega para o alvo normal.
    function open(target) {
        if (has()) {
            location.replace(runnerUrl());
            return true;
        }
        if (target) location.href = target;
        return false;
    }

    function set(html) { localStorage.setItem(KEY, html); }
    function clear() { localStorage.removeItem(KEY); }

    global.GhostUI = {
        key: KEY,
        has: has,
        getHTML: getHTML,
        scan: scan,
        apply: apply,
        open: open,
        set: set,
        clear: clear,
        baseHref: baseHref,
        runnerUrl: runnerUrl,
        fallbackOS: fallbackOS
    };
})(window);
