'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {scanPacks,detectedNamespace}=require('../src/storage/pack-browser');

test('pack browser scans immediate packs, reads metadata and namespaces, and excludes exports and unrelated folders',t=>{
    const root=fs.mkdtempSync(path.join(os.tmpdir(),'mcpskins-browser-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
    const make=(folder,namespaces)=>{for(const namespace of namespaces)fs.mkdirSync(path.join(root,folder,'data',namespace,'skins'),{recursive:true});return path.join(root,folder);};
    const first=make('first',['alpha']);make('second',['beta','gamma']);make('Packed',['excluded']);
    fs.mkdirSync(path.join(root,'Plugin'));fs.mkdirSync(path.join(root,'.hidden','data','secret','skins'),{recursive:true});
    fs.writeFileSync(path.join(first,'mcpskins_manager.json'),JSON.stringify({title:'A Team Pack',author:'Team'}));
    const packs=scanPacks(fs,path,root);
    assert.deepEqual(packs.map(pack=>[pack.folder,pack.namespace]),[['first','alpha'],['second','beta'],['second','gamma']]);
    assert.equal(packs[0].title,'A Team Pack');assert.equal(packs[0].author,'Team');assert.equal(packs[1].multiple,true);
    assert.equal(detectedNamespace(fs,path,first,'wrong_previous_namespace'),'alpha');
    assert.equal(detectedNamespace(fs,path,path.join(root,'second'),'gamma'),'gamma');
    assert.equal(fs.existsSync(path.join(root,'skin_manager_settings.json')),false);
    // A regular Minecraft data namespace must not hide the skin namespace.
    fs.mkdirSync(path.join(first,'data','minecraft','tags'),{recursive:true});assert.equal(detectedNamespace(fs,path,first),'alpha');
    assert.throws(()=>scanPacks(fs,path,path.join(root,'missing')),/does not exist/);
});

test('an empty new pack is listed and malformed metadata does not hide its namespace',t=>{
    const root=fs.mkdtempSync(path.join(os.tmpdir(),'mcpskins-browser-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
    fs.mkdirSync(path.join(root,'Empty','data','custom_namespace','skins'),{recursive:true});
    fs.writeFileSync(path.join(root,'Empty','mcpskins_manager.json'),'{broken');
    const packs=scanPacks(fs,path,root);assert.equal(packs.length,1);assert.equal(packs[0].namespace,'custom_namespace');assert.equal(packs[0].title,'Empty');assert.ok(packs[0].warning);
});
