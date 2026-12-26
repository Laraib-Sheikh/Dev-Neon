// The simple economy shared by HIGHLINE and SALTWIND: open a place, it earns coins, make it better.
export const OPEN = [100, 150, 400, 1000, 2400, 5500, 12000, 27000, 60000], EARN = [240, 330, 500, 850, 1500, 2600, 4600, 8200, 15000], BETTER = [1, 2.5, 6], TOP = 3;
export const earns = (l, level = l.level) => EARN[l.n] * BETTER[level - 1];
export const upPrice = (l) => OPEN[l.n] * [1.5, 5][l.level - 1];
export const total = (list) => list.reduce((sum, l) => sum + earns(l), 0);
export const cheapest = (list) => list.filter((l) => l.level < TOP).sort((a, b) => upPrice(a) - upPrice(b))[0];
export const awayCoins = (list, seconds) => Math.round((total(list) * seconds * 0.06) / 60);
