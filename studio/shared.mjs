// Packs shared.ts for the page: `node shared.mjs` writes the script on the standard output.
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
const pack = await rolldown({ input: fileURLToPath(new URL('shared.ts', import.meta.url)), platform: 'browser', logLevel: 'silent' });
const { output } = await pack.generate({ format: 'iife', name: 'Shared', minify: true, codeSplitting: false });
process.stdout.write(output[0].code);
