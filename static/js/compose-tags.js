(function () {
  'use strict';
  var tagSelect = document.getElementById('post-tag');
  if (!tagSelect) return;
  var boardSelect = document.querySelector('#post-compose-form select[name="board"]');
  if (!boardSelect) return;
  function sync(resetSelection) {
    var board = boardSelect.value;
    var options = Array.prototype.slice.call(tagSelect.options);
    var firstAllowed = null, firstAny = null;
    options.forEach(function (option) {
      var match = option.getAttribute('data-board') === board;
      option.hidden = !match;
      option.disabled = !match;
      if (match && !firstAny) firstAny = option;
      if (match && !firstAllowed && option.getAttribute('data-admin-only') !== 'true') firstAllowed = option;
    });
    var current = tagSelect.options[tagSelect.selectedIndex];
    if (resetSelection || !current || current.disabled) {
      var pick = firstAllowed || firstAny;
      if (pick) pick.selected = true;
    }
  }
  boardSelect.addEventListener('change', function () { sync(true); });
  sync(false);
})();
