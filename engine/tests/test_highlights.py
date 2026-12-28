import unittest

from highlights import clip_info, find_moments, match_folder_name

ME = '76561190000000001'


def kill(tick, round_number=12, **extra):
    base = {'tick': tick, 'roundNumber': round_number, 'killerSteamId': ME,
            'killerSide': 2, 'victimSide': 3, 'isKillerControllingBot': False,
            'victimSteamId': '76561190000000003', 'victimName': 'enemy', 'weaponName': 'AK-47',
            'isHeadshot': True, 'assisterSteamId': '', 'isAssistedFlash': False}
    return {**base, **extra}


def clutch(opponents=2, won=True, round_number=12, tick=76000):
    return {'roundNumber': round_number, 'tick': tick, 'clutcherSteamId': ME,
            'won': won, 'opponentCount': opponents}


def match(kills=(), clutches=()):
    return {
        'tickrate': 64, 'date': '2026-12-07T09:45:05.000Z', 'mapName': 'de_dust2',
        'checksum': '4fd7d015fa7db4b0', 'kills': list(kills), 'clutches': list(clutches),
        'players': [{'steamId': ME, 'name': 'player1', 'teamName': 'mine', 'killCount': 16,
                     'deathCount': 18, 'assistCount': 6, 'headshotPercentage': 68,
                     'averageDamagePerRound': 81.608696}],
        'teamA': {'name': 'theirs', 'score': 10}, 'teamB': {'name': 'mine', 'score': 13},
        'rounds': [{'number': 12, 'startTick': 74155, 'endTick': 78219,
                    'endOfficiallyTick': 78763}],
    }


THREE = [kill(76482), kill(76757), kill(77910)]


class FindMomentsTest(unittest.TestCase):
    def test_3k_range(self):
        [moment] = find_moments(match(THREE), ME)
        self.assertEqual((moment.name, moment.start_tick, moment.end_tick),
                         ('r12_3k', 76162, 78102))

    def test_two_kills_ignored(self):
        self.assertEqual(find_moments(match(THREE[:2]), ME), [])

    def test_teamkill_and_bot_ignored(self):
        kills = THREE[:2] + [kill(77000, victimSide=2),
                             kill(77100, isKillerControllingBot=True),
                             kill(77200, killerSteamId='1')]
        self.assertEqual(find_moments(match(kills), ME), [])

    def test_won_clutch_extends_to_round_end(self):
        [moment] = find_moments(match(THREE[:2], [clutch()]), ME)
        self.assertEqual((moment.name, moment.start_tick, moment.end_tick),
                         ('r12_clutch1v2', 76162, 78219 + 192))

    def test_lost_or_1v1_clutch_ignored(self):
        self.assertEqual(find_moments(match([], [clutch(won=False)]), ME), [])
        self.assertEqual(find_moments(match([], [clutch(opponents=1)]), ME), [])

    def test_ace_and_clutch_single_moment(self):
        kills = THREE + [kill(78000), kill(78100)]
        [moment] = find_moments(match(kills, [clutch(opponents=3)]), ME)
        self.assertEqual(moment.name, 'r12_ace_clutch1v3')

    def test_clutch_without_kills(self):
        [moment] = find_moments(match([], [clutch()]), ME)
        self.assertEqual(moment.start_tick, 76000 - 320)

    def test_range_stays_inside_round(self):
        kills = [kill(74200), kill(74300), kill(78700)]
        [moment] = find_moments(match(kills), ME)
        self.assertEqual((moment.start_tick, moment.end_tick), (74155, 78763))

    def test_clip_info(self):
        data = match(THREE + [kill(77000, killerSteamId='1')])
        [moment] = find_moments(data, ME)
        info = clip_info(data, ME, moment)
        self.assertEqual((info['clip'], info['round'], info['duration']), ('r12_3k', 12, 30.312))
        self.assertEqual([k['time'] for k in info['kills']], [5.0, 9.297, 27.312])
        self.assertEqual((info['kills'][0]['weapon'], info['kills'][0]['headshot'],
                          info['kills'][0]['wallbang']), ('AK-47', True, False))

    def test_folder_name(self):
        self.assertEqual(match_folder_name(match()), '2026-12-07_de_dust2_4fd7d0')


if __name__ == '__main__':
    unittest.main()
