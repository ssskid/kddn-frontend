(function () {
  'use strict';
  var tagSelect = document.getElementById('post-tag');
  if (!tagSelect) return;
  var boardSelect = document.querySelector('#post-compose-form select[name="board"]');
  var template = document.getElementById('post-tag-options');
  if (!boardSelect || !template || !template.content) return;

  function matchesBoard(board) {
    if (tagSelect.options.length === 0) return false;
    for (var i = 0; i < tagSelect.options.length; i++) {
      if (tagSelect.options[i].getAttribute('data-board') !== board) return false;
    }
    return true;
  }

  function refill(board) {
    while (tagSelect.firstChild) {
      tagSelect.removeChild(tagSelect.firstChild);
    }
    var source = template.content.querySelectorAll('option');
    var firstAllowed = null, firstAny = null;
    for (var i = 0; i < source.length; i++) {
      if (source[i].getAttribute('data-board') !== board) continue;
      var option = source[i].cloneNode(true);
      tagSelect.appendChild(option);
      if (!firstAny) firstAny = option;
      if (!firstAllowed && option.getAttribute('data-admin-only') !== 'true') firstAllowed = option;
    }
    var pick = firstAllowed || firstAny;
    if (pick) pick.selected = true;
  }

  function sync(force) {
    var board = boardSelect.value;
    if (!force && matchesBoard(board)) return;
    refill(board);
  }

  boardSelect.addEventListener('change', function () { sync(true); });
  window.addEventListener('pageshow', function () { sync(false); });
  sync(false);
})();
