document.addEventListener('DOMContentLoaded', () => {
  const button = document.getElementById('clear-read-state');
  const status = document.getElementById('read-state-status');
  if (!button || !status) return;

  button.addEventListener('click', () => {
    try {
      localStorage.removeItem('kddn-read-posts-v1');
      status.textContent = '이 브라우저의 읽음 표시를 초기화했습니다. 게시판을 다시 열면 모두 안읽음으로 표시됩니다.';
    } catch {
      status.textContent = '브라우저 저장소에 접근할 수 없어 초기화하지 못했습니다.';
    }
  });
});
