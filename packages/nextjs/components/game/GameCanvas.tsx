"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { gameConfig } from "./config";
import type { AnimalData, AnimalType, NPCInteractionEvent, SafariScene } from "./scenes/SafariScene";
import type Phaser from "phaser";

interface GameCanvasProps {
  onNPCInteract?: (event: NPCInteractionEvent) => void;
  isPaused?: boolean;
}

export interface GameCanvasRef {
  spawnAnimal: (data: AnimalData) => void;
  transferAnimal: (tokenId: number, toFence: 1 | 2 | 3) => Promise<void>;
  updateFenceLabels: (fence1Label: string, fence2Label: string) => void;
  getAnimalCounts: () => { fence1: number; fence2: number };
  isReady: () => boolean;
  setCampusDeployed: (deployed: boolean, address?: string) => void;
  isCampusDeployed: () => boolean;
  clearAnimals: () => void;
}

export const GameCanvas = forwardRef<GameCanvasRef, GameCanvasProps>(function GameCanvas(
  { onNPCInteract, isPaused = false },
  ref,
) {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SafariScene | null>(null);

  // Expose methods to parent component
  useImperativeHandle(
    ref,
    () => ({
      spawnAnimal: (data: AnimalData) => {
        console.log("[GameCanvas] spawnAnimal called:", data, "sceneRef:", !!sceneRef.current);
        if (sceneRef.current) {
          sceneRef.current.spawnAnimal(data);
        } else {
          console.warn("[GameCanvas] Scene not ready, cannot spawn animal");
        }
      },
      transferAnimal: async (tokenId: number, toFence: 1 | 2 | 3) => {
        console.log("[GameCanvas] transferAnimal called:", tokenId, "->", toFence, "sceneRef:", !!sceneRef.current);
        if (sceneRef.current) {
          await sceneRef.current.transferAnimal(tokenId, toFence);
        } else {
          console.warn("[GameCanvas] Scene not ready, cannot transfer animal");
        }
      },
      updateFenceLabels: (fence1Label: string, fence2Label: string) => {
        if (sceneRef.current) {
          sceneRef.current.updateFenceLabels(fence1Label, fence2Label);
        }
      },
      getAnimalCounts: () => {
        if (sceneRef.current) {
          return sceneRef.current.getAnimalCounts();
        }
        return { fence1: 0, fence2: 0 };
      },
      isReady: () => {
        return sceneRef.current !== null;
      },
      setCampusDeployed: (deployed: boolean, address?: string) => {
        console.log("[GameCanvas] setCampusDeployed called:", deployed, address);
        if (sceneRef.current) {
          sceneRef.current.setCampusDeployed(deployed, address);
        } else {
          console.warn("[GameCanvas] Scene not ready, cannot set campus deployed");
        }
      },
      isCampusDeployed: () => {
        if (sceneRef.current) {
          return sceneRef.current.isCampusDeployed();
        }
        return false;
      },
      clearAnimals: () => {
        console.log("[GameCanvas] clearAnimals called");
        if (sceneRef.current) {
          sceneRef.current.clearAnimals();
        } else {
          console.warn("[GameCanvas] Scene not ready, cannot clear animals");
        }
      },
    }),
    [],
  );

  useEffect(() => {
    // Only run on client
    if (typeof window === "undefined") return;

    let isMounted = true;

    const initGame = async () => {
      const Phaser = await import("phaser");
      const { SafariScene } = await import("./scenes/SafariScene");

      if (!isMounted || gameRef.current) return;

      const config: Phaser.Types.Core.GameConfig = {
        ...gameConfig,
        parent: containerRef.current || "game-container",
        scene: [SafariScene],
      };

      gameRef.current = new Phaser.Game(config);

      // Wait for scene to be ready before setting up handler
      gameRef.current.events.once("ready", () => {
        if (gameRef.current && isMounted) {
          const scene = gameRef.current.scene.getScene("SafariScene") as SafariScene;
          sceneRef.current = scene;
        }
      });

      // Also try after a short delay as fallback
      setTimeout(() => {
        if (gameRef.current && isMounted && !sceneRef.current) {
          const scene = gameRef.current.scene.getScene("SafariScene") as SafariScene;
          sceneRef.current = scene;
        }
      }, 500);
    };

    initGame();

    return () => {
      isMounted = false;
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
        sceneRef.current = null;
      }
    };
  }, []); // Only initialize once - handler updates are done in separate effect

  // Handle pause state
  useEffect(() => {
    if (gameRef.current) {
      const scene = gameRef.current.scene.getScene("SafariScene") as SafariScene;
      if (isPaused) {
        gameRef.current.scene.pause("SafariScene");
        if (scene?.setKeyboardEnabled) {
          scene.setKeyboardEnabled(false);
        }
      } else {
        gameRef.current.scene.resume("SafariScene");
        if (scene?.setKeyboardEnabled) {
          scene.setKeyboardEnabled(true);
        }
      }
    }
  }, [isPaused]);

  // Update interaction handler when it changes - poll until scene is ready
  useEffect(() => {
    if (!onNPCInteract) return;

    // Try immediately if scene is ready
    if (sceneRef.current) {
      sceneRef.current.setNPCInteractHandler(onNPCInteract);
      return;
    }

    // Otherwise poll until scene is ready
    const interval = setInterval(() => {
      if (sceneRef.current) {
        sceneRef.current.setNPCInteractHandler(onNPCInteract);
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [onNPCInteract]);

  return (
    <div
      ref={containerRef}
      id="game-container"
      className="rounded-lg overflow-hidden shadow-2xl border-2 border-emerald-500/30"
      style={{ width: 800, height: 600 }}
    />
  );
});

// Re-export types for convenience
export type { NPCInteractionEvent, AnimalData, AnimalType };
