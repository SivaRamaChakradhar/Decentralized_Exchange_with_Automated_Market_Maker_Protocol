# Quick Start Guide - DEX AMM

## 🚀 Get Started in 5 Minutes

### Option 1: Local Setup (Fastest)

```bash
# 1. Install dependencies
npm install

# 2. Compile contracts
npm run compile

# 3. Run tests
npm test

# 4. Check coverage
npm run coverage
```

**Expected Output:**
```
✔ 27 passing (7s)
✔ 97.78% statement coverage
✔ 100% function coverage
```

---

### Option 2: Docker Setup

```bash
# 1. Start Docker container
docker-compose up -d

# 2. Enter container
docker-compose exec app sh

# 3. Inside container - compile
npm run compile

# 4. Inside container - run tests
npm test

# 5. Inside container - check coverage
npm run coverage

# 6. Exit and stop container
exit
docker-compose down
```

---

## 📋 Verification Checklist

Run these commands to verify everything works:

```bash
✅ npm run compile    # Should compile 7 files successfully
✅ npm test           # Should show 27 passing tests
✅ npm run coverage   # Should show >80% coverage
✅ npm run deploy     # Should deploy to local network
```

---

## 🎯 Project Structure

```
dex-amm/
├── 📁 contracts/          # Smart contracts
│   ├── DEX.sol           # Main AMM implementation
│   └── MockERC20.sol     # Test token
├── 📁 test/              # Test suite
│   └── DEX.test.js       # 27 comprehensive tests
├── 📁 scripts/           # Deployment scripts
│   └── deploy.js         # Deploy script
├── 🐳 Dockerfile         # Docker configuration
├── 🐳 docker-compose.yml # Docker Compose setup
├── ⚙️ hardhat.config.js  # Hardhat configuration
├── 📦 package.json       # NPM dependencies
└── 📖 README.md          # Full documentation
```

---

## 🧪 Test Categories

The test suite includes **27 tests** covering:

- **Liquidity Management** (8 tests)
  - Adding/removing liquidity
  - LP token calculations
  - Input validation

- **Token Swaps** (8 tests)
  - Bi-directional swaps
  - Fee calculations
  - Price impact

- **Price Calculations** (3 tests)
  - Initial pricing
  - Price updates
  - Edge cases

- **Fee Distribution** (2 tests)
  - Fee accumulation
  - Proportional distribution

- **Edge Cases** (3 tests)
  - Small/large amounts
  - Access control

- **Events** (3 tests)
  - Event emissions
  - Parameter verification

---

## 🔍 Key Features

### ✨ Automated Market Maker
- Uses constant product formula: `x * y = k`
- Automatic price discovery
- Always available liquidity

### 💰 Liquidity Provision
- Add liquidity and receive LP tokens
- Remove liquidity to get tokens back + fees
- Proportional ownership tracking

### 🔄 Token Swaps
- Swap token A for token B (and vice versa)
- 0.3% fee on every swap
- Fees benefit liquidity providers

### 🔒 Security
- ReentrancyGuard protection
- Input validation
- Safe math operations
- Access control

---

## 📊 Code Coverage

```
File            | Statements | Branches | Functions | Lines |
----------------|------------|----------|-----------|-------|
contracts/      |    97.78%  |  58.33%  |   100%    | 100%  |
  DEX.sol       |    97.67%  |  58.33%  |   100%    | 100%  |
  MockERC20.sol |     100%   |   100%   |   100%    | 100%  |
```

**Result: ✅ Exceeds 80% requirement**

---

## 💡 Usage Examples

### Add Liquidity
```javascript
await tokenA.approve(dex.address, amount);
await tokenB.approve(dex.address, amount);
await dex.addLiquidity(amountA, amountB);
```

### Swap Tokens
```javascript
await tokenA.approve(dex.address, amount);
await dex.swapAForB(amount);
```

### Remove Liquidity
```javascript
const myLiquidity = await dex.liquidity(myAddress);
await dex.removeLiquidity(myLiquidity);
```

### Check Price
```javascript
const price = await dex.getPrice();
console.log("Price:", ethers.utils.formatEther(price));
```

---

## 📚 Learn More

- **Full Documentation**: See [README.md](README.md)
- **Project Summary**: See [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
- **Smart Contracts**: See [contracts/](contracts/)
- **Test Suite**: See [test/DEX.test.js](test/DEX.test.js)

---

## ❓ Troubleshooting

### Issue: `npm install` fails
**Solution**: Ensure you have Node.js 18+ installed

### Issue: Tests fail
**Solution**: Run `npm run compile` first

### Issue: Docker build fails
**Solution**: Ensure Docker Desktop is running

### Issue: Coverage not generating
**Solution**: Run `npm install` to ensure all dependencies are installed

---

## 🎓 What You'll Learn

By studying this project, you'll understand:

1. **AMM Mechanics**: How constant product formula enables trading
2. **Liquidity Provision**: How LP tokens represent pool ownership
3. **Fee Distribution**: How trading fees benefit liquidity providers
4. **Price Impact**: Why large trades affect price more
5. **Smart Contract Security**: ReentrancyGuard, input validation, etc.
6. **Testing Best Practices**: Comprehensive test coverage
7. **DeFi Architecture**: How decentralized exchanges work

---

## ✅ Success Criteria

Your setup is successful when:

- ✅ All 27 tests pass
- ✅ Code coverage exceeds 80%
- ✅ Contracts compile without errors
- ✅ Docker setup works (if using Docker)
- ✅ You can deploy to local network

---

## 🚀 Next Steps

1. **Explore the Code**: Read through [DEX.sol](contracts/DEX.sol)
2. **Run Tests**: Execute `npm test` and review results
3. **Study Tests**: Open [DEX.test.js](test/DEX.test.js) to see examples
4. **Try Swaps**: Deploy locally and interact with the DEX
5. **Modify & Experiment**: Add features or adjust parameters
6. **Deploy to Testnet**: Configure for Sepolia or Goerli

---

## 📞 Support

- Review inline code comments
- Check test cases for usage examples
- Read the comprehensive [README.md](README.md)
- Examine [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)

---

**Happy Building! 🎉**

This DEX AMM is your gateway to understanding DeFi protocols.
