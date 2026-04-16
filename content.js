/**
 * Next Move
 */
(function() {
  'use strict';

  var analysisEnabled = true;
  var lastBoardData = null;
  var currentTurn = 'w';
  var lastAnalyzedFen = '';

  function inBounds(r, f) {
    return r >= 0 && r < 8 && f >= 0 && f < 8;
  }

  function getTurnHeuristic(currentBoard) {
    if (!lastBoardData) {
        lastBoardData = currentBoard;
        return 'w';
    }

    var isDifferent = false;
    var whiteAdded = 0;
    var blackAdded = 0;

    for (var r=0; r<8; r++) {
         for (var f=0; f<8; f++) {
             var oldP = lastBoardData[r][f];
             var newP = currentBoard[r][f];
             if (oldP !== newP) {
                 isDifferent = true;
                 if (newP) {
                     // A piece appeared or replaced another piece here
                     if (newP.toUpperCase() === newP) {
                         whiteAdded++;
                     } else {
                         blackAdded++;
                     }
                 }
             }
         }
    }

    if (isDifferent) {
        lastBoardData = currentBoard;

        // If a White piece landed on a new square, White just moved -> it's Black's turn.
        // If a Black piece landed on a new square, Black just moved -> it's White's turn.
        // This is perfectly sound for normal moves, captures, promotions, and castling.
        if (whiteAdded > blackAdded) {
            currentTurn = 'b';
        } else if (blackAdded > whiteAdded) {
            currentTurn = 'w';
        } else if (whiteAdded === 1 && blackAdded === 1) {
            // Technically very rare edge cases like certain promotion representations
            // Fallback toggle
            currentTurn = currentTurn === 'w' ? 'b' : 'w';
        }
    }

    return currentTurn;
  }

  function extractBoard() {
    var cg = document.querySelector('cg-board');
    if (!cg) return null;
    var wrap = document.querySelector('.cg-wrap');
    var isBlackView = wrap && wrap.getAttribute('data-color') === 'black'; 
    if (wrap && wrap.classList.contains('orientation-black')) {
       isBlackView = true;
    }

    var rect = cg.getBoundingClientRect();
    var boardSize = rect.width || rect.height || 0;
    var squareSize = boardSize / 8;
    if (squareSize < 10) return null;
    
    var board = [];
    for (var i = 0; i < 8; i++) board.push([null, null, null, null, null, null, null, null]);
    
    var pieces = cg.querySelectorAll('piece');
    var count = 0;
    var wKing = false;
    var bKing = false;

    pieces.forEach(function(piece) {
      // Ignore pieces that are actively being dragged or animating.
      // Instead, we rely on the .ghost piece which holds the original square until the move completes.
      if (piece.classList.contains('dragging') || piece.classList.contains('anim') || piece.classList.contains('fading')) {
          return;
      }
      
      var cls = typeof piece.className === 'string' ? piece.className : (piece.className && piece.className.baseVal ? piece.className.baseVal : '');
      var pt = '';
      if (cls.indexOf('pawn') > -1) pt = 'P';
      else if (cls.indexOf('knight') > -1) pt = 'N';
      else if (cls.indexOf('bishop') > -1) pt = 'B';
      else if (cls.indexOf('rook') > -1) pt = 'R';
      else if (cls.indexOf('queen') > -1) pt = 'Q';
      else if (cls.indexOf('king') > -1) pt = 'K';
      if (!pt) return;
      
      var isWhite = cls.indexOf('white') > -1;
      var isBlack = cls.indexOf('black') > -1;
      if (!isWhite && !isBlack) return;
      
      var pieceChar = isBlack ? pt.toLowerCase() : pt;
      var style = piece.getAttribute('style') || '';
      var m = style.match(/translate\(([-?\d.]+)(px|%),\s*([-?\d.]+)(px|%)\)/);
      if (!m) return;
      
      var x = parseFloat(m[1]);
      var isXPercent = m[2] === '%';
      var y = parseFloat(m[3]);
      var isYPercent = m[4] === '%';

      var uiX = Math.round(isXPercent ? x / 100 : x / squareSize);
      var uiY = Math.round(isYPercent ? y / 100 : y / squareSize);
      
      var file = uiX;
      var rank = uiY;
      
      if (isBlackView) {
        file = 7 - uiX;
        rank = 7 - uiY;
      }
      
      if (inBounds(rank, file)) {
        board[rank][file] = pieceChar;
        count++;
        if (pieceChar === 'K') wKing = true;
        if (pieceChar === 'k') bKing = true;
      }
    });
    
    if (count < 10) return null;
    // FEN validation: A valid board MUST have exactly one king of each color
    if (!wKing || !bKing) return null;
    
    var fenRows = board.map(function(row) {
      var s = '', empty = 0;
      row.forEach(function(c) {
        if (c) { if (empty) { s += empty; empty = 0; } s += c; }
        else empty++;
      });
      return empty ? s + empty : s;
    }).join('/');
    
    var turn = getTurnHeuristic(board);
    
    // Dynamically compute valid castling rights to avoid INVALID_FEN_VALIDATION_ERROR 
    var castling = '';
    if (board[7][4] === 'K') {
      if (board[7][7] === 'R') castling += 'K';
      if (board[7][0] === 'R') castling += 'Q';
    }
    if (board[0][4] === 'k') {
      if (board[0][7] === 'r') castling += 'k';
      if (board[0][0] === 'r') castling += 'q';
    }
    if (castling === '') castling = '-';

    return fenRows + ' ' + turn + ' ' + castling + ' - 0 1';
  }

  function drawArrow(move) {
    if (!move || move.length < 4) return;
    var wrap = document.querySelector('.cg-wrap');
    if (!wrap) return;
    
    clearArrow();
    
    var cg = wrap.querySelector('cg-board');
    if (!cg) return;
    
    var rect = cg.getBoundingClientRect();
    var size = rect.width;
    var sq = size / 8;
    
    var isBlack = wrap.getAttribute('data-color') === 'black' || wrap.classList.contains('orientation-black');
    var files = 'abcdefgh';
    var from = move.substring(0, 2);
    var to = move.substring(2, 4);
    var fromF = files.indexOf(from[0]);
    var fromR = parseInt(from[1]) - 1;
    var toF = files.indexOf(to[0]);
    var toR = parseInt(to[1]) - 1;
    
    var x1 = (isBlack ? 7 - fromF : fromF) * sq + sq / 2;
    var y1 = (isBlack ? fromR : 7 - fromR) * sq + sq / 2;
    var x2 = (isBlack ? 7 - toF : toF) * sq + sq / 2;
    var y2 = (isBlack ? toR : 7 - toR) * sq + sq / 2;
    
    var container = document.createElement('div');
    container.className = 'next-move-arrow';
    container.style.cssText = 'position:absolute;top:' + rect.top + 'px;left:' + rect.left + 'px;width:' + size + 'px;height:' + size + 'px;pointer-events:none;z-index:9998;';
    
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.style.cssText = 'position:absolute;top:0;left:0;overflow:visible;';
    
    var angle = Math.atan2(y2 - y1, x2 - x1);
    var headLen = sq * 0.35;
    
    var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2 - Math.cos(angle) * headLen * 0.7);
    line.setAttribute('y2', y2 - Math.sin(angle) * headLen * 0.7);
    line.setAttribute('stroke', '#15781B');
    line.setAttribute('stroke-width', sq * 0.15);
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('opacity', '0.7');
    svg.appendChild(line);
    
    var arrowHead = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    var p1x = x2, p1y = y2;
    var p2x = x2 - headLen * Math.cos(angle - Math.PI / 6);
    var p2y = y2 - headLen * Math.sin(angle - Math.PI / 6);
    var p3x = x2 - headLen * Math.cos(angle + Math.PI / 6);
    var p3y = y2 - headLen * Math.sin(angle + Math.PI / 6);
    arrowHead.setAttribute('points', p1x + ',' + p1y + ' ' + p2x + ',' + p2y + ' ' + p3x + ',' + p3y);
    arrowHead.setAttribute('fill', '#15781B');
    arrowHead.setAttribute('opacity', '0.7');
    svg.appendChild(arrowHead);
    
    container.appendChild(svg);
    document.body.appendChild(container);
  }

  function clearArrow() {
    document.querySelectorAll('.next-move-arrow').forEach(function(e) { e.remove(); });
  }

  function analyze() {
    if (!analysisEnabled) {
      clearArrow();
      return;
    }
    
    var fen = extractBoard();
    if (!fen) return;
    
    if (fen === lastAnalyzedFen) return;
    lastAnalyzedFen = fen;
    
    clearArrow();
    
    chrome.runtime.sendMessage({ type: 'getBestMove', fen: fen }, function(response) {
      if (chrome.runtime.lastError) {
          console.error("Next Move Extension Error:", chrome.runtime.lastError.message);
          return;
      }
      
      if (response && response.error) {
          console.error("Next Move API Error:", response.error);
          return;
      }
      
      var currentFen = extractBoard();
      // Ensure the board hasn't changed while we were fetching the move
      if (currentFen === fen && analysisEnabled && response && response.move) {
        drawArrow(response.move);
      }
    });
  }

  let analyzeTimeout = null;
  function scheduleAnalysis() {
    if (analyzeTimeout) clearTimeout(analyzeTimeout);
    analyzeTimeout = setTimeout(analyze, 300);
  }

  function init() {
    chrome.storage.local.get(['analysisEnabled'], function(result) {
      if (typeof result.analysisEnabled === 'boolean') {
        analysisEnabled = result.analysisEnabled;
      }
      
      var target = document.querySelector('cg-board');
      if (target) {
          new MutationObserver(scheduleAnalysis).observe(target, { 
             childList: true, 
             subtree: true, 
             attributes: true,
             attributeFilter: ['style', 'class'] 
          });
      } else {
          new MutationObserver(scheduleAnalysis).observe(document.body, { 
             childList: true, 
             subtree: true 
          });
      }
      
      scheduleAnalysis();
    });
  }

  chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.type === 'getStatus') {
      sendResponse({ enabled: analysisEnabled });
      return;
    }
    if (request.type === 'toggle') {
      analysisEnabled = !!request.enabled;
      chrome.storage.local.set({ analysisEnabled: analysisEnabled });
      if (!analysisEnabled) {
        clearArrow();
        lastAnalyzedFen = ''; 
        lastBoardData = null; // Reset board state when disabled
        currentTurn = 'w';
      } else {
        lastAnalyzedFen = '';
        analyze();
      }
      sendResponse({ ok: true });
    }
  });

  function waitForBoard() {
    var cg = document.querySelector('cg-board piece');
    if (cg) init();
    else setTimeout(waitForBoard, 300);
  }

  waitForBoard();

})();
