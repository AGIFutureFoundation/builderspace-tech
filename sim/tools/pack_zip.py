"""Pack a bulk_generate output folder into the in-app export layout: meta.json + episodes/episode_N.jsonl."""
import sys, json, glob, zipfile, collections, os
src, out = sys.argv[1], sys.argv[2]
eps = collections.defaultdict(list)
for f in sorted(glob.glob(os.path.join(src, 'frames-*.jsonl'))):
    for line in open(f):
        if line.strip(): eps[json.loads(line)['episode_index']].append(line)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(os.path.join(src, 'meta.json'), 'meta.json'); z.write(os.path.join(src, 'summary.json'), 'summary.json')
    for i, lines in sorted(eps.items()): z.writestr(f'episodes/episode_{i:06d}.jsonl', ''.join(lines))
print(len(eps), 'episodes ->', out)
