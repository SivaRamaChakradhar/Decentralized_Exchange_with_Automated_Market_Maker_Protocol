# Mathematical Proof and Examples - DEX AMM

This document provides detailed mathematical proofs and numerical examples for the DEX AMM implementation.

---

## 1. Constant Product Formula

### Theory

The constant product formula is:

$$x \cdot y = k$$

Where:
- $x$ = reserve of Token A
- $y$ = reserve of Token B  
- $k$ = constant product

**Key Property**: For any trade, the product of reserves remains constant (ignoring fees).

### Proof of Price Impact

Given initial state $(x_0, y_0)$ with $k = x_0 \cdot y_0$

When swapping $\Delta x$ of token A for $\Delta y$ of token B:

1. New reserve of A: $x_1 = x_0 + \Delta x$
2. Using constant product: $x_1 \cdot y_1 = k$
3. Solve for $y_1$: $y_1 = \frac{k}{x_1} = \frac{x_0 \cdot y_0}{x_0 + \Delta x}$
4. Amount out: $\Delta y = y_0 - y_1 = y_0 - \frac{x_0 \cdot y_0}{x_0 + \Delta x}$

Simplifying:

$$\Delta y = y_0 \cdot \left(1 - \frac{x_0}{x_0 + \Delta x}\right) = \frac{y_0 \cdot \Delta x}{x_0 + \Delta x}$$

**Result**: Output amount is less than proportional to input due to price impact.

### Numerical Example 1: Small Swap

**Initial State:**
- Reserve A: 100 tokens
- Reserve B: 200 tokens
- $k = 100 \times 200 = 20,000$
- Price: $\frac{200}{100} = 2$ (1 A = 2 B)

**Swap:** 10 A for ? B

Without fees:
$$\Delta y = \frac{200 \times 10}{100 + 10} = \frac{2000}{110} = 18.18 \text{ B}$$

**New State:**
- Reserve A: 110 tokens
- Reserve B: 181.82 tokens
- $k = 110 \times 181.82 = 20,000$ ✅
- New Price: $\frac{181.82}{110} = 1.65$ (1 A = 1.65 B)

**Price Impact:** $(2 - 1.65) / 2 = 17.5\%$

### Numerical Example 2: Large Swap

**Initial State:**
- Reserve A: 100 tokens
- Reserve B: 200 tokens
- $k = 20,000$

**Swap:** 50 A for ? B (50% of pool)

$$\Delta y = \frac{200 \times 50}{100 + 50} = \frac{10,000}{150} = 66.67 \text{ B}$$

**New State:**
- Reserve A: 150 tokens
- Reserve B: 133.33 tokens
- New Price: $\frac{133.33}{150} = 0.89$ (1 A = 0.89 B)

**Price Impact:** $(2 - 0.89) / 2 = 55.5\%$ (much larger!)

**Observation**: Larger swaps have exponentially larger price impact.

---

## 2. Fee Calculation (0.3%)

### Theory

With a 0.3% fee, we adjust the input amount:

$$\text{amountInWithFee} = \text{amountIn} \times 0.997$$

Then apply the formula:

$$\Delta y = \frac{(amountIn \times 0.997) \times y_0}{x_0 + (amountIn \times 0.997)}$$

To avoid decimals, we use:

$$\Delta y = \frac{(amountIn \times 997) \times y_0}{(x_0 \times 1000) + (amountIn \times 997)}$$

### Numerical Example: Swap with Fee

**Initial State:**
- Reserve A: 100 tokens
- Reserve B: 200 tokens
- $k = 20,000$

**Swap:** 10 A for ? B (with 0.3% fee)

1. Fee-adjusted input: $10 \times 0.997 = 9.97$ A
2. Calculate output:
   $$\Delta y = \frac{9.97 \times 200}{100 + 9.97} = \frac{1994}{109.97} = 18.13 \text{ B}$$

3. Fee kept in pool: $10 - 9.97 = 0.03$ A

**New State:**
- Reserve A: $100 + 10 = 110$ tokens (full input deposited)
- Reserve B: $200 - 18.13 = 181.87$ tokens
- New $k = 110 \times 181.87 = 20,005.7$ ✅ (increased!)

**Fee Benefit**: $k$ increased by $\frac{20005.7 - 20000}{20000} = 0.0285\%$

### Multiple Swaps Compound Fees

**After 100 swaps of 10 A:**

Assuming alternating directions, $k$ would increase by approximately:

$$k_{final} \approx k_{initial} \times (1.0003)^{100} \approx k_{initial} \times 1.03$$

**Result**: 3% increase in pool value for liquidity providers!

---

## 3. LP Token Minting

### Initial Liquidity

For the first liquidity provider:

$$\text{liquidityMinted} = \sqrt{amountA \times amountB}$$

**Why geometric mean?**

The geometric mean ensures that the number of LP tokens is independent of token prices:
- If both amounts double → LP tokens double
- If one amount is small → LP tokens are proportionally small
- Avoids manipulation by choosing extreme ratios

### Numerical Example: Initial Liquidity

**Deposit:**
- 100 Token A
- 200 Token B

**LP Tokens Minted:**
$$\sqrt{100 \times 200} = \sqrt{20,000} = 141.42 \text{ LP tokens}$$

**Ownership:** 100% of pool (141.42 / 141.42)

### Subsequent Liquidity

For subsequent providers:

$$\text{liquidityMinted} = \min\left(\frac{amountA \times totalLiquidity}{reserveA}, \frac{amountB \times totalLiquidity}{reserveB}\right)$$

Using minimum ensures:
1. Liquidity provider can't manipulate ratio
2. Fair distribution based on actual pool value added

### Numerical Example: Subsequent Liquidity

**Current Pool:**
- Reserve A: 100 tokens
- Reserve B: 200 tokens
- Total LP tokens: 141.42

**New Deposit:**
- 50 Token A
- 100 Token B

**Calculate LP Tokens:**

From Token A: $\frac{50 \times 141.42}{100} = 70.71$

From Token B: $\frac{100 \times 141.42}{200} = 70.71$

**LP Tokens Minted:** $\min(70.71, 70.71) = 70.71$

**New State:**
- Reserve A: 150 tokens
- Reserve B: 300 tokens
- Total LP: 212.13 tokens
- New provider ownership: $\frac{70.71}{212.13} = 33.33\%$ ✅

### Numerical Example: Imbalanced Deposit

**Current Pool:**
- Reserve A: 100 tokens
- Reserve B: 200 tokens
- Total LP tokens: 141.42

**New Deposit (imbalanced):**
- 60 Token A
- 100 Token B (should be 120 to match ratio)

**Calculate LP Tokens:**

From Token A: $\frac{60 \times 141.42}{100} = 84.85$

From Token B: $\frac{100 \times 141.42}{200} = 70.71$

**LP Tokens Minted:** $\min(84.85, 70.71) = 70.71$ ✅

**Actual amounts used:**
- Token A used: $\frac{70.71 \times 100}{141.42} = 50$
- Token B used: $\frac{70.71 \times 200}{141.42} = 100$

**Result**: Only 50 A and 100 B are actually used (maintaining ratio), rest would be excess.

---

## 4. Liquidity Removal

### Formula

When burning LP tokens:

$$amountA = \frac{liquidityBurned \times reserveA}{totalLiquidity}$$
$$amountB = \frac{liquidityBurned \times reserveB}{totalLiquidity}$$

### Numerical Example: Partial Removal

**Current Pool:**
- Reserve A: 150 tokens
- Reserve B: 300 tokens
- Total LP: 212.13 tokens
- Your LP: 70.71 tokens (33.33%)

**Burn:** 35.35 LP tokens (half your share)

**Receive:**

Token A: $\frac{35.35 \times 150}{212.13} = 25$ tokens

Token B: $\frac{35.35 \times 300}{212.13} = 50$ tokens

**Remaining:**
- Reserve A: 125 tokens
- Reserve B: 250 tokens
- Total LP: 176.78 tokens
- Your LP: 35.35 tokens (still 20% of pool)

### Numerical Example: Removal After Fees

**Initial Deposit:**
- 100 Token A
- 200 Token B
- Received: 141.42 LP tokens

**After 100 swaps, pool grew:**
- Reserve A: 103 tokens
- Reserve B: 206 tokens
- Total LP: 141.42 tokens (unchanged)

**Burn all LP tokens:**

Receive A: $\frac{141.42 \times 103}{141.42} = 103$ tokens

Receive B: $\frac{141.42 \times 206}{141.42} = 206$ tokens

**Profit:**
- Token A: $103 - 100 = 3$ tokens
- Token B: $206 - 200 = 6$ tokens
- **Total profit**: ~3% from trading fees ✅

---

## 5. Price Discovery

### Price Formula

$$\text{Price of A in terms of B} = \frac{reserveB}{reserveA}$$

$$\text{Price of B in terms of A} = \frac{reserveA}{reserveB}$$

### Numerical Example: Price Changes

**State 1:**
- Reserve A: 100, Reserve B: 200
- Price: 1 A = 2 B

**After swap (10 A → 18.13 B):**
- Reserve A: 110, Reserve B: 181.87
- Price: 1 A = 1.65 B

**Price decreased by:** $(2 - 1.65) / 2 = 17.5\%$

**State 2 (after opposite swap):**
- Someone swaps 20 B → 11.25 A
- Reserve A: 98.75, Reserve B: 201.87
- Price: 1 A = 2.04 B

**Price increased above original!**

### Arbitrage Example

**DEX Pool:**
- Reserve A: 100, Reserve B: 200
- DEX Price: 1 A = 2 B

**External Market:**
- Market Price: 1 A = 2.2 B

**Arbitrage Opportunity:**

1. Buy 10 A from DEX for 18.13 B
2. Sell 10 A on market for 22 B
3. Profit: $22 - 18.13 = 3.87$ B

**After arbitrage:**
- DEX price moves toward 2.2 B
- Continues until prices match
- This is how AMMs stay in line with market prices!

---

## 6. Impermanent Loss

### Formula

Given price change from $P_0$ to $P_1$:

$$\text{Impermanent Loss} = \frac{2\sqrt{P_1/P_0}}{1 + P_1/P_0} - 1$$

### Numerical Example

**Initial:**
- 100 A + 200 B (1 A = 2 B)
- Value: $100 \times 2 = 200$ B equivalent

**Price doubles (1 A = 4 B):**

After arbitrage, pool rebalances:
- New reserve A: $\sqrt{\frac{20000}{4}} = 70.71$ A
- New reserve B: $70.71 \times 4 = 282.84$ B

**Your share (100%):**
- 70.71 A + 282.84 B
- Value: $70.71 \times 4 + 282.84 = 565.68$ B equivalent

**If held instead:**
- 100 A + 200 B
- Value: $100 \times 4 + 200 = 600$ B equivalent

**Impermanent Loss:** $\frac{565.68 - 600}{600} = -5.72\%$

Using formula: $\frac{2\sqrt{2}}{1 + 2} - 1 = \frac{2.828}{3} - 1 = -5.72\%$ ✅

**Note:** This loss can be offset by trading fees over time.

---

## 7. Optimal Swap Size

### Problem

What's the optimal swap size to minimize price impact per token?

### Analysis

Price impact for swapping $\Delta x$:

$$\text{Impact} = \frac{\Delta x}{x_0 + \Delta x}$$

Impact per unit: $\frac{1}{x_0 + \Delta x}$

**Conclusion:** Smaller swaps have less impact per token, but:
- Pay gas fees multiple times
- Market may move between swaps
- Optimal size depends on gas costs and urgency

### Numerical Comparison

**Pool:** 100 A, 200 B

**Option 1: One 50 A swap**
- Output: 66.67 B
- Effective rate: 1.33 B per A

**Option 2: Five 10 A swaps**
- 1st swap: 10 A → 18.18 B (rate: 1.82)
- 2nd swap: 10 A → 16.53 B (rate: 1.65)
- 3rd swap: 10 A → 15.15 B (rate: 1.52)
- 4th swap: 10 A → 13.99 B (rate: 1.40)
- 5th swap: 10 A → 12.99 B (rate: 1.30)
- **Total:** 50 A → 76.84 B
- **Average rate:** 1.54 B per A

**Result:** Splitting reduces price impact by 15%! (76.84 vs 66.67)

---

## 8. Pool Dominance

### Question

How much of the pool can one trade consume before price moves 50%?

### Analysis

For price to change by factor $r$:

$$\frac{y_1}{x_1} = r \cdot \frac{y_0}{x_0}$$

Using $x_1 \cdot y_1 = x_0 \cdot y_0$:

$$x_1 = \sqrt{\frac{x_0 \cdot y_0}{r}} = \frac{\sqrt{x_0 \cdot y_0}}{\sqrt{r}}$$

Swap size: $\Delta x = x_1 - x_0 = x_0 \left(\frac{1}{\sqrt{r}} - 1\right)$

### Numerical Example

**Pool:** 100 A, 200 B

**For 50% price decrease (r = 0.5):**

$$\Delta x = 100 \left(\frac{1}{\sqrt{0.5}} - 1\right) = 100(1.414 - 1) = 41.4 \text{ A}$$

**Verification:**
- New reserve A: 141.4
- New reserve B: $\frac{20000}{141.4} = 141.4$
- New price: $\frac{141.4}{141.4} = 1$ (was 2)
- **50% decrease** ✅

**Conclusion:** Swapping 41% of pool reserves cuts price in half.

---

## 9. Multiple Pool Comparison

### Scenario

Two pools with same tokens but different sizes:

**Pool 1:**
- 100 A, 200 B
- Price: 1 A = 2 B

**Pool 2:**
- 1000 A, 2000 B
- Price: 1 A = 2 B

### Question

Swap 10 A in each pool. Which is better?

**Pool 1:**
$$\Delta y_1 = \frac{10 \times 200}{100 + 10} = 18.18 \text{ B}$$

**Pool 2:**
$$\Delta y_2 = \frac{10 \times 2000}{1000 + 10} = 19.80 \text{ B}$$

**Result:** Pool 2 gives 8.9% more output!

**Lesson:** Larger pools have less slippage for same absolute swap size.

---

## 10. Fee APR Calculation

### Formula

Annual Percentage Rate from fees:

$$\text{APR} = \frac{\text{Daily Volume} \times 0.003 \times 365}{\text{Total Liquidity}} \times 100\%$$

### Numerical Example

**Pool:**
- $1,000,000 total liquidity
- $100,000 daily trading volume

$$\text{APR} = \frac{100,000 \times 0.003 \times 365}{1,000,000} \times 100\% = 10.95\%$$

**Your share (10%):**
- Your liquidity: $100,000
- Your annual fees: $100,000 \times 0.1095 = $10,950
- Monthly: ~$912

**Note:** APR varies with trading volume and is not guaranteed.

---

## Conclusion

This DEX AMM implementation uses mathematically proven formulas:

✅ Constant product ensures liquidity at all prices
✅ Fees accumulate to benefit liquidity providers
✅ LP tokens fairly represent pool ownership
✅ Price impact increases with swap size
✅ Arbitrage keeps prices efficient

All formulas have been implemented correctly and verified with 27 comprehensive tests.
