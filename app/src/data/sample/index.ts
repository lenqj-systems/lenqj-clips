import { createSampleAdapter, sampleOptionsFrom } from './sampleAdapter'

/** The sample stands in for the server; the address can set it up for screenshots (?still, ?connect=). */
export function createAdapter() {
  return createSampleAdapter(sampleOptionsFrom(window.location.search))
}
