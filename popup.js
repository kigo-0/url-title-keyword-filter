const pausedCheckbox = document.getElementById("paused");
const addSiteButton = document.getElementById("addSite");
const statusEl = document.getElementById("status");
const pauseCountEl = document.getElementById("pauseCount");

let hostname = null;

async function init() {
    const { paused = false, pauseCount = 0 } = await chrome.storage.local.get(["paused", "pauseCount"]);
    pausedCheckbox.checked = paused;
    showPauseCount(pauseCount);

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
        const url = new URL(tab?.url || "");
        if (url.protocol === "http:" || url.protocol === "https:") hostname = url.hostname;
    } catch {}
    addSiteButton.disabled = !hostname;
}

// Keep in sync with options.js.
const DEFAULT_PAUSE_WARNING_COUNT = 1;

const pauseWarningEl = document.getElementById("pauseWarning");
const pauseWarningTextEl = document.getElementById("pauseWarningText");
const pauseCancelButton = document.getElementById("pauseCancel");

let warningStep = 0;
let warningTotal = 0;
let pickWarning = null;

function showWarning() {
    pauseWarningTextEl.textContent = `${pickWarning()}（${warningStep}/${warningTotal}）`;
    pauseWarningEl.hidden = false;
    pauseCancelButton.focus();
}

function endWarning() {
    pauseWarningEl.hidden = true;
    pausedCheckbox.disabled = false;
}

function showPauseCount(count) {
    pauseCountEl.textContent = `これまでの一時停止: ${count} 回`;
}

async function pause() {
    pausedCheckbox.checked = true;
    const { pauseCount = 0 } = await chrome.storage.local.get("pauseCount");
    await chrome.storage.local.set({ paused: true, pauseCount: pauseCount + 1 });
    showPauseCount(pauseCount + 1);
}

pausedCheckbox.addEventListener("change", async () => {
    if (!pausedCheckbox.checked) {
        chrome.storage.local.set({ paused: false });
        return;
    }

    // Stay unpaused until every warning has been confirmed.
    pausedCheckbox.checked = false;
    const { pauseWarningCount = DEFAULT_PAUSE_WARNING_COUNT, pauseCount = 0 } =
        await chrome.storage.local.get(["pauseWarningCount", "pauseCount"]);
    if (pauseWarningCount <= 0) {
        pause();
        return;
    }

    pausedCheckbox.disabled = true;
    pickWarning = createPauseWarningPicker({ nextPauseCount: pauseCount + 1 });
    warningTotal = pauseWarningCount;
    warningStep = 1;
    showWarning();
});

document.getElementById("pauseConfirm").addEventListener("click", () => {
    if (warningStep < warningTotal) {
        warningStep++;
        showWarning();
        return;
    }
    endWarning();
    pause();
});

pauseCancelButton.addEventListener("click", endWarning);

addSiteButton.addEventListener("click", async () => {
    const { urlKeywords = [] } = await chrome.storage.local.get("urlKeywords");
    if (urlKeywords.includes(hostname)) {
        statusEl.textContent = `${hostname} は登録済みです`;
        return;
    }
    await chrome.storage.local.set({ urlKeywords: [...urlKeywords, hostname] });
    statusEl.textContent = `${hostname} を追加しました`;
});

document.getElementById("openOptions").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
});

init();
