chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") {
    return;
  }

  if (message.type === "OPEN_TAB") {
    if (typeof message.url !== "string" || !message.url.startsWith("https://lichess.org/")) {
      sendResponse({ ok: false, error: "Invalid Lichess URL" });
      return;
    }

    try {
      chrome.tabs.create({ url: message.url });
      sendResponse({ ok: true });
    } catch (err) {
      console.error("Continue Chess - Failed to open tab:", err);
      sendResponse({ ok: false, error: err.message });
    }
    return;
  }

  if (message.type === "ANALYSE_ON_LICHESS") {
    if (typeof message.pgn !== "string" || !message.pgn.trim()) {
      sendResponse({ ok: false, error: "Empty PGN" });
      return;
    }

    importToLichess(message.pgn)
      .then((url) => {
        const cleanUrl = url.replace(/\/+$/, "");
        const finalUrl =
          message.color === "black" && !cleanUrl.endsWith("/black")
            ? `${cleanUrl}/black`
            : cleanUrl;
        chrome.tabs.create({ url: finalUrl });
        sendResponse({ ok: true });
      })
      .catch((err) => {
        console.error("Continue Chess - Lichess import failed:", err);
        sendResponse({ ok: false, error: err.message });
      });
    return true; // Keeps the message channel open for async response
  }
});

async function importToLichess(pgn) {
  const body = new URLSearchParams({ pgn });

  const response = await fetch("https://lichess.org/api/import", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Accept": "application/json"
    },
    body
  });

  if (!response.ok) {
    throw new Error(`Lichess API returned ${response.status}`);
  }

  const data = await response.json();
  if (!data.url) {
    throw new Error("No analysis URL returned by Lichess");
  }
  return data.url;
}
