"use strict";

// Each immutable bundle is decoded once, outside the UI thread.
self.onmessage = async ({data:sha}) => {
  try {
    if (!/^[a-f0-9]{64}$/.test(sha)) throw Error("Hash inválido");
    const response = await fetch("./snapshots/" + sha + ".json",{cache:"force-cache"});
    if (!response.ok) throw Error("Índice indisponível");
    const bytes = await response.arrayBuffer();
    const hash = await crypto.subtle.digest("SHA-256",bytes);
    const actual = Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
    if (sha !== actual) throw Error("Índice corrompido");
    self.postMessage(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    self.postMessage(null);
  }
};
