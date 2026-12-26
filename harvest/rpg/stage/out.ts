// What the arena (apps/web/src/battle/stage/arena.ts) did for a night out and for the walk before her opening: methods of its class,
// taken out as they were when the fight moved. #280 puts back the ones a street needs, beside roam.ts.
/* eslint-disable */
// @ts-nocheck
class Out {
  // ── a night out ──
  /** Builds a street and puts you in it. */
  openStreet(plan: rpg.StreetPlan, tonight: Tonight, night: rpg.Night, team: readonly Fighter[], on: RoamEvents) {
    this.clear(); this.roam?.dispose(); this.street.root.removeFromParent(); this.street.dispose()
    this.street = buildStreet(this.reveal, plan, tonight); this.roam = new Roam(plan, night, team, this.soft, this.shineMap, on)
    const { root } = this.stage.current!
    root.add(this.street.root, this.roam.root); this.stroll()
  }
  /** On foot, with the fight put away. */
  stroll() {
    this.clear(); this.shift(0); this.street.clear(null); this.walking = true; this.glow(1)
    if (this.roam) { this.roam.root.visible = true; this.look(true) }
  }
  /** Clears a space for a fight where you met, with the lantern where it was. */
  stand() {
    const { roam } = this
    if (!roam) return
    this.walking = false; roam.paused = true; roam.root.visible = false
    const base = roam.walker.x + 6.3; this.shift(base); this.street.clear(base); this.key(0)
  }
  private shift(base: number) { this.base = base; this.street.root.position.x = -base; this.keep(this.pools) }
  /** The spots that keep their colour: lamps you've lit and places you've won. */
  keep(pools: readonly (readonly [number, number, number])[]) {
    this.pools = pools
    this.reveal.pools.value.forEach((pool, i) => { const one = pools[pools.length - 1 - i]; if (one) pool.set(one[0] - this.base, one[1], one[2], 0); else pool.set(0, 0, 0, 0) })
  }
  resting = false
  /** Somebody's rung the tram's bell. It rolls off the way you came. */
  sendTram(plan: rpg.StreetPlan) { this.roam?.bell(plan); this.shake = 0.12; void this.tween(2600, k => this.street.leave(k), t => t) }
  lightLamp(on: boolean) { this.street.light(on) }
  private key(x: number) { const { key } = this.stage, [fx, fy, fz] = LIGHT.key.from; key.position.set(fx + x, fy, fz); key.target.position.set(x, 0, 0) }
  /** The camera walks with you, and steps back when the lantern's up, because there's more to see. */
  private look(now = false) {
    const { walker, input } = this.roam!, up = input.raised
    // Resting by a lamp: a little closer, with the lamp and the five on the left and room to talk on the right.
    if (this.resting) { this.aim = { x: walker.x + (this.canvas.clientWidth < this.canvas.clientHeight * 1.95 ? 2.3 : 2.7), y: 2.1, z: walker.z * 0.4, elevation: 10, azimuth: -6, distance: 11.5, fov: 33, roll: 0 }; this.pace = 3; return }
    this.aim = { x: walker.x + (up ? 2.6 : 1.9), y: 1.7, z: walker.z * 0.45, elevation: up ? 17 : 13, azimuth: 4, distance: up ? 15.4 : 12, fov: 33, roll: 0 }; this.pace = 3.6
    if (now) this.shot = { ...this.aim }
  }
  private follow() {
    const roam = this.roam!, { lost, glass } = roam.shown()
    this.walker.copy(roam.walker); this.shine(roam.input.raised ? rpg.NUMBERS.streets.reach.raised : rpg.NUMBERS.streets.reach.lowered); this.look(); this.key(roam.walker.x); this.street.show(lost, glass)
  }
  /** Where a mark over somebody in the street goes on the screen, in CSS px. */
  over(id: string): { x: number; y: number } | null {
    const at = this.roam?.over(id)
    if (!at) return null
    at.project(this.stage.camera)
    return { x: (at.x + 1) / 2 * this.canvas.clientWidth, y: (1 - at.y) / 2 * this.canvas.clientHeight }
  }

  /** One step of the walk. The street's things push back, and there's no leaving it. */
  walk(dx: number, dz: number) {
    const at = this.walker
    at.x = Math.max(-23, Math.min(-4.2, at.x + dx)); at.z = Math.max(-2.6, Math.min(3.6, at.z + dz))
    for (const [ox, oz, wide] of OBSTACLES) {
      const x = at.x - ox, z = at.z - oz, away = Math.hypot(x, z)
      if (away < wide && away > 0) { at.x = ox + x / away * wide; at.z = oz + z / away * wide }
    }
    this.aim = { x: at.x + 1.9, y: 1.7, z: at.z * 0.5, elevation: 13, azimuth: 4, distance: 11.5, fov: 33, roll: 0 }; this.pace = 4
  }

  /** Petals of her colour along the way she ran. Grey, like everything, until the light is on them. */
  trail(hue: string) {
    const petals = new InstancedMesh(new PlaneGeometry(0.2, 0.13), inTheHollow(new MeshBasicMaterial({ color: hue, side: DoubleSide }), this.reveal), 90)
    for (let i = 0; i < 90; i++) {
      const k = i / 89, x = -21 + k * 17.4, z = 0.8 + Math.sin(k * 11) * 1.7
      SPARE.position.set(x + Math.sin(i * 7.3) * 0.35, 0.03 + (i % 5) * 0.004, z + Math.cos(i * 4.1) * 0.35); SPARE.rotation.set(-Math.PI / 2, 0, i * 1.9); SPARE.scale.setScalar(0.8 + (i % 4) * 0.2); SPARE.updateMatrix(); petals.setMatrixAt(i, SPARE.matrix)
    }
    petals.frustumCulled = false; this.stage.current!.root.add(petals); this.made.push(petals, petals.geometry, petals.material)
  }
  /** The light finds her, and they turn round. */
  corner() {
    this.aim = { x: -0.8, y: 1.5, z: 0.2, elevation: 6, azimuth: -20, distance: 10.8, fov: 32, roll: 3 }; this.pace = 3; this.reach = 5.6
    this.hero('').figure.pose(POSES.hurt, 200)
    for (const { figure, spec } of this.foes.values()) { figure.mood('wind', 260); void this.hop(figure, ALONE.foes[spec.plan === 'swing' ? 'big' : 'small'][0] - 1.4, figure.root.position.z, 420, 0.8) }
  }

}
