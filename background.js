const EXTENSION_ORIGIN = chrome.runtime.getURL("");
const BLOCKED_PAGE = chrome.runtime.getURL("blocked.html");

let loading = null;
const blockingTabs = new Set();

function wildcardToRegExp(pattern) {
    const escaped = pattern
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".");
    return new RegExp(escaped, "i");
}

function compile(patterns) {
    return patterns.map(pattern => ({ pattern, re: wildcardToRegExp(pattern) }));
}

// The service worker can be stopped at any time, so state is reloaded lazily per event.
function ensureLoaded() {
    if (!loading) {
        loading = chrome.storage.local
            .get(["urlKeywords", "titleKeywords", "paused"])
            .then(({ urlKeywords = [], titleKeywords = [], paused = false }) => ({
                paused,
                urlPatterns: compile(urlKeywords),
                titlePatterns: compile(titleKeywords)
            }));
    }
    return loading;
}

function safeDecode(s) {
    try {
        return decodeURIComponent(s);
    } catch {
        return s;
    }
}

function findMatch(strings, patterns) {
    for (const { pattern, re } of patterns) {
        if (strings.some(s => re.test(s))) return pattern;
    }
    return null;
}

async function checkTab(tab) {
    const { paused, urlPatterns, titlePatterns } = await ensureLoaded();
    if (paused || blockingTabs.has(tab.id)) return;

    const url = tab.url || "";
    if (!url || url.startsWith(EXTENSION_ORIGIN)) return;

    const hitUrl = findMatch([url, safeDecode(url)], urlPatterns);
    const hitTitle = hitUrl ? null : findMatch([tab.title || ""], titlePatterns);
    if (!hitUrl && !hitTitle) return;

    const params = new URLSearchParams({
        type: hitUrl ? "URL" : "Title",
        keyword: hitUrl || hitTitle,
        url: safeDecode(url)
    });

    blockingTabs.add(tab.id);
    try {
        await chrome.tabs.update(tab.id, { url: `${BLOCKED_PAGE}?${params}` });
    } catch {
        blockingTabs.delete(tab.id);
    }
}

async function checkAllTabs() {
    const tabs = await chrome.tabs.query({});
    tabs.forEach(checkTab);
}

async function updateBadge() {
    const { paused } = await ensureLoaded();
    await chrome.action.setBadgeBackgroundColor({ color: "#777" });
    await chrome.action.setBadgeText({ text: paused ? "OFF" : "" });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url?.startsWith(EXTENSION_ORIGIN)) blockingTabs.delete(tabId);
    if (changeInfo.url || changeInfo.title) checkTab(tab);
});

chrome.tabs.onRemoved.addListener(tabId => {
    blockingTabs.delete(tabId);
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    loading = null;
    if (changes.paused) updateBadge();
    checkAllTabs();
});

chrome.runtime.onInstalled.addListener(() => {
    updateBadge();
    checkAllTabs();
});

chrome.runtime.onStartup.addListener(() => {
    updateBadge();
    checkAllTabs();
});
