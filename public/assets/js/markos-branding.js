(function () {
    "use strict";

    const exemptSelector =
        "pre, code, textarea, input, [class*='terminal-output'], " +
        "[id*='terminal'], [class*='standard-output'], [class*='command-output'], " +
        "[class*='log'], [id*='Log'], [class*='console'], [class*='output'], " +
        ".ai-welcome-status, .ai-message-label, .ai-welcome-state p";

    const brandSelector =
        "h1, h2, h3, h4, h5, h6, strong, " +
        "[class*='brand'], [class*='wordmark'], [class*='eyebrow'], " +
        "[class*='title'], [class*='topline'], [class*='bottomline'], " +
        "[class*='footnote'], [class*='kicker'], [class*='name']";

    function isExempt(node) {
        return node.closest(exemptSelector) !== null;
    }

    function applyBranding(root) {
        root.querySelectorAll(brandSelector).forEach(function (element) {
            if (isExempt(element) || element.dataset.markosBranded === "true") {
                return;
            }

            const walker = document.createTreeWalker(
                element,
                NodeFilter.SHOW_TEXT,
                {
                    acceptNode: function (textNode) {
                        return textNode.nodeValue.includes("MARKOS") &&
                            textNode.parentElement &&
                            !textNode.parentElement.closest(
                                ".markos-os, [data-no-markos-branding]"
                            )
                            ? NodeFilter.FILTER_ACCEPT
                            : NodeFilter.FILTER_REJECT;
                    }
                }
            );

            let textNode;
            let changed = false;
            while ((textNode = walker.nextNode())) {
                const parts = textNode.nodeValue.split("MARKOS");
                if (parts.length < 2) continue;

                const fragment = document.createDocumentFragment();
                parts.forEach(function (part, index) {
                    fragment.append(document.createTextNode(part));
                    if (index < parts.length - 1) {
                        fragment.append(document.createTextNode("MARK"));
                        const os = document.createElement("span");
                        os.className = "markos-os";
                        os.textContent = "OS";
                        fragment.append(os);
                    }
                });
                textNode.replaceWith(fragment);
                changed = true;
            }

            if (changed) {
                element.dataset.markosBranded = "true";
            }
        });
    }

    applyBranding(document);

    const observer = new MutationObserver(function (records) {
        records.forEach(function (record) {
            record.addedNodes.forEach(function (node) {
                if (node.nodeType !== Node.ELEMENT_NODE) return;
                applyBranding(node);
            });
        });
    });

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true
    });
})();
