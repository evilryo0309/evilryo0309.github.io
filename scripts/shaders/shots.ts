/** Where each shader stands in the repo's own scenes, and how the camera looks at it. */
export interface Shot {
  scene: string
  /** The objects in the picture. Empty keeps the whole scene. */
  keep: string[]
  /** A material made for the picture, for a shader no scene uses. */
  material?: string
  /** Keep the camera where the scene has it. */
  sceneCamera?: boolean
  /** Keep the scene's sky, for a shader that shows what is behind it. */
  sky?: boolean
  /** Degrees the camera walks around the objects. */
  yaw?: number
  zoom?: number
  /** Seconds of the loop. Without it there is only a still. */
  loop?: number
  /** Degrees the objects turn to each side in one loop. Without it the shader's own clock moves the picture. */
  swing?: number
  /** Seconds the scene runs before the picture. */
  start?: number
  /** How much faster than life the loop runs. */
  speed?: number
}

const at = (scene: string, keep: string | string[] = [], more: Partial<Shot> = {}): Shot =>
  ({ scene, keep: [keep].flat(), ...more })

const TURN: Partial<Shot> = { swing: 40, loop: 6 }
const ch2 = (name: string, more?: Partial<Shot>) => at('CH2/CH2', `Bunny_${name}`, { zoom: 1.3, ...more })
const ch3 = (name: string, more?: Partial<Shot>) => at('CH3/CH3', `Bunny_${name}`, { zoom: 1.8, ...more })
const ch4 = (name: string) => at('CH4/CH4', `Bunny_${name}`, { zoom: 1.4, ...TURN })
const ch5 = (name: string, more: Partial<Shot> = TURN) => at('CH5/CH5', `Bunny_${name}`, { zoom: 1.3, ...more })
const HOLES = 'CH6/CH6-40.Stencil Buffer'
const BOX = 'CH6/CH6-41.Advanced Stencils'
const POOLS = 'CH8/CH8-53.Scrolling Textures'
const OUTLINES = 'CH8/CH8-50.Outlining'

export const SHOTS: Record<string, Shot> = {
  'CH1/MyFirstShader': ch2('AllProps'),
  'CH2/AllProps': ch2('AllProps', { material: 'AllProps', ...TURN }),
  'CH2/PackedPractice': ch2('PackedPractice'),
  'CH2/PropertiesChallenge2': ch2('PropertiesChallenge2'),
  'CH2/PropertiesChallenge3': ch2('PropertiesChallenge3'),
  'CH2/PropertiesChallenge4': ch2('PropertiesChallenge4'),
  'CH3/Basic': ch3('Basic'),
  'CH3/BumpDiffuse': ch3('BumpDiffuse', TURN),
  'CH3/BumpReflection': ch3('BumpedReflection', TURN),
  'CH3/BumpedEnv': ch3('BumpedEnv', TURN),
  'CH3/ShowNormalToAlbedo': ch3('ShowNormalToAlbedo', TURN),
  'CH3/ShowWorldReflectionToAlbedo': ch3('ShowWorldReflectionToAlbedo', TURN),
  'CH4/Cutoff': ch4('Cutoff'),
  'CH4/CutoffWithDiffuse': ch4('CutoffWithDiffuse'),
  'CH4/DotProduct': ch4('DotProduct'),
  'CH4/Rim': ch4('Rim'),
  'CH5/BasicBlinn': ch5('BasicBlinn'),
  'CH5/BasicBlinnCustomLight': ch5('BasicBlinnCustomLight', { start: 4 * Math.PI, speed: 16 * Math.PI / 8, loop: 8 }),
  'CH5/BasicLambert': ch5('BasicLambert'),
  'CH5/StandardPBR': ch5('StandardPBR'),
  'CH5/StandardSpecPBR': ch5('StandardSpecPBR'),
  'CH5/ToonRamp': ch5('ToonRamp'),
  'CH5/ToonRampAlbedo': ch5('ToonRampAlbedo'),
  'CH6/BasicTextureBlend': at('CH6/Ch6-39.Blending Two Images', 'Bunny', { zoom: 1.45 }),
  'CH6/BlendTest': at('CH6/CH6-37.Blending', [], { sceneCamera: true, sky: true, zoom: 0.75 }),
  'CH6/BumpDiffuseStencil': at(BOX, [], { swing: 180, loop: 12 }),
  'CH6/Hole': at(HOLES, [], { sceneCamera: true, zoom: 1.8, swing: 8, loop: 6 }),
  'CH6/Holograms': at('CH6/Ch6-36.Holograms', 'Bunny', { zoom: 1.7, ...TURN }),
  'CH6/Leaves': at('CH6/CH6-35.The Alpha Channel', [], { sceneCamera: true, zoom: 0.95 }),
  'CH6/StencilWindow': at(BOX, [], { yaw: 180, swing: 180, loop: 12 }),
  'CH6/Transparent': at('CH6/CH6-38.Leaves And Culling', 'Tree', { zoom: 1.2, swing: 130, loop: 10 }),
  'CH6/Wall': at(HOLES, [], { sceneCamera: true, zoom: 0.7, swing: 8, loop: 6 }),
  'CH7/BasicVF': at('CH7/CH7-42.The Anatomy of a Vertex_Fragment Shader', 'Bunny', { zoom: 1.45 }),
  'CH7/ColourVF': at('CH7/CH7-43.Colouring by Vertices and Fragments', [], { sceneCamera: true }),
  'CH7/VFColouredMat': at('CH7/CH7-47.Challenge 1', 'Bunny', { zoom: 1.45 }),
  'CH7/VFDiffuse': at('CH7/CH7-45.Lighting', 'Bunny', { zoom: 1.45, ...TURN }),
  'CH7/VFDiffuseColouredShadows': at('CH7/CH7-48.Challenge 2', [], { sceneCamera: true }),
  'CH7/VFDiffuseShadows': at('CH7/CH7-46.Shadows', [], { sceneCamera: true }),
  'CH7/VFMat': at('CH7/CH7-44.Material Use', [], { sky: true, zoom: 1.2 }),
  'CH8/AdOutline': at(OUTLINES, 'Bunny_AdOutline', { zoom: 1.2, ...TURN }),
  'CH8/Extrude': at('CH8/CH8-49.Vertex Extrude', 'Bunny', { ...TURN }),
  'CH8/Glass': at('CH8/CH8-51.Glass', [], { sky: true, zoom: 1.1, swing: 8, loop: 6 }),
  'CH8/Plasma': at('CH8/CH8-55.Plasma', [], { sceneCamera: true, loop: 6 }),
  'CH8/SimpleOutline': at(OUTLINES, 'Bunny_SimpleOutline', { zoom: 1.3, ...TURN }),
  'CH8/UVScroll': at(POOLS, 'Plane_UVScrolling', { zoom: 1.15, loop: 6 }),
  'CH8/UVScrollWater': at(POOLS, 'Plane_UVScollingWater', { zoom: 1.15, loop: 6 }),
  'CH8/UVScrollWaterWaves': at('CH8/CH8-54.Challenge 1', [], { sceneCamera: true, loop: 6 }),
  'CH8/VFPlasma': at('CH8/CH8-56.Challenge 2', [], { sceneCamera: true, loop: 6 }),
  'CH8/Waves': at('CH8/CH8-52.Waves', [], { sceneCamera: true, zoom: 0.9, loop: 6 }),
}
