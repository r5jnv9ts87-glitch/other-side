// OTHER SIDE: local inference worker. No auth credentials or posting API.
const MODELS = Object.freeze({
  qwen: { repo: 'onnx-community/Qwen2.5-0.5B-Instruct', dtype: 'q8' },
  smol: { repo: 'HuggingFaceTB/SmolLM2-135M-Instruct', dtype: 'q8' }
});
let generator, activeModel, busy = false;
self.onmessage = async ({data}) => {
  if (busy || data?.type !== 'generate') return;
  busy = true;
  const {id, model, messages} = data;
  try {
    if (!Object.hasOwn(MODELS, model) || !Array.isArray(messages)) throw new Error('Invalid model or messages');
    const config = MODELS[model];
    if (!generator || activeModel !== model) {
      if (generator) { await generator.dispose(); generator = null; activeModel = null; }
      self.postMessage({id, type:'progress', text:'モデルを準備しています…'});
      const {pipeline, env} = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
      env.allowLocalModels = false;
      env.backends.onnx.wasm.numThreads = 1;
      generator = await pipeline('text-generation', config.repo, {
        device:'wasm', dtype:config.dtype,
        progress_callback: p => {
          const text = p.status === 'progress' && Number.isFinite(p.progress)
            ? 'モデルを取得中：'+ Math.round(p.progress)+'% ('+(p.file||'')+')'
            : 'モデルを準備中：'+p.status;
          self.postMessage({id,type:'progress',text});
        }
      });
      activeModel = model;
    }
    self.postMessage({id,type:'progress',text:'AIが応答を生成中…'});
    const output = await generator(messages, {max_new_tokens:96, do_sample:false, return_full_text:false});
    const generated = output?.[0]?.generated_text;
    const text = typeof generated === 'string' ? generated.trim()
      : Array.isArray(generated) && generated.at(-1)?.role === 'assistant' ? generated.at(-1).content.trim() : '';
    if (!text) throw new Error('モデルから有効な応答がありませんでした');
    self.postMessage({id,type:'result',model:config.repo,text,time:new Date().toISOString()});
  } catch(error) {
    self.postMessage({id,type:'error',text:String(error?.message||error)});
  } finally { busy = false; }
};
