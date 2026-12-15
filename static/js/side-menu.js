(function () {
  var KEY = 'kddn.sideMenu';
  var root = document.documentElement;
  var menu = document.getElementById('side-menu');
  if (!menu) return;
  var button = menu.querySelector('.side-toggle');
  function apply(collapsed) {
    root.classList.toggle('side-collapsed', collapsed);
    button.setAttribute('aria-expanded', String(!collapsed));
    button.querySelector('.side-toggle-icon').textContent = collapsed ? '»' : '«';
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  root.classList.add('has-side-menu');
  apply(saved === 'collapsed');
  button.addEventListener('click', function () {
    var collapsed = !root.classList.contains('side-collapsed');
    apply(collapsed);
    try { localStorage.setItem(KEY, collapsed ? 'collapsed' : 'open'); } catch (e) {}
  });
})();
