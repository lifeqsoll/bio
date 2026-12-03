import { useState } from "react";
import { PROFILE } from "../data/profile.js";
import { NAVI_CONFIG } from "../config/navi.js";

export default function IdentityPanel({ lang, onOpen }) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const ru = lang === "ru";
  return (
    <button className="identity-panel" type="button" onClick={() => onOpen("profile")}>
      <span className="identity-avatar"><span className="identity-avatar-fallback">{PROFILE.identity.nickname.slice(0, 1)}.</span>{!avatarFailed && <img src={NAVI_CONFIG.avatarUrl} alt="" onError={() => setAvatarFailed(true)} />}</span>
      <span className="identity-copy"><strong>{PROFILE.identity.nickname.toUpperCase()}</strong><span>@{PROFILE.identity.username}</span><small>{PROFILE.role[ru ? "ru" : "en"].toUpperCase()}</small></span>
      <span className="identity-state"><i />{ru ? "СЕССИЯ АКТИВНА" : "SESSION ACTIVE"}</span>
    </button>
  );
}
