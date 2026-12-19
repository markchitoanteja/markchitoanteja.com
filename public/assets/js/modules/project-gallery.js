(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};

    window.MarkOSModules.projectGallery = function () {
        const viewer = document.getElementById("projectImageViewer");
        const dialog = viewer && viewer.querySelector(".project-image-viewer-dialog");
        const stage = document.getElementById("projectImageViewerStage");
        const title = document.getElementById("projectImageViewerTitle");
        const image = document.getElementById("projectImageViewerImage");
        const counter = document.getElementById("projectImageViewerCounter");
        const unavailable = document.getElementById("projectImageViewerUnavailable");
        const closeButton = viewer && viewer.querySelector(".project-image-viewer-close");
        const previousButton = document.getElementById("projectImageViewerPrevious");
        const nextButton = document.getElementById("projectImageViewerNext");

        const cardStates = new WeakMap();
        let gallery = [];
        let currentIndex = 0;
        let activeCard = null;
        let activeCardState = null;
        let lastPointerPosition = null;
        let closeTimer = 0;
        let isOpen = false;
        let isRestoringFocus = false;
        let initialized = false;
        let contentImageObserver = null;
        let returnFocus = null;
        let touchStartX = null;

        function initialize() {
            if (initialized) {
                return;
            }

            if (
                !viewer
                || !dialog
                || !stage
                || !title
                || !image
                || !counter
                || !unavailable
                || !closeButton
                || !previousButton
                || !nextButton
            ) {
                throw new Error("The project image viewer markup is incomplete.");
            }

            initialized = true;
            document.addEventListener("pointermove", rememberPointerPosition);
            document.addEventListener("pointerdown", rememberPointerPosition);
            document.addEventListener("pointerover", handleCardPointerEnter);
            document.addEventListener("pointerout", handleCardPointerLeave);
            document.addEventListener("focusin", handleCardFocusIn);
            document.addEventListener("focusout", handleCardFocusOut);
            document.addEventListener("click", handleDocumentClick, true);
            document.addEventListener("keydown", handleContentImageKeydown, true);
            document.addEventListener("error", handleImageError, true);
            viewer.addEventListener("click", handleViewerClick);
            viewer.addEventListener("keydown", handleViewerKeydown);
            previousButton.addEventListener("click", showPrevious);
            nextButton.addEventListener("click", showNext);
            stage.addEventListener("touchstart", handleTouchStart, { passive: true });
            stage.addEventListener("touchend", handleTouchEnd, { passive: true });

            const applicationRoot = document.getElementById("root");

            if (applicationRoot) {
                prepareContentImages(applicationRoot);
                contentImageObserver = new MutationObserver(function (records) {
                    records.forEach(function (record) {
                        record.addedNodes.forEach(function (node) {
                            if (node instanceof Element) {
                                prepareContentImages(node);
                            }
                        });
                    });
                });
                contentImageObserver.observe(applicationRoot, {
                    childList: true,
                    subtree: true
                });
            }
        }

        function findProjectCard(target) {
            return target instanceof Element
                ? target.closest(".project-visual[data-project-gallery]")
                : null;
        }

        function findContentImage(target) {
            const image = target instanceof Element ? target.closest("img") : null;

            if (!image || !isContentImage(image)) {
                return null;
            }

            return image;
        }

        function isContentImage(image) {
            const interactiveAncestor = image instanceof HTMLImageElement
                && image.parentElement
                ? image.parentElement.closest(
                    "a, button, input, select, textarea, label, summary, [role='button'], [role='link'], [role='menuitem'], [onclick], [data-no-image-zoom]"
                )
                : null;

            if (
                !(image instanceof HTMLImageElement)
                || !image.alt.trim()
                || image.closest(
                    "#projectImageViewer, .project-visual[data-project-gallery], [hidden], [aria-hidden='true']"
                )
                || interactiveAncestor
            ) {
                return false;
            }

            const bounds = image.getBoundingClientRect();
            const width = bounds.width
                || image.clientWidth
                || Number(image.getAttribute("width"))
                || image.naturalWidth;
            const height = bounds.height
                || image.clientHeight
                || Number(image.getAttribute("height"))
                || image.naturalHeight;

            return width >= 48 && height >= 48;
        }

        function prepareContentImages(root) {
            const images = [];

            if (root instanceof HTMLImageElement) {
                images.push(root);
            }

            if (typeof root.querySelectorAll === "function") {
                images.push.apply(images, root.querySelectorAll("img"));
            }

            images.forEach(function (image) {
                if (!isContentImage(image) || image.dataset.imageZoomPrepared === "true") {
                    return;
                }

                image.dataset.imageZoomPrepared = "true";
                image.classList.add("zoomable-content-image");
                image.setAttribute("role", "button");
                image.setAttribute("tabindex", "0");
                image.setAttribute("aria-haspopup", "dialog");
                if (!image.hasAttribute("aria-label")) {
                    image.setAttribute("aria-label", "Open image: " + image.alt.trim());
                }
            });
        }

        function getCardState(card) {
            let state = cardStates.get(card);

            if (!state) {
                state = {
                    card: card,
                    hovered: false,
                    flipped: false,
                    focused: false,
                    viewerOpen: false
                };
                cardStates.set(card, state);
            }

            return state;
        }

        function setCardFlipped(state, flipped) {
            state.flipped = flipped;
            state.card.classList.toggle("is-flipped", flipped);
        }

        function updateCardFlip(state) {
            if (!state.viewerOpen) {
                setCardFlipped(state, state.hovered || state.focused);
            }
        }

        function rememberPointerPosition(event) {
            lastPointerPosition = {
                x: event.clientX,
                y: event.clientY,
                pointerType: event.pointerType
            };
        }

        function isPointerOverCard(card) {
            if (!lastPointerPosition || lastPointerPosition.pointerType === "touch") {
                return false;
            }

            const pointedElement = document.elementFromPoint(
                lastPointerPosition.x,
                lastPointerPosition.y
            );

            return pointedElement instanceof Element
                && (pointedElement === card || card.contains(pointedElement));
        }

        function handleCardPointerEnter(event) {
            rememberPointerPosition(event);

            if (event.pointerType === "touch" || isOpen) {
                return;
            }

            const card = findProjectCard(event.target);

            if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) {
                return;
            }

            const state = getCardState(card);
            state.hovered = true;
            updateCardFlip(state);
        }

        function handleCardPointerLeave(event) {
            rememberPointerPosition(event);

            if (event.pointerType === "touch" || isOpen) {
                return;
            }

            const card = findProjectCard(event.target);

            if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) {
                return;
            }

            const state = getCardState(card);
            state.hovered = false;
            updateCardFlip(state);
        }

        function handleCardFocusIn(event) {
            if (isOpen || isRestoringFocus) {
                return;
            }

            const card = findProjectCard(event.target);

            if (!card) {
                return;
            }

            const state = getCardState(card);
            state.focused = true;
            updateCardFlip(state);
        }

        function handleCardFocusOut(event) {
            if (isOpen || isRestoringFocus) {
                return;
            }

            const card = findProjectCard(event.target);

            if (
                !card
                || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))
            ) {
                return;
            }

            const state = getCardState(card);
            state.focused = false;
            updateCardFlip(state);
        }

        function handleDocumentClick(event) {
            const card = findProjectCard(event.target);

            if (card) {
                if (
                    event.target instanceof Element
                    && event.target.closest(".project-gallery-trigger")
                ) {
                    event.stopPropagation();
                }

                let parsedGallery;

                try {
                    parsedGallery = JSON.parse(card.dataset.projectGallery || "[]");
                } catch (error) {
                    console.error("MARKOS: Project image gallery data is invalid.", error);
                    return;
                }

                if (!Array.isArray(parsedGallery)) {
                    console.error("MARKOS: Project image gallery data must be an array.");
                    return;
                }

                const images = parsedGallery.filter(function (item) {
                    return item && typeof item.src === "string" && item.src.trim() !== "";
                });

                if (!images.length) {
                    console.error("MARKOS: No usable images were found for this project.");
                    return;
                }

                openGallery(card, images);
                return;
            }

            const image = findContentImage(event.target);

            if (!image) {
                return;
            }

            event.stopPropagation();
            openContentImage(image);
        }

        function handleContentImageKeydown(event) {
            if (event.key !== "Enter" && event.key !== " ") {
                return;
            }

            const image = findContentImage(event.target);

            if (!image || image.dataset.imageZoomPrepared !== "true") {
                return;
            }

            event.preventDefault();
            event.stopPropagation();
            openContentImage(image);
        }

        function openContentImage(image) {
            const source = image.currentSrc || image.src;

            if (!source) {
                console.error("MARKOS: The selected content image has no source.");
                return;
            }

            openGallery(null, [{
                src: source,
                alt: image.alt.trim()
            }], {
                title: image.alt.trim(),
                returnFocus: image
            });
        }

        function openGallery(card, images, options) {
            const context = options || {};
            window.clearTimeout(closeTimer);
            gallery = images;
            currentIndex = 0;
            activeCard = card || null;
            activeCardState = card ? getCardState(card) : null;
            returnFocus = context.returnFocus || card || null;

            if (activeCardState) {
                activeCardState.hovered = isPointerOverCard(card);
                activeCardState.viewerOpen = true;
                setCardFlipped(activeCardState, true);
            }

            title.textContent = context.title
                || (card && card.dataset.projectTitle)
                || "Project images";
            viewer.hidden = false;
            viewer.setAttribute("aria-hidden", "false");
            viewer.classList.add("is-open");
            document.body.classList.add("project-gallery-open");
            isOpen = true;
            updateImage();
            closeButton.focus({ preventScroll: true });
        }

        function updateImage() {
            const current = gallery[currentIndex];
            const imageNumber = currentIndex + 1;

            image.hidden = false;
            image.alt = typeof current.alt === "string" ? current.alt : title.textContent;
            image.dataset.fallbackApplied = "false";
            image.src = current.src;
            unavailable.hidden = true;
            counter.textContent = imageNumber + " / " + gallery.length;
            previousButton.hidden = gallery.length < 2;
            nextButton.hidden = gallery.length < 2;
            previousButton.disabled = gallery.length < 2;
            nextButton.disabled = gallery.length < 2;
        }

        function closeGallery() {
            if (!isOpen) {
                return;
            }

            isOpen = false;
            viewer.classList.remove("is-open");
            viewer.setAttribute("aria-hidden", "true");
            document.body.classList.remove("project-gallery-open");
            if (activeCardState) {
                activeCardState.viewerOpen = false;
            }

            closeTimer = window.setTimeout(function () {
                viewer.hidden = true;
                image.removeAttribute("src");
                image.alt = "";

                const closingCard = activeCard;
                const closingState = activeCardState;
                const closingFocus = returnFocus;

                if (closingCard && closingCard.isConnected) {
                    isRestoringFocus = true;
                    closingCard.focus({ preventScroll: true });
                    isRestoringFocus = false;
                } else if (closingFocus && closingFocus.isConnected) {
                    closingFocus.focus({ preventScroll: true });
                }

                if (closingState && closingCard && closingCard.isConnected) {
                    closingState.viewerOpen = false;
                    closingState.focused = false;
                    closingState.hovered = isPointerOverCard(closingCard);
                    setCardFlipped(closingState, closingState.hovered);
                }

                activeCard = null;
                activeCardState = null;
                returnFocus = null;
                gallery = [];
                currentIndex = 0;
            }, 220);
        }

        function showPrevious() {
            if (!isOpen || gallery.length < 2) {
                return;
            }

            currentIndex = (currentIndex - 1 + gallery.length) % gallery.length;
            updateImage();
        }

        function showNext() {
            if (!isOpen || gallery.length < 2) {
                return;
            }

            currentIndex = (currentIndex + 1) % gallery.length;
            updateImage();
        }

        function handleViewerClick(event) {
            if (event.target.closest("[data-gallery-close]")) {
                closeGallery();
            }
        }

        function handleViewerKeydown(event) {
            if (!isOpen) {
                return;
            }

            if (event.key === "Escape") {
                event.preventDefault();
                closeGallery();
                return;
            }

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                showPrevious();
                return;
            }

            if (event.key === "ArrowRight") {
                event.preventDefault();
                showNext();
                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const focusable = [closeButton, previousButton, nextButton].filter(
                function (control) {
                    return !control.hidden && !control.disabled;
                }
            );
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
                event.preventDefault();
                first.focus();
            }
        }

        function handleTouchStart(event) {
            if (event.touches.length === 1) {
                touchStartX = event.touches[0].clientX;
            }
        }

        function handleTouchEnd(event) {
            if (touchStartX === null || !event.changedTouches.length) {
                return;
            }

            const distance = event.changedTouches[0].clientX - touchStartX;
            touchStartX = null;

            if (Math.abs(distance) < 48) {
                return;
            }

            if (distance > 0) {
                showPrevious();
            } else {
                showNext();
            }
        }

        function handleImageError(event) {
            const failedImage = event.target;

            if (!(failedImage instanceof HTMLImageElement)) {
                return;
            }

            const fallbackSrc = failedImage.dataset.fallbackSrc
                || viewer.dataset.fallbackSrc;

            if (fallbackSrc && failedImage.dataset.fallbackApplied !== "true") {
                failedImage.dataset.fallbackApplied = "true";

                const picture = failedImage.closest("picture");
                if (picture) {
                    picture.querySelectorAll("source").forEach(function (source) {
                        source.remove();
                    });
                }

                failedImage.src = fallbackSrc;
                return;
            }

            failedImage.hidden = true;

            if (failedImage === image) {
                unavailable.hidden = false;
            } else {
                console.error("MARKOS: The project image and its fallback could not be loaded.");
            }
        }

        return { initialize: initialize };
    };
})(window, document);
