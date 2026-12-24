"use strict";

// Each immutable bundle is decoded once, outside the UI thread.
self.onmessage = async ({data}) => {
  try {
    const ranking = data?.ranking === true;
    const sha = ranking ? data.sha : data;
    if (!/^[a-f0-9]{64}$/.test(sha)) throw Error("Hash inválido");
    const response = await fetch("./snapshots/" + sha + (ranking ? ".gz" : ".json"),{cache:"force-cache"});
    if (!response.ok) throw Error("Índice indisponível");
    const bytes = ranking ? await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() :
      await response.arrayBuffer();
    const hash = await crypto.subtle.digest("SHA-256",bytes);
    const actual = Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
    if (sha !== actual) throw Error("Índice corrompido");
    self.postMessage(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    self.postMessage(null);
  }
};
