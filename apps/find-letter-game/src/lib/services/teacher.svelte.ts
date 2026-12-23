import { base } from "$app/paths";
import { addProfilesListener, getActiveProfile } from "learn-booster-kit";
import { createLetterDevice } from "platform-client/device";
import { offlineBase } from "$lib/offline/cache";
import { setTeacherCapture } from "$lib/stores/learning";

// בהפצה העצמאית של המשחק אין שרת צימוד. בניסוי ובאתר המשחקים הוא באותה כתובת.
export const hasTeacher = offlineBase(base);
export const profile = $state({ id: "", name: "" });
export const device = createLetterDevice(() => profile.id);

export function connectTeacher() {
  if (!hasTeacher) return;
  const refresh = () => {
    const current = getActiveProfile();
    profile.id = current?.id ?? "";
    profile.name = current?.name ?? "";
  };
  refresh();
  const unsubscribe = addProfilesListener(refresh);
  const close = device.connect();
  setTeacherCapture(() => device.capture());
  return () => {
    setTeacherCapture(() => undefined);
    unsubscribe();
    close();
  };
}
