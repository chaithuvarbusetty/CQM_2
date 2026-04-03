'use client';
import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';

interface ModelItem {
  filename: string;
  model_name: string;
  model_type: string;
  algorithm: string;
  task_type: string;
  metrics: Record<string, any>;
  training_time: number | string;
  n_features: number;
  file_size_kb: number;
}

export default function Dashboard() {
  const [models, setModels] = useState<ModelItem[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [inputMode, setInputMode] = useState<'manual' | 'random'>('random');
  const [nFeatures, setNFeatures] = useState(10);
  const [manualInput, setManualInput] = useState('');
  const [prediction, setPrediction] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/models')
      .then(r => r.json())
      .then(data => {
        if (data.models) {
          setModels(data.models);
          if (data.models.length > 0) {
            setSelectedModel(data.models[0].filename);
            setNFeatures(data.models[0].n_features || 10);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleModelChange = (filename: string) => {
    setSelectedModel(filename);
    const m = models.find(m => m.filename === filename);
    if (m) setNFeatures(m.n_features || 10);
    setPrediction(null);
  };

  const executePredict = async () => {
    if (!selectedModel) return;
    setLoading(true);
    setPrediction(null);

    let inputData: number[][];
    if (inputMode === 'random') {
      inputData = [Array.from({ length: nFeatures }, () => Math.random() * 4 - 2)];
    } else {
      try {
        const vals = manualInput.split(',').map(v => parseFloat(v.trim()));
        inputData = [vals];
      } catch {
        alert('Invalid manual input. Provide comma-separated numbers.');
        setLoading(false);
        return;
      }
    }

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model_file: selectedModel, input_data: inputData }),
      });
      const data = await res.json();
      if (data.success) {
        setPrediction(data);
      } else {
        alert(data.error || 'Prediction failed');
      }
    } catch (e: any) {
      alert('Error connecting to API: ' + e.message);
    }
    setLoading(false);
  };

  const selectedModelInfo = models.find(m => m.filename === selectedModel);
  const isFraud = prediction?.predictions?.[0] === 1;
  const probs = prediction?.probabilities?.[0];

  return (
    <div className="flex w-full min-h-screen bg-surface-container-lowest">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-headline font-bold tracking-tighter text-on-surface mb-2">Prediction Dashboard</h2>
          <p className="text-on-surface-variant font-light mb-8">Select a trained model and run inference on sample data.</p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Engine Selection */}
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-lg font-semibold mb-4 font-headline flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary-container">tune</span>
                  Engine Selection
                </h3>
                <div className="max-w-lg">
                  <label className="block text-sm font-medium text-slate-400 mb-2">Active Inference Engine:</label>
                  <select value={selectedModel} onChange={(e) => handleModelChange(e.target.value)}
                    className="w-full bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg p-3 appearance-none">
                    {models.length === 0 ? (
                      <option>No models available — train first</option>
                    ) : (
                      <>
                        <optgroup label="Classical">
                          {models.filter(m => m.model_type === 'classical').map(m => (
                            <option key={m.filename} value={m.filename}>{m.model_name} ({m.filename})</option>
                          ))}
                        </optgroup>
                        <optgroup label="Quantum">
                          {models.filter(m => m.model_type === 'quantum').map(m => (
                            <option key={m.filename} value={m.filename}>{m.model_name} ({m.filename})</option>
                          ))}
                        </optgroup>
                        <optgroup label="Fraud Detection">
                          {models.filter(m => m.model_type === 'fraud_detection').map(m => (
                            <option key={m.filename} value={m.filename}>{m.model_name} ({m.filename})</option>
                          ))}
                        </optgroup>
                      </>
                    )}
                  </select>
                  {selectedModelInfo && (
                    <div className="mt-3 flex gap-4 text-xs text-slate-400">
                      <span>Type: <span className="text-primary">{selectedModelInfo.model_type}</span></span>
                      <span>Features: <span className="text-on-surface">{selectedModelInfo.n_features}</span></span>
                      <span>Size: <span className="text-on-surface">{selectedModelInfo.file_size_kb} KB</span></span>
                    </div>
                  )}
                </div>
              </div>

              {/* Input */}
              <div className="glass-panel rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-primary-container">credit_card</span>
                  <h3 className="text-lg font-bold font-headline">Transaction Input</h3>
                </div>

                <div className="flex gap-3 mb-6">
                  <button onClick={() => setInputMode('random')}
                    className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors border ${inputMode === 'random' ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-surface border-outline-variant text-slate-400'}`}>
                    <span className="material-symbols-outlined text-sm align-middle mr-1">casino</span> Random Data
                  </button>
                  <button onClick={() => setInputMode('manual')}
                    className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors border ${inputMode === 'manual' ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-surface border-outline-variant text-slate-400'}`}>
                    <span className="material-symbols-outlined text-sm align-middle mr-1">edit</span> Manual Input
                  </button>
                </div>

                {inputMode === 'manual' && (
                  <div className="mb-4">
                    <label className="block text-sm text-slate-400 mb-2">Comma-separated feature values ({nFeatures} required):</label>
                    <textarea value={manualInput} onChange={e => setManualInput(e.target.value)}
                      placeholder="e.g. 0.5, -1.2, 3.4, ..."
                      className="w-full bg-surface-container border border-outline-variant text-on-surface rounded-lg p-3 font-mono text-sm h-24 resize-none" />
                  </div>
                )}

                <button onClick={executePredict} disabled={loading || !selectedModel}
                  className="w-full py-3 bg-gradient-to-r from-primary to-primary-container text-on-primary hover:shadow-[0_0_20px_rgba(0,209,255,0.3)] font-headline font-bold rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50">
                  {loading ? (
                    <><span className="material-symbols-outlined animate-spin text-lg">refresh</span> Processing...</>
                  ) : (
                    <><span className="material-symbols-outlined text-lg">search</span> Execute Model</>
                  )}
                </button>
              </div>
            </div>

            {/* Output Panel */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-pink-500">psychology</span>
                <h3 className="text-xl font-bold font-headline">Inference Output</h3>
              </div>

              <div className="glass-panel rounded-xl flex flex-col overflow-hidden min-h-[400px]">
                {!prediction ? (
                  <div className="flex flex-col items-center justify-center h-full p-8 text-center flex-1">
                    <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">memory</span>
                    <p className="text-slate-400 font-headline">Waiting for Execution Input</p>
                    <p className="text-xs text-slate-500 mt-2">Select a model and click Execute</p>
                  </div>
                ) : (
                  <>
                    <div className="p-8 text-center flex-1 flex flex-col justify-center">
                      <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase mb-2">
                        {prediction.model_type === 'quantum' ? 'Quantum' : 'Classical'} Model Result
                      </p>
                      <h4 className="text-xl font-bold mb-6 font-headline">{prediction.model_name}</h4>

                      {isFraud ? (
                        <div className="bg-error-container/20 border border-error/30 rounded-2xl p-6 flex flex-col items-center gap-3 shadow-[0_0_30px_rgba(255,77,77,0.1)]">
                          <div className="flex items-center gap-3 text-error">
                            <span className="material-symbols-outlined text-4xl">warning</span>
                            <span className="text-3xl font-black uppercase font-headline">Fraud</span>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-secondary-fixed/10 border border-secondary-fixed/30 rounded-2xl p-6 flex flex-col items-center gap-3 shadow-[0_0_30px_rgba(36,255,205,0.1)]">
                          <div className="flex items-center gap-3 text-secondary-fixed">
                            <span className="material-symbols-outlined text-4xl">check_circle</span>
                            <span className="text-3xl font-black uppercase font-headline">Legitimate</span>
                          </div>
                        </div>
                      )}
                      <p className="mt-4 text-xs text-slate-500">Prediction: Class {prediction.predictions?.[0]}</p>
                    </div>

                    {probs && (
                      <div className="p-6 bg-surface-container/50 border-t border-outline-variant/20">
                        <h5 className="text-xs font-bold tracking-wider text-slate-400 uppercase mb-4 font-headline">Confidence Probabilities</h5>
                        <div className="space-y-3">
                          {probs.map((p: number, idx: number) => (
                            <div key={idx}>
                              <div className="flex justify-between text-sm mb-1">
                                <span className={idx === 0 ? 'text-secondary-fixed' : 'text-error'}>Class {idx}</span>
                                <span className="font-mono font-medium">{(p * 100).toFixed(2)}%</span>
                              </div>
                              <div className="w-full bg-surface-container-high rounded-full h-2">
                                <div className={`h-2 rounded-full ${idx === 0 ? 'bg-secondary-fixed' : 'bg-error shadow-[0_0_10px_rgba(255,77,77,0.4)]'}`}
                                  style={{ width: `${p * 100}%` }}></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
