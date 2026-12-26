// Pace background, reader and idle updates.
// apartment on phones, only weather, clocks and ambience need a tick.
export function createFrameClock(touch = false) {
  let last, readerInterval, activeUntil, next, idle, priorInterval
  let callback, rapid, ordinary, highRefresh
  function reset() {
    last = callback = undefined
    priorInterval = rapid = ordinary = 0
    highRefresh = idle = false
  }
  function wake(now) {
    activeUntil = now + 6000
  }
  function step(now, zoomed, covered = false, interacting = false, idleHz = touch ? 30 : 60, capActive = false) {
    // Observe raw display callbacks, not completed render intervals. Do not
    // impose a deadline on ordinary 30/60 Hz phones or slower callbacks.
    if (capActive) {
      const cadence = now - callback
      callback = now
      if (cadence > 0 && cadence < 14.5) {
        ordinary = 0
        if (rapid < 8 && ++rapid === 8) highRefresh = true
      } else {
        rapid = 0
        if (ordinary < 8 && ++ordinary === 8) highRefresh = false
      }
    } else {
      highRefresh = false
      rapid = ordinary = 0
      callback = undefined
    }
    const reading = covered ? 1000 : zoomed ? 1000 / 15 : 0
    // Reader transitions and tab resumes never contribute catch-up time.
    if (last === undefined || readerInterval !== reading) {
      wake(now)
      readerInterval = reading
      idle = false
      priorInterval = reading
      next = now + reading
      last = now
      return 0
    }
    if (interacting) wake(now)
    idle = !reading && now >= activeUntil
    const interval = reading || (idle ? 1000 / idleHz : capActive && highRefresh ? 1000 / 60 : 0)
    const changed = priorInterval !== interval
    if (interval && !changed && now < next - 0.5) return null
    priorInterval = interval
    const elapsed = Math.max(0, now - last)
    // Keep fractional deadlines for refresh rates like 90 and 144 Hz.
    // A long stall starts a new cycle instead of queuing missed frames.
    next = !interval || changed || now - next >= interval ? now + interval : next + interval
    last = now
    return elapsed * 0.001
  }
  reset()
  return { step, reset, wake, get idle() { return idle } }
}
