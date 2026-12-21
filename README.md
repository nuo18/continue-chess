<p align="center">
  <img src="icons/icon128.png" alt="Continue Chess icon" width="96" height="96">
</p>

<h1 align="center">Continue Chess</h1>

<p align="center">
  A free and open-source extension to continue, analyse, and play out games. Pissed because opponents resign because you are too good? Want to still play on and practice your endgame. Just continue playing on with this extension.
</p>

---

## Features

- **Continue vs. Maia on Lichess:** On resigned Chess.com games, jump straight into the exact position against a human-like Maia bot matched to your rating (`maia1`, `maia5`, or `maia9`).
- **Continue vs. Stockfish on Lichess:** Open the exact position in Lichess's *Play with the computer* menu with your color pre-selected so you can choose Stockfish level 1–8 and time control.
- **One-click Analyse on Lichess:** Imports any finished game (resignation, checkmate, timeout, or draw) to Lichess for free computer analysis.
- **Full game metadata & auto orientation:** Includes player usernames, ratings, date, site, and game result in the PGN, and flips the Lichess board to your side when you played Black.
- **Clean Chess.com popup integration:** Adds the buttons directly below Chess.com's **Game Review** button on the game-over popup without cluttering the board.
- **Privacy-friendly:** No account, tracking, or API key required — your game PGN is only sent to Lichess when you click **Analyse on Lichess**.

## Possible Future Features

- [ ] <!-- Add planned feature -->
- [ ] <!-- Add planned feature -->
- [ ] <!-- Add planned feature -->

## How to Install

Since this extension is distributed directly from GitHub, you can install it manually in **Chrome**, **Brave**, or other Chromium-based browsers:

1. Download the latest `.zip` from the **Releases** page (or click **Code → Download ZIP**).
2. Unzip the downloaded file to a folder you plan to keep.
3. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Brave: `brave://extensions`
4. Enable **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the unzipped `continue-chess` folder.
6. Open a game on [Chess.com](https://www.chess.com) — when the game ends, the buttons will appear right below **Game Review**.

### Updating

Unpacked extensions don't auto-update. To update, download the newest release, replace the folder's contents, and click the **Reload** icon on **Continue Chess** in your extensions page.

## Credits & License

- Licensed under the [MIT License](LICENSE).
- Uses [chess.js](libs/chess.js) (BSD-2-Clause License, © Jeff Hlywa).
