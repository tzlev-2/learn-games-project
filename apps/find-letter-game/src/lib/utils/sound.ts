import { preparedAudio } from "../offline/media";
import { feedbackUrls } from "../offline/plan";

type SoundType = "success" | "error";
const sounds = new Map<SoundType, HTMLAudioElement>();

/** טעינה מראש שומרת את הניגון עצמו בתוך אירוע הלחיצה, גם אחרי פתיחה ללא רשת. */
export async function loadFeedback() {
  const urls = feedbackUrls();
  await Promise.all(
    (["success", "error"] as const).map(async (type) => {
      const prepared = await preparedAudio(urls[type]);
      const old = sounds.get(type);
      if (old?.src.startsWith("blob:")) URL.revokeObjectURL(old.src);
      sounds.set(type, new Audio(prepared ? URL.createObjectURL(prepared) : urls[type]));
    }),
  );
}

if (typeof window !== "undefined") void loadFeedback();

function play(type: SoundType): void {
  const audio = sounds.get(type);
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch((e) => console.warn(`[sound] failed to play ${type}`, e));
}

/** צליל הצלחה */
export const playSuccess = () => play("success");
/** צליל שגיאה */
export const playError = () => play("error");
export const playWin = playSuccess;
