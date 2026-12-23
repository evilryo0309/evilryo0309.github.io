import type { Scene } from '../scene.ts'
import { apps } from './apps.ts'
import { calendar } from './calendar.ts'
import { practice } from './practice.ts'

export const scenes: Record<string, Scene> = { ...apps, ...practice }

export const sceneFor = (name: string | undefined, date: string): Scene => (name && scenes[name]) || calendar(date)
