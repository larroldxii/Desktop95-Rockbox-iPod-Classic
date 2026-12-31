"""Writes offsets.json: where the 320x240 picture is in each program file. For the development version also dev.json: which
versions the build fits, see `Fits` in windows/src/startup.rs. usage: offsets.py <work folder> <startup folder> [-dev]"""
import glob, json, os, struct, subprocess, sys

work, out, end = [*sys.argv[1:], ""][:3]
# The plugin interface last changed without a new number on 29 November 2026, so older development versions don't fit.
SINCE = 261130
name = os.path.join(out, "offsets.json")
offsets = json.load(open(name)) if os.path.exists(name) else {}
fits = []
for target, model in (("ipod6g", "ip6g"), ("ipodvideo", "ipvd")):
    data = open(os.path.join(out, model + end + ".ipod"), "rb").read()
    obj, = glob.glob(os.path.join(work, target, "apps/bitmaps/native/rockboxlogo.320x240x16.o"))
    raw = os.path.join(work, target, "logo.raw")
    subprocess.run(["arm-elf-eabi-objcopy", "-O", "binary", "-j", ".rodata", "-j", ".initdata", obj, raw], check=True)
    picture = open(raw, "rb").read()[-320 * 240 * 2 :]  # a small header comes first
    assert len(picture) == 320 * 240 * 2 and data.count(picture) == 1
    offsets[model + end] = data.index(picture)
    if end:
        plugin = open(os.path.join(work, target, "apps/plugins/properties.rock"), "rb").read(32)
        codec = open(os.path.join(work, target, "lib/rbcodec/codecs/mpa.codec"), "rb").read(32)
        assert plugin[:4] == b"KcoR" and codec[:4] == b"DOCR"
        fits.append([[*struct.unpack_from("<H", head, 6), *struct.unpack_from("<I", head, at)] for head, at in ((plugin, 24), (codec, 28))])
json.dump(offsets, open(name, "w"))
print(offsets)
if end:
    print(fits)
    sizes = {"since": SINCE, **{model: dict(zip(("plugin", "codec"), fit)) for model, fit in zip(("ip6g", "ipvd"), fits)}}
    json.dump(sizes, open(os.path.join(out, "dev.json"), "w"))
