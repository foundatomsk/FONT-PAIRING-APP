// --- PERSISTENT STATE: Per-filter font history ---
var filterHistory = {};

// --- GLOBAL HELPERS (Shared by execution and stats) ---

function classifyFontHelper(fontObj) {
    var name = (fontObj.name + " " + fontObj.family).toLowerCase();

    // Script / Cursive
    if (name.match(/(script|brush|calligraphy|cursive|zapfino|edwardian|palace|coronet|freestyle|mistral|lucida handwriting|snell|tangerine|allura|pacifico|dancing|italianno|playlist|great vibes|lobster|sacramento|grand hotel|sofia|parisienne|cookie|yellowtail)/)) {
        return "script";
    }

    // Handwritten
    if (name.match(/(hand|marker|pen|pencil|sketch|scribble|crayon|chalk|comic|kidprint|chalkboard|noteworthy|bradleym|kristen|segoe print|indie|annie|architects|caveat|gloria|patrick|shadows|covered|amatic|kalam|satisfy|permanent marker|gochi|schoolbell|rock salt)/)) {
        return "hand";
    }

    // Monospace
    if (name.match(/(mono|code|console|courier|typewriter|terminal|fixed|source code|fira code|jetbrains|andale|menlo|sfmono|consolas|inconsolata|liberation mono|dejavu mono|ubuntu mono|roboto mono|space mono|ibm plex mono|cascadia|droid sans mono|hack|anonymous|proggy|envy)/)) {
        return "mono";
    }

    // Slab Serif
    if (name.match(/(slab|rockwell|clarendon|egyptian|lubalin|museo|zilla|archer|rooney|roboto slab|arvo|crete|lora|josefin slab|bitter|sanchez|patua|podkova|alfa slab|bevan|ultra|chunk|nilland|american typewriter|courier|memphis|beton|serifa|glypha)/)) {
        return "slab";
    }

    // Sans Serif
    if (name.match(/(sans|arial|helvetica|verdana|tahoma|futura|gotham|proxima|roboto|inter|lato|montserrat|raleway|nunito|open sans|source sans|work sans|poppins|oswald|ubuntu|droid sans|pt sans|noto sans|fira sans|barlow|karla|quicksand|rubik|manrope|outfit|plus jakarta|dm sans|be vietnam|mulish|lexend|albert sans|red hat|public sans|commissioner|atkinson|libre franklin|overpass|signika|hind|mukta|cantarell|cabin|exo|maven|asap|questrial|muli|varela|catamaran|josefin sans|titillium|yantramanav|archivo|jost|sora|space grotesk|urbanist|clash|satoshi|general sans|switzer|cabinet|supreme|synonym|eudoxus|aeonik|neue haas|aktiv|avenir|century gothic|gill sans|optima|segoe|calibri|candara|corbel|trebuchet|myriad|trade gothic|news gothic|franklin|akzidenz|univers|frutiger|din|impact|haettenschweiler|bebas|tungsten|champion|knockout|steelfish|league gothic|anton|fjalla)/)) {
        return "sans";
    }

    // Serif
    if (name.match(/(serif|times|georgia|bodoni|didot|garamond|caslon|baskerville|palatino|cambria|merriweather|playfair|lora|crimson|source serif|pt serif|noto serif|libre baskerville|eb garamond|cormorant|spectral|bitter|arvo|vollkorn|alegreya|sorts mill|old standard|cardo|gentium|amiri|goudy|bookman|century|excelsior|minion|adobe garamond|trajan|sabon|plantin|perpetua|jenson|warnock|arno|adobe caslon|adobe jenson|kepler|utopia|chaparral|brioso|adobe text|iowan|new york|charter|equity|lyon|miller|chronicle|sentinel|freight|tiempos|canela|domaine|noe|produkt|editorial|reckless|le monde|guardian|blanco|austin|portrait|sangbleu|fortescue|arnhem|haarlemmer|swift|nexus|scala|fedra|skolar|acta|leitura|abril|cooper|souvenir|windsor)/)) {
        return "serif";
    }

    return "unknown";
}

function classifyWidthHelper(fontObj) {
    var style = (fontObj.style || "").toLowerCase();
    var name = (fontObj.name || "").toLowerCase();
    var combined = name + " " + style;

    // Visually Condensed Families (Always Condensed)
    if (name.match(/(impact|bebas|oswald|steelfish|league gothic|anton|fjalla|tungsten|champion|knockout|compact)/)) {
        return "condensed";
    }

    // Condensed variants keyword match
    if (combined.match(/(condensed|cond|narrow|compressed|compact|cn|extra condensed|ultra condensed|semi condensed|thin|tall)/)) {
        return "condensed";
    }

    // Extended variants keyword match
    if (combined.match(/(extended|expanded|wide|stretch|ext|extra extended|ultra extended|semi extended)/)) {
        return "extended";
    }

    return "normal";
}

function isExcludedFontHelper(fontName) {
    var name = fontName.toLowerCase();
    if (name.indexOf("noto") !== -1) return true;

    var cjkKeywords = [
        "kozuka", "hiragino", "meiryo", "yu gothic", "yu mincho",
        "ms gothic", "ms mincho", "simsun", "simhei", "mingliu", "pmingliu",
        "gulim", "dotum", "batang", "malgun",
        "adobe myungjo", "adobe song", "adobe heiti", "adobe kaiti",
        "myungjo", "heiti", "kaiti", "songstd", "fangsong",
        "hei", "ming", "mincho"
    ];

    for (var i = 0; i < cjkKeywords.length; i++) {
        if (name.indexOf(cjkKeywords[i]) !== -1) return true;
    }

    for (var j = 0; j < name.length; j++) {
        if (name.charCodeAt(j) > 255) return true;
    }

    return false;
}

function getFilterKey(category, width) {
    return (category || "all") + "_" + (width || "all");
}

function getHistory(category, width) {
    var key = getFilterKey(category, width);
    if (!filterHistory[key]) {
        filterHistory[key] = [];
    }
    return filterHistory[key];
}

// --- MAIN EXPORTED FUNCTIONS ---

function randomizeFonts(allowRandomStyle, targetCategory, targetWidth) {
    try {
        var appName = app.name;

        // Internal picker using global helpers
        function pickFont(fontCollection, strictStyle, category, width) {
            var count = fontCollection.length;
            var history = getHistory(category, width);
            var maxAttempts = 2000;

            for (var k = 0; k < maxAttempts; k++) {
                var randIdx = Math.floor(Math.random() * count);
                var candidate = fontCollection[randIdx];

                if (isExcludedFontHelper(candidate.name)) continue;

                if (category && category !== "all") {
                    if (classifyFontHelper(candidate) !== category) continue;
                }

                if (width && width !== "all") {
                    if (classifyWidthHelper(candidate) !== width) continue;
                }

                var isUsed = false;
                for (var h = 0; h < history.length; h++) {
                    if (history[h] === candidate.family) {
                        isUsed = true;
                        break;
                    }
                }
                if (isUsed) continue;

                if (strictStyle) {
                    if (candidate.style.toLowerCase() !== strictStyle.toLowerCase()) continue;
                }

                return candidate;
            }
            return null;
        }

        function pickFontWithReset(fontCollection, strictStyle, category, width) {
            var result = pickFont(fontCollection, strictStyle, category, width);
            if (result === null) {
                var key = getFilterKey(category, width);
                filterHistory[key] = [];
                result = pickFont(fontCollection, strictStyle, category, width);
            }
            return result;
        }

        function updateHistory(fontObj, category, width) {
            var key = getFilterKey(category, width);
            if (!filterHistory[key]) {
                filterHistory[key] = [];
            }
            filterHistory[key].push(fontObj.family);
        }

        // --- ILLUSTRATOR ---
        if (appName.indexOf("Illustrator") >= 0) {
            if (app.documents.length === 0) return "false";
            var doc = app.activeDocument;
            var sel = doc.selection;
            if (sel.length === 0) return "NoSelection";

            var installedFonts = app.textFonts;
            var changed = false;

            for (var i = 0; i < sel.length; i++) {
                var item = sel[i];
                if (item.typename === "TextFrame") {
                    var currentStyle = null;
                    if (!allowRandomStyle) {
                        try {
                            currentStyle = item.textRange.characterAttributes.textFont.style;
                        } catch (e) { currentStyle = null; }
                    }

                    var newFont = pickFontWithReset(installedFonts, currentStyle, targetCategory, targetWidth);

                    if (newFont) {
                        try {
                            item.textRange.characterAttributes.textFont = newFont;
                            updateHistory(newFont, targetCategory, targetWidth);
                            changed = true;
                        } catch (e) { }
                    }
                }
            }
            return changed ? "true" : "NoMatch";
        }

        // --- PHOTOSHOP ---
        else if (appName.indexOf("Photoshop") >= 0) {
            if (app.documents.length === 0) return "false";
            var doc = app.activeDocument;
            var layer = doc.activeLayer;
            var installedFonts = app.fonts;
            var changedCount = 0;

            function processLayer(targetLayer) {
                if (targetLayer.typename === "LayerSet") {
                    for (var j = 0; j < targetLayer.layers.length; j++) {
                        processLayer(targetLayer.layers[j]);
                    }
                } else if (targetLayer.kind == LayerKind.TEXT) {
                    var currentStyle = null;
                    if (!allowRandomStyle) {
                        try {
                            var currentPSName = targetLayer.textItem.font;
                            for (var k = 0; k < installedFonts.length; k++) {
                                if (installedFonts[k].postScriptName === currentPSName) {
                                    currentStyle = installedFonts[k].style;
                                    break;
                                }
                            }
                        } catch (e) { }
                    }

                    var newFont = pickFontWithReset(installedFonts, currentStyle, targetCategory, targetWidth);

                    if (newFont) {
                        try {
                            targetLayer.textItem.font = newFont.postScriptName;
                            updateHistory(newFont, targetCategory, targetWidth);
                            changedCount++;
                        } catch (e) { }
                    }
                }
            }
            processLayer(layer);
            return changedCount > 0 ? "true" : "NoMatch";
        }

    } catch (err) {
        return "false";
    }
}

function getFontStats(targetCategory, targetWidth) {
    try {
        var appName = app.name;
        var fontCollection;

        if (appName.indexOf("Illustrator") >= 0) {
            fontCollection = app.textFonts;
        } else if (appName.indexOf("Photoshop") >= 0) {
            fontCollection = app.fonts;
        } else {
            return '{"total":0,"used":0}';
        }

        var seenFamilies = {};
        var totalCount = 0;

        for (var i = 0; i < fontCollection.length; i++) {
            var font = fontCollection[i];
            if (isExcludedFontHelper(font.name)) continue;

            if (targetCategory && targetCategory !== "all") {
                if (classifyFontHelper(font) !== targetCategory) continue;
            }

            if (targetWidth && targetWidth !== "all") {
                if (classifyWidthHelper(font) !== targetWidth) continue;
            }

            if (!seenFamilies[font.family]) {
                seenFamilies[font.family] = true;
                totalCount++;
            }
        }

        var key = getFilterKey(targetCategory, targetWidth);
        var usedCount = filterHistory[key] ? filterHistory[key].length : 0;

        return '{"total":' + totalCount + ',"used":' + usedCount + '}';

    } catch (err) {
        return '{"total":0,"used":0}';
    }
}