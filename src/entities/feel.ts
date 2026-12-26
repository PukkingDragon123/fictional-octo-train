/**
 * Round 42: every number that decides how moving FEELS, in one place. Nothing here is a pose or an algorithm:
 * the files named in each block read these. Distances in metres, times in seconds, angles in radians, speeds in m/s.
 */
export const FEEL = {
  // ------------------------------------------------------------------ how the unit answers the keys (motion.ts, game.ts)
  move: {
    /** top speeds (unchanged by round 42: chases and levels are balanced on them) */
    walk: 2.0, run: 4.15, sneak: 1.15, swim: 1.05, crawl: 0.55,
    /** m/s gained per second. Up to `kickV` the first step drives off harder, then it builds to the top speed */
    accWalk: 15, accRun: 9.5, kick: 1.75, kickV: 1.6,
    /** m/s lost per second with the keys released: from a walk, and from a run (the braking steps) */
    decWalk: 15, decRun: 10.5,
    /** a press of jump / vault / slide is remembered this long while the body is busy finishing something */
    buffer: 0.18,
    /** corners: how far to the side the way must be clear, and how hard the body is steered round (share of its speed) */
    corner: 0.54, cornerPush: 0.8,
  },
  // ------------------------------------------------------------------ feet (humanGait.ts)
  gait: {
    /** stride (one full cycle, two steps) = a + b * speed, walking and running; share of it a foot spends on the ground */
    walkA: 0.52, walkB: 0.43, walkMax: 1.6, walkBeta: 0.59,
    runA: 0.98, runB: 0.235, runBeta: 0.365,
    sneakBeta: 0.655,
    /** how high a foot is carried: walking, extra at a full run (the heel kick and the knee drive), and creeping */
    lift: 0.095, liftRun: 0.29, liftSneak: 0.1,
    /** driving off: below this speed (m/s) strides are shorter by burstS and spend this much more time on the ground */
    burstV: 3.6, burstS: 0.42, burstBeta: 0.13,
    /** where a foot lands ahead of the body, as a share of its time on the ground */
    lead: 0.47, leadRun: 0.4,
    /** braking plants the feet further ahead, driving off lands them further back: metres per m/s² (and the most) */
    brakeLead: 0.018, brakeMax: 0.17, driveLead: 0.011, driveMax: 0.11,
    /** in a turn the feet land outside the body by this share of the lean that holds it (0 = on the line) */
    cutOut: 0.62, cutMax: 0.24,
    /** a peer's unit: how much slower its speed is read (its place comes 15 times a second) */
    remoteSoft: 0.4,
    /** how much of a turn's pull a walk leans into (a run takes all of it) */
    sideWalk: 0.36,
    /** standing: a foot steps once it is this far (or this many radians) from where it belongs */
    idleDist: 0.115, idleYaw: 0.4, idleLift: 0.06,
    /** the unit has stopped with a foot in the air: it is down within this long (s) */
    closeDur: 0.3,
    /** turning on the spot: the foot is set down this many seconds ahead of the turn */
    spotLead: 0.09,
  },
  // ------------------------------------------------------------------ the trunk and arms over those feet (humanAnim.ts)
  body: {
    /** how far the back and the head go down when worn out; how low and how bent a frightened unit moves */
    /** how quickly an action (door, search, swing) takes the body over, and lets it go again (1/s, no jump either way) */
    actIn: 28, actOut: 24,
    tiredSpine: 0.2, tiredHead: 0.24, fearSink: 0.055, fearSpine: 0.2,
    /** forward lean at a full run (whole body from the ankles, then the spine on top), and at a walk */
    leanRun: 0.13, spineRun: 0.13, leanWalk: 0.025,
    /** lean per m/s² of drive and of braking, and their limits */
    drive: 0.015, driveMax: 0.135, brake: 0.014, brakeMax: 0.15,
    /** how far the hips sit down and back while braking */
    brakeSit: 0.07,
    /** lean into a turn per m/s² of sideways pull, and its limit */
    bank: 0.026, bankMax: 0.27,
    /** the hips lead a sharp turn, the shoulders follow */
    hipsLead: 0.055,
    /** running arms: shoulder swing, elbow bend in front / behind */
    armRun: 0.78, elbowFront: 1.95, elbowBack: 1.25,
    armWalk: 0.4,
    /** rise in flight, sink in mid stance at a full run */
    flight: 0.045, sink: 0.05,
  },
  // ------------------------------------------------------------------ what hangs on the body (humanReact.ts Secondary, heldSwing.ts)
  held: {
    /** hanging by a handle (bucket, can, lantern): pendulum length for its size, how fast the swing dies, widest swing
     *  and how far it may swing in against the leg (shares of the length) */
    hangLen: 1.25, hangDamp: 2.1, hangMax: 0.72, hangLeg: 0.1,
    /** gripped (bat, torch): quickness and damping of the wrist, how much it gives, its limit */
    gripW: 19, gripZ: 0.34, grip: 3.2, gripMax: 0.3,
  },
  lag: {
    /** the head and the loose arms trail the trunk: quickness, damping and give per m/s² */
    headW: 13, headZ: 0.36, head: 0.75, headMax: 0.2,
    armW: 8, armZ: 0.34, arm: 0.95, armMax: 0.4,
  },
  // ------------------------------------------------------------------ the camera (src/game/camFeel.ts)
  // zoom: share of the view (+ opens it up, - draws it in). w is how quick a spring is (radians per second), z its
  // damping (1 = no overshoot). pitch / yaw in degrees, y and dip in metres. In first person every zoom is a true change
  // of the field of view, `fov` degrees for a whole unit of zoom.
  /** what the floor answers with (src/gfx/stepFx.ts) */
  fx: {
    /** speed (m/s) from which a step lifts dust, and puffs per step at a full run */
    dustV: 2.4, dust: 4,
    /** wetness (0..100) from which a unit drips and its steps throw drops */
    wet: 25,
    /** braking (0..1) and sideways pull (m/s²) from which a planted foot scuffs, and the least time between two scuffs (s) */
    scuffBrake: 0.35, scuffSide: 5, scuffGap: 0.11, scuffVol: 0.42,
    /** clothes and pack: quiet, every other running step or so; louder the heavier the pack */
    rustleVol: 0.13, packVol: 0.16, packGap: 0.42,
    /** carpet dust off a slide: puffs per metre */
    slide: 16,
  },
  cam: {
    fov: 125,
    /** held states: how far the view goes, how quick it gets there and how it lets go */
    sprint: 0.095, sprintW: 3.4, sprintZ: 0.92, stopW: 4.4, stopZ: 0.56,
    walk: 0.012, crouch: -0.05, crawl: -0.085, lowW: 3.2, lowZ: 1,
    aim: -0.045, aimGun: -0.065, charge: -0.03, chargeFull: -0.075, aimW: 8, aimZ: 0.85,
    slide: -0.045, slidePitch: -3, vault: 0.03,
    fear: -0.095, fearComfort: -0.03, fearW: 1.7, fearZ: 1, reliefW: 2.4, reliefZ: 0.5,
    /** how far it looks ahead of the run (m) and the spring it does it on */
    lead: 0.42, leadFace: 0.3, leadRun: 1.0, leadMax: 3, leadW: 3.6, leadZ: 0.74,
    /** single events, each its own shape: a push on one of the springs below */
    hitW: 15, hitZ: 0.5, slowW: 5.5, slowZ: 0.62, tiltW: 9, tiltZ: 0.5, dipW: 11, dipZ: 0.48,
    /** the edges close in: at a sprint, in fear, on a near miss */
    lensRun: 0.12, lensFear: 0.35, lensMiss: 0.5,
    /** first person: head bob per step (m) walking and running, roll into a strafe (radians per m/s), head dip on a landing */
    bobWalk: 0.02, bobRun: 0.036, bobSide: 0.009, strafe: 0.011, bank: 0.004,
  },
};
