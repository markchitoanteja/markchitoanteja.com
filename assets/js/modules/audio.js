(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.audio = function (app) {
        const $ = app.$;
        const CONFIG = app.CONFIG;

        // 5. AUDIO ENGINE
        // =========================================================

        const AUDIO_CONFIG = {
            basePath: "assets/audio/",
            version: CONFIG.audioVersion
                ? "?v=" + encodeURIComponent(CONFIG.audioVersion)
                : "",
            volume: 0.88,
            pools: {
                "ui-click": 3,
                "keyboard": 4,
                "command-execute": 2,
                "system-boot": 1
            }
        };

        const EXCLUSIVE_EFFECTS = [
            "command-execute",
            "system-boot"
        ];

        function loadMutePreference() {
            try {
                return localStorage.getItem(CONFIG.storageMuteKey) === "true";
            } catch (_) {
                return false;
            }
        }

        const sound = {
            enabled: !loadMutePreference(),
            unlocked: false,
            lastKeyTick: 0,
            clips: {},
            volume: AUDIO_CONFIG.volume
        };

        function initializeAudio() {
            Object.keys(AUDIO_CONFIG.pools).forEach(function (name) {
                sound.clips[name] = [];

                for (let i = 0; i < AUDIO_CONFIG.pools[name]; i++) {
                    const audio = new Audio();
                    audio.preload = "none";
                    audio.src = AUDIO_CONFIG.basePath + name + ".mp3" + AUDIO_CONFIG.version;
                    audio.volume = sound.volume;

                    sound.clips[name].push(audio);
                }
            });
        }

        function unlockAudio() {
            sound.unlocked = true;
        }

        function playClip(name, options = {}) {
            if (!sound.enabled || !sound.unlocked) return;

            const pool = sound.clips[name];

            if (!pool || !pool.length) return;

            let audio = pool.find(item => item.paused || item.ended);

            if (!audio) {
                if (!options.restart) return;

                audio = pool[0];
                audio.pause();
            }

            try {
                audio.currentTime = 0;

                audio.volume = options.volume !== undefined
                    ? options.volume
                    : sound.volume;

                const promise = audio.play();

                if (promise && typeof promise.catch === "function") {
                    promise.catch(function () { });
                }
            } catch (_) { }
        }

        function stopExclusiveEffects(exceptName = null) {
            EXCLUSIVE_EFFECTS.forEach(function (name) {
                if (name === exceptName) return;

                (sound.clips[name] || []).forEach(function (audio) {
                    audio.pause();
                    audio.currentTime = 0;
                });
            });
        }

        function playExclusiveEffect(name, options = {}) {
            if (!EXCLUSIVE_EFFECTS.includes(name)) {
                playClip(name, options);
                return;
            }

            stopExclusiveEffects(name);
            playClip(name, { ...options, restart: true });
        }

        function playKeyTick() {
            if (!sound.enabled || !sound.unlocked) return;

            const now = performance.now();

            if (now - sound.lastKeyTick < 85) return;

            sound.lastKeyTick = now;

            playClip("keyboard", { volume: 0.62 });
        }

        function playSound(name) {
            if (name === "click" || name === "keyboard") {
                playClip(name === "click" ? "ui-click" : "keyboard");
            } else if (name === "run") {
                playExclusiveEffect("command-execute");
            } else {
                playClip(name);
            }
        }

        function stopAllAudio() {
            Object.values(sound.clips).forEach(pool => {
                pool.forEach(audio => {
                    audio.pause();
                    audio.currentTime = 0;
                });
            });
        }

        function syncSoundButtonUI() {
            const button = document.getElementById("soundToggle");

            if (!button) return;

            button.classList.toggle("is-muted", !sound.enabled);

            button.setAttribute(
                "aria-pressed",
                sound.enabled ? "true" : "false"
            );

            button.innerHTML = sound.enabled
                ? '<i class="fa-solid fa-volume-high"></i><span>SFX ON</span>'
                : '<i class="fa-solid fa-volume-xmark"></i><span>SFX OFF</span>';
        }

        function initializeSoundControls() {
            // 48. SOUND CONTROLS
            // =========================================================

            $(document).on("pointerdown keydown", function () {
                unlockAudio();
            });

            $(document).on("click", "#soundToggle", function () {
                sound.enabled = !sound.enabled;

                try {
                    localStorage.setItem(
                        CONFIG.storageMuteKey,
                        sound.enabled ? "false" : "true"
                    );
                } catch (_) { }

                if (!sound.enabled) {
                    stopAllAudio();
                }

                syncSoundButtonUI();
            });

            // =========================================================
        }

        function initialize() {
            initializeAudio();
            syncSoundButtonUI();
            initializeSoundControls();
        }

        return {
            initialize: initialize,
            sound: sound,
            unlockAudio: unlockAudio,
            playSound: playSound,
            playKeyTick: playKeyTick,
            playExclusiveEffect: playExclusiveEffect,
            stopAllAudio: stopAllAudio,
            syncSoundButtonUI: syncSoundButtonUI
        };
    };
})(window, document);
