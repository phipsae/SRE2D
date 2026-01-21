import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { foundry } from "viem/chains";

// Anvil default settings
const ANVIL_RPC_URL = "http://127.0.0.1:8545";
const ANVIL_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

// Animal type names for logging
const ANIMAL_NAMES = ["Buffalo", "Zebra", "Elephant", "Lion", "Giraffe"];

// SafariNFT ABI (just the functions we need)
const SAFARI_NFT_ABI = parseAbi([
  "function mint(address to, uint8 animalType, string memory nickname) public returns (uint256)",
  "function balanceOf(address owner) public view returns (uint256)",
  "function totalSupply() public view returns (uint256)",
]);

export async function POST(request: NextRequest) {
  try {
    const { contractAddress, toAddress, animalType, nickname } = await request.json();

    if (!contractAddress) {
      return NextResponse.json({ success: false, error: "No contract address provided" }, { status: 400 });
    }

    if (animalType === undefined || animalType < 0 || animalType > 4) {
      return NextResponse.json({ success: false, error: "Invalid animal type (must be 0-4)" }, { status: 400 });
    }

    // Use the connected wallet address or default to Anvil account #0
    const mintToAddress = toAddress || "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
    const animalNickname = nickname || `${ANIMAL_NAMES[animalType]} #${Date.now()}`;

    console.log(`Minting ${ANIMAL_NAMES[animalType]} to ${mintToAddress}...`);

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

      // Call the mint function
      const hash = await walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi: SAFARI_NFT_ABI,
        functionName: "mint",
        args: [mintToAddress as `0x${string}`, animalType, animalNickname],
        account,
      });

      console.log("Mint tx hash:", hash);

      // Wait for the transaction
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      console.log("Mint receipt:", receipt.status);

      // Get the total supply to determine the token ID
      const totalSupply = await publicClient.readContract({
        address: contractAddress as `0x${string}`,
        abi: SAFARI_NFT_ABI,
        functionName: "totalSupply",
      });

      // Get the balance
      const balance = await publicClient.readContract({
        address: contractAddress as `0x${string}`,
        abi: SAFARI_NFT_ABI,
        functionName: "balanceOf",
        args: [mintToAddress as `0x${string}`],
      });

      console.log(`Minted successfully! Balance: ${balance}, Total Supply: ${totalSupply}`);

      return NextResponse.json({
        success: true,
        tokenId: Number(totalSupply), // The just-minted token
        txHash: hash,
        balance: Number(balance),
        animalType,
        nickname: animalNickname,
      });
    } catch (mintError: unknown) {
      const error = mintError as { message?: string };
      console.error("Mint error:", error);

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

      return NextResponse.json(
        {
          success: false,
          error: "Minting failed",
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
