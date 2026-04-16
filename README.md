# Next Move — Real-Time Chess Move Suggestions Extension ♟️

Next Move is a Chrome extension designed to assist chess players on lichess.org by providing real-time tactical move suggestions directly on the chessboard.

---

## 🚀 Features

- Extracts live board positions from the lichess.org UI  
- Converts board state into FEN notation including turn and castling rights  
- Sends position data to a remote chess move API for best move analysis  
- Displays suggested move as a green arrow overlay on the board  
- Toggle analysis on/off easily via popup UI with status indicators

---

## ⚙️ Tech Details

- Content script scrapes the board state and manages UI overlays  
- Background script handles messaging and calls external chess move API  
- Uses MutationObservers for efficient detection of board updates  
- Popup UI implemented with HTML/CSS/JS for toggling features  
- Clean separation of concerns following Chrome Extension Manifest V3

---

## ⚠️ Disclaimer

This project is for **educational purposes only** and **should not be used during live games** on lichess.org or any online chess platform. Please respect fair play policies.

---

## 🛠 Installation (Developer Mode)

1. Clone the repo  
2. Go to `chrome://extensions` in Chrome  
3. Enable Developer Mode  
4. Click “Load unpacked” and select the project folder