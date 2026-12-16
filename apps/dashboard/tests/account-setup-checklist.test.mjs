import test from 'node:test'; import assert from 'node:assert/strict';
import { buildSetupSteps } from '../src/components/account-setup-checklist.tsx';
const slots=(ok)=>({profile:{slots:[{id:'product-photo',status:'ready'},{id:'front-label',status:ok?'ready':'demo'},{id:'tag-position',status:ok?'ready':'demo'}]}});
test('account checklist marks a step done only with confirmed data',()=>{const s=buildSetupSteps({batches:[{}],users:[{tenant_slug:'b'},{tenant_slug:'b'}],assets:[slots(false),slots(true)],keys:[{status:'active'},{status:'revoked'}],tenantSlug:'b'});
 assert.deepEqual(s.map(x=>x.state),['done','done','pending','done']); assert.match(s[2].detail,/1 de 2/);});
test('account checklist never marks unreadable sources as done',()=>{const s=buildSetupSteps({batches:null,users:null,assets:null,keys:null,tenantSlug:'b'});assert.ok(s.every(x=>x.state==='unknown'));});
test('account checklist keeps empty accounts pending',()=>{const s=buildSetupSteps({batches:[],users:[{tenant_slug:'b'}],assets:[],keys:[],tenantSlug:'b'});assert.deepEqual(s.map(x=>x.state),['pending','pending','pending','pending']);});

test('the photo step names the count of labels without leaking template code', () => {
  const ready = { profile: { slots: ['product-photo', 'front-label', 'tag-position'].map((id) => ({ id, status: 'ready' })) } };
  const steps = buildSetupSteps({ batches: [], users: [], assets: [ready, {}], keys: [], tenantSlug: 'demo' });
  const photos = steps.find((step) => step.id === 'photos');
  assert.match(photos.detail, /^1 de 2 etiquetas con foto/);
  assert.doesNotMatch(photos.detail, /[{}]/);
});
