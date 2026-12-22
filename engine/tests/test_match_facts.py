import json
import unittest
from pathlib import Path

from highlights import find_moments
from match_facts import NotInMatch, build_facts
from tests.test_highlights import ME, clutch, kill, match

# What the site gets for the match below. The site's own tests read this file too.
EXAMPLE = Path(__file__).with_name('facts.json')
MATE, ENEMY = '76561190000000002', '76561190000000003'


def player(steam_id, name, team, kills, deaths, headshots):
    return {'steamId': steam_id, 'name': name, 'teamName': team, 'killCount': kills,
            'deathCount': deaths, 'assistCount': 4, 'headshotCount': headshots,
            'headshotPercentage': round(100 * headshots / kills), 'averageDamagePerRound': 81.608696,
            'kast': 73.913, 'hltvRating': 1.01, 'hltvRating2': 1.0876}


def whole_match():
    """Three rounds of a match, with everything CS Demo Manager says that the site uses."""
    ace = [kill(5000 + 200 * i, 2, weaponName='M4A1', weaponType='rifle', isHeadshot=i < 2,
                penetratedObjects=i == 3, isThroughSmoke=i == 4, isNoScope=False) for i in range(5)]
    awp = [kill(9000 + 300 * i, 3, weaponName='AWP', weaponType='sniper', isHeadshot=False,
                penetratedObjects=0, isThroughSmoke=False, isNoScope=i == 1) for i in range(2)]
    pistol = kill(2000, 1, weaponName='Glock-18', weaponType='pistol', isHeadshot=True,
                  penetratedObjects=0, isThroughSmoke=False, isNoScope=False)
    return {
        **match([pistol, *ace, *awp], [clutch(opponents=3, round_number=3, tick=8900)]),
        'mapName': 'de_inferno', 'source': 'valve', 'gameMode': 'premier',
        'players': [player(ENEMY, 'vortex', 'theirs', 2, 8, 1), player(ME, 'frostbyte', 'mine', 8, 1, 3),
                    player(MATE, 'zyr0', 'mine', 7, 1, 2)],
        'teamA': {'name': 'theirs', 'score': 1}, 'teamB': {'name': 'mine', 'score': 2},
        'rounds': [round_(3, 8000, 10000, 'mine'), round_(1, 1000, 3000, 'theirs'),
                   round_(2, 4000, 6500, 'mine')],
    }


def round_(number, start, end, winner):
    return {'number': number, 'startTick': start, 'endTick': end, 'endOfficiallyTick': end + 400,
            'winnerTeamName': winner}


def facts_of(data, steam_id=ME):
    return build_facts(data, steam_id, find_moments(data, steam_id))


class FactsTest(unittest.TestCase):
    maxDiff = None

    def test_matches_the_example_the_site_reads(self):
        self.assertEqual(facts_of(whole_match()), json.loads(EXAMPLE.read_text(encoding='utf-8')))

    def test_rounds_in_order_and_from_the_players_side(self):
        facts = facts_of(whole_match())
        self.assertEqual(facts['rounds'], [{'won': False, 'kills': 1}, {'won': True, 'kills': 5},
                                           {'won': True, 'kills': 2}])
        self.assertEqual(facts['score'], {'us': 2, 'them': 1})
        self.assertEqual([p['name'] for p in facts['team']], ['frostbyte', 'zyr0'])
        self.assertEqual(facts_of(whole_match(), ENEMY)['score'], {'us': 1, 'them': 2})

    def test_player_of_another_match(self):
        with self.assertRaises(NotInMatch):
            facts_of(whole_match(), '76561190000000009')

    def test_match_from_an_unknown_server(self):
        facts = facts_of({**whole_match(), 'source': None, 'gameMode': None})
        self.assertEqual((facts['source'], facts['mode']), ('', ''))


if __name__ == '__main__':
    unittest.main()
