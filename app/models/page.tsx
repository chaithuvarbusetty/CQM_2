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
  n_train_samples: number;
  n_features: number;
  file_size_kb: number;
  error?: string;
}

export default function ModelsManager() {
  const [models, setModels] = useState<ModelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchModels = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/models');
      const data = await res.json();
      setModels(data.models || []);
    } catch { }
    setLoading(false);
  };

  useEffect(() => { fetchModels(); }, []);

  const deleteModel = async (filename: string) => {
    if (!confirm(`Delete model "${filename}"?`)) return;
    try {
      await fetch(`/api/delete-model/${filename}`, { method: 'DELETE' });
      fetchModels();
      if (selectedModel?.filename === filename) setSelectedModel(null);
    } catch { }
  };

  const viewDetail = async (filename: string) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/model-info/${filename}`);
      const data = await res.json();
      setSelectedModel(data);
    } catch { }
    setDetailLoading(false);
  };

  const classicalModels = models.filter(m => m.model_type === 'classical');
  const quantumModels = models.filter(m => m.model_type === 'quantum');
  const fraudModels = models.filter(m => m.model_type === 'fraud_detection');

  return (
    <div className="flex w-full min-h-screen bg-surface-container-lowest">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-4xl font-headline font-bold tracking-tighter text-on-surface">Models Inventory</h2>
              <p className="text-on-surface-variant mt-2 font-light">Manage all trained classical, quantum, and fraud detection models.</p>
            </div>
            <div className="flex gap-4 items-center">
              <button onClick={fetchModels} className="px-4 py-2 bg-surface-container border border-outline-variant/20 text-on-surface-variant rounded-lg text-sm hover:bg-surface-container-high transition-colors flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">refresh</span> Refresh
              </button>
              <div className="bg-surface-container-high px-4 py-2 rounded-lg text-sm font-headline">
                <span className="text-slate-400">Total:</span> <span className="text-on-surface font-bold">{models.length}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6">
            {/* Model List */}
            <div className="col-span-12 lg:col-span-7">
              {loading ? (
                <div className="glass-panel rounded-xl p-16 text-center">
                  <span className="material-symbols-outlined text-4xl text-primary animate-spin">refresh</span>
                  <p className="text-slate-400 mt-4">Loading models...</p>
                </div>
              ) : models.length === 0 ? (
                <div className="glass-panel rounded-xl p-16 text-center">
                  <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">inventory_2</span>
                  <p className="text-slate-400 font-headline">No models found</p>
                  <p className="text-xs text-slate-500 mt-2">Train some models first from the Training Studio.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {[
                    { title: 'Classical Models', items: classicalModels, color: 'text-slate-400', border: 'border-slate-700' },
                    { title: 'Quantum Models', items: quantumModels, color: 'text-primary', border: 'border-primary/20' },
                    { title: 'Fraud Detection', items: fraudModels, color: 'text-error', border: 'border-error/20' },
                  ].filter(g => g.items.length > 0).map(group => (
                    <div key={group.title}>
                      <h3 className="text-xs font-headline uppercase tracking-widest text-slate-500 mb-3">{group.title} ({group.items.length})</h3>
                      <div className="space-y-2">
                        {group.items.map(m => (
                          <div key={m.filename}
                            className={`glass-panel rounded-xl p-4 flex items-center justify-between hover:bg-surface-container/40 transition-colors cursor-pointer ${selectedModel?.filename === m.filename ? 'ring-1 ring-primary/30' : ''}`}
                            onClick={() => viewDetail(m.filename)}>
                            <div className="flex items-center gap-4 min-w-0">
                              <div className={`w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center shrink-0`}>
                                <span className={`material-symbols-outlined ${group.color}`}>
                                  {m.model_type === 'quantum' ? 'memory' : m.model_type === 'fraud_detection' ? 'shield' : 'precision_manufacturing'}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-white truncate">{m.model_name}</p>
                                <p className="text-[10px] text-slate-500 font-mono truncate">{m.filename}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4 shrink-0">
                              <span className={`text-[10px] px-2 py-0.5 rounded border uppercase ${group.border} ${group.color}`}>{m.model_type}</span>
                              <span className="text-xs text-slate-400">{m.file_size_kb} KB</span>
                              <button onClick={(e) => { e.stopPropagation(); deleteModel(m.filename); }}
                                className="text-slate-500 hover:text-error transition-colors">
                                <span className="material-symbols-outlined text-sm">delete</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Detail Panel */}
            <div className="col-span-12 lg:col-span-5">
              <div className="glass-panel rounded-xl overflow-hidden sticky top-8">
                {detailLoading ? (
                  <div className="p-16 text-center"><span className="material-symbols-outlined text-4xl animate-spin text-primary">refresh</span></div>
                ) : !selectedModel ? (
                  <div className="p-16 text-center">
                    <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">info</span>
                    <p className="text-slate-400 font-headline">Select a model</p>
                    <p className="text-xs text-slate-500 mt-2">Click any model to view details</p>
                  </div>
                ) : (
                  <div>
                    <div className="p-6 border-b border-outline-variant/10">
                      <h3 className="text-lg font-headline font-bold text-on-surface">{selectedModel.model_name}</h3>
                      <p className="text-xs text-slate-500 font-mono mt-1">{selectedModel.filename}</p>
                    </div>
                    <div className="p-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { label: 'Type', value: selectedModel.model_type },
                          { label: 'Algorithm', value: selectedModel.algorithm },
                          { label: 'Task', value: selectedModel.task_type },
                          { label: 'Features', value: selectedModel.n_features },
                          { label: 'Train Samples', value: selectedModel.n_train_samples },
                          { label: 'Train Time', value: `${selectedModel.training_time}s` },
                        ].map(item => (
                          <div key={item.label} className="bg-surface-container-lowest rounded-lg p-3">
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-headline">{item.label}</p>
                            <p className="text-sm font-medium text-on-surface mt-1">{String(item.value)}</p>
                          </div>
                        ))}
                      </div>
                      {selectedModel.metrics && typeof selectedModel.metrics === 'object' && (
                        <div>
                          <h4 className="text-xs font-headline text-slate-400 uppercase tracking-widest mb-3">Metrics</h4>
                          <div className="space-y-2">
                            {Object.entries(selectedModel.metrics).filter(([k]) => k !== 'confusion_matrix' && k !== 'source').map(([k, v]) => (
                              <div key={k} className="flex justify-between items-center">
                                <span className="text-xs text-slate-400">{k.replace(/_/g, ' ')}</span>
                                <span className="font-mono text-sm font-bold text-on-surface">{typeof v === 'number' ? v.toFixed(4) : String(v)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {selectedModel.feature_importance && selectedModel.feature_importance.length > 0 && (
                        <div>
                          <h4 className="text-xs font-headline text-slate-400 uppercase tracking-widest mb-3">Top Features</h4>
                          <div className="space-y-2">
                            {selectedModel.feature_importance.slice(0, 8).map((fi: any, i: number) => (
                              <div key={i} className="flex items-center gap-3">
                                <span className="text-xs text-slate-400 w-24 truncate">{fi.feature}</span>
                                <div className="flex-1 bg-surface-container-high rounded-full h-1.5">
                                  <div className="bg-primary h-1.5 rounded-full" style={{ width: `${Math.min(fi.importance * 100 * 5, 100)}%` }}></div>
                                </div>
                                <span className="text-[10px] font-mono text-slate-400">{fi.importance.toFixed(4)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
