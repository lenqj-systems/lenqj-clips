"""What the site needs to know about a match: score, rounds, scoreboards, and the player's plays.

Only facts, in CS Demo Manager's own words. The site gives them their titles and names, so changing
how something reads there never means processing demos again. The site's side of this is
server/src/games/facts.ts, and tests/facts.json is checked by the tests of both.
"""

from collections import Counter

from highlights import clip_info, player_kills
from match_video import sides

SIDES = {2: 'T', 3: 'CT'}


class NotInMatch(Exception):
    """The player did not play this match."""


def build_facts(match, steam_id, moments):
    player = next((p for p in match['players'] if p['steamId'] == steam_id), None)
    if player is None:
        raise NotInMatch(f'{steam_id} is not in this match.')
    ours, theirs = sides(match, player)
    letter = 'A' if ours is match['teamA'] else 'B'
    kills = player_kills(match, steam_id)
    by_round = Counter(kill['roundNumber'] for kill in kills)
    by_weapon = Counter(kill['weaponName'] for kill in kills)
    openings = _openings(match)
    rows = [(p['teamName'], _row(match, p, openings)) for p in match['players']]
    return {
        'gameId': 'cs2',
        'checksum': match['checksum'],
        'map': match['mapName'],
        'source': match.get('source') or '',
        'mode': match.get('gameMode') or '',
        'playedOn': match['date'],
        'score': {'us': ours['score'], 'them': theirs['score']},
        'opponent': theirs['name'],
        'rounds': [{'won': round_['winnerTeamName'] == player['teamName'],
                    'kills': by_round[round_['number']],
                    **_team_round(round_, letter, openings.get(round_['number']))}
                   for round_ in sorted(match['rounds'], key=lambda round_: round_['number'])],
        'team': [row for team, row in rows if team == player['teamName']],
        'opponents': [row for team, row in rows if team != player['teamName']],
        'weapons': [{'weapon': weapon, 'kills': count} for weapon, count in by_weapon.most_common()],
        'plays': [_play(clip_info(match, steam_id, moment)) for moment in moments],
    }


def _openings(match):
    """The first kill of each round that had one. A fall or the bomb takes nobody's side."""
    first = {}
    for kill in sorted(match['kills'], key=lambda kill: kill['tick']):
        if kill['killerSide'] in SIDES and kill['victimSide'] in SIDES and kill['killerSide'] != kill['victimSide']:
            first.setdefault(kill['roundNumber'], kill)
    return first


def _team_round(round_, letter, opening):
    """How the round went for the whole team: its side, what it bought, and whether the first kill was theirs."""
    side = round_[f'team{letter}Side']
    if side not in SIDES:
        return {}
    facts = {'side': SIDES[side], 'buy': round_[f'team{letter}EconomyType']}
    if opening:
        facts['firstKill'] = opening['killerSide'] == side
    return facts


def _row(match, player, openings):
    who = player['steamId']
    clutches = [clutch for clutch in match['clutches'] if clutch['clutcherSteamId'] == who]
    return {
        'steamId': who,
        'name': player['name'],
        'kills': player['killCount'],
        'deaths': player['deathCount'],
        'assists': player['assistCount'],
        'headshotKills': player['headshotCount'],
        'adr': player['averageDamagePerRound'],
        'kast': player['kast'],
        'rating': player['hltvRating2'],
        'openingWon': sum(kill['killerSteamId'] == who for kill in openings.values()),
        'openingLost': sum(kill['victimSteamId'] == who for kill in openings.values()),
        'clutchesWon': sum(clutch['won'] for clutch in clutches),
        'clutches': len(clutches),
        'flashAssists': sum(kill['isAssistedFlash'] and kill['assisterSteamId'] == who
                            and kill['killerSide'] != kill['victimSide'] for kill in match['kills']),
    }


def _play(clip):
    return {
        'key': clip['clip'],
        'round': clip['round'],
        'labels': clip['labels'],
        'durationSec': clip['duration'],
        'kills': [{key: kill[key] for key in ('weapon', 'weaponType', 'headshot', 'wallbang',
                                              'noScope', 'throughSmoke')} for kill in clip['kills']],
    }
