# 🐸 Frogger – Classic Arcade & Story Mode (Android)

**Frogger** is an Android action-arcade game featuring **Classic Mode (50 levels)** and **Story Mode (5 Chapters, 25 horizontal side-scrolling missions)** with boss battles, left-flank enemy waves, customizable touch controls, daily missions/achievements, and a sanctuary rescue adventure.

Developed by **Krishna Patil Rajput**.

---

## ✨ Features

- 🎮 **Classic Mode**: 50 playable top-down levels across 5 difficulty tiers with enemies, bosses, shooting, power-ups, coins, and 360° touch controls.
- 📖 **Story Mode**: 5 Chapters & 25 horizontal side-scrolling missions with smooth scrolling cameras, floating river rafts, left-approaching enemies, special attacks (`⚡`), chapter bosses, and sequential progression saved separately from Classic Mode:
  - **Chapter 1: The Lost Forest** — Missions 1–5 (Boss: *Bramblefang*)
  - **Chapter 2: Dangerous River** — Missions 6–10 (Boss: *Riptide Leviathan*)
  - **Chapter 3: City Escape** — Missions 11–15 (Boss: *Cyber-Croak MK-II*)
  - **Chapter 4: Dark Swamp** — Missions 16–20 (Boss: *Mireheart Lich*)
  - **Chapter 5: The Final Journey** — Missions 21–25 (Final Boss: *Croakzilla, Shadow Emperor*)
- 🐾 **Animal Rescue Sanctuary**: Rescue 5 companions during Story Mode milestones.
- 🎁 **Daily Missions & Daily Achievements**: Refreshed every day with bonus coins.
- 📱 **Android Responsive Touch Controls**: Virtual joystick, swipe, button, or combined modes, left/right-handed layouts, adjustable opacity/size, and haptic feedback.

---

## 📱 How to Run This Game on Your Android Phone

You can play and test the game on your Android phone in **two ways**:

### Option A: Play Instantly in Your Android Phone Browser (Fastest)

1. Clone the repository and install dependencies on your computer:
   ```bash
   git clone https://github.com/Krishna67890/frogger-story-mode-Levels-Source-Code.git
   cd frogger-story-mode-Levels-Source-Code
   npm install
   ```
2. Start the development server (already bound to all network interfaces on port `3000`):
   ```bash
   npm run dev
   ```
3. Find your computer's local Wi-Fi IP address:
   - **Windows**: Open Command Prompt and run `ipconfig` (look for `IPv4 Address`, e.g., `192.168.1.42`).
   - **Mac / Linux**: Run `hostname -I` or `ipconfig getifaddr en0`.
4. Connect your **Android phone to the same Wi-Fi network**, open **Chrome on Android**, and visit:
   ```text
   http://<YOUR_PC_IP>:3000
   ```
   *(Optional: Tap **⋮ → Add to Home screen** in Chrome to launch it full-screen like an installed Android app.)*

---

### Option B: Build & Install Native Android APK on Your Phone (Capacitor + Android Studio)

#### Requirements
- **Node.js 18+** and **npm**
- **Android Studio** (with Android SDK & Platform-Tools / `adb`)
- An **Android phone** with **Developer Options → USB Debugging** enabled

#### Steps
1. Install packages and build the production web bundle:
   ```bash
   npm install
   npm run build
   ```
2. Sync the compiled `dist/` bundle into the native Capacitor Android project:
   ```bash
   npx cap sync android
   ```
3. **Run directly from Android Studio**:
   - Open the Android project:
     ```bash
     npx cap open android
     ```
   - Connect your Android phone to your PC via USB (accept the *"Allow USB debugging"* prompt on your phone).
   - Select your connected Android device in Android Studio's toolbar and click **Run (▶)**.
4. **Or build & install a Debug APK via command line**:
   ```bash
   cd android
   ./gradlew assembleDebug
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```
   *(On Windows PowerShell/CMD use `gradlew.bat assembleDebug`.)*

---

## 🔒 Security & Signing Reminder

- Never commit keystores (`*.jks`, `*.keystore`), `keystore.properties`, passwords, or built `.apk` / `.aab` packages to Git.
- Use `keystore.properties.example` as a local template only when creating your own private release build locally.

---

## 🛠️ Technology Stack

- TypeScript & React 19
- Vite & Tailwind CSS
- HTML5 Canvas 2D Game Engines (Classic + Story Side-Scroller)
- Capacitor Android (`com.krishna.frogger`)

---

## 👨‍💻 Developer

**Krishna Patil Rajput** (`Krish Root Labs`)
- GitHub: https://github.com/Krishna67890
- Portfolio: https://krishna-patil-rajput.vercel.app
- LinkedIn: https://www.linkedin.com/in/krishna-patil-rajput-b66b03340

All rights reserved © Krishna Patil Rajput.
