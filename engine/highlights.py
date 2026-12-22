"""Picks a player's highlight moments from a `csdm json` match export."""

from dataclasses import dataclass

SECONDS_BEFORE = 5
SECONDS_AFTER = 3


@dataclass(frozen=True)
class Moment:
    round_number: int
    labels: tuple[str, ...]
    start_tick: int
    end_tick: int

    @property
    def name(self):
        return '_'.join((f'r{self.round_number:02d}', *self.labels))


def find_moments(match, steam_id):
    """Returns one moment per round with a 3K, 4K, ace or won 1v2+ clutch."""
    tickrate = match['tickrate']
    kill_ticks = {}
    for kill in player_kills(match, steam_id):
        kill_ticks.setdefault(kill['roundNumber'], []).append(kill['tick'])
    clutches = {
        clutch['roundNumber']: clutch for clutch in match['clutches']
        if clutch['clutcherSteamId'] == steam_id
        and clutch['won'] and clutch['opponentCount'] >= 2
    }

    moments = []
    for round_ in sorted(match['rounds'], key=lambda r: r['number']):
        ticks = kill_ticks.get(round_['number'], [])
        clutch = clutches.get(round_['number'])
        labels = []
        if len(ticks) >= 3:
            labels.append('ace' if len(ticks) >= 5 else f'{len(ticks)}k')
        if clutch:
            labels.append(f"clutch1v{clutch['opponentCount']}")
        if not labels:
            continue

        first = min(ticks) if ticks else clutch['tick']
        last = max(ticks, default=first)
        if clutch:
            # A clutch is often decided after the last kill (defuse, bomb).
            last = max(last, round_['endTick'])
        moments.append(Moment(
            round_['number'],
            tuple(labels),
            max(first - SECONDS_BEFORE * tickrate, round_['startTick']),
            min(last + SECONDS_AFTER * tickrate, round_['endOfficiallyTick']),
        ))
    return moments


def player_kills(match, steam_id):
    """The kills that count: not on teammates, and not while playing a bot."""
    return [kill for kill in match['kills']
            if kill['killerSteamId'] == steam_id
            and kill['killerSide'] != kill['victimSide']
            and not kill['isKillerControllingBot']]


def clip_info(match, steam_id, moment):
    """Everything a later edit needs to know about one clip, with times in seconds."""
    tickrate = match['tickrate']

    def seconds(tick):
        return round((tick - moment.start_tick) / tickrate, 3)

    kills = sorted((kill for kill in player_kills(match, steam_id)
                    if moment.start_tick <= kill['tick'] <= moment.end_tick),
                   key=lambda kill: kill['tick'])
    return {
        'clip': moment.name,
        'labels': list(moment.labels),
        'round': moment.round_number,
        'startTick': moment.start_tick,
        'endTick': moment.end_tick,
        'tickrate': tickrate,
        'duration': seconds(moment.end_tick),
        'kills': [{
            'time': seconds(kill['tick']),
            'tick': kill['tick'],
            'victim': kill.get('victimName'),
            'weapon': kill.get('weaponName'),
            'weaponType': kill.get('weaponType'),
            'headshot': bool(kill.get('isHeadshot')),
            'wallbang': bool(kill.get('penetratedObjects')),
            'noScope': bool(kill.get('isNoScope')),
            'throughSmoke': bool(kill.get('isThroughSmoke')),
            'airborne': bool(kill.get('isKillerAirborne')),
            'blinded': bool(kill.get('isKillerBlinded')),
            'distance': kill.get('distance'),
        } for kill in kills],
    }


def match_folder_name(match):
    return f"{match['date'][:10]}_{match['mapName']}_{match['checksum'][:6]}"
