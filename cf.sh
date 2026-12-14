#!/usr/bin/env bash
# プロジェクト同梱のポータブルNode.jsでnpmを実行する (例: ./cf.sh run dev)
DIR="$(cd "$(dirname "$0")" && pwd)"
export PATH="$DIR/tools/node:$PATH"
exec npm "$@"
