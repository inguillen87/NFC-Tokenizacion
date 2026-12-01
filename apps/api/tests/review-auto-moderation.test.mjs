import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {decideReviewAutoModeration} from '../src/lib/review-auto-moderation.ts';

const owner={title:'Excelente guarda',body:'Lo abrimos en familia y estaba perfecto, muy buen equilibrio.',hasOwnership:true,nfcValidated:true};

test('a verified owner with a clean review is published automatically',()=>{
 const decision=decideReviewAutoModeration(owner);
 assert.deepEqual(decision,{publish:true,moderationStatus:'approved',visibility:'public',reasons:[]});
});

for(const [name,patch,reason] of [
 ['without ownership',{hasOwnership:false},'ownership_not_verified'],
 ['without a validated NFC message',{nfcValidated:false},'nfc_message_not_validated'],
 ['with a link',{body:'Muy bueno, compralo en www.ofertas-vino.com antes que se agote'},'contains_link'],
 ['with an email',{body:'Muy bueno, escribime a vendo@correo.com para comprar más barato'},'contains_email'],
 ['with a phone number',{body:'Muy bueno, llamame al +54 9 261 555 1234 y te lo vendo'},'contains_phone'],
 ['with insults',{body:'Una mierda de vino, no lo compren nunca más por favor'},'contains_blocked_language'],
 ['shouting',{body:'MUY BUENO ESTE VINO LO RECOMIENDO A TODOS LOS QUE LEAN'},'mostly_uppercase'],
 ['too short to auto publish',{body:'Muy rico vino.'},'body_too_short_for_auto_publish'],
]){
 test('review goes to brand moderation '+name,()=>{
  const decision=decideReviewAutoModeration({...owner,...patch});
  assert.equal(decision.publish,false);assert.equal(decision.moderationStatus,'pending');assert.equal(decision.visibility,'private');
  assert.ok(decision.reasons.includes(reason),decision.reasons.join(','));
 });
}

test('the consumer route requires a claimed ownership and never publishes tap-only reviews',async()=>{
 const route=await readFile(new URL('../src/app/consumer/experiences/route.ts',import.meta.url),'utf8');
 assert.match(route,/error: "ownership_required" \}, 403/);
 assert.match(route,/if \(!hasOwnership\) return json\(\{ ok: false, error: "ownership_required" \}, 403\);/);
 assert.match(route,/o\.status = 'claimed'/);
 assert.match(route,/moderation_status = \$\{autoModeration\.moderationStatus\}/);
 assert.doesNotMatch(route,/'approved',\s*'public'/);
});

test('the public passport feed only shows approved public reviews from a claimed owner of the unit',async()=>{
 const route=await readFile(new URL('../src/app/public/product-reviews/route.ts',import.meta.url),'utf8');
 assert.match(route,/JOIN consumer_product_ownerships o ON o\.id = e\.ownership_id AND o\.consumer_id = e\.consumer_id AND o\.status = 'claimed'/);
 assert.match(route,/e\.moderation_status = 'approved'/);assert.match(route,/e\.visibility = 'public'/);
 assert.doesNotMatch(route,/consumer_id AS|e\.city|uid_hex AS/);
});
