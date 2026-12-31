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

## Install (Zero C Compiler Required / C コンパイル不要)

```bash
eris search eriten
eris install eriten

WGPU_PKG_DIR="${ERIS_HOME:-$HOME/.eris}/store/registry/eris-wgpu-0.3.0"
bash "$WGPU_PKG_DIR/scripts/fetch-prebuilt.sh"
```

## Quick Start / 最小サンプル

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

## Build & Run / ビルドと実行

```bash
# Unit & GPU integration tests (no C compilation required)
eris build tests/test_eriten.ers --release \
  -I "$WGPU_PKG_DIR/native" -I "$WGPU_PKG_DIR/native/vendor" \
  -L "$WGPU_PKG_DIR/prebuilt/linux-x86_64" \
  --link eris_wgpu --link wgpu_native \
  -o /tmp/test_eriten
LD_LIBRARY_PATH="$WGPU_PKG_DIR/prebuilt/linux-x86_64" /tmp/test_eriten

# Arcade demo (writes docs/images/eriten_wgpu_demo.png)
eris build examples/arcade_demo.ers --release \
  -I "$WGPU_PKG_DIR/native" -I "$WGPU_PKG_DIR/native/vendor" \
  -L "$WGPU_PKG_DIR/prebuilt/linux-x86_64" \
  --link eris_wgpu --link wgpu_native \
  -o /tmp/arcade_demo
LD_LIBRARY_PATH="$WGPU_PKG_DIR/prebuilt/linux-x86_64" /tmp/arcade_demo docs/images/eriten_wgpu_demo.png
```

## Complete API Reference / 全エクスポート API 一覧

### 1. Graphics Lifecycle, Window & Timing

| Symbol | Description |
| --- | --- |
| `initGraphics(): void` / `shutdownGraphics(): void` | `eris-wgpu` バックエンドを初期化 / 解放 |
| `printAdapter(): void` / `adapterInfo(): string` | GPU アダプタ情報を表示 / 文字列で取得 |
| `flush(): void` | 保留中の GPU 描画コマンドをフラッシュ |
| `drawCallCount(): int` / `resetDrawCallCount(): void` | ドローコール数計測 / リセット |
| `setWindowSize(w, h)` / `windowSize(): [int, int]` | ウィンドウサイズを設定 / 取得 |
| `setWindowTitle(title)` / `windowTitle(): string` | ウィンドウタイトルを設定 / 取得 |
| `setWindowResizable(v)` / `isWindowResizable(): bool` | リサイズ可否を設定 / 取得 |
| `setFullscreen(v)` / `isFullscreen(): bool` | フルスクリーン設定 / 取得 |
| `setVsyncEnabled(v)` / `isVsyncEnabled(): bool` | VSync 設定 / 取得 |
| `setCursorMode(mode)` / `cursorMode(): int` | カーソル表示モードを設定 / 取得 |
| `setCursorShape(shape)` / `cursorShape(): int` | カーソル形状を設定 / 取得 |
| `deviceScaleFactor(): float64` | HiDPI スケール係数を取得 |
| `setScreenClearedEveryFrame(v)` / `isScreenClearedEveryFrame(): bool` | 毎フレーム自動クリアの有効/無効 |
| `setTPS(t)` / `tps(): int` | 目標ロジック更新頻度（TPS）を設定 / 取得 |
| `actualTPS(): float64` / `actualFPS(): float64` / `tickCount(): int` | 実測 TPS・FPS・累計 tick 数を取得 |

### 2. Color, Geometry, Transforms & Shaders

| Symbol | Description |
| --- | --- |
| `Color` / `rgba(r, g, b, a)` / `rgb(r, g, b)` / `colorHex(hex)` | RGBA 色（0–255 / `#rrggbb[aa]`） |
| `Rect` / `rect(x, y, w, h)` | 整数矩形領域 |
| `GeoM` | 2D アフィン変換行列（`translate`, `scale`, `rotate`, `concat`, `reset`, `apply`） |
| `ColorScale` | RGBA 乗算カラースケール（`scale`, `scaleAlpha`, `scaleWithColor`, `reset`） |
| `ColorM` | 5×4 アフィンカラー行列（`concat`, `scale`, `translate`, `rotateHue`, `changeHSV`, `invert`, `monochrome`, `sepia`, `apply`） |
| `Vertex` | `drawTriangles` 用頂点（`dstX`, `dstY`, `srcX`, `srcY`, `colorR..A`） |
| `Shader` / `newShader(wgslBody: string)` | カスタム WGSL フラグメントシェーダ（最大 4 テクスチャスロット） |
| `DrawImageOptions` / `DrawImageWithColorMOptions` | 画像描画オプション（`geoM`, `colorScale`, `blend`, `filter`） |
| `DrawTrianglesOptions` | 三角形メッシュ描画オプション（`address`, `blend`, `filter`） |
| `DrawRectShaderOptions` / `DrawTrianglesShaderOptions` | シェーダ描画オプション（`geoM`, `uniforms`, `images[0..3]`） |

### 3. Images & Drawing

| Symbol | Description |
| --- | --- |
| `Image` / `newImage(w, h)` / `newImageFromRGBA(w, h, bytes)` | オフスクリーン GPU 画像（`fill`, `clear`, `set`, `writePixels`, `readPixels`, `subImage`, `drawImage`, `drawTriangles`, `drawRectShader`, `savePNG`, `dispose`） |
| `drawImageWithColorM(dst, src, cm, opts?)` | 5×4 `ColorM` 適用画像描画 |
| `drawTrianglesWithColorM(dst, vertices, indices, src?, cm, opts?)` | 5×4 `ColorM` 適用三角形メッシュ描画 |

### 4. Vector Paths & 2D Shapes (`vector`)

| Symbol | Description |
| --- | --- |
| `VectorPath` | ベクタパス構築（`moveTo`, `lineTo`, `quadTo`, `cubicTo`, `arc`, `close`） |
| `StrokeOptions` | ストローク設定（幅・LineCap・LineJoin・MiterLimit） |
| `fillPath(dst, path, clr, antiAlias)` | 凹凸多角形の耳刈りテッセレーション塗りつぶし |
| `strokePath(dst, path, strokeOpts?, clr, antiAlias)` | ポリライン／ベクタパス輪郭描画（Butt/Round/Square、Miter/Bevel/Round） |
| `drawFilledRect(dst, x, y, w, h, clr)` / `strokeRect(dst, x, y, w, h, sw, clr)` | 矩形塗りつぶし / 枠線描画 |
| `drawRoundedRect(...)` | 角丸矩形 SDF 描画 |
| `drawFilledCircle(dst, cx, cy, r, clr)` / `strokeCircle(dst, cx, cy, r, sw, clr)` | 円塗りつぶし / 円弧枠線描画 |
| `drawLine(dst, x0, y0, x1, y1, width, clr)` | アンチエイリアス線分描画 |

### 5. Text Rendering (`text/v2` — Pure ErisScript AA TrueType)

| Symbol | Description |
| --- | --- |
| `FontMetrics` | フォントメトリクス（`height`, `ascent`, `descent`, `xHeight`） |
| `GoTextFaceSource` / `newGoTextFaceSource(ttfBytes)` | `.ttf` バイト列から SFNT フォントソースを作成 |
| `loadFontFile(path)` | ファイルから TrueType フォントを読込 |
| `loadDefaultSansFont()` / `loadDefaultBoldFont()` | OS 標準サンセリフ / ボールドフォントを読込 |
| `loadDefaultMonoFont()` / `loadDefaultJapaneseFont()` | OS 標準等幅 / 日本語フォントを読込 |
| `GoTextFace` / `newGoTextFace(source, size)` | サイズ指定フォントフェイス |
| `TextDrawOptions` | 描画オプション（`geoM`, `colorScale`, `primaryAlign`, `lineSpacing`） |
| `textAdvance(str, face): float64` | 1 行の送り幅を計測 |
| `textMeasure(str, face, lineSpacing): [float64, float64]` | 複数行テキストの幅・高さを計測 |
| `textDraw(dst, str, face, opts?)` | バッチ化グリフアトラスで複数行 AA テキストを高速描画（1 ドローコール） |

### 6. Input (`input` / `inpututil`)

| Category | Exported Functions & Constants |
| --- | --- |
| **Keyboard** | `setKeyState`, `isKeyPressed`, `isKeyJustPressed`, `isKeyJustReleased`, `keyPressDuration`, `appendPressedKeys`, `appendJustPressedKeys`, `appendJustReleasedKeys`, `pushInputChars`, `appendInputChars` / Constants: `KEY_A..KEY_Z`, `KEY_TAB`, `KEY_ENTER`, `KEY_ESCAPE`, `KEY_BACKSPACE`, `KEY_LEFT/RIGHT/UP/DOWN`, `KEY_SHIFT`, `KEY_CONTROL`, `KEY_ALT` |
| **Mouse & Wheel** | `setMousePosition`, `cursorPosition`, `setWheel`, `wheel`, `setMouseButtonState`, `isMouseButtonPressed`, `isMouseButtonJustPressed`, `isMouseButtonJustReleased`, `mouseButtonPressDuration` / Constants: `MOUSE_BUTTON_LEFT`, `MOUSE_BUTTON_MIDDLE`, `MOUSE_BUTTON_RIGHT` |
| **Touch** | `setTouchState`, `appendTouchIDs`, `touchPosition`, `isTouchJustPressed`, `isTouchJustReleased`, `touchDuration` |
| **Gamepad** | `setGamepadConnected`, `appendGamepadIDs`, `gamepadAxisCount`, `setGamepadAxis`, `gamepadAxisValue`, `setGamepadButtonState`, `isGamepadButtonPressed`, `isGamepadButtonJustPressed` / Constants: `GAMEPAD_BUTTON_A/B/X/Y/LB/RB/LT/RT/BACK/START` |
| **Frame Advance** | `advanceInputFrame(): void` — 入力エッジ状態（JustPressed / JustReleased）を次フレームへ更新 |

### 7. Audio (`audio` / `audio/wav`)

| Symbol | Description |
| --- | --- |
| `AudioContext` / `newAudioContext(sampleRate)` | サンプルレート管理コンテキストとプレイヤー生成 |
| `AudioPlayer` | 再生・音量・停止・PCM ミキシング |
| `encodeWav(pcm, sampleRate, channels): uint8[]` | float64 PCM を 16-bit RIFF/WAVE へエンコード |
| `decodeWav(bytes): [float64[], int, int]` | WAV バイト列を `[pcm, sampleRate, channels]` へデコード |
| `generateTone(freq, durationSec, sampleRate, waveKind): float64[]` | 波形指定でトーン生成 |
| `generateLaserSfx(sampleRate)` / `generateExplosionSfx(sampleRate)` | 手続き型効果音（レーザー / 爆発）生成 |

### 8. Utilities, PNG & Game Loop

| Symbol | Description |
| --- | --- |
| `debugPrint(dst, text)` / `debugPrintAt(dst, text, x, y)` / `debugPrintAtColor(dst, text, x, y, scale, clr)` | ビットマップデバッグ文字描画 |
| `saveImageAsPNG(img, path)` / `newImageFromPNG(bytes)` / `newImageFromFile(path)` | 純 ErisScript PNG エンコード / デコード |
| `Game` / `GameWithLayoutF` | ゲームループ用インターフェース（`update`, `draw`, `layout`） |
| `RunGameOptions` | 起動オプション（`headless` 等） |
| `stepGame(game, screen): bool` | 1 フレーム分の update + draw + 入力更新を実行 |
| `runGameHeadless(game, ticks): Image` | ヘッドレスで指定フレーム実行して最終画像を返す |
| `runGameWithOptions(game, opts?): int` / `runGame(game): int` | ウィンドウ付きゲームループを実行 |
| `startWebGame(game, title, width, height): WebGameSession` | ブラウザ `requestAnimationFrame` 向けの非ブロッキング Web セッションを開始 |
| `tryLoadFontFile(path): GoTextFaceSource?` | 存在・妥当性を検証して TTF フォントを読み込み（未配置時は `null`） |

## Web Support (WebAssembly + WebGPU / Canvas2D)

`eriten` v0.3.0 compiles straight to browser WebAssembly via `eris-wgpu` v0.4.0 (`web/eris_wgpu_web.js`), using non-blocking `requestAnimationFrame` frames via `startWebGame` / `WebGameSession`:

```bash
bash scripts/build-web.sh          # -> web/arcade_demo.wasm
node web/test_web.mjs              # automated Node.js test + VFS PNG check
python3 -m http.server 8080 --directory web
```

Default font loaders (`loadDefaultSansFont`, `loadDefaultBoldFont`, `loadDefaultMonoFont`, `loadDefaultJapaneseFont`) also check in-memory VFS paths (`fonts/sans.ttf`, `fonts/bold.ttf`, `fonts/mono.ttf`, `fonts/jp.ttf`) first when running in browsers.

## License / ライセンス

MIT — Copyright (c) 2026 ErisScript Organization

### Same code on desktop and Web

`runGame(game)` blocks on desktop and, on the Web, registers the frame callback and returns (see `examples/web_arcade_demo.ers`:
a plain `main()` + `main();`). Requires eris-wgpu 0.4.0 and ErisScript >= v1.4.3.
