/* ==========================================================================
   SUPERGREP — MOTOR NO BROWSER
   Porte do motor estático (motor.js + deobfuscator.js + url_shielder.js)
   para rodar no browser sem fs, require ou htmlparser2.
   Usa DOMParser e expressões regulares. Regras e dicionário vão embutidos.
   Expõe: window.SuperGrep.scan(html), clean(code), checkUrl(url),
          extractScripts(html), rules, dictionary.
   ========================================================================== */
(function (global) {
    'use strict';

    var RULES = {"html_attributes":["onclick","onerror","onload","onmouseover","onfocus","onmouseenter","onmouseleave","onkeydown","onkeyup","onsubmit","onchange","oninput"],"js_functions":["eval(","Function(","setTimeout(","setInterval(","document.write(","document.writeln(","innerHTML","outerHTML","insertAdjacentHTML","location.href","location.replace(","location.assign(","fetch(","XMLHttpRequest","WebSocket(","navigator.sendBeacon(","document.cookie","localStorage","sessionStorage","window.open(","atob(","btoa(","unescape(","Function(atob","eval(atob","setTimeout(eval"],"obfuscation_patterns":["\\\\x[0-9a-fA-F]{2}","\\\\u[0-9a-fA-F]{4}","String\\.fromCharCode","atob\\(","btoa\\(","unescape\\(","[A-Za-z0-9+/]{40,}={0,2}"]};
    var DICTIONARY = {"\\x65\\x76\\x61\\x6c":"eval","\\x46\\x75\\x6e\\x63\\x74\\x69\\x6f\\x6e":"Function","\\x73\\x65\\x74\\x54\\x69\\x6d\\x65\\x6f\\x75\\x74":"setTimeout","\\x73\\x65\\x74\\x49\\x6e\\x74\\x65\\x72\\x76\\x61\\x6c":"setInterval","\\x73\\x65\\x74\\x49\\x6d\\x6d\\x65\\x64\\x69\\x61\\x74\\x65":"setImmediate","\\x71\\x75\\x65\\x75\\x65\\x4d\\x69\\x63\\x72\\x6f\\x74\\x61\\x73\\x6b":"queueMicrotask","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x77\\x72\\x69\\x74\\x65":"document.write","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x77\\x72\\x69\\x74\\x65\\x6c\\x6e":"document.writeln","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x63\\x72\\x65\\x61\\x74\\x65\\x45\\x6c\\x65\\x6d\\x65\\x6e\\x74":"document.createElement","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x67\\x65\\x74\\x45\\x6c\\x65\\x6d\\x65\\x6e\\x74\\x42\\x79\\x49\\x64":"document.getElementById","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x71\\x75\\x65\\x72\\x79\\x53\\x65\\x6c\\x65\\x63\\x74\\x6f\\x72":"document.querySelector","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x71\\x75\\x65\\x72\\x79\\x53\\x65\\x6c\\x65\\x63\\x74\\x6f\\x72\\x41\\x6c\\x6c":"document.querySelectorAll","\\x69\\x6e\\x6e\\x65\\x72\\x48\\x54\\x4d\\x4c":"innerHTML","\\x6f\\x75\\x74\\x65\\x72\\x48\\x54\\x4d\\x4c":"outerHTML","\\x69\\x6e\\x73\\x65\\x72\\x74\\x41\\x64\\x6a\\x61\\x63\\x65\\x6e\\x74\\x48\\x54\\x4d\\x4c":"insertAdjacentHTML","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x63\\x6f\\x6f\\x6b\\x69\\x65":"document.cookie","\\x6c\\x6f\\x63\\x61\\x6c\\x53\\x74\\x6f\\x72\\x61\\x67\\x65":"localStorage","\\x73\\x65\\x73\\x73\\x69\\x6f\\x6e\\x53\\x74\\x6f\\x72\\x61\\x67\\x65":"sessionStorage","\\x69\\x6e\\x64\\x65\\x78\\x65\\x64\\x44\\x42":"indexedDB","\\x66\\x65\\x74\\x63\\x68":"fetch","\\x58\\x4d\\x4c\\x48\\x74\\x74\\x70\\x52\\x65\\x71\\x75\\x65\\x73\\x74":"XMLHttpRequest","\\x57\\x65\\x62\\x53\\x6f\\x63\\x6b\\x65\\x74":"WebSocket","\\x6e\\x61\\x76\\x69\\x67\\x61\\x74\\x6f\\x72\\x2e\\x73\\x65\\x6e\\x64\\x42\\x65\\x61\\x63\\x6f\\x6e":"navigator.sendBeacon","\\x77\\x69\\x6e\\x64\\x6f\\x77\\x2e\\x6c\\x6f\\x63\\x61\\x74\\x69\\x6f\\x6e":"window.location","\\x6c\\x6f\\x63\\x61\\x74\\x69\\x6f\\x6e\\x2e\\x68\\x72\\x65\\x66":"location.href","\\x6c\\x6f\\x63\\x61\\x74\\x69\\x6f\\x6e\\x2e\\x72\\x65\\x70\\x6c\\x61\\x63\\x65":"location.replace","\\x6c\\x6f\\x63\\x61\\x74\\x69\\x6f\\x6e\\x2e\\x61\\x73\\x73\\x69\\x67\\x6e":"location.assign","\\x77\\x69\\x6e\\x64\\x6f\\x77\\x2e\\x6f\\x70\\x65\\x6e":"window.open","\\x6e\\x61\\x76\\x69\\x67\\x61\\x74\\x6f\\x72\\x2e\\x75\\x73\\x65\\x72\\x41\\x67\\x65\\x6e\\x74":"navigator.userAgent","\\x6e\\x61\\x76\\x69\\x67\\x61\\x74\\x6f\\x72\\x2e\\x70\\x6c\\x61\\x74\\x66\\x6f\\x72\\x6d":"navigator.platform","\\x6e\\x61\\x76\\x69\\x67\\x61\\x74\\x6f\\x72\\x2e\\x6c\\x61\\x6e\\x67\\x75\\x61\\x67\\x65":"navigator.language","\\x73\\x63\\x72\\x65\\x65\\x6e\\x2e\\x77\\x69\\x64\\x74\\x68":"screen.width","\\x73\\x63\\x72\\x65\\x65\\x6e\\x2e\\x68\\x65\\x69\\x67\\x68\\x74":"screen.height","\\x61\\x74\\x6f\\x62":"atob","\\x62\\x74\\x6f\\x61":"btoa","\\x65\\x6e\\x63\\x6f\\x64\\x65\\x55\\x52\\x49\\x43\\x6f\\x6d\\x70\\x6f\\x6e\\x65\\x6e\\x74":"encodeURIComponent","\\x64\\x65\\x63\\x6f\\x64\\x65\\x55\\x52\\x49\\x43\\x6f\\x6d\\x70\\x6f\\x6e\\x65\\x6e\\x74":"decodeURIComponent","\\x75\\x6e\\x65\\x73\\x63\\x61\\x70\\x65":"unescape","\\x65\\x73\\x63\\x61\\x70\\x65":"escape","\\x77\\x69\\x6e\\x64\\x6f\\x77\\x2e\\x65\\x76\\x61\\x6c":"window.eval","\\x77\\x69\\x6e\\x64\\x6f\\x77\\x5b\\x27\\x65\\x76\\x61\\x6c\\x27\\x5d":"window['eval']","\\x74\\x68\\x69\\x73\\x2e\\x65\\x76\\x61\\x6c":"this.eval","\\x74\\x68\\x69\\x73\\x5b\\x27\\x65\\x76\\x61\\x6c\\x27\\x5d":"this['eval']","\\x67\\x6c\\x6f\\x62\\x61\\x6c\\x54\\x68\\x69\\x73\\x2e\\x65\\x76\\x61\\x6c":"globalThis.eval","\\x63\\x6f\\x6e\\x73\\x74\\x72\\x75\\x63\\x74\\x6f\\x72":"constructor","\\x5f\\x5f\\x70\\x72\\x6f\\x74\\x6f\\x5f\\x5f":"__proto__","\\x70\\x72\\x6f\\x74\\x6f\\x74\\x79\\x70\\x65":"prototype","\\x6f\\x6e\\x63\\x6c\\x69\\x63\\x6b":"onclick","\\x6f\\x6e\\x6c\\x6f\\x61\\x64":"onload","\\x6f\\x6e\\x65\\x72\\x72\\x6f\\x72":"onerror","\\x6f\\x6e\\x6d\\x6f\\x75\\x73\\x65\\x6f\\x76\\x65\\x72":"onmouseover","\\x6f\\x6e\\x66\\x6f\\x63\\x75\\x73":"onfocus","\\x6f\\x6e\\x6d\\x6f\\x75\\x73\\x65\\x65\\x6e\\x74\\x65\\x72":"onmouseenter","\\x63\\x6f\\x6e\\x73\\x6f\\x6c\\x65\\x2e\\x6c\\x6f\\x67":"console.log","\\x63\\x6f\\x6e\\x73\\x6f\\x6c\\x65\\x2e\\x63\\x6c\\x65\\x61\\x72":"console.clear","\\x64\\x65\\x62\\x75\\x67\\x67\\x65\\x72":"debugger","\\x24":"$","\\x24\\x2e\\x61\\x6a\\x61\\x78":"$.ajax","\\x24\\x2e\\x67\\x65\\x74":"$.get","\\x24\\x2e\\x70\\x6f\\x73\\x74":"$.post","\\x64\\x61\\x6e\\x67\\x65\\x72\\x6f\\x75\\x73\\x6c\\x79\\x53\\x65\\x74\\x49\\x6e\\x6e\\x65\\x72\\x48\\x54\\x4d\\x4c":"dangerouslySetInnerHTML","\\x72\\x65\\x71\\x75\\x69\\x72\\x65":"require","\\x70\\x72\\x6f\\x63\\x65\\x73\\x73":"process","\\x70\\x72\\x6f\\x63\\x65\\x73\\x73\\x2e\\x65\\x6e\\x76":"process.env","\\x63\\x68\\x69\\x6c\\x64\\x5f\\x70\\x72\\x6f\\x63\\x65\\x73\\x73":"child_process","\\x65\\x78\\x65\\x63":"exec","\\x73\\x70\\x61\\x77\\x6e":"spawn","\\x66\\x73\\x2e\\x72\\x65\\x61\\x64\\x46\\x69\\x6c\\x65":"fs.readFile","\\x66\\x73\\x2e\\x77\\x72\\x69\\x74\\x65\\x46\\x69\\x6c\\x65":"fs.writeFile","\\x69\\x6d\\x70\\x6f\\x72\\x74":"import","\\x65\\x78\\x70\\x6f\\x72\\x74":"export","\\x64\\x79\\x6e\\x61\\x6d\\x69\\x63\\x20\\x69\\x6d\\x70\\x6f\\x72\\x74":"dynamic import","\\x53\\x65\\x72\\x76\\x69\\x63\\x65\\x57\\x6f\\x72\\x6b\\x65\\x72":"ServiceWorker","\\x63\\x61\\x63\\x68\\x65\\x73\\x2e\\x6f\\x70\\x65\\x6e":"caches.open","\\x65\\x76\\x61\\x6c\\x28\\x61\\x74\\x6f\\x62":"eval(atob","\\x46\\x75\\x6e\\x63\\x74\\x69\\x6f\\x6e\\x28\\x61\\x74\\x6f\\x62":"Function(atob","\\x73\\x65\\x74\\x54\\x69\\x6d\\x65\\x6f\\x75\\x74\\x28\\x65\\x76\\x61\\x6c":"setTimeout(eval","\\x64\\x6f\\x63\\x75\\x6d\\x65\\x6e\\x74\\x2e\\x77\\x72\\x69\\x74\\x65\\x28\\x61\\x74\\x6f\\x62":"document.write(atob","\\u0065\\u0076\\u0061\\u006c":"eval","ZXZhbA==":"eval","\\u0046\\u0075\\u006e\\u0063\\u0074\\u0069\\u006f\\u006e":"Function","RnVuY3Rpb24=":"Function","\\u0073\\u0065\\u0074\\u0054\\u0069\\u006d\\u0065\\u006f\\u0075\\u0074":"setTimeout","c2V0VGltZW91dA==":"setTimeout","\\u0073\\u0065\\u0074\\u0049\\u006e\\u0074\\u0065\\u0072\\u0076\\u0061\\u006c":"setInterval","c2V0SW50ZXJ2YWw=":"setInterval","\\u0073\\u0065\\u0074\\u0049\\u006d\\u006d\\u0065\\u0064\\u0069\\u0061\\u0074\\u0065":"setImmediate","c2V0SW1tZWRpYXRl":"setImmediate","\\u0071\\u0075\\u0065\\u0075\\u0065\\u004d\\u0069\\u0063\\u0072\\u006f\\u0074\\u0061\\u0073\\u006b":"queueMicrotask","cXVldWVNaWNyb3Rhc2s=":"queueMicrotask","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0077\\u0072\\u0069\\u0074\\u0065":"document.write","ZG9jdW1lbnQud3JpdGU=":"document.write","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0077\\u0072\\u0069\\u0074\\u0065\\u006c\\u006e":"document.writeln","ZG9jdW1lbnQud3JpdGVsbg==":"document.writeln","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0063\\u0072\\u0065\\u0061\\u0074\\u0065\\u0045\\u006c\\u0065\\u006d\\u0065\\u006e\\u0074":"document.createElement","ZG9jdW1lbnQuY3JlYXRlRWxlbWVudA==":"document.createElement","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0067\\u0065\\u0074\\u0045\\u006c\\u0065\\u006d\\u0065\\u006e\\u0074\\u0042\\u0079\\u0049\\u0064":"document.getElementById","ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQ=":"document.getElementById","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0071\\u0075\\u0065\\u0072\\u0079\\u0053\\u0065\\u006c\\u0065\\u0063\\u0074\\u006f\\u0072":"document.querySelector","ZG9jdW1lbnQucXVlcnlTZWxlY3Rvcg==":"document.querySelector","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0071\\u0075\\u0065\\u0072\\u0079\\u0053\\u0065\\u006c\\u0065\\u0063\\u0074\\u006f\\u0072\\u0041\\u006c\\u006c":"document.querySelectorAll","ZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbA==":"document.querySelectorAll","\\u0069\\u006e\\u006e\\u0065\\u0072\\u0048\\u0054\\u004d\\u004c":"innerHTML","aW5uZXJIVE1M":"innerHTML","\\u006f\\u0075\\u0074\\u0065\\u0072\\u0048\\u0054\\u004d\\u004c":"outerHTML","b3V0ZXJIVE1M":"outerHTML","\\u0069\\u006e\\u0073\\u0065\\u0072\\u0074\\u0041\\u0064\\u006a\\u0061\\u0063\\u0065\\u006e\\u0074\\u0048\\u0054\\u004d\\u004c":"insertAdjacentHTML","aW5zZXJ0QWRqYWNlbnRIVE1M":"insertAdjacentHTML","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0063\\u006f\\u006f\\u006b\\u0069\\u0065":"document.cookie","ZG9jdW1lbnQuY29va2ll":"document.cookie","\\u006c\\u006f\\u0063\\u0061\\u006c\\u0053\\u0074\\u006f\\u0072\\u0061\\u0067\\u0065":"localStorage","bG9jYWxTdG9yYWdl":"localStorage","\\u0073\\u0065\\u0073\\u0073\\u0069\\u006f\\u006e\\u0053\\u0074\\u006f\\u0072\\u0061\\u0067\\u0065":"sessionStorage","c2Vzc2lvblN0b3JhZ2U=":"sessionStorage","\\u0069\\u006e\\u0064\\u0065\\u0078\\u0065\\u0064\\u0044\\u0042":"indexedDB","aW5kZXhlZERC":"indexedDB","\\u0066\\u0065\\u0074\\u0063\\u0068":"fetch","ZmV0Y2g=":"fetch","\\u0058\\u004d\\u004c\\u0048\\u0074\\u0074\\u0070\\u0052\\u0065\\u0071\\u0075\\u0065\\u0073\\u0074":"XMLHttpRequest","WE1MSHR0cFJlcXVlc3Q=":"XMLHttpRequest","\\u0057\\u0065\\u0062\\u0053\\u006f\\u0063\\u006b\\u0065\\u0074":"WebSocket","V2ViU29ja2V0":"WebSocket","\\u006e\\u0061\\u0076\\u0069\\u0067\\u0061\\u0074\\u006f\\u0072\\u002e\\u0073\\u0065\\u006e\\u0064\\u0042\\u0065\\u0061\\u0063\\u006f\\u006e":"navigator.sendBeacon","bmF2aWdhdG9yLnNlbmRCZWFjb24=":"navigator.sendBeacon","\\u0077\\u0069\\u006e\\u0064\\u006f\\u0077\\u002e\\u006c\\u006f\\u0063\\u0061\\u0074\\u0069\\u006f\\u006e":"window.location","d2luZG93LmxvY2F0aW9u":"window.location","\\u006c\\u006f\\u0063\\u0061\\u0074\\u0069\\u006f\\u006e\\u002e\\u0068\\u0072\\u0065\\u0066":"location.href","bG9jYXRpb24uaHJlZg==":"location.href","\\u006c\\u006f\\u0063\\u0061\\u0074\\u0069\\u006f\\u006e\\u002e\\u0072\\u0065\\u0070\\u006c\\u0061\\u0063\\u0065":"location.replace","bG9jYXRpb24ucmVwbGFjZQ==":"location.replace","\\u006c\\u006f\\u0063\\u0061\\u0074\\u0069\\u006f\\u006e\\u002e\\u0061\\u0073\\u0073\\u0069\\u0067\\u006e":"location.assign","bG9jYXRpb24uYXNzaWdu":"location.assign","\\u0077\\u0069\\u006e\\u0064\\u006f\\u0077\\u002e\\u006f\\u0070\\u0065\\u006e":"window.open","d2luZG93Lm9wZW4=":"window.open","\\u006e\\u0061\\u0076\\u0069\\u0067\\u0061\\u0074\\u006f\\u0072\\u002e\\u0075\\u0073\\u0065\\u0072\\u0041\\u0067\\u0065\\u006e\\u0074":"navigator.userAgent","bmF2aWdhdG9yLnVzZXJBZ2VudA==":"navigator.userAgent","\\u006e\\u0061\\u0076\\u0069\\u0067\\u0061\\u0074\\u006f\\u0072\\u002e\\u0070\\u006c\\u0061\\u0074\\u0066\\u006f\\u0072\\u006d":"navigator.platform","bmF2aWdhdG9yLnBsYXRmb3Jt":"navigator.platform","\\u006e\\u0061\\u0076\\u0069\\u0067\\u0061\\u0074\\u006f\\u0072\\u002e\\u006c\\u0061\\u006e\\u0067\\u0075\\u0061\\u0067\\u0065":"navigator.language","bmF2aWdhdG9yLmxhbmd1YWdl":"navigator.language","\\u0073\\u0063\\u0072\\u0065\\u0065\\u006e\\u002e\\u0077\\u0069\\u0064\\u0074\\u0068":"screen.width","c2NyZWVuLndpZHRo":"screen.width","\\u0073\\u0063\\u0072\\u0065\\u0065\\u006e\\u002e\\u0068\\u0065\\u0069\\u0067\\u0068\\u0074":"screen.height","c2NyZWVuLmhlaWdodA==":"screen.height","\\u0061\\u0074\\u006f\\u0062":"atob","YXRvYg==":"atob","\\u0062\\u0074\\u006f\\u0061":"btoa","YnRvYQ==":"btoa","\\u0065\\u006e\\u0063\\u006f\\u0064\\u0065\\u0055\\u0052\\u0049\\u0043\\u006f\\u006d\\u0070\\u006f\\u006e\\u0065\\u006e\\u0074":"encodeURIComponent","ZW5jb2RlVVJJQ29tcG9uZW50":"encodeURIComponent","\\u0064\\u0065\\u0063\\u006f\\u0064\\u0065\\u0055\\u0052\\u0049\\u0043\\u006f\\u006d\\u0070\\u006f\\u006e\\u0065\\u006e\\u0074":"decodeURIComponent","ZGVjb2RlVVJJQ29tcG9uZW50":"decodeURIComponent","\\u0075\\u006e\\u0065\\u0073\\u0063\\u0061\\u0070\\u0065":"unescape","dW5lc2NhcGU=":"unescape","\\u0065\\u0073\\u0063\\u0061\\u0070\\u0065":"escape","ZXNjYXBl":"escape","\\u0077\\u0069\\u006e\\u0064\\u006f\\u0077\\u002e\\u0065\\u0076\\u0061\\u006c":"window.eval","d2luZG93LmV2YWw=":"window.eval","\\u0077\\u0069\\u006e\\u0064\\u006f\\u0077\\u005b\\u0027\\u0065\\u0076\\u0061\\u006c\\u0027\\u005d":"window['eval']","d2luZG93WydldmFsJ10=":"window['eval']","\\u0074\\u0068\\u0069\\u0073\\u002e\\u0065\\u0076\\u0061\\u006c":"this.eval","dGhpcy5ldmFs":"this.eval","\\u0074\\u0068\\u0069\\u0073\\u005b\\u0027\\u0065\\u0076\\u0061\\u006c\\u0027\\u005d":"this['eval']","dGhpc1snZXZhbCdd":"this['eval']","\\u0067\\u006c\\u006f\\u0062\\u0061\\u006c\\u0054\\u0068\\u0069\\u0073\\u002e\\u0065\\u0076\\u0061\\u006c":"globalThis.eval","Z2xvYmFsVGhpcy5ldmFs":"globalThis.eval","\\u0063\\u006f\\u006e\\u0073\\u0074\\u0072\\u0075\\u0063\\u0074\\u006f\\u0072":"constructor","Y29uc3RydWN0b3I=":"constructor","\\u005f\\u005f\\u0070\\u0072\\u006f\\u0074\\u006f\\u005f\\u005f":"__proto__","X19wcm90b19f":"__proto__","\\u0070\\u0072\\u006f\\u0074\\u006f\\u0074\\u0079\\u0070\\u0065":"prototype","cHJvdG90eXBl":"prototype","\\u006f\\u006e\\u0063\\u006c\\u0069\\u0063\\u006b":"onclick","b25jbGljaw==":"onclick","\\u006f\\u006e\\u006c\\u006f\\u0061\\u0064":"onload","b25sb2Fk":"onload","\\u006f\\u006e\\u0065\\u0072\\u0072\\u006f\\u0072":"onerror","b25lcnJvcg==":"onerror","\\u006f\\u006e\\u006d\\u006f\\u0075\\u0073\\u0065\\u006f\\u0076\\u0065\\u0072":"onmouseover","b25tb3VzZW92ZXI=":"onmouseover","\\u006f\\u006e\\u0066\\u006f\\u0063\\u0075\\u0073":"onfocus","b25mb2N1cw==":"onfocus","\\u006f\\u006e\\u006d\\u006f\\u0075\\u0073\\u0065\\u0065\\u006e\\u0074\\u0065\\u0072":"onmouseenter","b25tb3VzZWVudGVy":"onmouseenter","\\u0063\\u006f\\u006e\\u0073\\u006f\\u006c\\u0065\\u002e\\u006c\\u006f\\u0067":"console.log","Y29uc29sZS5sb2c=":"console.log","\\u0063\\u006f\\u006e\\u0073\\u006f\\u006c\\u0065\\u002e\\u0063\\u006c\\u0065\\u0061\\u0072":"console.clear","Y29uc29sZS5jbGVhcg==":"console.clear","\\u0064\\u0065\\u0062\\u0075\\u0067\\u0067\\u0065\\u0072":"debugger","ZGVidWdnZXI=":"debugger","\\u0024":"$","JA==":"$","\\u0024\\u002e\\u0061\\u006a\\u0061\\u0078":"$.ajax","JC5hamF4":"$.ajax","\\u0024\\u002e\\u0067\\u0065\\u0074":"$.get","JC5nZXQ=":"$.get","\\u0024\\u002e\\u0070\\u006f\\u0073\\u0074":"$.post","JC5wb3N0":"$.post","\\u0064\\u0061\\u006e\\u0067\\u0065\\u0072\\u006f\\u0075\\u0073\\u006c\\u0079\\u0053\\u0065\\u0074\\u0049\\u006e\\u006e\\u0065\\u0072\\u0048\\u0054\\u004d\\u004c":"dangerouslySetInnerHTML","ZGFuZ2Vyb3VzbHlTZXRJbm5lckhUTUw=":"dangerouslySetInnerHTML","\\u0072\\u0065\\u0071\\u0075\\u0069\\u0072\\u0065":"require","cmVxdWlyZQ==":"require","\\u0070\\u0072\\u006f\\u0063\\u0065\\u0073\\u0073":"process","cHJvY2Vzcw==":"process","\\u0070\\u0072\\u006f\\u0063\\u0065\\u0073\\u0073\\u002e\\u0065\\u006e\\u0076":"process.env","cHJvY2Vzcy5lbnY=":"process.env","\\u0063\\u0068\\u0069\\u006c\\u0064\\u005f\\u0070\\u0072\\u006f\\u0063\\u0065\\u0073\\u0073":"child_process","Y2hpbGRfcHJvY2Vzcw==":"child_process","\\u0065\\u0078\\u0065\\u0063":"exec","ZXhlYw==":"exec","\\u0073\\u0070\\u0061\\u0077\\u006e":"spawn","c3Bhd24=":"spawn","\\u0066\\u0073\\u002e\\u0072\\u0065\\u0061\\u0064\\u0046\\u0069\\u006c\\u0065":"fs.readFile","ZnMucmVhZEZpbGU=":"fs.readFile","\\u0066\\u0073\\u002e\\u0077\\u0072\\u0069\\u0074\\u0065\\u0046\\u0069\\u006c\\u0065":"fs.writeFile","ZnMud3JpdGVGaWxl":"fs.writeFile","\\u0069\\u006d\\u0070\\u006f\\u0072\\u0074":"import","aW1wb3J0":"import","\\u0065\\u0078\\u0070\\u006f\\u0072\\u0074":"export","ZXhwb3J0":"export","\\u0064\\u0079\\u006e\\u0061\\u006d\\u0069\\u0063\\u0020\\u0069\\u006d\\u0070\\u006f\\u0072\\u0074":"dynamic import","ZHluYW1pYyBpbXBvcnQ=":"dynamic import","\\u0053\\u0065\\u0072\\u0076\\u0069\\u0063\\u0065\\u0057\\u006f\\u0072\\u006b\\u0065\\u0072":"ServiceWorker","U2VydmljZVdvcmtlcg==":"ServiceWorker","\\u0063\\u0061\\u0063\\u0068\\u0065\\u0073\\u002e\\u006f\\u0070\\u0065\\u006e":"caches.open","Y2FjaGVzLm9wZW4=":"caches.open","\\u0065\\u0076\\u0061\\u006c\\u0028\\u0061\\u0074\\u006f\\u0062":"eval(atob","ZXZhbChhdG9i":"eval(atob","\\u0046\\u0075\\u006e\\u0063\\u0074\\u0069\\u006f\\u006e\\u0028\\u0061\\u0074\\u006f\\u0062":"Function(atob","RnVuY3Rpb24oYXRvYg==":"Function(atob","\\u0073\\u0065\\u0074\\u0054\\u0069\\u006d\\u0065\\u006f\\u0075\\u0074\\u0028\\u0065\\u0076\\u0061\\u006c":"setTimeout(eval","c2V0VGltZW91dChldmFs":"setTimeout(eval","\\u0064\\u006f\\u0063\\u0075\\u006d\\u0065\\u006e\\u0074\\u002e\\u0077\\u0072\\u0069\\u0074\\u0065\\u0028\\u0061\\u0074\\u006f\\u0062":"document.write(atob","ZG9jdW1lbnQud3JpdGUoYXRvYg==":"document.write(atob"};
    var SAFE_LIST = ['google.com', 'github.com', 'stackoverflow.com'];

    // Padrões de ofuscação pré-compilados (evita new RegExp a cada texto).
    var OBFUSCATION_RES = RULES.obfuscation_patterns.map(function (p) {
        try { return new RegExp(p); } catch (e) { return null; }
    }).filter(function (re) { return re !== null; });

    // --- deobfuscator.js (porte) ---
    function clean(code) {
        var original = String(code == null ? '' : code);
        var content = original.trim();
        var wasTranslated = false;

        // Traduz as versões ofuscadas pelo dicionário.
        Object.keys(DICTIONARY).forEach(function (obfuscated) {
            if (content.indexOf(obfuscated) !== -1) {
                // Troca literal (sem RegExp): o dicionário não usa metacaracteres.
                content = content.split(obfuscated).join(DICTIONARY[obfuscated]);
                wasTranslated = true;
            }
        });

        // Regra de ouro: sinal de ofuscação que não foi traduzido é bloqueado.
        var hasObfuscationSigns = /\\x|\\u|atob\(|String\.fromCharCode/.test(original);
        if (hasObfuscationSigns && !wasTranslated) {
            return '⚠️ BLOQUEADO: Ofuscação desconhecida ou não autorizada.';
        }

        // Verificação final: o conteúdo é proibido nas regras?
        var isForbidden = RULES.js_functions.some(function (func) {
            return content.indexOf(func) !== -1;
        });
        if (isForbidden) {
            return '❌ BLOQUEADO: Função perigosa detectada -> (' + content + ')';
        }

        return '✅ SEGURO: ' + content;
    }

    // --- url_shielder.js (porte) ---
    function checkUrl(url) {
        try {
            var domain = new URL(url).hostname;
            if (SAFE_LIST.some(function (safe) { return domain.indexOf(safe) !== -1; })) {
                return '✅ SEGURA';
            }
            return '❌ PERIGOSA / DESCONHECIDA';
        } catch (e) {
            return '❓ URL MALFORMADA';
        }
    }

    // --- scripts_extractor.js (porte do caminho regex) ---
    function lineOf(html, index) {
        var line = 1;
        for (var i = 0; i < index && i < html.length; i++) {
            if (html[i] === '\n') line++;
        }
        return line;
    }

    function extractScripts(html) {
        var fonte = String(html == null ? '' : html);
        var result = [];
        var m;

        var scriptRe = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi;
        while ((m = scriptRe.exec(fonte)) !== null) {
            if (m[1].trim()) {
                result.push({ code: m[1], origin: 'script', tag: 'script', attr: null, line: lineOf(fonte, m.index) });
            }
        }

        var attrRe = /\b(on\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
        while ((m = attrRe.exec(fonte)) !== null) {
            var code = m[2] !== undefined ? m[2] : m[3];
            if (code && code.trim()) {
                result.push({ code: code, origin: 'inline-handler', tag: null, attr: m[1].toLowerCase(), line: lineOf(fonte, m.index) });
            }
        }

        return result;
    }

    function excerpt(text, needle) {
        var pos = text.indexOf(needle);
        if (pos < 0) return '';
        var start = Math.max(0, pos - 40);
        var end = Math.min(text.length, pos + needle.length + 90);
        var trecho = text.slice(start, end).replace(/\s+/g, ' ').trim();
        return (start > 0 ? '…' : '') + trecho + (end < text.length ? '…' : '');
    }

    function limitar(texto, max) {
        var t = String(texto == null ? '' : texto);
        return t.length > max ? t.slice(0, max) + '…' : t;
    }

    // --- motor.js (porte do passe estático) ---
    function scan(html) {
        var source = String(html == null ? '' : html);
        var findings = [];
        var stats = { bytes: source.length, scripts: 0, inlineHandlers: 0, urls: 0, textNodes: 0 };

        extractScripts(source).forEach(function (s) {
            if (s.origin === 'script') stats.scripts++;
            else stats.inlineHandlers++;
        });

        if (typeof DOMParser === 'undefined') {
            throw new Error('DOMParser indisponível neste ambiente');
        }

        var doc = new DOMParser().parseFromString(source, 'text/html');

        // Atributos perigosos e URLs (equivalente ao onopentag do motor.js).
        function inspecionarElemento(el) {
            var tag = String(el.tagName || '').toLowerCase();

            Array.prototype.forEach.call(el.attributes || [], function (attr) {
                var nome = String(attr.name || '').toLowerCase();
                if (RULES.html_attributes.indexOf(nome) !== -1 && attr.value) {
                    findings.push({
                        kind: 'attribute',
                        title: 'Atributo perigoso: \'' + nome + '\' na tag <' + tag + '>',
                        detail: 'Código inline: ' + limitar(String(attr.value).replace(/\s+/g, ' ').trim(), 160)
                    });
                }
            });

            var link = el.getAttribute('href') || el.getAttribute('src');
            if (link && link.indexOf('http') === 0) {
                stats.urls++;
                var status = checkUrl(link);
                // Só URL PERIGOSA conta como sinalização (igual ao motor Node).
                if (status.indexOf('PERIGOSA') !== -1) {
                    findings.push({
                        kind: 'url',
                        title: 'URL detectada: ' + limitar(link, 160) + ' -> [' + status + ']',
                        detail: 'Domínio fora da lista de confiança.'
                    });
                }
            }
        }

        // Texto (equivalente ao ontext do motor.js): funções suspeitas e ofuscação.
        function inspecionarTexto(texto) {
            if (!texto || !texto.trim()) return;
            stats.textNodes++;

            RULES.js_functions.forEach(function (func) {
                if (texto.indexOf(func) !== -1) {
                    findings.push({
                        kind: 'function',
                        title: 'Função JS suspeita: \'' + func + '\' detectada',
                        detail: 'Trecho: ' + excerpt(texto, func)
                    });
                }
            });

            var ofuscado = OBFUSCATION_RES.some(function (re) { return re.test(texto); });
            if (ofuscado) {
                var revelado;
                try { revelado = clean(texto); }
                catch (e) { revelado = 'erro no deobfuscator: ' + ((e && e.message) || e); }
                findings.push({
                    kind: 'obfuscation',
                    title: 'Código ofuscado detectado',
                    detail: 'Deobfuscator: ' + limitar(revelado, 400)
                });
            }
        }

        // Percorre o DOM na ordem do documento. Entra em <template>.content,
        // que querySelectorAll e TreeWalker não visitam (o htmlparser2 visita).
        function visitar(no) {
            if (no.nodeType === 1) { // elemento
                inspecionarElemento(no);
                if (String(no.tagName || '').toLowerCase() === 'template' && no.content) {
                    visitar(no.content);
                    return;
                }
                var filho = no.firstChild;
                while (filho) { visitar(filho); filho = filho.nextSibling; }
            } else if (no.nodeType === 3) { // texto
                inspecionarTexto(no.nodeValue);
            } else if (no.nodeType === 11) { // fragmento (<template>.content)
                var item = no.firstChild;
                while (item) { visitar(item); item = item.nextSibling; }
            }
        }

        visitar(doc.documentElement);

        return {
            engine: 'SuperGrep web',
            available: true,
            issuesFound: findings.length,
            verdict: findings.length === 0 ? 'safe' : 'blocked',
            findings: findings,
            stats: stats
        };
    }

    global.SuperGrep = {
        rules: RULES,
        dictionary: DICTIONARY,
        clean: clean,
        checkUrl: checkUrl,
        extractScripts: extractScripts,
        scan: scan
    };
})(typeof window !== 'undefined' ? window : this);
