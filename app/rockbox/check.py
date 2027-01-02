"""Checks whether the full-screen builds of the development version still fit the newest one that Rockbox offers, with the
same rule as `line` in windows/src/startup.rs. Only a finished check ends well: a failed download is an error, not a misfit.
usage: check.py <report.md to write>. In GitHub Actions it also sets the output `fits` to true or false."""
import http.client, io, json, os, re, struct, sys, time, urllib.request, zipfile

URL = "https://download.rockbox.org/daily/{0}/rockbox-{0}.zip"
IPODS = (("ipod6g", "ip6g", "iPod Classic"), ("ipodvideo", "ipvd", "iPod Video (5th gen)"))
# What each file is for, where it is, how it starts, and where the size of its interface is.
PARTS = (("plugin", "rocks/viewers/properties.rock", b"KcoR", 24), ("codec", "codecs/mpa.codec", b"DOCR", 28))


def download(url, tries=3):
    for left in reversed(range(tries)):
        try:
            with urllib.request.urlopen(url, timeout=60) as answer:
                return answer.read()
        except (OSError, http.client.HTTPException) as e:
            if not left:
                raise SystemExit(f"Could not check: {url} didn't download ({e}). This says nothing about whether the build fits.")
            time.sleep(20)


def misfits(files, fits, model):
    """The version, and why the build doesn't fit it: nothing if it does."""
    if files.read(".rockbox/rockbox.ipod")[4:8] != model.encode():
        raise SystemExit(f"Could not check: the download isn't for {model}.")
    info = files.read(".rockbox/rockbox-info.txt").decode()
    version = re.search(r"^Version:\s*([\w.-]+)\s*$", info, re.M)
    if not version:
        raise SystemExit("Could not check: the download doesn't say which version it is.")
    version, why = version[1], []
    day = re.search(r"-(\d{6})$", version)
    if not day or int(day[1]) < fits["since"]:
        why.append(f"its name doesn't end in a day from {fits['since']} on")
    for part, name, magic, size_at in PARTS:
        number, size = fits[model][part]
        try:
            head = files.read(".rockbox/" + name)[:32]
        except KeyError:
            why.append(f"`{name}` is missing")
            continue
        if len(head) < 32 or head[:4] != magic:
            why.append(f"`{name}` has another format")
            continue
        its_number, its_size = *struct.unpack_from("<H", head, 6), *struct.unpack_from("<I", head, size_at)
        if its_number != number or its_size > size:
            why.append(f"its {part} interface is number {its_number} with size {its_size}, and ours is number {number} with size {size}")
    return version, why


def main(report):
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, "../core/startup/dev.json")) as f:
        fits = json.load(f)
    lines, good = [], True
    for target, model, name in IPODS:
        try:
            with zipfile.ZipFile(io.BytesIO(download(URL.format(target)))) as files:
                version, why = misfits(files, fits, model)
        except (zipfile.BadZipFile, KeyError) as e:
            raise SystemExit(f"Could not check: the download for {name} isn't a complete Rockbox ({e}).")
        good = good and not why
        lines.append(f"- **{name}**, Rockbox {version}: " + ("doesn't fit, because " + ", and ".join(why) if why else "fits") + ".")
    text = "\n".join(lines) + "\n"
    print(text, end="")
    with open(report, "w") as f:
        f.write(text)
    if "GITHUB_OUTPUT" in os.environ:
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"fits={str(good).lower()}\n")


if __name__ == "__main__":
    main(sys.argv[1])
