/* ==========================================================================
   Яндекс Почта — JS-очистка рекламы.
   CSS скрывает известные блоки, а этот скрипт дочищает то, что Почта
   отрисовывает динамически (SPA) и с обфусцированными именами классов:
   рекламные строки в списке писем и правую колонку с пометкой «Реклама».

   Защита от ложных срабатываний: никогда не скрываем крупные контейнеры
   (больше 40% площади окна) и служебные корневые элементы.
   ========================================================================== */
(function () {
  "use strict";

  const AD_NETWORKS = [
    "yabs.yandex",
    "an.yandex",
    "adfox.",
    "googlesyndication",
    "doubleclick"
  ];

  function isSafeToHide(el) {
    if (!el || !el.tagName) return false;
    if (["HTML", "BODY", "MAIN", "FORM"].includes(el.tagName)) return false;
    const rect = el.getBoundingClientRect();
    const limit = window.innerWidth * window.innerHeight * 0.4;
    return rect.width * rect.height < limit;
  }

  function hideEl(el) {
    if (isSafeToHide(el) && el.style.display !== "none") {
      el.style.setProperty("display", "none", "important");
    }
  }

  function textLooksLikeAdLabel(text) {
    if (!text) return false;
    const t = text.trim().toLowerCase();
    if (t.length > 40) return false;
    if (/отключить/.test(t)) return false;
    return (
      t === "реклама" ||
      t.startsWith("(реклама") ||
      /^реклама\s*[·/|]/.test(t) ||
      /[([]реклама[\])]/.test(t)
    );
  }

  function removeAdRowsInList(root) {
    const candidates = root.querySelectorAll("span, div, a, small");
    for (const el of candidates) {
      if (el.children.length > 2) continue;
      if (!textLooksLikeAdLabel(el.textContent)) continue;

      let node = el;
      for (let i = 0; i < 8 && node; i++) {
        node = node.parentElement;
        if (!node) break;
        const cls = node.className || "";
        if (
          node.tagName === "LI" ||
          node.getAttribute("role") === "row" ||
          (typeof cls === "string" &&
            /MessageList-Item|mail-MessageSnippet|ns-view-messages-item/i.test(cls))
        ) {
          hideEl(node);
          break;
        }
      }
    }
  }

  function removeAdBlocks(root) {
    const sel = AD_NETWORKS.map((d) => `[src*="${d}"], [href*="${d}"]`).join(", ");
    root.querySelectorAll(sel).forEach((el) => {
      hideEl(el);
      const parent = el.parentElement;
      if (parent && parent.children.length <= 2) hideEl(parent);
    });

    root.querySelectorAll("div, section, aside").forEach((el) => {
      if (el.children.length > 4) return;
      const t = (el.textContent || "").trim().toLowerCase();
      if (t.startsWith("отключить рекламу") && t.length < 60) {
        let node = el;
        for (let i = 0; i < 3 && node; i++) {
          if (!isSafeToHide(node.parentElement)) break;
          node = node.parentElement;
        }
        hideEl(node);
      }
    });

    root.querySelectorAll(
      '.DirectLine, #js-messages-direct, .BannersBlock, .RightColumnRoot, ' +
        '[class*="direct-ad"], [class*="DirectAd"], ' +
        '[data-testid^="page-layout_right-column_"], ' +
        'div[class*="disableAdsContainer"], .ComposeDoneScreen-Ads'
    ).forEach(hideEl);
  }

  function queryAllDeep(root, selector, out) {
    out = out || [];
    const list = root.querySelectorAll(selector);
    for (const el of list) {
      out.push(el);
      if (el.shadowRoot) queryAllDeep(el.shadowRoot, selector, out);
    }
    return out;
  }

  function removeBannerStrips(root) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const all = queryAllDeep(root, "div, section, aside, header, a");
    const matched = [];

    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (r.height < 20 || r.height > 160) continue;
      if (r.width < vw * 0.4) continue;
      if (r.width * r.height >= vw * vh * 0.4) continue;

      const t = (el.textContent || "").trim().toLowerCase();
      if (t.length > 300) continue;
      if (!t.includes("реклама") || t.includes("отключить")) continue;
      if (!el.querySelector("a, img")) continue;
      matched.push(el);
    }

    for (const el of matched) {
      const nested = matched.some((other) => other !== el && el.contains(other));
      if (!nested) hideEl(el);
    }
  }

  function sweep() {
    try {
      removeAdBlocks(document);
      removeAdRowsInList(document);
      removeBannerStrips(document);
    } catch (e) {
      /* не мешаем работе страницы */
    }
  }

  sweep();

  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      sweep();
    }, 300);
  });

  function startObserver() {
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    } else {
      setTimeout(startObserver, 100);
    }
  }
  startObserver();

  window.addEventListener("load", () => setTimeout(sweep, 500));
})();
