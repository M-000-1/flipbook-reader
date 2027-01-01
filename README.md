# Flipbook Reader Studio

An Android-first, local-first PDF flipbook reader designed for GitHub Pages and a ₹0 hosting budget.

## Available features

- Import multiple PDF files and keep them in this browser's IndexedDB storage.
- Realistic page-turn reader using PDF.js and StPageFlip.
- Dark/light theme, responsive bookshelf, search, favorites, and grid/list views.
- Per-book bookmarks, notes, last-read position, and reading history.
- In-book text search with page navigation (selectable PDF text only).
- Reading timer and configurable daily goals, with per-book/date reading logs.
- Reading statistics, browser-storage estimate, PDF export, and JSON backup/restore for reading metadata.
- PWA install support and service-worker caching for use after the first successful online visit.
- On-device study helper: passage matching, extractive summary, topic context, and practice prompts from selectable PDF text.

## Important limitations

- **No cloud sync:** PDFs and reading data stay in the current browser/device. GitHub Pages does not provide a private database or account sync.
- **No scanned-PDF OCR:** image-only scanned pages do not provide searchable text.
- **Not generative AI:** the study helper retrieves passages and creates extractive study aids locally; it is not an AI chatbot.
- **Offline first-use:** open the site online once and allow the app shell and reader libraries to cache before relying on offline use.
- **Backup:** JSON backup includes reading metadata, bookmarks, notes, and logs, but not the PDF files. Export or keep original PDFs separately.
- **Storage:** browser storage can be cleared by device/browser settings; keep independent copies of important files.

## Website

Open [Flipbook Reader](https://m-000-1.github.io/flipbook-reader/) in Android Chrome. Use **Add PDF books** to import books. Open a book to access its reader tools, including bookmarks, notes, timer, search, sound, and the local study helper.

## Install as an app

Open the website in Chrome. If the install prompt is not offered, open Chrome's ⋮ menu and choose **Install app** or **Add to Home screen**.

## Android APK

The repository includes a GitHub Actions workflow that builds a debug APK when Android project files change or when manually run. The APK loads the hosted website, so its first launch requires an internet connection. It is a debug build, not a Play Store release.
