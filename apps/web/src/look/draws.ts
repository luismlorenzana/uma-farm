let can: boolean | undefined
/** Whether this phone draws in 3D. Asked once, of a canvas of its own, so the real one is still free to be something else. */
export function canDraw3D(): boolean {
  if (can === undefined) {
    const probe = document.createElement('canvas').getContext('webgl2')
    probe?.getExtension('WEBGL_lose_context')?.loseContext()
    can = !!probe
  }
  return can
}
