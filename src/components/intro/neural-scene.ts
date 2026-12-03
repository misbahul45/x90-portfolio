import { readFxPalette } from "#/lib/background/palette"
import { buildFieldEdges } from "#/lib/field-geometry"
import { VIEW_HALF, buildNeuronCloud, writeNeuronPositions } from "#/lib/intro/neural-x"
import { hashString, mulberry32 } from "#/lib/seeded-art"

export type NeuralState = { form: number; charge: number }

export type NeuralScene = {
  render: (time: number) => void
  dispose: () => void
}

const LINK_DISTANCE = 15

export async function createNeuralScene(
  canvas: HTMLCanvasElement,
  stage: Element,
  state: NeuralState,
): Promise<NeuralScene | null> {
  const THREE = await import("three")
  let renderer: InstanceType<typeof THREE.WebGLRenderer>
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    return null
  }

  const narrow = window.innerWidth < 768
  const count = narrow ? 460 : 900
  const sparkCount = narrow ? 36 : 80
  const dark = document.documentElement.classList.contains("dark")
  const accent = new THREE.Color(`rgb(${readFxPalette().accent})`)
  const hot = accent.clone().lerp(new THREE.Color(1, 1, 1), dark ? 0.6 : 0.15)
  const blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending

  const spriteCanvas = document.createElement("canvas")
  spriteCanvas.width = 32
  spriteCanvas.height = 32
  const spriteContext = spriteCanvas.getContext("2d")
  if (spriteContext) {
    const glow = spriteContext.createRadialGradient(16, 16, 0, 16, 16, 16)
    glow.addColorStop(0, "rgba(255,255,255,1)")
    glow.addColorStop(0.45, "rgba(255,255,255,0.9)")
    glow.addColorStop(1, "rgba(255,255,255,0)")
    spriteContext.fillStyle = glow
    spriteContext.fillRect(0, 0, 32, 32)
  }
  const sprite = new THREE.CanvasTexture(spriteCanvas)

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -600, 600)
  camera.position.z = 300

  const cloud = buildNeuronCloud(count, "x90-intro")
  const positions = new Float32Array(count * 3)
  writeNeuronPositions(cloud, 0, 0, positions)
  const positionAttribute = new THREE.BufferAttribute(positions, 3)
  positionAttribute.setUsage(THREE.DynamicDrawUsage)

  const edges = buildFieldEdges(cloud.targets, LINK_DISTANCE, count * 4)
  const lineGeometry = new THREE.BufferGeometry()
  lineGeometry.setAttribute("position", positionAttribute)
  lineGeometry.setIndex(new THREE.BufferAttribute(edges, 1))
  const lineMaterial = new THREE.LineBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending,
  })
  scene.add(new THREE.LineSegments(lineGeometry, lineMaterial))

  const pointGeometry = new THREE.BufferGeometry()
  pointGeometry.setAttribute("position", positionAttribute)
  const pointMaterial = new THREE.PointsMaterial({
    color: accent,
    size: 3.4,
    map: sprite,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending,
  })
  scene.add(new THREE.Points(pointGeometry, pointMaterial))

  const random = mulberry32(hashString("x90-intro:spark"))
  const edgeCount = edges.length / 2
  const sparkEdge = Uint32Array.from({ length: sparkCount }, () => Math.floor(random() * edgeCount))
  const sparkProgress = Float32Array.from({ length: sparkCount }, () => random())
  const sparkPositions = new Float32Array(sparkCount * 3)
  const sparkAttribute = new THREE.BufferAttribute(sparkPositions, 3)
  sparkAttribute.setUsage(THREE.DynamicDrawUsage)
  const sparkGeometry = new THREE.BufferGeometry()
  sparkGeometry.setAttribute("position", sparkAttribute)
  const sparkMaterial = new THREE.PointsMaterial({
    color: hot,
    size: 7,
    map: sprite,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending,
  })
  if (edgeCount > 0) scene.add(new THREE.Points(sparkGeometry, sparkMaterial))

  const resize = (): void => {
    const bounds = canvas.getBoundingClientRect()
    const stageBounds = stage.getBoundingClientRect()
    const width = Math.max(1, bounds.width)
    const height = Math.max(1, bounds.height)
    const unitsPerPixel = (VIEW_HALF * 2) / Math.max(1, stageBounds.width)
    const centerX = stageBounds.left + stageBounds.width / 2 - bounds.left
    const centerY = stageBounds.top + stageBounds.height / 2 - bounds.top
    camera.left = -centerX * unitsPerPixel
    camera.right = (width - centerX) * unitsPerPixel
    camera.top = centerY * unitsPerPixel
    camera.bottom = -(height - centerY) * unitsPerPixel
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
  }

  scene.scale.y = -1
  resize()
  window.addEventListener("resize", resize)

  return {
    render: (time) => {
      writeNeuronPositions(cloud, state.form, time, positions)
      positionAttribute.needsUpdate = true
      lineMaterial.opacity = state.form ** 3 * (0.28 + state.charge * 0.35)
      sparkMaterial.opacity = state.charge
      for (let slot = 0; slot < sparkCount && edgeCount > 0; slot += 1) {
        sparkProgress[slot] += 0.11
        if (sparkProgress[slot] >= 1) {
          sparkProgress[slot] = 0
          sparkEdge[slot] = Math.floor(random() * edgeCount)
        }
        const from = edges[sparkEdge[slot] * 2] * 3
        const to = edges[sparkEdge[slot] * 2 + 1] * 3
        for (let axis = 0; axis < 3; axis += 1) {
          sparkPositions[slot * 3 + axis] =
            positions[from + axis] + (positions[to + axis] - positions[from + axis]) * sparkProgress[slot]
        }
      }
      sparkAttribute.needsUpdate = true
      renderer.render(scene, camera)
    },
    dispose: () => {
      window.removeEventListener("resize", resize)
      lineGeometry.dispose()
      pointGeometry.dispose()
      sparkGeometry.dispose()
      lineMaterial.dispose()
      pointMaterial.dispose()
      sparkMaterial.dispose()
      sprite.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
