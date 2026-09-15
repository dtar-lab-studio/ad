const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function startReveals() {
  const items = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
        window.setTimeout(() => {
          entry.target.style.transitionDelay = "0ms";
        }, 850);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -5% 0px" },
  );

  items.forEach((item, index) => {
    item.style.transitionDelay = `${(index % 3) * 75}ms`;
    observer.observe(item);
  });
}

document.querySelectorAll(".hero .reveal").forEach((item, index) => {
  item.style.transitionDelay = `${index * 80}ms`;
  window.requestAnimationFrame(() => item.classList.add("is-visible"));
});

if (window.location.hash) {
  document.querySelectorAll(".reveal").forEach((item) => item.classList.add("is-visible"));
}

startReveals();

const film = document.querySelector(".fabrication-film");
const useGeneratedFilm = film && !film.classList.contains("is-gif");
const filmStageTitle = document.querySelector(".film-stage-title span");
const replayButton = document.querySelector(".film-replay");
const PRINT_END = 6800;
const CUT_END = 12100;
const FILM_END = 17600;
const FILM_LOOP_DELAY = 1400;
let filmElapsed = 0;
let filmLastTime = 0;
let filmFrame = 0;
let filmPhase = "";
let filmVisible = false;
let filmStarted = false;
let filmComplete = false;
let filmLoopTimer = 0;

function setFilmPhase(phase, restart = false) {
  if (!film || (filmPhase === phase && !restart)) return;

  filmPhase = phase;
  film.dataset.phase = phase;
  if (filmStageTitle) {
    filmStageTitle.textContent = phase === "print"
      ? "طباعة مجسم دتار"
      : phase === "cut"
        ? "قص استيكرات دتار"
        : "تخصيص الكتاب والكوب";
  }
  film.classList.remove("is-running");
  void film.offsetWidth;

  if (!reduceMotion) film.classList.add("is-running");

}

function renderFilm(time) {
  if (!film || !filmVisible || document.hidden || filmComplete) {
    filmFrame = 0;
    return;
  }

  if (!filmLastTime) filmLastTime = time;
  filmElapsed += Math.min(time - filmLastTime, 80);
  filmLastTime = time;

  film.style.setProperty("--film-progress", Math.min(filmElapsed / FILM_END, 1));

  if (filmElapsed < PRINT_END) {
    setFilmPhase("print");
  } else if (filmElapsed < CUT_END) {
    setFilmPhase("cut");
  } else {
    setFilmPhase("final");
  }

  if (filmElapsed >= FILM_END) {
    filmComplete = true;
    film.classList.add("is-complete");
    film.style.setProperty("--film-progress", 1);
    filmFrame = 0;
    filmLoopTimer = window.setTimeout(replayFilm, FILM_LOOP_DELAY);
    return;
  }

  filmFrame = window.requestAnimationFrame(renderFilm);
}

function resumeFilm() {
  if (!film || reduceMotion || filmComplete || !filmVisible || filmFrame) return;
  film.classList.remove("is-paused");
  filmLastTime = performance.now();
  filmFrame = window.requestAnimationFrame(renderFilm);
}

function pauseFilm() {
  if (!film) return;
  film.classList.add("is-paused");
  if (filmFrame) window.cancelAnimationFrame(filmFrame);
  filmFrame = 0;
  filmLastTime = 0;
}

function replayFilm() {
  if (!film || reduceMotion) return;
  if (filmLoopTimer) window.clearTimeout(filmLoopTimer);
  filmLoopTimer = 0;
  if (filmFrame) window.cancelAnimationFrame(filmFrame);
  filmElapsed = 0;
  filmLastTime = 0;
  filmFrame = 0;
  filmComplete = false;
  filmStarted = true;
  film.classList.remove("is-complete", "is-paused");
  film.style.setProperty("--film-progress", 0);
  setFilmPhase("print", true);
  resumeFilm();
}

const previewPhase = new URLSearchParams(window.location.search).get("scene");

if (useGeneratedFilm) {
  if (reduceMotion) {
    filmVisible = true;
    filmComplete = true;
    setFilmPhase("final");
    film.classList.add("is-complete");
    film.style.setProperty("--film-progress", 1);
  } else if (["print", "cut", "final"].includes(previewPhase)) {
    filmVisible = true;
    filmStarted = true;
    film.classList.remove("is-complete", "is-paused");
    film.style.setProperty("--film-progress", previewPhase === "print" ? .2 : previewPhase === "cut" ? .66 : 1);
    setFilmPhase(previewPhase, true);
  } else if ("IntersectionObserver" in window) {
    const filmObserver = new IntersectionObserver(
      ([entry]) => {
        filmVisible = entry.isIntersecting;

        if (filmVisible) {
          if (!filmStarted) replayFilm();
          else resumeFilm();
        } else {
          pauseFilm();
        }
      },
      { threshold: 0.22 },
    );
    filmObserver.observe(film);
  } else {
    filmVisible = true;
    replayFilm();
  }
}

if (useGeneratedFilm) replayButton?.addEventListener("click", replayFilm);

document.addEventListener("visibilitychange", () => {
  if (!useGeneratedFilm) return;
  if (document.hidden) pauseFilm();
  else resumeFilm();
});

const pageProgress = document.querySelector(".page-progress span");
const steps = document.querySelector(".steps");
let scrollFrame = 0;

function updateScrollEffects() {
  const scrollTop = window.scrollY;
  const scrollable = Math.max(root.scrollHeight - window.innerHeight, 1);

  if (pageProgress) {
    pageProgress.style.transform = `scaleX(${Math.min(scrollTop / scrollable, 1)})`;
  }

  if (steps) {
    const rect = steps.getBoundingClientRect();
    const start = window.innerHeight * 0.7;
    const distance = Math.max(rect.height - window.innerHeight * 0.25, 1);
    const progress = Math.max(0, Math.min((start - rect.top) / distance, 1));
    steps.style.setProperty("--step-progress", `${progress * 100}%`);
  }

  scrollFrame = 0;
}

window.addEventListener("scroll", () => {
  if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollEffects);
}, { passive: true });

updateScrollEffects();

const track = document.querySelector(".card-track");
const cards = [...document.querySelectorAll(".service-card")];
const dots = [...document.querySelectorAll(".track-status span")];
let trackFrame = 0;

function updateTrackStatus() {
  if (!track || !cards.length) return;

  const center = track.getBoundingClientRect().left + track.clientWidth / 2;
  let closest = 0;
  let closestDistance = Number.POSITIVE_INFINITY;

  cards.forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    const distance = Math.abs(rect.left + rect.width / 2 - center);
    if (distance < closestDistance) {
      closestDistance = distance;
      closest = index;
    }
  });

  dots.forEach((dot, index) => dot.classList.toggle("is-active", index === closest));
  trackFrame = 0;
}

track?.addEventListener("scroll", () => {
  if (!trackFrame) trackFrame = window.requestAnimationFrame(updateTrackStatus);
}, { passive: true });

updateTrackStatus();

document.querySelectorAll(".main-button, .hero-instagram-button, .whatsapp-float, .contact-cta, .instagram-card > a").forEach((button) => {
  button.addEventListener("pointerdown", () => button.classList.add("is-pressed"));
  button.addEventListener("pointerup", () => button.classList.remove("is-pressed"));
  button.addEventListener("pointercancel", () => button.classList.remove("is-pressed"));
  button.addEventListener("pointerleave", () => button.classList.remove("is-pressed"));
});
