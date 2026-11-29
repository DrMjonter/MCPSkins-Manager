'use strict';
const {generatorOptions}=require('./render-options');
const {isObject}=require('./skin');
const strings=value=>[...new Set((Array.isArray(value)?value:[]).filter(v=>typeof v==='string' && v.length<=2048))].slice(0,10000);
function iconValues(value={}) {
    if(!['west','east'].includes(value.side || 'west'))throw new Error('Choose West or East.');
    return {...generatorOptions(value),side:value.side || 'west',saveIcon:value.saveIcon!==false,saveHud:value.saveHud!==false};
}
function exportValues(value={}) {
    if(['collections','statuses','include','exclude'].some(key=>Array.isArray(value[key]) && value[key].length>10000))throw new Error('A preset can store up to 10,000 entries per rule.');
    return {collections:strings(value.collections).map(v=>v.toLowerCase()),statuses:strings(value.statuses),allCollections:value.allCollections!==false,allStatuses:value.allStatuses!==false,
        match:value.match==='any'?'any':'all',pack:typeof value.pack==='string'?value.pack:'',include:strings(value.include),exclude:strings(value.exclude)};
}
function presetLists(value={}) {
    const normalize=(rows,kind)=>{
        const ids=new Set(),names=new Set(),out=[];
        for(const row of Array.isArray(rows)?rows:[])try {
            if(!isObject(row) || typeof row.id!=='string' || !/^preset_[a-z0-9_]+$/.test(row.id) || ids.has(row.id) || typeof row.name!=='string' || !row.name.trim() || row.name.length>64 || names.has(row.name.trim().toLowerCase()))continue;
            out.push({id:row.id,name:row.name.trim(),...(kind==='icons'?iconValues(row):exportValues(row))});ids.add(row.id);names.add(row.name.trim().toLowerCase());
        }catch { /* Keep loading other valid presets. */ }
        return out;
    };
    const icons=normalize(value.icons,'icons'),exports=normalize(value.exports,'exports');
    return {icons,exports,defaultIcon:icons.some(p=>p.id===value.defaultIcon)?value.defaultIcon:'',defaultExport:exports.some(p=>p.id===value.defaultExport)?value.defaultExport:''};
}
function savedPreset(kind,values,existing=[],id=null) {
    const name=String(values.name || '').trim();
    if(!name || name.length>64)throw new Error('Enter a preset name from 1 to 64 characters.');
    if(existing.some(p=>p.id!==id && p.name.toLowerCase()===name.toLowerCase()))throw new Error('A preset with that name already exists.');
    if(id && !existing.some(p=>p.id===id))throw new Error('This preset is no longer available.');
    return {id:id || 'preset_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10),name,...(kind==='icons'?iconValues(values):exportValues(values))};
}
function rowIdentity(inventory,row){return JSON.stringify([inventory.paths.path.relative(inventory.paths.pack,row.filename).replace(/\\/g,'/'),row.skin.id]);}
function matchesExport(preset,inventory,row) {
    const tests=[];
    if(!preset.allCollections)tests.push(preset.collections.includes(row.collection.toLowerCase()));
    if(!preset.allStatuses)tests.push(preset.statuses.includes(row.statusId));
    let selected=tests.length?(preset.match==='any'?tests.some(Boolean):tests.every(Boolean)):true;
    if(preset.pack && inventory.paths.path.relative(preset.pack,inventory.paths.pack)===''){const key=rowIdentity(inventory,row);if(preset.include.includes(key))selected=true;if(preset.exclude.includes(key))selected=false;}
    return selected;
}
function captureExport(selection) {
    const {inventory,state}=selection,selected=new Set(state.selected),value=exportValues({pack:inventory.paths.pack});
    if(selected.size===inventory.rows.length)return value;
    value.allCollections=false;value.allStatuses=false;value.match='any';
    value.collections=selection.groups('collection').filter(g=>g.rows.every(row=>selected.has(row.key))).map(g=>g.key);
    value.statuses=selection.groups('status').filter(g=>g.rows.every(row=>selected.has(row.key))).map(g=>g.key);
    value.include=inventory.rows.filter(row=>selected.has(row.key) && !matchesExport(value,inventory,row)).map(row=>rowIdentity(inventory,row));
    return value;
}
module.exports={presetLists,savedPreset,iconValues,exportValues,matchesExport,captureExport};
