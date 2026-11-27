#!/usr/bin/env bash
# Assemble 4K 120 FPS shards -> Verify 4K 120 FPS Master -> Master Native 4K 60 FPS for YouTube Shorts
set -euo pipefail

SEGS_DIR="$1"
MIX_WAV="$2"
OUT_MP4="$3"
LEMO_LIB="$4"
OUT_FPS="${5:-60}"

mkdir -p "$(dirname "$OUT_MP4")"
TMP_LIST="$SEGS_DIR/concat_list.txt"
MASTER_120="$SEGS_DIR/master_4k_120fps.mp4"

rm -f "$TMP_LIST"
for f in $(ls "$SEGS_DIR"/seg_*.mp4 | sort -V); do
  echo "file '$(realpath "$f")'" >> "$TMP_LIST"
done

echo "[master] Concatenating 4K 120 FPS shards losslessly..."
ffmpeg -y -loglevel error -f concat -safe 0 -i "$TMP_LIST" -c copy "$MASTER_120"

echo "[master] Verifying 4K 120 FPS Master via ffprobe:"
ffprobe -v error -select_streams v:0 \
  -show_entries stream=width,height,r_frame_rate,nb_frames,duration \
  -of default=noprint_wrappers=1 "$MASTER_120"

echo "[master] Mastering Native 4K @ ${OUT_FPS} FPS (BT.709, -14 LUFS, True Peak <= -1 dBTP) via Lemo-Opuscar mux.sh..."
LEMO_COLOR=bt709 sh "$LEMO_LIB/core/render/mux.sh" "$MASTER_120" "$MIX_WAV" "$OUT_MP4" "$OUT_FPS" 0

echo "[master] Final YouTube Shorts 4K 60 FPS verification:"
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate \
  -show_entries format=duration,size \
  -of default=noprint_wrappers=1 "$OUT_MP4"
