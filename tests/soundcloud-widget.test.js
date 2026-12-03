import test from "node:test";
import assert from "node:assert/strict";
import { MEDIA_CONFIG } from "../src/config/media.js";
import { getSoundCloudEmbedUrl } from "../src/audio/soundCloudWidget.js";

test("default music configuration points to Bôa Duvet and keeps autoplay disabled", () => {
  assert.equal(MEDIA_CONFIG.provider, "SoundCloud");
  assert.equal(MEDIA_CONFIG.title, "Duvet");
  assert.equal(MEDIA_CONFIG.artist, "Bôa");
  const embed = new URL(getSoundCloudEmbedUrl(MEDIA_CONFIG.trackUrl));
  assert.equal(embed.origin, "https://w.soundcloud.com");
  assert.equal(embed.searchParams.get("auto_play"), "false");
  assert.equal(embed.searchParams.get("url"), MEDIA_CONFIG.trackUrl);
  assert.equal(embed.searchParams.get("show_user"), "true");
});
