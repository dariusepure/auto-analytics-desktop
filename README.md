# Auto Analytics Pro (Desktop)

**Auto Analytics Pro** is a cross-platform desktop vehicle management and diagnostics application built with **Electron**, **React**, **TypeScript**, **Vite**, and **Firebase**. It syncs in real time with the same Cloud Firestore database and Firebase Remote Config used by the Auto Analytics Android app.

---

## Key Features

- **Authentication & Sync**
  - Email & password sign-in, account registration, password reset, and **Offline Guest Mode**.
  - **Google Sign-In via Default Browser** using a local Electron loopback OAuth flow.
- **Vehicle Fleet Management**
  - Real-time Firestore sync (`users/{uid}/cars`), instant search, and **79 car brand logos**.
  - Full-featured **Add / Edit Car** split-view form covering *Identity*, *Engine & Transmission*, *Dimensions & Chassis*, and *Safety & Equipment*.
  - **Import Photo & Import PDF** powered by **Gemini AI** to automatically extract vehicle specs from registration certificates, invoices, or technical sheets.
- **Ergonomic Desktop Car Details**
  - **Technical Sheet:** Displays completed vehicle specifications with dedicated field icons.
  - **Mileage History:** Interactive SVG line/area chart with hover tooltips, tracked distance stats, and log history.
  - **Inspection, Insurance & Vignette:** Automatic validity and expiration status badges.
  - **Fuel Consumption, Service History & Tire Management:** Dedicated views with **+ Add** forms synced to Firestore subcollections.
- **Virtual Mechanic (AI Chat)**
  - Context-aware AI mechanic per vehicle (using car specs, latest mileage, maintenance, and fuel logs), with persistent chat history stored in Firestore (`diagnosis`) and model/API key managed via **Firebase Remote Config**.
- **Personalization**
  - **Dark / Light Mode** with persistent preference.
  - **Measurement Units:** Switch between **Metric** (`km`, `km/h`, `L/100km`) and **Imperial** (`mi`, `mph`, `mpg`).
  - **Multi-Language:** Full **English** and **Romanian** UI support.

---

## Tech Stack

- **Desktop Runtime:** Electron (`^31.0.0`) & `electron-builder` (`^24.13.3`)
- **Frontend:** React (`^18.3.1`), TypeScript (`^5.4.5`), React Router (`^7.18.7`), Lucide React (`^0.395.0`)
- **Build Tool:** Vite (`^5.2.13`) with `vite-plugin-electron`
- **Backend & AI:** Firebase (`^10.14.1` — Auth, Cloud Firestore, Remote Config, Analytics) & Google Gemini API

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Firebase:**
   - Update `src/firebase.ts` with your Firebase Web App configuration.
   - Publish `gemini_api_key` (and optionally `gemini_model_name`, `gemini_temperature`, `gemini_prompt`) in **Firebase Console → Remote Config** (or set a local override key in **Settings**).

3. **Run in development mode:**
   ```bash
   npm run dev
   ```

4. **Build Windows executable:**
   ```bash
   npm run build
   ```
   The packaged output is generated in the `release/` directory.

---

Developed by [Darius DevWorks](https://dariusdevworks.com)
