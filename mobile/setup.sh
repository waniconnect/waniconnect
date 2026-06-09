#!/bin/bash
# WaniConnect Flutter Mobile App - Setup Script
# This script initializes the Flutter environment and generates required code

set -e

echo "🚀 WaniConnect Flutter Mobile App - Setup Script"
echo "=================================================="
echo ""

# Check Flutter installation
echo "📋 Checking Flutter installation..."
if ! command -v flutter &> /dev/null; then
    echo "❌ Flutter is not installed. Please install Flutter SDK from https://flutter.dev"
    exit 1
fi

echo "✅ Flutter version: $(flutter --version | head -n 1)"
echo ""

# Navigate to mobile directory
cd "$(dirname "$0")" || exit 1

# Install dependencies
echo "📦 Installing dependencies..."
flutter pub get
echo "✅ Dependencies installed"
echo ""

# Generate code
echo "🔨 Generating code (models, DTOs, services)..."
flutter pub run build_runner build --delete-conflicting-outputs
echo "✅ Code generation complete"
echo ""

# Run formatter
echo "📐 Formatting code..."
dart format lib test
echo "✅ Code formatted"
echo ""

# Run analyzer
echo "🔍 Running code analysis..."
flutter analyze
echo "✅ Analysis complete"
echo ""

echo "✨ Setup complete! You can now run:"
echo ""
echo "   flutter run                 # Run on connected device"
echo "   flutter run -d <device-id>  # Run on specific device"
echo "   flutter devices              # List available devices"
echo "   flutter test                # Run tests"
echo ""

