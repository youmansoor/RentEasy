# RentEasy Mobile — Setup Guide

## Prerequisites
- **Flutter SDK**: 3.50.x (Dart 3.14+)
- **Backend**: RentEasy Backend running on port `5000` (`cd ../Backend && npm run dev`)
- **Android Studio / Xcode** (for Android Emulator or iOS Simulator)

## Installation
```bash
cd frontend-mobile
flutter pub get
```

## Running the App
### Android Emulator
The app defaults to `http://10.0.2.2:5000/api/v1` on Android:
```bash
flutter run
```

### Physical Android / iOS Device
1. Ensure your phone and development machine are on the same Wi-Fi/LAN.
2. Start the backend server.
3. Open **Profile -> API Server URL** inside the app and set `http://<YOUR_COMPUTER_LAN_IP>:5000/api/v1`.

### iOS Simulator
Defaults to `http://localhost:5000/api/v1`:
```bash
flutter run -d ios
```

## Building
### Debug APK
```bash
flutter build apk --debug
```

### Release APK
```bash
flutter build apk --release
```
