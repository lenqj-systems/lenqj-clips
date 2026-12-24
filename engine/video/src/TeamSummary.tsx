import React from 'react';
import {Enter, type Highlight, Highlights, label, LastPage, oneLine, type Result} from './LastPage';

export type TeamSummaryProps = Result & {
  heading: string;
  /** Whoever has a play in the video. */
  players: {name: string; kills: number; adr: number; highlights: Highlight[]}[];
};

const columns: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '430px 1fr 160px 160px',
  columnGap: 32,
  alignItems: 'center',
};
const number: React.CSSProperties = {textAlign: 'right'};

/** After the plays of a team: everyone in the video, with their plays and their numbers. */
export const TeamSummary: React.FC<TeamSummaryProps> = (props) => {
  // The rows share the room above the logo, though two players do not have to fill it.
  const height = Math.min(96, 360 / props.players.length);
  const fits = (fontSize: number, share: number) => Math.min(fontSize, height * share);
  return (
    <LastPage {...props} of={props.heading}>
      <Enter at={60} style={{...columns, ...label, marginTop: -4}}>
        <span style={{gridColumn: '3', ...number}}>Kills</span>
        <span style={number}>ADR</span>
      </Enter>
      {props.players.map((player, i) => (
        <Enter key={i} at={72 + i * 12} style={{...columns, height}}>
          <span
            style={{...oneLine, fontWeight: 800, fontStretch: '112%', letterSpacing: '-0.02em', fontSize: fits(44, 0.58)}}
          >
            {player.name}
          </span>
          {/* Small enough for two lines of them. */}
          <Highlights list={player.highlights} style={{fontSize: fits(34, 0.44), lineHeight: 1.1}} />
          {[player.kills, player.adr].map((value, column) => (
            <span key={column} style={{...number, fontWeight: 900, fontStretch: '78%', fontSize: fits(60, 0.74)}}>
              {value}
            </span>
          ))}
        </Enter>
      ))}
    </LastPage>
  );
};
