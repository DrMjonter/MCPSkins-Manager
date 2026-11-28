'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {defaultHiddenGroup,hideDefaultParts}=require('../src/integration/model-visibility');

test('default hiding matches arms and extended magazines without hiding the gun or standard magazine',()=>{
    for(const name of ['lefthand','righthand','Left Arm','right_arm','arm_left','arm_r','mag_extended_1','mag_extended_3','extd_mag2','Extended Magazine'])assert.equal(defaultHiddenGroup(name),true,name);
    for(const name of ['gun_and_righthand','mag_and_lefthand','lefthand_and_mag','magazine','mag_standard','mag_release','handguard','additional_magazine','refit_extended_mag_view'])assert.equal(defaultHiddenGroup(name),false,name);
});

test('default visibility uses native undo and visibility updates, hides descendants, and preserves geometry',()=>{
    const cube=()=>({visibility:true,export:true,mesh:{visible:true}});
    const hand=cube(),extension=cube(),standard=cube(),gun=cube();
    const nested={name:'fingers',visibility:true,children:[hand]},arm={name:'lefthand',visibility:true,children:[nested]};
    const extended={name:'mag_extended_1',visibility:true,children:[extension]},stock={name:'mag_standard',visibility:true,children:[standard]};
    const parent={name:'gun_and_righthand',visibility:true,children:[gun,arm,extended,stock]};
    const project={groups:[parent,arm,nested,extended,stock]},events=[];
    hideDefaultParts(project,{Undo:{initEdit(value){events.push(value);},finishEdit(label){events.push(label);}},Canvas:{updateView(value){events.push(value);}}});
    for(const node of [arm,nested,hand,extended,extension])assert.equal(node.visibility,false);
    for(const node of [parent,stock,standard,gun])assert.equal(node.visibility,true);
    assert.deepEqual(events[0].groups,[arm,nested,extended]);assert.deepEqual(events[0].elements,[hand,extension]);
    assert.equal(events[1].element_aspects.visibility,true);assert.equal(events[2],'Hide arms and extended magazines');
    assert.equal(hand.export,true);assert.equal(extension.export,true);assert.equal(parent.children.length,4);
});
