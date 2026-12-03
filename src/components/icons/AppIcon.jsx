import { getIconName } from "./iconRegistry.js";

const drawings = {
  emblem: <><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="6.2" strokeDasharray="1 2" /><circle cx="12" cy="12" r="3.2" /><path d="M5.7 8.4C3.2 10.2 3.2 13.8 5.7 15.6M18.3 8.4c2.5 1.8 2.5 5.4 0 7.2M10.6 15.5l.3 5 1.1 1 1.1-1 .3-5" /></>,
  launcher: <><path d="M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7zM13.5 13.5h7v7h-7z" /><path d="M17 15.5v3M15.5 17h3" /></>,
  files: <><path d="M3 7V4h7l2 2h9v14H3z" /><path d="M3 9h18" /></>,
  folder: <><path d="M2.5 7V4.5h7l2 2h10v13h-19z" /><path d="M2.5 9h19" /></>,
  document: <><path d="M6 2.5h8l4 4v15H6z" /><path d="M14 2.5v4h4M9 11h6M9 14.5h6M9 18h4" /></>,
  terminal: <><path d="M3 4h18v16H3z" /><path d="m7 9 3 3-3 3M12.5 15H17" /></>,
  monitor: <><path d="M3 4h18v13H3zM8 21h8M12 17v4" /><path d="m5.5 12 3-3 2.2 4 2.5-6 2 5 2-2" /></>,
  network: <><circle cx="12" cy="4.5" r="2" /><circle cx="5" cy="18.5" r="2" /><circle cx="19" cy="18.5" r="2" /><circle cx="12" cy="13" r="2" /><path d="M12 6.5v4.5M10.5 14.3l-4 2.8M13.5 14.3l4 2.8" /></>,
  sysspectogram: <><path d="M3 19V9M7 19V5M11 19v-7M15 19V3M19 19v-9M23 19V7" /></>,
  pentagra: <><path d="M12 3 21 9.5 17.5 20h-11L3 9.5z" /><circle cx="12" cy="3" r="1.2" /><circle cx="21" cy="9.5" r="1.2" /><circle cx="17.5" cy="20" r="1.2" /><circle cx="6.5" cy="20" r="1.2" /><circle cx="3" cy="9.5" r="1.2" /><path d="m3 9.5 14.5 10.5M21 9.5 6.5 20" /></>,
  gavel: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /><path d="M3 4v4M1 6h4M19 19l3 3" /></>,
  rustcraft: <><path d="m4 7 6-3.5 6 3.5v7l-6 3.5L4 14zM10 10.5l6-3.5 5 3v7l-5 3-6-3.5" /><path d="M10 10.5v7M16 7v6M4 7l6 3.5" /></>,
  mail: <><path d="M3 5h18v14H3z" /><path d="m3.5 6 8.5 7 8.5-7" /></>,
  data: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  media: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><path d="M12 3v6M21 12h-6M12 21v-6M3 12h6" /></>,
  settings: <><path d="M10 2.5h4l.7 2.4 2 .9 2.3-1.1 2.8 2.8-1.1 2.3.9 2 .4.2v4l-2.4.7-.9 2 1.1 2.3-2.8 2.8-2.3-1.1-2 .9-.7 2.4h-4l-.7-2.4-2-.9-2.3 1.1-2.8-2.8 1.1-2.3-.9-2-.4-.2v-4l2.4-.7.9-2L4.2 7.6 7 4.8l2.3 1.1 2-.9z" transform="translate(1 -1) scale(.92)" /><circle cx="12" cy="12" r="3" /></>,
  wired: <><circle cx="12" cy="12" r="2" /><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4 4a11.2 11.2 0 0 0 0 16M20 4a11.2 11.2 0 0 1 0 16" /></>,
  minimize: <path d="M5 17h14" />,
  maximize: <path d="M5 5h14v14H5z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  application: <><rect x="3" y="3" width="8" height="8" /><rect x="13" y="3" width="8" height="8" /><rect x="3" y="13" width="8" height="8" /><rect x="13" y="13" width="8" height="8" /></>,
};

export default function AppIcon({ name, size = 18, strokeWidth = 1.65, className = "" }) {
  const icon = getIconName(name);
  return <svg className={`app-icon${className ? ` ${className}` : ""}`} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false">{drawings[icon]}</svg>;
}
