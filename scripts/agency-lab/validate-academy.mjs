import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const require = createRequire(new URL('../../app/', import.meta.url)); const Ajv2020 = require('ajv/dist/2020.js');
const ajv = new Ajv2020({ allErrors: true, strict: false }), v = ajv.compile(JSON.parse(readFileSync(new URL('../../app/schemas/kits/goa-academy.schema.json', import.meta.url), 'utf8')));
for (const f of process.argv.slice(2)) { const sp = JSON.parse(readFileSync(f, 'utf8')); const ok = v(sp); console.log(f.split('/').pop(), ok ? 'valid' : 'INVALID', ok ? '' : JSON.stringify(v.errors.filter(e => e.keyword !== 'if').slice(0, 4).map(e => `${e.instancePath} ${e.message} ${JSON.stringify(e.params)}`))); }
