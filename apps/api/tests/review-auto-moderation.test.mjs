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

import {readReviewPointsPolicy} from '../src/lib/review-points.ts';
test('review points are opt-in per program and bounded',()=>{
 assert.equal(readReviewPointsPolicy({rules_json:{pointsPerValidTap:10}}),null);
 assert.equal(readReviewPointsPolicy({rules_json:{pointsPerPublishedReview:20}}),20);
 assert.equal(readReviewPointsPolicy({rules_json:'{"pointsPerPublishedReview":5}'}),5);
 for(const bad of [0,-1,1.5,10001,'20',null])assert.equal(readReviewPointsPolicy({rules_json:{pointsPerPublishedReview:bad}}),null);
 assert.equal(readReviewPointsPolicy({rules_json:'{broken'}),null);
});
test('points are awarded once per published owner review and only from publish paths',async()=>{
 const lib=await readFile(new URL('../src/lib/review-points.ts',import.meta.url),'utf8');
 assert.match(lib,/idempotencyKey: `review:\$\{review\.id\}`/);
 assert.match(lib,/o\.status = 'claimed'/);assert.match(lib,/e\.moderation_status = 'approved'/);assert.match(lib,/source: "REVIEW_PUBLISHED"/);
 const consumer=await readFile(new URL('../src/app/consumer/experiences/route.ts',import.meta.url),'utf8');
 assert.match(consumer,/autoModeration\.publish && item\?\.id \? await awardPublishedReviewPoints/);
 const admin=await readFile(new URL('../src/app/admin/consumer-experiences/route.ts',import.meta.url),'utf8');
 assert.match(admin,/moderationStatus === "approved" && visibility === "public" \? await awardPublishedReviewPoints/);
 const migration=await readFile(new URL('../db/migrations/20261201090000_0126_review_published_points_source.sql',import.meta.url),'utf8');
 assert.match(migration,/ALTER TYPE points_source ADD VALUE IF NOT EXISTS 'REVIEW_PUBLISHED'/);
});

import {readReviewPhotoBonusPolicy} from '../src/lib/review-points.ts';
test('photo bonus is separate, idempotent and only on top of base review points',async()=>{
 assert.equal(readReviewPhotoBonusPolicy({rules_json:{pointsPerReviewPhotoBonus:10}}),10);
 assert.equal(readReviewPhotoBonusPolicy({rules_json:{pointsPerReviewPhotoBonus:0}}),null);
 const lib=await readFile(new URL('../src/lib/review-points.ts',import.meta.url),'utf8');
 assert.match(lib,/idempotencyKey: `review-photo:\$\{review\.id\}`/);
 assert.match(lib,/bonus && \(result\.awarded \|\| result\.duplicate\)/);
 const route=await readFile(new URL('../src/app/public/product-reviews/route.ts',import.meta.url),'utf8');
 assert.match(route,/incentive,/);assert.doesNotMatch(route,/consumer_id AS|email|display_name/);
});

import {reviewerLevel,maskReviewerContact} from '../src/lib/review-auto-moderation.ts';
test('reviewer levels progress and never claim certification',()=>{
 assert.equal(reviewerLevel(0).key,'none');assert.equal(reviewerLevel(0).nextAt,1);
 assert.equal(reviewerLevel(1).key,'first');assert.equal(reviewerLevel(1).nextAt,3);
 assert.equal(reviewerLevel(5).key,'trusted');assert.equal(reviewerLevel(5).nextAt,10);
 assert.equal(reviewerLevel(12).key,'reference');assert.equal(reviewerLevel(12).nextAt,null);
 assert.equal(reviewerLevel(-3).key,'none');assert.equal(reviewerLevel(1.5).key,'none');
 for(const n of [1,3,10])assert.doesNotMatch(reviewerLevel(n).label,/certific/i);
});
test('reviewer ranking masks contact data',async()=>{
 assert.equal(maskReviewerContact('Marcelo@Gmail.com',null),'ma•••@gmail.com');
 assert.equal(maskReviewerContact('',' +54 9 261 555-1234'),'•••• 234');
 assert.equal(maskReviewerContact(null,null),'Titular verificado');
 const route=await readFile(new URL('../src/app/admin/consumer-experiences/route.ts',import.meta.url),'utf8');
 assert.match(route,/reviewer: maskReviewerContact\(row\.email, row\.phone\)/);assert.match(route,/o\.status = 'claimed'/);
 assert.doesNotMatch(route,/^export (function|const) (mask|load)/m);
});

test('helpful votes need a consumer session, one vote per person and never on own review',async()=>{
 const route=await readFile(new URL('../src/app/consumer/review-helpful/route.ts',import.meta.url),'utf8');
 assert.match(route,/error: "unauthorized" \}, 401/);assert.match(route,/error: "own_review" \}, 403/);
 assert.match(route,/ON CONFLICT \(experience_id, consumer_id\) DO NOTHING/);assert.match(route,/enforceCriticalRateLimit/);
 assert.match(route,/o\.status = 'claimed'/);
 const pub=await readFile(new URL('../src/app/public/product-reviews/route.ts',import.meta.url),'utf8');
 assert.match(pub,/ORDER BY helpful_count DESC, e\.created_at DESC/);
 const migration=await readFile(new URL('../db/migrations/20261201100000_0127_review_helpful_votes.sql',import.meta.url),'utf8');
 assert.match(migration,/PRIMARY KEY \(experience_id, consumer_id\)/);
});
