export * from './config-manager';
export { getDefaultConfig, getDefaultBoosterConfig } from './default-config';
export * from './profile-manager';
export { registerGameSchema, STATE_LATEST, BOOSTER_CONFIG_LATEST } from './migrations';

export { decodeBoosterConfig, decodeProfiles } from './config-validation';
export type { ConfigError, Decoded } from './config-validation';
