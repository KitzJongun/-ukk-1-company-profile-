(function () {
  "use strict";

  var assets = Array.prototype.slice.call(document.querySelectorAll(".asset"));
  var dialog = document.getElementById("lightbox");
  if (!assets.length || !dialog || typeof dialog.showModal !== "function") return;

  var image = dialog.querySelector("[data-lightbox-image]");
  var title = dialog.querySelector("[data-lightbox-title]");
  var meta = dialog.querySelector("[data-lightbox-meta]");
  var counter = dialog.querySelector("[data-lightbox-counter]");
  var closeButton = dialog.querySelector("[data-lightbox-close]");
  var prevButton = dialog.querySelector("[data-lightbox-prev]");
  var nextButton = dialog.querySelector("[data-lightbox-next]");
  var activeIndex = 0;
  var opener = null;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function render(index) {
    activeIndex = (index + assets.length) % assets.length;
    var trigger = assets[activeIndex];
    var src = trigger.getAttribute("data-src");
    var label = trigger.getAttribute("data-name") || "";
    var file = trigger.getAttribute("data-file") || "";
    var size = trigger.getAttribute("data-size") || "";
    var sprite = trigger.classList.contains("asset--sprite");

    image.src = src;
    image.alt = trigger.querySelector("img") ? trigger.querySelector("img").alt : label;
    title.textContent = label;
    meta.textContent = file + (size ? " · " + size : "");
    counter.textContent = pad(activeIndex + 1) + " / " + pad(assets.length);
    dialog.classList.toggle("is-sprite", sprite);

    if (prevButton) prevButton.disabled = assets.length < 2;
    if (nextButton) nextButton.disabled = assets.length < 2;
  }

  function open(index, trigger) {
    opener = trigger || null;
    render(index);
    if (!dialog.open) dialog.showModal();
    document.body.classList.add("lightbox-open");
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  function step(direction) {
    render(activeIndex + direction);
  }

  assets.forEach(function (asset, index) {
    asset.addEventListener("click", function () {
      open(index, asset);
    });
  });

  if (closeButton) closeButton.addEventListener("click", close);
  if (prevButton) {
    prevButton.addEventListener("click", function () {
      step(-1);
    });
  }
  if (nextButton) {
    nextButton.addEventListener("click", function () {
      step(1);
    });
  }

  dialog.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  });

  // Clicking the dimmed area outside the panel closes the viewer.
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) close();
  });

  dialog.addEventListener("close", function () {
    document.body.classList.remove("lightbox-open");
    image.removeAttribute("src");
    if (opener) {
      opener.focus({ preventScroll: true });
      opener = null;
    }
  });
})();
