(() => {
  const markup = /<\s*\/?\s*[a-z][^>]*>/is;
  document.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const title = form.querySelector('input[name="title"]');
    const comment = form.matches('.comment-compose, .comment-edit-form, .comment-reply-form')
      ? form.querySelector('textarea[name="body"]') : null;
    const field = title && markup.test(title.value) ? title
      : comment && markup.test(comment.value) ? comment : null;
    if (!field) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.alert(field === title
      ? '제목에는 HTML 태그를 사용할 수 없습니다. 태그를 삭제한 후 다시 저장해 주세요.'
      : '댓글에는 HTML 태그를 사용할 수 없습니다. 태그를 삭제한 후 다시 등록해 주세요.');
    field.focus();
  }, true);
})();
// Confirmation prompts for delete forms (replaces inline onsubmit so CSP can forbid inline script).
document.addEventListener('submit', event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.dataset.confirm) return;
  if (!window.confirm(form.dataset.confirm)) event.preventDefault();
});
