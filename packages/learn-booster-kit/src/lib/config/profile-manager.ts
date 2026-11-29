import { getDefaultBoosterConfig } from "./default-config";
import { ProfilesStateSchema, STATE_SCHEMA_VERSION } from '../../schemas';
import { type } from 'arktype';
import { decodeProfiles, decodeBoosterConfig, type ConfigError, type Decoded, isRecord } from './config-validation';
import { readStored, parseStored, writeStored, PROFILES_KEY, CONFIG_KEY, type StoredWrite } from './config-storage';
import { err, ok, type Result } from '../result';

import type {
    BoosterConfig, Profile,
    ProfilesExportPayload, ProfilesState
} from '../../types';

const OLD_STORAGE_KEY = 'gingim-booster-profiles:v1';
const DEFAULT_PROFILE_NAME = 'Default Profile';
let recoveryError: ConfigError | null = null;
let recoveryWarnings: string[] = [];
let revision = 0;
let storedRaw: string | null | undefined;

type ProfilesListener = (state: ProfilesState) => void;

let state: ProfilesState = createEmptyState();
let isInitialized = false;
const listeners: ProfilesListener[] = [];

/**
 * **TEST-ONLY** — מאפס את ה-module-level state כדי שכל test יקבל מנהל-פרופילים נקי.
 */
export function _resetProfilesStateForTesting(): void {
    state = createEmptyState();
    isInitialized = false;
    listeners.length = 0;
    recoveryError = null; recoveryWarnings = []; revision = 0; storedRaw = undefined;
}

export async function initializeProfiles(initialConfig: BoosterConfig): Promise<ProfilesState> {
    if (isInitialized) {
        return getProfilesState();
    }

    loadProfilesResult();

    if (state.order.length === 0) {
        const defaultProfile = buildProfile({
            name: DEFAULT_PROFILE_NAME,
            boosterConfig: initialConfig,
        });

        const candidate = createEmptyState();
        candidate.profiles[defaultProfile.id] = defaultProfile;
        candidate.order = [defaultProfile.id];
        candidate.activeProfileId = defaultProfile.id;
        if (!recoveryError) {
            const saved = commitProfilesCandidateResult(candidate, false);
            if (saved.isErr()) recoveryError = saved.error;
        }
        // raw לא תקין נשמר; ברירת מחדל בזיכרון מותרת רק להצגת recovery.
        if (recoveryError) state = candidate;
    }

    isInitialized = true;
    notifyListeners();
    return getProfilesState();
}

export function addProfilesListener(listener: ProfilesListener): () => void {
    listeners.push(listener);
    return () => {
        const index = listeners.indexOf(listener);
        if (index !== -1) {
            listeners.splice(index, 1);
        }
    };
}

export function getProfilesState(): ProfilesState {
    return cloneState(state);
}

export function getActiveProfile(): Profile | undefined {
    if (!state.activeProfileId) return undefined;
    const profile = state.profiles[state.activeProfileId];
    if (!profile) return undefined;
    return cloneProfile(profile);
}

export function setActiveProfile(profileId: string): Profile {
    assertInitialized();
    const candidate = cloneState(state);
    const profile = candidate.profiles[profileId];
    if (!profile) {
        throw new Error(`Profile ${profileId} not found`);
    }

    candidate.activeProfileId = profileId;
    candidate.dirtyBoosterConfig = null;
    commitOrThrow(candidate);
    return cloneProfile(profile);
}

export function createProfile(options: {
    name: string;
    boosterConfig?: BoosterConfig;
    /** @deprecated use boosterConfig */
    config?: BoosterConfig;
    color?: string;
    tags?: string[];
}): Profile {
    assertInitialized();
    const candidate = cloneState(state);
    const boosterConfig = options.boosterConfig ?? options.config ?? getDefaultBoosterConfig();
    const profile = buildProfile({ name: options.name, boosterConfig, color: options.color, tags: options.tags });
    candidate.profiles[profile.id] = profile;
    candidate.order.push(profile.id);
    if (!candidate.activeProfileId) {
        candidate.activeProfileId = profile.id;
    }
    commitOrThrow(candidate);
    return cloneProfile(profile);
}

export function updateProfile(
    profileId: string,
    updates: Partial<Omit<Profile, 'id' | 'boosterConfig' | 'meta'>> & {
        boosterConfig?: BoosterConfig;
        /** @deprecated use boosterConfig */
        config?: BoosterConfig;
    }
): Profile {
    assertInitialized();
    const candidate = cloneState(state);
    const profile = candidate.profiles[profileId];
    if (!profile) {
        throw new Error(`Profile ${profileId} not found`);
    }

    if (typeof updates.name === 'string') {
        profile.name = updates.name;
    }

    if ('color' in updates) {
        profile.color = updates.color;
    }

    if ('tags' in updates) {
        profile.tags = updates.tags ? [...updates.tags] : undefined;
    }

    const newBoosterConfig = updates.boosterConfig ?? updates.config;
    if (newBoosterConfig) {
        profile.boosterConfig = cloneBoosterConfig(newBoosterConfig);
    }

    profile.meta.updatedAt = Date.now();
    commitOrThrow(candidate);
    return cloneProfile(profile);
}

export function deleteProfile(profileId: string): void {
    assertInitialized();
    const candidate = cloneState(state);
    if (!candidate.profiles[profileId]) {
        return;
    }

    if (candidate.activeProfileId === profileId) {
        throw new Error('Cannot delete the active profile. Switch profiles first.');
    }

    delete candidate.profiles[profileId];
    candidate.order = candidate.order.filter(id => id !== profileId);
    commitOrThrow(candidate);
}

export function setProfilesOrder(order: string[]): void {
    assertInitialized();
    const candidate = cloneState(state);
    const filteredOrder = order.filter(id => candidate.profiles[id]);

    if (filteredOrder.length !== candidate.order.length) {
        const missingIds = candidate.order.filter(id => !filteredOrder.includes(id));
        candidate.order = [...filteredOrder, ...missingIds];
    } else {
        candidate.order = filteredOrder;
    }

    commitOrThrow(candidate);
}

export function setProfilesUiEnabled(enabled: boolean): void {
    assertInitialized();
    const candidate = cloneState(state);
    if (candidate.uiEnabled === enabled) return;
    candidate.uiEnabled = enabled;
    commitOrThrow(candidate);
}

export function markDirtyBoosterConfig(config: BoosterConfig): void {
    assertInitialized();
    const candidate = cloneState(state);
    candidate.dirtyBoosterConfig = cloneBoosterConfig(config);
    commitOrThrow(candidate);
}

/** @deprecated use markDirtyBoosterConfig */
export const markDirtyConfig = markDirtyBoosterConfig;

export function clearDirtyBoosterConfig(): void {
    assertInitialized();
    const candidate = cloneState(state);
    if (!candidate.dirtyBoosterConfig) return;
    candidate.dirtyBoosterConfig = null;
    commitOrThrow(candidate);
}

/** @deprecated use clearDirtyBoosterConfig */
export const clearDirtyConfig = clearDirtyBoosterConfig;

export function saveActiveProfileBoosterConfig(config: BoosterConfig): Profile {
    assertInitialized();
    const candidate = cloneState(state);
    if (!candidate.activeProfileId) {
        throw new Error('No active profile to update.');
    }

    const profile = candidate.profiles[candidate.activeProfileId];
    if (!profile) {
        throw new Error('Active profile is missing.');
    }

    profile.boosterConfig = cloneBoosterConfig(config);
    profile.meta.updatedAt = Date.now();
    candidate.dirtyBoosterConfig = null;
    commitOrThrow(candidate);
    return cloneProfile(profile);
}

/** @deprecated use saveActiveProfileBoosterConfig */
export const saveActiveProfileConfig = saveActiveProfileBoosterConfig;

/**
 * מחזיר את הגדרות-משחק (wrapped) של הפרופיל הפעיל לפי gameId.
 */
export function getActiveProfileGameSettings(
    gameId: string,
): { schemaVersion: number; data: unknown } | undefined {
    if (!state.activeProfileId) return undefined;
    const profile = state.profiles[state.activeProfileId];
    if (!profile) return undefined;
    const wrapped = profile.gameSettings?.[gameId];
    return wrapped ? structuredClone(wrapped) : undefined;
}

/**
 * שומר הגדרות-משחק (wrapped) בפרופיל הפעיל. מחזיר את ה-Profile המעודכן.
 */
export function setActiveProfileGameSettings(
    gameId: string,
    wrapped: { schemaVersion: number; data: unknown },
): Profile {
    assertInitialized();
    const candidate = cloneState(state);
    if (!candidate.activeProfileId) {
        throw new Error('No active profile to update game settings for.');
    }

    const profile = candidate.profiles[candidate.activeProfileId];
    if (!profile) {
        throw new Error('Active profile is missing.');
    }

    if (!profile.gameSettings) {
        profile.gameSettings = {};
    }
    profile.gameSettings[gameId] = wrapped;
    profile.meta.updatedAt = Date.now();
    commitOrThrow(candidate);
    return cloneProfile(profile);
}

export function exportProfiles(): ProfilesExportPayload {
    assertInitialized();
    const profiles = state.order
        .map(id => state.profiles[id])
        .filter((profile): profile is Profile => Boolean(profile))
        .map(profile => cloneProfile(profile));

    return {
        schemaVersion: STATE_SCHEMA_VERSION,
        profiles,
        activeProfileId: state.activeProfileId,
        uiEnabled: state.uiEnabled,
    };
}

export function importProfiles(payload: unknown, options: { replace?: boolean } = {}): ProfilesState {
    const result = importProfilesResult(payload, options);
    if (result.isErr()) throw result.error;
    return result.value;
}

/** אימות ומיגרציה לפני import; כשל אינו משנה זיכרון או storage. */
export function importProfilesResult(payload: unknown, options: { replace?: boolean } = {}): Result<ProfilesState, ConfigError> {
    assertInitialized();
    if (!isRecord(payload) || !Array.isArray(payload.profiles))
        return err({ kind: 'validation', summary: 'Invalid import payload' });
    const profiles: Record<string, unknown> = {};
    const order: string[] = [];
    for (const p of payload.profiles) {
        if (!isRecord(p) || typeof p.id !== 'string' || profiles[p.id])
            return err({ kind: 'validation', summary: 'Invalid imported profile id' });
        profiles[p.id] = p; order.push(p.id);
    }
    const decoded = decodeProfiles({ ...payload, profiles, order, dirtyBoosterConfig: null });
    if (decoded.isErr()) return err(decoded.error);
    const imported = decoded.value.value;
    const next = options.replace ? imported : {
        ...state, profiles: { ...state.profiles, ...imported.profiles },
        order: [...state.order, ...imported.order.filter(id => !state.order.includes(id))],
        activeProfileId: imported.activeProfileId ?? state.activeProfileId,
        uiEnabled: imported.uiEnabled, dirtyBoosterConfig: null,
    };
    const saved = commitProfilesCandidateResult(next);
    return saved.isErr() ? err(saved.error) : ok(getProfilesState());
}

export function getProfilesRevision(): number { return revision; }
export function getProfilesRecoveryError(): ConfigError | null { return recoveryError; }
export function getProfilesWarnings(): readonly string[] { return [...recoveryWarnings]; }

/** בניית snapshot עבור שני מפתחות האחסון ללא פרסום ביניים. */
export function prepareActiveProfileConfig(config: BoosterConfig): ProfilesState {
    const candidate = cloneState(state);
    const active = candidate.activeProfileId && candidate.profiles[candidate.activeProfileId];
    if (active) { active.boosterConfig = cloneBoosterConfig(config); active.meta.updatedAt = Date.now(); }
    candidate.dirtyBoosterConfig = null;
    return candidate;
}

export function publishProfilesCandidate(candidate: ProfilesState): void {
    state = cloneState(candidate); revision++; recoveryWarnings = [];
    const read = readStored(PROFILES_KEY);
    if (read.isOk()) storedRaw = read.value;
    notifyListeners();
}

export function commitProfilesCandidateResult(candidate: ProfilesState, syncConfig = true): Result<void, ConfigError> {
    if (recoveryError) return err(recoveryError);
    const checked = ProfilesStateSchema(candidate);
    if (checked instanceof type.errors) return err({ kind: 'validation', summary: checked.summary });
    let serialized: string;
    try { serialized = JSON.stringify(checked); }
    catch (cause) { return err({ kind: 'validation', summary: 'Profiles must be serializable JSON', cause }); }
    const entries: StoredWrite[] = [];
    const active = checked.activeProfileId ? checked.profiles[checked.activeProfileId] : undefined;
    const previousActive = state.activeProfileId ? state.profiles[state.activeProfileId] : undefined;
    if (syncConfig && active && JSON.stringify(active.boosterConfig) !== JSON.stringify(previousActive?.boosterConfig)) {
        const rawConfig = readStored(CONFIG_KEY);
        if (rawConfig.isErr()) return err(rawConfig.error);
        let backupMigration = false;
        if (rawConfig.value !== null) {
            const parsed = parseStored(rawConfig.value);
            if (parsed.isErr()) return err(parsed.error);
            const decoded = decodeBoosterConfig(parsed.value);
            if (decoded.isErr()) return err(decoded.error);
            backupMigration = decoded.value.migrated;
        }
        entries.push({ key: CONFIG_KEY, value: JSON.stringify(active.boosterConfig), expected: rawConfig.value, backupMigration });
    }
    let backupMigration = false;
    if (storedRaw != null) {
        const parsed = parseStored(storedRaw);
        if (parsed.isErr()) return err(parsed.error);
        const decoded = decodeProfiles(parsed.value);
        if (decoded.isErr()) return err(decoded.error);
        backupMigration = decoded.value.migrated;
    }
    entries.push({ key: PROFILES_KEY, value: serialized, expected: storedRaw, backupMigration });
    const saved = writeStored(entries);
    if (saved.isErr()) return err(saved.error);
    publishProfilesCandidate(checked);
    return ok(undefined);
}
function commitOrThrow(candidate: ProfilesState): void {
    const saved = commitProfilesCandidateResult(candidate);
    if (saved.isErr()) throw saved.error;
}
function notifyListeners(): void {
    const snapshot = getProfilesState();
    for (const listener of listeners) {
        try { listener(snapshot); } catch (cause) { console.error('Profile listener failed', cause); }
    }
}

/** קריאה לא הרסנית: שגיאה נועלת כתיבה עד שחזור מפורש של המקור. */
export function loadProfilesResult(): Result<Decoded<ProfilesState>, ConfigError> {
    recoveryWarnings = [];
    const stored = readStored(PROFILES_KEY);
    if (stored.isErr()) { recoveryError = stored.error; return err(stored.error); }
    storedRaw = stored.value;
    let raw = stored.value;
    if (raw === null) {
        const old = readStored(OLD_STORAGE_KEY);
        if (old.isErr()) { recoveryError = old.error; return err(old.error); }
        raw = old.value;
    }
    if (raw === null) { recoveryError = null; return ok({ value: getProfilesState(), warnings: [], migrated: false, raw: null }); }
    const parsed = parseStored(raw);
    if (parsed.isErr()) { recoveryError = parsed.error; return err(parsed.error); }
    const decoded = decodeProfiles(parsed.value);
    if (decoded.isErr()) { recoveryError = decoded.error; return err(decoded.error); }
    recoveryError = null; recoveryWarnings = [...decoded.value.warnings];
    state = cloneState(decoded.value.value); revision++;
    notifyListeners();
    return decoded;
}

function cloneState(value: ProfilesState): ProfilesState {
    return {
        schemaVersion: value.schemaVersion,
        profiles: Object.fromEntries(
            Object.entries(value.profiles).map(([id, profile]) => [id, cloneProfile(profile)]),
        ),
        order: [...value.order],
        activeProfileId: value.activeProfileId,
        uiEnabled: value.uiEnabled,
        dirtyBoosterConfig: value.dirtyBoosterConfig ? cloneBoosterConfig(value.dirtyBoosterConfig) : null,
    };
}

function buildProfile(options: {
    id?: string;
    name: string;
    boosterConfig: BoosterConfig;
    gameSettings?: Record<string, { schemaVersion: number; data: unknown }>;
    color?: string;
    tags?: string[];
    createdAt?: number;
    updatedAt?: number;
}): Profile {
    const createdAt = options.createdAt ?? Date.now();
    const updatedAt = options.updatedAt ?? createdAt;

    const profile: Profile = {
        id: options.id ?? createProfileId(),
        name: options.name || DEFAULT_PROFILE_NAME,
        boosterConfig: cloneBoosterConfig(options.boosterConfig),
        meta: {
            createdAt,
            updatedAt,
        },
    };

    if (options.color !== undefined) {
        profile.color = options.color;
    }
    if (options.tags !== undefined) {
        profile.tags = [...options.tags];
    }
    if (options.gameSettings && Object.keys(options.gameSettings).length > 0) {
        profile.gameSettings = structuredCloneGameSettings(options.gameSettings);
    }

    return profile;
}

function cloneProfile(profile: Profile): Profile {
    // חשוב: לא להציב undefined בשדות אופציונליים (color, tags, gameSettings) — ArkType
    // מפרש שדות אופציונליים כ"לא חייב להופיע, אבל אם מופיע חייב להיות type נכון".
    const cloned: Profile = {
        id: profile.id,
        name: profile.name,
        boosterConfig: cloneBoosterConfig(profile.boosterConfig),
        meta: { ...profile.meta },
    };
    if (profile.color !== undefined) {
        cloned.color = profile.color;
    }
    if (profile.tags !== undefined) {
        cloned.tags = [...profile.tags];
    }
    if (profile.gameSettings !== undefined) {
        cloned.gameSettings = structuredCloneGameSettings(profile.gameSettings);
    }
    return cloned;
}

function structuredCloneGameSettings(
    gs: Record<string, { schemaVersion: number; data: unknown }>,
): Record<string, { schemaVersion: number; data: unknown }> {
    return typeof structuredClone === 'function'
        ? structuredClone(gs)
        : JSON.parse(JSON.stringify(gs));
}

function cloneBoosterConfig(config: BoosterConfig): BoosterConfig {
    return typeof structuredClone === 'function'
        ? structuredClone(config)
        : JSON.parse(JSON.stringify(config));
}

function assertInitialized(): void {
    if (!isInitialized) {
        throw new Error('Profile manager was not initialized. Call initializeProfiles() first.');
    }
}

function createEmptyState(): ProfilesState {
    return {
        schemaVersion: STATE_SCHEMA_VERSION,
        profiles: {},
        order: [],
        activeProfileId: null,
        uiEnabled: false,
        dirtyBoosterConfig: null,
    };
}

function createProfileId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `profile-${Math.random().toString(36).slice(2, 11)}`;
}
