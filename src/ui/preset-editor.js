'use strict';
function presetEditor(state,kind,statuses) {
    return {data(){return {p:state,kind,statuses};},template:`<section class="mcpskins-preset-editor">
        <label>Preset name<input v-model="p.name" maxlength="64" placeholder="Preset name"></label>
        <template v-if="kind==='icons'"><div class="mcpskins-generator-controls">
            <label>View<select v-model="p.side"><option value="west">West</option><option value="east">East</option></select></label>
            <label>Icon size<select v-model="p.iconSize"><option v-for="n in [128,256,512,1024]" :value="n">{{n}} × {{n}}</option></select></label>
            <label>HUD size<select v-model="p.hudHeight"><option v-for="n in [64,128,256]" :value="n">{{n*3}} × {{n}}</option></select></label>
            <label>Icon rotation<input type="number" min="-180" max="180" v-model="p.angle"></label>
            <label>Padding (%)<input type="number" min="0" max="25" v-model="p.padding"></label>
            <label>Glow strength (%)<input type="number" min="0" max="100" v-model="p.strength"></label>
        </div><label class="mcpskins-preset-check"><input type="checkbox" v-model="p.flip">Flip horizontally</label><label class="mcpskins-preset-check"><input type="checkbox" v-model="p.glow">Rarity glow</label>
        <label class="mcpskins-preset-check"><input type="checkbox" v-model="p.saveIcon">Save icon</label><label class="mcpskins-preset-check"><input type="checkbox" v-model="p.saveHud">Save HUD</label></template>
        <template v-else>
            <label class="mcpskins-preset-check"><input type="checkbox" v-model="p.allCollections">All collections</label>
            <label v-if="!p.allCollections">Collections<textarea v-model="p.collectionsText" rows="4" placeholder="One collection name per line"></textarea><small>Use (No collection) for skins without a collection.</small></label>
            <label class="mcpskins-preset-check"><input type="checkbox" v-model="p.allStatuses">All statuses</label>
            <div v-if="!p.allStatuses"><label v-for="status in statuses" :key="String(status.id)" class="mcpskins-preset-check"><input type="checkbox" v-model="p.statuses" :value="status.id || ''">{{status.label}}</label></div>
            <label>Match<select v-model="p.match"><option value="all">Both collection and status rules</option><option value="any">Either collection or status rule</option></select></label>
            <p>Rules are checked against saved skins each time the preset is applied. Export Full always includes the entire pack.</p>
            <p v-if="p.include.length || p.exclude.length">{{p.include.length+p.exclude.length}} individual skin selections are saved for the originating pack.</p>
            <label v-if="p.include.length || p.exclude.length" class="mcpskins-preset-check"><input type="checkbox" v-model="p.clearIndividuals">Clear individual skin selections</label>
        </template><p v-if="p.error" class="mcpskins-health-error" role="alert">{{p.error}}</p>
    </section>`};
}
module.exports={presetEditor};
