import { Horizon, Asset } from 'stellar-sdk';

interface StrictSendPath {
  source_asset_type: string;
  source_asset_code?: string;
  source_asset_issuer?: string;
  source_amount: string;
  destination_asset_type: string;
  destination_asset_code?: string;
  destination_asset_issuer?: string;
  destination_amount: string;
  path: Array<{
    asset_type: string;
    asset_code?: string;
    asset_issuer?: string;
  }>;
}

interface PathfindingResult {
  path: Asset[];
  destinationAmount: string;
  sourceAmount: string;
}

// Simple cache for path queries (expires after 1 minute)
const pathCache = new Map<string, { result: PathfindingResult; timestamp: number }>();
const CACHE_TTL = 60000; // 1 minute

function getCacheKey(sourceAsset: Asset, destAsset: Asset, amount: string): string {
  return `${sourceAsset.code}:${sourceAsset.issuer}:${destAsset.code}:${destAsset.issuer}:${amount}`;
}

function getCachedPath(key: string): PathfindingResult | null {
  const cached = pathCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.result;
  }
  if (cached) {
    pathCache.delete(key);
  }
  return null;
}

/**
 * Find the optimal payment path from source to destination asset using Stellar's pathfinding API
 * Returns the path that yields the highest destination amount with integrated caching
 *
 * @param sourceAsset - Source asset (e.g., "native" or "USD:issuer_address")
 * @param destAsset - Destination asset (e.g., "EUR:issuer_address")
 * @param amount - Amount of source asset to spend
 * @returns Promise resolving to optimal path with destination amount
 */
export async function findOptimalPath(
  sourceAsset: Asset,
  destAsset: Asset,
  amount: string
): Promise<PathfindingResult> {
  const cacheKey = getCacheKey(sourceAsset, destAsset, amount);
  const cached = getCachedPath(cacheKey);
  if (cached) {
    return cached;
  }

  const horizonClient = new Horizon.Server('https://horizon.stellar.org');

  try {
    const pathResponse = await (horizonClient as any).paths(sourceAsset, destAsset)
      .sourceAmount(amount)
      .limit(1)
      .call();

    if (!pathResponse.records || pathResponse.records.length === 0) {
      throw new Error('No payment paths found for this pair');
    }

    const bestPath = pathResponse.records[0] as StrictSendPath;

    // Convert path format to Asset array
    const assetPath: Asset[] = bestPath.path.map((asset) => {
      if (asset.asset_type === 'native') {
        return Asset.native();
      }
      return new Asset(
        asset.asset_code || '',
        asset.asset_issuer || ''
      );
    });

    const result: PathfindingResult = {
      path: assetPath,
      destinationAmount: bestPath.destination_amount,
      sourceAmount: bestPath.source_amount,
    };

    // Cache the result
    pathCache.set(cacheKey, { result, timestamp: Date.now() });

    return result;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Pathfinding failed: ${error.message}`);
    }
    throw new Error('Pathfinding failed: Unknown error');
  }
}

/**
 * Validate a payment path meets expected output requirements with slippage tolerance
 *
 * @param _path - The payment path to validate (reserved for future use)
 * @param minAcceptable - Minimum acceptable destination amount
 * @param actualOutput - Actual output amount received
 * @returns boolean indicating if path meets slippage protection threshold
 */
export function validatePathSlippage(
  _path: Asset[],
  minAcceptable: string,
  actualOutput: string
): boolean {
  const min = parseFloat(minAcceptable);
  const actual = parseFloat(actualOutput);

  if (isNaN(min) || isNaN(actual)) {
    return false;
  }

  return actual >= min;
}
