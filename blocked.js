const params = new URLSearchParams(location.search);

document.getElementById("type").textContent = params.get("type") === "Title" ? "タイトル" : "URL";
document.getElementById("keyword").textContent = params.get("keyword") || "";
document.getElementById("url").textContent = params.get("url") || "";

document.getElementById("close").addEventListener("click", async () => {
    const tab = await chrome.tabs.getCurrent();
    chrome.tabs.remove(tab.id);
});
