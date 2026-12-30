# Eriten

Full **Ebiten v2-compatible** 2D game engine for [ErisScript](https://github.com/ErisScript/erisscript), written in **pure ErisScript** (zero C code, zero `unsafe` blocks) on top of [`eris-wgpu`](https://github.com/ErisScript/eris-wgpu) (`wgpu-native` / WebGPU).

Eriten は [ErisScript](https://github.com/ErisScript/erisscript) 向けに **Ebiten v2** の主要機能群を移植した 2D ゲームエンジンです。描画レイヤーは独立ライブラリ [`eris-wgpu`](https://github.com/ErisScript/eris-wgpu)（**`wgpu-native` / WebGPU**）へ分離されており、Eriten 本体は **pure ErisScript**（C コード・`unsafe` ゼロ）で実装されています。

![Eriten wgpu-native Arcade Demo](docs/images/eriten_wgpu_demo.png)

## Architecture / アーキテクチャ

```text
Your Game (ErisScript)
  └── eriten (pure ErisScript: Game, text/v2 AA TTF, vector, colorm, audio/wav, inpututil, PNG)
        └── eris-wgpu (WebGPU 2D renderer: 13 Blends, ColorM, DrawTriangles, Custom WGSL Shaders)
              └── wgpu-native (v29, Vulkan / Metal / DX12)
```

## Features / 移植済み機能

- **`ebiten` Core** — `Game` & `GameWithLayoutF` interfaces, `RunGameOptions` (`headless`), `Image` / `subImage` / `writePixels` / `readPixels`, `GeoM`, `ColorScale`, `Color` / `colorHex`, `Rect`, **all 13 `Blend` modes**, `FILTER_NEAREST` / `FILTER_LINEAR`, `ADDRESS_CLAMP_TO_ZERO` / `REPEAT` / `CLAMP_TO_EDGE`, `drawTriangles`, custom WGSL `Shader` (`newShader`, `drawRectShader`, `drawTrianglesShader`, up to **4 texture slots** `tex0..tex3`), live OS window + swapchain (`eris-wgpu` v0.2.0), cursor/TPS controls, and `drawCallCount` profiling.
- **`colorm`** — 5×4 `ColorM` affine color matrix (`concat`, `scale`, `translate`, `rotateHue`, `changeHSV`, `invert`, `monochrome`, `sepia`, `apply`, GPU `drawImageWithColorM` & `drawTrianglesWithColorM`).
- **`text/v2`** — Pure ErisScript TrueType (`.ttf`) SFNT parser + 8× vertical × analytic horizontal **anti-aliased** scanline rasterizer with **batched GPU glyph atlas** (`textDraw` renders multi-line text in **1 GPU draw call**!), `GoTextFaceSource`, `GoTextFace`, `loadDefaultBoldFont`, `loadDefaultSansFont`, `loadDefaultMonoFont`, `loadDefaultJapaneseFont`, `textAdvance`, `textMeasure`, `textDraw`, `ALIGN_START` / `ALIGN_CENTER` / `ALIGN_END`, kerning, `cmap` Format 4 & 12, composite glyphs.
- **`vector`** — `VectorPath` (`moveTo`, `lineTo`, `quadTo`, `cubicTo`, `arc`, `close`), ear-clipping concave/convex `fillPath`, `strokePath` (Butt/Round/Square caps, Miter/Bevel/Round joins), plus SDF rounded rects, circles, and capsule lines.
- **`input` / `inpututil`** — Keyboard (`appendPressedKeys`, `appendJustPressedKeys`, `appendJustReleasedKeys`, `appendInputChars`, `keyPressDuration`), Mouse & Wheel, Touch (`appendTouchIDs`, `touchPosition`, `touchDuration`), and Gamepad (`appendGamepadIDs`, axes, buttons) — wired to live OS window events when running windowed.
- **`audio` / `audio/wav`** — `AudioContext`, `AudioPlayer` mixing, RIFF/WAVE 16-bit PCM `encodeWav` / `decodeWav`, and procedural SFX (`generateTone`, `generateLaserSfx`, `generateExplosionSfx`).
- **`ebitenutil`** — `debugPrint`, `debugPrintAt`, `debugPrintAtColor`, `saveImageAsPNG`, `newImageFromPNG`, and `newImageFromFile` (pure ErisScript PNG encode + RFC 1950/1951 inflate decode).

## Install / インストール

```bash
eris search eriten
eris install eriten
```

Build the native bridge from the installed [`eris-wgpu`](https://github.com/ErisScript/eris-wgpu) package and [`wgpu-native`](https://github.com/gfx-rs/wgpu-native/releases) (`v29.0.1.1`):

```bash
export WGPU_NATIVE_DIR=/path/to/wgpu-native
export WGPU_PKG_DIR="${ERIS_HOME:-$HOME/.eris}/store/registry/eris-wgpu-0.2.0"
bash "$WGPU_PKG_DIR/native/build.sh" /tmp/liberis_wgpu.a
```

## Build & Run / ビルドと実行

```bash
# Run full unit & GPU integration tests
eris build tests/test_eriten.ers --release \
  -I "$WGPU_NATIVE_DIR/include" -I "$WGPU_PKG_DIR/native" \
  -L "$WGPU_NATIVE_DIR/lib" -L /tmp \
  --link eris_wgpu --link wgpu_native \
  -o /tmp/test_eriten
LD_LIBRARY_PATH="$WGPU_NATIVE_DIR/lib" /tmp/test_eriten

# Run the arcade demo (writes docs/images/eriten_wgpu_demo.png)
eris build examples/arcade_demo.ers --release \
  -I "$WGPU_NATIVE_DIR/include" -I "$WGPU_PKG_DIR/native" \
  -L "$WGPU_NATIVE_DIR/lib" -L /tmp \
  --link eris_wgpu --link wgpu_native \
  -o /tmp/arcade_demo
LD_LIBRARY_PATH="$WGPU_NATIVE_DIR/lib" /tmp/arcade_demo docs/images/eriten_wgpu_demo.png
```

## Quick Start / クイックスタート

```ts
import {
  Game, Image, rgb, VectorPath, fillPath,
  loadDefaultBoldFont, GoTextFace, newGoTextFace, TextDrawOptions, textDraw, ALIGN_CENTER,
  runGameHeadless, shutdownGraphics,
} from "eriten";

class MyGame implements Game {
  face: GoTextFace = newGoTextFace(loadDefaultBoldFont(), 24.0);
  frame: int = 0;

  update(): bool {
    this.frame = this.frame + 1;
    return true;
  }

  draw(screen: Image): void {
    screen.fill(rgb(15, 23, 42));
    const tri = new VectorPath();
    tri.moveTo(160.0, 60.0).lineTo(220.0, 160.0).lineTo(100.0, 160.0).close();
    fillPath(screen, tri, rgb(244, 63, 94), true);

    const opts = new TextDrawOptions();
    opts.geoM.translate(160.0, 200.0);
    opts.primaryAlign = ALIGN_CENTER;
    opts.colorScale.scaleWithColor(rgb(248, 250, 252));
    textDraw(screen, `Eriten Frame ${this.frame}`, this.face, opts);
  }

  layout(outsideWidth: int, outsideHeight: int): [int, int] {
    return [320, 240];
  }
}

const screen = runGameHeadless(new MyGame(), 30);
screen.savePNG("out.png");
screen.dispose();
shutdownGraphics();
```

## License / ライセンス

MIT — Copyright (c) 2026 ErisScript Organization
