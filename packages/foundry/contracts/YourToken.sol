// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title YourToken
 * @dev A simple ERC-20 token for the SpeedRun Ethereum tokenization challenge
 */
contract YourToken is ERC20 {
    constructor() ERC20("Gold Coin", "GOLD") {
        // Mint 1 million tokens to the deployer
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }
}
