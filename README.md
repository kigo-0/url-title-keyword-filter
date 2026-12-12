# URL & Title Keyword Filter

A browser extension that detects prohibited keywords in both the URL and page title, and automatically closes the tab when a match is found.

## Features
- Scans the URL and page title for blocked keywords (`*` and `?` wildcards supported)
- Replaces the tab with a block page when a keyword is detected
- Toolbar button to pause filtering, add the current site to the URL list, or open the Options page
- Warning before pausing, shown as many times as you set on the Options page (0 = no warning; default 1)
- Counts how many times filtering has been paused (shown in the popup and on the Options page, where it can be reset)

## How It Works
1. Keyword lists (URL keywords and title keywords) are stored in `chrome.storage.local`, managed through the extension's **Options** page.
2. The background service worker watches every tab's URL and title (including in-page navigation on single-page apps) and checks:
   - The URL (both as-is and percent-decoded, so non-ASCII keywords work) against the stored URL keywords
   - The page title against the stored title keywords
3. If any keyword matches, the tab is replaced with a block page showing the matched keyword, with a button to close the tab.
4. Keyword lists can be edited anytime from the Options page (toolbar button → 設定を開く) and take effect immediately; already-open tabs are re-checked on save.

## Installation
1. Download or clone this repository.
2. Open **chrome://extensions/**
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select this project folder.
6. Open the extension's **Options** page and enter your URL/title keywords.

## Moving Your Settings to a New Environment
Use the **Export** / **Import** buttons on the Options page:
1. On the old environment, click **Export** to download `keyword-filter-settings-YYYYMMDD-HHMMSS.json` (both the URL and title lists in one file).
2. On the new environment, open the Options page, click **Import**, and select the downloaded file. Both lists are replaced with the file's contents.
3. Click **Save** to apply.