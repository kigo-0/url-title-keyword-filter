const urlTextarea = document.getElementById("urlKeywords");
const titleTextarea = document.getElementById("titleKeywords");
const urlCountEl = document.getElementById("urlCount");
const titleCountEl = document.getElementById("titleCount");
const statusEl = document.getElementById("status");
const saveButton = document.getElementById("save");

let dirty = false;

function toLines(text) {
    return text
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(s => s.length > 0);
}

function updateCounts() {
    urlCountEl.textContent = `${toLines(urlTextarea.value).length} 件`;
    titleCountEl.textContent = `${toLines(titleTextarea.value).length} 件`;
}

function setDirty(value) {
    dirty = value;
    updateCounts();
    statusEl.classList.toggle("dirty", dirty);
    statusEl.textContent = dirty ? "未保存の変更があります" : "";
}

function isDangerous(pattern) {
    return pattern.length <= 1 || /^[*?]+$/.test(pattern);
}

async function load() {
    const { urlKeywords = [], titleKeywords = [] } =
        await chrome.storage.local.get(["urlKeywords", "titleKeywords"]);
    urlTextarea.value = urlKeywords.join("\n");
    titleTextarea.value = titleKeywords.join("\n");
    updateCounts();
}

async function save() {
    const urlKeywords = toLines(urlTextarea.value);
    const titleKeywords = toLines(titleTextarea.value);

    const dangerous = [...urlKeywords, ...titleKeywords].filter(isDangerous);
    if (dangerous.length && !confirm(
        `次のパターンはほぼすべてのページに一致し、多くのタブがブロックされる可能性があります。\n\n` +
        dangerous.join("\n") +
        `\n\nこのまま保存しますか？`
    )) return;

    await chrome.storage.local.set({ urlKeywords, titleKeywords });
    setDirty(false);
    statusEl.textContent = "保存しました";
    setTimeout(() => { if (!dirty) statusEl.textContent = ""; }, 2000);
}

const EXPORT_VERSION = 1;

// e.g. keyword-filter-settings-20261202-002114.json (local time)
function exportFilename(date) {
    const pad = n => String(n).padStart(2, "0");
    const ymd = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
    const hms = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
    return `keyword-filter-settings-${ymd}-${hms}.json`;
}

function exportSettings() {
    const now = new Date();
    const data = {
        version: EXPORT_VERSION,
        exportedAt: now.toISOString(),
        urlKeywords: toLines(urlTextarea.value),
        titleKeywords: toLines(titleTextarea.value)
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFilename(now);
    a.click();
    URL.revokeObjectURL(url);
}

function isStringArray(value) {
    return Array.isArray(value) && value.every(s => typeof s === "string");
}

// Returns { urlKeywords, titleKeywords } or throws with a user-facing message.
function parseSettings(text) {
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error("JSON として読み込めませんでした。");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("設定ファイルの形式が正しくありません。");
    }
    if (typeof data.version === "number" && data.version > EXPORT_VERSION) {
        throw new Error("このバージョンの拡張機能では読み込めない新しい形式のファイルです。");
    }
    const { urlKeywords, titleKeywords } = data;
    if (!isStringArray(urlKeywords) || !isStringArray(titleKeywords)) {
        throw new Error("設定ファイルの形式が正しくありません。");
    }
    return {
        urlKeywords: toLines(urlKeywords.join("\n")),
        titleKeywords: toLines(titleKeywords.join("\n"))
    };
}

const importFileInput = document.getElementById("importFile");

document.getElementById("export").addEventListener("click", exportSettings);

document.getElementById("import").addEventListener("click", () => {
    importFileInput.click();
});

importFileInput.addEventListener("change", async () => {
    const file = importFileInput.files[0];
    importFileInput.value = "";
    if (!file) return;

    let settings;
    try {
        settings = parseSettings(await file.text());
    } catch (e) {
        alert(`インポートできませんでした。\n\n${e.message}`);
        return;
    }

    urlTextarea.value = settings.urlKeywords.join("\n");
    titleTextarea.value = settings.titleKeywords.join("\n");
    setDirty(true);
    statusEl.textContent = "インポートしました。保存すると反映されます";
});

urlTextarea.addEventListener("input", () => setDirty(true));
titleTextarea.addEventListener("input", () => setDirty(true));

saveButton.addEventListener("click", save);

document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        save();
    }
});

window.addEventListener("beforeunload", e => {
    if (dirty) e.preventDefault();
});

// Reflect changes made elsewhere (e.g. the popup's "add this site") unless there are unsaved edits.
chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && !dirty && (changes.urlKeywords || changes.titleKeywords)) load();
});

load();
