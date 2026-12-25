import type { KeyboardEvent, ReactNode } from 'react';
import type { AssetDefinition } from '../data/assets';

export function BridgeSchematic({
  asset,
  selectedPartId,
  watchPartId,
  onSelect,
  compact = false,
}: {
  asset: AssetDefinition;
  selectedPartId: string;
  watchPartId: string | null;
  onSelect: (partId: string) => void;
  compact?: boolean;
}) {
  const hasPart = (partId: string) => asset.parts.some((part) => part.id === partId);

  function partGroup(
    partId: string,
    title: string,
    x: number,
    y: number,
    width: number,
    height: number,
    drawing: ReactNode,
  ) {
    const active = selectedPartId === partId;
    const watch = watchPartId === partId;
    const status = watch ? 'Watch' : 'Low demo status';
    const keyDown = (event: KeyboardEvent<SVGGElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(partId);
      }
    };

    return (
      <g
        key={`${partId}-${x}`}
        className={`schematic-part${active ? ' is-selected' : ''}${watch ? ' is-watch' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={`${title}, ${status}`}
        aria-pressed={active}
        onClick={() => onSelect(partId)}
        onKeyDown={keyDown}
      >
        {drawing}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          className="schematic-hit"
          aria-hidden="true"
        />
      </g>
    );
  }

  return (
    <figure className={`schematic${compact ? ' schematic--compact' : ''}`}>
      <svg
        className="schematic-svg"
        viewBox="0 0 760 300"
        role="group"
        aria-label={`${asset.shortName} interactive structural diagram`}
      >
        <rect width="760" height="300" rx="14" className="schematic-background" />

        {asset.type === 'bridge' && (
          <>
            <path d="M0 224 C100 210 180 238 280 224 S460 210 560 224 680 238 760 220 V300 H0 Z" className="schematic-water" />
            <path d="M0 249 C100 235 180 263 280 249 S460 235 560 249 680 263 760 245" className="schematic-wave" />
          </>
        )}

        {asset.id === 'atal-setu' && (
          <>
            {partGroup('foundations', 'Piles and foundations', 28, 178, 80, 72, (
              <g className="schematic-element">
                <path d="M49 172 L50 239 M68 172 L69 239 M87 172 L88 239" />
                <path d="M39 239 H98 M44 245 H94" />
              </g>
            ))}
            {partGroup('piers', 'Piers', 112, 142, 90, 100, (
              <g className="schematic-element">
                <path d="M128 145 L135 214 H164 L171 145 Z" />
                <path d="M129 213 H170" />
              </g>
            ))}
            {partGroup('bearings', 'Bearings', 172, 124, 61, 40, (
              <g className="schematic-element">
                <rect x="185" y="130" width="32" height="7" rx="2" />
                <rect x="188" y="138" width="26" height="7" rx="2" />
              </g>
            ))}
            {partGroup('concrete-spans', 'Precast concrete spans', 38, 90, 343, 64, (
              <g className="schematic-deck">
                <rect x="45" y="107" width="326" height="23" rx="3" />
                <path d="M153 107 V130 M262 107 V130" className="schematic-joint" />
                <path d="M47 103 H368" className="schematic-highlight" />
              </g>
            ))}
            {partGroup('steel-deck', 'Orthotropic steel deck', 372, 90, 344, 64, (
              <g className="schematic-deck schematic-deck--steel">
                <rect x="382" y="107" width="326" height="23" rx="3" />
                <path d="M477 107 V130 M573 107 V130 M668 107 V130" className="schematic-joint" />
                <path d="M384 103 H705" className="schematic-highlight" />
              </g>
            ))}
            {partGroup('joints', 'Expansion joints', 326, 102, 62, 42, (
              <g className="schematic-element">
                <path d="M351 104 V131 M358 104 V131" className="schematic-joint-visible" />
              </g>
            ))}
            {partGroup('piers', 'Piers', 274, 142, 92, 100, (
              <g className="schematic-element">
                <path d="M290 145 L297 214 H326 L333 145 Z" />
                <path d="M291 213 H332" />
              </g>
            ))}
            {partGroup('piers', 'Piers', 465, 142, 92, 100, (
              <g className="schematic-element">
                <path d="M481 145 L488 214 H517 L524 145 Z" />
                <path d="M482 213 H523" />
              </g>
            ))}
            {partGroup('piers', 'Piers', 563, 142, 92, 100, (
              <g className="schematic-element">
                <path d="M579 145 L586 214 H615 L622 145 Z" />
                <path d="M580 213 H621" />
              </g>
            ))}
            {partGroup('bearings', 'Bearings', 410, 124, 61, 40, (
              <g className="schematic-element">
                <rect x="423" y="130" width="32" height="7" rx="2" />
                <rect x="426" y="138" width="26" height="7" rx="2" />
              </g>
            ))}
          </>
        )}

        {asset.id === 'sudarshan-setu' && (
          <>
            {partGroup('foundations', 'Foundations', 42, 183, 99, 58, (
              <g className="schematic-element">
                <path d="M64 183 V232 M84 183 V232 M104 183 V232 M58 233 H111" />
              </g>
            ))}
            {partGroup('pylons', 'A-shaped pylons', 290, 40, 185, 176, (
              <g className="schematic-element">
                <path d="M326 210 L365 58 L402 210 M377 58 L414 210 L451 58" />
                <path d="M347 132 H430" />
              </g>
            ))}
            {partGroup('stay-cables', 'Stay cables', 100, 54, 560, 145, (
              <g className="schematic-cables">
                <path d="M366 79 L129 150 M366 79 L173 150 M366 79 L217 150 M366 79 L261 150 M366 79 L305 150" />
                <path d="M410 79 L455 150 M410 79 L499 150 M410 79 L543 150 M410 79 L587 150 M410 79 L631 150" />
              </g>
            ))}
            {partGroup('anchorages', 'Cable anchorages', 102, 135, 560, 46, (
              <g className="schematic-anchorages">
                <circle cx="129" cy="150" r="5" /><circle cx="173" cy="150" r="5" />
                <circle cx="217" cy="150" r="5" /><circle cx="261" cy="150" r="5" />
                <circle cx="305" cy="150" r="5" /><circle cx="455" cy="150" r="5" />
                <circle cx="499" cy="150" r="5" /><circle cx="543" cy="150" r="5" />
                <circle cx="587" cy="150" r="5" /><circle cx="631" cy="150" r="5" />
              </g>
            ))}
            {partGroup('deck', 'Composite bridge deck', 72, 143, 620, 47, (
              <g className="schematic-deck">
                <rect x="81" y="150" width="600" height="18" rx="3" />
                <path d="M81 171 H681" className="schematic-highlight" />
              </g>
            ))}
            {partGroup('bearings-joints', 'Bearings and joints', 320, 166, 112, 48, (
              <g className="schematic-element">
                <rect x="360" y="169" width="22" height="7" rx="2" />
                <rect x="390" y="169" width="22" height="7" rx="2" />
                <path d="M383 149 V171" className="schematic-joint-visible" />
              </g>
            ))}
          </>
        )}

        {asset.type === 'road' && (
          <>
            <rect x="0" y="218" width="760" height="82" className="schematic-earth" />
            {partGroup('subbase', 'Base and sub-base', 75, 178, 610, 52, (
              <g className="schematic-element">
                <rect x="85" y="182" width="590" height="22" rx="4" />
                <rect x="75" y="204" width="610" height="18" rx="4" />
              </g>
            ))}
            {partGroup('pavement', 'Pavement surface', 90, 134, 580, 46, (
              <g className="schematic-deck schematic-deck--steel">
                <rect x="95" y="140" width="570" height="32" rx="4" />
                <path d="M98 140 H662" className="schematic-highlight" />
              </g>
            ))}
            {partGroup('markings', 'Markings and signage', 130, 114, 500, 46, (
              <g className="schematic-element">
                <path d="M160 156 H220 M270 156 H330 M380 156 H440 M490 156 H550" className="schematic-joint-visible" />
                <path d="M605 140 V98" />
                <rect x="591" y="76" width="28" height="22" rx="4" />
              </g>
            ))}
            {partGroup('shoulders', 'Shoulders and kerbs', 34, 146, 692, 46, (
              <g className="schematic-element">
                <rect x="42" y="152" width="48" height="20" rx="3" />
                <rect x="670" y="152" width="48" height="20" rx="3" />
              </g>
            ))}
            {hasPart('road-drainage') && partGroup('road-drainage', 'Roadside drains and culverts', 28, 174, 704, 62, (
              <g className="schematic-cables">
                <path d="M40 176 V210 H72 V176" />
                <path d="M688 176 V210 H720 V176" />
              </g>
            ))}
          </>
        )}

        {asset.type === 'drainage' && (
          <>
            <path d="M0 206 H760 V300 H0 Z" className="schematic-earth" />
            <path d="M135 162 H625 L605 224 H155 Z" className="schematic-water" />
            <path d="M150 178 C230 168 310 188 390 178 S540 168 610 178" className="schematic-wave" />
            {partGroup('channel-lining', 'Channel bed and side lining', 100, 108, 560, 132, (
              <g className="schematic-element">
                <path d="M108 118 L152 226 H608 L652 118" />
                <path d="M124 118 L164 214 H596 L636 118" />
              </g>
            ))}
            {partGroup('silt-trap', 'Silt traps and screens', 210, 140, 130, 88, (
              <g className="schematic-element">
                <rect x="225" y="198" width="98" height="20" rx="3" />
                <path d="M240 144 V200 M258 144 V200 M276 144 V200 M294 144 V200" />
              </g>
            ))}
            {hasPart('inlet-culverts') && partGroup('inlet-culverts', 'Box culverts and inlets', 360, 114, 130, 96, (
              <g className="schematic-deck">
                <rect x="372" y="124" width="106" height="44" rx="4" />
                <path d="M396 134 V162 M454 134 V162" className="schematic-joint" />
              </g>
            ))}
            {partGroup('outfall-gate', 'Outfall and flap gate', 565, 132, 135, 102, (
              <g className="schematic-element">
                <rect x="598" y="144" width="46" height="58" rx="3" />
                <path d="M644 198 L684 220" />
              </g>
            ))}
          </>
        )}

        {!compact && (
          <text x="22" y="280" className="schematic-caption">
            INTERACTIVE SCHEMATIC · NOT TO SCALE · DEMO CONDITION ONLY
          </text>
        )}
      </svg>
      {!compact && (
        <figcaption className="schematic-legend">
          <span><i className="status-dot status-dot--low" /> Low demo risk</span>
          <span><i className="status-dot status-dot--medium" /> Watch · simulated finding</span>
          <span>Select a part to inspect its details</span>
        </figcaption>
      )}
    </figure>
  );
}
