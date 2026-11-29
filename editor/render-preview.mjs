import { readFileSync } from 'node:fs';
import { renderSeries } from '../content/render.mjs';

const { series, lang } = JSON.parse(readFileSync(0, 'utf8'));
process.stdout.write(renderSeries(series, lang));
