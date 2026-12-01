const pausedCheckbox = document.getElementById("paused");
const addSiteButton = document.getElementById("addSite");
const statusEl = document.getElementById("status");

let hostname = null;

async function init() {
    const { paused = false } = await chrome.storage.local.get("paused");
    pausedCheckbox.checked = paused;

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
        const url = new URL(tab?.url || "");
        if (url.protocol === "http:" || url.protocol === "https:") hostname = url.hostname;
    } catch {}
    addSiteButton.disabled = !hostname;
}

pausedCheckbox.addEventListener("change", () => {
    chrome.storage.local.set({ paused: pausedCheckbox.checked });
});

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
