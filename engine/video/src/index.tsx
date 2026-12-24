import React from 'react';
import {Composition, registerRoot, Still} from 'remotion';
import {LAST_PAGE} from './LastPage';
import {Outro} from './Outro';
import {Overlay} from './Overlay';
import {Intro, LogoAnimation} from './scenes';
import {Summary, type SummaryProps} from './Summary';
import {TeamSummary, type TeamSummaryProps} from './TeamSummary';

const size = {width: 1920, height: 1080, fps: 60};

// What the studio shows; match_video.py tells the real ones.
const player: SummaryProps = {
  map: 'de_dust2',
  result: 'Victorie',
  score: [13, 10],
  player: 'player1',
  kills: 16,
  deaths: 18,
  assists: 6,
  headshots: 68,
  adr: 82,
  heading: 'Highlight-uri',
  highlights: [['R12', '3K']],
};
const team: TeamSummaryProps = {
  map: 'de_dust2',
  result: 'Victorie',
  score: [13, 10],
  heading: 'Fazele echipei',
  players: [
    {name: 'player1', kills: 16, adr: 82, highlights: [['R12', '3K']]},
    {name: 'player2', kills: 21, adr: 97, highlights: [['R4', 'ACE'], ['R19', '4K + CLUTCH 1v3']]},
  ],
};

const Root: React.FC = () => (
  <>
    <Composition id="Intro" component={Intro} durationInFrames={150} {...size} />
    <Composition id="Summary" component={Summary} durationInFrames={LAST_PAGE} defaultProps={player} {...size} />
    <Composition id="TeamSummary" component={TeamSummary} durationInFrames={LAST_PAGE} defaultProps={team} {...size} />
    <Composition id="Outro" component={Outro} durationInFrames={390} {...size} />
    <Composition id="Logo" component={LogoAnimation} durationInFrames={240} defaultProps={{background: true}} {...size} />
    <Composition id="LogoTransparent" component={LogoAnimation} durationInFrames={240} defaultProps={{background: false}} {...size} />
    <Still id="Overlay" component={Overlay} width={1920} height={1080} />
  </>
);

registerRoot(Root);
