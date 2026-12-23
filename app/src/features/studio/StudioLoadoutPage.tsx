import { useState } from 'react'
import { useSessionState } from '../../app/session'
import { useAdapter } from '../../data/hooks'
import type { LoadoutSlot } from '../../domain/studio'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { useFailed } from '../../parts/useFailed'
import { Chips } from '../../ui/Chips'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { useLoadout } from './hooks'
import parts from './parts/parts.module.css'
import { StudioFrame } from './parts/StudioFrame'
import styles from './Studio.module.css'

/** Two columns, the first half of the groups in the first (one column on a phone, by CSS). */
const columns = <T,>(groups: readonly T[]): T[][] => {
  const half = Math.ceil(groups.length / 2)
  return [groups.slice(0, half), groups.slice(half)]
}

/** The skins videos show when Skins is set to My loadout. */
export default function StudioLoadoutPage() {
  const { session } = useSessionState()
  const loadout = useLoadout()
  const adapter = useAdapter()
  const failed = useFailed()
  /** The one item whose skins are open. */
  const [open, setOpen] = useState<string>()
  if (!session) return null

  const picks = loadout.data?.picks ?? {}
  const any = Object.keys(picks).length > 0
  const pick = (slot: LoadoutSlot, skin: string) =>
    adapter.studio.setLoadoutSkin(slot.id, skin === slot.options[0] ? undefined : skin).catch(failed('That didn’t save. Try again.'))

  return (
    <StudioFrame intro="Your videos show these when Skins is set to My loadout.">
      {loadout.error !== undefined && !loadout.data && <DidNotLoad what="Your loadout" retry={loadout.retry} />}
      {loadout.data && (
        <>
          <div className={styles.loadout}>
            {columns(loadout.data.groups).map((column, c) => (
              <div key={c} className={styles.loadoutColumn}>
                {column.map((group) => (
                  <section key={group.name} aria-label={group.name} className={styles.loadoutGroup}>
                    <h2 className={styles.loadoutTitle}>{group.name}</h2>
                    <ul className={styles.loadoutList}>
                      {group.slots.map((slot) => {
                        const current = picks[slot.id] ?? slot.options[0] ?? ''
                        const shown = open === slot.id
                        return (
                          <li key={slot.id}>
                            <button
                              type="button"
                              className={styles.loadoutRow}
                              aria-expanded={shown}
                              aria-controls={shown ? `skins-${slot.id}` : undefined}
                              onClick={() => setOpen(shown ? undefined : slot.id)}
                            >
                              <span className={styles.loadoutText}>
                                <span className={styles.loadoutName}>{slot.name}</span>{' '}
                                <span className={styles.loadoutSkin} data-default={current === slot.options[0] || undefined}>
                                  {current}
                                </span>
                              </span>
                              <Icon name={shown ? 'up' : 'down'} size={18} />
                            </button>
                            {shown && (
                              <div id={`skins-${slot.id}`} className={styles.loadoutSkins}>
                                <Chips
                                  label={slot.name}
                                  options={slot.options.map((option) => ({ value: option, label: option }))}
                                  value={current}
                                  onChange={(skin) => void pick(slot, skin)}
                                  className={styles.smallChips}
                                />
                              </div>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            ))}
          </div>
          {any && (
            <button
              type="button"
              className={cx(parts.textButton, styles.loadoutReset)}
              onClick={() => {
                setOpen(undefined)
                void adapter.studio.resetLoadout()
              }}
            >
              <Icon name="reset" size={16} />
              Back to default
            </button>
          )}
        </>
      )}
    </StudioFrame>
  )
}
