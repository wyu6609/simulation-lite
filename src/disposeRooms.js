export function disposeRooms(...roots) {
  const seen = new Set()
  function release(value) {
    if (!value?.dispose || seen.has(value)) return
    seen.add(value)
    value.dispose()
  }
  function texture(value) {
    if (Array.isArray(value)) {
      for (const item of value) texture(item)
    } else if (value?.isRenderTarget) {
      // The framebuffer owns its attachments; do not dispose them twice.
      for (const attachment of value.textures ?? [value.texture]) seen.add(attachment)
      if (value.depthTexture) seen.add(value.depthTexture)
      release(value)
    } else if (value?.isTexture && !value.isRenderTargetTexture) release(value)
  }
  function material(m) {
    if (!m || seen.has(m)) return
    for (const value of Object.values(m)) texture(value)
    if (m.uniforms) for (const uniform of Object.values(m.uniforms)) texture(uniform.value)
    release(m)
  }
  for (const root of roots) {
    if (!root) continue
    texture(root.background)
    texture(root.environment)
    root.traverse(node => {
      if (node.isInstancedMesh) release(node)
      release(node.geometry)
      release(node.skeleton)
      release(node.shadow)
      if (Array.isArray(node.material)) node.material.forEach(material)
      else material(node.material)
    })
  }
}
