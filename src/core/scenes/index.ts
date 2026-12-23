import type { Scene } from '../scene.ts'
import { apps } from './apps.ts'
import { calendar } from './calendar.ts'
import { first } from './first.ts'
import { practice } from './practice.ts'

export const scenes: Record<string, Scene> = { ...apps, ...practice, ...first }

export const sceneFor = (name: string | undefined, date: string): Scene => (name && scenes[name]) || calendar(date)
