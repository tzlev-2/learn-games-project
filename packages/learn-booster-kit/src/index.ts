export { default as VideoDialog } from "./ui/components/VideoDialog.svelte";
export { default as LoadingSpinner } from "./ui/components/LoadingSpinner.svelte";
export { default as Modal } from "./ui/components/Modal.svelte";
export { default as VideoMain } from "./ui/VideoMain.svelte";
export { default as SiteBoosterMain } from "./ui/SiteBoosterMain.svelte";
export { default as Settings } from "./ui/components/Settings.svelte";
export { default as SettingsForm } from "./ui/components/SettingsForm.svelte";
export { default as GameSettingsPage } from "./ui/components/GameSettingsPage.svelte";
export { default as ProfileBar } from "./ui/components/ProfileBar.svelte";
export { default as SettingRow } from "./ui/components/SettingRow.svelte";
export { default as BoosterContainer } from "./ui/BoosterContainer.svelte";
export { boosterService } from "./lib/booster-service";
export type { BoosterServiceInitialized } from "./lib/booster-service";
export * from "./types";
export * from "./lib/config";
export {
  defineGameSettings,
  resolveGameSettings,
  diffSettings,
  migrateStateV2toV3,
} from "./lib/config/game-settings";
export type {
  GameSettingsHandle,
  GameSettingsScope,
  GameSettingsDefinition,
} from "./lib/config/game-settings";
export * as configManager from "./lib/config/config-manager";
export {
  registerGameSchema,
  runGameSettingsMigrations,
} from "./lib/config/migrations";
export type { GameSchemaEntry } from "./lib/config/migrations";
export * from "./lib/result";

// Re-export key constants/types from schemas for consumers
export type { BoosterConfig, GameSettingsEntry } from "./schemas";
export { BOOSTER_CONFIG_SCHEMA_VERSION, STATE_SCHEMA_VERSION } from "./schemas";
export { getAppsList } from "./lib/fully-kiosk";
export { default as ProgressWidget } from "./ui/ProgressWidget.svelte";
export { default as AdminGate } from "./ui/AdminGate.svelte";
export { isFullyKiosk } from "./lib/fully-kiosk";
export * as gingim from "./lib/gingim";
export { default as OverlayTimerPage } from "./ui/OverlayTimerPage.svelte";
export { default as OverlayTimerSettings } from "./ui/components/OverlayTimerSettings.svelte";

// === Animations (helpers) ===
export { useShake } from "./ui/animations/use-shake.svelte";
export { usePop } from "./ui/animations/use-pop.svelte";

// === Icons ===
export { default as BoxIcon } from "./ui/primitives/icons/BoxIcon.svelte";
export { default as PencilIcon } from "./ui/primitives/icons/PencilIcon.svelte";
export { default as TrashIcon } from "./ui/primitives/icons/TrashIcon.svelte";
export { default as SpeakerIcon } from "./ui/primitives/icons/SpeakerIcon.svelte";
export { default as RefreshIcon } from "./ui/primitives/icons/RefreshIcon.svelte";
export { default as SettingsIcon } from "./ui/primitives/icons/SettingsIcon.svelte";
export { default as GiftIcon } from "./ui/primitives/icons/GiftIcon.svelte";
export { default as GamepadIcon } from "./ui/primitives/icons/GamepadIcon.svelte";
export { default as CardsIcon } from "./ui/primitives/icons/CardsIcon.svelte";
export { default as BrainIcon } from "./ui/primitives/icons/BrainIcon.svelte";
export { default as PaletteIcon } from "./ui/primitives/icons/PaletteIcon.svelte";
export { default as LettersIcon } from "./ui/primitives/icons/LettersIcon.svelte";
export { default as ShapesIcon } from "./ui/primitives/icons/ShapesIcon.svelte";
export { default as BookOpenIcon } from "./ui/primitives/icons/BookOpenIcon.svelte";
export { default as RainbowIcon } from "./ui/primitives/icons/RainbowIcon.svelte";
export { default as CircleIcon } from "./ui/primitives/icons/CircleIcon.svelte";
export { default as StarIcon } from "./ui/primitives/icons/StarIcon.svelte";
export { default as SparklesIcon } from "./ui/primitives/icons/SparklesIcon.svelte";
export { default as TrophyIcon } from "./ui/primitives/icons/TrophyIcon.svelte";
export { default as PartyPopperIcon } from "./ui/primitives/icons/PartyPopperIcon.svelte";
export { default as ArrowRightIcon } from "./ui/primitives/icons/ArrowRightIcon.svelte";
export { default as FoldersIcon } from "./ui/primitives/icons/FoldersIcon.svelte";
export { default as EyeIcon } from "./ui/primitives/icons/EyeIcon.svelte";
export { default as EyeOffIcon } from "./ui/primitives/icons/EyeOffIcon.svelte";
export { default as LightbulbIcon } from "./ui/primitives/icons/LightbulbIcon.svelte";
export { default as CheckIcon } from "./ui/primitives/icons/CheckIcon.svelte";
export { default as BackspaceIcon } from "./ui/primitives/icons/BackspaceIcon.svelte";
export { default as XIcon } from "./ui/primitives/icons/XIcon.svelte";
export { default as PlayIcon } from "./ui/primitives/icons/PlayIcon.svelte";

export { default as TrainIcon } from "./ui/primitives/icons/TrainIcon.svelte";
export { default as BicepsIcon } from "./ui/primitives/icons/BicepsIcon.svelte";

// === Primitives ===
export { default as Button } from "./ui/primitives/Button.svelte";
export { default as IconButton } from "./ui/primitives/IconButton.svelte";
export { default as SegmentedControl } from "./ui/primitives/SegmentedControl.svelte";
export { default as ScoreBadge } from "./ui/primitives/ScoreBadge.svelte";
export { default as Card } from "./ui/primitives/Card.svelte";
export { default as CooldownOverlay } from "./ui/primitives/CooldownOverlay.svelte";
export { cooldownProgress } from "./ui/primitives/cooldown-math";

// === Shell ===
export { default as HeaderBar } from "./ui/shell/HeaderBar.svelte";
export { default as GameShell } from "./ui/shell/GameShell.svelte";
export { default as StartScreen } from "./ui/shell/StartScreen.svelte";

// === Content (multi-axis ContentProvider — platform-plan §5) ===
export * from "./content";

// === Games shell (P5): audio (sound / tts / voice assets), shuffle, CooldownRing, HomeIcon ===
export * from "./lib/audio";
export { shuffleArray } from "./lib/utils/shuffle-array";
export { default as CooldownRing } from "./ui/primitives/CooldownRing.svelte";
export { default as HomeIcon } from "./ui/primitives/icons/HomeIcon.svelte";

export { loadVideoUrlsResult } from "./lib/video/video-loader";
export { getVideoBlobResult } from "./lib/fully-kiosk/fully-kiosk";
export type { LoadedVideos } from "./lib/video/video-loader";
export type { MediaError, OwnedVideoUrl } from "./lib/video/media-result";
