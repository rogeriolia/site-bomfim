#!/usr/bin/env bash
pkill -f 'run.py --api-only' 2>/dev/null || true
sleep 1