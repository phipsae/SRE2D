"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface CommandOutput {
  id: number;
  command: string;
  description: string;
  output: string;
  success: boolean;
  timestamp: Date;
  isRunning?: boolean;
}

interface TerminalPanelProps {
  onDeploySuccess?: (address: string) => void;
  onAnvilStatusChange?: (running: boolean) => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

interface TerminalStatus {
  commands: { name: string; description: string; background: boolean }[];
  status: {
    anvilRunning: boolean;
  };
}

export function TerminalPanel({
  onDeploySuccess,
  onAnvilStatusChange,
  isExpanded = false,
  onToggleExpand,
}: TerminalPanelProps) {
  const [outputs, setOutputs] = useState<CommandOutput[]>([]);
  const [status, setStatus] = useState<TerminalStatus | null>(null);
  const [runningCommand, setRunningCommand] = useState<string | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const idCounter = useRef(0);

  // Check status periodically
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await fetch("/api/terminal");
        const data = await response.json();
        setStatus(data);
        onAnvilStatusChange?.(data.status.anvilRunning);
      } catch (error) {
        console.error("Failed to check status:", error);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, [onAnvilStatusChange]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [outputs]);

  const runCommand = useCallback(
    async (command: string) => {
      if (runningCommand) return;

      const cmdId = ++idCounter.current;
      const cmdInfo = status?.commands.find(c => c.name === command);

      // Add placeholder output
      setOutputs(prev => [
        ...prev,
        {
          id: cmdId,
          command: `yarn ${command}`,
          description: cmdInfo?.description || "",
          output: "",
          success: true,
          timestamp: new Date(),
          isRunning: true,
        },
      ]);

      setRunningCommand(command);

      try {
        const response = await fetch("/api/terminal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command }),
        });

        const result = await response.json();

        // Update output
        setOutputs(prev =>
          prev.map(o =>
            o.id === cmdId ? { ...o, output: result.output, success: result.success, isRunning: false } : o,
          ),
        );

        // Check for deploy success - extract address from output
        if (command === "deploy" && result.success) {
          const addressMatch = result.output.match(/deployed at: (0x[a-fA-F0-9]{40})/i);
          if (addressMatch) {
            onDeploySuccess?.(addressMatch[1]);
          }
        }

        // Refresh status after command
        const statusResponse = await fetch("/api/terminal");
        const statusData = await statusResponse.json();
        setStatus(statusData);
        onAnvilStatusChange?.(statusData.status.anvilRunning);
      } catch (error) {
        console.error("Command failed:", error);
        setOutputs(prev =>
          prev.map(o =>
            o.id === cmdId ? { ...o, output: "Command failed: " + String(error), success: false, isRunning: false } : o,
          ),
        );
      } finally {
        setRunningCommand(null);
      }
    },
    [runningCommand, status, onDeploySuccess, onAnvilStatusChange],
  );

  const clearOutputs = () => setOutputs([]);

  // Quick command buttons
  const quickCommands = [
    { name: "chain", label: "Start Chain", icon: "⛓️", color: "bg-blue-600 hover:bg-blue-500" },
    { name: "compile", label: "Compile", icon: "🔨", color: "bg-yellow-600 hover:bg-yellow-500" },
    { name: "deploy", label: "Deploy", icon: "🚀", color: "bg-purple-600 hover:bg-purple-500" },
    { name: "test", label: "Test", icon: "🧪", color: "bg-green-600 hover:bg-green-500" },
  ];

  if (!isExpanded) {
    // Collapsed view - just show status bar
    return (
      <div
        className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-t border-emerald-500/30 cursor-pointer"
        onClick={onToggleExpand}
      >
        <div className="container mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-gray-400 text-sm font-mono">Terminal</span>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${status?.status.anvilRunning ? "bg-green-500" : "bg-red-500"}`} />
              <span className="text-xs text-gray-500">Anvil {status?.status.anvilRunning ? "Running" : "Stopped"}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {quickCommands.map(cmd => (
              <button
                key={cmd.name}
                onClick={e => {
                  e.stopPropagation();
                  runCommand(cmd.name);
                }}
                disabled={runningCommand !== null}
                className={`px-2 py-1 ${cmd.color} text-white text-xs rounded disabled:opacity-50 transition-colors`}
                title={cmd.label}
              >
                {cmd.icon}
              </button>
            ))}
            <span className="text-gray-500 text-xs ml-2">Click to expand ↑</span>
          </div>
        </div>
      </div>
    );
  }

  // Expanded view
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-t border-emerald-500/30 h-80 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700">
        <div className="flex items-center gap-4">
          <span className="text-emerald-400 font-mono font-bold">Terminal</span>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${status?.status.anvilRunning ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
            />
            <span className="text-xs text-gray-400">
              Anvil: {status?.status.anvilRunning ? "Running on localhost:8545" : "Not Running"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Command buttons */}
          {quickCommands.map(cmd => (
            <button
              key={cmd.name}
              onClick={() => runCommand(cmd.name)}
              disabled={runningCommand !== null}
              className={`px-3 py-1 ${cmd.color} text-white text-xs rounded disabled:opacity-50 disabled:cursor-wait transition-colors flex items-center gap-1`}
            >
              <span>{cmd.icon}</span>
              <span>{cmd.label}</span>
            </button>
          ))}

          <div className="w-px h-6 bg-slate-700 mx-2" />

          <button
            onClick={() => runCommand("status")}
            disabled={runningCommand !== null}
            className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-gray-300 text-xs rounded disabled:opacity-50"
          >
            Status
          </button>
          <button
            onClick={() => runCommand("balance")}
            disabled={runningCommand !== null}
            className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-gray-300 text-xs rounded disabled:opacity-50"
          >
            Balance
          </button>
          <button
            onClick={clearOutputs}
            className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-gray-300 text-xs rounded"
          >
            Clear
          </button>
          <button
            onClick={onToggleExpand}
            className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-gray-300 text-xs rounded"
          >
            ↓ Minimize
          </button>
        </div>
      </div>

      {/* Output area */}
      <div ref={outputRef} className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-4">
        {outputs.length === 0 ? (
          <div className="text-gray-500 text-center py-8">
            <p className="text-lg mb-2">🖥️ Blockchain Developer Terminal</p>
            <p className="text-xs">Click the buttons above to run commands, or use these:</p>
            <div className="mt-4 grid grid-cols-2 gap-2 max-w-md mx-auto text-left">
              <div className="bg-slate-800 p-2 rounded">
                <span className="text-emerald-400">yarn chain</span>
                <span className="text-gray-500 text-xs block">Start local blockchain</span>
              </div>
              <div className="bg-slate-800 p-2 rounded">
                <span className="text-emerald-400">yarn compile</span>
                <span className="text-gray-500 text-xs block">Compile contracts</span>
              </div>
              <div className="bg-slate-800 p-2 rounded">
                <span className="text-emerald-400">yarn deploy</span>
                <span className="text-gray-500 text-xs block">Deploy to blockchain</span>
              </div>
              <div className="bg-slate-800 p-2 rounded">
                <span className="text-emerald-400">yarn test</span>
                <span className="text-gray-500 text-xs block">Run tests</span>
              </div>
            </div>
          </div>
        ) : (
          outputs.map(output => (
            <div key={output.id} className="border-l-2 border-slate-700 pl-3">
              <div className="flex items-center gap-2 text-gray-400 text-xs mb-1">
                <span className="text-emerald-400">$</span>
                <span className="text-yellow-400">{output.command}</span>
                <span className="text-gray-600">- {output.description}</span>
                {output.isRunning && <span className="text-blue-400 animate-pulse">Running...</span>}
              </div>
              <pre className={`whitespace-pre-wrap text-xs ${output.success ? "text-gray-300" : "text-red-400"}`}>
                {output.output || (output.isRunning ? "..." : "(no output)")}
              </pre>
              {!output.isRunning && (
                <div className="text-xs mt-1">
                  {output.success ? (
                    <span className="text-green-500">✓ Success</span>
                  ) : (
                    <span className="text-red-500">✗ Failed</span>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Running indicator */}
      {runningCommand && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500/30">
          <div className="h-full bg-blue-500 animate-pulse" style={{ width: "100%" }} />
        </div>
      )}
    </div>
  );
}

export default TerminalPanel;
