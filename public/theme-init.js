(function () {
  try {
    var saved = window.localStorage.getItem('berkut-theme');
    var theme = saved === 'light' ? 'light' : 'dark';
    var html = document.documentElement;
    html.classList.remove('dark', 'light');
    html.classList.add(theme);
    var meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0A0A0B' : '#F4F1EA');
    }
  } catch (e) {
    // ignore storage restriction
  }

  // Если JS-бандл завис на загрузке дольше 5 сек (например, из-за медленного VPN),
  // прямо на статичной заставке показываем подсказку «Лучше без VPN».
  window.setTimeout(function () {
    var boot = document.getElementById('berkut-boot');
    if (!boot) return;
    var caption = document.getElementById('berkut-boot-caption');
    var hint = document.getElementById('berkut-boot-hint');
    var actions = document.getElementById('berkut-boot-actions');
    var reloadBtn = document.getElementById('berkut-boot-reload');
    if (caption) {
      caption.textContent = 'Лучше без VPN';
      caption.className = 'boot__caption boot__caption--warn';
    }
    if (hint) {
      hint.textContent = 'Загрузка затянулась. Отключите VPN и обновите страницу.';
      hint.hidden = false;
    }
    if (actions) {
      actions.hidden = false;
    }
    if (reloadBtn && !reloadBtn.dataset.bound) {
      reloadBtn.dataset.bound = '1';
      reloadBtn.addEventListener('click', function () {
        window.location.reload();
      });
    }
  }, 5000);
})();
