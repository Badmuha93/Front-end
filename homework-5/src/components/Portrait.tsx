import { useState } from "react";
import type { OpponentCard } from "../api";
type PortraitData = Pick<OpponentCard, "name" | "image">;

export default function Portrait({ card }: { card: PortraitData }) {
  const [failedCard, setFailedCard] = useState<PortraitData>();
  if (!card.image || failedCard === card) return null;
  return (
    <img
      className="portrait"
      src={card.image}
      alt={card.name}
      width="64"
      height="64"
      onError={() => setFailedCard(card)}
    />
  );
}
