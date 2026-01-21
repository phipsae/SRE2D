//SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./DeployHelpers.s.sol";
import { SafariNFT } from "../contracts/SafariNFT.sol";

/**
 * @notice Deploys the SafariNFT contract for the Tokenization Challenge
 * @dev This creates an ERC-721 NFT collection for safari animals
 */
contract DeploySafariNFT is ScaffoldETHDeploy {
    function run() external ScaffoldEthDeployerRunner {
        // Read name and symbol from environment variables, with defaults
        // These can be customized by the player in the guided quest via the UI
        string memory name = vm.envOr("SAFARI_NFT_NAME", string("Safari Animals"));
        string memory symbol = vm.envOr("SAFARI_NFT_SYMBOL", string("SAFARI"));
        
        SafariNFT safariNFT = new SafariNFT(name, symbol);
        
        console.logString(
            string.concat("SafariNFT deployed at: ", vm.toString(address(safariNFT)))
        );

        // Mint a few starter animals to demonstrate the collection
        // Buffalo
        safariNFT.mint(deployer, SafariNFT.AnimalType.Buffalo, "Starter Buffalo");
        console.logString("Minted starter Buffalo");

        // Zebra
        safariNFT.mint(deployer, SafariNFT.AnimalType.Zebra, "Starter Zebra");
        console.logString("Minted starter Zebra");

        console.logString(
            string.concat("Deployer now owns ", vm.toString(safariNFT.balanceOf(deployer)), " animals")
        );
    }
}
