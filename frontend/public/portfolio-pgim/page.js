/* rifa-folio : the page files itself as you read.
   Each chapter slides its labelled tab out of the right edge once the reader
   passes it; tabs stay filed, stay clickable, and the colophon prints the
   whole index. */

(function () {
  "use strict";

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tabs__tab"));
  var tabsNav = document.querySelector(".tabs");
  var entries = Array.prototype.slice.call(document.querySelectorAll("[data-sc-entry]"));
  if (!tabs.length || !entries.length) return;

  var byId = {};
  entries.forEach(function (el) {
    byId[el.getAttribute("data-sc-entry")] = el;
  });

  var raf = 0;

  function documentTop(el) {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  function update() {
    raf = 0;
    var line = window.scrollY + window.innerHeight * 0.62;
    var current = null;
    var currentEl = null;

    entries.forEach(function (el) {
      if (documentTop(el) <= line) {
        current = el.getAttribute("data-sc-entry");
        currentEl = el;
      }
    });

    if (tabsNav && currentEl) {
      tabsNav.classList.toggle("is-ink", currentEl.classList.contains("chapter--ink"));
    }

    tabs.forEach(function (tab) {
      var id = tab.getAttribute("data-tab");
      var target = byId[id];
      var filed = !!target && documentTop(target) <= line;
      var isCurrent = filed && id === current;

      tab.classList.toggle("is-filed", filed);
      tab.classList.toggle("is-current", isCurrent);
      if (isCurrent) tab.setAttribute("aria-current", "true");
      else tab.removeAttribute("aria-current");
    });
  }

  function schedule() {
    if (raf) return;
    raf = window.requestAnimationFrame(update);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("load", schedule);

  if (window.ResizeObserver) {
    var ro = new ResizeObserver(schedule);
    ro.observe(document.body);
  }

  // Clicking a tab goes where the tab says; keep focus on the tab so the
  // keyboard reader is not thrown to the top of the document.
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function (event) {
      var target = byId[tab.getAttribute("data-tab")];
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      if (history.replaceState) history.replaceState(null, "", "#" + target.id);
    });
  });

  if (window.ScrollCraft) {
    window.ScrollCraft.mount(document.body);
  }

  update();
  // The engine writes act heights on mount; measure again once that lands.
  window.requestAnimationFrame(schedule);
})();

/* certificate library : every kept certificate opens in a full-size viewer. */
(function () {
  "use strict";

  var cards = Array.prototype.slice.call(document.querySelectorAll(".cert-card"));
  var viewer = document.getElementById("cert-viewer");
  if (!cards.length || !viewer) return;

  var image = viewer.querySelector("[data-cert-image]");
  var count = viewer.querySelector("[data-cert-count]");
  var title = viewer.querySelector("[data-cert-title]");
  var meta = viewer.querySelector("[data-cert-meta]");
  var prev = viewer.querySelector("[data-cert-prev]");
  var next = viewer.querySelector("[data-cert-next]");
  var close = viewer.querySelector("[data-cert-close]");
  var index = 0;

  var archive = document.querySelector("[data-archive-toggle]");
  var collection = document.getElementById("cert-collection");
  var archiveClose = collection && collection.querySelector("[data-archive-close]");
  var archiveCue = document.querySelector("[data-archive-cue]");
  var archiveTimer = 0;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var archiveDuration = reduceMotion ? 0 : 540;

  function pad(i) {
    var n = String(i + 1);
    return n.length < 2 ? "0" + n : n;
  }

  function preload(offset) {
    var card = cards[(offset + cards.length) % cards.length];
    var img = new Image();
    img.src = card.getAttribute("data-cert-src");
  }

  function render() {
    var card = cards[index];
    var thumb = card.querySelector("img");
    image.src = card.getAttribute("data-cert-src");
    image.alt = thumb ? thumb.alt : "";
    title.textContent = card.getAttribute("data-cert-title") || "";
    meta.textContent = card.getAttribute("data-cert-meta") || "";
    count.textContent = pad(index) + " / " + pad(cards.length - 1);
  }

  function step(delta) {
    index = (index + delta + cards.length) % cards.length;
    render();
    preload(index + 1);
    preload(index - 1);
  }

  function open(i) {
    index = i;
    render();
    document.documentElement.classList.add("cert-viewer-open");
    if (typeof viewer.showModal === "function") viewer.showModal();
    else viewer.setAttribute("open", "");
    preload(index + 1);
    preload(index - 1);
  }

  function shut() {
    if (typeof viewer.close === "function") viewer.close();
    else viewer.removeAttribute("open");
  }

  function collectionInner() {
    return collection.querySelector(".cert-collection__inner");
  }

  function openCollection() {
    window.clearTimeout(archiveTimer);
    collection.hidden = false;
    // Pin 0 first, then animate to the measured content height so the panel
    // opens even where fr-unit transitions are not interpolated.
    collection.style.height = "0px";
    void collection.offsetHeight;
    collection.style.height = collectionInner().offsetHeight + "px";
    archive.setAttribute("aria-expanded", "true");
    if (archiveCue) archiveCue.textContent = "Tutup arsip";
    archiveTimer = window.setTimeout(function () {
      collection.style.height = "auto";
      var first = collection.querySelector(".cert-card");
      if (first) first.focus({ preventScroll: true });
      collection.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, archiveDuration);
  }

  function closeCollection() {
    window.clearTimeout(archiveTimer);
    collection.style.height = collectionInner().offsetHeight + "px";
    void collection.offsetHeight;
    collection.style.height = "0px";
    archive.setAttribute("aria-expanded", "false");
    if (archiveCue) archiveCue.textContent = "Buka arsip";
    archiveTimer = window.setTimeout(function () {
      collection.hidden = true;
      collection.style.height = "";
    }, archiveDuration);
    archive.focus({ preventScroll: true });
    archive.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  if (archive && collection && archiveClose) {
    archive.addEventListener("click", function () {
      if (archive.getAttribute("aria-expanded") === "true") closeCollection();
      else openCollection();
    });

    archiveClose.addEventListener("click", closeCollection);

    collection.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeCollection();
    });
  }

  cards.forEach(function (card, i) {
    card.addEventListener("click", function () {
      open(i);
    });
  });

  close.addEventListener("click", shut);
  prev.addEventListener("click", function () {
    step(-1);
  });
  next.addEventListener("click", function () {
    step(1);
  });

  viewer.addEventListener("close", function () {
    document.documentElement.classList.remove("cert-viewer-open");
  });

  // Arrow keys browse the library while the viewer is open.
  viewer.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  });

  // A click on the dimmed backdrop (the dialog itself, not its panel content).
  viewer.addEventListener("click", function (event) {
    if (event.target === viewer) shut();
  });
})();
