(() => {
  const end = Date.parse("2027-01-01T05:00:00+03:00");
  const seenKey = "porukam:new-year-night-2027";
  const landingPage = /^\/(?:index\.html|(?:about|afisha|bar|contacts|delivery|kitchen|lunch|menu)(?:\/|\.html|\/index\.html)?)?$/;
  if (!landingPage.test(location.pathname) || Date.now() >= end || !window.HTMLDialogElement?.prototype.showModal) return;

  function hasSeenPoster() {
    try { return sessionStorage.getItem(seenKey) === "seen"; }
    catch { return false; }
  }

  async function showPoster() {
    if (hasSeenPoster() || Date.now() >= end || document.querySelector("dialog[open], .ny27-promo")) return;

    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/new-year-2027/promo.css";
    const styled = new Promise((resolve, reject) => {
      stylesheet.addEventListener("load", resolve, { once: true });
      stylesheet.addEventListener("error", reject, { once: true });
    });
    document.head.append(stylesheet);

    const dialog = document.createElement("dialog");
    dialog.className = "ny27-promo";
    dialog.setAttribute("aria-label", "Новогодняя ночь 2027");
    dialog.innerHTML = `
      <button class="ny27-close" type="button" aria-label="Закрыть афишу" autofocus><span aria-hidden="true">×</span></button>
      <img src="/assets/new-year-2027/poster.webp" width="1080" height="1350" alt="Афиша новогодней ночи в «По рукам». 31 декабря, 6 499 ₽ с гостя.">
      <div class="ny27-promo-actions"><a href="/new-year-2027/">Узнать подробнее</a></div>
    `;
    document.body.append(dialog);

    try {
      await Promise.all([styled, dialog.querySelector("img").decode()]);
    } catch {
      dialog.remove();
      stylesheet.remove();
      return;
    }

    if (document.querySelector("dialog[open]") || Date.now() >= end) {
      dialog.remove();
      stylesheet.remove();
      return;
    }
    if (document.visibilityState === "hidden") {
      dialog.remove();
      stylesheet.remove();
      document.addEventListener("visibilitychange", showPoster, { once: true });
      return;
    }

    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      stylesheet.remove();
    }, { once: true });
    dialog.showModal();
    try { sessionStorage.setItem(seenKey, "seen"); }
    catch { /* The poster works when session storage is disabled. */ }
  }

  if (document.visibilityState === "hidden") {
    document.addEventListener("visibilitychange", showPoster, { once: true });
  } else {
    showPoster();
  }
})();
