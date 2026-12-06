# BonafideDesk — Automatic College Bonafide Certificate Generator

Official college office portal and offline Android app for generating, previewing, printing, and archiving Bonafide Certificates.

## Live Web App & Android APK

- **Live Web App (GitHub Pages)**: [https://gopidaliyarams-source.github.io/bonafide-generator/](https://gopidaliyarams-source.github.io/bonafide-generator/)
- **Download Android APK**: [BonafideDesk.apk (Latest Release)](https://github.com/gopidaliyarams-source/bonafide-generator/releases/latest/download/BonafideDesk.apk) · [All Releases](https://github.com/gopidaliyarams-source/bonafide-generator/releases)

## Features

- **Single Certificate Generator (`/`)**: Live A4 official certificate preview with automatic `S/o` / `D/o` and pronoun resolution, sequential reference numbering, PDF export (`pdf-lib`), and direct A4 printing.
- **Bulk CSV Upload (`/bulk`)**: Upload student `.csv` rosters with row validation, downloadable sample template, sequential batch generation, and `.zip` export of all PDFs (`jszip`).
- **Issued Register (`/history`)**: Searchable/filterable archive stored locally on-device with preview modal, PDF re-export, and multi-select `.zip` export.
- **Letterhead & Seal Settings (`/settings`)**: Customize university/college names, address, contact info, Principal details, and upload logo/seal/signature PNGs.
- **Android APK Support**: Built as a Next.js static export wrapped with Capacitor (`@capacitor/android`, `@capacitor/filesystem`, `@capacitor/share`) for offline use on Android devices.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build Android APK

```bash
npm run build:apk
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
