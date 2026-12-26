import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateContent} from '../dist/content-validation.mjs';
import {renderPage} from '../dist/ui.mjs';
const content=JSON.parse(fs.readFileSync(new URL('../content/site.json',import.meta.url),'utf8'));
const properties=JSON.parse(fs.readFileSync(new URL('../content/inventory.json',import.meta.url),'utf8'));
assert.equal(validateContent(content),content);
assert.throws(()=>validateContent({...content,process:null}));
assert.throws(()=>validateContent({...content,home:{...content.home,modules:['contact','contact']}}));
assert.throws(()=>validateContent({...content,home:{...content.home,photo:'javascript:alert(1)'}}));
assert.throws(()=>validateContent({...content,posts:[{...content.posts[0],sections:[]}]}));
const unsafe=structuredClone(content);unsafe.home.title='<script>alert(1)</script>';const home=renderPage({content:unsafe,properties,reviews:[]},'home');assert(!home.includes('<script>'));assert(home.includes('&lt;script&gt;'));
let handler,mode='ok';const calls=[];
globalThis.Deno={env:{get:n=>({SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test-service'}[n]||'')},serve:fn=>handler=fn};
globalThis.fetch=async(url,opts)=>{const body=opts.body&&typeof opts.body==='string'?JSON.parse(opts.body):null;calls.push({url,opts,body});if(url.endsWith('/confort4_bridge_token'))return Response.json('test-link');if(url.endsWith('/confort4-link'))return Response.json({items:[]});if(url.endsWith('/confort4_merge_inventory'))return Response.json(0);if(url.endsWith('/confort4_username_email'))return Response.json('test@editor.invalid');if(url.endsWith('/confort4_rate_gate'))return Response.json(mode!=='rate');if(url.endsWith('/confort4_actor_role'))return Response.json(mode==='nonmember'?null:'admin');if(url.includes('/auth/v1/token?'))return Response.json({access_token:'test',user:{id:'validated-user'}});if(url.endsWith('/auth/v1/user'))return Response.json(mode==='unauthorized'?{}:{id:'validated-user',factors:mode==='enroll'?[]:[{status:'verified'}]},{status:mode==='unauthorized'?401:200});if(url.endsWith('/confort4_public_site'))return Response.json({content,properties,reviews:[]});if(url.endsWith('/confort4_advisor_cards'))return Response.json(body.p_items);if(url.endsWith('/confort4_catalog_picker'))return Response.json([]);if(url.endsWith('/confort4_history_manage')||url.endsWith('/confort4_history_admin'))return Response.json([]);if(url.endsWith('/confort4_admin'))return Response.json(mode==='nonmember'?{message:'not_a_member'}:mode==='conflict'?{message:'version_conflict'}:{revision:2},{status:['nonmember','conflict'].includes(mode)?400:200});throw Error('Unexpected '+url);};
// Both deployments use the exact same validated module.
assert.equal(fs.readFileSync(new URL('../dist/content-validation.mjs',import.meta.url),'utf8'),fs.readFileSync(new URL('../supabase/functions/confort4-site/content-validation.mjs',import.meta.url),'utf8'));
await import('../supabase/functions/confort4-site/index.ts');
const jwt='e30.'+btoa(JSON.stringify({aal:'aal1'}))+'.x';
const req=(body,origin='https://danyethxoxo.github.io')=>new Request('https://example.invalid',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer '+(mode==='mfa'?jwt:jwt.replace(btoa(JSON.stringify({aal:'aal1'})),btoa(JSON.stringify({aal:'aal2'}))))},body:JSON.stringify(body)});
assert.equal((await handler(req({action:'public'},'https://evil.invalid'))).status,403);
assert.equal((await handler(req(null))).status,400);
assert.equal((await handler(req({action:'invalid-action'}))).status,400);
let res=await handler(req({action:'public'}));assert.equal(res.status,200);assert(!calls.some(c=>c.url.endsWith('/auth/v1/user')));
mode='unauthorized';assert.equal((await handler(req({action:'bootstrap'}))).status,401);
mode='nonmember';assert.equal((await handler(req({action:'bootstrap'}))).status,403);
mode='mfa';assert.equal((await handler(req({action:'bootstrap'}))).status,200);
mode='enroll';assert.equal((await handler(req({action:'bootstrap'}))).status,200);mode='ok';assert.equal((await handler(req({action:'login',args:{username:'<script>',password:'fake-only'}}))).status,401);mode='rate';assert.equal((await handler(req({action:'public'}))).status,429);mode='ok';assert.equal((await handler(req({action:'login',args:{username:'testadmin',password:'test-only'}}))).status,200);
mode='ok';calls.length=0;res=await handler(req({action:'save',args:{content,revision:1},p_user:'spoofed-user'}));assert.equal(res.status,200);assert.equal(calls.find(c=>c.body?.p_action==='save').body.p_user,'validated-user');
assert.equal((await handler(req({action:'save',args:{content:{}}}))).status,400);
assert.equal((await handler(req({action:'upload',args:{mime:'image/svg+xml',data:btoa('<svg/>')}}))).status,400);
assert.equal((await handler(req({action:'upload',args:{mime:'image/png',data:btoa('not a png')}}))).status,400);
mode='conflict';assert.equal((await handler(req({action:'publish',args:{revision:1}}))).status,409);
mode='ok';calls.length=0;assert.equal((await handler(req({action:'history',args:{id:'b487a75d-10e5-4b14-86b5-9539984df359',cancelled:true},p_user:'spoofed'}))).status,200);assert.equal(calls.find(c=>c.url.endsWith('/confort4_history_admin')).body.p_user,'validated-user');assert.equal((await handler(req({action:'history',args:{id:'invalid',cancelled:true}}))).status,400);
console.log('PASS: CMS structure, escaped content, public feed, account validation, membership, password-only access, actor binding, revision conflicts and upload validation.');

// Construction and land are independent measurements, never substitutes.
const surfaceProperty={...properties[0],tipo:'Casa en condominio',m2_construccion:180,m2_terreno:240};
const surfacePage=p=>renderPage({content,properties:[p],reviews:[]},'property',{id:p.id});
assert.match(surfacePage(surfaceProperty),/m\u00b2 construidos/);
assert.match(surfacePage(surfaceProperty),/m\u00b2 terreno/);
assert(!surfacePage({...surfaceProperty,tipo:'Departamento'}).includes('m\u00b2 terreno'));
assert(!surfacePage({...surfaceProperty,tipo:'Departamento',m2_construccion:null}).includes('m\u00b2 construidos'));
assert(!surfacePage(surfaceProperty).includes('m\u00b2 publicados'));
console.log('PASS: independent construction and house land facts, missing measurements omitted.');

mode='ok';calls.length=0;assert.equal((await handler(req({action:'history',args:{id:'b487a75d-10e5-4b14-86b5-9539984df359',status:'expirada',visible:true},p_user:'spoofed'}))).status,200);assert.equal(calls.find(c=>c.url.endsWith('/confort4_history_manage')).body.p_user,'validated-user');assert.equal((await handler(req({action:'history',args:{id:'b487a75d-10e5-4b14-86b5-9539984df359',status:'evil',visible:true}}))).status,400);assert.equal((await handler(req({action:'history',args:{id:'b487a75d-10e5-4b14-86b5-9539984df359',status:'vendida',visible:'false'}}))).status,400);

mode='ok';calls.length=0;for(const url of ['https://confort4.kw.com/es-419/property/example/2010854313871104','http://kw.com/es-419/property/example/2010854313871104'])assert.equal((await handler(req({action:'resolve_property',args:{url}}))).status,200);assert.equal(calls.find(c=>c.url.endsWith('/confort4_catalog_picker')).body.p_reference,'2010854313871104');for(const url of ['https://kw.com.evil.invalid/property/x/2010854313871104','https://127.0.0.1/property/x/2010854313871104','https://kw.com:444/property/x/2010854313871104','https://user:pass@kw.com/property/x/2010854313871104'])assert.equal((await handler(req({action:'resolve_property',args:{url}}))).status,400);assert.equal((await handler(req({action:'catalog'}))).status,200);

assert.equal(calls.findLast(c=>c.url.endsWith('/confort4_advisor_cards')).body.p_user,'validated-user');
