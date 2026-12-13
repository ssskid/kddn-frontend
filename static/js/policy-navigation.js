document.querySelectorAll('[data-policy-back]').forEach((link) => {
  link.addEventListener('click', (event) => {
    try {
      if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
        event.preventDefault();
        history.back();
      }
    } catch (_) { /* Default link returns to the homepage. */ }
  });
});
