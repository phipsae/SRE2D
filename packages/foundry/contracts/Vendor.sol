// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title Vendor
 * @dev A vendor contract to buy and sell ERC-20 tokens for ETH
 * Part of the SpeedRun Ethereum tokenization challenge
 */
contract Vendor {
    IERC20 public yourToken;
    uint256 public constant tokensPerEth = 100;
    address public owner;

    event BuyTokens(address indexed buyer, uint256 amountOfETH, uint256 amountOfTokens);
    event SellTokens(address indexed seller, uint256 amountOfTokens, uint256 amountOfETH);
    event Withdraw(address indexed owner, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    constructor(address tokenAddress) {
        yourToken = IERC20(tokenAddress);
        owner = msg.sender;
    }

    /**
     * @dev Buy tokens by sending ETH to this function
     * @return tokenAmount The number of tokens purchased
     */
    function buyTokens() public payable returns (uint256 tokenAmount) {
        require(msg.value > 0, "Send ETH to buy tokens");
        
        tokenAmount = msg.value * tokensPerEth;
        
        uint256 vendorBalance = yourToken.balanceOf(address(this));
        require(vendorBalance >= tokenAmount, "Vendor has insufficient tokens");
        
        bool sent = yourToken.transfer(msg.sender, tokenAmount);
        require(sent, "Token transfer failed");
        
        emit BuyTokens(msg.sender, msg.value, tokenAmount);
        return tokenAmount;
    }

    /**
     * @dev Sell tokens back to the vendor
     * @notice User must approve the vendor to spend their tokens first!
     * @param tokenAmountToSell The number of tokens to sell
     */
    function sellTokens(uint256 tokenAmountToSell) public {
        require(tokenAmountToSell > 0, "Specify an amount of tokens greater than zero");
        
        // Check that the user's token allowance is enough
        uint256 allowance = yourToken.allowance(msg.sender, address(this));
        require(allowance >= tokenAmountToSell, "Check the token allowance");
        
        // Calculate ETH to return
        uint256 ethAmount = tokenAmountToSell / tokensPerEth;
        require(address(this).balance >= ethAmount, "Vendor has insufficient ETH balance");
        
        // Transfer tokens from user to vendor
        bool sent = yourToken.transferFrom(msg.sender, address(this), tokenAmountToSell);
        require(sent, "Failed to transfer tokens from user to vendor");
        
        // Send ETH to user
        (bool ethSent, ) = msg.sender.call{value: ethAmount}("");
        require(ethSent, "Failed to send ETH to the user");
        
        emit SellTokens(msg.sender, tokenAmountToSell, ethAmount);
    }

    /**
     * @dev Allow the owner to withdraw ETH from the contract
     */
    function withdraw() public onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No ETH to withdraw");
        
        (bool sent, ) = owner.call{value: balance}("");
        require(sent, "Failed to send ETH to owner");
        
        emit Withdraw(owner, balance);
    }

    /**
     * @dev Get the token balance of the vendor
     */
    function getVendorTokenBalance() public view returns (uint256) {
        return yourToken.balanceOf(address(this));
    }

    /**
     * @dev Allow the contract to receive ETH
     */
    receive() external payable {}
}
