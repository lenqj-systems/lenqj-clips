import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BLACK, FONT, GRAY, LINE, Logo, progress, TEXT, useArchivo} from './brand';

/** How the match went: what every last page starts with. */
export type Result = {
  map: string;
  result: string;
  score: [number, number];
};

/** The round, and what happened in it: ['R12', '3K']. */
export type Highlight = [string, string];

/** How long a last page stays, in frames: SUMMARY_SECONDS in match_video.py. */
export const LAST_PAGE = 300;

/** Its children come in one after another, from this frame on. */
export const Enter: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  at,
  children,
  style,
}) => {
  const p = progress(useCurrentFrame(), at, at + 36);
  return <div style={{opacity: p, translate: `0 ${12 * (1 - p)}px`, ...style}}>{children}</div>;
};

export const Rule: React.FC<{at: number}> = ({at}) => (
  <div
    style={{
      height: 1,
      backgroundColor: LINE,
      width: `${100 * progress(useCurrentFrame(), at, at + 36)}%`,
      margin: '40px 0',
    }}
  />
);

export const label: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 28,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: GRAY,
};

/** What takes one line and is cut off where that ends. */
export const oneLine: React.CSSProperties = {overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis'};

/** Rounds side by side: the round in grey, what happened in white. */
export const Highlights: React.FC<{list: Highlight[]; style?: React.CSSProperties}> = ({list, style}) => (
  <div style={{display: 'flex', flexWrap: 'wrap', columnGap: '1.5em', fontWeight: 600, ...style}}>
    {list.map(([round, what], i) => (
      <span key={i} style={{whiteSpace: 'nowrap'}}>
        <span style={{color: GRAY, marginRight: '0.4em'}}>{round}</span>
        {what}
      </span>
    ))}
  </div>
);

/** The last page of a video: the map, the result, the score with whose video it is next to it, then the rest. */
export const LastPage: React.FC<Result & {of: string; children: React.ReactNode}> = ({
  map,
  result,
  score,
  of,
  children,
}) => {
  useArchivo();
  return (
    <AbsoluteFill style={{backgroundColor: BLACK, color: TEXT, fontFamily: FONT}}>
      <AbsoluteFill style={{padding: '110px 160px', opacity: 1 - progress(useCurrentFrame(), LAST_PAGE - 24, LAST_PAGE - 1)}}>
        <Enter at={12} style={{...label, display: 'flex', justifyContent: 'space-between'}}>
          <span>{map}</span>
          <span style={{color: TEXT}}>{result}</span>
        </Enter>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 20}}>
          <Enter at={24} style={{fontWeight: 900, fontStretch: '78%', fontSize: 230, lineHeight: 1}}>
            {score[0]} : {score[1]}
          </Enter>
          <Enter
            at={36}
            style={{
              ...oneLine,
              fontWeight: 800,
              fontStretch: '112%',
              letterSpacing: '-0.02em',
              fontSize: of.length > 16 ? 56 : 88,
              maxWidth: 900,
              paddingBottom: 20,
            }}
          >
            {of}
          </Enter>
        </div>
        <Rule at={48} />
        {children}
        <Enter at={150} style={{position: 'absolute', right: 160, bottom: 90}}>
          <Logo width={200} />
        </Enter>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
