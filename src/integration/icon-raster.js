'use strict';
const {alphaBounds,fitImage,generatorOptions}=require('../assets/icon-generator');

function iconRaster(doc=globalThis.document) {
    const canvas=(width,height)=>{const c=doc.createElement('canvas');c.width=width;c.height=height;if(!c.getContext('2d'))throw new Error('Canvas rendering is unavailable.');return c;};
    const crop=source=>{
        const ctx=source.getContext('2d'),b=alphaBounds(ctx.getImageData(0,0,source.width,source.height).data,source.width,source.height);
        const c=canvas(b.width,b.height);c.getContext('2d').drawImage(source,b.x,b.y,b.width,b.height,0,0,b.width,b.height);return c;
    };
    const oriented=(source,angle,flip)=>{
        const radians=angle*Math.PI/180,cos=Math.abs(Math.cos(radians)),sin=Math.abs(Math.sin(radians));
        const c=canvas(Math.ceil(source.width*cos+source.height*sin)+2,Math.ceil(source.width*sin+source.height*cos)+2),ctx=c.getContext('2d');
        ctx.translate(c.width/2,c.height/2);ctx.rotate(radians);ctx.scale(flip?-1:1,1);ctx.drawImage(source,-source.width/2,-source.height/2);return crop(c);
    };
    const framed=(source,width,height,padding)=>{
        const c=canvas(width,height),ctx=c.getContext('2d'),fit=fitImage(source.width,source.height,width,height,padding);
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(source,fit.x,fit.y,fit.width,fit.height);return c;
    };
    const encode=c=>{
        const url=c.toDataURL('image/png'),raw=atob(url.split(',')[1]);
        return {url,bytes:Uint8Array.from(raw,char=>char.charCodeAt(0)),width:c.width,height:c.height};
    };
    return {crop,compose(source,values,color) {
        const o=generatorOptions(values),base=crop(source),radius=o.iconSize*.018;
        const hud=framed(oriented(base,0,o.flip),o.hudHeight*3,o.hudHeight,o.hudHeight*o.padding/100);
        const icon=framed(oriented(base,o.angle,o.flip),o.iconSize,o.iconSize,Math.max(o.iconSize*o.padding/100,o.glow?radius*3:0));
        if(o.glow && o.strength>0) {
            if(!/^#[0-9a-f]{6}$/i.test(color)) throw new Error('The rarity glow needs a valid rarity color.');
            const mask=canvas(o.iconSize,o.iconSize),ctx=mask.getContext('2d');
            ctx.drawImage(icon,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,mask.width,mask.height);
            const result=canvas(o.iconSize,o.iconSize),r=result.getContext('2d');
            r.filter='blur('+radius+'px)';r.globalAlpha=o.strength/100;r.drawImage(mask,0,0);
            r.filter='none';r.globalAlpha=1;r.drawImage(icon,0,0);return {icon:encode(result),hud:encode(hud)};
        }
        return {icon:encode(icon),hud:encode(hud)};
    }};
}
module.exports={iconRaster};
