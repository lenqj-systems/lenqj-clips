/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the site's data comes from: 'server' in the live build, sample data otherwise. */
  readonly VITE_DATA?: 'server'
}
