#!/usr/bin/env bash
# Compila noter-core para aarch64-apple-ios y deja la staticlib + cabeceras en ios/Vendor.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IOS_DIR="$ROOT/ios"
CRATE_DIR="$ROOT/crates/noter-core"
VENDOR_LIB="$IOS_DIR/Vendor/lib"
VENDOR_INCLUDE="$IOS_DIR/Vendor/include"
HEADER_DST="$IOS_DIR/Sources/CNoterCore/include"

TARGET="aarch64-apple-ios"
DEPLOYMENT_TARGET="${IPHONEOS_DEPLOYMENT_TARGET:-17.0}"

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "No se encontró '$1' en PATH." >&2
    exit 1
  }
}

# Toolchain Swift / clang de Linux (xtool + swiftly) y Rust de rustup.
if [ -f "$HOME/.cargo/env" ]; then
  # shellcheck disable=SC1091
  . "$HOME/.cargo/env"
fi
if [ -f "$HOME/.local/share/swiftly/env.sh" ]; then
  # shellcheck disable=SC1091
  . "$HOME/.local/share/swiftly/env.sh"
fi
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
export LD_LIBRARY_PATH="$HOME/.local/lib:${LD_LIBRARY_PATH:-}"

need cargo
need rustc

SWIFT_CLANG="$(ls -d "$HOME"/.local/share/swiftly/toolchains/*/usr/bin/clang 2>/dev/null | tail -n 1 || true)"
if [ -z "$SWIFT_CLANG" ]; then
  SWIFT_CLANG="$(command -v clang || true)"
fi
if [ -z "$SWIFT_CLANG" ]; then
  echo "No se encontró clang. Instala el toolchain de Swift que usa xtool." >&2
  exit 1
fi

SWIFT_AR="$(dirname "$SWIFT_CLANG")/llvm-ar"
if [ ! -x "$SWIFT_AR" ]; then
  SWIFT_AR="$(command -v llvm-ar || command -v ar)"
fi

find_sdk() {
  local candidates=(
    "${XTOOL_SDK_PATH:-}"
    "${SDKROOT:-}"
  )
  local dir
  for dir in \
    "$HOME/.swiftpm/swift-sdks" \
    "$HOME/.config/swiftpm/swift-sdks" \
    "$HOME/.local/share/swiftpm/swift-sdks" \
    "$HOME/.cache/xtool" \
    "$HOME/.config/xtool" \
    "$HOME/.local/share/xtool"
  do
    [ -d "$dir" ] || continue
    candidates+=("$dir")
  done

  local sdk=""
  local candidate
  for candidate in "${candidates[@]}"; do
    [ -n "$candidate" ] || continue
    if [ -d "$candidate/usr" ] || [ -f "$candidate/SDKSettings.json" ] || [ -d "$candidate/System" ]; then
      sdk="$candidate"
      break
    fi
    sdk="$(find "$candidate" -type d -name 'iPhoneOS.sdk' 2>/dev/null | head -n 1 || true)"
    if [ -n "$sdk" ]; then
      break
    fi
  done

  if [ -z "$sdk" ]; then
    echo "No se encontró el SDK de Darwin instalado por xtool. Ejecuta: xtool sdk install /ruta/Xcode.xip" >&2
    exit 1
  fi
  printf '%s\n' "$sdk"
}

SDK_PATH="$(find_sdk)"
echo "SDK Darwin: $SDK_PATH"
echo "clang: $SWIFT_CLANG"
echo "ar: $SWIFT_AR"

export IPHONEOS_DEPLOYMENT_TARGET="$DEPLOYMENT_TARGET"
export SDKROOT="$SDK_PATH"
export CC_aarch64_apple_ios="$SWIFT_CLANG"
export CXX_aarch64_apple_ios="${SWIFT_CLANG}++"
export AR_aarch64_apple_ios="$SWIFT_AR"
export CC="$SWIFT_CLANG"
export AR="$SWIFT_AR"
mkdir -p "$HOME/.local/bin"
ln -sfn "$SWIFT_CLANG" "$HOME/.local/bin/cc"
export CFLAGS_aarch64_apple_ios="--target=arm64-apple-ios${DEPLOYMENT_TARGET} -isysroot ${SDK_PATH} -miphoneos-version-min=${DEPLOYMENT_TARGET}"
export CARGO_TARGET_AARCH64_APPLE_IOS_LINKER="$SWIFT_CLANG"
export CARGO_TARGET_AARCH64_APPLE_IOS_RUSTFLAGS="-C link-arg=--target=arm64-apple-ios${DEPLOYMENT_TARGET} -C link-arg=-isysroot -C link-arg=${SDK_PATH}"

rustup target add "$TARGET" >/dev/null

echo "Compilando $CRATE_DIR para $TARGET (release)…"
cargo build \
  --manifest-path "$CRATE_DIR/Cargo.toml" \
  --target "$TARGET" \
  --release

LIB_SRC="$CRATE_DIR/target/$TARGET/release/libnoter_core.a"
if [ ! -f "$LIB_SRC" ]; then
  echo "No se generó $LIB_SRC" >&2
  exit 1
fi

mkdir -p "$VENDOR_LIB" "$VENDOR_INCLUDE" "$HEADER_DST"

if command -v cbindgen >/dev/null 2>&1; then
  cbindgen \
    --config "$CRATE_DIR/cbindgen.toml" \
    --crate noter-core \
    --output "$HEADER_DST/noter_core.h" \
    "$CRATE_DIR"
else
  echo "cbindgen no está en PATH; se mantiene la cabecera ya presente en $HEADER_DST/noter_core.h"
fi

cp "$HEADER_DST/noter_core.h" "$VENDOR_INCLUDE/noter_core.h"
cp "$HEADER_DST/module.modulemap" "$VENDOR_INCLUDE/module.modulemap"
cp "$LIB_SRC" "$VENDOR_LIB/libnoter_core.a"

echo "Listo:"
echo "  $VENDOR_LIB/libnoter_core.a"
echo "  $VENDOR_INCLUDE/noter_core.h"
echo "  $VENDOR_INCLUDE/module.modulemap"
