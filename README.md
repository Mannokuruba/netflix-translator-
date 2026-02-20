# Netflix Caption Translator

A Chrome extension that translates Japanese subtitles on Netflix to English in real-time.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Manifest](https://img.shields.io/badge/manifest-v3-green.svg)

## Features

- Automatically detects Japanese captions on Netflix
- Translates to English in real-time using Google Translate
- Translation cache for instant display of repeated lines
- Overlay appears directly below the original Japanese captions
- Toggle on/off from the extension popup

## Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/mannokuruban/netflix-caption-translator.git
   ```

2. Open Chrome and go to `chrome://extensions`

3. Enable **Developer mode** (top right toggle)

4. Click **Load unpacked** and select the cloned folder

5. Go to Netflix, play any content with Japanese captions turned on

## Usage

- The English translation appears automatically below the Japanese captions
- Click the extension icon in the Chrome toolbar to toggle translation on/off

## How It Works

- A content script watches the Netflix DOM for caption changes using a `MutationObserver`
- When Japanese text is detected, it calls the Google Translate API
- Translations are cached so repeated dialogue appears instantly
- The overlay is dynamically positioned below the original caption element

## Notes

- This extension uses Google Translate's public endpoint — no API key required
- Works with Netflix's current DOM structure (selectors may need updating if Netflix changes their player)

## License

MIT — see [LICENSE](LICENSE)
# netflix-translator-
