'use strict';
const {validateNamePrefix} = require('../domain/skin');
const {packSelectionComponent}=require('./pack-selector');
const {fieldHelp,helpMarker}=require('./field-help');

function message(title, text) {
    Blockbench.showMessageBox({title, message: text, icon: 'info', buttons: ['OK']});
}

function confirmUnsaved(options = {}) {
    return new Promise(resolve => Blockbench.showMessageBox({
        title: options.title || 'Unsaved MCPSkins edits', message: options.message || 'Save your registry edits before continuing?',
        buttons: ['Save and Continue', 'Discard', 'Cancel'], confirm: 0, cancel: 2
    }, result => resolve(result === 0 ? 'save' : result === 1 ? 'discard' : 'cancel')));
}

function packDialog(initial, readPack, apply, recents = [], saveAuthor = () => {}, createPack = null, scanRoot = () => ({packs:[]})) {
    let applying=false,connection=null,currentAuthor='';
    const state={root:initial.root || '',packs:[],selectedKey:'',author:'',error:'',warning:'',entries:recents};
    const report=error=>{state.error=error.message;message('Could not connect',error.message);};
    const submit=(values,selectedConnection)=>{
        if(applying)return;
        applying=true;
        let result;
        try {result=apply(values,selectedConnection);}catch(error){report(error);applying=false;return Promise.resolve(false);}
        return Promise.resolve(result).then(ok=>{if(ok)dialog.hide();return ok;})
            .catch(error=>{report(error);return false;}).finally(()=>{applying=false;});
    };
    const choose=pack=>{
        connection=null;state.selectedKey='';state.author='';currentAuthor='';state.error='';state.warning='';
        if(!pack)return;
        try {
            connection=readPack(pack.directory,pack.namespace);
            state.selectedKey=pack.key;state.author=connection.author || '';currentAuthor=state.author;
            state.warning=pack.warning || connection.warning || '';
        }catch(error){report(error);}
    };
    const scan=(root,directory='',namespace='')=>{
        state.root=root;state.packs=[];choose(null);
        if(!root)return;
        try {
            const result=scanRoot(root);state.root=result.root || root;state.packs=result.packs;
            const preferred=state.packs.find(pack=>pack.directory===directory && (!namespace || pack.namespace===namespace))
                || state.packs.find(pack=>pack.folder===result.settings?.pack_folder && pack.namespace===result.settings?.pack_namespace) || state.packs[0];
            choose(preferred);
        }catch(error){report(error);}
    };
    const recent=entry=>{
        try {
            const selected=readPack(entry.directory,entry.namespace);
            dialog.setFormValues({mcpskins_directory:selected.root});
            scan(selected.root,entry.directory,selected.settings.pack_namespace);
            return submit({pack_directory:entry.directory,pack_namespace:selected.settings.pack_namespace},selected);
        }catch(error){report(error);return Promise.resolve(false);}
    };
    const create=()=>{if(createPack && state.root)return createPack(submit,state.root);};
    const author=value=>{
        const pack=state.packs.find(pack=>pack.key===state.selectedKey);
        if(!pack || applying)return;
        state.author=value;if(value===currentAuthor)return;
        try {
            const saved=saveAuthor(pack.directory,value,connection);currentAuthor=value;state.error='';
            for(const entry of [...recents,...state.packs])if(entry.directory===pack.directory)entry.author=saved;
            if(connection)connection.author=saved;
        }catch(error){report(error);}
    };
    const dialog=new Dialog('mcpskins_pack',{
        title:'Select Pack',width:780,buttons:['Confirm','Cancel'],confirmIndex:0,cancelIndex:1,
        part_order:['form','component','lines'],form:{mcpskins_directory:{label:'MCPSkins Directory',type:'folder',value:state.root}},
        onBuild(object) {
            const label=object.querySelector('label[for="mcpskins_directory"]');
            if(label && !label.querySelector('.mcpskins-field-help'))label.append(helpMarker(object.ownerDocument,'MCPSkins Directory'));
        },
        component:packSelectionComponent(state,{choose,recent,create,author},recentPacksComponent(recents,recent)),
        onFormChange(values){if(values.mcpskins_directory!==state.root)scan(values.mcpskins_directory || '');},
        onConfirm(){
            const pack=state.packs.find(pack=>pack.key===state.selectedKey);
            if(pack)submit({pack_directory:pack.directory,pack_namespace:pack.namespace},connection);
            else report(new Error('Choose a pack from the list, or create a new pack.'));
            return false;
        }
    });
    if(state.root)scan(state.root,initial.directory,initial.namespace);
    dialog.show();return dialog;
}

function recentPacksComponent(entries, select) {
    return {
        components:{'field-help':fieldHelp},
        data() { return {entries}; },
        methods: {select(entry) { return select(entry); }},
        template: `<section class="mcpskins-recent-packs">
            <h3>Recent Packs <field-help name="Recent Packs"></field-help></h3>
            <div v-if="entries.length" class="mcpskins-recent-scroll"><table>
                <thead><tr><th>Name</th><th>Author</th><th>Path</th></tr></thead>
                <tbody><tr v-for="entry in entries" :key="entry.directory" tabindex="0" @click="select(entry)" @keydown.enter.prevent="select(entry)" @keydown.space.prevent="select(entry)" :title="'Open ' + entry.directory">
                    <td>{{entry.title}}</td><td>{{entry.author || 'Not specified'}}</td><td class="mcpskins-recent-path">{{entry.directory}}</td>
                </tr></tbody>
            </table></div>
            <p v-else class="mcpskins-muted">Selected packs will appear here.</p>
        </section>`
    };
}

function newPackDialog(root, create, cancel = () => {}) {
    let applying = false;
    const dialog = new Dialog('mcpskins_new_pack', {
        title: 'New MCPSkins Pack', width: 640,
        confirm_text: 'Create Pack',
        onBuild(object) {
            for(const [id,name] of [['pack_folder','Folder Name'],['pack_namespace','Namespace'],['pack_title','Pack Name'],['pack_author','New pack author']]) {
                const label=object.querySelector('label[for="'+id+'"]');
                if(label && !label.querySelector('.mcpskins-field-help'))label.append(helpMarker(object.ownerDocument,name));
            }
        },
        form: {
            pack_folder: {label: 'Folder Name', type: 'text', value: '', placeholder: 'my_pack'},
            pack_namespace: {label: 'Namespace', type: 'text', value: 'my_pack'},
            pack_title: {label: 'Pack Name', type: 'text', value: 'Pack Name'},
            pack_author: {label: 'Author', type: 'text', value: '', placeholder: '(Optional)'}
        },
        onCancel() { queueMicrotask(cancel); },
        onConfirm(values) {
            if (applying) return false;
            applying = true;
            Promise.resolve().then(() => create({...values,parent_directory:root})).then(ok => { if (ok) dialog.hide(); })
                .catch(error => message('Pack not created', error.message)).finally(() => { applying = false; });
            return false;
        }
    });
    dialog.show();
    return dialog;
}

function colorDialog(color, apply) {
    const dialog = new Dialog('mcpskins_color', {
        title: 'Skin label color',
        form: {color: {label: 'Color', type: 'color', value: /^#[a-f0-9]{6}$/i.test(color) ? color : '#FFFFFF'}},
        onConfirm(values) {
            const raw = typeof values.color === 'string' ? values.color : values.color.toHexString();
            apply((raw.startsWith('#') ? raw : '#' + raw).toUpperCase());
            dialog.hide();
        }
    });
    dialog.show();
    return dialog;
}

function namePrefixDialog(weapon, accept, cancel) {
    const dialog = new Dialog('mcpskins_weapon_prefix', {
        title: 'Custom weapon name prefix', width: 500,
        form: {
            weapon: {label: 'Weapon ID', type: 'text', value: weapon, readonly: true},
            prefix: {label: 'Weapon name prefix', type: 'text', value: '', placeholder: 'Karambit',
                description: 'Used as “Weapon name | Skin name” and remembered for this weapon ID.'}
        },
        onConfirm(values) {
            try { accept(validateNamePrefix(values.prefix)); dialog.hide(); }
            catch (error) { message('Invalid weapon name', error.message); return false; }
        },
        onCancel() { cancel(); }
    });
    dialog.show();
    return dialog;
}

module.exports = {recentPacksComponent, message, confirmUnsaved, packDialog, newPackDialog, colorDialog, namePrefixDialog};
