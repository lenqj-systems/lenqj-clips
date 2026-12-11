import React from 'react';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {BLACK} from './brand';
import {DrawnLogo} from './Outro';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const IntroLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = interpolate(frame, [0, 150], [1.14, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill
      style={{alignItems: 'center', justifyContent: 'center', transform: `scale(${camera})`}}
    >
      {/* Same reveal as the outro, played 1.5x faster. */}
      <DrawnLogo frame={frame * 1.5} width={720} />
    </AbsoluteFill>
  );
};

const LogoOnly: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = interpolate(frame, [0, 240], [1.14, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill
      style={{alignItems: 'center', justifyContent: 'center', transform: `scale(${camera})`}}
    >
      <DrawnLogo frame={frame} width={820} />
    </AbsoluteFill>
  );
};

/** The logo reveal on its own, for reuse elsewhere. Ends on the finished logo, no fade. */
export const LogoAnimation: React.FC<{background: boolean}> = ({background}) => (
  <AbsoluteFill style={{backgroundColor: background ? BLACK : undefined}}>
    <CameraMotionBlur shutterAngle={200} samples={8}>
      <LogoOnly />
    </CameraMotionBlur>
  </AbsoluteFill>
);

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: BLACK}}>
      <AbsoluteFill style={{opacity: 1 - interpolate(frame, [136, 149], [0, 1], clamp)}}>
        <CameraMotionBlur shutterAngle={200} samples={8}>
          <IntroLogo />
        </CameraMotionBlur>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
