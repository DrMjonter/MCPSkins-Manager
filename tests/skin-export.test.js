'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib');
const {PackPaths}=require('../src/domain/paths');
const {RegistryRepository}=require('../src/storage/registry');
const {skinExportPlan,MANIFEST}=require('../src/assets/skin-export');
const {createZip}=require('../src/integration/zip');
const {ArchiveCache,ZipPack}=require('../src/gunpacks/archive');
const {statusKey}=require('../src/domain/status');

function fixture(t) {
    const root=fs.mkdtempSync(path.join(os.tmpdir(),'mcpskins-skin-upload-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
    const paths=new PackPaths(path,root,'Pack','example'),repository=new RegistryRepository(fs,paths);
    const write=(name,data)=>{const file=path.join(paths.pack,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.isBuffer(data) || typeof data==='string'?data:JSON.stringify(data));return file;};
    const png=(width=32,height=32)=>{const bytes=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);bytes.write('IHDR',12);bytes.writeUInt32BE(width,16);bytes.writeUInt32BE(height,20);return bytes;};
    const skin={id:'uzi_copper',name:'Uzi | Copper',author:'Artist',subtitle:'Flavor',collection:'First',rarity:'mythic',label_color:'#ABCDEF',description:'Copper skin',is_new:true,limited:true,unlocked:false,locked_text:'Win',weight:3,variants:['uzi_blue'],levels:[{variant:'uzi_blue',requires:{kills:30}}],future:{preserved:true}};
    const data={base_gun:'tacz:uzi',author:'Registry Author',future_registry:{preserved:true},skins:[skin,{id:'uzi_blue',name:'Uzi | Blue',rarity:'common'}]};
    const registry=write('data/example/skins/uzi.json',data),base='assets/mcpskins/textures/skins/tacz/uzi/uzi_copper';
    write(base+'.png',png());write(base+'_n.png',png());write(base+'_s.png',png());write(base+'_hud.png',png(96,32));write(base+'_icon.png',png());
    write('assets/mcpskins/textures/skins/tacz/uzi/uzi_blue.png',png());
    const row=repository.discover().rows[0],metadata={title:'Pack Title',author:'Team Author',version:'2.0',weapon_models:{'gun:tacz:uzi':'tacz:gun/uzi_geo'},weapon_lod_models:{'gun:tacz:uzi':'tacz:gun/lod/uzi'},skin_statuses:{[statusKey(paths,row)]:'custom_review'}};
    write('mcpskins_manager.json',metadata);
    return {root,paths,repository,write,png,row,skin,data,registry,base,metadata};
}
const options={customStatuses:[{id:'custom_review',label:'Review',order:15,color:'#123456'}],weaponDisplayName:'Uzi'};

test('single-skin upload ZIP preserves raw metadata and separate authors without including other skins or private manager data',async t=>{
    const f=fixture(t),before=fs.readFileSync(f.registry,'utf8'),plan=skinExportPlan(f.repository,f.row,f.metadata,options),m=plan.manifest;
    assert.equal(m.format,'mcpskins.skin');assert.equal(m.format_version,1);assert.deepEqual(m.skin,f.skin);assert.deepEqual(m.registry.metadata.future_registry,{preserved:true});assert.equal(Object.hasOwn(m.registry.metadata,'skins'),false);
    assert.equal(m.author.skin,'Artist');assert.equal(m.author.registry,'Registry Author');assert.equal(m.author.effective,'Artist');assert.equal(m.pack.author,'Team Author');
    assert.equal(m.manager.status.id,'custom_review');assert.equal(m.manager.status.label,'Review');assert.equal(m.manager.name_prefix,'Uzi');assert.equal(m.manager.custom_model,false);
    assert.ok(m.dependencies.skins.some(s=>s.id==='uzi_blue' && !s.bundled));assert.ok(m.warnings.length);
    assert.equal(plan.entries.some(e=>e.name.includes('uzi_blue.png')),false);assert.equal(plan.entries.some(e=>e.name.endsWith('mcpskins_manager.json')),false);
    assert.equal(JSON.stringify(m).includes(f.root),false);
    const output=path.join(f.root,'skin.zip');fs.writeFileSync(output,await createZip(plan.entries,zlib.deflateRawSync));
    const zip=new ZipPack(new ArchiveCache(fs),output,zlib.inflateRawSync);assert.deepEqual(JSON.parse(zip.read(MANIFEST)),m);assert.deepEqual(zip.read(f.base+'.png'),f.png());
    assert.equal(fs.readFileSync(f.registry,'utf8'),before);
});

test('upload includes runtime geometry, reference geometry, PBR sidecars, animations, custom rarities, and only relevant collection resources and translations',t=>{
    const f=fixture(t),geo={'minecraft:geometry':[{bones:[]}]};
    f.write(f.base+'.geo.json',geo);f.write('assets/tacz/geo_models/gun/uzi_geo__skin_uzi_copper.json',geo);f.write('assets/tacz/geo_models/gun/lod/uzi__skin_uzi_copper.json',geo);
    f.write(f.base+'_s.png.mcmeta',{animation:{frametime:2}});f.write('assets/mcpskins/animations/skins/tacz/uzi/uzi_copper.animation.json',{animations:{}});
    f.write('data/example/skin_rarities/mythic.json',{name:'Mythic',color:'#ABCDEF',fuses_into:'divine'});f.write('data/example/skin_rarities/divine.json',{name:'Divine',color:'#FFFFFF'});
    f.write('data/example/collection_cases/first.json',{collection:'First',price:12,shop_icon:'example:textures/gui/first.png'});
    f.write('data/example/collection_cases/other.json',{collection:'Other',price:99,shop_icon:'example:textures/gui/other.png'});
    f.write('assets/example/textures/gui/first.png',f.png());f.write('assets/example/textures/gui/other.png',f.png());
    f.write('data/example/skin_lang/en_us.json',{'skin.uzi_copper.name':'Copper','skin.uzi_blue.name':'Blue','collection.first':'First Collection','rarity.mythic':'Mythic'});
    const plan=skinExportPlan(f.repository,f.row,f.metadata,options),m=plan.manifest,names=plan.entries.map(e=>e.name);
    assert.equal(m.manager.custom_model,true);assert.ok(names.includes('assets/tacz/geo_models/gun/uzi_geo__skin_uzi_copper.json'));assert.ok(names.includes('assets/tacz/geo_models/gun/lod/uzi__skin_uzi_copper.json'));
    const reference=m.assets.find(a=>a.role==='editing_reference');assert.equal(reference.runtime_path,null);assert.ok(reference.path.startsWith('references/models/'));
    assert.ok(names.includes(f.base+'_s.png.mcmeta'));assert.ok(names.some(name=>name.endsWith('.animation.json')));
    assert.ok(names.includes('data/example/skin_rarities/divine.json'));assert.ok(names.includes('assets/example/textures/gui/first.png'));assert.equal(names.includes('assets/example/textures/gui/other.png'),false);
    assert.equal(names.includes('data/example/collection_cases/other.json'),false);
    const language=m.supporting_data.find(d=>d.kind==='language').data;assert.equal(language['skin.uzi_copper.name'],'Copper');assert.equal(language['skin.uzi_blue.name'],undefined);
});

test('editing references never enable custom geometry and unsaved or stale source files cannot yield a misleading upload',t=>{
    const f=fixture(t);f.write(f.base+'.geo.json',{'minecraft:geometry':[{bones:[]}]});
    f.write('assets/tacz/geo_models/gun/uzi__skin_uzi_copper.json',{'minecraft:geometry':[{bones:[]}]});
    const plan=skinExportPlan(f.repository,f.row,f.metadata,options);assert.equal(plan.manifest.manager.custom_model,false);
    assert.equal(plan.entries.some(e=>e.name==='assets/tacz/geo_models/gun/uzi__skin_uzi_copper.json'),false);
    fs.appendFileSync(path.join(f.paths.pack,f.base+'.png'),'changed');assert.throws(()=>plan.assertUnchanged(),/changed/);
    const changed=JSON.parse(fs.readFileSync(f.registry,'utf8'));changed.skins[0].name='Changed';fs.writeFileSync(f.registry,JSON.stringify(changed));assert.throws(()=>skinExportPlan(f.repository,f.row,f.metadata,options),/changed on disk/);
});

test('missing color textures fail clearly and registry author remains a fallback rather than the pack author',t=>{
    const f=fixture(t);delete f.data.skins[0].author;f.write('data/example/skins/uzi.json',f.data);f.row=f.repository.discover().rows[0];
    const plan=skinExportPlan(f.repository,f.row,f.metadata,options);assert.equal(plan.manifest.author.effective,'Registry Author');assert.equal(plan.manifest.author.skin,null);
    fs.unlinkSync(path.join(f.paths.pack,f.base+'.png'));assert.throws(()=>skinExportPlan(f.repository,f.row,f.metadata,options),/texture is missing/);
});

test('namespaced IDs use their own texture namespace and path traversal or symbolic links are refused',t=>{
    const f=fixture(t);f.data.skins[0].id='community:uzi-copper';f.write('data/example/skins/uzi.json',f.data);f.row=f.repository.discover().rows[0];
    const texture='assets/community/textures/skins/tacz/uzi/uzi-copper.png';f.write(texture,f.png());
    const plan=skinExportPlan(f.repository,f.row,f.metadata,options);assert.ok(plan.entries.some(entry=>entry.name===texture));assert.equal(plan.manifest.skin.id,'community:uzi-copper');
    const wrapped={...fs,readdirSync(directory,settings){const entries=fs.readdirSync(directory,settings);return settings?.withFileTypes?entries.map(entry=>entry.name==='uzi-copper.png'?{name:entry.name,isSymbolicLink:()=>true}:entry):entries;}};
    assert.throws(()=>skinExportPlan({fs:wrapped,paths:f.paths},f.row,f.metadata,options),/symbolic links/);
    f.data.skins[0].id='../escape';f.write('data/example/skins/uzi.json',f.data);f.row=f.repository.discover().rows[0];assert.throws(()=>skinExportPlan(f.repository,f.row,f.metadata,options),/Unsafe/);
});
