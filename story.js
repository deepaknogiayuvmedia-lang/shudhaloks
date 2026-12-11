function createComboStory(header, motion) {
  const heading = document.querySelector(".combos__head");
  const headingTitle = heading.querySelector("#combos-title");
  const collection = heading.closest(".combos");
  const track = document.querySelector(".combos__track");
  const wideViewport = window.matchMedia("(min-width: 900px)");
  const swapEffects = {
    sun: { details: ["wipe", "fold"], highlights: ["focus", "iris"] },
    rose: { details: ["fold", "focus"], highlights: ["pulse", "sweep"] },
    sky: { details: ["iris", "shutter"], highlights: ["sweep", "lift"] },
    mint: { details: ["shutter", "pulse"], highlights: ["flip", "tilt"] },
    lilac: { details: ["lift", "dissolve"], highlights: ["split", "flip"] },
    peach: { details: ["tilt", "split"], highlights: ["dissolve", "wipe"], sunscreen: ["pulse", "lift"] }
  };
  const products = Array.from(track.children, (section) => ({
    section,
    image: section.querySelector(".combo__photo img"),
    benefitImages: new Map(Array.from(section.querySelectorAll(".combo__benefit-photo"), (image) => [
      image.dataset.benefitPanel, image
    ])),
    sequence: section.querySelector(".combo__sequence"),
    stage: section.querySelector(".combo__showcase"),
    controls: section.querySelector(".combo__panel-controls"),
    manualPanel: "overview"
  }));
  const clampProgress = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => value * value * (3 - 2 * value);
  let order = products;
  let lastPinTop;
  let lastHeadingTop;
  let lastRenderTime;

  products.forEach((product) => {
    const { section, controls } = product;
    const buttons = Array.from(controls.querySelectorAll("button"));
    controls.hidden = false;
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const target = button.dataset.panelTarget;
        product.manualPanel = target === product.manualPanel ? "overview" : target;
        section.dataset.comboPanel = product.manualPanel;
        buttons.forEach((control) => {
          control.setAttribute("aria-expanded", String(control.dataset.panelTarget === product.manualPanel));
        });
      });
    });
  });

  function setStart(index) {
    order = [...products.slice(index), ...products.slice(0, index)];
    order.forEach((product) => { product.visualProgress = undefined; });
    track.append(...order.map(({ section }) => section));
  }

  function getLanding(viewport) {
    const image = getVisibleImage(order[0]);
    const top = header.getBoundingClientRect().bottom + 18;
    const headingDistance = heading.getBoundingClientRect().top - top;
    const imageDistance = image.getBoundingClientRect().bottom - viewport + 12;
    return { distance: Math.max(headingDistance, imageDistance), target: image };
  }

  function getVisibleImage({ section, image, benefitImages }) {
    return benefitImages.get(section.dataset.comboPanel) ?? image;
  }

  function updateHeadingTitle() {
    const viewportCenter = window.innerHeight / 2;
    let activeProduct = order[0];
    let activeDistance = Infinity;
    order.forEach((product) => {
      const bounds = product.stage.getBoundingClientRect();
      const distance = Math.abs((bounds.top + bounds.bottom) / 2 - viewportCenter);
      if (distance < activeDistance) {
        activeProduct = product;
        activeDistance = distance;
      }
    });
    const title = activeProduct.section.querySelector(".combo__title").textContent;
    if (headingTitle.textContent !== title) headingTitle.textContent = title;
    const color = getComputedStyle(activeProduct.section).getPropertyValue("--combo-background").trim();
    if (collection.style.getPropertyValue("--collection-background") !== color) {
      collection.style.setProperty("--collection-background", color);
    }
  }

  function getFlightTop() {
    const headerBottom = Math.max(0, header.getBoundingClientRect().bottom);
    if (!heading.classList.contains("is-pinned")) return headerBottom;
    const bounds = heading.getBoundingClientRect();
    return bounds.top <= lastHeadingTop + 1 ? Math.max(headerBottom, bounds.bottom) : headerBottom;
  }

  function renderSwapEffect(section, stage, phase, progress) {
    if (progress <= 0 || progress >= 1) {
      if (stage.dataset.swapEffect) delete stage.dataset.swapEffect;
      return;
    }

    if (stage.dataset.swapEffect !== phase) {
      const [panelEffect, photoEffect] = (swapEffects[section.dataset.theme] ?? swapEffects.sun)[phase];
      stage.style.setProperty("--swap-panel-effect", "combo-swap-" + panelEffect);
      stage.style.setProperty("--swap-photo-effect", "combo-swap-" + photoEffect);
      stage.dataset.swapEffect = phase;
    }
    stage.style.setProperty("--swap-effect-delay", -progress * 1000 + "ms");
  }

  function renderDetails(viewport, blend) {
    const headingTop = header.offsetHeight + 18;
    const fullPinTop = headingTop + heading.offsetHeight + 20;
    const canPin = !motion.matches && wideViewport.matches;
    const pinned = canPin && viewport >= 650 && viewport - fullPinTop >= 500;
    const compact = canPin && !pinned && viewport - headingTop >= 365;
    const pinTop = compact ? headingTop : fullPinTop;
    heading.classList.toggle("is-pinned", pinned);
    if (headingTop !== lastHeadingTop) {
      heading.style.setProperty("--collection-heading-top", headingTop + "px");
      lastHeadingTop = headingTop;
    }
    if (pinTop !== lastPinTop) {
      track.style.setProperty("--detail-pin-top", pinTop + "px");
      lastPinTop = pinTop;
    }

    const pinnedProducts = order.map((product) => {
      const { section, manualPanel } = product;
      const compactPin = compact && product.benefitImages.size === 3;
      const pinProduct = pinned || compactPin;
      section.classList.toggle("is-pinned", pinProduct);
      section.classList.toggle("is-compact-pinned", compactPin);
      if (!pinProduct) {
        product.visualProgress = undefined;
        if (section.dataset.comboPanel !== manualPanel) section.dataset.comboPanel = manualPanel;
      }
      return pinProduct;
    });
    if (!pinned && !compact) return null;

    const swaps = order.map((product, index) => {
      if (!pinnedProducts[index]) return null;
      const { section, sequence, stage } = product;
      const bounds = sequence.getBoundingClientRect();
      const runway = Math.max(1, bounds.height - stage.offsetHeight);
      const scrolled = pinTop - bounds.top;
      const target = clampProgress(scrolled / runway);
      const previous = product.visualProgress ?? target;
      const difference = target - previous;
      // Follow ordinary wheel steps but settle immediately when jumping past a showcase.
      const smoothing = scrolled >= 0 && scrolled < runway && Math.abs(difference) > .003 &&
        Math.abs(difference) < .35;
      const progress = smoothing ? previous + difference * blend : target;
      product.visualProgress = progress;
      return { section, stage, progress, runway, released: scrolled - runway, smoothing,
        hasSunscreen: product.benefitImages.has("sunscreen") };
    });
    swaps.forEach((state, index) => {
      if (!state) return;
      const { section, stage, progress, runway, released, hasSunscreen } = state;
      const fadeDistance = Math.min(160, runway * .18);
      const visible = index === swaps.length - 1 ? 1 : clampProgress(-released / fadeDistance);
      const opacity = String(ease(visible));
      if (stage.style.getPropertyValue("--combo-exit-opacity") !== opacity) {
        stage.style.setProperty("--combo-exit-opacity", opacity);
        stage.style.setProperty("--combo-exit-visibility", visible === 0 ? "hidden" : "inherit");
      }
      const duration = hasSunscreen ? .2 : .27;
      const details = clampProgress((progress - .03) / duration);
      const highlights = clampProgress((progress - (hasSunscreen ? .34 : .46)) / duration);
      const sunscreen = hasSunscreen ? clampProgress((progress - .65) / duration) : 0;
      const phase = sunscreen > 0 ? "sunscreen" : highlights > 0 ? "highlights" : "details";
      const phaseProgress = sunscreen || highlights || details;
      const panel = sunscreen >= .5 ? "sunscreen" : highlights >= .5 ? "highlights" : details >= .5 ? "details" : "overview";
      if (section.dataset.comboPanel !== panel) section.dataset.comboPanel = panel;

      const swap = String(ease(details) - ease(highlights) + ease(sunscreen));
      const arc = String(Math.sin(Math.PI * phaseProgress) ** 2);
      if (stage.style.getPropertyValue("--detail-swap") !== swap) stage.style.setProperty("--detail-swap", swap);
      if (stage.style.getPropertyValue("--detail-arc") !== arc) stage.style.setProperty("--detail-arc", arc);
      renderSwapEffect(section, stage, phase, phaseProgress);
    });

    // Release the heading at the same scroll position as the last showcase.
    const headingExit = Math.max(-pinTop, Math.min(0, -(swaps.at(-1)?.released ?? 0))) + "px";
    if (heading.style.getPropertyValue("--collection-heading-exit") !== headingExit) {
      heading.style.setProperty("--collection-heading-exit", headingExit);
    }
    return swaps;
  }

  function render(viewport, timestamp) {
    const elapsed = Math.max(0, Math.min(32, timestamp - (lastRenderTime ?? timestamp - 16)));
    lastRenderTime = timestamp;
    updateHeadingTitle();
    const swaps = renderDetails(viewport, 1 - Math.exp(-elapsed / 76));
    if (motion.matches) {
      order.forEach(({ section }) => section.classList.remove("is-waiting-for-handoff"));
      return { flight: null, animating: false };
    }

    const launchTop = getFlightTop() + 16;
    const frames = order.map((product) => {
      const image = getVisibleImage(product);
      return { section: product.section, image, photo: image.getBoundingClientRect() };
    });

    frames[0].section.classList.remove("is-waiting-for-handoff");
    let flight = null;
    for (let index = 1; index < frames.length; index++) {
      const outgoing = frames[index - 1];
      const incoming = frames[index];
      const outgoingSwap = swaps?.[index - 1];
      const departure = outgoingSwap ? outgoingSwap.released : launchTop - outgoing.photo.top;
      const settleTop = Math.max(launchTop, viewport - incoming.photo.height - 12);
      const remaining = incoming.photo.top - settleTop;
      const waiting = outgoingSwap && (departure <= 0 || remaining > 0) &&
        incoming.section.getBoundingClientRect().top < viewport;
      incoming.section.classList.toggle("is-waiting-for-handoff", Boolean(waiting));
      if (!flight && departure > 0 && remaining > 0) {
        flight = {
          source: outgoing.image,
          target: incoming.image,
          travel: departure / (departure + remaining)
        };
      }
    }
    return { flight, animating: Boolean(swaps?.some((swap) => swap?.smoothing)) };
  }

  return { render, setStart, getLanding, getFlightTop };
}
