import * as v1 from './v1';

// תוקף קוד ההצטרפות נשאר מוגבל גם בצימוד קבוע.
const expiresAt = v1.device.get('expiresAt').or('null');
export const device = v1.device.merge({ '+': 'reject', expiresAt });
export const claim = v1.claim.merge({ '+': 'reject', expiresAt });
export const connection = v1.connection.merge({ '+': 'reject', schemaVersion: '2', grant: claim });
