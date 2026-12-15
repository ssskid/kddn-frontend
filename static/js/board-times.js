(() => {
  const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Seoul'
  });
  function updateTimes() {
    document.querySelectorAll('.relative-time[data-created-epoch]').forEach(node => {
      const createdAt = Number(node.dataset.createdEpoch);
      if (!Number.isFinite(createdAt) || createdAt <= 0) return;
      const elapsed = Math.max(0, Date.now() - createdAt);
      if (elapsed < 60_000) node.textContent = `${Math.floor(elapsed / 1000)}초 전`;
      else if (elapsed < 3_600_000) node.textContent = `${Math.floor(elapsed / 60_000)}분 전`;
      else if (elapsed < 86_400_000) node.textContent = `${Math.floor(elapsed / 3_600_000)}시간 전`;
      else {
        const parts = dateFormatter.formatToParts(new Date(createdAt));
        const part = type => parts.find(item => item.type === type)?.value || '';
        node.textContent = `${part('year')}.${part('month')}.${part('day')}`;
      }
    });
  }
  updateTimes();
  window.setInterval(updateTimes, 1000);
})();
