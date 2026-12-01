// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getDefaultConfig } from '../src/lib/config/default-config';
import { getProfileDisplayName, language } from '../src/ui/language';

// profile-manager שומר state ברמת המודול (isInitialized).
// כל test מקבל instance טרי על-ידי resetModules + dynamic import.
type PM = typeof import('../src/lib/config/profile-manager');

let pm: PM;
const baseConfig = getDefaultConfig();

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  pm = await import('../src/lib/config/profile-manager');
});

describe('initializeProfiles', () => {
  it('יוצר פרופיל ברירת מחדל כשאין שום דבר ב-localStorage', async () => {
    const state = await pm.initializeProfiles(baseConfig);
    expect(state.order).toHaveLength(1);
    expect(state.activeProfileId).toBeTruthy();
    expect(state.profiles[state.activeProfileId!].name).toBe(language.profiles.defaultName);
    expect(pm.getActiveProfile()!.name).toBe(language.profiles.defaultName);
    expect(pm.exportProfiles().profiles[0].name).toBe(language.profiles.defaultName);
    expect(JSON.parse(localStorage.getItem('learn-booster-profiles:v1')!)).toEqual(state);
  });

  it('קריאה חוזרת מחזירה אותו state (idempotent)', async () => {
    const s1 = await pm.initializeProfiles(baseConfig);
    const s2 = await pm.initializeProfiles(baseConfig);
    expect(s2.activeProfileId).toBe(s1.activeProfileId);
  });

  it('שומר ב-localStorage עם המפתח הנכון', async () => {
    await pm.initializeProfiles(baseConfig);
    expect(localStorage.getItem('learn-booster-profiles:v1')).not.toBeNull();
  });
});

describe('createProfile', () => {
  beforeEach(async () => { await pm.initializeProfiles(baseConfig); });

  it('יוצר פרופיל עם ID ייחודי', () => {
    const p = pm.createProfile({ name: 'Test', config: baseConfig });
    expect(p.id).toBeTruthy();
    expect(p.name).toBe('Test');
  });

  it('שני פרופילים מקבלים ID שונה', () => {
    const a = pm.createProfile({ name: 'A', config: baseConfig });
    const b = pm.createProfile({ name: 'B', config: baseConfig });
    expect(a.id).not.toBe(b.id);
  });

  it('הפרופיל מופיע ב-state', () => {
    const p = pm.createProfile({ name: 'X', config: baseConfig });
    const state = pm.getProfilesState();
    expect(state.order).toContain(p.id);
  });
});

describe('getActiveProfile / setActiveProfile', () => {
  beforeEach(async () => { await pm.initializeProfiles(baseConfig); });

  it('getActiveProfile מחזיר את הפרופיל הפעיל', () => {
    const active = pm.getActiveProfile();
    expect(active).toBeDefined();
    expect(active!.id).toBe(pm.getProfilesState().activeProfileId);
  });

  it('setActiveProfile מחליף את הפרופיל הפעיל', () => {
    const p = pm.createProfile({ name: 'New', config: baseConfig });
    pm.setActiveProfile(p.id);
    expect(pm.getActiveProfile()!.id).toBe(p.id);
  });

  it('setActiveProfile על ID לא קיים זורק שגיאה', () => {
    expect(() => pm.setActiveProfile('nonexistent')).toThrow();
  });
});

describe('updateProfile', () => {
  beforeEach(async () => { await pm.initializeProfiles(baseConfig); });

  it('מעדכן שם פרופיל', () => {
    const p = pm.createProfile({ name: 'Old Name', config: baseConfig });
    const updated = pm.updateProfile(p.id, { name: 'New Name' });
    expect(updated.name).toBe('New Name');
  });

  it('מעדכן boosterConfig של פרופיל', () => {
    const p = pm.createProfile({ name: 'P', config: baseConfig });
    const newConfig = { ...baseConfig, turnsPerReward: 99 };
    const updated = pm.updateProfile(p.id, { config: newConfig });
    expect(updated.boosterConfig.turnsPerReward).toBe(99);
  });
});

describe('deleteProfile', () => {
  beforeEach(async () => { await pm.initializeProfiles(baseConfig); });

  it('מוחק פרופיל לא-פעיל', () => {
    const p = pm.createProfile({ name: 'ToDelete', config: baseConfig });
    pm.deleteProfile(p.id);
    expect(pm.getProfilesState().order).not.toContain(p.id);
  });

  it('לא ניתן למחוק את הפרופיל הפעיל', () => {
    const activeId = pm.getActiveProfile()!.id;
    expect(() => pm.deleteProfile(activeId)).toThrow();
  });
});

describe('exportProfiles / importProfiles', () => {
  beforeEach(async () => { await pm.initializeProfiles(baseConfig); });

  it('roundtrip: export -> import משחזר את הפרופילים', () => {
    pm.createProfile({ name: 'Extra', config: baseConfig });
    const exported = pm.exportProfiles();
    expect(exported.profiles).toHaveLength(2);

    const imported = pm.importProfiles(exported, { replace: true });
    expect(imported.order).toHaveLength(2);
  });

  it('importProfiles עם replace:true מחליף את כל הפרופילים', () => {
    const exported = pm.exportProfiles();
    pm.createProfile({ name: 'ExtraAfterExport', config: baseConfig });

    const result = pm.importProfiles(exported, { replace: true });
    expect(result.order).toHaveLength(exported.profiles.length);
  });

  it('importProfiles עם schemaVersion שגוי זורק שגיאה', () => {
    const exported = pm.exportProfiles();
    expect(() => pm.importProfiles({ ...exported, schemaVersion: 999 })).toThrow();
  });

  it('טעינה ותצוגה של שם ברירת המחדל הישן משאירות את האחסון והייצוא זהים', async () => {
    pm.updateProfile(pm.getActiveProfile()!.id, { name: 'Default Profile' });
    const stored = localStorage.getItem('learn-booster-profiles:v1');
    const snapshot = pm.getProfilesState();
    const exported = pm.exportProfiles();

    pm._resetProfilesStateForTesting();
    await pm.initializeProfiles(baseConfig);
    expect(getProfileDisplayName(pm.getActiveProfile()!.name)).toBe(language.profiles.defaultName);
    expect(pm.getActiveProfile()!.name).toBe('Default Profile');
    expect(pm.getProfilesState()).toEqual(snapshot);
    expect(pm.exportProfiles()).toEqual(exported);
    expect(localStorage.getItem('learn-booster-profiles:v1')).toBe(stored);
  });

  it('ייבוא וייצוא שומרים את השם הישן ואת השמות המותאמים ללא תרגום הנתונים', () => {
    const names = ['Default Profile', 'Default Profile copy', 'default profile', language.profiles.suggestedName(2)];
    const exported = pm.exportProfiles();
    const template = exported.profiles[0];
    const payload = {
      ...exported,
      profiles: names.map((name, index) => ({ ...template, id: `imported-${index}`, name })),
      activeProfileId: 'imported-0',
    };

    const imported = pm.importProfiles(payload, { replace: true });
    expect(imported.order.map(id => imported.profiles[id].name)).toEqual(names);
    expect(pm.exportProfiles()).toEqual(payload);
    expect(JSON.parse(localStorage.getItem('learn-booster-profiles:v1')!)).toEqual(imported);
    expect(imported.order.map(id => getProfileDisplayName(imported.profiles[id].name))).toEqual([
      language.profiles.defaultName, ...names.slice(1),
    ]);
    expect(pm.exportProfiles()).toEqual(payload);
  });
});
