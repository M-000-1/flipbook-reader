# FlipBook Reader

A mobile-first progressive web app for reading local PDF files with a page-flip effect.

## Features
- Add PDF files from Android/device storage
- Local PDF storage using browser IndexedDB
- Page-turning reader powered by PDF.js and StPageFlip
- Responsive dark-and-gold bookshelf with warm paper pages
- Service worker caches the app shell and reader libraries

## Publish with GitHub Pages
1. Open repository Settings → Pages.
2. Choose **Deploy from a branch**.
3. Select **main** and **/(root)**, then Save.
4. Open the published Pages URL in Android Chrome and choose **Add to Home screen**.

## Offline use and privacy
Open the app once online so its files and reader libraries can be cached. PDFs are stored locally in this browser on this device; they are not uploaded to a server. Keep original PDFs elsewhere as backup because browser storage may be cleared. Google Drive sync, cross-device sync and OCR are not included yet.
