// Small sanitising Markdown renderer. Everything is HTML-escaped FIRST, then a few safe patterns are turned into tags.
// Supports: # headings, - lists, 1. lists, - [ ] / - [x] checklists, > quotes, ``` code ```, ---, **bold**, *italic*, ~~strike~~,
// `code`, [text](https://link) and bare https:// links. Links open in a new tab; only http(s) and mailto are allowed.
// NOTE: the same function is copied into index.html (between the MD markers). Keep both copies identical.
// MD-START
function md(src) {
  const E = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inline = s => {
    let t = E(s); const codes = [];
    t = t.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
    t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, (_, a, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${a}</a>`);
    t = t.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, p, u) => `${p}<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${u}</a>`);
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>").replace(/~~([^~]+)~~/g, "<del>$1</del>");
    return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  };
  const L = String(src == null ? "" : src).replace(/\r/g, "").split("\n"), out = []; let i = 0, m;
  const li = x => { const c = x.match(/^\[([ xX])\]\s+(.*)$/); return c ? `<li class="chk${c[1] === " " ? "" : " on"}"><span aria-hidden="true">${c[1] === " " ? "☐" : "☑"}</span> ${inline(c[2])}</li>` : `<li>${inline(x)}</li>`; };
  while (i < L.length) {
    const s = L[i];
    if (/^\s*$/.test(s)) { i++; continue; }
    if (/^```/.test(s)) { const b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push(`<pre><code>${E(b.join("\n"))}</code></pre>`); continue; }
    if ((m = s.match(/^(#{1,4})\s+(.*)$/))) { const n = m[1].length + 2; out.push(`<h${n}>${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(s)) { out.push("<hr>"); i++; continue; }
    if (/^>\s?/.test(s)) { const b = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(L[i++].replace(/^>\s?/, "")); out.push(`<blockquote>${b.map(inline).join("<br>")}</blockquote>`); continue; }
    if (/^\s*[-*+]\s+/.test(s)) { const b = []; while (i < L.length && /^\s*[-*+]\s+/.test(L[i])) b.push(L[i++].replace(/^\s*[-*+]\s+/, "")); out.push(`<ul>${b.map(li).join("")}</ul>`); continue; }
    if (/^\s*\d+[.)]\s+/.test(s)) { const b = []; while (i < L.length && /^\s*\d+[.)]\s+/.test(L[i])) b.push(L[i++].replace(/^\s*\d+[.)]\s+/, "")); out.push(`<ol>${b.map(x => `<li>${inline(x)}</li>`).join("")}</ol>`); continue; }
    out.push(`<p>${inline(s)}</p>`); i++;
  }
  return out.join("");
}
// MD-END
export { md };
