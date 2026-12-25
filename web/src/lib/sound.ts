import { click003Sound } from "@/lib/click-003";
import { playSound } from "@/lib/sound-engine";

/** Play the mechanical UI tick sound on user interaction. */
export function playClickSound() {
  try {
    void playSound(click003Sound.dataUri, { volume: 0.5 });
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}
