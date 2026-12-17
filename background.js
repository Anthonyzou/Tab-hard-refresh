const WAIT_BEFORE_RETURNING_MS = 2000;
const LOG_PREFIX = "[Discard & Refresh]";
const CONTEXT_MENU_ID = "discard-and-refresh";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function activateTab(tabId) {
  const updatedTab = await chrome.tabs.update(tabId, { active: true });
  // Programmatically activating a discarded tab can leave it unloaded in some
  // Chromium versions; reload it if it is still marked discarded.
  if (updatedTab?.discarded && updatedTab.id !== undefined) {
    await chrome.tabs.reload(updatedTab.id);
  }
  return updatedTab;
}

async function discardAndRefresh(tab) {
  if (tab.id === undefined) return;

  const originalTabId = tab.id;
  let tabIdToRestore = originalTabId;
  let temporaryTabId;

  // Discarding a tab can replace it and give it a new ID. Track that ID so we
  // can switch back to the right tab.
  const onReplaced = (addedTabId, removedTabId) => {
    if (removedTabId === originalTabId) {
      console.log(LOG_PREFIX, "Tab replaced:", removedTabId, "->", addedTabId);
      tabIdToRestore = addedTabId;
    }
  };
  chrome.tabs.onReplaced.addListener(onReplaced);

  try {
    // Open a temporary tab and switch to it. Chrome can't discard the active
    // tab, so we need to switch away first.
    const temporaryTab = await chrome.tabs.create({
      windowId: tab.windowId,
      active: true,
    });
    temporaryTabId = temporaryTab.id;
    console.log(LOG_PREFIX, "Opened temporary tab:", temporaryTabId);

    try {
      // Unload the original tab while it's in the background. The returned tab
      // may have a new ID after the discard.
      const discardedTab = await chrome.tabs.discard(originalTabId);
      console.log(LOG_PREFIX, "Discarded tab:", discardedTab?.id, "discarded=", discardedTab?.discarded);
      if (discardedTab?.id !== undefined && discardedTab.id !== originalTabId) {
        tabIdToRestore = discardedTab.id;
      }
    } catch (error) {
      // e.g. chrome:// pages and the Chrome Web Store can't be discarded.
      console.error(LOG_PREFIX, "Couldn't discard this tab:", error);
    }

    console.log(LOG_PREFIX, `Waiting ${WAIT_BEFORE_RETURNING_MS}ms before returning to`, tabIdToRestore);
    await wait(WAIT_BEFORE_RETURNING_MS);

    // Activating a discarded tab reloads it with a fresh memory footprint.
    try {
      const restored = await activateTab(tabIdToRestore);
      console.log(LOG_PREFIX, "Switched back to tab:", restored?.id);
    } catch (error) {
      console.warn(LOG_PREFIX, "Direct restore failed, trying by index:", error);
      // Last resort: find the tab that now occupies the original position.
      const currentTabs = await chrome.tabs.query({ windowId: tab.windowId });
      const replacement = currentTabs.find(
        (currentTab) => currentTab.index === tab.index
      );

      if (replacement?.id === undefined) throw error;
      const restored = await activateTab(replacement.id);
      console.log(LOG_PREFIX, "Switched back by index to tab:", restored?.id);
    }
  } catch (error) {
    console.error(LOG_PREFIX, "Couldn't discard/refresh this tab:", error);
  } finally {
    chrome.tabs.onReplaced.removeListener(onReplaced);

    // Always clean up the temporary tab, even if something failed.
    if (temporaryTabId !== undefined) {
      try {
        await chrome.tabs.remove(temporaryTabId);
        console.log(LOG_PREFIX, "Closed temporary tab:", temporaryTabId);
      } catch (error) {
        console.warn(LOG_PREFIX, "Couldn't close temporary tab:", error);
      }
    }
  }
}

// Toolbar button.
chrome.action.onClicked.addListener(discardAndRefresh);

// Right-click menu on the page and on the toolbar icon.
chrome.runtime.onInstalled.addListener(async () => {
  // Remove old items first so reloading/updating can't create duplicates.
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: "Discard & refresh this tab",
    contexts: ["page", "action"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID) return;

  if (tab) {
    await discardAndRefresh(tab);
    return;
  }

  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (activeTab) await discardAndRefresh(activeTab);
});