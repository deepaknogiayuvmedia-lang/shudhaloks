const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const header = document.querySelector(".nav");
const ticker = document.querySelector(".ticker");
const tickerTrack = ticker.querySelector(".ticker__track");
const cta = document.querySelector(".cta");
const progress = document.getElementById("progressBar");
const links = Array.from(header.querySelectorAll(".nav__links a"));
const sections = links.map((link) => document.querySelector(link.hash));
document.getElementById("year").textContent = new Date().getFullYear();

const comboStory = createComboStory(header, motion);

const heroProducts = Array.from(document.querySelectorAll(".hero__product"));
const comboCards = document.querySelectorAll(".combos__track .combo");
const heroPack = document.querySelector("[data-hero-pack]");
const heroName = document.querySelector("[data-hero-name]");
const heroDescription = document.querySelector("[data-hero-description]");
const heroCount = document.querySelector("[data-hero-count]");
const floatingProduct = document.createElement("div");
const floatingFrom = new Image();
const floatingTo = new Image();
floatingProduct.className = "product-flight";
floatingProduct.setAttribute("aria-hidden", "true");
floatingFrom.alt = floatingTo.alt = "";
floatingProduct.append(floatingFrom, floatingTo);
floatingProduct.hidden = true;
document.body.append(floatingProduct);
let selectedCombo = 0;
let departure;
let landing;
document.querySelectorAll(".hero__product img, .combo__photo img").forEach((image) => {
  image.addEventListener("load", scheduleScroll);
});

function selectHeroCombo(index) {
  selectedCombo = (index + heroProducts.length) % heroProducts.length;
  const combo = comboCards[selectedCombo];
  heroProducts.forEach((product, position) => {
    product.setAttribute("aria-pressed", String(position === selectedCombo));
  });
  heroPack.textContent = combo.querySelector(".combo__tag").textContent;
  heroName.textContent = combo.querySelector(".combo__title").textContent;
  heroDescription.textContent = combo.querySelector(".combo__desc").textContent;
  const format = (number) => String(number).padStart(2, "0");
  heroCount.textContent = format(selectedCombo + 1) + " / " + format(heroProducts.length);
  comboStory.setStart(selectedCombo);
  scheduleScroll();
}

heroProducts.forEach((product, index) => {
  product.addEventListener("click", () => selectHeroCombo(index));
});
document.querySelectorAll("[data-hero-step]").forEach((button) => {
  button.addEventListener("click", () => selectHeroCombo(selectedCombo + Number(button.dataset.heroStep)));
});

const clampProgress = (value) => Math.max(0, Math.min(value, 1));
const productFlightMotions = {
  sun: { lift: 64, tilt: 8 },
  rose: { lift: 42, drift: -36, tilt: -13 },
  sky: { lift: 28, zoom: .18 },
  mint: { lift: 55, swing: 72, zoom: -.08 },
  lilac: { lift: 92, zoom: -.14 },
  peach: { lift: 36, drift: 30, tilt: 5, twist: 24, zoom: .07 }
};
let frame = 0;
let currentSection = -1;

function getHeroFlight(viewport, top) {
  const { distance, target } = comboStory.getLanding(viewport);
  const source = heroProducts[selectedCombo].querySelector("img");
  const from = source.getBoundingClientRect();
  const launchDistance = Math.max(viewport * .72, distance - from.top + top + viewport * .12);
  const travel = 1 - distance / launchDistance;
  return travel > 0 && travel < 1 ? { source, target, travel } : null;
}

function renderProductFlight(viewport, comboFlight) {
  const headerBottom = Math.max(0, header.getBoundingClientRect().bottom);
  const top = comboStory.getFlightTop();
  const heroFlight = motion.matches ? null : getHeroFlight(viewport, headerBottom);
  const flight = motion.matches ? null : heroFlight ?? comboFlight;
  const { source, target, travel } = flight ?? {};
  const inFlight = viewport > top && source?.naturalWidth && target?.naturalWidth;

  if (!inFlight) {
    departure?.classList.remove("is-in-flight");
    landing?.classList.remove("is-in-flight");
    departure = landing = null;
    floatingProduct.hidden = true;
    return;
  }

  const viewportWidth = document.documentElement.clientWidth;
  const fit = (image) => {
    const rect = image.getBoundingClientRect();
    const { naturalWidth, naturalHeight } = image;
    const scale = Math.min(rect.width / naturalWidth, rect.height / naturalHeight,
      viewportWidth / naturalWidth, (viewport - top) / naturalHeight);
    const width = naturalWidth * scale;
    const height = naturalHeight * scale;
    return {
      x: Math.max(0, Math.min(rect.left + (rect.width - width) / 2, viewportWidth - width)),
      y: Math.max(top, Math.min(rect.top + (rect.height - height) / 2, viewport - height)),
      width,
      height
    };
  };
  const start = fit(source);
  const end = fit(target);
  const ease = travel ** 3 * (travel * (6 * travel - 15) + 10);
  const interpolate = (a, b) => a + (b - a) * ease;
  const width = interpolate(start.width, end.width);
  const height = interpolate(start.height, end.height);
  const theme = target.closest(".combo").dataset.theme;
  const { lift, drift = 0, tilt = 0, twist = 0, zoom = 0, swing = 0 } =
    productFlightMotions[theme] ?? productFlightMotions.sun;
  // Every extra transform returns to zero at both image handoffs.
  const arc = Math.sin(Math.PI * travel) ** 2;
  const wave = arc * Math.sin(2 * Math.PI * travel);
  const angle = tilt * arc + twist * wave;
  const radians = angle * Math.PI / 180;
  const sine = Math.abs(Math.sin(radians));
  const cosine = Math.abs(Math.cos(radians));
  const rotatedWidth = width * cosine + height * sine;
  const rotatedHeight = width * sine + height * cosine;
  const scale = Math.min(1 + zoom * arc, viewportWidth / rotatedWidth, (viewport - top) / rotatedHeight);
  const halfWidth = rotatedWidth * scale / 2;
  const halfHeight = rotatedHeight * scale / 2;
  const centerX = interpolate(start.x, end.x) + width / 2 + (heroFlight ? drift * arc + swing * wave : 0);
  const centerY = interpolate(start.y, end.y) + height / 2 - Math.min(lift, viewport * .14) * arc;
  const x = Math.max(halfWidth, Math.min(centerX, viewportWidth - halfWidth)) - width / 2;
  const y = Math.max(top + halfHeight, Math.min(centerY, viewport - halfHeight)) - height / 2;
  if (departure !== source || landing !== target) {
    departure?.classList.remove("is-in-flight");
    landing?.classList.remove("is-in-flight");
    floatingFrom.src = source.currentSrc;
    floatingTo.src = target.currentSrc;
    departure = source;
    landing = target;
    departure.classList.add("is-in-flight");
    landing.classList.add("is-in-flight");
  }
  const blend = heroFlight
    ? clampProgress((travel - .3) / .4)
    : clampProgress((travel - .12) / .22);
  const opacity = blend * blend * (3 - 2 * blend);
  floatingFrom.style.opacity = String(1 - opacity);
  floatingTo.style.opacity = String(opacity);
  floatingProduct.style.width = width + "px";
  floatingProduct.style.height = height + "px";
  floatingProduct.style.transform = "translate3d(" + x + "px," + y + "px,0) rotate(" + angle + "deg) scale(" + scale + ")";
  floatingProduct.style.borderRadius = (heroFlight ? (1 - ease) * 12 : Math.sin(Math.PI * travel) * 12) + "px";
  floatingProduct.hidden = false;
}

function renderScroll(timestamp = performance.now()) {
  frame = 0;
  const viewport = window.innerHeight;
  const maxScroll = document.documentElement.scrollHeight - viewport;
  const scroll = window.scrollY;
  const headerLine = header.getBoundingClientRect().bottom + 32;
  const activeSection = sections.findLastIndex((section) => section.getBoundingClientRect().top <= headerLine);
  if (!motion.matches) {
    const tickerRect = ticker.getBoundingClientRect();
    const ctaRect = cta.getBoundingClientRect();

    if (tickerRect.bottom > 0 && tickerRect.top < viewport) {
      const travel = clampProgress((viewport - tickerRect.top) / (viewport + tickerRect.height));
      const distance = Math.max(0, tickerTrack.firstElementChild.offsetWidth - ticker.clientWidth * .25);
      tickerTrack.style.setProperty("--ticker-offset", -travel * distance + "px");
    }
    if (ctaRect.bottom > 0 && ctaRect.top < viewport) {
      const travel = clampProgress((viewport - ctaRect.top) / (viewport + ctaRect.height));
      cta.style.setProperty("--glow-offset", (travel - .5) * 15 + "rem");
    }
  }

  progress.style.transform = "scaleX(" + (maxScroll > 0 ? clampProgress(scroll / maxScroll) : 0) + ")";
  if (activeSection !== currentSection) {
    links.forEach((link, index) => {
      if (index === activeSection) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    currentSection = activeSection;
  }
  const { flight, animating } = comboStory.render(viewport, timestamp);
  renderProductFlight(viewport, flight);
  if (animating) scheduleScroll();
}

function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(renderScroll);
}

window.addEventListener("scroll", scheduleScroll, { passive: true });
window.addEventListener("resize", scheduleScroll);
window.addEventListener("load", scheduleScroll);
document.fonts.ready.then(scheduleScroll);
window.addEventListener("pageshow", scheduleScroll);
motion.addEventListener("change", scheduleScroll);
document.querySelector(".combos__track").addEventListener("toggle", scheduleScroll, true);
renderScroll();

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.add("is-revealed");
      observer.unobserve(target);
    });
  }, { rootMargin: "0px 0px 24px 0px" });

  const groups = [
    [".combos__head, .ritual__sticky", "p, h2"],
    [".combo__inner", ".combo__num, .combo__tag, h3, p, .combo__list li"],
    [".step, .why__card", ".step__n, h3, h4, p"],
    [".why", ":scope > .eyebrow, :scope > h2"],
    [".stat", ".stat__num, .stat__sym, p"],
    [".cta", "h2, p, .cta__row a"],
    [".foot", ".nav__mark, .foot__brand > span:last-child, p, a"]
  ];

  groups.forEach(([group, targets]) => {
    document.querySelectorAll(group).forEach((container) => {
      container.querySelectorAll(targets).forEach((element, index) => {
        element.style.setProperty("--reveal-delay", Math.min(index * 55, 275) + "ms");
        observer.observe(element);
      });
    });
  });

  document.querySelectorAll(".combo__ingredient-list, .step, .why__card, .stat")
    .forEach((element) => observer.observe(element));
}
