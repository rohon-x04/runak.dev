# PixelPort

A responsive, black-and-red storefront prototype for discovering games and apps. It includes a featured release, category filters, search, and sample listings.

## Run locally

Open `index.html` in a browser. The project is plain HTML, CSS, and JavaScript; no build step or dependencies are required.

## Downloads

The catalog includes sample listings and owner-uploaded entries stored in the browser's IndexedDB. Each listing has a detail page with platform, description, download information, and version history. Re-uploading the same name, type, and platform creates a new version on the existing listing; previous release files remain available in its release history.

This storage is local to one browser and device, not published for other visitors. A production owner panel needs authenticated server-side storage and real, authorized release files.
