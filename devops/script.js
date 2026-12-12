/* ============================================================
   Balaio de Gatos · DevOps
   Comportamentos compartilhados por todas as aulas de devops/*.html:
   - barra de progresso de leitura e link do nav destacado
   - realce de sintaxe dos blocos de código, botão copiar e baixar
   - abas, quiz, filtro do glossário, explorador de arquivos do lab
   Carregar no fim do <body>, SEM defer, antes do script da aula:
     <script src="script.js"></script>
     <script> ...script da aula... </script>
   O script da aula pode usar window.Balaio (ver o fim do arquivo).
   ============================================================ */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ----------------------------------------------------------
     REALCE DE SINTAXE
     Cada linguagem é uma lista de [classe, regex]. As regex usam
     só grupos não capturantes: o índice do grupo diz a classe.
     ---------------------------------------------------------- */
  /* As regras são strings (String.raw) e só viram RegExp na hora de usar,
     dentro de try/catch: navegador sem suporte a lookbehind fica sem cor,
     mas o resto da página (abas, quiz, explorador) continua funcionando. */
  var R = String.raw;
  var LANGS = {
    bash: [
      ['c', R`(?:^|(?<=[\s;]))#.*$`],
      ['o', R`^\$ (?=\S)`],
      ['s', R`"(?:\\.|[^"\\])*"|'[^'\n]*'`],
      ['v', R`\$\{[^}\n]*\}|\$\(|\$[A-Za-z_]\w*|\$[0-9#?@*!$-]`],
      ['k', R`\b(?:if|then|else|elif|fi|for|in|do|done|case|esac|while|until|function|return|local|export|readonly|set|source|exit|shift|trap|declare)\b(?![-.\w])`],
      ['f', R`(?:^|(?<=[\s;|&(\x60]))(?:kubectl|terraform|docker|kind|aws|helm|curl|git|cd|echo|printf|cat|grep|sed|awk|jq|pip|pip3|python|python3|flask|gunicorn|opentelemetry-instrument|opentelemetry-bootstrap|sudo|make|npm|npx|watch|sleep|kubeadm|crictl|etcdctl|eksctl|tflint|ssh|chmod|mkdir|rm|ls|tail|head|base64|stat|seq|wait|kill|printenv|envsubst|openssl|date|xargs|tee|sort|uniq|wc|read)(?![-\w])`],
      ['p', R`(?:^|(?<=\s))--?[A-Za-z][\w-]*`],
      ['n', R`\b\d+(?:\.\d+)?\b`]
    ],
    yaml: [
      ['c', R`(?:^|(?<=\s))#.*$`],
      ['k', R`^(?:---|\.\.\.)$`],
      ['p', R`(?<=^[ \t]*(?:- )*)[A-Za-z0-9_.\/"'@-]+(?=:(?:[ \t]|$))`],
      ['s', R`"(?:\\.|[^"\\])*"|'[^'\n]*'`],
      ['v', R`\$\{\{[^}\n]*\}\}|\$\{[^}\n]*\}|\{\{[^}\n]*\}\}`],
      ['n', R`\b(?:true|false|null)\b|(?<![\w.\/-])\d+(?:\.\d+)*(?:Mi|Gi|Ki|m|s|ms|h|%)?(?![\w.\/-])`],
      ['o', R`(?<=^[ \t]*)- |[|>]-?$`]
    ],
    hcl: [
      ['c', R`#.*$|\/\/.*$|\/\*[\s\S]*?\*\/`],
      ['s', R`"(?:\\.|[^"\\])*"|<<-?[A-Z_]+[\s\S]*?^\s*[A-Z_]+$`],
      ['f', R`(?<=^[ \t]*)(?:resource|data|variable|output|locals|module|provider|terraform|backend|required_providers|dynamic|moved|import|check|lifecycle|provisioner|content|validation|rule|plugin|config|tflint)\b`],
      ['v', R`\b(?:var|local|each|count|module|data|path|self)\.[\w.\[\]"*-]+`],
      ['k', R`\b(?:for|in|if|else|endif|endfor)\b`],
      ['n', R`\b(?:true|false|null)\b|\b\d+(?:\.\d+)?\b`],
      ['p', R`(?<=^[ \t]*)[A-Za-z_][\w-]*(?=[ \t]*=(?!=))`],
      ['f', R`\b[a-z_][a-z0-9_]*(?=\()`]
    ],
    python: [
      ['c', R`#.*$`],
      ['s', R`(?<!\w)[rbfuRBFU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`],
      ['f', R`@[\w.]+|(?<=\b(?:def|class)\s+)\w+`],
      ['k', R`\b(?:def|class|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|with|try|except|finally|raise|yield|lambda|pass|break|continue|global|nonlocal|async|await|assert|del)\b`],
      ['n', R`\b(?:True|False|None)\b|\b\d+(?:\.\d+)?(?:e-?\d+)?\b`],
      ['v', R`\bself\b`]
    ],
    json: [
      ['p', R`"(?:\\.|[^"\\])*"(?=\s*:)`],
      ['s', R`"(?:\\.|[^"\\])*"`],
      ['n', R`\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b`]
    ],
    go: [
      ['c', R`\/\/.*$|\/\*[\s\S]*?\*\/`],
      ['s', R`"(?:\\.|[^"\\])*"|\x60[^\x60]*\x60`],
      ['k', R`\b(?:func|return|if|else|for|range|defer|go|var|const|type|struct|interface|package|import|nil|switch|case|default|map|chan|select|break|continue)\b`],
      ['n', R`\b(?:true|false)\b|\b\d+(?:\.\d+)?\b`],
      ['f', R`\b[A-Za-z_]\w*(?=\()`]
    ],
    js: [
      ['c', R`\/\/.*$|\/\*[\s\S]*?\*\/`],
      ['s', R`\x60(?:\\.|[^\x60\\])*\x60|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'`],
      ['k', R`\b(?:const|let|var|function|return|if|else|for|while|of|in|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|switch|case|break|continue|this|null|undefined)\b`],
      ['n', R`\b(?:true|false)\b|\b\d+(?:\.\d+)?\b`],
      ['f', R`\b[A-Za-z_$][\w$]*(?=\()`]
    ],
    css: [
      ['c', R`\/\*[\s\S]*?\*\/`],
      ['s', R`"[^"\n]*"|'[^'\n]*'`],
      ['k', R`@[\w-]+|!important`],
      ['v', R`var\(--[\w-]+\)|--[\w-]+`],
      ['p', R`(?<=(?:^[ \t]+|[{;][ \t]*))[a-z-]+(?=[ \t]*:)`],
      ['n', R`#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms|fr|deg)?\b`]
    ],
    html: [
      ['c', R`<!--[\s\S]*?-->|\{#[\s\S]*?#\}`],
      ['v', R`\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}`],
      ['f', R`<\/?[A-Za-z][\w-]*|\/?>`],
      ['p', R`(?<=\s)[A-Za-z_:@][\w:.-]*(?==)`],
      ['s', R`(?<==)"[^"]*"|(?<==)'[^']*'`]
    ],
    dockerfile: [
      ['c', R`^[ \t]*#.*$`],
      ['k', R`(?<=^[ \t]*)(?:FROM|RUN|COPY|ADD|WORKDIR|ENV|ARG|EXPOSE|CMD|ENTRYPOINT|USER|LABEL|HEALTHCHECK|VOLUME|SHELL|ONBUILD|STOPSIGNAL)\b|\bAS\b`],
      ['s', R`"(?:\\.|[^"\\])*"|'[^'\n]*'`],
      ['v', R`\$\{[^}\n]*\}|\$[A-Za-z_]\w*`],
      ['p', R`(?<=\s)--[\w-]+(?:=\S*)?`],
      ['n', R`\b\d+(?:\.\d+)?\b`]
    ],
    plan: [
      ['c', R`^\s*#.*$`],
      ['chg', R`^\s*(?:-\/\+|\+\/-).*$`],
      ['add', R`^\s*\+.*$`],
      ['del', R`^\s*-.*$`],
      ['chg', R`^\s*~.*$`],
      ['k', R`^(?:Plan|Apply complete!|Changes to Outputs|Terraform will perform|Terraform used).*$`],
      ['n', R`\b\d+ to (?:add|change|destroy|import)\b`]
    ],
    promql: [
      ['c', R`#.*$`],
      ['f', R`\b(?:rate|irate|sum|avg|max|min|count|histogram_quantile|increase|topk|bottomk|count_over_time|rate_over_time|quantile_over_time|label_replace|json|logfmt|line_format|unwrap)\b`],
      ['k', R`\b(?:by|without|on|ignoring|group_left|group_right|offset)\b`],
      ['s', R`"(?:\\.|[^"\\])*"|\x60[^\x60]*\x60`],
      ['p', R`\b[a-zA-Z_][\w.]*(?=\s*(?:=~|!~|!=|=))`],
      ['n', R`\[\d+[smhd]\]|\b\d+(?:\.\d+)?\b`],
      ['o', R`\|=|\|~|!=|=~|!~`]
    ],
    conf: [
      ['c', R`^[ \t]*[#;].*$`],
      ['p', R`^[\w.-]+(?=\s*=)`],
      ['s', R`"(?:\\.|[^"\\])*"`],
      ['n', R`(?<=[=<>~!]=?\s*)\d+(?:\.\d+)*`]
    ]
  };
  var ALIAS = {
    sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', terminal: 'bash',
    yml: 'yaml', kustomize: 'yaml',
    tf: 'hcl', terraform: 'hcl', tfvars: 'hcl',
    py: 'python',
    javascript: 'js', node: 'js',
    jinja: 'html', xml: 'html', svg: 'html',
    docker: 'dockerfile',
    logql: 'promql', traceql: 'promql',
    gitignore: 'conf', ini: 'conf', requirements: 'conf', env: 'conf', properties: 'conf'
  };
  var INTERP = {
    bash: /\$\{[^}\n]*\}|\$\([^)\n]*\)|\$[A-Za-z_]\w*/g,
    hcl: /\$\{[^}\n]*\}|%\{[^}\n]*\}/g,
    js: /\$\{[^}\n]*\}/g,
    dockerfile: /\$\{[^}\n]*\}|\$[A-Za-z_]\w*/g,
    yaml: /\$\{\{[^}\n]*\}\}|\$\{[^}\n]*\}/g
  };
  var COMPILED = {};

  function compile(lang) {
    if (lang in COMPILED) return COMPILED[lang];
    var rules = LANGS[lang];
    try {
      var src = rules.map(function (r) { return '(' + r[1] + ')'; }).join('|');
      COMPILED[lang] = { re: new RegExp(src, 'gm'), classes: rules.map(function (r) { return r[0]; }) };
    } catch (e) {
      COMPILED[lang] = null; // navegador antigo: sem realce, sem erro
    }
    return COMPILED[lang];
  }

  function renderString(text, lang) {
    var ire = INTERP[lang];
    // em bash, aspas simples não interpolam
    if (!ire || (lang === 'bash' && text.charAt(0) === "'")) return '<span class="tk-s">' + esc(text) + '</span>';
    var out = '', last = 0, m;
    ire.lastIndex = 0;
    while ((m = ire.exec(text))) {
      out += esc(text.slice(last, m.index)) + '<span class="tk-v">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    return '<span class="tk-s">' + out + esc(text.slice(last)) + '</span>';
  }

  function langOf(code) {
    var m = (code.className || '').match(/(?:^|\s)lang(?:uage)?-([\w-]+)/);
    var lang = m ? m[1].toLowerCase() : (code.getAttribute('data-lang') || '').toLowerCase();
    return ALIAS[lang] || lang;
  }

  function highlight(code, forcedLang, force) {
    if (!code || code.hasAttribute('data-nohl')) return;
    if (code.getAttribute('data-hl') === 'done' && !force) return;
    var lang = forcedLang ? (ALIAS[forcedLang] || forcedLang) : langOf(code);
    // código já marcado à mão (com <span class="tk-...">) não é reprocessado
    if (!LANGS[lang] || (!force && code.querySelector('span[class^="tk-"]'))) { code.setAttribute('data-hl', 'done'); return; }
    var text = code.textContent;
    var c = compile(lang);
    if (!c) { code.setAttribute('data-hl', 'done'); return; }
    var re = c.re, out = '', last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(text))) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      var gi = 1;
      while (gi < m.length && m[gi] === undefined) gi++;
      var cls = c.classes[gi - 1];
      out += esc(text.slice(last, m.index));
      out += cls === 's' ? renderString(m[0], lang) : '<span class="tk-' + cls + '">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    out += esc(text.slice(last));
    code.innerHTML = out;
    code.setAttribute('data-hl', 'done');
  }

  /* ----------------------------------------------------------
     COPIAR E BAIXAR
     ---------------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy')); }
      catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  function flash(btn, label) {
    var orig = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', orig);
    btn.textContent = label;
    btn.classList.add('done');
    setTimeout(function () { btn.textContent = orig; btn.classList.remove('done'); }, 1600);
  }

  function downloadText(name, text) {
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  function setupCodeFigure(fig) {
    if (fig.getAttribute('data-ready') === '1') return;
    var code = $('pre code', fig) || $('pre', fig);
    if (!code) return;
    highlight(code.tagName === 'CODE' ? code : null);
    var cap = $('figcaption', fig);
    if (!cap) {
      cap = document.createElement('figcaption');
      var l = langOf(code);
      cap.innerHTML = '<span class="lang">' + esc(l || 'texto') + '</span>';
      fig.insertBefore(cap, fig.firstChild);
    }
    var actions = document.createElement('span');
    actions.className = 'fc-actions';
    var raw = function () { return code.textContent.replace(/\n$/, ''); };
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'code-btn';
    copy.textContent = 'copiar';
    copy.setAttribute('aria-label', 'Copiar o código');
    copy.addEventListener('click', function () {
      copyText(raw()).then(function () { flash(copy, 'copiado ✓'); }, function () { flash(copy, 'selecione e copie'); });
    });
    actions.appendChild(copy);
    var path = fig.getAttribute('data-path');
    if (path) {
      var dl = document.createElement('button');
      dl.type = 'button';
      dl.className = 'code-btn';
      dl.textContent = 'baixar';
      dl.setAttribute('aria-label', 'Baixar ' + path);
      dl.addEventListener('click', function () {
        downloadText(path.split('/').pop(), code.textContent);
        flash(dl, 'baixado ✓');
      });
      actions.appendChild(dl);
    }
    cap.appendChild(actions);
    fig.setAttribute('data-ready', '1');
  }

  /* ----------------------------------------------------------
     EXPLORADOR DE ARQUIVOS DO LABORATÓRIO
     ---------------------------------------------------------- */
  var fileSeq = 0;
  function setupExplorer(ex) {
    var tree = $('.lab-tree', ex);
    var files = $$('.lab-file[data-path]', ex);
    if (!tree || !files.length) return;
    ex.classList.add('js');
    // monta a árvore preservando a ordem dos arquivos no HTML
    var root = { dirs: {}, order: [], files: [] };
    files.forEach(function (f) {
      if (!f.id) f.id = 'arquivo-' + (++fileSeq);
      var parts = f.getAttribute('data-path').split('/');
      var node = root;
      for (var i = 0; i < parts.length - 1; i++) {
        if (!node.dirs[parts[i]]) { node.dirs[parts[i]] = { dirs: {}, order: [], files: [] }; node.order.push(parts[i]); }
        node = node.dirs[parts[i]];
      }
      node.files.push({ name: parts[parts.length - 1], el: f });
    });
    var buttons = [];
    function render(node, depth, frag) {
      node.files.forEach(function (f) {
        var b = document.createElement('button');
        b.type = 'button';
        b.style.setProperty('--depth', depth);
        b.textContent = '📄 ' + f.name;
        b.title = f.el.getAttribute('data-path');
        b.setAttribute('aria-controls', f.el.id);
        b.addEventListener('click', function () { open(f.el, b, true); });
        frag.appendChild(b);
        buttons.push({ b: b, el: f.el });
      });
      node.order.forEach(function (d) {
        var dir = document.createElement('div');
        dir.className = 'tree-dir';
        dir.style.setProperty('--depth', depth);
        dir.textContent = '📁 ' + d + '/';
        frag.appendChild(dir);
        render(node.dirs[d], depth + 1, frag);
      });
    }
    var frag = document.createDocumentFragment();
    render(root, 0, frag);
    tree.innerHTML = '';
    tree.appendChild(frag);
    function open(el, btn, focusViewer) {
      files.forEach(function (f) { f.classList.toggle('is-open', f === el); });
      buttons.forEach(function (x) { x.b.setAttribute('aria-current', x.b === btn ? 'true' : 'false'); });
      if (focusViewer && window.innerWidth < 920) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    var first = files.filter(function (f) { return f.hasAttribute('data-open'); })[0] || files[0];
    var firstBtn = buttons.filter(function (x) { return x.el === first; })[0];
    open(first, firstBtn ? firstBtn.b : null, false);
  }

  /* ----------------------------------------------------------
     ABAS
     ---------------------------------------------------------- */
  function setupTabs(box) {
    var tabs = $$('[role="tab"]', box).filter(function (t) { return t.closest('[data-tabs]') === box; });
    var panels = $$('[data-panel]', box).filter(function (p) { return p.closest('[data-tabs]') === box; });
    if (!tabs.length) return;
    box.classList.add('js');
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== tab.getAttribute('data-tab'); });
      if (focus) tab.focus();
      box.dispatchEvent(new CustomEvent('tabchange', { detail: tab.getAttribute('data-tab') }));
    }
    tabs.forEach(function (t, i) {
      t.type = 'button';
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
          select(tabs[n], true);
        }
      });
    });
    var initial = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    select(initial, false);
  }

  /* ----------------------------------------------------------
     QUIZ
     ---------------------------------------------------------- */
  function setupQuiz(quiz) {
    var qs = $$('.quiz-q', quiz);
    var score = $('.quiz-score', quiz);
    var right = 0, done = 0;
    function update() {
      if (!score) return;
      if (done === 0) { score.textContent = ''; return; }
      var msg = right + ' de ' + qs.length + ' certas';
      if (done === qs.length) {
        msg += right === qs.length ? ' · gato de plantão aprovado 😻' : right >= Math.ceil(qs.length * 0.7) ? ' · mandou bem 😺' : ' · bora reler as seções e tentar de novo 🙀';
      }
      score.textContent = msg;
    }
    qs.forEach(function (q, i) {
      var text = $('.quiz-text', q);
      if (text) text.setAttribute('data-n', (i + 1) + '.');
      var answer = q.getAttribute('data-answer');
      var opts = $$('.quiz-opts button', q);
      opts.forEach(function (b) {
        b.type = 'button';
        b.addEventListener('click', function () {
          if (q.classList.contains('answered')) return;
          q.classList.add('answered');
          var ok = b.getAttribute('data-opt') === answer;
          if (ok) right++;
          done++;
          opts.forEach(function (o) {
            o.disabled = true;
            if (o.getAttribute('data-opt') === answer) o.classList.add('is-right');
          });
          if (!ok) b.classList.add('is-wrong');
          update();
        });
      });
    });
    var reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'btn ghost small quiz-reset';
    reset.textContent = '↻ refazer o teste';
    reset.addEventListener('click', function () {
      right = 0; done = 0;
      qs.forEach(function (q) {
        q.classList.remove('answered');
        $$('.quiz-opts button', q).forEach(function (o) { o.disabled = false; o.classList.remove('is-right', 'is-wrong'); });
      });
      update();
      qs[0].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });
    quiz.appendChild(reset);
    update();
  }

  /* ----------------------------------------------------------
     FILTRO DO GLOSSÁRIO
     <input class="glossario-filter" data-filter=".glossario .termo" placeholder="filtrar">
     ---------------------------------------------------------- */
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function setupFilter(input) {
    var items = $$(input.getAttribute('data-filter'));
    input.addEventListener('input', function () {
      var q = norm(input.value.trim());
      items.forEach(function (it) { it.hidden = q !== '' && norm(it.textContent).indexOf(q) === -1; });
    });
  }

  /* ----------------------------------------------------------
     NAV: link da seção atual + barra de progresso
     ---------------------------------------------------------- */
  function setupNav() {
    var links = $$('.nav-links a[href^="#"]');
    var map = [];
    links.forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      var el = id && document.getElementById(id);
      if (el) map.push({ a: a, el: el });
    });
    if (map.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          map.forEach(function (m) { m.a.classList.toggle('is-current', m.el === en.target); });
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      map.forEach(function (m) { io.observe(m.el); });
    }
    var bar = $('.read-progress');
    if (bar) {
      var tick = false;
      var onScroll = function () {
        if (tick) return;
        tick = true;
        requestAnimationFrame(function () {
          var h = document.documentElement.scrollHeight - window.innerHeight;
          bar.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + '%';
          tick = false;
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* ----------------------------------------------------------
     INICIALIZAÇÃO
     ---------------------------------------------------------- */
  function init(root) {
    root = root || document;
    $$('figure.code', root).forEach(setupCodeFigure);
    $$('pre code[class*="lang-"]', root).forEach(function (c) { highlight(c); });
    $$('[data-explorer]', root).forEach(setupExplorer);
    $$('[data-tabs]', root).forEach(setupTabs);
    $$('[data-quiz]', root).forEach(setupQuiz);
    $$('input[data-filter]', root).forEach(setupFilter);
  }

  window.Balaio = {
    $: $,
    $$: $$,
    esc: esc,
    highlight: highlight,
    copyText: copyText,
    downloadText: downloadText,
    init: init,
    reduceMotion: reduceMotion,
    sleep: function (ms) { return new Promise(function (r) { setTimeout(r, reduceMotion ? 0 : ms); }); }
  };

  init(document);
  setupNav();
})();
