import economyJson from '../data/economy.json';

export type EconomyConfig = typeof economyJson;
export const economy: EconomyConfig = economyJson;
