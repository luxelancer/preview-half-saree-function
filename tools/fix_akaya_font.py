"""Repair Akaya Telivigala's final virama after a below-base consonant.

The font draws a cluster such as న్స్ as base + below-base form + a bare virama mark with no position, so the virama
lands to the right of the cluster. Telugu writes it on the base instead (the base's pollu form, with the below-base
consonant under it), which the font already has as a ligature for a lone consonant + virama (న్ -> tlN).

Adds, at the end of the 'haln' feature (applied after the below-base forms are made):
  1. a chaining rule: base followed by one or two below-base forms and the virama -> the base's pollu form;
  2. a ligature: below-base form + virama -> the below-base form (the bare virama is dropped).
Usage: python3 tools/fix_akaya_font.py source-art/fonts/akaya-telivigala-telugu-400-original.woff2 src/fonts/akaya-telivigala-telugu-400.woff2
Needs: pip install fonttools brotli uharfbuzz
"""
import sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.otlLib import builder as ob
from fontTools.ttLib.tables import otTables as ot

src, dst = sys.argv[1], sys.argv[2]
font = TTFont(src, recalcTimestamp=False)   # keep the original date, so the output is repeatable
flavor = font.flavor
font.flavor = None
import io
raw = io.BytesIO(); font.save(raw); data = raw.getvalue()
hbfont = hb.Font(hb.Face(data))

def shape(text):
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(hbfont, buf)
    return [hbfont.glyph_to_string(i.codepoint) for i in buf.glyph_infos]

VIRAMA = 'uni0C4D'
consonants = [chr(c) for c in list(range(0x0C15, 0x0C3A)) + [0x0C58, 0x0C59, 0x0C5A]]
consonants = [c for c in consonants if ord(c) in font.getBestCmap()]

# The base as it stands before a below-base form, and its pollu form (a single glyph for consonant + virama).
pollu = {}
for c in consonants:
    alone = shape(c + '్')
    if len(alone) != 1 or alone[0] == VIRAMA: continue
    for follower in consonants:
        cluster = shape(c + '్' + follower)
        if len(cluster) == 2 and cluster[0] not in pollu:
            pollu[cluster[0]] = alone[0]

# Every below-base form the font makes (named ...c2, with variants).
below = sorted(g for g in font.getGlyphOrder() if 'c2' in g)
missing = [g for g in below if g not in font.getGlyphOrder()]
assert not missing
bases = sorted(pollu)

gsub = font['GSUB'].table
lookups = gsub.LookupList.Lookup
glyph_map = font.getReverseGlyphMap()

to_pollu = ob.buildSingleSubstSubtable(pollu)
single = ob.buildLookup([to_pollu])
lookups.append(single); single_index = len(lookups) - 1

def chain(lookahead):
    st = ot.ChainContextSubst()
    st.Format = 3
    st.BacktrackGlyphCount = 0; st.BacktrackCoverage = []
    st.InputGlyphCount = 1; st.InputCoverage = [ob.buildCoverage(bases, glyph_map)]
    st.LookAheadGlyphCount = len(lookahead)
    st.LookAheadCoverage = [ob.buildCoverage(g, glyph_map) for g in lookahead]
    rec = ot.SubstLookupRecord(); rec.SequenceIndex = 0; rec.LookupListIndex = single_index
    st.SubstCount = 1; st.SubstLookupRecord = [rec]
    return st
context = ob.buildLookup([chain([below, [VIRAMA]]), chain([below, below, [VIRAMA]])])
context.LookupType = 6
lookups.append(context); context_index = len(lookups) - 1

drop = ob.buildLigatureSubstSubtable({(g, VIRAMA): g for g in below})
ligature = ob.buildLookup([drop])
lookups.append(ligature); ligature_index = len(lookups) - 1
gsub.LookupList.LookupCount = len(lookups)

patched = 0
for record in gsub.FeatureList.FeatureRecord:
    if record.FeatureTag == 'haln':
        record.Feature.LookupListIndex += [context_index, ligature_index]
        record.Feature.LookupCount = len(record.Feature.LookupListIndex)
        patched += 1
assert patched, 'no haln feature'

name = font['name']
for rec in name.names:
    if rec.nameID == 5:
        rec.string = str(rec.toUnicode()) + '; final virama after below-base forms repaired'
font.flavor = flavor
font.save(dst)
print(f'{len(pollu)} bases, {len(below)} below-base forms, haln records patched: {patched}')
