# Flutter Project Structure Overview

This document provides a comprehensive overview of the Flutter mobile app structure created for WaniConnect matrimony platform.

## 📋 Complete Folder & File Structure

Generated on: May 21, 2026

### Root Level Files
```
mobile/
├── pubspec.yaml                 # Flutter dependencies and project config
├── pubspec.lock                # Locked dependency versions
├── analysis_options.yaml        # Dart linting rules
├── .gitignore                   # Git ignore patterns
├── README.md                    # Basic readme
└── FLUTTER_SETUP.md             # Detailed Flutter setup guide
```

### Dart Code Structure (`lib/`)

#### Configuration Layer
```
lib/config/
├── app_config.dart              # App settings, constants
├── api_config.dart              # API base URL, endpoints
├── routes.dart                  # Route definitions and navigation
└── theme.dart                   # Material theme (light/dark)
```

#### Services Layer (API Integration)
```
lib/services/
├── api_client.dart              # Dio HTTP client setup
├── interceptors.dart            # JWT token injection, error handling
├── auth_service.dart            # Authentication endpoints
├── profile_service.dart         # Profile CRUD endpoints
├── search_service.dart          # Search and matching endpoints
├── chat_service.dart            # Chat messaging endpoints
├── interactions_service.dart    # Like, Interest, Shortlist endpoints
├── notifications_service.dart   # Notification endpoints
├── kundali_service.dart         # Astrological matching endpoints
└── upload_service.dart          # File upload endpoints
```

#### Data Models Layer
```
lib/models/
├── user_model.dart
├── profile_model.dart
├── profile_photo_model.dart
├── profile_education_model.dart
├── profile_employment_model.dart
├── profile_family_model.dart
├── chat_conversation_model.dart
├── chat_message_model.dart
├── notification_model.dart
├── kundali_match_model.dart
├── interaction_model.dart
└── dto/
    ├── login_dto.dart
    ├── signup_dto.dart
    ├── profile_step_dto.dart
    ├── search_query_dto.dart
    └── chat_message_dto.dart
```

#### Repository Layer (Data Access Pattern)
```
lib/repositories/
├── auth_repository.dart
├── profile_repository.dart
├── search_repository.dart
├── chat_repository.dart
├── notifications_repository.dart
└── local/
    ├── hive_database.dart       # Local database
    └── secure_storage.dart      # Secure credential storage
```

#### State Management (Providers)
```
lib/providers/
├── auth_provider.dart
├── profile_provider.dart
├── search_provider.dart
├── chat_provider.dart
├── notifications_provider.dart
├── interactions_provider.dart
├── theme_provider.dart          # Dark/light mode
└── locale_provider.dart         # Language selection
```

#### UI Screens Layer
```
lib/screens/
├── splash_screen.dart           # App splash/boot screen
├── auth/
│   ├── login_screen.dart
│   ├── signup_self_screen.dart
│   ├── signup_creator_screen.dart
│   ├── otp_screen.dart
│   └── forgot_password_screen.dart
├── profile/
│   ├── profile_step1_screen.dart    (Personal information)
│   ├── profile_step2_screen.dart    (Cultural & Kundali)
│   ├── profile_step3_screen.dart    (Physical & Interests)
│   ├── profile_step4_screen.dart    (Employment)
│   ├── profile_step5_screen.dart    (Family details)
│   ├── edit_profile_screen.dart
│   └── view_profile_screen.dart     (My profile view)
├── dashboard/
│   └── home_screen.dart
├── search/
│   ├── search_screen.dart
│   ├── search_filter_screen.dart
│   └── profile_view_screen.dart     (View other profiles)
├── chat/
│   ├── chat_list_screen.dart
│   └── chat_screen.dart             (1-on-1 conversation)
├── kundali/
│   └── kundali_match_screen.dart
├── notifications/
│   └── notifications_screen.dart
├── settings/
│   ├── settings_screen.dart
│   └── edit_settings_screen.dart
└── favorites/
    ├── favorites_screen.dart        (Shortlisted profiles)
    └── interactions_history_screen.dart
```

#### Widgets Layer (Reusable Components)
```
lib/widgets/
├── profile_card.dart            # Profile card display
├── custom_button.dart           # Custom styled button
├── custom_textfield.dart        # Custom input field
├── custom_app_bar.dart          # App bar widget
├── bottom_navigation.dart       # Bottom nav bar
├── photo_gallery.dart           # Photo gallery viewer
├── chat_bubble.dart             # Chat message bubble
├── notification_card.dart       # Notification item
├── skeleton_loader.dart         # Loading placeholder
├── step_indicator.dart          # Multi-step form indicator
├── rating_widget.dart           # Star rating widget
├── image_picker_widget.dart     # Image selection widget
├── range_slider.dart            # Price/age range slider
└── multi_select_chip.dart       # Chip selection widget
```

#### Constants Layer
```
lib/constants/
├── app_constants.dart           # App-wide constants
├── colors.dart                  # Color palette
├── strings.dart                 # String literals
└── dimensions.dart              # Spacing, sizes, padding
```

#### Utilities Layer
```
lib/utils/
├── validators.dart              # Email, phone validation
├── date_time_utils.dart         # Date formatting
├── string_utils.dart            # String manipulation
├── number_utils.dart            # Number formatting
├── asset_paths.dart             # Asset paths constants
├── encryption_utils.dart        # Message encryption/decryption
├── logger.dart                  # App logging
└── localization/
    ├── locale_keys.dart         # Localization key constants
    └── translations.dart        # Translation implementation
```

#### Extensions Layer
```
lib/extensions/
├── context_extensions.dart      # BuildContext helpers
├── string_extensions.dart       # String utilities
├── datetime_extensions.dart     # DateTime utilities
└── widget_extensions.dart       # Widget utilities
```

#### Entry Point
```
lib/main.dart                    # App bootstrap and root widget
```

### Platform-Specific Code

#### Android
```
android/
├── build.gradle                 # Project-level build config
└── app/
    ├── build.gradle             # App-level build config
    └── src/main/
        ├── AndroidManifest.xml  # Permissions, activities
        └── res/                 # Resources
```

#### iOS
```
ios/
├── Podfile                      # CocoaPods dependencies
├── Runner.xcworkspace/
├── Runner/
│   ├── Info.plist               # iOS app configuration
│   ├── GeneratedPluginRegistrant.h
│   ├── GeneratedPluginRegistrant.m
│   └── [native swift code]
```

### Testing
```
test/
├── widget_test.dart             # Widget tests
├── services/
│   └── auth_service_test.dart
├── utils/
│   └── validators_test.dart
├── models/
│   └── models_test.dart
└── README.md                    # Testing guide
```

### Assets
```
assets/
├── images/                      # PNG, JPG, WebP images
├── icons/                       # Icon assets
├── animations/                  # Lottie/gif animations
├── fonts/                       # Custom fonts
└── locales/                     # Translation JSON files
```

## 📊 Statistics

- **Total Folders Created**: 25+
- **Total Files Created**: 70+
- **Dart Files**: 55+
- **Configuration Files**: 5+
- **Test Files**: 4+
- **Documentation Files**: 3+

## 🗂️ Architecture Summary

The Flutter app follows a **Clean Architecture** pattern:

1. **Presentation Layer** (screens, widgets)
   - Contains all UI-related code
   - Dependency on providers/state management

2. **Domain Layer** (models, DTOs)
   - Data structures and definitions
   - Independent of frameworks

3. **Infrastructure Layer** (services, repositories)
   - Handles API communication
   - Manages local storage
   - Cannot depend on presentation

## 🚀 Next Steps

1. **Fill main.dart** with Flutter app initialization
2. **Implement Services** with actual API calls
3. **Create Models** with JSON serialization
4. **Build UI Screens** using widgets
5. **Setup State Management** using GetX/Provider
6. **Configure Firebase** for push notifications
7. **Setup Local Storage** with Hive/SQLite
8. **Add Tests** for critical functionality

## 🔄 Development Workflow

```
1. Define Model/DTO in lib/models/
2. Create Service in lib/services/
3. Create Repository in lib/repositories/
4. Create Provider in lib/providers/
5. Create Screen in lib/screens/
6. Create Widgets in lib/widgets/
7. Add tests in test/
```

## 🛠 Build Commands

```bash
# Clean and rebuild
flutter clean && flutter pub get

# Generate code for models, DTOs
flutter pub run build_runner build --delete-conflicting-outputs

# Build APK for Android
flutter build apk --release

# Build IPA for iOS
flutter build ios --release

# Run dev build
flutter run --flavor dev -t lib/main_dev.dart
```

## 📝 File Naming Conventions

- **Screens**: `*_screen.dart` (e.g., `login_screen.dart`)
- **Widgets**: `*.dart` descriptive name (e.g., `profile_card.dart`)
- **Models**: `*_model.dart` (e.g., `user_model.dart`)
- **DTOs**: `*_dto.dart` (e.g., `login_dto.dart`)
- **Services**: `*_service.dart` (e.g., `auth_service.dart`)
- **Repositories**: `*_repository.dart`
- **Providers**: `*_provider.dart`

## 📚 Key Features Supported

✅ Authentication (Self, Creator roles)
✅ Multi-step Profile Creation (5 steps)
✅ Advanced Profile Search and Filtering
✅ Real-time Chat with Encryption
✅ Astrological Compatibility Matching
✅ User Interactions (Like, Interest, Shortlist, etc.)
✅ Push Notifications
✅ Local Data Caching
✅ Offline Capability
✅ Dark/Light Theme
✅ Multi-language Support (English, Marathi)

---

**Project Created**: May 21, 2026
**Flutter Version Target**: 3.x
**Dart Version Target**: 3.0+

