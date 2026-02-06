//SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;
import "./DeployHelpers.s.sol";
import { DeployCLAWDMailbox } from "./DeployCLAWDMailbox.s.sol";
contract DeployScript is ScaffoldETHDeploy {
  function run() external { DeployCLAWDMailbox d = new DeployCLAWDMailbox(); d.run(); }
}
