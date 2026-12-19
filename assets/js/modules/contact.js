(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.contact = function (app) {
        const $ = app.$;

        let lastFlipTime = 0;
        const flipSound = new Audio();
        flipSound.preload = "none";
        flipSound.src = "assets/audio/flip-card.mp3" + (
            app.CONFIG.audioVersion
                ? "?v=" + encodeURIComponent(app.CONFIG.audioVersion)
                : ""
        );
        flipSound.volume = 0.45;

        function playFlipSound() {
            const now = Date.now();
            if (now - lastFlipTime < 250) return;
            lastFlipTime = now;
            flipSound.currentTime = 0;
            flipSound.play().catch(function () {});
        }

        $(document).on("mouseenter", ".project-flip-container", playFlipSound);
        $(document).on("mouseleave", ".project-flip-container", playFlipSound);

        $(document)
            .off("click.contactCopy", ".contact-copy-button")
            .on("click.contactCopy", ".contact-copy-button", async function () {

                const button = $(this);
                const email = String(button.attr("data-copy") || "").trim();
                const icon = button.find("i");

                if (!email || button.data("copying")) return;

                const originalIcon = icon.attr("class");
                const originalTitle = button.attr("title");

                button.data("copying", true);

                // Clipboard fallback for HTTP / unsupported browsers.
                function fallbackCopy(text) {

                    const textarea = document.createElement("textarea");

                    textarea.value = text;
                    textarea.setAttribute("readonly", "");
                    textarea.style.position = "fixed";
                    textarea.style.left = "-9999px";
                    textarea.style.top = "0";
                    textarea.style.opacity = "0";

                    document.body.appendChild(textarea);

                    textarea.focus();
                    textarea.select();
                    textarea.setSelectionRange(0, textarea.value.length);

                    let successful = false;

                    try {
                        successful = document.execCommand("copy");
                    } catch (error) {
                        successful = false;
                    }

                    textarea.remove();

                    return successful;
                }

                try {

                    let copied = false;

                    // Try modern Clipboard API first.
                    if (navigator.clipboard && window.isSecureContext) {

                        try {
                            await navigator.clipboard.writeText(email);
                            copied = true;
                        } catch (error) {
                            copied = false;
                        }
                    }

                    // Use fallback if Clipboard API is unavailable.
                    if (!copied) {
                        copied = fallbackCopy(email);
                    }

                    if (!copied) {
                        throw new Error("Clipboard operation failed.");
                    }

                    // Success appearance.
                    icon.attr("class", "fa-solid fa-check");

                    button
                        .addClass("copied")
                        .attr({
                            title: "Email copied!",
                            "aria-label": "Email address copied"
                        });

                    if (typeof flashData === "function") {
                        flashData("Email address copied successfully.", "success");
                    }

                    // Restore original appearance.
                    setTimeout(function () {

                        icon.attr("class", originalIcon || "fa-regular fa-copy");

                        button
                            .removeClass("copied")
                            .attr({
                                title: originalTitle || "Copy email address",
                                "aria-label": "Copy email address"
                            });

                        button.removeData("copying");

                    }, 1800);

                } catch (error) {

                    console.error("MARKOS Clipboard Error:", error);

                    button.removeData("copying");

                    if (typeof flashData === "function") {
                        flashData("Unable to copy email address.", "error");
                    } else {
                        alert("Unable to copy email address.");
                    }
                }
            });

        /* =========================================================
        MARKOS — CONTACT FORM FEEDBACK ANIMATION
        ========================================================= */

        let contactFeedbackTimer = null;

        function showContactFeedback(type, message) {

            const feedback = $("#contactFormFeedback");

            if (!feedback.length) return;

            clearTimeout(contactFeedbackTimer);

            feedback
                .stop(true, true)
                .prop("hidden", false)
                .removeClass("success error")
                .addClass(type)
                .text(message)
                .css({
                    display: "block",
                    opacity: 0
                })
                .animate({
                    opacity: 1
                }, 300);

            contactFeedbackTimer = setTimeout(function () {

                feedback.animate({
                    opacity: 0
                }, 500, function () {

                    feedback
                        .hide()
                        .prop("hidden", true)
                        .css("opacity", "");

                });

            }, 3000);
        }

        /* =========================================================
           MARKOS — CONTACT FORM AJAX SUBMISSION
        ========================================================= */


        $(document)
            .off("submit.contactForm", "#contactMessageForm")
            .on("submit.contactForm", "#contactMessageForm", function (event) {

                event.preventDefault();

                const form = $(this);
                const formElement = form[0];

                const button = form.find("#contactSubmitButton");
                const feedback = form.find("#contactFormFeedback");
                const submitText = button.find(".contact-submit-text");
                const icon = button.find("> i");

                if (form.data("processing")) return;

                if (!formElement.checkValidity()) {
                    formElement.reportValidity();
                    return;
                }

                const originalText = submitText.text();
                const originalIcon = icon.attr("class") || "";

                const originalStates = [];

                form.find("input, textarea, select, button").each(function () {
                    originalStates.push({
                        element: this,
                        disabled: this.disabled
                    });
                });

                const formData = form.serialize();

                form.data("processing", true);

                form.find("input, textarea, select, button")
                    .prop("disabled", true);

                button.addClass("is-loading");

                submitText.text("Transmitting...");

                icon.attr("class", "fa-solid fa-spinner fa-spin ms-2");

                // Clear previous notification timer.
                clearTimeout(contactFeedbackTimer);

                feedback
                    .stop(true, true)
                    .hide()
                    .prop("hidden", true)
                    .removeClass("success error")
                    .css("opacity", "");

                $.ajax({
                    url: form.attr("action"),
                    method: "POST",
                    data: formData,
                    dataType: "json",
                    timeout: 30000,

                    success: function (response) {

                        if (!response || response.success !== true) {

                            showContactFeedback(
                                "error",
                                response?.message || "Unable to submit your message."
                            );

                            return;
                        }

                        // Update CSRF token.
                        if (response.csrf_token) {
                            form.find('[name="csrf_token"]')
                                .val(response.csrf_token);
                        }

                        // Reset form and character counter.
                        formElement.reset();

                        $("#contactMessageCount")
                            .text("0 / 5000")
                            .removeClass("limit-reached");

                        // Display animated success notification.
                        showContactFeedback("success", response.message);

                        if (typeof flashData === "function") {
                            flashData(
                                "Your message has been submitted successfully.",
                                "success"
                            );
                        }
                    },

                    error: function (xhr, textStatus) {

                        let errorMessage =
                            xhr.responseJSON?.message ||
                            "A server error occurred. Please try again later.";

                        if (textStatus === "timeout") {
                            errorMessage =
                                "The request timed out. Please check your connection and try again.";
                        }

                        if (textStatus === "parsererror") {
                            errorMessage =
                                "The server returned an invalid response. Please check the server logs.";
                        }

                        showContactFeedback("error", errorMessage);
                    },

                    complete: function (xhr) {

                        // Restore original disabled states.
                        originalStates.forEach(function (item) {
                            item.element.disabled = item.disabled;
                        });

                        // Restore button.
                        button.removeClass("is-loading");

                        submitText.text(originalText);

                        icon.attr("class", originalIcon);

                        // Handle expired CSRF session.
                        if (xhr.status === 419) {
                            button.prop("disabled", true);
                            submitText.text("Refresh required");
                        }

                        form.removeData("processing");
                    }
                });
            });


        /* =========================================================
           MARKOS — CONTACT FORM CHARACTER COUNTER
        ========================================================= */

        $(document)
            .off("input.contactCounter", "#contactMessageForm textarea[name='message']")
            .on("input.contactCounter", "#contactMessageForm textarea[name='message']", function () {

                const textarea = this;
                const maxLength = 5000;

                // Enforce maximum character limit.
                if (textarea.value.length > maxLength) {
                    textarea.value = textarea.value.substring(0, maxLength);
                }

                // Calculate current character count.
                const currentLength = textarea.value.length;

                // Update counter.
                $("#contactMessageCount").text(
                    currentLength + " / " + maxLength
                );

                // Update visual state.
                $("#contactMessageCount")
                    .toggleClass("limit-reached", currentLength >= maxLength);

            });

        /* =========================================================
           INITIALIZE CONTACT FORM CHARACTER COUNTER
        ========================================================= */

        function updateContactMessageCounter() {

            const textarea = document.querySelector(
                "#contactMessageForm textarea[name='message']"
            );

            if (!textarea) return;

            const currentLength = textarea.value.length;

            $("#contactMessageCount").text(
                currentLength + " / 5000"
            );

            $("#contactMessageCount")
                .toggleClass("limit-reached", currentLength >= 5000);
        }

        $(document).ready(function () {
            updateContactMessageCounter();
        });

        /* =========================================================
        CONTACT — SMOOTH SCROLL WITHOUT URL HASH
        ========================================================= */

        $(document)
            .off("click.contactScroll", ".js-contact-scroll")
            .on("click.contactScroll", ".js-contact-scroll", function (event) {

                event.preventDefault();

                const target = document.getElementById("contactMessage");

                if (!target) return;

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            });

        // =========================================================
    };
})(window, document);
