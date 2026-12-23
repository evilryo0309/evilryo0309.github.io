/** Test Exclusion: font I/O with no logic of its own. */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import * as fontkit from 'fontkit'
import subsetFont from 'subset-font'

const read = (file: string) => readFileSync(createRequire(import.meta.url).resolve(file))
export const ming = read('@expo-google-fonts/noto-serif-tc/900Black/NotoSerifTC_900Black.ttf')
export const sans = read('@expo-google-fonts/noto-sans-tc/400Regular/NotoSansTC_400Regular.ttf')
export const anybody = read('@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2')

interface Glyph { advanceWidth: number; path: { commands: { command: string; args: number[] }[]; toSVG(): string } }
export interface Face { unitsPerEm: number; layout(text: string): { advanceWidth: number; glyphs: Glyph[] } }

export const faceOf = (font: Buffer) => fontkit.create(font) as unknown as Face
export const anybodyAt = async (letters: string, wdth: number, wght: number) =>
  faceOf(Buffer.from(await subsetFont(anybody, letters, { targetFormat: 'truetype', variationAxes: { wdth, wght } })))
