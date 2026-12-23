#!/bin/bash
cd "$(dirname "$0")"  # expects bin/ and models/ next to this file
exec bin/sd-server.exe --diffusion-model models/z_image_turbo-Q4_K.gguf --llm models/qwen3-4b-q4km.gguf --vae models/ae.safetensors \
  --offload-to-cpu --attn-type flash --vae-tiling --listen-port 7899 --steps 8 --cfg-scale 1.0
