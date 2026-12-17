# Discard & Refresh

A tiny Chrome extension that frees memory on the current tab.

Click the toolbar button, press **Alt+Shift+R** (**Option+Shift+R** on macOS),
or right-click a page and choose **Discard & refresh this tab**. It will:

1. Open a temporary new tab in the same window (Chrome won't discard the active tab).
2. `chrome.tabs.discard()` the tab you were on, unloading it from memory.
3. Wait 2 seconds.
4. Switch back to the original tab, which reloads it with a fresh memory footprint.
5. Close the temporary tab.

You can adjust the delay with `WAIT_BEFORE_RETURNING_MS` in `background.js`.
If the shortcut conflicts with another extension, change it at
`chrome://extensions/shortcuts`.

## Install

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Pin the extension and click its icon on any normal web page.

Note: Chrome internal pages (`chrome://...`) and the Chrome Web Store can't be
discarded by extensions.