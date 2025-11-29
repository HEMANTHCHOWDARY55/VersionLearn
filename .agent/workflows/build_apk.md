---
description: Build and share Android APK
---

# How to Build and Share Android APK

Follow these steps to generate an APK file that you can share with your friends.

## Prerequisites
1.  **EAS CLI**: Ensure you have the EAS CLI installed.
    ```bash
    npm install -g eas-cli
    ```
2.  **Expo Account**: You need an Expo account. If you don't have one, sign up at [expo.dev](https://expo.dev/signup).

## Steps

### 1. Login to EAS
Run the following command and log in with your Expo credentials:
```bash
eas login
```

### 2. Configure Project (Already Done)
I have already created the `eas.json` file for you with a `preview` profile configured to generate an APK.

### 3. Build the APK
Run the build command:
```bash
eas build -p android --profile preview
```

### 4. Wait for Build
-   The command will upload your project to Expo's build servers.
-   It may ask you to generate a new Keystore. Select **Yes** (or "Generate new keystore").
-   Wait for the build to finish. This can take 10-20 minutes.

### 5. Download and Share
-   Once finished, the terminal will show a link to download the `.apk` file.
-   Download this file and share it with your friends via WhatsApp, Telegram, or Google Drive.
-   They can install it on their Android devices (they may need to enable "Install from Unknown Sources").

## Troubleshooting
-   **Build Failed?** Check the error logs provided in the link. Common issues are related to missing assets or configuration errors.
-   **Login Issues?** Try `eas logout` and then `eas login` again.
