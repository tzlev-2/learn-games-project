import { version } from "$app/environment";
import { base } from "$app/paths";
import { offlineBase } from "./cache";

type ShellStatus = "ready" | "version" | "missing" | "error" | "unsupported";

/** מוודאים שהעובד של המשחק עצמו שולט בחלון ושכל נכסי הגרסה זמינים. */
export async function inspectShell(prepare: boolean): Promise<ShellStatus> {
  try {
    if (!offlineBase(base) || !navigator.serviceWorker || !("caches" in globalThis)) {
      return "unsupported";
    }
    const workers = navigator.serviceWorker;
    const url = new URL(base + "/service-worker.js", location.origin).href;
    if (prepare && workers.controller?.scriptURL !== url) {
      const registration = await workers.register(url);
      const worker = registration.installing ?? registration.active;
      if (worker && worker.state !== "activated") {
        await new Promise<void>((resolve) => {
          const finish = () => {
            worker.removeEventListener("statechange", changed);
            clearTimeout(timer);
            resolve();
          };
          const changed = () => {
            if (worker.state === "activated" || worker.state === "redundant") finish();
          };
          const timer = setTimeout(finish, 20000);
          worker.addEventListener("statechange", changed);
        });
      }
    }
    const controller = workers.controller;
    if (controller?.scriptURL !== url) return "missing";
    const registration = await workers.getRegistration();
    if (registration?.scope !== location.origin + base + "/" || registration.waiting) return "version";
    return await new Promise<ShellStatus>((resolve) => {
      const channel = new MessageChannel();
      const finish = (status: ShellStatus) => {
        clearTimeout(timer);
        channel.port1.close();
        resolve(status);
      };
      const timer = setTimeout(() => finish("error"), 20000);
      channel.port1.onmessage = ({ data }) => {
        if (data === "ready" || data === "missing" || data === "version") finish(data);
        else finish("error");
      };
      controller.postMessage((prepare ? "prepare:" : "check:") + version, [channel.port2]);
    });
  } catch {
    return "error";
  }
}
