import { pipeline, env } from '@huggingface/transformers';

// Configuration for browser-side execution
// Il modello si cerca prima tra i file dell'app (/models/onnx-community/whisper-tiny, presente in Creative OS Studio
// che funziona senza rete), poi su Hugging Face.
// Il worker gira da un indirizzo blob: (così lo impacchetta Next), dove '/models/' da solo non si risolve:
// si parte dall'indirizzo della pagina che l'ha creato (http://…, oppure studio://app/… nell'app desktop).
const paginaBase = (() => { const h = self.location.href; return h.startsWith('blob:') ? h.slice(5) : h })();
const assoluto = (p: string) => { try { return new URL(p, paginaBase).href } catch { return p } };
env.allowLocalModels = true;
env.localModelPath = assoluto('/models/');
env.useBrowserCache = true;
// anche il runtime ONNX, se l'app lo serve (altrimenti transformers.js lo prende dalla CDN)
const ortLocale = fetch(assoluto('/vendor/ort-transformers/ort-wasm-simd-threaded.jsep.wasm'), { method: 'HEAD' })
    .then(r => { if (r.ok && env.backends?.onnx?.wasm) env.backends.onnx.wasm.wasmPaths = assoluto('/vendor/ort-transformers/'); })
    .catch(() => {});

/**
 * Singleton pattern to ensure the pipeline is only loaded once.
 */
class TranscriptionPipeline {
    static task = 'automatic-speech-recognition';
    static model = 'onnx-community/whisper-tiny'; // Using tiny for speed and low RAM
    static instance = null;

    static async getInstance(progress_callback = null) {
        if (this.instance === null) {
            await ortLocale;
            this.instance = pipeline(this.task, this.model, { 
                progress_callback,
                // WebGPU support in Transformers.js v3
                // device: 'webgpu' 
            });
        }
        return this.instance;
    }
}

// Listen for messages from the main thread
self.addEventListener('message', async (event) => {
    const { audio, language, model } = event.data;

    try {
        const transcriber = await TranscriptionPipeline.getInstance((progress) => {
            // Update main thread on model loading progress
            self.postMessage({ status: 'progress', progress });
        });

        const result = await transcriber(audio, {
            language: language || 'it',
            chunk_length_s: 30,
            stride_length_s: 5,
            return_timestamps: true,
            force_full_sequences: false,
            // Subtitle-friendly output
            callback_function: (data) => {
                self.postMessage({ status: 'update', data });
            }
        });

        self.postMessage({ status: 'complete', result });
    } catch (err) {
        self.postMessage({ status: 'error', error: err.message });
    }
});
