import { PROFILE } from "../data/profile.js";

const nickname = PROFILE.identity.nickname;
const username = PROFILE.identity.username;

export const NAVI_CONFIG = Object.freeze({
  systemName: "COPLAND OS ENTERPRISE",
  systemMark: "NAVI PERSONAL COMPUTER",
  computerName: "NAVI",
  version: "0.9.0 / BROWSER ENVIRONMENT",
  hostname: "wired",
  username: nickname,
  publicIdentity: username,
  prompt: `${nickname}@wired:~$`,
  avatarUrl: `https://github.com/${username}.png`,
  role: PROFILE.role.en.toUpperCase(),
  theme: "Pale blue-gray",
  sessionLabel: "VIRTUAL SESSION / NODE_07",
  audioSource: null,
  audioTrackTitle: "MEDIA SOURCE NOT CONFIGURED",
});
