"use client";

import { useEffect, useState } from "react";

interface FenceAddressDialogProps {
  isOpen: boolean;
  fenceNumber: 2 | 3;
  currentAddress: string;
  onSave: (address: string) => void;
  onClose: () => void;
}

// Validate Ethereum address format
function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export function FenceAddressDialog({ isOpen, fenceNumber, currentAddress, onSave, onClose }: FenceAddressDialogProps) {
  const [address, setAddress] = useState(currentAddress);

  // Reset address when dialog opens
  useEffect(() => {
    if (isOpen) {
      setAddress(currentAddress);
    }
  }, [isOpen, currentAddress]);

  const handleSave = () => {
    if (isValidAddress(address)) {
      onSave(address);
      onClose();
    }
  };

  const isFriend1 = fenceNumber === 2;
  const friendName = isFriend1 ? "Friend #1" : "Friend #2";

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`bg-slate-900 rounded-xl border-2 p-6 max-w-md w-full mx-4 shadow-2xl ${
          isFriend1 ? "border-blue-500/50" : "border-purple-500/50"
        }`}
        onKeyDown={e => e.stopPropagation()}
        onKeyUp={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="text-4xl">{isFriend1 ? "👤" : "👥"}</div>
          <div>
            <h2 className={`text-xl font-bold ${isFriend1 ? "text-blue-400" : "text-purple-400"}`}>
              Set {friendName} Address
            </h2>
            <p className="text-sm text-gray-400">Enter the wallet address for this friend</p>
          </div>
        </div>

        {/* Current Address */}
        <div className="bg-slate-800 rounded-lg p-3 mb-4">
          <p className="text-xs text-gray-400 mb-1">Current Address:</p>
          <p className="font-mono text-sm text-gray-300 break-all">{currentAddress}</p>
        </div>

        {/* Address Input */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isFriend1 ? "text-blue-300" : "text-purple-300"}`}>
            New Address
          </label>
          <input
            type="text"
            value={address}
            onChange={e => setAddress(e.target.value)}
            placeholder="0x..."
            className={`w-full px-4 py-3 bg-slate-800 border rounded-lg text-sm font-mono text-white placeholder-gray-500 focus:outline-none focus:ring-2 ${
              isValidAddress(address)
                ? isFriend1
                  ? "border-slate-600 focus:ring-blue-500"
                  : "border-slate-600 focus:ring-purple-500"
                : address.length > 0
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-600 focus:ring-slate-500"
            }`}
            onKeyDown={e => {
              e.stopPropagation();
              if (e.key === "Enter" && isValidAddress(address)) {
                handleSave();
              }
            }}
            autoFocus
          />
          {!isValidAddress(address) && address.length > 0 && (
            <p className="text-xs text-red-400 mt-2">Please enter a valid Ethereum address (0x...)</p>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-slate-800/50 rounded-lg p-3 mb-4">
          <p className="text-xs text-gray-400">
            This address will be used when transferring tokens to {friendName}. The address is saved locally and
            persists between sessions.
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!isValidAddress(address)}
            className={`flex-1 py-2 font-medium rounded-lg transition-colors ${
              isValidAddress(address)
                ? isFriend1
                  ? "bg-blue-600 hover:bg-blue-500 text-white"
                  : "bg-purple-600 hover:bg-purple-500 text-white"
                : "bg-gray-600 text-gray-400 cursor-not-allowed"
            }`}
          >
            Save Address
          </button>
        </div>
      </div>
    </div>
  );
}
