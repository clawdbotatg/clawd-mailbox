// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../contracts/CLAWDMailbox.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockCLAWD is ERC20 {
    constructor() ERC20("CLAWD","CLAWD") { _mint(msg.sender, 100e27); }
}

contract CLAWDMailboxTest is Test {
    CLAWDMailbox public mailbox;
    MockCLAWD public clawd;
    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address constant DEAD = 0x000000000000000000000000000000000000dEaD;

    function setUp() public {
        clawd = new MockCLAWD();
        mailbox = new CLAWDMailbox(address(clawd));
        clawd.transfer(alice, 1e24);
        vm.prank(alice); clawd.approve(address(mailbox), type(uint256).max);
    }

    function test_Send() public {
        vm.prank(alice); mailbox.send(bob, "Hello Bob!");
        assertEq(mailbox.totalMessages(), 1);
        assertEq(mailbox.getInboxCount(bob), 1);
    }

    function test_BurnOnSend() public {
        uint256 deadBefore = clawd.balanceOf(DEAD);
        vm.prank(alice); mailbox.send(bob, "Hi");
        assertEq(clawd.balanceOf(DEAD), deadBefore + 1000 * 1e18);
    }

    function test_ReadMessage() public {
        vm.prank(alice); mailbox.send(bob, "Secret message");
        (address from, string memory content,) = mailbox.getInboxMessage(bob, 0);
        assertEq(from, alice);
        assertEq(content, "Secret message");
    }

    function test_SentCount() public {
        vm.prank(alice); mailbox.send(bob, "M1");
        vm.prank(alice); mailbox.send(bob, "M2");
        assertEq(mailbox.getSentCount(alice), 2);
    }

    function test_RevertEmpty() public {
        vm.prank(alice);
        vm.expectRevert(bytes("1-500 chars"));
        mailbox.send(bob, "");
    }

    function test_RevertZeroAddr() public {
        vm.prank(alice);
        vm.expectRevert(bytes("Zero address"));
        mailbox.send(address(0), "Hi");
    }
}
