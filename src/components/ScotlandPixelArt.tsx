import React from 'react';

export type PictishSymbolId = 'salmon' | 'crescent' | 'doubledisc' | 'serpent';

/** Crisp 8-bit pixel-art leather currach boat for the North Channel map trigger */
export function CurrachMapSprite({ className = 'w-11 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 18"
      className={className}
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {/* Tiny emerald pennant / sail */}
      <rect x="11" y="2" width="1" height="8" fill="#4a2b12" />
      <rect x="12" y="2" width="6" height="4" fill="#008c32" />
      <rect x="12" y="3" width="4" height="2" fill="#38c044" />
      <rect x="14" y="3" width="2" height="1" fill="#f8cc28" />
      {/* Tiny red-haired Celtic passenger dot */}
      <rect x="7" y="6" width="3" height="3" fill="#d83808" />
      <rect x="8" y="7" width="2" height="2" fill="#fcd8a8" />
      <rect x="7" y="9" width="3" height="2" fill="#007c2c" />
      {/* Dark outline & curved leather currach hull */}
      <rect x="1" y="9" width="2" height="3" fill="#12100e" />
      <rect x="21" y="9" width="2" height="3" fill="#12100e" />
      <rect x="2" y="10" width="20" height="4" fill="#12100e" />
      <rect x="4" y="13" width="16" height="2" fill="#12100e" />
      <rect x="3" y="10" width="18" height="3" fill="#7c441c" />
      <rect x="4" y="11" width="16" height="1" fill="#a86230" />
      <rect x="5" y="13" width="14" height="1" fill="#522c10" />
      {/* Little wooden oar */}
      <rect x="14" y="11" width="5" height="1" fill="#e0b878" />
      <rect x="18" y="12" width="3" height="2" fill="#c4944e" />
      {/* Pixel water foam wake */}
      <rect x="1" y="15" width="4" height="1" fill="#fcfcfc" />
      <rect x="7" y="15" width="5" height="1" fill="#b8f0ff" />
      <rect x="15" y="15" width="6" height="1" fill="#fcfcfc" />
    </svg>
  );
}

/** Small 8-bit Voyager of Dál Riata bonus badge icon for the main HUD bar */
export function VoyagerBadgeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      <rect x="2" y="1" width="12" height="14" fill="#f8cc28" />
      <rect x="1" y="2" width="14" height="12" fill="#f8cc28" />
      <rect x="3" y="3" width="10" height="10" fill="#0d4a7a" />
      {/* Tiny pixel boat inside blue sea shield */}
      <rect x="7" y="4" width="1" height="4" fill="#fcfcfc" />
      <rect x="8" y="4" width="3" height="3" fill="#38c044" />
      <rect x="4" y="8" width="8" height="2" fill="#7c441c" />
      <rect x="5" y="10" width="6" height="1" fill="#522c10" />
      <rect x="4" y="11" width="8" height="1" fill="#9cf0ff" />
    </svg>
  );
}

/** Friendly 8-bit NES pixel-art Pictish / Scottish Celtic Chieftain portrait */
export function ChieftainPortrait({ className = 'w-16 h-16 sm:w-20 sm:h-20' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {/* Solid NES blue-slate backdrop */}
      <rect x="0" y="0" width="20" height="20" fill="#183452" />
      {/* Broad tartan-emerald shoulders & gold torc brooch */}
      <rect x="2" y="15" width="16" height="5" fill="#12100e" />
      <rect x="3" y="16" width="14" height="4" fill="#007c2c" />
      <rect x="6" y="16" width="2" height="4" fill="#38b83c" />
      <rect x="12" y="16" width="2" height="4" fill="#38b83c" />
      <rect x="3" y="18" width="14" height="1" fill="#10381e" />
      <rect x="9" y="15" width="2" height="2" fill="#f8cc28" />
      {/* Wild ginger hair & braided side locks */}
      <rect x="4" y="2" width="12" height="6" fill="#12100e" />
      <rect x="3" y="4" width="14" height="11" fill="#12100e" />
      <rect x="5" y="3" width="10" height="4" fill="#d84c14" />
      <rect x="6" y="3" width="4" height="2" fill="#fc8430" />
      <rect x="4" y="5" width="3" height="9" fill="#b8380c" />
      <rect x="13" y="5" width="3" height="9" fill="#b8380c" />
      {/* Golden iron-age circlet */}
      <rect x="5" y="5" width="10" height="1" fill="#f8cc28" />
      <rect x="9" y="4" width="2" height="2" fill="#fff09c" />
      {/* Face */}
      <rect x="6" y="6" width="8" height="6" fill="#fcd8a8" />
      {/* Friendly blue Pictish woad cheek swirl stripes */}
      <rect x="6" y="9" width="2" height="1" fill="#3ca0e8" />
      <rect x="12" y="9" width="2" height="1" fill="#3ca0e8" />
      {/* Eyes with bright sparkle */}
      <rect x="7" y="7" width="2" height="2" fill="#12100e" />
      <rect x="11" y="7" width="2" height="2" fill="#12100e" />
      <rect x="7" y="7" width="1" height="1" fill="#fcfcfc" />
      <rect x="11" y="7" width="1" height="1" fill="#fcfcfc" />
      {/* Full cheerful braided ginger beard & moustache */}
      <rect x="5" y="10" width="10" height="5" fill="#d84c14" />
      <rect x="6" y="11" width="8" height="4" fill="#fc8430" />
      <rect x="7" y="13" width="6" height="3" fill="#b8380c" />
      {/* Warm grin inside beard */}
      <rect x="8" y="11" width="4" height="1" fill="#fcfcfc" />
      {/* Cute beard gold beads */}
      <rect x="7" y="15" width="1" height="1" fill="#f8cc28" />
      <rect x="12" y="15" width="1" height="1" fill="#f8cc28" />
    </svg>
  );
}

/** Flat authentic 8-bit NES pixel-art scene of the Scottish rocky shore & hollow stone broch */
export function ScottishBrochScene({ className = 'w-full h-36 sm:h-44' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 82"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {/* Crisp midnight-twilight Highland sky (no gradients) */}
      <rect x="0" y="0" width="240" height="34" fill="#162d54" />
      <rect x="0" y="34" width="240" height="18" fill="#2c5882" />
      <rect x="0" y="52" width="240" height="10" fill="#467da3" />
      {/* Pixel stars & pale moon */}
      <rect x="18" y="8" width="2" height="2" fill="#fff7bd" />
      <rect x="46" y="16" width="2" height="2" fill="#b8d4ff" />
      <rect x="88" y="9" width="2" height="2" fill="#fff7bd" />
      <rect x="148" y="12" width="2" height="2" fill="#b8d4ff" />
      <rect x="206" y="10" width="10" height="10" fill="#fff5b8" />
      <rect x="208" y="12" width="6" height="6" fill="#ffffff" />
      {/* Distant blue Highland ridge */}
      <path d="M0 62 V44 H30 V38 H66 V34 H96 V42 H130 V48 H168 V36 H204 V42 H240 V62 Z" fill="#264759" />
      {/* Sea band */}
      <rect x="0" y="58" width="240" height="24" fill="#124e78" />
      <rect x="6" y="62" width="12" height="2" fill="#5ec4e8" />
      <rect x="34" y="66" width="16" height="2" fill="#9cf0ff" />
      <rect x="18" y="72" width="14" height="2" fill="#5ec4e8" />
      <rect x="200" y="64" width="18" height="2" fill="#5ec4e8" />
      {/* Rocky Scottish cliff headland */}
      <path d="M74 82 V64 H88 V54 H116 V48 H194 V54 H222 V66 H240 V82 Z" fill="#4c5257" />
      <rect x="88" y="54" width="28" height="6" fill="#6a7178" />
      <rect x="116" y="48" width="78" height="6" fill="#2a753a" />
      <rect x="194" y="54" width="28" height="4" fill="#2a753a" />
      {/* Heather blossom pixel flecks */}
      <rect x="122" y="47" width="4" height="2" fill="#a855b5" />
      <rect x="184" y="47" width="5" height="2" fill="#a855b5" />
      <rect x="206" y="52" width="4" height="2" fill="#a855b5" />
      {/* Iconic Tall Circular Hollow Stone BROCH Tower */}
      <rect x="136" y="14" width="40" height="36" fill="#26292b" />
      <rect x="138" y="16" width="36" height="34" fill="#82888c" />
      {/* Tapered stone upper wall */}
      <rect x="140" y="10" width="32" height="6" fill="#26292b" />
      <rect x="142" y="12" width="28" height="4" fill="#9aa0a6" />
      {/* Vertical sunlit face & stone courses */}
      <rect x="140" y="16" width="10" height="34" fill="#9ea5ab" />
      <rect x="164" y="16" width="10" height="34" fill="#63696e" />
      <rect x="138" y="22" width="36" height="1" fill="#4a4f54" />
      <rect x="138" y="30" width="36" height="1" fill="#4a4f54" />
      <rect x="138" y="38" width="36" height="1" fill="#4a4f54" />
      {/* Battlement / dry-stone rim notches */}
      <rect x="142" y="10" width="4" height="2" fill="#82888c" />
      <rect x="150" y="10" width="4" height="2" fill="#82888c" />
      <rect x="158" y="10" width="4" height="2" fill="#82888c" />
      <rect x="166" y="10" width="4" height="2" fill="#82888c" />
      {/* Warm hearth firelight inside low doorway & upper slit */}
      <rect x="152" y="40" width="8" height="10" fill="#1e1b18" />
      <rect x="154" y="43" width="4" height="7" fill="#f8a028" />
      <rect x="155" y="45" width="2" height="5" fill="#fff09c" />
      <rect x="154" y="24" width="4" height="5" fill="#1e1b18" />
      <rect x="155" y="25" width="2" height="3" fill="#f8a028" />
      {/* Warm smoke curling upward */}
      <rect x="156" y="4" width="4" height="2" fill="#d8e2f0" />
      <rect x="161" y="1" width="5" height="2" fill="#a8b8d0" />
      {/* Moored currach resting near the shingle shore on the left */}
      <rect x="44" y="68" width="24" height="4" fill="#7c441c" />
      <rect x="46" y="71" width="20" height="2" fill="#522c10" />
      <rect x="55" y="60" width="1" height="8" fill="#4a2b12" />
      <rect x="56" y="61" width="6" height="4" fill="#008c32" />
      <rect x="42" y="72" width="28" height="2" fill="#fcfcfc" />
    </svg>
  );
}

/** Crisp NES pixel-art Pictish carving symbols for the Peace Stone activity */
export function PictishSymbolIcon({
  symbol,
  color = '#fff4c2',
  className = 'w-12 h-12',
}: {
  symbol: PictishSymbolId;
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {symbol === 'salmon' && (
        <>
          {/* Leaping Highland Salmon */}
          <rect x="5" y="10" width="12" height="5" fill={color} />
          <rect x="7" y="8" width="8" height="2" fill={color} />
          <rect x="8" y="15" width="6" height="2" fill={color} />
          <rect x="17" y="11" width="3" height="3" fill={color} />
          <rect x="19" y="9" width="2" height="2" fill={color} />
          <rect x="19" y="14" width="2" height="2" fill={color} />
          <rect x="3" y="11" width="2" height="3" fill={color} />
          {/* Dorsal fin & eye */}
          <rect x="10" y="6" width="3" height="2" fill={color} />
          <rect x="5" y="11" width="2" height="2" fill="#182026" />
          {/* Scale notches */}
          <rect x="9" y="11" width="1" height="2" fill="#182026" />
          <rect x="12" y="11" width="1" height="2" fill="#182026" />
          <rect x="15" y="11" width="1" height="2" fill="#182026" />
        </>
      )}
      {symbol === 'crescent' && (
        <>
          {/* Pictish Crescent & V-Rod */}
          <rect x="4" y="13" width="16" height="3" fill={color} />
          <rect x="5" y="11" width="14" height="2" fill={color} />
          <rect x="6" y="9" width="12" height="2" fill={color} />
          {/* Cut inner crescent arch */}
          <rect x="8" y="13" width="8" height="3" fill="#2c3238" />
          <rect x="9" y="12" width="6" height="2" fill="#2c3238" />
          {/* Crisp V-Rod crossing upward */}
          <rect x="11" y="14" width="2" height="4" fill={color} />
          <rect x="9" y="10" width="2" height="4" fill={color} />
          <rect x="13" y="10" width="2" height="4" fill={color} />
          <rect x="7" y="6" width="2" height="4" fill={color} />
          <rect x="15" y="6" width="2" height="4" fill={color} />
          <rect x="5" y="4" width="3" height="2" fill={color} />
          <rect x="16" y="4" width="3" height="2" fill={color} />
        </>
      )}
      {symbol === 'doubledisc' && (
        <>
          {/* Pictish Double Disc joined like twin shields */}
          <rect x="2" y="8" width="8" height="8" fill={color} />
          <rect x="3" y="7" width="6" height="10" fill={color} />
          <rect x="14" y="8" width="8" height="8" fill={color} />
          <rect x="15" y="7" width="6" height="10" fill={color} />
          {/* Twin center holes */}
          <rect x="4" y="10" width="4" height="4" fill="#2c3238" />
          <rect x="5" y="11" width="2" height="2" fill={color} />
          <rect x="16" y="10" width="4" height="4" fill="#2c3238" />
          <rect x="17" y="11" width="2" height="2" fill={color} />
          {/* Twin connecting bridge bars */}
          <rect x="9" y="10" width="6" height="2" fill={color} />
          <rect x="9" y="13" width="6" height="2" fill={color} />
        </>
      )}
      {symbol === 'serpent' && (
        <>
          {/* Coiled Sea Serpent decoy */}
          <rect x="4" y="6" width="12" height="3" fill={color} />
          <rect x="14" y="8" width="3" height="6" fill={color} />
          <rect x="6" y="12" width="10" height="3" fill={color} />
          <rect x="6" y="14" width="3" height="5" fill={color} />
          <rect x="8" y="17" width="10" height="3" fill={color} />
          <rect x="4" y="7" width="2" height="2" fill="#182026" />
        </>
      )}
    </svg>
  );
}
