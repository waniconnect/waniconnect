# WaniConnect Flutter Project - Complete Folder Tree

```
waniconnect/
│
└── mobile/                                    # Flutter Mobile App Root
    ├── pubspec.yaml                          # Dependencies & Project Config
    ├── pubspec.lock                          # Locked dependency versions
    ├── analysis_options.yaml                 # Dart linting configuration
    ├── .gitignore                            # Git ignore patterns
    ├── setup.sh                              # Linux/Mac setup script
    ├── setup.bat                             # Windows setup script
    │
    ├── README.md                             # Quick reference guide
    ├── FLUTTER_SETUP.md                      # Detailed setup instructions
    ├── PROJECT_STRUCTURE.md                  # Architecture documentation
    ├── IMPLEMENTATION_SUMMARY.md             # Complete summary
    │
    ├── lib/                                  # Dart Source Code
    │   ├── main.dart                         # App entry point
    │   │
    │   ├── config/                           # Configuration Layer
    │   │   ├── app_config.dart               # App settings & constants
    │   │   ├── api_config.dart               # API endpoints configuration
    │   │   ├── routes.dart                   # Navigation routes
    │   │   └── theme.dart                    # Material theme (light/dark)
    │   │
    │   ├── services/                         # API Service Layer
    │   │   ├── api_client.dart               # Dio HTTP client setup
    │   │   ├── interceptors.dart             # Request/response interceptors
    │   │   ├── auth_service.dart             # Auth API endpoints
    │   │   ├── profile_service.dart          # Profile API endpoints
    │   │   ├── search_service.dart           # Search API endpoints
    │   │   ├── chat_service.dart             # Chat API endpoints
    │   │   ├── interactions_service.dart     # Interactions API endpoints
    │   │   ├── notifications_service.dart    # Notifications API endpoints
    │   │   ├── kundali_service.dart          # Kundali matching API
    │   │   └── upload_service.dart           # File upload API
    │   │
    │   ├── models/                           # Data Models Layer
    │   │   ├── user_model.dart               # User data model
    │   │   ├── profile_model.dart            # Complete profile model
    │   │   ├── profile_photo_model.dart      # Profile photo model
    │   │   ├── profile_education_model.dart  # Education details model
    │   │   ├── profile_employment_model.dart # Employment details model
    │   │   ├── profile_family_model.dart     # Family details model
    │   │   ├── chat_conversation_model.dart  # Chat conversation model
    │   │   ├── chat_message_model.dart       # Chat message model
    │   │   ├── notification_model.dart       # Notification model
    │   │   ├── kundali_match_model.dart      # Kundali match model
    │   │   ├── interaction_model.dart        # User interaction model
    │   │   └── dto/                          # Data Transfer Objects
    │   │       ├── login_dto.dart
    │   │       ├── signup_dto.dart
    │   │       ├── profile_step_dto.dart
    │   │       ├── search_query_dto.dart
    │   │       └── chat_message_dto.dart
    │   │
    │   ├── repositories/                     # Repository Layer (Data Access)
    │   │   ├── auth_repository.dart          # Auth data repository
    │   │   ├── profile_repository.dart       # Profile data repository
    │   │   ├── search_repository.dart        # Search data repository
    │   │   ├── chat_repository.dart          # Chat data repository
    │   │   ├── notifications_repository.dart # Notifications repository
    │   │   └── local/                        # Local Storage
    │   │       ├── hive_database.dart        # Hive database helper
    │   │       └── secure_storage.dart       # Secure credential storage
    │   │
    │   ├── providers/                        # State Management Layer
    │   │   ├── auth_provider.dart            # Authentication state
    │   │   ├── profile_provider.dart         # Profile state
    │   │   ├── search_provider.dart          # Search state
    │   │   ├── chat_provider.dart            # Chat state
    │   │   ├── notifications_provider.dart   # Notifications state
    │   │   ├── interactions_provider.dart    # Interactions state
    │   │   ├── theme_provider.dart           # Theme (dark/light) state
    │   │   └── locale_provider.dart          # Localization state
    │   │
    │   ├── screens/                          # UI Screens Layer
    │   │   ├── splash_screen.dart            # Splash / Boot screen
    │   │   │
    │   │   ├── auth/                         # Authentication Screens
    │   │   │   ├── login_screen.dart
    │   │   │   ├── signup_self_screen.dart
    │   │   │   ├── signup_creator_screen.dart
    │   │   │   ├── otp_screen.dart
    │   │   │   └── forgot_password_screen.dart
    │   │   │
    │   │   ├── profile/                      # Profile Management Screens
    │   │   │   ├── profile_step1_screen.dart (Personal Information)
    │   │   │   ├── profile_step2_screen.dart (Cultural & Kundali)
    │   │   │   ├── profile_step3_screen.dart (Physical & Interests)
    │   │   │   ├── profile_step4_screen.dart (Employment)
    │   │   │   ├── profile_step5_screen.dart (Family)
    │   │   │   ├── edit_profile_screen.dart
    │   │   │   └── view_profile_screen.dart
    │   │   │
    │   │   ├── dashboard/                    # Dashboard Screens
    │   │   │   └── home_screen.dart
    │   │   │
    │   │   ├── search/                       # Search & Discovery Screens
    │   │   │   ├── search_screen.dart
    │   │   │   ├── search_filter_screen.dart
    │   │   │   └── profile_view_screen.dart
    │   │   │
    │   │   ├── chat/                         # Chat Screens
    │   │   │   ├── chat_list_screen.dart
    │   │   │   └── chat_screen.dart
    │   │   │
    │   │   ├── kundali/                      # Astrological Matching Screens
    │   │   │   └── kundali_match_screen.dart
    │   │   │
    │   │   ├── notifications/                # Notification Screens
    │   │   │   └── notifications_screen.dart
    │   │   │
    │   │   ├── settings/                     # Settings Screens
    │   │   │   ├── settings_screen.dart
    │   │   │   └── edit_settings_screen.dart
    │   │   │
    │   │   └── favorites/                    # Saved Items Screens
    │   │       ├── favorites_screen.dart
    │   │       └── interactions_history_screen.dart
    │   │
    │   ├── widgets/                          # Reusable UI Components
    │   │   ├── profile_card.dart             # Profile card widget
    │   │   ├── custom_button.dart            # Styled button
    │   │   ├── custom_textfield.dart         # Text input field
    │   │   ├── custom_app_bar.dart           # Custom app bar
    │   │   ├── bottom_navigation.dart        # Bottom nav bar
    │   │   ├── photo_gallery.dart            # Photo gallery viewer
    │   │   ├── chat_bubble.dart              # Chat message bubble
    │   │   ├── notification_card.dart        # Notification item
    │   │   ├── skeleton_loader.dart          # Loading placeholder
    │   │   ├── step_indicator.dart           # Multi-step form indicator
    │   │   ├── rating_widget.dart            # Star rating widget
    │   │   ├── image_picker_widget.dart      # Image selection
    │   │   ├── range_slider.dart             # Range input slider
    │   │   └── multi_select_chip.dart        # Multi-select chips
    │   │
    │   ├── constants/                        # App Constants
    │   │   ├── app_constants.dart            # General constants
    │   │   ├── colors.dart                   # Color palette
    │   │   ├── strings.dart                  # String literals
    │   │   └── dimensions.dart               # Spacing & sizes
    │   │
    │   ├── utils/                            # Utility Functions
    │   │   ├── validators.dart               # Validation functions
    │   │   ├── date_time_utils.dart          # Date/time helpers
    │   │   ├── string_utils.dart             # String manipulation
    │   │   ├── number_utils.dart             # Number formatting
    │   │   ├── asset_paths.dart              # Asset path constants
    │   │   ├── encryption_utils.dart         # Encryption/decryption
    │   │   ├── logger.dart                   # App logging utility
    │   │   └── localization/                 # i18n Support
    │   │       ├── locale_keys.dart          # Translation keys
    │   │       └── translations.dart         # Translation implementation
    │   │
    │   └── extensions/                       # Dart Extensions
    │       ├── context_extensions.dart       # BuildContext helpers
    │       ├── string_extensions.dart        # String utilities
    │       ├── datetime_extensions.dart      # DateTime utilities
    │       └── widget_extensions.dart        # Widget utilities
    │
    ├── android/                              # Android Native Code
    │   ├── app/
    │   │   ├── build.gradle                  # App-level build config
    │   │   └── src/main/
    │   │       ├── AndroidManifest.xml       # App permissions & activities
    │   │       ├── java/com/waniconnect/MainActivity.kt
    │   │       └── res/
    │   ├── build.gradle                      # Project-level build config
    │   └── gradle.properties
    │
    ├── ios/                                  # iOS Native Code
    │   ├── Podfile                           # CocoaPods configuration
    │   ├── Runner.xcworkspace/
    │   ├── Runner/
    │   │   ├── Info.plist                    # iOS app configuration
    │   │   ├── GeneratedPluginRegistrant.h
    │   │   ├── GeneratedPluginRegistrant.m
    │   │   └── [Swift native code]
    │   └── .gitignore
    │
    ├── web/                                  # Web Support (Optional)
    │   ├── index.html
    │   ├── manifest.json
    │   └── favicon.png
    │
    ├── test/                                 # Testing
    │   ├── widget_test.dart                  # Widget tests
    │   ├── services/
    │   │   └── auth_service_test.dart
    │   ├── utils/
    │   │   └── validators_test.dart
    │   ├── models/
    │   │   └── models_test.dart
    │   └── README.md                         # Testing guide
    │
    └── assets/                               # Static Assets
        ├── images/                           # PNG, JPG, WebP images
        ├── icons/                            # Icon assets
        ├── animations/                       # Lottie/GIF animations
        ├── fonts/                            # Custom fonts
        └── locales/                          # i18n JSON translations
            ├── en.json
            └── mr.json
```

## 📊 Directory Count Summary

```
Folders Created:     25+
├── lib/             10 main folders
├── lib/screens/     9 sub-folders
├── lib/models/      1 dto folder
├── android/         2 folders
├── ios/             1 folder
├── test/            3 sub-folders
└── assets/          5 sub-folders

Files Created:       75+
├── Dart Files:      57
├── Config Files:    6
├── Test Files:      4
├── Platform Files:  4
├── Scripts:         2
├── Docs:            3
└── Asset Placeholders: Many
```

## 🏗️ Architecture at a Glance

```
┌─────────────────────────────────────┐
│ UI Layer                            │
│ ├── 25+ Screens                     │
│ ├── 14 Reusable Widgets             │
│ └── Theme & Navigation              │
└────────┬────────────────────────────┘
         │
┌────────▼────────────────────────────┐
│ State Management (Providers)        │
│ ├── Auth, Profile, Chat             │
│ ├── Search, Notifications           │
│ ├── Theme, Locale                   │
│ └── Interactions                    │
└────────┬────────────────────────────┘
         │
┌────────▼────────────────────────────┐
│ Repository Layer                    │
│ ├── Auth Repository                 │
│ ├── Profile Repository              │
│ ├── Chat Repository                 │
│ ├── Local Storage (Hive)            │
│ └── Secure Storage                  │
└────────┬────────────────────────────┘
         │
┌────────▼────────────────────────────┐
│ Service Layer                       │
│ ├── API Client (Dio)                │
│ ├── Auth Service                    │
│ ├── Profile Service                 │
│ ├── Chat Service                    │
│ ├── Search Service                  │
│ ├── Kundali Service                 │
│ └── Notifications Service           │
└────────┬────────────────────────────┘
         │
┌────────▼────────────────────────────┐
│ Data Layer                          │
│ ├── 11 Data Models                  │
│ ├── 5 DTOs                          │
│ └── Backend API                     │
└─────────────────────────────────────┘
```

## 🎯 Quick Navigation

| Feature | Location |
|---------|----------|
| **Auth** | `lib/screens/auth/`, `lib/services/auth_service.dart` |
| **Profile** | `lib/screens/profile/`, steps 1-5 screens |
| **Search** | `lib/screens/search/`, `lib/services/search_service.dart` |
| **Chat** | `lib/screens/chat/`, `lib/services/chat_service.dart` |
| **Kundali** | `lib/screens/kundali/`, `lib/services/kundali_service.dart` |
| **Notifications** | `lib/screens/notifications/`, `lib/services/notifications_service.dart` |
| **Settings** | `lib/screens/settings/` |
| **Models** | `lib/models/` (11 models + 5 DTOs) |
| **State** | `lib/providers/` (8 providers) |
| **Styling** | `lib/constants/colors.dart`, `lib/config/theme.dart` |
| **i18n** | `lib/utils/localization/` |

---

**Total Size**: 75+ files across 25+ folders
**Status**: ✅ Ready for development
**Architecture**: Clean Architecture with Repository Pattern

