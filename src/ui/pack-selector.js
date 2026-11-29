'use strict';
const {fieldHelp}=require('./field-help');
const packSelector={
    components:{'field-help':fieldHelp},
    props:{packs:{type:Array,default:()=>[]},value:{type:String,default:''},canCreate:{type:Boolean,default:false}},
    data(){return {open:false};},
    computed:{selected(){return this.packs.find(pack=>pack.key===this.value);}},
    methods:{
        choose(pack){this.open=false;this.$refs.trigger.focus();this.$emit('input',pack);},
        create(){this.open=false;this.$refs.trigger.focus();this.$emit('create');},
        blur(event){if(!this.$el.contains(event.relatedTarget))this.open=false;},
        keydown(event){
            if(event.key==='Escape' && this.open){event.preventDefault();event.stopPropagation();this.open=false;this.$refs.trigger.focus();return;}
            if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
            event.preventDefault();event.stopPropagation();this.open=true;
            this.$nextTick(()=>{const items=[...this.$el.querySelectorAll('[data-pack-item]')],index=items.indexOf(event.target);
                const next=event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(index+1)%items.length:index<0?items.length-1:(index-1+items.length)%items.length;
                items[next]?.focus();});
        }
    },
    template:`<div class="mcpskins-pack-selector" @focusout="blur" @keydown="keydown">
        <button ref="trigger" type="button" class="mcpskins-pack-trigger" :aria-expanded="open?'true':'false'" aria-haspopup="listbox" @click="open=!open"><span>{{selected ? selected.title : 'Choose a pack'}}<small v-if="selected">{{selected.folder}}{{selected.multiple ? ' / '+selected.namespace : ''}}</small></span><span aria-hidden="true">▾</span></button>
        <div v-if="open" class="mcpskins-pack-menu"><div role="listbox" aria-label="Packs" class="mcpskins-pack-options">
            <button v-for="pack in packs" :key="pack.key" type="button" data-pack-item role="option" :aria-selected="pack.key===value?'true':'false'" @click="choose(pack)"><span>{{pack.title}}<small>{{pack.folder}}{{pack.multiple ? ' / '+pack.namespace : ''}}</small></span></button>
            <p v-if="!packs.length" class="mcpskins-muted">No packs found in this directory.</p>
        </div><button v-if="canCreate" type="button" data-pack-item class="mcpskins-new-pack" @click="create">+ New Pack <field-help name="New Pack"></field-help></button></div>
    </div>`
};
function packSelectionComponent(state,actions,recentComponent) {
    return {components:{'pack-selector':packSelector,'recent-packs':recentComponent,'field-help':fieldHelp},data(){return {s:state,entries:state.entries};},
        methods:{choose(pack){return actions.choose(pack);},select(entry){return actions.recent(entry);},createPack(){return actions.create();},author(event){return actions.author(event.target.value);}},
        template:`<section class="mcpskins-pack-selection"><label class="mcpskins-pack-label">Pack <field-help name="Pack"></field-help></label><pack-selector :packs="s.packs" :value="s.selectedKey" :can-create="!!s.root" @input="choose" @create="createPack"></pack-selector>
            <p v-if="s.error" class="mcpskins-health-error" role="alert">{{s.error}}</p><p v-if="s.warning" class="mcpskins-muted">{{s.warning}}</p>
            <label class="mcpskins-pack-label" for="mcpskins-pack-author">Author <field-help name="Author"></field-help></label><input id="mcpskins-pack-author" type="text" :value="s.author" :disabled="!s.selectedKey" placeholder="(Optional)" @input="author">
            <recent-packs></recent-packs></section>`};
}
module.exports={packSelector,packSelectionComponent};
