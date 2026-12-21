const CONTAINER_ID = "continue-chess-actions";
const CONTINUE_ROW_CLASS = "cc-continue-row";
const CONTINUE_BTN_ID = "continue-chess-maia-btn";
const STOCKFISH_BTN_ID = "continue-chess-stockfish-btn";
const ANALYSE_BTN_ID = "continue-chess-analyse-btn";

const SUPPORTED_PATH_RE = /^\/(game|play|live|analysis)\b/;

const MODAL_SELECTORS = [
  ".game-over-modal-content",
  '[data-cy="game-over-modal"]',
  '[data-test-element="game-over-modal"]',
  ".game-over-dialog-content",
  ".game-over-modal",
  ".game-over-dialog",
  ".game-result-component",
  '[class*="game-over-modal"]',
  '[class*="game-over-dialog"]'
];

const FALLBACK_MODAL_SELECTORS = [
  ".board-modal-container-container",
  '[role="dialog"]'
];

const GAME_OVER_TEXT_RE =
  /\b(game over|won|lost|draw|checkmate|resign(?:ed|ation)?|stalemate|timeout|time out|abandoned|repetition|insufficient material|by agreement|50-move)\b/i;

const CONTINUABLE_TEXT_RE =
  /\b(?:resign(?:ed|ation)?|abandon(?:ed|ment)?|time\s*out|timed\s*out|(?:won|lost)\s+on\s+time|out\s+of\s+time)\b/i;

const RESULT_OR_NUMBER_RE = /^(?:\d+\.+|1-0|0-1|1\/2-1\/2|\*)$/;

const HEADER_SELECTORS = [
  ".game-over-header-component",
  ".header-subtitle-component",
  ".game-over-modal-subtitle",
  '[data-cy="game-over-modal-subtitle"]',
  '[class*="header-subtitle"]',
  '[class*="game-over-header"]',
  '[class*="game-over-title"]',
  '[class*="game-result"]'
];

const BUTTON_AREA_SELECTORS = [
  ".game-over-buttons-component",
  ".game-over-modal-buttons",
  '[class*="game-over-buttons"]',
  '[class*="game-over-actions"]'
];

if (!window.__continueChessInitialized) {
  window.__continueChessInitialized = true;
  initContinueChess();
}

function initContinueChess() {
  let pendingTimer = null;

  const scheduleCheck = () => {
    if (pendingTimer !== null) return;
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      syncModal();
    }, 100);
  };

  const observer = new MutationObserver(scheduleCheck);
  observer.observe(document.body, { childList: true, subtree: true });

  // Handle already-finished games where the modal exists on initial load
  syncModal();
}

function isVisible(el) {
  if (!el || !el.isConnected) return false;
  const style = window.getComputedStyle(el);
  return style.display !== "none" && style.visibility !== "hidden";
}

function isOverlayWrapper(el) {
  if (!el) return true;
  const cls = typeof el.className === "string" ? el.className : "";
  return (
    el === document.body ||
    el === document.documentElement ||
    el.classList.contains("board-modal-container-container") ||
    /modal-container-container/i.test(cls)
  );
}

function findGameReviewButton(root) {
  if (!root) return null;
  const candidates = root.querySelectorAll('button, a, [role="button"]');
  for (const el of candidates) {
    if (!isVisible(el)) continue;
    if (el.closest(`#${CONTAINER_ID}`)) continue;
    const text = (el.textContent || "").trim();
    if (/^\s*(?:★|⭐|\S)?\s*game review\s*$/i.test(text) || /\bgame review\b/i.test(text)) {
      if (text.length <= 40) return el;
    }
  }
  return null;
}

function findGameOverModal() {
  // Prefer the innermost specific modal element containing the Game Review button
  for (const selector of MODAL_SELECTORS) {
    const candidates = document.querySelectorAll(selector);
    for (const el of candidates) {
      if (!isVisible(el) || isOverlayWrapper(el)) continue;
      if (findGameReviewButton(el)) return el;
    }
  }

  for (const selector of MODAL_SELECTORS) {
    const candidates = document.querySelectorAll(selector);
    for (const el of candidates) {
      if (isVisible(el) && !isOverlayWrapper(el)) return el;
    }
  }

  // Fallback for renamed Chess.com modal classes — never return the full-board overlay itself
  for (const selector of FALLBACK_MODAL_SELECTORS) {
    const candidates = document.querySelectorAll(selector);
    for (const el of candidates) {
      if (!isVisible(el)) continue;
      const text = (el.innerText || "").trim();
      const hasGameOverText = GAME_OVER_TEXT_RE.test(text);
      const hasActionHint = /\b(rematch|new\s+\d+|game review|new game)\b/i.test(text);
      if (!hasGameOverText || !hasActionHint) continue;

      if (isOverlayWrapper(el)) {
        const reviewBtn = findGameReviewButton(el);
        if (reviewBtn) {
          return reviewBtn.closest('[class*="content"], [class*="dialog"], [class*="modal"]') || reviewBtn.parentElement;
        }
        continue;
      }
      return el;
    }
  }

  return null;
}

function detectContinuableEnding(modal) {
  for (const selector of HEADER_SELECTORS) {
    const el = modal.querySelector(selector);
    if (el && CONTINUABLE_TEXT_RE.test(el.textContent || "")) {
      return true;
    }
  }

  // Fallback: inspect modal text while ignoring usernames, coach bubbles, and our own container
  const clone = modal.cloneNode(true);
  clone
    .querySelectorAll(
      `#${CONTAINER_ID}, .user-tagline-component, .user-username-component, [data-test-element="user-tagline-username"], [class*="coach"], [class*="bubble"], [class*="speech"]`
    )
    .forEach((node) => node.remove());

  return CONTINUABLE_TEXT_RE.test(clone.textContent || "");
}

function findPlacement(modal) {
  const reviewBtn = findGameReviewButton(modal);
  if (reviewBtn) {
    // Walk up from a single-child wrapper so we insert right next to the Game Review row
    let anchor = reviewBtn;
    while (
      anchor.parentElement &&
      anchor.parentElement !== modal &&
      !isOverlayWrapper(anchor.parentElement) &&
      anchor.parentElement.children.length === 1
    ) {
      anchor = anchor.parentElement;
    }

    const parent = anchor.parentElement;
    if (parent && !isOverlayWrapper(parent)) {
      return {
        parent,
        afterNode: anchor,
        alignNode: anchor
      };
    }
  }

  // Secondary fallback when Game Review button isn't present
  for (const selector of BUTTON_AREA_SELECTORS) {
    const buttonArea = modal.querySelector(selector);
    if (buttonArea && isVisible(buttonArea) && !isOverlayWrapper(buttonArea)) {
      return {
        parent: buttonArea,
        afterNode: null,
        alignNode: null
      };
    }
  }

  return null;
}

function applyAlignment(container, alignNode) {
  container.style.paddingLeft = "";
  container.style.paddingRight = "";
  container.style.marginLeft = "";
  container.style.marginRight = "";
  container.style.width = "";

  if (!alignNode) return;

  const style = window.getComputedStyle(alignNode);
  const padL = parseFloat(style.paddingLeft) || 0;
  const padR = parseFloat(style.paddingRight) || 0;
  const marL = parseFloat(style.marginLeft) || 0;
  const marR = parseFloat(style.marginRight) || 0;

  if (padL > 0) container.style.paddingLeft = style.paddingLeft;
  if (padR > 0) container.style.paddingRight = style.paddingRight;
  if (marL > 0) container.style.marginLeft = style.marginLeft;
  if (marR > 0) container.style.marginRight = style.marginRight;
  if (marL > 0 || marR > 0) container.style.width = "auto";
}

function removeDuplicateContainers() {
  const all = document.querySelectorAll(`#${CONTAINER_ID}`);
  if (all.length <= 1) return all[0] || null;

  // Keep the first container and remove any extras
  for (let i = 1; i < all.length; i++) {
    all[i].remove();
  }
  return all[0];
}

function placeContainer(container, placement) {
  const { parent, afterNode, alignNode } = placement;

  if (afterNode) {
    const alreadyInPlace =
      container.parentElement === parent &&
      container.previousElementSibling === afterNode;
    if (!alreadyInPlace) {
      parent.insertBefore(container, afterNode.nextSibling);
    }
  } else {
    const alreadyInPlace =
      container.parentElement === parent && container === parent.lastElementChild;
    if (!alreadyInPlace) {
      parent.appendChild(container);
    }
  }

  applyAlignment(container, alignNode);
}

function syncModal() {
  if (!SUPPORTED_PATH_RE.test(window.location.pathname)) return;

  const existing = removeDuplicateContainers();
  const modal = findGameOverModal();

  if (!modal) {
    if (existing) existing.remove();
    return;
  }

  const placement = findPlacement(modal);
  if (!placement) return;

  const isContinuable = detectContinuableEnding(modal);

  if (existing) {
    // Modal content may render incrementally; add the Continue row if ending text appeared later
    if (isContinuable && !existing.querySelector(`.${CONTINUE_ROW_CLASS}`)) {
      existing.prepend(createContinueRow());
    }
    placeContainer(existing, placement);
    return;
  }

  const container = document.createElement("div");
  container.id = CONTAINER_ID;

  if (isContinuable) {
    container.appendChild(createContinueRow());
  }

  container.appendChild(createAnalyseButton(modal));
  placeContainer(container, placement);
}

function createContinueRow() {
  const row = document.createElement("div");
  row.className = CONTINUE_ROW_CLASS;
  row.appendChild(createContinueButton());
  row.appendChild(createStockfishButton());
  return row;
}

function createContinueButton() {
  const rating = getPlayerRating();
  const maiaBot = pickMaiaBot(rating);

  const continueBtn = document.createElement("button");
  continueBtn.id = CONTINUE_BTN_ID;
  continueBtn.type = "button";
  continueBtn.className = "cc-btn cc-btn-primary";
  continueBtn.textContent = `vs. ${maiaBot}`;
  continueBtn.title = `Continue vs. ${maiaBot} on Lichess`;

  continueBtn.addEventListener("click", () => {
    const game = buildChessGameFromDOM();
    if (!game) {
      alert("Continue Chess: Could not read moves from this game.");
      return;
    }

    const fen = encodeURIComponent(game.fen());
    const color = getPlayerColor();
    const url = `https://lichess.org/?user=${maiaBot}&fen=${fen}&color=${color}#friend`;

    chrome.runtime.sendMessage({ type: "OPEN_TAB", url }, () => {
      if (chrome.runtime.lastError) {
        console.error(
          "[Continue Chess] Failed to open Lichess tab:",
          chrome.runtime.lastError.message
        );
      }
    });
  });

  return continueBtn;
}

function createStockfishButton() {
  const sfBtn = document.createElement("button");
  sfBtn.id = STOCKFISH_BTN_ID;
  sfBtn.type = "button";
  sfBtn.className = "cc-btn cc-btn-stockfish";
  sfBtn.textContent = "vs. Stockfish";
  sfBtn.title = "Continue vs. Stockfish on Lichess (choose level 1–8)";

  sfBtn.addEventListener("click", () => {
    const game = buildChessGameFromDOM();
    if (!game) {
      alert("Continue Chess: Could not read moves from this game.");
      return;
    }

    const fen = encodeURIComponent(game.fen());
    const color = getPlayerColor();
    const url = `https://lichess.org/?fen=${fen}&color=${color}#ai`;

    chrome.runtime.sendMessage({ type: "OPEN_TAB", url }, () => {
      if (chrome.runtime.lastError) {
        console.error(
          "[Continue Chess] Failed to open Lichess Stockfish tab:",
          chrome.runtime.lastError.message
        );
      }
    });
  });

  return sfBtn;
}

function createAnalyseButton(modal) {
  const analyseBtn = document.createElement("button");
  analyseBtn.id = ANALYSE_BTN_ID;
  analyseBtn.type = "button";
  analyseBtn.className = "cc-btn cc-btn-secondary";
  analyseBtn.textContent = "Analyse on Lichess";
  analyseBtn.title = "Analyse on Lichess";

  analyseBtn.addEventListener("click", () => {
    const game = buildChessGameFromDOM();
    if (!game) {
      alert("Continue Chess: Could not read moves from this game.");
      return;
    }

    const color = getPlayerColor();
    applyPgnHeaders(game, modal, color);

    analyseBtn.disabled = true;
    analyseBtn.textContent = "Importing...";

    chrome.runtime.sendMessage(
      {
        type: "ANALYSE_ON_LICHESS",
        pgn: game.pgn({ newline: "\n" }),
        color
      },
      (res) => {
        analyseBtn.disabled = false;
        analyseBtn.textContent = "Analyse on Lichess";

        if (chrome.runtime.lastError) {
          console.error(
            "[Continue Chess] Messaging error:",
            chrome.runtime.lastError.message
          );
          alert("Continue Chess: Could not communicate with the extension background worker.");
          return;
        }

        if (!res?.ok) {
          alert(
            `Continue Chess: Failed to import game to Lichess.${
              res?.error ? `\n(${res.error})` : ""
            }`
          );
        }
      }
    );
  });

  return analyseBtn;
}

function getMoveNodes() {
  const containerSelectors = [
    "wc-simple-move-list",
    ".move-list-wrapper",
    '[class*="move-list"]'
  ];

  for (const selector of containerSelectors) {
    const containers = document.querySelectorAll(selector);
    for (const container of containers) {
      const root = container.shadowRoot || container;

      // Prefer .node; only fall back to [data-ply] to avoid matching nested duplicates
      const nodes = root.querySelectorAll(".node");
      if (nodes.length > 0) return nodes;

      const plyNodes = root.querySelectorAll("[data-ply]");
      if (plyNodes.length > 0) return plyNodes;
    }
  }

  const fallbackNodes = document.querySelectorAll(".node");
  if (fallbackNodes.length > 0) return fallbackNodes;

  return document.querySelectorAll("[data-ply]");
}

function extractSanFromNode(node) {
  const figurineEl = node.querySelector("[data-figurine]");
  const figurine = figurineEl ? (figurineEl.getAttribute("data-figurine") || "").trim() : "";

  const clone = node.cloneNode(true);
  clone
    .querySelectorAll('.move-number, .time-white, .time-black, [class*="clock"], [class*="timestamp"], .icon-font-chess')
    .forEach((el) => el.remove());

  let rawText = (clone.textContent || "").trim();
  // Strip leading move numbers (e.g. "1.", "12...") and trailing annotation glyphs (!, ?, !?, ?!)
  rawText = rawText.replace(/^\d+\.+\s*/, "").replace(/[!?]+$/g, "").trim();

  if (!rawText || RESULT_OR_NUMBER_RE.test(rawText)) {
    return "";
  }

  // Combine figurine + square (e.g. "N" + "f3" -> "Nf3"), avoiding duplicates
  if (figurine && !rawText.startsWith(figurine)) {
    return figurine + rawText;
  }

  return rawText;
}

function buildChessGameFromDOM() {
  if (typeof Chess !== "function") {
    console.error("[Continue Chess] chess.js is not loaded.");
    return null;
  }

  const moveNodes = getMoveNodes();
  if (!moveNodes.length) return null;

  const chess = new Chess();

  for (const node of moveNodes) {
    const san = extractSanFromNode(node);
    if (!san) continue;

    try {
      const move = chess.move(san, { sloppy: true });
      if (!move) {
        console.warn("[Continue Chess] Could not parse move:", san);
        return null;
      }
    } catch (err) {
      console.warn("[Continue Chess] Failed to replay move:", san, err);
      return null;
    }
  }

  return chess.history().length > 0 ? chess : null;
}

function getPlayerColor() {
  const board = document.querySelector("wc-chess-board, chess-board");
  if (board && board.classList.contains("flipped")) {
    return "black";
  }

  const bottomClock = document.querySelector(
    "#board-layout-player-bottom .clock-component"
  );
  if (bottomClock && bottomClock.classList.contains("clock-black")) {
    return "black";
  }

  return "white";
}

function sanitizePgnValue(value) {
  return String(value || "")
    .replace(/[\r\n"]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getPlayerInfo(barSelector) {
  const bar = document.querySelector(barSelector);
  if (!bar) return { username: "", rating: "" };

  const usernameSelectors = [
    '[data-cy="user-tagline-username"]',
    '[data-test-element="user-tagline-username"]',
    ".user-tagline-username",
    "a.cc-user-username-component",
    ".cc-user-username-component",
    '[class*="user-username"]'
  ];

  let username = "";
  for (const sel of usernameSelectors) {
    const el = bar.querySelector(sel);
    if (el) {
      const cleaned = sanitizePgnValue(el.textContent);
      if (cleaned) {
        username = cleaned;
        break;
      }
    }
  }

  const ratingSelectors = [
    '[data-cy="user-tagline-rating"]',
    '[data-test-element="user-tagline-rating"]',
    ".user-tagline-rating",
    '[class*="rating"]'
  ];

  let rating = "";
  for (const sel of ratingSelectors) {
    const el = bar.querySelector(sel);
    if (el) {
      const match = (el.textContent || "").match(/\d+/);
      if (match) {
        rating = match[0];
        break;
      }
    }
  }

  return { username, rating };
}

function detectGameResult(modal, playerColor) {
  if (!modal) return "*";

  const headerParts = [];
  for (const selector of HEADER_SELECTORS) {
    modal.querySelectorAll(selector).forEach((el) => {
      headerParts.push(el.textContent || "");
    });
  }
  const text = (headerParts.join(" ") || modal.innerText || "").toLowerCase();

  if (/\bwhite\s+won\b/.test(text)) return "1-0";
  if (/\bblack\s+won\b/.test(text)) return "0-1";
  if (/\byou\s+won\b/.test(text)) return playerColor === "black" ? "0-1" : "1-0";
  if (/\byou\s+lost\b/.test(text)) return playerColor === "black" ? "1-0" : "0-1";
  if (/\b(draw|stalemate|repetition|insufficient material|by agreement|50-move)\b/.test(text)) {
    return "1/2-1/2";
  }
  return "*";
}

function applyPgnHeaders(game, modal, playerColor) {
  const bottomPlayer = getPlayerInfo("#board-layout-player-bottom");
  const topPlayer = getPlayerInfo("#board-layout-player-top");

  const white = playerColor === "black" ? topPlayer : bottomPlayer;
  const black = playerColor === "black" ? bottomPlayer : topPlayer;

  const now = new Date();
  const dateStr = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join(".");

  const site = /^\/game\//.test(window.location.pathname)
    ? sanitizePgnValue(window.location.href.split("?")[0])
    : "https://www.chess.com";

  const headers = [
    "Event", "Chess.com Game",
    "Site", site,
    "Date", dateStr,
    "Result", detectGameResult(modal, playerColor)
  ];

  if (white.username) headers.push("White", white.username);
  if (black.username) headers.push("Black", black.username);
  if (white.rating) headers.push("WhiteElo", white.rating);
  if (black.rating) headers.push("BlackElo", black.rating);

  game.header(...headers);
}

function getPlayerRating() {
  const { rating } = getPlayerInfo("#board-layout-player-bottom");
  return rating ? parseInt(rating, 10) : 1400;
}

function pickMaiaBot(rating) {
  if (rating < 1300) return "maia1";
  if (rating < 1650) return "maia5";
  return "maia9";
}
