(() => {
  const content = document.querySelector('.rich-content');
  if (!content || !window.renderMathInElement) return;
  window.renderMathInElement(content, {
    delimiters: [
      { left: '\\[', right: '\\]', display: true },
      { left: '\\(', right: '\\)', display: false }
    ],
    throwOnError: false,
    trust: false,
    strict: 'warn'
  });
})();
