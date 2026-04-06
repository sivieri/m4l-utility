// Teleprompter Logic for Ableton Locators (Time-Signature Safe)
inlets = 1; 
outlets = 4; // 0: Current Bar, 1: Current Locator, 2: Bars to Next, 3: Next Locator

var locators = [];

function refresh() {
    locators = [];
    var setApi = new LiveAPI("live_set");
    var sigNum = setApi.get("signature_numerator")[0]; // Keeping for fallback
    var cues = setApi.get("cue_points");

    if (cues) {
        for (var i = 1; i < cues.length; i += 2) {
            var cueId = cues[i];
            var cueApi = new LiveAPI("id " + cueId);
            var rawName = cueApi.get("name")[0];
            
            var name = rawName;
            var bar = 1;

            // Regex magic: Look for a number enclosed in brackets, e.g., [17]
            var bracketMatch = rawName.match(/\[(\d+)\]/);

            if (bracketMatch) {
                // We found a bracketed number! Use it as the exact bar.
                bar = parseInt(bracketMatch[1], 10);
                
                // Clean up the name for the UI by removing the bracketed number and trailing spaces
                name = rawName.replace(/\s*\[\d+\]/, "").trim();
            } else {
                // FALLBACK: If you forgot to add brackets, try the old math (which might be wrong!)
                var rawTime = cueApi.get("time")[0]; 
                var time = Math.round(rawTime); 
                bar = Math.floor(time / sigNum) + 1; 
            }

            locators.push({
                name: name,
                bar: bar
            });
        }
        
        // Guarantee locators are sorted by bar order numerically
        locators.sort(function(a, b) {
            return a.bar - b.bar;
        });
    }
}

function msg_int(currentBar) {
    if (locators.length === 0) {
        refresh();
    }

    var currentLoc = "None";
    var nextLoc = "None";
    var barsToNext = 0;

    for (var i = 0; i < locators.length; i++) {
        if (currentBar >= locators[i].bar) {
            currentLoc = locators[i].name;
        } else {
            nextLoc = locators[i].name;
            barsToNext = locators[i].bar - currentBar;
            break; 
        }
    }

    outlet(3, nextLoc);
    outlet(2, barsToNext);
    outlet(1, currentLoc);
    outlet(0, currentBar);
}