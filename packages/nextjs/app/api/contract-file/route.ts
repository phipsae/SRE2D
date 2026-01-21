import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const CONTRACT_PATH = path.join(process.cwd(), "..", "foundry", "contracts", "SafariNFT.sol");

// GET - Read the contract file
export async function GET() {
  try {
    const code = await fs.readFile(CONTRACT_PATH, "utf-8");
    return NextResponse.json({ success: true, code });
  } catch (error) {
    console.error("Error reading contract file:", error);
    return NextResponse.json({ success: false, error: "Failed to read contract file" }, { status: 500 });
  }
}

// POST - Write the contract file
export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json({ success: false, error: "Invalid contract code" }, { status: 400 });
    }

    // Basic validation - make sure it looks like Solidity
    if (!code.includes("pragma solidity") && !code.includes("// SPDX-License-Identifier")) {
      return NextResponse.json(
        { success: false, error: "Invalid Solidity code - missing pragma or license" },
        { status: 400 },
      );
    }

    await fs.writeFile(CONTRACT_PATH, code, "utf-8");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error writing contract file:", error);
    return NextResponse.json({ success: false, error: "Failed to write contract file" }, { status: 500 });
  }
}
