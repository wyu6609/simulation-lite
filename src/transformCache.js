// Bake the local transforms of the fixed room hierarchy once. Moving
// subtrees (including later lazy children) retain Three's normal updates.
// Static children under an animated parent are intentionally not frozen.
export function freezeRoomTransforms(root,movingRoots) {
  const moving=new Set(movingRoots)
  function visit(node) {
    if(moving.has(node))return
    if(node.matrixAutoUpdate){
      node.updateMatrix()
      node.matrixAutoUpdate=false
    }
    for(const child of node.children)visit(child)
  }
  visit(root)
}
