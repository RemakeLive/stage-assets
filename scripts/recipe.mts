import type { Group } from 'three'
export type Build = (group: Group) => void
export type Recipe = [id: string, name: string, category: string, build: Build, style?: string]
