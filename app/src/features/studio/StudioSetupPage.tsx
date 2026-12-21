import { SetupScreen } from './parts/SetupScreen'

/** Set up the video for a play, a montage, an edit or a cut: /studio/setup?play=p6. */
export default function StudioSetupPage() {
  return <SetupScreen level="setup" />
}
