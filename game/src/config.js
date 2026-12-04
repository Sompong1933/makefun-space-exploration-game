// STARFALL SURVEY — tuning numbers. Every balance value lives here so the
// rest of the game reads plain names instead of magic numbers.
export const CFG = {
  // Logical view and world size.
  viewW: 1280,
  viewH: 720,
  worldW: 4800,
  worldH: 3200,

  // Ship flight.
  shipRadius: 14,
  thrustAccel: 560,
  maxSpeed: 360,
  dragPerSec: 0.55,
  turnRate: 7.5,

  // Fuel and hull.
  fuelMax: 160,
  fuelBurnPerSec: 2.6,
  fuelBurnPulse: 2,
  hullMax: 100,
  dockRefuelPerSec: 30,
  dockRepairPerSec: 10,
  dockRadius: 110,

  // Scanning.
  scanRange: 150,
  scanTimeSec: 2.4,
  scanFuelPerSec: 0.8,

  // Repulsor pulse (Space): knocks hazards away.
  pulseCooldownSec: 3,
  pulseRadius: 200,
  pulsePower: 520,

  // Hazards.
  asteroidCount: 26,
  asteroidDamage: 9,
  flareDamagePerSec: 7,
  pirateCount: 3,
  pirateChaseRange: 340,
  pirateRamDamage: 12,
  pirateRetreatSec: 4,

  // Sites and win condition.
  siteCount: 14,
  planetCount: 9,

  // Scoring.
  discoveryScore: 400,
  creditScore: 1,
  victoryHullBonus: 2,
  victoryFuelBonus: 3,
};
