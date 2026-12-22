import { base } from "$app/paths";
import { addProfilesListener, getActiveProfile } from "learn-booster-kit";
import { createLetterDevice } from "platform-client/device";
import { setTeacherCapture } from "$lib/stores/learning";

// בהפצה העצמאית של המשחק אין שרת צימוד.
export const inPilot = base === "/find-letter";
export const profile = $state({ id: "", name: "" });
export const device = createLetterDevice(() => profile.id);

export function connectTeacher() {
  if (!inPilot) return;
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
