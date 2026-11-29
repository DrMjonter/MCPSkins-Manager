'use strict';
function generatorOptions(value={}) {
    const number=(key,fallback,min,max)=>{
        const n=Number(value[key]??fallback);
        if(!Number.isFinite(n) || n<min || n>max) throw new Error(key+' must be between '+min+' and '+max+'.');
        return n;
    };
    const iconSize=number('iconSize',256,64,1024),hudHeight=number('hudHeight',128,32,512);
    if(!Number.isInteger(iconSize) || !Number.isInteger(hudHeight)) throw new Error('Image sizes must be whole numbers.');
    return {iconSize,hudHeight,angle:number('angle',45,-180,180),padding:number('padding',6,0,25),
        glow:!!value.glow,strength:number('strength',35,0,100),flip:!!value.flip};
}
module.exports={generatorOptions};
