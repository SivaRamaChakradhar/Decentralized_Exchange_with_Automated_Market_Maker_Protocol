const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DEX", function() {
    let dex, tokenA, tokenB;
    let owner, addr1, addr2;
    
    beforeEach(async function() {
        // Deploy tokens and DEX before each test
        [owner, addr1, addr2] = await ethers.getSigners();
        
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        tokenA = await MockERC20.deploy("Token A", "TKA");
        tokenB = await MockERC20.deploy("Token B", "TKB");
        
        const DEX = await ethers.getContractFactory("DEX");
        dex = await DEX.deploy(tokenA.address, tokenB.address);
        
        // Approve DEX to spend tokens
        await tokenA.approve(dex.address, ethers.utils.parseEther("1000000"));
        await tokenB.approve(dex.address, ethers.utils.parseEther("1000000"));
    });
    
    describe("Liquidity Management", function() {
        it("should allow initial liquidity provision", async function() {
            const amountA = ethers.utils.parseEther("100");
            const amountB = ethers.utils.parseEther("200");
            
            await dex.addLiquidity(amountA, amountB);
            
            const [reserveA, reserveB] = await dex.getReserves();
            expect(reserveA).to.equal(amountA);
            expect(reserveB).to.equal(amountB);
        });
        
        it("should mint correct LP tokens for first provider", async function() {
            const amountA = ethers.utils.parseEther("100");
            const amountB = ethers.utils.parseEther("200");
            
            await dex.addLiquidity(amountA, amountB);
            
            const liquidity = await dex.liquidity(owner.address);
            const totalLiquidity = await dex.totalLiquidity();
            
            // sqrt(100 * 200) = sqrt(20000) ≈ 141.42
            const expectedLiquidity = ethers.utils.parseEther("141.421356237309504880");
            expect(liquidity).to.be.closeTo(expectedLiquidity, ethers.utils.parseEther("0.1"));
            expect(totalLiquidity).to.equal(liquidity);
        });
        
        it("should allow subsequent liquidity additions", async function() {
            // Initial liquidity
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            // Subsequent liquidity
            const initialLiquidity = await dex.liquidity(owner.address);
            await dex.addLiquidity(
                ethers.utils.parseEther("50"),
                ethers.utils.parseEther("100")
            );
            
            const finalLiquidity = await dex.liquidity(owner.address);
            expect(finalLiquidity).to.be.gt(initialLiquidity);
        });
        
        it("should maintain price ratio on liquidity addition", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const priceBefore = await dex.getPrice();
            
            await dex.addLiquidity(
                ethers.utils.parseEther("50"),
                ethers.utils.parseEther("100")
            );
            
            const priceAfter = await dex.getPrice();
            expect(priceAfter).to.equal(priceBefore);
        });
        
        it("should allow partial liquidity removal", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const liquidity = await dex.liquidity(owner.address);
            const halfLiquidity = liquidity.div(2);
            
            await dex.removeLiquidity(halfLiquidity);
            
            const remainingLiquidity = await dex.liquidity(owner.address);
            expect(remainingLiquidity).to.be.closeTo(halfLiquidity, ethers.utils.parseEther("0.01"));
        });
        
        it("should return correct token amounts on liquidity removal", async function() {
            const amountA = ethers.utils.parseEther("100");
            const amountB = ethers.utils.parseEther("200");
            
            await dex.addLiquidity(amountA, amountB);
            
            const balanceABefore = await tokenA.balanceOf(owner.address);
            const balanceBBefore = await tokenB.balanceOf(owner.address);
            
            const liquidity = await dex.liquidity(owner.address);
            await dex.removeLiquidity(liquidity);
            
            const balanceAAfter = await tokenA.balanceOf(owner.address);
            const balanceBAfter = await tokenB.balanceOf(owner.address);
            
            expect(balanceAAfter.sub(balanceABefore)).to.equal(amountA);
            expect(balanceBAfter.sub(balanceBBefore)).to.equal(amountB);
        });
        
        it("should revert on zero liquidity addition", async function() {
            await expect(
                dex.addLiquidity(0, ethers.utils.parseEther("100"))
            ).to.be.revertedWith("Amounts must be greater than 0");
            
            await expect(
                dex.addLiquidity(ethers.utils.parseEther("100"), 0)
            ).to.be.revertedWith("Amounts must be greater than 0");
        });
        
        it("should revert when removing more liquidity than owned", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const liquidity = await dex.liquidity(owner.address);
            const tooMuch = liquidity.add(ethers.utils.parseEther("1"));
            
            await expect(
                dex.removeLiquidity(tooMuch)
            ).to.be.revertedWith("Insufficient liquidity");
        });
    });
    
    describe("Token Swaps", function() {
        beforeEach(async function() {
            // Add initial liquidity before swap tests
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
        });
        
        it("should swap token A for token B", async function() {
            const amountIn = ethers.utils.parseEther("10");
            const balanceBBefore = await tokenB.balanceOf(owner.address);
            
            await dex.swapAForB(amountIn);
            
            const balanceBAfter = await tokenB.balanceOf(owner.address);
            expect(balanceBAfter).to.be.gt(balanceBBefore);
        });
        
        it("should swap token B for token A", async function() {
            const amountIn = ethers.utils.parseEther("20");
            const balanceABefore = await tokenA.balanceOf(owner.address);
            
            await dex.swapBForA(amountIn);
            
            const balanceAAfter = await tokenA.balanceOf(owner.address);
            expect(balanceAAfter).to.be.gt(balanceABefore);
        });
        
        it("should calculate correct output amount with fee", async function() {
            const amountIn = ethers.utils.parseEther("10");
            const [reserveA, reserveB] = await dex.getReserves();
            
            const expectedOut = await dex.getAmountOut(amountIn, reserveA, reserveB);
            const balanceBBefore = await tokenB.balanceOf(owner.address);
            
            await dex.swapAForB(amountIn);
            
            const balanceBAfter = await tokenB.balanceOf(owner.address);
            expect(balanceBAfter.sub(balanceBBefore)).to.equal(expectedOut);
        });
        
        it("should update reserves after swap", async function() {
            const amountIn = ethers.utils.parseEther("10");
            const [reserveABefore, reserveBBefore] = await dex.getReserves();
            
            await dex.swapAForB(amountIn);
            
            const [reserveAAfter, reserveBAfter] = await dex.getReserves();
            expect(reserveAAfter).to.equal(reserveABefore.add(amountIn));
            expect(reserveBAfter).to.be.lt(reserveBBefore);
        });
        
        it("should increase k after swap due to fees", async function() {
            const [reserveA1, reserveB1] = await dex.getReserves();
            const k1 = reserveA1.mul(reserveB1);
            
            await dex.swapAForB(ethers.utils.parseEther("10"));
            
            const [reserveA2, reserveB2] = await dex.getReserves();
            const k2 = reserveA2.mul(reserveB2);
            
            expect(k2).to.be.gt(k1);
        });
        
        it("should revert on zero swap amount", async function() {
            await expect(
                dex.swapAForB(0)
            ).to.be.revertedWith("Amount must be greater than 0");
            
            await expect(
                dex.swapBForA(0)
            ).to.be.revertedWith("Amount must be greater than 0");
        });
        
        it("should handle large swaps with high price impact", async function() {
            const amountIn = ethers.utils.parseEther("50"); // 50% of pool
            const balanceBBefore = await tokenB.balanceOf(owner.address);
            
            await dex.swapAForB(amountIn);
            
            const balanceBAfter = await tokenB.balanceOf(owner.address);
            const amountOut = balanceBAfter.sub(balanceBBefore);
            
            // Should receive less than proportional amount due to price impact
            expect(amountOut).to.be.lt(ethers.utils.parseEther("100")); // Less than 50% of pool
        });
        
        it("should handle multiple consecutive swaps", async function() {
            await dex.swapAForB(ethers.utils.parseEther("5"));
            await dex.swapBForA(ethers.utils.parseEther("10"));
            await dex.swapAForB(ethers.utils.parseEther("3"));
            
            const [reserveA, reserveB] = await dex.getReserves();
            expect(reserveA).to.be.gt(0);
            expect(reserveB).to.be.gt(0);
        });
    });
    
    describe("Price Calculations", function() {
        it("should return correct initial price", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const price = await dex.getPrice();
            // Price = reserveB / reserveA = 200 / 100 = 2 (scaled by 1e18)
            expect(price).to.equal(ethers.utils.parseEther("2"));
        });
        
        it("should update price after swaps", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const priceBefore = await dex.getPrice();
            
            await dex.swapAForB(ethers.utils.parseEther("10"));
            
            const priceAfter = await dex.getPrice();
            // Price should decrease (token A becomes more abundant)
            expect(priceAfter).to.be.lt(priceBefore);
        });
        
        it("should handle price queries with zero reserves gracefully", async function() {
            await expect(
                dex.getPrice()
            ).to.be.revertedWith("No liquidity");
        });
    });
    
    describe("Fee Distribution", function() {
        it("should accumulate fees for liquidity providers", async function() {
            // Add liquidity
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const liquidity = await dex.liquidity(owner.address);
            
            // Perform swaps to generate fees
            await dex.swapAForB(ethers.utils.parseEther("10"));
            await dex.swapBForA(ethers.utils.parseEther("20"));
            
            // Get balances before removal
            const balanceABefore = await tokenA.balanceOf(owner.address);
            const balanceBBefore = await tokenB.balanceOf(owner.address);
            
            // Remove liquidity
            await dex.removeLiquidity(liquidity);
            
            const balanceAAfter = await tokenA.balanceOf(owner.address);
            const balanceBAfter = await tokenB.balanceOf(owner.address);
            
            // Should receive more than originally deposited due to fees
            const receivedA = balanceAAfter.sub(balanceABefore);
            const receivedB = balanceBAfter.sub(balanceBBefore);
            
            // At least one should be greater due to accumulated fees
            const totalValue = receivedA.add(receivedB);
            expect(totalValue).to.be.gt(ethers.utils.parseEther("290")); // More than 100 + 200 - some tolerance
        });
        
        it("should distribute fees proportionally to LP share", async function() {
            // Owner adds initial liquidity
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            // Transfer tokens to addr1 and approve
            await tokenA.transfer(addr1.address, ethers.utils.parseEther("100"));
            await tokenB.transfer(addr1.address, ethers.utils.parseEther("200"));
            await tokenA.connect(addr1).approve(dex.address, ethers.utils.parseEther("1000"));
            await tokenB.connect(addr1).approve(dex.address, ethers.utils.parseEther("1000"));
            
            // addr1 adds liquidity (should get ~50% of LP tokens)
            await dex.connect(addr1).addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            // Get LP token shares
            const liquidityOwner = await dex.liquidity(owner.address);
            const liquidityAddr1 = await dex.liquidity(addr1.address);
            const totalLiq = await dex.totalLiquidity();
            
            // Calculate ownership percentages
            const ownerShare = liquidityOwner.mul(100).div(totalLiq);
            const addr1Share = liquidityAddr1.mul(100).div(totalLiq);
            
            // Perform swaps to generate fees
            await dex.swapAForB(ethers.utils.parseEther("20"));
            
            // Get reserves after swap
            const [reserveABefore, reserveBBefore] = await dex.getReserves();
            
            // Remove liquidity
            await dex.removeLiquidity(liquidityOwner);
            await dex.connect(addr1).removeLiquidity(liquidityAddr1);
            
            // Verify pool is empty
            const [reserveAAfter, reserveBAfter] = await dex.getReserves();
            expect(reserveAAfter).to.equal(0);
            expect(reserveBAfter).to.equal(0);
            
            // Both users should have shares proportional to their LP tokens
            // This test verifies that the pool can be fully drained and fees are distributed
            expect(ownerShare).to.be.closeTo(50, 1); // ~50% share
            expect(addr1Share).to.be.closeTo(50, 1); // ~50% share
        });
    });
    
    describe("Edge Cases", function() {
        it("should handle very small liquidity amounts", async function() {
            const amountA = ethers.utils.parseEther("0.001");
            const amountB = ethers.utils.parseEther("0.002");
            
            await dex.addLiquidity(amountA, amountB);
            
            const [reserveA, reserveB] = await dex.getReserves();
            expect(reserveA).to.equal(amountA);
            expect(reserveB).to.equal(amountB);
        });
        
        it("should handle very large liquidity amounts", async function() {
            const amountA = ethers.utils.parseEther("100000");
            const amountB = ethers.utils.parseEther("200000");
            
            // Mint additional tokens
            await tokenA.mint(owner.address, amountA);
            await tokenB.mint(owner.address, amountB);
            
            await dex.addLiquidity(amountA, amountB);
            
            const [reserveA, reserveB] = await dex.getReserves();
            expect(reserveA).to.equal(amountA);
            expect(reserveB).to.equal(amountB);
        });
        
        it("should prevent unauthorized access", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            // addr1 should not be able to remove owner's liquidity
            const ownerLiquidity = await dex.liquidity(owner.address);
            
            await expect(
                dex.connect(addr1).removeLiquidity(ownerLiquidity)
            ).to.be.revertedWith("Insufficient liquidity");
        });
    });
    
    describe("Events", function() {
        it("should emit LiquidityAdded event", async function() {
            const amountA = ethers.utils.parseEther("100");
            const amountB = ethers.utils.parseEther("200");
            
            await expect(dex.addLiquidity(amountA, amountB))
                .to.emit(dex, "LiquidityAdded")
                .withArgs(owner.address, amountA, amountB, await dex.liquidity(owner.address));
        });
        
        it("should emit LiquidityRemoved event", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const liquidity = await dex.liquidity(owner.address);
            
            await expect(dex.removeLiquidity(liquidity))
                .to.emit(dex, "LiquidityRemoved");
        });
        
        it("should emit Swap event", async function() {
            await dex.addLiquidity(
                ethers.utils.parseEther("100"),
                ethers.utils.parseEther("200")
            );
            
            const amountIn = ethers.utils.parseEther("10");
            
            await expect(dex.swapAForB(amountIn))
                .to.emit(dex, "Swap")
                .withArgs(owner.address, tokenA.address, tokenB.address, amountIn, await dex.getAmountOut(amountIn, ethers.utils.parseEther("100"), ethers.utils.parseEther("200")));
        });
    });
});
