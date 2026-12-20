import type { ReactNode } from 'react'
import type { DataAdapter } from './adapter'
import { AdapterContext } from './context'

/** Gives every screen below it the platform's data, from whichever adapter the app was started with. */
export function DataProvider({ adapter, children }: { adapter: DataAdapter; children: ReactNode }) {
  return <AdapterContext value={adapter}>{children}</AdapterContext>
}
