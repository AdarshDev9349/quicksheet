# PRD: Call Sheet App

**Owner:** Adarsh ·

## 1. Goal
The smallest useful call sheet: enter a shoot day, scenes and cast, then share one clean sheet that anyone can open on a phone, in time order. No sign-in.

## 2. Tech
| Part | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript 7 |
| Styling | Tailwind CSS 4 |
| Short links | Vercel Blob (`@vercel/blob`), public store |
| Drafts | `localStorage` |
| PDF | `window.print()` with A4 print styles |
| Tests | Vitest |
| Hosting | Vercel |
| Node | 20.9 or newer |

Start with `npx create-next-app@latest`, then `npm i @vercel/blob` and `npm i -D typescript@latest vitest`.

## 3. Screens

One `Editor` component and one `CallSheet` component are used on every screen size. Only the layout around them changes, at `1024px`.

### Home `/` on phones (below 1024px)
- **Top bar:** `Share link` and `Download PDF`.
- **Middle:** the call sheet (template in section 9).
- **Bottom centre, fixed:** `Create call sheet` button (`Edit` once there is data).
- Leave space under the sheet so the button never covers the last row.

**Bottom sheet (create and edit)**
- Slides up from the bottom to **65% of screen height** (`65dvh`), over a dimmed background.
- Holds the editor and scrolls inside. Closes with ✕, a tap outside, or Esc.

### Home `/` on computers (1024px and up)
Two columns filling the screen height. No bottom button and no bottom sheet.

```
+--------------------+---------------------------------------+
| Editor    [Saved]  |               [Share link] [Download] |
| Live preview       |   +-------------------------------+   |
|--------------------|   |                               |   |
| v Shoot day        |   |       call sheet (white)      |   |
| > Scenes           |   |          max 800px            |   |
| > Cast             |   |                               |   |
+--------------------+---------------------------------------+
```

- **Left:** editor panel, `clamp(360px, 31vw, 500px)` wide, with a right border.
- **Panel header** stays in place: title `Editor`, "Live preview", and a `Saved` badge after the draft is stored.
- **Right:** the sheet centred, with the two buttons aligned to its top right.
- Each column scrolls on its own.

### Editor contents
- Three collapsible cards: **Shoot day**, **Scenes**, **Cast**. Each header has an icon, a title and a chevron. Only one is open at a time.
- Scenes and cast: add, edit, delete.
- The call sheet updates as data is saved.
- First visit shows sample data marked "Sample". The form starts blank, and Share and PDF stay disabled until the required details are filled in.

### Shared sheet `/s/[id]`
- Read only, sheet centred, with `Download PDF` and a `Make your own` link.
- Unknown id: "Call sheet not found" with a link home.

## 4. Data
```ts
type Scene = { id: string; number: string; description: string; time: string }; // "HH:MM"
type CastMember = { id: string; name: string; character: string; time: string };
type CallSheet = {
  date: string;      // "YYYY-MM-DD"
  location: string;
  callTime: string;  // "HH:MM"
  scenes: Scene[];
  cast: CastMember[];
};
```
All fields are required. Scenes and cast are sorted by `time` when shown. Show times as 12-hour. Keep dates and times as plain strings to avoid timezone shifts.

## 5. Share link
1. Tap `Share link`, which sends `POST /api/sheet`.
2. The server checks the size (20,000 characters at most) and the shape of the data.
3. It saves `sheets/{id}.json` to Blob (`id` = 12 random hex characters) and returns the id.
4. The app shows the link with `Copy` and `Share` (`navigator.share` where available). A separate tap avoids phones blocking the share menu after a network wait.
5. `/s/[id]` reads the file on the server and renders the same sheet component.

- Every share makes a **new link**. Old links keep the old version.
- Show a loading state, and a clear message if saving fails.
- Anyone with the link can read the sheet, so do not ask for phone numbers.

## 6. PDF
`Download PDF` opens the print screen, where the user picks **Save as PDF**. Print only the sheet (hide buttons and the bottom sheet), on white A4, without splitting rows.

## 7. Design system

The app around the sheet is dark. **The call sheet and PDF stay white.** Spacing, shapes and components follow the reference design file. Colours and fonts are our own, and its gradient, light page and Sohne font are not used.

### Colours
| Token | Value | Use |
|---|---|---|
| `bg` | `#100f0f` | App background |
| `surface` | `#1a1919` | Cards, editor sections, bottom sheet |
| `hairline` | `#2e2c2c` | 1px card and panel borders |
| `hairline-input` | `#4a4747` | Input borders |
| `text` | `#ffffff` | Main text |
| `text-mute` | `#a8a4a4` | Helper text, labels, placeholders |
| `primary` | `#533afd` | Main button fill |
| `primary-press` | `#2e2b8c` | Pressed main button |
| `focus` | `#8b7cff` | Focus ring and focused input border |

Sheet colours: white, text `#111`, borders `#999`, accent `#c62f16`.

### Type
Headings use **Montserrat**, everything else **Poppins**. Load with `next/font/google`, weights 400 and 500 (plus 700 for sheet labels).

| Token | Font | Size / weight / line height | Use |
|---|---|---|---|
| `heading-xl` | Montserrat | 32 / 500 / 1.2 | Page title |
| `heading-lg` | Montserrat | 24 / 500 / 1.2 | Editor and bottom sheet title |
| `heading-md` | Montserrat | 16 / 500 / 1.75 | Section header |
| `body-md` | Poppins | 16 / 400 / 1.5 | Inputs, placeholders, long text |
| `body-strong` | Poppins | 16 / 500 / 1.5 | Item names |
| `button-md` | Poppins | 16 / 500 / 1.5 | Main buttons |
| `button-sm` | Poppins | 14 / 500 / 1.5 | Small buttons |

Use tabular figures (`tabular-nums`) for all times. The sheet keeps the template's smaller sizes so it fits on a phone.

### Spacing (8px base)
`2, 4, 8, 12, 16, 24, 32, 64` px. Card padding 16px on phones, 24px on computers. Gap between cards 12px. Page padding 16px on phones, 32px on computers.

### Radius
| Value | Use |
|---|---|
| 6px | Inputs |
| 8px | Alerts, list items |
| 12px | Cards, editor sections |
| 16px | Top corners of the bottom sheet |
| 9999px | All buttons and badges |

The printed call sheet keeps square table corners.

### Components
- **Primary button:** `primary` fill, white text, pill, padding 8px 16px. Used for `Share link`, `Create call sheet` and form `Save`. Only one main action is filled per area.
- **Secondary button:** transparent, 1px `hairline-input` border, white text, pill. Used for `Download PDF`, `Add scene`, `Cancel`.
- **Input:** `surface` fill, 1px `hairline-input` border, 6px radius, padding 8px 12px, `focus` border when active.
- **Card:** `surface`, 1px `hairline` border, 12px radius.
- **Badge:** pill, padding 4px 8px, 11px text ("Saved", "Sample").
- **Delete:** text button that asks for confirmation.
- **Touch targets:** buttons at least 44px high on phones, inputs at least 40px.
- **Shadow:** only on the white sheet and the bottom sheet, `0 8px 24px rgba(0,0,0,.4)`.

Define the tokens once in `globals.css` under `@theme`.

## 8. Build order and done checks

**Build order**
1. Design tokens and `CallSheet` component from the template
2. Editor, forms and draft saving, in the bottom sheet and the side panel
3. Blob share and `/s/[id]`
4. PDF print styles
5. Tests: time sorting, time formatting, data validation
6. Deploy, README, screenshots

**Done when**
- [ ] No sideways scrolling at 320px
- [ ] At 1024px and up, the editor is on the left and the preview on the right
- [ ] Top three boxes stay side by side; scenes and cast stay stacked
- [ ] A shared link opens on a second phone without sign-in
- [ ] The draft survives a page refresh
- [ ] PDF is readable and shows no buttons or editor
- [ ] Text typed by users is never run as HTML
- [ ] Tests and `next build` pass

**Not in this version:** sign-in, editing a shared link, multiple shoot days, AI paste-to-fill (planned for later).

**To submit:** live link, public GitHub repo, 1 to 5 screenshots, AI tools used and one thing fixed by hand, what was cut and what is next, hours spent.

## 9. Call sheet template
Use this HTML as the only template for the sheet. Port it to a React component with Tailwind, keeping the layout, fields and column order. Change the fonts to Montserrat and Poppins. The grey page background is replaced by the app's dark background.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Call Sheet</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; background: #d9d9d9; color: #111; padding: 20px 10px; }
  main { max-width: 800px; margin: auto; background: #fff; padding: 24px; box-shadow: 0 2px 10px #0003; }
  svg { width: 26px; height: 26px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .box { border: 1px solid #999; }
  .top { display: grid; grid-template-columns: 1fr 1.4fr 1fr; padding: 14px 0; }
  .top > div { display: flex; gap: 10px; padding: 0 14px; border-left: 1px solid #999; min-width: 0; overflow-wrap: anywhere; }
  .top > div:first-child { border-left: 0; }
  .top svg { color: #c62f16; }
  .label { color: #c62f16; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 6px; }
  .value { font-size: 14px; line-height: 1.5; }
  .big .value { font-size: 18px; }
  .columns { display: grid; grid-template-columns: 1fr; gap: 8px; margin-top: 8px; align-items: start; }
  h2 { display: flex; align-items: center; gap: 8px; font-size: 13px; text-transform: uppercase; padding: 8px 10px; border-bottom: 1px solid #999; }
  h2 svg { width: 20px; height: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #999; padding: 6px 8px; text-align: left; vertical-align: middle; overflow-wrap: anywhere; }
  th { font-size: 11px; text-transform: uppercase; text-align: center; }
  td { height: 44px; }
  tr > :first-child { border-left: 0; }
  tr > :last-child { border-right: 0; }
  thead th { border-top: 0; }
  tbody tr:last-child td { border-bottom: 0; }
  td.center { text-align: center; white-space: nowrap; }
  @media (max-width: 640px) {
    body { padding: 6px; }
    main { padding: 8px; }
    .top { padding: 10px 0; }
    .top > div { flex-direction: column; gap: 6px; padding: 0 7px; }
    .top svg { width: 20px; height: 20px; }
    .label { font-size: 10px; min-height: 2.4em; }
    .value { font-size: 12px; line-height: 1.4; }
    .big .value { font-size: 15px; }
  }
  @media print {
    @page { size: A4; margin: 10mm; }
    body { background: #fff; padding: 0; }
    main { box-shadow: none; padding: 0; max-width: none; }
    .top { grid-template-columns: 1fr 1.4fr 1fr; padding: 14px 0; }
    .top > div { flex-direction: row; gap: 10px; padding: 0 14px; }
    .top svg { width: 26px; height: 26px; }
    .label { font-size: 12px; min-height: 0; }
    .value { font-size: 14px; }
    .big .value { font-size: 18px; }
    tr { break-inside: avoid; }
  }
</style>
</head>
<body>
<main>
  <div class="box top">
    <div>
      <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 2v5M16 2v5"/></svg>
      <div><p class="label">Shooting date</p><p class="value" id="date"></p></div>
    </div>
    <div>
      <svg viewBox="0 0 24 24"><path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/></svg>
      <div><p class="label">Location / Address</p><p class="value" id="location"></p></div>
    </div>
    <div class="big">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>
      <div><p class="label">General call time</p><p class="value" id="callTime"></p></div>
    </div>
  </div>

  <div class="columns">
    <section class="box">
      <h2><svg viewBox="0 0 24 24"><path d="M3 10h18v11H3zM3 10l-1-4 17-4 1 4zM8 5l3 3M13 4l3 3"/></svg>Scenes to be shot</h2>
      <table>
        <thead><tr><th>Scene no.</th><th>Description</th><th>Time</th></tr></thead>
        <tbody id="scenes"></tbody>
      </table>
    </section>

    <section class="box">
      <h2><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c3 .5 4 3 4 6"/></svg>Actors required</h2>
      <table>
        <thead><tr><th>Actor name</th><th>Character</th><th>Call time</th></tr></thead>
        <tbody id="cast"></tbody>
      </table>
    </section>
  </div>
</main>

<script>
  // Sample data. Replace this with the data from your form.
  const sheet = {
    date: "2026-12-20",
    location: "Hill View Bungalow, 123 Green Valley Road, Lonavala, Maharashtra 410401",
    callTime: "06:00",
    scenes: [
      { number: "12A", description: "Aarav and Meera's emotional conversation on the balcony (Day)", time: "07:00" },
      { number: "12B", description: "Aarav receives a shocking phone call (Day)", time: "09:45" },
      { number: "13", description: "Family breakfast scene (Day)", time: "11:30" },
      { number: "14", description: "Aarav leaves the house in anger (Day)", time: "14:00" },
      { number: "15", description: "Meera crying alone in her room (Day)", time: "15:15" },
      { number: "16", description: "Rain sequence, Aarav drives away (Evening)", time: "17:30" }
    ],
    cast: [
      { name: "Rohit Verma", character: "Aarav", time: "06:00" },
      { name: "Tanvi Sharma", character: "Meera", time: "06:00" },
      { name: "Anil Kumar", character: "Meera's father", time: "09:00" },
      { name: "Pooja Singh", character: "Meera's mother", time: "09:00" },
      { name: "Raghav Soni", character: "Younger brother", time: "09:30" }
    ]
  };

  // "13:05" -> "1:05 PM"
  function formatTime(t) {
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  }

  // "2026-12-20" -> "Sun, 20 Dec 2026"
  function formatDate(d) {
    const [y, m, day] = d.split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString("en-IN",
      { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }

  // Sorts by time and adds one table row per item, with columns in the order given.
  // textContent keeps user input from being run as HTML.
  function fillTable(id, items, fields) {
    const body = document.getElementById(id);
    body.replaceChildren();
    const sorted = [...items].sort((a, b) => a.time.localeCompare(b.time));
    for (const item of sorted) {
      const row = body.insertRow();
      for (const field of fields) {
        const cell = row.insertCell();
        cell.textContent = field === "time" ? formatTime(item.time) : item[field];
        if (field === "time" || field === "number") cell.className = "center";
      }
    }
  }

  function render(data) {
    document.getElementById("date").textContent = formatDate(data.date);
    document.getElementById("location").textContent = data.location;
    document.getElementById("callTime").textContent = formatTime(data.callTime);
    fillTable("scenes", data.scenes, ["number", "description", "time"]);
    fillTable("cast", data.cast, ["name", "character", "time"]);
  }

  render(sheet);
</script>
</body>
</html>
```
