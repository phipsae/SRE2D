import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { foundry } from "viem/chains";

// Anvil default settings
const ANVIL_RPC_URL = "http://127.0.0.1:8545";
const ANVIL_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

// SafariNFT ABI (just the functions we need)
const SAFARI_NFT_ABI = parseAbi([
  "function transferFrom(address from, address to, uint256 tokenId) public",
  "function ownerOf(uint256 tokenId) public view returns (address)",
]);

export async function POST(request: NextRequest) {
  try {
    const { contractAddress, fromAddress, toAddress, tokenId } = await request.json();

    if (!contractAddress) {
      return NextResponse.json({ success: false, error: "No contract address provided" }, { status: 400 });
    }

    if (tokenId === undefined) {
      return NextResponse.json({ success: false, error: "No tokenId provided" }, { status: 400 });
    }

    // Default addresses (Anvil accounts)
    const from = fromAddress || "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"; // Anvil #0
    const to = toAddress || "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"; // Anvil #1

    console.log(`Transferring token ${tokenId} from ${from} to ${to}...`);

    try {
      const account = privateKeyToAccount(ANVIL_PRIVATE_KEY as `0x${string}`);

      const walletClient = createWalletClient({
        account,
        chain: foundry,
        transport: http(ANVIL_RPC_URL),
      });

      const publicClient = createPublicClient({
        chain: foundry,
        transport: http(ANVIL_RPC_URL),
      });

      // Call transferFrom
      const hash = await walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi: SAFARI_NFT_ABI,
        functionName: "transferFrom",
        args: [from as `0x${string}`, to as `0x${string}`, BigInt(tokenId)],
        account,
      });

      console.log("Transfer tx hash:", hash);

      // Wait for the transaction
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      console.log("Transfer receipt:", receipt.status);

      // Verify new owner
      const newOwner = await publicClient.readContract({
        address: contractAddress as `0x${string}`,
        abi: SAFARI_NFT_ABI,
        functionName: "ownerOf",
        args: [BigInt(tokenId)],
      });

      console.log(`Transfer successful! New owner: ${newOwner}`);

      return NextResponse.json({
        success: true,
        tokenId,
        txHash: hash,
        from,
        to,
        newOwner,
      });
    } catch (transferError: unknown) {
      const error = transferError as { message?: string };
      console.error("Transfer error:", error);

      const errorMessage = error.message || "";

      if (errorMessage.includes("fetch failed") || errorMessage.includes("ECONNREFUSED")) {
        return NextResponse.json(
          {
            success: false,
            error: "Cannot connect to Anvil. Make sure 'yarn chain' is running!",
          },
          { status: 503 },
        );
      }

      // Check for common ERC721 errors
      if (errorMessage.includes("ERC721") || errorMessage.includes("not owner")) {
        return NextResponse.json(
          {
            success: false,
            error: "Transfer failed - you don't own this token or it doesn't exist",
          },
          { status: 400 },
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: "Transfer failed",
          details: errorMessage.substring(0, 300),
        },
        { status: 500 },
      );
    }
  } catch (error: unknown) {
    console.error("API error:", error);
    const err = error as { message?: string };
    return NextResponse.json({ success: false, error: err.message || "Unknown error" }, { status: 500 });
  }
}
