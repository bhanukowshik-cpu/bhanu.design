#!/usr/bin/env python3
"""Refresh /data/commits.json: commits per day for the last 53 weeks, across
Bhanu's local repos (several are private, so GitHub's public graph misses them).

Writes counts only: no messages, hashes, repo names or paths leave this machine.
Run before each publish:  python3 tools/commit-grid.py
"""
import datetime as dt, json, os, subprocess

HOME = os.path.expanduser('~/Desktop')
REPOS = [
    'Portfolio', 'Human Verify', 'Human Verify/Verified webpage', 'Dearly V2/Dearly, folder',
    'Stressie V4', 'The Engine', 'The Engine Contract Work Folder/the-engine-site-v4',
    'The Engine Contract Work Folder/the-engine-site-final',
]
today = dt.date.today()
# 53 columns, ending on the week that holds today; weeks start on Sunday like GitHub's.
end = today + dt.timedelta(days=(5 - today.weekday()) % 7)  # the Saturday of this week
start = end - dt.timedelta(days=53 * 7 - 1)

seen, days, used = set(), {}, 0
for r in REPOS:
    path = os.path.join(HOME, r)
    if not os.path.isdir(os.path.join(path, '.git')):
        continue
    out = subprocess.run(['git', '-C', path, 'log', '--all', '-i', '--author=bhanu',
                          f'--since={start.isoformat()}', '--format=%H %as'],
                         capture_output=True, text=True).stdout
    used += bool(out.strip())
    for line in out.splitlines():
        h, d = line.split()
        if h in seen:
            continue
        seen.add(h)
        days[d] = days.get(d, 0) + 1

counts = [days.get((start + dt.timedelta(i)).isoformat(), 0) for i in range(53 * 7)]
data = {'start': start.isoformat(), 'today': today.isoformat(), 'total': sum(counts),
        'active': sum(1 for c in counts if c), 'repos': used, 'counts': counts}
dst = os.path.join(os.path.dirname(__file__), '..', 'data', 'commits.json')
os.makedirs(os.path.dirname(dst), exist_ok=True)
with open(dst, 'w') as f:
    json.dump(data, f, separators=(',', ':'))
print(f"{data['total']} commits on {data['active']} days, {start} – {today}")
