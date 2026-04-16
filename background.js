chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'getBestMove') {
    const { fen } = request;
    
    // Helper function to fetch from chess-api
    const fetchMove = (fenString) => {
        return fetch('https://chess-api.com/v1', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fen: fenString })
        }).then(response => {
          if (!response.ok) {
             throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        });
    };

    fetchMove(fen)
      .then(data => {
        if (data && data.error === 'INVALID_FEN_VALIDATION_ERROR') {
             // Turn might be desynced. Let's flip the turn and try exactly once more.
             const parts = fen.split(' ');
             parts[1] = parts[1] === 'w' ? 'b' : 'w';
             const flippedFen = parts.join(' ');
             console.log("Turn mismatch suspected. Retrying with flipped FEN:", flippedFen);
             return fetchMove(flippedFen);
        }
        return data; // Not a validation error, pass it down
      })
      .then(data => {
        if (data && data.from && data.to) {
          const move = data.from + data.to + (data.promotion || '');
          sendResponse({ move: move });
        } else {
          console.error("Chess API Missing Move in Data:", data);
          sendResponse({ error: 'Failed to find move - ' + JSON.stringify(data) });
        }
      })
      .catch(error => {
        console.error('Chess API full error:', error);
        sendResponse({ error: error.message });
      });
      
    return true;
  }
});