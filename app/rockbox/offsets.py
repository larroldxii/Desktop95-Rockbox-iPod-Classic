"""Writes offsets.json: where the 320x240 picture is in each program file. usage: offsets.py <work folder> <startup folder>"""
import glob, json, os, subprocess, sys

work, out = sys.argv[1:]
offsets = {}
for target, model in (("ipod6g", "ip6g"), ("ipodvideo", "ipvd")):
    data = open(os.path.join(out, model + ".ipod"), "rb").read()
    obj, = glob.glob(os.path.join(work, target, "apps/bitmaps/native/rockboxlogo.320x240x16.o"))
    raw = os.path.join(work, target, "logo.raw")
    subprocess.run(["arm-elf-eabi-objcopy", "-O", "binary", "-j", ".rodata", "-j", ".initdata", obj, raw], check=True)
    picture = open(raw, "rb").read()[-320 * 240 * 2 :]  # a small header comes first
    assert len(picture) == 320 * 240 * 2 and data.count(picture) == 1
    offsets[model] = data.index(picture)
json.dump(offsets, open(os.path.join(out, "offsets.json"), "w"))
print(offsets)
