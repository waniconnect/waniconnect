@echo off
REM WaniConnect Flutter Mobile App - Setup Script (Windows)
REM This script initializes the Flutter environment and generates required code

echo.
echo ========================================================
echo  WaniConnect Flutter Mobile App - Setup Script (Windows)
echo ========================================================
echo.

REM Check Flutter installation
echo [*] Checking Flutter installation...
flutter --version >nul 2>&1
if errorlevel 1 (
    echo [X] Flutter is not installed. Please install Flutter SDK from https://flutter.dev
    exit /b 1
)

for /f "delims=" %%i in ('flutter --version') do set VERSION=%%i
echo [OK] %VERSION%
echo.

REM Install dependencies
echo [*] Installing dependencies...
call flutter pub get
if errorlevel 1 (
    echo [X] Failed to install dependencies
    exit /b 1
)
echo [OK] Dependencies installed
echo.

REM Generate code
echo [*] Generating code (models, DTOs, services)...
call flutter pub run build_runner build --delete-conflicting-outputs
if errorlevel 1 (
    echo [X] Failed to generate code
    exit /b 1
)
echo [OK] Code generation complete
echo.

REM Run formatter
echo [*] Formatting code...
call dart format lib test
echo [OK] Code formatted
echo.

REM Run analyzer
echo [*] Running code analysis...
call flutter analyze
echo [OK] Analysis complete
echo.

echo.
echo ========================================================
echo  Setup Complete!
echo ========================================================
echo.
echo You can now run:
echo.
echo   flutter run                 - Run on connected device
echo   flutter run -d [device-id]  - Run on specific device
echo   flutter devices              - List available devices
echo   flutter test                - Run tests
echo.
pause

