"""Runs the programs the engine needs, unattended: their output is kept, and none can hang for ever."""

import subprocess
import sys
import tempfile

# No program here needs this long, not even FFmpeg for a long montage on a slow PC.
LIMIT_SEC = 45 * 60
# How long a program gets to stop by itself after Ctrl+C. CS Demo Manager closes the game first.
FAREWELL_SEC = 20


class Commands:
    """Stands in for subprocess.run. The last program's output stays in a file."""

    def __init__(self, output, limit_sec=LIMIT_SEC):
        self.output = output
        self.limit_sec = limit_sec

    def __call__(self, command, **options):
        # A file and not a pipe: the game would hold on to a pipe, and reading it would never end.
        with open(self.output, 'wb') as output:
            process = subprocess.Popen(command, stdin=subprocess.DEVNULL, stdout=output,
                                       stderr=subprocess.STDOUT, **options)
            try:
                code = process.wait(self.limit_sec)
            except subprocess.TimeoutExpired:
                _stop(process)
                raise RuntimeError(f'A program took longer than {self.limit_sec // 60} minutes.') from None
            except KeyboardInterrupt:
                # Ctrl+C reached the program too: it is on its way out.
                try:
                    process.wait(FAREWELL_SEC)
                except subprocess.TimeoutExpired:
                    _stop(process)
                raise
        return subprocess.CompletedProcess(command, code)

    def last_words(self, size=1500):
        """The end of what the last program said, for when it went wrong."""
        if not self.output.exists():
            return ''
        return self.output.read_bytes()[-size:].decode('utf-8', 'replace').strip()


def scratch_folder(parent=None):
    """A folder for files that are still being made. It goes away with whatever is left in it.

    Windows does not delete a file that a program has open, and one that was told to stop needs a moment
    to let go. That is no error worth stopping for, and it must never take the place of a Ctrl+C.
    """
    return tempfile.TemporaryDirectory(dir=parent, ignore_cleanup_errors=True)


def _stop(process):
    if sys.platform == 'win32':
        # A .cmd file is only a shell: what it started has to be stopped with it.
        subprocess.run(['taskkill', '/PID', str(process.pid), '/T', '/F'], capture_output=True)
    else:
        process.kill()
    process.wait()
