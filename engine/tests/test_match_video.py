import unittest

from highlights import Moment, find_moments
from match_video import build_summary
from tests.test_highlights import ME, THREE, match


class SummaryTest(unittest.TestCase):
    def test_summary_win(self):
        data = match(THREE)
        self.assertEqual(build_summary(data, ME, find_moments(data, ME)), {
            'map': 'de_dust2', 'result': 'Victorie', 'score': [13, 10], 'player': 'player1',
            'kills': 16, 'deaths': 18, 'assists': 6, 'headshots': 68, 'adr': 82,
            'highlights': [['R12', '3K']],
        })

    def test_summary_loss_and_draw(self):
        data = match()
        data['teamA']['score'] = 16
        self.assertEqual(build_summary(data, ME, [])['result'], 'Înfrângere')
        self.assertEqual(build_summary(data, ME, [])['score'], [13, 16])
        data['teamA']['score'] = 13
        self.assertEqual(build_summary(data, ME, [])['result'], 'Egal')

    def test_highlight_labels(self):
        moment = Moment(19, ('ace', 'clutch1v3'), 0, 1)
        self.assertEqual(build_summary(match(), ME, [moment])['highlights'],
                         [['R19', 'ACE + CLUTCH 1v3']])


if __name__ == '__main__':
    unittest.main()
