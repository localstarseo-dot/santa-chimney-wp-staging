(function () {
  "use strict";

  var header = document.getElementById("scs-native-header");
  var controller = header && header.querySelector(".scs-nav3__controller");
  var desktop = window.matchMedia("(min-width: 1121px)");

  function syncNavigation() {
    if (controller) controller.open = desktop.matches;
  }

  syncNavigation();
  if (desktop.addEventListener) desktop.addEventListener("change", syncNavigation);
  else desktop.addListener(syncNavigation);

  if (header) {
    header.querySelectorAll(".scs-nav3__dropdown").forEach(function (dropdown) {
      dropdown.addEventListener("toggle", function () {
        if (!dropdown.open) return;
        header.querySelectorAll(".scs-nav3__dropdown").forEach(function (other) {
          if (other !== dropdown) other.open = false;
        });
      });
    });
  }

  var timer = document.querySelector("[data-scs-global-timer]");
  var duration = 59 * 60;
  var started = Date.now();

  function tick() {
    if (!timer) return;
    var elapsed = Math.floor((Date.now() - started) / 1000);
    var remaining = duration - (elapsed % (duration + 1));
    var minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
    var seconds = String(remaining % 60).padStart(2, "0");
    timer.textContent = minutes + ":" + seconds;
  }

  tick();
  window.setInterval(tick, 1000);

  document.querySelectorAll("[data-scs-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });
})();

(function () {
  const counters = document.querySelectorAll("[data-service-count]");
  if (!counters.length || !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const numbers = new Intl.NumberFormat("en-US");
  const watcher = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      watcher.unobserve(target);
      const label = target.textContent.trim();
      const limit = Number(label.replace(/\D/g, ""));
      const suffix = label.endsWith("+") ? "+" : "";
      let start;
      function count(now) {
        start ??= now;
        const progress = Math.min((now - start) / 650, 1);
        target.textContent = numbers.format(Math.round(limit * progress)) + suffix;
        if (progress < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    }
  }, { threshold: 0.5 });
  counters.forEach(counter => watcher.observe(counter));
})();

(function () {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function rotateCards(track, pauseOnTouch = false) {
    if (track.children.length < 2) return;

    let visible = !("IntersectionObserver" in window);
    let timer;
    let touching = false;
    let paused = false;

    function move(direction = 1) {
      const cards = track.children;
      const step = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      const end = track.scrollWidth - track.clientWidth;
      if (step <= 0 || end <= 1) return;

      const wraps = direction > 0 ? track.scrollLeft >= end - 2 : track.scrollLeft <= 2;
      const target = wraps
        ? (direction > 0 ? 0 : end)
        : Math.min(end, Math.max(0, (Math.round(track.scrollLeft / step) + direction) * step));
      track.scrollTo({ left: target, behavior: wraps || reducedMotion.matches ? "instant" : "smooth" });
    }

    function schedule() {
      window.clearInterval(timer);
      const interaction = window.matchMedia("(hover: hover)").matches ? ":hover, :focus-within" : ":focus-within";
      if (reducedMotion.matches || !visible || document.hidden || touching || paused || track.matches(interaction)) return;
      timer = window.setInterval(move, 2000);
    }

    const controls = track.previousElementSibling;
    if (controls?.matches(".sc-service__related-controls")) {
      const pauseButton = controls.querySelector("[data-related-pause]");
      pauseButton.addEventListener("click", () => {
        paused = !paused;
        pauseButton.textContent = paused ? "Play" : "Pause";
        schedule();
      });
      for (const button of controls.querySelectorAll("[data-related-step]")) {
        button.addEventListener("click", () => {
          move(Number(button.dataset.relatedStep));
          schedule();
        });
      }
      function syncMotionPreference() {
        pauseButton.hidden = reducedMotion.matches;
      }
      reducedMotion.addEventListener("change", syncMotionPreference);
      syncMotionPreference();
      controls.hidden = false;
    }

    for (const event of ["focusin", "focusout"]) {
      track.addEventListener(event, () => queueMicrotask(schedule));
    }
    if (pauseOnTouch) {
      for (const event of ["touchstart", "touchend", "touchcancel"]) {
        track.addEventListener(event, touch => {
          touching = touch.touches.length > 0;
          schedule();
        }, { passive: true });
      }
    }
    track.addEventListener("mouseenter", schedule);
    track.addEventListener("mouseleave", schedule);
    reducedMotion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      });
      observer.observe(track);
    }
    schedule();
  }

  document.querySelectorAll(".sc-service__reviews .sc-service__review-grid").forEach(track => rotateCards(track));
  document.querySelectorAll(".sc-service__related-grid").forEach(track => rotateCards(track, true));
})();

document.querySelectorAll(".sc-service__decision-timeline").forEach(timeline => {
  const steps = [...timeline.querySelectorAll(".sc-service__timeline-step")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;

  function update() {
    frame = 0;
    const bounds = timeline.getBoundingClientRect();
    const start = steps[0].offsetTop + 26;
    const length = Math.max(1, steps.at(-1).offsetTop + 26 - start);
    const cursor = window.innerHeight * 0.55 - bounds.top;
    const progress = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (cursor - start) / length));
    timeline.style.setProperty("--timeline-start", `${start}px`);
    timeline.style.setProperty("--timeline-length", `${length}px`);
    timeline.style.setProperty("--timeline-progress", progress);

    const reached = start + progress * length;
    const active = steps.findLast(step => step.offsetTop + 26 <= reached + 1);
    steps.forEach(step => step.classList.toggle("is-active", step === active));
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("load", schedule, { once: true });
  reducedMotion.addEventListener("change", schedule);
  schedule();
});

(function () {
  document.querySelectorAll("[data-hero-slides]").forEach(template => {
    const hero = template.closest(".sc-service__hero");
    let current = hero?.querySelector(".sc-service__hero-image");
    if (!hero || !current) return;

    const sources = [current.getAttribute("src"), ...Array.from(template.content.querySelectorAll("img"), image => image.getAttribute("src"))];
    if (sources.length < 2) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = !("IntersectionObserver" in window);
    let position = 0;
    let timer;
    let pending;
    let revision = 0;

    function canPlay() {
      return !reducedMotion.matches && visible && !document.hidden && !hero.matches(":focus-within");
    }

    function prepare(index) {
      const image = new Image();
      image.className = "sc-service__hero-image sc-service__hero-image--incoming";
      image.alt = "";
      image.decoding = "async";
      image.src = sources[index];
      const ready = image.decode().then(() => true, () => false);
      return { image, ready, index };
    }

    async function advance(run) {
      const slide = pending;
      const loaded = await slide.ready;
      if (run !== revision || !canPlay()) return;

      position = slide.index;
      if (loaded) {
        const previous = current;
        template.before(slide.image);
        slide.image.getBoundingClientRect();
        slide.image.classList.add("is-visible");
        current = slide.image;
        window.setTimeout(() => previous.remove(), 850);
      }

      pending = prepare((position + 1) % sources.length);
      timer = window.setTimeout(() => advance(run), 3000);
    }

    function schedule() {
      const run = ++revision;
      window.clearTimeout(timer);
      if (!canPlay()) return;

      pending ??= prepare((position + 1) % sources.length);
      timer = window.setTimeout(() => advance(run), 3000);
    }

    document.addEventListener("visibilitychange", schedule);
    hero.addEventListener("focusin", schedule);
    hero.addEventListener("focusout", () => window.requestAnimationFrame(schedule));
    reducedMotion.addEventListener("change", schedule);
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      });
      observer.observe(hero);
    }

    schedule();
  });
})();

(function () {
  const page = document.querySelector(".sc-service");
  if (!page || !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const headings = page.querySelectorAll(":scope > .sc-service__section h2");
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("sc-service__heading-enter");
      observer.unobserve(target);
    }
  }, { threshold: 0.5 });

  headings.forEach(heading => observer.observe(heading));
})();
