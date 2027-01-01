# FlipBook Reader — Current status and roadmap

Target: Android-first, ₹0 budget, local-first PDF flipbook reader.

## Implemented on main

- Responsive bookshelf with dark/light theme, PDF import, local IndexedDB storage, favorites, grid/list view, and library search.
- PDF.js rendering with StPageFlip page-turn animation and nearby-page rendering to limit device load.
- Reader controls, page counter, previous/next, fullscreen, generated page-flip sound toggle, and mobile horizontal toolbar scrolling.
- Per-book bookmarks and notes; bookmark and note lists can jump to their saved pages.
- In-book text search for selectable PDF text.
- Reading history and last-read page.
- Reading timer with 30-minute to 4-hour targets, pause/resume, and per-book/date logs.
- Reading statistics by book and recent active date.
- Device storage estimate and PDF export.
- JSON backup/restore for metadata, bookmarks, notes, favorites, and reading logs. PDF files themselves are not part of this JSON backup.
- PWA install support and service-worker caching after a successful online visit.
- Local study helper for selectable text: passage retrieval, extractive summary, context lookup, and practice prompts. It is not generative AI and does not OCR scanned PDFs.
- Android WebView debug APK workflow. The wrapper loads the hosted site, so first launch requires internet.

## Not implemented

- Google Drive or other cloud sync, cross-device library sync, accounts, or a private backend.
- OCR for image-only/scanned PDFs.
- Connected generative AI chat.
- Production-signed Android APK / Play Store release.
- Verified real-device acceptance testing across Android phones and browsers.

## Next development priorities

1. Test PDF import/open/delete, page flip, toolbar scrolling, and data persistence on Android Chrome.
2. Test offline launch after a complete online visit and cache warm-up.
3. Test reading timer across pause/resume, tab hiding, date changes, and app close/reopen.
4. Test JSON backup/restore with existing data and confirm PDFs remain separate.
5. Review large-PDF memory use and graceful handling when PDF.js or PageFlip CDN is unavailable.
6. Consider OCR or cloud sync only after choosing a suitable, secure implementation with clear storage/privacy requirements.

## Data and privacy notes

PDFs and reading data remain in the current browser's local storage. GitHub Pages serves static files; it does not automatically sync user data. Never commit API keys or private credentials. Keep original PDF files and separate backups because browser storage can be cleared.
