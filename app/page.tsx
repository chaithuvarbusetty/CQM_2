'use client';
import { useState } from 'react';
import Sidebar from './components/Sidebar';

const CLASSICAL_ALGOS = [
  { key: 'random_forest', name: 'Random Forest', type: 'classical' },
  { key: 'svm', name: 'SVM', type: 'classical' },
  { key: 'logistic_regression', name: 'Logistic Regression', type: 'classical' },
  { key: 'linear_regression', name: 'Linear Regression', type: 'classical' },
];
const QUANTUM_ALGOS = [
  { key: 'quantum_svm', name: 'Quantum SVM (QSVM)', type: 'quantum' },
  { key: 'quantum_nn', name: 'Quantum Neural Network', type: 'quantum' },
  { key: 'quantum_random_forest', name: 'Quantum Random Forest', type: 'quantum' },
];

interface TrainResult {
  model_name: string;
  model_type: string;
  model_file: string;
  metrics: Record<string, number>;
  training_time: number;
  n_train_samples: number;
  n_test_samples: number;
  n_features: number;
}

export default function ModelTrainingStudio() {
  const [results, setResults] = useState<TrainResult[]>([]);
  const [trainingAlgo, setTrainingAlgo] = useState<string | null>(null);
  const [nSamples, setNSamples] = useState(1000);
  const [nFeatures, setNFeatures] = useState(10);
  const [logs, setLogs] = useState<string[]>(['[SYSTEM] Initialization sequence complete.', '[SYSTEM] Ready for training commands.']);
  const [trainAllRunning, setTrainAllRunning] = useState(false);

  const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

  const trainSingle = async (algo: { key: string; name: string; type: string }) => {
    setTrainingAlgo(algo.key);
    addLog(`⏳ Training ${algo.name}...`);
    try {
      const res = await fetch('/api/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model_type: algo.type,
          algorithm: algo.key,
          n_samples: nSamples,
          n_features: nFeatures,
          n_classes: 2,
        }),
      });
      const data = await res.json();
      if (data.success) {
        addLog(`✅ ${data.model_name} — Accuracy: ${data.metrics.accuracy ?? data.metrics.r2_score ?? 'N/A'} (${data.training_time}s)`);
        setResults(prev => [...prev, data as TrainResult]);
      } else {
        addLog(`❌ ${algo.name}: ${data.error}`);
      }
    } catch (e: any) {
      addLog(`❌ ${algo.name}: ${e.message}`);
    }
    setTrainingAlgo(null);
  };

  const trainAll = async () => {
    setTrainAllRunning(true);
    setResults([]);
    addLog('[PIPELINE] Training all 7 models...');
    const allAlgos = [...CLASSICAL_ALGOS, ...QUANTUM_ALGOS];
    for (const algo of allAlgos) {
      await trainSingle(algo);
    }
    addLog('🎉 ALL MODELS TRAINED SUCCESSFULLY!');
    setTrainAllRunning(false);
  };

  const totalTrained = results.length;
  const progress = totalTrained > 0 ? Math.round((totalTrained / 7) * 100) : 0;

  return (
    <div className="flex w-full min-h-screen bg-surface-container-lowest">
      <Sidebar />
      <main className="ml-64 flex-1 p-8 pb-16">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Page Header */}
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-4xl font-headline font-bold tracking-tighter text-on-surface">Model Training Studio</h2>
              <p className="text-on-surface-variant mt-2 font-light">Train classical and quantum-inspired ML models on synthetic data.</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-headline">Models Trained</p>
              <p className="text-secondary-container font-headline font-medium">{totalTrained} / 7</p>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6">
            {/* Training Control */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
              <div className="glass-panel p-8 rounded-xl relative overflow-hidden group">
                <div className="absolute -right-16 -top-16 w-48 h-48 bg-primary/10 blur-[60px] rounded-full group-hover:bg-primary/20 transition-all duration-700"></div>
                <div className="relative z-10">
                  <h3 className="text-lg font-headline font-medium text-primary-fixed-dim mb-6 flex items-center gap-2">
                    <span className="material-symbols-outlined">memory</span>
                    Training Control Center
                  </h3>
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-headline uppercase tracking-widest">Samples</label>
                        <input type="number" value={nSamples} onChange={e => setNSamples(+e.target.value)} min={100} max={3000}
                          className="w-full bg-surface-container border border-outline-variant/30 text-on-surface rounded-lg p-2.5 font-mono text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-headline uppercase tracking-widest">Features</label>
                        <input type="number" value={nFeatures} onChange={e => setNFeatures(+e.target.value)} min={2} max={50}
                          className="w-full bg-surface-container border border-outline-variant/30 text-on-surface rounded-lg p-2.5 font-mono text-sm" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-end">
                        <span className="text-sm text-slate-400">Pipeline Progress</span>
                        <span className="text-2xl font-headline font-bold text-secondary-fixed">{progress}%</span>
                      </div>
                      <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
                        <div className="bg-gradient-to-r from-primary to-secondary-fixed h-full transition-all duration-500 shadow-[0_0_15px_rgba(36,255,205,0.4)]"
                          style={{ width: `${progress}%` }}></div>
                      </div>
                    </div>
                    <button onClick={trainAll} disabled={trainAllRunning}
                      className="w-full py-4 bg-gradient-to-r from-primary to-primary-container text-on-primary font-headline font-bold rounded-xl text-lg shadow-[0_0_30px_rgba(0,209,255,0.2)] hover:shadow-[0_0_40px_rgba(0,209,255,0.4)] transition-all transform active:scale-[0.98] disabled:opacity-50">
                      {trainAllRunning ? 'Training in Progress...' : 'Train All 7 Models'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Terminal Logs */}
              <div className="bg-surface-container-lowest border border-outline-variant/10 rounded-xl overflow-hidden flex flex-col min-h-[300px]">
                <div className="px-4 py-2 bg-surface-container flex items-center justify-between border-b border-outline-variant/10">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/50"></div>
                  </div>
                  <span className="text-[10px] font-headline text-slate-500 uppercase tracking-widest">Training_Logs</span>
                </div>
                <div className="p-6 font-mono text-xs leading-relaxed text-secondary-container space-y-1 overflow-y-auto max-h-[400px]">
                  {logs.map((log, i) => (
                    <p key={i} className={
                      log.startsWith('✅') ? 'text-secondary-fixed' :
                      log.startsWith('❌') ? 'text-error' :
                      log.startsWith('⏳') ? 'text-primary-fixed-dim' :
                      log.startsWith('🎉') ? 'text-secondary-container font-bold' :
                      'text-slate-400'
                    }>{log}</p>
                  ))}
                  {trainingAlgo && <p className="text-primary-fixed-dim animate-pulse">⏳ Processing...</p>}
                </div>
              </div>
            </div>

            {/* Results Table */}
            <div className="col-span-12 lg:col-span-7">
              <div className="glass-panel rounded-xl overflow-hidden flex flex-col h-full border border-outline-variant/5">
                <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center">
                  <h3 className="font-headline font-medium text-on-surface">Training Results</h3>
                  <span className="px-2 py-1 rounded bg-surface-container-high text-[10px] text-slate-400 font-headline uppercase tracking-tighter">{totalTrained} completed</span>
                </div>
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-widest text-slate-500 font-headline border-b border-outline-variant/10">
                        <th className="px-6 py-4 font-medium">Model</th>
                        <th className="px-6 py-4 font-medium">Type</th>
                        <th className="px-6 py-4 font-medium">Accuracy</th>
                        <th className="px-6 py-4 font-medium">F1</th>
                        <th className="px-6 py-4 font-medium">Time</th>
                        <th className="px-6 py-4 font-medium">File</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {results.length === 0 ? (
                        <tr><td colSpan={6} className="px-6 py-16 text-center text-slate-500">No models trained yet. Click &quot;Train All 7 Models&quot; to begin.</td></tr>
                      ) : results.map((r, i) => (
                        <tr key={i} className="border-b border-outline-variant/5 hover:bg-surface-container/30 transition-colors">
                          <td className="px-6 py-4 font-medium text-white">{r.model_name}</td>
                          <td className="px-6 py-4">
                            <span className={`text-[10px] px-2 py-0.5 rounded border uppercase ${r.model_type === 'quantum' ? 'border-primary/20 text-primary bg-primary/5' : 'border-slate-700 text-slate-400'}`}>
                              {r.model_type}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-headline font-bold">{r.metrics.accuracy ?? r.metrics.r2_score ?? '—'}</td>
                          <td className="px-6 py-4 font-headline">{r.metrics.f1_score ?? '—'}</td>
                          <td className="px-6 py-4 text-slate-400">{r.training_time}s</td>
                          <td className="px-6 py-4 text-[10px] text-slate-500 font-mono">{r.model_file}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
