export const AGREED_ON = '2026-12-23'

export const AGREED: readonly string[] = [
  'nonnai',
  'studio',
  'rebel.software',
  'iae',
  'ledgerly',
  'kinder-track',
  'ai-coding-crash-course',
  'ian-ags',
  'Linux scheduler',
  'ostep-homework',
  'ShaderDevelopmentFromScratchForUnityWithCg',
  'MASM-tools',
  'FSharpTechBook2017',
  'maven-project',
  'tdd-practice',
  'ScrewMan',
  'ZombieR',
  'SockTuto',
  'Laser Defender',
  'Block Breaker',
  'Glitch Garden',
  'First steps in Unity',
  'DatingApp',
  'Linux kernel support',
]

export const isAgreed = (name: string, date: string): boolean => date > AGREED_ON || AGREED.includes(name)
