import React, {useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender, Easing, getInputProps, interpolate} from 'remotion';
import '@fontsource-variable/archivo/standard.css';
import {LOGO_PATHS, LOGO_TRANSFORM, LOGO_VIEWBOX} from './logoPaths';

export const BLACK = '#0B0B0B';
export const TEXT = '#F4F4F1';
export const GRAY = '#A5A5A0';
export const LINE = '#2A2A2A';
// Every render says what it looks like: Look in match_video.py.
const look = getInputProps() as {accent?: string; address?: string};
export const ACCENT = look.accent ?? '#2CE87A';
/** Where the watermark and the outro send people. */
export const ADDRESS = look.address ?? 'lenqj.ro';
const channel = (i: number) => parseInt(ACCENT.slice(1 + i * 2, 3 + i * 2), 16);
/** The accent mixed two thirds towards white, for the shine over the logo. */
export const ACCENT_LIGHT = `rgb(${[0, 1, 2].map((i) => Math.round(channel(i) + (255 - channel(i)) * 0.66)).join(',')})`;
export const FONT = "'Archivo Variable', sans-serif";

/** Holds the render until Archivo is loaded, so no frame uses a fallback font. */
export const useArchivo = () => {
  const [handle] = useState(() => delayRender('Loading Archivo'));
  useEffect(() => {
    document.fonts
      .load("800 40px 'Archivo Variable'", 'ĂÂÎȘȚăâîșț AZ09')
      .then(() => continueRender(handle))
      .catch((error) => cancelRender(error));
  }, [handle]);
};

export const ease = Easing.bezier(0.22, 1, 0.36, 1);

/** 0 → 1 between two frames, with the brand easing. */
export const progress = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });

export const Logo: React.FC<{width: number; color?: string; style?: React.CSSProperties}> = ({
  width,
  color,
  style,
}) => (
  <svg
    width={width}
    height={(width * LOGO_VIEWBOX.height) / LOGO_VIEWBOX.width}
    viewBox={`0 0 ${LOGO_VIEWBOX.width} ${LOGO_VIEWBOX.height}`}
    style={{fillRule: 'evenodd', overflow: 'visible', ...style}}
  >
    <g transform={LOGO_TRANSFORM}>
      {LOGO_PATHS.map((path, index) => (
        <path key={index} d={path.d} fill={color ?? (path.green ? ACCENT : TEXT)} />
      ))}
    </g>
  </svg>
);
