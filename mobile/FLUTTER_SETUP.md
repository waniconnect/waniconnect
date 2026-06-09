# WaniConnect Flutter Mobile App

A cross-platform matrimony platform mobile application built with Flutter, supporting both Android and iOS.

## 📱 Features

- **Authentication**: Login/Signup with phone OTP and password
- **Profile Management**: 5-step profile creation and editing
- **Search & Matching**: Browse and filter profiles with advanced search
- **Astrological Compatibility**: Kundali matching and horoscope compatibility
- **Chat System**: Real-time messaging with end-to-end encryption
- **Interactions**: Like, Interest, Shortlist, Skip, Deny mechanisms
- **Notifications**: Real-time push notifications for matches and messages
- **User Settings**: Manage privacy, preferences, and account settings

## 🛠 Tech Stack

- **Framework**: Flutter 3.x
- **Language**: Dart
- **State Management**: GetX / Provider / Riverpod
- **Local Storage**: Hive, SQLite, Secure Storage
- **API Client**: Dio with Retrofit
- **Real-time**: Socket.IO for chat
- **Encryption**: TweetNaCl for end-to-end encryption
- **Push Notifications**: Firebase Cloud Messaging
- **Maps**: Google Maps Flutter

## 📂 Project Structure

```
mobile/
├── lib/
│   ├── config/              # Configuration files
│   │   ├── app_config.dart        # App settings
│   │   ├── api_config.dart        # API endpoints
│   │   ├── routes.dart            # Route definitions
│   │   └── theme.dart             # Theme configuration
│   │
│   ├── models/              # Data models and DTOs
│   │   ├── user_model.dart
│   │   ├── profile_model.dart
│   │   ├── chat_message_model.dart
│   │   ├── kundali_match_model.dart
│   │   └── dto/                   # Data Transfer Objects
│   │
│   ├── services/            # API services layer
│   │   ├── api_client.dart        # Dio client setup
│   │   ├── interceptors.dart      # Request/response interceptors
│   │   ├── auth_service.dart
│   │   ├── profile_service.dart
│   │   ├── search_service.dart
│   │   ├── chat_service.dart
│   │   ├── interactions_service.dart
│   │   ├── notifications_service.dart
│   │   ├── kundali_service.dart
│   │   └── upload_service.dart
│   │
│   ├── repositories/        # Repository pattern implementation
│   │   ├── local/                 # Local storage
│   │   │   ├── hive_database.dart
│   │   │   └── secure_storage.dart
│   │   ├── auth_repository.dart
│   │   ├── profile_repository.dart
│   │   ├── search_repository.dart
│   │   ├── chat_repository.dart
│   │   └── notifications_repository.dart
│   │
│   ├── providers/           # State management (Provider/GetX/Riverpod)
│   │   ├── auth_provider.dart
│   │   ├── profile_provider.dart
│   │   ├── search_provider.dart
│   │   ├── chat_provider.dart
│   │   ├── notifications_provider.dart
│   │   ├── theme_provider.dart
│   │   └── locale_provider.dart
│   │
│   ├── screens/             # UI Screens
│   │   ├── splash_screen.dart
│   │   ├── auth/
│   │   │   ├── login_screen.dart
│   │   │   ├── signup_self_screen.dart
│   │   │   ├── signup_creator_screen.dart
│   │   │   ├── otp_screen.dart
│   │   │   └── forgot_password_screen.dart
│   │   ├── profile/
│   │   │   ├── profile_step1_screen.dart  (Personal info)
│   │   │   ├── profile_step2_screen.dart  (Cultural & Kundali)
│   │   │   ├── profile_step3_screen.dart  (Physical & Interests)
│   │   │   ├── profile_step4_screen.dart  (Employment)
│   │   │   ├── profile_step5_screen.dart  (Family)
│   │   │   ├── edit_profile_screen.dart
│   │   │   └── view_profile_screen.dart
│   │   ├── dashboard/
│   │   │   └── home_screen.dart
│   │   ├── search/
│   │   │   ├── search_screen.dart
│   │   │   ├── search_filter_screen.dart
│   │   │   └── profile_view_screen.dart
│   │   ├── chat/
│   │   │   ├── chat_list_screen.dart
│   │   │   └── chat_screen.dart
│   │   ├── kundali/
│   │   │   └── kundali_match_screen.dart
│   │   ├── notifications/
│   │   │   └── notifications_screen.dart
│   │   ├── settings/
│   │   │   ├── settings_screen.dart
│   │   │   └── edit_settings_screen.dart
│   │   └── favorites/
│   │       ├── favorites_screen.dart
│   │       └── interactions_history_screen.dart
│   │
│   ├── widgets/             # Reusable UI components
│   │   ├── profile_card.dart
│   │   ├── custom_button.dart
│   │   ├── custom_textfield.dart
│   │   ├── photo_gallery.dart
│   │   ├── chat_bubble.dart
│   │   ├── notification_card.dart
│   │   ├── custom_app_bar.dart
│   │   ├── bottom_navigation.dart
│   │   ├── skeleton_loader.dart
│   │   ├── step_indicator.dart
│   │   └── [other reusable widgets]
│   │
│   ├── constants/           # App constants
│   │   ├── app_constants.dart
│   │   ├── colors.dart
│   │   ├── strings.dart
│   │   └── dimensions.dart
│   │
│   ├── utils/               # Utility functions
│   │   ├── validators.dart
│   │   ├── date_time_utils.dart
│   │   ├── string_utils.dart
│   │   ├── number_utils.dart
│   │   ├── asset_paths.dart
│   │   ├── encryption_utils.dart
│   │   ├── logger.dart
│   │   └── localization/
│   │       ├── locale_keys.dart
│   │       └── translations.dart
│   │
│   ├── extensions/          # Dart extensions
│   │   ├── context_extensions.dart
│   │   ├── string_extensions.dart
│   │   ├── datetime_extensions.dart
│   │   └── widget_extensions.dart
│   │
│   └── main.dart            # App entry point
│
├── android/                 # Android native code
│   ├── app/
│   │   ├── build.gradle
│   │   └── src/main/AndroidManifest.xml
│   └── build.gradle
│
├── ios/                     # iOS native code
│   └── Podfile
│
├── test/                    # Unit and integration tests
│   ├── widget_test.dart
│   ├── services/
│   ├── utils/
│   └── models/
│
├── assets/                  # Static assets
│   ├── images/
│   ├── icons/
│   ├── animations/
│   ├── fonts/
│   └── locales/
│
├── pubspec.yaml             # Dependencies and config
├── analysis_options.yaml    # Lint rules
├── .gitignore              # Git ignore rules
└── README.md               # This file
```

## 🚀 Getting Started

### Prerequisites

- Flutter SDK 3.x or higher
- Dart SDK
- Android Studio / Xcode
- CocoaPods (for iOS)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repo-url>
   cd waniconnect/mobile
   ```

2. **Install dependencies**
   ```bash
   flutter pub get
   ```

3. **Generate code (for models, DTOs, and retrofits)**
   ```bash
   flutter pub run build_runner build --delete-conflicting-outputs
   ```

4. **Run the app**
   ```bash
   # Run on connected device/emulator
   flutter run

   # Run on specific device
   flutter run -d <device-id>

   # Run with flavor (dev/staging/prod)
   flutter run --flavor dev -t lib/main_dev.dart
   ```

## 📦 Key Dependencies

| Package | Purpose |
|---------|---------|
| `get` | State management, routing, dependency injection |
| `dio` | HTTP client for API calls |
| `retrofit` | API client generator |
| `flutter_secure_storage` | Secure token/credential storage |
| `hive` | Local database for offline data |
| `socket_io_client` | Real-time chat support |
| `firebase_messaging` | Push notifications |
| `image_picker` | Photo selection and upload |
| `google_maps_flutter` | Map display |
| `encrypt` | End-to-end chat encryption |

## 🔐 Security Features

- JWT token-based authentication
- End-to-end encrypted messages (AES-256-GCM)
- Secure token storage with flutter_secure_storage
- API request/response validation
- Certificate pinning (can be implemented)

## 🌍 Localization

The app supports multiple languages:
- English (en)
- Marathi (mr)
- More can be added in `lib/utils/localization/`

## 📱 Platform-Specific Setup

### Android

1. Update `android/app/build.gradle` with proper configuration
2. Add Firebase configuration: `google-services.json`
3. Configure Android manifest for permissions

### iOS

1. Update `ios/Podfile` with proper specifications
2. Add Firebase configuration: `GoogleService-Info.plist`
3. Configure permissions in `Info.plist`

## 🧪 Testing

```bash
# Run all tests
flutter test

# Run with coverage
flutter test --coverage

# Run specific test
flutter test test/services/auth_service_test.dart
```

## 📝 API Integration Notes

- Base URL is configured in `lib/config/api_config.dart`
- All API calls go through `lib/services/api_client.dart`
- Add interceptors in `lib/services/interceptors.dart` for token injection
- JWT token is stored securely and auto-injected in requests

## 🔄 State Management Flow

1. **Services Layer**: API calls via Dio/Retrofit
2. **Repository Layer**: Combines services and local storage
3. **Provider/Controller Layer**: Manages business logic
4. **UI Layer**: Consumes providers via GetX/Provider widgets

## 🎨 Design System

- Colors defined in `lib/constants/colors.dart`
- Dimensions/spacing in `lib/constants/dimensions.dart`
- Theme configuration in `lib/config/theme.dart`
- Reusable widgets in `lib/widgets/`

## 📚 Documentation

- Routes: See `lib/config/routes.dart` for all navigation paths
- Models: See `lib/models/` for data structure
- Services: See `lib/services/` for API endpoints

## 🐛 Troubleshooting

### Build Issues
```bash
flutter clean
flutter get pub
flutter pub run build_runner build --delete-conflicting-outputs
```

### Device Issues
```bash
flutter devices       # List connected devices
flutter doctor        # Check environment setup
```

## 📄 License

This project is private and proprietary.

## 👥 Contributing

See CONTRIBUTING.md for contribution guidelines.

---

**Last Updated**: May 2026

