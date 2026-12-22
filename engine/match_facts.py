"""What the site needs to know about a match: score, rounds, scoreboards, and the player's plays.

Only facts, in CS Demo Manager's own words. The site gives them their titles and names, so changing
how something reads there never means processing demos again. The site's side of this is
server/src/games/facts.ts, and tests/facts.json is checked by the tests of both.
"""

from collections import Counter

from highlights import clip_info, player_kills
from match_video import sides


class NotInMatch(Exception):
    """The player did not play this match."""


def build_facts(match, steam_id, moments):
    player = next((p for p in match['players'] if p['steamId'] == steam_id), None)
    if player is None:
        raise NotInMatch(f'{steam_id} is not in this match.')
    ours, theirs = sides(match, player)
    kills = player_kills(match, steam_id)
    by_round = Counter(kill['roundNumber'] for kill in kills)
    by_weapon = Counter(kill['weaponName'] for kill in kills)
    rounds = sorted(match['rounds'], key=lambda round_: round_['number'])
    return {
        'gameId': 'cs2',
        'checksum': match['checksum'],
        'map': match['mapName'],
        'source': match.get('source') or '',
        'mode': match.get('gameMode') or '',
        'playedOn': match['date'],
        'score': {'us': ours['score'], 'them': theirs['score']},
        'rounds': [{'won': round_['winnerTeamName'] == player['teamName'],
                    'kills': by_round[round_['number']]} for round_ in rounds],
        'team': [_row(p) for p in match['players'] if p['teamName'] == player['teamName']],
        'opponents': [_row(p) for p in match['players'] if p['teamName'] != player['teamName']],
        'weapons': [{'weapon': weapon, 'kills': count} for weapon, count in by_weapon.most_common()],
        'plays': [_play(clip_info(match, steam_id, moment)) for moment in moments],
    }


def _row(player):
    return {
        'steamId': player['steamId'],
        'name': player['name'],
        'kills': player['killCount'],
        'deaths': player['deathCount'],
        'assists': player['assistCount'],
        'headshotKills': player['headshotCount'],
        'adr': player['averageDamagePerRound'],
        'kast': player['kast'],
        'rating': player['hltvRating2'],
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
