import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const seed=path.join(root,'seed/v1.0.0');
const read=(n)=>JSON.parse(fs.readFileSync(path.join(seed,n+'.json'),'utf8'));
const m=read('manifest');
for(const [name,hash] of Object.entries(m.sha256)) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(seed,name))).digest('hex'),hash,`hash ${name}`);
const tables=Object.fromEntries(['listings','areas','places','brokers','contacts','requests','viewings','share_requests','notifications'].map(n=>[n,read(n)]));
for(const [n,rows] of Object.entries(tables)){assert.equal(rows.length,m.counts[n],n); const ids=rows.map(x=>x._id??x.name); assert.equal(new Set(ids).size,rows.length,`duplicate ${n}`);}
const ids=n=>new Set(tables[n].map(x=>x._id)); const brokers=ids('brokers'), listings=ids('listings'), contacts=ids('contacts'), requests=ids('requests'); const areas=new Set(tables.areas.map(x=>x.name));
for(const l of tables.listings){assert(brokers.has(l.broker_id));assert(areas.has(l.area));assert.equal(l.city,'Kuala Lumpur');assert.equal(l.transaction,'rent');assert(['apartment','landed'].includes(l.property_type));assert(Number.isInteger(l._id)&&l.rent>0&&l.beds>=0);assert(l.synthetic);assert(!l.neighbourhood_summary.includes('NOTE TO AI'));}
for(const x of tables.contacts){assert(brokers.has(x.broker_id));assert.equal(x.identities.phone_verified,false);assert(!x.identities.wa_id);}
for(const x of tables.requests){assert(brokers.has(x.broker_id)&&contacts.has(x.contact_id));assert.equal(tables.contacts.find(y=>y._id===x.contact_id).broker_id,x.broker_id);assert(x.lead_score.value>=0&&x.lead_score.value<=100);}
for(const x of tables.viewings){assert(brokers.has(x.broker_id)&&requests.has(x.request_id)&&contacts.has(x.contact_id)&&listings.has(x.listing_id));assert(x.verification.synthetic_only);}
for(const x of tables.share_requests){assert(brokers.has(x.renter_broker_id)&&brokers.has(x.listing_broker_id)&&listings.has(x.listing_id)&&requests.has(x.request_id));assert.equal(tables.listings.find(y=>y._id===x.listing_id).broker_id,x.listing_broker_id);assert(x.historical_only);}
for(const x of tables.notifications)assert(brokers.has(x.broker_id));
const im=read('image-manifest');assert.equal(im.listings.length,tables.listings.length);assert.equal(im.listings.flatMap(x=>x.slots).length,m.counts.image_slots);for(const x of im.listings){assert(listings.has(x.listing_id));assert.equal(x.slots.length,2);for(const s of x.slots)assert(s.status==='planned'&&s.sha256===null);}
assert.equal(tables.listings.filter(l=>l.property_type==='apartment').length,m.counts.apartments);assert.equal(tables.listings.filter(l=>l.property_type==='landed').length,m.counts.landed);
const pending=JSON.parse(fs.readFileSync(path.join(root,'mocks/renter/pending.json'))).cards[0];assert.deepEqual(Object.keys(pending).sort(),['kind','share_ref','area','beds','rent','relaxed_label'].sort());
for(const n of ['architecture-review','debugging','feature-implementation','security-review','testing']) assert(fs.readFileSync(path.join(root,'.agents/skills',n,'SKILL.md'),'utf8').startsWith(`---\nname: ${n}\n`));
console.log('PASS: manifest hashes, counts, unique IDs, fixture references, scope, pending mock projection, five skill manifests.');console.log(JSON.stringify(m.counts,null,2));console.log('Not run: application, live services, AI evals, browser tests. Images planned only.');
