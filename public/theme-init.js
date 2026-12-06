(function () {
  try {
    var saved = window.localStorage.getItem('berkut-theme');
    var theme = saved === 'light' ? 'light' : 'dark';
    var html = document.documentElement;
    html.classList.remove('dark', 'light');
    html.classList.add(theme);
    var meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#060606' : '#FFFFFF');
    }
  } catch (e) {
    // ignore storage restriction
  }
})();
