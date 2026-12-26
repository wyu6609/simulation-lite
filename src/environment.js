import * as THREE from 'three'
import { createWeather } from './weather.js'
import { createPrecipitation } from './precipitation.js'

export function createEnvironment(scene, touch, clock, sky) {
  // Particles can pass right outside the glass, inside the distant camera's
  // near clip. Keep them in the room pass but cull with the same windows.
  const weatherLayer = new THREE.Group()
  weatherLayer.name = 'Window weather'
  weatherLayer.userData.reusePose = true
  scene.add(weatherLayer)
  const precipitate = createPrecipitation(weatherLayer, touch)
  const getWeather = createWeather()
  clock.onMinute((time) => {
    document.querySelector('#localTime').textContent = 'Jersey City · ' + time
  })
  const outside = { ...getWeather() }
  const factors = ['day', 'dusk', 'night', 'clouds', 'wind', 'windSpeed', 'fog', 'rain', 'snow']
  let last, settled = false
  return function update(time, dt, covered = false, windowVisible = true) {
    const target = getWeather()
    if (last !== target) {
      settled = false
      last = target
      const status =
        target.source === 'offline'
          ? 'Weather unavailable'
          : target.label + ' · ' + target.temperature + '°F' + (target.source === 'cached' ? ' (cached)' : '')
      clock.update()
      document.querySelector('#weather').textContent = status
    }
    // Snap imperceptible tails of the weather transition. Stable light
    // values can reuse the same room uniforms. Wind and time still advance.
    if (!settled) {
      const blend = 1 - Math.exp(-dt * 1.65)
      settled = true
      for (const key of factors) {
        const delta = target[key] - outside[key]
        if (Math.abs(delta) < 1e-6) outside[key] = target[key]
        else {
          outside[key] += delta * blend
          settled = false
        }
      }
    }
    if (covered) return outside
    sky(time, dt, outside, windowVisible)
    weatherLayer.visible = windowVisible
    if (windowVisible) precipitate(time, outside)
    return outside
  }
}
