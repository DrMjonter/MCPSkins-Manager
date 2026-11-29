'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {settingsFrom}=require('../src/domain/preferences');
const {savedPreset,presetLists,exportValues,matchesExport,captureExport}=require('../src/domain/presets');
const {ExportSelection}=require('../src/state/export');
const {defaultHiddenGroup}=require('../src/integration/model-visibility');

function inventory() {
    const pack='/packs/one',paths={path:path.posix,pack};
    const rows=['one','two','three'].map((id,index)=>({key:'transient-'+index,filename:pack+'/data/example/skins/uzi.json',skin:{id,name:id},weapon:'tacz:uzi',collection:index===2?'Second':'First',statusId:index===0?'complete':'wip',statusLabel:index===0?'Complete':'WIP',statusOrder:10}));
    return {paths,rows};
}
test('new settings migrate safely and validate default progress and preset references',()=>{
    const value=settingsFrom({assets:{createNormal:false},defaults:{progress:'complete'}});
    assert.equal(value.general.updateNotifications,true);assert.equal(value.defaults.progress,'complete');assert.equal(value.assets.createNormal,false);assert.equal(value.assets.hideLeftArm,true);
    assert.equal(settingsFrom({defaults:{progress:'missing'}}).defaults.progress,'');
    assert.equal(settingsFrom({presets:{defaultIcon:'missing',defaultExport:'missing'}}).presets.defaultExport,'');
    assert.equal(defaultHiddenGroup('lefthand',{hideLeftArm:false}),false);assert.equal(defaultHiddenGroup('righthand',{hideLeftArm:false}),true);
    assert.equal(defaultHiddenGroup('mag_extended_1',{hideExtendedMag:false}),false);assert.equal(defaultHiddenGroup('gun_and_righthand'),false);
});
test('named render presets validate framing and keep the same ID when edited',()=>{
    const first=savedPreset('icons',{name:'Pistols',angle:35,side:'east',iconSize:512,glow:true,saveHud:false});
    const edited=savedPreset('icons',{...first,name:'Small Guns',angle:-45},[first],first.id);
    assert.equal(edited.id,first.id);assert.equal(edited.saveHud,false);assert.equal(edited.angle,-45);
    assert.throws(()=>savedPreset('icons',{name:'pistols'},[first]),/already exists/);
    assert.throws(()=>savedPreset('icons',{name:'Bad',padding:99}),/between/);
    const normalized=presetLists({icons:[{id:'bad',name:'Invalid'},first],defaultIcon:first.id});assert.equal(normalized.icons.length,1);assert.equal(normalized.defaultIcon,first.id);
});
test('export presets match current collection and progress data, including future skins',()=>{
    const inv=inventory(),preset=exportValues({allCollections:false,allStatuses:false,collections:['FIRST'],statuses:['complete']});
    assert.deepEqual(inv.rows.filter(row=>matchesExport(preset,inv,row)).map(row=>row.skin.id),['one']);
    const future={...inv.rows[0],skin:{id:'future'}};assert.equal(matchesExport(preset,inv,future),true);
    assert.equal(matchesExport({...preset,match:'any'},inv,inv.rows[1]),true);
    assert.equal(matchesExport(exportValues({allStatuses:false,statuses:[]}),inv,inv.rows[0]),false);
});
test('captured export selections preserve groups and individual identities across row reorderings',()=>{
    const inv=inventory(),selection=new ExportSelection(inv);
    selection.state.selected=[inv.rows[1].key];const preset=captureExport(selection);
    assert.equal(preset.include.length,1);assert.equal(matchesExport(preset,inv,{...inv.rows[1],key:'new-index'}),true);
    assert.equal(matchesExport(preset,inv,inv.rows[0]),false);
    const other={...inv,paths:{...inv.paths,pack:'/packs/two'}};assert.equal(matchesExport(preset,other,inv.rows[1]),false);
    selection.state.selected=[inv.rows[0].key];const complete=captureExport(selection);assert.ok(complete.statuses.includes('complete'));
    assert.equal(matchesExport(complete,inv,{...inv.rows[0],skin:{id:'new_complete'}}),true);
});
