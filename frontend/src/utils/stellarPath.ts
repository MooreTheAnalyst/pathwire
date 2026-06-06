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

/**
 * Find the optimal payment path from source to destination asset using Stellar's pathfinding API
 * Returns the path that yields the highest destination amount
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
  const horizonClient = new Horizon.Server('https://horizon.stellar.org');

  try {
    const pathResponse = await horizonClient.paths(sourceAsset, destAsset)
      .sourceAmount(amount)
      .limit(1)
      .call();

    if (!pathResponse.records || pathResponse.records.length === 0) {
      throw new Error('No payment paths found');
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

    return {
      path: assetPath,
      destinationAmount: bestPath.destination_amount,
      sourceAmount: bestPath.source_amount,
    };
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Pathfinding failed: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Validate a payment path meets expected output requirements
 *
 * @param path - The payment path to validate
 * @param expectedMinimumOutput - Minimum acceptable destination amount
 * @param actualOutput - Actual output amount received
 * @returns boolean indicating if path meets slippage protection threshold
 */
export function validatePathSlippage(
  path: Asset[],
  expectedMinimumOutput: string,
  actualOutput: string
): boolean {
  const expectedMin = parseFloat(expectedMinimumOutput);
  const actual = parseFloat(actualOutput);

  return actual >= expectedMin;
}
