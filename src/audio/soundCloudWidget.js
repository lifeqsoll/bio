const SCRIPT_URL = "https://w.soundcloud.com/player/api.js";
let widgetApiPromise;

export function getSoundCloudEmbedUrl(trackUrl) {
  if (!trackUrl) return "";
  const params = new URLSearchParams({
    url: trackUrl,
    auto_play: "false",
    visual: "false",
    show_artwork: "true",
    show_user: "true",
    show_comments: "false",
    show_teaser: "true",
    hide_related: "true",
    color: "547a91",
  });
  return `https://w.soundcloud.com/player/?${params.toString()}`;
}

export function loadSoundCloudWidget({ windowLike = globalThis.window, documentLike = globalThis.document } = {}) {
  if (windowLike?.SC?.Widget) return Promise.resolve(windowLike.SC.Widget);
  if (!windowLike || !documentLike) return Promise.reject(new Error("SoundCloud Widget API needs a browser document."));
  if (widgetApiPromise) return widgetApiPromise;
  widgetApiPromise = new Promise((resolve, reject) => {
    let script = documentLike.querySelector(`script[src="${SCRIPT_URL}"]`);
    const reset = () => { widgetApiPromise = null; };
    const check = () => {
      if (windowLike.SC?.Widget) resolve(windowLike.SC.Widget);
      else { reset(); reject(new Error("SoundCloud Widget API did not initialize.")); }
    };
    if (!script) {
      script = documentLike.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.addEventListener("load", check, { once: true });
      script.addEventListener("error", () => { reset(); reject(new Error("SoundCloud Widget API could not be loaded.")); }, { once: true });
      documentLike.head.appendChild(script);
      return;
    }
    script.addEventListener("load", check, { once: true });
    script.addEventListener("error", () => { reset(); reject(new Error("SoundCloud Widget API could not be loaded.")); }, { once: true });
  });
  return widgetApiPromise;
}
