# DEX AMM Project

## Overview

This project implements a simplified Decentralized Exchange (DEX) using the Automated Market Maker (AMM) model, similar to Uniswap V2. The DEX enables permissionless, non-custodial trading between two ERC-20 tokens without relying on order books or centralized intermediaries.

The implementation uses the constant product formula (x * y = k) to determine token prices and facilitate trades. Liquidity providers earn 0.3% fees on every swap, incentivizing them to provide liquidity to the pool.

## Features

- **Initial and subsequent liquidity provision**: First provider sets the price ratio; subsequent providers must match it
- **Liquidity removal with proportional share calculation**: LP token holders can redeem their share plus accumulated fees
- **Token swaps using constant product formula (x * y = k)**: Ensures liquidity is always available at some price
- **0.3% trading fee for liquidity providers**: Fee stays in the pool, increasing k over time
- **LP token minting and burning**: Tracks each provider's proportional ownership of the pool
- **Price discovery mechanism**: Price adjusts automatically based on supply and demand
- **Security features**: ReentrancyGuard protection, input validation, safe math operations

## Architecture

### Contract Structure

The project consists of two main smart contracts:

#### 1. DEX.sol
The core AMM contract that manages:
- Liquidity pools for two ERC-20 tokens
- LP token accounting (integrated within the contract)
- Swap execution with fee deduction
- Reserve tracking and updates
- Event emission for all state changes

Key design decisions:
- **Integrated LP tokens**: Instead of deploying a separate ERC-20 contract, LP tokens are managed via a mapping for simplicity
- **ReentrancyGuard**: Protects against reentrancy attacks during token transfers
- **Proportional liquidity**: Subsequent liquidity additions must maintain the current price ratio
- **Fee-first calculation**: The 0.3% fee is deducted from input amount before applying the constant product formula

#### 2. MockERC20.sol
A simple ERC-20 token for testing purposes:
- Mints 1 million tokens to deployer on construction
- Includes public mint function for testing scenarios
- Uses OpenZeppelin's battle-tested ERC20 implementation

### State Variables

```solidity
address public tokenA;           // Address of first token in pair
address public tokenB;           // Address of second token in pair
uint256 public reserveA;         // Current reserve of token A
uint256 public reserveB;         // Current reserve of token B
uint256 public totalLiquidity;   // Total LP tokens in circulation
mapping(address => uint256) public liquidity;  // LP token balance per address
```

## Mathematical Implementation

### Constant Product Formula

The AMM uses the constant product formula to maintain liquidity:

```
x * y = k
```

Where:
- `x` = reserve of Token A
- `y` = reserve of Token B
- `k` = constant product (should never decrease, only increase due to fees)

**How it works:**

1. Before any trade: `k = reserveA * reserveB`
2. When swapping Token A for Token B:
   - User deposits `amountAIn` into the pool
   - New reserve A: `reserveA' = reserveA + amountAIn`
   - Using the formula: `k = reserveA' * reserveB'`
   - Solve for new reserve B: `reserveB' = k / reserveA'`
   - Amount out: `amountBOut = reserveB - reserveB'`

Due to the 0.3% fee being kept in the pool, k actually increases slightly with each trade, benefiting liquidity providers.

### Fee Calculation

The DEX charges a 0.3% fee on the input amount of every swap:

```solidity
function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) 
    public pure returns (uint256 amountOut) 
{
    uint256 amountInWithFee = amountIn * 997;  // 99.7% of input (0.3% fee)
    uint256 numerator = amountInWithFee * reserveOut;
    uint256 denominator = (reserveIn * 1000) + amountInWithFee;
    amountOut = numerator / denominator;
}
```

**Explanation:**
- Multiply input by 997/1000 = 99.7% (effectively deducting 0.3%)
- The 0.3% stays in the pool reserves
- This increases k, growing the pool value for LP token holders

**Example:**
- Pool: 100 ETH, 200,000 USDC
- Swap: 10 ETH in
- Fee-adjusted input: 10 * 0.997 = 9.97 ETH
- Output calculation uses 9.97 ETH in the formula
- The 0.03 ETH difference remains in the pool

### LP Token Minting

#### Initial Liquidity (First Provider)

```solidity
liquidityMinted = sqrt(amountA * amountB)
```

The geometric mean ensures fair initial valuation regardless of token prices.

**Example:**
- Add 100 Token A + 200 Token B
- LP tokens = √(100 * 200) = √20,000 ≈ 141.42 LP tokens

#### Subsequent Liquidity Addition

```solidity
liquidityMinted = (amountA * totalLiquidity) / reserveA
```

OR

```solidity
liquidityMinted = (amountB * totalLiquidity) / reserveB
```

The implementation uses the minimum of both calculations to maintain proper ratio.

**Example:**
- Current pool: 100 Token A, 200 Token B, 141.42 total LP tokens
- Add 50 Token A + 100 Token B
- LP minted = min(50 * 141.42 / 100, 100 * 141.42 / 200) = 70.71 LP tokens
- Provider receives 50% of new LP tokens (70.71 / 212.13 = 33.3% of total pool)

#### Liquidity Removal

```solidity
amountA = (liquidityBurned * reserveA) / totalLiquidity
amountB = (liquidityBurned * reserveB) / totalLiquidity
```

Users receive their proportional share of the current reserves.

**Example:**
- Pool: 110 Token A, 190 Token B, 141.42 total LP tokens
- Burn 70.71 LP tokens (50% of total)
- Receive: 55 Token A (50% of 110) and 95 Token B (50% of 190)

## Setup Instructions

### Prerequisites

- Docker and Docker Compose installed
- Git
- (Optional) Node.js 18+ for local testing without Docker

### Installation

1. **Clone the repository:**
```bash
git clone <your-repo-url>
cd dex-amm
```

2. **Start Docker environment:**
```bash
docker-compose up -d
```

3. **Install dependencies (inside container):**
```bash
docker-compose exec app npm install
```

4. **Compile contracts:**
```bash
docker-compose exec app npm run compile
```

5. **Run tests:**
```bash
docker-compose exec app npm test
```

6. **Check coverage:**
```bash
docker-compose exec app npm run coverage
```

7. **Stop Docker:**
```bash
docker-compose down
```

### Running Tests Locally (without Docker)

If you have Node.js installed locally:

```bash
npm install
npm run compile
npm test
npm run coverage
```

## Project Structure

```
dex-amm/
├── contracts/
│   ├── DEX.sol              # Main AMM contract
│   └── MockERC20.sol        # Test ERC-20 token
├── test/
│   └── DEX.test.js          # Comprehensive test suite (29 tests)
├── scripts/
│   └── deploy.js            # Deployment script
├── Dockerfile               # Docker container configuration
├── docker-compose.yml       # Docker Compose setup
├── .dockerignore           # Docker ignore file
├── .gitignore              # Git ignore file
├── hardhat.config.js       # Hardhat configuration
├── package.json            # NPM dependencies and scripts
└── README.md               # This file
```

## Test Suite

The project includes 29 comprehensive test cases covering:

### Liquidity Management (8 tests)
- Initial liquidity provision
- LP token minting for first provider
- Subsequent liquidity additions
- Price ratio maintenance
- Partial liquidity removal
- Token amount calculations on removal
- Zero amount validation
- Over-withdrawal prevention

### Token Swaps (8 tests)
- Token A to Token B swaps
- Token B to Token A swaps
- Output amount calculation with fees
- Reserve updates after swaps
- K value increase due to fees
- Zero amount validation
- Large swaps with high price impact
- Multiple consecutive swaps

### Price Calculations (3 tests)
- Initial price correctness
- Price updates after swaps
- Graceful handling of zero reserves

### Fee Distribution (2 tests)
- Fee accumulation for liquidity providers
- Proportional fee distribution based on LP share

### Edge Cases (3 tests)
- Very small liquidity amounts
- Very large liquidity amounts
- Unauthorized access prevention

### Events (3 tests)
- LiquidityAdded event emission
- LiquidityRemoved event emission
- Swap event emission

**Run tests:**
```bash
npm test
```

**Expected output:**
```
  DEX
    Liquidity Management
      ✓ should allow initial liquidity provision
      ✓ should mint correct LP tokens for first provider
      ✓ should allow subsequent liquidity additions
      ... (29 tests total)
    
  29 passing (3s)
```

## Contract Addresses

Contracts are deployed to local Hardhat network for testing. For testnet/mainnet deployments:

1. Update `hardhat.config.js` with network configuration
2. Set up `.env` file with private keys and RPC URLs
3. Run: `npm run deploy --network <network-name>`

**Example testnet deployment:**
```
Token A: 0x...
Token B: 0x...
DEX: 0x...
```

## Known Limitations

1. **Two-token pairs only**: Each DEX instance supports exactly two tokens. For multiple pairs, deploy multiple DEX contracts.

2. **No slippage protection**: Current implementation doesn't include `minAmountOut` parameter. Users should calculate expected output off-chain and verify.

3. **No deadline parameter**: Transactions don't have time-bound execution. Consider adding deadline checks for production.

4. **First provider advantage**: The first liquidity provider sets the initial price. If set incorrectly, arbitrageurs can profit.

5. **Integer division precision**: Solidity truncates division. Very small amounts may result in 0 LP tokens or 0 output.

6. **No emergency pause**: Contract cannot be paused in case of vulnerability discovery. Consider adding Pausable for production.

7. **Gas optimization**: Not optimized for gas efficiency. Storage reads/writes could be reduced.

8. **MEV vulnerability**: Swaps are vulnerable to front-running and sandwich attacks. Consider implementing MEV protection.

## Security Considerations

### Implemented Security Measures

1. **ReentrancyGuard**: All external functions that modify state use `nonReentrant` modifier to prevent reentrancy attacks.

2. **Input Validation**: All functions validate inputs:
   - Amounts must be > 0
   - Sufficient balances checked
   - Sufficient liquidity verified

3. **SafeMath**: Using Solidity 0.8.19 which has built-in overflow/underflow protection.

4. **SafeERC20 pattern**: Using `require` statements to check return values of token transfers.

5. **Checks-Effects-Interactions**: State updates occur before external calls to prevent reentrancy.

6. **Access Control**: Users can only remove their own liquidity (tracked by mapping).

### Recommended Additional Security Measures

1. **Professional Audit**: Get the contract audited by security professionals before mainnet deployment.

2. **Slippage Protection**: Add `minAmountOut` parameters to swap functions.

3. **Deadline Parameter**: Add time-bound execution to prevent stale transactions.

4. **Pausable**: Add emergency pause functionality.

5. **Timelock**: Use a timelock for administrative functions.

6. **Oracle Integration**: Consider using Chainlink oracles for price feeds to prevent manipulation.

7. **Rate Limiting**: Implement rate limits to prevent potential exploits.

8. **Formal Verification**: Consider formal verification for critical functions.

## Mathematical Examples

### Example 1: Initial Liquidity

**Action:** Alice adds 100 ETH + 200,000 USDC

**Calculation:**
- LP tokens = √(100 * 200,000) = √20,000,000 ≈ 4,472.14 LP tokens
- Price: 1 ETH = 2,000 USDC

### Example 2: Swap

**Starting Pool:**
- 100 ETH, 200,000 USDC
- k = 20,000,000

**Action:** Bob swaps 10 ETH for USDC

**Calculation:**
1. Fee-adjusted input: 10 * 0.997 = 9.97 ETH
2. New ETH reserve: 100 + 10 = 110 ETH
3. Using k with fee: (100 * 1000 + 9.97 * 1000) * newUSDC = 20,000,000 * 1000
4. Calculate: newUSDC = 20,000,000,000 / 109,970 ≈ 181,851.02
5. USDC out: 200,000 - 181,851.02 = 18,148.98 USDC

**New Pool:**
- 110 ETH, 181,851.02 USDC
- New k = 20,003,612.2 (increased due to fee!)
- New price: 1 ETH = 1,653.19 USDC (price decreased due to ETH influx)

### Example 3: Fee Accumulation

**Starting Pool:**
- 100 ETH, 200,000 USDC
- Alice owns 100% of LP tokens

**After 10 swaps:**
- k increased from 20,000,000 to 20,050,000 (0.25% increase)
- Pool now: 101 ETH, 198,514 USDC

**Alice removes all liquidity:**
- Receives: 101 ETH + 198,514 USDC
- Profit: 1 ETH + fees (net positive despite price change)

## Usage Examples

### Adding Liquidity

```javascript
// Approve tokens
await tokenA.approve(dex.address, ethers.utils.parseEther("100"));
await tokenB.approve(dex.address, ethers.utils.parseEther("200"));

// Add liquidity
await dex.addLiquidity(
    ethers.utils.parseEther("100"),
    ethers.utils.parseEther("200")
);
```

### Swapping Tokens

```javascript
// Approve token A
await tokenA.approve(dex.address, ethers.utils.parseEther("10"));

// Swap A for B
await dex.swapAForB(ethers.utils.parseEther("10"));
```

### Removing Liquidity

```javascript
// Get LP token balance
const liquidityBalance = await dex.liquidity(myAddress);

// Remove all liquidity
await dex.removeLiquidity(liquidityBalance);
```

### Checking Price

```javascript
const price = await dex.getPrice();
console.log("Price:", ethers.utils.formatEther(price));
```

## Development

### Compile Contracts
```bash
npm run compile
```

### Run Tests
```bash
npm test
```

### Check Coverage
```bash
npm run coverage
```

### Deploy
```bash
npm run deploy
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Ensure all tests pass
6. Submit a pull request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- Inspired by Uniswap V2
- Built with Hardhat and OpenZeppelin
- Mathematical formulas based on constant product AMM model

## Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Review the test suite for usage examples
- Check the inline NatSpec documentation in contracts

---

**Disclaimer:** This is an educational project. Do not use in production without proper auditing and additional security measures.
