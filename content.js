// Netflix Caption Translator - Content Script

let translatedCaptionDiv = null;
let isEnabled = true;
let lastCaptionText = '';
let debounceTimer = null;

// Cache: avoid re-translating lines we've already seen
const translationCache = new Map();

// Create the English translation overlay
function createOverlay() {
  if (translatedCaptionDiv) return;

  translatedCaptionDiv = document.createElement('div');
  translatedCaptionDiv.id = 'netflix-translated-caption';
  translatedCaptionDiv.style.cssText = `
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    background-color: rgba(0, 0, 0, 0.85);
    color: #ffffff;
    padding: 8px 20px;
    border-radius: 6px;
    font-size: 20px;
    font-weight: bold;
    z-index: 99999;
    max-width: 85%;
    text-align: center;
    display: none;
    font-family: "Netflix Sans", "Helvetica Neue", Arial, sans-serif;
    line-height: 1.5;
    pointer-events: none;
    text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
    white-space: pre-wrap;
  `;
  document.body.appendChild(translatedCaptionDiv);
}

// Position overlay just below the Japanese caption element
function positionBelowCaption() {
  if (!translatedCaptionDiv) return;
  const captionEl = getNetflixCaptionElement();
  if (captionEl) {
    const rect = captionEl.getBoundingClientRect();
    translatedCaptionDiv.style.top = (rect.bottom + 8) + 'px';
    translatedCaptionDiv.style.bottom = '';
  } else {
    translatedCaptionDiv.style.top = '';
    translatedCaptionDiv.style.bottom = '120px';
  }
}

// Returns the outermost Netflix caption container element (for positioning)
function getNetflixCaptionElement() {
  const containerSelectors = [
    '.player-timedtext-text-container',
    '[class*="timedtext-text-container"]',
    '.player-timedtext',
    '[class*="timedtext"]',
    '[data-uia="player-timedtext"]',
  ];
  for (const sel of containerSelectors) {
    const el = document.querySelector(sel);
    if (el && el.textContent.trim()) return el;
  }
  return null;
}

// Grab whatever text Netflix is currently showing as captions
function getNetflixCaptionText() {
  const spanSelectors = [
    '.player-timedtext-text-container span',
    '[class*="timedtext-text-container"] span',
    '[class*="timedtext"] span',
    '.player-timedtext span',
    '[data-uia="player-timedtext"] span',
  ];

  for (const selector of spanSelectors) {
    const spans = document.querySelectorAll(selector);
    if (spans.length > 0) {
      const text = Array.from(spans)
        .map(el => el.textContent.trim())
        .filter(t => t.length > 0)
        .join(' ');
      if (text.length > 0) return text;
    }
  }
  return null;
}

// Google Translate (fast, free, no API key needed)
async function translateText(text) {
  // Return cached result instantly if available
  if (translationCache.has(text)) {
    return translationCache.get(text);
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=en&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const data = await response.json();

    // Response is a nested array: data[0] contains [translated, original, ...]
    const translated = data[0]
      .map(chunk => chunk[0])
      .filter(Boolean)
      .join('');

    if (translated) {
      translationCache.set(text, translated);
      // Keep cache from growing unboundedly
      if (translationCache.size > 200) {
        translationCache.delete(translationCache.keys().next().value);
      }
      return translated;
    }
    return null;
  } catch (err) {
    console.error('[NCT] Translation failed:', err.message);
    return null;
  }
}

// Main handler - called when caption text settles
async function handleCaption(text) {
  if (!text || text === lastCaptionText) return;

  const capturedText = text;
  lastCaptionText = text;

  const isJapanese = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(text);
  if (!isJapanese) {
    if (translatedCaptionDiv) translatedCaptionDiv.style.display = 'none';
    return;
  }

  createOverlay();
  positionBelowCaption();
  translatedCaptionDiv.style.display = 'block';

  // Show cached translation immediately (no flicker), otherwise show "..."
  if (translationCache.has(capturedText)) {
    translatedCaptionDiv.textContent = translationCache.get(capturedText);
    return;
  }

  translatedCaptionDiv.textContent = '...';

  const translated = await translateText(capturedText);

  if (translated && lastCaptionText === capturedText) {
    translatedCaptionDiv.textContent = translated;
    positionBelowCaption();
    console.log('[NCT]', capturedText, '→', translated);
  }
}

// Watch the DOM for caption changes (debounced to avoid rapid-fire calls)
function monitorCaptions() {
  const observer = new MutationObserver(() => {
    if (!isEnabled) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const text = getNetflixCaptionText();
      if (text) {
        handleCaption(text);
      } else if (lastCaptionText !== '') {
        lastCaptionText = '';
        if (translatedCaptionDiv) translatedCaptionDiv.style.display = 'none';
      }
    }, 120); // wait 120ms for caption text to fully settle
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  console.log('[NCT] Monitoring started.');
}

// Toggle from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggle') {
    isEnabled = request.enabled;
    if (!isEnabled && translatedCaptionDiv) {
      translatedCaptionDiv.style.display = 'none';
    }
    sendResponse({ success: true });
  }
});

setTimeout(monitorCaptions, 2000);
console.log('[NCT] Extension loaded');
