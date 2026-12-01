// Ten tracked arcade feats that reward aggressive grazing, multi-shears, and boss clears.

export const FEAT_CATALOG = [
  { id: 'first_shear', title: 'FIRST SHEAR', desc: 'Cut your first clockwork rook', bonus: 250 },
  { id: 'razor_double', title: 'RAZOR DOUBLE', desc: 'Shear 2+ rooks in one snap', bonus: 400 },
  { id: 'quad_harvest', title: 'QUAD HARVEST', desc: 'Shear 4+ rooks in one snap', bonus: 1000 },
  { id: 'nerve_of_silk', title: 'NERVE OF SILK', desc: 'Reach x4 Graze Multiplier', bonus: 500 },
  { id: 'eye_of_gale', title: 'EYE OF THE GALE', desc: 'Reach maximum x8 Graze Multiplier', bonus: 1200 },
  { id: 'close_shave', title: 'CLOSE SHAVE', desc: 'Land 6 grazes without taking a hit', bonus: 600 },
  { id: 'dart_cutter', title: 'DART CUTTER', desc: 'Slice 3 enemy projectiles mid-air', bonus: 500 },
  { id: 'twin_reel_ace', title: 'TWIN-REEL ACE', desc: 'Score a multi-shear with Storm-Anchor', bonus: 800 },
  { id: 'albatross_bane', title: 'ALBATROSS BANE', desc: 'Defeat a Storm Boss', bonus: 1500 },
  { id: 'saltport_legend', title: 'SALTPORT LEGEND', desc: 'Reach 50,000 points in one run', bonus: 2000 },
];

export function createFeatTracker() {
  const unlocked = new Set();

  return {
    reset() {
      unlocked.clear();
    },
    count() {
      return unlocked.size;
    },
    has(id) {
      return unlocked.has(id);
    },
    listUnlocked() {
      return Array.from(unlocked);
    },
    evaluate(metrics) {
      const newlyUnlocked = [];
      const check = (id, condition) => {
        if (!condition || unlocked.has(id)) return;
        unlocked.add(id);
        const feat = FEAT_CATALOG.find((item) => item.id === id);
        if (feat) newlyUnlocked.push(feat);
      };

      check('first_shear', metrics.rooksSheared >= 1);
      check('razor_double', metrics.bestSingleShear >= 2);
      check('quad_harvest', metrics.bestSingleShear >= 4);
      check('nerve_of_silk', metrics.maxMultiplier >= 4);
      check('eye_of_gale', metrics.maxMultiplier >= 8);
      check('close_shave', metrics.noHitGrazes >= 6);
      check('dart_cutter', metrics.dartsCut >= 3);
      check('twin_reel_ace', metrics.twinMultiShears >= 1);
      check('albatross_bane', metrics.bossesDefeated >= 1);
      check('saltport_legend', metrics.score >= 50000);

      return newlyUnlocked;
    },
  };
}
