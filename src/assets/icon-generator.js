'use strict';
const {assetSelection}=require('./preparation');
const {pngSize,writeBundle}=require('./animation');
const {assertNoSymbolicLinks,isFile,readJSON}=require('../storage/files');
const stamp=(fs,file)=>{if(!isFile(fs,file))return '';const s=fs.statSync(file);return s.size+':'+s.mtimeMs+':'+s.ctimeMs;};

function alphaBounds(data,width,height) {
    let left=width,top=height,right=-1,bottom=-1;
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) if(data[(y*width+x)*4+3]>0) {
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    if(right<left) throw new Error('The render is empty. Check that the model and its texture are visible.');
    return {x:left,y:top,width:right-left+1,height:bottom-top+1};
}
function fitImage(width,height,canvasWidth,canvasHeight,padding) {
    const scale=Math.min((canvasWidth-2*padding)/width,(canvasHeight-2*padding)/height);
    if(!Number.isFinite(scale) || scale<=0) throw new Error('Padding leaves no room for the image.');
    return {x:(canvasWidth-width*scale)/2,y:(canvasHeight-height*scale)/2,width:width*scale,height:height*scale};
}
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
function imagePlan(fs,paths,draft,images) {
    const {folder,id}=assetSelection(paths,draft),entries=[];
    for(const kind of ['icon','hud']) if(images[kind]) {
        const bytes=images[kind],size=pngSize(bytes),file=paths.path.join(folder,id+'_'+kind+'.png');
        if(kind==='icon'?size.width!==size.height:size.width!==size.height*3) throw new Error('Generated '+kind+' has an invalid aspect ratio.');
        for(const target of [file,file+'.animation.tmp',file+'.mcmeta',paths.path.join(folder,id+'_'+kind+'_frames')]) assertNoSymbolicLinks(fs,paths.path,paths.pack,target);
        if(fs.existsSync(file) && !isFile(fs,file)) throw new Error('The image path is not a file: '+file);
        if(fs.existsSync(paths.path.join(folder,id+'_'+kind+'_frames')) || (isFile(fs,file+'.mcmeta') && readJSON(fs,file+'.mcmeta').animation))
            throw new Error('This '+kind+' has animation data. Use the animation tools instead of replacing it with a static image.');
        entries.push({file,bytes,before:stamp(fs,file)});
    }
    if(!entries.length) throw new Error('Select at least one image to save.');
    return entries;
}
function saveImages(fs,paths,draft,images,plan) {
    const current=imagePlan(fs,paths,draft,images);
    if(!plan || current.length!==plan.length || current.some((entry,index)=>entry.file!==plan[index].file || entry.before!==plan[index].before))
        throw new Error('The image files changed. Review the previews and try saving again.');
    fs.mkdirSync(paths.path.dirname(current[0].file),{recursive:true});
    writeBundle(fs,current.map(entry=>[entry.file,entry.bytes]));
    return current.map(entry=>entry.file);
}
module.exports={alphaBounds,fitImage,generatorOptions,imagePlan,saveImages};
