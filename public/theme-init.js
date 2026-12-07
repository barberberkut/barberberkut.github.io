(function () {
  // Сайт всегда работает в тёмной теме; удаляем старое значение из localStorage, если было.
  try {
    window.localStorage.removeItem('berkut-theme');
  } catch (e) {
    // ignore storage restriction
  }
  document.documentElement.classList.remove('light');
  document.documentElement.classList.add('dark');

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
