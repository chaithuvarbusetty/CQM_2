'use client';
import { useState } from 'react';
import Sidebar from '../components/Sidebar';

export default function FraudLab() {
  const [algorithm, setAlgorithm] = useState('random_forest');
  const [csvPath, setCsvPath] = useState('data/fraud_demo.csv');
  const [targetColumn, setTargetColumn] = useState('Class');
  const [cvFolds, setCvFolds] = useState(5);
  const [runComparison, setRunComparison] = useState(true);
  const [autoSelectBest, setAutoSelectBest] = useState(false);
  const [training, setTraining] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>(['[FRAUD LAB] Ready. Configure options and click Train.']);

  // Prediction state
  const [predictModel, setPredictModel] = useState('');
  const [predictInput, setPredictInput] = useState('');
  const [predictResult, setPredictResult] = useState<any>(null);
  const [predicting, setPredicting] = useState(false);

  const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

  const trainFraudModel = async () => {
    setTraining(true);
    setResult(null);
    addLog(`⏳ Training fraud model with ${algorithm}...`);
    addLog(`   Dataset: ${csvPath} | Target: ${targetColumn} | CV: ${cvFolds} folds`);

    try {
      const res = await fetch('/api/train-fraud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csv_path: csvPath,
          algorithm,
          target_column: targetColumn,
          cv_folds: cvFolds,
          run_comparison: runComparison,
          auto_select_best: autoSelectBest,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setResult(data);
        setPredictModel(data.model_file);
        addLog(`✅ ${data.model_name} trained in ${data.training_time}s`);
        addLog(`   ROC-AUC: ${data.metrics.roc_auc} | PR-AUC: ${data.metrics.pr_auc} | F1: ${data.metrics.f1_score}`);
        if (data.comparison_report) {
          addLog(`📊 Comparison: Best = ${data.comparison_report.best_model_name}`);
        }
      } else {
        addLog(`❌ Error: ${data.error}`);
      }
    } catch (e: any) {
      addLog(`❌ API Error: ${e.message}`);
    }
    setTraining(false);
  };

  const predictFraud = async () => {
    if (!predictModel) return;
    setPredicting(true);
    setPredictResult(null);
    try {
      let body: any = { model_file: predictModel };
      if (predictInput.trim()) {
        // Parse as JSON records
        try {
          const parsed = JSON.parse(predictInput);
          body.records = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          const vals = predictInput.split(',').map(v => parseFloat(v.trim()));
          body.input_data = [vals];
        }
      } else {
        // Generate random features matching the model
        const nFeatures = result?.n_features || 30;
        body.input_data = [Array.from({ length: nFeatures }, () => Math.random() * 4 - 2)];
      }

      const res = await fetch('/api/predict-fraud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setPredictResult(data);
        addLog(`🔍 Prediction: ${data.predictions[0] === 1 ? '🚨 FRAUD' : '✅ LEGITIMATE'} (prob: ${(data.probabilities[0] * 100).toFixed(2)}%)`);
      } else {
        addLog(`❌ Predict error: ${data.error}`);
      }
    } catch (e: any) {
      addLog(`❌ ${e.message}`);
    }
    setPredicting(false);
  };

  const cm = result?.metrics?.confusion_matrix;

  return (
    <div className="flex w-full min-h-screen bg-surface-container-lowest">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div>
            <h2 className="text-4xl font-headline font-bold tracking-tighter text-on-surface">Fraud Detection Lab</h2>
            <p className="text-on-surface-variant mt-2 font-light">Train production-grade fraud models from CSV datasets with CV comparison and threshold tuning.</p>
          </div>

          <div className="grid grid-cols-12 gap-6">
            {/* Training Config */}
            <div className="col-span-12 lg:col-span-5 space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-lg font-headline font-medium text-primary-fixed-dim mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined">shield</span> Training Configuration
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 font-headline uppercase tracking-widest">CSV Dataset Path</label>
                    <input value={csvPath} onChange={e => setCsvPath(e.target.value)}
                      className="w-full bg-surface-container border border-outline-variant/30 text-on-surface rounded-lg p-2.5 font-mono text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1 font-headline uppercase tracking-widest">Algorithm</label>
                      <select value={algorithm} onChange={e => setAlgorithm(e.target.value)}
                        className="w-full bg-surface-container border border-outline-variant/30 text-on-surface rounded-lg p-2.5 text-sm">
                        <option value="random_forest">Random Forest</option>
                        <option value="logistic_regression">Logistic Regression</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1 font-headline uppercase tracking-widest">Target Column</label>
                      <input value={targetColumn} onChange={e => setTargetColumn(e.target.value)}
                        className="w-full bg-surface-container border border-outline-variant/30 text-on-surface rounded-lg p-2.5 font-mono text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 font-headline uppercase tracking-widest">CV Folds</label>
                    <input type="number" value={cvFolds} onChange={e => setCvFolds(+e.target.value)} min={2} max={10}
                      className="w-full bg-surface-container border border-outline-variant/30 text-on-surface rounded-lg p-2.5 font-mono text-sm" />
                  </div>
                  <div className="flex gap-6">
                    <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
                      <input type="checkbox" checked={runComparison} onChange={e => setRunComparison(e.target.checked)}
                        className="rounded bg-surface-container border-outline-variant" /> Run Comparison
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
                      <input type="checkbox" checked={autoSelectBest} onChange={e => setAutoSelectBest(e.target.checked)}
                        className="rounded bg-surface-container border-outline-variant" /> Auto-Select Best
                    </label>
                  </div>
                  <button onClick={trainFraudModel} disabled={training}
                    className="w-full py-4 bg-gradient-to-r from-error/80 to-error text-white font-headline font-bold rounded-xl text-lg shadow-[0_0_30px_rgba(255,77,77,0.15)] hover:shadow-[0_0_40px_rgba(255,77,77,0.3)] transition-all disabled:opacity-50">
                    {training ? 'Training Fraud Model...' : 'Train Fraud Detection Model'}
                  </button>
                </div>
              </div>

              {/* Quick Predict */}
              {result && (
                <div className="glass-panel rounded-xl p-6">
                  <h3 className="text-lg font-headline font-medium text-primary-fixed-dim mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined">search</span> Quick Fraud Predict
                  </h3>
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400">Model: <span className="text-on-surface font-mono">{predictModel}</span></p>
                    <textarea value={predictInput} onChange={e => setPredictInput(e.target.value)}
                      placeholder='Leave empty for random input, or paste JSON like {"V1":0.1,"Amount":120}'
                      className="w-full bg-surface-container border border-outline-variant/30 text-on-surface rounded-lg p-3 font-mono text-xs h-20 resize-none" />
                    <button onClick={predictFraud} disabled={predicting}
                      className="w-full py-3 bg-primary-container/20 border border-primary-container/30 text-primary-container font-headline font-bold rounded-xl transition-all disabled:opacity-50">
                      {predicting ? 'Predicting...' : 'Run Fraud Prediction'}
                    </button>
                    {predictResult && (
                      <div className={`rounded-xl p-4 text-center ${predictResult.predictions[0] === 1 ? 'bg-error-container/20 border border-error/30' : 'bg-secondary-fixed/10 border border-secondary-fixed/30'}`}>
                        <span className={`text-2xl font-black font-headline ${predictResult.predictions[0] === 1 ? 'text-error' : 'text-secondary-fixed'}`}>
                          {predictResult.predictions[0] === 1 ? '🚨 FRAUD' : '✅ LEGITIMATE'}
                        </span>
                        <p className="text-xs text-slate-400 mt-2">Probability: {(predictResult.probabilities[0] * 100).toFixed(2)}% | Threshold: {predictResult.threshold}</p>
                        {predictResult.top_risk_contributors?.[0] && (
                          <div className="mt-3 text-left">
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">Top Risk Contributors:</p>
                            {predictResult.top_risk_contributors[0].slice(0, 3).map((c: any, i: number) => (
                              <p key={i} className="text-xs text-slate-400">{c.feature}: <span className="font-mono text-on-surface">{c.contribution.toFixed(4)}</span></p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Logs */}
              <div className="bg-surface-container-lowest border border-outline-variant/10 rounded-xl overflow-hidden">
                <div className="px-4 py-2 bg-surface-container flex items-center justify-between border-b border-outline-variant/10">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/50"></div>
                  </div>
                  <span className="text-[10px] font-headline text-slate-500 uppercase tracking-widest">Fraud_Logs</span>
                </div>
                <div className="p-4 font-mono text-xs leading-relaxed space-y-1 overflow-y-auto max-h-[250px]">
                  {logs.map((log, i) => (
                    <p key={i} className={
                      log.startsWith('✅') ? 'text-secondary-fixed' :
                      log.startsWith('❌') ? 'text-error' :
                      log.startsWith('⏳') ? 'text-primary-fixed-dim' :
                      log.startsWith('📊') ? 'text-secondary-container' :
                      log.startsWith('🔍') ? 'text-primary' :
                      log.startsWith('🚨') ? 'text-error' :
                      'text-slate-400'
                    }>{log}</p>
                  ))}
                </div>
              </div>
            </div>

            {/* Results Panel */}
            <div className="col-span-12 lg:col-span-7 space-y-6">
              {!result ? (
                <div className="glass-panel rounded-xl p-16 text-center">
                  <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">shield</span>
                  <p className="text-slate-400 font-headline text-lg">Train a Fraud Model to See Results</p>
                  <p className="text-sm text-slate-500 mt-2">Configure the pipeline on the left and click Train.</p>
                </div>
              ) : (
                <>
                  {/* Metrics */}
                  <div className="glass-panel rounded-xl p-6">
                    <h3 className="text-lg font-headline font-medium text-on-surface mb-4">Performance Metrics</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { label: 'ROC-AUC', value: result.metrics.roc_auc, color: 'text-primary' },
                        { label: 'PR-AUC', value: result.metrics.pr_auc, color: 'text-secondary-container' },
                        { label: 'Recall', value: result.metrics.recall, color: 'text-secondary-fixed' },
                        { label: 'Precision', value: result.metrics.precision, color: 'text-primary-fixed-dim' },
                        { label: 'F1 Score', value: result.metrics.f1_score, color: 'text-secondary-container' },
                        { label: 'Accuracy', value: result.metrics.accuracy, color: 'text-on-surface' },
                        { label: 'Threshold', value: result.metrics.threshold, color: 'text-outline' },
                        { label: 'Train Time', value: `${result.training_time}s`, color: 'text-slate-400' },
                      ].map(m => (
                        <div key={m.label} className="bg-surface-container-lowest rounded-xl p-4 text-center">
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-headline mb-2">{m.label}</p>
                          <p className={`text-2xl font-headline font-bold ${m.color}`}>{typeof m.value === 'number' ? m.value.toFixed(4) : m.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Confusion Matrix */}
                  {cm && (
                    <div className="glass-panel rounded-xl p-6">
                      <h3 className="text-lg font-headline font-medium text-on-surface mb-4">Confusion Matrix</h3>
                      <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                        <div className="bg-secondary-fixed/10 rounded-xl p-4 text-center border border-secondary-fixed/20">
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">True Neg</p>
                          <p className="text-2xl font-headline font-bold text-secondary-fixed">{cm.tn}</p>
                        </div>
                        <div className="bg-error/10 rounded-xl p-4 text-center border border-error/20">
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">False Pos</p>
                          <p className="text-2xl font-headline font-bold text-error">{cm.fp}</p>
                        </div>
                        <div className="bg-error/10 rounded-xl p-4 text-center border border-error/20">
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">False Neg</p>
                          <p className="text-2xl font-headline font-bold text-error">{cm.fn}</p>
                        </div>
                        <div className="bg-secondary-fixed/10 rounded-xl p-4 text-center border border-secondary-fixed/20">
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">True Pos</p>
                          <p className="text-2xl font-headline font-bold text-secondary-fixed">{cm.tp}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Feature Importance */}
                  {result.feature_importance && result.feature_importance.length > 0 && (
                    <div className="glass-panel rounded-xl p-6">
                      <h3 className="text-lg font-headline font-medium text-on-surface mb-4">Feature Importance</h3>
                      <div className="space-y-3">
                        {result.feature_importance.slice(0, 12).map((fi: any, i: number) => {
                          const maxImp = result.feature_importance[0].importance;
                          const pct = (fi.importance / maxImp) * 100;
                          return (
                            <div key={i} className="flex items-center gap-3">
                              <span className="text-xs text-slate-400 w-20 truncate font-mono">{fi.feature}</span>
                              <div className="flex-1 bg-surface-container-high rounded-full h-2">
                                <div className="bg-gradient-to-r from-primary to-primary-container h-2 rounded-full transition-all"
                                  style={{ width: `${pct}%` }}></div>
                              </div>
                              <span className="text-[10px] font-mono text-slate-400 w-16 text-right">{fi.importance.toFixed(4)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Comparison Report */}
                  {result.comparison_report && (
                    <div className="glass-panel rounded-xl p-6">
                      <h3 className="text-lg font-headline font-medium text-on-surface mb-4">Model Comparison (CV)</h3>
                      <p className="text-xs text-slate-400 mb-4">Best algorithm by PR-AUC: <span className="text-secondary-container font-bold">{result.comparison_report.best_model_name}</span></p>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="text-[10px] uppercase tracking-widest text-slate-500 font-headline border-b border-outline-variant/10">
                              <th className="px-4 py-2">Algorithm</th>
                              <th className="px-4 py-2">PR-AUC</th>
                              <th className="px-4 py-2">ROC-AUC</th>
                              <th className="px-4 py-2">F1</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.comparison_report.rows.map((row: any, i: number) => (
                              <tr key={i} className={`border-b border-outline-variant/5 ${row.algorithm === result.comparison_report.best_algorithm ? 'bg-primary/5' : ''}`}>
                                <td className="px-4 py-3 font-medium text-white">{row.model_name}</td>
                                <td className="px-4 py-3 font-mono">{row.summary.pr_auc_mean?.toFixed(4) ?? '—'}</td>
                                <td className="px-4 py-3 font-mono">{row.summary.roc_auc_mean?.toFixed(4) ?? '—'}</td>
                                <td className="px-4 py-3 font-mono">{row.summary.f1_score_mean?.toFixed(4) ?? '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
