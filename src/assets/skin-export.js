'use strict';
const {clone,isObject,equalJSON,baseWeapon,itemKind,validWeapon}=require('../domain/skin');
const {rowStatus,statusKey}=require('../domain/status');
const {modelKey,resourcePath}=require('../gunpacks/catalog');
const {safeEntry}=require('../gunpacks/archive');
const {parseJSONC}=require('../gunpacks/jsonc');
const {scanRarities}=require('../storage/rarities');
const {isFile,isDirectory,assertNoSymbolicLinks}=require('../storage/files');
const {pngDimensions}=require('./lod');
const {VERSION}=require('../version');

const MANIFEST='mcpskins-skin.json';
const encode=value=>new TextEncoder().encode(JSON.stringify(value,null,2)+'\n');
const decode=bytes=>new TextDecoder().decode(bytes);

function skinExportPlan(repository,row,metadata={},options={}) {
    const {fs,paths}=repository,path=paths.path,entries=new Map(),assets=new Map(),watches=new Map(),warnings=[],supporting=[];
    const relative=file=>path.relative(paths.pack,file).replace(/\\/g,'/');
    const safe=file=>{
        if(!safeEntry(relative(file)))throw new Error('Skin export path falls outside the selected pack.');
        assertNoSymbolicLinks(fs,path,paths.pack,file);
    };
    const stamp=file=>{const s=fs.statSync(file);return s.size+':'+s.mtimeMs+':'+s.ctimeMs;};
    const watch=file=>{
        safe(file);if(!isFile(fs,file))throw new Error('Required skin export file is missing: '+relative(file));
        if(fs.statSync(file).size>256*1024*1024)throw new Error('Skin export file exceeds 256 MB: '+relative(file));
        if(!watches.has(file))watches.set(file,stamp(file));
        return ()=>{safe(file);if(!isFile(fs,file) || stamp(file)!==watches.get(file))throw new Error('A skin file changed. Try Export Skin again: '+relative(file));};
    };
    const read=file=>{const check=watch(file);check();const bytes=fs.readFileSync(file);check();return bytes;};
    const parse=file=>parseJSONC(decode(read(file)));
    const record=(file,role,runtime=true,archivePath=relative(file),bytes=null)=>{
        safe(file);if(!fs.existsSync(file))return null;
        if(!safeEntry(archivePath))throw new Error('Unsafe archive path.');
        const check=watch(file);
        if(entries.has(archivePath))return assets.get(archivePath);
        if(entries.size>=2048)throw new Error('This skin has too many related files to export.');
        const descriptor={path:archivePath,role,runtime_path:runtime?relative(file):null,size:bytes?bytes.length:fs.statSync(file).size,
            content_type:file.endsWith('.png')?'image/png':file.endsWith('.ogg')?'audio/ogg':'application/json'};
        const entry={name:archivePath,filename:file,read:()=>{check();const result=bytes || fs.readFileSync(file);check();return result;}};
        entries.set(archivePath,entry);assets.set(archivePath,descriptor);return descriptor;
    };
    const png=(file,role)=>{
        if(!isFile(fs,file))return null;
        const descriptor=record(file,role),sidecar=file+'.mcmeta';
        const mcmeta=isFile(fs,sidecar)?parse(sidecar):null;
        if(mcmeta!==null && !isObject(mcmeta))throw new Error('Invalid animation metadata: '+relative(sidecar));
        const frame=pngDimensions(read(file),mcmeta);descriptor.frame_width=frame.width;descriptor.frame_height=frame.height;
        if(mcmeta)record(sidecar,'animation_metadata');
        return descriptor;
    };
    const directoryEntries=directory=>{
        safe(path.join(directory,'__scan__'));
        if(!isDirectory(fs,directory))return [];
        return fs.readdirSync(directory,{withFileTypes:true}).filter(entry=>!entry.isSymbolicLink()).sort((a,b)=>a.name.localeCompare(b.name));
    };
    if(!/^data\/[^/]+\/skins\/.+\.json$/.test(relative(row.filename)))throw new Error('Choose a saved skin registry inside the pack.');
    const registry=parse(row.filename);
    if(!isObject(registry) || !Array.isArray(registry.skins))throw new Error('The skin registry is invalid. Refresh Files before exporting.');
    const skin=registry.skins[row.index];
    if(!isObject(skin) || !equalJSON(registry,row.data) || !equalJSON(skin,row.skin))throw new Error('This skin changed on disk. Refresh Files before exporting.');
    const metadataFile=path.join(paths.pack,'mcpskins_manager.json');
    if(isFile(fs,metadataFile)){metadata=parse(metadataFile);if(!isObject(metadata))throw new Error('Pack metadata must be a JSON object.');}
    const weapon=baseWeapon(registry),kind=itemKind(registry),id=skin.id;
    if(!validWeapon(weapon) || typeof id!=='string' || !id)throw new Error('The skin needs a valid weapon and skin ID before exporting.');
    const colon=id.indexOf(':'),namespace=colon<0?'mcpskins':id.slice(0,colon),skinPath=colon<0?id:id.slice(colon+1),weaponPath=weapon.replace(':','/');
    if(!/^[a-z0-9_.-]+$/.test(namespace) || !/^[a-z0-9_./-]+$/.test(skinPath) || !safeEntry(skinPath) || !safeEntry(weaponPath))throw new Error('Unsafe skin asset ID.');
    if(registry.skins.filter(s=>s?.id===id).length!==1)throw new Error('This registry contains duplicate skin IDs. Fix them before exporting.');
    const base=paths.inside(paths.folder,'assets',namespace,'textures','skins',...weaponPath.split('/'),...skinPath.split('/'));
    if(!png(base+'.png','color'))throw new Error('The skin texture is missing. Save it in Blockbench or use Open Model to prepare it before exporting.');
    const textureKinds=kind==='gun'?['','_icon','_hud','_hud_empty','_lod']:['','_icon'];
    for(const suffix of textureKinds)for(const map of ['','_n','_s'])png(base+suffix+map+'.png',suffix?suffix.slice(1)+map:map==='_n'?'normal':map==='_s'?'specular':'color');
    for(const [suffix,label] of [['_icon','icon'],...(kind==='gun'?[['_hud','HUD']]:[])])if(!isFile(fs,base+suffix+'.png'))warnings.push('No '+label+' image is included.');
    if(kind==='gun')record(paths.inside(paths.folder,'assets',namespace,'animations','skins',...weaponPath.split('/'),...skinPath.split('/'))+'.animation.json','animation');

    const modelId=id.replace(/[:/]/g,'_'),key=modelKey(weapon,kind),references=metadata.weapon_models || {},lodReferences=metadata.weapon_lod_models || {};
    const models={main_reference:typeof references[key]==='string'?references[key]:null,lod_reference:typeof lodReferences[key]==='string'?lodReferences[key]:null,custom_model:false};
    const modelFile=reference=>paths.inside(paths.folder,...resourcePath(reference,'geo_models','.json').slice(0,-5).split('/'))+'__skin_'+modelId+'.json';
    for(const [reference,role] of [[models.main_reference,'model'],[models.lod_reference,'lod_model']])if(reference) {
        const descriptor=record(modelFile(reference),role);if(descriptor){descriptor.model_reference=reference;if(role==='model')models.custom_model=true;}
    }
    // Older packs may have canonical models but no remembered source reference.
    const gun=weapon.split('/').pop().split(':').pop(),modelNamespace=weapon.split(':')[0];
    for(const [ref,role] of [[modelNamespace+':gun/'+gun,'model'],[modelNamespace+':gun/'+gun+'_geo','model'],[modelNamespace+':gun/lod/'+gun,'lod_model']]) {
        if(kind!=='gun')continue;
        if(role==='model' && models.main_reference || role==='lod_model' && Object.hasOwn(lodReferences,key))continue;
        const descriptor=record(modelFile(ref),role);
        if(descriptor){descriptor.model_reference=ref;if(role==='model'){models.custom_model=true;models.main_reference=ref;}else models.lod_reference=ref;}
    }
    for(const suffix of ['.geo.json','.json'])record(base+suffix,'editing_reference',false,'references/models/'+modelId+suffix);

    const dataRoot=paths.inside(paths.folder,'data'),namespaces=directoryEntries(dataRoot).filter(e=>e.isDirectory()).map(e=>e.name);
    const rarityScan=scanRarities(fs,paths),rarity=String(skin.rarity || 'common').toLowerCase(),rarityIds=new Set(),queue=[rarity];
    const definition=(file,role,data)=>{
        if(!isObject(data))throw new Error('Invalid '+role+' definition: '+relative(file));
        const descriptor=record(file,role);supporting.push({kind:role,path:descriptor.path,data:clone(data)});
    };
    while(queue.length) {
        const rarityId=queue.shift();if(rarityIds.has(rarityId))continue;rarityIds.add(rarityId);
        const found=rarityScan.definitions[rarityId];if(!found)continue;
        const data=parse(found.filename);definition(found.filename,'rarity',data);
        if(typeof data.fuses_into==='string')queue.push(data.fuses_into.toLowerCase());
        if(Array.isArray(data.fuses_into))for(const target of data.fuses_into)if(typeof target?.rarity==='string')queue.push(target.rarity.toLowerCase());
    }
    if(!Object.hasOwn(rarityScan.rarities,rarity))warnings.push('The rarity definition is not available in this pack: '+rarity+'.');
    const collection=typeof skin.collection==='string'?skin.collection.trim():'';
    for(const ns of namespaces) {
        const cases=path.join(dataRoot,ns,'collection_cases');
        if(collection)for(const entry of directoryEntries(cases).filter(e=>e.isFile() && e.name.endsWith('.json'))) {
            const file=path.join(cases,entry.name);let data;try{data=parse(file);}catch{warnings.push('Skipped unreadable collection metadata: '+relative(file));continue;}
            if(isObject(data) && typeof data.collection==='string' && (data.collection==='*' || data.collection.trim().toLowerCase()===collection.toLowerCase()))definition(file,'collection',data);
        }
        const language=path.join(dataRoot,ns,'skin_lang');
        for(const entry of directoryEntries(language).filter(e=>e.isFile() && e.name.endsWith('.json'))) {
            const file=path.join(language,entry.name);let data;try{data=parse(file);}catch{warnings.push('Skipped unreadable language metadata: '+relative(file));continue;}if(!isObject(data))continue;
            const collectionKey='collection.'+collection.toLowerCase().replace(/[^a-z0-9]/g,'_');
            const selected=Object.fromEntries(Object.entries(data).filter(([key])=>key.startsWith('skin.'+id+'.') || collection && key===collectionKey || [...rarityIds].some(r=>key==='rarity.'+r)));
            if(Object.keys(selected).length){record(file,'language',true,relative(file),encode(selected));supporting.push({kind:'language',path:relative(file),data:selected});}
        }
    }
    const external=new Set(),visited=new Set();
    const resource=value=>{
        if(typeof value!=='string' || !/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(value))return;
        const [ns,name]=value.split(':');if(!safeEntry(name))throw new Error('Unsafe referenced resource.');
        const candidates=/\.(png|json|ogg|mcmeta)$/.test(name)?[name]:[name,name+'.json',name+'.png','textures/'+name+'.png','models/'+name+'.json','models/item/'+name+'.json'];
        let found=false;
        for(const candidate of candidates) {
            const file=paths.inside(paths.folder,'assets',ns,...candidate.split('/'));
            if(!isFile(fs,file) || !/\.(png|json|ogg|mcmeta)$/.test(file))continue;
            found=true;if(file.endsWith('.png'))png(file,'resource');else record(file,'resource');
        }
        if(!found)external.add(value);
    };
    const visit=value=>{if(typeof value==='string')resource(value);else if(Array.isArray(value))value.forEach(visit);else if(isObject(value))Object.values(value).forEach(visit);};
    // Iterate as dependencies append entries, with a cap in record() and cycle tracking.
    for(const [name,entry] of entries)if(name.endsWith('.json') && !visited.has(name)) {visited.add(name);const data=parseJSONC(decode(entry.read()));visit(data);}

    if(skin.variants!==undefined && (!Array.isArray(skin.variants) || skin.variants.some(id=>typeof id!=='string' || !id.trim())))throw new Error('Correct this skin\'s variant IDs before exporting.');
    const parents=registry.skins.filter(s=>isObject(s) && typeof s.id==='string' && Array.isArray(s.variants) && s.variants.includes(id)).map(s=>({id:s.id,name:typeof s.name==='string'?s.name:'',levels:clone((Array.isArray(s.levels)?s.levels:[]).filter(level=>level?.variant===id))}));
    const required=new Set([...(Array.isArray(skin.variants)?skin.variants:[]),...(Array.isArray(skin.levels)?skin.levels.map(level=>level?.variant).filter(v=>typeof v==='string' && v):[])]);
    for(const linked of required)warnings.push('Linked skin '+linked+' is referenced but is not bundled.');
    for(const parent of parents)warnings.push('This skin is a variant of '+parent.id+'; the parent skin is not bundled.');
    if(![...assets.values()].some(asset=>asset.role==='model' || asset.role==='editing_reference'))warnings.push('No preview geometry is bundled. A 3D website preview needs the source weapon model.');
    const globals=clone(registry);delete globals.skins;
    const name=typeof skin.name==='string'?skin.name:'',separator=name.indexOf(' | '),prefix=separator<0?'':name.slice(0,separator),status=rowStatus(metadata,paths,row,options.customStatuses || []);
    const statusId=metadata.skin_statuses?.[statusKey(paths,row)] || null;
    const manifest={format:'mcpskins.skin',format_version:1,exported_at:options.exportedAt || new Date().toISOString(),generator:{id:'mcpskins_asset_manager',name:'MCPSkins Manager',version:VERSION},
        skin:clone(skin),registry:{path:relative(row.filename),namespace:relative(row.filename).split('/')[1],metadata:globals},
        pack:{title:typeof metadata.title==='string' && metadata.title?metadata.title:'Pack Name',author:typeof metadata.author==='string'?metadata.author:'',...(typeof metadata.version==='string'?{version:metadata.version}:{})},
        author:{skin:typeof skin.author==='string'?skin.author:null,registry:typeof registry.author==='string'?registry.author:null,effective:typeof skin.author==='string' && skin.author.trim()?skin.author:typeof registry.author==='string'?registry.author:null},
        rarity:rarityScan.rarities[rarity]?clone(rarityScan.rarities[rarity]):{id:rarity,name:rarity,color:null,order:null},
        manager:{status:status?{id:statusId,...clone(status)}:null,weapon_display_name:options.weaponDisplayName || prefix || gun,name_prefix:prefix,...models},
        relationships:{variant_of:parents,variants:[...required]},dependencies:{weapon:{id:weapon,type:kind},skins:[...new Set([...required,...parents.map(p=>p.id)])].map(id=>({id,bundled:false})),resources:[...external].sort()},
        assets:[...assets.values()],supporting_data:supporting,warnings};
    entries.set(MANIFEST,{name:MANIFEST,read:()=>encode(manifest)});
    const assertUnchanged=()=>{for(const file of watches.keys())watch(file)();};
    assertUnchanged();
    return {manifest,entries:[...entries.values()].sort((a,b)=>a.name.localeCompare(b.name)),sourceFiles:[...watches.keys()],filename:'MCPSkin_'+modelId+'.zip',assertUnchanged};
}
module.exports={MANIFEST,skinExportPlan};
