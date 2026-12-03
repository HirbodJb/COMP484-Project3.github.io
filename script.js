const testArea = document.querySelector("#test-area");
const originText = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const timerDisplay = document.querySelector(".timer");
const testStatus = document.querySelector("#test-status");

let timerInterval = null;
let startTime = 0;

function displayTime(elapsedMilliseconds) {
    // A hundredth of a second is 10 ms. The remainders keep seconds and
    // hundredths within their display ranges when the timer rolls over.
    const totalHundredths = Math.floor(elapsedMilliseconds / 10);
    const minutes = Math.floor(totalHundredths / 6000);
    const seconds = Math.floor(totalHundredths / 100) % 60;
    const hundredths = totalHundredths % 100;

    timerDisplay.textContent = [minutes, seconds, hundredths]
        .map(part => String(part).padStart(2, "0"))
        .join(":");
}

function updateTimer() {
    // Read the actual elapsed time so delayed interval callbacks do not slow the clock.
    displayTime(performance.now() - startTime);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function checkInput() {
    if (timerInterval === null && testArea.value.length > 0) {
        startTime = performance.now();
        timerInterval = setInterval(updateTimer, 10);
    }

    // Compare the full strings so capitalization, spaces, and punctuation all count.
    if (timerInterval !== null && testArea.value === originText.textContent) {
        updateTimer();
        stopTimer();
        // Preserve the completed attempt until the user chooses Start over.
        testArea.readOnly = true;
        testStatus.textContent = `Test complete. Time ${timerDisplay.textContent}.`;
    }
}

function resetTest() {
    stopTimer();
    testArea.value = "";
    testArea.readOnly = false;
    testStatus.textContent = "";
    displayTime(0);
    testArea.focus();
}

// The input event runs after the textarea value changes, including on deletion.
testArea.addEventListener("input", checkInput);
resetButton.addEventListener("click", resetTest);
