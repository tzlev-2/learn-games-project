import { type } from 'arktype';

export const lifetimeSetting = type(/^[1-9]\d{0,14}$/).or("'until-revoked'");

export function deviceLifetime(setting: typeof lifetimeSetting.infer) {
  return setting === 'until-revoked' ? null : Number(setting);
}
