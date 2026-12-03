// Find the page elements once so the event handlers can reuse them.
// .textContent is the plain text the user needs to copy.
const testArea = document.querySelector("#test-area");
const testWrapper = document.querySelector(".test-wrapper");
const originText = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const timerDisplay = document.querySelector(".timer");
const wpmDisplay = document.querySelector("#wpm");
const errorDisplay = document.querySelector("#error-count");
const testStatus = document.querySelector("#test-status");
const scoresList = document.querySelector("#fastest-scores");
const scoresEmpty = document.querySelector("#scores-empty");

// Use a project-specific key because sites on the same origin share localStorage.
const scoresStorageKey = "comp484-project3.fastestScores";
const maxFastestScores = 3;

// Keep the sentences close in length so each attempt takes similar effort.
const practiceSentences = [
    "A silver bike leaned against the old brick wall.",
    "Our neighbor grows fresh herbs beside her gate.",
    "The quiet train crossed a bridge before sunrise.",
    "Bright kites floated above the grass after lunch.",
    "We shared warm bread at the small corner cafe.",
    "A curious fox stepped softly across the trail.",
    "Rain tapped on the roof while we read our books.",
    "The blue truck turned slowly onto a gravel road.",
    "Maya packed a light jacket for the evening walk.",
    "A yellow bus stopped near the park this morning.",
    "Small waves rolled past the boats in the harbor.",
    "The baker set a tray of rolls by the front door.",
    "We found a shady bench beside the tennis courts.",
    "Dry leaves gathered along the edge of the path.",
    "The garden gate swung open in the morning wind.",
    "Workers painted the fence a soft shade of blue.",
    "A black cat watched the birds from the window.",
    "We walked home as the streetlights flickered on.",
    "The coach rolled a cart of balls onto the court.",
    "A paper lantern hung above the picnic table."
];

let timerInterval = null; // Stores the interval ID while the clock is running.
let startTime = 0; // Holds the browser's timestamp at the first input.
let errorCount = 0; // Accumulates mistakes until Start over.
let previousText = ""; // Holds the textarea value before the current edit.
let fastestScores = loadFastestScores();

function choosePracticeSentence() {
    // Build a temporary list that excludes the sentence already on screen.
    // On page load, the placeholder is outside the library, so all 20 are eligible.
    const choices = practiceSentences.filter(sentence => sentence !== originText.textContent);

    // Math.random() returns a number from 0 up to (but below) 1. Scale it by the
    // number of choices and round down to get an index from 0 to choices.length - 1.
    const randomIndex = Math.floor(Math.random() * choices.length);

    // Replace the sample paragraph with plain text. checkInput reads this same
    // paragraph on each edit, so it automatically checks against the new sentence.
    originText.textContent = choices[randomIndex];
}

// Format the clock and the saved scores the same way (MM:SS:HH).
function formatTime(elapsedMilliseconds) {
    // One hundredth of a second is 10 ms. Round down to count only full hundredths.
    const totalHundredths = Math.floor(elapsedMilliseconds / 10);

    // A minute contains 6,000 hundredths (60 seconds times 100).
    const minutes = Math.floor(totalHundredths / 6000);

    // Convert to whole seconds, then use % 60 to keep the seconds left after full minutes.
    const seconds = Math.floor(totalHundredths / 100) % 60;

    // % 100 keeps the hundredths left after full seconds.
    const hundredths = totalHundredths % 100;

    // Convert each number to text and add a leading zero when needed.
    // Then join the parts with colons. For example, [1, 2, 5] becomes 01:02:05.
    return [minutes, seconds, hundredths]
        .map(part => String(part).padStart(2, "0"))
        .join(":");
}

function updateTimer() {
    // performance.now() returns a timestamp in milliseconds. Subtract the start
    // timestamp to get the actual elapsed time.
    const elapsedMilliseconds = performance.now() - startTime;
    timerDisplay.textContent = formatTime(elapsedMilliseconds);
    updateWpm(elapsedMilliseconds);
}

function updateWpm(elapsedMilliseconds) {
    if (elapsedMilliseconds === 0) {
        wpmDisplay.textContent = "0";
        return;
    }

    // The formula treats five characters as one word and uses elapsed minutes.
    // Use the latest committed textarea value and round the result for display.
    const words = previousText.length / 5;
    const elapsedMinutes = elapsedMilliseconds / 60000;
    wpmDisplay.textContent = String(Math.round(words / elapsedMinutes));
}

function getInsertedRange(event, typedText) {
    // For ordinary typing, the input event identifies the inserted text. The
    // caret is just after it, so subtract its length to find where the edit began.
    const caret = testArea.selectionEnd;
    if (event.data && typedText.slice(caret - event.data.length, caret) === event.data) {
        return [caret - event.data.length, caret];
    }

    // Some browser edits may omit event.data. Compare the text after the caret
    // from the end first, so matching letters there stay outside the changed range.
    let previousEnd = previousText.length;
    let end = typedText.length;
    while (previousEnd > 0 && end > caret && previousText[previousEnd - 1] === typedText[end - 1]) {
        previousEnd--;
        end--;
    }

    // Skip the unchanged text at the beginning. The remaining characters in the
    // new value are the ones to check against the sample at their new positions.
    let start = 0;
    while (start < previousEnd && start < end && previousText[start] === typedText[start]) {
        start++;
    }
    return [start, end];
}

function updateErrors(event, typedText, sampleText) {
    // Check only the characters entered during this edit. Deleting, undoing,
    // or redoing an edit does not create a new mistake or erase an earlier one.
    const inputType = event.inputType ?? "";
    if (!inputType.startsWith("delete") && inputType !== "historyUndo" && inputType !== "historyRedo") {
        const [start, end] = getInsertedRange(event, typedText);
        for (let index = start; index < end; index++) {
            // A character past the end of the sample also counts as a mismatch.
            if (typedText[index] !== sampleText[index]) {
                errorCount++;
            }
        }
    }
    previousText = typedText;
    errorDisplay.textContent = String(errorCount);
}

function stopTimer() {
    // Cancel future updates using the ID returned by setInterval. Setting the
    // ID back to null tells checkInput that a later attempt can start a timer.
    clearInterval(timerInterval);
    timerInterval = null;
}

function getTopScores(scores) {
    // Keep valid elapsed times. The numeric comparison puts shorter times first,
    // then slice takes up to three scores from the beginning of the sorted list.
    return scores.filter(time => Number.isFinite(time) && time >= 0)
        .sort((firstTime, secondTime) => firstTime - secondTime)
        .slice(0, maxFastestScores);
}

function loadFastestScores() {
    try {
        // localStorage stores strings. Parse the saved JSON to get the array back.
        const savedScores = localStorage.getItem(scoresStorageKey);
        const scores = JSON.parse(savedScores ?? "[]");
        if (Array.isArray(scores)) {
            return getTopScores(scores);
        }
    } catch {
        // The typing test can still run if storage is blocked or the JSON is damaged.
    }
    return [];
}

function renderFastestScores() {
    // Rebuild the ordered list from the current scores. The list supplies the rank,
    // while formatTime turns the stored milliseconds into a readable time.
    scoresList.replaceChildren();
    for (const elapsedMilliseconds of fastestScores) {
        const score = document.createElement("li");
        score.textContent = formatTime(elapsedMilliseconds);
        scoresList.append(score);
    }
    scoresList.hidden = fastestScores.length === 0;
    scoresEmpty.hidden = fastestScores.length > 0;
}

function recordScore(elapsedMilliseconds) {
    // Rank the new time alongside the previous bests before saving the top three.
    fastestScores = getTopScores([...fastestScores, elapsedMilliseconds]);
    try {
        localStorage.setItem(scoresStorageKey, JSON.stringify(fastestScores));
    } catch {
        // Keep showing scores for this page session if the browser blocks saving.
    }
    renderFastestScores();
}

function blockTextTransfer(event) {
    // Cancel the browser's default insertion before it can change the textarea
    // or trigger the input handler that starts the clock and checks the answer.
    event.preventDefault();
    if (!testArea.readOnly) {
        testStatus.textContent = "Type the sample directly. Pasting and dropping text are disabled.";
    }
}

function checkInput(event) {
    // Wait for an input method to commit its text before counting its characters.
    if (event.isComposing) {
        return;
    }

    const typedText = testArea.value;
    const sampleText = originText.textContent;
    const inputTime = performance.now();

    // Clear the paste or drop notice when the user resumes editing.
    testStatus.textContent = "";

    // Start on the first nonempty input. Checking the interval ID prevents
    // each subsequent keystroke from restarting the clock or adding another interval.
    if (timerInterval === null && typedText.length > 0) {
        startTime = inputTime;
        // Ask the browser to refresh the display about every 10 ms (one hundredth).
        timerInterval = setInterval(updateTimer, 10);
    }

    updateErrors(event, typedText, sampleText);
    const elapsedMilliseconds = timerInterval === null ? 0 : inputTime - startTime;
    updateWpm(elapsedMilliseconds);

    // Finish a running attempt only when the typed text exactly matches the sample.
    // Strict equality checks the whole string, including case, spaces, and punctuation.
    if (timerInterval !== null && typedText === sampleText) {
        // Capture the time once so the clock and the saved score use the same result.
        timerDisplay.textContent = formatTime(elapsedMilliseconds);
        stopTimer();

        // Keep the final text visible. The read-only field prevents further edits
        // until Start over, and the status message displays the final time.
        testArea.readOnly = true;
        testStatus.textContent = `Test complete. Time ${timerDisplay.textContent}.`;
        recordScore(elapsedMilliseconds);

        // An exact match also passes the prefix check below. Return here so the
        // green completion border takes priority over the blue partial-match border.
        testWrapper.dataset.feedback = "complete";
        return;
    }

    // An empty field gets the default gray border, even if the clock is still running.
    if (typedText.length === 0) {
        testWrapper.removeAttribute("data-feedback");
        return;
    }

    // startsWith checks the typed text against the beginning of the sample.
    // Assigning dataset.feedback updates the data-feedback attribute used by CSS.
    testWrapper.dataset.feedback = sampleText.startsWith(typedText) ? "matching" : "typo";
}

function resetTest() {
    // Stop scheduled updates first so they cannot overwrite the reset display.
    stopTimer();

    // Clear the previous attempt, allow editing again, and remove the result message.
    testArea.value = "";
    testArea.readOnly = false;
    testStatus.textContent = "";
    timerDisplay.textContent = formatTime(0);

    // Clear the running totals and the text snapshot before the next attempt.
    errorCount = 0;
    previousText = "";
    errorDisplay.textContent = "0";
    updateWpm(0);

    // Clearing the field in code does not invoke an input event. Remove the feedback
    // attribute here so Start over immediately restores the default gray border.
    testWrapper.removeAttribute("data-feedback");

    // Choose the next sample after clearing the previous attempt.
    choosePracticeSentence();

    // Put the cursor back in the textarea so the user can start typing right away.
    testArea.focus();
}

// Listen for edits rather than individual key presses. By the time input happens,
// the textarea contains the new value, including after a deletion.
testArea.addEventListener("input", checkInput);

// Block both ways of transferring copied text into the test field.
testArea.addEventListener("paste", blockTextTransfer);
testArea.addEventListener("drop", blockTextTransfer);

// Run the reset function when the Start over button is activated.
resetButton.addEventListener("click", resetTest);

// Show a random sentence before the first attempt, without starting the clock.
choosePracticeSentence();

// Display the scores loaded from localStorage, including after a refresh.
renderFastestScores();
