// Find the page elements once so the event handlers can reuse them.
// .textContent is the plain text the user needs to copy.
const testArea = document.querySelector("#test-area");
const originText = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const timerDisplay = document.querySelector(".timer");
const testStatus = document.querySelector("#test-status");

let timerInterval = null; // Stores the interval ID while the clock is running.
let startTime = 0; // Holds the browser's timestamp at the first input.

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
    // Start on the first nonempty input. Checking the interval ID prevents
    // each subsequent keystroke from restarting the clock or adding another interval.
    if (timerInterval === null && testArea.value.length > 0) {
        startTime = performance.now();
        // Ask the browser to refresh the display about every 10 ms (one hundredth).
        timerInterval = setInterval(updateTimer, 10);
    }

    // Finish a running attempt only when the typed text exactly matches the sample.
    // Strict equality checks the whole string, including case, spaces, and punctuation.
    if (timerInterval !== null && testArea.value === originText.textContent) {
        // Capture the time at this input event, which may fall between interval updates.
        updateTimer();
        stopTimer();

        // Keep the final text visible. The read-only field prevents further edits
        // until Start over, and the status message displays the final time.
        testArea.readOnly = true;
        testStatus.textContent = `Test complete. Time ${timerDisplay.textContent}.`;
    }
}

function resetTest() {
    // Stop scheduled updates first so they cannot overwrite the reset display.
    stopTimer();

    // Clear the previous attempt, allow editing again, and remove the result message.
    testArea.value = "";
    testArea.readOnly = false;
    testStatus.textContent = "";
    displayTime(0);

    // Put the cursor back in the textarea so the user can start typing right away.
    testArea.focus();
}

// Listen for edits rather than individual key presses. By the time input happens,
// the textarea contains the new value, whether the user typed, deleted, or pasted.
testArea.addEventListener("input", checkInput);

// Run the reset function when the Start over button is activated.
resetButton.addEventListener("click", resetTest);
