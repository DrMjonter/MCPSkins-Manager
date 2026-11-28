'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {alphaBounds,fitImage,generatorOptions,imagePlan,saveImages}=require('../src/assets/icon-generator');
const {PackPaths}=require('../src/domain/paths');
const {renderSkin,touchesCaptureEdge}=require('../src/integration/icon-render');

function fixture(t) {
    const root=fs.mkdtempSync(path.join(os.tmpdir(),'mcpskins-icons-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
    const paths=new PackPaths(path,root,'pack','example'),draft={weapon:'tacz:uzi',id:'uzi_copper',label:'Copper'};
    fs.mkdirSync(paths.pack,{recursive:true});
    const png=(width,height)=>{const b=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.write('IHDR',12);b.writeUInt32BE(width,16);b.writeUInt32BE(height,20);return b;};
    return {paths,draft,images:{icon:png(256,256),hud:png(384,128)}};
}
test('alpha cropping includes faint edges and fitting preserves aspect ratio on both canvases',()=>{
    const pixels=new Uint8Array(8*6*4);pixels[(2*8+1)*4+3]=1;pixels[(4*8+6)*4+3]=255;
    assert.deepEqual(alphaBounds(pixels,8,6),{x:1,y:2,width:6,height:3});
    const hud=fitImage(400,100,384,128,8);assert.equal(hud.width,368);assert.equal(hud.height,92);assert.equal(hud.y,18);
    const tall=fitImage(100,400,256,256,16);assert.ok(Math.abs(tall.width-56)<1e-10);assert.ok(Math.abs(tall.height-224)<1e-10);assert.ok(Math.abs(tall.x-100)<1e-10);
    assert.throws(()=>alphaBounds(new Uint8Array(4),1,1),/empty/);
    assert.throws(()=>fitImage(1,1,10,10,6),/no room/);
    assert.throws(()=>generatorOptions({iconSize:99999}),/between/);
    assert.throws(()=>generatorOptions({angle:NaN}),/between/);
    assert.equal(generatorOptions().angle,45);
});
test('image saves use skin-specific filenames, preserve unrelated files, and detect changes during confirmation',t=>{
    const {paths,draft,images}=fixture(t),plan=imagePlan(fs,paths,draft,images);
    assert.deepEqual(saveImages(fs,paths,draft,images,plan).map(file=>path.basename(file)),['uzi_copper_icon.png','uzi_copper_hud.png']);
    assert.deepEqual(fs.readFileSync(plan[0].file),images.icon);
    const before=imagePlan(fs,paths,draft,images);fs.appendFileSync(before[0].file,'changed');
    assert.throws(()=>saveImages(fs,paths,draft,images,before),/changed/);
    assert.throws(()=>imagePlan(fs,paths,draft,{hud:images.icon}),/aspect ratio/);
    assert.throws(()=>imagePlan(fs,paths,draft,{}),/at least one/);
});
test('animated outputs and unsafe paths are protected; failed image writes restore the previous PNGs',t=>{
    const {paths,draft,images}=fixture(t),plan=imagePlan(fs,paths,draft,images);saveImages(fs,paths,draft,images,plan);
    fs.writeFileSync(plan[0].file+'.mcmeta',JSON.stringify({animation:{frametime:2}}));
    assert.throws(()=>imagePlan(fs,paths,draft,images),/animation data/);fs.unlinkSync(plan[0].file+'.mcmeta');
    fs.mkdirSync(path.join(path.dirname(plan[0].file),'uzi_copper_icon_frames'));
    assert.throws(()=>imagePlan(fs,paths,draft,images),/animation data/);fs.rmdirSync(path.join(path.dirname(plan[0].file),'uzi_copper_icon_frames'));
    const next={icon:Buffer.concat([images.icon,Buffer.from('new')]),hud:images.hud},nextPlan=imagePlan(fs,paths,draft,next);
    let failed=false;const broken={...fs,renameSync(from,to){if(to===plan[1].file && !failed){failed=true;throw new Error('write failed');}fs.renameSync(from,to);}};
    assert.throws(()=>saveImages(broken,paths,draft,next,nextPlan),/write failed/);
    assert.deepEqual(fs.readFileSync(plan[0].file),images.icon);
    assert.ok(!fs.existsSync(plan[0].file+'.animation.tmp'));
});

function renderEnvironment(fail=false,clippedFrames=0) {
    const vector=()=>({x:0,y:0,z:0,copy(v){Object.assign(this,v);return this;}});
    const model={visible:true,children:[],updateWorldMatrix(){},traverse(callback){callback(this);}};
    const mesh={visible:true,isMesh:true,frustumCulled:true,children:[],matrixWorld:{},geometry:{computeBoundingBox(){},boundingBox:{clone(){return {applyMatrix4(){return {};}};}}}};
    model.children=[mesh];model.traverse=fn=>{fn(model);fn(mesh);};
    const overlay={isSprite:true,visible:true},background={texture:true},scene={background,traverse(fn){model.traverse(fn);fn(overlay);}};
    const counters={disposed:0,camera:null,renders:0,extents:[]};
    class Preview {
        constructor(options){assert.equal(options.offscreen,true);this.canvas={};this.renderer={setPixelRatio(){},setClearColor(){},render(s,c){
            assert.equal(s.background,null);assert.equal(overlay.visible,false);assert.equal(mesh.frustumCulled,false);counters.camera=c;counters.renders++;counters.extents.push(c.right-c.left);if(fail)throw new Error('GPU failed');
        }};}
        resize(w,h){assert.deepEqual([w,h],[2048,2048]);}delete(){counters.disposed++;}
    }
    class Box3 {union(){}isEmpty(){return false;}getCenter(){return {x:12,y:8,z:-20};}getSize(){return {x:10,y:8,z:40};}}
    class Camera {constructor(){this.position=vector();}lookAt(v){this.target=v;}updateMatrixWorld(){}updateProjectionMatrix(){}}
    return {project:{model_3d:model},mesh,overlay,scene,background,counters,environment:{Preview,THREE:{Box3,Vector3:function(){return vector();},OrthographicCamera:Camera},Canvas:{scene,withoutGizmos(fn){fn();}},document:{createElement(){return {getContext(){return {drawImage(){},clearRect(){},getImageData(){const data=new Uint8Array(2048*2048*4);if(counters.renders<=clippedFrames)data[(1024*2048+2047)*4+3]=255;return {data};}};}};}}}};
}
test('capture uses an independent west/east camera and restores background, overlays and GPU resources on success or failure',()=>{
    for(const fail of [false,true]) {
        const e=renderEnvironment(fail);
        if(fail)assert.throws(()=>renderSkin(e.project,'west',e.environment),/GPU failed/);
        else {assert.ok(renderSkin(e.project,'west',e.environment));assert.ok(e.counters.camera.position.x<12);renderSkin(e.project,'east',e.environment);assert.ok(e.counters.camera.position.x>12);}
        assert.equal(e.overlay.visible,true);assert.equal(e.mesh.frustumCulled,true);assert.equal(e.scene.background,e.background);assert.equal(e.counters.disposed,fail?1:2);
    }
});

test('off-center captures widen until the whole model fits, and never return a persistently clipped image',()=>{
    const e=renderEnvironment(false,2);assert.ok(renderSkin(e.project,'west',e.environment));
    assert.equal(e.counters.renders,3);assert.ok(e.counters.extents[1]>e.counters.extents[0]);assert.ok(e.counters.extents[2]>e.counters.extents[1]);
    assert.equal(e.mesh.frustumCulled,true);assert.equal(e.scene.background,e.background);
    const clipped=renderEnvironment(false,100);
    assert.throws(()=>renderSkin(clipped.project,'west',clipped.environment),/capture edge/);
    assert.equal(clipped.counters.renders,7);assert.equal(clipped.counters.disposed,1);assert.equal(clipped.mesh.frustumCulled,true);assert.equal(clipped.overlay.visible,true);
});

test('capture edge check detects all four edges and leaves interior pixels alone',()=>{
    for(const [x,y] of [[0,4],[9,4],[4,0],[4,9],[1,4],[8,4]]) {
        const data=new Uint8Array(10*10*4);data[(y*10+x)*4+3]=1;assert.equal(touchesCaptureEdge(data,10,10),true);
    }
    const data=new Uint8Array(10*10*4);data[(4*10+4)*4+3]=255;assert.equal(touchesCaptureEdge(data,10,10),false);
});
