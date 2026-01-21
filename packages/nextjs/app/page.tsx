"use client";

import Link from "next/link";
import type { NextPage } from "next";
import { useAccount } from "wagmi";

const Home: NextPage = () => {
  const { isConnected } = useAccount();

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-950 flex items-center justify-center">
      <div className="text-center px-4 max-w-3xl">
        {/* Title */}
        <div className="mb-8">
          <h1 className="text-5xl md:text-7xl font-bold mb-4">
            <span className="bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-400 text-transparent bg-clip-text">
              Safari Token Ranch
            </span>
          </h1>
          <h2 className="text-2xl md:text-3xl text-emerald-200 font-medium">Learn Asset Tokenization Through Play</h2>
        </div>

        {/* Description */}
        <p className="text-lg text-gray-400 mb-12 leading-relaxed">
          Discover how real-world assets become blockchain tokens.
          <br />
          Tokenize safari animals, transfer ownership,
          <br />
          and master the ERC-721 standard.
        </p>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-slate-900/50 backdrop-blur rounded-xl p-6 border border-emerald-500/20">
            <div className="text-3xl mb-3">🔗</div>
            <h3 className="text-lg font-semibold text-emerald-200 mb-2">Asset Tokenization</h3>
            <p className="text-sm text-gray-400">
              Convert animals into unique digital tokens with verifiable ownership on the blockchain
            </p>
          </div>
          <div className="bg-slate-900/50 backdrop-blur rounded-xl p-6 border border-emerald-500/20">
            <div className="text-3xl mb-3">📜</div>
            <h3 className="text-lg font-semibold text-emerald-200 mb-2">Token Registry</h3>
            <p className="text-sm text-gray-400">
              Deploy your own ERC-721 registry to track and verify asset ownership
            </p>
          </div>
          <div className="bg-slate-900/50 backdrop-blur rounded-xl p-6 border border-emerald-500/20">
            <div className="text-3xl mb-3">🔄</div>
            <h3 className="text-lg font-semibold text-emerald-200 mb-2">Ownership Transfer</h3>
            <p className="text-sm text-gray-400">
              Transfer specific tokenized assets between wallets with full blockchain verification
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="space-y-4">
          <Link
            href="/game"
            className="inline-block px-12 py-4 bg-gradient-to-r from-emerald-600 to-amber-600 hover:from-emerald-500 hover:to-amber-500 text-white text-xl font-bold rounded-xl shadow-lg shadow-emerald-500/25 transition-all hover:scale-105"
          >
            🦓 Start Safari
          </Link>

          <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
            <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-yellow-500 animate-pulse"}`} />
            {isConnected ? "Wallet connected" : "Connect wallet to begin"}
          </div>
        </div>

        {/* Footer Links */}
        <div className="mt-16 flex justify-center gap-8 text-sm text-gray-500">
          <Link href="/debug" className="hover:text-emerald-400 transition-colors">
            🔧 Debug Contracts
          </Link>
          <Link href="/blockexplorer" className="hover:text-emerald-400 transition-colors">
            🔍 Block Explorer
          </Link>
          <a
            href="https://speedrunethereum.com/challenge/token-vendor"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-emerald-400 transition-colors"
          >
            📚 SpeedRunEthereum
          </a>
        </div>
      </div>
    </div>
  );
};

export default Home;
