/**
 * Next Move - Popup Script
 */

document.addEventListener('DOMContentLoaded', async () => {
  const toggle = document.getElementById('enableToggle');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const stored = await chrome.storage.local.get(['analysisEnabled']);
  if (typeof stored.analysisEnabled === 'boolean') {
    toggle.checked = stored.analysisEnabled;
  }

  const isLichess = tab && tab.url && tab.url.includes('lichess.org');

  if (isLichess) {
    try {
      const response = await chrome.tabs.sendMessage(tab.id, { type: 'getStatus' });
      if (response && typeof response.enabled === 'boolean') {
        toggle.checked = response.enabled;
      }
      updateStatus(toggle.checked ? 'ready' : 'disabled');
    } catch (error) {
      updateStatus(
        toggle.checked ? 'ready' : 'disabled',
        'Reload this tab if the extension just loaded'
      );
    }
  } else {
    updateStatus('error', 'Open lichess.org');
    toggle.disabled = true;
  }

  toggle.addEventListener('change', async (e) => {
    const enabled = e.target.checked;
    await chrome.storage.local.set({ analysisEnabled: enabled });

    if (!isLichess || !tab?.id) {
      updateStatus(enabled ? 'ready' : 'disabled');
      return;
    }

    try {
      await chrome.tabs.sendMessage(tab.id, {
        type: 'toggle',
        enabled: enabled
      });
      updateStatus(enabled ? 'ready' : 'disabled');
    } catch (error) {
      e.target.checked = !enabled;
      await chrome.storage.local.set({ analysisEnabled: !enabled });
      updateStatus('error', 'Reload tab and try again');
    }
  });

  function updateStatus(status, customText) {
    statusDot.className = 'status-dot';
    
    switch (status) {
      case 'ready':
        statusDot.classList.add('ready');
        statusText.textContent = customText || 'Active - Showing moves';
        break;
      case 'disabled':
        statusDot.classList.add('disabled');
        statusText.textContent = customText || 'Disabled';
        break;
      case 'error':
        statusDot.classList.add('error');
        statusText.textContent = customText || 'Error';
        break;
    }
  }
});
