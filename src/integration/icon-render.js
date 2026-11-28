'use strict';

function touchesCaptureEdge(data,width,height,margin=2) {
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
        if(x>=margin && x<width-margin && y>=margin && y<height-margin) {x=width-margin-1;continue;}
        if(data[(y*width+x)*4+3]>0) return true;
    }
    return false;
}

// A separate offscreen Preview supplies Blockbench's renderer configuration.
// The working preview, its camera, and the model remain untouched.
function renderSkin(project,side='west',environment=globalThis) {
    const {THREE,Preview,Canvas,document}=environment;
    if(!THREE || !Preview || !Canvas?.withoutGizmos || !project?.model_3d) throw new Error('Open the skin model before generating images.');
    const scene=Canvas.scene,root=project.model_3d;
    if(!scene || !['west','east'].includes(side)) throw new Error('The model renderer is unavailable.');
    const visible=[],culling=[];
    let preview,error,result;
    const background=scene.background;
    try {
        preview=new Preview({id:'mcpskins_icon_capture',offscreen:true,antialias:true});
        preview.renderer.setPixelRatio(1);preview.resize(2048,2048);
        Canvas.withoutGizmos(()=>{
            // Reference images and other editor overlays must not enter the PNG.
            try {
                const modelNodes=new Set();root.traverse(node=>modelNodes.add(node));
                scene.traverse(node=>{if((node.isMesh || node.isLine || node.isPoints || node.isSprite) && !modelNodes.has(node)) {visible.push([node,node.visible]);node.visible=false;}});
                // Paint/deformation edits can leave cached culling spheres behind.
                for(const node of modelNodes) if(node.isMesh) {culling.push([node,node.frustumCulled]);node.frustumCulled=false;}
                root.updateWorldMatrix(true,true);
                const bounds=new THREE.Box3();
                const visit=node=>{
                    if(!node.visible) return;
                    if(node.isMesh && node.geometry) {
                        node.geometry.computeBoundingBox();
                        if(node.geometry.boundingBox) bounds.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
                    }
                    for(const child of node.children) visit(child);
                };visit(root);
                if(bounds.isEmpty()) throw new Error('The model has no visible geometry to render.');
                const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
                let extent=Math.max(size.y,size.z,0.01)*1.08,distance=Math.max(size.x,size.y,size.z,1)*3;
                const camera=new THREE.OrthographicCamera(-extent/2,extent/2,extent/2,-extent/2,.01,distance*3);
                scene.background=null;
                preview.renderer.setClearColor(0,0);
                result=document.createElement('canvas');result.width=2048;result.height=2048;
                const ctx=result.getContext('2d');
                // Verify the pixels before cropping: a clipped source otherwise looks
                // correctly padded after the HUD/icon fitting step.
                for(let attempt=0;attempt<7;attempt++) {
                    camera.left=camera.bottom=-extent/2;camera.right=camera.top=extent/2;camera.far=distance*3;
                    camera.position.copy(center);camera.position.x+=(side==='west'?-1:1)*distance;camera.lookAt(center);
                    camera.updateProjectionMatrix();camera.updateMatrixWorld();
                    preview.renderer.render(scene,camera);
                    ctx.clearRect(0,0,2048,2048);ctx.drawImage(preview.canvas,0,0);
                    if(!touchesCaptureEdge(ctx.getImageData(0,0,2048,2048).data,2048,2048)) break;
                    if(attempt===6) throw new Error('The model still reaches the capture edge. Check the model pose and try Refresh Render.');
                    extent*=1.5;distance*=1.5;
                }
            } catch(e) {error=e;}
            finally {scene.background=background;for(const [node,value] of visible) node.visible=value;for(const [node,value] of culling) node.frustumCulled=value;}
        });
        if(error) throw error;
        if(!result) throw new Error('Blockbench could not capture the model.');
        return result;
    } finally {if(preview) preview.delete();}
}
module.exports={renderSkin,touchesCaptureEdge};
