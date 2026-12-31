import React from 'react';
import { RpgLocationId } from './rpgData';

/** Crisp 8-bit NES pixel-art Relic icons for all 12 Locations' glowing Relic cards & HUD */
export function RelicPixelIcon({
  locationId,
  className = 'w-14 h-14',
}: {
  locationId: RpgLocationId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {locationId === 'roundhouse' && (
        <>
          {/* Hearth Cauldron: bronze hanging pot with glowing orange embers */}
          <rect x="7" y="4" width="10" height="2" fill="#f8cc28" />
          <rect x="6" y="6" width="2" height="4" fill="#d99a1e" />
          <rect x="16" y="6" width="2" height="4" fill="#d99a1e" />
          <rect x="5" y="9" width="14" height="10" fill="#26160c" />
          <rect x="6" y="10" width="12" height="8" fill="#8f4d20" />
          <rect x="7" y="11" width="4" height="5" fill="#d97b38" />
          <rect x="6" y="9" width="12" height="2" fill="#f8cc28" />
          <rect x="8" y="19" width="8" height="2" fill="#ff6b2b" />
          <rect x="10" y="18" width="4" height="2" fill="#ffe066" />
        </>
      )}

      {locationId === 'druids_gate' && (
        <>
          {/* Ogham Oak Staff: carved oak staff topped with glowing emerald leaf orb */}
          <rect x="10" y="8" width="4" height="14" fill="#301a0c" />
          <rect x="11" y="9" width="2" height="12" fill="#8c5326" />
          <rect x="10" y="13" width="3" height="1" fill="#f8cc28" />
          <rect x="11" y="15" width="3" height="1" fill="#f8cc28" />
          <rect x="10" y="17" width="3" height="1" fill="#f8cc28" />
          <rect x="7" y="3" width="10" height="7" fill="#10381e" />
          <rect x="8" y="4" width="8" height="5" fill="#2eb84d" />
          <rect x="10" y="5" width="4" height="3" fill="#a8ff9e" />
        </>
      )}

      {locationId === 'hill_of_tara' && (
        <>
          {/* Golden Torc of Tara: twisted gold Celtic neck ring with flared terminals */}
          <rect x="5" y="4" width="14" height="15" fill="#4f2f04" />
          <rect x="4" y="6" width="16" height="11" fill="#4f2f04" />
          <rect x="6" y="5" width="12" height="13" fill="#f8cc28" />
          <rect x="5" y="7" width="14" height="9" fill="#f8cc28" />
          <rect x="8" y="7" width="8" height="9" fill="#0d0d1a" />
          <rect x="9" y="14" width="6" height="6" fill="#0d0d1a" />
          <rect x="7" y="16" width="3" height="4" fill="#fff5b8" />
          <rect x="14" y="16" width="3" height="4" fill="#fff5b8" />
          <rect x="7" y="5" width="4" height="2" fill="#fff9d6" />
        </>
      )}

      {locationId === 'newgrange' && (
        <>
          {/* Solstice Sunstone: carved white-gold quartz orb with glowing triple ray */}
          <rect x="11" y="1" width="2" height="3" fill="#fff5b8" />
          <rect x="11" y="20" width="2" height="3" fill="#fff5b8" />
          <rect x="1" y="11" width="3" height="2" fill="#fff5b8" />
          <rect x="20" y="11" width="3" height="2" fill="#fff5b8" />
          <rect x="4" y="4" width="2" height="2" fill="#f8cc28" />
          <rect x="18" y="4" width="2" height="2" fill="#f8cc28" />
          <rect x="4" y="18" width="2" height="2" fill="#f8cc28" />
          <rect x="18" y="18" width="2" height="2" fill="#f8cc28" />
          <rect x="6" y="5" width="12" height="14" fill="#5c3807" />
          <rect x="5" y="6" width="14" height="12" fill="#5c3807" />
          <rect x="7" y="6" width="10" height="12" fill="#f8cc28" />
          <rect x="6" y="7" width="12" height="10" fill="#f8cc28" />
          <rect x="8" y="8" width="8" height="8" fill="#fff3b0" />
          <rect x="10" y="10" width="4" height="4" fill="#d98c16" />
          <rect x="11" y="11" width="2" height="2" fill="#fff9d6" />
        </>
      )}

      {locationId === 'causeway' && (
        <>
          {/* Basalt Hammer: hexagonal Causeway stone head on oak handle */}
          <rect x="10" y="11" width="4" height="11" fill="#2b180b" />
          <rect x="11" y="12" width="2" height="9" fill="#a86832" />
          <rect x="10" y="19" width="4" height="2" fill="#f8cc28" />
          <rect x="4" y="4" width="16" height="9" fill="#1e2226" />
          <rect x="6" y="3" width="12" height="11" fill="#1e2226" />
          <rect x="5" y="5" width="14" height="7" fill="#68727c" />
          <rect x="7" y="4" width="10" height="9" fill="#7c8791" />
          <rect x="6" y="5" width="6" height="3" fill="#b4c0cc" />
          <rect x="11" y="5" width="2" height="7" fill="#f8cc28" />
          <rect x="10" y="7" width="4" height="2" fill="#fff5b8" />
        </>
      )}

      {locationId === 'navan' && (
        <>
          {/* Red Branch Shield: crimson-and-gold round Celtic boss shield */}
          <rect x="5" y="3" width="14" height="18" fill="#26120c" />
          <rect x="3" y="5" width="18" height="14" fill="#26120c" />
          <rect x="6" y="4" width="12" height="16" fill="#f8cc28" />
          <rect x="4" y="6" width="16" height="12" fill="#f8cc28" />
          <rect x="7" y="6" width="10" height="12" fill="#b8291d" />
          <rect x="6" y="7" width="12" height="10" fill="#d93829" />
          <rect x="11" y="6" width="2" height="12" fill="#248c3e" />
          <rect x="6" y="11" width="12" height="2" fill="#248c3e" />
          <rect x="9" y="9" width="6" height="6" fill="#5c3807" />
          <rect x="10" y="10" width="4" height="4" fill="#f8cc28" />
          <rect x="10" y="10" width="2" height="2" fill="#fff9cc" />
        </>
      )}

      {locationId === 'dun' && (
        <>
          {/* Aran Sea Cloak: emerald woven wool mantle with sea-wave hem & gold brooch */}
          <rect x="7" y="3" width="10" height="4" fill="#10381e" />
          <rect x="5" y="6" width="14" height="13" fill="#10381e" />
          <rect x="4" y="13" width="16" height="8" fill="#10381e" />
          <rect x="8" y="4" width="8" height="3" fill="#248c3e" />
          <rect x="6" y="7" width="12" height="12" fill="#248c3e" />
          <rect x="5" y="13" width="14" height="6" fill="#1d7533" />
          <rect x="7" y="8" width="4" height="9" fill="#44c45c" />
          <rect x="5" y="18" width="14" height="2" fill="#5ec4e8" />
          <rect x="6" y="17" width="3" height="1" fill="#b8f0ff" />
          <rect x="11" y="17" width="3" height="1" fill="#b8f0ff" />
          <rect x="16" y="17" width="2" height="1" fill="#b8f0ff" />
          <rect x="10" y="6" width="4" height="4" fill="#5c3807" />
          <rect x="11" y="7" width="2" height="2" fill="#f8cc28" />
        </>
      )}

      {locationId === 'uisneach' && (
        <>
          {/* Bealtaine Torch: oak & bronze torch blazing with roaring May fire */}
          <rect x="10" y="12" width="4" height="10" fill="#3a200d" />
          <rect x="11" y="13" width="2" height="8" fill="#9c5c28" />
          <rect x="8" y="10" width="8" height="3" fill="#d99a1e" />
          <rect x="9" y="11" width="6" height="1" fill="#fff5b8" />
          <rect x="7" y="5" width="10" height="6" fill="#e63e1e" />
          <rect x="9" y="2" width="6" height="5" fill="#e63e1e" />
          <rect x="8" y="5" width="8" height="5" fill="#ff8a2b" />
          <rect x="10" y="3" width="4" height="6" fill="#ffe066" />
          <rect x="11" y="6" width="2" height="3" fill="#ffffff" />
        </>
      )}

      {locationId === 'rathcroghan' && (
        <>
          {/* Samhain Lantern: iron & amethyst Otherworld flame lantern */}
          <rect x="9" y="2" width="6" height="2" fill="#c0c8d4" />
          <rect x="7" y="4" width="10" height="3" fill="#46345c" />
          <rect x="6" y="7" width="12" height="11" fill="#2c1d3d" />
          <rect x="8" y="8" width="8" height="9" fill="#9a5cff" />
          <rect x="9" y="9" width="6" height="7" fill="#e0b8ff" />
          <rect x="11" y="10" width="2" height="5" fill="#ffffff" />
          <rect x="11" y="7" width="2" height="11" fill="#46345c" />
          <rect x="7" y="18" width="10" height="3" fill="#46345c" />
          <rect x="8" y="19" width="8" height="1" fill="#f8cc28" />
        </>
      )}

      {locationId === 'grianan' && (
        <>
          {/* Aileach Sun Brooch: penannular Celtic ring brooch with amber gem & pin */}
          <rect x="5" y="5" width="14" height="14" fill="#543207" />
          <rect x="6" y="6" width="12" height="12" fill="#f4c64f" />
          <rect x="8" y="8" width="8" height="8" fill="#0d0d1a" />
          <rect x="10" y="15" width="4" height="4" fill="#0d0d1a" />
          {/* Diagonal gold cloak pin */}
          <rect x="11" y="2" width="2" height="19" fill="#fff5b8" />
          <rect x="10" y="4" width="4" height="3" fill="#e65a1e" />
          <rect x="7" y="15" width="3" height="3" fill="#ff9436" />
          <rect x="14" y="15" width="3" height="3" fill="#ff9436" />
        </>
      )}

      {locationId === 'croagh' && (
        <>
          {/* Lughnasadh Spear: shining golden spearhead with harvest ribbon */}
          <rect x="11" y="2" width="2" height="20" fill="#5c360b" />
          <rect x="11" y="11" width="2" height="11" fill="#a86832" />
          <rect x="10" y="3" width="4" height="8" fill="#f8cc28" />
          <rect x="9" y="5" width="6" height="5" fill="#f8cc28" />
          <rect x="11" y="2" width="2" height="8" fill="#fff9cc" />
          <rect x="9" y="11" width="6" height="2" fill="#e63e1e" />
          <rect x="14" y="12" width="3" height="3" fill="#f8cc28" />
          <rect x="7" y="12" width="3" height="3" fill="#248c3e" />
        </>
      )}

      {locationId === 'cashel' && (
        <>
          {/* Cashel High Cross: iconic ringed Irish stone High Cross */}
          <rect x="8" y="4" width="8" height="8" fill="#3a4c59" />
          <rect x="9" y="5" width="6" height="6" fill="#90e0ef" />
          <rect x="10" y="6" width="4" height="4" fill="#0d0d1a" />
          {/* Vertical shaft */}
          <rect x="10" y="2" width="4" height="18" fill="#4f6370" />
          <rect x="11" y="3" width="2" height="16" fill="#dceaf2" />
          {/* Horizontal cross arms */}
          <rect x="5" y="6" width="14" height="4" fill="#4f6370" />
          <rect x="6" y="7" width="12" height="2" fill="#dceaf2" />
          {/* Central gold knot boss */}
          <rect x="10" y="6" width="4" height="4" fill="#f8cc28" />
          <rect x="11" y="7" width="2" height="2" fill="#fff9d6" />
          {/* Stepped stone plinth */}
          <rect x="7" y="19" width="10" height="3" fill="#6b7f8c" />
          <rect x="8" y="18" width="8" height="2" fill="#b4c8d4" />
        </>
      )}
    </svg>
  );
}
