// Tiny regex tokenizer for curated snippets. [[mark id cur=3]]...[[/mark]] spotlights a range.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const re = (src: string, flags = 'y') => new RegExp(src, flags);
const words = (list: string[]) => re('\\b(?:' + list.join('|') + ')\\b');

type Rule = [string, RegExp];
type Token = { s: number; e: number; c: string };
type Mark = { start: number; end: number; id: string; attrs: string };

const LANGS: Record<string, Rule[]> = {
  csharp: [
    ['com', re('//.*')],
    ['str', re('"(?:[^"\\\\\\n]|\\\\.)*"')],
    ['kw', words(['var', 'new', 'return', 'async', 'await', 'using', 'static', 'void', 'int', 'string', 'bool', 'class', 'null', 'true', 'false', 'public', 'private', 'decimal', 'is', 'interface', 'record', 'readonly'])],
    ['num', re('\\b\\d+(?:\\.\\d+)?\\b')],
    ['fn', re('\\b[A-Za-z_]\\w*(?=\\()')],
    ['ty', re('\\b[A-Z]\\w*')],
  ],
  xml: [
    ['com', re('<!--[\\s\\S]*?-->')],
    ['tag', re('</?[A-Za-z][\\w.:-]*')],
    ['pun', re('/?>')],
    ['at', re('[A-Za-z][\\w.:-]*(?=\\s*=)')],
    ['str', re('"[^"]*"')],
  ],
  js: [
    ['com', re('//.*')],
    ['str', re('"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|`[^`\\n]*`')],
    ['kw', words(['const', 'let', 'var', 'function', 'async', 'await', 'return', 'new', 'null', 'true', 'false'])],
    ['num', re('\\b\\d+(?:\\.\\d+)?\\b')],
    ['fn', re('\\b[A-Za-z_$][\\w$]*(?=\\()')],
  ],
  py: [
    ['com', re('#.*')],
    ['str', re('"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'')],
    ['at', re('@[\\w.]+')],
    ['kw', words(['from', 'import', 'async', 'await', 'def', 'return', 'class', 'None', 'True', 'False'])],
    ['num', re('\\b\\d+(?:\\.\\d+)?\\b')],
    ['fn', re('\\b[A-Za-z_]\\w*(?=\\()')],
    ['ty', re('\\b[A-Z]\\w*')],
  ],
  il: [
    ['com', re('//.*')],
    ['kw', re('\\.method\\b|\\bstatic\\b')],
    ['op', re('\\b(?:ldarg\\.\\d|ldarg|ldc\\.i4(?:\\.\\d|\\.s)?|add|sub|mul|ret|call|callvirt)\\b')],
    ['ty', words(['int32', 'int64', 'string', 'void', 'bool'])],
    ['fn', re('\\b[A-Za-z_]\\w*(?=\\()')],
  ],
  term: [
    ['pun', re('^\\$', 'ym')],
    ['kw', words(['dotnet', 'docker', 'curl'])],
    ['at', re('(?<=\\s)-{1,2}[A-Za-z][\\w-]*')],
  ],
  http: [
    ['kw', re('^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\\b', 'ym')],
    ['ty', re('HTTP/[\\d.]+')],
    ['at', re('^[A-Za-z][\\w-]*(?=:)', 'ym')],
    ['str', re('"[^"\\n]*"')],
    ['num', re('(?<=HTTP/[\\d.]+ )[1-5]\\d\\d\\b')],
  ],
  conf: [
    ['com', re('#.*')],
    ['kw', words(['upstream', 'server', 'listen', 'location', 'proxy_pass', 'ssl_certificate_key', 'ssl_certificate', 'ssl'])],
    ['num', re('\\b\\d+(?:\\.\\d+)*(?::\\d+)?\\b')],
  ],
  dockerfile: [
    ['com', re('^#.*', 'ym')],
    ['kw', re('^(?:FROM|WORKDIR|COPY|RUN|ENV|EXPOSE|ENTRYPOINT|CMD|USER|ARG)\\b', 'ym')],
    ['kw', words(['AS'])],
    ['at', re('--[a-z]+(?:=\\w+)?')],
    ['str', re('"[^"\\n]*"')],
    ['num', re('\\b\\d+(?:\\.\\d+)?\\b')],
  ],
  json: [
    ['at', re('"[^"\\n]*"(?=\\s*:)')],
    ['str', re('"[^"\\n]*"')],
    ['num', re('\\b\\d+(?:\\.\\d+)?\\b')],
    ['kw', words(['true', 'false', 'null'])],
  ],
};
LANGS.sh = LANGS.term;

function scan(text: string, rules: Rule[]) {
  const out: Token[] = [];
  const plain = re('\\w+|[\\s\\S]');
  for (let i = 0; i < text.length;) {
    let hit: [string, number] | null = null;
    for (const [cls, rx] of rules) {
      rx.lastIndex = i;
      const m = rx.exec(text);
      if (m && m[0].length) { hit = [cls, m[0].length]; break; }
    }
    if (hit) { out.push({ s: i, e: i + hit[1], c: hit[0] }); i += hit[1]; continue; }
    plain.lastIndex = i;
    i += plain.exec(text)![0].length;
  }
  return out;
}

const MARK = /\[\[mark ([\w-]+)((?: (?:cur|step|until)=[\w,-]+)*)\]\]|\[\[\/mark\]\]/g;

function html(src: string, lang: string) {
  src = src.replace(/^\n|\n$/g, '');
  const marks: Mark[] = [], open: Omit<Mark, 'end'>[] = [];
  let clean = '', last = 0;
  MARK.lastIndex = 0;
  for (let m; (m = MARK.exec(src));) {
    clean += src.slice(last, m.index);
    last = MARK.lastIndex;
    if (m[1]) open.push({ start: clean.length, id: m[1], attrs: m[2] });
    else if (open.length) marks.push({ ...open.pop()!, end: clean.length });
    else throw new Error('highlight: [[/mark]] without [[mark]]');
  }
  if (open.length) throw new Error(`highlight: unclosed [[mark ${open[0].id}]]`);
  clean += src.slice(last);

  const tokens = scan(clean, LANGS[lang] || []);
  const cuts = new Set([0, clean.length]);
  tokens.forEach((t) => { cuts.add(t.s); cuts.add(t.e); });
  marks.forEach((m) => { cuts.add(m.start); cuts.add(m.end); });
  const pos = [...cuts].sort((a, b) => a - b);

  let out = '';
  for (let k = 0; k < pos.length; k++) {
    const a = pos[k];
    marks.filter((m) => m.end === a && m.start < m.end).forEach(() => { out += '</span>'; });
    marks.filter((m) => m.start === a && m.start < m.end).sort((x, y) => y.end - x.end).forEach((m) => {
      out += `<span class="mk" data-mk="${m.id}"${m.attrs.replace(/ (\w+)=([\w,-]+)/g, ' data-$1="$2"')}>`;
    });
    const b = pos[k + 1];
    if (b === undefined) break;
    const text = esc(clean.slice(a, b));
    const tok = tokens.find((t) => t.s <= a && t.e >= b);
    out += tok ? `<span class="tk-${tok.c}">${text}</span>` : text;
  }
  return out;
}

const block = (src: string, lang: string) => `<pre class="code lang-${lang}"><code>${html(src, lang)}</code></pre>`;

export const Highlight = { html, block };
