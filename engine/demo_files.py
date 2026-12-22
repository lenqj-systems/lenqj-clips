"""Demo files as players send them: opening archives, and names that are safe to use."""

import bz2
import gzip
import lzma
import re
import zipfile
import zlib
from compression import zstd

ARCHIVES = {'.bz2': bz2.open, '.gz': gzip.open, '.zst': zstd.open}
# How every CS2 demo starts. CS:GO's start with HL2DEMO.
CS2_DEMO = b'PBDEMS2\0'
# Several times the longest match. Anything that unpacks to more is not a demo.
MAX_DEMO_BYTES = 4_000_000_000
# Windows keeps these names for devices, whatever the extension.
DEVICES = re.compile(r'(con|prn|aux|nul|com\d|lpt\d)(\.|$)', re.IGNORECASE)
BROKEN_ARCHIVE = (EOFError, zipfile.BadZipFile, zlib.error, lzma.LZMAError, zstd.ZstdError,
                  # A password, or a packing method Python does not know.
                  RuntimeError)


class NotADemo(Exception):
    """The file holds no CS2 demo, and opening it again would not change that."""


def safe_name(name):
    """A player's file name, as close to the original as is safe to hand to another program.

    CS Demo Manager reads where a demo comes from out of its name, so what it looks for stays.
    But its command is a .cmd file, which Windows runs through cmd.exe: a demo called
    "a&calc.dem" would start calc. So letters, digits, "_", "-" and "." are all that gets through.
    """
    stem = re.split(r'[\\/]', name)[-1]
    stem = re.sub(r'\.dem$', '', stem, flags=re.IGNORECASE)
    stem = re.sub(r'[^A-Za-z0-9._-]', '.', stem)[:100].strip('.')
    if not stem or DEVICES.match(stem):
        stem = f'demo{stem and "-"}{stem}'
    return f'{stem}.dem'


def write_whole(stream, target, limit=MAX_DEMO_BYTES):
    """Copies a stream into a file that only appears under its name once it is whole."""
    part = target.with_name(target.name + '.part')
    size = 0
    try:
        with open(part, 'wb') as file:
            while block := stream.read(1 << 20):
                size += len(block)
                if size > limit:
                    raise NotADemo(f'{target.name} is larger than {limit} bytes.')
                file.write(block)
        part.replace(target)
    finally:
        part.unlink(missing_ok=True)


def open_demo(file, name, folder):
    """Puts the demo from a player's file into the folder, unpacked, and returns its path.

    `name` is the file's own name, which says how it is packed. The file itself goes away.
    """
    try:
        demo = _unpack(file, name, folder)
    except BROKEN_ARCHIVE as error:
        raise NotADemo(f'{name}: {error}') from error
    except OSError as error:
        # A full disk is this PC's problem and has a number; broken gzip and bzip2 data has none.
        if error.errno:
            raise
        raise NotADemo(f'{name}: {error}') from error
    with open(demo, 'rb') as start:
        if start.read(len(CS2_DEMO)) != CS2_DEMO:
            raise NotADemo(f'{name} is not a CS2 demo.')
    file.unlink(missing_ok=True)
    return demo


def _unpack(file, name, folder):
    ending = '.' + name.lower().rpartition('.')[2]
    if ending == '.zip':
        with zipfile.ZipFile(file) as archive:
            demos = [item for item in archive.infolist() if item.filename.lower().endswith('.dem')]
            if not demos:
                raise NotADemo(f'{name} holds no demo.')
            # The largest: macOS adds small files with the same ending.
            item = max(demos, key=lambda item: item.file_size)
            demo = folder / safe_name(item.filename)
            with archive.open(item) as stream:
                write_whole(stream, demo)
        return demo
    if ending in ARCHIVES:
        demo = folder / safe_name(name[:-len(ending)])
        with ARCHIVES[ending](file, 'rb') as stream:
            write_whole(stream, demo)
        return demo
    demo = folder / safe_name(name)
    file.replace(demo)
    return demo
