import { useSessionState } from '../../app/session'
import { useAdapter } from '../../data/hooks'
import type { LoadoutSlot } from '../../domain/studio'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { Menu } from '../../ui/Menu'
import { useNotice } from '../../ui/notice'
import { useDrafts, useLoadout } from './hooks'
import { FreeCounter } from './parts/FreeCounter'
import parts from './parts/parts.module.css'
import { StudioNav } from './parts/StudioNav'
import styles from './Studio.module.css'

/** The skins videos show when Skins is set to My loadout. */
export default function StudioLoadoutPage() {
  const { session } = useSessionState()
  const loadout = useLoadout()
  const drafts = useDrafts()
  const adapter = useAdapter()
  const notice = useNotice()
  if (!session) return null

  const picks = loadout.data?.picks ?? {}
  const any = Object.keys(picks).length > 0
  const pick = (slot: LoadoutSlot, skin: string) =>
    adapter.studio.setLoadoutSkin(slot.id, skin === slot.options[0] ? undefined : skin).catch(() => notice('That didn’t save. Try again.'))

  return (
    <div className="page">
      <header className={parts.head}>
        <div className={parts.headRow}>
          <h1 className="t-headline">Studio</h1>
          <FreeCounter />
        </div>
      </header>
      <StudioNav counts={{ montage: drafts.data?.mix.playIds.length || undefined }} />
      <p className={parts.intro}>The skins your videos show.</p>
      {loadout.error !== undefined && !loadout.data && <p className="soft">Your loadout didn’t load. Refresh the page to try again.</p>}
      {loadout.data && (
        <>
          <div className={styles.loadout}>
            {loadout.data.groups.map((group) => (
              <section key={group.name} aria-label={group.name}>
                <h2 className={styles.sectionLabel}>{group.name}</h2>
                {group.slots.map((slot) => {
                  const current = picks[slot.id] ?? slot.options[0] ?? ''
                  return (
                    <div key={slot.id} className={styles.slotLine}>
                      <span className={styles.slotName}>
                        {slot.name}
                        <span>{current}</span>
                      </span>
                      <Menu
                        label={slot.name}
                        align="end"
                        items={slot.options.map((option) => ({
                          id: option,
                          label: option,
                          detail: option === current ? 'Picked' : undefined,
                          onSelect: () => void pick(slot, option),
                        }))}
                        trigger={(props) => (
                          <Button {...props} variant="tonal" size="sm" iconEnd="down" aria-label={`${slot.name}: ${current}. Change`}>
                            Change
                          </Button>
                        )}
                      />
                    </div>
                  )
                })}
              </section>
            ))}
          </div>
          <div className={styles.loadoutFoot}>
            <p>{any ? 'Shows in videos when Skins is set to My loadout.' : 'Pick skins for your videos.'}</p>
            {any && (
              <button type="button" className={parts.textButton} onClick={() => void adapter.studio.resetLoadout()}>
                <Icon name="reset" size={16} />
                Back to default
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
