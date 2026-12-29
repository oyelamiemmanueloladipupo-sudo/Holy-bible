export function generateTwaManifest(appOrigin: string) {
  const safeHost =
    appOrigin.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'holybiblekjv.app';
  const cleanOrigin = appOrigin.startsWith('http')
    ? appOrigin.replace(/\/$/, '')
    : `https://${safeHost}`;

  return {
    packageId: 'com.emmanueltech.holybiblekjv',
    host: safeHost,
    name: 'Holy Bible KJV',
    launcherName: 'Holy Bible',
    display: 'standalone',
    themeColor: '#202F4C',
    navigationColor: '#202F4C',
    backgroundColor: '#202F4C',
    enableNotifications: true,
    startUrl: '/',
    iconUrl: `${cleanOrigin}/pwa-512x512.png`,
    maskableIconUrl: `${cleanOrigin}/pwa-maskable-512x512.png`,
    splashScreenFadeOutDuration: 300,
    signingKey: {
      path: './android.keystore',
      alias: 'holy-bible-kjv-key',
    },
    appVersionName: '1.0.0',
    appVersionCode: 1,
    shortcuts: [
      {
        name: 'Read Today',
        shortName: 'Read',
        url: `${cleanOrigin}/?tab=read`,
        chosenIconUrl: `${cleanOrigin}/pwa-192x192.png`,
      },
      {
        name: 'Reading Plans',
        shortName: 'Plans',
        url: `${cleanOrigin}/?tab=plans`,
        chosenIconUrl: `${cleanOrigin}/pwa-192x192.png`,
      },
      {
        name: 'Bible Quiz',
        shortName: 'Quiz',
        url: `${cleanOrigin}/?tab=quiz`,
        chosenIconUrl: `${cleanOrigin}/pwa-192x192.png`,
      },
      {
        name: 'Search Scripture',
        shortName: 'Search',
        url: `${cleanOrigin}/?tab=search`,
        chosenIconUrl: `${cleanOrigin}/pwa-192x192.png`,
      },
    ],
    generatorApp: 'bubblewrap-cli',
    webManifestUrl: `${cleanOrigin}/manifest.webmanifest`,
    fallbackType: 'customtabs',
    features: {
      locationDelegation: {enabled: false},
      playBilling: {enabled: false},
    },
    orientation: 'portrait',
    minSdkVersion: 21,
  };
}

export function generateGithubActionsApkWorkflow(appOrigin: string): string {
  const cleanOrigin = appOrigin.startsWith('http')
    ? appOrigin.replace(/\/$/, '')
    : `https://${appOrigin}`;

  return `name: Build Holy Bible KJV Android APK

on:
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Install Bubblewrap CLI
        run: npm install -g @bubblewrap/cli

      - name: Initialize & Build Signed APK
        env:
          KEYSTORE_PASS: holybiblekjv123
        run: |
          mkdir -p android-twa && cd android-twa
          keytool -genkeypair -v -keystore android.keystore -alias holy-bible-kjv-key \\
            -keyalg RSA -keysize 2048 -validity 10000 \\
            -storepass "$KEYSTORE_PASS" -keypass "$KEYSTORE_PASS" \\
            -dname "CN=Holy Bible KJV, O=Emmanuel tech, C=NG"
          if [ -f "../twa-manifest.json" ]; then
            cp ../twa-manifest.json ./twa-manifest.json
          else
            yes "" | bubblewrap init --manifest ${cleanOrigin}/manifest.webmanifest || true
          fi
          BUBBLEWRAP_KEYSTORE_PASSWORD="$KEYSTORE_PASS" BUBBLEWRAP_KEY_PASSWORD="$KEYSTORE_PASS" bubblewrap build --skipPwaValidation

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: Holy-Bible-KJV-APK
          path: android-twa/app-release-signed.apk
`;
}

export function generateApkBuildGuide(appOrigin: string): string {
  const cleanOrigin = appOrigin.startsWith('http')
    ? appOrigin.replace(/\/$/, '')
    : `https://${appOrigin}`;

  return `# Holy Bible KJV — Android APK Packaging Guide
*App developed by Emmanuel tech*

Your app is fully configured as an installable Progressive Web App (PWA) with:
- Full app name: **Holy Bible KJV**
- Package ID: \`com.emmanueltech.holybiblekjv\`
- Open Bible launcher icons (192x192, 512x512, and safe-zone maskable 512x512 PNGs)
- Seamless royal indigo (#202F4C) splash screen & theme color
- Full offline Service Worker, IndexedDB Scripture & audio caching

## Option 1 — Fastest (No Coding, ~2 Minutes via PWABuilder)
1. First publish/share the app to get your public HTTPS URL: \`${cleanOrigin}\`
2. Open **https://www.pwabuilder.com** in your browser.
3. Paste \`${cleanOrigin}\` and click **Start**.
4. Click **Package for Stores -> Android -> Generate Package**.
5. Set Package ID to \`com.emmanueltech.holybiblekjv\` and App Name to **Holy Bible KJV**.
6. Download the ZIP, extract the signed \`.apk\`, transfer it to your Android phone, and tap **Install**.

## Option 2 — Cloud Build via GitHub Actions (No Android Studio Needed)
1. Download \`twa-manifest.json\` and \`build-android-apk.yml\` from the **Offline / Install APK** tab.
2. Put \`twa-manifest.json\` at the root of a GitHub repo and \`build-android-apk.yml\` inside \`.github/workflows/\`.
3. Open the **Actions** tab on GitHub, click **Build Holy Bible KJV Android APK -> Run workflow**.
4. Download the compiled **Holy-Bible-KJV-APK** artifact directly to your Android phone.

## Option 3 — Local Build with Google Bubblewrap CLI
\`\`\`bash
npm install -g @bubblewrap/cli
mkdir holy-bible-kjv-apk && cd holy-bible-kjv-apk
# Place the downloaded twa-manifest.json in this folder
bubblewrap build
\`\`\`
The signed APK will be output as \`app-release-signed.apk\`.

## Option 4 — Direct Install on Android Chrome (Instant, No APK File Needed)
1. Open \`${cleanOrigin}\` in **Chrome on Android**.
2. Tap **Install APK / Install App** inside the app (or Chrome menu **⋮ -> Install app**).
3. It installs directly onto your home screen with full offline Scripture, reading plans, quiz challenges, and audio support.
`;
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain') {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
