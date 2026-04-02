const WORKER_URL_PREFIX = "https://app.dataannotation.tech/workers";
const PAYMENTS_URL =
  "https://app.dataannotation.tech/api_internal/payments/recent_work_logs_and_timed_work_entries";

function isWorkerUrl(url) {
  return typeof url === "string" && url.startsWith(WORKER_URL_PREFIX);
}

function isToday(timestamp) {
  const entryDate = new Date(timestamp);
  const now = new Date();

  return (
    entryDate.getFullYear() === now.getFullYear() &&
    entryDate.getMonth() === now.getMonth() &&
    entryDate.getDate() === now.getDate()
  );
}

function sumAmountsInCents(entries) {
  if (!Array.isArray(entries)) {
    return 0;
  }

  return entries.reduce((total, entry) => {
    if (!entry || !isToday(entry.createdAt)) {
      return total;
    }

    return total + (Number(entry.amountInCents) || 0);
  }, 0);
}

function formatUsd(amountInCents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amountInCents / 100);
}

function isMissingReceiverError(error) {
  return (
    error instanceof Error &&
    error.message.includes("Could not establish connection. Receiving end does not exist.")
  );
}

async function fetchTodayEarnings() {
  const response = await fetch(PAYMENTS_URL, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  const data = await response.json();
  const totalInCents =
    sumAmountsInCents(data.workLogs) + sumAmountsInCents(data.timedWorkEntries);

  return {
    totalInCents,
  };
}

async function showTodayEarningsForTab(tabId, url) {
  if (!isWorkerUrl(url)) {
    return;
  }

  try {
    const { totalInCents } = await fetchTodayEarnings();
    const message = {
      type: "daily-total-update",
      total: formatUsd(totalInCents),
    };

    try {
      await chrome.tabs.sendMessage(tabId, message);
    } catch (error) {
      if (!isMissingReceiverError(error)) {
        throw error;
      }

      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content.js"],
      });

      await chrome.tabs.sendMessage(tabId, message);
    }
  } catch (error) {
    console.error(
      `[Daily Data Annotation Goal] Failed to update today's earnings for tab ${tabId}:`,
      error
    );
  }
}

function handleTab(tabId, changeInfo, tab) {
  const nextUrl = changeInfo?.url || tab?.url;
  void showTodayEarningsForTab(tabId, nextUrl);
}

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId);
  void showTodayEarningsForTab(tabId, tab.url);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" && !changeInfo.url) {
    return;
  }

  handleTab(tabId, changeInfo, tab);
});

chrome.runtime.onStartup.addListener(async () => {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (activeTab) {
    void showTodayEarningsForTab(activeTab.id, activeTab.url);
  }
});

chrome.runtime.onInstalled.addListener(async () => {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (activeTab) {
    void showTodayEarningsForTab(activeTab.id, activeTab.url);
  }
});
