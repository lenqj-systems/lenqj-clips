import type { CSSProperties, ReactNode } from 'react'
import type { MapZone } from '../config/games/types'
import { cx } from './cx'
import styles from './MapPlan.module.css'

/** Something drawn on the plan: a kill, a death. The area that uses the plan gives it its look. */
export interface MapMarker {
  id: string
  /** Where it sits, in % of the plan's width and height. */
  x: number
  y: number
  className?: string
  /** For a marker that can be picked: its name, read out, and what picking it does. */
  label?: string
  pressed?: boolean
  onSelect?: () => void
}

interface MapPlanProps {
  /** The map's name, read out: "Inferno". */
  label: string
  zones: readonly MapZone[]
  /** The picked area's id: it is drawn in Bone Ink. */
  picked?: string
  /** Areas become buttons when they can be picked. */
  onPick?: (zoneId: string) => void
  /** How a picked-able area is read out, e.g. "Banana, 30 kills". Defaults to its name. */
  zoneLabel?: (zone: MapZone) => string
  /** 'all' names every area its name fits in, and the picked one; 'picked' only that one (phones, where names would crowd). */
  names?: 'all' | 'picked'
  markers?: readonly MapMarker[]
  /** Anything else to draw over the plan, positioned by the caller. */
  children?: ReactNode
  className?: string
}

const at = (x: number, y: number): CSSProperties => ({ left: `${x}%`, top: `${y}%` })

/**
 * A map drawn as its areas, the same on every screen that shows where things happened: stats
 * (where you kill) and Studio (kills picked on the map). Geometry comes from the game's config.
 */
export function MapPlan({ label, zones, picked, onPick, zoneLabel, names = 'all', markers = [], children, className }: MapPlanProps) {
  return (
    <div className={cx(styles.plan, names === 'picked' && styles.compact, className)} role="group" aria-label={label}>
      {zones.map((zone) => {
        const box: CSSProperties = { ...at(zone.x, zone.y), width: `${zone.w}%`, height: `${zone.h}%` }
        const on = zone.id === picked
        return onPick ? (
          <button
            key={zone.id}
            type="button"
            className={styles.zone}
            style={box}
            aria-pressed={on}
            aria-label={zoneLabel?.(zone) ?? zone.name}
            onClick={() => onPick(zone.id)}
          />
        ) : (
          <span key={zone.id} className={styles.zone} style={box} data-on={on || undefined} aria-hidden="true" />
        )
      })}
      <div className={styles.layer}>
        {markers.map((marker) =>
          marker.onSelect ? (
            <button
              key={marker.id}
              type="button"
              className={cx(styles.marker, marker.className)}
              style={at(marker.x, marker.y)}
              aria-label={marker.label}
              aria-pressed={marker.pressed}
              onClick={marker.onSelect}
            />
          ) : (
            <span key={marker.id} className={cx(styles.marker, marker.className)} style={at(marker.x, marker.y)} aria-hidden="true" />
          ),
        )}
      </div>
      <div className={styles.names} aria-hidden="true">
        {zones
          .filter((zone) => names === 'all' || zone.id === picked)
          .map((zone) =>
            zone.id === picked ? (
              <span key={zone.id} className={styles.nameOn} style={at(zone.x, zone.y)}>
                {zone.name}
              </span>
            ) : (
              <span key={zone.id} className={styles.name} style={{ ...at(zone.x, zone.y), width: `${zone.w}%` }}>
                <span>{zone.name}</span>
              </span>
            ),
          )}
      </div>
      {children}
    </div>
  )
}
