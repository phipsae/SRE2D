import { NextRequest, NextResponse } from "next/server";
import { ChildProcess, exec, spawn } from "child_process";
import os from "os";
import path from "path";
import { promisify } from "util";

const execAsync = promisify(exec);

// Path to foundry package
const FOUNDRY_PATH = path.resolve(process.cwd(), "../foundry");

// Get foundry binary path
const FOUNDRY_BIN = path.join(os.homedir(), ".foundry", "bin");

// Store background processes (like anvil)
const backgroundProcesses: Map<string, ChildProcess> = new Map();

// Allowed commands for security
const ALLOWED_COMMANDS: Record<string, { cmd: string; cwd: string; background?: boolean; description: string }> = {
  chain: {
    cmd: "anvil",
    cwd: FOUNDRY_PATH,
    background: true,
    description: "Start local Anvil blockchain",
  },
  "chain:stop": {
    cmd: "pkill -f anvil || true",
    cwd: FOUNDRY_PATH,
    description: "Stop Anvil blockchain",
  },
  compile: {
    cmd: "forge build",
    cwd: FOUNDRY_PATH,
    description: "Compile Solidity contracts",
  },
  deploy: {
    cmd: "forge script script/DeploySafariNFT.s.sol --rpc-url localhost --password localhost --broadcast --ffi",
    cwd: FOUNDRY_PATH,
    description: "Deploy SafariNFT contract",
  },
  "deploy:generate": {
    cmd: "node scripts-js/generateTsAbis.js",
    cwd: FOUNDRY_PATH,
    description: "Generate TypeScript ABIs",
  },
  test: {
    cmd: "forge test -vv",
    cwd: FOUNDRY_PATH,
    description: "Run contract tests",
  },
  account: {
    cmd: "cast wallet address --account scaffold-eth-default --password localhost 2>/dev/null || echo 'Using default Anvil account'",
    cwd: FOUNDRY_PATH,
    description: "Show deployer account",
  },
  balance: {
    cmd: "cast balance 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --rpc-url http://127.0.0.1:8545 2>/dev/null || echo 'Anvil not running'",
    cwd: FOUNDRY_PATH,
    description: "Check account balance",
  },
  status: {
    cmd: 'curl -s -X POST -H \'Content-Type: application/json\' --data \'{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}\' http://127.0.0.1:8545 2>/dev/null && echo \'Anvil is running\' || echo \'Anvil is NOT running\'',
    cwd: FOUNDRY_PATH,
    description: "Check if Anvil is running",
  },
};

// Helper to run commands with foundry in PATH
async function runCommand(command: string, cwd: string, timeout = 60000): Promise<{ stdout: string; stderr: string }> {
  const env = {
    ...process.env,
    PATH: `${FOUNDRY_BIN}:${process.env.PATH}`,
    LOCALHOST_KEYSTORE_ACCOUNT: "scaffold-eth-default",
    ETH_KEYSTORE_ACCOUNT: "scaffold-eth-default",
  };

  return execAsync(command, { cwd, timeout, env, shell: "/bin/bash" });
}

// Start a background process
function startBackgroundProcess(id: string, command: string, cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const env = {
      ...process.env,
      PATH: `${FOUNDRY_BIN}:${process.env.PATH}`,
    };

    // Kill existing process if any
    const existing = backgroundProcesses.get(id);
    if (existing) {
      existing.kill();
      backgroundProcesses.delete(id);
    }

    const child = spawn(command, [], {
      cwd,
      env,
      shell: true,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let output = "";
    let resolved = false;

    child.stdout?.on("data", data => {
      output += data.toString();
      // Anvil outputs this when ready
      if (!resolved && output.includes("Listening on")) {
        resolved = true;
        backgroundProcesses.set(id, child);
        resolve(output);
      }
    });

    child.stderr?.on("data", data => {
      output += data.toString();
    });

    child.on("error", err => {
      if (!resolved) {
        reject(err);
      }
    });

    child.on("exit", code => {
      backgroundProcesses.delete(id);
      if (!resolved) {
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(`Process exited with code ${code}\n${output}`));
        }
      }
    });

    // Timeout for startup
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        if (output.length > 0) {
          backgroundProcesses.set(id, child);
          resolve(output);
        } else {
          child.kill();
          reject(new Error("Process startup timeout"));
        }
      }
    }, 10000);
  });
}

export async function POST(request: NextRequest) {
  try {
    const { command } = await request.json();

    if (!command || !ALLOWED_COMMANDS[command]) {
      return NextResponse.json(
        {
          success: false,
          error: `Unknown command: ${command}`,
          availableCommands: Object.keys(ALLOWED_COMMANDS),
        },
        { status: 400 },
      );
    }

    const cmdConfig = ALLOWED_COMMANDS[command];
    console.log(`[Terminal API] Running: ${command} (${cmdConfig.cmd})`);

    let output: string;
    let exitCode = 0;

    try {
      if (cmdConfig.background) {
        output = await startBackgroundProcess(command, cmdConfig.cmd, cmdConfig.cwd);
      } else {
        const result = await runCommand(cmdConfig.cmd, cmdConfig.cwd);
        output = result.stdout + (result.stderr ? `\n${result.stderr}` : "");
      }
    } catch (error: unknown) {
      const err = error as { stdout?: string; stderr?: string; message?: string; code?: number };
      output = err.stdout || err.stderr || err.message || "Command failed";
      exitCode = err.code || 1;
    }

    return NextResponse.json({
      success: exitCode === 0,
      command: command,
      description: cmdConfig.description,
      output: output.trim(),
      exitCode,
    });
  } catch (error: unknown) {
    console.error("[Terminal API] Error:", error);
    const err = error as { message?: string };
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Unknown error",
      },
      { status: 500 },
    );
  }
}

// GET endpoint to list available commands and check status
export async function GET() {
  // Check if Anvil is running
  let anvilRunning = false;
  try {
    await runCommand(
      'curl -s -X POST -H \'Content-Type: application/json\' --data \'{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}\' http://127.0.0.1:8545',
      FOUNDRY_PATH,
      5000,
    );
    anvilRunning = true;
  } catch {
    anvilRunning = false;
  }

  return NextResponse.json({
    commands: Object.entries(ALLOWED_COMMANDS).map(([name, config]) => ({
      name,
      description: config.description,
      background: config.background || false,
    })),
    status: {
      anvilRunning,
    },
  });
}
