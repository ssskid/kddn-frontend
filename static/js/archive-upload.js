(function () {
  'use strict';
  var field = document.getElementById('archive-file-field');
  if (!field) return;
  var input = field.querySelector('input[type="file"][name="files"]');
  var status = document.getElementById('archive-file-status');
  var boards = (field.getAttribute('data-boards') || '').split(',');
  var maxCount = parseInt(field.getAttribute('data-max-count') || '3', 10);
  var maxFile = parseInt(field.getAttribute('data-max-file') || '0', 10);
  var maxTotal = parseInt(field.getAttribute('data-max-total') || '0', 10);
  var existing = parseInt(field.getAttribute('data-existing') || '0', 10);
  var boardSelect = document.querySelector('#post-compose-form select[name="board"]');
  var boardHidden = document.querySelector('#post-compose-form input[name="board"]');
  function currentBoard() {
    if (boardSelect) return boardSelect.value;
    if (boardHidden) return boardHidden.value;
    return field.getAttribute('data-current') || '';
  }
  function sync() {
    var on = boards.indexOf(currentBoard()) >= 0;
    field.hidden = !on;
    if (input) input.disabled = !on;
  }
  function mb(bytes) { return (bytes / 1048576).toFixed(1) + ' MB'; }
  if (boardSelect) boardSelect.addEventListener('change', sync);
  sync();
  if (!input || !status) return;
  input.addEventListener('change', function () {
    var files = Array.prototype.slice.call(input.files || []);
    var removing = document.querySelectorAll('input[name="removeFile"]:checked').length;
    var total = 0, problem = '';
    if (files.length + existing - removing > maxCount) problem = '게시물당 파일은 최대 ' + maxCount + '개입니다.';
    files.forEach(function (f) {
      total += f.size;
      if (!problem && maxFile && f.size > maxFile) problem = f.name + ': 파일 하나는 ' + mb(maxFile) + '까지입니다.';
    });
    if (!problem && maxTotal && total > maxTotal) problem = '한 번에 올리는 합계는 ' + mb(maxTotal) + '까지입니다.';
    if (problem) { input.value = ''; status.textContent = problem; return; }
    status.textContent = files.length ? files.length + '개, 합계 ' + mb(total) + ' 선택. 저장하면 서버에서 형식 확인과 백신 검사를 합니다.' : '';
  });
})();
