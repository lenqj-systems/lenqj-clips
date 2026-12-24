"""Starts LENQJ on the Windows PC that has CS2: the site, and the engine that makes its videos.

    python start.py

The first start gets everything ready, which takes a few minutes. Ctrl+C stops both.
"""

import sys
from pathlib import Path

if __name__ == '__main__':
    if sys.version_info < (3, 14):
        sys.exit('This needs Python 3.14 or later, from https://www.python.org/downloads/')
    sys.path.insert(0, str(Path(__file__).resolve().parent / 'engine'))
    import one_pc
    sys.exit(one_pc.main())
