(function () {
    'use strict';

    var csInterface = {
        evalScript: function (script, callback) {
            if (window.__adobe_cep__) {
                window.__adobe_cep__.evalScript(script, callback);
            } else {
                console.log("Extension is not running in Adobe context.");
                if (callback) callback("false");
            }
        },
        resizeContent: function (width, height) {
            if (window.__adobe_cep__) {
                window.__adobe_cep__.resizeContent(width, height);
            }
        }
    };

    function autoResize() {
        var body = document.body;

        // 1. Get visual height (accounting for zoom)
        var height = body.getBoundingClientRect().height;

        // 2. Fallback: If body height reads 0 (unexpected), use scrollHeight * zoom level estimate of 0.7
        if (height < 10) {
            height = body.scrollHeight * 0.7;
        }

        // Add buffer
        var buffer = 6;
        var targetHeight = Math.ceil(height + buffer);

        // 3. Safety Guard: Enforce minimums to prevent disappearance
        if (targetHeight < 100) targetHeight = 100;

        // 4. Width: Use body width or fallback to manifest default (280) to prevent 0-width collapse
        var targetWidth = body.offsetWidth;
        if (targetWidth < 50) targetWidth = 280; // Default width from manifest

        csInterface.resizeContent(targetWidth, targetHeight);
    }

    // --- STATS DISPLAY ---
    function updateStats() {
        var fontCategoryEl = document.getElementById('fontCategory');
        var fontWidthEl = document.getElementById('fontWidth');
        var statsDiv = document.getElementById('fontStats');

        if (!fontCategoryEl || !statsDiv) return;

        var fontCategory = fontCategoryEl.value;
        var fontWidth = fontWidthEl ? fontWidthEl.value : 'all';

        csInterface.evalScript('getFontStats("' + fontCategory + '", "' + fontWidth + '")', function (result) {
            try {
                var stats = JSON.parse(result);
                statsDiv.innerHTML = stats.used + " / " + stats.total + " Fonts";
            } catch (e) {
                statsDiv.innerHTML = "-- / -- Fonts";
            }
        });
    }

    // Initialize everything after DOM is ready
    window.onload = function () {
        setTimeout(autoResize, 100); // Small delay to ensure render
        setTimeout(updateStats, 200); // Fetch initial stats

        // Update stats when category changes
        var fontCategoryEl = document.getElementById('fontCategory');
        if (fontCategoryEl) {
            fontCategoryEl.addEventListener('change', function () {
                updateStats();
            });
        }

        // Update stats when width changes
        var fontWidthEl = document.getElementById('fontWidth');
        if (fontWidthEl) {
            fontWidthEl.addEventListener('change', function () {
                updateStats();
            });
        }

        // Main execute button
        var btnRandom = document.getElementById('btnRandom');
        if (btnRandom) {
            btnRandom.addEventListener('click', function () {
                var statusDiv = document.getElementById('status');

                // 1. Get checkbox state (Style Lock: Checked = Locked = allowRandomStyle is FALSE)
                var chkStyleLock = document.getElementById('chkStyleLock');
                var allowRandomStyle = chkStyleLock ? !chkStyleLock.checked : true;

                // 2. Get selected font category
                var fontCategoryEl = document.getElementById('fontCategory');
                var fontCategory = fontCategoryEl ? fontCategoryEl.value : 'all';

                // 3. Get selected font width
                var fontWidthEl = document.getElementById('fontWidth');
                var fontWidth = fontWidthEl ? fontWidthEl.value : 'all';

                if (statusDiv) statusDiv.innerHTML = "Working...";

                // 4. Pass all values to the JSX function
                csInterface.evalScript('randomizeFonts(' + allowRandomStyle + ', "' + fontCategory + '", "' + fontWidth + '")', function (result) {
                    if (statusDiv) {
                        if (result === "true") {
                            statusDiv.innerHTML = "Fonts Randomized!";
                        } else if (result === "NoSelection") {
                            statusDiv.innerHTML = "Select text first.";
                        } else if (result === "NoMatch") {
                            statusDiv.innerHTML = "No matching styles found.";
                        } else {
                            statusDiv.innerHTML = "Error or invalid layer.";
                        }
                    }

                    // Update stats after randomization
                    updateStats();

                    setTimeout(function () {
                        if (statusDiv) statusDiv.innerHTML = "Ready";
                    }, 2000);
                });
            });
        }

        // Right-click to reload panel (useful for testing)
        window.addEventListener("contextmenu", function () {
            location.reload();
        });
    };

}());