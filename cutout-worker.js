// A dedicated worker keeps photo segmentation off the interface thread.
let engine;
const MODEL='onnx-community/BiRefNet_lite-ONNX';
async function load(){
  if(!engine)engine=(async()=>{
    const {AutoModel,AutoProcessor,RawImage,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    env.allowLocalModels=false;env.useBrowserCache=true;
    if(env.backends?.onnx?.wasm)env.backends.onnx.wasm.numThreads=1;
    const progress_callback=p=>{if(p.status==='progress'&&Number.isFinite(p.progress))self.postMessage({kind:'progress',percent:Math.round(p.progress)})};
    const model=await AutoModel.from_pretrained(MODEL,{device:'wasm',dtype:'fp32',progress_callback});
    const processor=await AutoProcessor.from_pretrained(MODEL);
    return {model,processor,RawImage};
  })().catch(e=>{engine=null;throw e});
  return engine;
}
self.onmessage=async({data:{rgba,width,height}})=>{
 try{
    const {model,processor,RawImage}=await load();
    self.postMessage({kind:'segmenting'});
    const rgb=new Uint8ClampedArray(width*height*3),pixels=new Uint8ClampedArray(rgba);
    for(let i=0,j=0;i<pixels.length;i+=4,j+=3){rgb[j]=pixels[i];rgb[j+1]=pixels[i+1];rgb[j+2]=pixels[i+2];}
    const {pixel_values}=await processor(new RawImage(rgb,width,height,3));
    const {output_image}=await model({input_image:pixel_values});
    const raw=await RawImage.fromTensor(output_image[0].sigmoid().mul(255).to('uint8')).resize(width,height);
    const alpha=new Uint8ClampedArray(width*height);
    for(let i=0;i<alpha.length;i++)alpha[i]=raw.data[i*raw.channels];
    self.postMessage({kind:'result',alpha:alpha.buffer},[alpha.buffer]);
 }catch(error){self.postMessage({kind:'error',message:String(error?.message||error)})}
};
