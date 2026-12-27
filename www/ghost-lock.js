/* ==========================================================================
   GHOSTLOCK — TRAVA DO SISTEMA
   - index.html gera 25 chaves aleatórias no localStorage.
     Nome = SHA-256 com sal aleatório. Conteúdo = SHA-256 de um trecho da senha.
   - A senha mestre tem 25 trechos. Somente com a senha inteira o cofre abre.
   - Sistema desbloqueado = a chave fixa foi verificada e os hashes salvos conferem.
   - Sem a senha salva, o último arquivo quebra o sistema e o index não inicia.
   ========================================================================== */
(function (global) {
    'use strict';

    var K_KEYS = 'ghost_lock_keys';      // as 25 chaves do cofre
    var K_PASS = 'ghost_unlock_pass';    // token (SHA-256) de desbloqueio
    var K_BROKEN = 'ghost_lock_broken';  // '1' = sistema quebrado, limpar dados
    var K_FIXED = 'ghost_fixed_key';     // chave fixa de 50 caracteres
    var K_OPEN = 'ghost_cofre_open';     // prova de desbloqueio da aba (sessionStorage)

    // Hash SHA-256 da chave fixa (50 chars). A chave em texto NÃO fica no código.
    var FIXED_KEY_HASH = '1b8abe311aeef89ab86370766b6b212c885495f73737882b5ceb550bbf569710';

    var KEY_COUNT = 25;
    var SLICE_LEN = 6;

    // SHA-256 de cada trecho da senha mestre (25 trechos de 6 caracteres).
    var SLICE_HASHES = [
        '5287381031797ed722354c4fc0321397244d1de26dda0d9bc46f08f8f336fd4e',
        '93321dbbbfc0a62e8b59e7d262616084964f9849274e81a33084ebd07f749712',
        'b2bcf0f65c94b735d4e4d301052b6dcebee3278b70d06bbe54d6ae0174b55324',
        'c71b90e4fe034278aa7d7378450d1882441c3161ae524c966af45c5b03effa20',
        'c956a1645f9d50a9a208ac223bfd99f7b9b51e206e61c1cb3498c77862bad140',
        'a4d64f9aa6583ca33c4dd8cf6c795b5d3885df3bca7ab552dbbb619d097ec3bc',
        '97178de4ad888e8155f4d3a2112aea1821a2b4fef783e0fad67ef45df586c322',
        '09df548870520da0a93ebf6c87f1649f27b6e6fc9aacf6314040b0f9dce8c166',
        '0c3f768e4bc0aabbcd77d527dc9e9a844d45134074d30f8e04d6dd8aecdeddef',
        '91160fd6b908b8165c0557602f6f8daecd58cdf3c84e0392f1575ec1ae62d25d',
        'c23e10fb1ce692976e8ad9a3d31f49125fafb88c078e1b303c8ca7227f1c2a31',
        '7f2dfb24e26ae7c569f24a7cd20f4cc7a4887fac7ce44a524f256db6fc8f3389',
        'ffd52de325de02324b4d59103bfaf28554519a73860054d8ee8a38ee20e93b9d',
        '471771f16e764ab86d43c5e9dbb37e787ababa678ccf2a47164387d07accf19d',
        'db0ea201fc0266130d63b570e2cb4e2c3cd7b41456ebc3906ab720e63c6a0f3a',
        'a495ef80e574366a14c3b4801305a964718310b8555969432dd086189161d489',
        '6fb5805a949a9cfb156b8bd20c476724ca63d541afaa089ff5f54c66ec863478',
        '7cb6dff441683a1a10f5e0684bfc7eb2b15f53a69a42980c4e40e01bbca11a8e',
        'f47819aad8f9f354c6fc54b0e726ec60e2144da1502501c3b06734a2dc381082',
        '98bb00a07f644e96271a8bb333c17c146fa2b1707d1d40784af723c6ce6f1f74',
        '9d692eff51df3ecfe10835b5d6391ed1a9919d09eb3455856b8bfb06e4a517d6',
        '29a4408006fefd361bc7e70369ae58008ae641d4c15935690d3900224a9014df',
        '4409e9ba1f4dad1a32479d08a6339c9e11f9a12decc5320f1a515a6efb5b17a0',
        '0e7128b4e589b5af94fe61c29f4d46e5a932c5620268b7d9248a1a8e088181e4',
        'b52a6d460efca7502398938f5684599572a858f74716a0508bdb9a1693958da8'
    ];

    function sha256(text) {
        return crypto.subtle
            .digest('SHA-256', new TextEncoder().encode(String(text)))
            .then(function (buf) {
                return Array.prototype.map.call(new Uint8Array(buf), function (b) {
                    return b.toString(16).padStart(2, '0');
                }).join('');
            });
    }

    function randHex(bytes) {
        var a = new Uint8Array(bytes);
        crypto.getRandomValues(a);
        return Array.prototype.map.call(a, function (b) {
            return b.toString(16).padStart(2, '0');
        }).join('');
    }

    /* ---------- Estado ---------- */

    function isBroken() {
        try { return localStorage.getItem(K_BROKEN) === '1'; } catch (e) { return false; }
    }
    function breakSystem() {
        try { localStorage.setItem(K_BROKEN, '1'); } catch (e) {}
    }
    function clearBroken() {
        try { localStorage.removeItem(K_BROKEN); } catch (e) {}
    }

    // Desbloqueado somente quando os hashes salvos conferem com a chave fixa
    // E a aba atual tem a prova aleatória gravada no ato da verificação da chave.
    // Nenhum token fixo do código serve para forjar este estado.
    function isUnlocked() {
        var p = '', f = '', s = '';
        try {
            p = (localStorage.getItem(K_PASS) || '').trim().toLowerCase();
            f = (localStorage.getItem(K_FIXED) || '').trim().toLowerCase();
            s = (sessionStorage.getItem(K_OPEN) || '').trim().toLowerCase();
        } catch (e) { return false; }
        if (!/^[0-9a-f]{64}$/.test(p) || !/^[0-9a-f]{64}$/.test(f)) return false;
        return f === FIXED_KEY_HASH && p === s;
    }

    // Detecta: token de desbloqueio salvo, mas chave fixa ausente/errada → sistema quebrado.
    function isMasterWithoutFixed() {
        var p = '', f = '';
        try {
            p = (localStorage.getItem(K_PASS) || '').trim().toLowerCase();
            f = (localStorage.getItem(K_FIXED) || '').trim().toLowerCase();
        } catch (e) { return false; }
        if (!/^[0-9a-f]{64}$/.test(p)) return false;
        return f !== FIXED_KEY_HASH;
    }

    function getKeys() {
        try { return JSON.parse(localStorage.getItem(K_KEYS) || 'null'); } catch (e) { return null; }
    }

    function clean(password) {
        return String(password || '').replace(/\s+/g, '').toUpperCase();
    }

    /* ---------- 25 chaves ---------- */

    // Gera as 25 chaves no localStorage, uma vez só.
    function ensureKeys() {
        var existentes = getKeys();
        if (Array.isArray(existentes) && existentes.length === KEY_COUNT) {
            return Promise.resolve(existentes);
        }

        var tarefas = SLICE_HASHES.map(function (hash, i) {
            return sha256('ghostos:key:' + i + ':' + randHex(16)).then(function (nomeHash) {
                return {
                    nome: 'ghost_key_' + nomeHash.slice(0, 16),
                    chave: 'GHOST-' + nomeHash.slice(16, 28).toUpperCase(),
                    conteudo: hash,          // SHA-256 do trecho da senha
                    sha256: nomeHash         // nome também em SHA-256
                };
            });
        });

        return Promise.all(tarefas).then(function (lista) {
            try { localStorage.setItem(K_KEYS, JSON.stringify(lista)); } catch (e) {}
            return lista;
        });
    }

    /* ---------- Senha mestre ---------- */

    // Confere a senha inteira: divide em 25 trechos e compara com as chaves.
    function verify(password) {
        var p = clean(password);
        if (p.length !== KEY_COUNT * SLICE_LEN) {
            return Promise.resolve({
                ok: false,
                motivo: 'A senha tem ' + p.length + ' caracteres. Precisa ter exatamente ' + (KEY_COUNT * SLICE_LEN) + '.'
            });
        }

        var cofre = getKeys();
        var esperados = (Array.isArray(cofre) && cofre.length === KEY_COUNT)
            ? cofre.map(function (k) { return String(k.conteudo || '').toLowerCase(); })
            : SLICE_HASHES.slice();

        var trechos = [];
        for (var i = 0; i < KEY_COUNT; i++) {
            trechos.push(p.substr(i * SLICE_LEN, SLICE_LEN));
        }

        return Promise.all(trechos.map(sha256)).then(function (hashes) {
            var errados = [];
            hashes.forEach(function (h, i) {
                if (h !== esperados[i]) errados.push(i + 1);
            });
            return {
                ok: errados.length === 0,
                motivo: errados.length === 0 ? '' : 'Trechos errados: ' + errados.join(', ')
            };
        });
    }

    // Só marca como desbloqueado depois de conferir o hash da chave fixa.
    // Grava um token aleatório por desbloqueio, e a prova correspondente só na
    // sessionStorage da aba. Copiar literais do código não desbloqueia nada.
    function saveUnlocked(key) {
        return sha256(String(key || '').trim()).then(function (hash) {
            if (hash !== FIXED_KEY_HASH) return false;
            try {
                var token = randHex(32);
                localStorage.setItem(K_PASS, token);
                sessionStorage.setItem(K_OPEN, token);
                localStorage.removeItem(K_BROKEN);
            } catch (e) {}
            return true;
        });
    }

    function saveFixedKey(key) {
        return sha256(String(key || '').trim()).then(function (hash) {
            if (hash !== FIXED_KEY_HASH) return false;
            try {
                localStorage.setItem(K_FIXED, hash);
                localStorage.removeItem(K_BROKEN);
            } catch (e) {}
            return true;
        });
    }

    function hasFixedKey() {
        try { return String(localStorage.getItem(K_FIXED) || '').trim().toLowerCase() === FIXED_KEY_HASH; } catch (e) { return false; }
    }

    function verifyFixedKey(key) {
        var k = String(key || '').trim();
        if (k.length !== 50) {
            return Promise.resolve({
                ok: false,
                motivo: 'A chave fixa tem ' + k.length + ' caracteres. Precisa ter 50.'
            });
        }
        return sha256(k).then(function (hash) {
            return {
                ok: hash === FIXED_KEY_HASH,
                motivo: hash === FIXED_KEY_HASH ? '' : 'Chave fixa incorreta.'
            };
        });
    }

    function lock() {
        try { localStorage.removeItem(K_PASS); } catch (e) {}
        try { localStorage.removeItem(K_FIXED); } catch (e) {}
        try { sessionStorage.removeItem(K_OPEN); } catch (e) {}
    }

    /* ---------- Tela de sistema quebrado ---------- */
    function showDeadScreen() {
        document.documentElement.innerHTML =
            '<head><meta charset="utf-8">' +
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
            '<title>GhostOS - Sistema travado</title></head>' +
            '<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;' +
            'background:#0a0000;color:#f5dede;font-family:Consolas,Monaco,monospace;text-align:center;padding:24px;">' +
            '<div style="max-width:420px;">' +
            '<div style="font-size:10px;letter-spacing:4px;color:#ff4d4d;">KERNEL HALT</div>' +
            '<h1 style="font-size:22px;letter-spacing:2px;margin:16px 0;color:#fff;">SISTEMA TRAVADO</h1>' +
            '<p style="font-size:13px;line-height:1.8;color:#c8b4b4;margin:0 0 18px;">' +
            'O último arquivo de desbloqueio foi aberto sem a senha salva. ' +
            'Por segurança, o GhostOS não inicia mais.</p>' +
            '<p style="font-size:12px;line-height:1.8;color:#8f7b7b;margin:0;">' +
            'Limpe os dados do app para voltar ao estado de fábrica.</p>' +
            '</div></body>';
    }

    global.GhostLock = {
        keyCount: KEY_COUNT,
        sliceLen: SLICE_LEN,
        keysStorage: K_KEYS,
        passStorage: K_PASS,
        brokenStorage: K_BROKEN,
        fixedStorage: K_FIXED,
        sha256: sha256,
        clean: clean,
        getKeys: getKeys,
        ensureKeys: ensureKeys,
        verify: verify,
        verifyFixedKey: verifyFixedKey,
        saveUnlocked: saveUnlocked,
        saveFixedKey: saveFixedKey,
        hasFixedKey: hasFixedKey,
        isUnlocked: isUnlocked,
        isMasterWithoutFixed: isMasterWithoutFixed,
        isBroken: isBroken,
        breakSystem: breakSystem,
        clearBroken: clearBroken,
        lock: lock,
        showDeadScreen: showDeadScreen
    };
})(window);
