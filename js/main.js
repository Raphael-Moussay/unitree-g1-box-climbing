/**
 * Presentation deck controller for slide navigation, video playback sync,
 * slide overview grid, and plot zoom lightbox.
 */
(() => {
  "use strict";

  const FIRST_SLIDE_INDEX = 0;
  const SLIDE_STEP_PREV = -1;
  const SLIDE_STEP_NEXT = 1;
  const SLIDE_OFFSET_ONE = 1;
  const VIDEO_START_TIME_S = 0;

  const KEY_ARROW_RIGHT = "ArrowRight";
  const KEY_ARROW_LEFT = "ArrowLeft";
  const KEY_PAGE_DOWN = "PageDown";
  const KEY_PAGE_UP = "PageUp";
  const KEY_SPACE = " ";
  const KEY_HOME = "Home";
  const KEY_END = "End";
  const KEY_ESCAPE = "Escape";
  const KEY_FULLSCREEN_LOWER = "f";
  const KEY_PLAY_LOWER = "p";
  const KEY_OVERVIEW_LOWER = "o";

  const slideElements = Array.from(document.querySelectorAll(".slide"));
  const totalSlides = slideElements.length;
  const progressFillElement = document.getElementById("progressFill");
  const slideCounterElement = document.getElementById("slideCounter");
  const prevButton = document.getElementById("prevBtn");
  const nextButton = document.getElementById("nextBtn");
  const overviewButton = document.getElementById("overviewBtn");
  const fullscreenButton = document.getElementById("fullscreenBtn");
  const overviewModal = document.getElementById("overviewModal");
  const overviewGrid = document.getElementById("overviewGrid");
  const closeOverviewButton = document.getElementById("closeOverviewBtn");
  const lightboxModal = document.getElementById("lightboxModal");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");

  let currentSlideIndex = FIRST_SLIDE_INDEX;

  /**
   * Sync video playback so inactive slides pause and active slide videos play.
   * @param {number} activeIndex Zero-based index of the currently visible slide.
   * @returns {void}
   */
  function syncSlideVideos(activeIndex) {
    slideElements.forEach((slideElement, slideIdx) => {
      const videos = Array.from(slideElement.querySelectorAll("video"));
      videos.forEach((videoElement) => {
        if (slideIdx === activeIndex) {
          videoElement.currentTime = VIDEO_START_TIME_S;
          const playPromise = videoElement.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {
              /* Ignore browser autoplay restriction when muted playback is blocked */
            });
          }
        } else {
          videoElement.pause();
        }
      });
    });
  }

  /**
   * Update active slide visibility, progress scale, counter, controls, and videos.
   * @param {number} targetIndex Zero-based target slide index.
   * @returns {void}
   */
  function goToSlide(targetIndex) {
    const clampedIndex = Math.max(
      FIRST_SLIDE_INDEX,
      Math.min(totalSlides - SLIDE_OFFSET_ONE, targetIndex)
    );
    currentSlideIndex = clampedIndex;

    slideElements.forEach((slideElement, slideIdx) => {
      slideElement.classList.toggle("active", slideIdx === clampedIndex);
    });

    const slideNumber = clampedIndex + SLIDE_OFFSET_ONE;
    const progressRatio = slideNumber / totalSlides;
    progressFillElement.style.transform = `scaleX(${progressRatio})`;
    slideCounterElement.textContent = `${slideNumber} / ${totalSlides}`;

    prevButton.disabled = clampedIndex === FIRST_SLIDE_INDEX;
    nextButton.disabled = clampedIndex === totalSlides - SLIDE_OFFSET_ONE;

    syncSlideVideos(clampedIndex);
    refreshOverviewHighlight();
  }

  /**
   * Toggle play/pause state for all videos on the currently active slide.
   * @returns {void}
   */
  function toggleActiveSlideVideos() {
    const activeSlide = slideElements[currentSlideIndex];
    const videos = Array.from(activeSlide.querySelectorAll("video"));
    videos.forEach((videoElement) => {
      if (videoElement.paused) {
        const playPromise = videoElement.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            /* Ignore autoplay promise rejection */
          });
        }
      } else {
        videoElement.pause();
      }
    });
  }

  /**
   * Toggle browser fullscreen mode for the presentation document.
   * @returns {void}
   */
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const requestPromise = document.documentElement.requestFullscreen();
      if (requestPromise && typeof requestPromise.catch === "function") {
        requestPromise.catch(() => {
          /* Ignore fullscreen denial by browser */
        });
      }
    } else {
      document.exitFullscreen();
    }
  }

  /**
   * Build clickable slide tiles inside the overview grid modal.
   * @returns {void}
   */
  function buildOverviewGrid() {
    overviewGrid.innerHTML = "";
    slideElements.forEach((slideElement, slideIdx) => {
      const tileButton = document.createElement("button");
      tileButton.type = "button";
      tileButton.className = "overview-tile";
      tileButton.dataset.slideIndex = String(slideIdx);

      const titleText = slideElement.dataset.title || `Slide ${slideIdx + SLIDE_OFFSET_ONE}`;
      const subtitleNode = slideElement.querySelector(".slide-subtitle");
      const subtitleText = subtitleNode ? subtitleNode.textContent : "";

      const numDiv = document.createElement("div");
      numDiv.className = "overview-tile-num";
      numDiv.textContent = `Slide ${slideIdx + SLIDE_OFFSET_ONE} of ${totalSlides}`;

      const titleDiv = document.createElement("div");
      titleDiv.className = "overview-tile-title";
      titleDiv.textContent = titleText;

      const subDiv = document.createElement("div");
      subDiv.className = "overview-tile-sub";
      subDiv.textContent = subtitleText;

      tileButton.appendChild(numDiv);
      tileButton.appendChild(titleDiv);
      tileButton.appendChild(subDiv);

      tileButton.addEventListener("click", () => {
        closeOverview();
        goToSlide(slideIdx);
      });
      overviewGrid.appendChild(tileButton);
    });
  }

  /**
   * Highlight the active slide tile in the overview modal.
   * @returns {void}
   */
  function refreshOverviewHighlight() {
    const tiles = Array.from(overviewGrid.querySelectorAll(".overview-tile"));
    tiles.forEach((tileElement, tileIdx) => {
      tileElement.classList.toggle("current", tileIdx === currentSlideIndex);
    });
  }

  /**
   * Open or close the slide overview modal.
   * @param {boolean} forceClose When true, always closes the modal.
   * @returns {void}
   */
  function toggleOverview(forceClose = false) {
    if (forceClose) {
      overviewModal.classList.remove("open");
      return;
    }
    refreshOverviewHighlight();
    overviewModal.classList.toggle("open");
  }

  /**
   * Close the slide overview modal.
   * @returns {void}
   */
  function closeOverview() {
    toggleOverview(true);
  }

  /**
   * Open the image zoom lightbox for a clicked plot image.
   * @param {HTMLImageElement} imageElement Clicked image element.
   * @returns {void}
   */
  function openLightbox(imageElement) {
    lightboxImg.src = imageElement.src;
    lightboxImg.alt = imageElement.alt;
    lightboxCaption.textContent = imageElement.dataset.caption || imageElement.alt;
    lightboxModal.classList.add("open");
  }

  /**
   * Close the image zoom lightbox.
   * @returns {void}
   */
  function closeLightbox() {
    lightboxModal.classList.remove("open");
    lightboxImg.src = "";
  }

  /**
   * Handle global keyboard shortcuts for presentation navigation and media control.
   * @param {KeyboardEvent} event Browser keyboard event.
   * @returns {void}
   */
  function handleKeyDown(event) {
    const keyLower = event.key.toLowerCase();

    if (event.key === KEY_ESCAPE) {
      if (lightboxModal.classList.contains("open")) {
        closeLightbox();
      } else if (overviewModal.classList.contains("open")) {
        closeOverview();
      }
      return;
    }

    if (lightboxModal.classList.contains("open") || overviewModal.classList.contains("open")) {
      if (keyLower === KEY_OVERVIEW_LOWER && overviewModal.classList.contains("open")) {
        closeOverview();
      }
      return;
    }

    if (
      event.key === KEY_ARROW_RIGHT ||
      event.key === KEY_PAGE_DOWN ||
      event.key === KEY_SPACE
    ) {
      event.preventDefault();
      goToSlide(currentSlideIndex + SLIDE_STEP_NEXT);
    } else if (event.key === KEY_ARROW_LEFT || event.key === KEY_PAGE_UP) {
      event.preventDefault();
      goToSlide(currentSlideIndex + SLIDE_STEP_PREV);
    } else if (event.key === KEY_HOME) {
      event.preventDefault();
      goToSlide(FIRST_SLIDE_INDEX);
    } else if (event.key === KEY_END) {
      event.preventDefault();
      goToSlide(totalSlides - SLIDE_OFFSET_ONE);
    } else if (keyLower === KEY_FULLSCREEN_LOWER) {
      event.preventDefault();
      toggleFullscreen();
    } else if (keyLower === KEY_PLAY_LOWER) {
      event.preventDefault();
      toggleActiveSlideVideos();
    } else if (keyLower === KEY_OVERVIEW_LOWER) {
      event.preventDefault();
      toggleOverview();
    }
  }

  prevButton.addEventListener("click", () => goToSlide(currentSlideIndex + SLIDE_STEP_PREV));
  nextButton.addEventListener("click", () => goToSlide(currentSlideIndex + SLIDE_STEP_NEXT));
  overviewButton.addEventListener("click", () => toggleOverview());
  closeOverviewButton.addEventListener("click", closeOverview);
  fullscreenButton.addEventListener("click", toggleFullscreen);
  lightboxModal.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", handleKeyDown);

  Array.from(document.querySelectorAll(".slide img")).forEach((imgElement) => {
    imgElement.addEventListener("click", () => openLightbox(imgElement));
  });

  buildOverviewGrid();
  goToSlide(FIRST_SLIDE_INDEX);
})();
