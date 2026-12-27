# 🏎️ Auto Analytics (Desktop)
**The Ultimate Desktop Companion for Your Vehicle Management with AI Integration**

---

## 🌟 Key Features

### 🤖 AI-Powered Intelligence
- **Smart Diagnosis (Virtual Mechanic)**: Persistent chat with an expert AI car mechanic powered by **Google Gemini** and synced with your vehicle's cloud history.
  - **History Persistence**: Conversations are saved per car in **Cloud Firestore** (`diagnosis`) and kept in chronological order across Desktop and Android.
  - **Context-Aware**: The AI uses your vehicle's technical specs, latest mileage, recent maintenance, and fuel logs to deliver tailored advice.
  - **Clean Readable Formatting**: Responses render headings and highlights cleanly without raw Markdown clutter.
- **AI Document Scanning**: Extract technical specifications directly from vehicle documents (registration certificates, invoices, technical sheets).
  - **Flexible Input**: Import documents via **Photo** or **PDF** files.
  - **Manual Data Confirmation**: Review and select which scanned fields (VIN, Make, Model, Year, Engine specs, etc.) to apply before saving.

### 🛠️ Comprehensive Vehicle Management
- **Exhaustive Technical Profiles**: Organize every vehicle across **Identity**, **Performance**, **Dimensions**, and **Safety**, complete with **79 car brand logos** and clean VIN tracking.
- **Advanced Search & Sorting**: Instantly filter your fleet by **Make**, **Model**, **License Plate**, **VIN**, or **Fuel Type**, and sort by name, year, or power.
- **Full CRUD History Submodules**: View, add, edit, and delete records across **Mileage History**, **Inspection**, **Insurance**, **Vignette**, **Fuel Consumption**, **Service History**, and **Tire Management**, backed by non-blocking confirmation dialogs.
- **Smart Mileage History**: Track odometer progression with an interactive **SVG line/area chart**, hover tooltips, and rollback/future-date validation.
- **Android-Aligned Fuel & Maintenance**:
  - **Fuel Consumption**: Uses the same full-tank-to-full-tank algorithm as the Android app, computing per-fill-up consumption, overall average consumption, and total fuel used.
  - **Service History & Tires**: Includes the full Android catalog of **25 service operations** (localized in EN/RO) and **30 tire brands** plus custom entry support.

### 🔐 Secure Access & Cloud Sync
- **Real-Time Cloud Firestore Sync**: Shares the exact same **Firebase Firestore** collections (`users/{uid}/cars`) and **Firebase Remote Config** parameters as the Android app.
- **Modern Authentication**: Sign in with Email/Password or **Google Sign-In** (with account selection), reset passwords, or explore in **Offline Guest Mode**.

### 🌓 Premium UI/UX
- **Adaptive Desktop Workspace**: Clean Dark & Light themes with persistent preferences and responsive split-view layouts.
- **Global Unit System**: Full support for **Metric** (`km`, `km/h`, `L/100km`, `L`, `kg`, `mm`) and **Imperial** (`mi`, `mph`, `mpg`, `gal`, `lbs`, `in`) units.
- **Multi-Language Support**: Full localization for **English** and **Romanian** with persistent user preference storage.

---

## 🛠️ Tech Stack

| Category | Technology |
| :--- | :--- |
| **Desktop Runtime** | **Tauri v2** (Rust + native WebView2 / WebKitGTK) |
| **UI Framework** | **React 18** + **TypeScript 5.4** + **Lucide Icons** |
| **Build Tool** | **Vite 5** |
| **Routing** | **React Router 7** |
| **AI Integration** | **Google Gemini REST API** + **Firebase Remote Config** |
| **Cloud Backend** | **Firebase** (Authentication, Cloud Firestore, Remote Config, Analytics) |
| **Charts** | **Custom Interactive SVG Charts** |
| **Packaging** | **Windows NSIS Installer (`.exe`) & Linux Debian (`.deb`)** |

---

## 🚀 Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Firebase:**
   - Update `src/firebase.ts` with your Firebase Web App configuration.
   - Publish `gemini_api_key` (and optionally `gemini_model_name`, `gemini_temperature`, `gemini_prompt`) in **Firebase Console → Remote Config** (or set a local override key in **Settings**).

3. **Run in development mode:**
   ```bash
   npm run tauri:dev
   ```

4. **Build desktop installer:**
   ```bash
   npm run tauri:build
   ```
   The packaged installer is generated in `src-tauri/target/release/bundle/`.

---

## ⚖️ License

Copyright © 2026 **Darius Epure ([Darius DevWorks](https://dariusdevworks.com))**

This project is licensed under the **GNU General Public License v3**.  
You are free to use, modify, and distribute this software under the terms of the GPL v3, ensuring that all derivative works remain open source under the same license.

---
*Developed by Darius DevWorks - Empowering drivers with data-driven vehicle maintenance.*
