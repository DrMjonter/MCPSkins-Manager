'use strict';
function iconGeneratorComponent(state,actions,preferences=null) {
    return {data(){return {g:state,preferences};},computed:{presets(){return this.preferences?.settings.presets.icons || [];}},methods:{edit(key,event){actions.edit(key,event.target.type==='checkbox'?event.target.checked:event.target.value);},refresh(){actions.refresh();},save(){actions.save();},preset(event){actions.preset?.(event.target.value);},savePreset(){actions.savePreset?.();}},
        template:`<section class="mcpskins-image-generator">
            <p>Render the skin's current pose and texture frame. Painting in the open model is included.</p>
            <div class="mcpskins-preset-toolbar"><label>Preset<select :value="g.preset || ''" :disabled="g.busy" @change="preset"><option value="">Built-in / Custom</option><option v-for="preset in presets" :key="preset.id" :value="preset.id">{{preset.name}}</option></select></label><button type="button" :disabled="g.busy" @click="savePreset">Save as Preset</button></div>
            <div class="mcpskins-generator-controls">
                <label>View<select :value="g.side" @change="edit('side',$event)" :disabled="g.busy"><option value="west">West</option><option value="east">East</option></select></label>
                <label>Icon size<select :value="g.iconSize" @change="edit('iconSize',$event)"><option v-for="n in [128,256,512,1024]" :value="n">{{n}} × {{n}}</option></select></label>
                <label>HUD size<select :value="g.hudHeight" @change="edit('hudHeight',$event)"><option v-for="n in [64,128,256]" :value="n">{{n*3}} × {{n}}</option></select></label>
                <label>Icon rotation (degrees)<input type="number" min="-180" max="180" step="1" :value="g.angle" @input="edit('angle',$event)"></label>
                <label>Padding (%)<input type="number" min="0" max="25" step="1" :value="g.padding" @input="edit('padding',$event)"></label>
                <label v-if="g.glow">Glow strength (%)<input type="number" min="0" max="100" :value="g.strength" @input="edit('strength',$event)"></label>
            </div>
            <div class="mcpskins-generator-toggles"><label><input type="checkbox" :checked="g.flip" @change="edit('flip',$event)">Flip horizontally</label><label><input type="checkbox" :checked="g.glow" @change="edit('glow',$event)">Rarity glow <span class="mcpskins-generator-swatch" :style="{background:g.color}"></span></label></div>
            <div class="mcpskins-generator-previews"><figure><figcaption>Icon · 1:1</figcaption><img v-if="g.icon" class="checkerboard" :src="g.icon" alt="Icon preview"><label><input type="checkbox" :checked="g.saveIcon" @change="edit('saveIcon',$event)">Save {{g.id}}_icon.png</label></figure><figure><figcaption>HUD · 3:1</figcaption><img v-if="g.hud" class="checkerboard" :src="g.hud" alt="HUD preview"><label><input type="checkbox" :checked="g.saveHud" @change="edit('saveHud',$event)">Save {{g.id}}_hud.png</label></figure></div>
            <p v-if="g.error" class="mcpskins-health-error" role="alert">{{g.error}}</p><p v-if="g.status" role="status">{{g.status}}</p>
            <div class="mcpskins-asset-actions"><button type="button" :disabled="g.busy" @click="refresh">Refresh Render</button><button type="button" :disabled="g.busy || !!g.error || (!g.saveIcon && !g.saveHud)" @click="save">Save Images</button></div>
        </section>`};
}
module.exports={iconGeneratorComponent};
