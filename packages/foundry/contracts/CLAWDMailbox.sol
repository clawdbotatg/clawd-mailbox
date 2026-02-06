// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title CLAWDMailbox
 * @notice Onchain mailbox. Send messages to any address. 1K CLAWD burned per message.
 */
contract CLAWDMailbox {
    using SafeERC20 for IERC20;

    IERC20 public immutable clawd;
    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    uint256 public constant MESSAGE_COST = 1000 * 1e18;

    uint256 public totalMessages;
    uint256 public totalBurned;

    struct Message {
        address from;
        address to;
        string content;
        uint256 timestamp;
    }

    Message[] public messages;
    mapping(address => uint256[]) public inbox;
    mapping(address => uint256[]) public sent;

    event MessageSent(uint256 indexed id, address indexed from, address indexed to, string content);

    constructor(address _clawd) {
        clawd = IERC20(_clawd);
    }

    function send(address to, string calldata content) external {
        require(to != address(0), "Zero address");
        require(bytes(content).length > 0 && bytes(content).length <= 500, "1-500 chars");

        clawd.safeTransferFrom(msg.sender, DEAD, MESSAGE_COST);
        totalBurned += MESSAGE_COST;

        uint256 id = messages.length;
        messages.push(Message(msg.sender, to, content, block.timestamp));
        inbox[to].push(id);
        sent[msg.sender].push(id);
        totalMessages++;

        emit MessageSent(id, msg.sender, to, content);
    }

    function getInboxCount(address user) external view returns (uint256) {
        return inbox[user].length;
    }

    function getSentCount(address user) external view returns (uint256) {
        return sent[user].length;
    }

    function getInboxMessage(address user, uint256 index) external view returns (address from, string memory content, uint256 timestamp) {
        uint256 id = inbox[user][index];
        Message storage m = messages[id];
        return (m.from, m.content, m.timestamp);
    }
}
