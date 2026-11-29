'use strict';
const {validComponent}=require('../domain/skin');
const {isDirectory,isFile,readJSON}=require('./files');

function packNamespaces(fs,path,directory) {
    const data=path.join(directory,'data');
    if(!isDirectory(fs,data))return [];
    const names=fs.readdirSync(data,{withFileTypes:true}).filter(entry=>entry.isDirectory() && !entry.isSymbolicLink() && validComponent(entry.name)).map(entry=>entry.name).sort((a,b)=>a.localeCompare(b));
    const skins=names.filter(name=>isDirectory(fs,path.join(data,name,'skins')));
    return skins.length?skins:names;
}
function detectedNamespace(fs,path,directory,preferred='') {
    const names=packNamespaces(fs,path,directory);
    if(names.includes(preferred))return preferred;
    const folder=path.basename(directory).toLowerCase();
    return names.find(name=>name===folder) || names[0] || (validComponent(preferred)?preferred:folder.replace(/[^a-z0-9_.-]/g,'_'));
}
function scanPacks(fs,path,root) {
    if(!isDirectory(fs,root))throw new Error('The selected mcpskins directory does not exist.');
    const packs=[];
    for(const entry of fs.readdirSync(root,{withFileTypes:true})) {
        if(!entry.isDirectory() || entry.isSymbolicLink() || !validComponent(entry.name) || entry.name.startsWith('.') || entry.name.toLowerCase()==='packed')continue;
        const directory=path.join(root,entry.name),metadataFile=path.join(directory,'mcpskins_manager.json');
        if(!isDirectory(fs,path.join(directory,'data')) && !isDirectory(fs,path.join(directory,'assets')) && !isFile(fs,metadataFile))continue;
        let metadata={},warning='';
        if(isFile(fs,metadataFile))try {metadata=readJSON(fs,metadataFile) || {};}catch(error){warning=error.message;}
        const namespaces=packNamespaces(fs,path,directory);
        for(const namespace of namespaces.length?namespaces:[detectedNamespace(fs,path,directory)]) {
            packs.push({key:directory+'\0'+namespace,directory,folder:entry.name,namespace,title:typeof metadata.title==='string' && metadata.title.trim()?metadata.title:entry.name,
                author:typeof metadata.author==='string'?metadata.author:'',multiple:namespaces.length>1,warning});
        }
    }
    return packs.sort((a,b)=>a.title.localeCompare(b.title) || a.folder.localeCompare(b.folder) || a.namespace.localeCompare(b.namespace));
}
module.exports={packNamespaces,detectedNamespace,scanPacks};
