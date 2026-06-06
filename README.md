# PathWire

A proprietary global payment routing protocol on the Stellar network that automatically finds the cheapest and fastest paths for cross-border transactions.

## Technical Architecture

RoutePay consists of three core components:

1. **Soroban Smart Contract** (`/contract`) - Rust-based contract executing atomic path payments with slippage protection
2. **Pathfinding Engine** (`/frontend/src/utils/stellarPath.ts`) - TypeScript utility querying Stellar Horizon API for optimal routes
3. **Web Interface** (`/frontend`) - Next.js frontend for interaction and monitoring

### Core Features

- **Automated Pathfinding**: Queries Stellar's Horizon API to discover available payment paths and selects the route yielding the highest destination amount
- **Atomic Slippage Protection**: On-chain assertions ensure transactions revert atomically if the final output falls below the specified minimum threshold
- **Multi-hop Execution**: Supports arbitrary-length payment paths through intermediate assets and liquidity pools
- **Cross-border Settlement**: Native support for any Stellar-issued assets and currency pairs

## Installation & Setup

### Prerequisites

- Rust 1.70+ (for contract compilation)
- Node.js 18+ (for frontend)
- Cargo (Rust package manager)

### Contract Setup

```bash
# Install Rust and Soroban CLI
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
cargo install soroban-cli --locked

# Navigate to contract directory
cd contract

# Build the contract
cargo build --release --target wasm32-unknown-unknown

# Run contract tests
cargo test
```

### Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend will be available at `http://localhost:3000`.

### Running Tests

**Contract Tests:**
```bash
cd contract
cargo test -- --nocapture
```

**Frontend Development:**
```bash
cd frontend
npm run dev
```

To build for production:
```bash
npm run build
npm start
```

## Deployment

### Contract Deployment

Deploy to Stellar testnet using Soroban CLI:
```bash
soroban contract deploy \
  --source-account <PUBLIC_KEY> \
  --wasm contract/target/wasm32-unknown-unknown/release/routepay_contract.wasm \
  --network testnet
```

### Frontend Deployment

Build and deploy the Next.js frontend to any Node.js hosting platform (Vercel, Netlify, etc.):
```bash
npm run build
npm start
```

## Protocol Flow

1. **Initiate Request**: User specifies source asset, destination asset, amount, and minimum output
2. **Pathfinding**: Frontend queries Horizon API for available swap paths
3. **Path Selection**: Optimal path selected based on maximum destination amount
4. **Execution**: Smart contract executes multi-hop swaps along the selected path
5. **Slippage Assertion**: Contract verifies final output meets minimum requirement
6. **Settlement**: Destination tokens transferred atomically to recipient

## Security

- Atomic transaction execution with automatic rollback on slippage violations
- On-chain authorization checks for all asset transfers
- Contract invocation via Soroban's trusted execution environment
- All token transfers validated before settlement
