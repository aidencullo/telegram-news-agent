import {pipeline,env} from './vendor/transformers.min.js';
const id='HuggingFaceTB/SmolLM2-135M-Instruct';
const revision='12fd25f77366fa6b3b4b768ec3050bf629380bac';
env.allowLocalModels=true; env.allowRemoteModels=false; env.localModelPath=new URL('./models/',import.meta.url).href; env.backends.onnx.wasm.wasmPaths=new URL('./vendor/',import.meta.url).href;
env.backends.onnx.wasm.numThreads=1;
// GitHub rejects individual source files above 100 MiB. Rejoin the pinned
// weights as a stream from same-origin chunks, without uploading prompts.
const assetFetch=globalThis.fetch.bind(globalThis);
const weights=new URL('./models/HuggingFaceTB/SmolLM2-135M-Instruct/onnx/model_q4.onnx',import.meta.url).href;
globalThis.fetch=(input,options)=>{
 const url=new URL(input instanceof Request?input.url:input,self.location.href).href;
 if(url!==weights)return assetFetch(input,options);
 let part=0,reader;
 const stream=new ReadableStream({async pull(controller){
  try{
   for(;;){
    if(!reader){if(part===6){controller.close();return;}
     const response=await assetFetch(new URL('./weight-part-'+String(part++).padStart(2,'0'),weights),{cache:'force-cache'});
     if(!response.ok||!response.body)throw Error('Model chunk unavailable');
     reader=response.body.getReader();
    }
    const chunk=await reader.read();if(!chunk.done){controller.enqueue(chunk.value);return;}reader=null;
   }
  }catch(error){controller.error(error);}
 },cancel(){return reader?.cancel();}});
 return Promise.resolve(new Response(stream,{headers:{'content-type':'application/octet-stream','content-length':'182068553'}}));
};
let model;
self.onmessage=async({data})=>{try{
 if(data.type==='load'){
  model??=await pipeline('text-generation',id,{revision,dtype:'q4',device:'wasm',progress_callback:m=>{if(m.status==='progress'&&m.file?.endsWith('.onnx')&&Number.isFinite(m.progress))self.postMessage({type:'progress',text:'Downloading model: '+Math.floor(m.progress)+'%'});}});
  self.postMessage({type:'ready'});
 }
 if(data.type==='ask'&&model){
  const messages=[{role:'system',content:'You are a concise helpful writing assistant. No web access. Do not claim to publish, browse or perform external actions.'},...data.messages];
  const result=await model(messages,{max_new_tokens:160,do_sample:false,return_full_text:false});
  let text=result?.[0]?.generated_text;if(Array.isArray(text))text=text.at(-1)?.content;
  if(typeof text!=='string'||!text.trim())throw Error('empty result');
  self.postMessage({type:'reply',text:text.trim()});
 }
}catch{self.postMessage({type:'error',text:'The local model could not finish. Check your network for the initial download, or try a current desktop browser.'});}};
