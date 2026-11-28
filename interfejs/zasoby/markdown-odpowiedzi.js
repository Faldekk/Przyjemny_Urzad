'use strict';

window.answerMarkdown = (() => {
  function append(parent, tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }

  function safeLink(href) {
    try {
      const url = new URL(href, location.href);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url;
    } catch { /* Nieprawidłowy adres pozostaje zwykłym tekstem. */ }
    return null;
  }

  const tags = {paragraph:'p', strong:'strong', em:'em', del:'del', blockquote:'blockquote'};

  function render(parent, tokens) {
    for (const token of tokens) {
      if (token.type === 'space' || token.type === 'def') continue;
      if (tags[token.type]) {
        render(append(parent, tags[token.type]), token.tokens);
      } else if (token.type === 'heading') {
        render(append(parent, 'h' + Math.min(6, token.depth + 2)), token.tokens);
      } else if (token.type === 'list') {
        const list = append(parent, token.ordered ? 'ol' : 'ul');
        if (token.ordered && token.start !== 1) list.start = token.start;
        for (const item of token.items) render(append(list, 'li'), item.tokens);
      } else if (token.type === 'table') {
        const table = append(append(parent, 'div'), 'table');
        table.parentNode.className = 'answer-table';
        const header = append(append(table, 'thead'), 'tr');
        for (const cell of token.header) render(append(header, 'th'), cell.tokens);
        const body = append(table, 'tbody');
        for (const row of token.rows) {
          const tr = append(body, 'tr');
          for (const cell of row) render(append(tr, 'td'), cell.tokens);
        }
      } else if (token.type === 'link') {
        const url = safeLink(token.href);
        if (!url) {
          render(parent, token.tokens);
          continue;
        }
        const link = append(parent, 'a');
        link.href = url.href;
        if (url.origin !== location.origin) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        render(link, token.tokens);
      } else if (token.type === 'code') {
        append(append(parent, 'pre'), 'code', token.text);
      } else if (token.type === 'codespan') {
        append(parent, 'code', token.text);
      } else if (token.type === 'br' || token.type === 'hr') {
        append(parent, token.type);
      } else if (token.type === 'text' && token.tokens) {
        render(parent, token.tokens);
      } else {
        parent.append(document.createTextNode(token.text ?? token.raw ?? ''));
      }
    }
  }

  function element(markdown) {
    const output = document.createElement('div');
    output.className = 'answer-markdown';
    const source = String(markdown ?? '').trim();
    if (!source) return output;
    if (window.marked?.lexer) render(output, window.marked.lexer(source, {gfm:true}));
    else output.textContent = source;
    return output;
  }

  function show(target, markdown) {
    target.replaceChildren();
    if (markdown) target.append(element(markdown));
  }

  return {element, show};
})();
