# QuickSheet — Call Sheet App

A minimal call sheet builder: enter a shoot day, scenes, and cast with live preview, export to A4 PDF, and share a read-only link that anyone can open on a phone without signing in.

## Features

- **Live A4 Preview:** Fixed A4 call sheet layout (`794px × 1123px`) that scales cleanly to fit phones (`320px+`) and desktops (`1024px+`).
- **Responsive Editor:**
  - **Mobile (`<1024px`):** `65dvh` bottom sheet with step-by-step section navigation (`Shoot day`, `Scenes`, `Cast`) and a back button.
  - **Desktop (`1024px+`):** Two-column layout with a fixed left editor panel and a scrollable centered sheet preview.
- **Custom Date, Time & Location Pickers:**
  - Calendar popover date picker and 12-hour time picker (`AM`/`PM`) stored as plain `"YYYY-MM-DD"` and `"HH:MM"` strings to avoid timezone shifts.
  - Split location input: optional free-text **Flat / Building / Landmark** paired with **Area / City** autocomplete powered by Photon (`photon.komoot.io` via `/api/places`).
- **Time-Sorted Sheet:** Scenes and cast are sorted chronologically by time and displayed in 12-hour format.
- **Draft Persistence:** Saved entries persist in `localStorage` across refreshes.
- **Shareable Links (`/s/[id]`):** Saves validated call sheets (`<= 20,000` chars) to a public Vercel Blob store (`sheets/{id}.json`) with a 12-character hex ID, `Copy`, and Web Share API support.
- **A4 PDF Export:** `Download PDF` uses `window.print()` with `@media print` A4 styles, hiding editor controls and buttons.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19
- **Language:** TypeScript 7
- **Styling:** Tailwind CSS 4 (`Montserrat` & `Poppins` via `next/font/google`)
- **Storage:** Vercel Blob (`@vercel/blob`, public store) + `localStorage` for drafts
- **Location Autocomplete:** Photon (`https://photon.komoot.io/api/`)

## Project Structure

```text
app/
  api/
    places/route.ts        # Photon location autocomplete proxy
    sheet/route.ts         # Validates & saves call sheet JSON to Vercel Blob
  s/[id]/page.tsx          # Read-only shared call sheet page
  globals.css              # @theme design tokens, dark scrollbars, A4 print styles
  layout.tsx               # Montserrat & Poppins fonts + root layout
  page.tsx                 # Home route
components/
  callsheet-template/
    A4Frame.tsx            # Proportional A4 screen scaler & print wrapper
    ClassicTemplate.tsx    # Call sheet layout template
    index.tsx              # CallSheet component export
  DatePicker.tsx           # Calendar popover date picker
  Editor.tsx               # Shoot day, scenes, and cast editor
  HomeClient.tsx           # Responsive home layout, draft saving, share & print actions
  LocationInput.tsx        # Photon-backed area/city combobox
  PrintButton.tsx          # Client print trigger for /s/[id]
  TimePicker.tsx           # 12-hour popover time picker
lib/
  callsheet-fields/
    index.ts               # Barrel export
    sample.ts              # Sample & empty call sheet data
    types.ts               # CallSheet, Scene, and CastMember types
    validation.ts          # Date/time formatting, sorting, and schema validation
  places.ts                # Photon GeoJSON response formatter
```

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run the development server:

   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

> **Note:** To use **Share link** (`/api/sheet` and `/s/[id]`) locally, link a Vercel project with a **Public** Blob store and pull environment variables (`BLOB_READ_WRITE_TOKEN`):
>
> ```bash
> npx vercel link
> npx vercel env pull .env.local
> ```

## Deploy on Vercel

1. Import this repository in [Vercel](https://vercel.com/new) and deploy.
2. In your Vercel project, go to **Storage → Create Database → Blob**, select **Public** access, and connect it to the project (sets `BLOB_READ_WRITE_TOKEN`).
3. Redeploy so the production build picks up `BLOB_READ_WRITE_TOKEN`.
