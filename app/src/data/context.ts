import { createContext } from 'react'
import type { DataAdapter } from './adapter'

export const AdapterContext = createContext<DataAdapter | null>(null)
