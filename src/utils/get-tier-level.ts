const BRONZE = 'BRONZE';
const SILVER = 'SILVER';
const GOLD = 'GOLD';

export const TIERS = {
    [BRONZE]: { from: 0, to: 1999 },
    [SILVER]: { from: 2000,  to: 3999 },
    [GOLD]: { from: 4000, to: 6000 }
}

export function getTierLevels(exp: number) {
    if(TIERS.BRONZE.from <= exp && exp <= TIERS.BRONZE.to) {
        const percentage = Math.round((exp / TIERS.SILVER.from) * 100);
        return { tier: BRONZE, expUntilNextLevel: TIERS.SILVER.from - exp, nextLevelExp: TIERS.SILVER.from, percentage, nextTier: SILVER }
    } else if(TIERS.SILVER.from <= exp && exp <= TIERS.SILVER.to) {
        const percentage = Math.round(((exp - TIERS[SILVER].from) / TIERS.BRONZE.to) * 100);
        return { tier: SILVER, expUntilNextLevel: TIERS.GOLD.from - exp, nextLevelExp: TIERS.GOLD.from, percentage, nextTier: GOLD }
    } else if(TIERS.GOLD.from <= exp && exp < TIERS.GOLD.to) {
        const SILVERBetweenGOLDExp = TIERS[GOLD].to - TIERS[GOLD].from;
        const percentage = Math.round(((exp - TIERS[GOLD].from ) / SILVERBetweenGOLDExp) * 100);
        return { tier: GOLD, expUntilNextLevel: TIERS.GOLD.to - exp, nextLevelExp: TIERS[GOLD].to, percentage: percentage, nextTier: "Max" }
    } else if(exp >= TIERS.GOLD.to) {
        return { tier: GOLD, expUntilNextLevel: "No More", nextLevelExp: TIERS[GOLD].to, percentage: 100 }
    }
}
