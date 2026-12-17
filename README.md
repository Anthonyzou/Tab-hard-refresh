# Discard & Refresh

A tiny Chrome extension that frees memory on the current tab.

Click the toolbar button and it will:

1. Switch to a random other tab in the same window (Chrome won't discard the active tab).
2. `chrome.tabs.discard()` the tab you were on, unloading it from memory.
3. Wait 2 seconds.
4. Switch back to the original tab, which reloads it with a fresh memory footprint.

If there are no other tabs in the window, it does nothing. You can adjust the
delay with `WAIT_BEFORE_RETURNING_MS` in `background.js`.

## Install

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Pin the extension and click its icon on any normal web page.

Note: Chrome internal pages (`chrome://...`) and the Chrome Web Store can't be
discarded by extensions.