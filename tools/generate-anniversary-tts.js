#!/usr/bin/env node
/**
 * Generates the 4th-anniversary Love in One narration in the cloned voice (Fish Audio).
 * Output: public/audio/anniversary/<dateKey>-<index>.mp3 (existing files are skipped).
 *
 * Usage (PowerShell):
 *   $env:FISH_AUDIO_API_KEY = "sk-fish-..."; $env:FISH_AUDIO_VOICE_ID = "..."
 *   node tools/generate-anniversary-tts.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { FISH_AUDIO_API_KEY, FISH_AUDIO_VOICE_ID } = process.env;
if (!FISH_AUDIO_API_KEY || !FISH_AUDIO_VOICE_ID) {
  console.error('FISH_AUDIO_API_KEY and FISH_AUDIO_VOICE_ID are required.');
  process.exit(1);
}

const { ANNIVERSARY_SENTENCES } = await import(pathToFileURL(path.join(ROOT, 'public/love-in-one/anniversary-sentences.js')));
const outDir = path.join(ROOT, 'public/audio/anniversary');
fs.mkdirSync(outDir, { recursive: true });

let failed = 0;
for (const [dateKey, sentences] of Object.entries(ANNIVERSARY_SENTENCES)) {
  for (const [index, sentence] of sentences.entries()) {
    const file = path.join(outDir, `${dateKey}-${index}.mp3`);
    if (fs.existsSync(file)) { console.log(`skip   ${path.basename(file)}`); continue; }
    // Same pronunciation respelling as tools/generate-tts-batch.js.
    const text = sentence.replace(/Fatema/g, 'Faah-TAY-mah');
    const res = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${FISH_AUDIO_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, reference_id: FISH_AUDIO_VOICE_ID, format: 'mp3', model: 's2-pro' }),
    });
    if (!res.ok) {
      failed++;
      console.error(`FAILED ${path.basename(file)}: HTTP ${res.status} ${await res.text()}`);
      continue;
    }
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    console.log(`wrote  ${path.basename(file)}`);
    await new Promise(r => setTimeout(r, 700));
  }
}
process.exit(failed ? 1 : 0);
