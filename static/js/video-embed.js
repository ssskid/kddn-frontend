(() => {
  const VIDEO_ID_RE = /^[\w-]{11}$/;

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a.video-embed[data-video]') : null;
    if (!link) return;
    event.preventDefault();

    const id = link.dataset.video || '';
    if (!VIDEO_ID_RE.test(id)) return;

    const wrapper = document.createElement('span');
    wrapper.className = link.className;

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
    iframe.title = '유튜브 영상';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';

    wrapper.append(iframe);
    link.replaceWith(wrapper);
    iframe.focus();
  });
})();
