// Find the page elements once so the event handlers can reuse them.
// .textContent is the plain text the user needs to copy.
const testArea = document.querySelector("#test-area");
const testWrapper = document.querySelector(".test-wrapper");
const originText = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const timerDisplay = document.querySelector(".timer");
const testStatus = document.querySelector("#test-status");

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

// Convert an elapsed duration in milliseconds to MM:SS:HH on the page.
function displayTime(elapsedMilliseconds) {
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
    timerDisplay.textContent = [minutes, seconds, hundredths]
        .map(part => String(part).padStart(2, "0"))
        .join(":");
}

function updateTimer() {
    // performance.now() returns a timestamp in milliseconds. Subtract the start
    // timestamp to get the actual elapsed time.
    displayTime(performance.now() - startTime);
}

function stopTimer() {
    // Cancel future updates using the ID returned by setInterval. Setting the
    // ID back to null tells checkInput that a later attempt can start a timer.
    clearInterval(timerInterval);
    timerInterval = null;
}

function checkInput() {
    const typedText = testArea.value;
    const sampleText = originText.textContent;

    // Start on the first nonempty input. Checking the interval ID prevents
    // each subsequent keystroke from restarting the clock or adding another interval.
    if (timerInterval === null && typedText.length > 0) {
        startTime = performance.now();
        // Ask the browser to refresh the display about every 10 ms (one hundredth).
        timerInterval = setInterval(updateTimer, 10);
    }

    // Finish a running attempt only when the typed text exactly matches the sample.
    // Strict equality checks the whole string, including case, spaces, and punctuation.
    if (timerInterval !== null && typedText === sampleText) {
        // Capture the time at this input event, which may fall between interval updates.
        updateTimer();
        stopTimer();

        // Keep the final text visible. The read-only field prevents further edits
        // until Start over, and the status message displays the final time.
        testArea.readOnly = true;
        testStatus.textContent = `Test complete. Time ${timerDisplay.textContent}.`;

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
    displayTime(0);

    // Clearing the field in code does not invoke an input event. Remove the feedback
    // attribute here so Start over immediately restores the default gray border.
    testWrapper.removeAttribute("data-feedback");

    // Choose the next sample after clearing the previous attempt.
    choosePracticeSentence();

    // Put the cursor back in the textarea so the user can start typing right away.
    testArea.focus();
}

// Listen for edits rather than individual key presses. By the time input happens,
// the textarea contains the new value, whether the user typed, deleted, or pasted.
testArea.addEventListener("input", checkInput);

// Run the reset function when the Start over button is activated.
resetButton.addEventListener("click", resetTest);

// Show a random sentence before the first attempt, without starting the clock.
choosePracticeSentence();
