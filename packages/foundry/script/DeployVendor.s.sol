//SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./DeployHelpers.s.sol";
import { Vendor } from "../contracts/Vendor.sol";

contract DeployVendor is ScaffoldETHDeploy {
    // Pass the token address when deploying
    address public tokenAddress;

    function setTokenAddress(address _tokenAddress) external {
        tokenAddress = _tokenAddress;
    }

    function run() external ScaffoldEthDeployerRunner {
        require(tokenAddress != address(0), "Token address not set");
        
        Vendor vendor = new Vendor(tokenAddress);
        console.logString(
            string.concat("Vendor deployed at: ", vm.toString(address(vendor)))
        );
    }
}
