"""Token use per user request, read from Claude Code's own session records (no AI, no guessing).
Usage: python -I tools/brain/usage.py <project-transcripts-folder> [session-id ...]
Prints one line per request: date, model calls, fresh input, cache read, cache write, output, the first words of the request.
Subagent use is counted per agent type from <session>/subagents/*.jsonl + .meta.json."""
import json, os, sys, glob, collections
sys.stdout.reconfigure(encoding="utf-8")
root = sys.argv[1]; only = set(sys.argv[2:])
def usage_of(path):
    seen = set()
    with open(path, encoding='utf8', errors='replace') as f:
        for line in f:
            if '"usage"' not in line and '"type":"user"' not in line: continue
            try: r = json.loads(line)
            except Exception: continue
            if r.get('type') == 'user' and not r.get('toolUseResult'):
                c = (r.get('message') or {}).get('content'); t = c if isinstance(c, str) else ' '.join(x.get('text', '') for x in (c or []) if isinstance(x, dict) and x.get('type') == 'text')
                xs = t.startswith('Another Claude session sent a message')  # messages from other sessions are stored as meta
                if xs: t = t.split('>', 1)[-1]
                if (xs or not r.get('isMeta')) and t.strip() and not t.startswith('<'): yield ('user', r.get('timestamp', '')[:16], t.strip().replace('\n', ' ')[:70])
            m = r.get('message') or {}
            if r.get('type') == 'assistant' and m.get('usage') and m.get('id') not in seen:
                seen.add(m.get('id')); u = m['usage']
                yield ('use', u.get('input_tokens', 0), u.get('cache_read_input_tokens', 0), u.get('cache_creation_input_tokens', 0), u.get('output_tokens', 0))
for s in sorted(glob.glob(os.path.join(root, '*.jsonl'))):
    sid = os.path.basename(s)[:-6]
    if only and sid not in only: continue
    rows, cur = [], None
    for x in usage_of(s):
        if x[0] == 'user': cur = [x[1], 0, 0, 0, 0, 0, x[2]]; rows.append(cur)
        elif cur: cur[1] += 1; cur[2] += x[1]; cur[3] += x[2]; cur[4] += x[3]; cur[5] += x[4]
    tot = [sum(r[i] for r in rows) for i in range(1, 6)]
    print(f'== {sid} requests={len(rows)} calls={tot[0]} fresh={tot[1]:,} cache_read={tot[2]:,} cache_write={tot[3]:,} output={tot[4]:,}')
    for r in rows: print(f'{r[0]} calls={r[1]:>4} fresh={r[2]:>9,} read={r[3]:>12,} write={r[4]:>10,} out={r[5]:>8,} | {r[6]}')
    agents = collections.defaultdict(lambda: [0, 0, 0])
    for a in glob.glob(os.path.join(root, sid, 'subagents', '*.jsonl')):
        try: m = json.load(open(a[:-6] + '.meta.json', encoding='utf8')); t = m.get('agentType') or m.get('subagent_type') or m.get('description', '?')[:30]
        except Exception: t = '?'
        g = agents[t]; g[0] += 1
        for x in usage_of(a):
            if x[0] == 'use': g[1] += x[1] + x[2] + x[3]; g[2] += x[4]
    for t, g in sorted(agents.items(), key=lambda kv: -kv[1][1]): print(f'   agent {t}: runs={g[0]} input={g[1]:,} output={g[2]:,}')
