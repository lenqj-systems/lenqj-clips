"""The files a video needs on the site: 16:9, 9:16, and the picture shown before it plays."""

import tempfile
from dataclasses import dataclass
from pathlib import Path

# Hard to tell from the recording, and light enough to play while it loads: at most 12 Mbit/s, with a
# whole picture every two seconds to jump to.
WEB = ('-crf', '21', '-maxrate', '12M', '-bufsize', '24M', '-g', '120')
WIDE, TALL, POSTER = 'wide', 'tall', 'poster'
FILES = {WIDE: 'wide.mp4', TALL: 'tall.mp4', POSTER: 'poster.jpg'}


@dataclass(frozen=True)
class Encoder:
    """FFmpeg, and the way programs are run here."""
    ffmpeg: Path
    run: object

    def make(self, target, *arguments):
        """Runs FFmpeg into a file that only appears under its name once it is whole."""
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=target.parent) as folder:
            draft = Path(folder) / target.name
            result = self.run([self.ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', *arguments, draft])
            if result.returncode != 0 or not draft.exists() or draft.stat().st_size == 0:
                raise RuntimeError(f'FFmpeg could not make {target.name} (exit code {result.returncode}).')
            draft.replace(target)
        return target


def encode_play(encoder, clip, picture_at, folder):
    """The site's versions of one recorded clip. What is already in the folder is kept."""
    wide, tall = folder / FILES[WIDE], folder / FILES[TALL]
    # The recorded clips carry no colour tags, so say what they are.
    look = ('scale=1920:1080:in_color_matrix=bt709:in_range=tv:out_color_matrix=bt709:out_range=tv,'
            'fps=60,setsar=1')
    if not wide.exists():
        encoder.make(wide, '-i', clip, '-vf', f'{look},format=yuv420p', *_encoding())
    if not tall.exists():
        # The middle of the picture, where the crosshair is.
        encoder.make(tall, '-i', clip, '-vf',
                     f'{look},crop=608:1080,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p',
                     *_encoding())
    return {WIDE: wide, TALL: tall, POSTER: take_picture(encoder, clip, picture_at, folder)}


def join_tall(encoder, clips, folder):
    """The 9:16 clips one after another. They are encoded alike, so they are joined as they are."""
    target = folder / FILES[TALL]
    if target.exists():
        return target
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=folder) as scratch:
        # In FFmpeg's list a quote ends the name, so it is closed, escaped and opened again.
        names = (str(clip.resolve()).replace("'", r"'\''") for clip in clips)
        listing = Path(scratch) / 'clips.txt'
        listing.write_text(''.join(f"file '{name}'\n" for name in names), encoding='utf-8')
        return encoder.make(target, '-f', 'concat', '-safe', '0', '-i', listing,
                            '-c', 'copy', '-movflags', '+faststart')


def take_picture(encoder, video, seconds, folder):
    """One frame of a video, as the picture shown before it plays."""
    target = folder / FILES[POSTER]
    if not target.exists():
        encoder.make(target, '-ss', f'{seconds:.3f}', '-i', video, '-frames:v', '1',
                     '-vf', 'scale=1280:720,setsar=1', '-q:v', '3')
    return target


def _encoding():
    return ('-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264', '-preset', 'medium', *WEB,
            '-color_range', 'tv', '-colorspace', 'bt709',
            '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart')
