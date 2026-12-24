"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname,"../scout90-profiles.js"),"utf8");
const {normalizePlayerProfile,portrait} = vm.runInNewContext(source.split('document.addEventListener("error"')[0] +
  "\n({normalizePlayerProfile,portrait})",{URL,Intl,flagAssets:{},h:value=>String(value).replaceAll("<","&lt;")});
const photoUrl = "https://upload.wikimedia.org/wikipedia/commons/1/12/Test.jpg";
const sourceUrl = "https://commons.wikimedia.org/wiki/File:Test.jpg";
const payload = {id:5,photoUrl,fieldProvenance:{photoUrl:{sourceUrl,license:"CC BY 4.0",
  details:{author:"Photographer",licenseUrl:"https://creativecommons.org/licenses/by/4.0/"}}}};

test("Commons portraits link to the attributed file and reject unrelated hosts and player IDs",()=>{
  const bio = normalizePlayerProfile(payload,5);
  assert.equal(bio.photoUrl,photoUrl);
  assert.equal(bio.photoCredit.author,"Photographer");
  assert.match(portrait({player:{name:"Player Test"}},bio),/href="https:\/\/commons\.wikimedia\.org\/wiki\/File:Test\.jpg"/);
  assert.equal(normalizePlayerProfile(payload,7).photoUrl,undefined);
  assert.equal(normalizePlayerProfile({...payload,photoUrl:"https://example.org/photo.jpg"},5).photoUrl,undefined);
  assert.equal(normalizePlayerProfile({id:5,photoUrl},5).photoUrl,undefined);
  assert.equal(normalizePlayerProfile({id:5,photoUrl:"https://img.sofascore.com/api/v1/player/5/image?old"},5).photoUrl,
    "https://img.sofascore.com/api/v1/player/5/image");
});
