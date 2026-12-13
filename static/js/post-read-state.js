(() => {
  const storageKey = 'kddn-read-posts-v1';
  const readIds = () => {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(Array.isArray(value) ? value.map(String) : []);
    } catch {
      return new Set();
    }
  };
  const saveIds = ids => {
    try { localStorage.setItem(storageKey, JSON.stringify([...ids].slice(-1000))); } catch { /* private mode may disable storage */ }
  };
  const formatDate = date => {
    const parts = new Intl.DateTimeFormat('ko-KR', {year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(date);
    const part = type => parts.find(item => item.type === type)?.value || '';
    return `${part('year')}.${part('month')}.${part('day')}`;
  };
  const updateTimes = () => {
    document.querySelectorAll('.relative-time[data-created-epoch]').forEach(node => {
      const createdAt = Number(node.dataset.createdEpoch);
      if (!Number.isFinite(createdAt)) return;
      const elapsed = Math.max(0, Date.now() - createdAt);
      if (elapsed < 60 * 1000) node.textContent = `${Math.floor(elapsed / 1000)}초 전`;
      else if (elapsed < 60 * 60 * 1000) node.textContent = `${Math.floor(elapsed / (60 * 1000))}분 전`;
      else if (elapsed < 24 * 60 * 60 * 1000) node.textContent = `${Math.floor(elapsed / (60 * 60 * 1000))}시간 전`;
      else node.textContent = formatDate(new Date(createdAt));
    });
  };

  const ids = readIds();
  document.querySelectorAll('[data-read-state][data-post-id]').forEach(badge => {
    const postId = String(badge.dataset.postId);
    if (badge.closest('tr')?.classList.contains('post-deleted')) {
      badge.hidden = true;
      return;
    }
    const isRead = ids.has(postId);
    badge.textContent = isRead ? '읽음' : '안읽음';
    badge.classList.toggle('is-read', isRead);
    badge.classList.toggle('is-unread', !isRead);
  });

  const article = document.querySelector('.post-content[data-post-id]');
  if (article && !article.classList.contains('article-deleted')) {
    ids.add(String(article.dataset.postId));
    saveIds(ids);
  }
  updateTimes();
  window.setInterval(updateTimes, 30_000);
})();
