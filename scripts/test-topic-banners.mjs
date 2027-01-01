// Node 24: no build, network or credentials needed. Run: node scripts/test-topic-banners.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { TOPIC_BANNERS, topicBannerForImage } from "../src/lib/flow/topic-banners.ts";
const original = readFileSync(new URL("../src/lib/flow/flows.generated.ts", import.meta.url), "utf8");
const urls = [...original.matchAll(/"image": "([^"]+)"/g)].map(m => m[1]);
assert.equal(urls.length, 25);
const mapped = urls.filter(url => topicBannerForImage(url));
assert.equal(mapped.length, 24);
assert.equal(urls.find(url=>!topicBannerForImage(url)).endsWith("big_911e2ad360f84cb62c7de77ab0ace3a8.jpg"), true);
assert.equal(topicBannerForImage(undefined), undefined);
assert.equal(topicBannerForImage("https://example.test/big_cef0cfe4560a87cb0a9711163bf5eaba.png"), undefined);
assert.equal(topicBannerForImage("constructor"), undefined);
for (const entry of Object.values(TOPIC_BANNERS)) {
  assert.ok(existsSync(new URL("../public"+entry.photo,import.meta.url)), entry.photo);
  for(const lang of ["de","en","ru"]) {
    assert.equal(entry.copy[lang].length,2);
    assert.ok(entry.copy[lang].every(text=>text.trim().length>0));
  }
}
assert.equal(TOPIC_BANNERS.housing.photo,TOPIC_BANNERS.pathHome.photo);
assert.notEqual(TOPIC_BANNERS.housing.photo,TOPIC_BANNERS.jobs.photo);
assert.notEqual(TOPIC_BANNERS.ai.photo,TOPIC_BANNERS.tools.photo);
console.log(`PASS: ${mapped.length} legacy title images, existing genuine photo retained, ${Object.keys(TOPIC_BANNERS).length} localized banner definitions and local assets.`);
