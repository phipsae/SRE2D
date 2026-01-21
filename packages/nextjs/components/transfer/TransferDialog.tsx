"use client";

import { useState } from "react";

export interface TransferAnimal {
  tokenId: number;
  animalType: number;
  fence: 1 | 2 | 3;
  nickname: string;
}

export interface FriendAddresses {
  friend1: string;
  friend2: string;
}

interface TransferDialogProps {
  isOpen: boolean;
  onClose: () => void;
  animals: TransferAnimal[];
  onTransfer: (tokenId: number, toFence: 2 | 3, toAddress: string) => Promise<void>;
  isTransferring: boolean;
  friendAddresses: FriendAddresses;
  onAddressesChange: (addresses: FriendAddresses) => void;
}

const ANIMAL_EMOJIS = ["🦬", "🦓", "🐘", "🦁", "🦒"];
const ANIMAL_NAMES = ["Buffalo", "Zebra", "Elephant", "Lion", "Giraffe"];

// Validate Ethereum address format
function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export function TransferDialog({
  isOpen,
  onClose,
  animals,
  onTransfer,
  isTransferring,
  friendAddresses,
  onAddressesChange,
}: TransferDialogProps) {
  const [selectedAnimal, setSelectedAnimal] = useState<number | null>(null);
  const [selectedFence, setSelectedFence] = useState<2 | 3>(2);
  const [step, setStep] = useState<"select" | "confirm" | "warning">("select");

  // Address editing state
  const [isEditingAddresses, setIsEditingAddresses] = useState(false);
  const [editFriend1, setEditFriend1] = useState(friendAddresses.friend1);
  const [editFriend2, setEditFriend2] = useState(friendAddresses.friend2);

  // Get the address for a fence
  const getAddress = (fence: 2 | 3): string => {
    return fence === 2 ? friendAddresses.friend1 : friendAddresses.friend2;
  };

  // Only show animals in fence 1 (your wallet)
  const yourAnimals = animals.filter(a => a.fence === 1);

  const handleSelectAnimal = (tokenId: number) => {
    setSelectedAnimal(tokenId);
    setStep("confirm");
  };

  const handleConfirm = () => {
    setStep("warning");
  };

  const handleFinalTransfer = async () => {
    if (selectedAnimal === null) return;
    await onTransfer(selectedAnimal, selectedFence, getAddress(selectedFence));
    // Reset and close
    setSelectedAnimal(null);
    setStep("select");
    onClose();
  };

  const handleBack = () => {
    if (step === "warning") setStep("confirm");
    else if (step === "confirm") setStep("select");
    else onClose();
  };

  const handleStartEditing = () => {
    setEditFriend1(friendAddresses.friend1);
    setEditFriend2(friendAddresses.friend2);
    setIsEditingAddresses(true);
  };

  const handleSaveAddresses = () => {
    if (isValidAddress(editFriend1) && isValidAddress(editFriend2)) {
      onAddressesChange({
        friend1: editFriend1,
        friend2: editFriend2,
      });
      setIsEditingAddresses(false);
    }
  };

  const handleCancelEditing = () => {
    setEditFriend1(friendAddresses.friend1);
    setEditFriend2(friendAddresses.friend2);
    setIsEditingAddresses(false);
  };

  const selectedAnimalData = animals.find(a => a.tokenId === selectedAnimal);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-slate-900 rounded-xl border-2 border-amber-500/50 p-6 max-w-lg w-full mx-4 shadow-2xl"
        onKeyDown={e => e.stopPropagation()}
        onKeyUp={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="text-4xl">🚚</div>
          <div>
            <h2 className="text-xl font-bold text-amber-400">Ownership Transfer</h2>
            <p className="text-sm text-gray-400">Transfer token ownership to another wallet</p>
          </div>
        </div>

        {/* Step 1: Select Animal */}
        {step === "select" && (
          <div>
            <div className="bg-slate-800 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-semibold text-gray-300 mb-2">🎓 Transferring Ownership</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Transferring a token means changing who owns a specific asset. The{" "}
                <code className="bg-slate-700 px-1 rounded">transferFrom()</code> function updates the registry so a new
                address becomes the verified <code className="bg-slate-700 px-1 rounded">ownerOf(tokenId)</code>. This
                is how tokenized assets can be traded!
              </p>
            </div>

            <h3 className="text-sm font-semibold text-emerald-300 mb-3">Select a token to transfer:</h3>

            {yourAnimals.length === 0 ? (
              <div className="bg-amber-900/30 border border-amber-500/30 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <div className="text-3xl">🚚</div>
                  <div>
                    <p className="text-amber-200 font-medium mb-2">
                      &quot;Hey there, friend! I&apos;d love to help you transfer an animal...&quot;
                    </p>
                    <p className="text-amber-100 text-sm mb-3">
                      &quot;...but it looks like you don&apos;t have any animals in your wallet yet! You&apos;ll need to{" "}
                      <strong>mint an animal first</strong> at the barn before I can transfer it for you.&quot;
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>🏠</span>
                      <span>Visit the mint barn to create your first tokenized animal!</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 mb-4">
                {yourAnimals.map(animal => (
                  <button
                    key={animal.tokenId}
                    onClick={() => handleSelectAnimal(animal.tokenId)}
                    className="flex items-center gap-3 p-3 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-600 hover:border-emerald-500 transition-colors text-left"
                  >
                    <span className="text-3xl">{ANIMAL_EMOJIS[animal.animalType]}</span>
                    <div>
                      <div className="font-medium text-white">{ANIMAL_NAMES[animal.animalType]}</div>
                      <div className="text-xs text-gray-400">Token #{animal.tokenId}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={onClose}
              className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        )}

        {/* Step 2: Choose Destination */}
        {step === "confirm" && selectedAnimalData && (
          <div>
            <div className="bg-emerald-900/30 border border-emerald-500/30 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-semibold text-emerald-300 mb-2">Selected Animal:</h3>
              <div className="flex items-center gap-3">
                <span className="text-4xl">{ANIMAL_EMOJIS[selectedAnimalData.animalType]}</span>
                <div>
                  <div className="font-bold text-white">{selectedAnimalData.nickname}</div>
                  <div className="text-xs text-gray-400">Token ID: #{selectedAnimalData.tokenId}</div>
                </div>
              </div>
            </div>

            <h3 className="text-sm font-semibold text-blue-300 mb-3">Choose destination:</h3>

            {/* Address Editing Mode */}
            {isEditingAddresses ? (
              <div className="space-y-3 mb-4">
                <div className="bg-slate-800 rounded-lg p-3">
                  <label className="block text-xs font-medium text-blue-300 mb-1">Friend #1 Address</label>
                  <input
                    type="text"
                    value={editFriend1}
                    onChange={e => setEditFriend1(e.target.value)}
                    placeholder="0x..."
                    className={`w-full px-3 py-2 bg-slate-900 border rounded-lg text-sm font-mono text-white placeholder-gray-500 focus:outline-none focus:ring-2 ${
                      isValidAddress(editFriend1)
                        ? "border-slate-600 focus:ring-blue-500"
                        : "border-red-500 focus:ring-red-500"
                    }`}
                    onKeyDown={e => e.stopPropagation()}
                  />
                  {!isValidAddress(editFriend1) && editFriend1.length > 0 && (
                    <p className="text-xs text-red-400 mt-1">Invalid address format</p>
                  )}
                </div>

                <div className="bg-slate-800 rounded-lg p-3">
                  <label className="block text-xs font-medium text-purple-300 mb-1">Friend #2 Address</label>
                  <input
                    type="text"
                    value={editFriend2}
                    onChange={e => setEditFriend2(e.target.value)}
                    placeholder="0x..."
                    className={`w-full px-3 py-2 bg-slate-900 border rounded-lg text-sm font-mono text-white placeholder-gray-500 focus:outline-none focus:ring-2 ${
                      isValidAddress(editFriend2)
                        ? "border-slate-600 focus:ring-purple-500"
                        : "border-red-500 focus:ring-red-500"
                    }`}
                    onKeyDown={e => e.stopPropagation()}
                  />
                  {!isValidAddress(editFriend2) && editFriend2.length > 0 && (
                    <p className="text-xs text-red-400 mt-1">Invalid address format</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleCancelEditing}
                    className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveAddresses}
                    disabled={!isValidAddress(editFriend1) || !isValidAddress(editFriend2)}
                    className={`flex-1 py-2 rounded-lg transition-colors text-sm font-medium ${
                      isValidAddress(editFriend1) && isValidAddress(editFriend2)
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                        : "bg-gray-600 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    Save Addresses
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-2 mb-4">
                  <button
                    onClick={() => setSelectedFence(2)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                      selectedFence === 2
                        ? "bg-blue-900/50 border-blue-500"
                        : "bg-slate-800 border-slate-600 hover:border-blue-400"
                    }`}
                  >
                    <div className="text-2xl">👤</div>
                    <div className="text-left flex-1">
                      <div className="font-medium text-white">Friend #1</div>
                      <div className="text-xs text-gray-400 font-mono">
                        {friendAddresses.friend1.slice(0, 10)}...{friendAddresses.friend1.slice(-6)}
                      </div>
                    </div>
                    {selectedFence === 2 && <div className="text-blue-400">✓</div>}
                  </button>

                  <button
                    onClick={() => setSelectedFence(3)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                      selectedFence === 3
                        ? "bg-purple-900/50 border-purple-500"
                        : "bg-slate-800 border-slate-600 hover:border-purple-400"
                    }`}
                  >
                    <div className="text-2xl">👥</div>
                    <div className="text-left flex-1">
                      <div className="font-medium text-white">Friend #2</div>
                      <div className="text-xs text-gray-400 font-mono">
                        {friendAddresses.friend2.slice(0, 10)}...{friendAddresses.friend2.slice(-6)}
                      </div>
                    </div>
                    {selectedFence === 3 && <div className="text-purple-400">✓</div>}
                  </button>
                </div>

                {/* Edit Addresses Button */}
                <button
                  onClick={handleStartEditing}
                  className="w-full py-2 mb-4 bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-gray-300 rounded-lg transition-colors text-sm border border-slate-700 hover:border-slate-600"
                >
                  Edit Friend Addresses
                </button>
              </>
            )}

            {!isEditingAddresses && (
              <div className="flex gap-3">
                <button
                  onClick={handleBack}
                  className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
                >
                  ← Back
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white font-medium rounded-lg transition-colors"
                >
                  Continue →
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Warning & Final Confirmation */}
        {step === "warning" && selectedAnimalData && (
          <div>
            <div className="bg-red-900/30 border border-red-500/50 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-bold text-red-400 mb-2 flex items-center gap-2">
                ⚠️ Ownership Change Warning!
              </h3>
              <ul className="text-xs text-red-200 space-y-2">
                <li className="flex gap-2">
                  <span>•</span>
                  <span>
                    This is <strong>permanent</strong>. The blockchain will record this ownership change forever.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span>•</span>
                  <span>
                    The recipient becomes the verified <code className="bg-red-900 px-1 rounded">ownerOf()</code> this
                    token.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span>•</span>
                  <span>You cannot reverse this. Only the new owner can transfer it back to you.</span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-800 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-semibold text-gray-300 mb-2">🔍 Registry Update:</h3>
              <div className="font-mono text-xs bg-slate-900 p-3 rounded text-green-400">
                <div>transferFrom(</div>
                <div className="pl-4 text-gray-400">
                  from: <span className="text-amber-400">your_address</span>,
                </div>
                <div className="pl-4 text-gray-400">
                  to: <span className="text-blue-400">{selectedFence === 2 ? "friend_1" : "friend_2"}</span>,
                </div>
                <div className="pl-4 text-gray-400">
                  tokenId: <span className="text-emerald-400">{selectedAnimalData.tokenId}</span>
                </div>
                <div>)</div>
              </div>
            </div>

            <div className="bg-amber-900/30 border border-amber-500/30 rounded-lg p-3 mb-4">
              <p className="text-xs text-amber-200">
                <strong>Sending:</strong> {ANIMAL_EMOJIS[selectedAnimalData.animalType]} {selectedAnimalData.nickname}{" "}
                (#{selectedAnimalData.tokenId})
                <br />
                <strong>To:</strong> {selectedFence === 2 ? "Friend #1" : "Friend #2"} (
                {getAddress(selectedFence).slice(0, 10)}...)
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleBack}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handleFinalTransfer}
                disabled={isTransferring}
                className={`flex-1 py-2 font-medium rounded-lg transition-colors ${
                  isTransferring ? "bg-gray-600 text-gray-400 cursor-wait" : "bg-red-600 hover:bg-red-500 text-white"
                }`}
              >
                {isTransferring ? "Transferring..." : "🚚 Confirm Transfer"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
