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

function downloadText(filename, text) {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

function readFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
    });
}

function setupExportImport(textarea, exportButtonId, importButtonId, importFileId, filename) {
    document.getElementById(exportButtonId).addEventListener("click", () => {
        downloadText(filename, textarea.value);
    });

    const fileInput = document.getElementById(importFileId);
    document.getElementById(importButtonId).addEventListener("click", () => {
        fileInput.click();
    });
    fileInput.addEventListener("change", async () => {
        const file = fileInput.files[0];
        if (!file) return;
        textarea.value = toLines(await readFile(file)).join("\n");
        fileInput.value = "";
        setDirty(true);
    });
}

setupExportImport(urlTextarea, "exportUrl", "importUrl", "importUrlFile", "url_keywords.txt");
setupExportImport(titleTextarea, "exportTitle", "importTitle", "importTitleFile", "title_keywords.txt");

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
