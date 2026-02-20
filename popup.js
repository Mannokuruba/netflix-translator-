document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggleSwitch');
  const status = document.getElementById('status');

  // Load saved state
  chrome.storage.local.get(['enabled'], (result) => {
    const enabled = result.enabled !== false; // default true
    toggle.checked = enabled;
    updateStatus(enabled);
  });

  toggle.addEventListener('change', () => {
    const enabled = toggle.checked;
    chrome.storage.local.set({ enabled });
    updateStatus(enabled);

    // Send message to active Netflix tab (ignore error if content script isn't ready)
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle', enabled }, () => {
          void chrome.runtime.lastError; // suppress "no receiving end" error
        });
      }
    });
  });

  function updateStatus(enabled) {
    if (enabled) {
      status.textContent = 'Translation Active';
      status.className = 'status active';
    } else {
      status.textContent = 'Translation Paused';
      status.className = 'status';
    }
  }
});
