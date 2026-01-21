//SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./DeployHelpers.s.sol";
import { YourToken } from "../contracts/YourToken.sol";

contract DeployYourToken is ScaffoldETHDeploy {
    function run() external ScaffoldEthDeployerRunner {
        YourToken yourToken = new YourToken();
        console.logString(
            string.concat("YourToken deployed at: ", vm.toString(address(yourToken)))
        );
    }
}
