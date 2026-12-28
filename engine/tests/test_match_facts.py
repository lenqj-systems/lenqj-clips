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
    # The sides change after the second round.
    as_ct = {'killerSide': 3, 'victimSide': 2}
    ace = [kill(5000 + 200 * i, 2, weaponName='M4A1', weaponType='rifle', isHeadshot=i < 2,
                penetratedObjects=i == 3, isThroughSmoke=i == 4, isNoScope=False,
                assisterSteamId=MATE if i else '', isAssistedFlash=i == 1) for i in range(5)]
    awp = [kill(9000 + 300 * i, 3, weaponName='AWP', weaponType='sniper', isHeadshot=False,
                penetratedObjects=0, isThroughSmoke=False, isNoScope=i == 1, **as_ct) for i in range(2)]
    pistol = kill(2000, 1, weaponName='Glock-18', weaponType='pistol', isHeadshot=True,
                  penetratedObjects=0, isThroughSmoke=False, isNoScope=False)
    against = [kill(1500, 1, killerSteamId=ENEMY, victimSteamId=MATE, **as_ct),
               kill(8800, 3, killerSteamId=ENEMY, victimSteamId=MATE)]
    return {
        **match([pistol, *ace, *awp, *against], [clutch(opponents=3, round_number=3, tick=8900),
                                                 clutch(opponents=1, round_number=1, tick=1500, won=False)]),
        'mapName': 'de_inferno', 'source': 'valve', 'gameMode': 'premier',
        'players': [player(ENEMY, 'vortex', 'theirs', 2, 8, 1), player(ME, 'frostbyte', 'mine', 8, 1, 3),
                    player(MATE, 'zyr0', 'mine', 7, 2, 2)],
        'teamA': {'name': 'theirs', 'score': 1}, 'teamB': {'name': 'mine', 'score': 2},
        'rounds': [round_(3, 8000, 10000, 'mine', ('full', 'eco'), 3), round_(1, 1000, 3000, 'theirs', ('pistol', 'pistol'), 2),
                   round_(2, 4000, 6500, 'mine', ('full', 'semi'), 2)],
    }


def round_(number, start, end, winner, buys, side):
    """`buys` and `side` are for team A and team B: what each bought, and the side of team B."""
    return {'number': number, 'startTick': start, 'endTick': end, 'endOfficiallyTick': end + 400,
            'winnerTeamName': winner, 'teamAEconomyType': buys[0], 'teamBEconomyType': buys[1],
            'teamASide': 5 - side, 'teamBSide': side}


def facts_of(data, steam_id=ME):
    return build_facts(data, steam_id, find_moments(data, steam_id))


class FactsTest(unittest.TestCase):
    maxDiff = None

    def test_matches_the_example_the_site_reads(self):
        self.assertEqual(facts_of(whole_match()), json.loads(EXAMPLE.read_text(encoding='utf-8')))

    def test_rounds_in_order_and_from_the_players_side(self):
        facts = facts_of(whole_match())
        self.assertEqual(facts['rounds'], [
            {'won': False, 'kills': 1, 'side': 'T', 'buy': 'pistol', 'firstKill': False},
            {'won': True, 'kills': 5, 'side': 'T', 'buy': 'semi', 'firstKill': True},
            {'won': True, 'kills': 2, 'side': 'CT', 'buy': 'eco', 'firstKill': False}])
        self.assertEqual((facts['score'], facts['opponent']), ({'us': 2, 'them': 1}, 'theirs'))
        self.assertEqual([p['name'] for p in facts['team']], ['frostbyte', 'zyr0'])
        theirs = facts_of(whole_match(), ENEMY)
        self.assertEqual((theirs['score'], theirs['opponent']), ({'us': 1, 'them': 2}, 'mine'))
        self.assertEqual([(r['side'], r['buy'], r['firstKill']) for r in theirs['rounds']],
                         [('CT', 'pistol', True), ('CT', 'full', False), ('T', 'full', True)])

    def test_what_each_player_did_for_the_team(self):
        facts = facts_of(whole_match())
        counted = {p['name']: [p[key] for key in ('openingWon', 'openingLost', 'clutchesWon', 'clutches', 'flashAssists')]
                   for p in facts['team'] + facts['opponents']}
        self.assertEqual(counted, {'frostbyte': [1, 0, 1, 2, 0], 'zyr0': [0, 2, 0, 0, 1], 'vortex': [2, 1, 0, 0, 0]})

    def test_a_round_without_a_first_kill(self):
        data = whole_match()
        fell = kill(1200, 1, killerSteamId='0', killerSide=0, victimSteamId=ME)
        shot_a_mate = kill(1300, 1, killerSide=2, victimSide=2, victimSteamId=MATE)
        data['kills'] = [fell, shot_a_mate] + [k for k in data['kills'] if k['roundNumber'] != 1]
        facts = facts_of(data)
        self.assertNotIn('firstKill', facts['rounds'][0])
        self.assertEqual([p['openingLost'] for p in facts['team']], [0, 1])

    def test_a_round_nobody_knows_the_sides_of(self):
        data = whole_match()
        data['rounds'][0] = {**data['rounds'][0], 'teamASide': 0, 'teamBSide': 0}
        self.assertEqual(facts_of(data)['rounds'][2], {'won': True, 'kills': 2})

    def test_player_of_another_match(self):
        with self.assertRaises(NotInMatch):
            facts_of(whole_match(), '76561190000000009')

    def test_match_from_an_unknown_server(self):
        facts = facts_of({**whole_match(), 'source': None, 'gameMode': None})
        self.assertEqual((facts['source'], facts['mode']), ('', ''))


if __name__ == '__main__':
    unittest.main()
