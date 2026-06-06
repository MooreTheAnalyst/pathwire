import React, { useState } from 'react';
import { Asset } from 'stellar-sdk';
import { findOptimalPath, validatePathSlippage } from '../utils/stellarPath';

const PRESET_PAIRS = [
  { source: 'USDC', sourceIssuer: 'GBNBGQ5DQVMVFZNQV3LLYF6WMXQVVZQIDV7DSCPLLWQV4CH23HQ342V', dest: 'EUR', destIssuer: 'GCZST3XVCDTUJ76ZAV2HA72KYBN4IAKSBBI7U7AOMAMEUSIOHBNJTULM' },
  { source: 'USDC', sourceIssuer: 'GBNBGQ5DQVMVFZNQV3LLYF6WMXQVVZQIDV7DSCPLLWQV4CH23HQ342V', dest: 'JPY', destIssuer: 'GBBD47UZM2HN4FB2BYFLWXS3HF5LJJ5VY4YKOENA5YHNOXMBQTSWOLE6' },
  { source: 'USDC', sourceIssuer: 'GBNBGQ5DQVMVFZNQV3LLYF6WMXQVVZQIDV7DSCPLLWQV4CH23HQ342V', dest: 'GBP', destIssuer: 'GBUQWP3BOUZX34ULNQG23RQ6F4YUSXHTGSNHQWQCTC7G6VIDZMxy' },
];

export default function Home() {
  const [sourceAmount, setSourceAmount] = useState('100');
  const [slippageTolerance, setSlippageTolerance] = useState('0.5');
  const [selectedPair, setSelectedPair] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<any[]>([]);

  const pair = PRESET_PAIRS[selectedPair];

  const handleFindPath = async () => {
    if (!sourceAmount || parseFloat(sourceAmount) <= 0) {
      setError('Enter a valid amount');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const sourceAsset = new Asset(pair.source, pair.sourceIssuer);
      const destAsset = new Asset(pair.dest, pair.destIssuer);

      const path = await findOptimalPath(sourceAsset, destAsset, sourceAmount);
      const destAmount = parseFloat(path.destinationAmount);
      const minAcceptable = destAmount * (1 - parseFloat(slippageTolerance) / 100);
      const isValid = validatePathSlippage(path.path, minAcceptable.toString(), path.destinationAmount);

      const newResult = {
        sourceAmount: path.sourceAmount,
        destinationAmount: path.destinationAmount,
        minAcceptable: minAcceptable.toFixed(6),
        pathLength: path.path.length,
        isValid,
        pair: `${pair.source} → ${pair.dest}`,
        timestamp: new Date().toLocaleTimeString(),
      };

      setResult(newResult);
      setHistory([newResult, ...history.slice(0, 4)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pathfinding failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1>PathWire</h1>
        <p style={styles.subtitle}>Optimal cross-border routing on Stellar</p>
      </header>

      <main style={styles.main}>
        <div style={styles.card}>
          <h2>Find Optimal Path</h2>
          
          <div style={styles.field}>
            <label>Asset Pair</label>
            <select 
              value={selectedPair} 
              onChange={(e) => setSelectedPair(parseInt(e.target.value))}
              disabled={loading}
              style={styles.select}
            >
              {PRESET_PAIRS.map((p, i) => (
                <option key={i} value={i}>{p.source} → {p.dest}</option>
              ))}
            </select>
          </div>

          <div style={styles.field}>
            <label>Amount ({pair.source})</label>
            <input
              type="number"
              value={sourceAmount}
              onChange={(e) => setSourceAmount(e.target.value)}
              placeholder="0"
              disabled={loading}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label>Slippage Tolerance (%)</label>
            <input
              type="number"
              value={slippageTolerance}
              onChange={(e) => setSlippageTolerance(e.target.value)}
              placeholder="0.5"
              disabled={loading}
              step="0.1"
              min="0"
              max="10"
              style={styles.input}
            />
          </div>

          <button onClick={handleFindPath} disabled={loading} style={styles.button}>
            {loading ? '⟳ Finding...' : '→ Find Path'}
          </button>

          {error && <div style={styles.error}>{error}</div>}

          {result && (
            <div style={styles.result}>
              <h3>Route Found</h3>
              <div style={styles.resultRow}>
                <span>Pair:</span>
                <strong>{result.pair}</strong>
              </div>
              <div style={styles.resultRow}>
                <span>Source:</span>
                <strong>{result.sourceAmount} {pair.source}</strong>
              </div>
              <div style={styles.resultRow}>
                <span>Destination:</span>
                <strong>{result.destinationAmount} {pair.dest}</strong>
              </div>
              <div style={styles.resultRow}>
                <span>Min Acceptable:</span>
                <strong>{result.minAcceptable} {pair.dest}</strong>
              </div>
              <div style={styles.resultRow}>
                <span>Intermediary Hops:</span>
                <strong>{result.pathLength}</strong>
              </div>
              <div style={styles.resultRow}>
                <span>Slippage Protected:</span>
                <strong style={{ color: result.isValid ? '#2ecc71' : '#e74c3c' }}>
                  {result.isValid ? '✓ Yes' : '✗ No'}
                </strong>
              </div>
            </div>
          )}
        </div>

        {history.length > 0 && (
          <div style={styles.card}>
            <h2>Recent Routes</h2>
            <div style={styles.history}>
              {history.map((item, i) => (
                <div key={i} style={styles.historyItem}>
                  <div style={styles.historyHeader}>
                    <span>{item.pair}</span>
                    <span style={styles.time}>{item.timestamp}</span>
                  </div>
                  <div style={styles.historyContent}>
                    {item.sourceAmount} → {item.destinationAmount} ({item.pathLength} hops)
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#0a0e27',
    color: '#e0e6ed',
    fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
    padding: '20px',
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '40px',
    paddingBottom: '20px',
    borderBottom: '1px solid #1a2332',
  },
  subtitle: {
    margin: '8px 0 0 0',
    color: '#8892b0',
    fontSize: '14px',
  },
  main: {
    maxWidth: '800px',
    margin: '0 auto',
    display: 'grid',
    gap: '20px',
  },
  card: {
    backgroundColor: '#0f1419',
    border: '1px solid #1a2332',
    borderRadius: '8px',
    padding: '24px',
  },
  field: {
    marginBottom: '16px',
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    marginTop: '6px',
    backgroundColor: '#0a0e27',
    border: '1px solid #1a2332',
    borderRadius: '6px',
    color: '#e0e6ed',
    fontSize: '14px',
    cursor: 'pointer',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    marginTop: '6px',
    backgroundColor: '#0a0e27',
    border: '1px solid #1a2332',
    borderRadius: '6px',
    color: '#e0e6ed',
    fontSize: '14px',
    boxSizing: 'border-box' as const,
  },
  button: {
    width: '100%',
    padding: '12px 16px',
    marginTop: '8px',
    backgroundColor: '#00d4ff',
    border: 'none',
    borderRadius: '6px',
    color: '#0a0e27',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  error: {
    marginTop: '12px',
    padding: '10px 12px',
    backgroundColor: '#3d1f1f',
    border: '1px solid #e74c3c',
    borderRadius: '6px',
    color: '#ff9999',
    fontSize: '13px',
  },
  result: {
    marginTop: '16px',
    padding: '16px',
    backgroundColor: '#0a0e27',
    border: '1px solid #1a2332',
    borderRadius: '6px',
  },
  resultRow: {
    display: 'flex' as const,
    justifyContent: 'space-between' as const,
    padding: '8px 0',
    fontSize: '13px',
    borderBottom: '1px solid #1a2332',
  },
  history: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  historyItem: {
    padding: '10px 12px',
    backgroundColor: '#0a0e27',
    border: '1px solid #1a2332',
    borderRadius: '6px',
    fontSize: '12px',
  },
  historyHeader: {
    display: 'flex' as const,
    justifyContent: 'space-between' as const,
    marginBottom: '4px',
    color: '#00d4ff',
  },
  historyContent: {
    color: '#8892b0',
  },
  time: {
    color: '#8892b0',
    fontSize: '11px',
  },
};
