import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { loadErisWgpuApp } from "./eris_wgpu_web.js";

const wasmPath = path.join(import.meta.dirname, "arcade_demo.wasm");
const bytes = fs.readFileSync(wasmPath);

const app = await loadErisWgpuApp(bytes, { preferWebGPU: false });
assert.equal(app.runtime.backend, "software");

// Run 20 frames while pressing right + firing lasers
for (let i = 0; i < 20; i++) {
  if (i < 12) app.runtime.pushEvent(1, 133, 0); // KEY_RIGHT down
  else app.runtime.pushEvent(2, 133, 0);        // KEY_RIGHT up
  if (i === 2 || i === 10) app.runtime.pushEvent(1, 32, 0); // KEY_SPACE
  else if (i === 5) app.runtime.pushEvent(2, 32, 0);
  app.step(16.666);
}

// Verify pure-ErisScript PNG export via in-memory VFS
assert.equal(Number(app.exports.web_save_png()), 0, "web_save_png should succeed");
const png = app.vfs.readFile("eriten_web_frame.png");
assert.ok(png && png.length > 1000, `expected valid PNG in VFS, got ${png?.length}`);
assert.deepEqual(Array.from(png.slice(0, 8)), [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "invalid PNG header");

console.log(`PASS eriten web test: bytes=${bytes.length} pngBytes=${png.length} score=${Number(app.exports.web_score())}`);
