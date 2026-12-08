#!/usr/bin/env python3
"""
Generate natural neural MP3 audio clips for Science (ar-SA-ZariyahNeural)
and English (en-US-JennyNeural) using edge-tts.

Usage:
  python scripts/generate_audio.py
"""
import asyncio
import json
import subprocess
import sys
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CONFIG = {
    "science": {"voice": "ar-SA-ZariyahNeural", "rate": "-6%", "pitch": "+0Hz"},
    "english": {"voice": "en-US-JennyNeural", "rate": "-8%", "pitch": "+0Hz"},
    "arabic": {"voice": "ar-SA-ZariyahNeural", "rate": "-6%", "pitch": "+0Hz"},
}
CONCURRENCY = 20


async def synth_one(sem: asyncio.Semaphore, text: str, out_path: Path, voice: str, rate: str, pitch: str):
    if out_path.exists() and out_path.stat().st_size > 200:
        return "cached"
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
                await comm.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 200:
                    return "generated"
            except Exception as exc:
                if attempt == 2:
                    print(f"  [WARN] Failed for {out_path.name}: {exc}", file=sys.stderr)
                    if out_path.exists():
                        out_path.unlink(missing_ok=True)
                    return "failed"
                await asyncio.sleep(1.0 * (attempt + 1))
    return "failed"


async def build_subject(name: str, items: dict[str, str]):
    cfg = CONFIG[name]
    audio_dir = ROOT / name / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(CONCURRENCY)

    tasks = [
        synth_one(sem, text, audio_dir / f"{h}.mp3", cfg["voice"], cfg["rate"], cfg["pitch"])
        for h, text in items.items()
    ]
    results = await asyncio.gather(*tasks)
    gen = results.count("generated")
    cached = results.count("cached")
    failed = results.count("failed")

    # Write manifest.js containing all existing hashes
    valid_hashes = sorted(
        h for h in items.keys() if (audio_dir / f"{h}.mp3").exists() and (audio_dir / f"{h}.mp3").stat().st_size > 200
    )
    manifest_js = f"window.AUDIO_MANIFEST=new Set({json.dumps(valid_hashes)});\n"
    (audio_dir / "manifest.js").write_text(manifest_js, encoding="utf-8")

    total_kb = sum(p.stat().st_size for p in audio_dir.glob("*.mp3")) / 1024
    print(f"[{name}] generated={gen}, cached={cached}, failed={failed}, total={len(valid_hashes)} clips ({total_kb:.1f} KB)")


async def main():
    raw = subprocess.check_output(
        ["node", str(ROOT / "scripts" / "extract_texts.js")],
        text=True,
        encoding="utf-8",
    )
    data = json.loads(raw)
    for subject in ("science", "english", "arabic"):
        print(f"Building {subject} ({len(data[subject])} unique clips)...")
        await build_subject(subject, data[subject])


if __name__ == "__main__":
    asyncio.run(main())
