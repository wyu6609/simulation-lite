import { Box3, MathUtils, Vector3 } from 'three'
import { bedroomDesk } from './bedroomLayout.js'

const white = 0xf9faf7, pearl = 0xe2e5e4, silver = 0xb7bfc1, ink = 0x323a40
const { x, z, w, d } = bedroomDesk
const top = 1.1, front = z + d / 2 - 0.01

// Operate the lift from the aisle, by facing the workstation or tapping
// the desktop and its controls. The footprint never changes with height.
export function createDeskLift(desktop, refreshShadow = () => {}) {
  const lower = { id: 'lift', label: 'Lower desk' }
  const raise = { id: 'lift', label: 'Raise desk' }
  const panel = new Box3(new Vector3(x - w / 2, 0, z - d / 2), new Vector3(x + w / 2, 0, front + 0.04))
  let lowered = false, progress = 0
  function nearby(player, ray) {
    const dx = player.x - x, dz = player.z - z
    if (Math.abs(dx) > w / 2 + 0.12 || dz < d / 2 || dz > 1.53) return null
    if (ray) {
      panel.min.y = top + desktop.position.y - 0.115
      panel.max.y = top + desktop.position.y + 0.035
      if (!ray.intersectsBox(panel)) return null
    } else {
      const forward = Math.cos(player.yaw)
      if (forward < 0.58 || player.pitch > 0.34 ||
          Math.abs(dx - dz * Math.sin(player.yaw) / forward) > w / 2) return null
    }
    return lowered ? raise : lower
  }
  function update(dt, instant) {
    if (progress === Number(lowered)) return
    progress = instant ? Number(lowered) : MathUtils.clamp(progress + (lowered ? dt : -dt) / 1.2, 0, 1)
    desktop.position.y = -0.36 * MathUtils.smoothstep(progress, 0, 1)
    desktop.updateMatrixWorld()
    if (progress === Number(lowered)) refreshShadow()
  }
  return { nearby, update, toggle() { lowered = !lowered } }
}
