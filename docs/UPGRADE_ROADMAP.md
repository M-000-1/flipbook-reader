# FlipBook Reader — Upgrade Roadmap

Target: Android-first, ₹0-budget-friendly digital library inspired by premium flipbook readers.

## Current repository baseline (main)
- Static Progressive Web App: index.html, styles.css, app.js, manifest.json, sw.js.
- PDF files are stored in browser IndexedDB on the current device.
- PDF.js renders PDF pages and StPageFlip provides page-turn animation.
- Service worker caches the app shell and reader libraries.
- No backend, cloud sync, accounts, AI service, bookmarks, reading history, notes, or in-book search are implemented yet.

## Product decisions
- Visual design: premium dark + light themes, user-selectable and persisted locally.
- Reader: realistic page-turn mode, with a simple scrolling/slide fallback for accessibility and small screens.
- Storage: local-first offline library. Cloud sync is a later optional integration and must not be described as available until a backend and authentication exist.
- AI: optional assistant. Never place a private API key in browser code. First deliver useful local features; evaluate a free/bring-your-own-key or server-side option only after the core reader works.

## Implementation phases

### Phase 0 — Safety and baseline
- Work on feature/premium-reader-upgrade; keep main unchanged until tested.
- Record current behaviour and test on Android Chrome.
- Preserve existing IndexedDB books and avoid destructive database migrations.

### Phase 1 — UI foundation
- Responsive premium library layout.
- Dark/light/system theme toggle saved locally.
- Accessible buttons, labels, focus states, and mobile navigation.
- Empty state, loading state, and error messages.

### Phase 2 — Reliable PDF reader
- Verify PDF.js and StPageFlip library loading and worker configuration.
- Fix reader initialization and cleanup.
- Page-turn navigation, single/double-page behaviour where supported, zoom, fullscreen, page counter, and slide fallback.
- Render pages progressively to avoid freezing Android devices on large PDFs.

### Phase 3 — Local library tools
- Book metadata and cover thumbnails.
- Bookmarks per book.
- Reading history and last-read page.
- Search within PDF text using PDF.js text content.
- Notes/highlights stored locally.
- Import/export a local library backup where browser support allows.

### Phase 4 — Bookshelf
- Search, categories, sorting, favorites, recently read, and book details.
- Grid/list views and polished cover cards.

### Phase 5 — Offline and PWA hardening
- Cache app shell and reader dependencies reliably.
- Clear offline status and update handling.
- Test airplane-mode launch after a successful first online visit.
- Explain that browser storage can be cleared by Android/browser settings; users should keep original PDFs/backups.

### Phase 6 — Cloud and AI (optional, only after core app)
- Cloud sync requires a backend, user authentication, storage limits, and privacy rules; GitHub Pages alone cannot provide this.
- AI book chat requires a protected server-side integration or a user-provided key stored only locally with clear warnings. No secret keys in committed frontend files.
- Keep offline reading usable if cloud or AI is unavailable.

## Acceptance checklist
- Existing locally stored PDFs remain readable after upgrade.
- Add/open/delete books works on Android Chrome.
- Theme choice survives refresh.
- Bookmarks, history, notes, and reading position survive refresh.
- Search results navigate to the correct page.
- Reader works in portrait and landscape with touch controls.
- Previously cached app opens offline.
- No API keys or private credentials are committed.
- Test before merging the feature branch into main.
