````md
# Sitemap Explorer Desktop

A desktop application for analyzing website sitemap structures on macOS.  
Built with **Electron**, **Next.js**, and **React**, this app helps you inspect sitemap content for **Shopify**, **WordPress**, and other websites in a simple desktop interface.

![Platform](https://img.shields.io/badge/platform-macOS-lightgrey)
![Electron](https://img.shields.io/badge/Electron-Desktop-blue)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![React](https://img.shields.io/badge/React-18-blue)
![TailwindCSS](https://img.shields.io/badge/Tailwind-3.3-38bdf8)

---

## Overview

**Sitemap Explorer Desktop** is a macOS desktop tool that fetches and analyzes website sitemap data and shows category-based URL counts in a clean dashboard.

It supports:

- **Shopify websites**
- **WordPress websites**
- other sites with accessible sitemap files

The app automatically:
- finds the main sitemap
- detects child sitemaps
- categorizes them
- removes duplicates
- shows category totals
- exports results as **JSON** or **CSV**

---

## Key Features

- **Desktop app for macOS**
- **Shopify + WordPress sitemap support**
- **Automatic sitemap detection**
  - `sitemap.xml`
  - `sitemap_index.xml`
  - `wp-sitemap.xml`
- **Duplicate handling**
- **Dynamic stats cards**
  - only categories with actual counts are shown
- **Detailed sitemap table**
- **JSON export**
- **CSV export**
- **Custom macOS app icon**
- **DMG build support for internal testing**

---

## Supported Categories

The app groups sitemap data into these internal categories:

- `products`
- `collections`
- `blogs`
- `pages`
- `other`

### Display labels

#### Shopify websites
- Products
- Collections
- Blogs
- Pages

#### WordPress websites
- Products
- Collections / Categories
- Blogs / Posts / News
- Pages

Only categories with actual counts are displayed in the dashboard.

---

## Tech Stack

### Desktop
- **Electron**

### Frontend
- **Next.js 14**
- **React 18**
- **Tailwind CSS**
- **ShadCN UI**
- **Lucide React**

### Sitemap Analysis
- **Axios**
- **xml2js**

### Build / Packaging
- **electron-builder**

---

## Project Structure

```bash
sitemap-explorer/
├── app/
│   ├── globals.css
│   ├── layout.js
│   └── page.js
├── build/
│   └── icon.icns
├── components/
│   └── ui/
├── electron/
│   ├── main.mjs
│   └── preload.cjs
├── lib/
│   ├── analyze-sitemap.mjs
│   └── utils.js
├── out/
├── dist/
├── next.config.js
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── README.md
````

---

## How It Works

The app uses this flow:

1. User enters a website URL
2. Electron desktop app sends the request through IPC
3. Shared sitemap analysis logic runs from:

   * `lib/analyze-sitemap.mjs`
4. The app:

   * fetches the sitemap
   * parses XML
   * detects platform
   * categorizes sitemap types
   * removes duplicates
5. Results are shown in the desktop UI

---

## Installation

### Requirements

* **Node.js 18+**
* **npm**
* **macOS** for DMG build

### Install dependencies

```bash
npm install
```

---

## Development

### Run web mode

```bash
npm run dev
```

### Run desktop mode

```bash
npm run dev:desktop
```

This starts:

* the Next.js dev server
* the Electron desktop window

---

## Build for Desktop

### Build static web output

```bash
npm run build:web
```

### Build packaged mac app folder

```bash
npm run app:dir
```

This creates a packaged app inside:

```bash
dist/mac/
```

### Build DMG

```bash
npm run dist:mac
```

This creates a DMG file inside:

```bash
dist/
```

Example output:

```bash
dist/Sitemap Explorer-0.1.0.dmg
```

---

## Internal Testing on Another Mac

This app is currently intended for **internal testing**.

Since the DMG is **unsigned / not notarized**, macOS may show a warning on another Mac.

### If macOS blocks the app

Use one of these options:

* **Right click the app > Open**
* Or go to:

  * **System Settings**
  * **Privacy & Security**
  * **Open Anyway**

---

## How to Use

1. Open the desktop app
2. Enter a website URL
3. Click **Generate Report**
4. Review:

   * category cards
   * sitemap details table
5. Export data as:

   * **JSON**
   * **CSV**

---

## Example Use Cases

* Analyze Shopify store structure
* Check WordPress blog and page sitemap counts
* Compare content distribution across sites
* Export sitemap data for internal SEO review
* Quickly inspect raw sitemap links from the desktop app

---

## Available Scripts

```bash
npm run dev
```

Runs Next.js in browser dev mode

```bash
npm run dev:desktop
```

Runs the Electron desktop app in development

```bash
npm run build:web
```

Builds static web output

```bash
npm run app:dir
```

Builds packaged mac app folder

```bash
npm run dist:mac
```

Builds a macOS DMG

```bash
npm run lint
```

Runs lint checks

---

## Troubleshooting

### App opens but styling is missing

Make sure:

* `next.config.js` uses static export
* production build was recreated
* packaged app was rebuilt after changes

### Generate Report does nothing

Check:

* `electron/preload.cjs` exists
* `electron/main.mjs` uses the correct preload file
* IPC bridge is working

### Build fails

Try:

```bash
rm -rf dist out .next
npm install
npm run build:web
```

### DMG builds but app is blocked on another Mac

This is expected for internal unsigned builds.
Use:

* right click > Open
* or Privacy & Security > Open Anyway

---

## Notes

* This project is currently configured for **desktop use**
* The app uses **shared sitemap logic** from `lib/analyze-sitemap.mjs`
* The packaged app runs through **Electron**
* Static build output is used for the desktop renderer

---

## Future Improvements

* Code signing
* Notarization
* Windows build support
* Auto-update support
* Better logging
* Enhanced reporting UI
* Advanced sitemap filtering
* Save report history locally

---

## Author

**Hamza Zahid**

---
