import React, { useState } from 'react';
import { Asset } from 'stellar-sdk';
import { findOptimalPath, validatePathSlippage } from '../utils/stellarPath';

export default function Home() {
  const [sourceAmount, setSourceAmount] = useState('100');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleFindPath = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      // Example: USDC to EUR path
      const sourceAsset = new Asset('USDC', 'GBNBGQ5DQVMVFZNQV3LLYF6WMXQVVZQIDV7DSCPLLWQV4CH23HQ342V');
      const destAsset = new Asset('EUR', 'GCZST3XVCDTUJ76ZAV2HA72KYBN4IAKSBBI7U7AOMAMEUSIOHBNJTULM');

      const path = await findOptimalPath(sourceAsset, destAsset, sourceAmount);

      setResult({
        sourceAmount: path.sourceAmount,
        destinationAmount: path.destinationAmount,
        pathLength: path.path.length,
        isValid: validatePathSlippage(path.path, path.destinationAmount, path.destinationAmount),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>PathWire - Path Finder</h1>
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          value={sourceAmount}
          onChange={(e) => setSourceAmount(e.target.value)}
          placeholder="Enter amount"
          disabled={loading}
        />
        <button onClick={handleFindPath} disabled={loading} style={{ marginLeft: '10px' }}>
          {loading ? 'Finding...' : 'Find Optimal Path'}
        </button>
      </div>

      {error && <div style={{ color: 'red', marginBottom: '10px' }}>Error: {error}</div>}

      {result && (
        <div style={{ backgroundColor: '#f0f0f0', padding: '10px', borderRadius: '4px' }}>
          <p>Source Amount: {result.sourceAmount}</p>
          <p>Destination Amount: {result.destinationAmount}</p>
          <p>Path Length: {result.pathLength} intermediary steps</p>
          <p>Slippage Valid: {result.isValid ? '✓' : '✗'}</p>
        </div>
      )}
    </div>
  );
}
