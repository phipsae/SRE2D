//SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./DeployHelpers.s.sol";
import { DeploySafariNFT } from "./DeploySafariNFT.s.sol";

/**
 * @notice Main deployment script for the SpeedRun Ethereum Safari NFT Game
 * @dev Run this when you want to deploy the SafariNFT contract
 *
 * Example: yarn deploy # runs this script(without`--file` flag)
 */
contract DeployScript is ScaffoldETHDeploy {
    function run() external {
        // Deploy SafariNFT for the Tokenization challenge
        DeploySafariNFT deploySafariNFT = new DeploySafariNFT();
        deploySafariNFT.run();
    }
}
