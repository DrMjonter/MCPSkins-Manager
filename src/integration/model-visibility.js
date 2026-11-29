'use strict';

function defaultHiddenGroup(name,options={}) {
    const key=String(name || '').toLowerCase().replace(/[^a-z0-9]/g,'');
    if(/^(?:left(?:arm|hand)|(?:arm|hand)(?:left|l))(?:pos)?$/.test(key))return options.hideLeftArm!==false;
    if(/^(?:right(?:arm|hand)|(?:arm|hand)(?:right|r))(?:pos)?$/.test(key))return options.hideRightArm!==false;
    return options.hideExtendedMag!==false && /^(?:mag(?:azine)?extended|extendedmag(?:azine)?|extdmag)\d*$/.test(key);
}

function hideDefaultParts(project,environment=globalThis,options={}) {
    const groups=project.groups || (environment.Project===project?environment.Group?.all:[]) || [];
    const hidden=new Set();
    const visit=node=>{if(hidden.has(node))return;hidden.add(node);for(const child of node.children || [])visit(child);};
    for(const group of groups) if(defaultHiddenGroup(group.name,options)) visit(group);
    const changed=[...hidden].filter(node=>node.visibility!==false);
    if(!changed.length) return;
    const groupSet=new Set(groups),changedGroups=changed.filter(node=>groupSet.has(node)),elements=changed.filter(node=>!groupSet.has(node));
    const undo=environment.Undo;
    if(undo?.initEdit)undo.initEdit({groups:changedGroups,elements});
    for(const node of changed) node.visibility=false;
    if(environment.Canvas?.updateView) environment.Canvas.updateView({groups:changedGroups,group_aspects:{visibility:true},elements,element_aspects:{visibility:true}});
    else for(const node of elements) if(node.mesh)node.mesh.visible=false;
    if(undo?.finishEdit)undo.finishEdit('Hide arms and extended magazines');
}

module.exports={defaultHiddenGroup,hideDefaultParts};
