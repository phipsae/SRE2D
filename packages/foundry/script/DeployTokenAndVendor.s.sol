//SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./DeployHelpers.s.sol";
import { YourToken } from "../contracts/YourToken.sol";
import { Vendor } from "../contracts/Vendor.sol";

/**
 * @notice Deploys both YourToken and Vendor contracts together
 * @dev The Vendor is automatically connected to the deployed Token
 */
contract DeployTokenAndVendor is ScaffoldETHDeploy {
    function run() external ScaffoldEthDeployerRunner {
        // Deploy YourToken first
        YourToken yourToken = new YourToken();
        console.logString(
            string.concat("YourToken deployed at: ", vm.toString(address(yourToken)))
        );

        // Deploy Vendor with the token address
        Vendor vendor = new Vendor(address(yourToken));
        console.logString(
            string.concat("Vendor deployed at: ", vm.toString(address(vendor)))
        );

        // Transfer some tokens to the vendor so it can sell them
        uint256 vendorSupply = 100000 * 10 ** yourToken.decimals();
        yourToken.transfer(address(vendor), vendorSupply);
        console.logString(
            string.concat("Transferred ", vm.toString(vendorSupply), " tokens to Vendor")
        );
    }
}
