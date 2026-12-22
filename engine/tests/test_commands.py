import sys
import tempfile
import unittest
from pathlib import Path

from commands import Commands


class CommandsTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.output = Path(temp.name) / 'output.txt'

    def python(self, code, **options):
        run = Commands(self.output, **options)
        return run, run([sys.executable, '-c', code])

    def test_exit_code_and_output(self):
        run, result = self.python('import sys; print("one"); print("two", file=sys.stderr); sys.exit(3)')
        self.assertEqual(result.returncode, 3)
        self.assertEqual(set(run.last_words().split()), {'one', 'two'})

    def test_only_the_end_of_the_last_output(self):
        run, _ = self.python('print("x" * 5000); print("the end")')
        self.assertTrue(run.last_words(100).endswith('the end'))
        self.assertLessEqual(len(run.last_words(100)), 100)
        run([sys.executable, '-c', 'print("next")'])
        self.assertEqual(run.last_words(), 'next')

    def test_nothing_run_yet(self):
        self.assertEqual(Commands(self.output).last_words(), '')

    def test_no_questions(self):
        run, _ = self.python('print(repr(__import__("sys").stdin.read()))')
        self.assertEqual(run.last_words(), "''")

    def test_a_program_that_hangs(self):
        with self.assertRaisesRegex(RuntimeError, 'longer'):
            self.python('import time; time.sleep(60)', limit_sec=0.3)


if __name__ == '__main__':
    unittest.main()
