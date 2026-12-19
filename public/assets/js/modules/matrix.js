(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.matrix = function (app) {
        const CONFIG = app.CONFIG;
        const elements = app.terminal.elements;
        const state = app.terminal.state;

        // 6. MATRIX BACKGROUND
        // =========================================================

        function initializeMatrix() {
            const canvas = elements.canvas;

            if (!canvas) return;

            const ctx = canvas.getContext("2d");

            if (!ctx) return;

            const fontSize = CONFIG.matrix.fontSize;

            let drops = [];
            let width = 0;
            let height = 0;

            function resize() {
                const ratio = Math.min(window.devicePixelRatio || 1, 2);

                width = window.innerWidth;
                height = window.innerHeight;

                canvas.width = width * ratio;
                canvas.height = height * ratio;

                canvas.style.width = width + "px";
                canvas.style.height = height + "px";

                ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

                drops = Array.from(
                    { length: Math.floor(width / fontSize) },
                    () => 1
                );
            }

            function draw() {
                ctx.fillStyle = CONFIG.matrix.background;
                ctx.fillRect(0, 0, width, height);

                ctx.fillStyle = CONFIG.matrix.color;
                ctx.font = fontSize + "px monospace";

                drops.forEach(function (position, index) {
                    ctx.fillText(
                        Math.random() > 0.5 ? "1" : "0",
                        index * fontSize,
                        position * fontSize
                    );

                    if (
                        position * fontSize > height &&
                        Math.random() > 0.975
                    ) {
                        drops[index] = 0;
                    }

                    drops[index]++;
                });
            }

            resize();

            window.addEventListener("resize", resize);

            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                state.matrixInterval = setInterval(
                    draw,
                    CONFIG.matrix.interval
                );
            }
        }

        // =========================================================

        return { initialize: initializeMatrix };
    };
})(window, document);
